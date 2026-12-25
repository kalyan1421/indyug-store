"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/browser";

/** Choose a new password for the signed-in team member, then go on to the admin. */
export function AdminPassword({ who }: { who: string }) {
  const db = browserClient();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!db) return;
    if (password.length < 8) return setError("Use at least 8 characters.");
    setBusy(true);
    setError(null);
    const { error } = await db.auth.updateUser({ password });
    if (error) {
      setBusy(false);
      return setError(
        error.code === "same_password"
          ? "That's your current password. Choose a different one."
          : error.code === "weak_password"
            ? "That password is too easy to guess. Try a longer one."
            : error.status === 401 || /session/i.test(error.message)
              ? "This link has expired. Go back to the sign-in page and ask for a new one."
              : "Couldn't save the password. Please try again.",
      );
    }
    router.replace("/admin");
    router.refresh();
  }

  return (
    <section className="adm-card adm-login">
      <h1>Choose a new password</h1>
      <p className="muted">For {who}.</p>
      <form onSubmit={save} noValidate className="adm-login-form">
        <input type="hidden" name="username" autoComplete="username" value={who} readOnly />
        <label htmlFor="a-new">New password</label>
        <div className="adm-pass">
          <input id="a-new" type={show ? "text" : "password"} autoComplete="new-password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button type="button" className="link-btn" onClick={() => setShow(!show)} aria-pressed={show}>
            {show ? "Hide" : "Show"}
          </button>
        </div>
        <small className="muted">At least 8 characters.</small>
        {error && (
          <p className="notice err" role="alert">
            {error}
          </p>
        )}
        <button className="btn btn-primary adm-btn" type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save and open the admin"}
        </button>
      </form>
    </section>
  );
}
