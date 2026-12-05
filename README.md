# FGXMART storefront and administration

One Nuxt application serves the catalog and admin panel. The Laravel API lives in `../fgxmart-backend`.

- Storefront: `/`
- Admin sign-in: `/admin-access`
- Admin panel: `/admin/dashboard` and `/admin/*`

## Local development

Copy `.env.example` to `.env`, configure the Laravel API URL, then run:

```sh
npm ci
npm run dev
```

Start Laravel separately. Use an administrator account for admin access; customer credentials cannot access administration.

For the local Logistics integration, run FGX Logistics at `http://localhost:8000`, FGXmart Laravel with `php artisan serve --port=8001`, and this frontend at `http://localhost:3000`. Set both `NUXT_PUBLIC_API_BASE=http://localhost:8001/api/v1` and `NUXT_API_BASE=http://127.0.0.1:8001/api/v1` in the frontend environment. Run `php artisan schedule:work` in the FGXmart backend to keep countries and zipcodes synchronized. See [the integration guide](../fgxmart-backend/docs-logistics-locations.md) for backend credentials and the initial import.

## Production

```sh
npm ci
npm run build
node .output/server/index.mjs
```

This application requires a Node/Nitro server and HTTPS in production. Static-only deployment does not support admin sessions or the API proxy.

Read [DEPLOYMENT.md](DEPLOYMENT.md) for environment variables, backend migration and permission seeding, account provisioning, session security, and validation commands.

## Tests

```sh
npx playwright install chromium
npm run build
npm test
```

Tests start the production Nuxt build and an isolated API fixture, then check route protection, session cookies, request forwarding, permission denial, and browser login/navigation/save/logout. Run Laravel's separate test suite to verify real backend authorization.
