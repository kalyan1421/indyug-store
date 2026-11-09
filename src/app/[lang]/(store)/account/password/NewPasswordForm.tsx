"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useHref, useLang } from "@/components/LangProvider";
import { passwordAuth } from "@/i18n/account";
import { browserClient } from "@/lib/supabase/browser";

export function NewPasswordForm() {
  const t = passwordAuth[useLang()];
  const href = useHref();
  const router = useRouter();
  const db = browserClient();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!db) return;
    if (password.length < 8) return setMsg({ ok: false, text: t.shortPassword });
    setBusy(true);
    const { error } = await db.auth.updateUser({ password });
    setBusy(false);
    if (error) return setMsg({ ok: false, text: error.status === 401 || /session/i.test(error.message) ? t.signInFirst : t.failed });
    setMsg({ ok: true, text: t.passwordSaved });
    router.replace(href("/account"));
  }

  return (
    <form className="card" onSubmit={save} style={{ padding: 24, display: "grid", gap: 12, maxWidth: 520 }} noValidate>
      <div className="field">
        <label htmlFor="new-pass">{t.newPassword}</label>
        <input id="new-pass" type="password" autoComplete="new-password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required />
        <small>{t.passwordHint}</small>
      </div>
      <button className="btn btn-primary" type="submit" disabled={busy}>
        {busy ? t.busy : t.savePassword}
      </button>
      {msg && (
        <p className={`check-result ${msg.ok ? "ok" : "no"}`} role="status" style={{ margin: 0 }}>
          {msg.text}
        </p>
      )}
    </form>
  );
}
