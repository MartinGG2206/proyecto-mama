import { IngredientUnit, PrismaClient, RoleCode } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const roles = await Promise.all(
    [
      { code: RoleCode.ADMIN, name: 'Admin', description: 'Full operational access' },
      { code: RoleCode.OPERATOR, name: 'Operator', description: 'Assisted operations access' },
      { code: RoleCode.CUSTOMER, name: 'Customer', description: 'Customer portal access' },
    ].map((role) =>
      prisma.role.upsert({
        where: { code: role.code },
        update: role,
        create: role,
      }),
    ),
  );

  const adminRole = roles.find((role) => role.code === RoleCode.ADMIN);
  const adminPassword = await bcrypt.hash('Admin123*', 10);

  await prisma.user.upsert({
    where: { email: 'admin@anita.local' },
    update: {
      firstName: 'Anita',
      lastName: 'Admin',
      passwordHash: adminPassword,
      roleId: adminRole!.id,
      isActive: true,
      updatedBy: 'seed',
    },
    create: {
      firstName: 'Anita',
      lastName: 'Admin',
      email: 'admin@anita.local',
      passwordHash: adminPassword,
      roleId: adminRole!.id,
      isActive: true,
      createdBy: 'seed',
    },
  });

  await prisma.businessConfiguration.upsert({
    where: { singletonKey: 'default' },
    update: {
      businessName: 'Anita',
      businessWhatsapp: '',
      businessEmail: null,
      businessAddress: null,
      currency: 'COP',
      timezone: 'America/Bogota',
      deliveryCapacityPerDay: 50,
      defaultLeadTimeHours: 24,
      lowStockThreshold: 10,
      lotExpiryAlertDays: 7,
      allowGuestCheckout: true,
      settingsJson: {
        checkoutNotesOptional: true,
        assistedOperationFirst: true,
      },
      updatedBy: 'seed',
    },
    create: {
      singletonKey: 'default',
      businessName: 'Anita',
      businessWhatsapp: '',
      businessEmail: null,
      businessAddress: null,
      currency: 'COP',
      timezone: 'America/Bogota',
      deliveryCapacityPerDay: 50,
      defaultLeadTimeHours: 24,
      lowStockThreshold: 10,
      lotExpiryAlertDays: 7,
      allowGuestCheckout: true,
      settingsJson: {
        checkoutNotesOptional: true,
        assistedOperationFirst: true,
      },
      createdBy: 'seed',
    },
  });

  await prisma.category.upsert({
    where: { slug: 'waffles' },
    update: {
      name: 'Waffles',
      description: 'Categoria principal',
      sortOrder: 1,
      isActive: true,
      updatedBy: 'seed',
    },
    create: {
      name: 'Waffles',
      slug: 'waffles',
      description: 'Categoria principal',
      sortOrder: 1,
      isActive: true,
      createdBy: 'seed',
    },
  });

  await prisma.category.upsert({
    where: { slug: 'pandequesos' },
    update: {
      name: 'Pandequesos',
      description: 'Categoria principal',
      sortOrder: 2,
      isActive: true,
      updatedBy: 'seed',
    },
    create: {
      name: 'Pandequesos',
      slug: 'pandequesos',
      description: 'Categoria principal',
      sortOrder: 2,
      isActive: true,
      createdBy: 'seed',
    },
  });

  const ingredients = await Promise.all(
    [
      { name: 'Almidon', slug: 'almidon', sku: 'ING-ALMIDON', unit: IngredientUnit.G },
      { name: 'Queso costeno', slug: 'queso-costeno', sku: 'ING-QUESO-COSTENO', unit: IngredientUnit.G },
      { name: 'Queso campesino', slug: 'queso-campesino', sku: 'ING-QUESO-CAMPESINO', unit: IngredientUnit.G },
      { name: 'Azucar', slug: 'azucar', sku: 'ING-AZUCAR', unit: IngredientUnit.G },
      { name: 'Margarita', slug: 'margarita', sku: 'ING-MARGARITA', unit: IngredientUnit.G },
      { name: 'Leche', slug: 'leche', sku: 'ING-LECHE', unit: IngredientUnit.ML },
    ].map((ingredient) =>
      prisma.ingredient.upsert({
        where: { slug: ingredient.slug },
        update: {
          ...ingredient,
          description: 'Ingrediente base de la receta privada de Anita',
          isActive: true,
          updatedBy: 'seed',
        },
        create: {
          ...ingredient,
          description: 'Ingrediente base de la receta privada de Anita',
          isActive: true,
          createdBy: 'seed',
        },
      }),
    ),
  );

  const recipeTargets = await prisma.product.findMany({
    where: {
      deletedAt: null,
      slug: { in: ['pandequesos', 'waffles'] },
    },
  });

  const recipeMap = new Map(
    ingredients.map((ingredient) => [ingredient.slug, ingredient.id]),
  );

  for (const product of recipeTargets) {
    await prisma.product.update({
      where: { id: product.id },
      data: {
        recipeYieldUnits: 36,
        unitWeightGrams: 44,
        updatedBy: 'seed',
      },
    });

    await prisma.productRecipeItem.deleteMany({
      where: { productId: product.id },
    });

    await prisma.productRecipeItem.createMany({
      data: [
        { productId: product.id, ingredientId: recipeMap.get('almidon')!, quantity: 487.5, sortOrder: 0, createdBy: 'seed', updatedBy: 'seed' },
        { productId: product.id, ingredientId: recipeMap.get('queso-costeno')!, quantity: 375, sortOrder: 1, createdBy: 'seed', updatedBy: 'seed' },
        { productId: product.id, ingredientId: recipeMap.get('queso-campesino')!, quantity: 375, sortOrder: 2, createdBy: 'seed', updatedBy: 'seed' },
        { productId: product.id, ingredientId: recipeMap.get('azucar')!, quantity: 45, sortOrder: 3, createdBy: 'seed', updatedBy: 'seed' },
        { productId: product.id, ingredientId: recipeMap.get('margarita')!, quantity: 150, sortOrder: 4, createdBy: 'seed', updatedBy: 'seed' },
        { productId: product.id, ingredientId: recipeMap.get('leche')!, quantity: 150, sortOrder: 5, createdBy: 'seed', updatedBy: 'seed' },
      ],
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
