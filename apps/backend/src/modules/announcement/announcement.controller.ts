import { Controller, Get, Post, Body, Param, ForbiddenException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AnnouncementService } from './announcement.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, TenantId } from '../../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';

@ApiTags('announcements')
@ApiBearerAuth()
@Controller('announcements')
export class AnnouncementController {
  constructor(private announcementService: AnnouncementService) {}

  @Roles(Role.SYSTEM_OWNER, Role.ADMIN, Role.MANAGER)
  @Post()
  @ApiOperation({ summary: 'Create a new announcement' })
  create(
    @TenantId() tenantId: string | null,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') role: Role,
    @Body() dto: any,
  ) {
    return this.announcementService.create(tenantId, userId, role, dto);
  }

  @Get('active')
  @ApiOperation({ summary: 'Get active (unviewed) announcements for current user' })
  getActive(
    @TenantId() tenantId: string | null,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') role: Role,
  ) {
    return this.announcementService.getActiveAnnouncements(tenantId, userId, role);
  }

  @Get('history')
  @ApiOperation({ summary: 'Get announcement history for current user' })
  getHistory(
    @TenantId() tenantId: string | null,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') role: Role,
  ) {
    return this.announcementService.getHistory(tenantId, userId, role);
  }

  @Post(':id/view')
  @ApiOperation({ summary: 'Mark announcement as viewed' })
  markViewed(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.announcementService.markAsViewed(id, userId);
  }
}
