import { Controller, Get, Patch, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { KitchenService } from './kitchen.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, TenantId } from '../../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';

@ApiTags('kitchen')
@ApiBearerAuth()
@Controller('kitchen')
export class KitchenController {
  constructor(private kitchenService: KitchenService) {}

  @Roles(Role.KITCHEN, Role.MANAGER, Role.ADMIN)
  @Get('orders')
  @ApiOperation({ summary: 'Get all confirmed orders visible to kitchen (FIFO)' })
  getOrders(@TenantId() tenantId: string) {
    return this.kitchenService.getKitchenOrders(tenantId);
  }

  @Roles(Role.KITCHEN, Role.MANAGER, Role.ADMIN)
  @Patch('items/:itemId/status')
  @ApiOperation({ summary: 'Update order item status (PENDING→COOKING→DONE)' })
  updateItemStatus(
    @Param('itemId') itemId: string,
    @Body() body: { status: string },
    @CurrentUser() user: any,
  ) {
    return this.kitchenService.updateItemStatus(itemId, body.status, user);
  }
}
