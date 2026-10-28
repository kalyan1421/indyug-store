import { describe, expect, it } from "vitest";
import { fmtDate, safeNext } from "./format";

describe("safeNext", () => {
  it.each(["/account", "/checkout", "/order/abc?x=1"])("allows %s", (p) => expect(safeNext(p)).toBe(p));
  it.each(["//evil.com", "https://evil.com", "/\\evil.com", "evil.com", "", null, undefined])("blocks %s", (p) => expect(safeNext(p)).toBe("/account"));
});

describe("fmtDate", () => {
  it("shows dates in India time", () => {
    expect(fmtDate("2026-10-26")).toBe("26 Oct 2026");
    expect(fmtDate("2026-10-26T20:00:00Z")).toBe("27 Oct 2026"); // 1:30 am IST next day
  });
});
