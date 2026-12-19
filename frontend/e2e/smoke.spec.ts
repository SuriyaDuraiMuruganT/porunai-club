import { expect, test } from "@playwright/test";

const PUBLIC_PAGES = ["/", "/turf", "/pool", "/coworking", "/banquet", "/cafe", "/passes", "/about"];

for (const path of PUBLIC_PAGES) {
  test(`public page ${path} loads without script errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const res = await page.goto(path, { waitUntil: "domcontentloaded" });
    expect(res?.status(), `status of ${path}`).toBeLessThan(400);
    await expect(page).toHaveTitle(/Porunai/);
    await expect(page.locator("main")).toBeVisible();
    await page.waitForLoadState("load");
    expect(errors, `script errors on ${path}`).toEqual([]);
  });
}

test("private pages are marked noindex", async ({ page }) => {
  for (const path of ["/my-bookings", "/login", "/admin"]) {
    await page.goto(path, { waitUntil: "domcontentloaded" });
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  }
});

test("robots.txt and sitemap.xml are served", async ({ request }) => {
  const robots = await request.get("/robots.txt");
  expect(robots.ok()).toBeTruthy();
  expect(await robots.text()).toContain("Disallow: /admin");
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.ok()).toBeTruthy();
  expect(await sitemap.text()).toContain("/turf");
});

test("API answers health checks and refuses staff routes without sign-in", async ({ request }) => {
  expect((await request.get("/api/health")).ok()).toBeTruthy();
  expect((await request.get("/api/staff")).status()).toBe(401);
  expect((await request.get("/api/admin/bookings")).status()).toBe(401);
});
