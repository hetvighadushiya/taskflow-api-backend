import { Injectable } from '@nestjs/common';
import { ActivityAction, EntityType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ListActivityQuery } from './dto/list-activity.query';

@Injectable()
export class ActivityLogService {
  constructor(private prisma: PrismaService) {}

  async log(params: {
    entityType: EntityType;
    entityId: string;
    action: ActivityAction;
    performedBy: string;
  }) {
    return this.prisma.activityLog.create({
      data: {
        entityType: params.entityType,
        entityId: params.entityId,
        action: params.action,
        performedBy: params.performedBy,
      },
    });
  }

  async list(q: ListActivityQuery, page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const where = {
      ...(q.action ? { action: q.action } : {}),
      ...(q.projectId ? { projectId: q.projectId } : {}),
    };

    const [data, total] = await Promise.all([
      this.prisma.activityLog.findMany({
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        where: where as any, // keeps TS calm if projectId isn't in model typings
        orderBy: { id: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.activityLog.count({
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        where: where as any,
      }),
    ]);

    return { data, page, limit, total };
  }
}
