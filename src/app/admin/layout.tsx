import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { getStaff } from "@/lib/admin";
import { fontVariables } from "@/lib/fonts";
import { rootMetadata, rootViewport } from "@/lib/root-meta";
import { signOutAction } from "../[lang]/(store)/account/actions";
import { AdminNav } from "./AdminNav";
import "../globals.css";
import "./admin.css";

// Every admin page reads the signed-in session, so it renders on the server per request
// (Next.js: authentication with Cache Components, "opting out" of instant navigation).
export const instant = false;

// The admin is its own root layout (English only); the store's is app/[lang]/layout.tsx.
export const metadata: Metadata = {
  ...rootMetadata,
  title: { default: "Admin", template: "%s · INDYUG admin" },
  robots: { index: false, follow: false },
  openGraph: undefined,
  twitter: undefined,
};
export const viewport = rootViewport;

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={fontVariables}>
      <body>
        <div className="adm">
          <Suspense fallback={<AdminShell role={null} name="">{null}</AdminShell>}>
            <AdminFrame>{children}</AdminFrame>
          </Suspense>
        </div>
      </body>
    </html>
  );
}

async function AdminFrame({ children }: { children: React.ReactNode }) {
  const s = await getStaff();
  return (
    <AdminShell role={s?.role ?? null} name={s?.name ?? ""}>
      {children}
    </AdminShell>
  );
}

function AdminShell({ role, name, children }: { role: string | null; name: string; children: React.ReactNode }) {
  return (
    <>
      <header className="adm-top">
        <Link href="/admin" className="adm-brand">
          <Image src="/brand/indyug-mark.png" alt="INDYUG" width={90} height={40} />
          <span>Admin</span>
        </Link>
        {role && <AdminNav role={role} />}
        <div className="adm-who">
          {name && <span>{name}</span>}
          <Link href="/" className="adm-link">
            View shop
          </Link>
          {role && (
            <form action={signOutAction}>
              <button className="adm-link" type="submit">
                Sign out
              </button>
            </form>
          )}
        </div>
      </header>
      <main id="main" className="adm-main">
        {children}
      </main>
    </>
  );
}
