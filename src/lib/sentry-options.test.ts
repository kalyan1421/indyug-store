import { describe, expect, it } from "vitest";
import { beforeSend, scrub } from "./sentry-options";

describe("Sentry scrubbing", () => {
  it("hides mobiles and emails in text", () => {
    expect(scrub("order for +91 98765 43210 / 9876543210 by ravi@example.com failed")).toBe("order for [mobile] / [mobile] by [email] failed");
  });

  it("strips cookies, bodies, auth headers, user and personal fields", () => {
    const e = beforeSend({
      type: undefined,
      message: "Couldn't place order for 9876543210",
      request: { cookies: { "sb-auth": "x" }, data: { phone: "1" }, headers: { cookie: "a", "x-razorpay-signature": "s", accept: "text/html" }, query_string: "next=/x" },
      user: { id: "u1", email: "a@b.co" },
      extra: { order: { name: "Lakshmi", address: "Flat 2", total: 52000 } },
      exception: { values: [{ type: "Error", value: "phone 9876543210 invalid" }] },
    });
    expect(e.request).toEqual({ headers: { accept: "text/html" }, query_string: "[removed]" });
    expect(e.user).toBeUndefined();
    expect(e.message).toBe("Couldn't place order for [mobile]");
    expect(e.extra).toEqual({ order: { name: "[removed]", address: "[removed]", total: 52000 } });
    expect(e.exception?.values?.[0].value).toBe("phone [mobile] invalid");
  });
});
