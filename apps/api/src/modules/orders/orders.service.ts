import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  buildPaginationMeta,
  normalizeWhatsapp,
} from '@anita-platform/shared-utils';
import {
  CaptureMethod,
  OrderOrigin,
  OrderStatus,
  PaymentStatus,
  Prisma,
  RoleCode,
} from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateOrderDto,
  OrdersQueryDto,
  UpdateOrderDto,
  UpdateOrderStatusDto,
} from './dto/order.dto';

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async findAll(query: OrdersQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const where = {
      deletedAt: null,
      status: query.status,
      customerId: query.customerId,
      OR: query.search
        ? [
            { number: { contains: query.search } },
            { customer: { firstName: { contains: query.search } } },
          ]
        : undefined,
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        include: {
          customer: true,
          items: { include: { product: true, packaging: true } },
          payments: true,
          lotAllocations: true,
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.order.count({ where }),
    ]);

    return { data, meta: buildPaginationMeta(query, total) };
  }

  async findOne(id: string) {
    const order = await this.prisma.order.findFirst({
      where: { id, deletedAt: null },
      include: {
        customer: true,
        deliveryAddress: true,
        items: {
          include: { product: true, packaging: true, lotAllocations: true },
        },
        payments: true,
        lotAllocations: { include: { lot: true } },
        statusHistory: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    return order;
  }

  async create(
    dto: CreateOrderDto,
    actor?: { id: string; role: RoleCode; customerId?: string | null },
  ) {
    const customer = await this.resolveCustomer(dto, actor);
    const customerId = customer.id;
    const actorId = actor?.id ?? 'guest-checkout';
    const actorRole = actor?.role;

    const itemsData = await this.resolveItemsData(dto.items);
    const deliverySnapshot = await this.resolveDeliverySnapshot(
      customerId,
      dto,
    );
    await this.ensureCapacity(dto.requestedDeliveryAt);
    const subtotal = itemsData.reduce((sum, item) => sum + item.totalPrice, 0);

    const created = await this.createOrderWithRetry({
      dto,
      customerId,
      actorId,
      actorRole,
      itemsData,
      subtotal,
      deliverySnapshot,
    });

    await this.auditService.record({
      actorUserId:
        actorRole === RoleCode.ADMIN || actorRole === RoleCode.OPERATOR
          ? actorId
          : undefined,
      actorCustomerId:
        actorRole === RoleCode.CUSTOMER || !actor ? customerId : undefined,
      action: 'ORDER_CREATE',
      entityType: 'Order',
      entityId: created.id,
      afterData: { number: created.number, total: subtotal },
    });

    return this.findOne(created.id);
  }

  async findPublicTracking(id: string) {
    const order = await this.prisma.order.findFirst({
      where: { id, deletedAt: null },
      select: {
        id: true,
        number: true,
        status: true,
        requestedDeliveryAt: true,
        deliverySlot: true,
        deliveryName: true,
        deliveryPhone: true,
        deliveryLine1: true,
        deliveryLine2: true,
        deliveryNeighborhood: true,
        deliveryCity: true,
        deliveryState: true,
        deliveryCountry: true,
        deliveryReferences: true,
        items: {
          select: {
            id: true,
            quantity: true,
            unitPrice: true,
            totalPrice: true,
            product: { select: { name: true } },
            packaging: { select: { name: true } },
          },
        },
        statusHistory: {
          orderBy: { createdAt: 'desc' },
          select: {
            status: true,
            notes: true,
            createdAt: true,
          },
        },
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return order;
  }

  async updateStatus(id: string, dto: UpdateOrderStatusDto, actorId: string) {
    await this.findOne(id);
    const updated = await this.prisma.order.update({
      where: { id },
      data: {
        status: dto.status,
        confirmedAt:
          dto.status === OrderStatus.CONFIRMED ? new Date() : undefined,
        deliveredAt:
          dto.status === OrderStatus.DELIVERED ? new Date() : undefined,
        updatedBy: actorId,
      },
    });

    await this.prisma.orderStatusHistory.create({
      data: {
        orderId: id,
        status: dto.status,
        notes: dto.notes,
        createdBy: actorId,
      },
    });

    await this.auditService.record({
      actorUserId: actorId,
      action: 'ORDER_STATUS_UPDATE',
      entityType: 'Order',
      entityId: id,
      afterData: { status: dto.status },
    });

    return updated;
  }

  async update(
    id: string,
    dto: UpdateOrderDto,
    actor: { id: string; role: RoleCode; customerId?: string | null },
  ) {
    const existing = await this.findOne(id);

    if (!dto.items?.length) {
      throw new BadRequestException('Order items are required');
    }

    const customer = await this.resolveCustomer(
      {
        ...dto,
        customerId: dto.customerId ?? existing.customerId,
      },
      actor,
    );

    const itemsData = await this.resolveItemsData(dto.items);
    const subtotal = itemsData.reduce((sum, item) => sum + item.totalPrice, 0);
    const deliverySnapshot = await this.resolveDeliverySnapshot(customer.id, {
      ...dto,
      deliveryAddressId: dto.deliveryAddressId ?? existing.deliveryAddressId ?? undefined,
    });

    await this.ensureCapacity(dto.requestedDeliveryAt, id);

    await this.prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id },
        data: {
          customerId: customer.id,
          deliveryAddressId:
            dto.deliveryAddressId !== undefined
              ? dto.deliveryAddressId || null
              : existing.deliveryAddressId,
          requestedDeliveryAt:
            dto.requestedDeliveryAt !== undefined
              ? dto.requestedDeliveryAt
                ? new Date(dto.requestedDeliveryAt)
                : null
              : existing.requestedDeliveryAt,
          deliverySlot: dto.deliverySlot ?? existing.deliverySlot,
          origin: dto.origin ?? existing.origin,
          captureMethod: dto.captureMethod ?? existing.captureMethod,
          status: dto.status ?? existing.status,
          subtotal,
          total: subtotal,
          notes: dto.notes ?? existing.notes,
          internalNotes: dto.internalNotes ?? existing.internalNotes,
          sourceReference: dto.sourceReference ?? existing.sourceReference,
          deliveryName: deliverySnapshot.deliveryName,
          deliveryPhone: deliverySnapshot.deliveryPhone,
          deliveryLine1: deliverySnapshot.deliveryLine1,
          deliveryLine2: deliverySnapshot.deliveryLine2,
          deliveryNeighborhood: deliverySnapshot.deliveryNeighborhood,
          deliveryCity: deliverySnapshot.deliveryCity,
          deliveryState: deliverySnapshot.deliveryState,
          deliveryCountry: deliverySnapshot.deliveryCountry,
          deliveryReferences: deliverySnapshot.deliveryReferences,
          updatedBy: actor.id,
        },
      });

      await tx.orderItem.deleteMany({ where: { orderId: id } });
      await tx.orderItem.createMany({
        data: itemsData.map((item) => ({
          orderId: id,
          productId: item.productId,
          packagingId: item.packagingId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          unitCost: item.unitCost,
          totalPrice: item.totalPrice,
          notes: item.notes,
        })),
      });

      if (dto.status && dto.status !== existing.status) {
        await tx.orderStatusHistory.create({
          data: {
            orderId: id,
            status: dto.status,
            notes: 'Order updated by admin',
            createdBy: actor.id,
          },
        });
      }

      await this.recalculateCustomerMetrics(tx, existing.customerId, actor.id);
      if (customer.id !== existing.customerId) {
        await this.recalculateCustomerMetrics(tx, customer.id, actor.id);
      }
    });

    await this.auditService.record({
      actorUserId: actor.id,
      action: 'ORDER_UPDATE',
      entityType: 'Order',
      entityId: id,
      afterData: {
        customerId: customer.id,
        total: subtotal,
        status: dto.status ?? existing.status,
      },
    });

    return this.findOne(id);
  }

  async myOrders(customerId: string) {
    return this.prisma.order.findMany({
      where: { customerId, deletedAt: null },
      include: {
        items: { include: { product: true, packaging: true } },
        payments: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async reorder(
    orderId: string,
    actor: { id: string; role: RoleCode; customerId?: string | null },
  ) {
    const existing = await this.findOne(orderId);
    return this.create(
      {
        customerId: existing.customerId,
        deliveryAddressId: existing.deliveryAddressId ?? undefined,
        requestedDeliveryAt: existing.requestedDeliveryAt?.toISOString(),
        deliverySlot: existing.deliverySlot ?? undefined,
        origin:
          actor.role === RoleCode.CUSTOMER
            ? OrderOrigin.WEBAPP
            : OrderOrigin.MANUAL,
        captureMethod:
          actor.role === RoleCode.CUSTOMER
            ? CaptureMethod.SELF_SERVICE
            : actor.role === RoleCode.ADMIN
              ? CaptureMethod.ASSISTED_BY_ADMIN
              : CaptureMethod.ASSISTED_BY_OPERATOR,
        notes: `Reorder from ${existing.number}`,
        items: existing.items.map((item) => ({
          productId: item.productId,
          packagingId: item.packagingId,
          quantity: item.quantity,
          notes: item.notes ?? undefined,
        })),
      },
      actor,
    );
  }

  async softDelete(id: string, actorId: string) {
    const existing = await this.findOne(id);

    await this.prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id },
        data: {
          deletedAt: new Date(),
          status: OrderStatus.CANCELLED,
          updatedBy: actorId,
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: id,
          status: OrderStatus.CANCELLED,
          notes: 'Order deleted by admin',
          createdBy: actorId,
        },
      });

      await this.recalculateCustomerMetrics(tx, existing.customerId, actorId);
    });

    await this.auditService.record({
      actorUserId: actorId,
      action: 'ORDER_SOFT_DELETE',
      entityType: 'Order',
      entityId: id,
    });

    return { id, deleted: true };
  }

  private async resolveCustomer(
    dto: Partial<CreateOrderDto>,
    actor?: { id: string; role: RoleCode; customerId?: string | null },
  ) {
    if (actor?.role === RoleCode.CUSTOMER) {
      const customerId = dto.customerId ?? actor.customerId ?? actor.id;
      return this.findCustomerById(customerId);
    }

    if (actor?.role === RoleCode.ADMIN || actor?.role === RoleCode.OPERATOR) {
      if (dto.customerId) {
        return this.findCustomerById(dto.customerId);
      }

      return this.upsertCustomerFromOrderInput(dto, actor.id);
    }

    const config = await this.prisma.businessConfiguration.findFirst({
      where: { singletonKey: 'default' },
    });
    if (config && !config.allowGuestCheckout) {
      throw new BadRequestException('Guest checkout is not available');
    }

    return this.upsertCustomerFromOrderInput(dto, 'guest-checkout');
  }

  private async upsertCustomerFromOrderInput(
    dto: Partial<CreateOrderDto>,
    actorId: string,
  ) {
    const firstName = dto.customerFirstName?.trim();
    const lastName = dto.customerLastName?.trim();
    const email = dto.customerEmail?.trim().toLowerCase();
    const whatsapp = dto.customerWhatsapp
      ? normalizeWhatsapp(dto.customerWhatsapp)
      : undefined;

    if (!firstName) {
      throw new BadRequestException('Customer first name is required');
    }

    if (!whatsapp) {
      throw new BadRequestException('Customer WhatsApp is required');
    }

    const customerByEmail = email
      ? await this.prisma.customer.findFirst({
          where: { email, deletedAt: null },
          include: { addresses: { where: { deletedAt: null } } },
        })
      : null;
    const customerByWhatsapp = await this.prisma.customer.findFirst({
      where: { whatsapp, deletedAt: null },
      include: { addresses: { where: { deletedAt: null } } },
    });

    if (
      customerByEmail &&
      customerByWhatsapp &&
      customerByEmail.id !== customerByWhatsapp.id
    ) {
      throw new BadRequestException(
        'Email and WhatsApp belong to different customers',
      );
    }

    const existing = customerByEmail ?? customerByWhatsapp;
    if (existing) {
      return this.executeOrderCustomerWrite(() =>
        this.prisma.customer.update({
          where: { id: existing.id },
          data: {
            firstName: existing.firstName || firstName,
            lastName: existing.lastName ?? lastName,
            email: existing.email ?? email,
            whatsapp: existing.whatsapp ?? whatsapp,
            updatedBy: actorId,
          },
          include: { addresses: { where: { deletedAt: null } } },
        }),
      );
    }

    return this.executeOrderCustomerWrite(() =>
      this.prisma.customer.create({
        data: {
          firstName,
          lastName,
          email,
          whatsapp,
          createdBy: actorId,
        },
        include: { addresses: { where: { deletedAt: null } } },
      }),
    );
  }

  private async findCustomerById(customerId: string) {
    const customer = await this.prisma.customer.findFirst({
      where: { id: customerId, deletedAt: null },
      include: { addresses: { where: { deletedAt: null } } },
    });

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    return customer;
  }

  private async generateOrderNumber() {
    const today = new Date();
    const prefix = `${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, '0')}${String(
      today.getDate(),
    ).padStart(2, '0')}`;
    const count = await this.prisma.order.count({
      where: {
        createdAt: {
          gte: new Date(today.getFullYear(), today.getMonth(), today.getDate()),
        },
      },
    });
    return `ORD-${prefix}-${String(count + 1).padStart(4, '0')}`;
  }

  private async resolveDeliverySnapshot(
    customerId: string,
    dto: Partial<CreateOrderDto>,
  ) {
    const address = dto.deliveryAddressId
      ? await this.prisma.customerAddress.findFirst({
          where: { id: dto.deliveryAddressId, customerId, deletedAt: null },
        })
      : await this.prisma.customerAddress.findFirst({
          where: { customerId, isPrimary: true, deletedAt: null },
        });

    if (address) {
      return {
        deliveryName:
          dto.deliveryName ??
          address.contactName ??
          'Pending contact confirmation',
        deliveryPhone:
          dto.deliveryPhone ?? address.contactPhone ?? 'Pending phone',
        deliveryLine1: dto.deliveryLine1 ?? address.line1,
        deliveryLine2: dto.deliveryLine2 ?? address.line2 ?? undefined,
        deliveryNeighborhood:
          dto.deliveryNeighborhood ?? address.neighborhood ?? undefined,
        deliveryCity: dto.deliveryCity ?? address.city,
        deliveryState: dto.deliveryState ?? address.state ?? undefined,
        deliveryCountry: address.country,
        deliveryReferences:
          dto.deliveryReferences ?? address.references ?? undefined,
      };
    }

    return {
      deliveryName: dto.deliveryName ?? 'Pending delivery contact',
      deliveryPhone: dto.deliveryPhone ?? 'Pending delivery phone',
      deliveryLine1: dto.deliveryLine1 ?? 'Pending delivery address',
      deliveryLine2: dto.deliveryLine2,
      deliveryNeighborhood: dto.deliveryNeighborhood,
      deliveryCity: dto.deliveryCity ?? 'Pending city',
      deliveryState: dto.deliveryState,
      deliveryCountry: 'CO',
      deliveryReferences: dto.deliveryReferences,
    };
  }

  private async ensureCapacity(
    requestedDeliveryAt?: string,
    excludeOrderId?: string,
  ) {
    if (!requestedDeliveryAt) {
      return;
    }

    return this.ensureCapacityForDate(requestedDeliveryAt, excludeOrderId);
  }

  private async ensureCapacityForDate(
    requestedDeliveryAt: string,
    excludeOrderId?: string,
  ) {
    if (!requestedDeliveryAt) {
      return;
    }

    const deliveryDate = new Date(requestedDeliveryAt);
    const start = new Date(
      deliveryDate.getFullYear(),
      deliveryDate.getMonth(),
      deliveryDate.getDate(),
    );
    const end = new Date(start);
    end.setDate(end.getDate() + 1);

    const config = await this.prisma.businessConfiguration.findFirst({
      where: { singletonKey: 'default' },
    });
    const capacity = config?.deliveryCapacityPerDay ?? 50;
    const current = await this.prisma.order.count({
      where: {
        deletedAt: null,
        id: excludeOrderId ? { not: excludeOrderId } : undefined,
        requestedDeliveryAt: { gte: start, lt: end },
        status: { not: OrderStatus.CANCELLED },
      },
    });

    if (current >= capacity) {
      throw new BadRequestException(
        'Delivery capacity reached for the selected date',
      );
    }
  }

  private async resolveItemsData(items: CreateOrderDto['items']) {
    return Promise.all(
      items.map(async (item) => {
        const packaging = await this.prisma.productPackaging.findFirst({
          where: { id: item.packagingId, deletedAt: null, isActive: true },
        });
        if (!packaging) {
          throw new NotFoundException(`Packaging ${item.packagingId} not found`);
        }

        return {
          ...item,
          packaging,
          totalPrice: Number(packaging.price) * item.quantity,
          unitPrice: Number(packaging.price),
          unitCost: packaging.cost ? Number(packaging.cost) : 0,
        };
      }),
    );
  }

  private async recalculateCustomerMetrics(
    tx: Prisma.TransactionClient,
    customerId: string,
    actorId?: string,
  ) {
    const summary = await tx.order.aggregate({
      where: { customerId, deletedAt: null },
      _count: { id: true },
      _sum: { total: true },
      _max: { createdAt: true },
    });

    await tx.customer.update({
      where: { id: customerId },
      data: {
        totalOrders: summary._count.id ?? 0,
        totalSpent: summary._sum.total ?? 0,
        lastOrderAt: summary._max.createdAt ?? null,
        updatedBy: actorId,
      },
    });
  }

  private async createOrderWithRetry(input: {
    dto: CreateOrderDto;
    customerId: string;
    actorId: string;
    actorRole?: RoleCode;
    itemsData: Array<{
      productId: string;
      packagingId: string;
      quantity: number;
      notes?: string;
      totalPrice: number;
      unitPrice: number;
      unitCost: number;
    }>;
    subtotal: number;
    deliverySnapshot: {
      deliveryName: string;
      deliveryPhone: string;
      deliveryLine1: string;
      deliveryLine2?: string;
      deliveryNeighborhood?: string;
      deliveryCity: string;
      deliveryState?: string;
      deliveryCountry: string;
      deliveryReferences?: string;
    };
  }) {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const number = await this.generateOrderNumber();

      try {
        return await this.prisma.$transaction(async (tx) => {
          const order = await tx.order.create({
            data: {
              number,
              customerId: input.customerId,
              deliveryAddressId: input.dto.deliveryAddressId,
              requestedDeliveryAt: input.dto.requestedDeliveryAt
                ? new Date(input.dto.requestedDeliveryAt)
                : undefined,
              deliverySlot: input.dto.deliverySlot,
              origin:
                input.dto.origin ??
                (input.actorRole === RoleCode.ADMIN || input.actorRole === RoleCode.OPERATOR
                  ? OrderOrigin.MANUAL
                  : OrderOrigin.WEBAPP),
              captureMethod:
                input.dto.captureMethod ??
                (input.actorRole === RoleCode.ADMIN
                  ? CaptureMethod.ASSISTED_BY_ADMIN
                  : input.actorRole === RoleCode.OPERATOR
                    ? CaptureMethod.ASSISTED_BY_OPERATOR
                    : CaptureMethod.SELF_SERVICE),
              status:
                input.actorRole === RoleCode.ADMIN || input.actorRole === RoleCode.OPERATOR
                  ? OrderStatus.CONFIRMED
                  : OrderStatus.PENDING_CONFIRMATION,
              paymentStatus: PaymentStatus.PENDING,
              subtotal: input.subtotal,
              total: input.subtotal,
              notes: input.dto.notes,
              internalNotes: input.dto.internalNotes,
              sourceReference: input.dto.sourceReference,
              deliveryName: input.deliverySnapshot.deliveryName,
              deliveryPhone: input.deliverySnapshot.deliveryPhone,
              deliveryLine1: input.deliverySnapshot.deliveryLine1,
              deliveryLine2: input.deliverySnapshot.deliveryLine2,
              deliveryNeighborhood: input.deliverySnapshot.deliveryNeighborhood,
              deliveryCity: input.deliverySnapshot.deliveryCity,
              deliveryState: input.deliverySnapshot.deliveryState,
              deliveryCountry: input.deliverySnapshot.deliveryCountry,
              deliveryReferences: input.deliverySnapshot.deliveryReferences,
              createdBy: input.actorId,
            },
          });

          await tx.orderItem.createMany({
            data: input.itemsData.map((item) => ({
              orderId: order.id,
              productId: item.productId,
              packagingId: item.packagingId,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              unitCost: item.unitCost,
              totalPrice: item.totalPrice,
              notes: item.notes,
            })),
          });

          await tx.orderStatusHistory.create({
            data: {
              orderId: order.id,
              status: order.status,
              notes: 'Order created',
              createdBy: input.actorId,
            },
          });

          await tx.customer.update({
            where: { id: input.customerId },
            data: {
              totalOrders: { increment: 1 },
              totalSpent: { increment: input.subtotal },
              lastOrderAt: new Date(),
              updatedBy: input.actorId,
            },
          });

          return order;
        });
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2002' &&
          Array.isArray(error.meta?.target) &&
          error.meta.target.includes('number')
        ) {
          continue;
        }

        throw error;
      }
    }

    throw new ConflictException(
      'No fue posible generar un numero de pedido unico. Intenta de nuevo.',
    );
  }

  private async executeOrderCustomerWrite<T>(operation: () => Promise<T>) {
    try {
      return await operation();
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'Ya existe un cliente con ese WhatsApp o email',
        );
      }

      throw error;
    }
  }
}
