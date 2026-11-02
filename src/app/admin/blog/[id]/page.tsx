import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/admin/ActionForm";
import { requireTeam } from "@/lib/admin";
import { renderMarkdown } from "@/lib/markdown";
import { deletePost, savePost, uploadPostCover } from "../../actions";

export const metadata = { title: "Edit post" };
export const instant = false; // reads the session per request (see admin/layout.tsx)

type Post = {
  id: number;
  slug: string;
  title: string;
  title_te: string | null;
  summary: string;
  summary_te: string | null;
  body: string;
  body_te: string | null;
  cover_url: string | null;
  status: "draft" | "published";
  published_at: string | null;
};

// datetime-local wants "2026-11-03T10:00" in India time.
const istLocal = (iso: string | null) =>
  iso ? new Date(new Date(iso).getTime() + 5.5 * 3600_000).toISOString().slice(0, 16) : "";

const HELP = "Blank line = new paragraph. ## Heading. - bullet. **bold**. [link text](/oils/sesame-oil).";

export default async function EditPost({ params }: PageProps<"/admin/blog/[id]">) {
  const { db, role } = await requireTeam(["owner", "staff"]);
  const { id } = await params;
  const { data } = await db.from("posts").select("*").eq("id", Number(id)).maybeSingle();
  if (!data) notFound();
  const p = data as Post;
  const live = p.status === "published" && p.published_at && new Date(p.published_at) <= new Date();

  return (
    <>
      <div className="adm-head">
        <div>
          <p className="eyebrow">
            <Link href="/admin/blog">Blog</Link> · {p.status === "draft" ? "Draft" : live ? "Live" : "Scheduled"}
          </p>
          <h1>{p.title}</h1>
          {live && (
            <p>
              <Link href={`/blog/${p.slug}`} target="_blank">
                View on the site
              </Link>
            </p>
          )}
        </div>
      </div>

      <section className="adm-card">
        <ActionForm action={savePost} className="adm-form">
          <input type="hidden" name="id" value={p.id} />
          <div className="adm-grid">
            <label>
              Title (English)
              <input name="title" defaultValue={p.title} required minLength={3} maxLength={120} />
            </label>
            <label>
              Web address
              <input name="slug" defaultValue={p.slug} required maxLength={80} pattern="[a-z0-9-]+" title="English letters, numbers and dashes" />
            </label>
          </div>
          <label>
            Summary: one or two sentences, shown in Google and on the blog page
            <textarea name="summary" defaultValue={p.summary} maxLength={300} rows={2} />
          </label>
          <label>
            Article (English)
            <textarea name="body" defaultValue={p.body} rows={16} />
            <small className="adm-muted">{HELP}</small>
          </label>
          <details open={!!p.body_te}>
            <summary style={{ cursor: "pointer", fontWeight: 600 }}>Telugu version (optional)</summary>
            <div className="adm-form" style={{ marginTop: 8 }}>
              <label>
                Title (Telugu)
                <input name="title_te" defaultValue={p.title_te ?? ""} maxLength={120} lang="te" />
              </label>
              <label>
                Summary (Telugu)
                <textarea name="summary_te" defaultValue={p.summary_te ?? ""} maxLength={300} rows={2} lang="te" />
              </label>
              <label>
                Article (Telugu)
                <textarea name="body_te" defaultValue={p.body_te ?? ""} rows={12} lang="te" />
              </label>
              <small className="adm-muted">Without a Telugu title and article, the Telugu site shows the English post.</small>
            </div>
          </details>
          <div className="adm-inline" style={{ gap: 12 }}>
            <label>
              Status
              <select name="status" defaultValue={p.status}>
                <option value="draft">Draft (hidden)</option>
                <option value="published">Published</option>
              </select>
            </label>
            <label>
              Publish date and time (India)
              <input name="published_at" type="datetime-local" defaultValue={istLocal(p.published_at)} />
            </label>
            <small className="adm-muted">Empty = now. A future date schedules it.</small>
          </div>
        </ActionForm>
      </section>

      <section className="adm-card">
        <h2>Cover photo</h2>
        {p.cover_url && <Image src={p.cover_url} alt="" width={480} height={270} style={{ width: "100%", maxWidth: 480, height: "auto", borderRadius: 8 }} />}
        <ActionForm action={uploadPostCover} submit="Upload" className="adm-inline">
          <input type="hidden" name="id" value={p.id} />
          <input type="file" name="cover" accept="image/webp,image/jpeg,image/png" required />
        </ActionForm>
        <small className="adm-muted">Wide photos work best (16:9), under 4 MB.</small>
      </section>

      <section className="adm-card">
        <h2>Preview (last saved)</h2>
        <div className="adm-preview" lang="en">
          <h3 style={{ margin: 0 }}>{p.title}</h3>
          <p className="adm-muted">{p.summary}</p>
          {p.body ? renderMarkdown(p.body, "en") : <p className="adm-muted">Nothing written yet.</p>}
        </div>
      </section>

      {role === "owner" && (
        <section className="adm-card">
          <ActionForm action={deletePost} submit="Delete this post" variant="danger" confirm={`Delete "${p.title}"? This can't be undone.`}>
            <input type="hidden" name="id" value={p.id} />
          </ActionForm>
        </section>
      )}
    </>
  );
}
