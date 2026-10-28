import { connection } from "next/server";
import { ActionForm } from "@/components/admin/ActionForm";
import { IST_DAY, requireTeam } from "@/lib/admin";
import { fmtDate } from "@/lib/format";
import { addBatch, deleteBatch } from "../actions";

export const metadata = { title: "Batches" };
export const instant = false; // reads the session per request (see admin/layout.tsx)

const CODE_PREFIX: Record<string, string> = {
  "groundnut-oil": "GN", "sesame-oil": "SE", "safflower-oil": "SF", "mustard-oil": "MU", "coconut-oil": "CO",
  "niger-oil": "NI", "flaxseed-oil": "FL", "kalonji-oil": "KA", "badam-oil": "BA", "castor-oil": "CA",
};

export default async function Batches() {
  const { db, role } = await requireTeam();
  await connection();
  const today = IST_DAY.format(new Date());
  const [{ data: products }, { data: batches }] = await Promise.all([
    db.from("products").select("slug, name").order("sort"),
    db.from("batches").select("code, pressed_on, litres, note, products(slug, name)").order("pressed_on", { ascending: false }).limit(100),
  ]);
  const ddmm = today.slice(8, 10) + today.slice(5, 7);

  return (
    <>
      <div className="adm-head">
        <div>
          <p className="eyebrow">Batches</p>
          <h1>Pressing log</h1>
          <p className="adm-muted">The newest batch of each oil sets the &ldquo;Pressed on&rdquo; date on the shop and the trace page.</p>
        </div>
      </div>
      <section className="adm-card">
        <h2>Add today&apos;s pressing</h2>
        <ActionForm action={addBatch} submit="Add batch" resetOnSuccess className="adm-inline">
          <select name="slug" required aria-label="Oil" defaultValue="">
            <option value="" disabled>
              Oil
            </option>
            {products?.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.name} ({CODE_PREFIX[p.slug] ?? "XX"}-{ddmm}-A)
              </option>
            ))}
          </select>
          <input name="code" placeholder={`GN-${ddmm}-A`} required aria-label="Batch code" style={{ textTransform: "uppercase" }} />
          <input name="pressed_on" type="date" defaultValue={today} max={today} required aria-label="Pressed on" />
          <input name="litres" type="number" min="0" step="0.5" placeholder="Litres" aria-label="Litres" />
          <input name="note" placeholder="Note (optional)" aria-label="Note" />
        </ActionForm>
      </section>
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead>
            <tr>
              <th>Batch</th>
              <th>Oil</th>
              <th>Pressed on</th>
              <th className="num">Litres</th>
              <th>Note</th>
              {role === "owner" && <th />}
            </tr>
          </thead>
          <tbody>
            {batches?.map((b) => (
              <tr key={b.code}>
                <td>
                  <b>{b.code}</b>
                </td>
                <td>{(b.products as unknown as { name: string }).name}</td>
                <td>{fmtDate(b.pressed_on)}</td>
                <td className="num">{b.litres ?? ""}</td>
                <td>{b.note}</td>
                {role === "owner" && (
                  <td>
                    <ActionForm action={deleteBatch} submit="Delete" variant="danger" confirm={`Delete batch ${b.code}?`} inline>
                      <input type="hidden" name="code" value={b.code} />
                    </ActionForm>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
