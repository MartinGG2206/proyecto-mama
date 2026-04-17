import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  normalizeWhatsapp,
  buildPaginationMeta,
} from '@anita-platform/shared-utils';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateCustomerDto,
  CustomersQueryDto,
  UpdateCustomerDto,
} from './dto/customer.dto';

@Injectable()
export class CustomersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async findAll(query: CustomersQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 10;
    const where = {
      deletedAt: null,
      segment: query.segment,
      OR: query.search
        ? [
            { firstName: { contains: query.search } },
            { lastName: { contains: query.search } },
            { businessName: { contains: query.search } },
            { whatsapp: { contains: query.search } },
            { email: { contains: query.search } },
          ]
        : undefined,
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.customer.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { updatedAt: 'desc' },
        include: {
          addresses: { where: { deletedAt: null } },
          _count: { select: { orders: true, followUpTasks: true } },
        },
      }),
      this.prisma.customer.count({ where }),
    ]);

    return { data, meta: buildPaginationMeta(query, total) };
  }

  async findOne(id: string) {
    const customer = await this.prisma.customer.findFirst({
      where: { id, deletedAt: null },
      include: {
        addresses: { where: { deletedAt: null } },
        contactLogs: { orderBy: { createdAt: 'desc' }, take: 10 },
        followUpTasks: {
          where: { deletedAt: null },
          orderBy: { dueDate: 'asc' },
        },
        orders: {
          where: { deletedAt: null },
          orderBy: { createdAt: 'desc' },
          take: 10,
          include: { items: true, payments: true },
        },
      },
    });

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    return customer;
  }

  async create(dto: CreateCustomerDto, actorId?: string) {
    const normalizedWhatsapp = dto.whatsapp
      ? normalizeWhatsapp(dto.whatsapp)
      : undefined;

    await this.ensureUniqueCustomerFields({
      whatsapp: normalizedWhatsapp,
      email: dto.email,
    });

    const created = await this.executeCustomerWrite(() =>
      this.prisma.customer.create({
        data: {
          ...dto,
          whatsapp: normalizedWhatsapp,
          createdBy: actorId,
        },
      }),
    );

    await this.auditService.record({
      actorUserId: actorId,
      action: 'CUSTOMER_CREATE',
      entityType: 'Customer',
      entityId: created.id,
      afterData: { whatsapp: created.whatsapp },
    });

    return this.findOne(created.id);
  }

  async update(id: string, dto: UpdateCustomerDto, actorId?: string) {
    await this.findOne(id);
    const normalizedWhatsapp = dto.whatsapp
      ? normalizeWhatsapp(dto.whatsapp)
      : undefined;

    await this.ensureUniqueCustomerFields({
      customerId: id,
      whatsapp: normalizedWhatsapp,
      email: dto.email,
    });

    const updated = await this.executeCustomerWrite(() =>
      this.prisma.customer.update({
        where: { id },
        data: {
          ...dto,
          whatsapp: normalizedWhatsapp,
          updatedBy: actorId,
        },
      }),
    );

    await this.auditService.record({
      actorUserId: actorId,
      action: 'CUSTOMER_UPDATE',
      entityType: 'Customer',
      entityId: updated.id,
      afterData: { segment: updated.segment },
    });

    return this.findOne(updated.id);
  }

  async softDelete(id: string, actorId?: string) {
    await this.findOne(id);
    const deleted = await this.prisma.customer.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        isActive: false,
        updatedBy: actorId,
      },
    });

    await this.auditService.record({
      actorUserId: actorId,
      action: 'CUSTOMER_SOFT_DELETE',
      entityType: 'Customer',
      entityId: deleted.id,
    });

    return deleted;
  }

  private async ensureUniqueCustomerFields(input: {
    customerId?: string;
    whatsapp?: string;
    email?: string;
  }) {
    const conflictChecks = [];

    if (input.whatsapp) {
      conflictChecks.push(
        this.prisma.customer.findFirst({
          where: {
            id: input.customerId ? { not: input.customerId } : undefined,
            deletedAt: null,
            whatsapp: input.whatsapp,
          },
          select: { id: true },
        }).then((customer) => {
          if (customer) {
            throw new ConflictException('Ya existe un cliente con ese WhatsApp');
          }
        }),
      );
    }

    if (input.email) {
      conflictChecks.push(
        this.prisma.customer.findFirst({
          where: {
            id: input.customerId ? { not: input.customerId } : undefined,
            deletedAt: null,
            email: input.email,
          },
          select: { id: true },
        }).then((customer) => {
          if (customer) {
            throw new ConflictException('Ya existe un cliente con ese email');
          }
        }),
      );
    }

    await Promise.all(conflictChecks);
  }

  private async executeCustomerWrite<T>(operation: () => Promise<T>) {
    try {
      return await operation();
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Ya existe un cliente con ese dato unico');
      }

      throw error;
    }
  }
}
