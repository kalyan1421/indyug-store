"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { useHref, useLang } from "@/components/LangProvider";
import { BasketProblems } from "@/components/store/BasketProblems";
import { useCart } from "@/components/store/CartProvider";
import { checkout, errorsInLang, inLang } from "@/i18n/checkout";
import { SITE } from "@/lib/brand";
import { gaItem, rupees, track } from "@/lib/analytics";
import { waLink } from "@/lib/format";
import { heroCutout, packImage } from "@/lib/images";
import { SLOTS, validateCheckout, type FieldErrors, type PaymentChoice } from "@/lib/orders";
import { deliveryIsFree, quote } from "@/lib/pricing";
import { inr, litres, PACK_SIZES } from "@/lib/sizes";
import { savedCoupon, saveCoupon } from "@/lib/saved-coupon";
import { setUnpaidOrder, unpaidOrder } from "@/lib/unpaid-order";
import { switchToCodAction } from "../order/[id]/actions";
import { checkCouponAction, checkoutProfileAction, confirmPaymentAction, placeOrderAction, type CheckoutProfile, type CouponCheck } from "./actions";
import { LocateButton, type Located } from "./LocateButton";
import { openRazorpay, type RazorpayHandle } from "./razorpay-client";

const SAVED = "indyug_checkout"; // remembers name, phone and address on this device
type Pending = { orderId: string; number: string; razorpay: Parameters<typeof openRazorpay>[0] };

export function CheckoutForm({ onlineAvailable }: { onlineAvailable: boolean }) {
  const router = useRouter();
  const lang = useLang();
  const href = useHref();
  const t = checkout[lang];
  const { catalog, lines, clear } = useCart();
  const formRef = useRef<HTMLFormElement>(null);
  const [pincode, setPincode] = useState("");
  const [slot, setSlot] = useState<string>(SLOTS[0]);
  const [payment, setPayment] = useState<PaymentChoice>(onlineAvailable ? "online" : "cod");
  const [coupon, setCoupon] = useState<CouponCheck | null>(null);
  const [couponInput, setCouponInput] = useState("");
  const [couponBusy, setCouponBusy] = useState(false);
  const [sumOpen, setSumOpen] = useState(false); // phones: the order summary folds into a one-line total bar
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [refused, setRefused] = useState(0); // counts refused submits, so focus moves then and never while typing
  const [message, setMessage] = useState<{ text: string; whatsapp?: boolean } | null>(null);
  // Online order created, payment not finished. It belongs to the basket it was made from: if the basket changes
  // (header drawer, another tab), it no longer applies and the next submit places a new order for the new total.
  const [pendingFor, setPendingFor] = useState<{ p: Pending; basket: string } | null>(null);
  const basketKey = JSON.stringify(lines.map((l) => [l.slug, l.size, l.qty]));
  const pending = pendingFor && pendingFor.basket === basketKey ? pendingFor.p : null;
  const basketChanged = !!pendingFor && !pending;
  const rzp = useRef<RazorpayHandle | null>(null);
  const [account, setAccount] = useState<CheckoutProfile | null>(null);
  const [saveAddress, setSaveAddress] = useState(true);
  const [offers, setOffers] = useState(false); // opt-in only: never pre-ticked
  const [located, setLocated] = useState<Located | null>(null); // delivery pin from "Use my current location"

  // a coupon applied in the basket drawer carries over: fill it in and check it against this basket
  useEffect(() => {
    const code = savedCoupon();
    if (!code || !lines.length) return;
    checkCouponAction(code, lines, "", lang)
      .then((r) => {
        setCouponInput(code);
        setCoupon(r);
        if (!r.ok) saveCoupon(null);
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the basket has loaded
  }, [lines.length > 0]);

  function applyLocation(l: Located) {
    const f = formRef.current;
    if (!f) return;
    const box = f.elements.namedItem("address") as HTMLTextAreaElement;
    if (l.address && (!box.value.trim() || window.confirm(t.replaceAddress(l.address)))) {
      box.value = l.address;
      box.focus();
      box.setSelectionRange(0, 0); // house / flat number goes first
    }
    if (l.pincode) setPincode(l.pincode);
    setErrors((was) => ({ ...was, address: l.address ? undefined : was.address, pincode: l.pincode ? undefined : was.pincode }));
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

  // After a refused submit, go to the first field that needs filling in.
  useEffect(() => {
    if (!refused) return;
    const el = formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]");
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: "center" });
  }, [refused]);

  const q = quote({ lines, pincode }, { catalog });
  const couponOff = coupon?.ok ? coupon.discountPaise : 0;
  const afterCoupon = q.merchandisePaise - couponOff;
  // The coupon is checked on the server, so the fee is worked out again here with it applied (same rule as pricing.ts).
  const deliveryFee = q.zone && q.lines.length && !deliveryIsFree(afterCoupon, q.volumeMl, catalog.settings) ? q.zone.feePaise : 0;
  const total = afterCoupon + deliveryFee;
  // What the shopper saves against the printed MRP.
  const mrpSaving = q.lines.reduce((sum, l) => {
    const v = catalog.products.find((p) => p.slug === l.slug)?.variants.find((x) => x.size === l.size);
    return sum + Math.max(0, ((v?.mrpPaise ?? 0) - l.unitPaise) * l.qty);
  }, 0);
  const codBlocked = q.zone?.codOk === false ? t.codNoPincode : total > catalog.settings.codLimitPaise ? t.codLimit(inr(catalog.settings.codLimitPaise)) : null;
  const basketText =
    "Hi INDYUG, I'd like to order:\n" + q.lines.map((l) => `• ${l.name} ${PACK_SIZES[l.size].label} × ${l.qty}`).join("\n") + `\nTotal about ${inr(total)}`;

  /** The order is in: empty the basket and show it. */
  function finish(orderId: string, query = "") {
    clear();
    saveCoupon(null);
    setUnpaidOrder(null);
    router.push(href(`/order/${orderId}`) + query);
  }

  /** Closed the payment window and would rather pay at the door: same order, no second one. */
  async function payAtDoor(p: Pending) {
    setBusy(true);
    setMessage(null);
    const r = await switchToCodAction(p.orderId, lang).catch(() => ({ ok: false as const, message: t.networkError }));
    if (r.ok) return finish(p.orderId);
    setBusy(false);
    setMessage({ text: r.message });
  }

  async function pay(p: Pending) {
    setMessage(null);
    try {
      rzp.current = await openRazorpay(p.razorpay, {
        onSuccess: async (resp) => {
          setBusy(true);
          const r = await confirmPaymentAction(resp, lang);
          if (r.ok) finish(p.orderId, r.status === "pending" ? "?paid=1" : "");
          else {
            setBusy(false);
            setMessage({ text: r.message ?? t.paymentFailed });
          }
        },
        onDismiss: () =>
          setMessage({ text: t.payNotFinished(p.number) }),
        onFailed: (reason) => setMessage({ text: t.payFailedReason(reason) }),
      });
    } catch {
      setMessage({ text: t.payWindow });
    }
  }

  function readForm(form: HTMLFormElement) {
    const f = new FormData(form);
    const get = (k: string) => String(f.get(k) ?? "");
    return {
      lines,
      name: get("name"),
      phone: get("phone"),
      email: get("email"),
      address: get("address"),
      landmark: get("landmark"),
      pincode: get("pincode"),
      slot,
      notes: get("notes"),
      couponCode: coupon?.ok ? coupon.code : undefined,
      payment,
      lat: located?.pin.lat,
      lng: located?.pin.lng,
    };
  }

  /** While fixing a marked field, its message goes away as soon as the field is right. */
  function recheck(e: React.FormEvent<HTMLFormElement>) {
    const k = (e.target as HTMLInputElement).name as keyof FieldErrors;
    if (errors[k] && !validateCheckout(readForm(e.currentTarget)).errors[k]) setErrors({ ...errors, [k]: undefined });
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return pay(pending);
    if (q.problems.length) {
      setMessage({ text: t.fixBasket });
      document.getElementById("co-problems")?.scrollIntoView({ block: "center" });
      return;
    }
    const input = readForm(e.currentTarget);
    // Name, mobile, pincode and address must be filled in before anything is sent. The server checks the same rules again.
    const { errors: missing } = validateCheckout(input);
    if (Object.keys(missing).length) {
      setErrors(errorsInLang(missing, lang) ?? {});
      setMessage(missing.lines ? { text: inLang(missing.lines, lang) } : null);
      setRefused((n) => n + 1);
      return;
    }
    setBusy(true);
    setErrors({});
    setMessage(null);
    track("add_payment_info", { currency: "INR", value: rupees(total), payment_type: payment === "cod" ? "Cash on delivery" : "Razorpay" });
    let r: Awaited<ReturnType<typeof placeOrderAction>>;
    try {
      r = await placeOrderAction(input, { saveAddress: !!account && !account.hasAddresses && saveAddress, offers: !!account && offers, lang, replaces: unpaidOrder() ?? undefined });
    } catch {
      // Network drop or a new deploy mid-checkout: free the button instead of leaving it on "Placing order…".
      setBusy(false);
      setMessage({ text: t.networkError, whatsapp: true });
      return;
    }
    if (!r.ok) {
      if (r.orderId) setUnpaidOrder(r.orderId);
      router.refresh(); // stock or a price may have moved since this page loaded: show the basket as it is now
      setBusy(false);
      setErrors(r.errors ?? {});
      if (r.errors) setRefused((n) => n + 1);
      setMessage({ text: r.message, whatsapp: /WhatsApp/.test(r.message) });
      return;
    }
    try {
      localStorage.setItem(SAVED, JSON.stringify({ name: input.name, phone: input.phone, email: input.email, address: input.address, landmark: input.landmark, pincode: input.pincode }));
    } catch {
      /* storage blocked */
    }
    if (r.payment === "cod") return finish(r.orderId);
    setUnpaidOrder(r.orderId);
    const p = { orderId: r.orderId, number: r.number, razorpay: r.razorpay };
    setPendingFor({ p, basket: basketKey });
    setBusy(false);
    pay(p);
  }

  if (!q.lines.length && !busy)
    return (
      <div className="wrap" style={{ paddingBottom: 72, display: "grid", gap: 16 }}>
        <BasketProblems />
        <div className="empty">
          <b>{q.problems.length ? t.nothingLeft : t.emptyTitle}</b>
          <p className="muted">{t.emptyText}</p>
          <Link className="btn btn-primary" href={href("/shop")}>
            {t.shopOils}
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

  // The marked fields by name, for the notice beside the button (the fields themselves may be off screen).
  const labels = { name: t.fullName, phone: t.mobile, email: t.emailShort, pincode: t.pincode, address: t.houseStreet };
  const toFix = (Object.keys(labels) as (keyof typeof labels)[]).filter((k) => errors[k]).map((k) => labels[k]);

  return (
    <div className="wrap checkout">
      <form className="form-grid" ref={formRef} onSubmit={submit} onInput={recheck} noValidate>
        <BasketProblems id="co-problems" />
        <p className="co-who">
          {account ? (
            <>
              {t.signedInBefore(account.name || account.phone.replace(/^\+91/, "") || account.email || "")}
              <Link href={href("/account")}>{t.signedInLink}</Link>
              {t.signedInAfter}
            </>
          ) : (
            <>
              {t.guestBefore}
              <Link href={`${href("/login")}?next=${encodeURIComponent(href("/checkout"))}`}>{t.guestLink}</Link>
              {t.guestAfter}
            </>
          )}
        </p>
        <p className="co-req">{t.requiredNote}</p>
        <fieldset disabled={!!pending}>
          <legend>{t.yourDetails}</legend>
          <div className="form-grid two">
            <div className="field">
              <label htmlFor="c-name">{t.fullName}</label>
              <input id="c-name" name="name" autoComplete="name" autoCapitalize="words" enterKeyHint="next" placeholder={t.namePh} required {...field("name")} />
              {err("name")}
            </div>
            <div className="field">
              <label htmlFor="c-phone">{t.mobile}</label>
              <div className="tel-in">
                <span aria-hidden="true">+91</span>
                <input
                  id="c-phone"
                  name="phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  enterKeyHint="next"
                  maxLength={10}
                  placeholder={t.tenDigit}
                  required
                  onInput={(e) => {
                    const el = e.currentTarget;
                    el.value = el.value.replace(/^\+?91(?=\d{10})/, "").replace(/\D/g, "").slice(0, 10);
                  }}
                  {...field("phone")}
                />
              </div>
              <small>{t.confirmOnWa}</small>
              {err("phone")}
            </div>
            <div className="field full">
              <label htmlFor="c-email">{t.email}</label>
              <input id="c-email" name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} {...field("email")} />
              {err("email")}
            </div>
          </div>
        </fieldset>
        <fieldset disabled={!!pending}>
          <legend>{t.address}</legend>
          <div className="form-grid two">
            <div className="field full">
              <LocateButton onLocated={applyLocation} />
              {located && (
                <p className={`pin-note${located.nearHyderabad ? "" : " far"}`} role="status">
                  {located.nearHyderabad
                    ? t.pinned(Math.max(located.accuracy, 10))
                    : t.farPin}{" "}
                  {!located.address && t.noStreet}
                  <button type="button" className="link-btn" onClick={() => setLocated(null)}>
                    {t.removePin}
                  </button>
                </p>
              )}
            </div>
            <div className="field full pin-field">
              <label htmlFor="c-pin">{t.pincode}</label>
              <input
                id="c-pin"
                name="pincode"
                inputMode="numeric"
                maxLength={6}
                autoComplete="postal-code"
                enterKeyHint="next"
                placeholder={t.pinPh}
                required
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                {...field("pincode")}
              />
              <small>{q.zone ? t.zoneLine(q.zone.area, q.zone.days) : pincode.length === 6 ? t.notServed : t.weDeliver}</small>
              {err("pincode")}
            </div>
            <div className="field full">
              <label htmlFor="c-addr">{t.houseStreet}</label>
              <textarea
                id="c-addr"
                name="address"
                autoComplete="street-address"
                required
                placeholder={located ? t.flatFirstPlaceholder : t.addrPh}
                rows={2}
                {...field("address")}
              />
              {located && <small>{t.flatFirstNote}</small>}
              {err("address")}
            </div>
            <div className="field full">
              <label htmlFor="c-landmark">{t.landmark}</label>
              <input id="c-landmark" name="landmark" placeholder={t.landmarkPh} enterKeyHint="next" />
            </div>
            {account && !account.hasAddresses && (
              <label className="full" style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 15 }}>
                <input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} /> {t.saveAddress}
              </label>
            )}
            {account && !account.offers && (
              <label className="full" style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 15 }}>
                <input type="checkbox" checked={offers} onChange={(e) => setOffers(e.target.checked)} /> {t.offers}
              </label>
            )}
          </div>
        </fieldset>
        <fieldset disabled={!!pending}>
          <legend>{t.slot}</legend>
          <div className="slots co-slots" role="radiogroup" aria-label={t.slot}>
            {SLOTS.map((s) => (
              <button key={s} className="co-slot" type="button" role="radio" aria-checked={slot === s} onClick={() => setSlot(s)}>
                {t.slots[s] ?? s}
              </button>
            ))}
          </div>
          {err("slot")}
        </fieldset>
        <fieldset disabled={!!pending}>
          <legend>{t.payment}</legend>
          <div className="pay-opts">
            <label className="pay-opt" aria-disabled={!onlineAvailable}>
              <input type="radio" name="pay" value="online" checked={payment === "online"} disabled={!onlineAvailable} onChange={() => setPayment("online")} />
              <div>
                {t.payNowTitle}
                <span>{onlineAvailable ? t.payNowOk : t.payNowSoon}</span>
              </div>
            </label>
            <label className="pay-opt" aria-disabled={!!codBlocked}>
              <input type="radio" name="pay" value="cod" checked={payment === "cod"} disabled={!!codBlocked && onlineAvailable} onChange={() => setPayment("cod")} />
              <div>
                {t.cod}
                <span>{codBlocked ?? t.codText(inr(catalog.settings.codLimitPaise))}</span>
              </div>
            </label>
          </div>
          {err("payment")}
        </fieldset>
        <details className="co-notes">
          <summary>{t.notes}</summary>
          <input id="c-notes" name="notes" aria-label={t.notes} disabled={!!pending} />
        </details>
        {!message && toFix.length > 0 && (
          <div className="notice err" role="alert">
            {t.fillIn(toFix.join(" · "))}
          </div>
        )}
        {message && (
          <div className="notice err" role="alert">
            {message.text}{" "}
            {message.whatsapp && (
              <a className="btn btn-wa" style={{ marginTop: 10 }} href={waLink(SITE.whatsapp, basketText)} rel="noopener">
                <Icon name="wa" /> {t.sendBasket}
              </a>
            )}
          </div>
        )}
        <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
          {busy ? t.placing : pending ? t.payFor(inr(pending.razorpay.amount), pending.number) : payment === "online" ? t.pay(inr(total)) : t.placeOrder(inr(total))}
        </button>
        {pending && !codBlocked && (
          <button className="btn btn-ghost btn-block" type="button" disabled={busy} onClick={() => payAtDoor(pending)}>
            {t.switchCod}
          </button>
        )}
        {basketChanged && (
          <p role="status" className="muted" style={{ fontSize: 14, margin: 0 }}>
            {t.basketChanged}
          </p>
        )}
        <p className="muted" style={{ fontSize: 14, margin: 0 }}>
          {t.agreeBefore}
          <Link href={href("/policies")}>{t.agreeLink}</Link>
          {t.agreeAfter}
        </p>
      </form>

      <aside className={`summary${sumOpen ? " open" : ""}`} aria-labelledby="sum-title">
        <button type="button" className="sum-toggle" aria-expanded={sumOpen} aria-controls="sum-body" onClick={() => setSumOpen(!sumOpen)}>
          <span>{t.orderTotal}</span>
          <b>{inr(total)}</b>
          <Icon name="chevron" />
        </button>
        <div className="sum-body" id="sum-body">
        <header className="sum-head">
          <h2 id="sum-title">{t.summary}</h2>
          <span className="muted">{t.items(q.lines.reduce((n, l) => n + l.qty, 0))}</span>
        </header>
        <ul className="sum-lines">
          {q.lines.map((l) => {
            const product = catalog.products.find((p) => p.slug === l.slug)!;
            const mrp = product.variants.find((v) => v.size === l.size)?.mrpPaise ?? 0;
            const cut = heroCutout(product, l.size);
            return (
              <li className="sum-line" key={`${l.slug}-${l.size}`}>
                <div className="sum-thumb" style={{ "--c": product.tint } as React.CSSProperties}>
                  <Image src={cut ?? packImage(product, l.size, true)} alt="" width={76} height={104} sizes="76px" className={cut ? "cut" : undefined} />
                </div>
                <div className="sum-name">
                  <b>{lang === "te" ? product.nameTe : l.name}</b>
                  <span className="muted">
                    {PACK_SIZES[l.size].label} · {l.qty} × {inr(l.unitPaise)}
                  </span>
                </div>
                <div className="sum-price">
                  <b>{inr(l.grossPaise)}</b>
                  {mrp > l.unitPaise && <s className="muted">{inr(mrp * l.qty)}</s>}
                </div>
              </li>
            );
          })}
        </ul>

        <form
          className="coupon"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!couponInput.trim()) return;
            setCouponBusy(true);
            const r = await checkCouponAction(couponInput, lines, pincode, lang).catch(() => ({ ok: false as const, message: t.networkError }));
            setCouponBusy(false);
            setCoupon(r);
            saveCoupon(r.ok ? r.code : null);
            // An online order already waiting for payment has the old total: the next click places a new one.
            if (r.ok && pendingFor) {
              setPendingFor(null);
              setMessage({ text: t.couponNewTotal });
            }
          }}
        >
          <label htmlFor="coupon">{t.haveCoupon}</label>
          {coupon?.ok ? (
            <div className="coupon-on">
              <span>
                <b>{coupon.code}</b> {coupon.message}
              </span>
              <button
                type="button"
                className="link-btn"
                onClick={() => {
                  setCoupon(null);
                  setCouponInput("");
                  saveCoupon(null);
                }}
              >
                {t.removeCoupon}
              </button>
            </div>
          ) : (
            <div className="coupon-row">
              <input
                id="coupon"
                placeholder={t.couponPlaceholder}
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                enterKeyHint="done"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase().replace(/\s/g, ""))}
                aria-describedby={coupon ? "coupon-msg" : undefined}
              />
              <button className="btn btn-ghost" type="submit" disabled={couponBusy || !couponInput.trim()}>
                {t.apply}
              </button>
            </div>
          )}
          {coupon && !coupon.ok && (
            <p id="coupon-msg" className="check-result no" aria-live="polite">
              {coupon.message}
            </p>
          )}
        </form>

        <div className="totals">
          <div>
            <span>{t.subtotal}</span>
            <span>{inr(q.subtotalPaise)}</span>
          </div>
          {q.bundleDiscountPaise > 0 && (
            <div className="save">
              <span>{t.bundle}</span>
              <span>− {inr(q.bundleDiscountPaise)}</span>
            </div>
          )}
          {couponOff > 0 && coupon?.ok && (
            <div className="save">
              <span>{t.couponLine(coupon.code)}</span>
              <span>− {inr(couponOff)}</span>
            </div>
          )}
          <div>
            <span>{t.delivery}</span>
            <span>{q.zone ? (deliveryFee ? inr(deliveryFee) : t.free) : <span className="muted">{t.enterPincode}</span>}</span>
          </div>
          <div className="grand">
            <span>{t.total}</span>
            <span>{inr(total)}</span>
          </div>
        </div>
        {mrpSaving + couponOff + q.bundleDiscountPaise > 0 && <p className="sum-saved">{t.mrpSave(inr(mrpSaving + couponOff + q.bundleDiscountPaise))}</p>}
        <ul className="sum-trust">
          <li>{deliveryFee === 0 && q.zone ? t.freeYes : q.freeDeliveryShortfallMl > 0 ? t.freeMore(litres(q.freeDeliveryShortfallMl)) : t.freeYes}</li>
          <li>{t.trustCod}</li>
          <li>{t.trustFresh}</li>
        </ul>
        <a className="sum-wa" href={waLink(SITE.whatsapp, basketText)} rel="noopener">
          <Icon name="wa" /> {t.sendBasket}
        </a>
        <p className="muted sum-note">{t.recheck}</p>
        </div>
      </aside>
    </div>
  );
}
