import { serviceClient } from "@/lib/supabase/server";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Uptime check (Render health check, Better Stack / UptimeRobot). 200 when the API and database answer.
 * `config` only says which settings are present (never their values), so a missing key can be spotted
 * without opening the dashboard.
 */
export async function handleHealth(): Promise<Response> {
  const config = {
    supabase: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY),
    razorpayWebhookSecret: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),
    resend: Boolean(process.env.RESEND_API_KEY),
    storefrontRevalidate: Boolean(process.env.FRONTEND_URL && process.env.INTERNAL_API_SECRET),
  };
  const db = serviceClient();
  if (!db) return json({ ok: true, db: "not configured", config });
  const started = Date.now();
  const { error } = await db.from("settings").select("free_delivery_over_paise").single();
  return json({ ok: !error, db: error ? "error" : "ok", ms: Date.now() - started, config }, error ? 503 : 200);
}
