import { expect, test } from "@playwright/test";
import { asPayload, freeSlots, testDate } from "./helpers";
import { TEST_ACCOUNT } from "./testAccount";

/**
 * Mobile number + password sign-in (the one-time code login is switched off in the screen).
 * Test accounts are named "E2E Test ..." so global-setup.ts deletes them afterwards.
 */
const newPhone = () => "6" + String(Date.now() + Math.floor(Math.random() * 1000)).slice(-9);

test("register, stay signed in, log out, log in again; a wrong password is refused", async ({ request, playwright, baseURL }) => {
  const phone = newPhone();
  const password = "a-long-enough-pass";

  const reg = await request.post("/api/auth/register", { data: { phone, full_name: "E2E Test Register", password } });
  expect(reg.status(), await reg.text()).toBe(201);
  expect(((await reg.json()) as { user: { is_verified: boolean } }).user.is_verified).toBe(false);
  expect((await request.get("/api/auth/me")).ok()).toBeTruthy();

  // The same number cannot be registered twice.
  expect((await request.post("/api/auth/register", { data: { phone, full_name: "E2E Test Again", password } })).status()).toBe(409);

  const other = await playwright.request.newContext({ baseURL });
  const wrong = await other.post("/api/auth/login", { data: { phone, password: "not-the-password" } });
  expect(wrong.status()).toBe(401);
  expect(((await wrong.json()) as { error: string }).error).toBe("Mobile number or password is wrong.");
  // An unknown number gets the same answer, so numbers cannot be probed.
  const unknown = await other.post("/api/auth/login", { data: { phone: newPhone(), password } });
  expect(unknown.status()).toBe(401);
  expect(((await unknown.json()) as { error: string }).error).toBe("Mobile number or password is wrong.");

  const login = await other.post("/api/auth/login", { data: { phone, password } });
  expect(login.ok(), await login.text()).toBeTruthy();
  expect((await other.get("/api/auth/me")).ok()).toBeTruthy();
  await other.dispose();
});

test("a short password or a bad number is rejected", async ({ request }) => {
  expect((await request.post("/api/auth/register", { data: { phone: newPhone(), full_name: "E2E Test Short", password: "short" } })).status()).toBe(400);
  expect((await request.post("/api/auth/register", { data: { phone: "12345", full_name: "E2E Test Bad", password: "a-long-enough-pass" } })).status()).toBe(400);
});

test("the permanent test account signs in with its password", async ({ request }) => {
  const res = await request.post("/api/auth/login", { data: { phone: TEST_ACCOUNT.phone, password: TEST_ACCOUNT.password } });
  expect(res.ok(), await res.text()).toBeTruthy();
  const { user } = (await res.json()) as { user: { phone: string } };
  expect(user.phone).toBe(`+91${TEST_ACCOUNT.phone}`);
});

test("an unconfirmed password account is not given someone else's guest booking", async ({ request, playwright, baseURL }) => {
  const phone = newPhone();
  // Someone registers a number that is not theirs...
  const reg = await request.post("/api/auth/register", { data: { phone, full_name: "E2E Test Squatter", password: "a-long-enough-pass" } });
  expect(reg.status()).toBe(201);

  // ...then the real owner books as a guest with that number.
  const date = testDate();
  const [slot] = await freeSlots(request, date);
  expect(slot).toBeTruthy();
  const guest = await playwright.request.newContext({ baseURL });
  const book = await guest.post("/api/bookings/initiate", {
    data: { service_slug: "turf", payment_method: "PAY_AT_VENUE", customer_name: "E2E Test Owner", customer_phone: phone, slots: [asPayload(slot)] },
  });
  expect(book.status(), await book.text()).toBe(201);
  const { booking } = (await book.json()) as { booking: { id: string } };
  await guest.dispose();

  // The squatter's account does not list it.
  const mine = (await (await request.get("/api/users/me/bookings")).json()) as { upcoming: Array<{ id: string }> };
  expect(mine.upcoming.some((b) => b.id === booking.id)).toBeFalsy();
});

test("a number that already has guest bookings cannot be claimed with a password", async ({ request, playwright, baseURL }) => {
  const phone = newPhone();
  const date = testDate();
  const [slot] = await freeSlots(request, date);
  const guest = await playwright.request.newContext({ baseURL });
  const book = await guest.post("/api/bookings/initiate", {
    data: { service_slug: "turf", payment_method: "PAY_AT_VENUE", customer_name: "E2E Test Guest", customer_phone: phone, slots: [asPayload(slot)] },
  });
  expect(book.status(), await book.text()).toBe(201);
  await guest.dispose();

  const reg = await request.post("/api/auth/register", { data: { phone, full_name: "E2E Test Claimer", password: "a-long-enough-pass" } });
  expect(reg.status()).toBe(409);
});

test("confirming the number by code removes a password set before the number was confirmed", async ({ request, playwright, baseURL }) => {
  const phone = newPhone();
  const squatterPassword = "squatter-password-1";
  expect((await request.post("/api/auth/register", { data: { phone, full_name: "E2E Test Squatter", password: squatterPassword } })).status()).toBe(201);

  // The real owner confirms the number with a code (development mode returns the code).
  const owner = await playwright.request.newContext({ baseURL });
  const send = await owner.post("/api/auth/send-otp", { data: { phone, full_name: "E2E Test Owner" } });
  const { dev_otp } = (await send.json()) as { dev_otp?: string };
  expect(dev_otp).toBeTruthy();
  expect((await owner.post("/api/auth/verify-otp", { data: { phone, otp: dev_otp } })).ok()).toBeTruthy();
  await owner.dispose();

  // The squatter's password no longer works.
  const attacker = await playwright.request.newContext({ baseURL });
  expect((await attacker.post("/api/auth/login", { data: { phone, password: squatterPassword } })).status()).toBe(401);
  await attacker.dispose();
});

test("too many wrong passwords for one number are stopped", async ({ playwright, baseURL }) => {
  const phone = newPhone();
  const ctx = await playwright.request.newContext({ baseURL });
  let last = 0;
  for (let i = 0; i < 9; i++) last = (await ctx.post("/api/auth/login", { data: { phone, password: `wrong-${i}` } })).status();
  expect(last).toBe(429);
  await ctx.dispose();
});
