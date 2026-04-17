# Anita Platform

Monorepo D2C para alimentos congelados con operacion asistida primero, backend administrativo como fuente de verdad y frontend cliente como canal comercial complementario.

## Estructura

```text
apps/
  api/          NestJS + Prisma + JWT + Swagger
  admin-web/    Angular panel administrativo
  client-web/   Angular storefront cliente
packages/
  shared-types/
  shared-utils/
docs/
```

## Scripts

```bash
npm install
npm run prisma:generate
npm run build
npm test
```

Desarrollo:

```bash
npm run dev:up
```

El comando `npm run dev:up` hace lo siguiente:

- arranca Docker Desktop si hace falta
- levanta MySQL local en `127.0.0.1:3307`
- espera a que la base este healthy
- ejecuta `prisma generate`, `prisma deploy` y `prisma seed`
- arranca API, admin y client en background

Comandos utiles:

```bash
npm run dev:status
npm run dev:down
npm run dev:db:reset
```

URLs locales:

- API: `http://localhost:3000/api`
- Swagger: `http://localhost:3000/api/docs`
- Admin: `http://localhost:4200`
- Client: `http://localhost:4300`

## Validacion ejecutada

- `npm install`
- `npm run prisma:generate`
- `prisma validate` con `DATABASE_URL` dummy
- `npm run build`
- `npm test`

## Pendiente manual

- editar `runtime-config.js` de admin y client para produccion

## Documentacion

- [API README](apps/api/README.md)
- [Admin README](apps/admin-web/README.md)
- [Client README](apps/client-web/README.md)
- [Despliegue cPanel](docs/DEPLOYMENT-CPANEL.md)
- [Build estatico Angular](docs/ANGULAR-STATIC-DEPLOY.md)
- [Base de datos](docs/DATABASE-SETUP.md)
- [Variables de entorno](docs/PRODUCTION-ENV.md)
