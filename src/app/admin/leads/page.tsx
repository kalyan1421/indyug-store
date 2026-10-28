import Link from "next/link";
import { ActionForm } from "@/components/admin/ActionForm";
import { requireTeam } from "@/lib/admin";
import { fmtDate, waLink } from "@/lib/format";
import { markLead } from "../actions";

export const metadata = { title: "Leads" };
export const instant = false; // reads the session per request (see admin/layout.tsx)

export default async function Leads({ searchParams }: PageProps<"/admin/leads">) {
  const { db } = await requireTeam();
  const done = (await searchParams).show === "done";
  const { data: leads } = await db.from("leads").select("*").eq("handled", done).order("created_at", { ascending: false }).limit(200);
  return (
    <>
      <div className="adm-head">
        <div>
          <p className="eyebrow">Leads</p>
          <h1>Bulk, franchise and contact enquiries</h1>
        </div>
      </div>
      <nav className="adm-tabs">
        <Link href="/admin/leads" aria-current={!done ? "page" : undefined}>
          To follow up
        </Link>
        <Link href="/admin/leads?show=done" aria-current={done ? "page" : undefined}>
          Done
        </Link>
      </nav>
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead>
            <tr>
              <th>When</th>
              <th>Type</th>
              <th>Who</th>
              <th>Message</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {leads?.map((l) => (
              <tr key={l.id}>
                <td>{fmtDate(l.created_at)}</td>
                <td>{l.kind}</td>
                <td>
                  <b>{l.name}</b>
                  <div>
                    <a href={waLink(l.phone.replace(/\D/g, "").replace(/^(?=\d{10}$)/, "91"), `Namaste ${l.name}, this is INDYUG about your ${l.kind} enquiry.`)} target="_blank" rel="noopener">
                      {l.phone}
                    </a>
                  </div>
                </td>
                <td style={{ maxWidth: 420, whiteSpace: "pre-wrap" }}>{l.message}</td>
                <td>
                  <ActionForm action={markLead} submit={done ? "Reopen" : "Done"} variant="ghost" inline>
                    <input type="hidden" name="id" value={l.id} />
                    <input type="hidden" name="handled" value={String(!done)} />
                  </ActionForm>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!leads?.length && (
          <p className="adm-empty">
            No enquiries here. Bulk and franchise forms on the shop save here and open WhatsApp.
          </p>
        )}
      </div>
    </>
  );
}
