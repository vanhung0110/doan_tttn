import { Controller, Get, Query, Res, HttpStatus } from '@nestjs/common';
import { Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Response } from 'express';
import { ExportService } from './export.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { TenantId } from '../../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';
import * as dayjs from 'dayjs';

@ApiTags('export')
@ApiBearerAuth()
@Roles(Role.MANAGER)
@Controller('export')
export class ExportController {
  constructor(private exportService: ExportService) {}

  @Get('attendance')
  @ApiOperation({ summary: 'Export attendance as Excel' })
  async exportAttendance(
    @TenantId() tenantId: string,
    @Query('month') month: number,
    @Query('year') year: number,
    @Res() res: Response,
  ) {
    const buffer = await this.exportService.exportAttendanceExcel(tenantId, +month, +year);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="chamcong-${month}-${year}.xlsx"`);
    res.status(HttpStatus.OK).send(buffer);
  }

  @Get('payroll')
  @ApiOperation({ summary: 'Export payroll as Excel' })
  async exportPayroll(
    @TenantId() tenantId: string,
    @Query('month') month: number,
    @Query('year') year: number,
    @Res() res: Response,
  ) {
    const buffer = await this.exportService.exportPayrollExcel(tenantId, +month, +year);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="luong-${month}-${year}.xlsx"`);
    res.status(HttpStatus.OK).send(buffer);
  }

  @Get('revenue')
  @ApiOperation({ summary: 'Export revenue report as Excel' })
  async exportRevenue(
    @TenantId() tenantId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Res() res: Response,
  ) {
    const buffer = await this.exportService.exportRevenueExcel(tenantId, startDate, endDate);
    const dateStr = `${dayjs(startDate).format('DDMM')}-${dayjs(endDate).format('DDMM')}`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="doanhthu-${dateStr}.xlsx"`);
    res.status(HttpStatus.OK).send(buffer);
  }

  @Roles(Role.SYSTEM_OWNER)
  @Get('payment-history')
  @ApiOperation({ summary: 'Export payment history to Excel (System Owner only)' })
  async exportPaymentHistory(@Res() res: Response) {
    const buffer = await this.exportService.exportPaymentHistory();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=payment-history.xlsx');
    res.send(buffer);
  }

  @Get('invoice/:tableId/pdf')
  @ApiOperation({ summary: 'Export invoice for a table as PDF' })
  async exportInvoicePdf(
    @TenantId() tenantId: string,
    @Param('tableId') tableId: string,
    @Res() res: Response,
  ) {
    try {
      const buffer = await this.exportService.exportInvoicePdf(tenantId, tableId);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="invoice-${tableId}.pdf"`);
      res.status(HttpStatus.OK).send(buffer);
    } catch (err: any) {
      res.status(HttpStatus.BAD_REQUEST).json({ message: err.message });
    }
  }

  @Get('monthly-summary/pdf')
  @ApiOperation({ summary: 'Export monthly summary report as PDF' })
  async exportMonthlySummaryPdf(
    @TenantId() tenantId: string,
    @Query('month') month: number,
    @Query('year') year: number,
    @Res() res: Response,
  ) {
    try {
      const buffer = await this.exportService.exportMonthlySummaryPdf(tenantId, +month, +year);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="baocao-${month}-${year}.pdf"`);
      res.status(HttpStatus.OK).send(buffer);
    } catch (err: any) {
      res.status(HttpStatus.BAD_REQUEST).json({ message: err.message });
    }
  }
}
