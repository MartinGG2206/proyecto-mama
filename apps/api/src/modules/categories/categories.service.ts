import { Injectable, NotFoundException } from '@nestjs/common';
import { buildPaginationMeta } from '@anita-platform/shared-utils';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  CategoriesQueryDto,
  CreateCategoryDto,
  UpdateCategoryDto,
} from './dto/category.dto';

@Injectable()
export class CategoriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async findAll(query: CategoriesQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const where = {
      deletedAt: null,
      OR: query.search
        ? [
            { name: { contains: query.search } },
            { slug: { contains: query.search } },
          ]
        : undefined,
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.category.findMany({
        where,
        include: { _count: { select: { products: true } } },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.category.count({ where }),
    ]);

    return { data, meta: buildPaginationMeta(query, total) };
  }

  async findOne(id: string) {
    const category = await this.prisma.category.findFirst({
      where: { id, deletedAt: null },
      include: { products: { where: { deletedAt: null } } },
    });
    if (!category) {
      throw new NotFoundException('Category not found');
    }
    return category;
  }

  async create(dto: CreateCategoryDto, actorId?: string) {
    const created = await this.prisma.category.create({
      data: { ...dto, sortOrder: dto.sortOrder ?? 0, createdBy: actorId },
    });
    await this.auditService.record({
      actorUserId: actorId,
      action: 'CATEGORY_CREATE',
      entityType: 'Category',
      entityId: created.id,
    });
    return created;
  }

  async update(id: string, dto: UpdateCategoryDto, actorId?: string) {
    await this.findOne(id);
    const updated = await this.prisma.category.update({
      where: { id },
      data: { ...dto, updatedBy: actorId },
    });
    await this.auditService.record({
      actorUserId: actorId,
      action: 'CATEGORY_UPDATE',
      entityType: 'Category',
      entityId: updated.id,
    });
    return updated;
  }

  async softDelete(id: string, actorId?: string) {
    await this.findOne(id);
    return this.prisma.category.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false, updatedBy: actorId },
    });
  }
}
