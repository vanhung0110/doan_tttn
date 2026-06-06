import {
  Controller, Get, Post, Put, Patch, Delete, Body, Param,
  Query, Res, HttpStatus, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Response } from 'express';
import { TableService } from './table.service';
import { CreateTableDto } from './dto/create-table.dto';
import { UpdateTableDto } from './dto/update-table.dto';
import { Roles, QrPublic } from '../../common/decorators/roles.decorator';
import { CurrentUser, TenantId } from '../../common/decorators/current-user.decorator';
import { Role, TableStatus } from '@prisma/client';
import { ConfigService } from '@nestjs/config';

@ApiTags('tables')
@Controller('tables')
export class TableController {
  constructor(
    private tableService: TableService,
    private config: ConfigService,
  ) {}

  @QrPublic()
  @Get('qr/:qrToken')
  @ApiOperation({ summary: 'Get table info by QR token (public)' })
  getByQrToken(@Param('qrToken') qrToken: string) {
    return this.tableService.getQrByToken(qrToken);
  }

  @ApiBearerAuth()
  @Roles(Role.STAFF)
  @Get()
  @ApiOperation({ summary: 'Get all tables' })
  findAll(@TenantId() tenantId: string, @Query('includeHidden') hidden: string) {
    return this.tableService.findAll(tenantId, hidden === 'true');
  }

  @ApiBearerAuth()
  @Roles(Role.STAFF)
  @Get(':id')
  @ApiOperation({ summary: 'Get table with active order' })
  findOne(@TenantId() tenantId: string, @Param('id') id: string) {
    return this.tableService.getTableWithActiveOrder(tenantId, id);
  }

  @ApiBearerAuth()
  @Roles(Role.ADMIN, Role.MANAGER)
  @Post()
  @ApiOperation({ summary: 'Create table' })
  create(@TenantId() tenantId: string, @Body() dto: CreateTableDto, @CurrentUser('id') userId: string) {
    return this.tableService.create(tenantId, dto, userId);
  }

  @ApiBearerAuth()
  @Roles(Role.MANAGER)
  @Put(':id')
  @ApiOperation({ summary: 'Update table' })
  update(
    @TenantId() tenantId: string,
    @Param('id') id: string,
    @Body() dto: UpdateTableDto,
    @CurrentUser('role') role: string,
  ) {
    return this.tableService.update(tenantId, id, dto, role);
  }

  @ApiBearerAuth()
  @Roles(Role.ADMIN, Role.MANAGER)
  @Delete(':id')
  @ApiOperation({ summary: 'Delete table (only if no active orders)' })
  delete(@TenantId() tenantId: string, @Param('id') id: string) {
    return this.tableService.delete(tenantId, id);
  }

  @ApiBearerAuth()
  @Roles(Role.ADMIN, Role.MANAGER)
  @Post(':id/reset-qr')
  @ApiOperation({ summary: 'Reset QR token for table' })
  resetQr(@TenantId() tenantId: string, @Param('id') id: string) {
    return this.tableService.resetQr(tenantId, id);
  }

  @ApiBearerAuth()
  @Roles(Role.MANAGER)
  @Get(':id/qr.png')
  @ApiOperation({ summary: 'Download QR as PNG' })
  async downloadQrPng(@TenantId() tenantId: string, @Param('id') id: string, @Res() res: Response) {
    const baseUrl = this.config.get('app.webUrl', 'http://localhost:3000');
    const buffer = await this.tableService.generateQrPng(tenantId, id, baseUrl);
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', `attachment; filename="qr-${id}.png"`);
    res.status(HttpStatus.OK).send(buffer);
  }

  @ApiBearerAuth()
  @Roles(Role.ADMIN, Role.MANAGER)
  @Get('export/all-qr.pdf')
  @ApiOperation({ summary: 'Export all QR codes as PDF' })
  async exportAllQrPdf(@TenantId() tenantId: string, @Res() res: Response) {
    const baseUrl = this.config.get('app.webUrl', 'http://localhost:3000');
    const buffer = await this.tableService.generateAllQrsPdf(tenantId, baseUrl);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="all-qr-codes.pdf"');
    res.status(HttpStatus.OK).send(buffer);
  }

  @ApiBearerAuth()
  @Roles(Role.STAFF)
  @Patch(':id/status')
  @ApiOperation({ summary: 'Update table status' })
  updateStatus(
    @TenantId() tenantId: string,
    @Param('id') id: string,
    @Body() body: { status: TableStatus },
  ) {
    return this.tableService.updateStatus(tenantId, id, body.status);
  }

  @ApiBearerAuth()
  @Roles(Role.MANAGER, Role.ADMIN)
  @Post('merge')
  @ApiOperation({ summary: 'Merge multiple tables into one' })
  mergeTables(
    @TenantId() tenantId: string,
    @Body() body: { primaryId: string; secondaryIds: string[] },
  ) {
    return this.tableService.mergeTables(tenantId, body.primaryId, body.secondaryIds);
  }

  // [A] PATCH alias for frontend: merge sourceTable orders → targetTable
  @ApiBearerAuth()
  @Roles(Role.MANAGER, Role.ADMIN)
  @Patch(':id/merge')
  @ApiOperation({ summary: 'Merge source table orders into target table (frontend alias)' })
  async mergeTableAlias(
    @TenantId() tenantId: string,
    @Param('id') sourceId: string,
    @Body() body: { targetTableId: string },
  ) {
    return this.tableService.mergeTables(tenantId, body.targetTableId, [sourceId]);
  }
}
