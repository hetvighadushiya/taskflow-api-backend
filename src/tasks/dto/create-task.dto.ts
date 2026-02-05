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
    example: 'Zoho Backend Initial Task',
  })
  @IsString()
  @MinLength(5)
  title: string;

  @ApiPropertyOptional({
    example: 'Create task flow, assignment, comments, and activity logs',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    description: 'Task status (ADMIN/MANAGER only). Default: TODO',
    enum: TaskStatus,
    example: TaskStatus.TODO,
  })
  @IsOptional()
  @IsEnum(TaskStatus)
  status?: TaskStatus;

  @ApiPropertyOptional({
    description:
      'User UUID to assign task (ADMIN/MANAGER only). Must belong to project',
    example: '4af2c964-042a-468f-8189-f85177e747ed',
  })
  @IsOptional()
  @IsUUID()
  assignedTo?: string;

  @ApiPropertyOptional({
    description: 'ISO date string. Must not be in the past',
    example: '2026-02-12T10:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  dueDate?: string;
}
