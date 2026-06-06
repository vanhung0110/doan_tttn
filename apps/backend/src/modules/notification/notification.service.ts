import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AppGateway } from '../../gateways/app.gateway';

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    private prisma: PrismaService,
  ) {}

  async notifyNewOrder(tenantId: string, order: any) {
    // Get staff and manager FCM tokens
    const users = await this.prisma.user.findMany({
      where: { tenantId, role: { in: ['STAFF', 'MANAGER'] }, isActive: true, fcmToken: { not: null } },
      select: { id: true, fcmToken: true, role: true },
    });

    // Create notification record
    const notification = await this.prisma.notification.create({
      data: {
        tenantId,
        type: 'ORDER_NEW',
        title: `🛎️ Đơn mới - Bàn ${order.table?.name || ''}`,
        body: `Khách ${order.customerName} vừa đặt ${order.items?.length || 0} món`,
        data: { orderId: order.id, tableId: order.tableId },
        sentAt: new Date(),
        recipients: {
          create: users.map(u => ({ userId: u.id })),
        },
      },
    });

    // FCM push (fire and forget)
    this.sendFcmToUsers(users.map(u => u.fcmToken), {
      title: notification.title,
      body: notification.body,
      data: { type: 'ORDER_NEW', orderId: order.id },
    }).catch(err => this.logger.error('FCM send failed', err));

    return notification;
  }

  async notifyAdminNewDevice(user: any, ip: string, deviceId: string) {
    const admins = await this.prisma.user.findMany({
      where: { tenantId: user.tenantId, role: 'ADMIN', isActive: true },
      select: { id: true, fcmToken: true },
    });

    if (admins.length === 0) return;

    await this.prisma.notification.create({
      data: {
        tenantId: user.tenantId,
        type: 'DEVICE_UNKNOWN',
        title: `⚠️ Đăng nhập thiết bị mới`,
        body: `${user.fullName} đăng nhập từ thiết bị mới - IP: ${ip}`,
        data: { userId: user.id, ip, deviceId },
        sentAt: new Date(),
        recipients: { create: admins.map(a => ({ userId: a.id })) },
      },
    });
  }

  async sendFcmToUsers(tokens: string[], payload: { title: string; body: string; data?: any }) {
    const validTokens = tokens.filter(Boolean);
    if (validTokens.length === 0) return;
    // FCM implementation goes here (firebase-admin)
    this.logger.log(`Would send FCM to ${validTokens.length} devices: ${payload.title}`);
  }

  async getUserNotifications(userId: string, page = 1, limit = 20) {
    const [total, notifications] = await Promise.all([
      this.prisma.userNotification.count({ where: { userId } }),
      this.prisma.userNotification.findMany({
        where: { userId },
        include: { notification: true },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return { total, page, limit, notifications };
  }

  async markAsRead(notificationId: string, userId: string) {
    return this.prisma.userNotification.update({
      where: { notificationId_userId: { notificationId, userId } },
      data: { isRead: true, readAt: new Date() },
    });
  }

  async createNotification(tenantId: string, opts: {
    type: string; title: string; body: string;
    roles?: string[]; data?: any;
  }) {
    // Find target users by role
    const users = await this.prisma.user.findMany({
      where: {
        tenantId,
        isActive: true,
        ...(opts.roles && { role: { in: opts.roles as any } }),
      },
      select: { id: true, fcmToken: true },
    });

    const notification = await this.prisma.notification.create({
      data: {
        tenantId,
        type: opts.type as any,
        title: opts.title,
        body: opts.body,
        data: opts.data,
        sentAt: new Date(),
        recipients: { create: users.map(u => ({ userId: u.id })) },
      },
    });

    this.sendFcmToUsers(users.map(u => u.fcmToken), { title: opts.title, body: opts.body, data: opts.data })
      .catch(e => this.logger.error('FCM failed', e));

    return notification;
  }
}
