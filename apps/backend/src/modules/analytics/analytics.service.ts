import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import * as dayjs from 'dayjs';
import * as isoWeek from 'dayjs/plugin/isoWeek';

dayjs.extend(isoWeek as any);

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) {}

  async getTodayAnalytics(tenantId: string) {
    const today = dayjs().startOf('day').toDate();
    const todayEnd = dayjs().endOf('day').toDate();
    const yesterday = dayjs().subtract(1, 'day').startOf('day').toDate();
    const yesterdayEnd = dayjs().subtract(1, 'day').endOf('day').toDate();

    const [
      todayOrders, yesterdayOrders,
      tablesActive, inventoryAlerts,
    ] = await Promise.all([
      this.prisma.order.aggregate({
        where: { tenantId, status: 'COMPLETED', createdAt: { gte: today, lte: todayEnd } },
        _sum: { totalAmount: true },
        _count: true,
      }),
      this.prisma.order.aggregate({
        where: { tenantId, status: 'COMPLETED', createdAt: { gte: yesterday, lte: yesterdayEnd } },
        _sum: { totalAmount: true },
        _count: true,
      }),
      this.prisma.table.count({ where: { tenantId, status: 'SERVING' } }),
      this.prisma.inventoryItem.count({
        where: { tenantId, status: { in: ['LOW_STOCK', 'OUT_OF_STOCK'] } },
      }),
    ]);

    const revenueToday = todayOrders._sum.totalAmount || 0;
    const revenueYesterday = yesterdayOrders._sum.totalAmount || 0;
    const revenueChange = revenueYesterday > 0
      ? Math.round(((revenueToday - revenueYesterday) / revenueYesterday) * 100)
      : 0;

    // Hourly revenue breakdown
    const hourlyRevenue = await this.getHourlyRevenue(tenantId, today, todayEnd);

    // Top 5 menu items today
    const topItems = await this.prisma.orderItem.groupBy({
      by: ['menuItemName'],
      where: { order: { tenantId, status: 'COMPLETED', createdAt: { gte: today } } },
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take: 5,
    });

    return {
      revenueToday,
      revenueChange,
      ordersToday: todayOrders._count,
      ordersChange: 0,
      tablesActive,
      inventoryAlerts,
      hourlyRevenue,
      topItems: topItems.map(i => ({
        name: i.menuItemName,
        quantity: i._sum.quantity,
      })),
    };
  }

  async getRevenueReport(tenantId: string, startDate: Date, endDate: Date, groupBy: 'day' | 'week' | 'month' = 'day') {
    const orders = await this.prisma.order.findMany({
      where: { tenantId, status: 'COMPLETED', createdAt: { gte: startDate, lte: endDate } },
      select: { totalAmount: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    });

    const grouped: Record<string, { revenue: number; orders: number }> = {};
    for (const order of orders) {
      let key: string;
      const d = dayjs(order.createdAt);
      if (groupBy === 'day') key = d.format('YYYY-MM-DD');
      else if (groupBy === 'week') key = `${d.year()}-W${(d as any).isoWeek()}`;
      else key = d.format('YYYY-MM');

      if (!grouped[key]) grouped[key] = { revenue: 0, orders: 0 };
      grouped[key].revenue += order.totalAmount;
      grouped[key].orders += 1;
    }

    return Object.entries(grouped).map(([date, data]) => ({ date, ...data }));
  }

  async getTopMenuItems(tenantId: string, startDate: Date, endDate: Date, limit = 10) {
    const items = await this.prisma.orderItem.groupBy({
      by: ['menuItemId', 'menuItemName', 'menuItemPrice'],
      where: { order: { tenantId, status: 'COMPLETED', createdAt: { gte: startDate, lte: endDate } } },
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take: limit,
    });

    return items.map(item => ({
      menuItemId: item.menuItemId,
      name: item.menuItemName,
      totalQty: item._sum.quantity || 0,
      totalRevenue: (item._sum.quantity || 0) * item.menuItemPrice,
    }));
  }

  private async getHourlyRevenue(tenantId: string, start: Date, end: Date) {
    const orders = await this.prisma.order.findMany({
      where: { tenantId, status: 'COMPLETED', createdAt: { gte: start, lte: end } },
      select: { totalAmount: true, createdAt: true },
    });

    const hours = Array.from({ length: 24 }, (_, h) => ({
      hour: `${String(h).padStart(2, '0')}:00`,
      revenue: 0,
    }));

    for (const order of orders) {
      const h = dayjs(order.createdAt).hour();
      hours[h].revenue += order.totalAmount;
    }

    return hours;
  }

  async getOverview(tenantId: string, from: Date, to: Date) {
    const prevFrom = new Date(from.getTime() - (to.getTime() - from.getTime()));

    const [current, previous, uniqueCustomers] = await Promise.all([
      this.prisma.order.aggregate({
        where: { tenantId, status: 'COMPLETED', createdAt: { gte: from, lte: to } },
        _sum: { totalAmount: true },
        _count: true,
        _avg: { totalAmount: true },
      }),
      this.prisma.order.aggregate({
        where: { tenantId, status: 'COMPLETED', createdAt: { gte: prevFrom, lte: from } },
        _sum: { totalAmount: true },
        _count: true,
      }),
      this.prisma.order.count({
        where: { tenantId, status: 'COMPLETED', createdAt: { gte: from, lte: to }, customerPhone: { not: null } },
      }),
    ]);

    const prevRevenue = previous._sum.totalAmount || 0;
    const curRevenue = current._sum.totalAmount || 0;
    const revenueChange = prevRevenue > 0 ? Math.round(((curRevenue - prevRevenue) / prevRevenue) * 100) : 0;

    const prevOrders = previous._count || 0;
    const curOrders = current._count || 0;
    const ordersChange = prevOrders > 0 ? Math.round(((curOrders - prevOrders) / prevOrders) * 100) : 0;

    return {
      totalRevenue: curRevenue,
      revenueChange,
      totalOrders: curOrders,
      ordersChange,
      avgOrderValue: current._avg.totalAmount || 0,
      uniqueCustomers: uniqueCustomers || 0,
    };
  }

  async getHourlyTraffic(tenantId: string) {
    const thirtyDaysAgo = dayjs().subtract(30, 'day').toDate();
    const orders = await this.prisma.order.findMany({
      where: { tenantId, status: 'COMPLETED', createdAt: { gte: thirtyDaysAgo } },
      select: { createdAt: true },
    });

    const hours = Array.from({ length: 24 }, (_, h) => ({ hour: h, orders: 0 }));
    for (const order of orders) {
      const h = dayjs(order.createdAt).hour();
      hours[h].orders++;
    }
    // Average per day
    const days = Math.max(1, dayjs().diff(dayjs(thirtyDaysAgo), 'day'));
    return hours.map(h => ({ ...h, orders: Math.round(h.orders / days * 10) / 10 }));
  }

  async getFinancialOverview(tenantId: string, month: number, year: number) {
    const period = `${year}-${String(month).padStart(2, '0')}`;
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59);

    const [revenue, payrolls, costs] = await Promise.all([
      this.prisma.order.aggregate({
        where: { tenantId, status: 'COMPLETED', createdAt: { gte: startDate, lte: endDate } },
        _sum: { totalAmount: true },
      }),
      this.prisma.payroll.findMany({
        where: { tenantId, period },
        select: { netSalary: true, status: true },
      }),
      this.prisma.operationalCost.findMany({
        where: { tenantId, period },
        select: { amount: true, category: true },
      }),
    ]);

    const totalRevenue = revenue._sum.totalAmount || 0;
    const laborCost = payrolls.reduce((sum, p) => sum + p.netSalary, 0);
    const overheadCost = costs.reduce((sum, c) => sum + c.amount, 0);
    const totalCost = laborCost + overheadCost;
    const grossProfit = totalRevenue - totalCost;
    const profitMargin = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0;

    const costByCategory: Record<string, number> = {};
    costs.forEach(c => { costByCategory[c.category] = (costByCategory[c.category] || 0) + c.amount; });

    return {
      period, month, year,
      totalRevenue, laborCost, overheadCost, totalCost,
      grossProfit, profitMargin,
      costByCategory,
      payrollCount: payrolls.length,
    };
  }
}
