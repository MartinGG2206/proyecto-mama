import { Injectable, NotFoundException } from '@nestjs/common';
import { buildPaginationMeta } from '@anita-platform/shared-utils';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateSupplierDto,
  SuppliersQueryDto,
  UpdateSupplierDto,
} from './dto/supplier.dto';

@Injectable()
export class SuppliersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async findAll(query: SuppliersQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const where = {
      deletedAt: null,
      OR: query.search
        ? [
            { name: { contains: query.search } },
            { contactName: { contains: query.search } },
            { phone: { contains: query.search } },
            { whatsapp: { contains: query.search } },
          ]
        : undefined,
    };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.supplier.findMany({
        where,
        include: { _count: { select: { ingredients: true, ingredientLots: true } } },
        orderBy: { name: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.supplier.count({ where }),
    ]);
    return { data, meta: buildPaginationMeta(query, total) };
  }

  async findOne(id: string) {
    const supplier = await this.prisma.supplier.findFirst({
      where: { id, deletedAt: null },
      include: {
        ingredients: { where: { deletedAt: null } },
        ingredientLots: { where: { deletedAt: null } },
      },
    });
    if (!supplier) {
      throw new NotFoundException('Supplier not found');
    }
    return supplier;
  }

  async create(dto: CreateSupplierDto, actorId?: string) {
    const created = await this.prisma.supplier.create({
      data: { ...dto, createdBy: actorId },
    });
    await this.auditService.record({
      actorUserId: actorId,
      action: 'SUPPLIER_CREATE',
      entityType: 'Supplier',
      entityId: created.id,
    });
    return created;
  }

  async update(id: string, dto: UpdateSupplierDto, actorId?: string) {
    await this.findOne(id);
    const updated = await this.prisma.supplier.update({
      where: { id },
      data: { ...dto, updatedBy: actorId },
    });
    await this.auditService.record({
      actorUserId: actorId,
      action: 'SUPPLIER_UPDATE',
      entityType: 'Supplier',
      entityId: updated.id,
    });
    return updated;
  }

  async softDelete(id: string, actorId?: string) {
    await this.findOne(id);
    return this.prisma.supplier.update({
      where: { id },
      data: { deletedAt: new Date(), updatedBy: actorId },
    });
  }
}
