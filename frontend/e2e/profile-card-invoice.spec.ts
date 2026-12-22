import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { dayFromToday } from "./helpers";
import { TEST_ACCOUNT } from "./testAccount";

test("profile window, service card booking, and customer invoice work together", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Login", exact: true }).click();
  const login = page.getByRole("dialog", { name: /Login & Signup/ });
  await login.getByLabel("Mobile number (+91)").fill(TEST_ACCOUNT.phone);
  await login.getByLabel("Password", { exact: true }).fill(TEST_ACCOUNT.password);
  await login.getByRole("button", { name: "Log in", exact: true }).click();

  const avatar = page.getByRole("button", { name: "Open my profile" });
  await avatar.click();
  const profile = page.getByRole("dialog", { name: "My profile" });
  await expect(profile.getByRole("link", { name: /My bookings/ })).toBeVisible();
  await expect(profile.getByLabel("Full name")).toBeVisible();
  await expect(page).toHaveURL("/");
  await page.keyboard.press("Escape");
  await expect(profile).toHaveCount(0);
  await expect(avatar).toBeFocused();

  // Click the card heading area, away from its visible Book label.
  const title = page.getByRole("heading", { name: /Saltwater Pool/ });
  await title.click({ force: true });
  const sheet = page.getByRole("dialog", { name: "Book Porunai Club" });
  await expect(sheet.getByRole("heading", { name: "Book Swimming Pool", exact: true })).toBeVisible();
  await expect(page).toHaveURL("/");

  const date = new Date(`${dayFromToday(5)}T12:00:00Z`);
  const weekday = date.toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" });
  const month = date.toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" });
  await sheet.getByRole("button", { name: `${weekday} ${date.getUTCDate()} ${month}`, exact: true }).click();
  const available = sheet.getByRole("button", { name: /^\d{1,2}:\d\d [AP]M.*₹/ }).first();
  await available.click();
  await sheet.getByRole("button", { name: /Continue to pay/ }).click();
  await page.getByRole("button", { name: "Confirm & continue to payment" }).click();

  const initiation = page.waitForResponse((response) => response.url().endsWith("/api/bookings/initiate") && response.request().method() === "POST");
  await page.getByRole("button", { name: /Pay .* Securely|Confirm Booking \(Pay .* at Venue\)/ }).click();
  const booked = await initiation;
  expect(booked.status(), await booked.text()).toBe(201);
  const { booking, test_account } = await booked.json();

  try {
    expect(test_account).toBe(true);
    await expect(page.getByRole("heading", { name: "You're booked." })).toBeVisible();
    await page.goto("/my-bookings");
    const entry = page.getByRole("article").filter({ hasText: booking.booking_reference });
    const invoiceRoute = `/api/bookings/${booking.id}/invoice`;
    const invoiceResponse = page.waitForResponse((response) => response.url().endsWith(invoiceRoute));
    const invoiceDownload = page.waitForEvent("download");
    await entry.getByRole("button", { name: "Download invoice", exact: true }).click();
    const invoice = await invoiceResponse;
    expect(invoice.status()).toBe(200);
    expect(invoice.headers()["content-type"]).toContain("application/pdf");
    expect(invoice.headers()["content-disposition"]).toMatch(/^attachment;/);
    const download = await invoiceDownload;
    expect(download.suggestedFilename()).toBe(`Invoice-${booking.booking_reference}.pdf`);
    expect((await readFile(await download.path())).subarray(0, 5).toString()).toBe("%PDF-");
    await expect(page).toHaveURL("/my-bookings");
  } finally {
    const cleanup = await page.request.post(`/api/bookings/${booking.id}/cancel`, {
      data: { reason: "Local invoice test cleanup" },
    });
    expect(cleanup.ok(), await cleanup.text()).toBeTruthy();
  }
});
