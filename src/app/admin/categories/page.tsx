import { ActionForm } from "@/components/admin/ActionForm";
import { requireTeam } from "@/lib/admin";
import { saveCategory } from "../actions";

export const metadata = { title: "Categories" };
export const instant = false; // reads the session per request (see admin/layout.tsx)

type C = { id: number; slug: string; name: string; name_te: string | null; sort: number; active: boolean; product_categories: { count: number }[] };

function CategoryFields({ c }: { c?: C }) {
  return (
    <>
      {c && <input type="hidden" name="id" value={c.id} />}
      <input name="name" defaultValue={c?.name} required maxLength={40} placeholder="e.g. Ghee" aria-label="Name" style={{ flex: "1 1 160px" }} />
      <input name="name_te" defaultValue={c?.name_te ?? ""} maxLength={40} placeholder="Telugu name" aria-label="Telugu name" lang="te" style={{ flex: "1 1 160px" }} />
      <label>
        order<input name="sort" type="number" step="1" defaultValue={c?.sort ?? 10} style={{ width: "4em" }} />
      </label>
      {c && (
        <label>
          <input type="checkbox" name="active" defaultChecked={c.active} /> show on shop
        </label>
      )}
    </>
  );
}

export default async function Categories() {
  const { db } = await requireTeam(["owner"]);
  const { data } = await db.from("categories").select("id, slug, name, name_te, sort, active, product_categories(count)").order("sort").order("name");
  const categories = (data ?? []) as C[];
  return (
    <>
      <div className="adm-head">
        <div>
          <p className="eyebrow">Categories</p>
          <h1>Shop filters</h1>
          <p className="adm-muted">
            The filters on the home page and the shop. Tick which oils belong where in Products &amp; stock. A category with no oils in it stays
            off the shop until it has one.
          </p>
        </div>
      </div>
      <section className="adm-card">
        {categories.map((c) => (
          <div key={c.id} className="adm-row" style={{ alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <ActionForm action={saveCategory} className="adm-inline">
              <CategoryFields c={c} />
            </ActionForm>
            <span className="adm-muted">
              {c.product_categories[0]?.count ?? 0} oils{!c.active && " · hidden"}
            </span>
          </div>
        ))}
        <h2 style={{ marginTop: 12 }}>Add a category</h2>
        <ActionForm action={saveCategory} submit="Add" resetOnSuccess className="adm-inline">
          <CategoryFields />
        </ActionForm>
      </section>
    </>
  );
}
