# INDYUG store: launch checklist

Everything in the code is ready to switch on with settings; nothing below needs code changes.
Owner of each step: **S** = Satish (business documents, payments), **A** = Akvega.

## 1. Accounts (week 1)
| # | What | Who | Notes |
|---|---|---|---|
| 1 | Approve running cost (~₹3,800/month: Supabase Pro + Vercel Pro) and the card to pay with | S | Sentry, GA4, Search Console are free at this size |
| 2 | Razorpay live account: PAN, GSTIN (if any), bank account, FSSAI licence, business address, website URL | S | Approval usually takes a few working days; test mode works meanwhile |
| 3 | Domain: confirm `indyugoils.com` (or the final name) and give DNS access | S | |
| 4 | Supabase project, region **Mumbai (ap-south-1)**, Pro plan | A | Daily backups and point-in-time recovery on Pro |
| 5 | Vercel Pro project linked to `github.com/kalyan1421/indyug-store`, function region **bom1** | A | |
| 6 | Sentry project (Next.js) | A | Free plan is enough |
| 7 | GA4 property (India, INR, Asia/Kolkata) | A | Turn off Google signals, ads personalisation, Enhanced measurement and user-provided data (automatic events send raw order links) |
| 8 | Google Cloud OAuth client for "Continue with Google" | A | Redirect: `https://<project>.supabase.co/auth/v1/callback` |
| 9 | Resend account + domain for sign-in and order emails (SPF/DKIM DNS records); set as Supabase custom SMTP | A | Until the domain is verified, emails go from `onboarding@resend.dev` (delivers only to the Resend account owner) |

## 2. Data to confirm (before step 4 of section 3)
- Real prices and MRP for every pack; which packs are on sale; starting stock (or leave untracked)
- Wood pressed vs cold pressed per oil (labels say cold pressed)
- Delivery pincodes, fees, days and COD per area; free-delivery threshold; COD limit
- Street address and PIN for the unit; opening hours (Google listing shows Mon–Sat 9:30–8:30, Sun 9:30–1:30)
- Policies page wording (delivery, returns, privacy) and the incubation wording with ICAR-IIOR's letter
- Telugu home page reviewed by a native speaker
- Staff names and mobiles for owner / staff / delivery roles
- Remove or replace AI design-concept photos (niger, flaxseed, kalonji, badam, 15 L tins) with real photos when available

## 3. Set up production (A)
1. Supabase: `supabase link --project-ref <ref>` then `supabase db push` (all migrations). Load real catalogue (admin, or an updated `seed.sql`).
2. Supabase → Authentication: site URL `https://www.indyug.in`; redirect URLs `https://www.indyug.in/auth/callback**` and `https://indyug.in/auth/callback**` (the `**` lets `?next=` through); enable Google (client from step 8) and Email (email + password). Phone sign-in stays off.
   - Google "Access blocked: OAuth client was not found / 401 invalid_client" means Supabase → Providers → Google has no valid client: create it in Google Cloud (Google Auth Platform → Clients → Web application; JavaScript origins `https://www.indyug.in`, `https://indyug.in`; redirect URI = the Callback URL shown in Supabase → Providers → Google), publish the consent screen (Audience → Production), then paste Client ID + secret into Supabase.
   - Guest checkout is on by default; Admin → Team & settings can require sign-in instead.
3. Supabase → Storage: bucket `product-images` exists (created by migration); upload real photos from the admin.
4. Vercel environment variables (Production):

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://<domain>` |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → API (secret; server only) |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Razorpay live keys (`rzp_live_…`) after approval; test keys before |
| `RAZORPAY_WEBHOOK_SECRET` | From step 6 below |
| `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN` | Sentry project settings |
| `NEXT_PUBLIC_GA4_ID` | `G-…` |
| `GOOGLE_SITE_VERIFICATION` | Search Console → HTML tag → content value |
| `SITE_INDEXABLE` | `false` until go-live, then `true` |

4b. Resend: verify the domain (SPF/DKIM records in DNS), create an API key, then in Vercel set `RESEND_API_KEY`, `EMAIL_FROM=INDYUG <orders@<domain>>`, `EMAIL_REPLY_TO` and `ORDER_ALERT_EMAIL`. In Supabase → Authentication → SMTP use the same Resend key (host `smtp.resend.com`, port 465, user `resend`) so sign-in links come from the domain too.
5. Domain: add it in Vercel, point DNS (A/CNAME as Vercel shows), wait for HTTPS.
6. Razorpay → Settings → Webhooks: `https://<domain>/api/razorpay/webhook`, events `payment.authorized`, `payment.captured`, `payment.failed`, `order.paid`; copy the secret into `RAZORPAY_WEBHOOK_SECRET`. Payment capture: automatic.
7. First owner: on a trusted machine, with the production `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` set, run
   `npm run admin:create -- satish@… "Satish Kumar" owner` (it asks for the password). Satish then signs in at
   **/admin/login** with that email and password and adds staff and delivery people from **Admin → Team & settings**.

## 4. Test on the live domain before announcing (A + S)
- [ ] Place a cash-on-delivery order; see it in Admin → Today; walk it to Delivered
- [ ] Place an online order (₹1 test product or real small order); confirm Razorpay shows it captured and the order is "New" in the admin; check the webhook delivery log in Razorpay shows 200
- [ ] Refund that online order from the Razorpay dashboard; cancel it in the admin (stock returns)
- [ ] "Use my current location" on a phone at the unit; Deliveries → Directions opens Maps to the pin
- [ ] Sign in with Google; create an email + password account; reset a password by email; place a guest order and a signed-in order (it shows in Your account)
- [ ] Bulk enquiry form lands in Admin → Leads
- [ ] `https://<domain>/api/health` returns `{"ok":true,"db":"ok"}`
- [ ] Trigger a test error and see it in Sentry with no phone numbers or addresses in it
- [ ] Accept analytics on the banner and see the visit in GA4 Realtime / DebugView

## 5. Go live
1. Vercel: `SITE_INDEXABLE=true`, live Razorpay keys; redeploy.
2. Search Console: add the domain property, verify (meta tag already served), submit `https://<domain>/sitemap.xml`.
3. Google Business Profile: set the website to the new domain; add the order link.
4. Uptime monitor (Better Stack or UptimeRobot, free) on `/api/health` every minute, alert to Satish and Akvega.
5. Sentry alert rule: email on new issues.
6. Instagram/Facebook bio links to the site.

## 6. After launch
- Weekly: Admin → Reports; CSV export for accounts/GST.
- Pressing day: add the batch in Admin → Batches (updates "Pressed on" across the site).
- Monthly: check Search Console coverage and Core Web Vitals; Supabase usage.
- Rollback: Vercel → Deployments → promote the previous deployment (instant). Database changes go forward only through new migrations.

## Security notes
- The Razorpay **test** key secret was shared in chat on 28 Oct 2026. It only works in test mode, but regenerate it in Razorpay → API keys before launch, and never share live keys in chat; paste them straight into Vercel.
- `.env.local` holds local keys and is ignored by git. Service-role and Razorpay secrets live only in Vercel.
