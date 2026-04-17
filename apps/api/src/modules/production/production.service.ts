import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { buildPaginationMeta } from '@anita-platform/shared-utils';
import { LotStatus, Prisma } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  AllocateLotToOrderDto,
  CreateIngredientDto,
  CreateIngredientLotDto,
  CreateProductionLotDto,
  IngredientLotsQueryDto,
  IngredientsQueryDto,
  ProductionLotsQueryDto,
  RecordLotConsumptionDto,
  RecordLotWasteDto,
} from './dto/production.dto';

@Injectable()
export class ProductionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async findLots(query: ProductionLotsQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const where = {
      deletedAt: null,
      status: query.status,
      OR: query.search
        ? [
            { code: { contains: query.search } },
            { product: { name: { contains: query.search } } },
          ]
        : undefined,
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.productionLot.findMany({
        where,
        include: {
          product: true,
          allocations: true,
          consumptions: true,
          ingredientConsumptions: {
            include: {
              ingredient: true,
            },
          },
          wastes: true,
        },
        orderBy: { expiresAt: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.productionLot.count({ where }),
    ]);

    return { data, meta: buildPaginationMeta(query, total) };
  }

  async findLot(id: string) {
    const lot = await this.prisma.productionLot.findFirst({
      where: { id, deletedAt: null },
      include: {
        product: true,
        allocations: { include: { order: true } },
        consumptions: true,
        ingredientConsumptions: {
          include: {
            ingredient: true,
            lot: true,
          },
        },
        wastes: true,
      },
    });
    if (!lot) {
      throw new NotFoundException('Production lot not found');
    }
    return lot;
  }

  async createLot(dto: CreateProductionLotDto, actorId?: string) {
    const product = await this.prisma.product.findFirst({
      where: { id: dto.productId, deletedAt: null },
      include: {
        recipeItems: {
          include: {
            ingredient: true,
          },
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        },
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const ingredientPlan =
      product.recipeItems.length > 0
        ? await this.buildIngredientConsumptionPlan(
            dto.producedUnits,
            product.recipeYieldUnits,
            product.recipeItems,
          )
        : [];

    const created = await this.prisma.$transaction(async (tx) => {
      const totalConsumedCost = ingredientPlan.reduce(
        (sum, item) => sum + item.totalCost,
        0,
      );
      const totalCost =
        dto.totalCost !== undefined && dto.totalCost !== null && dto.totalCost > 0
          ? dto.totalCost
          : totalConsumedCost;
      const unitCost =
        dto.unitCost !== undefined && dto.unitCost !== null && dto.unitCost > 0
          ? dto.unitCost
          : dto.producedUnits > 0
            ? totalCost / dto.producedUnits
            : 0;

      const code = `LOT-${new Date(dto.producedAt)
        .toISOString()
        .slice(0, 10)
        .replace(/-/g, '')}-${Math.floor(Math.random() * 1000)
        .toString()
        .padStart(3, '0')}`;

      const lot = await tx.productionLot.create({
        data: {
          code,
          productId: dto.productId,
          producedAt: new Date(dto.producedAt),
          expiresAt: new Date(dto.expiresAt),
          plannedUnits: dto.plannedUnits,
          producedUnits: dto.producedUnits,
          availableUnits: dto.availableUnits,
          unitCost,
          totalCost,
          status: dto.status ?? LotStatus.COMPLETED,
          notes: dto.notes,
          createdBy: actorId,
        },
      });

      for (const item of ingredientPlan) {
        for (const consumption of item.consumptions) {
          await tx.ingredientLot.update({
            where: { id: consumption.lotId },
            data: {
              availableQuantity: { decrement: consumption.quantity },
              updatedBy: actorId,
            },
          });

          await tx.ingredientLotConsumption.create({
            data: {
              lotId: consumption.lotId,
              ingredientId: item.ingredientId,
              productionLotId: lot.id,
              quantity: consumption.quantity,
              reason: 'PRODUCTION_LOT_CREATE',
              notes: `Consumo automatico para ${product.name}`,
              createdBy: actorId,
            },
          });
        }
      }

      return lot;
    });

    await this.auditService.record({
      actorUserId: actorId,
      action: 'PRODUCTION_LOT_CREATE',
      entityType: 'ProductionLot',
      entityId: created.id,
    });
    return created;
  }

  async recordConsumption(dto: RecordLotConsumptionDto, actorId?: string) {
    const lot = await this.findLot(dto.lotId);
    if (lot.availableUnits < dto.quantity) {
      throw new NotFoundException('Lot does not have enough units available');
    }
    const consumption = await this.prisma.lotConsumption.create({
      data: {
        lotId: dto.lotId,
        productId: dto.productId,
        quantity: dto.quantity,
        reason: dto.reason,
        orderId: dto.orderId,
        createdBy: actorId,
      },
    });
    await this.prisma.productionLot.update({
      where: { id: dto.lotId },
      data: {
        availableUnits: { decrement: dto.quantity },
        usedUnits: { increment: dto.quantity },
        updatedBy: actorId,
      },
    });
    return consumption;
  }

  async recordWaste(dto: RecordLotWasteDto, actorId?: string) {
    const lot = await this.findLot(dto.lotId);
    if (lot.availableUnits < dto.quantity) {
      throw new NotFoundException('Lot does not have enough units available');
    }
    const waste = await this.prisma.lotWaste.create({
      data: {
        lotId: dto.lotId,
        quantity: dto.quantity,
        reason: dto.reason,
        createdBy: actorId,
      },
    });
    await this.prisma.productionLot.update({
      where: { id: dto.lotId },
      data: {
        availableUnits: { decrement: dto.quantity },
        updatedBy: actorId,
      },
    });
    return waste;
  }

  async allocateToOrder(dto: AllocateLotToOrderDto, actorId?: string) {
    const lot = await this.findLot(dto.lotId);
    if (lot.availableUnits < dto.quantity) {
      throw new NotFoundException('Lot does not have enough units available');
    }
    const allocation = await this.prisma.lotOrderAllocation.create({
      data: {
        ...dto,
        createdBy: actorId,
      },
    });
    await this.prisma.productionLot.update({
      where: { id: dto.lotId },
      data: {
        availableUnits: { decrement: dto.quantity },
        reservedUnits: { increment: dto.quantity },
        updatedBy: actorId,
      },
    });
    await this.auditService.record({
      actorUserId: actorId,
      action: 'LOT_ORDER_ALLOCATION_CREATE',
      entityType: 'LotOrderAllocation',
      entityId: allocation.id,
    });
    return allocation;
  }

  async stockSummary() {
    const products = await this.prisma.product.findMany({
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

    return products.map((product) => ({
      productId: product.id,
      productName: product.name,
      totalAvailable: product.lots.reduce(
        (sum, lot) => sum + lot.availableUnits,
        0,
      ),
      totalReserved: product.lots.reduce(
        (sum, lot) => sum + lot.reservedUnits,
        0,
      ),
      lots: product.lots.length,
    }));
  }

  async findIngredients(query: IngredientsQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const where = {
      deletedAt: null,
      supplierId: query.supplierId,
      OR: query.search
        ? [
            { name: { contains: query.search } },
            { sku: { contains: query.search } },
          ]
        : undefined,
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.ingredient.findMany({
        where,
        include: {
          supplier: true,
          lots: {
            where: { deletedAt: null },
            select: {
              availableQuantity: true,
              expiresAt: true,
            },
          },
        },
        orderBy: { name: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.ingredient.count({ where }),
    ]);

    return {
      data: data.map((ingredient) => this.serializeIngredient(ingredient)),
      meta: buildPaginationMeta(query, total),
    };
  }

  async createIngredient(dto: CreateIngredientDto, actorId?: string) {
    const created = await this.prisma.ingredient.create({
      data: {
        ...dto,
        createdBy: actorId,
      },
    });

    await this.auditService.record({
      actorUserId: actorId,
      action: 'INGREDIENT_CREATE',
      entityType: 'Ingredient',
      entityId: created.id,
    });

    return created;
  }

  async findIngredientLots(query: IngredientLotsQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const where = {
      deletedAt: null,
      ingredientId: query.ingredientId,
      OR: query.search
        ? [
            { code: { contains: query.search } },
            { ingredient: { name: { contains: query.search } } },
          ]
        : undefined,
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.ingredientLot.findMany({
        where,
        include: {
          ingredient: true,
          supplier: true,
        },
        orderBy: [{ expiresAt: 'asc' }, { receivedAt: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.ingredientLot.count({ where }),
    ]);

    return { data, meta: buildPaginationMeta(query, total) };
  }

  async createIngredientLot(dto: CreateIngredientLotDto, actorId?: string) {
    const ingredient = await this.prisma.ingredient.findFirst({
      where: { id: dto.ingredientId, deletedAt: null },
    });
    if (!ingredient) {
      throw new NotFoundException('Ingredient not found');
    }

    const code = this.buildIngredientLotCode(ingredient.name);
    const created = await this.prisma.ingredientLot.create({
      data: {
        code,
        ingredientId: dto.ingredientId,
        supplierId: dto.supplierId,
        receivedAt: new Date(dto.receivedAt),
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
        receivedQuantity: dto.receivedQuantity,
        availableQuantity: dto.availableQuantity,
        unitCost: dto.unitCost ?? 0,
        totalCost:
          dto.totalCost ?? (dto.unitCost ?? 0) * dto.receivedQuantity,
        notes: dto.notes,
        createdBy: actorId,
      },
    });

    await this.auditService.record({
      actorUserId: actorId,
      action: 'INGREDIENT_LOT_CREATE',
      entityType: 'IngredientLot',
      entityId: created.id,
    });

    return created;
  }

  async ingredientStockSummary() {
    const ingredients = await this.prisma.ingredient.findMany({
      where: { deletedAt: null, isActive: true },
      include: {
        lots: {
          where: { deletedAt: null },
          orderBy: [{ expiresAt: 'asc' }, { receivedAt: 'asc' }],
        },
      },
      orderBy: { name: 'asc' },
    });

    return ingredients.map((ingredient) =>
      this.serializeIngredient(ingredient),
    );
  }

  private serializeIngredient(ingredient: any) {
    const totalAvailable = ingredient.lots.reduce(
      (sum: number, lot: any) => sum + Number(lot.availableQuantity),
      0,
    );

    return {
      ...ingredient,
      totalAvailable,
      nextExpiry:
        ingredient.lots
          .map((lot: any) => lot.expiresAt)
          .filter(Boolean)
          .sort((a: Date, b: Date) => a.getTime() - b.getTime())[0] ?? null,
    };
  }

  private async buildIngredientConsumptionPlan(
    producedUnits: number,
    recipeYieldUnits: number | null,
    recipeItems: Array<{
      ingredientId: string;
      quantity: Prisma.Decimal;
      ingredient: { name: string };
    }>,
  ) {
    if (!recipeYieldUnits || recipeYieldUnits <= 0) {
      throw new BadRequestException(
        'El producto tiene receta, pero no tiene rendimiento por receta configurado.',
      );
    }

    const multiplier = producedUnits / recipeYieldUnits;
    const plan: Array<{
      ingredientId: string;
      ingredientName: string;
      requiredQuantity: number;
      totalCost: number;
      consumptions: Array<{ lotId: string; quantity: number }>;
    }> = [];

    for (const recipeItem of recipeItems) {
      const requiredQuantity = Number(recipeItem.quantity) * multiplier;
      const lots = await this.prisma.ingredientLot.findMany({
        where: {
          ingredientId: recipeItem.ingredientId,
          deletedAt: null,
          availableQuantity: { gt: 0 },
        },
        orderBy: [{ expiresAt: 'asc' }, { receivedAt: 'asc' }],
      });

      const totalAvailable = lots.reduce(
        (sum, lot) => sum + Number(lot.availableQuantity),
        0,
      );

      if (totalAvailable < requiredQuantity) {
        throw new BadRequestException(
          `No hay suficiente inventario de ${recipeItem.ingredient.name}. Requerido: ${requiredQuantity.toFixed(
            2,
          )}. Disponible: ${totalAvailable.toFixed(2)}.`,
        );
      }

      let remaining = requiredQuantity;
      let totalCost = 0;
      const consumptions: Array<{ lotId: string; quantity: number }> = [];

      for (const lot of lots) {
        if (remaining <= 0) {
          break;
        }

        const available = Number(lot.availableQuantity);
        const consumed = Math.min(available, remaining);
        remaining -= consumed;
        totalCost += consumed * Number(lot.unitCost ?? 0);
        consumptions.push({ lotId: lot.id, quantity: consumed });
      }

      plan.push({
        ingredientId: recipeItem.ingredientId,
        ingredientName: recipeItem.ingredient.name,
        requiredQuantity,
        totalCost,
        consumptions,
      });
    }

    return plan;
  }

  private buildIngredientLotCode(name: string) {
    const prefix = name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '')
      .slice(0, 6);
    return `ING-${prefix}-${Date.now()}`;
  }
}
