import {
  Body,
  Controller,
  Delete,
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
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import type { JwtPayload } from '../common/types/jwt-payload.type';
import { ProjectsService } from './projects.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { AddProjectMemberDto } from './dto/add-project-member.dto';

const EXAMPLE_USER_ID = '2afb156a-f75a-48e3-9b59-1300166d924e';
const EXAMPLE_PROJECT_ID = '247775f1-9668-4fbc-9045-2021dc9b114a';

@ApiTags('projects')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('projects')
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @ApiOperation({ summary: 'Create a project (ADMIN/MANAGER only)' })
  @ApiResponse({
    status: 201,
    description: 'Project created successfully',
    example: {
      id: EXAMPLE_PROJECT_ID,
      name: 'Zoho Project',
      ownerId: EXAMPLE_USER_ID,
      createdAt: '2026-02-04T10:15:57.181Z',
      updatedAt: '2026-02-04T10:15:57.181Z',
      deletedAt: null,
    },
  })
  @Post()
  @Roles(Role.ADMIN, Role.MANAGER)
  create(@CurrentUser() user: JwtPayload, @Body() dto: CreateProjectDto) {
    return this.projects.createProject(user, dto.name);
  }

  @ApiOperation({ summary: 'List projects (pagination)' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 10 })
  @ApiResponse({
    status: 200,
    description: 'Projects list',
    example: {
      data: [
        {
          id: EXAMPLE_PROJECT_ID,
          name: 'Zoho Project',
          ownerId: EXAMPLE_USER_ID,
          createdAt: '2026-02-04T10:15:57.181Z',
          updatedAt: '2026-02-04T10:15:57.181Z',
          deletedAt: null,
        },
      ],
      page: 1,
      limit: 10,
      total: 1,
    },
  })
  @Get()
  list(
    @CurrentUser() user: JwtPayload,
    @Query('page') page = '1',
    @Query('limit') limit = '10',
  ) {
    return this.projects.listProjects(user, Number(page), Number(limit));
  }

  @ApiOperation({ summary: 'Get project by id' })
  @ApiParam({
    name: 'id',
    description: 'Project UUID',
    example: EXAMPLE_PROJECT_ID,
  })
  @ApiResponse({
    status: 200,
    description: 'Project details',
    example: {
      id: EXAMPLE_PROJECT_ID,
      name: 'Zoho Project',
      ownerId: EXAMPLE_USER_ID,
      createdAt: '2026-02-04T10:15:57.181Z',
      updatedAt: '2026-02-04T10:15:57.181Z',
      deletedAt: null,
    },
  })
  @Get(':id')
  get(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.projects.getProject(user, id);
  }

  @ApiOperation({ summary: 'Soft delete project by id' })
  @ApiParam({
    name: 'id',
    description: 'Project UUID',
    example: EXAMPLE_PROJECT_ID,
  })
  @ApiResponse({
    status: 200,
    description: 'Project deleted (soft delete)',
    example: {
      message: 'Project deleted successfully',
    },
  })
  @Delete(':id')
  delete(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.projects.deleteProject(user, id);
  }

  // ✅ POST /projects/:id/members
  @ApiOperation({
    summary: 'Add a user as a project member (ADMIN/MANAGER only)',
  })
  @ApiParam({
    name: 'id',
    description: 'Project UUID',
    example: EXAMPLE_PROJECT_ID,
  })
  @ApiResponse({
    status: 201,
    description: 'Member added',
    example: {
      projectId: EXAMPLE_PROJECT_ID,
      userId: EXAMPLE_USER_ID,
      message: 'Member added successfully',
    },
  })
  @Post(':id/members')
  @Roles(Role.ADMIN, Role.MANAGER)
  addMember(
    @CurrentUser() user: JwtPayload,
    @Param('id') projectId: string,
    @Body() dto: AddProjectMemberDto,
  ) {
    return this.projects.addMember(user, projectId, dto.userId);
  }

  // ✅ GET /projects/:id/members
  @ApiOperation({ summary: 'List members of a project (ADMIN/MANAGER only)' })
  @ApiParam({
    name: 'id',
    description: 'Project UUID',
    example: EXAMPLE_PROJECT_ID,
  })
  @ApiResponse({
    status: 200,
    description: 'Project members list',
    example: [
      {
        id: EXAMPLE_USER_ID,
        name: 'Admin One',
        email: 'admin@test.com',
        role: 'ADMIN',
        createdAt: '2026-02-04T06:54:48.734Z',
      },
    ],
  })
  @Get(':id/members')
  @Roles(Role.ADMIN, Role.MANAGER)
  listMembers(@Param('id') projectId: string) {
    return this.projects.listMembers(projectId);
  }
}
