import { revalidatePath, revalidateTag } from "next/cache";
import { connection } from "next/server";
import { BLOG_TAG } from "@/lib/blog";

// Scheduled posts go public by date (RLS), but the cached post list doesn't know that. Vercel Cron calls this
// every morning just after the 9:00 IST publish time (vercel.json), so /blog, the sitemap, llms.txt and the
// new post page pick up the day's post. Safe to call any time: it only clears the blog cache.
export async function GET(req: Request) {
  await connection();
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });
  revalidateTag(BLOG_TAG, "max");
  for (const p of ["/[lang]/blog", "/[lang]/blog/[slug]"]) revalidatePath(p, "page");
  revalidatePath("/sitemap.xml");
  revalidatePath("/llms.txt");
  return Response.json({ ok: true, revalidated: BLOG_TAG, at: new Date().toISOString() }, { headers: { "Cache-Control": "no-store" } });
}
