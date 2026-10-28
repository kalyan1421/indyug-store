import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHead } from "@/components/PageHead";
import { LoginPanel } from "./LoginPanel";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <>
      <PageHead eyebrow="Your account" title="Sign in to INDYUG" lede="See your orders, reorder in a tap and keep your addresses. No password to remember." />
      <div className="wrap" style={{ paddingBottom: 72 }}>
        <Suspense fallback={<div className="card" style={{ padding: 24, maxWidth: 520, minHeight: 220 }} />}>
          <LoginPanel />
        </Suspense>
      </div>
    </>
  );
}
