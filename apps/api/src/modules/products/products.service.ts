import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { LotStatus, Prisma } from '@prisma/client';
import { mkdir } from 'fs/promises';
import { join } from 'path';
import { buildPaginationMeta } from '@anita-platform/shared-utils';
import sharp from 'sharp';
import { resolveUploadsRoot } from '../../common/utils/uploads-path.util';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateProductDto,
  ProductRecipeItemDto,
  ProductsQueryDto,
  UpdateProductDto,
} from './dto/product.dto';

const DEFAULT_PACKAGING_NAME = 'Presentacion base';
const DEFAULT_PACKAGING_DESCRIPTION =
  'Presentacion creada automaticamente desde el precio del producto.';
const AUTO_STOCK_LOT_NOTE = '[AUTO_STOCK_LOT]';

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async findCatalog(query: ProductsQueryDto) {
    return this.findMany(query, false);
  }

  async findAll(query: ProductsQueryDto) {
    return this.findMany(query, true);
  }

  async findCatalogOne(id: string) {
    return this.findById(id, false);
  }

  async findOne(id: string) {
    return this.findById(id, true);
  }

  async create(dto: CreateProductDto, actorId?: string) {
    const {
      price,
      stock,
      description,
      shortDescription,
      longDescription,
      recipeItems,
      ...productData
    } = dto;
    const created = await this.prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          ...productData,
          shortDescription: description ?? shortDescription,
          longDescription: description ?? longDescription,
          frozenStorageDays: dto.frozenStorageDays ?? 90,
          stockAlertThreshold: dto.stockAlertThreshold ?? 10,
          createdBy: actorId,
        },
      });

      if (price !== undefined) {
        await this.ensureDefaultPackaging(tx, product.id, price, actorId);
      }

      if (recipeItems !== undefined) {
        await this.syncRecipeItems(tx, product.id, recipeItems, actorId);
      }

      if (stock !== undefined) {
        await this.syncAutoStockLot(
          tx,
          product.id,
          stock,
          dto.frozenStorageDays ?? 90,
          actorId,
        );
      }

      return product;
    });

    await this.auditService.record({
      actorUserId: actorId,
      action: 'PRODUCT_CREATE',
      entityType: 'Product',
      entityId: created.id,
    });
    return this.findOne(created.id);
  }

  async update(id: string, dto: UpdateProductDto, actorId?: string) {
    const existing = await this.findOne(id);
    const {
      price,
      stock,
      description,
      shortDescription,
      longDescription,
      recipeItems,
      ...productData
    } = dto;
    const updated = await this.prisma.$transaction(async (tx) => {
      const product = await tx.product.update({
        where: { id },
        data: {
          ...productData,
          shortDescription:
            description !== undefined
              ? description
              : shortDescription,
          longDescription:
            description !== undefined
              ? description
              : longDescription,
          updatedBy: actorId,
        },
      });

      if (price !== undefined) {
        await this.ensureDefaultPackaging(tx, product.id, price, actorId);
      }

      if (recipeItems !== undefined) {
        await this.syncRecipeItems(tx, product.id, recipeItems, actorId);
      }

      if (stock !== undefined) {
        await this.syncAutoStockLot(
          tx,
          product.id,
          stock,
          product.frozenStorageDays ?? existing.frozenStorageDays ?? 90,
          actorId,
        );
      }

      return product;
    });

    await this.auditService.record({
      actorUserId: actorId,
      action: 'PRODUCT_UPDATE',
      entityType: 'Product',
      entityId: updated.id,
    });
    return this.findOne(updated.id);
  }

  async uploadImage(file: Express.Multer.File, actorId?: string) {
    if (!file) {
      throw new BadRequestException('Image file is required');
    }

    const uploadsRoot = resolveUploadsRoot();
    const targetDirectory = join(uploadsRoot, 'products');
    await mkdir(targetDirectory, { recursive: true });

    const fileName = `product-${Date.now()}-${Math.random().toString(36).slice(2, 10)}.webp`;
    const targetPath = join(targetDirectory, fileName);

    await sharp(file.buffer)
      .rotate()
      .resize({
        width: 1600,
        height: 1600,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality: 82 })
      .toFile(targetPath);

    await this.auditService.record({
      actorUserId: actorId,
      action: 'PRODUCT_IMAGE_UPLOAD',
      entityType: 'ProductImage',
      entityId: fileName,
    });

    return {
      imageUrl: `/uploads/products/${fileName}`,
    };
  }

  async softDelete(id: string, actorId?: string) {
    await this.findOne(id);
    return this.prisma.product.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false, updatedBy: actorId },
    });
  }

  private async findMany(query: ProductsQueryDto, includeRecipe: boolean) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const where = {
      deletedAt: null,
      categoryId: query.categoryId,
      isActive: query.activeOnly ? true : undefined,
      OR: query.search
        ? [
            { name: { contains: query.search } },
            { sku: { contains: query.search } },
          ]
        : undefined,
    };

    const [products, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        include: this.buildProductInclude(includeRecipe, true),
        orderBy: { updatedAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.product.count({ where }),
    ]);

    const data = products.map((product) =>
      this.serializeProduct(product, includeRecipe),
    );

    return { data, meta: buildPaginationMeta(query, total) };
  }

  private async findById(id: string, includeRecipe: boolean) {
    const product = await this.prisma.product.findFirst({
      where: { id, deletedAt: null },
      include: this.buildProductInclude(includeRecipe, false),
    });
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    return this.serializeProduct(product, includeRecipe);
  }

  private serializeProduct(product: any, includeRecipe: boolean) {
    const {
      recipeItems,
      recipeYieldUnits,
      unitWeightGrams,
      supplier,
      ...baseProduct
    } = product;
    const defaultPackaging =
      baseProduct.packagingOptions.find((packaging: any) => packaging.isDefault) ??
      baseProduct.packagingOptions[0] ??
      null;
    const availableUnits = baseProduct.lots.reduce(
      (sum: number, lot: any) => sum + lot.availableUnits,
      0,
    );
    const reservedUnits = baseProduct.lots.reduce(
      (sum: number, lot: any) => sum + lot.reservedUnits,
      0,
    );

    return {
      ...baseProduct,
      description: baseProduct.longDescription ?? baseProduct.shortDescription ?? '',
      price: defaultPackaging ? Number(defaultPackaging.price) : null,
      stock: availableUnits,
      recipeYieldUnits: includeRecipe ? recipeYieldUnits : undefined,
      unitWeightGrams:
        includeRecipe && unitWeightGrams !== null && unitWeightGrams !== undefined
          ? Number(unitWeightGrams)
          : undefined,
      recipeItems: includeRecipe
        ? (recipeItems ?? []).map((item: any) => ({
            ...item,
            quantity: Number(item.quantity),
          }))
        : undefined,
      stockSummary: {
        availableUnits,
        reservedUnits,
        nearestExpiry:
          baseProduct.lots
            .map((lot: any) => lot.expiresAt)
            .sort((a: Date, b: Date) => a.getTime() - b.getTime())[0] ?? null,
      },
    };
  }

  private buildProductInclude(includeRecipe: boolean, activePackagingOnly: boolean): any {
    return {
      category: true,
      packagingOptions: {
        where: {
          deletedAt: null,
          ...(activePackagingOnly ? { isActive: true } : {}),
        },
        orderBy: [{ isDefault: 'desc' as const }, { createdAt: 'asc' as const }],
      },
      lots: {
        where: { deletedAt: null },
        ...(activePackagingOnly
          ? {
              select: {
                availableUnits: true,
                reservedUnits: true,
                expiresAt: true,
              },
            }
          : { orderBy: { expiresAt: 'asc' as const } }),
      },
      ...(includeRecipe
        ? {
            recipeItems: {
              include: {
                ingredient: true,
              },
              orderBy: [{ sortOrder: 'asc' as const }, { createdAt: 'asc' as const }],
            },
          }
        : {}),
    };
  }

  private async ensureDefaultPackaging(
    tx: Prisma.TransactionClient,
    productId: string,
    price: number,
    actorId?: string,
  ) {
    const defaultPackaging = await tx.productPackaging.findFirst({
      where: { productId, deletedAt: null, isDefault: true },
      orderBy: { createdAt: 'asc' },
    });

    if (defaultPackaging) {
      await tx.productPackaging.update({
        where: { id: defaultPackaging.id },
        data: {
          price,
          isActive: true,
          updatedBy: actorId,
        },
      });
      return;
    }

    await tx.productPackaging.create({
      data: {
        productId,
        name: DEFAULT_PACKAGING_NAME,
        sku: this.buildDefaultPackagingSku(productId),
        description: DEFAULT_PACKAGING_DESCRIPTION,
        price,
        isDefault: true,
        isActive: true,
        createdBy: actorId,
      },
    });
  }

  private buildDefaultPackagingSku(productId: string) {
    return `AUTO-${productId.slice(0, 8)}-${Date.now()}`;
  }

  private async syncRecipeItems(
    tx: Prisma.TransactionClient,
    productId: string,
    recipeItems: ProductRecipeItemDto[],
    actorId?: string,
  ) {
    const duplicates = new Set<string>();
    for (const item of recipeItems) {
      if (duplicates.has(item.ingredientId)) {
        throw new BadRequestException('No puedes repetir ingredientes en la receta.');
      }
      duplicates.add(item.ingredientId);
    }

    const ingredientIds = recipeItems.map((item) => item.ingredientId);
    if (ingredientIds.length) {
      const count = await tx.ingredient.count({
        where: { id: { in: ingredientIds }, deletedAt: null, isActive: true },
      });
      if (count !== ingredientIds.length) {
        throw new BadRequestException('La receta contiene ingredientes invalidos o inactivos.');
      }
    }

    await tx.productRecipeItem.deleteMany({
      where: { productId },
    });

    if (!recipeItems.length) {
      return;
    }

    await tx.productRecipeItem.createMany({
      data: recipeItems.map((item, index) => ({
        productId,
        ingredientId: item.ingredientId,
        quantity: item.quantity,
        sortOrder: index,
        createdBy: actorId,
        updatedBy: actorId,
      })),
    });
  }

  private async syncAutoStockLot(
    tx: Prisma.TransactionClient,
    productId: string,
    stock: number,
    frozenStorageDays: number,
    actorId?: string,
  ) {
    const lots = await tx.productionLot.findMany({
      where: {
        productId,
        deletedAt: null,
      },
      orderBy: { createdAt: 'asc' },
    });

    const autoLot =
      lots.find((lot) => lot.notes === AUTO_STOCK_LOT_NOTE) ?? null;
    const manualLots = lots.filter((lot) => lot.notes !== AUTO_STOCK_LOT_NOTE);
    const manualAvailable = manualLots.reduce(
      (sum, lot) => sum + lot.availableUnits,
      0,
    );

    if (stock < manualAvailable) {
      throw new BadRequestException(
        `No puedes dejar el stock total en ${stock} porque ya existen ${manualAvailable} unidades cargadas en lotes manuales.`,
      );
    }

    const autoAvailable = stock - manualAvailable;
    const now = new Date();
    const expiresAt = new Date(now);
    expiresAt.setDate(expiresAt.getDate() + frozenStorageDays);

    if (autoLot) {
      await tx.productionLot.update({
        where: { id: autoLot.id },
        data: {
          plannedUnits: autoAvailable,
          producedUnits: autoAvailable,
          availableUnits: autoAvailable,
          status: LotStatus.COMPLETED,
          producedAt: now,
          expiresAt,
          updatedBy: actorId,
        },
      });
      return;
    }

    await tx.productionLot.create({
      data: {
        code: this.buildAutoStockLotCode(productId),
        productId,
        producedAt: now,
        expiresAt,
        plannedUnits: autoAvailable,
        producedUnits: autoAvailable,
        availableUnits: autoAvailable,
        reservedUnits: 0,
        usedUnits: 0,
        unitCost: 0,
        totalCost: 0,
        status: LotStatus.COMPLETED,
        notes: AUTO_STOCK_LOT_NOTE,
        createdBy: actorId,
      },
    });
  }

  private buildAutoStockLotCode(productId: string) {
    return `AUTO-STOCK-${productId.slice(0, 8)}-${Date.now()}`;
  }
}
