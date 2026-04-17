import { Injectable } from '@nestjs/common';
import { buildPaginationMeta } from '@anita-platform/shared-utils';
import { AlertSeverity, LotStatus } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { AlertsQueryDto } from './dto/alert.dto';

@Injectable()
export class AlertsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async findAll(query: AlertsQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const where = {
      deletedAt: null,
      severity: query.severity,
      isResolved: query.isResolved,
    };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.alert.findMany({
        where,
        orderBy: [{ isResolved: 'asc' }, { createdAt: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.alert.count({ where }),
    ]);
    return { data, meta: buildPaginationMeta(query, total) };
  }

  async resolve(id: string, actorId?: string) {
    const updated = await this.prisma.alert.update({
      where: { id },
      data: { isResolved: true, resolvedAt: new Date(), updatedBy: actorId },
    });
    await this.auditService.record({
      actorUserId: actorId,
      action: 'ALERT_RESOLVE',
      entityType: 'Alert',
      entityId: updated.id,
    });
    return updated;
  }

  async refreshOperationalAlerts(actorId?: string) {
    const lowStockProducts = await this.prisma.product.findMany({
      where: { deletedAt: null, isActive: true },
      include: {
        lots: {
          where: {
            deletedAt: null,
            status: { in: [LotStatus.COMPLETED, LotStatus.IN_PRODUCTION] },
          },
        },
      },
    });

    const expiringLots = await this.prisma.productionLot.findMany({
      where: {
        deletedAt: null,
        status: LotStatus.COMPLETED,
        expiresAt: { lte: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7) },
      },
    });

    for (const product of lowStockProducts) {
      const available = product.lots.reduce(
        (sum, lot) => sum + lot.availableUnits,
        0,
      );
      if (available <= product.stockAlertThreshold) {
        await this.prisma.alert
          .create({
            data: {
              type: 'LOW_STOCK',
              title: `${product.name} low stock`,
              description: `Available stock ${available} is at or below threshold ${product.stockAlertThreshold}.`,
              severity:
                available === 0 ? AlertSeverity.CRITICAL : AlertSeverity.HIGH,
              productId: product.id,
              entityType: 'Product',
              entityId: product.id,
              createdBy: actorId,
            },
          })
          .catch(() => undefined);
      }
    }

    for (const lot of expiringLots) {
      await this.prisma.alert
        .create({
          data: {
            type: 'LOT_EXPIRY',
            title: `${lot.code} is nearing expiry`,
            description: `Lot expires on ${lot.expiresAt.toISOString()}.`,
            severity: AlertSeverity.MEDIUM,
            lotId: lot.id,
            entityType: 'ProductionLot',
            entityId: lot.id,
            createdBy: actorId,
          },
        })
        .catch(() => undefined);
    }

    return {
      refreshed: true,
      lowStockProducts: lowStockProducts.length,
      expiringLots: expiringLots.length,
    };
  }
}
