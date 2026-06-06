import {
  Injectable, NotFoundException, BadRequestException,
  ForbiddenException, Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationService } from '../notification/notification.service';
import { AuditService } from '../audit/audit.service';
import { AppGateway } from '../../gateways/app.gateway';
import { CreateQrOrderDto } from './dto/create-qr-order.dto';
import { CreateManualOrderDto } from './dto/create-manual-order.dto';
import { ConfirmOrderDto } from './dto/confirm-order.dto';
import { CancelOrderDto } from './dto/cancel-order.dto';
import { OrderStatus, Role, AuditAction } from '@prisma/client';
import { v4 as uuid } from 'uuid';

const CANCEL_WINDOW_MS = 2 * 60 * 1000; // 2 minutes

@Injectable()
export class OrderService {
  private readonly logger = new Logger(OrderService.name);

  constructor(
    private prisma: PrismaService,
    private notification: NotificationService,
    private audit: AuditService,
    private gateway: AppGateway,
  ) {}

  // ============================================================
  // QR ORDER (customer facing — no auth)
  // ============================================================

  async createQrOrder(qrToken: string, dto: CreateQrOrderDto) {
    const table = await this.prisma.table.findUnique({
      where: { qrToken },
      include: { tenant: true },
    });

    if (!table || table.isHidden) {
      throw new NotFoundException('Invalid QR code or table not found');
    }
    if (table.tenant.status !== 'ACTIVE') {
      throw new ForbiddenException('Restaurant is currently unavailable');
    }

    // Get or create customer
    const customer = await this.prisma.customer.upsert({
      where: { tenantId_phone: { tenantId: table.tenantId, phone: dto.phone } },
      create: { tenantId: table.tenantId, name: dto.name, phone: dto.phone, visitCount: 1 },
      update: { name: dto.name, visitCount: { increment: 1 } },
    });

    // Validate menu items
    const menuItemIds = dto.items.map(i => i.menuItemId);
    const menuItems = await this.prisma.menuItem.findMany({
      where: { id: { in: menuItemIds }, tenantId: table.tenantId, isAvailable: true, isHidden: false },
    });
    if (menuItems.length !== menuItemIds.length) {
      throw new BadRequestException('Some menu items are unavailable');
    }

    // Calculate totals
    const itemsWithPrice = dto.items.map(item => {
      const menuItem = menuItems.find(m => m.id === item.menuItemId);
      return { ...item, menuItem, subtotal: menuItem.price * item.quantity };
    });

    // Get table default items (if enabled)
    let defaultItems: any[] = [];
    if (table.defaultEnabled && table.defaultItems) {
      const defaults = table.defaultItems as { menuItemId: string; quantity: number }[];
      const defaultMenuItems = await this.prisma.menuItem.findMany({
        where: { id: { in: defaults.map(d => d.menuItemId) } },
      });
      defaultItems = defaults.map(d => ({
        menuItemId: d.menuItemId,
        quantity: d.quantity,
        note: 'Default item',
        menuItem: defaultMenuItems.find(m => m.id === d.menuItemId),
        subtotal: (defaultMenuItems.find(m => m.id === d.menuItemId)?.price || 0) * d.quantity,
      }));
    }

    const allItems = [...itemsWithPrice, ...defaultItems];
    const subtotal = allItems.reduce((sum, i) => sum + i.subtotal, 0);
    const vatAmount = subtotal * (table.tenant.vatRate || 0.1);
    const serviceCharge = subtotal * (table.tenant.serviceCharge || 0);
    const totalAmount = subtotal + vatAmount + serviceCharge;

    const sessionToken = uuid();

    const order = await this.prisma.order.create({
      data: {
        tenantId: table.tenantId,
        tableId: table.id,
        customerId: customer.id,
        customerName: dto.name,
        customerPhone: dto.phone,
        type: 'QR_ORDER',
        status: OrderStatus.PENDING_CONFIRMATION,
        note: dto.note,
        subtotal,
        vatAmount,
        serviceCharge,
        totalAmount,
        sessionToken,
        items: {
          create: allItems.map(i => ({
            menuItemId: i.menuItemId,
            menuItemName: i.menuItem.name,
            menuItemPrice: i.menuItem.price,
            quantity: i.quantity,
            note: i.note || null,
          })),
        },
      },
      include: { items: true, table: true },
    });

    // Update table status to SERVING if EMPTY
    if (table.status === 'EMPTY') {
      await this.prisma.table.update({
        where: { id: table.id },
        data: { status: 'SERVING' },
      });
    }

    // Notify staff & managers
    await this.notification.notifyNewOrder(table.tenantId, order);

    // Emit socket event to staff dashboard
    this.gateway.emitToTenant(table.tenantId, 'order:new', {
      orderId: order.id,
      tableId: table.id,
      tableName: table.name,
      customerName: dto.name,
      itemCount: order.items.length,
    });

    return { orderId: order.id, sessionToken, status: order.status };
  }

  async getOrderStatusBySession(sessionToken: string) {
    const order = await this.prisma.order.findFirst({
      where: { sessionToken },
      include: {
        items: { orderBy: { createdAt: 'asc' } },
        table: { select: { name: true } },
      },
    });
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  // ============================================================
  // STAFF / MANAGER: Confirm or Reject
  // ============================================================

  async confirmOrder(orderId: string, dto: ConfirmOrderDto, user: any) {
    const order = await this.getOrderOrFail(orderId, user.tenantId);

    if (order.status !== OrderStatus.PENDING_CONFIRMATION) {
      throw new BadRequestException('Order is not in pending state');
    }

    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        status: OrderStatus.CONFIRMED,
        confirmedById: user.id,
        confirmedAt: new Date(),
      },
      include: { items: true, table: true },
    });

    // Notify kitchen (via socket — Kitchen screen sees confirmed orders only)
    this.gateway.emitToTenant(user.tenantId, 'kitchen:order_new', {
      orderId: updated.id,
      tableId: updated.tableId,
      tableName: updated.table.name,
      customerName: updated.customerName,
      items: updated.items,
      confirmedAt: updated.confirmedAt,
    });

    // Notify customer (if session still active via socket)
    if (updated.sessionToken) {
      this.gateway.emitToSession(updated.sessionToken, 'order:confirmed', {
        orderId: updated.id,
        status: updated.status,
      });
    }

    await this.audit.log({
      tenantId: user.tenantId, userId: user.id, userRole: user.role,
      action: AuditAction.APPROVE, entity: 'Order', entityId: orderId,
    });

    // Deduct stock for all items in the order
    await Promise.all(
      updated.items.map(item =>
        this.deductStock(user.tenantId, item.menuItemId, item.quantity).catch(err => {
          this.logger.error(`Failed to deduct stock for menuItem ${item.menuItemId}`, err);
        })
      )
    );

    return updated;
  }

  async rejectOrder(orderId: string, dto: CancelOrderDto, user: any) {
    const order = await this.getOrderOrFail(orderId, user.tenantId);

    if (!['PENDING_CONFIRMATION', 'CONFIRMED'].includes(order.status)) {
      throw new BadRequestException('Cannot reject order in current state');
    }

    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        status: OrderStatus.REJECTED,
        cancelReason: dto.reason,
        cancelledAt: new Date(),
      },
    });

    // Notify customer
    if (order.sessionToken) {
      this.gateway.emitToSession(order.sessionToken, 'order:rejected', {
        orderId: order.id,
        reason: dto.reason,
      });
    }

    await this.audit.log({
      tenantId: user.tenantId, userId: user.id, userRole: user.role,
      action: AuditAction.REJECT, entity: 'Order', entityId: orderId,
      newData: { reason: dto.reason },
    });

    return updated;
  }

  async confirmAllOrders(tableId: string, user: any) {
    const pendingOrders = await this.prisma.order.findMany({
      where: { 
        tableId, 
        tenantId: user.tenantId, 
        status: OrderStatus.PENDING_CONFIRMATION 
      },
      include: { items: true, table: true }
    });

    if (pendingOrders.length === 0) return { count: 0 };

    const results = [];
    for (const order of pendingOrders) {
      const updated = await this.confirmOrder(order.id, {}, user);
      results.push(updated);
    }

    return { count: results.length };
  }

  // ============================================================
  // CANCEL ITEM (time-limited 2 min)
  // ============================================================

  async cancelOrderItem(itemId: string, reason: string, user: any) {
    const item = await this.prisma.orderItem.findUnique({
      where: { id: itemId },
      include: { order: true },
    });

    if (!item) throw new NotFoundException('Order item not found');
    if (item.order.tenantId !== user.tenantId) throw new ForbiddenException('Cross-tenant access');

    const isAdmin = [Role.ADMIN, Role.SYSTEM_OWNER].includes(user.role);
    const isManager = user.role === Role.MANAGER;
    const ageMs = Date.now() - item.createdAt.getTime();

    if (!isAdmin && !isManager) {
      if (ageMs > CANCEL_WINDOW_MS) {
        throw new ForbiddenException('Cancel window (2 minutes) has expired. Contact a manager');
      }
    }

    if (item.status === 'CANCELLED') throw new BadRequestException('Item already cancelled');

    const updated = await this.prisma.orderItem.update({
      where: { id: itemId },
      data: { status: 'CANCELLED', cancelReason: reason, cancelledAt: new Date() },
    });

    // Notify kitchen
    this.gateway.emitToTenant(item.order.tenantId, 'kitchen:item_cancelled', {
      orderId: item.orderId, itemId, itemName: item.menuItemName, reason,
    });
    await this.audit.log({
      tenantId: user.tenantId, userId: user.id, userRole: user.role,
      action: AuditAction.ORDER_CANCEL, entity: 'OrderItem', entityId: item.id,
      newData: { reason },
    });

    await this.recalculateOrder(item.orderId);

    return updated;
  }

  private async recalculateOrder(orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { items: { where: { status: { not: 'CANCELLED' } } }, tenant: true },
    });

    if (!order) return;

    let subtotal = 0;
    for (const item of order.items) {
      subtotal += item.menuItemPrice * item.quantity;
    }

    const vatAmount = subtotal * (order.tenant.vatRate || 0);
    const totalAmount = subtotal + vatAmount + (order.serviceCharge || 0) - (order.discountAmount || 0);

    await this.prisma.order.update({
      where: { id: orderId },
      data: { subtotal, vatAmount, totalAmount },
    });
  }

  // ============================================================
  // BILL & CLOSE TABLE
  // ============================================================

  // ============================================================
  // BILL & CLOSE TABLE
  // ============================================================

  async getTableBill(tableId: string, user: any) {
    const table = await this.prisma.table.findFirst({
      where: { id: tableId, tenantId: user.tenantId },
      include: { tenant: true },
    });
    if (!table) throw new NotFoundException('Table not found');

    const activeOrders = await this.prisma.order.findMany({
      where: { 
        tableId, 
        tenantId: user.tenantId, 
        status: { in: [OrderStatus.PENDING_CONFIRMATION, OrderStatus.CONFIRMED, OrderStatus.IN_PROGRESS] } 
      },
      include: { items: { where: { status: { not: 'CANCELLED' } } } },
    });

    if (activeOrders.length === 0) {
      throw new BadRequestException('No active orders for this table');
    }

    // Consolidated bill items
    const billItems: Record<string, { name: string; quantity: number; price: number; subtotal: number }> = {};
    activeOrders.forEach(order => {
      order.items.forEach(item => {
        if (!billItems[item.menuItemId]) {
          billItems[item.menuItemId] = {
            name: item.menuItemName,
            quantity: 0,
            price: item.menuItemPrice,
            subtotal: 0,
          };
        }
        billItems[item.menuItemId].quantity += item.quantity;
        billItems[item.menuItemId].subtotal += item.menuItemPrice * item.quantity;
      });
    });

    const subtotal = Object.values(billItems).reduce((sum, item) => sum + item.subtotal, 0);
    const vatRate = table.tenant.vatRate || 0.1;
    const vatAmount = subtotal * vatRate;
    const serviceCharge = subtotal * (table.tenant.serviceCharge || 0);
    const totalAmount = subtotal + vatAmount + serviceCharge;

    // Generate unique payment code
    const tableCode = table.name.replace(/\s+/g, '').toUpperCase();
    const uniqueId = uuid().slice(0, 4).toUpperCase();
    const paymentContent = `${tableCode}${uniqueId}`;

    return {
      table,
      orders: activeOrders,
      billItems: Object.values(billItems),
      subtotal,
      vatRate,
      vatAmount,
      serviceCharge,
      totalAmount,
      paymentContent,
      qrConfig: {
        bankCode: table.tenant.bankCode,
        accountName: table.tenant.bankAccountName,
        accountNumber: table.tenant.bankAccountNumber,
        qrTemplate: table.tenant.qrTemplate,
      }
    };
  }

  async confirmPayment(tableId: string, user: any) {
    const table = await this.prisma.table.findFirst({
      where: { id: tableId, tenantId: user.tenantId },
    });
    if (!table) throw new NotFoundException('Table not found');

    // Update table status to BILLING first (if not already)
    await this.prisma.table.update({
      where: { id: tableId },
      data: { status: 'BILLING' },
    });

    // Mark all active orders as COMPLETED
    await this.prisma.order.updateMany({
      where: { 
        tableId, 
        tenantId: user.tenantId, 
        status: { in: [OrderStatus.CONFIRMED, OrderStatus.IN_PROGRESS] } 
      },
      data: { 
        status: OrderStatus.COMPLETED, 
        completedAt: new Date() 
      },
    });

    // Finalize table status to CLEANING
    await this.prisma.table.update({
      where: { id: tableId },
      data: { status: 'CLEANING' },
    });

    this.gateway.emitToTenant(user.tenantId, 'table:status_changed', {
      tableId, status: 'CLEANING',
    });

    await this.audit.log({
      tenantId: user.tenantId, userId: user.id, userRole: user.role,
      action: AuditAction.UPDATE, entity: 'Table', entityId: tableId,
      newData: { status: 'CLEANING', orders: 'COMPLETED' },
    });

    return { message: 'Payment confirmed, table closed' };
  }

  async closeTable(tableId: string, user: any) {
    return this.confirmPayment(tableId, user);
  }

  // ============================================================
  // GET ORDERS
  // ============================================================

  async getOrders(tenantId: string, filters: any) {
    const { page = 1, limit = 20, status, tableId, startDate, endDate, staffId } = filters;

    const where: any = { tenantId };
    if (status) where.status = status;
    if (tableId) where.tableId = tableId;
    if (staffId) where.createdById = staffId;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    const [total, orders] = await Promise.all([
      this.prisma.order.count({ where }),
      this.prisma.order.findMany({
        where,
        include: {
          items: true,
          table: { select: { name: true } },
          createdBy: { select: { fullName: true } },
          confirmedBy: { select: { fullName: true } },
          customer: { select: { name: true, phone: true, visitCount: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: Number(limit),
      }),
    ]);

    return { total, page, limit, orders };
  }

  async getOrderById(orderId: string, tenantId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, tenantId },
      include: {
        items: { orderBy: { createdAt: 'asc' } },
        table: true,
        createdBy: { select: { fullName: true, avatarUrl: true } },
        confirmedBy: { select: { fullName: true } },
        customer: true,
      },
    });
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  async applyDiscount(orderId: string, discount: { amount?: number; percent?: number; note?: string }, user: any) {
    const order = await this.getOrderOrFail(orderId, user.tenantId);
    let discountAmount = discount.amount || 0;
    if (discount.percent) {
      discountAmount = order.subtotal * (discount.percent / 100);
    }
    const totalAmount = Math.max(0, order.subtotal + order.vatAmount + order.serviceCharge - discountAmount);
    return this.prisma.order.update({
      where: { id: orderId },
      data: { discountAmount, discountNote: discount.note, totalAmount },
    });
  }

  private async getOrderOrFail(orderId: string, tenantId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, tenantId },
      include: { items: true },
    });
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  // ============================================================
  // WAIVE (MIỄN PHÍ) — Admin/Manager only
  // ============================================================

  async waiveOrder(orderId: string, note: string, user: any) {
    const order = await this.getOrderOrFail(orderId, user.tenantId);
    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        discountAmount: order.totalAmount,
        discountNote: note || 'Miễn phí (Admin)',
        totalAmount: 0,
      },
    });
    await this.audit.log({
      tenantId: user.tenantId, userId: user.id, userRole: user.role,
      action: AuditAction.UPDATE, entity: 'Order', entityId: orderId,
      newData: { waived: true, note },
    });
    return updated;
  }

  async waiveItem(itemId: string, note: string, user: any) {
    const item = await this.prisma.orderItem.findUnique({
      where: { id: itemId },
      include: { order: true },
    });
    if (!item) throw new NotFoundException('Order item not found');
    if (item.order.tenantId !== user.tenantId) throw new ForbiddenException('Cross-tenant access');

    // Set item price to 0 by marking it with cancelReason override
    const updated = await this.prisma.orderItem.update({
      where: { id: itemId },
      data: { 
        menuItemPrice: 0,
        cancelReason: note || 'Miễn phí (Admin)',
      },
    });

    // Recalculate order total
    await this.recalculateOrder(item.orderId);

    await this.audit.log({
      tenantId: user.tenantId, userId: user.id, userRole: user.role,
      action: AuditAction.UPDATE, entity: 'OrderItem', entityId: itemId,
      newData: { waived: true, note },
    });
    return updated;
  }

  private async deductStock(tenantId: string, menuItemId: string, quantity: number) {
    // Find menu item linked recipe ingredients
    const menuItem = await this.prisma.menuItem.findFirst({
      where: { id: menuItemId, tenantId },
      include: { recipeIngredients: { include: { inventoryItem: true } } },
    });
    if (!menuItem?.recipeIngredients?.length) return; // no inventory link

    for (const recipe of menuItem.recipeIngredients) {
      const item = recipe.inventoryItem;
      const totalDeduction = quantity * recipe.quantity;
      const newStock = Math.max(0, item.currentStock - totalDeduction);
      const status = newStock <= 0 ? 'OUT_OF_STOCK'
        : newStock <= item.minStockAlert ? 'LOW_STOCK'
        : 'IN_STOCK';

      await this.prisma.inventoryItem.update({
        where: { id: item.id },
        data: { currentStock: newStock, status: status as any },
      });

      // Trigger low-stock alert if needed
      if (status !== 'IN_STOCK') {
        await this.notification.createNotification(tenantId, {
          type: 'INVENTORY_LOW',
          title: `Kho sắp hết: ${item.name}`,
        body: `${item.name} còn ${newStock} ${item.unit} (ngưỡng: ${item.minStockAlert})`,
        roles: ['ADMIN', 'MANAGER'],
      });
      }
    }
  }
}
