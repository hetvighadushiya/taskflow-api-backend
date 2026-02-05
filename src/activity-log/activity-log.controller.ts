// activity-log.controller.ts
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

// ✅ UPDATED (Zoho Project ID)
const EXAMPLE_PROJECT_ID = '93810d6c-430f-459e-ba3e-fafe4861b4bc';

// (Optional: if you want consistent sample actors/entities too)
const EXAMPLE_ADMIN_ID = '5ec37f9e-5420-4ca0-9305-868aef8c55ab';
const EXAMPLE_TASK_ID = 'acb998fc-f304-4cc4-8071-471ace76dbc9';

@ApiTags('activity-log')
@ApiBearerAuth('jwt-access')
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
          // ✅ UPDATED (Zoho Task ID)
          entityId: EXAMPLE_TASK_ID,
          // ✅ UPDATED (Zoho Project ID)
          projectId: EXAMPLE_PROJECT_ID,
          // ✅ UPDATED (Admin Hetvi ID)
          actorId: EXAMPLE_ADMIN_ID,
          createdAt: '2026-02-05T08:40:00.000Z',
        },
      ],
      page: 1,
      limit: 10,
      total: 1,
    },
  })
  @Get()
  list(@Query() q: ListActivityQuery) {
    return this.activity.list(q, q.page ?? 1, q.limit ?? 10);
  }
}
