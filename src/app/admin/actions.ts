"use server";

// Admin writes. Every action re-checks the role, then writes as the signed-in team member so
// row-level security and the database's checked functions have the final say.

import { revalidatePath, updateTag } from "next/cache";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { dbMessage, fail, ok, requireTeam, type FormState } from "@/lib/admin";
import { BLOG_TAG } from "@/lib/blog";
import { isSitePath } from "@/lib/format";
import { CATALOG_TAG } from "@/lib/catalog";
import { sendOrderEmails, sendStatusEmail } from "@/lib/email.server";
import { pendingDeps } from "@/lib/orders.server";
import { switchToCod } from "@/lib/pending-order";
import { REVIEWS_TAG } from "@/lib/reviews";
import { SIZE_ORDER } from "@/lib/sizes";

const str = (f: FormData, k: string, max = 300) => String(f.get(k) ?? "").trim().slice(0, max);
const rupeesToPaise = (v: string) => {
  const n = Number(v.replace(/[₹,\s]/g, ""));
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : NaN;
};
const intOrNull = (v: string) => (v === "" ? null : Number.isInteger(Number(v)) && Number(v) >= 0 ? Number(v) : NaN);
/** "Cold Pressed Ghee!" → "cold-pressed-ghee" (URL part for products and categories). */
const slugify = (v: string) =>
  v
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/[\s-]+/g, "-")
    .slice(0, 50)
    .replace(/-$/, "");
// Packs the admin can add: oils in ml/L, other products in g/kg or pieces. No 200 ml (4 Dec 2026); old rows may still hold it.
const SIZES = SIZE_ORDER.filter((s) => s !== "200ml") as string[];
const USES = ["cooking", "both", "specialty", "care", "other"];
const HEX = /^#[0-9a-f]{6}$/i;

/** Catalogue data changed: store pages refresh on the next visit. */
function catalogChanged(...paths: string[]) {
  updateTag(CATALOG_TAG);
  paths.forEach((p) => revalidatePath(p));
}

// ---------------------------------------------------------------- orders

export async function setOrderStatus(_p: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireTeam();
  const id = str(f, "id", 40);
  const status = str(f, "status", 30);
  const { error } = await db.rpc("admin_set_status", { p_order: id, p_status: status, p_note: str(f, "note", 500) || null });
  if (error) return fail(dbMessage(error));
  if (status === "cancelled" || status === "returned") updateTag(CATALOG_TAG); // stock went back
  after(() => sendStatusEmail(id, status)); // out for delivery / delivered → customer email
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${id}`);
  return ok("Updated.");
}

/** An online order the customer didn't finish paying for: collect at the door instead. Takes stock and sends the usual emails. */
export async function switchOrderToCod(_p: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireTeam();
  const id = str(f, "id", 40);
  const note = str(f, "note", 400);
  const deps = pendingDeps({
    // As the signed-in team member, so the history shows who did it.
    async switchToCod(orderId) {
      const { error } = await db.rpc("admin_switch_to_cod", { p_order: orderId, p_note: `switched to cash on delivery${note ? `: ${note}` : ""}` });
      if (error) throw error;
    },
  });
  try {
    const r = await switchToCod(id, deps, { team: true });
    if (!r.ok) return fail(r.message.replace("Please place a new order.", "Ask the customer to order again."));
    updateTag(CATALOG_TAG); // stock moved
    revalidatePath("/admin/orders");
    revalidatePath(`/admin/orders/${id}`);
    if (r.state === "paid") return ok("Razorpay says this order has just been paid online, so it stays a paid order.");
    after(() => sendOrderEmails(id));
    return ok("Switched to cash on delivery.");
  } catch (e) {
    console.error("switch to COD failed", e);
    return fail("Couldn't switch the order. Please try again.");
  }
}

export async function assignOrder(_p: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireTeam();
  const id = str(f, "id", 40);
  const who = str(f, "user", 40) || null;
  const { error } = await db.rpc("admin_assign_order", { p_order: id, p_user: who });
  if (error) return fail(dbMessage(error));
  revalidatePath(`/admin/orders/${id}`);
  return ok(who ? "Assigned." : "Unassigned.");
}

export async function deliveryStatus(_p: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireTeam(["owner", "staff", "delivery"]);
  const id = str(f, "id", 40);
  const status = str(f, "status", 30);
  const { error } = await db.rpc("delivery_set_status", { p_order: id, p_status: status });
  if (error) return fail(dbMessage(error, "Couldn't update. Is the order packed?"));
  after(() => sendStatusEmail(id, status));
  revalidatePath("/admin/deliveries");
  return ok("Done.");
}

// ---------------------------------------------------------------- products, stock, photos

export async function saveVariant(_p: FormState, f: FormData): Promise<FormState> {
  const { db, role } = await requireTeam();
  const id = Number(str(f, "id", 20));
  const stock = intOrNull(str(f, "stock", 10));
  const stockWas = intOrNull(str(f, "stock_was", 10)); // what the page showed; orders may have moved it since
  if (Number.isNaN(stock)) return fail("Stock must be a whole number, or empty for not tracked.");
  // Only write stock when it was edited, so saving a price never puts back units sold while the page was open.
  const stockEdited = stock !== stockWas;
  const patch: Record<string, unknown> = stockEdited ? { stock } : {};
  if (role === "owner") {
    const price = rupeesToPaise(str(f, "price", 12));
    const mrp = rupeesToPaise(str(f, "mrp", 12));
    if (!price || Number.isNaN(price) || Number.isNaN(mrp)) return fail("Enter price and MRP in rupees.");
    if (mrp < price) return fail("MRP can't be lower than the price.");
    patch.price_paise = price;
    patch.mrp_paise = mrp;
    patch.active = f.get("active") === "on";
  }
  if (!Object.keys(patch).length) return ok("Nothing changed.");
  let q = db.from("variants").update(patch).eq("id", id);
  if (stockEdited) q = stockWas === null ? q.is("stock", null) : q.eq("stock", stockWas); // only if nobody else moved it
  const { data: saved, error } = await q.select("id");
  if (error) return fail(dbMessage(error));
  if (!saved?.length) return fail("Stock changed while you were editing (an order came in). Reload the page and try again.");
  catalogChanged("/admin/products");
  return ok("Saved. Shop updated.");
}

const IMAGE_TYPES: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" };

export async function uploadVariantPhoto(_p: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireTeam(["owner"]);
  const id = Number(str(f, "id", 20));
  const file = f.get("photo");
  if (!(file instanceof File) || !file.size) return fail("Choose a photo.");
  const ext = IMAGE_TYPES[file.type];
  if (!ext) return fail("Use a WebP, JPG or PNG photo.");
  if (file.size > 4 * 1024 * 1024) return fail("Photo must be under 4 MB.");
  const { data: v } = await db.from("variants").select("size, products(slug)").eq("id", id).single();
  if (!v) return fail("Pack not found.");
  const slug = (v.products as unknown as { slug: string }).slug;
  const path = `${slug}/${v.size}-${Date.now()}.${ext}`;
  const up = await db.storage.from("product-images").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (up.error) return fail("Upload failed. Please try again.");
  const url = db.storage.from("product-images").getPublicUrl(path).data.publicUrl;
  const { error } = await db.from("variants").update({ image_path: url, image_is_concept: f.get("concept") === "on" }).eq("id", id);
  if (error) return fail(dbMessage(error));
  catalogChanged("/admin/products");
  return ok("Photo updated.");
}

export async function saveProduct(_p: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireTeam(["owner"]);
  const uses = str(f, "uses", 600)
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 8);
  const patch = {
    name: str(f, "name", 60),
    name_te: str(f, "name_te", 60) || null,
    method: str(f, "method", 60),
    blurb: str(f, "blurb", 400),
    note: str(f, "note", 300) || null,
    uses,
    use: str(f, "use", 20),
    tint: str(f, "tint", 7),
    active: f.get("active") === "on",
  };
  if (!USES.includes(patch.use)) return fail("Choose what kind of product it is.");
  if (!patch.name || (!patch.method && patch.use !== "other")) return fail("Name and method are needed (method can be empty for non-oil products).");
  if (!HEX.test(patch.tint)) return fail("Pick a label colour.");
  const { data: product, error } = await db.from("products").update(patch).eq("slug", str(f, "slug", 60)).select("id").single();
  if (error) return fail(dbMessage(error));
  const cats = await setProductCategories(db, product.id, f);
  if (cats) return fail(cats);
  catalogChanged("/admin/products");
  return ok("Saved. Shop updated.");
}

type Db = Awaited<ReturnType<typeof requireTeam>>["db"];

/** Replace a product's categories with the ticked boxes (name="cat", value = category id). */
async function setProductCategories(db: Db, productId: number, f: FormData): Promise<string | null> {
  const ids = f.getAll("cat").map(Number).filter((n) => Number.isInteger(n) && n > 0);
  const del = await db.from("product_categories").delete().eq("product_id", productId);
  if (del.error) return dbMessage(del.error);
  if (!ids.length) return null;
  const ins = await db.from("product_categories").insert(ids.map((category_id) => ({ product_id: productId, category_id })));
  return ins.error ? dbMessage(ins.error) : null;
}

/** A new product (an oil, or anything else in its own category) with its first pack. It shows on the shop straight away unless "show on shop" is unticked. */
export async function addProduct(_p: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireTeam(["owner"]);
  const name = str(f, "name", 60);
  const slug = slugify(str(f, "slug", 60) || name);
  const use = str(f, "use", 20);
  const tint = str(f, "tint", 7);
  const size = str(f, "size", 10);
  const price = rupeesToPaise(str(f, "price", 12));
  const mrp = rupeesToPaise(str(f, "mrp", 12) || str(f, "price", 12));
  if (!name || !slug) return fail("Give the product an English name.");
  if (!USES.includes(use)) return fail("Choose what kind of product it is.");
  if (!str(f, "method", 60) && use !== "other") return fail("Say how it is pressed, e.g. Cold pressed.");
  if (!HEX.test(tint)) return fail("Pick a label colour.");
  if (!SIZES.includes(size)) return fail("Choose the first pack size.");
  if (!price || Number.isNaN(price) || Number.isNaN(mrp)) return fail("Enter the price (and MRP) in rupees.");
  if (mrp < price) return fail("MRP can't be lower than the price.");

  const { data: last } = await db.from("products").select("sort").order("sort", { ascending: false }).limit(1).maybeSingle();
  const { data: product, error } = await db
    .from("products")
    .insert({
      slug,
      name,
      name_te: str(f, "name_te", 60) || null,
      method: str(f, "method", 60),
      use,
      tint,
      blurb: str(f, "blurb", 400),
      uses: [],
      sort: (last?.sort ?? 0) + 1,
      active: f.get("active") === "on",
    })
    .select("id")
    .single();
  if (error) return fail(/duplicate key/.test(error.message) ? `A product at /oils/${slug} already exists. Change the name.` : dbMessage(error));
  const v = await db.from("variants").insert({ product_id: product.id, size, price_paise: price, mrp_paise: mrp });
  if (v.error) return fail(dbMessage(v.error));
  const cats = await setProductCategories(db, product.id, f);
  if (cats) return fail(cats);
  catalogChanged("/admin/products");
  return ok(`Added. It's at /oils/${slug}. Add a photo and more pack sizes below.`);
}

/** Another pack size for an existing oil. */
export async function addVariant(_p: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireTeam(["owner"]);
  const slug = str(f, "slug", 60);
  const size = str(f, "size", 10);
  const price = rupeesToPaise(str(f, "price", 12));
  const mrp = rupeesToPaise(str(f, "mrp", 12) || str(f, "price", 12));
  if (!SIZES.includes(size)) return fail("Choose a pack size.");
  if (!price || Number.isNaN(price) || Number.isNaN(mrp)) return fail("Enter the price (and MRP) in rupees.");
  if (mrp < price) return fail("MRP can't be lower than the price.");
  const { data: product } = await db.from("products").select("id").eq("slug", slug).single();
  if (!product) return fail("Product not found.");
  const { error } = await db.from("variants").insert({ product_id: product.id, size, price_paise: price, mrp_paise: mrp });
  if (error) return fail(/duplicate key/.test(error.message) ? "That pack size already exists for this oil." : dbMessage(error));
  catalogChanged("/admin/products");
  return ok("Pack added. Shop updated.");
}

// ---------------------------------------------------------------- categories

export async function saveCategory(_p: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireTeam(["owner"]);
  const id = Number(str(f, "id", 20)) || null;
  const name = str(f, "name", 40);
  const sort = Number(str(f, "sort", 4) || "0");
  if (!name) return fail("Give the category a name.");
  if (!Number.isInteger(sort)) return fail("Order must be a whole number.");
  const row = { name, name_te: str(f, "name_te", 40) || null, sort, active: id ? f.get("active") === "on" : true };
  const slug = slugify(name);
  if (!id && !slug) return fail("Use an English name (it becomes the filter's web address).");
  const { error } = id ? await db.from("categories").update(row).eq("id", id) : await db.from("categories").insert({ ...row, slug });
  if (error) return fail(/duplicate key/.test(error.message) ? "A category with that name already exists." : dbMessage(error));
  catalogChanged("/admin/categories", "/admin/products");
  return ok(id ? "Saved. Shop updated." : "Added. Tick it on products in Products & stock.");
}

// ---------------------------------------------------------------- batches

export async function addBatch(_p: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireTeam();
  const code = str(f, "code", 20).toUpperCase();
  const pressedOn = str(f, "pressed_on", 10);
  const litres = str(f, "litres", 10);
  if (!/^[A-Z0-9-]{3,20}$/.test(code)) return fail("Batch code: letters, numbers and dashes, like GN-2610-A.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(pressedOn)) return fail("Pick the pressing date.");
  const { data: p } = await db.from("products").select("id").eq("slug", str(f, "slug", 60)).single();
  if (!p) return fail("Pick the oil.");
  const { error } = await db.from("batches").insert({ code, product_id: p.id, pressed_on: pressedOn, litres: litres ? Number(litres) : null, note: str(f, "note", 200) || null });
  if (error) return fail(dbMessage(error));
  catalogChanged("/admin/batches");
  return ok(`Batch ${code} added. Pressing dates on the shop updated.`);
}

export async function deleteBatch(_p: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireTeam(["owner"]);
  const { error } = await db.from("batches").delete().eq("code", str(f, "code", 20));
  if (error) return fail(dbMessage(error));
  catalogChanged("/admin/batches");
  return ok("Deleted.");
}

// ---------------------------------------------------------------- reviews

export async function moderateReview(_p: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireTeam();
  const status = str(f, "status", 10);
  if (!["approved", "rejected", "pending"].includes(status)) return fail("Unknown choice.");
  const { error } = await db.from("reviews").update({ status }).eq("id", Number(str(f, "id", 20)));
  if (error) return fail(dbMessage(error));
  updateTag(REVIEWS_TAG);
  revalidatePath("/admin/reviews");
  return ok(status === "approved" ? "Published." : status === "rejected" ? "Hidden." : "Moved back to pending.");
}

// ---------------------------------------------------------------- offers

export async function saveCoupon(_p: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireTeam(["owner"]);
  const code = str(f, "code", 20).toUpperCase();
  const kind = str(f, "kind", 4);
  const value = Number(str(f, "value", 10));
  if (!/^[A-Z0-9]{3,20}$/.test(code)) return fail("Code: 3–20 letters or numbers.");
  if (kind === "pct" ? !(value > 0 && value <= 50) : !(value > 0)) return fail(kind === "pct" ? "Percent between 1 and 50." : "Enter the rupees off.");
  const row = {
    code,
    kind,
    value: kind === "pct" ? Math.round(value) : Math.round(value * 100),
    min_order_paise: rupeesToPaise(str(f, "min", 10) || "0"),
    max_discount_paise: str(f, "cap", 10) ? rupeesToPaise(str(f, "cap", 10)) : null,
    sizes: f.get("tins") === "on" ? ["5l", "15l"] : null,
    description: str(f, "description", 120),
    starts_at: str(f, "starts", 10) ? `${str(f, "starts", 10)}T00:00:00+05:30` : null,
    ends_at: str(f, "ends", 10) ? `${str(f, "ends", 10)}T23:59:59+05:30` : null,
    max_uses: str(f, "max_uses", 8) ? Number(str(f, "max_uses", 8)) : null,
    first_order_only: f.get("first_order") === "on",
    active: f.get("active") === "on",
  };
  if (Number.isNaN(row.min_order_paise) || Number.isNaN(row.max_discount_paise as number)) return fail("Amounts must be in rupees.");
  const { error } = await db.from("coupons").upsert(row, { onConflict: "code" });
  if (error) return fail(dbMessage(error));
  revalidatePath("/admin/offers");
  return ok(`Coupon ${code} saved.`);
}

export async function saveBundle(_p: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireTeam(["owner"]);
  const id = str(f, "id", 20);
  const minQty = Number(str(f, "min_qty", 3));
  const pct = Number(str(f, "pct", 3));
  if (!(Number.isInteger(minQty) && minQty >= 2) || !(Number.isInteger(pct) && pct >= 1 && pct <= 50)) return fail("Buy at least 2, save 1–50%.");
  const row = { min_qty: minQty, pct, active: f.get("active") === "on" };
  const { error } = id ? await db.from("bundles").update(row).eq("id", Number(id)) : await db.from("bundles").insert(row);
  if (error) return fail(dbMessage(error));
  catalogChanged("/admin/offers");
  return ok("Bundle saved. Shop updated.");
}

export async function saveBanner(_p: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireTeam();
  const id = str(f, "id", 20);
  const message = str(f, "message", 140);
  const link = str(f, "link", 200);
  if (message.length < 4) return fail("Write the banner message.");
  if (link && !isSitePath(link) && !/^https:\/\/[^/\\]/.test(link)) return fail("Link must start with / or https://");
  const row = {
    message,
    link: link || null,
    starts_at: str(f, "starts", 10) ? `${str(f, "starts", 10)}T00:00:00+05:30` : null,
    ends_at: str(f, "ends", 10) ? `${str(f, "ends", 10)}T23:59:59+05:30` : null,
    active: f.get("active") === "on",
  };
  const { error } = id ? await db.from("banners").update(row).eq("id", Number(id)) : await db.from("banners").insert(row);
  if (error) return fail(dbMessage(error));
  catalogChanged("/admin/offers");
  return ok("Banner saved. Shop updated.");
}

// ---------------------------------------------------------------- delivery areas

export async function saveZone(_p: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireTeam(["owner"]);
  const pincode = str(f, "pincode", 6);
  if (!/^\d{6}$/.test(pincode)) return fail("Pincode must be 6 digits.");
  const fee = rupeesToPaise(str(f, "fee", 6) || "0");
  if (Number.isNaN(fee)) return fail("Fee in rupees.");
  const row = {
    pincode,
    area: str(f, "area", 80),
    ring: Number(str(f, "ring", 1)) || 1,
    fee_paise: fee,
    days: str(f, "days", 40) || "Daily",
    cod_ok: f.get("cod_ok") === "on",
    active: f.get("active") === "on",
  };
  if (!row.area) return fail("Add the area name.");
  const { error } = await db.from("zones").upsert(row, { onConflict: "pincode" });
  if (error) return fail(dbMessage(error));
  catalogChanged("/admin/zones");
  return ok(`${pincode} saved. Shop updated.`);
}

// ---------------------------------------------------------------- leads, settings, team

export async function markLead(_p: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireTeam();
  const { error } = await db.from("leads").update({ handled: f.get("handled") === "true" }).eq("id", Number(str(f, "id", 20)));
  if (error) return fail(dbMessage(error));
  revalidatePath("/admin/leads");
  return ok("Updated.");
}

export async function saveSettings(_p: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireTeam(["owner"]);
  const free = rupeesToPaise(str(f, "free_over", 8));
  const cod = rupeesToPaise(str(f, "cod_limit", 8));
  const litres = Number(str(f, "free_litres", 6));
  // free = 0 turns the order-value rule off: free delivery then comes only from the litres below.
  if (!cod || Number.isNaN(free) || Number.isNaN(cod)) return fail("Enter both amounts in rupees (0 is fine for free delivery).");
  if (!(litres > 0) || litres > 100) return fail("Enter the free-delivery volume in litres, e.g. 5.");
  const { error } = await db
    .from("settings")
    .update({ free_delivery_over_paise: free, free_delivery_min_ml: Math.round(litres * 1000), cod_limit_paise: cod, guest_checkout: f.get("guest_checkout") === "on" })
    .eq("id", true);
  if (error) return fail(dbMessage(error));
  catalogChanged("/admin/team");
  return ok("Saved. Shop updated.");
}

export async function setRole(_p: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireTeam(["owner"]);
  const who = str(f, "who", 120);
  const role = str(f, "role", 10);
  if (!who) return fail("Enter their mobile number or email.");
  if (!["owner", "staff", "delivery", "customer"].includes(role)) return fail("Pick a role.");
  const { data, error } = await db.rpc("admin_set_role", { p_who: who, p_role: role });
  if (error) return fail(dbMessage(error));
  revalidatePath("/admin/team");
  const p = (data as { name: string | null; phone: string | null; email: string | null }[])[0];
  return ok(`${p?.name || p?.phone || p?.email || "They"} ${role === "customer" ? "removed from the team" : `is now ${role}`}.`);
}

/** Refresh every store page now (e.g. after editing in the Supabase dashboard). */
export async function publishNow(_p: FormState, _f: FormData): Promise<FormState> {
  await requireTeam();
  updateTag(CATALOG_TAG);
  updateTag(REVIEWS_TAG);
  return ok("Shop pages will show the latest data on the next visit.");
}

// ---------------------------------------------------------------- blog

/** "2026-11-03T10:00" from a datetime-local field, read as India time. */
const istToIso = (v: string) => (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v) ? new Date(`${v}:00+05:30`).toISOString() : null);

function blogChanged(id?: number) {
  updateTag(BLOG_TAG);
  revalidatePath("/admin/blog");
  if (id) revalidatePath(`/admin/blog/${id}`);
}

/** New draft from a title, then on to its edit page. */
export async function createPost(_p: FormState, f: FormData): Promise<FormState> {
  const { db, user } = await requireTeam(["owner", "staff"]);
  const title = str(f, "title", 120);
  const slug = slugify(title);
  if (title.length < 3 || !slug) return fail("Give the post an English title (it becomes the web address).");
  const { data, error } = await db.from("posts").insert({ title, slug, author_id: user.id }).select("id").single();
  if (error) return fail(/duplicate key/.test(error.message) ? `There's already a post at /blog/${slug}. Change the title.` : dbMessage(error));
  blogChanged();
  redirect(`/admin/blog/${data.id}`);
}

export async function savePost(_p: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireTeam(["owner", "staff"]);
  const id = Number(str(f, "id", 20));
  const status = str(f, "status", 10) === "published" ? "published" : "draft";
  const slug = slugify(str(f, "slug", 80));
  const when = istToIso(str(f, "published_at", 16));
  const row = {
    title: str(f, "title", 120),
    title_te: str(f, "title_te", 120) || null,
    slug,
    summary: str(f, "summary", 300),
    summary_te: str(f, "summary_te", 300) || null,
    body: str(f, "body", 40000),
    body_te: str(f, "body_te", 40000) || null,
    status,
    published_at: status === "published" ? (when ?? new Date().toISOString()) : when,
  };
  if (row.title.length < 3) return fail("The title is too short.");
  if (!slug) return fail("The web address can only use English letters, numbers and dashes.");
  if (status === "published" && (!row.summary || row.body.length < 50)) return fail("Add a summary and the article text before publishing.");
  const { error } = await db.from("posts").update(row).eq("id", id);
  if (error) return fail(/duplicate key/.test(error.message) ? "Another post already uses that web address." : dbMessage(error));
  blogChanged(id);
  const live = status === "published" && new Date(row.published_at!) <= new Date();
  return ok(status === "draft" ? "Draft saved." : live ? `Published at /blog/${slug}.` : "Saved. It goes live at the date and time set.");
}

export async function uploadPostCover(_p: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireTeam(["owner", "staff"]);
  const id = Number(str(f, "id", 20));
  const file = f.get("cover");
  if (!(file instanceof File) || !file.size) return fail("Choose a photo.");
  const ext = IMAGE_TYPES[file.type];
  if (!ext) return fail("Use a WebP, JPG or PNG photo.");
  if (file.size > 4 * 1024 * 1024) return fail("Photo must be under 4 MB.");
  const path = `blog/${id}-${Date.now()}.${ext}`;
  const up = await db.storage.from("product-images").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (up.error) return fail("Upload failed. Please try again.");
  const url = db.storage.from("product-images").getPublicUrl(path).data.publicUrl;
  const { error } = await db.from("posts").update({ cover_url: url }).eq("id", id);
  if (error) return fail(dbMessage(error));
  blogChanged(id);
  return ok("Cover updated.");
}

export async function deletePost(_p: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireTeam(["owner"]);
  const id = Number(str(f, "id", 20));
  const { error } = await db.from("posts").delete().eq("id", id);
  if (error) return fail(dbMessage(error));
  blogChanged();
  redirect("/admin/blog");
}
