import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));
vi.mock("./supabase/server", () => ({ serviceClient: () => null }));

const { sendEmail } = await import("./email.server");
const mail = { subject: "Your INDYUG order IY-1 is confirmed", html: "<p>hi</p>", text: "hi" };

describe("sendEmail (Resend HTTP API)", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("RESEND_API_KEY", "re_test_123");
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "info").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    fetchMock.mockReset();
  });

  it("posts one email with the key, an idempotency key and the test sender", async () => {
    fetchMock.mockResolvedValue(new Response('{"id":"x"}', { status: 200 }));
    expect(await sendEmail("lakshmi@example.com", mail, "order-confirmation/abc")).toBe(true);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.headers).toMatchObject({ Authorization: "Bearer re_test_123", "Idempotency-Key": "order-confirmation/abc" });
    expect(JSON.parse(init.body)).toMatchObject({ from: "INDYUG <onboarding@resend.dev>", to: ["lakshmi@example.com"], subject: mail.subject, text: "hi" });
  });

  it("returns false instead of throwing when Resend refuses or the network fails", async () => {
    fetchMock.mockResolvedValueOnce(new Response("domain not verified", { status: 403 }));
    expect(await sendEmail("a@example.com", mail, "k1")).toBe(false);
    fetchMock.mockRejectedValueOnce(new Error("offline"));
    expect(await sendEmail("a@example.com", mail, "k2")).toBe(false);
  });

  it("skips quietly without an API key", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    expect(await sendEmail("a@example.com", mail, "k3")).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
