import { ApiPropertyOptional } from '@nestjs/swagger';
import { ActivityAction } from '@prisma/client';
import { IsEnum, IsOptional, IsUUID } from 'class-validator';

export class ListActivityQuery {
  @ApiPropertyOptional({
    example: ActivityAction.ASSIGNED,
    enum: ActivityAction,
    description: 'Filter by action type',
  })
  @IsOptional()
  @IsEnum(ActivityAction)
  action?: ActivityAction;

  @ApiPropertyOptional({
    example: '247775f1-9668-4fbc-9045-2021dc9b114a',
    description: 'Filter by projectId (UUID)',
  })
  @IsOptional()
  @IsUUID()
  projectId?: string;
}
