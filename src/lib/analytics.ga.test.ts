import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const ID = "efebfd1d-1594-4f9e-8158-4d80c89a5ac1";
const SITE = "https://indyug.example";

/** A minimal browser: enough for loadGa to run and queue its commands. */
function browser(href: string, referrer: string, consent: string | null) {
  const loc = { href };
  vi.stubGlobal("location", loc);
  vi.stubGlobal("window", { dataLayer: undefined });
  vi.stubGlobal("localStorage", { getItem: () => consent });
  vi.stubGlobal("document", { referrer, title: "Page", createElement: () => ({}), head: { append: () => {} } });
  return loc;
}
const queue = () => (window.dataLayer ?? []).map((a) => Array.from(a as ArrayLike<unknown>));

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_GA4_ID", "G-TEST");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("what is queued for Google", () => {
  it("sets the cleaned URL and referrer before the tag starts, and stops the tag's own page view", async () => {
    browser(`${SITE}/order/${ID}`, `${SITE}/te/order/${ID}`, "granted");
    (await import("./analytics")).trackPageView();
    const q = queue();
    const set = q.findIndex((c) => c[0] === "set");
    expect(q[set][1]).toEqual({ send_page_view: false, page_location: `${SITE}/order/`, page_referrer: `${SITE}/te/order/` });
    expect(set).toBeLessThan(q.findIndex((c) => c[0] === "js"));
    expect(q.filter((c) => c[1] === "page_view")).toHaveLength(1);
    expect(JSON.stringify(q)).not.toContain(ID);
  });
  it("updates the URL when the shopper moves to another page", async () => {
    const loc = browser(`${SITE}/order/${ID}`, "", "granted");
    const { trackPageView } = await import("./analytics");
    trackPageView();
    loc.href = `${SITE}/shop`;
    trackPageView();
    const q = queue();
    expect(q.filter((c) => c[0] === "set").at(-1)?.[1]).toEqual({ page_location: `${SITE}/shop`, page_referrer: `${SITE}/order/` });
    expect(q.filter((c) => c[1] === "page_view")).toHaveLength(2);
    expect(JSON.stringify(q)).not.toContain(ID);
  });
  it("does nothing without consent", async () => {
    browser(`${SITE}/shop`, "", null);
    (await import("./analytics")).trackPageView();
    expect(window.dataLayer).toBeUndefined();
  });
});
