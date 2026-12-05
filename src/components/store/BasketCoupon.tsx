"use client";

import { useEffect, useState } from "react";
import { checkCouponAction, type CouponCheck } from "@/app/[lang]/(store)/checkout/actions";
import { useLang } from "@/components/LangProvider";
import { checkout } from "@/i18n/checkout";
import { savedCoupon, saveCoupon } from "@/lib/saved-coupon";
import type { CartLineInput } from "@/lib/pricing";

/** Coupon box in the basket drawer. The saving shown here is re-checked whenever the basket changes. */
export function BasketCoupon({ lines, onChange }: { lines: CartLineInput[]; onChange: (c: CouponCheck | null) => void }) {
  const lang = useLang();
  const t = checkout[lang];
  const [input, setInput] = useState("");
  const [result, setResult] = useState<CouponCheck | null>(null);
  const [busy, setBusy] = useState(false);
  const basketKey = JSON.stringify(lines.map((l) => [l.slug, l.size, l.qty]));

  async function check(code: string) {
    setBusy(true);
    const r = await checkCouponAction(code, lines, "", lang).catch(() => ({ ok: false as const, message: t.networkError }));
    setBusy(false);
    setResult(r);
    onChange(r.ok ? r : null);
    saveCoupon(r.ok ? r.code : null);
  }

  // re-apply a code kept from earlier, and re-price it when quantities change (debounced: stepper clicks come in bursts)
  useEffect(() => {
    const code = savedCoupon();
    if (!code || !lines.length) return;
    const id = window.setTimeout(() => check(code), 500);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-run only when the basket itself changes
  }, [basketKey]);

  if (result?.ok)
    return (
      <div className="bk-coupon on">
        <span>
          <b>{result.code}</b> {result.message}
        </span>
        <button
          type="button"
          className="link-btn"
          onClick={() => {
            setResult(null);
            setInput("");
            onChange(null);
            saveCoupon(null);
          }}
        >
          {t.removeCoupon}
        </button>
      </div>
    );

  return (
    <form
      className="bk-coupon"
      onSubmit={(e) => {
        e.preventDefault();
        if (input.trim()) check(input);
      }}
    >
      <label className="sr-only" htmlFor="bk-coupon">
        {t.haveCoupon}
      </label>
      <input
        id="bk-coupon"
        placeholder={t.haveCoupon}
        autoCapitalize="characters"
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="done"
        value={input}
        onChange={(e) => setInput(e.target.value.toUpperCase().replace(/\s/g, ""))}
        aria-describedby={result ? "bk-coupon-msg" : undefined}
      />
      <button className="btn btn-ghost btn-sm" type="submit" disabled={busy || !input.trim()}>
        {t.apply}
      </button>
      {result && !result.ok && (
        <p id="bk-coupon-msg" className="check-result no" aria-live="polite">
          {result.message}
        </p>
      )}
    </form>
  );
}
