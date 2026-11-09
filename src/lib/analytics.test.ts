import { describe, expect, it } from "vitest";
import { cleanUrl } from "./analytics";

describe("cleanUrl", () => {
  it("removes the order id, which would open the customer's details", () => {
    expect(cleanUrl("https://indyug.example/order/efebfd1d-1594-4f9e-8158-4d80c89a5ac1")).toBe("https://indyug.example/order/");
    expect(cleanUrl("https://indyug.example/te/order/efebfd1d-1594-4f9e-8158-4d80c89a5ac1?x=1#top")).toBe("https://indyug.example/te/order/?x=1");
  });
  it("removes sign-in codes and redirects", () => {
    expect(cleanUrl("https://indyug.example/login?next=%2Faccount&code=abc&utm_source=ig")).toBe("https://indyug.example/login?utm_source=ig");
  });
  it("leaves shop pages alone", () => {
    expect(cleanUrl("https://indyug.example/oils/sesame-oil?utm_source=google")).toBe("https://indyug.example/oils/sesame-oil?utm_source=google");
  });
});
