# INDYUG API (Render)

The store is split in two:

| Part | Where | What it does |
|---|---|---|
| Storefront | Vercel (`vercel.json`) | Every page, the cart and checkout (server actions), accounts, admin, sign-in callback. |
| API | Render (this folder) | `GET /health`, `GET /geocode` ("use my location"), `POST /razorpay/webhook`. |

Supabase is the database, sign-in and file storage for both.

The API reuses the storefront's server code in `src/lib` (Razorpay checks, order recording, emails). That code is
written for Next.js, so `build.mjs` bundles it with small stand-ins for the Next-only imports (`src/shims`). Nothing
in the storefront had to be copied.

After a payment is recorded the API calls the storefront's `POST /api/internal/revalidate` (shared secret
`INTERNAL_API_SECRET`) so stock on the pages refreshes.

## Run locally

```bash
npm run dev:api          # builds and serves http://localhost:4000
curl localhost:4000/health
```

Run the storefront with `NEXT_PUBLIC_API_URL=http://localhost:4000`.

## Render service

| Setting | Value |
|---|---|
| Runtime / Node | Node, `NODE_VERSION=24` |
| Build command | `npm ci --include=dev && npm run build:api` |
| Start command | `npm run start:api` |
| Health check path | `/healthz` (process only). Use `/health` for uptime monitors: it also checks the database. |
| Region | the one closest to the Supabase database |

Environment (API service):

| Variable | Notes |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL. The shared code reads this name. |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret. Same Supabase project as the storefront. |
| `RAZORPAY_WEBHOOK_SECRET` | From Razorpay → Webhooks. |
| `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO`, `ORDER_ALERT_EMAIL` | Order and refund emails sent after a payment. |
| `FRONTEND_URL` | Storefront address. Allows it to call `/geocode` and is where the cache refresh goes. |
| `NEXT_PUBLIC_SITE_URL` | Storefront address again: links inside emails point there. |
| `INTERNAL_API_SECRET` | Same random value as on the storefront. |
| `GEOCODER_URL`, `ALLOWED_ORIGINS` | Optional. |

`GET /health` shows `config` (which settings are present, never their values), so a missing key is visible without the dashboard.

Razorpay webhook URL: `https://<api-host>/razorpay/webhook`, events `payment.authorized`, `payment.captured`,
`payment.failed`, `order.paid`.

On Render's Free plan the service sleeps after about 15 minutes without traffic and the first request takes about a
minute. Razorpay retries a webhook that fails, but use a paid plan before taking real payments.
