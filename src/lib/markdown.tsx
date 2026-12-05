// The blog's light formatting, rendered as React elements (never raw HTML, so a post can't inject markup):
//   blank line → new paragraph · "## " / "### " → headings · "- " → bullet list · "1. " → numbered list
//   **bold** · [text](https://… or /path) → link (internal links get the page language)
import Link from "next/link";
import type { ReactNode } from "react";
import { isSitePath } from "./format";
import { localize, type Locale } from "./i18n";

type Block = { kind: "p" | "h2" | "h3"; text: string } | { kind: "ul" | "ol"; items: string[] };

export function parseBlocks(src: string): Block[] {
  const blocks: Block[] = [];
  for (const chunk of src.replace(/\r\n?/g, "\n").split(/\n{2,}/)) {
    const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    if (lines.every((l) => /^[-*] /.test(l))) blocks.push({ kind: "ul", items: lines.map((l) => l.slice(2).trim()) });
    else if (lines.every((l) => /^\d+[.)] /.test(l))) blocks.push({ kind: "ol", items: lines.map((l) => l.replace(/^\d+[.)] /, "").trim()) });
    else if (lines.length === 1 && lines[0].startsWith("### ")) blocks.push({ kind: "h3", text: lines[0].slice(4).trim() });
    else if (lines.length === 1 && lines[0].startsWith("## ")) blocks.push({ kind: "h2", text: lines[0].slice(3).trim() });
    else blocks.push({ kind: "p", text: lines.join(" ") });
  }
  return blocks;
}

// Links in posts: another site over http(s), or a path on this one (isSitePath refuses "//x" and "/\\x").
const safeUrl = (u: string) => /^https?:\/\//.test(u) || isSitePath(u);

function inline(text: string, lang: Locale, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const k = `${key}-${m.index}`;
    if (m[1] !== undefined) out.push(<strong key={k}>{m[1]}</strong>);
    else if (safeUrl(m[3]))
      out.push(
        m[3].startsWith("/") ? (
          <Link key={k} href={localize(m[3], lang)}>
            {m[2]}
          </Link>
        ) : (
          <a key={k} href={m[3]} rel="noopener" target="_blank">
            {m[2]}
          </a>
        ),
      );
    else out.push(m[2]); // unsafe scheme (javascript:, data:…): keep the words, drop the link
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** A post body as elements. The first paragraph gets `firstClass` (the article's larger opening line). */
export function renderMarkdown(src: string, lang: Locale, firstClass?: string): ReactNode[] {
  let firstDone = false;
  return parseBlocks(src).map((b, i) => {
    const k = `b${i}`;
    if ("items" in b) {
      const Tag = b.kind;
      return (
        <Tag key={k}>
          {b.items.map((it, j) => (
            <li key={j}>{inline(it, lang, `${k}-${j}`)}</li>
          ))}
        </Tag>
      );
    }
    if (b.kind === "h2" || b.kind === "h3") {
      const Tag = b.kind;
      return <Tag key={k}>{inline(b.text, lang, k)}</Tag>;
    }
    const cls = !firstDone && firstClass ? firstClass : undefined;
    firstDone = true;
    return (
      <p key={k} className={cls}>
        {inline(b.text, lang, k)}
      </p>
    );
  });
}

/** Words without formatting, for reading time and search snippets. */
export function plainText(src: string): string {
  return src
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\*\*|^#{2,3} |^[-*] |^\d+[.)] /gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** The question-and-answer pairs under a post's "## Frequently asked questions" (or "## Questions…" / Telugu "## ప్రశ్న…") heading:
 *  each "### Question" with the plain text until the next heading. Used for FAQPage structured data, so only
 *  questions the reader can see on the page are marked up. */
export function faqsFrom(src: string): { q: string; a: string }[] {
  const start = src.search(/^## (Frequently asked questions|Questions|FAQ|తరచుగా|ప్రశ్న)/im);
  if (start < 0) return [];
  const rest = src.slice(start).split("\n").slice(1).join("\n");
  const section = rest.split(/^## /m)[0];
  return section
    .split(/^### /m)
    .slice(1)
    .map((chunk) => {
      const [q, ...a] = chunk.split("\n");
      return { q: plainText(q), a: plainText(a.join("\n")) };
    })
    .filter((f) => f.q && f.a);
}
