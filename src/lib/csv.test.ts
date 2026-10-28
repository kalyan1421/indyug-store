import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "./csv";

describe("csvCell", () => {
  it.each([
    ["=HYPERLINK(\"http://x\")", "\"'=HYPERLINK(\"\"http://x\"\")\""],
    ["+91 98765", "'+91 98765"],
    ["@SUM(A1)", "'@SUM(A1)"],
    ["-cmd", "'-cmd"],
    ["\tx", "'\tx"],
  ])("neutralises %s", (input, out) => expect(csvCell(input)).toBe(out));

  it("keeps numbers, including negatives", () => {
    expect(csvCell(-120)).toBe("-120");
    expect(csvCell("380.50")).toBe("380.50");
  });

  it("quotes commas, quotes and new lines", () => {
    expect(csvCell("Flat 2, Road 4")).toBe('"Flat 2, Road 4"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell("a\nb")).toBe('"a\nb"');
    expect(csvCell(null)).toBe("");
  });
});

describe("toCsv", () => {
  it("starts with a BOM and uses CRLF", () => {
    expect(toCsv([["a", "b"], [1, "నూనె"]])).toBe("﻿a,b\r\n1,నూనె\r\n");
  });
});
