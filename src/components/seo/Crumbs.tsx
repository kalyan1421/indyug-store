import Link from "next/link";
import { Fragment } from "react";
import { breadcrumbLd } from "@/lib/seo";
import { JsonLd } from "./JsonLd";

/** Visible breadcrumb plus its BreadcrumbList schema. The last item has no href. */
export function Crumbs({ items }: { items: { name: string; href?: string }[] }) {
  return (
    <>
      <nav className="crumbs wrap" aria-label="Breadcrumb">
        {items.map((it, i) => (
          <Fragment key={i}>
            {i > 0 && " / "}
            {it.href ? <Link href={it.href}>{it.name}</Link> : <span aria-current="page">{it.name}</span>}
          </Fragment>
        ))}
      </nav>
      <JsonLd data={breadcrumbLd(items)} />
    </>
  );
}
