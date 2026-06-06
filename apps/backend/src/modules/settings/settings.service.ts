import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class SettingsService {
  constructor(private prisma: PrismaService) {}

  async getSettings(tenantId: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        name: true, brandName: true, logoUrl: true, bannerUrl: true,
        primaryColor: true, vatRate: true, serviceCharge: true,
        wifiIpWhitelist: true, timezone: true, currency: true,
        phone: true, address: true,
        bankCode: true, bankAccountName: true, bankAccountNumber: true, qrTemplate: true,
        attendanceExemptRoles: true, attendanceExemptUserIds: true,
      },
    });
    if (!tenant) throw new NotFoundException('Tenant not found');

    return {
      businessName: tenant.name,
      brandName: tenant.brandName,
      phone: (tenant as any).phone ?? '',
      address: (tenant as any).address ?? '',
      logoUrl: tenant.logoUrl,
      bannerUrl: tenant.bannerUrl,
      primaryColor: tenant.primaryColor || '#7c3aed',
      vatRate: (tenant.vatRate || 0.1) * 100,
      serviceCharge: (tenant.serviceCharge || 0) * 100,
      bankCode: tenant.bankCode || '',
      bankAccountName: tenant.bankAccountName || '',
      bankAccountNumber: tenant.bankAccountNumber || '',
      qrTemplate: tenant.qrTemplate || 'compact',
      wifiIpWhitelist: Array.isArray(tenant.wifiIpWhitelist) ? tenant.wifiIpWhitelist.join('\n') : (tenant.wifiIpWhitelist || ''),
      timezone: (tenant as any).timezone || 'Asia/Ho_Chi_Minh',
      currency: (tenant as any).currency || 'VND',
      attendanceExemptRoles: tenant.attendanceExemptRoles || [],
      attendanceExemptUserIds: tenant.attendanceExemptUserIds || [],
      lowStockNotify: true,
      orderSoundAlert: true,
    };
  }

  async updateSettings(tenantId: string, dto: any) {
    const data: any = {};
    if (dto.businessName !== undefined) data.name = dto.businessName;
    if (dto.brandName !== undefined) data.brandName = dto.brandName;
    if (dto.logoUrl !== undefined) data.logoUrl = dto.logoUrl;
    if (dto.bannerUrl !== undefined) data.bannerUrl = dto.bannerUrl;
    if (dto.primaryColor !== undefined) data.primaryColor = dto.primaryColor;
    if (dto.vatRate !== undefined) data.vatRate = dto.vatRate / 100;
    if (dto.serviceCharge !== undefined) data.serviceCharge = dto.serviceCharge / 100;
    if (dto.bankCode !== undefined) data.bankCode = dto.bankCode;
    if (dto.bankAccountName !== undefined) data.bankAccountName = dto.bankAccountName;
    if (dto.bankAccountNumber !== undefined) data.bankAccountNumber = dto.bankAccountNumber;
    if (dto.qrTemplate !== undefined) data.qrTemplate = dto.qrTemplate;
    if (dto.wifiIpWhitelist !== undefined) {
      if (typeof dto.wifiIpWhitelist === 'string') {
        data.wifiIpWhitelist = dto.wifiIpWhitelist.split('\n').map(s => s.trim()).filter(Boolean);
      } else {
        data.wifiIpWhitelist = dto.wifiIpWhitelist;
      }
    }
    if (dto.phone !== undefined) data.phone = dto.phone;
    if (dto.address !== undefined) data.address = dto.address;
    if (dto.timezone !== undefined) data.timezone = dto.timezone;
    if (dto.currency !== undefined) data.currency = dto.currency;
    if (dto.attendanceExemptRoles !== undefined) data.attendanceExemptRoles = dto.attendanceExemptRoles;
    if (dto.attendanceExemptUserIds !== undefined) data.attendanceExemptUserIds = dto.attendanceExemptUserIds;

    await this.prisma.tenant.update({ where: { id: tenantId }, data });
    return this.getSettings(tenantId);
  }

  async getBillingInfo(tenantId: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { id: true, plan: true, serviceEndAt: true }
    });
    
    let config = await this.prisma.systemConfig.findUnique({ where: { key: 'plan_pricing' } });
    const pricing = config?.value || {
      BASIC: { price: 200000, maxUsers: 10, maxTables: 20 },
      PRO: { price: 500000, maxUsers: 50, maxTables: 100 },
      ENTERPRISE: { price: 1000000, maxUsers: 999, maxTables: 999 },
    };

    return { tenant, pricing };
  }

  async requestRenewal(tenantId: string, data: { months: number; amount: number; userId: string }) {
    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw new NotFoundException('Tenant not found');

    const payment = await this.prisma.paymentHistory.create({
      data: {
        tenantId,
        amount: data.amount,
        plan: tenant.plan,
        period: `${data.months} month(s)`,
        status: 'PENDING',
      }
    });

    return payment;
  }

  async addOperationalCost(tenantId: string, data: any, userId: string) {
    const now = data.month && data.year
      ? new Date(data.year, data.month - 1, 1)
      : new Date();
    const period = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    return this.prisma.operationalCost.create({
      data: {
        tenantId,
        name: data.name,
        amount: data.amount,
        category: data.category,
        period,
        note: data.note,
      },
    });
  }

  async getOperationalCosts(tenantId: string, month?: number, year?: number) {
    const where: any = { tenantId };
    if (month && year) {
      where.period = `${year}-${String(month).padStart(2, '0')}`;
    }
    const costs = await this.prisma.operationalCost.findMany({ where, orderBy: { createdAt: 'desc' } });
    const total = costs.reduce((sum, c) => sum + c.amount, 0);
    return { costs, total };
  }

  async deleteOperationalCost(tenantId: string, id: string) {
    await this.prisma.operationalCost.findFirstOrThrow({ where: { id, tenantId } });
    return this.prisma.operationalCost.delete({ where: { id } });
  }
}
