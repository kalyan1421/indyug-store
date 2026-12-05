import type { Metadata } from "next";
import { Suspense } from "react";
import Image from "next/image";
import { login } from "@/i18n/account";
import { langOf } from "@/lib/i18n";
import { LoginPanel } from "./LoginPanel";

// the five hero oils, each with a cut-out in public/hero/oils
const SHELF = ["groundnut", "coconut", "mustard", "safflower", "sesame"];

export const instant = false; // reads its language from the URL (see app/[lang]/layout.tsx)

export async function generateMetadata({ params }: PageProps<"/[lang]/login">): Promise<Metadata> {
  const lang = await langOf(params);
  return { title: login[lang].metaTitle, robots: { index: false, follow: false } };
}

export default async function LoginPage({ params }: PageProps<"/[lang]/login">) {
  const lang = await langOf(params);
  const t = login[lang];
  return (
    <div className="wrap auth-layout">
      {/* warm heritage panel: the same cream, gold and bottles as the shop banner */}
      <section className="auth-hero" aria-labelledby="auth-title">
        <p className="eyebrow">{t.eyebrow}</p>
        <h1 id="auth-title">{t.title}</h1>
        <p className="lede">{t.lede}</p>
        <ul className="auth-perks">
          {t.perks.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <div className="auth-shelf" aria-hidden="true">
          {SHELF.map((slug, i) => (
            <Image key={slug} src={`/hero/oils/${slug}.webp`} alt="" width={297} height={1000} sizes="90px" style={{ "--i": i } as React.CSSProperties} />
          ))}
        </div>
      </section>
      <Suspense fallback={<div className="card auth-card" style={{ minHeight: 420 }} />}>
        <LoginPanel />
      </Suspense>
    </div>
  );
}
