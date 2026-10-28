"use server";

import { hasHealthClaim } from "@/lib/reviews";
import { publicClient } from "@/lib/supabase/server";

export type ReviewState = { ok: boolean; message: string } | null;

export async function submitReview(slug: string, _prev: ReviewState, form: FormData): Promise<ReviewState> {
  const name = String(form.get("name") ?? "").trim().slice(0, 60);
  const area = String(form.get("area") ?? "").trim().slice(0, 60) || null;
  const body = String(form.get("text") ?? "").trim().slice(0, 1000);
  const rating = Number(form.get("rating"));
  if (String(form.get("website") ?? "")) return { ok: true, message: "Thanks." }; // honeypot

  if (!name || !body) return { ok: false, message: "Please add your name and a few words about the oil." };
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { ok: false, message: "Please pick a rating." };
  if (hasHealthClaim(body))
    return {
      ok: false,
      message: "Please write about taste, smell and cooking. We can't publish health or medical claims under food rules.",
    };

  const db = publicClient();
  if (!db) return { ok: false, message: "Reviews open when the store goes live. Please WhatsApp us your feedback for now." };

  const { data: product } = await db.from("products").select("id").eq("slug", slug).single();
  if (!product) return { ok: false, message: "We couldn't find this oil." };
  const { error } = await db.from("reviews").insert({ product_id: product.id, name, area, rating, body });
  if (error) return { ok: false, message: "Something went wrong. Please try again or WhatsApp us." };
  return { ok: true, message: "Thank you. We read every review before it appears." };
}
