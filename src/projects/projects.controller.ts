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

const EXAMPLE_ADMIN_ID = '5ec37f9e-5420-4ca0-9305-868aef8c55ab'; // Hetvi
const EXAMPLE_MEMBER_ID = '4af2c964-042a-468f-8189-f85177e747ed'; // Aashwi
const EXAMPLE_PROJECT_ID = '93810d6c-430f-459e-ba3e-fafe4861b4bc'; // Zoho project

@ApiTags('projects')
@ApiBearerAuth('jwt') // ✅ must match main.ts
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
      name: 'Zoho Task Management',
      ownerId: EXAMPLE_ADMIN_ID,
      createdAt: '2026-02-05T11:49:44.459Z',
      updatedAt: '2026-02-05T11:49:44.459Z',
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
          id: 'd2cac506-1b55-4c7f-8c3b-e51f4978b0d0',
          name: 'Internal Workflow System',
          ownerId: EXAMPLE_ADMIN_ID,
          createdAt: '2026-02-05T11:48:54.694Z',
          updatedAt: '2026-02-05T11:48:54.694Z',
          deletedAt: null,
        },
        {
          id: EXAMPLE_PROJECT_ID,
          name: 'Zoho Task Management',
          ownerId: EXAMPLE_ADMIN_ID,
          createdAt: '2026-02-05T11:49:44.459Z',
          updatedAt: '2026-02-05T11:49:44.459Z',
          deletedAt: null,
        },
      ],
      page: 1,
      limit: 10,
      total: 2,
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
      name: 'Zoho Task Management',
      ownerId: EXAMPLE_ADMIN_ID,
      createdAt: '2026-02-05T11:49:44.459Z',
      updatedAt: '2026-02-05T11:49:44.459Z',
      deletedAt: null,
    },
  })
  @Get(':id')
  get(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.projects.getProject(user, id);
  }

  @ApiOperation({ summary: 'Soft delete project by id (ADMIN only)' })
  @ApiParam({
    name: 'id',
    description: 'Project UUID',
    example: EXAMPLE_PROJECT_ID,
  })
  @ApiResponse({
    status: 200,
    description: 'Project deleted (soft delete)',
    example: { message: 'Project deleted successfully' },
  })
  @Delete(':id')
  @Roles(Role.ADMIN) // ✅ ONLY ADMIN can delete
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
      userId: EXAMPLE_MEMBER_ID,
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
        id: EXAMPLE_ADMIN_ID,
        name: 'Hetvi',
        email: 'hetvi@test.com',
        role: 'ADMIN',
        createdAt: '2026-02-05T11:39:36.619Z',
      },
      {
        id: '3bb282c8-49e1-4a31-8673-96d50418c77e',
        name: 'Khushi',
        email: 'khushi@test.com',
        role: 'MANAGER',
        createdAt: '2026-02-05T11:39:18.904Z',
      },
      {
        id: EXAMPLE_MEMBER_ID,
        name: 'Aashwi',
        email: 'aashwi@test.com',
        role: 'MEMBER',
        createdAt: '2026-02-05T11:39:28.060Z',
      },
    ],
  })
  @Get(':id/members')
  @Roles(Role.ADMIN, Role.MANAGER)
  listMembers(@Param('id') projectId: string) {
    return this.projects.listMembers(projectId);
  }
}
