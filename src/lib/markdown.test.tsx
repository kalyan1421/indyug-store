import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { faqsFrom, parseBlocks, plainText, renderMarkdown } from "./markdown";

const html = (src: string, lang: "en" | "te" = "en") => renderToStaticMarkup(<>{renderMarkdown(src, lang, "first")}</>);

describe("blog formatting", () => {
  it("splits paragraphs, headings and lists", () => {
    expect(parseBlocks("Intro line\nstill intro\n\n## Why\n\n- one\n- two\n\n1. a\n2. b").map((b) => b.kind)).toEqual(["p", "h2", "ul", "ol"]);
  });

  it("renders bold, internal links in the page language, and external links", () => {
    const out = html("Try **sesame** for the [deepam](/oils/sesame-oil) or read [this](https://example.com).", "te");
    expect(out).toContain("<strong>sesame</strong>");
    expect(out).toContain('href="/te/oils/sesame-oil"');
    expect(out).toContain('href="https://example.com" rel="noopener" target="_blank"');
    expect(out).toContain('class="first"');
  });

  it("never outputs raw HTML or unsafe links", () => {
    const out = html('<script>alert(1)</script> and [click](javascript:alert(1)) <img src=x onerror="y">');
    expect(out).not.toContain("<script>");
    expect(out).not.toContain("<img");
    expect(out).not.toContain("javascript:");
    expect(out).toContain("&lt;script&gt;");
    expect(out).toContain("click");
  });

  it("gives plain text for reading time", () => {
    expect(plainText("## Title\n\n**Bold** and [link](/x)\n\n- item")).toBe("Title Bold and link item");
  });
});

describe("faqsFrom", () => {
  it("reads the questions under the FAQ heading and stops at the next ## heading", () => {
    const src = "Intro\n\n## Why\n\n### Not a FAQ?\n\nNo.\n\n## Frequently asked questions\n\n### Is it **slow** pressed?\n\nYes, see [how](/how-its-made).\nSecond line.\n\n### Where?\n\nIn L.B. Nagar.\n\n## After\n\n### Ignored?\n\nYes.";
    expect(faqsFrom(src)).toEqual([
      { q: "Is it slow pressed?", a: "Yes, see how. Second line." },
      { q: "Where?", a: "In L.B. Nagar." },
    ]);
  });

  it("returns nothing when a post has no FAQ", () => {
    expect(faqsFrom("## Only\n\n### Sub\n\ntext")).toEqual([]);
  });
});
