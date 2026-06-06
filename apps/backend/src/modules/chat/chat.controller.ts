import { Controller, Get, Post, Patch, Delete, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ChatService } from './chat.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, TenantId } from '../../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';

@ApiTags('chat')
@ApiBearerAuth()
@Controller('chat')
export class ChatController {
  constructor(private chatService: ChatService) {}

  @Roles(Role.STAFF)
  @Get('groups')
  @ApiOperation({ summary: 'Get my chat groups' })
  getGroups(@CurrentUser('id') userId: string, @TenantId() tenantId: string) {
    return this.chatService.getGroups(tenantId, userId);
  }

  @Roles(Role.MANAGER)
  @Post('groups')
  @ApiOperation({ summary: 'Create group chat' })
  createGroup(
    @TenantId() tenantId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: { name: string; memberIds: string[] },
  ) {
    return this.chatService.createGroup(tenantId, userId, dto);
  }

  @Roles(Role.STAFF)
  @Post('groups/dm')
  @ApiOperation({ summary: 'Open direct message with another user' })
  createDm(
    @TenantId() tenantId: string,
    @CurrentUser('id') userId: string,
    @Body() body: { targetUserId: string },
  ) {
    return this.chatService.getOrCreateDM(tenantId, userId, body.targetUserId);
  }

  @Roles(Role.STAFF)
  @Get('groups/:id/messages')
  @ApiOperation({ summary: 'Get messages in a group' })
  getMessages(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @TenantId() tenantId: string,
    @Query('page') page: string,
    @Query('limit') limit: string,
  ) {
    return this.chatService.getMessages(tenantId, id, userId, +page || 1, +limit || 50);
  }

  @Roles(Role.STAFF)
  @Post('groups/:id/messages')
  @ApiOperation({ summary: 'Send a message' })
  sendMessage(
    @Param('id') id: string,
    @TenantId() tenantId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: { content: string; fileUrl?: string; fileType?: string },
  ) {
    return this.chatService.sendMessage(tenantId, id, userId, dto.content, dto.fileUrl, dto.fileType);
  }

  @Roles(Role.STAFF)
  @Patch('groups/:id/messages/:messageId/pin')
  @ApiOperation({ summary: 'Pin or unpin a message' })
  pinMessage(
    @Param('id') id: string,
    @Param('messageId') messageId: string,
    @TenantId() tenantId: string,
    @CurrentUser('id') userId: string,
    @Body() body: { pin: boolean },
  ) {
    return this.chatService.pinMessage(tenantId, messageId, userId, body.pin ?? true);
  }

  @Roles(Role.STAFF)
  @Delete('groups/:id/messages/:messageId')
  @ApiOperation({ summary: 'Delete (soft) a message' })
  deleteMessage(
    @Param('messageId') messageId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.chatService.deleteMessage(messageId, userId);
  }

  @Roles(Role.MANAGER)
  @Post('groups/:id/members')
  @ApiOperation({ summary: 'Add member to group' })
  addMember(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() body: { userId: string },
  ) {
    return this.chatService.addMember(id, userId, body.userId);
  }

  @Roles(Role.MANAGER)
  @Delete('groups/:id/members/:targetUserId')
  @ApiOperation({ summary: 'Remove member from group' })
  removeMember(
    @Param('id') id: string,
    @Param('targetUserId') targetUserId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.chatService.removeMember(id, userId, targetUserId);
  }

  @Roles(Role.ADMIN)
  @Delete('purge-all')
  @ApiOperation({ summary: 'Clear all messages in the system (Admin only)' })
  purgeAll(@TenantId() tenantId: string) {
    return this.chatService.clearAllMessages(tenantId);
  }

  @Roles(Role.STAFF)
  @Get('groups/:id/members')
  @ApiOperation({ summary: 'Get group members' })
  getMembers(@Param('id') id: string) {
    return this.chatService.getMembers(id);
  }
}
