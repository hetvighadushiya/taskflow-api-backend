import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ActivityLogService } from './activity-log.service';
import { ListActivityQuery } from './dto/list-activity.query';

const EXAMPLE_PROJECT_ID = '247775f1-9668-4fbc-9045-2021dc9b114a';

@ApiTags('activity-log')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('activity-log')
export class ActivityLogController {
  constructor(private readonly activity: ActivityLogService) {}

  @ApiOperation({ summary: 'List activity logs (filters + pagination)' })
  @ApiQuery({
    name: 'action',
    required: false,
    example: 'ASSIGNED',
    description: 'Filter by action type',
  })
  @ApiQuery({
    name: 'projectId',
    required: false,
    example: EXAMPLE_PROJECT_ID,
    description: 'Filter by project UUID',
  })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 10 })
  @ApiResponse({
    status: 200,
    description: 'Activity logs list',
    example: {
      data: [
        {
          id: 'a1b2c3d4-1111-2222-3333-444455556666',
          action: 'ASSIGNED',
          entityType: 'TASK',
          entityId: 'dd136069-c419-4aad-ab3e-36e60231d9eb',
          projectId: EXAMPLE_PROJECT_ID,
          actorId: '2afb156a-f75a-48e3-9b59-1300166d924e',
          createdAt: '2026-02-05T08:40:00.000Z',
        },
      ],
      page: 1,
      limit: 10,
      total: 1,
    },
  })
  @Get()
  list(
    @Query() q: ListActivityQuery,
    @Query('page') page = '1',
    @Query('limit') limit = '10',
  ) {
    return this.activity.list(q, Number(page), Number(limit));
  }
}
