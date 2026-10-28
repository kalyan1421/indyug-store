"use client";

import { useState } from "react";
import { normalisePhone } from "@/lib/orders";
import { browserClient } from "@/lib/supabase/browser";

/**
 * Mobile number → 6-digit SMS code. mode "signin" signs in (or signs up);
 * mode "add" attaches a verified mobile to an account that signed in with Google.
 * SMS goes through the provider set in Supabase Auth (needs DLT registration in India).
 */
export function PhoneOtp({ mode, onVerified }: { mode: "signin" | "add"; onVerified: () => void | Promise<void> }) {
  const db = browserClient();
  const [phone, setPhone] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [cooldown, setCooldown] = useState(0);

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    if (!db) return;
    const p = normalisePhone(phone);
    if (!p) return setMsg({ ok: false, text: "Enter a 10-digit Indian mobile number." });
    setBusy(true);
    setMsg(null);
    const { error } = mode === "signin" ? await db.auth.signInWithOtp({ phone: p }) : await db.auth.updateUser({ phone: p });
    setBusy(false);
    if (error) return setMsg({ ok: false, text: error.message.includes("rate") ? "Too many tries. Please wait a minute." : "Couldn't send the code. Check the number and try again." });
    setSentTo(p);
    setMsg({ ok: true, text: `Code sent to ${p.replace("+91", "")}.` });
    setCooldown(30);
    const t = setInterval(() => setCooldown((c) => (c <= 1 ? (clearInterval(t), 0) : c - 1)), 1000);
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    if (!db || !sentTo) return;
    if (!/^\d{6}$/.test(code)) return setMsg({ ok: false, text: "Enter the 6-digit code." });
    setBusy(true);
    const { error } = await db.auth.verifyOtp({ phone: sentTo, token: code, type: mode === "signin" ? "sms" : "phone_change" });
    if (error) {
      setBusy(false);
      return setMsg({ ok: false, text: "That code didn't match or has expired." });
    }
    await onVerified();
    setBusy(false);
  }

  if (!sentTo)
    return (
      <form className="checker" style={{ margin: 0 }} onSubmit={send}>
        <label className="sr-only" htmlFor="otp-phone">
          Mobile number
        </label>
        <input id="otp-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="10-digit mobile number" value={phone} onChange={(e) => setPhone(e.target.value)} required />
        <button className="btn btn-primary" type="submit" disabled={busy}>
          {busy ? "Sending…" : "Send code"}
        </button>
        {msg && (
          <p className={`check-result ${msg.ok ? "ok" : "no"}`} role="status" style={{ flexBasis: "100%" }}>
            {msg.text}
          </p>
        )}
      </form>
    );

  return (
    <form className="checker" style={{ margin: 0, flexWrap: "wrap" }} onSubmit={verify}>
      <label className="sr-only" htmlFor="otp-code">
        6-digit code
      </label>
      <input
        id="otp-code"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        placeholder="6-digit code"
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
        required
      />
      <button className="btn btn-primary" type="submit" disabled={busy}>
        {busy ? "Checking…" : "Verify"}
      </button>
      <p className={`check-result ${msg?.ok === false ? "no" : "ok"}`} role="status" style={{ flexBasis: "100%", margin: "8px 0 0" }}>
        {msg?.text}{" "}
        <button type="button" className="link-btn" disabled={cooldown > 0 || busy} onClick={() => send()}>
          {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
        </button>{" "}
        ·{" "}
        <button type="button" className="link-btn" onClick={() => (setSentTo(null), setCode(""), setMsg(null))}>
          Change number
        </button>
      </p>
    </form>
  );
}
