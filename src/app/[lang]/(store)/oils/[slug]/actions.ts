"use server";

import { product as dict } from "@/i18n/product";
import { isLocale } from "@/lib/i18n";
import { LIMITS, withinLimit } from "@/lib/rate-limit";
import { hasHealthClaim } from "@/lib/reviews";
import { serviceClient } from "@/lib/supabase/server";

export type ReviewState = { ok: boolean; message: string } | null;

export async function submitReview(slug: string, lang: string, _prev: ReviewState, form: FormData): Promise<ReviewState> {
  const m = dict[isLocale(lang) ? lang : "en"].reviews.msg;
  const name = String(form.get("name") ?? "").trim().slice(0, 60);
  const area = String(form.get("area") ?? "").trim().slice(0, 60) || null;
  const body = String(form.get("text") ?? "").trim().slice(0, 1000);
  const rating = Number(form.get("rating"));
  if (String(form.get("website") ?? "")) return { ok: true, message: m.thanks }; // honeypot

  if (!name || !body) return { ok: false, message: m.missing };
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { ok: false, message: m.rating };
  if (hasHealthClaim(body))
    return { ok: false, message: m.health };

  if (!(await withinLimit("review", LIMITS.review))) return { ok: false, message: m.failed };
  // Only this server inserts reviews (after the checks above); they always start pending for the team to approve.
  const db = serviceClient();
  if (!db) return { ok: false, message: m.notLive };

  const { data: product } = await db.from("products").select("id").eq("slug", slug).eq("active", true).maybeSingle();
  if (!product) return { ok: false, message: m.noOil };
  const { error } = await db.from("reviews").insert({ product_id: product.id, name, area, rating, body, status: "pending" });
  if (error) return { ok: false, message: m.failed };
  return { ok: true, message: m.done };
}
