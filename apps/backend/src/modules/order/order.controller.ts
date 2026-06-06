import {
  Controller, Get, Post, Body, Param, Patch, Query,
  UseGuards, HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { OrderService } from './order.service';
import { CreateQrOrderDto } from './dto/create-qr-order.dto';
import { CreateManualOrderDto } from './dto/create-manual-order.dto';
import { ConfirmOrderDto, CancelOrderDto } from './dto/confirm-order.dto';
import { Public, QrPublic, Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, TenantId } from '../../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';
import { IpWhitelistGuard } from '../../common/guards/ip-whitelist.guard';

@ApiTags('orders')
@Controller('orders')
export class OrderController {
  constructor(private orderService: OrderService) {}

  // QR Order from customer (no auth)
  @QrPublic()
  @Post('qr/:qrToken')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Customer submits QR order' })
  createQrOrder(@Param('qrToken') qrToken: string, @Body() dto: CreateQrOrderDto) {
    return this.orderService.createQrOrder(qrToken, dto);
  }

  // Customer tracks order status
  @QrPublic()
  @Get('session/:sessionToken/status')
  @ApiOperation({ summary: 'Customer tracks order status' })
  getOrderStatus(@Param('sessionToken') sessionToken: string) {
    return this.orderService.getOrderStatusBySession(sessionToken);
  }

  // Staff creates manual order
  @ApiBearerAuth()
  @Roles(Role.STAFF, Role.MANAGER, Role.ADMIN)
  @UseGuards(IpWhitelistGuard)
  @Post('manual')
  @ApiOperation({ summary: 'Staff creates manual order' })
  createManualOrder(@Body() dto: CreateManualOrderDto, @CurrentUser() user: any) {
    return this.orderService.createQrOrder(dto.tableId, { ...dto, items: dto.items } as any);
  }

  // Get orders list
  @ApiBearerAuth()
  @Roles(Role.STAFF, Role.MANAGER, Role.ADMIN)
  @Get()
  @ApiOperation({ summary: 'Get orders list with filters' })
  getOrders(@TenantId() tenantId: string, @Query() filters: any) {
    return this.orderService.getOrders(tenantId, filters);
  }

  // Get single order
  @ApiBearerAuth()
  @Roles(Role.STAFF)
  @Get(':id')
  @ApiOperation({ summary: 'Get order by ID' })
  getOrder(@Param('id') id: string, @TenantId() tenantId: string) {
    return this.orderService.getOrderById(id, tenantId);
  }

  // Confirm order (Staff/Manager)
  @ApiBearerAuth()
  @Roles(Role.STAFF, Role.MANAGER, Role.ADMIN)
  @UseGuards(IpWhitelistGuard)
  @Patch(':id/confirm')
  @ApiOperation({ summary: 'Confirm order and send to kitchen' })
  confirmOrder(@Param('id') id: string, @Body() dto: ConfirmOrderDto, @CurrentUser() user: any) {
    return this.orderService.confirmOrder(id, dto, user);
  }

  // Reject order
  @ApiBearerAuth()
  @Roles(Role.STAFF, Role.MANAGER, Role.ADMIN)
  @Patch(':id/reject')
  @ApiOperation({ summary: 'Reject order' })
  rejectOrder(@Param('id') id: string, @Body() dto: CancelOrderDto, @CurrentUser() user: any) {
    return this.orderService.rejectOrder(id, dto, user);
  }

  // Cancel item
  @ApiBearerAuth()
  @Roles(Role.STAFF)
  @Patch('items/:itemId/cancel')
  @ApiOperation({ summary: 'Cancel order item (2-min window for staff)' })
  cancelItem(
    @Param('itemId') itemId: string,
    @Body() body: { reason?: string },
    @CurrentUser() user: any,
  ) {
    return this.orderService.cancelOrderItem(itemId, body.reason, user);
  }

  // Close table (bill paid)
  @ApiBearerAuth()
  @Roles(Role.STAFF, Role.MANAGER, Role.ADMIN)
  @Get('tables/:tableId/bill')
  @ApiOperation({ summary: 'Get consolidated bill for a table' })
  getTableBill(@Param('tableId') tableId: string, @CurrentUser() user: any) {
    return this.orderService.getTableBill(tableId, user);
  }

  // Confirm all orders for a table
  @ApiBearerAuth()
  @Roles(Role.STAFF, Role.MANAGER, Role.ADMIN)
  @UseGuards(IpWhitelistGuard)
  @Patch('tables/:tableId/confirm-all')
  @ApiOperation({ summary: 'Confirm all pending orders for a table' })
  confirmAllOrders(@Param('tableId') tableId: string, @CurrentUser() user: any) {
    return this.orderService.confirmAllOrders(tableId, user);
  }

  // Close table (bill paid)
  @ApiBearerAuth()
  @Roles(Role.STAFF, Role.MANAGER, Role.ADMIN)
  @UseGuards(IpWhitelistGuard)
  @Post('tables/:tableId/close')
  @ApiOperation({ summary: 'Close table after payment' })
  closeTable(@Param('tableId') tableId: string, @CurrentUser() user: any) {
    return this.orderService.closeTable(tableId, user);
  }

  // Apply discount (Admin/Manager only)
  @ApiBearerAuth()
  @Roles(Role.MANAGER, Role.ADMIN)
  @Patch(':id/discount')
  @ApiOperation({ summary: 'Apply discount to order' })
  applyDiscount(
    @Param('id') id: string,
    @Body() body: { amount?: number; percent?: number; note?: string },
    @CurrentUser() user: any,
  ) {
    return this.orderService.applyDiscount(id, body, user);
  }

  // Waive entire order (Miễn phí đơn) — Admin/Manager only
  @ApiBearerAuth()
  @Roles(Role.MANAGER, Role.ADMIN)
  @Patch(':id/waive')
  @ApiOperation({ summary: 'Waive (free) entire order — Admin/Manager only' })
  waiveOrder(
    @Param('id') id: string,
    @Body() body: { note?: string },
    @CurrentUser() user: any,
  ) {
    return this.orderService.waiveOrder(id, body.note || '', user);
  }

  // Waive single item (Miễn phí 1 món) — Admin/Manager only
  @ApiBearerAuth()
  @Roles(Role.MANAGER, Role.ADMIN)
  @Patch('items/:itemId/waive')
  @ApiOperation({ summary: 'Waive (free) a single order item — Admin/Manager only' })
  waiveItem(
    @Param('itemId') itemId: string,
    @Body() body: { note?: string },
    @CurrentUser() user: any,
  ) {
    return this.orderService.waiveItem(itemId, body.note || '', user);
  }
}
