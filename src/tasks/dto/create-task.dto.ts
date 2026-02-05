import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MinLength,
} from 'class-validator';
import { TaskStatus } from '@prisma/client';

export class CreateTaskDto {
  @ApiProperty({
    minLength: 5,
    example: 'Swagger testing task',
  })
  @IsString()
  @MinLength(5)
  title: string;

  @ApiPropertyOptional({
    example: 'Testing task creation using Swagger UI',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEnum(TaskStatus)
  status?: TaskStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  assignedTo?: string;

  @ApiPropertyOptional({
    description: 'ISO date string. Must not be in the past',
    example: '2026-02-10T10:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  dueDate?: string;
}
