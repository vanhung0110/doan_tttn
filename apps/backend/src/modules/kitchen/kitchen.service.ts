import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AppGateway } from '../../gateways/app.gateway';
import { NotificationService } from '../notification/notification.service';

@Injectable()
export class KitchenService {
  constructor(
    private prisma: PrismaService,
    private gateway: AppGateway,
    private notification: NotificationService,
  ) {}

  // Get all confirmed orders visible to kitchen
  async getKitchenOrders(tenantId: string) {
    const orders = await this.prisma.order.findMany({
      where: {
        tenantId,
        status: { in: ['CONFIRMED', 'IN_PROGRESS'] },
      },
      include: {
        table: { select: { name: true } },
        items: {
          where: { status: { not: 'CANCELLED' } },
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { confirmedAt: 'asc' }, // FIFO
    });

    // Filter out orders where all items are already DONE
    return orders
      .filter(order => order.items.some(item => ['PENDING', 'COOKING'].includes(item.status)))
      .map(order => ({
        id: order.id,
        tableId: order.tableId,
        tableName: order.table.name,
        customerName: order.customerName,
        confirmedAt: order.confirmedAt,
        status: order.status,
        items: order.items.map(item => ({
          id: item.id,
          menuItemName: item.menuItemName,
          quantity: item.quantity,
          note: item.note,
          status: item.status,
          cookingAt: item.cookingAt,
          doneAt: item.doneAt,
        })),
      }));
  }

  // Update item status (PENDING → COOKING → DONE)
  async updateItemStatus(itemId: string, status: string, user: any) {
    const item = await this.prisma.orderItem.findUnique({
      where: { id: itemId },
      include: { order: { include: { table: true } } },
    });

    if (!item) throw new NotFoundException('Order item not found');
    if (item.order.tenantId !== user.tenantId) throw new ForbiddenException('Cross-tenant access');

    const validTransitions: Record<string, string[]> = {
      PENDING: ['COOKING'],
      COOKING: ['DONE'],
    };

    if (!validTransitions[item.status]?.includes(status)) {
      throw new ForbiddenException(`Cannot transition from ${item.status} to ${status}`);
    }

    const data: any = { status };
    if (status === 'COOKING') data.cookingAt = new Date();
    if (status === 'DONE') data.doneAt = new Date();

    const updated = await this.prisma.orderItem.update({
      where: { id: itemId },
      data,
    });

    if (status === 'COOKING' && item.order.status === 'CONFIRMED') {
      await this.prisma.order.update({
        where: { id: item.orderId },
        data: { status: 'IN_PROGRESS' },
      });
    }

    // Check if all items in order are done (including this one)
    const allItems = await this.prisma.orderItem.findMany({
      where: { orderId: item.orderId, status: { not: 'CANCELLED' } },
    });
    const allDone = allItems.every(i => i.status === 'DONE' || (i.id === itemId && status === 'DONE'));

    if (allDone) {
      // Notify staff that the whole order is ready
      this.gateway.emitToRole(user.tenantId, 'STAFF', 'order:ready', {
        orderId: item.orderId,
        tableName: item.order.table.name,
      });
    }

    // Notify staff when dish is done
    if (status === 'DONE') {
      this.gateway.emitToRole(user.tenantId, 'STAFF', 'dish:ready', {
        orderId: item.orderId,
        itemId,
        itemName: item.menuItemName,
        tableName: item.order?.id,
      });
      this.gateway.emitToRole(user.tenantId, 'MANAGER', 'dish:ready', {
        orderId: item.orderId,
        itemId,
        itemName: item.menuItemName,
      });
    }

    // Update customer tracking
    if (item.order.sessionToken) {
      this.gateway.emitToSession(item.order.sessionToken, 'dish:ready', {
        itemName: item.menuItemName,
        status,
      });
    }

    return updated;
  }
}
