import type { Metadata } from "next";
import { PageHead } from "@/components/PageHead";
import { getCatalog } from "@/lib/catalog";
import { fmtDate } from "@/lib/format";
import { TraceLookup } from "./TraceLookup";

export const metadata: Metadata = {
  title: { absolute: "Trace Your Oil Batch | INDYUG" },
  description: "Check the pressing date of your INDYUG oil with the batch code on the label.",
  alternates: { canonical: "/trace" },
};

export default async function Trace() {
  const { batches, products } = await getCatalog();
  const rows = [...batches]
    .sort((a, b) => b.pressedOn.localeCompare(a.pressedOn))
    .map((b) => {
      const p = products.find((x) => x.slug === b.slug);
      return { ...b, name: p?.name ?? b.slug, tint: p?.tint ?? "#237f79" };
    });
  return (
    <>
      <PageHead
        eyebrow="Trace a batch"
        title="When was your oil pressed?"
        lede="Type the batch code printed on your bottle or tin. You'll see the oil and the day it came off the press."
      />
      <div className="wrap" style={{ paddingBottom: 72, display: "grid", gap: 32 }}>
        <TraceLookup rows={rows} />
        <div className="prose" style={{ maxWidth: "none" }}>
          <h2>Recent batches</h2>
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>Batch</th>
                  <th>Oil</th>
                  <th>Pressed on</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.code} id={r.code}>
                    <td>
                      <b>{r.code}</b>
                    </td>
                    <td>{r.name}</td>
                    <td>{fmtDate(r.pressedOn)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
