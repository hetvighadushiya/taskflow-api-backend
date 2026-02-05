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

const EXAMPLE_USER_ID = '2afb156a-f75a-48e3-9b59-1300166d924e';
const EXAMPLE_PROJECT_ID = '247775f1-9668-4fbc-9045-2021dc9b114a';
const EXAMPLE_TASK_ID = 'dd136069-c419-4aad-ab3e-36e60231d9eb';

@ApiTags('tasks')
@ApiBearerAuth()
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
      title: 'Swagger testing task',
      description: 'Create task from Swagger UI to verify it works',
      status: 'TODO',
      assignedTo: EXAMPLE_USER_ID,
      dueDate: '2026-02-10T10:00:00.000Z',
      createdAt: '2026-02-05T05:00:00.000Z',
      updatedAt: '2026-02-05T05:00:00.000Z',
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
    example: 'TODO',
  })
  @ApiQuery({
    name: 'assignedTo',
    required: false,
    example: EXAMPLE_USER_ID,
  })
  @ApiQuery({
    name: 'dueDate',
    required: false,
    example: '2026-02-10T10:00:00.000Z',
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
          title: 'Swagger testing task',
          status: 'IN_PROGRESS',
          assignedTo: EXAMPLE_USER_ID,
          dueDate: '2026-02-10T10:00:00.000Z',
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
        status: q.status ? (q.status as TaskStatus) : undefined,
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
      title: 'Swagger testing task (updated)',
      status: 'DONE',
      assignedTo: EXAMPLE_USER_ID,
      updatedAt: '2026-02-05T06:00:00.000Z',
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
      assignedTo: EXAMPLE_USER_ID,
      status: 'IN_PROGRESS',
      updatedAt: '2026-02-05T06:10:00.000Z',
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
