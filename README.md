# NIASEA — Style Within Reach

Next.js (App Router) + TypeScript + Tailwind CSS v4 + Supabase + ImageKit. Prepaid only (Paystack for Nigeria, Stripe for US/UK). No pay on delivery anywhere.

> **Status:** this code was written without being able to install or run it. Run `npm run typecheck` and `npm run build` first and fix anything they flag. See "Not done yet" below.

## 1. Run locally

```bash
npm install
cp .env.example .env.local     # fill in values (section 3)
npm run dev
```

Package versions use caret ranges (`next ^16`, `react ^19`, `tailwindcss ^4`, `@supabase/ssr ^0.10`, `zod ^4`), so `npm install` fetches current releases. Next.js 16 uses `src/proxy.ts` instead of `middleware.ts`; this is already done.

## 2. Database (Supabase)

1. Create a Supabase project.
2. In the SQL editor, run in order: `supabase/migrations/0001_schema.sql`, `0002_rls.sql`, `0003_stock_on_paid.sql`.
3. Auth > URL configuration: set Site URL to `https://niasea.com` and add `https://niasea.com/auth/callback` (and your localhost/preview URLs) as redirect URLs.
4. Register on the site, then make yourself admin in the SQL editor:
   `update profiles set role = 'admin' where id = (select id from auth.users where email = 'you@example.com');`

## 3. Environment variables

| Variable | Where from | Public? |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://niasea.com` | yes |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase > Settings > API | yes |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon / publishable key | yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key | **no, server only** |
| `NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT` | ImageKit dashboard | yes |
| `IMAGEKIT_PRIVATE_KEY` | ImageKit dashboard | **no** |
| `PAYSTACK_SECRET_KEY` | Paystack dashboard | **no** |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Stripe dashboard | **no** |

## 4. Payments

- Nigeria (NGN): Paystack. US (USD) and UK (GBP): Stripe Checkout.
- Webhooks: Paystack `https://niasea.com/api/webhooks/paystack` (event `charge.success`); Stripe `https://niasea.com/api/webhooks/stripe` (events `checkout.session.completed`, `checkout.session.async_payment_succeeded`).
- An order is only marked paid by `verifyAndFinalize()`, which re-checks with the provider and then calls the `mark_payment_paid` database function (amount and currency must match; idempotent; deducts stock once). A redirect alone never marks an order paid.
- The database also refuses any fulfilment status on an order that is not paid.

## 5. Images (ImageKit)

Uploads go through the server. In the ImageKit dashboard: enable "Restrict unsigned image URLs" if you want signed delivery, set default transformation/watermark rules, and block original-file access. Right-click and drag are disabled on product images as deterrence only; screenshots and dev tools cannot be prevented.

## 6. Deploy (Vercel) and domain

1. Push to GitHub, import in Vercel, add the env vars above.
2. Add `niasea.com` and `www.niasea.com` under Project > Domains. Keep `niasea.com` as primary; `www` redirects to it (also in `next.config.ts`).
3. DNS at your registrar (Vercel shows the exact values): `A  @  76.76.21.21` and `CNAME  www  cname.vercel-dns.com`. HTTPS is issued automatically.
4. Country detection uses Vercel's `x-vercel-ip-country` header (suggestion only).

## 7. Admin guide

Sign in, then open Account > Admin. **Categories**: add categories/subcategories (15 starters are pre-loaded). **Products > Add New Product**: fill details, enter a price per market and tick "Sell in this market", add variants (one per line: `SKU | size | colour | style | material | stock`), upload images, choose status Published. Products stay hidden until published. **Collections**, **Suppliers**, **Promotions** (discount codes), **Website & shipping** (hero, announcement bar, flat shipping fee per market, shipping/returns text), **Orders** (update status, assign supplier, add tracking), **Payments** (read-only list). Overview shows revenue per currency; currencies are never added together.

## 8. Not done yet (be aware before launch)

- Not built or tested yet: run `typecheck` and `build` and expect some fixes.
- Transactional emails (order confirmation, shipping updates) are **not connected**; add a provider such as Resend and call it from `finalize.ts` and `admin/orders`.
- Refund processing is tracked in the database but there is no refund button or provider refund call.
- Product CSV import/export, bulk editing, drag-to-reorder images, and replace-image are not built (images can be added, removed, and set as featured).
- Storefront filters: category, search and sort only. Size, colour, gender, age, price and material filters are not built.
- Admin pages not built: Customers, Inventory (stock is edited per product), Markets, Pricing (prices are per product), Returns review, Analytics.
- Cart is stored in a cookie and re-priced server-side on every view and at checkout; the `carts` tables exist but are unused.
- Shipping is a flat fee per market; no carrier rate or tracking integrations.
- Rate limiting is not implemented (use Vercel Firewall or add Upstash).
- shadcn/ui is not initialised (plain Tailwind is used); run `npx shadcn@latest init` if you want it.
- Backups: enable Supabase daily backups / PITR in the project settings.
- No tests exist yet.
