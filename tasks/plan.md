# Implementation Plan: INDYUG store, November changes (10 requests)

## Overview

Ten changes from Kalyan on 2026-11-02: delivery across all of Hyderabad with free delivery from 5 litres, admin fixes, a corrected language structure (Telugu keeps its /te pages), categories and new products from the admin, order and welcome emails through Resend, guest checkout with a required phone number (no OTP login), "below 50 °C" copy, and a blog for SEO. Tasks are listed in `tasks/todo.md`.

## State on 2026-11-02 (checked, not assumed)

- **GitHub (request 3): nothing to pull.** The local branch `security/hardening-round-1` (open PR #3) already contains all of `origin/main`. Uncommitted work: the locale guards in `app/[lang]/(store)/layout.tsx` and `page.tsx`. Task 1 replaces them.
- **Admin (request 2): no crashes.** All 12 admin pages and an order detail page return 200, with no server errors, when signed in as owner locally. Gaps found: no way to add a product, a pack size or a category, and the Low stock card leaves a large empty space. **What else is "not correct" still needs Kalyan's list** (see open questions).
- Delivery is a rupee threshold today (`settings.free_delivery_over_paise` = ₹999) over 14 pincodes around L.B. Nagar. All maths is in `src/lib/pricing.ts`, shared by cart and server.
- Login is Google or phone OTP. Admins sign in with phone OTP too, so removing OTP changes how the team signs in.
- Checkout is already guest-first. `orders.email` exists, but the checkout form has no email field.
- Categories are a Postgres enum, `oil_use` (`cooking`, `both`, `specialty`, `care`), so a new category needs a code change today.
- "45 °C" appears in 20 strings across `content.ts`, `content.json` and `i18n/{product,guide,faq,how}.ts`.

## Architecture decisions

- **Language (decided 2026-11-02):** keep `/te` URLs so Telugu can rank in Google. Fix the structure inside: one `langFrom(params)` helper that validates and 404s, blocking navigation (`instant = false`) so the Instant errors go away while 404s stay real, and a real favicon. See `docs/adr/0001-language-routing.md`. Done first because it touches every store page.
- **Free delivery (decided):** free when the order is **5 litres or more, or ₹999 or more** after discounts, whichever comes first. Pricing computes litres from pack sizes (`5l` = 5000 ml) against `settings.free_delivery_min_ml` (5000), next to the existing `free_delivery_over_paise`. It stays in `pricing.ts`, so cart, checkout and server agree.
- **Categories:** a `categories` table (slug, name, name_te, sort, active) with `products.category_id`, migrated from the enum. Shop filters read the table.
- **Delivery area (decided):** all GHMC pincodes plus the outskirts (Medchal, Shamshabad, Ghatkesar, Ibrahimpatnam and similar 501xxx/502xxx), each one a row in `zones` that the admin can pause.
- **Sign-in (decided):** Google, plus an email magic link, for customers and the team. Phone OTP is removed. Checkout stays guest-first with a required mobile number. Magic links go through Resend as Supabase's custom SMTP.
- **Email:** Resend, called server-side only (`RESEND_API_KEY`, `EMAIL_FROM`). COD orders send on create; online orders send when payment is captured (webhook / `record_payment`), so unpaid orders never get a confirmation. Failures are logged to Sentry and never block the order.
- **Blog:** posts stored in Supabase (`posts`: slug, title, title_te, excerpt, body markdown, cover, published_at, status), written in the admin so publishing needs no deploy. Pages `/blog` and `/blog/[slug]` with Article JSON-LD, sitemap and revalidation through the existing "Refresh shop pages".

## Task list (detail in tasks/todo.md)

### Phase 1: Foundation
- [x] Task 1: One validated language helper across store pages
- [x] Task 2: Clear the Instant errors with blocking navigation
- [x] Task 3: "Below 50 °C" copy

### Checkpoint A: Foundation
- [x] `npm run lint`, `npm test`, `npm run build` pass; no Instant errors in dev; EN at `/shop` and TE at `/te/shop` both render

### Phase 2: Checkout and messages
- [x] Task 4: All-Hyderabad delivery areas
- [x] Task 5: Free delivery from 5 L or ₹999
- [x] Task 6: Replace OTP with an email magic link; phone required at checkout
- [x] Task 7: Email field at checkout and Resend order confirmation
- [x] Task 8: Welcome email on first sign-in

### Checkpoint B: Checkout
- [ ] COD and test-Razorpay orders placed end to end; fees right below and above 5 L; emails arrive (Resend test mode)

### Phase 3: Catalogue, admin, content
- [x] Task 9: Categories table, managed in the admin
- [x] Task 10: Add new products and pack sizes from the admin
- [x] Task 11: Admin fixes (Kalyan's list plus the Low stock layout)
- [x] Task 12: Blog: schema and admin editor
- [x] Task 13: Blog: public pages and SEO

### Checkpoint C: Complete
- [ ] All acceptance criteria met; migrations applied locally with `supabase db reset`; RLS smoke test passes; PR opened

## Parallelization

Tasks 1 and 2 must land first (they touch every store page). After Checkpoint A, these are independent: {4, 5}, {6}, {7, 8}, {9, 10}, {12, 13}. Migrations get ordered timestamps, so separate sessions must not create migrations at the same time without coordinating.

## Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Blocking navigation feels slower on slow phones | Low | Pages are prerendered per language and the catalogue is cached; revisit with Suspense per page if field data shows slow transitions |
| Removing OTP locks the team out of the admin | High | Link the owner's Google and email to the existing profile before removing OTP; remove OTP only after an owner signs in by Google and by email link |
| Two free-delivery rules confuse shoppers | Low | One line in the cart: "Free delivery from 5 L or ₹999" plus whichever shortfall is smaller |
| Resend domain not verified at launch | Med | Send from Resend's test domain locally; LAUNCH.md step for DNS (SPF/DKIM) on the live domain |
| Enum → table migration loses product categories | Med | Migration maps the enum values into seeded rows before dropping the column; rollback script in `supabase/rollbacks` |
| "Below 50 °C" is a product claim | Low | Satish confirms the press temperature; the change is copy only |

## Decided on 2026-11-02

- Free delivery: 5 L **or** ₹999, whichever comes first
- Coverage: GHMC plus outskirts
- Sign-in: Google plus email magic link; no phone OTP
- Language: keep `/te` URLs for SEO; fix the structure and the Instant errors

- Fee below the threshold: keep per-area fees; far city and outskirt areas get higher fees; same-day near, next-day for outskirts
- Admin: mobile layout, product editing in one place (add product, pack sizes, photos, categories), orders workflow (filters, packing slip, WhatsApp the customer), dashboard tidy-up
- Email: Resend test domain (`onboarding@resend.dev`) for now; switch to the real domain at launch (LAUNCH.md)
- Welcome email: first sign-in only
- Blog: written in the admin, English with optional Telugu; the Oil guide articles move into the blog with redirects

## Open questions

None right now.
