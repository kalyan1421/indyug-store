import { serviceClient } from "@/lib/supabase/server";

// Unsubscribe from offer emails. GET shows a confirm button (mail scanners open links, so a GET never changes
// anything); POST unsubscribes. Mail apps POST here directly for one-click unsubscribe (RFC 8058).

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const page = (body: string, status = 200) =>
  new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>INDYUG emails</title></head>
<body style="font-family:Arial,Helvetica,sans-serif;background:#f6f1ea;color:#261b13;margin:0;padding:48px 16px"><div style="max-width:480px;margin:0 auto;background:#fff;border:1px solid #e6dccf;border-radius:12px;padding:24px">
<p style="font-weight:bold;letter-spacing:2px;margin:0 0 16px">INDYUG</p>${body}</div></body></html>`,
    { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } },
  );

export async function GET(req: Request) {
  const t = new URL(req.url).searchParams.get("t") ?? "";
  if (!UUID.test(t)) return page("<p>This unsubscribe link isn't valid.</p>", 400);
  return page(
    `<p style="margin:0 0 16px">Stop INDYUG offer and update emails? You'll still get emails about your own orders.</p>
<form method="post" action="/api/unsubscribe?t=${t}"><button type="submit" style="background:#261b13;color:#fff;border:0;border-radius:8px;padding:12px 20px;font-size:16px;cursor:pointer">Unsubscribe</button></form>`,
  );
}

export async function POST(req: Request) {
  const t = new URL(req.url).searchParams.get("t") ?? "";
  if (!UUID.test(t)) return page("<p>This unsubscribe link isn't valid.</p>", 400);
  const db = serviceClient();
  if (!db) return page("<p>Please try again later.</p>", 503);
  const { error } = await db.rpc("unsubscribe_marketing", { p_token: t });
  if (error) return page("<p>Something went wrong. Please try again, or WhatsApp us on 91213 75668.</p>", 500);
  return page("<p style=\"margin:0\">You're unsubscribed. You won't get offer emails from INDYUG any more. Changed your mind? Turn them back on from your account page.</p>");
}
