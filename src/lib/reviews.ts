import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { publicClient } from "./supabase/server";

export const REVIEWS_TAG = "reviews";

export type Review = { name: string; area: string | null; rating: number; body: string; createdAt: string };

/** Approved reviews for one oil, newest first. Empty until Supabase is connected. */
export async function getReviews(slug: string): Promise<Review[]> {
  "use cache";
  cacheTag(REVIEWS_TAG);
  cacheLife("hours");
  const db = publicClient();
  if (!db) return [];
  const { data, error } = await db
    .from("reviews")
    .select("name, area, rating, body, created_at, products!inner(slug)")
    .eq("products.slug", slug)
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) throw error;
  return data.map((r) => ({ name: r.name, area: r.area, rating: r.rating, body: r.body, createdAt: r.created_at }));
}

// FSSAI 2018 advertising rules: no disease or health claims on product pages, including in reviews we publish.
const HEALTH_CLAIM = /\b(cure[sd]?|heal(s|ed|ing)?|disease|diabet\w*|cholesterol|cancer|heart|bp|blood pressure|immunity|arthritis|weight loss|treat(s|ment)?)\b/i;

export function hasHealthClaim(text: string) {
  return HEALTH_CLAIM.test(text);
}
