import { Injectable, NotFoundException } from '@nestjs/common';
import { buildPaginationMeta } from '@anita-platform/shared-utils';
import { FollowUpStatus } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  ContactLogQueryDto,
  CreateContactLogDto,
  CreateFollowUpTaskDto,
  FollowUpQueryDto,
  UpdateFollowUpTaskDto,
} from './dto/communications.dto';

@Injectable()
export class CommunicationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async findContactLogs(query: ContactLogQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 10;
    const where = {
      customerId: query.customerId,
      OR: query.search
        ? [
            { summary: { contains: query.search } },
            { details: { contains: query.search } },
          ]
        : undefined,
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.customerContactLog.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.customerContactLog.count({ where }),
    ]);

    return { data, meta: buildPaginationMeta(query, total) };
  }

  async createContactLog(dto: CreateContactLogDto, actorId?: string) {
    const created = await this.prisma.customerContactLog.create({
      data: {
        ...dto,
        nextContactAt: dto.nextContactAt
          ? new Date(dto.nextContactAt)
          : undefined,
        createdBy: actorId,
      },
    });

    await this.auditService.record({
      actorUserId: actorId,
      action: 'CONTACT_LOG_CREATE',
      entityType: 'CustomerContactLog',
      entityId: created.id,
    });

    return created;
  }

  async findFollowUps(query: FollowUpQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 10;
    const where = {
      deletedAt: null,
      status: query.status,
      OR: query.search
        ? [
            { title: { contains: query.search } },
            { description: { contains: query.search } },
          ]
        : undefined,
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.followUpTask.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: [{ status: 'asc' }, { dueDate: 'asc' }],
      }),
      this.prisma.followUpTask.count({ where }),
    ]);

    return { data, meta: buildPaginationMeta(query, total) };
  }

  async createFollowUp(dto: CreateFollowUpTaskDto, actorId?: string) {
    const created = await this.prisma.followUpTask.create({
      data: {
        ...dto,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        priority: dto.priority ?? 3,
        createdBy: actorId,
      },
    });

    await this.auditService.record({
      actorUserId: actorId,
      action: 'FOLLOW_UP_CREATE',
      entityType: 'FollowUpTask',
      entityId: created.id,
    });

    return created;
  }

  async updateFollowUp(
    id: string,
    dto: UpdateFollowUpTaskDto,
    actorId?: string,
  ) {
    const existing = await this.prisma.followUpTask.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException('Follow-up task not found');
    }

    const updated = await this.prisma.followUpTask.update({
      where: { id },
      data: {
        description: dto.description,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        status: dto.status,
        completedAt:
          dto.status === FollowUpStatus.COMPLETED ? new Date() : undefined,
        updatedBy: actorId,
      },
    });

    await this.auditService.record({
      actorUserId: actorId,
      action: 'FOLLOW_UP_UPDATE',
      entityType: 'FollowUpTask',
      entityId: updated.id,
    });

    return updated;
  }
}
