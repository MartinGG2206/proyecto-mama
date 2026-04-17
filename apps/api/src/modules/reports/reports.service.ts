import { Injectable } from '@nestjs/common';
import { OrderStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { DateRangeQueryDto } from './dto/report.dto';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async dashboard() {
    const [
      customers,
      orders,
      pendingOrders,
      products,
      activeAlerts,
      openFollowUps,
      totalSalesResult,
    ] = await this.prisma.$transaction([
      this.prisma.customer.count({ where: { deletedAt: null } }),
      this.prisma.order.count({ where: { deletedAt: null } }),
      this.prisma.order.count({
        where: {
          deletedAt: null,
          status: {
            in: [OrderStatus.PENDING_CONFIRMATION, OrderStatus.CONFIRMED],
          },
        },
      }),
      this.prisma.product.count({ where: { deletedAt: null, isActive: true } }),
      this.prisma.alert.count({
        where: { deletedAt: null, isResolved: false },
      }),
      this.prisma.followUpTask.count({
        where: { deletedAt: null, status: { in: ['OPEN', 'IN_PROGRESS'] } },
      }),
      this.prisma.order.aggregate({
        _sum: { total: true },
        where: { deletedAt: null, status: { not: OrderStatus.CANCELLED } },
      }),
    ]);

    return {
      customers,
      orders,
      pendingOrders,
      products,
      activeAlerts,
      openFollowUps,
      totalSales: totalSalesResult._sum.total ?? new Prisma.Decimal(0),
    };
  }

  async salesByRange(query: DateRangeQueryDto) {
    const where = {
      deletedAt: null,
      createdAt: {
        gte: query.from ? new Date(query.from) : undefined,
        lte: query.to ? new Date(query.to) : undefined,
      },
      status: { not: OrderStatus.CANCELLED },
    };

    const [orders, payments, orderItems] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        include: { customer: true, items: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.payment.findMany({
        where: {
          paidAt: {
            gte: query.from ? new Date(query.from) : undefined,
            lte: query.to ? new Date(query.to) : undefined,
          },
        },
      }),
      this.prisma.orderItem.findMany({
        include: { product: true },
      }),
    ]);

    const topProducts = Object.values(
      orderItems.reduce<
        Record<
          string,
          {
            productId: string;
            productName: string;
            quantity: number;
            totalPrice: number;
          }
        >
      >((acc, item) => {
        const current = acc[item.productId] ?? {
          productId: item.productId,
          productName: item.product.name,
          quantity: 0,
          totalPrice: 0,
        };
        current.quantity += item.quantity;
        current.totalPrice += Number(item.totalPrice);
        acc[item.productId] = current;
        return acc;
      }, {}),
    )
      .sort((left, right) => right.quantity - left.quantity)
      .slice(0, 5);

    return {
      orders,
      payments,
      topProducts,
    };
  }
}
