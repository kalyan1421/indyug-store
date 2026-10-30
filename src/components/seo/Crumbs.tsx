import Link from "next/link";
import { Fragment } from "react";
import { breadcrumbLd } from "@/lib/seo";
import { common } from "@/i18n/common";
import { localize, type Locale } from "@/lib/i18n";
import { JsonLd } from "./JsonLd";

/** Visible breadcrumb plus its BreadcrumbList schema. The last item has no href. Pass plain hrefs ("/shop");
 * they are put in the page language here. Names arrive already translated. */
export function Crumbs({ items, lang = "en" }: { items: { name: string; href?: string }[]; lang?: Locale }) {
  const local = items.map((it) => (it.href ? { ...it, href: localize(it.href, lang) } : it));
  return (
    <>
      <nav className="crumbs wrap" aria-label={common[lang].crumbsLabel}>
        {local.map((it, i) => (
          <Fragment key={i}>
            {i > 0 && " / "}
            {it.href ? <Link href={it.href}>{it.name}</Link> : <span aria-current="page">{it.name}</span>}
          </Fragment>
        ))}
      </nav>
      <JsonLd data={breadcrumbLd(local)} />
    </>
  );
}
