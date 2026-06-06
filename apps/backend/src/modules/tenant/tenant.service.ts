import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationService } from '../notification/notification.service';
import { AuditService } from '../audit/audit.service';
import { AppGateway } from '../../gateways/app.gateway';
import { TenantStatus, AuditAction } from '@prisma/client';
import * as dayjs from 'dayjs';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class TenantService {
  private readonly logger = new Logger(TenantService.name);

  constructor(
    private prisma: PrismaService,
    private notification: NotificationService,
    private audit: AuditService,
    private gateway: AppGateway,
  ) {}

  // =================== System Owner: Tenant CRUD ===================

  async getAllTenants(filters: any) {
    const { status, plan, search, expiringSoon, page = 1, limit = 20 } = filters;
    const where: any = {};
    if (status) where.status = status;
    if (plan) where.plan = plan;
    if (search) where.name = { contains: search };
    if (expiringSoon === 'true') {
      const in7days = dayjs().add(7, 'day').toDate();
      where.serviceEndAt = { lte: in7days, gte: new Date() };
    }

    const [total, tenants] = await Promise.all([
      this.prisma.tenant.count({ where }),
      this.prisma.tenant.findMany({
        where,
        include: {
          _count: { select: { users: true } },
        },
        orderBy: { serviceEndAt: 'asc' },
        skip: (page - 1) * limit,
        take: Number(limit),
      }),
    ]);

    return {
      total, page, limit,
      tenants: tenants.map(t => ({
        ...t,
        daysRemaining: dayjs(t.serviceEndAt).diff(dayjs(), 'day'),
      })),
    };
  }

  async getTenantById(id: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id },
      include: {
        users: {
          where: { role: 'ADMIN' },
          select: { id: true, fullName: true, email: true, phone: true },
        },
        paymentHistory: { orderBy: { createdAt: 'desc' }, take: 5 },
      },
    });
    if (!tenant) throw new NotFoundException('Tenant not found');
    return tenant;
  }

  async createTenant(dto: any, createdBy: any) {
    const slug = this.generateSlug(dto.businessName);

    const bcrypt = require('bcryptjs');
    const passwordHash = await bcrypt.hash(dto.tempPassword || '123456', 10);

    const tenant = await this.prisma.tenant.create({
      data: {
        name: dto.businessName,
        slug,
        brandName: dto.brandName || dto.businessName,
        primaryColor: dto.primaryColor || '#7c3aed',
        logoUrl: dto.logoUrl,
        status: TenantStatus.ACTIVE,
        plan: dto.plan || 'BASIC',
        serviceStartAt: new Date(),
        serviceEndAt: dayjs().add(dto.months || 1, 'month').toDate(),
        vatRate: 0.1,
        users: {
          create: {
            email: dto.adminEmail,
            phone: dto.adminPhone,
            fullName: dto.adminName || 'Admin',
            passwordHash,
            passwordText: dto.tempPassword || '123456', // Saved for SYSTEM_OWNER
            role: 'ADMIN',
            isActive: true,
          }
        }
      },
    });

    await this.audit.log({
      userId: createdBy.id, userRole: createdBy.role,
      action: AuditAction.CREATE, entity: 'Tenant', entityId: tenant.id,
      newData: { name: dto.businessName, plan: dto.plan },
    });

    return tenant;
  }

  async updateTenantBranding(id: string, dto: { logoUrl?: string; bannerUrl?: string; primaryColor?: string; brandName?: string }, by: any) {
    await this.getTenantById(id);
    const updated = await this.prisma.tenant.update({
      where: { id },
      data: { logoUrl: dto.logoUrl, bannerUrl: dto.bannerUrl, primaryColor: dto.primaryColor, brandName: dto.brandName },
    });
    await this.audit.log({ userId: by.id, userRole: by.role, action: AuditAction.UPDATE, entity: 'Tenant', entityId: id });
    return updated;
  }

  async renewService(tenantId: string, months: number, amount: number, note: string, by: any) {
    const tenant = await this.getTenantById(tenantId);
    const currentEnd = dayjs(tenant.serviceEndAt > new Date() ? tenant.serviceEndAt : new Date());
    const newEnd = currentEnd.add(months, 'month').toDate();

    await this.prisma.$transaction([
      this.prisma.tenant.update({
        where: { id: tenantId },
        data: { serviceEndAt: newEnd, status: TenantStatus.ACTIVE },
      }),
      this.prisma.paymentHistory.create({
        data: {
          tenantId,
          amount,
          period: dayjs(newEnd).format('YYYY-MM'),
          plan: tenant.plan,
          note,
          performedById: by.id,
        },
      }),
    ]);

    await this.audit.log({
      userId: by.id, userRole: by.role,
      action: AuditAction.RENEW_SERVICE, entity: 'Tenant', entityId: tenantId,
      newData: { months, amount, newEnd },
    });

    return { message: `Service renewed until ${dayjs(newEnd).format('DD/MM/YYYY')}`, newEnd };
  }

  async changeTenantStatus(tenantId: string, status: TenantStatus, by: any) {
    const tenant = await this.getTenantById(tenantId);
    await this.prisma.tenant.update({ where: { id: tenantId }, data: { status } });

    if (status === TenantStatus.SUSPENDED) {
      // Force logout all users
      await this.prisma.refreshToken.updateMany({
        where: { user: { tenantId } },
        data: { revokedAt: new Date() },
      });
    }

    await this.audit.log({ userId: by.id, userRole: by.role, action: AuditAction.UPDATE, entity: 'Tenant', entityId: tenantId, newData: { status } });
    return { status };
  }

  async getSystemStats() {
    const [totalActive, totalSuspended, totalExpired, revenueThisMonth] = await Promise.all([
      this.prisma.tenant.count({ where: { status: 'ACTIVE' } }),
      this.prisma.tenant.count({ where: { status: 'SUSPENDED' } }),
      this.prisma.tenant.count({ where: { status: 'EXPIRED' } }),
      this.prisma.paymentHistory.aggregate({
        where: { createdAt: { gte: dayjs().startOf('month').toDate() } },
        _sum: { amount: true },
      }),
    ]);

    // Monthly new tenants for chart
    const monthlyData = await Promise.all(
      Array.from({ length: 12 }, (_, i) => {
        const start = dayjs().subtract(11 - i, 'month').startOf('month').toDate();
        const end = dayjs().subtract(11 - i, 'month').endOf('month').toDate();
        return this.prisma.tenant.count({ where: { createdAt: { gte: start, lte: end } } })
          .then(count => ({ month: dayjs(start).format('MM/YYYY'), count }));
      }),
    );

    return {
      totalActive, totalSuspended, totalExpired,
      revenueThisMonth: revenueThisMonth._sum.amount || 0,
      monthlyGrowth: monthlyData,
    };
  }

  // =================== Auto-expire cron (daily at midnight) ===================

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async autoExpireTenants() {
    this.logger.log('Running auto-expire tenant check...');
    const now = new Date();

    // Expire tenants past service end
    const expired = await this.prisma.tenant.updateMany({
      where: { status: TenantStatus.ACTIVE, serviceEndAt: { lt: now } },
      data: { status: TenantStatus.EXPIRED },
    });

    // Notify expiring soon (7 days)
    const in7days = dayjs().add(7, 'day').toDate();
    const expiringSoon = await this.prisma.tenant.findMany({
      where: { status: TenantStatus.ACTIVE, serviceEndAt: { gte: now, lte: in7days } },
      include: {
        users: { where: { role: 'ADMIN', isActive: true }, select: { id: true, fullName: true, fcmToken: true } },
      },
    });

    for (const tenant of expiringSoon) {
      const daysLeft = dayjs(tenant.serviceEndAt).diff(dayjs(), 'day');
      const adminUsers = tenant.users;
      if (adminUsers.length > 0) {
        this.logger.log(`Notifying tenant ${tenant.name} — expires in ${daysLeft} days`);
        // FCM push to admins
        this.notification.sendFcmToUsers(
          adminUsers.map(u => u.fcmToken).filter(Boolean),
          {
            title: `⚠️ Dịch vụ sắp hết hạn — ${daysLeft} ngày`,
            body: `Vui lòng gia hạn dịch vụ cho ${tenant.name} để tiếp tục sử dụng.`,
          },
        );

        // Mock warning email to administrators
        adminUsers.forEach(u => {
          this.logger.warn(`[EMAIL ALERT] Sent expiration warning email to administrator ${u.fullName} regarding tenant ${tenant.name}. Expires in ${daysLeft} days.`);
        });
      }
    }

    if (expired.count > 0) this.logger.log(`Auto-expired ${expired.count} tenants`);
  }

  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') +
      '-' + Date.now().toString(36);
  }
}
