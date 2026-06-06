import { Controller, Get, Put, Body, Post, Delete, Param, Query } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { SettingsService } from './settings.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { TenantId, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';

@ApiTags('settings')
@ApiBearerAuth()
@Controller('settings')
export class SettingsController {
  constructor(private settingsService: SettingsService) {}

  @Roles(Role.MANAGER)
  @Get()
  getSettings(@TenantId() tenantId: string) {
    return this.settingsService.getSettings(tenantId);
  }

  @Roles(Role.ADMIN)
  @Put()
  updateSettings(@TenantId() tenantId: string, @Body() dto: any) {
    return this.settingsService.updateSettings(tenantId, dto);
  }

  @Roles(Role.ADMIN)
  @Get('billing-info')
  getBillingInfo(@TenantId() tenantId: string) {
    return this.settingsService.getBillingInfo(tenantId);
  }

  @Roles(Role.ADMIN)
  @Post('billing/request-renewal')
  requestRenewal(
    @TenantId() tenantId: string, 
    @Body() dto: { months: number; amount: number },
    @CurrentUser() user: any
  ) {
    return this.settingsService.requestRenewal(tenantId, { ...dto, userId: user.id });
  }

  @Roles(Role.ADMIN, Role.MANAGER)
  @Post('costs')
  addCost(
    @TenantId() tenantId: string,
    @Body() body: { name: string; amount: number; category: string; note?: string; month?: number; year?: number },
    @CurrentUser() user: any,
  ) {
    return this.settingsService.addOperationalCost(tenantId, body, user.id);
  }

  @Roles(Role.ADMIN, Role.MANAGER)
  @Get('costs')
  getCosts(
    @TenantId() tenantId: string,
    @Query('month') month: string,
    @Query('year') year: string,
  ) {
    return this.settingsService.getOperationalCosts(tenantId, month ? +month : undefined, year ? +year : undefined);
  }

  @Roles(Role.ADMIN)
  @Delete('costs/:id')
  deleteCost(@TenantId() tenantId: string, @Param('id') id: string) {
    return this.settingsService.deleteOperationalCost(tenantId, id);
  }
}
