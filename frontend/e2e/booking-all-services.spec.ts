import { expect, test, type APIRequestContext } from "@playwright/test";
import { asPayload, findFreeSlot, freeSlots, signInWithPassword } from "./helpers";
import { TEST_ACCOUNT } from "./testAccount";

/**
 * Every service (turf, pool, coworking, banquet, cafe) takes a booking through the real API as the
 * permanent test customer: book, see it in "My bookings", the slot is taken, cancel, the slot is free.
 * Turf accepts pay-at-venue and is confirmed at once. The other four services are paid online (Razorpay keys
 * come later), so here they are created as a 10-minute PENDING hold that still takes the slot, then cancelled.
 * Bookings are named "E2E Test ..." so global-setup.ts removes them afterwards; the account itself stays.
 */
const SERVICES = ["turf", "pool", "coworking", "banquet", "cafe"] as const;
const EXPECTED_STATUS = (service: string) => (service === "turf" ? "CONFIRMED" : "PENDING");

test.describe.configure({ mode: "serial" });

let customer: APIRequestContext;

test.beforeAll(async ({ playwright, baseURL }) => {
  customer = await playwright.request.newContext({ baseURL });
  await signInWithPassword(customer, TEST_ACCOUNT.phone, TEST_ACCOUNT.password);
});

test.afterAll(async () => {
  await customer?.dispose();
});

for (const service of SERVICES) {
  test(`${service}: the permanent test customer books, sees it, and cancels`, async () => {
    const slot = await findFreeSlot(customer, service);

    const book = await customer.post("/api/bookings/initiate", {
      data: {
        service_slug: service,
        payment_method: "PAY_AT_VENUE",
        customer_name: `E2E Test ${service}`,
        customer_phone: TEST_ACCOUNT.phone,
        slots: [asPayload(slot)],
      },
    });
    expect(book.status(), await book.text()).toBe(201);
    const { booking } = (await book.json()) as { booking: { id: string; booking_status: string } };
    expect(booking.booking_status).toBe(EXPECTED_STATUS(service));

    // It is listed under the signed-in customer's upcoming bookings.
    const mine = (await (await customer.get("/api/users/me/bookings")).json()) as { upcoming: Array<{ id: string }> };
    expect(mine.upcoming.some((b) => b.id === booking.id)).toBeTruthy();

    // A whole-venue slot (turf, banquet) leaves the free list; shared ones (pool, coworking, cafe) have room for more guests.
    if (slot.metadata_json?.exclusive) {
      const taken = await freeSlots(customer, slot.booking_date, service);
      expect(taken.some((s) => s.resource_id === slot.resource_id && s.start_time === slot.start_time)).toBeFalsy();
    }

    // Cancelling gives the slot back.
    const cancel = await customer.post(`/api/bookings/${booking.id}/cancel`, { data: { reason: "E2E cleanup" } });
    expect(cancel.ok(), await cancel.text()).toBeTruthy();
    const freed = await freeSlots(customer, slot.booking_date, service);
    expect(freed.some((s) => s.resource_id === slot.resource_id && s.start_time === slot.start_time)).toBeTruthy();
  });
}
