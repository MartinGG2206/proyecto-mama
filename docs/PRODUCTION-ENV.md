# Variables de entorno de produccion

## Backend

```env
NODE_ENV=production
PORT=3000
DATABASE_URL="mysql://USER:PASSWORD@HOST:3306/anita_platform"
JWT_SECRET="cambia-esta-clave-por-una-larga-y-random"
JWT_EXPIRES_IN="8h"
JWT_REFRESH_EXPIRES_IN="7d"
BCRYPT_SALT_ROUNDS=10
CORS_ORIGIN="https://admin.tudominio.com,https://app.tudominio.com"
```

## Runtime config admin

```js
window.__anitaConfig = {
  apiBaseUrl: 'https://api.tudominio.com/api',
};
```

## Runtime config client

```js
window.__anitaClientConfig = {
  apiBaseUrl: 'https://api.tudominio.com/api',
};
```

## Checklist

- JWT secret unico y seguro
- Base de datos creada
- `prisma migrate deploy` ejecutado
- `runtime-config.js` ajustado
- `CORS_ORIGIN` corregido
