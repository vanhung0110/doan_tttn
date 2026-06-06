import { IsString, IsNotEmpty, IsOptional, IsInt, IsBoolean, IsArray, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PartialType } from '@nestjs/mapped-types';

export class DefaultItemDto {
  @ApiProperty()
  @IsString()
  menuItemId: string;

  @ApiProperty()
  @IsInt()
  @Min(1)
  quantity: number;
}

export class CreateTableDto {
  @ApiProperty({ example: 'Bàn 1' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ example: 'Tầng 1 - Trong nhà' })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiPropertyOptional({ default: 4 })
  @IsOptional()
  @IsInt()
  @Min(1)
  capacity?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  defaultEnabled?: boolean;

  @ApiPropertyOptional({ type: [DefaultItemDto] })
  @IsOptional()
  @IsArray()
  defaultItems?: DefaultItemDto[];
}

export class UpdateTableDto extends PartialType(CreateTableDto) {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isHidden?: boolean;
}
