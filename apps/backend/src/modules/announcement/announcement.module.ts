import { Module } from '@nestjs/common';
import { AnnouncementController } from './announcement.controller';
import { AnnouncementService } from './announcement.service';

import { PrismaModule } from '../../prisma/prisma.module';
import { GatewayModule } from '../../gateways/gateway.module';

@Module({
  imports: [PrismaModule, GatewayModule],
  controllers: [AnnouncementController],
  providers: [AnnouncementService],
  exports: [AnnouncementService],
})
export class AnnouncementModule {}
