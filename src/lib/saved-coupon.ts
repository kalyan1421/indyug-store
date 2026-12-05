// A coupon entered in the basket drawer is remembered for this browser tab, so checkout can apply it again.
// It is only a convenience: checkout and the server re-check every coupon before an order is placed.
const KEY = "indyug:coupon";

export function savedCoupon(): string {
  try {
    return sessionStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

export function saveCoupon(code: string | null) {
  try {
    if (code) sessionStorage.setItem(KEY, code);
    else sessionStorage.removeItem(KEY);
  } catch {
    /* private mode: the shopper types it again at checkout */
  }
}
