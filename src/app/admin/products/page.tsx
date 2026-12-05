import Image from "next/image";
import { ActionForm } from "@/components/admin/ActionForm";
import { requireTeam } from "@/lib/admin";
import { PACK_SIZES, SIZE_ORDER } from "@/lib/sizes";
import type { OilUse, PackSize } from "@/lib/types";
import { addProduct, addVariant, saveProduct, saveVariant, uploadVariantPhoto } from "../actions";

export const metadata = { title: "Products & stock" };
export const instant = false; // reads the session per request (see admin/layout.tsx)

type V = { id: number; size: PackSize; price_paise: number; mrp_paise: number; stock: number | null; image_path: string | null; image_is_concept: boolean; active: boolean };
type P = {
  slug: string;
  name: string;
  name_te: string | null;
  method: string;
  use: OilUse;
  blurb: string;
  uses: string[];
  note: string | null;
  tint: string;
  active: boolean;
  variants: V[];
  product_categories: { category_id: number }[];
};
type Cat = { id: number; name: string; active: boolean };

// How an oil is used: drives facts such as "Can I fry with it?". Categories (below) are the shop filters.
const USE_LABEL: Record<OilUse, string> = {
  cooking: "Oil: cooking",
  both: "Oil: cooking and hair/skin",
  specialty: "Oil: specialty",
  care: "Oil: hair and skin only (not for cooking)",
  other: "Other product (not an oil): ghee, podi, jaggery, soap…",
};

function UseSelect({ value }: { value?: OilUse }) {
  return (
    <label>
      Kind of product
      <select name="use" defaultValue={value ?? "cooking"}>
        {(Object.keys(USE_LABEL) as OilUse[]).map((u) => (
          <option key={u} value={u}>
            {USE_LABEL[u]}
          </option>
        ))}
      </select>
    </label>
  );
}

function CategoryChecks({ cats, checked }: { cats: Cat[]; checked: number[] }) {
  if (!cats.length) return null;
  return (
    <fieldset className="adm-row" style={{ gap: 12, flexWrap: "wrap", border: 0, padding: 0, margin: 0 }}>
      <legend style={{ fontWeight: 600 }}>Categories</legend>
      {cats.map((c) => (
        <label key={c.id} style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <input type="checkbox" name="cat" value={c.id} defaultChecked={checked.includes(c.id)} /> {c.name}
          {!c.active && <span className="adm-muted">(hidden)</span>}
        </label>
      ))}
    </fieldset>
  );
}

const UNIT_GROUPS = [["L", "Oils (ml / L)"], ["kg", "By weight (g / kg)"], ["pc", "By piece"]] as const;

function PackFields({ sizes }: { sizes: PackSize[] }) {
  return (
    <>
      <select name="size" required aria-label="Pack size" defaultValue={sizes.includes("1l") ? "1l" : sizes[0]}>
        {UNIT_GROUPS.map(([unit, label]) => {
          const list = sizes.filter((s) => PACK_SIZES[s].unit === unit);
          return list.length ? (
            <optgroup key={unit} label={label}>
              {list.map((s) => (
                <option key={s} value={s}>
                  {PACK_SIZES[s].label}
                </option>
              ))}
            </optgroup>
          ) : null;
        })}
      </select>
      <input name="price" type="number" min="1" step="1" placeholder="price ₹" aria-label="Price in rupees" required />
      <input name="mrp" type="number" min="1" step="1" placeholder="MRP ₹ (optional)" aria-label="MRP in rupees" />
    </>
  );
}

const ORDER: PackSize[] = SIZE_ORDER.filter((s) => s !== "200ml"); // no 200 ml pack (4 Dec 2026)
const rupees = (paise: number) => String(paise / 100);

export default async function Products() {
  const { db, role } = await requireTeam();
  const owner = role === "owner";
  const [{ data }, { data: catRows }] = await Promise.all([
    db
      .from("products")
      .select(
        "slug, name, name_te, method, use, blurb, uses, note, tint, active, variants(id, size, price_paise, mrp_paise, stock, image_path, image_is_concept, active), product_categories(category_id)",
      )
      .order("sort"),
    db.from("categories").select("id, name, active").order("sort").order("name"),
  ]);
  const products = (data ?? []) as P[];
  const cats = (catRows ?? []) as Cat[];

  return (
    <>
      <div className="adm-head">
        <div>
          <p className="eyebrow">Products &amp; stock</p>
          <h1>Prices, stock and photos</h1>
          <p className="adm-muted">
            Leave stock empty to stop tracking a pack. At 0 the shop shows &ldquo;Sold out&rdquo;. {owner ? "" : "Only the owner can change prices and photos."}
          </p>
        </div>
      </div>
      {owner && (
        <details className="adm-card">
          <summary style={{ cursor: "pointer", fontWeight: 600 }}>+ Add a product</summary>
          <ActionForm action={addProduct} submit="Add product" resetOnSuccess className="adm-form">
            <div className="adm-grid">
              <label>
                Name (English)
                <input name="name" required maxLength={60} placeholder="e.g. Cold Pressed Ghee" />
              </label>
              <label>
                Telugu name
                <input name="name_te" maxLength={60} lang="te" />
              </label>
              <label>
                Method (oils only)
                <input name="method" maxLength={60} defaultValue="Cold pressed" placeholder="Empty for non-oil products" />
              </label>
              <UseSelect />
              <label>
                Label colour
                <input name="tint" type="color" defaultValue="#c48b4a" />
              </label>
            </div>
            <label>
              Description (no health claims)
              <textarea name="blurb" maxLength={400} />
            </label>
            <CategoryChecks cats={cats} checked={[]} />
            <div className="adm-inline" style={{ gap: 8 }}>
              <b>First pack</b>
              <PackFields sizes={ORDER} />
            </div>
            <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input type="checkbox" name="active" defaultChecked /> Show on shop now
            </label>
            <p className="adm-muted" style={{ margin: 0 }}>
              For a new kind of product, add its category first (Admin → Categories), then tick it here. The web address comes from the name
              (/oils/cold-pressed-ghee). Add a photo and more pack sizes after saving; until then the shop shows a plain placeholder.
            </p>
          </ActionForm>
        </details>
      )}
      {products.map((p) => (
        <section key={p.slug} className="adm-card" style={{ borderLeft: `5px solid ${p.tint}` }}>
          <div className="adm-row" style={{ justifyContent: "space-between" }}>
            <h2>
              {p.name} <span className="adm-muted" lang="te">{p.name_te}</span>
            </h2>
            {!p.active && <span className="adm-msg err">Hidden from shop</span>}
          </div>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Pack</th>
                  <th>Photo</th>
                  <th>{owner ? "Price ₹ · MRP ₹ · stock · on sale" : "Stock"}</th>
                </tr>
              </thead>
              <tbody>
                {[...p.variants]
                  .sort((a, b) => ORDER.indexOf(a.size) - ORDER.indexOf(b.size))
                  .map((v) => (
                    <tr key={v.id}>
                      <td>
                        <b>{PACK_SIZES[v.size].label}</b>
                        {v.stock === 0 && <div className="adm-msg err">Sold out</div>}
                      </td>
                      <td>
                        {v.image_path && <Image className="adm-thumb" src={v.image_path.replace(/\.webp$/, v.image_path.startsWith("/") ? "-sm.webp" : ".webp")} alt="" width={44} height={56} />}
                        {v.image_is_concept && <div className="adm-muted">concept</div>}
                        {owner && (
                          <details>
                            <summary className="adm-muted" style={{ cursor: "pointer" }}>
                              Change photo
                            </summary>
                            <ActionForm action={uploadVariantPhoto} submit="Upload" className="adm-inline">
                              <input type="hidden" name="id" value={v.id} />
                              <input type="file" name="photo" accept="image/webp,image/jpeg,image/png" required />
                              <label>
                                <input type="checkbox" name="concept" /> AI concept
                              </label>
                            </ActionForm>
                          </details>
                        )}
                      </td>
                      <td>
                        <ActionForm action={saveVariant} className="adm-inline">
                          <input type="hidden" name="id" value={v.id} />
                          {owner && (
                            <>
                              <input name="price" type="number" min="1" step="1" defaultValue={rupees(v.price_paise)} aria-label={`${p.name} ${v.size} price`} required />
                              <input name="mrp" type="number" min="1" step="1" defaultValue={rupees(v.mrp_paise)} aria-label={`${p.name} ${v.size} MRP`} required />
                            </>
                          )}
                          <input type="hidden" name="stock_was" value={v.stock ?? ""} />
                          <input name="stock" type="number" min="0" step="1" defaultValue={v.stock ?? ""} placeholder="not tracked" aria-label={`${p.name} ${v.size} stock`} />
                          {owner && (
                            <label>
                              <input type="checkbox" name="active" defaultChecked={v.active} /> on sale
                            </label>
                          )}
                        </ActionForm>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          {owner && p.variants.length < ORDER.length && (
            <details>
              <summary style={{ cursor: "pointer", fontWeight: 600 }}>+ Add a pack size</summary>
              <ActionForm action={addVariant} submit="Add pack" resetOnSuccess className="adm-inline">
                <input type="hidden" name="slug" value={p.slug} />
                <PackFields sizes={ORDER.filter((s) => !p.variants.some((v) => v.size === s))} />
              </ActionForm>
            </details>
          )}
          {owner && (
            <details>
              <summary style={{ cursor: "pointer", fontWeight: 600 }}>Edit name, description, categories and uses</summary>
              <ActionForm action={saveProduct} className="adm-form">
                <input type="hidden" name="slug" value={p.slug} />
                <div className="adm-grid">
                  <label>
                    Name
                    <input name="name" defaultValue={p.name} required />
                  </label>
                  <label>
                    Telugu name
                    <input name="name_te" defaultValue={p.name_te ?? ""} lang="te" />
                  </label>
                  <label>
                    Method (oils only)
                    <input name="method" defaultValue={p.method} />
                  </label>
                  <UseSelect value={p.use} />
                  <label>
                    Label colour
                    <input name="tint" type="color" defaultValue={p.tint} />
                  </label>
                </div>
                <CategoryChecks cats={cats} checked={p.product_categories.map((c) => c.category_id)} />
                <label>
                  Description (no health claims)
                  <textarea name="blurb" defaultValue={p.blurb} maxLength={400} />
                </label>
                <label>
                  Uses, one per line
                  <textarea name="uses" defaultValue={p.uses.join("\n")} />
                </label>
                <label>
                  Note
                  <input name="note" defaultValue={p.note ?? ""} />
                </label>
                <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <input type="checkbox" name="active" defaultChecked={p.active} /> Show on shop
                </label>
              </ActionForm>
            </details>
          )}
        </section>
      ))}
    </>
  );
}
