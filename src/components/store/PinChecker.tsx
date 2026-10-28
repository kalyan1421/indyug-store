"use client";

import { useId, useState } from "react";
import { SITE } from "@/lib/brand";
import { inr } from "@/lib/sizes";
import { useCart } from "./CartProvider";

type Variant = "hero" | "block" | "inline";

/** Pincode check against delivery zones. "block" also lists every served pincode. */
export function PinChecker({ variant = "block" }: { variant?: Variant }) {
  const { catalog } = useCart();
  const id = useId();
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const free = inr(catalog.settings.freeDeliveryOverPaise);

  function check(pin: string) {
    if (!/^\d{6}$/.test(pin)) return setResult({ ok: false, text: "Enter a 6-digit pincode." });
    const z = catalog.zones.find((x) => x.pincode === pin);
    if (!z) return setResult({ ok: false, text: `We don't deliver to ${pin} yet. WhatsApp ${SITE.phone} and we'll see what we can do.` });
    setResult({
      ok: true,
      text: `Yes, we deliver to ${z.area}: ${z.days}${z.feePaise ? `, ${inr(z.feePaise)} delivery (free over ${free})` : ", free delivery"}.`,
    });
  }

  const form = (
    <form
      className={`checker${variant === "hero" ? " pin-hero" : ""}`}
      style={variant === "block" ? undefined : { margin: 0 }}
      onSubmit={(e) => {
        e.preventDefault();
        check(String(new FormData(e.currentTarget).get("pin") ?? "").trim());
      }}
    >
      <label className={variant === "block" ? undefined : "sr-only"} htmlFor={id}>
        {variant === "block" ? "Check your pincode" : "Your pincode"}
      </label>
      <input
        id={id}
        name="pin"
        inputMode="numeric"
        pattern="[0-9]{6}"
        maxLength={6}
        autoComplete="postal-code"
        placeholder={variant === "inline" ? "Check delivery: your pincode" : variant === "hero" ? "Your pincode" : "e.g. 500074"}
        required
      />
      <button className={`btn ${variant === "inline" ? "btn-ghost" : "btn-gold"}`} type="submit">
        {variant === "hero" ? "Check delivery" : "Check"}
      </button>
    </form>
  );

  const out = (
    <p className={`check-result${result ? (result.ok ? " ok" : " no") : ""}`} aria-live="polite" style={variant === "hero" ? { margin: "-8px 0 0" } : undefined}>
      {result?.text}
    </p>
  );

  if (variant !== "block")
    return (
      <>
        {form}
        {out}
      </>
    );
  return (
    <div>
      {form}
      {out}
      <ul className="area-list">
        {catalog.zones.map((z) => (
          <li key={z.pincode}>
            <span>{z.pincode}</span>
            {z.area}
          </li>
        ))}
      </ul>
    </div>
  );
}
