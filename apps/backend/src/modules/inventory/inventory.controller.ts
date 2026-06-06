import { Controller, Get, Post, Put, Delete, Body, Param, Query, Patch } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { InventoryService } from './inventory.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, TenantId } from '../../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';

@ApiTags('inventory')
@ApiBearerAuth()
@Controller('inventory')
export class InventoryController {
  constructor(private inventoryService: InventoryService) {}

  @Roles(Role.MANAGER)
  @Get()
  getItems(@TenantId() tenantId: string, @Query('status') status?: string, @Query('search') search?: string) {
    return this.inventoryService.getItems(tenantId, status, search);
  }

  @Roles(Role.ADMIN)
  @Post()
  createItem(@TenantId() tenantId: string, @CurrentUser('id') userId: string, @Body() dto: any) {
    return this.inventoryService.createItem(tenantId, userId, dto);
  }

  @Roles(Role.ADMIN)
  @Put(':id')
  updateItem(@TenantId() tenantId: string, @Param('id') id: string, @CurrentUser('id') userId: string, @Body() dto: any) {
    return this.inventoryService.updateItem(tenantId, userId, id, dto);
  }

  @Roles(Role.ADMIN)
  @Delete(':id')
  deleteItem(@TenantId() tenantId: string, @Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.inventoryService.deleteItem(tenantId, userId, id);
  }

  @Roles(Role.MANAGER)
  @Post('imports')
  @ApiOperation({ summary: 'Create import receipt — updates stock immediately' })
  createImport(@TenantId() tenantId: string, @CurrentUser('id') userId: string, @Body() dto: any) {
    return this.inventoryService.createImport(tenantId, userId, dto);
  }

  @Roles(Role.MANAGER)
  @Get('imports')
  getImports(@TenantId() tenantId: string, @Query('page') page: string, @Query('limit') limit: string) {
    return this.inventoryService.getImports(tenantId, +page || 1, +limit || 20);
  }

  @Roles(Role.MANAGER)
  @Get('summary')
  getSummary(@TenantId() tenantId: string) {
    return this.inventoryService.getStockSummary(tenantId);
  }

  // --- Proposals ---

  @Roles(Role.MANAGER)
  @Post('proposals')
  @ApiOperation({ summary: 'Manager proposes a change' })
  proposeChange(@TenantId() tenantId: string, @CurrentUser('id') userId: string, @Body() dto: any) {
    return this.inventoryService.createProposal(tenantId, userId, dto);
  }

  @Roles(Role.ADMIN, Role.MANAGER)
  @Get('proposals')
  getProposals(@TenantId() tenantId: string, @Query('status') status?: any) {
    return this.inventoryService.getProposals(tenantId, status);
  }

  @Roles(Role.ADMIN)
  @Patch('proposals/:id/approve')
  approveProposal(
    @TenantId() tenantId: string,
    @Param('id') id: string,
    @CurrentUser('id') adminId: string,
    @Body() body: { approved: boolean; note?: string },
  ) {
    return this.inventoryService.approveProposal(tenantId, adminId, id, body.approved, body.note);
  }
}
