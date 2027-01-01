import { beforeEach, describe, expect, it, vi } from "vitest";

// The cached post list can be older than a scheduled post that has just gone public.
const db = vi.hoisted(() => ({ list: [] as object[], bySlug: {} as Record<string, object>, asked: [] as string[] }));

vi.mock("next/cache", () => ({ cacheLife: vi.fn(), cacheTag: vi.fn(), revalidateTag: vi.fn(), revalidatePath: vi.fn() }));
vi.mock("./supabase/server", () => {
  const query = {
    select: () => query,
    eq: (column: string, value: string) => (column === "slug" ? { maybeSingle: async () => (db.asked.push(value), { data: db.bySlug[value] ?? null, error: null }) } : query),
    order: async () => ({ data: db.list, error: null }),
  };
  return { publicClient: () => ({ from: () => query }) };
});

import { getPost } from "./blog";

const row = (slug: string, te = false) => ({ slug, title: "Title", title_te: te ? "శీర్షిక" : null, summary: "", summary_te: null, body: "Body", body_te: te ? "వచనం" : null, cover_url: null, published_at: "2027-01-03T03:30:00Z", updated_at: "2027-01-03T03:30:00Z" });

beforeEach(() => {
  db.list = [row("old-post")];
  db.bySlug = {};
  db.asked = [];
});

describe("getPost", () => {
  it("reads a listed post from the list", async () => {
    expect((await getPost("old-post", "en"))?.title).toBe("Title");
    expect(db.asked).toEqual([]);
  });

  it("finds a post that went public after the list was cached, in both languages", async () => {
    db.bySlug["new-post"] = row("new-post", true);
    expect((await getPost("new-post", "en"))?.title).toBe("Title");
    expect(await getPost("new-post", "te")).toMatchObject({ title: "శీర్షిక", translated: true });
  });

  it("says nothing is there for a wrong address", async () => {
    expect(await getPost("no-such-post", "en")).toBeUndefined();
  });
});
