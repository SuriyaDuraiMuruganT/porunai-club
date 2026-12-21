import { expect, test, type Page } from "@playwright/test";

/**
 * The turf booking screen, clicked through like a customer: pick sport, date and time, fill in the
 * details, choose Pay at Venue and confirm. Test bookings are named "E2E Test UI" and removed by
 * global-setup.ts.
 */
const section = (page: Page) => page.locator("#book-slots");

/**
 * Signs in through the API (using the one-time code the development server returns), then hands the
 * session to the page the way the site's own login does: the site looks for "porunai_user" and
 * "porunai_token" in local storage before it will treat the visitor as signed in.
 */
async function signInViaApi(page: Page, phone: string) {
  const send = await page.request.post("/api/auth/send-otp", { data: { phone, full_name: "E2E Test UI" } });
  const { dev_otp } = (await send.json()) as { dev_otp?: string };
  expect(dev_otp, "development mode returns the one-time code").toBeTruthy();
  const verify = await page.request.post("/api/auth/verify-otp", { data: { phone, otp: dev_otp, full_name: "E2E Test UI" } });
  expect(verify.ok()).toBeTruthy();
  const { user, token } = (await verify.json()) as { user: unknown; token?: string };
  await page.addInitScript(
    ([u, t]) => {
      window.localStorage.setItem("porunai_user", u as string);
      if (t) window.localStorage.setItem("porunai_token", t as string);
    },
    [JSON.stringify(user), token ?? ""]
  );
}

/** Sport -> date and start/end time -> details form. Leaves the page on the review step (details form). */
async function reachReviewStep(page: Page) {
  await page.goto("/turf#book-slots");
  const box = section(page);
  // The heading text comes from the club's saved settings and swaps once they load, so wait until only one is left.
  await expect(box.getByRole("heading", { level: 3 }).filter({ hasText: /Select .*Sport/ })).toHaveCount(1);
  await box.getByRole("button", { name: /Football/ }).first().click(); // moves on to the date step by itself

  // A day a few days ahead (date buttons are labelled like "Tue, 5 Jan, Available").
  const days = box.getByRole("button", { name: /^[A-Za-z]+, \d+ [A-Za-z]+, / });
  await days.nth(5).click();

  // Fixed 75-minute slots (the club's current setting): slot buttons are labelled like
  // "06:00 AM to 07:15 AM, ₹800, AVAILABLE".
  const slot = box.getByRole("button", { name: /to .*, ₹\d+, AVAILABLE$/ }).first();
  await expect(slot).toBeVisible();
  await slot.click();

  await box.getByRole("button", { name: "Continue" }).click();
  await expect(box.getByLabel("Full Name")).toBeVisible(); // the details form of the review step
}

test("signed-in customer completes a pay-at-venue booking on the turf page", async ({ page }) => {
  await signInViaApi(page, "6" + String(Date.now()).slice(-9));
  await reachReviewStep(page);
  const box = section(page);

  await box.getByLabel("Full Name").fill("E2E Test UI");
  await box.getByLabel("Mobile Number").fill("9000000003");
  await box.getByRole("button", { name: "Pay at Venue" }).click();
  await box.getByRole("button", { name: /Confirm & Pay/ }).click();

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Confirm & continue to payment" }).click();
  await dialog.getByRole("button", { name: /Confirm Booking \(Pay .* at Venue\)/ }).click();
  await expect(page.getByRole("heading", { name: "Booking Confirmed!" })).toBeVisible({ timeout: 20_000 });
});

test("a guest is asked to sign in before the booking is placed", async ({ page }) => {
  await reachReviewStep(page);
  const box = section(page);
  await box.getByLabel("Full Name").fill("E2E Test UI");
  await box.getByLabel("Mobile Number").fill("9000000004");
  await box.getByRole("button", { name: /Confirm & Pay/ }).click();

  // The sign-in window opens; no booking confirmation appears.
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Booking Confirmed!" })).toHaveCount(0);
});

test("the review form will not continue until the club rules are accepted", async ({ page }) => {
  await signInViaApi(page, "7" + String(Date.now()).slice(-9));
  await reachReviewStep(page);
  const box = section(page);
  await box.getByRole("checkbox").uncheck();
  await box.getByRole("button", { name: /Confirm & Pay/ }).click();
  await expect(box.getByRole("alert")).toContainText("accept the club terms");
  await expect(page.getByRole("dialog")).toHaveCount(0); // no payment window
});
