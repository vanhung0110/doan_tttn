import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AppGateway } from '../../gateways/app.gateway';

@Injectable()
export class ChatService {
  constructor(
    private prisma: PrismaService,
    private gateway: AppGateway,
  ) {}

  async getGroups(tenantId: string, userId: string) {
    const groups = await this.prisma.chatGroup.findMany({
      where: {
        tenantId,
        members: { some: { userId } },
      },
      include: {
        members: {
          include: { user: { select: { id: true, fullName: true, avatarUrl: true } } },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { content: true, createdAt: true, senderId: true },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    // Add unread count for each group
    return Promise.all(groups.map(async (group) => {
      const myMember = group.members.find(m => m.userId === userId);
      const lastReadAt = myMember?.lastReadAt || new Date(0);
      
      const unreadCount = await this.prisma.chatMessage.count({
        where: {
          groupId: group.id,
          createdAt: { gt: lastReadAt },
          senderId: { not: userId },
          isDeleted: false,
        },
      });

      return {
        ...group,
        unreadCount,
        myLastReadAt: lastReadAt,
      };
    }));
  }

  async markAsRead(groupId: string, userId: string) {
    return this.prisma.chatMember.update({
      where: { groupId_userId: { groupId, userId } },
      data: { lastReadAt: new Date() },
    });
  }

  async createGroup(tenantId: string, creatorId: string, dto: { name: string; memberIds: string[] }) {
    return this.prisma.chatGroup.create({
      data: {
        tenantId,
        name: dto.name,
        isDirect: false,
        createdById: creatorId,
        members: {
          create: [
            { userId: creatorId, isAdmin: true, role: 'admin', lastReadAt: new Date() },
            ...dto.memberIds.filter(id => id !== creatorId).map(id => ({ userId: id, isAdmin: false, role: 'member' })),
          ],
        },
      },
      include: { members: { include: { user: { select: { id: true, fullName: true } } } } },
    });
  }

  async getOrCreateDM(tenantId: string, userId: string, targetUserId: string) {
    // Check existing DM
    const existing = await this.prisma.chatGroup.findFirst({
      where: {
        tenantId,
        isDirect: true,
        members: { every: { userId: { in: [userId, targetUserId] } } },
      },
      include: { members: true },
    });

    if (existing && existing.members.length === 2) return existing;

    return this.prisma.chatGroup.create({
      data: {
        tenantId,
        isDirect: true,
        members: {
          create: [
            { userId, isAdmin: false, role: 'member', lastReadAt: new Date() },
            { userId: targetUserId, isAdmin: false, role: 'member' },
          ],
        },
      },
    });
  }

  async getMessages(tenantId: string, groupId: string, userId: string, page = 1, limit = 50) {
    // Verify membership
    const member = await this.prisma.chatMember.findUnique({ where: { groupId_userId: { groupId, userId } } });
    if (!member) throw new NotFoundException('Bạn không phải thành viên nhóm này');

    // Automatically mark as read when fetching messages
    await this.markAsRead(groupId, userId);

    const [messages, total] = await Promise.all([
      this.prisma.chatMessage.findMany({
        where: { groupId, isDeleted: false },
        include: { sender: { select: { id: true, fullName: true, avatarUrl: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.chatMessage.count({ where: { groupId, isDeleted: false } }),
    ]);

    return { messages: messages.reverse(), total };
  }

  async sendMessage(tenantId: string, groupId: string, senderId: string, content: string, fileUrl?: string, fileType?: string) {
    const member = await this.prisma.chatMember.findUnique({ where: { groupId_userId: { groupId, userId: senderId } } });
    if (!member) throw new NotFoundException('Bạn không phải thành viên nhóm này');

    const message = await this.prisma.chatMessage.create({
      data: { groupId, tenantId, senderId, content, fileUrl, fileType },
      include: { sender: { select: { id: true, fullName: true, avatarUrl: true } } },
    });

    // Update group updatedAt
    await this.prisma.chatGroup.update({ where: { id: groupId }, data: { updatedAt: new Date() } });
    
    // Update sender's lastReadAt
    await this.markAsRead(groupId, senderId);

    // Emit to group room
    this.gateway.emitToChatGroup(groupId, 'chat:message', message);

    return message;
  }

  async pinMessage(tenantId: string, messageId: string, userId: string, pin: boolean) {
    const msg = await this.prisma.chatMessage.findFirst({ where: { id: messageId } });
    if (!msg) throw new NotFoundException('Tin nhắn không tồn tại');

    // Check if user is group admin
    const member = await this.prisma.chatMember.findUnique({ where: { groupId_userId: { groupId: msg.groupId, userId } } });
    if (!member?.isAdmin) throw new BadRequestException('Chỉ admin nhóm mới có thể ghim tin nhắn');

    return this.prisma.chatMessage.update({ where: { id: messageId }, data: { isPinned: pin } });
  }

  async deleteMessage(messageId: string, userId: string) {
    const msg = await this.prisma.chatMessage.findFirst({ where: { id: messageId, senderId: userId } });
    if (!msg) throw new NotFoundException('Tin nhắn không tồn tại hoặc không có quyền');

    return this.prisma.chatMessage.update({ where: { id: messageId }, data: { isDeleted: true } });
  }

  async clearAllMessages(tenantId: string) {
    // Permanent delete all messages in tenant
    return this.prisma.chatMessage.deleteMany({
      where: { tenantId },
    });
  }

  async addMember(groupId: string, userId: string, newUserId: string) {
    const member = await this.prisma.chatMember.findUnique({ where: { groupId_userId: { groupId, userId } } });
    if (!member?.isAdmin) throw new BadRequestException('Chỉ admin mới có thể thêm thành viên');

    return this.prisma.chatMember.upsert({
      where: { groupId_userId: { groupId, userId: newUserId } },
      update: {},
      create: { groupId, userId: newUserId, isAdmin: false, role: 'member' },
    });
  }

  async removeMember(groupId: string, adminUserId: string, targetUserId: string) {
    const adminMember = await this.prisma.chatMember.findUnique({ where: { groupId_userId: { groupId, userId: adminUserId } } });
    if (!adminMember?.isAdmin) throw new BadRequestException('Chỉ admin mới có thể xóa thành viên');

    return this.prisma.chatMember.delete({ where: { groupId_userId: { groupId, userId: targetUserId } } });
  }

  async getMembers(groupId: string) {
    return this.prisma.chatMember.findMany({
      where: { groupId },
      include: { user: { select: { id: true, fullName: true, avatarUrl: true, role: true } } },
    });
  }
}
