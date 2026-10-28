import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { authClient, currentUser } from "./supabase/auth";

export type TeamRole = "owner" | "staff" | "delivery";

/** Who is using the admin, once per request. Null if signed out or not on the team. */
export const getStaff = cache(async () => {
  await connection(); // per-request: the session check reads cookies and the clock
  const user = await currentUser();
  const db = await authClient();
  if (!user || !db) return null;
  const { data } = await db.from("profiles").select("role, full_name, phone").eq("id", user.id).maybeSingle();
  const role = data?.role as TeamRole | "customer" | undefined;
  if (!role || role === "customer") return { user, db, role: null, name: data?.full_name ?? user.name ?? "" };
  return { user, db, role, name: data?.full_name ?? user.name ?? user.phone ?? "" };
});

/**
 * Page/action guard. Signed out → sign-in; delivery staff → their deliveries page; customers → no access.
 * The database enforces the same roles (RLS and checked functions), so this is for a clear UI.
 */
export async function requireTeam(roles: TeamRole[] = ["owner", "staff"]) {
  const s = await getStaff();
  if (!s) redirect("/login?next=/admin");
  if (!s.role) redirect("/admin/no-access");
  if (!roles.includes(s.role)) redirect(s.role === "delivery" ? "/admin/deliveries" : "/admin");
  return s as typeof s & { role: TeamRole };
}

export type FormState = { ok: boolean; message: string } | null;
export const ok = (message: string): FormState => ({ ok: true, message });
export const fail = (message: string): FormState => ({ ok: false, message });

/** Turn a Postgres/PostgREST error into something a shop-floor user can act on. */
export function dbMessage(e: { message?: string } | null | undefined, fallback = "Couldn't save. Please try again."): string {
  const m = e?.message ?? "";
  if (/row-level security|not allowed|permission denied|42501/.test(m)) return "Your role can't do that. Ask the owner.";
  if (/staff can only change stock/.test(m)) return "Only the owner can change prices or photos.";
  if (/duplicate key/.test(m)) return "That already exists.";
  if (/cannot move order|sign in once|own owner role|delivery team|order not found/.test(m)) return m.replace(/^.*?: /, "");
  return fallback;
}

export const IST_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }); // yyyy-mm-dd

/** Start of today in India time, as an ISO timestamp. */
export function istDayStart(date: Date): string {
  return new Date(`${IST_DAY.format(date)}T00:00:00+05:30`).toISOString();
}
