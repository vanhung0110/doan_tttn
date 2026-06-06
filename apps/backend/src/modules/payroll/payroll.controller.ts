import { Controller, Get, Post, Patch, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PayrollService } from './payroll.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, TenantId } from '../../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';

@ApiTags('payroll')
@ApiBearerAuth()
@Controller('payroll')
export class PayrollController {
  constructor(private payrollService: PayrollService) {}

  @Roles(Role.ADMIN, Role.MANAGER)
  @Post('calculate')
  @ApiOperation({ summary: 'Calculate payroll for a month (creates DRAFT records)' })
  calculate(@TenantId() tenantId: string, @Body() body: { month: number; year: number; userId?: string }) {
    return this.payrollService.calculatePayroll(tenantId, body.month, body.year, body.userId);
  }

  @Roles(Role.ADMIN, Role.MANAGER)
  @Get()
  @ApiOperation({ summary: 'Get payroll list for a month' })
  getList(@TenantId() tenantId: string, @Query('month') month: number, @Query('year') year: number) {
    return this.payrollService.getPayrollList(tenantId, +month, +year);
  }

  @Roles(Role.ADMIN, Role.MANAGER)
  @Patch(':id/adjust')
  @ApiOperation({ summary: 'Manually adjust payroll amount' })
  adjust(
    @TenantId() tenantId: string,
    @Param('id') id: string,
    @Body() data: { manualAdj?: number; manualNote?: string },
  ) {
    return this.payrollService.adjustPayroll(tenantId, id, data);
  }

  @Roles(Role.ADMIN)
  @Post('confirm')
  @ApiOperation({ summary: 'Confirm and lock payroll for a month' })
  confirm(@TenantId() tenantId: string, @Body() body: { month: number; year: number }, @CurrentUser('id') userId: string) {
    return this.payrollService.confirmPayroll(tenantId, body.month, body.year, userId);
  }

  @Roles(Role.STAFF, Role.KITCHEN, Role.OTHER)
  @Get('my-history')
  @ApiOperation({ summary: 'Get my payroll history (Staff/Kitchen/Other)' })
  myHistory(@TenantId() tenantId: string, @CurrentUser('id') userId: string) {
    return this.payrollService.getPayrollHistory(tenantId, userId);
  }
}
