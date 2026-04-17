# Base de datos

## Motor

- MySQL 8+ o MariaDB compatible con Prisma

## Pasos

1. Crear base `anita_platform`.
2. Crear usuario con permisos.
3. Configurar `DATABASE_URL`.
4. Ejecutar:

```bash
npm run prisma:generate
npm run prisma:deploy
```

5. Cargar seed si deseas bootstrap minimo:

```bash
npm run prisma:seed
```

## Seed previsto

- roles
- admin inicial
- configuracion minima
- categorias base: `Waffles` y `Pandequesos`
- sin proveedores
- sin productos
- sin stock
- sin pedidos
- sin clientes operativos
