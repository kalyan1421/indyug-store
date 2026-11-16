import { beforeEach, describe, expect, it, vi } from "vitest";

const withinLimit = vi.fn();
vi.mock("@/lib/rate-limit", () => ({ LIMITS: { geocode: { max: 30, windowSeconds: 600 } }, withinLimit: (...a: unknown[]) => withinLimit(...a) }));

const { handleHealth } = await import("./health");
const { handleGeocode } = await import("./geocode");

beforeEach(() => {
  withinLimit.mockReset();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("GET /health", () => {
  it("answers 200 and says the database is not configured when Supabase settings are missing", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    const res = await handleHealth();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ ok: true, db: "not configured", config: { supabase: false } });
  });

  it("reports which settings are present without exposing values", async () => {
    vi.stubEnv("RAZORPAY_WEBHOOK_SECRET", "whsec_x");
    vi.stubEnv("RESEND_API_KEY", "re_x");
    const res = await handleHealth();
    const text = await res.text();
    expect(JSON.parse(text).config).toMatchObject({ razorpayWebhookSecret: true, resend: true });
    expect(text).not.toContain("whsec_x");
    expect(text).not.toContain("re_x");
  });
});

describe("GET /geocode", () => {
  const get = (qs: string) => handleGeocode(new Request(`http://api/geocode?${qs}`));

  it("rejects a location outside India", async () => {
    withinLimit.mockResolvedValue(true);
    const res = await get("lat=51.5&lng=-0.12");
    expect(res.status).toBe(400);
  });

  it("is rate limited", async () => {
    withinLimit.mockResolvedValue(false);
    const res = await get("lat=17.33&lng=78.55");
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("600");
  });

  it("returns the address and the pin, and still returns the pin when the lookup fails", async () => {
    withinLimit.mockResolvedValue(true);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ address: { road: "Main Rd", postcode: "500068" } })));
    const ok = await (await get("lat=17.33&lng=78.55")).json();
    expect(ok.pin).toEqual({ lat: 17.33, lng: 78.55 });
    expect(ok.pincode).toBe("500068");

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    const failed = await (await get("lat=17.33&lng=78.55")).json();
    expect(failed.lookupFailed).toBe(true);
    expect(failed.pin).toEqual({ lat: 17.33, lng: 78.55 });
  });
});
