import { beforeEach, describe, expect, it, vi } from "vitest";

// Scheduled posts go public by date, without a deploy. These guard the two things that once kept a new post out of
// Google: a sitemap frozen at build time, and a refresh that still handed out the old post list.
const calls = vi.hoisted(() => ({ connection: vi.fn(async () => {}), revalidateTag: vi.fn(), revalidatePath: vi.fn(), posts: [] as { slug: string; updatedAt: string; translated: boolean }[] }));

vi.mock("next/server", () => ({ connection: calls.connection }));
vi.mock("next/cache", () => ({ revalidateTag: calls.revalidateTag, revalidatePath: calls.revalidatePath }));
vi.mock("@/lib/blog", () => ({ BLOG_TAG: "blog", getPosts: async () => calls.posts }));
vi.mock("@/lib/catalog", () => ({ getCatalog: async () => ({ products: [], batches: [] }) }));

import { GET } from "./api/cron/blog/route";
import sitemap from "./sitemap";

beforeEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
  calls.posts = [];
});

describe("sitemap", () => {
  it("is built on request, so a post that goes public later is listed without a deploy", async () => {
    const urls = async () => (await sitemap()).map((e) => new URL(e.url).pathname);
    expect(await urls()).not.toContain("/blog/new-post");
    calls.posts = [{ slug: "new-post", updatedAt: "2027-01-03T03:30:00Z", translated: true }];
    expect(await urls()).toEqual(expect.arrayContaining(["/blog/new-post", "/te/blog/new-post"]));
    expect(calls.connection).toHaveBeenCalledTimes(2);
  });

  it("leaves out the Telugu address of a post without Telugu text", async () => {
    calls.posts = [{ slug: "english-only", updatedAt: "2027-01-03T03:30:00Z", translated: false }];
    const urls = (await sitemap()).map((e) => new URL(e.url).pathname);
    expect(urls).toContain("/blog/english-only");
    expect(urls).not.toContain("/te/blog/english-only");
  });
});

describe("daily blog refresh", () => {
  it("drops the old post list at once instead of serving it one more time", async () => {
    vi.stubEnv("CRON_SECRET", "");
    expect((await GET(new Request("https://x.test/api/cron/blog"))).status).toBe(200);
    expect(calls.revalidateTag).toHaveBeenCalledWith("blog", { expire: 0 });
    expect(calls.revalidatePath).toHaveBeenCalledWith("/[lang]/blog/[slug]", "page");
  });

  it("refuses callers without the secret when one is set", async () => {
    vi.stubEnv("CRON_SECRET", "s3cret");
    expect((await GET(new Request("https://x.test/api/cron/blog"))).status).toBe(401);
    expect(calls.revalidateTag).not.toHaveBeenCalled();
  });
});
