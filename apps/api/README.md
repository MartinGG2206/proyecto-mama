# API

Backend NestJS para la operacion asistida de Anita Platform.

## Modulos

- auth
- users
- roles
- customers
- addresses
- communications
- categories
- products
- packaging
- suppliers
- orders
- payments
- production
- configuration
- alerts
- reports
- audit
- ai-assistant

## Comandos

```bash
npm run start:dev -w @anita-platform/api
npm run build -w @anita-platform/api
npm run prisma:generate -w @anita-platform/api
npm run prisma:migrate -w @anita-platform/api
npm run prisma:deploy -w @anita-platform/api
npm run prisma:seed -w @anita-platform/api
```

## Swagger

- URL local: `http://localhost:3000/api/docs`

## Prisma

- Schema: [prisma/schema.prisma](./prisma/schema.prisma)
- Seed: [prisma/seed.ts](./prisma/seed.ts)
- Migracion inicial: [prisma/migrations/20260414_000000_initial/migration.sql](./prisma/migrations/20260414_000000_initial/migration.sql)

## Credenciales seed previstas

- `admin@anita.local`
- `Admin123*`

## Alcance del seed

- solo crea bootstrap minimo del sistema
- no crea proveedores, productos, stock, pedidos ni clientes demo
- deja unicamente roles, admin inicial, configuracion minima y categorias base

## Imagenes de producto

- las imagenes se suben como archivo desde el admin
- el backend las optimiza y las guarda en `apps/api/uploads/products`
- la base de datos solo almacena la ruta relativa, no el binario
