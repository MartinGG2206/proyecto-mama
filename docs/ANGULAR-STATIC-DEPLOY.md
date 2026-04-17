# Build estatico Angular

## Admin

```bash
npm run build -w @anita-platform/admin-web
```

Salida:

- `apps/admin-web/dist/admin-web`

## Client

```bash
npm run build -w @anita-platform/client-web
```

Salida:

- `apps/client-web/dist/client-web`

## Ajuste de API

Editar:

- `apps/admin-web/dist/admin-web/assets/runtime-config.js`
- `apps/client-web/dist/client-web/assets/runtime-config.js`

Ejemplo:

```js
window.__anitaConfig = { apiBaseUrl: 'https://api.tudominio.com/api' };
window.__anitaClientConfig = { apiBaseUrl: 'https://api.tudominio.com/api' };
```
