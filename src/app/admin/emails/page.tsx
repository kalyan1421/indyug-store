import { ActionForm } from "@/components/admin/ActionForm";
import { requireTeam } from "@/lib/admin";
import { serviceClient } from "@/lib/supabase/server";
import { sendOfferEmail } from "./actions";

export const metadata = { title: "Emails" };
export const instant = false; // reads the session per request (see admin/layout.tsx)

const when = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }).format(new Date(iso));

export default async function Emails() {
  const { db } = await requireTeam(["owner"]);
  const svc = serviceClient();
  const [{ data: sent }, subs] = await Promise.all([
    db.from("email_broadcasts").select("id, subject, recipients, sent, failed, created_at").order("id", { ascending: false }).limit(20),
    svc ? svc.from("profiles").select("id", { count: "exact", head: true }).eq("marketing_opt_in", true) : Promise.resolve({ count: 0 }),
  ]);
  const count = subs.count ?? 0;

  return (
    <>
      <h1>Emails</h1>
      <p className="muted">
        Offers and updates go only to customers who ticked <i>Send me offers</i> (at checkout or on their account page). Each email has an unsubscribe link.
        Order emails (confirmation, out for delivery, delivered) go out by themselves.
      </p>
      <p>
        <b>{count}</b> customer{count === 1 ? "" : "s"} opted in.
      </p>

      <section className="card adm-card">
        <h2>New offer or update</h2>
        <ActionForm action={sendOfferEmail} submit="Send" confirm="Send this email now? Customers can't un-receive it.">
          <label>
            Subject
            <input name="subject" required maxLength={150} placeholder="Karthika offer: free 200 ml sesame oil for deepam" />
          </label>
          <label>
            Message
            <textarea
              name="body"
              required
              rows={10}
              maxLength={20000}
              placeholder={"Leave a blank line between paragraphs.\nUse **double stars** for bold. Links starting with https:// become clickable."}
            />
          </label>
          <label>
            Button label (optional)
            <input name="cta_label" maxLength={40} placeholder="Shop now" />
          </label>
          <label>
            Button link (optional)
            <input name="cta_url" type="url" maxLength={500} placeholder="https://indyug-store.vercel.app/shop" />
          </label>
          <label>
            Send to
            <select name="to" defaultValue="test">
              <option value="test">Test: only me</option>
              <option value="all">All {count} opted-in customers</option>
            </select>
          </label>
        </ActionForm>
        <p className="muted" style={{ fontSize: 14 }}>
          Send a test to yourself first. No health or disease claims (FSSAI 2018). Not more than one offer email a week.
        </p>
      </section>

      <section className="card adm-card">
        <h2>Sent</h2>
        {sent?.length ? (
          <table className="adm-table">
            <thead>
              <tr>
                <th>When</th>
                <th>Subject</th>
                <th>Sent</th>
                <th>Failed</th>
              </tr>
            </thead>
            <tbody>
              {sent.map((s) => (
                <tr key={s.id}>
                  <td>{when(s.created_at)}</td>
                  <td>{s.subject}</td>
                  <td>
                    {s.sent} / {s.recipients}
                  </td>
                  <td>{s.failed || ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="muted">Nothing sent yet.</p>
        )}
      </section>
    </>
  );
}
