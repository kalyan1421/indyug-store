import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHead } from "@/components/PageHead";
import { login } from "@/i18n/account";
import type { Locale } from "@/lib/i18n";
import { LoginPanel } from "./LoginPanel";

export async function generateMetadata({ params }: PageProps<"/[lang]/login">): Promise<Metadata> {
  const lang = (await params).lang as Locale;
  return { title: login[lang].metaTitle, robots: { index: false, follow: false } };
}

export default async function LoginPage({ params }: PageProps<"/[lang]/login">) {
  const lang = (await params).lang as Locale;
  const t = login[lang];
  return (
    <>
      <PageHead eyebrow={t.eyebrow} title={t.title} lede={t.lede} lang={lang} />
      <div className="wrap" style={{ paddingBottom: 72 }}>
        <Suspense fallback={<div className="card" style={{ padding: 24, maxWidth: 520, minHeight: 220 }} />}>
          <LoginPanel />
        </Suspense>
      </div>
    </>
  );
}
