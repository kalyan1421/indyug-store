import { ActionForm } from "@/components/admin/ActionForm";
import { requireTeam } from "@/lib/admin";
import { saveBanner, saveBundle, saveCoupon } from "../actions";

export const metadata = { title: "Offers" };
export const instant = false; // reads the session per request (see admin/layout.tsx)

const day = (iso: string | null) => (iso ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(iso)) : "");
const rupees = (paise: number | null) => (paise === null ? "" : String(paise / 100));

type Coupon = {
  code: string; kind: "pct" | "flat"; value: number; min_order_paise: number; max_discount_paise: number | null; sizes: string[] | null;
  description: string; starts_at: string | null; ends_at: string | null; max_uses: number | null; used: number; active: boolean; first_order_only: boolean;
};

function CouponFields({ c }: { c?: Coupon }) {
  return (
    <>
      <input name="code" defaultValue={c?.code} placeholder="CODE" required readOnly={!!c} aria-label="Code" style={{ textTransform: "uppercase", width: "9em" }} />
      <select name="kind" defaultValue={c?.kind ?? "pct"} aria-label="Type">
        <option value="pct">% off</option>
        <option value="flat">₹ off</option>
      </select>
      <input name="value" type="number" min="1" step="1" defaultValue={c ? (c.kind === "pct" ? c.value : c.value / 100) : ""} placeholder="10" required aria-label="Value" />
      <label>
        min ₹<input name="min" type="number" min="0" defaultValue={rupees(c?.min_order_paise ?? 0)} aria-label="Minimum order" />
      </label>
      <label>
        cap ₹<input name="cap" type="number" min="0" defaultValue={rupees(c?.max_discount_paise ?? null)} placeholder="none" aria-label="Maximum discount" />
      </label>
      <label>
        from<input name="starts" type="date" defaultValue={day(c?.starts_at ?? null)} />
      </label>
      <label>
        to<input name="ends" type="date" defaultValue={day(c?.ends_at ?? null)} />
      </label>
      <label>
        uses<input name="max_uses" type="number" min="1" defaultValue={c?.max_uses ?? ""} placeholder="∞" aria-label="Maximum uses" />
      </label>
      <label>
        <input type="checkbox" name="tins" defaultChecked={!!c?.sizes} /> 5 L &amp; 15 L only
      </label>
      <label title="One use per mobile number; abandoned or cancelled orders don't count">
        <input type="checkbox" name="first_order" defaultChecked={!!c?.first_order_only} /> first order only
      </label>
      <input name="description" defaultValue={c?.description} placeholder="Shown to shoppers" aria-label="Description" style={{ flex: "1 1 220px" }} />
      <label>
        <input type="checkbox" name="active" defaultChecked={c?.active ?? true} /> active
      </label>
    </>
  );
}

export default async function Offers() {
  const { db } = await requireTeam(["owner"]);
  const [{ data: coupons }, { data: bundles }, { data: banners }] = await Promise.all([
    db.from("coupons").select("*").order("code"),
    db.from("bundles").select("*").order("min_qty"),
    db.from("banners").select("*").order("id", { ascending: false }),
  ]);

  return (
    <>
      <div className="adm-head">
        <div>
          <p className="eyebrow">Offers</p>
          <h1>Coupons, bundles and banners</h1>
          <p className="adm-muted">Coupons apply after bundle savings. Amounts in rupees; dates in India time.</p>
        </div>
      </div>

      <section className="adm-card">
        <h2>Coupons</h2>
        {(coupons as Coupon[] | null)?.map((c) => (
          <div key={c.code}>
            <ActionForm action={saveCoupon} className="adm-inline">
              <CouponFields c={c} />
            </ActionForm>
            <p className="adm-muted" style={{ margin: "4px 0 12px" }}>
              Used {c.used} {c.max_uses ? `of ${c.max_uses}` : "times"}{c.first_order_only ? " · first order only" : ""}
            </p>
          </div>
        ))}
        <h3 style={{ fontSize: 16 }}>New coupon</h3>
        <ActionForm action={saveCoupon} submit="Add coupon" resetOnSuccess className="adm-inline">
          <CouponFields />
        </ActionForm>
      </section>

      <section className="adm-card">
        <h2>Bundles</h2>
        <p className="adm-muted">Buy this many of the same pack, save this much on that line.</p>
        {bundles?.map((b) => (
          <ActionForm key={b.id} action={saveBundle} className="adm-inline">
            <input type="hidden" name="id" value={b.id} />
            <label>
              buy<input name="min_qty" type="number" min="2" defaultValue={b.min_qty} />
            </label>
            <label>
              save %<input name="pct" type="number" min="1" max="50" defaultValue={b.pct} />
            </label>
            <label>
              <input type="checkbox" name="active" defaultChecked={b.active} /> active
            </label>
          </ActionForm>
        ))}
        <ActionForm action={saveBundle} submit="Add bundle" resetOnSuccess className="adm-inline">
          <label>
            buy<input name="min_qty" type="number" min="2" placeholder="4" required />
          </label>
          <label>
            save %<input name="pct" type="number" min="1" max="50" placeholder="12" required />
          </label>
          <label>
            <input type="checkbox" name="active" defaultChecked /> active
          </label>
        </ActionForm>
      </section>

      <section className="adm-card">
        <h2>Banners</h2>
        <p className="adm-muted">One line across the top of the shop. The newest live banner shows.</p>
        {[...(banners ?? []), null].map((b) => (
          <ActionForm key={b?.id ?? "new"} action={saveBanner} submit={b ? "Save" : "Add banner"} className="adm-inline">
            {b && <input type="hidden" name="id" value={b.id} />}
            <input name="message" defaultValue={b?.message} placeholder="Karthika offer: 5% off 5 L tins with TIN5" required style={{ flex: "1 1 320px" }} aria-label="Message" />
            <input name="link" defaultValue={b?.link ?? ""} placeholder="/shop" aria-label="Link" style={{ width: "10em" }} />
            <label>
              from<input name="starts" type="date" defaultValue={day(b?.starts_at ?? null)} />
            </label>
            <label>
              to<input name="ends" type="date" defaultValue={day(b?.ends_at ?? null)} />
            </label>
            <label>
              <input type="checkbox" name="active" defaultChecked={b?.active ?? true} /> live
            </label>
          </ActionForm>
        ))}
      </section>
    </>
  );
}
