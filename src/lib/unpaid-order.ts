// The online order this browser started and hasn't paid for. Placing a new order from the same basket cancels it,
// so closing the payment window and trying again doesn't leave the shop with two orders.
const KEY = "indyug_unpaid";

export function unpaidOrder(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function setUnpaidOrder(orderId: string | null) {
  try {
    if (orderId) localStorage.setItem(KEY, orderId);
    else localStorage.removeItem(KEY);
  } catch {
    /* storage blocked: the shop may see the unpaid order next to the new one */
  }
}
