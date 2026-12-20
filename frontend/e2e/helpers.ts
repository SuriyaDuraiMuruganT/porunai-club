import { expect, type APIRequestContext } from "@playwright/test";

export interface Slot {
  resource_id: string;
  resource_name?: string;
  booking_date: string;
  start_time: string;
  end_time: string;
  status: string;
  metadata_json?: { exclusive?: boolean };
}

/** A day `offset` days from today (bookings open 30 days ahead). */
export function dayFromToday(offset: number): string {
  return new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
}

/** A random day 3 to 27 days out, so repeated runs do not pick the same slot. */
export function testDate(): string {
  return dayFromToday(3 + Math.floor(Math.random() * 25));
}

export async function freeSlots(request: APIRequestContext, date: string, service = "turf"): Promise<Slot[]> {
  const res = await request.get(`/api/services/${service}/slots?date=${date}`);
  expect(res.ok(), `slots of ${service} on ${date}`).toBeTruthy();
  const { slots } = (await res.json()) as { slots: Slot[] };
  return slots.filter((s) => s.status === "AVAILABLE");
}

/** First free slot of a service on one of the next days; fails the test if there is none at all. */
export async function findFreeSlot(request: APIRequestContext, service: string): Promise<Slot> {
  for (let offset = 4; offset <= 27; offset++) {
    const [slot] = await freeSlots(request, dayFromToday(offset), service);
    if (slot) return slot;
  }
  throw new Error(`No free ${service} slot found in the next 27 days`);
}

export const asPayload = (s: Slot) => ({
  resource_id: s.resource_id,
  booking_date: s.booking_date,
  start_time: s.start_time,
  end_time: s.end_time,
});

/** Signs in with a one-time code (development mode returns it as `dev_otp`); the session cookie stays in `request`. */
export async function signIn(request: APIRequestContext, phone: string, name = "E2E Test") {
  const send = await request.post("/api/auth/send-otp", { data: { phone, full_name: name } });
  expect(send.ok(), "send-otp").toBeTruthy();
  const { dev_otp } = (await send.json()) as { dev_otp?: string };
  expect(dev_otp, "development mode returns the code").toBeTruthy();
  const verify = await request.post("/api/auth/verify-otp", { data: { phone, otp: dev_otp, full_name: name } });
  expect(verify.ok(), "verify-otp").toBeTruthy();
}

/** Signs in with mobile number + password; the session cookie stays in `request`. */
export async function signInWithPassword(request: APIRequestContext, phone: string, password: string) {
  const res = await request.post("/api/auth/login", { data: { phone, password } });
  expect(res.ok(), `login: ${await res.text()}`).toBeTruthy();
}
