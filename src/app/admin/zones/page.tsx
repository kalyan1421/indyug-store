import { ActionForm } from "@/components/admin/ActionForm";
import { requireTeam } from "@/lib/admin";
import { saveZone } from "../actions";

export const metadata = { title: "Delivery areas" };
export const instant = false; // reads the session per request (see admin/layout.tsx)

type Zone = { pincode: string; area: string; ring: number; fee_paise: number; days: string; cod_ok: boolean; active: boolean };

function ZoneFields({ z }: { z?: Zone }) {
  return (
    <>
      <input name="pincode" defaultValue={z?.pincode} readOnly={!!z} required inputMode="numeric" maxLength={6} placeholder="500074" aria-label="Pincode" style={{ width: "7em" }} />
      <input name="area" defaultValue={z?.area} required placeholder="Area names" aria-label="Area" style={{ flex: "1 1 220px" }} />
      <label>
        ring<input name="ring" type="number" min="1" max="5" defaultValue={z?.ring ?? 1} style={{ width: "4em" }} />
      </label>
      <label>
        fee ₹<input name="fee" type="number" min="0" defaultValue={z ? z.fee_paise / 100 : 0} />
      </label>
      <input name="days" defaultValue={z?.days ?? "Daily"} placeholder="Mon, Wed, Fri" aria-label="Delivery days" style={{ width: "10em" }} />
      <label>
        <input type="checkbox" name="cod_ok" defaultChecked={z?.cod_ok ?? true} /> COD
      </label>
      <label>
        <input type="checkbox" name="active" defaultChecked={z?.active ?? true} /> we deliver
      </label>
    </>
  );
}

export default async function Zones() {
  const { db } = await requireTeam(["owner"]);
  const { data } = await db.from("zones").select("*").order("ring").order("pincode");
  return (
    <>
      <div className="adm-head">
        <div>
          <p className="eyebrow">Delivery areas</p>
          <h1>Pincodes, fees and days</h1>
          <p className="adm-muted">Free delivery from the amount or litres in Team &amp; settings applies everywhere. Untick &ldquo;we deliver&rdquo; to pause an area.</p>
        </div>
      </div>
      <section className="adm-card">
        {(data as Zone[] | null)?.map((z) => (
          <ActionForm key={z.pincode} action={saveZone} className="adm-inline">
            <ZoneFields z={z} />
          </ActionForm>
        ))}
        <h2 style={{ marginTop: 12 }}>Add a pincode</h2>
        <ActionForm action={saveZone} submit="Add" resetOnSuccess className="adm-inline">
          <ZoneFields />
        </ActionForm>
      </section>
    </>
  );
}
