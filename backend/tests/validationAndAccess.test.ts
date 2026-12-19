import test from "node:test";
import assert from "node:assert/strict";
import { startApp } from "./helpers";

process.env.NODE_ENV = "test";

test("moduleForRequest maps admin routes to permission modules", async () => {
  const { moduleForRequest } = await import("../src/middleware/staffAccess");
  assert.equal(moduleForRequest("GET", "/admin/turf/pricing"), "turf");
  assert.equal(moduleForRequest("PUT", "/pool/pricing"), "pool");
  assert.equal(moduleForRequest("GET", "/finance/ledger"), "finance");
  assert.equal(moduleForRequest("PUT", "/cms/home"), "cms");
  assert.equal(moduleForRequest("GET", "/cms/home"), null); // public read is not module-gated
  assert.equal(moduleForRequest("POST", "/admin/upload"), null); // shared tool
  assert.equal(moduleForRequest("GET", "/bookings/ledger"), null);
  // router is case-insensitive and ignores repeated slashes: the check must too
  assert.equal(moduleForRequest("GET", "/POOL/bookings"), "pool");
  assert.equal(moduleForRequest("GET", "//pool//bookings"), "pool");
  assert.equal(moduleForRequest("GET", "/Admin/Turf/pricing"), "turf");
  assert.equal(moduleForRequest("put", "/CMS/home"), "cms");
});

test("bad request bodies are rejected with 400 before touching the database", async () => {
  const app = await startApp();
  try {
    assert.equal(await app.call("POST", "/api/staff/login", { identifier: 123, password: "x" }), 400);
    assert.equal(await app.call("POST", "/api/staff/login", {}), 400);
    assert.equal(await app.call("POST", "/api/auth/send-otp", { phone: "9".repeat(500) }), 400);
    assert.equal(await app.call("POST", "/api/auth/verify-otp", { phone: "9876543210" }), 400);
    assert.equal(await app.call("POST", "/api/coupons/validate", { code: "X".repeat(100) }), 400);
    assert.equal(await app.call("POST", "/api/club-updates/subscribe", { contact: ["a"] }), 400);
  } finally {
    await app.stop();
  }
});

test("a fake bearer token still cannot reach staff routes", async () => {
  const app = await startApp();
  try {
    assert.equal(await app.call("GET", "/api/staff", undefined, { authorization: "Bearer not.a.token" }), 401);
  } finally {
    await app.stop();
  }
});
