import { Injectable, NotFoundException } from '@nestjs/common';
import { buildPaginationMeta } from '@anita-platform/shared-utils';
import { RoleCode } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto, UpdateUserDto, UsersQueryDto } from './dto/user.dto';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  findByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email },
      include: { role: true },
    });
  }

  async findAll(query: UsersQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 10;
    const where = {
      deletedAt: null,
      OR: query.search
        ? [
            { firstName: { contains: query.search } },
            { lastName: { contains: query.search } },
            { email: { contains: query.search } },
          ]
        : undefined,
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        include: { role: true },
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data,
      meta: buildPaginationMeta(query, total),
    };
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      include: { role: true },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async create(dto: CreateUserDto, actorId?: string) {
    const role = await this.prisma.role.findUnique({
      where: { code: dto.role },
    });
    if (!role) {
      throw new NotFoundException('Role not found');
    }

    const created = await this.prisma.user.create({
      data: {
        firstName: dto.firstName,
        lastName: dto.lastName,
        email: dto.email,
        phone: dto.phone,
        passwordHash: await bcrypt.hash(dto.password, 10),
        roleId: role.id,
        createdBy: actorId,
      },
      include: { role: true },
    });

    await this.auditService.record({
      actorUserId: actorId,
      action: 'USER_CREATE',
      entityType: 'User',
      entityId: created.id,
      afterData: { email: created.email, role: created.role.code },
    });

    return created;
  }

  async update(id: string, dto: UpdateUserDto, actorId?: string) {
    const existing = await this.findOne(id);
    let roleId = existing.roleId;

    if (dto.role) {
      const role = await this.prisma.role.findUnique({
        where: { code: dto.role },
      });
      if (!role) {
        throw new NotFoundException('Role not found');
      }
      roleId = role.id;
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        firstName: dto.firstName,
        lastName: dto.lastName,
        phone: dto.phone,
        isActive: dto.isActive,
        roleId,
        passwordHash: dto.password
          ? await bcrypt.hash(dto.password, 10)
          : undefined,
        updatedBy: actorId,
      },
      include: { role: true },
    });

    await this.auditService.record({
      actorUserId: actorId,
      action: 'USER_UPDATE',
      entityType: 'User',
      entityId: updated.id,
      beforeData: { role: existing.role.code, isActive: existing.isActive },
      afterData: { role: updated.role.code, isActive: updated.isActive },
    });

    return updated;
  }

  async softDelete(id: string, actorId?: string) {
    await this.findOne(id);
    const deleted = await this.prisma.user.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        isActive: false,
        updatedBy: actorId,
      },
    });

    await this.auditService.record({
      actorUserId: actorId,
      action: 'USER_SOFT_DELETE',
      entityType: 'User',
      entityId: deleted.id,
    });

    return deleted;
  }

  async ensureAdminExists() {
    const count = await this.prisma.user.count({
      where: { deletedAt: null, role: { code: RoleCode.ADMIN } },
    });
    return { hasAdmin: count > 0 };
  }
}
