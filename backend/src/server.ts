import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { requestContext } from "./context";
import { handleGeocode } from "./routes/geocode";
import { handleHealth } from "./routes/health";
import { handleRazorpayWebhook } from "./routes/webhook";

// INDYUG API: the parts of the store that are not pages. Runs on Render; the storefront runs on Vercel.
//   GET  /healthz           liveness (Render health check)
//   GET  /health            uptime check including the database
//   GET  /geocode           "use my current location" at checkout (called from the shopper's browser, CORS below)
//   POST /razorpay/webhook  payment events from Razorpay (called by Razorpay)

type Handler = (req: Request) => Promise<Response>;

const routes: Record<string, Handler> = {
  "GET /": async () => Response.json({ service: "indyoils-api", ok: true }),
  // Liveness for Render's health check: only "is the process up". It must not depend on the database, or a database
  // hiccup (or an empty new database) would make Render restart the API and fail deploys.
  "GET /healthz": async () => Response.json({ ok: true }),
  "GET /health": () => handleHealth(),
  "GET /geocode": handleGeocode,
  "POST /razorpay/webhook": handleRazorpayWebhook,
};

const MAX_BODY = 1_000_000; // Razorpay events are a few KB

const normalize = (origin: string) => origin.trim().replace(/\/$/, "");
// Browsers allowed to call /geocode: the storefront (and any extra origins), plus localhost when developing.
const allowedOrigins = new Set(
  [process.env.FRONTEND_URL, ...(process.env.ALLOWED_ORIGINS ?? "").split(",")].filter((o): o is string => Boolean(o?.trim())).map(normalize),
);
const originAllowed = (origin: string) => allowedOrigins.has(normalize(origin)) || (process.env.NODE_ENV !== "production" && /^http:\/\/localhost:\d+$/.test(origin));

function corsHeaders(origin: string | undefined): Record<string, string> {
  const headers: Record<string, string> = { Vary: "Origin" };
  if (origin && originAllowed(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "GET, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "content-type";
    headers["Access-Control-Max-Age"] = "86400";
  }
  return headers;
}

async function readBody(req: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > MAX_BODY) throw new Error("body too large");
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks);
}

function toRequest(req: IncomingMessage, body: Buffer | undefined): Request {
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) if (v !== undefined) headers.set(k, Array.isArray(v) ? v.join(", ") : v);
  const host = req.headers.host ?? "localhost";
  return new Request(`http://${host}${req.url ?? "/"}`, { method: req.method, headers, body: body && body.length ? new Uint8Array(body) : undefined });
}

async function send(res: ServerResponse, response: Response, extra: Record<string, string>) {
  const headers: Record<string, string> = { "X-Content-Type-Options": "nosniff", ...extra };
  response.headers.forEach((value, key) => (headers[key] = value));
  res.writeHead(response.status, headers);
  res.end(Buffer.from(await response.arrayBuffer()));
}

export const server = createServer(async (req, res) => {
  const origin = typeof req.headers.origin === "string" ? req.headers.origin : undefined;
  const cors = corsHeaders(origin);
  try {
    const path = new URL(req.url ?? "/", "http://x").pathname;
    if (req.method === "OPTIONS") return void (res.writeHead(204, cors), res.end());
    // HEAD is answered like GET (Node drops the body): platform health probes sometimes use it
    const handler = routes[`${req.method === "HEAD" ? "GET" : req.method} ${path}`];
    if (!handler) return await send(res, Response.json({ error: "not found" }, { status: 404 }), cors);
    const body = req.method === "POST" ? await readBody(req) : undefined;
    const request = toRequest(req, body);
    const response = await requestContext.run({ headers: request.headers }, () => handler(request));
    await send(res, response, cors);
  } catch (e) {
    console.error("request failed", e);
    if (!res.headersSent) await send(res, Response.json({ error: "server error" }, { status: 500 }), cors);
    else res.end();
  }
});

if (process.env.INDYOILS_API_NO_LISTEN !== "1") {
  const port = Number(process.env.PORT ?? 4000);
  // No host: listen on every interface over IPv4 and IPv6 (what `next start` does), so any probe can connect.
  server.listen(port, () => console.log(`indyoils-api listening on :${port}`));
  const stop = () => server.close(() => process.exit(0));
  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);
}
