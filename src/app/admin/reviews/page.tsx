import Link from "next/link";
import { ActionForm } from "@/components/admin/ActionForm";
import { requireTeam } from "@/lib/admin";
import { fmtDate } from "@/lib/format";
import { hasHealthClaim } from "@/lib/reviews";
import { moderateReview } from "../actions";

export const metadata = { title: "Reviews" };
export const instant = false; // reads the session per request (see admin/layout.tsx)

const TABS = ["pending", "approved", "rejected"] as const;

export default async function Reviews({ searchParams }: PageProps<"/admin/reviews">) {
  const { db } = await requireTeam();
  const sp = await searchParams;
  const tab = (TABS as readonly string[]).includes(String(sp.status)) ? (String(sp.status) as (typeof TABS)[number]) : "pending";
  const { data: reviews } = await db
    .from("reviews")
    .select("id, name, area, rating, body, status, created_at, products(name, slug)")
    .eq("status", tab)
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <>
      <div className="adm-head">
        <div>
          <p className="eyebrow">Reviews</p>
          <h1>Check before they go live</h1>
          <p className="adm-muted">Publish reviews about taste, smell and cooking. Hide anything that claims to cure or treat (FSSAI rules).</p>
        </div>
      </div>
      <nav className="adm-tabs" aria-label="Review status">
        {TABS.map((t) => (
          <Link key={t} href={`/admin/reviews?status=${t}`} aria-current={t === tab ? "page" : undefined}>
            {t === "pending" ? "To check" : t === "approved" ? "Published" : "Hidden"}
          </Link>
        ))}
      </nav>
      {!reviews?.length && <p className="adm-empty adm-card">Nothing here.</p>}
      <div className="adm-grid">
        {reviews?.map((r) => {
          const p = r.products as unknown as { name: string; slug: string };
          const flagged = hasHealthClaim(r.body);
          return (
            <article key={r.id} className="adm-card">
              <div className="adm-row" style={{ justifyContent: "space-between" }}>
                <b>
                  {"★".repeat(r.rating)}
                  {"☆".repeat(5 - r.rating)} {p.name}
                </b>
                <span className="adm-muted">{fmtDate(r.created_at)}</span>
              </div>
              <p style={{ margin: 0 }}>{r.body}</p>
              <p className="adm-muted" style={{ margin: 0 }}>
                {r.name}
                {r.area && ` · ${r.area}`}
              </p>
              {flagged && <p className="notice err" style={{ margin: 0 }}>Looks like a health claim. Hide it.</p>}
              <div className="adm-row">
                {tab !== "approved" && (
                  <ActionForm action={moderateReview} submit="Publish" inline>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="status" value="approved" />
                  </ActionForm>
                )}
                {tab !== "rejected" && (
                  <ActionForm action={moderateReview} submit="Hide" variant="danger" inline>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="status" value="rejected" />
                  </ActionForm>
                )}
                <Link href={`/oils/${p.slug}`} target="_blank">
                  View oil
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
