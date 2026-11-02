import Link from "next/link";
import { ActionForm } from "@/components/admin/ActionForm";
import { Badge } from "@/components/ui/Badge";
import { requireTeam } from "@/lib/admin";
import { createPost } from "../actions";

export const metadata = { title: "Blog" };
export const instant = false; // reads the session per request (see admin/layout.tsx)

type Row = { id: number; slug: string; title: string; title_te: string | null; status: string; published_at: string | null; updated_at: string };
const day = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

export default async function BlogAdmin() {
  const { db } = await requireTeam(["owner", "staff"]);
  const { data } = await db.from("posts").select("id, slug, title, title_te, status, published_at, updated_at").order("updated_at", { ascending: false });
  const posts = (data ?? []) as Row[];
  const now = new Date();
  return (
    <>
      <div className="adm-head">
        <div>
          <p className="eyebrow">Blog</p>
          <h1>Articles</h1>
          <p className="adm-muted">Posts help people find INDYUG on Google. Write plainly, one topic per post, and no health or cure claims (FSSAI).</p>
        </div>
      </div>
      <section className="adm-card">
        <h2>New post</h2>
        <ActionForm action={createPost} submit="Start writing" className="adm-inline">
          <input name="title" required minLength={3} maxLength={120} placeholder="Title in English, e.g. Groundnut or sesame for frying?" aria-label="Title" style={{ flex: "1 1 320px" }} />
        </ActionForm>
      </section>
      <section className="adm-card">
        {posts.length ? (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Status</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {posts.map((p) => {
                  const scheduled = p.status === "published" && p.published_at && new Date(p.published_at) > now;
                  return (
                    <tr key={p.id}>
                      <td>
                        <Link href={`/admin/blog/${p.id}`}>{p.title}</Link>
                        <div className="adm-muted">
                          /blog/{p.slug}
                          {p.title_te ? " · Telugu ✓" : " · English only"}
                        </div>
                      </td>
                      <td>
                        {p.status === "draft" ? <Badge tone="neutral">Draft</Badge> : scheduled ? <Badge tone="warn">Scheduled</Badge> : <Badge tone="ok">Live</Badge>}
                      </td>
                      <td>{day.format(new Date(p.updated_at))}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="adm-empty">No posts yet.</p>
        )}
      </section>
    </>
  );
}
