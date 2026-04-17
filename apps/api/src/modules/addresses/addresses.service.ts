import { Injectable, NotFoundException } from '@nestjs/common';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAddressDto, UpdateAddressDto } from './dto/address.dto';

@Injectable()
export class AddressesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async findByCustomer(customerId: string) {
    return this.prisma.customerAddress.findMany({
      where: { customerId, deletedAt: null },
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async findOne(id: string) {
    const address = await this.prisma.customerAddress.findFirst({
      where: { id, deletedAt: null },
    });
    if (!address) {
      throw new NotFoundException('Address not found');
    }
    return address;
  }

  async create(dto: CreateAddressDto, actorId?: string) {
    if (dto.isPrimary) {
      await this.prisma.customerAddress.updateMany({
        where: { customerId: dto.customerId, deletedAt: null },
        data: { isPrimary: false },
      });
    }

    const created = await this.prisma.customerAddress.create({
      data: {
        ...dto,
        createdBy: actorId,
      },
    });

    await this.auditService.record({
      actorUserId: actorId,
      action: 'ADDRESS_CREATE',
      entityType: 'CustomerAddress',
      entityId: created.id,
    });

    return created;
  }

  async update(id: string, dto: UpdateAddressDto, actorId?: string) {
    const existing = await this.findOne(id);
    if (dto.isPrimary) {
      await this.prisma.customerAddress.updateMany({
        where: { customerId: existing.customerId, deletedAt: null },
        data: { isPrimary: false },
      });
    }

    const updated = await this.prisma.customerAddress.update({
      where: { id },
      data: {
        ...dto,
        updatedBy: actorId,
      },
    });

    await this.auditService.record({
      actorUserId: actorId,
      action: 'ADDRESS_UPDATE',
      entityType: 'CustomerAddress',
      entityId: updated.id,
    });

    return updated;
  }

  async softDelete(id: string, actorId?: string) {
    await this.findOne(id);
    const deleted = await this.prisma.customerAddress.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        isActive: false,
        updatedBy: actorId,
      },
    });

    await this.auditService.record({
      actorUserId: actorId,
      action: 'ADDRESS_SOFT_DELETE',
      entityType: 'CustomerAddress',
      entityId: deleted.id,
    });

    return deleted;
  }
}
