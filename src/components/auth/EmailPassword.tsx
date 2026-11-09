"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { afterPasswordSignInAction } from "@/app/[lang]/(store)/account/actions";
import { useHref, useLang } from "@/components/LangProvider";
import { passwordAuth } from "@/i18n/account";
import { browserClient } from "@/lib/supabase/browser";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
type Mode = "signin" | "signup" | "forgot";

/**
 * Email + password: sign in, create an account (Supabase emails a confirmation link when "Confirm email" is on),
 * or get a reset link. Links land on /auth/callback. Supabase sends these through the SMTP set in Supabase Auth.
 */
export function EmailPassword({ next }: { next: string }) {
  const db = browserClient();
  const lang = useLang();
  const href = useHref();
  const t = passwordAuth[lang];
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [offers, setOffers] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const callback = (to: string) =>
    `${location.origin}/auth/callback?next=${encodeURIComponent(to)}`;
  const errorText = (e: { status?: number; code?: string; message: string }) =>
    e.status === 429 || /rate/i.test(e.message)
      ? t.tooMany
      : e.code === "email_not_confirmed"
        ? t.notConfirmed
        : e.code === "invalid_credentials"
          ? t.wrong
          : e.code === "user_already_exists" ||
              /already registered/i.test(e.message)
            ? t.exists
            : t.failed;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!db) return;
    const to = email.trim().toLowerCase();
    if (!EMAIL.test(to)) return setMsg({ ok: false, text: t.badEmail });
    if (mode !== "forgot" && password.length < 8)
      return setMsg({ ok: false, text: t.shortPassword });
    if (mode === "signup" && name.trim().length < 2)
      return setMsg({ ok: false, text: t.needName });
    setBusy(true);
    setMsg(null);
    try {
      if (mode === "forgot") {
        const { error } = await db.auth.resetPasswordForEmail(to, {
          redirectTo: callback(href("/account/password")),
        });
        if (error && (error.status === 429 || /rate/i.test(error.message)))
          return setMsg({ ok: false, text: t.tooMany });
        return setMsg({ ok: true, text: t.resetSent(to) }); // same answer whether or not the account exists
      }
      if (mode === "signin") {
        const { error } = await db.auth.signInWithPassword({
          email: to,
          password,
        });
        if (error) return setMsg({ ok: false, text: errorText(error) });
        await afterPasswordSignInAction(lang);
        router.replace(next);
        router.refresh();
        return;
      }
      const { data, error } = await db.auth.signUp({
        email: to,
        password,
        options: {
          emailRedirectTo: callback(next),
          data: { full_name: name.trim(), offers },
        },
      });
      if (error) return setMsg({ ok: false, text: errorText(error) });
      // With "Confirm email" on there is no session yet, and an existing address returns a user with no identities.
      if (data.user && !data.user.identities?.length)
        return setMsg({ ok: false, text: t.exists });
      if (!data.session) return setMsg({ ok: true, text: t.checkInbox(to) });
      await afterPasswordSignInAction(lang, offers);
      router.replace(next);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  const tab = (m: Mode, label: string) => (
    <button
      type="button"
      className={`btn ${mode === m ? "btn-primary" : "btn-ghost"}`}
      aria-pressed={mode === m}
      onClick={() => (setMode(m), setMsg(null))}
    >
      {label}
    </button>
  );

  return (
    <form
      onSubmit={submit}
      style={{ display: "grid", gap: 12, margin: 0 }}
      noValidate
    >
      {mode !== "forgot" && (
        <div style={{ display: "flex", gap: 8 }} role="group">
          {tab("signin", t.signIn)}
          {tab("signup", t.create)}
        </div>
      )}
      {mode === "signup" && (
        <div className="field">
          <label htmlFor="pw-name">{t.name}</label>
          <input
            id="pw-name"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            required
          />
        </div>
      )}
      <div className="field">
        <label htmlFor="pw-email">{t.email}</label>
        <input
          id="pw-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </div>
      {mode !== "forgot" && (
        <div className="field">
          <label htmlFor="pw-pass">{t.password}</label>
          <input
            id="pw-pass"
            type="password"
            autoComplete={
              mode === "signup" ? "new-password" : "current-password"
            }
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {mode === "signup" && <small>{t.passwordHint}</small>}
        </div>
      )}
      {mode === "signup" && (
        <label
          style={{
            display: "flex",
            gap: 8,
            alignItems: "flex-start",
            fontSize: 14,
          }}
        >
          <input
            type="checkbox"
            checked={offers}
            onChange={(e) => setOffers(e.target.checked)}
          />
          <span>{t.offers}</span>
        </label>
      )}
      <button
        className="btn btn-primary btn-block"
        type="submit"
        disabled={busy}
      >
        {busy
          ? t.busy
          : mode === "signin"
            ? t.signIn
            : mode === "signup"
              ? t.create
              : t.sendReset}
      </button>
      {mode === "signin" && (
        <button
          type="button"
          className="link-btn"
          style={{ justifySelf: "start" }}
          onClick={() => (setMode("forgot"), setMsg(null))}
        >
          {t.forgot}
        </button>
      )}
      {mode === "forgot" && (
        <button
          type="button"
          className="link-btn"
          style={{ justifySelf: "start" }}
          onClick={() => (setMode("signin"), setMsg(null))}
        >
          {t.back}
        </button>
      )}
      {msg && (
        <p
          className={`check-result ${msg.ok ? "ok" : "no"}`}
          role="status"
          style={{ margin: 0 }}
        >
          {msg.text}
        </p>
      )}
    </form>
  );
}
