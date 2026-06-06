export { CancelOrderDto } from './confirm-order.dto';

import { IsArray, IsNotEmpty, IsOptional, IsString, ValidateNested, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { QrOrderItemDto } from './create-qr-order.dto';

export class CreateManualOrderDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  tableId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  customerName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  customerPhone?: string;

  @ApiProperty({ type: [QrOrderItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QrOrderItemDto)
  items: QrOrderItemDto[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  note?: string;
}
