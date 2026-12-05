import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageHead } from "@/components/PageHead";
import { Badge } from "@/components/ui/Badge";
import { account } from "@/i18n/account";
import { fmtDate } from "@/lib/format";
import { langOf, type Locale, localize } from "@/lib/i18n";
import { getCatalog } from "@/lib/catalog";
import { packImage } from "@/lib/images";
import { inr, PACK_SIZES } from "@/lib/sizes";
import type { PackSize } from "@/lib/types";
import { authClient, currentUser } from "@/lib/supabase/auth";
import { signOutAction } from "./actions";
import { AddressBook, NameForm, OffersToggle, type Address } from "./AccountForms";
import { AccountTabs } from "./AccountTabs";
import { OrderAgain } from "./OrderAgain";

export const instant = false; // reads its language from the URL (see app/[lang]/layout.tsx)

export async function generateMetadata({ params }: PageProps<"/[lang]/account">): Promise<Metadata> {
  const lang = await langOf(params);
  return {
    title: account[lang].metaTitle,
    robots: { index: false, follow: false },
  };
}

export default async function AccountPage({ params }: PageProps<"/[lang]/account">) {
  const lang = await langOf(params);
  const t = account[lang];
  return (
    <>
      <PageHead eyebrow={t.eyebrow} title={t.title} lang={lang} />
      <div className="wrap">
        <Suspense
          fallback={
            <p className="muted" style={{ paddingBottom: 72 }}>
              {t.loading}
            </p>
          }
        >
          <AccountView lang={lang} />
        </Suspense>
      </div>
    </>
  );
}

async function AccountView({ lang }: { lang: Locale }) {
  const t = account[lang];
  const STATUS = t.status;
  const user = await currentUser();
  const db = await authClient();
  if (!user || !db) redirect(`${localize("/login", lang)}?next=${encodeURIComponent(localize("/account", lang))}`);

  // Filter to this person explicitly: RLS lets owner and staff read every order, and those are not "your orders".
  const [profile, orders, addresses, catalog] = await Promise.all([
    db.from("profiles").select("full_name, phone, marketing_opt_in").eq("id", user.id).maybeSingle(),
    db
      .from("orders")
      .select("id, number, status, total_paise, placed_at, order_items(product_name, size, qty)")
      .eq("customer_id", user.id)
      .order("placed_at", { ascending: false })
      .limit(50),
    db
      .from("addresses")
      .select("id, label, name, phone, address, landmark, pincode, is_default")
      .eq("user_id", user.id)
      .order("is_default", { ascending: false })
      .order("created_at"),
    getCatalog(lang),
  ]);
  const name = profile.data?.full_name ?? user.name ?? "";
  const phone = profile.data?.phone ?? user.phone;
  const initials = String(name || user.email || "?")
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w: string) => w[0].toUpperCase())
    .join("");
  // order_items keep the English product name; match it back to the catalogue for pictures and "order again"
  const byName = new Map(catalog.products.map((p) => [p.name, p]));

  return (
    <div className="account-grid">
      <section className="acct-hero" aria-label={t.profile}>
        <span className="acct-avatar" aria-hidden="true">
          {initials}
        </span>
        <div className="acct-hello">
          <h2>{t.hello(name)}</h2>
          <p className="muted">
            {user.email ?? phone?.replace(/^\+91/, "")}
            {orders.data?.length ? <> · {t.orderStats(orders.data.length)}</> : null}
          </p>
        </div>
        <form action={signOutAction} className="acct-out">
          <input type="hidden" name="lang" value={lang} />
          <button className="btn btn-ghost btn-sm" type="submit">
            {t.signOut}
          </button>
        </form>
      </section>

      <AccountTabs
        label={t.eyebrow}
        tabs={[
          {
            id: "orders",
            label: t.yourOrders,
            count: orders.data?.length ?? 0,
            content: (
              <>
                <h2 id="orders-title">{t.yourOrders}</h2>
                {orders.data?.length ? (
                  <ul className="acct-orders">
                    {orders.data.map((o) => {
                      const items = o.order_items.map((i) => ({
                        ...i,
                        product: byName.get(i.product_name),
                      }));
                      const again = items.flatMap((i) =>
                        i.product?.variants.some((v) => v.size === i.size)
                          ? [
                              {
                                slug: i.product.slug,
                                size: i.size as PackSize,
                                qty: i.qty,
                              },
                            ]
                          : [],
                      );
                      const [label, tone] = STATUS[o.status] ?? [o.status, "neutral" as const];
                      return (
                        <li key={o.id} className="acct-order">
                          <div className="acct-thumbs" aria-hidden="true">
                            {items
                              .slice(0, 3)
                              .map((i, n) =>
                                i.product ? (
                                  <Image key={n} src={packImage(i.product, i.size as PackSize, true)} alt="" width={56} height={72} sizes="56px" />
                                ) : (
                                  <span key={n} className="acct-thumb-blank" />
                                ),
                              )}
                          </div>
                          <div className="acct-order-info">
                            <div className="acct-order-top">
                              <b>{o.number}</b>
                              <Badge tone={tone}>{label}</Badge>
                            </div>
                            <span className="muted">
                              {fmtDate(o.placed_at, lang)} ·{" "}
                              {items
                                .slice(0, 2)
                                .map(
                                  (i) =>
                                    `${lang === "te" && i.product ? i.product.nameTe : i.product_name} ${PACK_SIZES[i.size as PackSize]?.label ?? i.size} × ${i.qty}`,
                                )
                                .join(", ")}
                              {items.length > 2 && ` ${t.moreItems(items.length - 2)}`}
                            </span>
                            <div className="acct-order-foot">
                              <b className="acct-total">{inr(o.total_paise)}</b>
                              <OrderAgain lines={again} label={t.orderAgain} />
                              <Link className="btn btn-primary btn-sm" href={localize(`/order/${o.id}`, lang)}>
                                {t.viewOrder} →
                              </Link>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <div className="empty" style={{ margin: 0 }}>
                    <b>{t.noOrders}</b>
                    <p className="muted">{phone ? t.noOrdersWithPhone : t.noOrdersNoPhone}</p>
                    <Link className="btn btn-primary" href={localize("/shop", lang)}>
                      {t.shopOils}
                    </Link>
                  </div>
                )}
              </>
            ),
          },
          {
            id: "addresses",
            label: t.addresses,
            count: addresses.data?.length ?? 0,
            content: (
              <>
                <h2 id="addr-title">{t.addresses}</h2>
                <AddressBook addresses={(addresses.data ?? []) as Address[]} defaultName={name} defaultPhone={phone ?? ""} />
              </>
            ),
          },
          {
            id: "profile",
            label: t.profile,
            content: (
              <>
                <h2 id="me-title">{t.profile}</h2>
                <NameForm name={name} />
                <dl className="acct-facts">
                  <div>
                    <dt>{t.mobile}</dt>
                    <dd>
                      {phone ? phone.replace(/^\+91/, "") : <span className="muted">{t.noMobile}</span>}
                      {phone && <small className="muted">{t.mobileFromCheckout}</small>}
                    </dd>
                  </div>
                  {user.email && (
                    <div>
                      <dt>{t.email}</dt>
                      <dd>{user.email}</dd>
                    </div>
                  )}
                </dl>
                <OffersToggle on={Boolean(profile.data?.marketing_opt_in)} />
              </>
            ),
          },
        ]}
      />
    </div>
  );
}
