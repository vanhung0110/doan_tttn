import { Module } from '@nestjs/common';
import { SystemController } from './system.controller';
import { PublicLeadController } from './public-lead.controller';
import { SystemService } from './system.service';
import { PrismaModule } from '../../prisma/prisma.module';
import { AuditModule } from '../audit/audit.module';
import { NotificationModule } from '../notification/notification.module';

@Module({
  imports: [PrismaModule, AuditModule, NotificationModule],
  controllers: [SystemController, PublicLeadController],
  providers: [SystemService],
  exports: [SystemService],
})
export class SystemModule {}
