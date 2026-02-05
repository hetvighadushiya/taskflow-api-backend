import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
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
import { Role, TaskStatus } from '@prisma/client';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { AssignTaskDto } from './dto/assign-task.dto';
import { ListTasksQuery } from './dto/list-tasks.query';

type JwtUser = {
  sub: string;
  email?: string;
  role: Role;
};

const EXAMPLE_MEMBER_ID = '4af2c964-042a-468f-8189-f85177e747ed'; // Aashwi
const EXAMPLE_PROJECT_ID = '93810d6c-430f-459e-ba3e-fafe4861b4bc'; // Zoho project
const EXAMPLE_TASK_ID = 'acb998fc-f304-4cc4-8071-471ace76dbc9'; // Zoho task

@ApiTags('tasks')
@ApiBearerAuth('jwt') // ✅ must match main.ts
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  // POST /projects/:id/tasks
  @ApiOperation({ summary: 'Create a task under a project' })
  @ApiParam({
    name: 'id',
    description: 'Project UUID',
    example: EXAMPLE_PROJECT_ID,
  })
  @ApiResponse({
    status: 201,
    description: 'Task created successfully',
    example: {
      id: EXAMPLE_TASK_ID,
      projectId: EXAMPLE_PROJECT_ID,
      title: 'Zoho Backend Initial Task',
      description: 'Create task flow, assignment, comments, and activity logs',
      status: 'TODO',
      assignedTo: null,
      dueDate: '2026-02-12T10:00:00.000Z',
      createdAt: '2026-02-05T11:52:34.704Z',
      updatedAt: '2026-02-05T11:52:34.704Z',
      deletedAt: null,
    },
  })
  @Post('projects/:id/tasks')
  create(
    @CurrentUser() user: JwtUser,
    @Param('id') projectId: string,
    @Body() dto: CreateTaskDto,
  ) {
    return this.tasks.createTask(user, projectId, dto);
  }

  // GET /projects/:id/tasks (pagination + filtering)
  @ApiOperation({
    summary: 'List tasks for a project (supports filters + pagination)',
  })
  @ApiParam({
    name: 'id',
    description: 'Project UUID',
    example: EXAMPLE_PROJECT_ID,
  })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: TaskStatus,
    example: TaskStatus.TODO,
  })
  @ApiQuery({
    name: 'assignedTo',
    required: false,
    example: EXAMPLE_MEMBER_ID,
  })
  @ApiQuery({
    name: 'dueDate',
    required: false,
    example: '2026-02-12T10:00:00.000Z',
  })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 10 })
  @ApiResponse({
    status: 200,
    description: 'Tasks list',
    example: {
      data: [
        {
          id: EXAMPLE_TASK_ID,
          projectId: EXAMPLE_PROJECT_ID,
          title: 'Zoho Backend Initial Task',
          status: 'TODO',
          assignedTo: null,
          dueDate: '2026-02-12T10:00:00.000Z',
        },
      ],
      page: 1,
      limit: 10,
      total: 1,
    },
  })
  @Get('projects/:id/tasks')
  list(
    @CurrentUser() user: JwtUser,
    @Param('id') projectId: string,
    @Query() q: ListTasksQuery,
    @Query('page') page = '1',
    @Query('limit') limit = '10',
  ) {
    return this.tasks.listProjectTasks(
      user,
      projectId,
      {
        status: q.status ? q.status : undefined,
        assignedTo: q.assignedTo,
        dueDate: q.dueDate,
      },
      Number(page),
      Number(limit),
    );
  }

  // PATCH /tasks/:id
  @ApiOperation({ summary: 'Update task by taskId' })
  @ApiParam({
    name: 'id',
    description: 'Task UUID',
    example: EXAMPLE_TASK_ID,
  })
  @ApiResponse({
    status: 200,
    description: 'Task updated successfully',
    example: {
      id: EXAMPLE_TASK_ID,
      title: 'Zoho Backend Initial Task (Updated)',
      status: 'IN_PROGRESS',
      assignedTo: EXAMPLE_MEMBER_ID,
      updatedAt: '2026-02-05T12:00:00.000Z',
    },
  })
  @Patch('tasks/:id')
  update(
    @CurrentUser() user: JwtUser,
    @Param('id') taskId: string,
    @Body() dto: UpdateTaskDto,
  ) {
    return this.tasks.updateTask(user, taskId, dto);
  }

  // POST /tasks/:id/assign
  @ApiOperation({ summary: 'Assign a task to a user' })
  @ApiParam({
    name: 'id',
    description: 'Task UUID',
    example: EXAMPLE_TASK_ID,
  })
  @ApiResponse({
    status: 200,
    description: 'Task assigned successfully',
    example: {
      id: EXAMPLE_TASK_ID,
      assignedTo: EXAMPLE_MEMBER_ID,
      status: 'TODO',
      updatedAt: '2026-02-05T12:05:00.000Z',
    },
  })
  @Post('tasks/:id/assign')
  assign(
    @CurrentUser() user: JwtUser,
    @Param('id') taskId: string,
    @Body() dto: AssignTaskDto,
  ) {
    return this.tasks.assignTask(user, taskId, dto.userId);
  }
}
