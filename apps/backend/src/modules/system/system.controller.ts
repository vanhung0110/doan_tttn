import { Controller, Get, Post, Put, Patch, Body, Param, UseGuards, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SystemService } from './system.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Role, LeadStatus } from '@prisma/client';

@ApiTags('system')
@ApiBearerAuth()
@Roles(Role.SYSTEM_OWNER)
@Controller('system')
export class SystemController {
  constructor(private readonly systemService: SystemService) {}

  @Get('tenants/:tenantId/users')
  @ApiOperation({ summary: 'Get all users of a specific tenant' })
  getTenantUsers(@Param('tenantId') tenantId: string) {
    return this.systemService.getTenantUsers(tenantId);
  }

  @Post('users/:userId/reset-password')
  @ApiOperation({ summary: 'Force reset password for a user and return the new password' })
  resetUserPassword(
    @Param('userId') userId: string,
    @Body() body: { newPassword?: string },
    @CurrentUser() admin: any
  ) {
    return this.systemService.resetUserPassword(userId, body.newPassword, admin);
  }

  @Get('payments/pending')
  @ApiOperation({ summary: 'Get all pending payment requests' })
  getPendingPayments(@Query() filters: any) {
    return this.systemService.getPendingPayments(filters);
  }

  @Patch('payments/:id/approve')
  @ApiOperation({ summary: 'Approve a payment request' })
  approvePayment(@Param('id') id: string, @CurrentUser() admin: any) {
    return this.systemService.approvePayment(id, admin);
  }

  @Patch('payments/:id/reject')
  @ApiOperation({ summary: 'Reject a payment request' })
  rejectPayment(@Param('id') id: string, @CurrentUser() admin: any) {
    return this.systemService.rejectPayment(id, admin);
  }

  @Get('config/pricing')
  @ApiOperation({ summary: 'Get system pricing config' })
  getPricingConfig() {
    return this.systemService.getPricingConfig();
  }

  @Put('config/pricing')
  @ApiOperation({ summary: 'Update system pricing config' })
  updatePricingConfig(@Body() body: any, @CurrentUser() admin: any) {
    return this.systemService.updatePricingConfig(body, admin);
  }

  @Post('notifications/broadcast')
  @ApiOperation({ summary: 'Send system broadcast notification' })
  sendBroadcast(@Body() body: { title: string; message: string; targetTenantId?: string }, @CurrentUser() admin: any) {
    return this.systemService.sendBroadcast(body.title, body.message, body.targetTenantId, admin);
  }

  @Get('leads')
  @ApiOperation({ summary: 'Get all leads (System Owner only)' })
  getLeads(@Query() filters: any) {
    return this.systemService.getLeads(filters);
  }

  @Patch('leads/:id/status')
  @ApiOperation({ summary: 'Update status of a lead (System Owner only)' })
  updateLeadStatus(
    @Param('id') id: string,
    @Body() body: { status: LeadStatus },
    @CurrentUser() admin: any
  ) {
    return this.systemService.updateLeadStatus(id, body.status, admin);
  }

  @Get('platform-analytics')
  @ApiOperation({ summary: 'Get platform analytics (System Owner only)' })
  getPlatformAnalytics() {
    return this.systemService.getPlatformAnalytics();
  }
}
