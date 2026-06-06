import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { NotificationService } from '../notification/notification.service';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { AuditAction, NotificationType, LeadStatus } from '@prisma/client';
import * as dayjs from 'dayjs';

@Injectable()
export class SystemService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
    private notification: NotificationService
  ) {}

  async getTenantUsers(tenantId: string) {
    const users = await this.prisma.user.findMany({
      where: { tenantId },
      select: {
        id: true, email: true, phone: true, fullName: true, role: true,
        isActive: true, lastLoginAt: true, passwordText: true,
      },
      orderBy: { role: 'asc' }
    });
    return users;
  }

  async resetUserPassword(userId: string, newPassword?: string, admin?: any) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const tempPassword = newPassword || crypto.randomBytes(4).toString('hex'); // 8 characters
    const passwordHash = await bcrypt.hash(tempPassword, 10);

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash,
        passwordText: tempPassword, // Allowed to be viewed in System Dashboard
        mustChangePass: true,
      },
      select: { id: true, email: true, fullName: true, passwordText: true }
    });

    if (admin) {
      await this.audit.log({
        userId: admin.id, userRole: admin.role,
        action: AuditAction.RESET_PASSWORD, entity: 'User', entityId: userId
      });
    }

    return updatedUser;
  }

  async getPendingPayments(filters: any) {
    const { page = 1, limit = 20 } = filters;
    const [total, items] = await Promise.all([
      this.prisma.paymentHistory.count({ where: { status: 'PENDING' } }),
      this.prisma.paymentHistory.findMany({
        where: { status: 'PENDING' },
        include: { tenant: { select: { id: true, name: true, slug: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: Number(limit),
      })
    ]);

    return { total, page, limit, items };
  }

  async approvePayment(id: string, admin: any) {
    const payment = await this.prisma.paymentHistory.findUnique({ where: { id } });
    if (!payment) throw new NotFoundException('Payment request not found');
    if (payment.status !== 'PENDING') throw new BadRequestException('Payment is not pending');

    // Update payment
    const updated = await this.prisma.paymentHistory.update({
      where: { id },
      data: { status: 'APPROVED', performedById: admin.id },
    });

    // Update tenant service expiration
    const tenant = await this.prisma.tenant.findUnique({ where: { id: payment.tenantId } });
    const currentEnd = dayjs(tenant.serviceEndAt).isAfter(dayjs()) ? dayjs(tenant.serviceEndAt) : dayjs();
    
    // Parse period (e.g. "1 month", "3 months" or something. Let's assume period string is a number or we can deduce it)
    // Actually, PaymentHistory period is just a string. Let's calculate months from amount or period.
    // If period is "1", "3", "6", "12":
    const months = parseInt(payment.period) || 1;
    const newEndAt = currentEnd.add(months, 'month').toDate();

    await this.prisma.tenant.update({
      where: { id: payment.tenantId },
      data: { serviceEndAt: newEndAt, plan: payment.plan },
    });

    // Send notification
    await this.prisma.notification.create({
      data: {
        tenantId: payment.tenantId,
        type: NotificationType.SYSTEM_BROADCAST,
        title: 'Gia hạn thành công',
        body: `Thanh toán của bạn đã được xác nhận. Dịch vụ được gia hạn thêm ${months} tháng.`,
      }
    });

    await this.audit.log({
      userId: admin.id, userRole: admin.role,
      action: AuditAction.APPROVE, entity: 'PaymentHistory', entityId: id
    });

    return updated;
  }

  async rejectPayment(id: string, admin: any) {
    const payment = await this.prisma.paymentHistory.findUnique({ where: { id } });
    if (!payment) throw new NotFoundException('Payment request not found');
    if (payment.status !== 'PENDING') throw new BadRequestException('Payment is not pending');

    const updated = await this.prisma.paymentHistory.update({
      where: { id },
      data: { status: 'REJECTED', performedById: admin.id },
    });

    await this.audit.log({
      userId: admin.id, userRole: admin.role,
      action: AuditAction.REJECT, entity: 'PaymentHistory', entityId: id
    });

    return updated;
  }

  async getPricingConfig() {
    let config = await this.prisma.systemConfig.findUnique({ where: { key: 'plan_pricing' } });
    if (!config) {
      // Default config
      config = await this.prisma.systemConfig.create({
        data: {
          key: 'plan_pricing',
          value: {
            BASIC: { price: 200000, maxUsers: 10, maxTables: 20 },
            PRO: { price: 500000, maxUsers: 50, maxTables: 100 },
            ENTERPRISE: { price: 1000000, maxUsers: 999, maxTables: 999 },
          }
        }
      });
    }
    return config.value;
  }

  async updatePricingConfig(data: any, admin: any) {
    const config = await this.prisma.systemConfig.upsert({
      where: { key: 'plan_pricing' },
      update: { value: data },
      create: { key: 'plan_pricing', value: data }
    });

    await this.audit.log({
      userId: admin.id, userRole: admin.role,
      action: AuditAction.UPDATE, entity: 'SystemConfig', entityId: 'plan_pricing'
    });

    return config.value;
  }

  async sendBroadcast(title: string, message: string, targetTenantId?: string, admin?: any) {
    const notification = await this.prisma.notification.create({
      data: {
        tenantId: targetTenantId || null,
        type: NotificationType.SYSTEM_BROADCAST,
        title,
        body: message,
      }
    });

    if (admin) {
      await this.audit.log({
        userId: admin.id, userRole: admin.role,
        action: AuditAction.CREATE, entity: 'Notification', entityId: notification.id
      });
    }

    return notification;
  }

  async createLead(data: {
    fullName: string;
    phone: string;
    email: string;
    businessName: string;
    industry: string;
    notes?: string;
  }) {
    if (!data.fullName || !data.phone || !data.email || !data.businessName || !data.industry) {
      throw new BadRequestException('Missing required fields');
    }
    
    return this.prisma.lead.create({
      data: {
        fullName: data.fullName,
        phone: data.phone,
        email: data.email,
        businessName: data.businessName,
        industry: data.industry,
        notes: data.notes || '',
        status: LeadStatus.NEW,
      },
    });
  }

  async getLeads(filters: any) {
    const { page = 1, limit = 20, status } = filters;
    const where: any = {};
    if (status) {
      where.status = status;
    }

    const [total, items] = await Promise.all([
      this.prisma.lead.count({ where }),
      this.prisma.lead.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: Number(limit),
      }),
    ]);

    return { total, page, limit, items };
  }

  async updateLeadStatus(id: string, status: LeadStatus, admin: any) {
    const lead = await this.prisma.lead.findUnique({ where: { id } });
    if (!lead) throw new NotFoundException('Lead not found');

    const updated = await this.prisma.lead.update({
      where: { id },
      data: { status },
    });

    await this.audit.log({
      userId: admin.id,
      userRole: admin.role,
      action: AuditAction.UPDATE,
      entity: 'Lead',
      entityId: id,
      oldData: { status: lead.status },
      newData: { status },
    });

    return updated;
  }

  async getPlatformAnalytics() {
    const now = dayjs();
    const twelveMonthsAgo = now.subtract(11, 'month').startOf('month');

    // Query all tenants created in the last 12 months
    const tenants = await this.prisma.tenant.findMany({
      where: {
        createdAt: {
          gte: twelveMonthsAgo.toDate(),
        },
      },
      select: {
        createdAt: true,
        plan: true,
        status: true,
      },
    });

    // Query all completed/approved payment histories in the last 12 months
    const payments = await this.prisma.paymentHistory.findMany({
      where: {
        status: 'COMPLETED',
        createdAt: {
          gte: twelveMonthsAgo.toDate(),
        },
      },
      select: {
        amount: true,
        createdAt: true,
      },
    });

    // Generate monthly chart data
    const monthlyDataMap = new Map<string, { month: string; tenantCount: number; revenue: number }>();
    
    // Initialize 12 months
    for (let i = 0; i < 12; i++) {
      const m = twelveMonthsAgo.add(i, 'month').format('YYYY-MM');
      monthlyDataMap.set(m, { month: m, tenantCount: 0, revenue: 0 });
    }

    tenants.forEach(t => {
      const m = dayjs(t.createdAt).format('YYYY-MM');
      if (monthlyDataMap.has(m)) {
        monthlyDataMap.get(m).tenantCount++;
      }
    });

    payments.forEach(p => {
      const m = dayjs(p.createdAt).format('YYYY-MM');
      if (monthlyDataMap.has(m)) {
        monthlyDataMap.get(m).revenue += p.amount;
      }
    });

    const monthlyAnalytics = Array.from(monthlyDataMap.values());

    // Plan distribution
    const planStats = await this.prisma.tenant.groupBy({
      by: ['plan'],
      _count: {
        _all: true,
      },
    });

    const planDistribution = planStats.map(item => ({
      plan: item.plan,
      count: item._count._all,
    }));

    // Status distribution
    const statusStats = await this.prisma.tenant.groupBy({
      by: ['status'],
      _count: {
        _all: true,
      },
    });

    const statusDistribution = statusStats.map(item => ({
      status: item.status,
      count: item._count._all,
    }));

    // Total SaaS stats
    const totalTenants = await this.prisma.tenant.count();
    const activeTenants = await this.prisma.tenant.count({ where: { status: 'ACTIVE' } });
    
    const totalRevenueSum = await this.prisma.paymentHistory.aggregate({
      where: { status: 'COMPLETED' },
      _sum: {
        amount: true,
      },
    });

    const totalLeads = await this.prisma.lead.count();
    const newLeads = await this.prisma.lead.count({ where: { status: 'NEW' } });

    return {
      monthlyAnalytics,
      planDistribution,
      statusDistribution,
      summary: {
        totalTenants,
        activeTenants,
        totalRevenue: totalRevenueSum._sum.amount || 0,
        totalLeads,
        newLeads,
      },
    };
  }
}
