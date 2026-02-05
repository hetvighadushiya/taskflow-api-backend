import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { ActivityAction, EntityType, Role } from '@prisma/client';
import { JwtPayload } from '../common/types/jwt-payload.type';
import { CreateCommentDto } from './dto/create-comment.dto';

@Injectable()
export class CommentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ActivityLogService,
  ) {}

  async createComment(user: JwtPayload, taskId: string, dto: CreateCommentDto) {
    const task = await this.prisma.task.findFirst({
      where: { id: taskId, deletedAt: null },
      select: { id: true, assignedTo: true },
    });

    if (!task) throw new NotFoundException('Task not found');

    // MEMBER can comment only on tasks assigned to them
    if (user.role === Role.MEMBER && task.assignedTo !== user.sub) {
      throw new ForbiddenException(
        'You are not allowed to comment on this task',
      );
    }

    const comment = await this.prisma.comment.create({
      data: {
        taskId,
        userId: user.sub,
        content: dto.content,
      },
    });

    await this.activity.log({
      entityType: EntityType.COMMENT,
      entityId: comment.id,
      action: ActivityAction.CREATED,
      performedBy: user.sub,
    });

    return comment;
  }

  async listComments(
    user: JwtPayload,
    taskId: string,
    page: number,
    limit: number,
  ) {
    const safePage = Math.max(1, page || 1);
    const safeLimit = Math.min(100, Math.max(1, limit || 10));
    const skip = (safePage - 1) * safeLimit;

    const task = await this.prisma.task.findFirst({
      where: { id: taskId, deletedAt: null },
      select: { id: true, assignedTo: true },
    });

    if (!task) throw new NotFoundException('Task not found');

    // MEMBER can view comments only on tasks assigned to them
    if (user.role === Role.MEMBER && task.assignedTo !== user.sub) {
      throw new ForbiddenException(
        'You are not allowed to view comments of this task',
      );
    }

    const [items, total] = await Promise.all([
      this.prisma.comment.findMany({
        where: { taskId, deletedAt: null },
        orderBy: { createdAt: 'asc' },
        skip,
        take: safeLimit,
      }),
      this.prisma.comment.count({
        where: { taskId, deletedAt: null },
      }),
    ]);

    return { page: safePage, limit: safeLimit, total, items };
  }
}
