import { connection } from "next/server";
import { publicClient } from "@/lib/supabase/server";

// Uptime check (e.g. Better Stack / UptimeRobot every minute). 200 when the app and database answer.
export async function GET() {
  await connection();
  const started = Date.now();
  const db = publicClient();
  if (!db) return Response.json({ ok: true, db: "not configured" }, { headers: { "Cache-Control": "no-store" } });
  const { error } = await db.from("settings").select("free_delivery_over_paise").single();
  const body = { ok: !error, db: error ? "error" : "ok", ms: Date.now() - started };
  return Response.json(body, { status: error ? 503 : 200, headers: { "Cache-Control": "no-store" } });
}
