# Tasks: INDYUG November changes

Plan and decisions: `tasks/plan.md`. Language decision: `docs/adr/0001-language-routing.md`.
Standard verification for every task: `npm run lint && npm test && npm run build`, then a check in the browser at http://localhost:3100 with `supabase start` running.

## Phase 1: Foundation

## Task 1: One validated language helper across store pages
**Description:** Keep `/te` URLs (decided). Add `langFrom(params)` in `src/lib/i18n.ts` that awaits params, validates the locale and calls `notFound()` otherwise. Use it in all 17 store pages, their `generateMetadata`, and the store layout, replacing the casts and the ad-hoc guards. Add a real favicon.
**Acceptance criteria:**
- [x] No `as Locale` casts of route params remain in `src/app/[lang]`
- [x] `/favicon.ico` serves an icon; `/x.png` and `/foo.bar/shop` return 404 with no error in the server log
- [x] Every store route returns 200 in EN and TE
**Verification:** standard checks; curl sweep of every store route in both languages
**Dependencies:** None
**Files likely touched:** `src/lib/i18n.ts`, the 17 `src/app/[lang]/(store)/**/page.tsx`, `src/app/[lang]/(store)/layout.tsx`, `src/app/icon.png` (new)
**Estimated scope:** Large but mechanical (one find-and-replace commit)

## Task 2: Clear the Instant errors with blocking navigation
**Description:** `export const instant = false` on the language layout, the store layout and each store page (as the admin does). Suspense was tried and rejected: it turned bad URLs into soft 404s (see ADR).
**Acceptance criteria:**
- [x] Dev server logs show no `instant-shell-url-data` errors while browsing home, shop, product, guide, checkout and order pages in EN and TE
- [x] Unknown paths (`/x.png`, `/oils/nope`, `/not-an-area`) still return 404
**Verification:** standard checks; read `preview_logs` after a full click-through; Lighthouse CLS under 0.1
**Dependencies:** Task 1
**Files likely touched:** `src/app/[lang]/layout.tsx`, `src/app/[lang]/(store)/layout.tsx`, `src/components/LangProvider.tsx`
**Estimated scope:** Small

## Task 3: "Below 50 °C" copy
**Description:** Change every "45 °C" claim to 50 °C in English and Telugu.
**Acceptance criteria:**
- [x] `grep -rn "45 °C" src` returns nothing; 50 °C reads naturally in each sentence (EN and TE)
**Verification:** standard checks; How it's made page and a product page show 50 °C
**Dependencies:** None
**Files likely touched:** `src/lib/content.ts`, `src/data/content.json`, `src/i18n/{product,guide,faq,how}.ts`
**Estimated scope:** XS

## Checkpoint A
- [x] lint, tests and build pass; `/shop` and `/te/shop` render; no Instant errors
- [ ] Review with Kalyan

## Phase 2: Checkout and messages

## Task 4: All-Hyderabad delivery areas
**Description:** Seed delivery areas for every GHMC pincode plus the outskirts (decided), with area names and fee, and update the delivery map and area copy that says "L.B. Nagar only".
**Acceptance criteria:**
- [x] Every agreed pincode is accepted at checkout and in the pincode checker
- [x] Admin → Delivery areas lists them, and they can still be paused one by one
**Verification:** standard checks; a pincode test in `pricing.test.ts`; a check of 3 far pincodes in the browser
**Dependencies:** None (per-area fees, higher for far areas; next-day for outskirts)
**Files likely touched:** new migration `supabase/migrations/2026110x_hyderabad_zones.sql`, `supabase/seed.sql`, `src/components/store/DeliveryMap.tsx`, area copy in `src/i18n`
**Estimated scope:** Medium

## Task 5: Free delivery from 5 L or ₹999
**Description:** Delivery is free when the order is at least `settings.free_delivery_min_ml` (5000 ml) **or** at least `free_delivery_over_paise` (₹999) after discounts (decided). Cart, checkout and server all use `pricing.ts`. The admin can edit the threshold in litres.
**Acceptance criteria:**
- [x] A 4.5 L order under ₹999 pays the fee; 5 L (one tin, or five 1 L bottles) is free; a ₹999+ order under 5 L is free — in the cart, at checkout and on the stored order
- [x] The cart shows the nearer goal ("Add 1 L or ₹120 more for free delivery"); site copy says "Free delivery from 5 L or ₹999" (EN and TE)
- [x] The admin can change both thresholds under Team & settings
**Verification:** new unit tests in `src/lib/pricing.test.ts`; COD order with 4.5 L and with 5 L
**Dependencies:** None (Task 4 sets the fees themselves)
**Files likely touched:** `src/lib/pricing.ts`, `src/lib/pricing.test.ts`, `src/lib/sizes.ts`, `src/lib/types.ts`, `src/lib/catalog.ts`, migration (settings column), `src/app/admin/team/page.tsx`, `src/app/admin/actions.ts`, `src/components/store/CartDrawer.tsx`, `src/i18n/*`
**Estimated scope:** Medium (split copy changes into their own commit)

## Task 6: Replace OTP with an email magic link; phone required at checkout
**Description:** Sign-in becomes Google or an email magic link (decided) for customers and the team. Phone OTP is removed. Checkout keeps the mobile number required and validated. Supabase sends magic links through Resend as custom SMTP.
**Acceptance criteria:**
- [x] The login page shows "Continue with Google" and an email field that sends a sign-in link; no phone or code fields; `PhoneOtp` deleted
- [x] Checkout cannot be submitted without a valid 10-digit mobile number (client and server), with a clear message in EN and TE
- [x] The owner signs in to `/admin` by Google and by email link before OTP is switched off (existing profile keeps the `owner` role)
**Verification:** standard checks; `orders.test.ts` covers a missing or invalid phone; local magic link arrives in Inbucket (`supabase start` mail UI) and signs in
**Dependencies:** Task 7's Resend setup for live SMTP (locally Inbucket is enough)
**Files likely touched:** `src/app/[lang]/(store)/login/LoginPanel.tsx`, `src/components/auth/PhoneOtp.tsx`, `src/app/auth/callback/route.ts`, `src/lib/orders.ts`, `src/app/[lang]/(store)/checkout/CheckoutForm.tsx`, `supabase/config.toml`, `src/i18n/account.ts`
**Estimated scope:** Medium

## Task 7: Email field at checkout and Resend order confirmation
**Description:** Add an optional email field at checkout. Send an order confirmation through Resend (COD on create, online on capture), and a new-order alert to the owner if wanted.
**Acceptance criteria:**
- [x] An order with an email sends one confirmation with order number, items, total, delivery slot and a link to the order page; no email field means no send
- [x] Online orders send only after payment is captured, and never twice (idempotent on order id)
- [x] A Resend failure never fails the order; it is logged to Sentry
**Verification:** unit test for the email builder; a local order with Resend's test address shows the message in the Resend dashboard
**Dependencies:** Sending from `onboarding@resend.dev` until launch; `RESEND_API_KEY` and `EMAIL_FROM` in `.env.local` and Vercel
**Files likely touched:** `package.json` (resend), `src/lib/email.ts` (new), `src/lib/emails/order-confirmation.tsx` (new), `src/lib/orders.server.ts`, `src/app/api/razorpay/webhook/route.ts`, `src/app/[lang]/(store)/checkout/CheckoutForm.tsx`, `.env.example`
**Estimated scope:** Medium

## Task 8: Welcome email on first sign-in
**Description:** Send one welcome email the first time an account with an email signs in.
**Acceptance criteria:**
- [x] First sign-in sends the welcome email; later sign-ins do not (`profiles.welcomed_at` set)
- [x] An account without an email is skipped without an error
**Verification:** sign in twice locally; one email in Resend
**Dependencies:** Task 7 (email helper)
**Files likely touched:** `src/app/auth/callback/route.ts`, migration (`profiles.welcomed_at`), `src/lib/emails/welcome.tsx` (new)
**Estimated scope:** Small

## Checkpoint B
- [x] COD order end to end (IY-1172, Shamshabad, ₹100 fee, email built and skipped without a key)
- [ ] Test-Razorpay order end to end (needs the webhook secret locally and a test payment)
- [ ] Emails actually delivered (needs RESEND_API_KEY)
- [ ] Review with Kalyan

## Phase 3: Catalogue, admin, content

## Task 9: Categories table, managed in the admin
**Description:** Replace the `oil_use` enum with a `categories` table. The admin can add, rename, reorder and hide categories, and pick one per product. Shop filters come from the table.
**Acceptance criteria:**
- [x] Existing products keep their category after the migration
- [x] A new category added in the admin appears as a shop filter after "Refresh shop pages"
- [x] RLS: anyone can read active categories; only owner and staff can write
**Verification:** `supabase db reset`, `npm run db:test`, standard checks
**Dependencies:** Checkpoint A
**Files likely touched:** new migration plus rollback, `supabase/seed.sql`, `src/lib/catalog.ts`, `src/lib/types.ts`, `src/app/admin/categories/page.tsx` (new), `src/app/admin/actions.ts`, `src/app/admin/AdminNav.tsx`, shop filter component
**Estimated scope:** Medium

## Task 10: Add new products and pack sizes from the admin
**Description:** An "Add product" form (name, Telugu name, category, method, blurb, tint, photo) and "Add pack size" on each product, so a new oil goes live without code.
**Acceptance criteria:**
- [x] A product created in the admin appears in the shop with its own page (`/oils/<slug>`) after a refresh
- [x] Slugs are unique and generated from the name; duplicate names show an error
- [x] Product pages that use hard-coded per-oil content fall back cleanly for new oils
**Verification:** create a test oil locally, buy it in a COD order
**Dependencies:** Task 9
**Files likely touched:** `src/app/admin/products/page.tsx`, `src/app/admin/products/NewProduct.tsx` (new), `src/app/admin/actions.ts`, `src/app/[lang]/(store)/oils/[slug]/page.tsx`, `src/lib/content.ts` (fallbacks)
**Estimated scope:** Medium

## Task 11: Admin fixes
**Description:** Kalyan's four areas (decided): mobile layout for every admin screen; orders workflow (status filters, printable packing slip, WhatsApp-the-customer button); dashboard tidy-up (Low stock card, clearer Today). Product editing is covered by Tasks 9–10. Split into one commit per area.
**Acceptance criteria:**
- [x] Orders can be filtered by status, printed as a packing slip, and the customer messaged on WhatsApp in one tap
- [x] The Today page has no empty gaps; Low stock lists items compactly
- [x] Every admin page is usable at 375 px wide (no horizontal scroll, tappable buttons)
**Verification:** screenshots of each admin page at desktop and mobile width
**Dependencies:** None
**Files likely touched:** `src/app/admin/**`, `src/styles/admin*.css`
**Estimated scope:** Unknown until the list arrives; split per screen if it goes over 5 files

## Task 12: Blog: schema and admin editor
**Description:** A `posts` table and an admin Blog screen to write, preview, schedule and publish markdown posts with a cover image.
**Acceptance criteria:**
- [x] Owner and staff can create, edit, publish and unpublish; drafts are never public (RLS)
- [x] Cover images upload to Supabase Storage
**Verification:** `npm run db:test` with a new RLS test for drafts; create a draft and publish it locally
**Dependencies:** Checkpoint A
**Files likely touched:** new migration, `supabase/tests/posts.sql`, `src/app/admin/blog/page.tsx`, `src/app/admin/blog/[id]/page.tsx`, `src/app/admin/actions.ts`, `src/app/admin/AdminNav.tsx`
**Estimated scope:** Medium

## Task 13: Blog: public pages and SEO
**Description:** `/blog` (list) and `/blog/[slug]` (post) with title and description metadata, Article and Breadcrumb JSON-LD, Open Graph image, sitemap entries and links from the footer and guide.
**Acceptance criteria:**
- [x] A published post appears on `/blog` and in `sitemap.xml`; a draft does not
- [x] Each post has one H1, a meta description, canonical URL and valid Article JSON-LD (Rich Results test)
**Verification:** standard checks; view source of a post; Lighthouse SEO 100 locally
**Dependencies:** Task 12
**Files likely touched:** `src/app/[lang]/(store)/blog/page.tsx`, `src/app/[lang]/(store)/blog/[slug]/page.tsx`, `src/lib/seo.ts`, `src/app/sitemap.ts`, `src/components/layout/Footer.tsx`
**Estimated scope:** Medium

## Checkpoint C
- [x] Unit tests (109), SQL tests, lint (0 errors) and production build pass
- [x] LAUNCH.md updated (Resend, sign-in, redirect allow-list)
- [ ] `supabase db reset` from scratch (migrations were applied one by one locally)
- [ ] PR opened for review
