import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();
const serviceClient = vi.fn();
vi.mock("./supabase/server", () => ({ serviceClient: () => serviceClient() }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }),
}));

const { visitorKey, withinLimit } = await import("./rate-limit");

beforeEach(() => {
  rpc.mockReset();
  serviceClient.mockReset();
  serviceClient.mockReturnValue({ rpc });
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("visitorKey", () => {
  it("hashes the first forwarded address and never exposes it", async () => {
    const k = await visitorKey();
    expect(k).toMatch(/^[0-9a-f]{24}$/);
    expect(k).not.toContain("203");
  });
});

describe("withinLimit", () => {
  it("passes the bucket, max and window to the database", async () => {
    rpc.mockResolvedValue({ data: true, error: null });
    await withinLimit("order", { max: 10, windowSeconds: 3600 });
    expect(rpc).toHaveBeenCalledWith("rate_limit_hit", { p_key: expect.stringMatching(/^order:[0-9a-f]{24}$/), p_max: 10, p_window_seconds: 3600 });
  });

  it("allows while the database says yes and refuses when it says no", async () => {
    rpc.mockResolvedValueOnce({ data: true, error: null });
    expect(await withinLimit("lead", { max: 5, windowSeconds: 60 })).toBe(true);
    rpc.mockResolvedValueOnce({ data: false, error: null });
    expect(await withinLimit("lead", { max: 5, windowSeconds: 60 })).toBe(false);
  });

  it("lets customers through when the limiter itself fails", async () => {
    rpc.mockResolvedValue({ data: null, error: new Error("db down") });
    expect(await withinLimit("order", { max: 1, windowSeconds: 60 })).toBe(true);
    rpc.mockRejectedValue(new Error("network"));
    expect(await withinLimit("order", { max: 1, windowSeconds: 60 })).toBe(true);
  });

  it("is a no-op when Supabase is not configured", async () => {
    serviceClient.mockReturnValue(null);
    expect(await withinLimit("order", { max: 1, windowSeconds: 60 })).toBe(true);
    expect(rpc).not.toHaveBeenCalled();
  });
});
