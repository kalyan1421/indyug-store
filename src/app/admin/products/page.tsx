import Image from "next/image";
import { ActionForm } from "@/components/admin/ActionForm";
import { requireTeam } from "@/lib/admin";
import { PACK_SIZES } from "@/lib/sizes";
import type { PackSize } from "@/lib/types";
import { saveProduct, saveVariant, uploadVariantPhoto } from "../actions";

export const metadata = { title: "Products & stock" };
export const instant = false; // reads the session per request (see admin/layout.tsx)

type V = { id: number; size: PackSize; price_paise: number; mrp_paise: number; stock: number | null; image_path: string | null; image_is_concept: boolean; active: boolean };
type P = { slug: string; name: string; name_te: string | null; method: string; blurb: string; uses: string[]; note: string | null; tint: string; active: boolean; variants: V[] };

const ORDER: PackSize[] = ["50ml", "200ml", "500ml", "1l", "5l", "15l"];
const rupees = (paise: number) => String(paise / 100);

export default async function Products() {
  const { db, role } = await requireTeam();
  const owner = role === "owner";
  const { data } = await db
    .from("products")
    .select("slug, name, name_te, method, blurb, uses, note, tint, active, variants(id, size, price_paise, mrp_paise, stock, image_path, image_is_concept, active)")
    .order("sort");
  const products = (data ?? []) as P[];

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
          {owner && (
            <details>
              <summary style={{ cursor: "pointer", fontWeight: 600 }}>Edit name, description and uses</summary>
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
                    Method
                    <input name="method" defaultValue={p.method} required />
                  </label>
                </div>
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
