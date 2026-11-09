"use server";

import { normalisePhone } from "@/lib/orders";
import { LIMITS, withinLimit } from "@/lib/rate-limit";
import { serviceClient } from "@/lib/supabase/server";

/** Bulk/franchise/contact enquiries land in the admin Leads list. Only this server inserts (after the honeypot and rate limit); only the team reads. */
export async function saveLeadAction(input: { kind: string; name: string; phone: string; message: string; website?: string }): Promise<boolean> {
  if (input.website) return true; // honeypot
  const kind = ["bulk", "franchise", "contact", "sampling"].includes(input.kind) ? input.kind : "contact";
  const name = String(input.name ?? "").trim().slice(0, 80);
  const phone = normalisePhone(String(input.phone ?? "")) ?? String(input.phone ?? "").replace(/[^\d+ ]/g, "").slice(0, 20);
  if (name.length < 2 || phone.replace(/\D/g, "").length < 10) return false;
  if (!(await withinLimit("lead", LIMITS.lead))) return false;
  const db = serviceClient();
  if (!db) return false;
  const { error } = await db.from("leads").insert({ kind, name, phone, message: String(input.message ?? "").slice(0, 2000), handled: false });
  return !error;
}
