import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageHead } from "@/components/PageHead";
import { Badge } from "@/components/ui/Badge";
import { account } from "@/i18n/account";
import { fmtDate } from "@/lib/format";
import { langOf, type Locale, localize } from "@/lib/i18n";
import { inr } from "@/lib/sizes";
import { authClient, currentUser } from "@/lib/supabase/auth";
import { signOutAction } from "./actions";
import { AddressBook, NameForm, OffersToggle, type Address } from "./AccountForms";

export const instant = false; // reads its language from the URL (see app/[lang]/layout.tsx)

export async function generateMetadata({ params }: PageProps<"/[lang]/account">): Promise<Metadata> {
  const lang = await langOf(params);
  return { title: account[lang].metaTitle, robots: { index: false, follow: false } };
}

export default async function AccountPage({ params }: PageProps<"/[lang]/account">) {
  const lang = await langOf(params);
  const t = account[lang];
  return (
    <>
      <PageHead eyebrow={t.eyebrow} title={t.title} lang={lang} />
      <div className="wrap">
        <Suspense fallback={<p className="muted" style={{ paddingBottom: 72 }}>{t.loading}</p>}>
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
  const [profile, orders, addresses] = await Promise.all([
    db.from("profiles").select("full_name, phone, marketing_opt_in").eq("id", user.id).maybeSingle(),
    db.from("orders").select("id, number, status, total_paise, placed_at, order_items(product_name, size, qty)").eq("customer_id", user.id).order("placed_at", { ascending: false }).limit(50),
    db.from("addresses").select("id, label, name, phone, address, landmark, pincode, is_default").eq("user_id", user.id).order("is_default", { ascending: false }).order("created_at"),
  ]);
  const name = profile.data?.full_name ?? user.name ?? "";
  const phone = profile.data?.phone ?? user.phone;

  return (
    <div className="account-grid">
      <section className="summary" aria-labelledby="orders-title">
        <h2 id="orders-title" style={{ fontSize: 24 }}>
          {t.yourOrders}
        </h2>
        {orders.data?.length ? (
          <div>
            {orders.data.map((o) => (
              <Link key={o.id} className="order-row" href={localize(`/order/${o.id}`, lang)}>
                <b>{o.number}</b>
                <b style={{ fontVariantNumeric: "tabular-nums" }}>{inr(o.total_paise)}</b>
                <span className="muted" style={{ fontSize: 14 }}>
                  {fmtDate(o.placed_at, lang)} · {o.order_items.map((i) => `${i.product_name} × ${i.qty}`).join(", ")}
                </span>
                <span>
                  <Badge tone={(STATUS[o.status] ?? [o.status, "neutral"])[1]}>{(STATUS[o.status] ?? [o.status])[0]}</Badge>
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty" style={{ margin: 0 }}>
            <b>{t.noOrders}</b>
            <p className="muted">{phone ? t.noOrdersWithPhone : t.noOrdersNoPhone}</p>
            <Link className="btn btn-primary" href={localize("/shop", lang)}>
              {t.shopOils}
            </Link>
          </div>
        )}
      </section>

      <div style={{ display: "grid", gap: 24 }}>
        <section className="summary" aria-labelledby="me-title">
          <h2 id="me-title" style={{ fontSize: 24 }}>
            {t.you}
          </h2>
          <NameForm name={name} />
          <OffersToggle on={Boolean(profile.data?.marketing_opt_in)} />
          <div>
            <b>{t.mobile}</b>
            {phone ? (
              <p>
                {phone.replace(/^\+91/, "")}
                <br />
                <small className="muted">{t.mobileFromCheckout}</small>
              </p>
            ) : (
              <p className="muted" style={{ fontSize: 14 }}>
                {t.noMobile}
              </p>
            )}
          </div>
          {user.email && (
            <p>
              <b>{t.email}</b>
              <br />
              {user.email}
            </p>
          )}
          <form action={signOutAction}>
            <input type="hidden" name="lang" value={lang} />
            <button className="btn btn-ghost" type="submit">
              {t.signOut}
            </button>
          </form>
        </section>

        <section className="summary" aria-labelledby="addr-title">
          <h2 id="addr-title" style={{ fontSize: 24 }}>
            {t.addresses}
          </h2>
          <AddressBook addresses={(addresses.data ?? []) as Address[]} defaultName={name} defaultPhone={phone ?? ""} />
        </section>
      </div>
    </div>
  );
}
