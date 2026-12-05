# AGENTS.md

E-commerce shop. Full-stack app in `ventedecamera/`; **git root is this directory**. Two services, no shared code, no monorepo tooling, no CI config, no pre-commit hooks, no `Makefile`/`opencode.json`/`.cursorrules`.

- `ventedecamera/backend/` — Django 5.2 + DRF API, Python 3.11 venv `backend/venv`, `DJANGO_SETTINGS_MODULE=config.settings`, `manage.py`. SQLite `backend/db.sqlite3`.
- `ventedecamera/frontend/` — Next.js 16.3.1 App Router + React 19 + Tailwind 4, npm, `frontend/node_modules`. Storefront; talks only to the Django API.

French-first (`fr-fr`/`fr_CH`, `Europe/Paris`, UI + admin + docs in French; **CHF default, EUR allowed**). No customer accounts; **bank transfer only**; Swiss QR-bill on order PDFs. Production `numeriquephoto.ch` + `api.numeriquephoto.ch` (LWS cPanel/Passenger); `ventedecamera/DEPLOIEMENT.md`. Other docs: `REFONTE-NUMERIQUE-PHOTO.md`, `backend/SITE_SETTINGS.md`, `backend/CONTAINER_DEMO.md`, `backend/GAMING_DEMO.md`.

**Existing instructions:** `ventedecamera/frontend/AGENTS.md` is auto-generated/re-added by `next dev` ("NOT the Next.js you know"; Next.js 16 breaking changes; read `node_modules/next/dist/docs/`; don't delete; commit it); `frontend/CLAUDE.md` = `@AGENTS.md`. `.claude/` gitignored.

**Environment:** Windows **PowerShell** shell (no `head`/`grep`; use `Select-String`, `Select-Object -First`, `python -X utf8 …` for French/cp1252). Windows venv `venv\Scripts\python.exe`. Node 20.9+/22 for Next 16. **Don't commit/destroy user work or secrets.** Repo has **many pre-existing uncommitted changes** (see "Current tree" below); `git status` first; don't revert.

## Commands (run from `backend/` / `frontend/`)

Backend:
```
venv\Scripts\python.exe -m pip install -r requirements.txt   # fresh venv only
venv\Scripts\python.exe manage.py runserver                  # http://127.0.0.1:8000
venv\Scripts\python.exe manage.py migrate                    # then collectstatic --noinput
venv\Scripts\python.exe manage.py collectstatic --noinput     # STATIC_ROOT=backend/staticfiles
venv\Scripts\python.exe manage.py test config catalog orders contact payments siteconfig
```
- Single test `... test orders.tests.OrderApiTests.test_free_shipping_above_threshold`; `... test catalog`; `--keepdb`. After model changes `makemigrations <app>` + `migrate`. `createsuperuser`, `shell`.
- No Python formatter/linter; no external services for tests; Django test runner forces locmem email (`mail.outbox`); `REVALIDATE_SECRET=""` in `config.tests`; backend `.env` values are still read by python-decouple in tests.

Frontend:
```
npm install
npm run dev        # next dev -H 127.0.0.1 -p 4321 -> http://127.0.0.1:4321
npm run lint       # eslint flat config; ignores .next*, deploy, next-env.d.ts
npx tsc --noEmit   # no typecheck script; strict TS
npm run build      # next build (also runs TS); currently passes
npm run build:prod # moves .env.local aside, builds with .env.production, restores (scripts/build-prod.mjs)
npm run package:lws # production zip; see Deployment
```
No frontend test suite. `npx eslint src && npx next build` (REFONTE) ≈ `npm run lint && npm run build`. **Verified passing here:** `npm run lint`, `npx tsc --noEmit`, `npm run build`. Harmless `JAZZMIN_UI_TWEAKS['dark_mode_theme'] is deprecated` noise on backend.

## Backend wiring

`config/settings.py`, `config/urls.py`, `config.middleware.NoEdgeCacheMiddleware` (adds `no-cache` unless `Cache-Control`; LWS Varnish), `config.wsgi.application`, `passenger_wsgi.py` `application` (chdirs to `backend/`, re-adds `BASE_DIR`, finds `.env`). `INSTALLED_APPS`: `catalog`, `orders`, `payments`, `contact`, `siteconfig` + `rest_framework`, `corsheaders`, `jazzmin`, `whitenoise`. Admin `/admin/` (jazzmin, French). API `/api/` `AllowAny`, `PageNumberPagination` 24. `CORS_ALLOWED_ORIGINS` (default localhost 3000+4321), `CSRF_TRUSTED_ORIGINS`. `fr-fr`, `Europe/Paris`, `USE_TZ`. Media `backend/media` (gitignored; DEBUG-only in dev), `backend/static`→`staticfiles` `CompressedStaticFilesStorage`, `STATIC_URL='static/'`, `MEDIA_URL='media/'`. `DEBUG` **default True**, insecure dev `SECRET_KEY`, `ALLOWED_HOSTS` default `localhost,127.0.0.1`. Production `DEBUG=False`.

**Env:** python-decouple reads a file named **exactly `backend/.env`** (no dev/prod switch; `.env` gitignored, not in repo; `.env.example` allowed but none; **don't print/commit secrets**). Production `backend/.env.production` **renamed to `.env` on server**. Keys: `SECRET_KEY`, `DEBUG`, `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`, `SITE_URL`, `BACKEND_URL`, `REVALIDATE_SECRET`, `MERCHANT_FEED_SECRET`, `EMAIL_BACKEND`(console default; SMTP prod), `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`, `EMAIL_USE_TLS`, `EMAIL_USE_SSL`, `DEFAULT_FROM_EMAIL`, `ADMIN_NOTIFICATION_EMAIL`, `SHOP_NAME`, `CONTAINER_DEMO`. `SITE_URL`=storefront origin for `/revalidate`, **default `http://localhost:3000` but frontend dev is 4321**; wrong => revalidation silently no-ops. `BACKEND_URL` default `http://localhost:8000`. `REVALIDATE_SECRET` empty=off. `MERCHANT_FEED_SECRET` empty=feed 403. `SHOP_NAME` fallback for `SiteSettings.display_name`. Contact details/currency/SMTP are **not** env (SMTP in `.env`, contact in admin). `backend/eeeeee` = plaintext SMTP password, gitignored, flagged `REFONTE§7`. Frontend `.env.local`/`.env.production`.

## API / models (key, non-obvious)

- `catalog`: `Category`(slug, `is_active`, `sort_order`, image, active-only, `product_count`, `lookup_field=slug`); `Product`(slug, name, brand, `category` PROTECT, `pricing_mode` **`simple`|`variants`|`wood_options`** — `wood_options` is a **legacy name** for two-criteria declinations; only selected section read; `ProductVariant`; `ProductWoodOption`(essence `WoodEssenceLabel`×length `WoodLength`×`WoodUnit`, price, stock); legacy `WoodFormat`/`WoodEssence`, `migrate_wood_options`; `compare_at_price`, `stock` `in_stock|low_stock|preorder|out_of_stock`, `badge`(French stored, not translated), `humidity` kept in DB+API hidden, `image`+`image_url`, `ProductImage`, `FaqItem` **site-wide published on every product**, `Review`(`is_published`, product-specific OR **shop-wide `product__isnull=True`**; `/api/reviews/` returns shop-wide only), `accessories`, Google Merchant `gtin`(GS1 `validate_gtin`)/`mpn`/`sku`/`condition`/`weight_grams`/dims/`color`/`device_type`/`resolution`/`sensor_size`/`connectivity`/`warranty`, `is_active`, `delivery_estimate`, `format_label`, `unit`, `rating`/`review_count`/`has_configurator` read-only; `ACCESSORY_CATEGORY_SLUG='accessoires'`, `CAMERA_BRANDS`, `CONDITION_CHOICES`). `/api/products/` filters `category`,`stock`,`max_price`,`search`,`ordering`(`price`,`created_at`); `/api/categories/`, `/api/reviews/`. `/api/merchant-feed.csv?key=MERCHANT_FEED_SECRET` `hmac`, noindex, active, Google cat 141; admin `admin:catalog_product_export_merchant_center`. 
- `orders`: `Order`(`reference` `secrets.token_hex(4).upper()`, `pending_payment|paid|preparing|shipped|delivered|cancelled`, `payment_method='bank_transfer'`, `subtotal/shipping_fee/total`, `currency` frozen, `mark_as_paid`, `OrderItem`); `GET /api/orders/<reference>/`. `ShippingSettings` singleton `free_shipping_threshold=500`, `shipping_fee=29`, `.load()`, no delete, `GET /api/shipping-settings/`; `GET /api/payments/bank-transfer/`. **`POST /api/orders/` `OrderCreateSerializer` trusts browser-sent `unit_price` and totals are computed from it, NOT re-derived from `Product` — known pre-existing issue `REFONTE§7`.** Returns 201 + `payment_instructions`; sends **customer + admin** emails with **PDF `build_order_receipt_pdf`** + **Swiss QR-bill** `build_qr_bill_image`; email failures logged not raised; `send_order_confirmation_emails`. **403 when `settings.CONTAINER_DEMO`.** Contact form `POST /api/contact/`, newsletter `POST /api/newsletter/` (`contact` app; honeypot `website`; throttle 5/h,10/h; `ADMIN_NOTIFICATION_EMAIL`; `NewsletterSubscriber`; CSV admin). 
- `payments`: `BankTransferSettings` singleton `.load()`, no delete, `is_enabled`, `title`, `instructions`, `account_holder`, `iban`, `bic`, `bank_name`, creditor address, `qrbill_ready`, **CHF/EUR only**, `qrbill`/`qrcode`/`reportlab`. 
- `siteconfig`: **`SiteSettings` singleton pk=1, `.load()`, `save()` forces pk=1, `delete` no-op**; `tagline`,`legal_name`,`uid`,address,`email`,`phone`,`opening_hours`,`country`,`currency` **CHF|EUR only**; `display_name`→`SHOP_NAME`; `identity_lines`; `format_money`; **changing currency doesn't convert prices; past orders keep original**; empty→hidden/`[À compléter]`; `GET /api/site-settings/` read-only `no-store`; writes admin-only; don't expose SMTP/bank in serializer. `siteconfig/signals.py` + `catalog/signals.py` + `orders/signals.py` → after `transaction.on_commit`, `trigger_frontend_revalidate` POST `{SITE_URL}/revalidate`, header `x-revalidate-secret`, `{slug,scope:"product"|"all"}`, `REVALIDATE_SECRET`, silent on failure; `ShippingSettings`/`SiteSettings` `scope="all"`. 
- Revalidation + admin edits need backend `SITE_URL`=frontend origin + matching `REVALIDATE_SECRET`, else 60s ISR fallback.

## Frontend structure

`src/app/` pages (`/`, `/boutique`, `/categorie/[slug]`, `/produit/[slug]`, `/panier`, `/contact`, `/livraison`, `/cgv`, `/confidentialite`, `/mentions-legales`, `/retours`, `/a-propos`, `/credits-images`, `/revalidate`, `sitemap.ts`, `robots.ts`, `error.tsx`, `not-found.tsx`); `src/components/`; `src/lib/` (`api.ts`,`cart.tsx`,`currency.tsx`,`format.ts`,`site.ts`,`types.ts`,`content.ts`,`seo.ts`,`containers.ts`,`gaming.ts`,`demo.ts`,`catalog.ts`,…); `@/*`→`./src/*`; strict TS; `globals.css`. `src/lib/content.ts` static editorial; admin category images override. `SITE_URL` `lib/site.ts`. `formatPrice` Swiss `CHF 1’299.00`; currency `useFormatPrice()`/`CurrencyProvider`/`getSiteSettings()`. `pending()` `[À compléter]`. `next-env.d.ts`/`.next*`/`tsconfig.tsbuildinfo` generated+gitignored. Old-URL redirects `next.config.ts` (`/produkte`,`/agb`,`/datenschutz`,`/impressum`,`/widerrufsrecht`,`/categorie/objectifs|eclairage|video`→`/categorie/accessoires`). `images.unoptimized=true`, `remotePatterns`, `output:"standalone"`, `distDir NEXT_DIST_DIR`, `outputFileTracingRoot`. 

**Env:** `NEXT_PUBLIC_API_URL`(default `http://localhost:8000/api`, trailing `/` stripped; match Django CORS), `NEXT_PUBLIC_SITE_URL`(default `http://127.0.0.1:4321`, SEO), `REVALIDATE_SECRET`(=backend; server-runtime), `NEXT_PUBLIC_CONTAINER_DEMO`, `NEXT_PUBLIC_GOOGLE_ADS_ID`. `.env.local` dev (excluded prod pkg; never commit) vs `.env.production`. **`NEXT_PUBLIC_*` inlined at build → rebuild.** No hardcoded URLs. **`/revalidate`** `src/app/revalidate/route.ts`: POST, `x-revalidate-secret`, `{slug,scope}`, `revalidatePath`, **not under `/api/`** (LWS `numeriquephoto.ch/api/*`→Django). 

`apiFetch` (`lib/api.ts`): `next.revalidate=60` ISR + `no-store` write/volatile; **writes never retried** (avoid duplicate orders); GET retried 3× network/5xx, 4xx not; `fetchAllPages` follows DRF `next` rebuilding `NEXT_PUBLIC_API_URL`; `getSiteSettings()`→`defaultSiteSettings`. Cart **localStorage** `numerique-photo-cart` (`player-one-demo-cart` demo), `CartProvider`/`useCart`, `hydrated`, `unit_price` sent on order; `createOrder` `POST /api/orders/`, **blocked in container demo**. `containerDemo = NEXT_PUBLIC_CONTAINER_DEMO==="true"`. 

## Management commands / scripts

`python manage.py <cmd>`. **Never on production `db.sqlite3`.**
- `setup_numerique_photo [--dry-run]` idempotent no-deletion: photo categories, hide wood, unpublish legacy FAQ/reviews, French FAQ, translate bank labels; then `migrate`,`setup_numerique_photo`,`collectstatic`.
- `seed_catalog` seeds **legacy Kaminholz Direkt German wood** (`scheite`/`pellets`/`anzuender`, active, `humidity`, `Wood*`, `get_or_create`); run `setup_numerique_photo` after; not on real data.
- `seed_container_demo` / `seed_gaming_demo` (`CONTAINER_DEMO.md`/`GAMING_DEMO.md`): idempotent; **only local `db.sqlite3`+`DEBUG`; backs up whole db to `backend/backups/` first**; orders untouched; **creates `backend/.container-demo` marker**; `CONTAINER_DEMO` env too. `NEXT_PUBLIC_CONTAINER_DEMO=true`. 
  - `seed_container_demo` **deletes** legacy photo `appareils-photo`/`objectifs`/`eclairage`/`video`/`accessoires` products+categories, creates `conteneurs-*` + `DEMO-CT-1..6`, writes marker "Local container demo…". 
  - `seed_gaming_demo` **preserves old catalogue + orders**, archives `DEMO-CT-*` + `conteneurs-*` (`is_active=False`), creates `DEMO-GAME-1..6` + `playstation`/`xbox`/`nintendo`, `REVALIDATE_SECRET=""`, writes marker "Gaming preview…". 
  - **`.container-demo` ⇒ `POST /api/orders/` 403 AND breaks `orders` tests; ordering disabled.** Don't enable on real data; remove marker+unset to exit. (Current tree has untracked `.container-demo`.)
- `importer_produits <zip> [--essai]` + `scripts/extraire_produits.py` (WooCommerce→`deploy/import-produits.zip`) / `scripts/import_produits_serveur.py` (`ESSAI=1`,`ZIP=`,`python manage.py shell <`); no duplicates/never modify; photos→`media/`. `migrate_wood_options`.
- `scripts/package_lws.py [--sans-base]`, `frontend scripts/package-lws.mjs`, `scripts/build-prod.mjs`. 
- `fetch_reference_assets.py` at **repo root**: Wikimedia Commons→`frontend/public/images/reference/`, `CREDITS.md`+`sources.json`, concurrent, UA `PlayerOneDesign/1.0`. `ventedecamera/_archive_site_bois/` gitignored **pre-refonte Kaminholz archive, unused**.

## Deployment (see `DEPLOIEMENT.md`, `REFONTE§5`)

No hardcoded URLs; `frontend/.env.production`+`backend/.env(.production)`. Backend first `api.numeriquephoto.ch`, then frontend; `migrate`,`setup_numerique_photo`,`collectstatic`; backend `.env.production`→`.env`; `CSRF_TRUSTED_ORIGINS` https; **`REVALIDATE_SECRET` identical, len≥16 packaging**; `SITE_URL=https://numeriquephoto.ch`,`BACKEND_URL=https://api.numeriquephoto.ch`; `ALLOWED_HOSTS`; `CORS_ALLOWED_ORIGINS`. `migrate`+`collectstatic` after backend update. LWS Varnish handled. **Hard-to-undo; don't fabricate production runs.**
- Frontend `npm run package:lws`→`frontend/deploy/numeriquephoto-frontend.zip`: clean `.next-lws`, `.env.production` only, no localhost, no cache, standalone, `app.js`,`deploy.sh`, `BUILD-INFO`, smoke `node app.js`, LF, `tar`/`zip`, `NEXT_DIST_DIR`. Requires `.env.production` https `NEXT_PUBLIC_API_URL`/`NEXT_PUBLIC_SITE_URL`,`REVALIDATE_SECRET`. **Don't hand-deploy `npm run build`/`.next`.**
- Backend `venv\Scripts\python.exe scripts\package_lws.py [--sans-base]`→`backend/deploy/numeriquephoto-backend.zip`; `.env.production` checks; `collectstatic`; Passenger smoke; `--sans-base` excludes `db.sqlite3`+`.env`; first-time snapshot+`.env`; backup on server. `backend/deploy-lws/`,`frontend/deploy-lws/` **sources**; `backend/deploy`,`frontend/deploy`,`*.zip` outputs gitignored. 

## Secrets / gitignore
Root `.gitignore` + `frontend/.gitignore`. Never commit `.env`,`.env.*`(!`.env.example`),`*.pem`,`*.key`,`*.bak`,`*.sqlite3*`,`db.sqlite3*`,`*.zip`,`venv/`,`node_modules/`,`__pycache__`,`.next`,`.next-lws`,`*.tsbuildinfo`,`next-env.d.ts`,`backend/media`,`backend/staticfiles`,`backend/deploy`,`frontend/deploy`,`backend/eeeeee`,`ventedecamera/_archive_site_bois/`,`.claude`,`.next-gaming-check`,`.playwright-cli`,`frontend/output`,`backend/backups`(untracked)/`frontend/scripts/__local_transfer__`. `backend/orders.zip`,`backend/backups/`,`frontend/hero*-preview.png`,`selection-terminal-preview.png` local. **Don't read/copy/print secrets.**

## Current tree (verified)
`npm run lint`,`npx tsc --noEmit`,`npm run build` **pass**. Backend `... test config catalog orders contact payments siteconfig` ⇒ **39 tests, currently exits non-zero in THIS tree: 3 failures + 1 error**, not code bugs to "fix" blindly:
(a) untracked `backend/.container-demo` ⇒ `settings.CONTAINER_DEMO` true ⇒ order POSTs 403 ⇒ `test_create_order…`,`test_free_shipping…`,`test_empty_order…`; 
(b) uncommitted `settings.py` `JAZZMIN_SETTINGS['site_title']="PLAYER ONE — Admin"` vs **committed `config.tests.test_admin_index` asserts `"Numérique Photo"`**. 
Green requires removing `.container-demo` / using committed settings; **don't edit tests unless asked.** `REFONTE§8` says 24 tests; it's 39. Working tree is a **PLAYER ONE/gaming-demo WIP** vs committed `Numérique Photo` photo shop; production `numeriquephoto.ch`. Many pre-existing `M`/`??`. **Known pre-existing issues documented; don't fix silently:** `POST /api/orders/` trusts `unit_price` (`REFONTE§7`), `backend/eeeeee` plaintext SMTP, `.env*` secrets. 

## Hard rules
- Stay within request; no restructure; match style; French user-facing strings; **never commit/destroy user work or secrets**; `.env*`,`db.sqlite3`,`media`,`backups`,`*.zip` uncommitted. 
- Backend: add migration+`migrate`; keep `SiteSettings`/`ShippingSettings`/`BankTransferSettings` singletons; don't weaken `NoEdgeCacheMiddleware`/CORS/`ALLOWED_HOSTS`; don't expose admin-only fields (SMTP/bank) in API; don't silently change `unit_price` semantics. 
- Frontend: `npm run lint && npx tsc --noEmit && npm run build`; `NEXT_PUBLIC_*` rebuild; keep `/revalidate` secret + not `/api`; don't retry order POSTs; keep generated `frontend/AGENTS.md`; `images.unoptimized`. 
- Branding/contact/currency in admin `SiteSettings` + `site.ts`, not hardcoded; `content.ts`+admin for images. 
