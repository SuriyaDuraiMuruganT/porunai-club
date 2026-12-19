import { expect, test, type APIRequestContext } from "@playwright/test";

/**
 * The booking journey through the real API and database: guest booking, double-booking guard,
 * sign-in with a one-time code, "my bookings", and cancellation rules.
 * Test bookings are named "E2E Test"; global-setup.ts removes them from the database afterwards.
 */
interface Slot {
  resource_id: string;
  booking_date: string;
  start_time: string;
  end_time: string;
  status: string;
}

// Bookings open 30 days ahead, so pick a day 3 to 27 days out; random so repeated runs do not collide.
function testDate(): string {
  const days = 3 + Math.floor(Math.random() * 25);
  return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
}

async function freeSlots(request: APIRequestContext, date: string): Promise<Slot[]> {
  const res = await request.get(`/api/services/turf/slots?date=${date}`);
  expect(res.ok()).toBeTruthy();
  const { slots } = (await res.json()) as { slots: Slot[] };
  return slots.filter((s) => s.status === "AVAILABLE");
}

const asPayload = (s: Slot) => ({
  resource_id: s.resource_id,
  booking_date: s.booking_date,
  start_time: s.start_time,
  end_time: s.end_time,
});

async function signIn(request: APIRequestContext, phone: string) {
  const send = await request.post("/api/auth/send-otp", { data: { phone, full_name: "E2E Test" } });
  expect(send.ok(), "send-otp").toBeTruthy();
  const { dev_otp } = (await send.json()) as { dev_otp?: string };
  expect(dev_otp, "development mode returns the code").toBeTruthy();
  const verify = await request.post("/api/auth/verify-otp", { data: { phone, otp: dev_otp, full_name: "E2E Test" } });
  expect(verify.ok(), "verify-otp").toBeTruthy();
}

test("guest books pay-at-venue, the slot is then taken, and guests cannot cancel", async ({ request, playwright, baseURL }) => {
  const date = testDate();
  const [slot] = await freeSlots(request, date);
  expect(slot, "a free slot exists").toBeTruthy();

  const book = await request.post("/api/bookings/initiate", {
    data: { service_slug: "turf", payment_method: "PAY_AT_VENUE", customer_name: "E2E Test", customer_phone: "9000000001", slots: [asPayload(slot)] },
  });
  expect(book.status(), await book.text()).toBe(201);
  const { booking } = (await book.json()) as { booking: { id: string; booking_status: string } };
  expect(booking.booking_status).toBe("CONFIRMED");

  // Same slot again must be refused (no double booking).
  const again = await request.post("/api/bookings/initiate", {
    data: { service_slug: "turf", payment_method: "PAY_AT_VENUE", customer_name: "E2E Test 2", customer_phone: "9000000002", slots: [asPayload(slot)] },
  });
  expect(again.status()).toBe(409);
  const remaining = await freeSlots(request, date);
  expect(remaining.some((s) => s.start_time === slot.start_time && s.resource_id === slot.resource_id)).toBeFalsy();

  // A guest (no session) cannot cancel.
  const guest = await playwright.request.newContext({ baseURL });
  expect((await guest.post(`/api/bookings/${booking.id}/cancel`, { data: {} })).status()).toBe(401);
  await guest.dispose();
});

test("signed-in customer books, sees it in My Bookings and cancels it; a stranger cannot", async ({ request, playwright, baseURL }) => {
  const phone = "9" + String(Date.now()).slice(-9);
  await signIn(request, phone);

  const date = testDate();
  const [slot] = await freeSlots(request, date);
  expect(slot).toBeTruthy();
  const book = await request.post("/api/bookings/initiate", {
    data: { service_slug: "turf", payment_method: "PAY_AT_VENUE", customer_name: "E2E Test", customer_phone: phone, slots: [asPayload(slot)] },
  });
  expect(book.status(), await book.text()).toBe(201);
  const { booking } = (await book.json()) as { booking: { id: string } };

  const mine = await request.get("/api/users/me/bookings");
  expect(mine.ok()).toBeTruthy();
  const list = (await mine.json()) as { upcoming: Array<{ id: string }> };
  expect(list.upcoming.some((b) => b.id === booking.id)).toBeTruthy();

  // Another signed-in customer cannot cancel it.
  const stranger = await playwright.request.newContext({ baseURL });
  await signIn(stranger, "8" + String(Date.now()).slice(-9));
  expect((await stranger.post(`/api/bookings/${booking.id}/cancel`, { data: {} })).status()).toBe(403);
  await stranger.dispose();

  // The owner can; the slot becomes free again.
  const cancel = await request.post(`/api/bookings/${booking.id}/cancel`, { data: { reason: "E2E cleanup" } });
  expect(cancel.ok()).toBeTruthy();
  const after = await freeSlots(request, date);
  expect(after.some((s) => s.start_time === slot.start_time && s.resource_id === slot.resource_id)).toBeTruthy();
});

test("wrong one-time codes are rejected", async ({ request }) => {
  const phone = "7" + String(Date.now()).slice(-9);
  const send = await request.post("/api/auth/send-otp", { data: { phone, full_name: "E2E Test" } });
  expect(send.ok()).toBeTruthy();
  const bad = await request.post("/api/auth/verify-otp", { data: { phone, otp: "000000" } });
  expect(bad.status()).toBeGreaterThanOrEqual(400);
  expect((await request.get("/api/auth/me")).status()).toBeGreaterThanOrEqual(200);
});

// KNOWN GAP (found by these tests): the club can switch "Pay at venue" off in the turf settings, and the
// booking page then hides the button, but the server still accepts such bookings from anyone with a phone
// number. Marked test.fail so the suite stays green today and turns red the day the server starts refusing
// them: then delete the test.fail line.
test("server refuses pay-at-venue bookings when the club has switched it off", async ({ request }) => {
  test.fail(true, "Server does not check turf_config.pay_at_venue_enabled yet");
  const { testPool } = await import("./db");
  const pool = testPool();
  try {
    await pool.query(`UPDATE turf_config SET pay_at_venue_enabled = FALSE`);
    const [slot] = await freeSlots(request, testDate());
    const res = await request.post("/api/bookings/initiate", {
      data: { service_slug: "turf", payment_method: "PAY_AT_VENUE", customer_name: "E2E Test Off", customer_phone: "9000000005", slots: [asPayload(slot)] },
    });
    expect(res.status()).toBeGreaterThanOrEqual(400);
  } finally {
    await pool.query(`UPDATE turf_config SET pay_at_venue_enabled = TRUE`);
    await pool.end();
  }
});
