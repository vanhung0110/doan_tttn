import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AppGateway } from '../../gateways/app.gateway';
import { CreateTableDto } from './dto/create-table.dto';
import { UpdateTableDto } from './dto/update-table.dto';
import { TableStatus } from '@prisma/client';
import * as QRCode from 'qrcode';
import { v4 as uuid } from 'uuid';

@Injectable()
export class TableService {
  constructor(
    private prisma: PrismaService,
    private gateway: AppGateway,
  ) {}

  async create(tenantId: string, dto: CreateTableDto, userId: string) {
    const qrToken = uuid();
    const table = await this.prisma.table.create({
      data: {
        tenantId,
        name: dto.name,
        location: dto.location,
        capacity: dto.capacity || 4,
        qrToken,
        isHidden: false,
        defaultEnabled: dto.defaultEnabled ?? false,
        defaultItems: dto.defaultItems ? JSON.parse(JSON.stringify(dto.defaultItems)) : undefined,
      },
    });
    this.gateway.emitToTenant(tenantId, 'table:created', { tableId: table.id, name: table.name });
    return table;
  }

  async findAll(tenantId: string, includeHidden = false) {
    return this.prisma.table.findMany({
      where: { tenantId, ...(includeHidden ? {} : { isHidden: false }) },
      orderBy: [{ location: 'asc' }, { name: 'asc' }],
    });
  }

  async findOne(tenantId: string, id: string) {
    const table = await this.prisma.table.findFirst({ where: { id, tenantId } });
    if (!table) throw new NotFoundException('Table not found');
    return table;
  }

  async update(tenantId: string, id: string, dto: UpdateTableDto, userRole: string) {
    const table = await this.findOne(tenantId, id);
    // Only admin can change name; manager can only update location
    if (dto.name && userRole === 'MANAGER') {
      // managers can update name too per README section 5.3
    }
    const updated = await this.prisma.table.update({
      where: { id },
      data: {
        name: dto.name,
        location: dto.location,
        capacity: dto.capacity,
        isHidden: dto.isHidden,
        defaultEnabled: dto.defaultEnabled,
        defaultItems: dto.defaultItems ? JSON.parse(JSON.stringify(dto.defaultItems)) : undefined,
      },
    });
    this.gateway.emitToTenant(tenantId, 'table:updated', { tableId: id, ...dto });
    return updated;
  }

  async delete(tenantId: string, id: string) {
    const table = await this.findOne(tenantId, id);
    const activeOrders = await this.prisma.order.count({
      where: { tableId: id, status: { in: ['PENDING_CONFIRMATION', 'CONFIRMED', 'IN_PROGRESS'] } },
    });
    if (activeOrders > 0) throw new BadRequestException('Cannot delete table with active orders');
    await this.prisma.table.delete({ where: { id } });
    return { message: 'Table deleted' };
  }

  async resetQr(tenantId: string, id: string) {
    await this.findOne(tenantId, id);
    const newToken = uuid();
    const updated = await this.prisma.table.update({ where: { id }, data: { qrToken: newToken } });
    return updated;
  }

  async getQrByToken(qrToken: string) {
    const table = await this.prisma.table.findUnique({
      where: { qrToken },
      include: { tenant: { select: { name: true, brandName: true, logoUrl: true, bannerUrl: true, primaryColor: true, status: true } } },
    });
    if (!table) throw new NotFoundException('QR invalid or table not found');
    return table;
  }

  async generateQrPng(tenantId: string, id: string, baseUrl: string): Promise<Buffer> {
    const table = await this.findOne(tenantId, id);
    const url = `${baseUrl}/order/${table.qrToken}`;
    return QRCode.toBuffer(url, {
      width: 400,
      margin: 2,
      color: { dark: '#000000', light: '#ffffff' },
    });
  }

  async generateAllQrsPdf(tenantId: string, baseUrl: string): Promise<Buffer> {
    const tables = await this.findAll(tenantId);
    // Simple PDF with all QRs (each table as a page)
    // Using raw bytes — in production use puppeteer/pdfkit
    const PDFDocument = require('pdfkit');
    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));

    for (const table of tables) {
      const url = `${baseUrl}/order/${table.qrToken}`;
      const qrDataUrl = await QRCode.toDataURL(url, { width: 200 });
      const base64Data = qrDataUrl.replace(/^data:image\/png;base64,/, '');
      const imgBuf = Buffer.from(base64Data, 'base64');

      doc.fontSize(20).text(table.name, { align: 'center' });
      if (table.location) doc.fontSize(12).fillColor('gray').text(table.location, { align: 'center' });
      doc.moveDown(0.5);
      doc.image(imgBuf, { fit: [200, 200], align: 'center' });
      doc.moveDown(0.5);
      doc.fontSize(10).fillColor('gray').text(url, { align: 'center' });
      doc.addPage();
    }
    doc.end();

    return new Promise((resolve) => {
      doc.on('end', () => resolve(Buffer.concat(chunks)));
    });
  }

  async updateStatus(tenantId: string, id: string, status: TableStatus) {
    await this.findOne(tenantId, id);
    const updated = await this.prisma.table.update({ where: { id }, data: { status } });
    this.gateway.emitToTenant(tenantId, 'table:status_changed', { tableId: id, status });
    return updated;
  }

  async mergeTables(tenantId: string, primaryId: string, secondaryIds: string[]) {
    // Migrate active orders from secondary tables to primary table
    await this.prisma.order.updateMany({
      where: {
        tenantId,
        tableId: { in: secondaryIds },
        status: { in: ['PENDING_CONFIRMATION', 'CONFIRMED', 'IN_PROGRESS'] },
      },
      data: {
        tableId: primaryId,
      },
    });

    // Reset secondary tables to EMPTY
    await this.prisma.table.updateMany({
      where: { id: { in: secondaryIds }, tenantId },
      data: { status: 'EMPTY' },
    });

    // Mark primary table as SERVING
    const primaryTable = await this.prisma.table.update({
      where: { id: primaryId },
      data: { status: 'SERVING' },
    });

    // Notify clients about table status changes
    for (const id of secondaryIds) {
      this.gateway.emitToTenant(tenantId, 'table:status_changed', { tableId: id, status: 'EMPTY' });
    }
    this.gateway.emitToTenant(tenantId, 'table:status_changed', { tableId: primaryId, status: 'SERVING' });

    return primaryTable;
  }

  async getTableWithActiveOrder(tenantId: string, id: string) {
    const table = await this.prisma.table.findFirst({
      where: { id, tenantId },
      include: {
        orders: {
          where: { status: { in: ['PENDING_CONFIRMATION', 'CONFIRMED', 'IN_PROGRESS'] } },
          include: {
            items: { where: { status: { not: 'CANCELLED' } } },
            createdBy: { select: { fullName: true } },
          },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });
    if (!table) throw new NotFoundException('Table not found');
    return table;
  }
}
