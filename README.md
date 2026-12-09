# OmniMart — Multi-Category Ecommerce Website, Admin Panel & Worker Operations

Built from the **Multi Category Ecommerce Website System Requirements** using **Next.js (App Router + TypeScript + Tailwind CSS)** and **Supabase (Postgres, Auth, Storage, RLS)**.

## Included Experiences

1. **Customer Website (`/`, `/shop`, `/product/[slug]`, `/checkout`, `/account`, `/policies`, `/support`)**
   - Mobile-first storefront with department navigation, live search suggestions, category/price/brand/size/color/rating filters, sorting, and fallback alternatives.
   - Product detail pages with variant-level stock enforcement, clothing size charts, shoe size guides, and grocery batch/expiry/storage details.
   - Unified mixed-department cart drawer and guest/account checkout with delivery zone validation, split-shipment notice, grocery substitution preferences, promo codes (`WELCOME10`, `FRESH200`), and COD/Card/Bank/Wallet options.
   - Order tracking timeline, self-service cancellation (within `New`/`Confirmed`), return/exchange requests, wishlist, and required policy pages.

2. **Admin Panel (`/admin`)**
   - Executive dashboard with gross sales, low-stock/out-of-stock alerts, soon-to-expire grocery batches, and payment breakdowns.
   - Product, variant, department, and category management (products linked to past orders are automatically archived instead of hard-deleted).
   - Order & after-sales management, COD handover reconciliation, manual stock adjustments (reason required), serviceable delivery zones, notification logs, staff accounts/RBAC, and audit logs.

3. **Worker Panel (`/worker`)**
   - Mobile-friendly, least-privilege role views for **Order Worker**, **Picker & Packer**, **Delivery Worker**, and **Support Worker**.

## Running Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Out of the box, the server persists data in `data/db.json` (auto-seeded on first request) so every customer, admin, and worker workflow works immediately without external credentials.

## Product Images

Add a valid `OPENAI_API_KEY` to `.env.local` to enable vision review and image generation. Clothing images are stored only on variants. Each variant has front, back, detail, and fabric views; every candidate is checked for garment identity, people/body parts, one-garment composition, and dominant color. Rejected views are regenerated up to three times, then left without an image. The storefront excludes SVG product assets and shows a text-only “Photo unavailable” message until a photo is assigned. Alternate color views are edited from the same reference views to preserve the design and camera angle.

With the app running, audit and regenerate clothing images with:

```bash
npm run auditImages
```

The script processes only `dept-clothing` products, lists every failed image check, and writes `data/clothing-image-audit.json`.

Run `npm run auditProductPhotography` to list active products whose primary image is an SVG, missing, or otherwise not a local raster asset. The report is written to `data/product-photography-audit-report.json`. Raster files are reported as unreviewed; this structural audit does not claim to verify their photographic quality or product match.

## Clear Product Images

Back up `data/db.json` before applying this script. Its default is a dry run; it prints the number of affected products and writes nothing unless `--confirm` is passed. A category can be selected by its name, slug, or ID. The script clears variant image arrays and product-level `images`, `thumbnail`, and legacy `photos` fields only.

```bash
# Dry run for one category
npm run clearProductImages -- --category "<category>"

# Dry run for all products
npm run clearProductImages -- --all

# Apply after reviewing the dry-run count
npm run clearProductImages -- --all --confirm
```

## Connecting Live Supabase

1. Create a Supabase project and run the SQL files in `supabase/migrations/`:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_seed_data.sql`
2. Copy `.env.example` to `.env.local` and fill in `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.
