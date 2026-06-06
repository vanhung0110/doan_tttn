import { Injectable, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AppGateway } from '../../gateways/app.gateway';
import { Role } from '@prisma/client';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class AnnouncementService {
  constructor(
    private prisma: PrismaService,
    private gateway: AppGateway,
  ) {}

  async create(tenantId: string | null, senderId: string, senderRole: Role, dto: any) {
    // Check permissions
    if (senderRole === Role.SYSTEM_OWNER) {
      // System Owner can send to specific tenant or globally
    } else if (senderRole === Role.ADMIN || senderRole === Role.MANAGER) {
      // Must have tenantId and can only send to own tenant
      if (!tenantId) throw new ForbiddenException('Bạn phải thuộc một doanh nghiệp');
    } else {
      throw new ForbiddenException('Bạn không có quyền đăng thông báo');
    }

    try {
      const scheduledDate = dto.scheduledAt ? new Date(dto.scheduledAt) : null;
      const isScheduled = scheduledDate && scheduledDate.getTime() > Date.now();

      const announcement = await this.prisma.announcement.create({
        data: {
          tenantId,
          senderId,
          title: dto.title,
          content: dto.content,
          imageUrl: dto.imageUrl,
          targetRoles: dto.targetRoles || null,
          isSystem: senderRole === Role.SYSTEM_OWNER && !tenantId,
          scheduledAt: isScheduled ? scheduledDate : null,
          sentAt: isScheduled ? null : new Date(),
        },
        include: {
          sender: { select: { id: true, fullName: true, avatarUrl: true, role: true } },
        },
      });

      // Real-time notification (Only send immediately if not scheduled)
      if (!isScheduled) {
        this.broadcastAnnouncement(announcement, dto.targetRoles);
      }

      return announcement;
    } catch (error) {
      console.error('CRITICAL: Failed to create announcement:', error);
      throw error;
    }
  }

  private broadcastAnnouncement(announcement: any, targetRolesDto?: any) {
    if (announcement.isSystem) {
      // Send to all
      this.gateway.server.emit('announcement:new', announcement);
    } else if (announcement.tenantId) {
      const targetRoles = (targetRolesDto || announcement.targetRoles) as string[];
      if (targetRoles && targetRoles.length > 0) {
        // Send to specific roles in tenant
        targetRoles.forEach(role => {
          this.gateway.emitToRole(announcement.tenantId, role, 'announcement:new', announcement);
        });
      } else {
        // Send to all in tenant
        this.gateway.emitToTenant(announcement.tenantId, 'announcement:new', announcement);
      }
    }
  }

  // [F] Cron job to process scheduled announcements every minute
  @Cron(CronExpression.EVERY_MINUTE)
  async handleScheduledAnnouncements() {
    try {
      const now = new Date();
      const pendingAnnouncements = await this.prisma.announcement.findMany({
        where: {
          scheduledAt: { lte: now },
          sentAt: null,
        },
        include: {
          sender: { select: { id: true, fullName: true, avatarUrl: true, role: true } },
        },
      });

      if (pendingAnnouncements.length === 0) return;

      for (const ann of pendingAnnouncements) {
        // Send announcement
        this.broadcastAnnouncement(ann);

        // Update sentAt
        await this.prisma.announcement.update({
          where: { id: ann.id },
          data: { sentAt: now },
        });
      }
    } catch (error) {
      console.error('CRITICAL: Scheduled announcements cron failed:', error);
    }
  }

  async getActiveAnnouncements(tenantId: string | null, userId: string, role: Role) {
    // Announcements for this user:
    // 1. System announcements (tenantId is null)
    // 2. Tenant announcements (matching tenantId)
    // AND matching user's role if targetRoles is specified
    // AND already sent (sentAt is not null)
    
    const announcements = await this.prisma.announcement.findMany({
      where: {
        OR: [
          { isSystem: true },
          { tenantId: tenantId || undefined },
        ],
        sentAt: { not: null },
      },
      include: {
        sender: { select: { id: true, fullName: true, avatarUrl: true, role: true } },
        views: { where: { userId } },
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    // Filter by roles and exclude viewed
    return announcements.filter(a => {
      // Exclude viewed
      if (a.views.length > 0) return false;
      
      // Filter by role
      const targetRoles = a.targetRoles as string[];
      if (targetRoles && targetRoles.length > 0) {
        return targetRoles.includes(role);
      }
      
      return true;
    });
  }

  async getHistory(tenantId: string | null, userId: string, role: Role) {
    const announcements = await this.prisma.announcement.findMany({
      where: {
        OR: [
          { isSystem: true },
          { tenantId: tenantId || undefined },
        ],
        sentAt: { not: null },
      },
      include: {
        sender: { select: { id: true, fullName: true, avatarUrl: true, role: true } },
        views: { where: { userId } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    // Filter only by role, but don't exclude viewed
    return announcements.filter(a => {
      const targetRoles = a.targetRoles as string[];
      if (targetRoles && targetRoles.length > 0) {
        return targetRoles.includes(role);
      }
      return true;
    });
  }

  async markAsViewed(announcementId: string, userId: string) {
    return this.prisma.announcementView.upsert({
      where: { announcementId_userId: { announcementId, userId } },
      update: {},
      create: { announcementId, userId },
    });
  }
}
