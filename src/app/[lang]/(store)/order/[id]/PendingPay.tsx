"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLang } from "@/components/LangProvider";
import { useCart } from "@/components/store/CartProvider";
import { order } from "@/i18n/checkout";
import { saveCoupon } from "@/lib/saved-coupon";
import { setUnpaidOrder, unpaidOrder } from "@/lib/unpaid-order";
import { confirmPaymentAction } from "../../checkout/actions";
import { openRazorpay } from "../../checkout/razorpay-client";
import { payOrderAction, switchToCodAction } from "./actions";

/**
 * Pay now, or switch to cash on delivery, for an online order that was saved but not paid.
 * `confirming`: a payment is on its way, so only offer to check it. `codBlocked`: why cash isn't possible, if so.
 */
export function PendingPay({ orderId, amount, confirming, codBlocked }: { orderId: string; amount: string; confirming: boolean; codBlocked: string | null }) {
  const router = useRouter();
  const lang = useLang();
  const t = order[lang];
  const { clear } = useCart();
  const [busy, setBusy] = useState<"pay" | "cod" | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  /** The order went through: the basket it was made from is done with. */
  function done() {
    if (unpaidOrder() === orderId) {
      clear();
      saveCoupon(null);
      setUnpaidOrder(null);
    }
    router.refresh();
  }

  async function pay() {
    setBusy("pay");
    setMessage(null);
    try {
      const r = await payOrderAction(orderId, lang);
      if (!r.ok) {
        setMessage(r.message);
        router.refresh();
      } else if (r.state === "confirming") {
        setMessage(t.stillConfirming);
      } else if (r.state === "pay") {
        await openRazorpay(r.razorpay, {
          onSuccess: async (resp) => {
            setBusy("pay");
            const c = await confirmPaymentAction(resp, lang).catch(() => ({ ok: true as const, status: "pending" as const, message: undefined }));
            setBusy(null);
            if (!c.ok) return setMessage(c.message ?? t.payFailed);
            if (c.status === "pending") setMessage(t.stillConfirming);
            done();
          },
          onDismiss: () => setMessage(t.payClosed),
          onFailed: (reason) => setMessage(t.payFailedReason(reason)),
        });
      } else done();
    } catch {
      setMessage(t.payWindow);
    }
    setBusy(null);
  }

  async function cod() {
    setBusy("cod");
    setMessage(null);
    try {
      const r = await switchToCodAction(orderId, lang);
      if (r.ok) done();
      else {
        setMessage(r.message);
        router.refresh();
      }
    } catch {
      setMessage(t.networkError);
    }
    setBusy(null);
  }

  return (
    <div className="ord-pay">
      <div className="ord-pay-btns">
        <button className={`btn ${confirming ? "btn-ghost" : "btn-primary"}`} type="button" onClick={pay} disabled={busy !== null}>
          {busy === "pay" ? t.working : confirming ? t.checkPayment : t.payNow(amount)}
        </button>
        {!confirming && !codBlocked && (
          <button className="btn btn-ghost" type="button" onClick={cod} disabled={busy !== null}>
            {busy === "cod" ? t.working : t.switchCod}
          </button>
        )}
      </div>
      {!confirming && codBlocked && <p className="muted">{codBlocked}</p>}
      {message && (
        <p className="notice err" role="alert">
          {message}
        </p>
      )}
    </div>
  );
}
