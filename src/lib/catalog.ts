import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { localizeProducts } from "@/i18n/products";
import type { Locale } from "./i18n";
import seed from "@/data/catalog.seed.json";
import { publicClient, serviceClient } from "./supabase/server";
import { SIZE_ORDER } from "./sizes";
import type { Catalog, Coupon, Product } from "./types";

export const CATALOG_TAG = "catalog";

/**
 * The whole public catalogue: products with packs, zones, bundles, recent batches, settings.
 * Cached and shared by every page; admin edits call revalidateTag(CATALOG_TAG).
 * Without Supabase env vars it serves the generated seed, so the site runs offline.
 */
/** The catalog, with product text in the page's language (names stay bilingual). */
export async function getCatalog(lang: Locale = "en"): Promise<Catalog> {
  const c = await loadCatalog();
  return lang === "en" ? c : { ...c, products: localizeProducts(c.products, lang) };
}

async function loadCatalog(): Promise<Catalog> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");

  const db = publicClient();
  if (!db) return seed as Catalog;
  return readCatalog(db);
}

/** The oldest pressing date (YYYY-MM-DD) the site still shows as "last pressed": 30 days back. Cached, so pages
 * can prerender (a bare Date.now() in a page is not allowed with cacheComponents). */
export async function freshPressingCutoff(): Promise<string> {
  "use cache";
  cacheLife("hours");
  return new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10);
}

/** Uncached read for checkout, so orders are priced from the rows as they are right now. */
export async function getLiveCatalog(): Promise<Catalog | null> {
  const db = serviceClient();
  return db ? readCatalog(db) : null;
}

async function readCatalog(db: NonNullable<ReturnType<typeof publicClient>>): Promise<Catalog> {
  const [products, zones, bundles, batches, settings, banners, categories] = await Promise.all([
    db
      .from("products")
      .select(
        "slug, name, name_te, name_roman, method, use, blurb, uses, note, tint, variants(size, price_paise, mrp_paise, image_path, image_is_concept, stock, active), product_categories(categories(slug))",
      )
      .eq("active", true)
      .order("sort"),
    db.from("zones").select("pincode, area, ring, fee_paise, days, cod_ok").eq("active", true).order("ring"),
    db.from("bundles").select("min_qty, pct").eq("active", true).order("min_qty", { ascending: false }),
    db.from("batches").select("code, pressed_on, litres, products(slug)").order("pressed_on", { ascending: false }).limit(100),
    db.from("settings").select("free_delivery_over_paise, free_delivery_min_ml, cod_limit_paise, guest_checkout").single(),
    db.from("banners").select("message, link").order("id", { ascending: false }).limit(1), // RLS returns live ones only
    db.from("categories").select("slug, name, name_te").eq("active", true).order("sort").order("name"),
  ]);
  for (const r of [products, zones, bundles, batches, settings, banners, categories]) if (r.error) throw r.error;

  const cats = categories.data!.map((c) => ({ slug: c.slug, name: c.name, nameTe: c.name_te ?? "" }));
  const catOrder = cats.map((c) => c.slug); // hidden categories are not in the list, so they drop off products too
  return {
    banners: banners.data ?? [],
    categories: cats,
    products: products.data!.map(
      (p): Product => ({
        slug: p.slug,
        name: p.name,
        nameTe: p.name_te ?? "",
        nameRoman: p.name_roman ?? "",
        method: p.method,
        use: p.use,
        blurb: p.blurb,
        uses: p.uses,
        note: p.note,
        tint: p.tint,
        categories: (p.product_categories as unknown as { categories: { slug: string } | null }[])
          .map((pc) => pc.categories?.slug ?? "")
          .filter((s) => catOrder.includes(s))
          .sort((a, b) => catOrder.indexOf(a) - catOrder.indexOf(b)),
        variants: p.variants
          .filter((v) => v.active)
          .map((v) => ({
            size: v.size,
            pricePaise: v.price_paise,
            mrpPaise: v.mrp_paise,
            image: v.image_path,
            imageIsConcept: v.image_is_concept,
            stock: v.stock,
          }))
          .sort((a, b) => SIZE_ORDER.indexOf(a.size) - SIZE_ORDER.indexOf(b.size)),
      }),
    ),
    zones: zones.data!.map((z) => ({
      pincode: z.pincode,
      area: z.area,
      ring: z.ring,
      feePaise: z.fee_paise,
      days: z.days,
      codOk: z.cod_ok,
    })),
    bundles: bundles.data!.map((b) => ({ minQty: b.min_qty, pct: b.pct })),
    batches: batches.data!.map((b) => ({
      code: b.code,
      slug: (b.products as unknown as { slug: string }).slug,
      pressedOn: b.pressed_on,
      litres: b.litres,
    })),
    settings: {
      freeDeliveryOverPaise: settings.data!.free_delivery_over_paise,
      freeDeliveryMinMl: settings.data!.free_delivery_min_ml,
      codLimitPaise: settings.data!.cod_limit_paise,
      guestCheckout: settings.data!.guest_checkout,
    },
  };
}

export async function getProduct(slug: string, lang: Locale = "en"): Promise<Product | undefined> {
  return (await getCatalog(lang)).products.find((p) => p.slug === slug);
}

/** Latest pressing for an oil, for "Pressed on" labels and the trace page. */
export async function latestBatch(slug: string) {
  return (await getCatalog()).batches.filter((b) => b.slug === slug).sort((a, b) => b.pressedOn.localeCompare(a.pressedOn))[0];
}

/** Coupons are never public. Read live (not cached) with the service role at checkout. */
export async function getCoupon(code: string): Promise<Coupon | null> {
  const db = serviceClient();
  if (!db) return null;
  const { data, error } = await db.from("coupons").select("*").eq("code", code.trim()).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return {
    code: data.code,
    kind: data.kind,
    value: data.value,
    minOrderPaise: data.min_order_paise,
    maxDiscountPaise: data.max_discount_paise,
    sizes: data.sizes,
    description: data.description,
    startsAt: data.starts_at,
    endsAt: data.ends_at,
    maxUses: data.max_uses,
    used: data.used,
    active: data.active,
  };
}
