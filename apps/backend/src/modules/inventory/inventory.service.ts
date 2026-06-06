import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { NotificationService } from '../notification/notification.service';
import { Cron, CronExpression } from '@nestjs/schedule';
import * as dayjs from 'dayjs';

@Injectable()
export class InventoryService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
    private notification: NotificationService,
  ) {}

  // ============================================================
  // INVENTORY ITEMS
  // ============================================================

  async getItems(tenantId: string, status?: string, search?: string) {
    return this.prisma.inventoryItem.findMany({
      where: {
        tenantId,
        isActive: true,
        ...(status && { status: status as any }),
        ...(search && { name: { contains: search } }),
      },
      orderBy: { name: 'asc' },
    });
  }

  async createItem(tenantId: string, userId: string, dto: {
    name: string; unit: string; category: string;
    avgCostPrice: number; sellingPrice?: number;
    minStockAlert?: number; imageUrl?: string;
  }) {
    const item = await this.prisma.inventoryItem.create({
      data: {
        tenantId,
        name: dto.name,
        unit: dto.unit,
        category: dto.category,
        avgCostPrice: dto.avgCostPrice,
        sellingPrice: dto.sellingPrice || 0,
        minStockAlert: dto.minStockAlert || 0,
        imageUrl: dto.imageUrl,
        currentStock: 0,
        status: 'IN_STOCK',
      },
    });

    await this.audit.log({ tenantId, userId, action: 'CREATE', entity: 'InventoryItem', entityId: item.id });
    return item;
  }

  async updateItem(tenantId: string, userId: string, itemId: string, dto: Partial<{
    name: string; unit: string; category: string; avgCostPrice: number;
    sellingPrice: number; minStockAlert: number; imageUrl: string;
  }>) {
    const item = await this.prisma.inventoryItem.findFirst({ where: { id: itemId, tenantId } });
    if (!item) throw new NotFoundException('Không tìm thấy mặt hàng');

    const updated = await this.prisma.inventoryItem.update({ where: { id: itemId }, data: dto });
    await this.audit.log({ tenantId, userId, action: 'UPDATE', entity: 'InventoryItem', entityId: itemId, oldData: item as any, newData: updated as any });
    return updated;
  }

  async deleteItem(tenantId: string, userId: string, itemId: string) {
    const item = await this.prisma.inventoryItem.findFirst({ where: { id: itemId, tenantId } });
    if (!item) throw new NotFoundException('Không tìm thấy mặt hàng');

    await this.prisma.inventoryItem.update({ where: { id: itemId }, data: { isActive: false } });
    await this.audit.log({ tenantId, userId, action: 'DELETE', entity: 'InventoryItem', entityId: itemId });
    return { success: true };
  }

  // ============================================================
  // IMPORT RECEIPTS
  // ============================================================

  async createImport(tenantId: string, userId: string, dto: {
    supplierId?: string;
    supplierName?: string;
    invoiceRef?: string;
    importDate: string;
    note?: string;
    lines: { inventoryItemId: string; quantity: number; unitCost: number }[];
  }) {
    // If supplierName given without supplierId, find/create supplier
    let supplierId = dto.supplierId;
    if (!supplierId && dto.supplierName) {
      const existing = await this.prisma.supplier.findFirst({ where: { tenantId, name: dto.supplierName } });
      if (existing) supplierId = existing.id;
      else {
        const created = await this.prisma.supplier.create({ data: { tenantId, name: dto.supplierName } });
        supplierId = created.id;
      }
    }

    const totalCost = dto.lines.reduce((s, l) => s + l.quantity * l.unitCost, 0);

    const importRecord = await this.prisma.inventoryImport.create({
      data: {
        tenantId,
        supplierId,
        invoiceRef: dto.invoiceRef,
        importDate: new Date(dto.importDate),
        totalCost,
        note: dto.note,
        createdById: userId,
        lines: {
          create: dto.lines.map(l => ({
            inventoryItemId: l.inventoryItemId,
            quantity: l.quantity,
            unitCost: l.unitCost,
            totalCost: l.quantity * l.unitCost,
          })),
        },
      },
      include: { lines: true, supplier: true },
    });

    // Update stock levels with weighted average cost
    await Promise.all(dto.lines.map(async line => {
      const item = await this.prisma.inventoryItem.findUnique({ where: { id: line.inventoryItemId } });
      if (!item) return;

      const newStock = item.currentStock + line.quantity;
      const newAvgCost = newStock > 0
        ? (item.currentStock * item.avgCostPrice + line.quantity * line.unitCost) / newStock
        : line.unitCost;

      const status = newStock <= 0 ? 'OUT_OF_STOCK'
        : newStock <= item.minStockAlert ? 'LOW_STOCK'
        : 'IN_STOCK';

      await this.prisma.inventoryItem.update({
        where: { id: line.inventoryItemId },
        data: { currentStock: newStock, avgCostPrice: newAvgCost, status: status as any },
      });
    }));

    await this.audit.log({ tenantId, userId, action: 'CREATE', entity: 'InventoryImport', entityId: importRecord.id });
    return importRecord;
  }

  async getImports(tenantId: string, page = 1, limit = 20) {
    const [imports, total] = await Promise.all([
      this.prisma.inventoryImport.findMany({
        where: { tenantId },
        include: { supplier: { select: { name: true } }, lines: { include: { inventoryItem: { select: { name: true, unit: true } } } } },
        orderBy: { importDate: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.inventoryImport.count({ where: { tenantId } }),
    ]);
    return { imports, total };
  }


  async getStockSummary(tenantId: string) {
    const [total, lowStock, outOfStock] = await Promise.all([
      this.prisma.inventoryItem.count({ where: { tenantId, isActive: true } }),
      this.prisma.inventoryItem.count({ where: { tenantId, status: 'LOW_STOCK' } }),
      this.prisma.inventoryItem.count({ where: { tenantId, status: 'OUT_OF_STOCK' } }),
    ]);
    return { total, lowStock, outOfStock, healthy: total - lowStock - outOfStock };
  }

  // ============================================================
  // PROPOSALS
  // ============================================================

  async createProposal(tenantId: string, userId: string, dto: {
    inventoryItemId?: string;
    type: 'CREATE' | 'UPDATE' | 'DELETE';
    data: any;
    reason?: string;
  }) {
    return this.prisma.inventoryProposal.create({
      data: {
        tenantId,
        createdById: userId,
        inventoryItemId: dto.inventoryItemId,
        type: dto.type,
        data: dto.data,
        reason: dto.reason,
      },
    });
  }

  async getProposals(tenantId: string, status?: any) {
    return this.prisma.inventoryProposal.findMany({
      where: { tenantId, ...(status && { status }) },
      include: {
        createdBy: { select: { fullName: true, role: true } },
        approvedBy: { select: { fullName: true } },
        inventoryItem: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async approveProposal(tenantId: string, adminId: string, proposalId: string, approved: boolean, note?: string) {
    const proposal = await this.prisma.inventoryProposal.findUnique({
      where: { id: proposalId },
      include: { inventoryItem: true },
    });

    if (!proposal || proposal.tenantId !== tenantId) throw new NotFoundException('Không tìm thấy đề xuất');
    if (proposal.status !== 'PENDING') throw new BadRequestException('Đề xuất đã được xử lý');

    if (!approved) {
      return this.prisma.inventoryProposal.update({
        where: { id: proposalId },
        data: { status: 'REJECTED', approvedById: adminId, approvedNote: note, approvedAt: new Date() },
      });
    }

    // Apply the change
    const data = proposal.data as any;
    if (proposal.type === 'CREATE') {
      await this.createItem(tenantId, adminId, data);
    } else if (proposal.type === 'UPDATE' && proposal.inventoryItemId) {
      await this.updateItem(tenantId, adminId, proposal.inventoryItemId, data);
    } else if (proposal.type === 'DELETE' && proposal.inventoryItemId) {
      await this.deleteItem(tenantId, adminId, proposal.inventoryItemId);
    }

    return this.prisma.inventoryProposal.update({
      where: { id: proposalId },
      data: { status: 'APPROVED', approvedById: adminId, approvedNote: note, approvedAt: new Date() },
    });
  }
}
