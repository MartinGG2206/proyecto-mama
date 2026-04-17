import { Injectable, NotFoundException } from '@nestjs/common';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePackagingDto, UpdatePackagingDto } from './dto/packaging.dto';

@Injectable()
export class PackagingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async findByProduct(productId: string) {
    return this.prisma.productPackaging.findMany({
      where: { productId, deletedAt: null },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async findOne(id: string) {
    const packaging = await this.prisma.productPackaging.findFirst({
      where: { id, deletedAt: null },
    });
    if (!packaging) {
      throw new NotFoundException('Packaging not found');
    }
    return packaging;
  }

  async create(dto: CreatePackagingDto, actorId?: string) {
    if (dto.isDefault) {
      await this.prisma.productPackaging.updateMany({
        where: { productId: dto.productId, deletedAt: null },
        data: { isDefault: false },
      });
    }

    const created = await this.prisma.productPackaging.create({
      data: { ...dto, createdBy: actorId },
    });
    await this.auditService.record({
      actorUserId: actorId,
      action: 'PACKAGING_CREATE',
      entityType: 'ProductPackaging',
      entityId: created.id,
    });
    return created;
  }

  async update(id: string, dto: UpdatePackagingDto, actorId?: string) {
    const existing = await this.findOne(id);
    if (dto.isDefault) {
      await this.prisma.productPackaging.updateMany({
        where: { productId: existing.productId, deletedAt: null },
        data: { isDefault: false },
      });
    }
    const updated = await this.prisma.productPackaging.update({
      where: { id },
      data: { ...dto, updatedBy: actorId },
    });
    await this.auditService.record({
      actorUserId: actorId,
      action: 'PACKAGING_UPDATE',
      entityType: 'ProductPackaging',
      entityId: updated.id,
    });
    return updated;
  }

  async softDelete(id: string, actorId?: string) {
    await this.findOne(id);
    return this.prisma.productPackaging.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false, updatedBy: actorId },
    });
  }
}
