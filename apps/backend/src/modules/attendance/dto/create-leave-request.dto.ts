import { IsString, IsNotEmpty, IsOptional, IsEnum, IsDateString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateLeaveRequestDto {
  @ApiProperty({ example: '2024-12-25' })
  @IsDateString()
  date: string;

  @ApiProperty({ enum: ['MORNING', 'AFTERNOON', 'FULLDAY'], example: 'FULLDAY' })
  @IsEnum(['MORNING', 'AFTERNOON', 'FULLDAY'])
  session: 'MORNING' | 'AFTERNOON' | 'FULLDAY';

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  reason: string;
}
