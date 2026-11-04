import { describe, expect, it } from "vitest";
import { newOrderAlertEmail, orderConfirmationEmail, refundAlertEmail, welcomeEmail } from "./emails";
import type { OrderView } from "./orders.server";

const order: OrderView = {
  id: "efebfd1d-1594-4f9e-8158-4d80c89a5ac1",
  number: "IY-1201",
  status: "new",
  paymentMethod: "cod",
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
