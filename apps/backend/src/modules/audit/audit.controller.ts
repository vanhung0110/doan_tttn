import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AuditService } from './audit.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, TenantId } from '../../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';

@ApiTags('audit')
@ApiBearerAuth()
@Controller('audit')
export class AuditController {
  constructor(private auditService: AuditService) {}

  @Roles(Role.ADMIN, Role.SYSTEM_OWNER)
  @Get()
  @ApiOperation({ summary: 'Get audit logs' })
  getLogs(@TenantId() tenantId: string, @Query() filters: any, @CurrentUser() user: any) {
    // System owner can see everything, or filter by a specific tenant
    const targetTenantId = user.role === Role.SYSTEM_OWNER ? (filters.tenantId || null) : tenantId;
    return this.auditService.getLogs(targetTenantId, filters);
  }
}
