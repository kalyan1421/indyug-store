"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/browser";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Email + password sign-in for the owner, staff and delivery team. Roles are checked on every admin page. */
export function AdminLogin({ next, signedInAs, badLink = false }: { next: string; signedInAs: string | null; badLink?: boolean }) {
  const db = browserClient();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(
    badLink ? { ok: false, text: "That link didn't work. It may have expired, or it was opened in a different browser from the one you asked in. Type your email and tap “Forgot password?” for a new one." } : null,
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!db) return setMsg({ ok: false, text: "The store database isn't connected yet, so nobody can sign in." });
    if (!EMAIL.test(email.trim())) return setMsg({ ok: false, text: "Enter the email address the owner added you with." });
    if (!password) return setMsg({ ok: false, text: "Enter your password." });
    setBusy(true);
    setMsg(null);
    const { error } = await db.auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setBusy(false);
      setMsg({
        ok: false,
        text:
          error.status === 429
            ? "Too many tries. Wait a few minutes and try again."
            : error.code === "email_not_confirmed"
              ? "This email isn't confirmed yet. Open the link in the confirmation email, then sign in."
              : "Wrong email or password.",
      });
      return;
    }
    router.replace(next);
    router.refresh();
  }

  async function forgot() {
    if (!db) return;
    if (!EMAIL.test(email.trim())) return setMsg({ ok: false, text: "Type your email above first, then tap “Forgot password?”." });
    setBusy(true);
    const { error } = await db.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent("/admin/password")}`,
    });
    setBusy(false);
    setMsg(error ? { ok: false, text: "Couldn't send the reset email. Try again in a minute." } : { ok: true, text: "If that email is on the team, a reset link is on its way. Open it in this browser." });
  }

  return (
    <section className="adm-card adm-login">
      <h1>Sign in to the admin</h1>
      <p className="muted">For the INDYUG team: orders, stock, prices, coupons and deliveries.</p>
      {signedInAs && (
        <p className="notice" role="status">
          You&apos;re signed in as {signedInAs}, but that account isn&apos;t on the team. Sign in with your team email below.
        </p>
      )}
      <form onSubmit={submit} noValidate className="adm-login-form">
        <label htmlFor="a-email">Email</label>
        <input
          id="a-email"
          type="email"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@indyug.in"
          required
        />
        <label htmlFor="a-pass">Password</label>
        <div className="adm-pass">
          <input
            id="a-pass"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button type="button" className="link-btn" onClick={() => setShow(!show)} aria-pressed={show}>
            {show ? "Hide" : "Show"}
          </button>
        </div>
        {msg && (
          <p className={`notice ${msg.ok ? "" : "err"}`} role={msg.ok ? "status" : "alert"}>
            {msg.text}
          </p>
        )}
        <button className="btn btn-primary adm-btn" type="submit" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
        <button type="button" className="link-btn" onClick={forgot} disabled={busy}>
          Forgot password?
        </button>
      </form>
      <p className="muted" style={{ fontSize: 14 }}>
        New to the team? Ask the owner to add your email under Team &amp; settings. <Link href="/">Back to the shop</Link>
      </p>
    </section>
  );
}
