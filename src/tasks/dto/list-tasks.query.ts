import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class ListTasksQuery {
  @ApiPropertyOptional({
    example: 'TODO',
    description: 'Filter tasks by status',
  })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ example: '1' })
  @IsOptional()
  @IsString()
  page?: string;

  @ApiPropertyOptional({ example: '10' })
  @IsOptional()
  @IsString()
  limit?: string;
  dueDate: string | undefined;
  assignedTo: string | undefined;
}
