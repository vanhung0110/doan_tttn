import { Module } from '@nestjs/common';
import { KitchenController } from './kitchen.controller';
import { KitchenService } from './kitchen.service';
import { NotificationModule } from '../notification/notification.module';
import { GatewayModule } from '../../gateways/gateway.module';

@Module({
  imports: [NotificationModule, GatewayModule],
  controllers: [KitchenController],
  providers: [KitchenService],
  exports: [KitchenService],
})
export class KitchenModule {}
