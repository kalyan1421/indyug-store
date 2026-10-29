# INDYUG store

Next.js 16 (App Router, TypeScript) storefront and admin for INDYUG Cold Pressed Oils, L.B. Nagar, Hyderabad.
Built by Akvega. Build plan and milestones: [PLAN.md](PLAN.md).

## Run locally
```bash
npm install
cp .env.example .env.local
npm run dev
```
Open http://localhost:3000 and http://localhost:3000/design-system (token and component reference, not indexed).

## Design system
- Tokens: `src/styles/tokens.css` (colours, type scale, spacing, radii, shadows, motion)
- Fonts: `src/lib/fonts.ts`, self-hosted through `next/font` (Alegreya Sans for everything, Anek Telugu for Telugu)
- Components: `src/components/ui` (Button, ArchFrame, Badge, SectionHead)
- Rules: brand voice and FSSAI copy rules live in the client folder (`03_Brand/INDYUG_Brand_Voice.md`)

## Data (M1)
- Schema and access rules: `supabase/migrations/` (money in paise, RLS per role: customer, owner, staff, delivery)
- Seed: `npm run seed` regenerates `supabase/seed.sql` and `src/data/catalog.seed.json` from the v2 `data.py` (SAMPLE prices)
- Without Supabase env vars the site reads the JSON seed, so it runs offline
- Local database: `supabase start` (needs Docker), then `supabase db reset` applies migration + seed; `npm run db:test` runs the RLS smoke test
- Order maths: `src/lib/pricing.ts`, tested by `npm test`

## Storefront (M2)
- Pages: home (3D scroll story), shop, 10 product pages, 6 area pages, guide + 3 articles, story, process, bulk, franchise, contact, FAQ, policies, trace, Telugu home
- All pages are prerendered and refresh hourly (`use cache` + `catalog` tag); cart lives in the browser
- three.js loads only on demand: product pages on "View in 3D", the home hero on first scroll/tap (phones) or when idle (desktop)
- SEO: JSON-LD (Store/LocalBusiness, Product with an Offer per pack, FAQ, Breadcrumb, Article), `sitemap.xml`, `robots.txt`, hreflang en/te
- Search engines are blocked until `SITE_INDEXABLE=true` is set at launch, so sample prices never get indexed

## Checkout and payments (M3)
- Guest checkout at `/checkout`; no login. Details are remembered on the device for next time.
- The browser sends only oil, pack and quantity. `placeOrder` (`src/lib/orders.ts`) prices from live rows, then
  `create_order` (Postgres) re-checks prices, locks stock and coupon uses, and numbers the order (IY-1001…).
- Cash on delivery: placed at once, stock taken. Online: a Razorpay order is created and checkout.js opens on the page.
  The payment counts only after a signature check (callback) or the signed webhook; `record_payment` is idempotent.
- Order page `/order/<uuid>`: unguessable link, not indexed, refreshes itself while a payment is confirming.
- Without Supabase keys, checkout offers "Send basket on WhatsApp"; without Razorpay keys, only COD shows.

### Razorpay setup (after KYC)
1. Dashboard → API keys: put `NEXT_PUBLIC_RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in Vercel (start with `rzp_test_`).
2. Dashboard → Webhooks: URL `https://<domain>/api/razorpay/webhook`, events `payment.authorized`, `payment.captured`,
   `payment.failed`, `order.paid`; copy the secret to `RAZORPAY_WEBHOOK_SECRET`.
3. Keep automatic capture on (Settings → Payment capture).

## Accounts (M4)
- Optional. `/login`: Continue with Google, or mobile number + 6-digit SMS code (Supabase Auth). No passwords.
- `/account`: orders (RLS: own rows only), up to 5 saved addresses with a default, name, sign out.
- Guest orders join the account once the same mobile is verified (`claim_guest_orders`); Google users can add a mobile.
- Checkout prefills a signed-in shopper's default address and links the order; guests are never asked to sign in.
- `src/proxy.ts` refreshes the session only on `/account`, `/login`, `/auth`, `/checkout`, `/order`; store pages stay static.

### Auth setup (hosted Supabase)
1. Authentication → Providers → Google: OAuth client from Google Cloud (redirect `https://<project>.supabase.co/auth/v1/callback`).
2. Authentication → URL configuration: site URL `https://<domain>`, redirect `https://<domain>/auth/callback`.
3. Authentication → Providers → Phone: SMS provider (Twilio Verify, MSG91 via Send SMS hook, …). Indian SMS needs DLT
   registration of the sender ID and the template "{{ .Code }} is your INDYUG sign-in code…". Until then, launch with
   Google only; guest checkout needs no OTP.
4. Local: `supabase start` accepts 9876543210 with code 123456 (see `supabase/config.toml`).

## Admin (M5)
`/admin`, for the team only. Roles: **owner** (everything), **staff** (orders, stock, batches, reviews, leads, reports),
**delivery** (their assigned deliveries). Pages: Today, Orders (+ detail: next step, assign, notes, WhatsApp/call,
packing slip), Deliveries (phone-first), Products & stock (prices, MRP, stock, on-sale, photo upload to Storage),
Batches, Reviews, Offers (coupons, bundles, banners), Delivery areas, Leads, Reports (+ CSV export), Team & settings.
- Writes go through the signed-in user, so RLS and checked SQL functions decide (`admin_set_status` restocks on
  cancel/return and frees coupon uses; staff can't edit order totals or prices).
- Catalogue edits refresh the shop immediately (`updateTag("catalog")`).
- CSV export is formula-safe (`src/lib/csv.ts`).
- First owner: sign in once on the shop, then in the Supabase SQL editor:
  `update profiles set role = 'owner' where phone = '+91XXXXXXXXXX';` After that, add people from Team & settings.

### Local development with Supabase
```bash
supabase start          # needs Docker; prints local keys
supabase db reset       # migrations + seed
npm run db:test         # 98 SQL checks (RLS, orders, accounts, admin)
```
`.env.local` points the app at the local stack. Phone sign-in: 9876543210, code 123456.

## Launch prep (M6)
- **Sentry** (`src/instrumentation*.ts`, `src/lib/sentry-options.ts`): on only with a DSN; errors only; phones, emails,
  addresses, cookies and auth headers scrubbed; reports via `/monitoring`. Store/admin/global error pages.
- **GA4** (`src/lib/analytics.ts`, `src/components/Analytics.tsx`): loads only after the shopper taps Allow; ad signals off;
  e-commerce events view_item, add_to_cart, remove_from_cart, view_cart, begin_checkout, add_payment_info,
  purchase (once per order), generate_lead, login. Never on /admin. Footer "Cookie settings" reopens the choice.
- **Search Console / Bing**: `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION` meta tags; sitemap at `/sitemap.xml`.
- **Health**: `/api/health` for uptime monitors.
- **Security headers**: CSP limited to this site, Supabase, Razorpay, Google Analytics; HSTS and
  upgrade-insecure-requests only when `NEXT_PUBLIC_SITE_URL` is https.
- **Use my current location** at checkout: `/api/geocode` (OpenStreetMap Nominatim), pin saved on the order,
  directions link for delivery.
- Step-by-step go-live: [LAUNCH.md](LAUNCH.md).

## Stack
Supabase (Mumbai) · Razorpay + COD · Vercel · Sentry · GA4. Guest checkout always allowed.
