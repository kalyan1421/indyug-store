/* eslint-disable @next/next/no-html-link-for-pages -- this page renders outside the app's router: plain links */
import type { Metadata } from "next";
import { common } from "@/i18n/common";
import { fontVariables } from "@/lib/fonts";
import "./globals.css";

// URLs that match no route at all (the store and the admin have separate root layouts, so there is no single
// layout to wrap a 404 in). Returns status 404. It can't know the language, so it says it in both.
export const metadata: Metadata = { title: "Page not found | INDYUG", robots: { index: false, follow: false } };

export default function GlobalNotFound() {
  const [en, te] = [common.en, common.te];
  return (
    <html lang="en-IN" className={fontVariables}>
      <body>
        <main id="main" className="wrap page-head" style={{ minHeight: "50vh" }}>
          <p className="eyebrow">{en.nfEyebrow}</p>
          <h1>{en.nfTitle}</h1>
          <p className="lede">{en.nfLede}</p>
          <p className="lede" lang="te">
            {te.nfTitle} {te.nfLede}
          </p>
          <p>
            <a className="btn btn-primary" href="/shop">
              {en.goShop}
            </a>{" "}
            <a className="btn btn-ghost" href="/te/shop" lang="te">
              {te.goShop}
            </a>{" "}
            <a className="btn btn-ghost" href="/">
              {en.homeLink}
            </a>
          </p>
        </main>
      </body>
    </html>
  );
}
