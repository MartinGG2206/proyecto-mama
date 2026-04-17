import { Injectable } from '@nestjs/common';
import { CustomerSegment, LotStatus, OrderStatus } from '@prisma/client';
import { DailyOperationalSummary } from '@anita-platform/shared-types';
import { PrismaService } from '../prisma/prisma.service';
import { ProductionSuggestionQueryDto } from './dto/ai-assistant.dto';

@Injectable()
export class AiAssistantService {
  constructor(private readonly prisma: PrismaService) {}

  async productionSuggestions(query: ProductionSuggestionQueryDto) {
    const products = await this.prisma.product.findMany({
      where: { deletedAt: null, id: query.productId, isActive: true },
      include: {
        lots: {
          where: {
            deletedAt: null,
            status: { in: [LotStatus.COMPLETED, LotStatus.IN_PRODUCTION] },
          },
        },
        orderItems: {
          where: {
            order: {
              deletedAt: null,
              status: {
                in: [
                  OrderStatus.CONFIRMED,
                  OrderStatus.SCHEDULED,
                  OrderStatus.PENDING_CONFIRMATION,
                ],
              },
            },
          },
        },
      },
    });

    return products.map((product) => {
      const stock = product.lots.reduce(
        (sum, lot) => sum + lot.availableUnits,
        0,
      );
      const committed = product.orderItems.reduce(
        (sum, item) => sum + item.quantity,
        0,
      );
      const suggestedProduction = Math.max(
        0,
        committed + product.stockAlertThreshold - stock,
      );

      return {
        productId: product.id,
        productName: product.name,
        currentStock: stock,
        committedOrders: committed,
        threshold: product.stockAlertThreshold,
        suggestedProduction,
        rationale:
          'Suggestion based on confirmed/scheduled demand plus threshold minus current stock.',
      };
    });
  }

  async customerClassification() {
    const customers = await this.prisma.customer.findMany({
      where: { deletedAt: null },
      include: {
        orders: { where: { deletedAt: null }, orderBy: { createdAt: 'desc' } },
        followUpTasks: {
          where: { deletedAt: null },
          orderBy: { dueDate: 'asc' },
        },
      },
    });

    return customers.map((customer) => {
      const lastOrder = customer.orders[0]?.createdAt;
      const daysWithoutOrder = lastOrder
        ? Math.floor((Date.now() - lastOrder.getTime()) / (1000 * 60 * 60 * 24))
        : 999;
      let segment: CustomerSegment = CustomerSegment.NEW;

      if (!lastOrder) {
        segment = CustomerSegment.NEW;
      } else if (daysWithoutOrder <= 30) {
        segment = CustomerSegment.ACTIVE;
      } else if (
        customer.followUpTasks.some((task) =>
          ['OPEN', 'IN_PROGRESS'].includes(task.status),
        )
      ) {
        segment = CustomerSegment.TO_CONTACT;
      } else if (daysWithoutOrder <= 60) {
        segment = CustomerSegment.AT_RISK;
      } else {
        segment = CustomerSegment.INACTIVE;
      }

      return {
        customerId: customer.id,
        name: `${customer.firstName} ${customer.lastName ?? ''}`.trim(),
        suggestedSegment: segment,
        currentSegment: customer.segment,
        daysWithoutOrder,
      };
    });
  }

  async dailyOperationalSummary(): Promise<
    DailyOperationalSummary & { lowRotationLots: number }
  > {
    const [
      pendingOrders,
      customersToContact,
      criticalStockItems,
      slowOrExpiringLots,
    ] = await this.prisma.$transaction([
      this.prisma.order.count({
        where: {
          deletedAt: null,
          status: {
            in: [OrderStatus.PENDING_CONFIRMATION, OrderStatus.CONFIRMED],
          },
        },
      }),
      this.prisma.followUpTask.count({
        where: { deletedAt: null, status: { in: ['OPEN', 'IN_PROGRESS'] } },
      }),
      this.prisma.product.count({
        where: {
          deletedAt: null,
          isActive: true,
          alerts: {
            some: { deletedAt: null, isResolved: false, type: 'LOW_STOCK' },
          },
        },
      }),
      this.prisma.productionLot.count({
        where: {
          deletedAt: null,
          OR: [
            {
              expiresAt: {
                lte: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7),
              },
            },
            { availableUnits: { gt: 0 }, allocations: { none: {} } },
          ],
        },
      }),
    ]);

    return {
      pendingOrders,
      customersToContact,
      criticalStockItems,
      slowOrExpiringLots,
      lowRotationLots: slowOrExpiringLots,
    };
  }
}
