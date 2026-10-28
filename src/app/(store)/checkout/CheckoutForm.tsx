"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { useCart } from "@/components/store/CartProvider";
import { SITE } from "@/lib/brand";
import { gaItem, rupees, track } from "@/lib/analytics";
import { waLink } from "@/lib/format";
import { packImage } from "@/lib/images";
import { SLOTS, type FieldErrors, type PaymentChoice } from "@/lib/orders";
import { quote } from "@/lib/pricing";
import { inr, PACK_SIZES } from "@/lib/sizes";
import { checkCouponAction, checkoutProfileAction, confirmPaymentAction, placeOrderAction, type CheckoutProfile, type CouponCheck } from "./actions";
import { LocateButton, type Located } from "./LocateButton";
import { openRazorpay, type RazorpayHandle } from "./razorpay-client";

const SAVED = "indyug_checkout"; // remembers name, phone and address on this device
type Pending = { orderId: string; number: string; razorpay: Parameters<typeof openRazorpay>[0] };

export function CheckoutForm({ onlineAvailable }: { onlineAvailable: boolean }) {
  const router = useRouter();
  const { catalog, lines, clear } = useCart();
  const formRef = useRef<HTMLFormElement>(null);
  const [pincode, setPincode] = useState("");
  const [slot, setSlot] = useState<string>(SLOTS[0]);
  const [payment, setPayment] = useState<PaymentChoice>(onlineAvailable ? "online" : "cod");
  const [coupon, setCoupon] = useState<CouponCheck | null>(null);
  const [couponInput, setCouponInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<{ text: string; whatsapp?: boolean } | null>(null);
  const [pending, setPending] = useState<Pending | null>(null); // online order created, payment not finished
  const rzp = useRef<RazorpayHandle | null>(null);
  const [account, setAccount] = useState<CheckoutProfile | null>(null);
  const [saveAddress, setSaveAddress] = useState(true);
  const [located, setLocated] = useState<Located | null>(null); // delivery pin from "Use my current location"

  function applyLocation(l: Located) {
    const f = formRef.current;
    if (!f) return;
    const box = f.elements.namedItem("address") as HTMLTextAreaElement;
    if (l.address && (!box.value.trim() || window.confirm(`Replace the address you typed with:\n${l.address}?`))) {
      box.value = l.address;
      box.focus();
      box.setSelectionRange(0, 0); // house / flat number goes first
    }
    if (l.pincode) setPincode(l.pincode);
    setLocated(l);
  }

  // The form mounts only once the basket has loaded from this device (the server renders an empty basket).
  const formShown = lines.length > 0;

  // Prefill from the last order on this device (DOM only, so no extra renders), then from the account.
  useEffect(() => {
    if (!formShown) return;
    try {
      const saved = JSON.parse(localStorage.getItem(SAVED) || "{}");
      const f = formRef.current;
      if (!f) return;
      for (const k of ["name", "phone", "email", "address", "landmark", "pincode"] as const) {
        const el = f.elements.namedItem(k) as HTMLInputElement | null;
        if (el && saved[k] && !el.value) el.value = saved[k];
      }
      if (saved.pincode) setPincodeLater(saved.pincode);
    } catch {
      /* storage blocked */
    }
    function setPincodeLater(pin: string) {
      queueMicrotask(() => setPincode(pin));
    }
    // Signed in? Their default address wins over what this device remembered.
    checkoutProfileAction()
      .then((p) => {
        const f = formRef.current;
        if (!p || !f) return;
        setAccount(p);
        const put = (k: string, v: string | null | undefined) => {
          const el = f.elements.namedItem(k) as HTMLInputElement | null;
          if (el && v) el.value = v;
        };
        const a = p.address;
        put("name", a?.name ?? p.name);
        put("phone", (a?.phone ?? p.phone).replace(/^\+91/, ""));
        put("email", p.email);
        if (a) {
          put("address", a.address);
          put("landmark", a.landmark);
          setPincode(a.pincode);
        }
      })
      .catch(() => {});
  }, [formShown]);

  // GA4: the shopper reached checkout with something in the basket (once per visit to the page).
  const began = useRef(false);
  useEffect(() => {
    if (!formShown || began.current) return;
    began.current = true;
    const t = quote({ lines }, { catalog });
    track("begin_checkout", { currency: "INR", value: rupees(t.merchandisePaise), items: t.lines.map((l) => gaItem(l.slug, l.name, l.size, l.unitPaise, l.qty)) });
  }, [formShown, lines, catalog]);

  // After a failed submit, move focus to the first field that needs fixing.
  useEffect(() => {
    if (Object.keys(errors).length) formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [errors]);

  const q = quote({ lines, pincode }, { catalog });
  const couponOff = coupon?.ok ? coupon.discountPaise : 0;
  const afterCoupon = q.merchandisePaise - couponOff;
  const deliveryFee = q.zone && q.lines.length && afterCoupon < catalog.settings.freeDeliveryOverPaise ? q.zone.feePaise : 0;
  const total = afterCoupon + deliveryFee;
  const codBlocked = q.zone?.codOk === false ? "Cash on delivery isn't available for this pincode." : total > catalog.settings.codLimitPaise ? `Cash on delivery is available up to ${inr(catalog.settings.codLimitPaise)}.` : null;
  const basketText =
    "Hi INDYUG, I'd like to order:\n" + q.lines.map((l) => `• ${l.name} ${PACK_SIZES[l.size].label} × ${l.qty}`).join("\n") + `\nTotal about ${inr(total)}`;

  async function pay(p: Pending) {
    setMessage(null);
    try {
      rzp.current = await openRazorpay(p.razorpay, {
        onSuccess: async (resp) => {
          setBusy(true);
          const r = await confirmPaymentAction(resp);
          if (r.ok) {
            clear();
            router.push(`/order/${p.orderId}`);
          } else {
            setBusy(false);
            setMessage({ text: r.message ?? "Payment failed." });
          }
        },
        onDismiss: () =>
          setMessage({ text: `Payment not finished. Order ${p.number} is saved; pay now, or WhatsApp us to switch it to cash on delivery.` }),
        onFailed: (reason) => setMessage({ text: `Payment failed: ${reason}. You can try again.` }),
      });
    } catch {
      setMessage({ text: "Couldn't open the payment window. Check your connection and try again." });
    }
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return pay(pending);
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "");
    const input = {
      lines,
      name: get("name"),
      phone: get("phone"),
      email: get("email"),
      address: get("address"),
      landmark: get("landmark"),
      pincode,
      slot,
      notes: get("notes"),
      couponCode: coupon?.ok ? coupon.code : undefined,
      payment,
      lat: located?.pin.lat,
      lng: located?.pin.lng,
    };
    setBusy(true);
    setErrors({});
    setMessage(null);
    track("add_payment_info", { currency: "INR", value: rupees(total), payment_type: payment === "cod" ? "Cash on delivery" : "Razorpay" });
    const r = await placeOrderAction(input, { saveAddress: !!account && !account.hasAddresses && saveAddress });
    if (!r.ok) {
      setBusy(false);
      setErrors(r.errors ?? {});
      setMessage({ text: r.message, whatsapp: /WhatsApp/.test(r.message) });
      return;
    }
    try {
      localStorage.setItem(SAVED, JSON.stringify({ name: input.name, phone: input.phone, email: input.email, address: input.address, landmark: input.landmark, pincode }));
    } catch {
      /* storage blocked */
    }
    if (r.payment === "cod") {
      clear();
      router.push(`/order/${r.orderId}`);
      return;
    }
    const p = { orderId: r.orderId, number: r.number, razorpay: r.razorpay };
    setPending(p);
    setBusy(false);
    pay(p);
  }

  if (!q.lines.length && !busy)
    return (
      <div className="wrap" style={{ paddingBottom: 72 }}>
        <div className="empty">
          <b>Your basket is empty.</b>
          <p className="muted">Add an oil to check out.</p>
          <Link className="btn btn-primary" href="/shop">
            Shop oils
          </Link>
        </div>
      </div>
    );

  const field = (name: keyof FieldErrors) => ({ "aria-invalid": errors[name] ? true : undefined, "aria-describedby": errors[name] ? `${name}-err` : undefined });
  const err = (name: keyof FieldErrors) =>
    errors[name] && (
      <span className="err" id={`${name}-err`}>
        {errors[name]}
      </span>
    );

  return (
    <div className="wrap checkout">
      <form className="form-grid" ref={formRef} onSubmit={submit} noValidate>
        <p className="muted" style={{ margin: 0, fontSize: 15 }}>
          {account ? (
            <>
              Signed in as {account.name || account.phone.replace(/^\+91/, "") || account.email}. This order will be saved to{" "}
              <Link href="/account">your account</Link>.
            </>
          ) : (
            <>
              No account needed. <Link href="/login?next=/checkout">Sign in</Link> to use a saved address (optional).
            </>
          )}
        </p>
        <fieldset disabled={!!pending}>
          <legend>Your details</legend>
          <div className="form-grid two">
            <div className="field">
              <label htmlFor="c-name">Full name</label>
              <input id="c-name" name="name" autoComplete="name" required {...field("name")} />
              {err("name")}
            </div>
            <div className="field">
              <label htmlFor="c-phone">Mobile number</label>
              <input id="c-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="10-digit number" required {...field("phone")} />
              <small>We confirm the order on WhatsApp.</small>
              {err("phone")}
            </div>
            <div className="field full">
              <label htmlFor="c-email">Email (optional, for the receipt)</label>
              <input id="c-email" name="email" type="email" autoComplete="email" {...field("email")} />
              {err("email")}
            </div>
          </div>
        </fieldset>
        <fieldset disabled={!!pending}>
          <legend>Address</legend>
          <div className="form-grid two">
            <div className="field full">
              <LocateButton onLocated={applyLocation} />
              {located && (
                <p className={`pin-note${located.nearHyderabad ? "" : " far"}`} role="status">
                  {located.nearHyderabad
                    ? `📍 Location pinned (within about ${Math.max(located.accuracy, 10)} m). Our delivery person gets directions to this spot.`
                    : "📍 This location looks outside Hyderabad. Check the pincode below."}{" "}
                  {!located.address && "We couldn't read the street name, so please type it. "}
                  <button type="button" className="link-btn" onClick={() => setLocated(null)}>
                    Remove pin
                  </button>
                </p>
              )}
            </div>
            <div className="field full">
              <label htmlFor="c-addr">House, street and area</label>
              <textarea
                id="c-addr"
                name="address"
                autoComplete="street-address"
                required
                placeholder={located ? "Add your flat or house number first" : undefined}
                {...field("address")}
              />
              {located && <small>Add your flat or house number at the start.</small>}
              {err("address")}
            </div>
            <div className="field">
              <label htmlFor="c-landmark">Landmark (optional)</label>
              <input id="c-landmark" name="landmark" />
            </div>
            <div className="field">
              <label htmlFor="c-pin">Pincode</label>
              <input
                id="c-pin"
                name="pincode"
                inputMode="numeric"
                maxLength={6}
                autoComplete="postal-code"
                required
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                {...field("pincode")}
              />
              <small>{q.zone ? `${q.zone.area} · delivery ${q.zone.days}` : pincode.length === 6 ? "We don't deliver here yet." : "We deliver across L.B. Nagar and nearby."}</small>
              {err("pincode")}
            </div>
            {account && !account.hasAddresses && (
              <label className="full" style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 15 }}>
                <input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} /> Save this address to my account
              </label>
            )}
          </div>
        </fieldset>
        <fieldset disabled={!!pending}>
          <legend>Delivery slot</legend>
          <div className="slots filter-pills" role="radiogroup" aria-label="Delivery slot">
            {SLOTS.map((s) => (
              <button key={s} className="pill" type="button" role="radio" aria-checked={slot === s} onClick={() => setSlot(s)}>
                {s}
              </button>
            ))}
          </div>
          {err("slot")}
        </fieldset>
        <fieldset disabled={!!pending}>
          <legend>Payment</legend>
          <div className="pay-opts">
            <label className="pay-opt" aria-disabled={!onlineAvailable}>
              <input type="radio" name="pay" value="online" checked={payment === "online"} disabled={!onlineAvailable} onChange={() => setPayment("online")} />
              <div>
                Pay now: UPI, card or netbanking
                <span>{onlineAvailable ? "Secure Razorpay checkout. Your order is confirmed as soon as the payment goes through." : "Coming soon. Choose cash on delivery for now."}</span>
              </div>
            </label>
            <label className="pay-opt" aria-disabled={!!codBlocked}>
              <input type="radio" name="pay" value="cod" checked={payment === "cod"} disabled={!!codBlocked && onlineAvailable} onChange={() => setPayment("cod")} />
              <div>
                Cash on delivery
                <span>{codBlocked ?? `Pay our delivery person in cash or UPI at the door. Up to ${inr(catalog.settings.codLimitPaise)}.`}</span>
              </div>
            </label>
          </div>
          {err("payment")}
        </fieldset>
        <div className="field">
          <label htmlFor="c-notes">Notes for the delivery person (optional)</label>
          <input id="c-notes" name="notes" disabled={!!pending} />
        </div>
        {message && (
          <div className="notice err" role="alert">
            {message.text}{" "}
            {message.whatsapp && (
              <a className="btn btn-wa" style={{ marginTop: 10 }} href={waLink(SITE.whatsapp, basketText)} rel="noopener">
                <Icon name="wa" /> Send basket on WhatsApp
              </a>
            )}
          </div>
        )}
        <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
          {busy ? "Placing order…" : pending ? `Pay ${inr(total)} for ${pending.number}` : payment === "online" ? `Pay ${inr(total)}` : `Place order · ${inr(total)}`}
        </button>
        <p className="muted" style={{ fontSize: 14, margin: 0 }}>
          By ordering you agree to our <Link href="/policies">delivery and returns policy</Link>.
        </p>
      </form>

      <aside className="summary" aria-labelledby="sum-title">
        <h2 id="sum-title" style={{ fontSize: 26 }}>
          Order summary
        </h2>
        <div>
          {q.lines.map((l) => {
            const product = catalog.products.find((p) => p.slug === l.slug)!;
            return (
              <div className="line-item" key={`${l.slug}-${l.size}`}>
                <div className="thumb" style={{ "--c": product.tint } as React.CSSProperties}>
                  <Image src={packImage(product, l.size, true)} alt="" width={64} height={64} sizes="64px" />
                </div>
                <div>
                  <b>{l.name}</b>
                  <span className="muted">
                    {PACK_SIZES[l.size].label} × {l.qty}
                  </span>
                </div>
                <b style={{ fontVariantNumeric: "tabular-nums" }}>{inr(l.grossPaise)}</b>
              </div>
            );
          })}
        </div>
        {!pending && (
          <>
            <form
              className="checker"
              style={{ margin: 0 }}
              onSubmit={async (e) => {
                e.preventDefault();
                setCoupon(await checkCouponAction(couponInput, lines, pincode));
              }}
            >
              <label className="sr-only" htmlFor="coupon">
                Coupon code
              </label>
              <input id="coupon" placeholder="Coupon code" autoCapitalize="characters" value={couponInput} onChange={(e) => setCouponInput(e.target.value)} />
              <button className="btn btn-ghost" type="submit">
                Apply
              </button>
            </form>
            {coupon && (
              <p className={`check-result ${coupon.ok ? "ok" : "no"}`} aria-live="polite" style={{ margin: 0 }}>
                {coupon.message}
              </p>
            )}
          </>
        )}
        <div className="totals">
          <div>
            <span>Subtotal</span>
            <span>{inr(q.subtotalPaise)}</span>
          </div>
          {q.bundleDiscountPaise > 0 && (
            <div style={{ color: "var(--ok)" }}>
              <span>Bundle savings</span>
              <span>− {inr(q.bundleDiscountPaise)}</span>
            </div>
          )}
          {couponOff > 0 && coupon?.ok && (
            <div style={{ color: "var(--ok)" }}>
              <span>Coupon {coupon.code}</span>
              <span>− {inr(couponOff)}</span>
            </div>
          )}
          <div>
            <span>Delivery</span>
            <span>{q.zone ? (deliveryFee ? inr(deliveryFee) : "Free") : "Enter pincode"}</span>
          </div>
          <div className="grand">
            <span>Total</span>
            <span>{inr(total)}</span>
          </div>
        </div>
        <p className="muted" style={{ fontSize: 13, margin: 0 }}>
          Prices are checked again when you place the order.
        </p>
      </aside>
    </div>
  );
}
