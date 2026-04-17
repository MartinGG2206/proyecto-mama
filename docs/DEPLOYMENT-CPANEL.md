# Despliegue en cPanel

## Backend NestJS

1. Crear base de datos MySQL/MariaDB y usuario desde cPanel.
2. Subir el repositorio o al menos `apps/api/dist`, `apps/api/package.json`, `package-lock.json`, `node_modules` si no instalaras en servidor, y `apps/api/prisma`.
3. En `Setup Node.js App`:
   - `Application root`: carpeta donde dejes `apps/api`
   - `Application startup file`: `dist/src/main.js`
   - `Node version`: LTS soportada por hosting
4. Configurar variables:
   - `NODE_ENV=production`
   - `PORT`
   - `DATABASE_URL`
   - `JWT_SECRET`
   - `JWT_EXPIRES_IN`
   - `JWT_REFRESH_EXPIRES_IN`
5. Ejecutar en terminal del hosting:
   - `npm install --omit=dev`
   - `npm run prisma:generate -w @anita-platform/api`
   - `npx prisma migrate deploy --schema apps/api/prisma/schema.prisma`
   - `npx prisma db seed --schema apps/api/prisma/schema.prisma` si quieres bootstrap minimo
6. Reiniciar la app desde cPanel.

## Frontends Angular

1. Ejecutar localmente `npm run build`.
2. Subir:
   - `apps/admin-web/dist/admin-web`
   - `apps/client-web/dist/client-web`
3. Ubicar cada build en su carpeta publica o subdominio.
4. Editar `assets/runtime-config.js` en cada build con la URL real del backend.
5. Configurar reescritura SPA para que rutas internas apunten a `index.html`.
