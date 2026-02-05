// comments.controller.ts
import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { CommentsService } from './comments.service';
import { CreateCommentDto } from './dto/create-comment.dto';
import type { JwtPayload } from '../common/types/jwt-payload.type';

const EXAMPLE_TASK_ID = 'acb998fc-f304-4cc4-8071-471ace76dbc9';

const EXAMPLE_USER_ID = '5ec37f9e-5420-4ca0-9305-868aef8c55ab';

@ApiTags('comments')
@ApiBearerAuth('jwt-access')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class CommentsController {
  constructor(private readonly comments: CommentsService) {}

  // POST /tasks/:id/comments
  @ApiOperation({ summary: 'Add a comment to a task' })
  @ApiParam({
    name: 'id',
    description: 'Task UUID',
    example: EXAMPLE_TASK_ID,
  })
  @ApiResponse({
    status: 201,
    description: 'Comment created successfully',
    example: {
      id: 'c1a5b0f5-1d51-4f3f-8f73-9a7f2a3d1111',
      taskId: EXAMPLE_TASK_ID,
      content: 'Please complete this task before tomorrow standup.',
      authorId: EXAMPLE_USER_ID,
      createdAt: '2026-02-05T08:40:00.000Z',
    },
  })
  @Post('tasks/:id/comments')
  create(
    @CurrentUser() user: JwtPayload,
    @Param('id') taskId: string,
    @Body() dto: CreateCommentDto,
  ) {
    return this.comments.createComment(user, taskId, dto);
  }

  // GET /tasks/:id/comments
  @ApiOperation({ summary: 'List comments for a task (pagination)' })
  @ApiParam({
    name: 'id',
    description: 'Task UUID',
    example: EXAMPLE_TASK_ID,
  })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 10 })
  @ApiResponse({
    status: 200,
    description: 'Comments list',
    example: {
      data: [
        {
          id: 'c1a5b0f5-1d51-4f3f-8f73-9a7f2a3d1111',
          taskId: EXAMPLE_TASK_ID,
          content: 'Please complete this task before tomorrow standup.',
          authorId: EXAMPLE_USER_ID,
          createdAt: '2026-02-05T08:40:00.000Z',
        },
      ],
      page: 1,
      limit: 10,
      total: 1,
    },
  })
  @Get('tasks/:id/comments')
  list(
    @CurrentUser() user: JwtPayload,
    @Param('id') taskId: string,
    @Query('page') page = '1',
    @Query('limit') limit = '10',
  ) {
    return this.comments.listComments(
      user,
      taskId,
      Number(page),
      Number(limit),
    );
  }
}
