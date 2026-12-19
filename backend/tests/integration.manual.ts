/**
 * Manual integration check against a REAL local database (not run by `npm test`).
 *   1. npm run db            (from the repo root, starts local Postgres)
 *   2. npm run test:integration   (from backend/)
 * Creates three throw-away turf bookings, attacks them, then deletes them again.
 */
import crypto from "node:crypto";
import http from "node:http";

let failed = 0;
const check = (name: string, ok: boolean, extra = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? "  (" + extra + ")" : ""}`);
  if (!ok) failed++;
};

async function main() {
  process.env.NODE_ENV = "test";
  process.env.RAZORPAY_KEY_SECRET = "integration-test-secret";
  process.env.RAZORPAY_WEBHOOK_SECRET = "integration-test-webhook";
  process.env.SUPER_ADMIN_KEY = "integration-admin-key";
  const { app } = await import("../src/app");
  const { pool } = await import("../src/db");
  const { signJwt } = await import("../src/routes/auth");
  const server = http.createServer(app);
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${(server.address() as any).port}`;
  const call = async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
    const raw = body === undefined ? undefined : JSON.stringify(body);
    const res = await fetch(base + path, { method, headers: { "content-type": "application/json", ...headers }, body: raw });
    let json: any = null;
    try { json = await res.json(); } catch { /* empty */ }
    return { status: res.status, json };
  };
  const sign = (order: string, pay: string) =>
    crypto.createHmac("sha256", "integration-test-secret").update(`${order}|${pay}`).digest("hex");

  const created: string[] = [];
  let payAtVenueBefore: Array<{ config_scope: string; pay_at_venue_enabled: boolean }> = [];
  try {
    await new Promise((r) => setTimeout(r, 4000)); // let initDatabase finish
    // These bookings use "Pay at venue", which the server only accepts when the turf setting is on.
    payAtVenueBefore = (await pool.query(`SELECT config_scope, pay_at_venue_enabled FROM turf_config`)).rows;
    await pool.query(`UPDATE turf_config SET pay_at_venue_enabled = TRUE`);
    const date = new Date(Date.now() + 9 * 86400000).toISOString().slice(0, 10);
    const slotsRes = await call("GET", `/api/services/turf/slots?date=${date}`);
    const free = (slotsRes.json.slots as any[]).filter((s) => !s.is_booked && !s.is_blocked && s.available !== false);
    check("found free turf slots to test with", free.length >= 8, `${free.length} slots`);
    const pick = (i: number) => {
      const s = free[i];
      return { resource_id: s.resource_id, booking_date: s.booking_date, start_time: s.start_time, end_time: s.end_time };
    };
    const ghostUser = "99999999-9999-4999-8999-999999999999";
    const make = async (i: number) => {
      const r = await call("POST", "/api/bookings/initiate", {
        service_slug: "turf", payment_method: "PAY_AT_VENUE", customer_name: "Integration Test",
        customer_phone: "9876543210", slots: [pick(i)], user_id: ghostUser, // spoofed owner
      });
      if (r.json?.booking?.id) created.push(r.json.booking.id);
      return r;
    };
    const A = await make(0), B = await make(3), C = await make(6);
    check("bookings A, B, C created", [A, B, C].every((x) => x.status === 201), [A, B, C].map((x) => x.status).join(","));
    const idA = A.json.booking.id, idB = B.json.booking.id, idC = C.json.booking.id;

    // Pay at venue is refused while the club has it switched off, and works again when it is on.
    await pool.query(`UPDATE turf_config SET pay_at_venue_enabled = FALSE`);
    const refused = await call("POST", "/api/bookings/initiate", {
      service_slug: "turf", payment_method: "PAY_AT_VENUE", customer_name: "Integration Test",
      customer_phone: "9876543210", slots: [pick(9)],
    });
    if (refused.json?.booking?.id) created.push(refused.json.booking.id);
    check("pay at venue refused while switched off (403)", refused.status === 403 && refused.json?.code === "PAY_AT_VENUE_DISABLED", `status ${refused.status}`);
    // Ways to dodge the turf rules by naming the service differently must not work either.
    const turfBody = (slug: string) => ({
      service_slug: slug, payment_method: "PAY_AT_VENUE", customer_name: "Integration Test",
      customer_phone: "9876543210", slots: [pick(9)],
    });
    for (const [label, slug, want] of [["capitalised name", "Turf", 403], ["another service with the turf resource", "pool", 400], ["unknown service", "nonsense", 400]] as const) {
      const r = await call("POST", "/api/bookings/initiate", turfBody(slug));
      if (r.json?.booking?.id) created.push(r.json.booking.id);
      check(`pay at venue not dodged by: ${label} (${want})`, r.status === want, `status ${r.status}`);
    }
    await pool.query(`UPDATE turf_config SET pay_at_venue_enabled = TRUE`);

    const owner = await pool.query(`SELECT user_id FROM service_bookings WHERE id = $1`, [idA]);
    check("C5: user_id sent in the body is ignored (not the spoofed account)", owner.rows[0].user_id !== ghostUser, String(owner.rows[0].user_id));

    // Pay-at-venue bookings start out CONFIRMED. Make them look like unpaid online bookings
    // (what Razorpay checkout creates) so the payment checks are meaningful.
    for (const [id, order] of [[idA, "order_A"], [idB, "order_B"], [idC, "order_C"]]) {
      await pool.query(
        `UPDATE service_bookings SET razorpay_order_id = $2, booking_status = 'PENDING_PAYMENT', payment_status = 'UNPAID', payment_method = 'RAZORPAY' WHERE id = $1`,
        [id, order]
      );
      await pool.query(`UPDATE booking_slots SET slot_status = 'PENDING' WHERE booking_id = $1`, [id]);
    }

    // ---- C1 / C2: payment verification
    const forged = await call("POST", "/api/payments/razorpay/verify", { booking_id: idA, razorpay_order_id: "order_A", razorpay_payment_id: "pay_1", razorpay_signature: "forged" });
    check("C1: forged signature rejected (400)", forged.status === 400, `status ${forged.status}`);
    const replay = await call("POST", "/api/payments/razorpay/verify", { booking_id: idB, razorpay_order_id: "order_A", razorpay_payment_id: "pay_1", razorpay_signature: sign("order_A", "pay_1") });
    check("C2: payment for order A cannot confirm booking B (400)", replay.status === 400, `status ${replay.status}`);
    const stillB = await pool.query(`SELECT booking_status, payment_status FROM service_bookings WHERE id = $1`, [idB]);
    check("C2: booking B was NOT marked paid by the replay", stillB.rows[0].payment_status !== "PAID", JSON.stringify(stillB.rows[0]));
    const good = await call("POST", "/api/payments/razorpay/verify", { booking_id: idA, razorpay_order_id: "order_A", razorpay_payment_id: "pay_1", razorpay_signature: sign("order_A", "pay_1") });
    const afterGood = await pool.query(`SELECT booking_status, payment_status FROM service_bookings WHERE id = $1`, [idA]);
    check("legit payment for the right booking still confirms it (200, PAID)", good.status === 200 && afterGood.rows[0].payment_status === "PAID", `status ${good.status} ${JSON.stringify(afterGood.rows[0])}`);

    // ---- webhook amount check
    const paise = Number((await pool.query(`SELECT COALESCE(total_amount_paise, ROUND(total_amount*100)::int) AS p FROM service_bookings WHERE id = $1`, [idC])).rows[0].p);
    const hook = async (amount: number, evId: string) => {
      const payload = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: { id: "pay_w" + evId, order_id: "order_C", amount } } } });
      const sig = crypto.createHmac("sha256", "integration-test-webhook").update(payload).digest("hex");
      const res = await fetch(base + "/api/webhooks/razorpay", { method: "POST", headers: { "content-type": "application/json", "x-razorpay-signature": sig, "x-razorpay-event-id": "evt_" + evId + Date.now() }, body: payload });
      return { status: res.status, json: await res.json().catch(() => null) as any };
    };
    const wrong = await hook(100, "1");
    const afterWrong = await pool.query(`SELECT payment_status FROM service_bookings WHERE id = $1`, [idC]);
    check("webhook with the wrong amount is ignored", wrong.json?.reason === "amount_mismatch" && afterWrong.rows[0].payment_status !== "PAID", JSON.stringify(wrong.json));
    const right = await hook(paise, "2");
    const afterRight = await pool.query(`SELECT payment_status FROM service_bookings WHERE id = $1`, [idC]);
    check("webhook with the right amount confirms the booking", right.status === 200 && afterRight.rows[0].payment_status === "PAID", `status ${right.status}`);

    // ---- C4: cancel
    const noAuth = await call("POST", `/api/bookings/${idB}/cancel`, { is_admin: true });
    check("C4: anonymous cancel with is_admin:true refused (401)", noAuth.status === 401, `status ${noAuth.status}`);
    const stranger = signJwt({ sub: ghostUser, phone: "+919999999999" });
    const other = await call("POST", `/api/bookings/${idB}/cancel`, { is_admin: true }, { authorization: `Bearer ${stranger}` });
    check("C4: a signed-in stranger cannot cancel someone else's booking (403)", other.status === 403, `status ${other.status}`);
    const staffCancel = await call("POST", `/api/bookings/${idB}/cancel`, {}, { "x-admin-key": "integration-admin-key" });
    check("staff can cancel (200)", staffCancel.status === 200, `status ${staffCancel.status}`);
  } finally {
    for (const r of payAtVenueBefore) {
      await pool.query(`UPDATE turf_config SET pay_at_venue_enabled = $2 WHERE config_scope = $1`, [r.config_scope, r.pay_at_venue_enabled]).catch(() => {});
    }
    if (created.length) {
      await pool.query(`DELETE FROM booking_qr_passes WHERE booking_id = ANY($1::uuid[])`, [created]).catch(() => {});
      await pool.query(`DELETE FROM booking_slots WHERE booking_id = ANY($1::uuid[])`, [created]).catch(() => {});
      await pool.query(`DELETE FROM service_bookings WHERE id = ANY($1::uuid[])`, [created]).catch((e) => console.log("cleanup:", e.message));
    }
    server.close();
    await pool.end();
  }
  console.log(failed ? `\n${failed} CHECK(S) FAILED` : "\nAll checks passed");
  process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
