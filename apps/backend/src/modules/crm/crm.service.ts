import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class CrmService {
  constructor(private prisma: PrismaService) {}

  async getCustomerByPhone(tenantId: string, phone: string) {
    const customer = await this.prisma.customer.findFirst({
      where: { tenantId, phone },
    });

    const orders = await this.prisma.order.findMany({
      where: { tenantId, customerPhone: phone, status: 'COMPLETED' },
      include: {
        items: { where: { status: 'DONE' } },
        table: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    const totalSpent = orders.reduce((sum, o) => sum + o.totalAmount, 0);
    const visitCount = orders.length;
    const favoriteItems = this.getFavoriteItems(orders);

    return {
      customer,
      phone,
      totalSpent,
      visitCount,
      lastVisit: orders[0]?.createdAt || null,
      favoriteItems,
      orders: orders.map(o => ({
        id: o.id,
        date: o.createdAt,
        table: o.table.name,
        total: o.totalAmount,
        itemCount: o.items.length,
      })),
    };
  }

  async getTopCustomers(tenantId: string, limit = 20) {
    const grouped = await this.prisma.order.groupBy({
      by: ['customerPhone', 'customerName'],
      where: { tenantId, status: 'COMPLETED', customerPhone: { not: null } },
      _sum: { totalAmount: true },
      _count: true,
      orderBy: { _sum: { totalAmount: 'desc' } },
      take: limit,
    });

    return grouped.map(g => ({
      phone: g.customerPhone,
      name: g.customerName,
      totalSpent: g._sum.totalAmount || 0,
      visitCount: g._count,
    }));
  }

  async searchCustomers(tenantId: string, q: string) {
    const orders = await this.prisma.order.findMany({
      where: {
        tenantId,
        status: 'COMPLETED',
        OR: [
          { customerPhone: { contains: q } },
          { customerName: { contains: q } },
        ],
      },
      distinct: ['customerPhone'],
      select: { customerName: true, customerPhone: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
    return orders;
  }

  private getFavoriteItems(orders: any[]) {
    const counts: Record<string, { name: string; count: number }> = {};
    for (const order of orders) {
      for (const item of order.items) {
        if (!counts[item.menuItemId]) counts[item.menuItemId] = { name: item.menuItemName, count: 0 };
        counts[item.menuItemId].count += item.quantity;
      }
    }
    return Object.values(counts).sort((a, b) => b.count - a.count).slice(0, 5);
  }
}
