# Storefront and admin deployment

Product price entry is now INR and the storefront uses USD. Deploy the backend currency migration, run `php artisan currency:refresh`, and deploy the matching frontend. Existing product numbers are unchanged and interpreted as INR; review any legacy USD-priced product data before rollout. See `../fgxmart-backend/docs-currency-pricing.md` for quote refresh, rounding and saved-order behavior.

Country and zipcode directories are now synchronized by the Laravel backend from FGX Logistics. Configure the backend-only integration credentials, run its migrations and `php artisan logistics:sync-locations`, and enable Laravel's scheduler. See `../fgxmart-backend/docs-logistics-locations.md` for the API contract, refresh behavior, archived legacy data, and rollout instructions. No Logistics credentials belong in frontend environment variables.

`fgxmart-frontend` is the single Nuxt application for both the storefront and administration.

| URL | Purpose |
| --- | --- |
| `/` and existing catalog/account paths | Storefront |
| `/admin-access` | Admin sign-in |
| `/admin` | Redirect to the dashboard |
| `/admin/dashboard`, `/admin/products`, `/admin/orders`, etc. | Protected admin pages |
| `/api/admin/*` | Same-origin Nuxt server endpoints for admin authentication and API requests |

The Laravel API remains a separately running service. There is one frontend build/deployment, with no separate admin build or admin domain required.

## Runtime versions

The application uses Nuxt 4.6.4 and Laravel 13.42.0. Use Node.js 24.15.0 or newer within the 24.x LTS line (Node 22.22.3+ within 22.x is also supported), PHP 8.3+, and Composer 2. Local verification used Node 24.19.0 and PHP 8.4.8. Composer resolves packages against PHP 8.3 to keep the lock file compatible with the backend's minimum PHP version.

The Laravel 13 upgrade also updates Tinker to 3.x and the test suite to Pest 4 / PHPUnit 12. The application retains its session serialization behavior and configures an explicit cache object-unserialization restriction. Nuxt's Vue and Vue Router dependencies were aligned with Nuxt 4.6 to avoid loading duplicate framework versions.

## Configure the services

Copy each service's `.env.example` to `.env` for local development. The frontend defaults to Nuxt at `http://localhost:3000` and Laravel at `http://localhost:8000`; its API setting includes the `/api/v1` prefix. In production, configure the following through the hosting platform:

```dotenv
NUXT_PUBLIC_API_BASE=https://api.fgxmart.com/api/v1
NUXT_API_BASE=https://api.fgxmart.com/api/v1
```

`NUXT_PUBLIC_API_BASE` must be reachable by visitors' browsers and is also used to construct media URLs. `NUXT_API_BASE` is server-only and may instead point to an internal Laravel URL. Both values include `/api/v1` and omit `/admin` and the trailing slash. Since `apiBase` is public runtime config, provide `NUXT_PUBLIC_API_BASE` to the Nuxt process at runtime (or when building if the deployment platform bakes environment values into its artifact).

Set these Laravel production variables so generated storage links and email links use the correct domains:

```dotenv
APP_URL=https://api.fgxmart.com
FRONTEND_URL=https://fgxmart.com
CORS_ALLOWED_ORIGINS=https://fgxmart.com
```

For local browser development, keep `CORS_ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3001` (or add the actual Nuxt origin/port). `CORS_ALLOWED_ORIGINS` is a comma-separated list of exact origins, with no trailing slash. Admin requests travel through Nuxt and do not require browser CORS access to Laravel. `SANCTUM_STATEFUL_DOMAINS` is only needed if using Sanctum cookie-based SPA authentication; this app's customer/admin API calls use bearer tokens, so it can remain at its default unless that changes.

## Apply backend changes first

From `fgxmart-backend`:

```sh
composer install --no-dev --optimize-autoloader
php artisan migrate --force
php artisan db:seed --class=PermissionSeeder --force
php artisan optimize:clear
php artisan config:cache
```

The migration adds an `admin_id` actor to order status logs. Existing log rows are retained; their old customer-ID field is not reinterpreted as an admin identity.

Existing administrator accounts remain. Super admins retain full access. Other admins must have the relevant `module.index`, `module.create`, `module.edit`, or `module.destroy` permission assigned to their role. Permission modules include brands, bank accounts, company settings, FAQs, pages, and media. Roles/permissions can be managed through a super-admin account after sign-in.

For the category/admin redesign, run `php artisan migrate --force` followed by `php artisan db:seed --class=CategorySeeder --force` in the backend deployment. The category migration adds `short_description` and a restricted self-referencing `parent_id`. The seeder creates the new main categories and moves the four legacy food categories beneath Packed Food while preserving products and uploads. Back up the database before deployment. The slider retirement migration drops its old table, removes its permissions and deletes its owned uploads; it cannot reconstruct retired content on rollback. Fresh installations no longer create slider tables or routes.

New admin tokens have the explicit `admin` ability and expire after eight hours. Legacy wildcard/non-expiring admin tokens no longer authorize protected routes; admins must sign in again. Customer tokens cannot authorize any admin route, and admin tokens cannot authorize customer routes.

For a fresh installation, set `ADMIN_EMAIL`, `ADMIN_NAME`, and a unique `ADMIN_PASSWORD` of at least 12 characters before explicitly running `php artisan db:seed --force`. The seeder creates a super admin only when credentials are supplied and does not overwrite existing passwords. Remove provisioning secrets afterward. The previous seeder contained a fixed password; change it on any account that was created with that password before exposing administration publicly.

## Build and run Nuxt

From `fgxmart-frontend`:

```sh
npm ci
npm run build
node .output/server/index.mjs
```

Deploy the generated `.output` with the Node server entry point. The default port is 3000; set `NITRO_HOST` and `NITRO_PORT` if needed. Use a Node/Nitro-capable deployment, not static-only hosting or `nuxt generate`, because login, session validation, and the API proxy require server execution.

Serve production over HTTPS. The admin cookie is host-only, HttpOnly, Secure in production, SameSite=Strict, and valid for eight hours. Preserve the original Host header and `X-Forwarded-Proto: https` at a trusted reverse proxy. Do not cache `/admin`, `/admin/**`, `/admin-access`, or `/api/admin/**`; the application also sends `private, no-store` headers.

All admin mutations require a same-origin request with the `X-FGX-Admin` header. Nuxt validates the session on direct page loads and client navigation; Laravel independently enforces the token identity, scope, expiry, and resource permission for each operation. Logout revokes the Laravel token before clearing the cookie. Tokens never appear in frontend storage, API login responses, or Nuxt hydration state.

## Verification

Frontend integration and browser checks use an isolated API fixture, not real customer data:

```sh
npx playwright install chromium
npm run build
npm test
```

If Chromium is already installed outside Playwright's default directory, supply its executable with `PLAYWRIGHT_CHROMIUM_EXECUTABLE`. Browser screenshots are written to the ignored `test-artifacts` folder.

Run the real backend regressions against the configured in-memory test database:

```sh
composer install
php artisan test
```

These include rejection of customer bearer tokens on every registered protected admin route, scoped token expiry, permission denial, logout revocation, and admin status-log identity. Also verify a real admin login, product upload/edit, order status update, storefront checkout, and PDF download against staging before production rollout.

Legal pages use backend resources/content/legal/*.json as bundled defaults and storage/app/private/legal-pages/*.json for admin-saved overrides. Keep the override directory writable and persistent across deployments and back it up. Run php artisan migrate to install legal-pages.index/edit permissions; Super Admin can access both editors automatically. No content seeding is required. Review the starter policy wording for the business before production use; backend docs-legal-pages.md describes direct JSON editing.

### Dependency security updates (19 November 2026)

Use `npm ci` with the committed lockfile before building and deploying. The security refresh resolves jsPDF 4.2.1, DOMPurify 3.4.18, fflate 0.8.3, Immutable 5.2.1 and seroval 1.8.2. Both frontend and backend npm lockfiles were audited with no reported vulnerabilities at the time of this update; new advisories can change that result.

Nitro currently brings in archiver 8, which requests readdir-glob 3 and vulnerable minimatch 10. The scoped `overrides.archiver.readdir-glob` entry selects readdir-glob 4.0.0, whose implementation is unchanged from 3.0.0 but uses minimatch 11 and requires Node 20 or newer (already covered by this project's Node requirement). Keep this override until archiver/Nitro uses a patched dependency naturally. A regression test verifies recursive archive glob selection and ZIP contents, and the browser suite verifies checkout PDF downloads.

Deploy the rebuilt frontend after pushing; a Git push alone does not replace the dependencies in a running deployment. Rerun the hosting vulnerability scan after deployment. No database migration is required for this dependency update.
