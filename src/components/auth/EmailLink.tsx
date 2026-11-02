"use client";

import { useState } from "react";
import { useLang } from "@/components/LangProvider";
import { emailLink } from "@/i18n/account";
import { browserClient } from "@/lib/supabase/browser";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Email → one-tap sign-in link (signs up on first use). The link lands on /auth/callback, which claims
 * guest orders placed with the same email. Supabase sends it through the SMTP set in Supabase Auth (Resend).
 */
export function EmailLink({ next }: { next: string }) {
  const db = browserClient();
  const t = emailLink[useLang()];
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [cooldown, setCooldown] = useState(0);

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    if (!db) return;
    const to = email.trim().toLowerCase();
    if (!EMAIL.test(to)) return setMsg({ ok: false, text: t.badEmail });
    setBusy(true);
    setMsg(null);
    const { error } = await db.auth.signInWithOtp({
      email: to,
      options: { emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    setBusy(false);
    if (error) return setMsg({ ok: false, text: error.status === 429 || error.message.includes("rate") ? t.tooMany : t.sendFailed });
    setSentTo(to);
    setMsg({ ok: true, text: t.sentTo(to) });
    setCooldown(60);
    const timer = setInterval(() => setCooldown((c) => (c <= 1 ? (clearInterval(timer), 0) : c - 1)), 1000);
  }

  if (!sentTo)
    return (
      <form className="checker" style={{ margin: 0 }} onSubmit={send}>
        <label className="sr-only" htmlFor="login-email">
          {t.email}
        </label>
        <input
          id="login-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder={t.emailPlaceholder}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <button className="btn btn-primary" type="submit" disabled={busy}>
          {busy ? t.sending : t.send}
        </button>
        {msg && (
          <p className={`check-result ${msg.ok ? "ok" : "no"}`} role="status" style={{ flexBasis: "100%" }}>
            {msg.text}
          </p>
        )}
      </form>
    );

  return (
    <p className={`check-result ${msg?.ok === false ? "no" : "ok"}`} role="status" style={{ margin: 0 }}>
      {msg?.text} {t.checkSpam}{" "}
      <button type="button" className="link-btn" disabled={cooldown > 0 || busy} onClick={() => send()}>
        {cooldown > 0 ? t.resendIn(cooldown) : t.resend}
      </button>{" "}
      ·{" "}
      <button type="button" className="link-btn" onClick={() => (setSentTo(null), setMsg(null))}>
        {t.change}
      </button>
    </p>
  );
}
