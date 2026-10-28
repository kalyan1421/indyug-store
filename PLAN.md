# INDYUG store: build plan (Next.js)

Status: plan only, 28 Oct 2026. The empty Next.js 16.4.3 scaffold exists in this folder; no app code has been written yet.

## Stack (agreed)
| Layer | Choice |
|---|---|
| Framework | Next.js 16 App Router, TypeScript, plain CSS modules + global tokens (no Tailwind) |
| Rendering | Static pages with `revalidate` (ISR); on-demand `revalidateTag` when admin edits price, stock or content |
| Data and logins | Supabase, Mumbai (ap-south-1): Postgres, row-level security per role, Storage, Auth (Google + phone OTP) |
| Payments | Razorpay Standard Checkout + signed webhook; cash on delivery |
| Hosting | Vercel Pro (region bom1 for functions) |
| Monitoring | Sentry, GA4, Search Console |
| Checkout | Guest checkout always; login optional (order history, saved address) |

## Ground rules
1. The server prices every order. The browser sends only `{slug, size, qty}`, coupon code and pincode.
2. Order numbers come from a Postgres sequence (`IY-000123`), never from the clock.
3. All dates are computed in IST (`Asia/Kolkata`).
4. Webhook is idempotent: keyed on `razorpay_payment_id`; a repeat event is a no-op.
5. No paid account (Supabase Pro, Razorpay, Vercel Pro) is created until Satish approves the ~₹3,800/month and supplies KYC. Until then the app runs on a local Supabase (`supabase start`) and Razorpay test keys.
6. FSSAI copy rules from the brand voice file apply to every page (no disease claims; "incubated, guided and supported by ABI, ICAR-IIOR").

## Folder layout
```
src/
  app/
    (store)/            home, shop, oils/[slug], cart, checkout, order/[id], trace/[batch]
    (content)/          story, how-its-made, guide/[slug], areas/[area], bulk, contact, faq, policies/[slug]
    te/                 Telugu home
    account/            orders, addresses (login required)
    admin/              today, orders, payments, products, batches, customers, reviews, offers, delivery, leads, reports, settings
    api/
      orders/route.ts           POST create order (guest or user)
      razorpay/webhook/route.ts POST signed webhook
      revalidate/route.ts       admin-triggered tag revalidation
    sitemap.ts  robots.ts  manifest.ts  opengraph-image.tsx
  components/           Header, SheetMenu, Search, PackPicker, CartDrawer, ReviewList, ...
  components/three/     Pack3D (client only, dynamic import, loads on click/visible)
  lib/
    catalog.ts          types + fetch from Supabase (with seed fallback)
    pricing.ts          single source: size factors, bundles, coupons, delivery fee, COD limit
    supabase/           server.ts, client.ts, admin.ts (service role, server only)
    razorpay.ts         order create + signature verify
    seo.ts              JSON-LD builders (Organization, LocalBusiness, Product + offers, FAQ, Breadcrumb)
    time.ts             IST helpers
  styles/               tokens.css, globals.css (ported from v2 styles.css)
supabase/
  migrations/0001_init.sql
  seed.sql              from v2 src/data.py
```

## Data model (Postgres)
| Table | Key columns | Who can read / write (RLS) |
|---|---|---|
| `products` | slug, name, name_te, method, blurb, uses, note, colour, active | read: public · write: owner |
| `variants` | product_id, size, price_paise, mrp_paise, stock, image_path | read: public · write: owner, staff (stock only) |
| `batches` | code, product_id, pressed_on, lab_note | read: public · write: owner, staff |
| `zones` | pincode, area, fee_paise, days, cod_ok | read: public · write: owner |
| `coupons` | code, kind, value, min_paise, starts_at, ends_at, max_uses, used | read: none (server checks) · write: owner |
| `orders` | number, customer_id?, phone, name, address, pincode, totals, payment_method, status, rzp_order_id | read: owner/staff all; delivery own assigned; customer own · write: server only |
| `order_items` | order_id, variant_id, qty, unit_paise (snapshot) | same as orders |
| `payments` | order_id, rzp_payment_id unique, amount, status, raw | owner/staff read · server write |
| `reviews` | product_id, name, rating, body, status | public read approved; anyone insert pending; owner/staff moderate |
| `banners`, `leads` | ... | public read active banners; anyone insert lead |
| `profiles` | user_id, role (customer/owner/staff/delivery), phone | self read; owner manages roles |
| `order_events` | order_id, at, by, from_status, to_status | audit trail, server write |

Money is stored in paise (integers). Order items snapshot the price so old orders never re-price.

## Milestones
| # | Milestone | Done when |
|---|---|---|
| M0 | Foundation: git, lint/format, `next/font` (Bricolage Grotesque, Figtree, Anek Telugu, DM Mono), tokens + base CSS ported, `.env.example`, security headers | `npm run build` passes; home shell renders with brand fonts |
| M1 | Data: migration + RLS, seed from `data.py`, typed `catalog.ts`, `pricing.ts` with unit tests | `supabase db reset` seeds 10 oils; pricing tests green |
| M2 | Storefront + SEO: home (3D hero story), shop, product pages (`generateStaticParams`), content and area pages, Telugu home, JSON-LD, sitemap, robots, OG images | Lighthouse mobile ≥ 90 perf / 100 SEO on home and a product page; Rich Results test passes |
| M3 | Cart and checkout: cart (local), guest checkout form, pincode check, `/api/orders`, Razorpay popup, webhook marks paid, COD path, order page, WhatsApp confirmation link | Test-mode UPI and COD orders land in DB with correct totals; replaying the webhook changes nothing |
| M4 | Accounts: Google + phone OTP, account orders and addresses, link guest orders by phone after login | Login optional; logged-in user sees own orders only |
| M5 | Admin: role-gated `/admin`, port v2 tabs onto Supabase, image upload to Storage, "Publish" revalidates pages, CSV export (formula-safe) | Staff can run a day of orders without touching code |
| M6 | Monitoring and launch: Sentry, GA4 (consent-aware) with e-commerce events, Search Console, 301s from any old URLs, domain + DNS | Errors reach Sentry; purchase event visible in GA4 DebugView |
| M7 | Quality: Playwright happy paths (guest UPI, COD, admin status change), GitHub Actions CI, backups check, runbook in README | CI green on main; runbook reviewed with Satish |

Rough effort: M0–M1 2 days, M2 4–5 days, M3 3 days, M4 1–2 days, M5 4–5 days, M6–M7 2–3 days. About 3–4 working weeks.

## Reuse from v2
- `src/data.py` → `supabase/seed.sql` and `lib/catalog.ts` types.
- `styles.css` tokens and components → `styles/` and CSS modules.
- `bottle3d.js`, `home3d.js` → `components/three/` as client-only modules, loaded lazily.
- `admin.js` tab structure and `admin_store.js` schema comment → admin pages and the migration.
- Product shots (`.webp`) → `public/products/`; later moved to Supabase Storage for admin uploads.
- Page copy from `pages.py` and `content.py`.

## Tech-debt items fixed by the port
Server pricing · sequence order numbers · coupon dates and limits enforced · IST dates · escaped output (React) · three.js only on demand · self-hosted fonts · full LocalBusiness schema · Product offers per pack · price snapshots on orders · formula-safe CSV · no placeholder UPI in production (build fails if missing).

## Needed from Satish before launch
1. Cost OK (~₹3,800/month) and who pays.
2. Razorpay KYC: PAN, GSTIN (if any), bank account, FSSAI licence, business address.
3. Domain (indyugoils.com?) and DNS access.
4. Real prices, MRP and pack sizes per oil.
5. Wood pressed vs cold pressed per oil; Telugu proofreading.
6. Staff names and phone numbers for admin roles.
7. ICAR-IIOR incubation letter (for the wording on the About page).
8. MSG91 or Twilio account and DLT registration for SMS OTP (or start with Google + WhatsApp only).

## Risks
| Risk | Mitigation |
|---|---|
| SMS OTP blocked by DLT paperwork | Launch with Google login; guest checkout needs no OTP |
| Razorpay approval delay | COD-only launch is possible; UPI switch is a config flag |
| Static prices stale after admin edit | `revalidateTag('catalog')` on publish; live stock check at checkout |
| 3D slows phones | Poster image first, 3D only when visible and `canRun3D()` passes |
| One developer knows the system | README runbook, typed code, CI, ADRs in `docs/` |
