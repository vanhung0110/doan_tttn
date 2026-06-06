import { Controller, Get, Post, Put, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { MenuService } from './menu.service';
import { CreateMenuCategoryDto, UpdateMenuCategoryDto } from './dto/menu-category.dto';
import { CreateMenuItemDto, UpdateMenuItemDto } from './dto/menu-item.dto';
import { Roles, QrPublic } from '../../common/decorators/roles.decorator';
import { CurrentUser, TenantId } from '../../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';

@ApiTags('menu')
@Controller('menu')
export class MenuController {
  constructor(private menuService: MenuService) {}

  // Public menu for QR order
  @QrPublic()
  @Get()
  @ApiOperation({ summary: 'Get public menu by QR token' })
  getPublicMenu(@Query('qrToken') qrToken: string) {
    return this.menuService.getPublicMenu(qrToken);
  }

  // Dashboard full menu
  @ApiBearerAuth()
  @Roles(Role.STAFF)
  @Get('dashboard')
  @ApiOperation({ summary: 'Get dashboard menu (categories and items)' })
  getDashboardMenu(@TenantId() tenantId: string) {
    return this.menuService.getDashboardMenu(tenantId);
  }

  // Categories
  @ApiBearerAuth()
  @Roles(Role.STAFF)
  @Get('categories')
  getCategories(@TenantId() tenantId: string) {
    return this.menuService.getCategories(tenantId);
  }

  @ApiBearerAuth()
  @Roles(Role.ADMIN, Role.MANAGER)
  @Post('categories')
  createCategory(@TenantId() tenantId: string, @Body() dto: CreateMenuCategoryDto) {
    return this.menuService.createCategory(tenantId, dto);
  }

  @ApiBearerAuth()
  @Roles(Role.ADMIN, Role.MANAGER)
  @Put('categories/:id')
  updateCategory(@TenantId() tenantId: string, @Param('id') id: string, @Body() dto: UpdateMenuCategoryDto) {
    return this.menuService.updateCategory(tenantId, id, dto);
  }

  @ApiBearerAuth()
  @Roles(Role.ADMIN, Role.MANAGER)
  @Delete('categories/:id')
  deleteCategory(@TenantId() tenantId: string, @Param('id') id: string) {
    return this.menuService.deleteCategory(tenantId, id);
  }

  // Items
  @ApiBearerAuth()
  @Roles(Role.STAFF)
  @Get('items')
  getItems(@TenantId() tenantId: string, @Query() filters: any) {
    return this.menuService.getItems(tenantId, filters);
  }

  @ApiBearerAuth()
  @Roles(Role.ADMIN, Role.MANAGER)
  @Post('items')
  createItem(@TenantId() tenantId: string, @Body() dto: CreateMenuItemDto) {
    return this.menuService.createItem(tenantId, dto);
  }

  @ApiBearerAuth()
  @Roles(Role.ADMIN, Role.MANAGER)
  @Put('items/:id')
  updateItem(@TenantId() tenantId: string, @Param('id') id: string, @Body() dto: UpdateMenuItemDto) {
    return this.menuService.updateItem(tenantId, id, dto);
  }

  @ApiBearerAuth()
  @Roles(Role.ADMIN, Role.MANAGER)
  @Patch('items/:id/toggle-availability')
  toggleAvailability(@TenantId() tenantId: string, @Param('id') id: string) {
    return this.menuService.toggleAvailability(tenantId, id);
  }

  @ApiBearerAuth()
  @Roles(Role.ADMIN, Role.MANAGER)
  @Delete('items/:id')
  deleteItem(@TenantId() tenantId: string, @Param('id') id: string) {
    return this.menuService.deleteItem(tenantId, id);
  }

  @ApiBearerAuth()
  @Roles(Role.ADMIN, Role.MANAGER)
  @Post('items/reorder')
  reorderItems(@TenantId() tenantId: string, @Body() body: { items: { id: string; sortOrder: number }[] }) {
    return this.menuService.reorderItems(tenantId, body.items);
  }
}
