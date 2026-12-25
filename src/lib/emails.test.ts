import { describe, expect, it } from "vitest";
import { broadcastEmail, newOrderAlertEmail, orderConfirmationEmail, orderStatusEmail, refundAlertEmail, simpleFormat, welcomeEmail } from "./emails";
import type { OrderView } from "./orders.server";

const order: OrderView = {
  id: "efebfd1d-1594-4f9e-8158-4d80c89a5ac1",
  number: "IY-1201",
  status: "new",
  paymentMethod: "cod",
  pay: "cod",
  placedAt: "2026-11-03T05:00:00Z",
  name: "Lakshmi <b>Devi</b>",
  phone: "+919876543210",
  address: "Flat 2, Road 4, Kothapet",
  landmark: "Near temple",
  pincode: "500035",
  slot: "Morning 9–12",
  subtotalPaise: 104000,
  bundleDiscountPaise: 5200,
  couponCode: "FIRST10",
  couponDiscountPaise: 9900,
  deliveryFeePaise: 0,
  totalPaise: 88900,
  items: [{ productName: "Sesame Oil", size: "1l", qty: 2, unitPaise: 52000, bundleDiscountPaise: 5200, batchCode: "SE-2510-A" }],
};
const SITE = "https://indyug.example";

describe("order confirmation email", () => {
  it("lists items, discounts, free delivery, total and the order link", () => {
    const m = orderConfirmationEmail(order, "en", SITE);
    expect(m.subject).toBe("Your INDYUG order IY-1201 is confirmed");
    expect(m.text).toContain("- Sesame Oil 1 L × 2: ₹1,040");
    expect(m.text).toContain("Coupon FIRST10: − ₹99");
    expect(m.text).toContain("Delivery: Free");
    expect(m.text).toContain("Total: ₹889");
    expect(m.text).toContain("Cash on delivery: please keep ₹889 ready");
    expect(m.text).toContain(`${SITE}/order/${order.id}`);
    expect(m.text).toContain("9876543210, Flat 2, Road 4, Kothapet, Near temple, 500035");
  });

  it("escapes what the customer typed", () => {
    const m = orderConfirmationEmail(order, "en", SITE);
    expect(m.html).toContain("Lakshmi &lt;b&gt;Devi&lt;/b&gt;");
    expect(m.html).not.toContain("<b>Devi</b>");
  });

  it("speaks Telugu, links the Telugu order page and translates the slot", () => {
    const m = orderConfirmationEmail({ ...order, paymentMethod: "razorpay", deliveryFeePaise: 8000 }, "te", SITE);
    expect(m.subject).toBe("మీ INDYUG ఆర్డర్ IY-1201 నిర్ధారించబడింది");
    expect(m.text).toContain(`${SITE}/te/order/${order.id}`);
    expect(m.text).toContain("ఉదయం 9–12");
    expect(m.text).toContain("ఆన్‌లైన్‌లో చెల్లించారు");
    expect(m.text).toContain("డెలివరీ: ₹80");
    expect(m.html).toContain('lang="te-IN"');
  });
});

describe("team alert and welcome", () => {
  it("alert names the order, amount, payment and pincode, and links the admin", () => {
    const m = newOrderAlertEmail(order, SITE);
    expect(m.subject).toBe("New order IY-1201: ₹889 (COD), 500035");
    expect(m.text).toContain(`${SITE}/admin/orders/${order.id}`);
  });

  it("welcome falls back to a friendly greeting without a name", () => {
    expect(welcomeEmail(null, "en", SITE).text).toMatch(/^Namaste there,/);
    expect(welcomeEmail("Ravi", "te", SITE).text).toContain(`${SITE}/te/shop`);
  });
});

describe("refund alert", () => {
  it("names the payment, the amount, why, and where to refund it", () => {
    const m = refundAlertEmail(order, { id: "pay_ABC", amountPaise: 88900 }, "paid_after_cancel", SITE);
    expect(m.subject).toBe("Refund needed: ₹889 on order IY-1201");
    expect(m.text).toContain("Payment pay_ABC (₹889) was paid after the order had been cancelled.");
    expect(m.text).toContain("Razorpay");
    expect(m.text).toContain(`${SITE}/admin/orders/${order.id}`);
    expect(m.html).not.toContain("<b>Devi</b>"); // customer text is escaped
  });
});

describe("invoice link and status emails", () => {
  it("confirmation links to the invoice page", () => {
    expect(orderConfirmationEmail(order, "en", SITE).text).toContain(`View invoice: ${SITE}/order/${order.id}/invoice`);
    expect(orderConfirmationEmail(order, "te", SITE).text).toContain(`${SITE}/te/order/${order.id}/invoice`);
  });

  it("out for delivery: tracking link and COD amount", () => {
    const m = orderStatusEmail(order, "out_for_delivery", "en", SITE);
    expect(m.subject).toBe("Your INDYUG order IY-1201 is on its way");
    expect(m.text).toContain(`Track your order: ${SITE}/order/${order.id}`);
    expect(m.text).toContain("Please keep ₹889 ready");
    expect(m.html).not.toContain("<b>Devi</b>");
  });

  it("delivered: no cash line, asks for a review, links the invoice", () => {
    const m = orderStatusEmail({ ...order, paymentMethod: "razorpay" }, "delivered", "en", SITE);
    expect(m.subject).toBe("Delivered: INDYUG order IY-1201");
    expect(m.text).not.toContain("Please keep");
    expect(m.text).toContain("A short review");
    expect(m.text).toContain("/invoice");
  });
});

describe("offer emails", () => {
  it("formats paragraphs, bold and https links, and escapes everything else", () => {
    const f = simpleFormat("Hello **all**\n\n<script>x</script> see https://indyug.example/shop.");
    expect(f.html).toContain("<b>all</b>");
    expect(f.html).toContain('<a href="https://indyug.example/shop"');
    expect(f.html).not.toContain("<script>");
    expect(f.text).toBe("Hello all\n\n<script>x</script> see https://indyug.example/shop.");
  });

  it("carries the unsubscribe link and the button", () => {
    const m = broadcastEmail({ subject: "Karthika offer", body: "Free sesame oil.", ctaLabel: "Shop now", ctaUrl: "https://indyug.example/shop" }, "Ravi", "https://indyug.example/api/unsubscribe?t=abc");
    expect(m.subject).toBe("Karthika offer");
    expect(m.text).toContain("Namaste Ravi,");
    expect(m.text).toContain("Shop now: https://indyug.example/shop");
    expect(m.text).toContain("Unsubscribe from offers: https://indyug.example/api/unsubscribe?t=abc");
    expect(m.html).toContain('href="https://indyug.example/api/unsubscribe?t=abc"');
  });
});
