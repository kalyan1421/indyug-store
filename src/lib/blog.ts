import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { articlesFor } from "@/i18n/guide";
import type { Locale } from "./i18n";
import { publicClient } from "./supabase/server";

// Blog posts (Admin → Blog). Published posts are public; Telugu fields fall back to English, so a post can
// go out in English first. Without Supabase (offline/dev) the three built-in guide articles are served.

export const BLOG_TAG = "blog";

export type Post = {
  slug: string;
  title: string;
  summary: string;
  body: string; // light formatting, see markdown.tsx
  cover: string | null;
  publishedAt: string; // ISO
  updatedAt: string;
  translated: boolean; // has its own Telugu text (false = showing English on a Telugu page)
};

type Row = {
  slug: string;
  title: string;
  title_te: string | null;
  summary: string;
  summary_te: string | null;
  body: string;
  body_te: string | null;
  cover_url: string | null;
  published_at: string;
  updated_at: string;
};

const COLUMNS = "slug, title, title_te, summary, summary_te, body, body_te, cover_url, published_at, updated_at";

async function loadPosts(): Promise<Row[]> {
  "use cache";
  cacheTag(BLOG_TAG);
  cacheLife("hours");
  const db = publicClient();
  if (!db) {
    const te = articlesFor("te");
    return articlesFor("en").map((a) => {
      const t = te.find((x) => x.slug === a.slug);
      return {
        slug: a.slug,
        title: a.title,
        title_te: t?.title ?? null,
        summary: a.summary,
        summary_te: t?.summary ?? null,
        body: a.paragraphs.join("\n\n"),
        body_te: t ? t.paragraphs.join("\n\n") : null,
        cover_url: null,
        published_at: `${a.published}T09:00:00+05:30`,
        updated_at: `${a.published}T09:00:00+05:30`,
      };
    });
  }
  // RLS returns only published posts whose date has come.
  const { data, error } = await db
    .from("posts")
    .select(COLUMNS)
    .eq("status", "published")
    .order("published_at", { ascending: false });
  if (error) throw error;
  return data as Row[];
}

const inLang = (r: Row, lang: Locale): Post => {
  const te = lang === "te" && !!r.title_te && !!r.body_te;
  return {
    slug: r.slug,
    title: te ? r.title_te! : r.title,
    summary: te ? r.summary_te || r.summary : r.summary,
    body: te ? r.body_te! : r.body,
    cover: r.cover_url,
    publishedAt: r.published_at,
    updatedAt: r.updated_at,
    translated: lang === "en" || te,
  };
};

/** Newest first. */
export async function getPosts(lang: Locale): Promise<Post[]> {
  return (await loadPosts()).map((r) => inLang(r, lang));
}

// A scheduled post goes public by date, so it can be newer than the cached list (and than the copy of the list kept
// from the last build). Before a page says "not found" the database is asked about that one address, and the answer
// is kept for a minute only: the first visitor to a new post sees it, and wrong addresses still get a real 404.
async function findPost(slug: string): Promise<Row | null> {
  "use cache";
  cacheTag(BLOG_TAG);
  cacheLife({ stale: 60, revalidate: 60, expire: 300 });
  const db = publicClient();
  if (!db) return null;
  const { data, error } = await db.from("posts").select(COLUMNS).eq("status", "published").eq("slug", slug).maybeSingle();
  if (error) throw error;
  return data as Row | null;
}

export async function getPost(slug: string, lang: Locale): Promise<Post | undefined> {
  const r = (await loadPosts()).find((x) => x.slug === slug) ?? (await findPost(slug));
  return r ? inLang(r, lang) : undefined;
}
