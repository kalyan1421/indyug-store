import { ActionForm } from "@/components/admin/ActionForm";
import { requireTeam } from "@/lib/admin";
import { saveSettings, setRole } from "../actions";

export const metadata = { title: "Team & settings" };
export const instant = false; // reads the session per request (see admin/layout.tsx)

const ROLE_HELP: Record<string, string> = {
  owner: "everything, including prices, offers, delivery areas and the team",
  staff: "orders, stock, batches, reviews, leads and reports",
  delivery: "only their assigned deliveries",
};

export default async function Team() {
  const { db, role } = await requireTeam();
  const owner = role === "owner";
  const [{ data: team }, { data: settings }] = await Promise.all([db.rpc("admin_team"), db.from("settings").select("*").single()]);
  const people = (team ?? []) as { id: string; name: string | null; phone: string | null; email: string | null; role: string }[];

  return (
    <>
      <div className="adm-head">
        <div>
          <p className="eyebrow">Team &amp; settings</p>
          <h1>Who can do what</h1>
        </div>
      </div>
      <div className="adm-grid">
        <section className="adm-card">
          <h2>Team</h2>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <tbody>
                {people.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <b>{p.name || "No name yet"}</b>
                      <div className="adm-muted">{[p.phone?.replace(/^\+91/, ""), p.email].filter(Boolean).join(" · ")}</div>
                    </td>
                    <td>{p.role}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="adm-muted" style={{ margin: 0, paddingLeft: 18 }}>
            {Object.entries(ROLE_HELP).map(([r, h]) => (
              <li key={r}>
                <b>{r}</b>: {h}
              </li>
            ))}
          </ul>
          {owner && (
            <>
              <h3 style={{ fontSize: 16 }}>Add or change a person</h3>
              <p className="adm-muted">They sign in once on the shop (Google or mobile code), then you give them a role here.</p>
              <ActionForm action={setRole} submit="Set role" resetOnSuccess className="adm-inline">
                <input name="who" placeholder="Mobile number or email" required aria-label="Mobile number or email" style={{ flex: "1 1 220px" }} />
                <select name="role" defaultValue="staff" aria-label="Role">
                  <option value="staff">staff</option>
                  <option value="delivery">delivery</option>
                  <option value="owner">owner</option>
                  <option value="customer">remove from team</option>
                </select>
              </ActionForm>
            </>
          )}
        </section>
        <section className="adm-card">
          <h2>Store settings</h2>
          {owner ? (
            <ActionForm action={saveSettings} className="adm-form">
              <label>
                Free delivery above (₹, 0 = only by litres)
                <input name="free_over" type="number" min="0" defaultValue={settings ? settings.free_delivery_over_paise / 100 : ""} required />
              </label>
              <label>
                …or from this much oil (litres)
                <input name="free_litres" type="number" min="0.5" max="100" step="0.5" defaultValue={settings ? settings.free_delivery_min_ml / 1000 : ""} required />
              </label>
              <label>
                Cash on delivery limit (₹)
                <input name="cod_limit" type="number" min="0" defaultValue={settings ? settings.cod_limit_paise / 100 : ""} required />
              </label>
              <label className="adm-check">
                <input name="guest_checkout" type="checkbox" defaultChecked={settings?.guest_checkout ?? true} />
                Let shoppers order without an account (off = they must sign in with Google or email first)
              </label>
            </ActionForm>
          ) : (
            <p>
              Free delivery {settings?.free_delivery_over_paise ? `above ₹${settings.free_delivery_over_paise / 100} or ` : ""}from {settings ? settings.free_delivery_min_ml / 1000 : "—"} L · COD up to ₹{settings ? settings.cod_limit_paise / 100 : "—"} · {settings?.guest_checkout === false ? "Sign-in needed to order" : "Guest checkout on"}
            </p>
          )}
        </section>
      </div>
    </>
  );
}
