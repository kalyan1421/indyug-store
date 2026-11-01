import type { Metadata } from "next";
import Link from "next/link";
import { common } from "@/i18n/common";

export const metadata: Metadata = { title: "Page not found" };

// Sits outside app/[lang], so it can't know the page language: it says it in both.
export default function NotFound() {
  const [en, te] = [common.en, common.te];
  return (
    <main id="main" className="wrap page-head" style={{ minHeight: "50vh" }}>
      <p className="eyebrow">{en.nfEyebrow}</p>
      <h1>{en.nfTitle}</h1>
      <p className="lede">{en.nfLede}</p>
      <p className="lede" lang="te">
        {te.nfTitle} {te.nfLede}
      </p>
      <p>
        <Link className="btn btn-primary" href="/shop">
          {en.goShop}
        </Link>{" "}
        <Link className="btn btn-ghost" href="/te/shop" lang="te">
          {te.goShop}
        </Link>{" "}
        <Link className="btn btn-ghost" href="/">
          {en.homeLink}
        </Link>
      </p>
    </main>
  );
}
