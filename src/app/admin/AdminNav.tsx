"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS: { href: string; label: string; roles: string[] }[] = [
  { href: "/admin", label: "Today", roles: ["owner", "staff"] },
  { href: "/admin/orders", label: "Orders", roles: ["owner", "staff"] },
  { href: "/admin/deliveries", label: "Deliveries", roles: ["owner", "staff", "delivery"] },
  { href: "/admin/products", label: "Products & stock", roles: ["owner", "staff"] },
  { href: "/admin/categories", label: "Categories", roles: ["owner"] },
  { href: "/admin/batches", label: "Batches", roles: ["owner", "staff"] },
  { href: "/admin/reviews", label: "Reviews", roles: ["owner", "staff"] },
  { href: "/admin/blog", label: "Blog", roles: ["owner", "staff"] },
  { href: "/admin/offers", label: "Offers", roles: ["owner"] },
  { href: "/admin/emails", label: "Emails", roles: ["owner"] },
  { href: "/admin/zones", label: "Delivery areas", roles: ["owner"] },
  { href: "/admin/leads", label: "Leads", roles: ["owner", "staff"] },
  { href: "/admin/reports", label: "Reports", roles: ["owner", "staff"] },
  { href: "/admin/team", label: "Team & settings", roles: ["owner", "staff"] },
];

export function AdminNav({ role }: { role: string }) {
  const path = usePathname();
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path === href || path.startsWith(href + "/"));
  return (
    <nav className="adm-nav" aria-label="Admin">
      {TABS.filter((t) => t.roles.includes(role)).map((t) => (
        <Link key={t.href} href={t.href} aria-current={active(t.href) ? "page" : undefined}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
