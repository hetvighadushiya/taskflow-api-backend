// src/tasks/tasks.service.ts

import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ActivityAction, EntityType, Role, TaskStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ProjectsService } from '../projects/projects.service';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { UpdateTaskDto } from './dto/update-task.dto';
import { CreateTaskDto } from './dto/create-task.dto';

function ensureNotPast(date: Date) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const d = new Date(date);
  d.setHours(0, 0, 0, 0);

  if (d < today) {
    throw new BadRequestException('Due date cannot be in the past');
  }
}

function parseDueDateOrThrow(dueDate?: string): Date | undefined {
  if (!dueDate) return undefined;

  const parsed = new Date(dueDate);
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestException('Invalid due date');
  }

  ensureNotPast(parsed);
  return parsed;
}

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projects: ProjectsService,
    private readonly activity: ActivityLogService,
  ) {}

  private async validateProjectOrThrow(projectId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, deletedAt: null },
      select: { id: true },
    });

    if (!project) throw new NotFoundException('Project not found');
    return project;
  }

  //  Validates:
  // 1) user exists
  // 2) user is a member of this project

  private async validateAssigneeOrThrow(projectId: string, userId: string) {
    const assignee = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: { id: true },
    });
    if (!assignee) throw new BadRequestException('Assignee does not exist');

    const member = await this.prisma.projectMember.findFirst({
      where: { projectId, userId },
      select: { id: true },
    });
    if (!member) {
      throw new BadRequestException('User does not belong to the project');
    }
  }

  //  CREATE supports: title, description, status, assignedTo, dueDate
  async createTask(
    user: { sub: string; role: Role },
    projectId: string,
    dto: CreateTaskDto,
  ) {
    await this.validateProjectOrThrow(projectId);

    //  creator must be a member (your logic auto-adds if missing)
    await this.projects.ensureMembership(projectId, user.sub);

    const dueDate = parseDueDateOrThrow(dto.dueDate);

    const isAdminOrManager =
      user.role === Role.ADMIN || user.role === Role.MANAGER;

    //  Keep CREATE consistent with assign/update rules
    if (!isAdminOrManager) {
      if (dto.assignedTo) {
        throw new ForbiddenException('You are not allowed to assign tasks');
      }
      if (dto.status && dto.status !== TaskStatus.TODO) {
        throw new ForbiddenException('You are not allowed to set task status');
      }
    }

    // If assigning, assignee must be a project member
    if (dto.assignedTo) {
      await this.validateAssigneeOrThrow(projectId, dto.assignedTo);
    }

    const created = await this.prisma.task.create({
      data: {
        projectId,
        title: dto.title,
        description: dto.description,
        status: dto.status ?? TaskStatus.TODO,
        dueDate,
        assignedTo: dto.assignedTo ?? null,
      },
    });

    //  Activity log: CREATED always
    await this.activity.log({
      entityType: EntityType.TASK,
      entityId: created.id,
      action: ActivityAction.CREATED,
      performedBy: user.sub,
    });

    // Activity log: ASSIGNED if created with assignedTo
    if (created.assignedTo) {
      await this.activity.log({
        entityType: EntityType.TASK,
        entityId: created.id,
        action: ActivityAction.ASSIGNED,
        performedBy: user.sub,
      });
    }

    return created;
  }

  async listProjectTasks(
    user: { sub: string; role: Role },
    projectId: string,
    query: { status?: TaskStatus; assignedTo?: string; dueDate?: string },
    page: number,
    limit: number,
  ) {
    await this.validateProjectOrThrow(projectId);

    const safePage = Math.max(1, page || 1);
    const safeLimit = Math.min(100, Math.max(1, limit || 10));
    const skip = (safePage - 1) * safeLimit;

    //  MEMBER can only view tasks assigned to them
    const assignedFilter =
      user.role === Role.MEMBER ? { assignedTo: user.sub } : {};

    const dueDateFilter = query.dueDate
      ? (() => {
          const d = new Date(query.dueDate);
          if (Number.isNaN(d.getTime())) {
            throw new BadRequestException('Invalid due date filter');
          }

          const start = new Date(d);
          start.setHours(0, 0, 0, 0);

          const end = new Date(d);
          end.setHours(23, 59, 59, 999);

          return { gte: start, lte: end };
        })()
      : undefined;

    const where = {
      projectId,
      deletedAt: null,
      ...assignedFilter,
      ...(query.status ? { status: query.status } : {}),
      ...(query.assignedTo ? { assignedTo: query.assignedTo } : {}),
      ...(dueDateFilter ? { dueDate: dueDateFilter } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.task.findMany({
        where,
        skip,
        take: safeLimit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.task.count({ where }),
    ]);

    return { page: safePage, limit: safeLimit, total, items };
  }

  //  UPDATE supports: title, description, status, assignedTo, dueDate
  async updateTask(
    user: { sub: string; role: Role },
    taskId: string,
    dto: UpdateTaskDto,
  ) {
    const task = await this.prisma.task.findFirst({
      where: { id: taskId, deletedAt: null },
    });
    if (!task) throw new NotFoundException('Task not found');

    //  MEMBER can update only their assigned tasks
    if (user.role === Role.MEMBER && task.assignedTo !== user.sub) {
      throw new ForbiddenException('You are not allowed to update this task');
    }

    const beforeStatus = task.status;

    const dueDate =
      dto.dueDate !== undefined ? parseDueDateOrThrow(dto.dueDate) : undefined;

    //  If assignedTo provided (even as null for unassign), validate only if not null
    if (dto.assignedTo !== undefined && dto.assignedTo !== null) {
      await this.validateAssigneeOrThrow(task.projectId, dto.assignedTo);
    }

    const updated = await this.prisma.task.update({
      where: { id: taskId },
      data: {
        ...(dto.title !== undefined ? { title: dto.title } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description }
          : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        ...(dto.dueDate !== undefined ? { dueDate } : {}),
        ...(dto.assignedTo !== undefined ? { assignedTo: dto.assignedTo } : {}),
      },
    });

    //  Activity log when status changes
    if (dto.status !== undefined && dto.status !== beforeStatus) {
      await this.activity.log({
        entityType: EntityType.TASK,
        entityId: taskId,
        action: ActivityAction.UPDATED,
        performedBy: user.sub,
      });
    }

    return updated;
  }

  async assignTask(
    user: { sub: string; role: Role },
    taskId: string,
    assigneeId: string,
  ) {
    //  only ADMIN/MANAGER can assign
    if (!(user.role === Role.ADMIN || user.role === Role.MANAGER)) {
      throw new ForbiddenException('You are not allowed to assign tasks');
    }

    const task = await this.prisma.task.findFirst({
      where: { id: taskId, deletedAt: null },
    });
    if (!task) throw new NotFoundException('Task not found');

    await this.validateAssigneeOrThrow(task.projectId, assigneeId);

    const updated = await this.prisma.task.update({
      where: { id: taskId },
      data: { assignedTo: assigneeId },
    });

    await this.activity.log({
      entityType: EntityType.TASK,
      entityId: taskId,
      action: ActivityAction.ASSIGNED,
      performedBy: user.sub,
    });

    return updated;
  }
}
