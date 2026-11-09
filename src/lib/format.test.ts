import { describe, expect, it } from "vitest";
import { fmtDate, safeNext } from "./format";

describe("safeNext", () => {
  it.each(["/account", "/checkout", "/order/abc?x=1"])("allows %s", (p) => expect(safeNext(p)).toBe(p));
  it.each(["//evil.com", "https://evil.com", "/\\evil.com", "evil.com", "", null, undefined])("blocks %s", (p) => expect(safeNext(p)).toBe("/account"));
  // the URL parser strips tab/CR/LF and reads "\\" as "/", which would turn these into //evil.com
  it.each(["/\t/evil.com", "/\n/evil.com", "/\r/evil.com", "/a\\..\\/evil.com", "/%09/evil.com".replace("%09", "\t")])("blocks %j", (p) =>
    expect(safeNext(p)).toBe("/account"),
  );
  it("keeps encoded characters, which stay on this site", () => expect(safeNext("/te/shop?q=%2F%2Fx")).toBe("/te/shop?q=%2F%2Fx"));
});

describe("fmtDate", () => {
  it("shows dates in India time", () => {
    expect(fmtDate("2026-10-26")).toBe("26 Oct 2026");
    expect(fmtDate("2026-10-26T20:00:00Z")).toBe("27 Oct 2026"); // 1:30 am IST next day
  });
});
