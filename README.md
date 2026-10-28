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
- Fonts: `src/lib/fonts.ts`, self-hosted through `next/font` (Bricolage Grotesque, Figtree, Anek Telugu, DM Mono)
- Components: `src/components/ui` (Button, ArchFrame, Badge, SectionHead)
- Rules: brand voice and FSSAI copy rules live in the client folder (`INDYUG_Brand_Voice.md`)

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

## Stack
Supabase (Mumbai) · Razorpay + COD · Vercel · Sentry · GA4. Guest checkout always allowed.
