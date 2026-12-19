import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { startApp } from "./helpers";

// Production without Razorpay keys: online payment must be OFF, never "free".
let api: Awaited<ReturnType<typeof startApp>>;
before(async () => {
  process.env.NODE_ENV = "production";
  process.env.JWT_SECRET = "test-jwt-secret-for-ci-only-0000000000000000";
  process.env.OTP_HMAC_SECRET = "test-otp-secret-for-ci-only-000000000000000";
  process.env.QR_HMAC_SECRET = "test-qr-secret-for-ci-only-0000000000000000";
  delete process.env.RAZORPAY_KEY_ID;
  delete process.env.RAZORPAY_KEY_SECRET;
  delete process.env.RAZORPAY_WEBHOOK_SECRET;
  delete process.env.PLAYSPOTS_WEBHOOK_SECRET;
  api = await startApp();
});
after(async () => api.stop());

describe("production without Razorpay keys", () => {
  it("forged payment verification is refused (503), not accepted", async () => {
    const status = await api.call("POST", "/api/payments/razorpay/verify", {
      booking_id: "11111111-1111-1111-1111-111111111111",
      razorpay_order_id: "order_fake",
      razorpay_payment_id: "pay_fake",
      razorpay_signature: "fake",
    });
    assert.equal(status, 503);
  });

  it("unsigned Razorpay webhook is refused (503)", async () => {
    const status = await api.call("POST", "/api/webhooks/razorpay", {
      event: "payment.captured",
      payload: { payment: { entity: { id: "pay_fake", order_id: "order_fake" } } },
    });
    assert.equal(status, 503);
  });

  it("unsigned PlaySpots webhook is refused (503)", async () => {
    // Needs the settings lookup first; with no database it must still not return 2xx.
    const status = await api.call("POST", "/api/webhooks/playspots", { event: "BOOKING_CREATED", external_booking_id: "x" });
    assert.ok(status >= 500 || status === 401, `got ${status}`);
  });

  it("online payment booking is unavailable (503) but pay-at-venue is not blocked", async () => {
    assert.equal(await api.call("POST", "/api/bookings/initiate", { payment_method: "RAZORPAY" }), 503);
    const venue = await api.call("POST", "/api/bookings/initiate", { payment_method: "PAY_AT_VENUE" });
    assert.notEqual(venue, 503);
  });

  it("OTP is never returned in the response", async () => {
    // Even if the request itself fails, a dev_otp field must never exist in production.
    const res = await fetch(`${api.base}/api/auth/send-otp`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ phone: "9876543210" }),
    });
    const text = await res.text();
    assert.ok(!text.includes("dev_otp"));
  });
});
