import { Module } from '@nestjs/common';
import { QrModule as QrCodeModule } from './qr.module'; // re-export from table

// QR module is handled by TableModule (table.service.ts generateQrPng, generateAllQrsPdf)
// This is kept as a pass-through module for AppModule compatibility

import { TableModule } from '../table/table.module';

@Module({
  imports: [TableModule],
  exports: [TableModule],
})
export class QrModule {}
