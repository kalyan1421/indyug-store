import type { Metadata } from "next";
import { PageHead } from "@/components/PageHead";
import { passwordAuth } from "@/i18n/account";
import { langOf } from "@/lib/i18n";
import { NewPasswordForm } from "./NewPasswordForm";

export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[lang]/account/password">): Promise<Metadata> {
  const lang = await langOf(params);
  return { title: passwordAuth[lang].setPasswordTitle, robots: { index: false, follow: false } };
}

// The reset email links to /auth/callback?next=<this page>, which signs the shopper in first.
export default async function PasswordPage({ params }: PageProps<"/[lang]/account/password">) {
  const lang = await langOf(params);
  return (
    <>
      <PageHead eyebrow="INDYUG" title={passwordAuth[lang].setPasswordTitle} lang={lang} />
      <div className="wrap" style={{ paddingBottom: 72 }}>
        <NewPasswordForm />
      </div>
    </>
  );
}
