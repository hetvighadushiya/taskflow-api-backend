import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { ActivityAction, EntityType, Role } from '@prisma/client';
import { JwtPayload } from '../common/types/jwt-payload.type';

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ActivityLogService,
  ) {}

  async createProject(user: JwtPayload, name: string) {
    if (user.role === Role.MEMBER) {
      throw new ForbiddenException('You are not allowed to create project');
    }

    const project = await this.prisma.project.create({
      data: {
        name,
        ownerId: user.sub,
        members: {
          create: [{ userId: user.sub }],
        },
      },
    });

    await this.activity.log({
      entityType: EntityType.PROJECT,
      entityId: project.id,
      action: ActivityAction.CREATED,
      performedBy: user.sub,
    });

    return project;
  }

  async listProjects(user: JwtPayload, page: number, limit: number) {
    const safePage = Math.max(1, page || 1);
    const safeLimit = Math.min(100, Math.max(1, limit || 10));
    const skip = (safePage - 1) * safeLimit;

    // MEMBER: only projects that contain tasks assigned to them
    if (user.role === Role.MEMBER) {
      const [items, total] = await Promise.all([
        this.prisma.project.findMany({
          where: {
            deletedAt: null,
            tasks: {
              some: { assignedTo: user.sub, deletedAt: null },
            },
          },
          skip,
          take: safeLimit,
          orderBy: { createdAt: 'desc' },
        }),
        this.prisma.project.count({
          where: {
            deletedAt: null,
            tasks: {
              some: { assignedTo: user.sub, deletedAt: null },
            },
          },
        }),
      ]);

      return { page: safePage, limit: safeLimit, total, items };
    }

    // ADMIN/MANAGER: all projects
    const [items, total] = await Promise.all([
      this.prisma.project.findMany({
        where: { deletedAt: null },
        skip,
        take: safeLimit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.project.count({ where: { deletedAt: null } }),
    ]);

    return { page: safePage, limit: safeLimit, total, items };
  }

  async getProject(user: JwtPayload, id: string) {
    const project = await this.prisma.project.findFirst({
      where: { id, deletedAt: null },
    });

    if (!project) throw new NotFoundException('Project not found');

    if (user.role === Role.MEMBER) {
      const allowed = await this.prisma.task.findFirst({
        where: { projectId: id, assignedTo: user.sub, deletedAt: null },
        select: { id: true },
      });

      if (!allowed) {
        throw new ForbiddenException(
          'You are not allowed to view this project',
        );
      }
    }

    return project;
  }

  async deleteProject(user: JwtPayload, id: string) {
    const project = await this.prisma.project.findFirst({
      where: { id, deletedAt: null },
    });

    if (!project) throw new NotFoundException('Project not found');

    // Only owner or ADMIN can delete
    if (!(user.role === Role.ADMIN || project.ownerId === user.sub)) {
      throw new ForbiddenException('You are not allowed to delete project');
    }

    const now = new Date();

    await this.prisma.$transaction([
      this.prisma.project.update({
        where: { id },
        data: { deletedAt: now },
      }),
      this.prisma.task.updateMany({
        where: { projectId: id, deletedAt: null },
        data: { deletedAt: now },
      }),
      this.prisma.comment.updateMany({
        where: { task: { projectId: id }, deletedAt: null },
        data: { deletedAt: now },
      }),
    ]);

    await this.activity.log({
      entityType: EntityType.PROJECT,
      entityId: id,
      action: ActivityAction.DELETED,
      performedBy: user.sub,
    });

    return { success: true };
  }

  async isMember(projectId: string, userId: string) {
    const m = await this.prisma.projectMember.findFirst({
      where: { projectId, userId },
      select: { id: true },
    });

    return !!m;
  }

  // ✅ Used by tasks service: ensure creator is member
  // Your old logic auto-added membership; we keep it.
  async ensureMembership(projectId: string, userId: string) {
    const ok = await this.isMember(projectId, userId);
    if (!ok) {
      await this.prisma.projectMember.create({
        data: { projectId, userId },
      });
    }
  }

  async addMember(current: JwtPayload, projectId: string, userId: string) {
    if (!(current.role === Role.ADMIN || current.role === Role.MANAGER)) {
      throw new ForbiddenException('You are not allowed to add members');
    }

    const project = await this.prisma.project.findFirst({
      where: { id: projectId, deletedAt: null },
      select: { id: true },
    });
    if (!project) throw new NotFoundException('Project not found');

    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: { id: true },
    });
    if (!user) throw new BadRequestException('User not found');

    const exists = await this.prisma.projectMember.findFirst({
      where: { projectId, userId },
      select: { id: true },
    });
    if (exists) return { message: 'User already a member' };

    return this.prisma.projectMember.create({
      data: { projectId, userId },
    });
  }

  async listMembers(projectId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, deletedAt: null },
      select: { id: true },
    });
    if (!project) throw new NotFoundException('Project not found');

    return this.prisma.projectMember.findMany({
      where: { projectId },
      select: {
        userId: true,
        user: { select: { id: true, name: true, email: true, role: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
