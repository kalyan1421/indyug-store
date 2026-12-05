import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHead } from "@/components/PageHead";
import { login } from "@/i18n/account";
import { langOf } from "@/lib/i18n";
import { LoginPanel } from "./LoginPanel";

export const instant = false; // reads its language from the URL (see app/[lang]/layout.tsx)

export async function generateMetadata({ params }: PageProps<"/[lang]/login">): Promise<Metadata> {
  const lang = await langOf(params);
  return { title: login[lang].metaTitle, robots: { index: false, follow: false } };
}

export default async function LoginPage({ params }: PageProps<"/[lang]/login">) {
  const lang = await langOf(params);
  const t = login[lang];
  return (
    <>
      <PageHead eyebrow={t.eyebrow} title={t.title} lede={t.lede} lang={lang} />
      <div className="wrap auth-layout">
        <Suspense fallback={<div className="card auth-card" style={{ minHeight: 420 }} />}>
          <LoginPanel />
        </Suspense>
        <aside className="auth-perks" aria-labelledby="auth-perks-h">
          <h2 id="auth-perks-h">{t.perksTitle}</h2>
          <ul>
            {t.perks.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </aside>
      </div>
    </>
  );
}
