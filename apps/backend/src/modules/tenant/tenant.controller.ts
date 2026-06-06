import { Controller, Get, Post, Put, Patch, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TenantService } from './tenant.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Role, TenantStatus } from '@prisma/client';

@ApiTags('tenants')
@ApiBearerAuth()
@Roles(Role.SYSTEM_OWNER)
@Controller('tenants')
export class TenantController {
  constructor(private tenantService: TenantService) {}

  @Get('stats')
  @ApiOperation({ summary: 'System Owner: platform dashboard stats' })
  getStats() {
    return this.tenantService.getSystemStats();
  }

  @Get()
  @ApiOperation({ summary: 'Get all tenants' })
  findAll(@Query() filters: any) {
    return this.tenantService.getAllTenants(filters);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.tenantService.getTenantById(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create new tenant + admin account' })
  create(@Body() dto: any, @CurrentUser() user: any) {
    return this.tenantService.createTenant(dto, user);
  }

  @Post(':id/renew')
  @ApiOperation({ summary: 'Renew service for a tenant' })
  renew(
    @Param('id') id: string,
    @Body() body: { months: number; amount: number; note?: string },
    @CurrentUser() user: any,
  ) {
    return this.tenantService.renewService(id, body.months, body.amount, body.note, user);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Change tenant status (suspend/activate)' })
  changeStatus(
    @Param('id') id: string,
    @Body() body: { status: TenantStatus },
    @CurrentUser() user: any,
  ) {
    return this.tenantService.changeTenantStatus(id, body.status, user);
  }

  @Put(':id/branding')
  @ApiOperation({ summary: 'Update tenant branding (logo, color, banner)' })
  updateBranding(
    @Param('id') id: string,
    @Body() dto: { logoUrl?: string; bannerUrl?: string; primaryColor?: string; brandName?: string },
    @CurrentUser() user: any,
  ) {
    return this.tenantService.updateTenantBranding(id, dto, user);
  }
}
