import { Injectable } from '@nestjs/common';
import { buildPaginationMeta } from '@anita-platform/shared-utils';
import { PaymentStatus } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePaymentDto, PaymentsQueryDto } from './dto/payment.dto';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async findAll(query: PaymentsQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const where = {
      orderId: query.orderId,
    };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.payment.findMany({
        where,
        include: { order: true },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.payment.count({ where }),
    ]);
    return { data, meta: buildPaginationMeta(query, total) };
  }

  async create(dto: CreatePaymentDto, actorId?: string) {
    const payment = await this.prisma.payment.create({
      data: {
        orderId: dto.orderId,
        amount: dto.amount,
        method: dto.method,
        reference: dto.reference,
        status: dto.status ?? PaymentStatus.PAID,
        paidAt: dto.paidAt ? new Date(dto.paidAt) : new Date(),
        notes: dto.notes,
        createdBy: actorId,
      },
    });

    const paidTotal = await this.prisma.payment.aggregate({
      where: { orderId: dto.orderId, status: PaymentStatus.PAID },
      _sum: { amount: true },
    });
    const order = await this.prisma.order.findUniqueOrThrow({
      where: { id: dto.orderId },
    });
    const paidAmount = Number(paidTotal._sum.amount ?? 0);

    await this.prisma.order.update({
      where: { id: dto.orderId },
      data: {
        paymentStatus:
          paidAmount >= Number(order.total)
            ? PaymentStatus.PAID
            : paidAmount > 0
              ? PaymentStatus.PARTIAL
              : PaymentStatus.PENDING,
        updatedBy: actorId,
      },
    });

    await this.auditService.record({
      actorUserId: actorId,
      action: 'PAYMENT_CREATE',
      entityType: 'Payment',
      entityId: payment.id,
    });

    return payment;
  }
}
