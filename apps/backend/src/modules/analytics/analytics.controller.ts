import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { TenantId } from '../../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';
import * as dayjs from 'dayjs';

@ApiTags('analytics')
@ApiBearerAuth()
@Controller('analytics')
export class AnalyticsController {
  constructor(private analyticsService: AnalyticsService) {}

  @Roles(Role.MANAGER)
  @Get('today')
  @ApiOperation({ summary: 'Get today analytics overview' })
  getToday(@TenantId() tenantId: string) {
    return this.analyticsService.getTodayAnalytics(tenantId);
  }

  @Roles(Role.MANAGER)
  @Get('revenue')
  @ApiOperation({ summary: 'Get revenue report by date range' })
  async getRevenue(
    @TenantId() tenantId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('groupBy') groupBy: 'day' | 'week' | 'month',
  ) {
    try {
      const from = startDate ? new Date(startDate) : dayjs().subtract(30, 'day').toDate();
      const to = endDate ? new Date(endDate) : new Date();
      if (isNaN(from.getTime()) || isNaN(to.getTime())) throw new Error('Invalid dates');
      return await this.analyticsService.getRevenueReport(tenantId, from, to, groupBy);
    } catch (e) {
      return [];
    }
  }

  @Roles(Role.MANAGER)
  @Get('top-items')
  @ApiOperation({ summary: 'Get top selling menu items' })
  async getTopItems(
    @TenantId() tenantId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('limit') limit: number,
  ) {
    try {
      const from = startDate ? new Date(startDate) : dayjs().subtract(30, 'day').toDate();
      const to = endDate ? new Date(endDate) : new Date();
      if (isNaN(from.getTime()) || isNaN(to.getTime())) throw new Error('Invalid dates');
      return await this.analyticsService.getTopMenuItems(tenantId, from, to, +limit || 10);
    } catch (e) {
      return [];
    }
  }

  @Roles(Role.MANAGER)
  @Get('overview')
  @ApiOperation({ summary: 'Overview stats for date range — used by /dashboard/analytics' })
  async getOverview(@TenantId() tenantId: string, @Query('from') from: string, @Query('to') to: string) {
    try {
      const startDate = from ? new Date(from) : dayjs().subtract(30, 'day').toDate();
      const endDate = to ? new Date(to) : new Date();
      if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) throw new Error('Invalid dates');
      return await this.analyticsService.getOverview(tenantId, startDate, endDate);
    } catch (e) {
      return { totalRevenue: 0, revenueChange: 0, totalOrders: 0, ordersChange: 0, avgOrderValue: 0, uniqueCustomers: 0 };
    }
  }

  @Roles(Role.MANAGER)
  @Get('revenue-daily')
  @ApiOperation({ summary: 'Daily revenue data points for chart' })
  async getRevenueDaily(@TenantId() tenantId: string, @Query('from') from: string, @Query('to') to: string) {
    try {
      const startDate = from ? new Date(from) : dayjs().subtract(30, 'day').toDate();
      const endDate = to ? new Date(to) : new Date();
      if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) throw new Error('Invalid dates');
      return await this.analyticsService.getRevenueReport(tenantId, startDate, endDate, 'day');
    } catch (e) {
      return [];
    }
  }

  @Roles(Role.MANAGER)
  @Get('hourly-traffic')
  @ApiOperation({ summary: 'Hourly order traffic (avg last 30 days)' })
  getHourlyTraffic(@TenantId() tenantId: string) {
    return this.analyticsService.getHourlyTraffic(tenantId);
  }

  @Roles(Role.ADMIN, Role.MANAGER)
  @Get('financial')
  @ApiOperation({ summary: 'Full financial overview with labor + overhead costs' })
  getFinancial(
    @TenantId() tenantId: string,
    @Query('month') month: string,
    @Query('year') year: string,
  ) {
    const now = new Date();
    return this.analyticsService.getFinancialOverview(
      tenantId,
      month ? +month : now.getMonth() + 1,
      year ? +year : now.getFullYear(),
    );
  }
}
