import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { startApp } from "./helpers";

let api: Awaited<ReturnType<typeof startApp>>;
before(async () => {
  process.env.NODE_ENV = "test";
  api = await startApp();
});
after(async () => api.stop());

describe("default deny: anonymous callers", () => {
  it("a brand-new, unlisted route is private (401)", async () => {
    assert.equal(await api.call("POST", "/api/__new_route_nobody_listed__", {}), 401);
    assert.equal(await api.call("GET", "/api/__new_route_nobody_listed__"), 401);
  });

  const mustBePrivate: [string, string][] = [
    ["GET", "/api/staff"], ["POST", "/api/staff"], ["GET", "/api/staff/me"],
    ["GET", "/api/finance"], ["GET", "/api/bookings"], ["POST", "/api/bookings"],
    ["GET", "/api/admin/users"], ["GET", "/api/admin/bookings"], ["GET", "/api/admin/turf/config"],
    ["POST", "/api/admin/upload"], ["POST", "/api/admin/bookings/walk-in"],
    ["PUT", "/api/cms/home/hero"], ["PUT", "/api/cms/coworking/hero"], ["PATCH", "/api/cms/home/hero/visibility"],
    ["PUT", "/api/facilities/1"], ["PUT", "/api/pool/pricing"], ["PUT", "/api/pool/cms/hero"],
    ["POST", "/api/pool/academy-blocks"], ["POST", "/api/pool/bookings"], ["GET", "/api/pool/bookings"],
    ["GET", "/api/pool/members"], ["GET", "/api/pool/ledger"], ["POST", "/api/pool/ledger"],
    ["GET", "/api/gate/lookup"], ["POST", "/api/gate/check-in"], ["POST", "/api/qr/verify"],
    ["GET", "/api/turf/availability?admin=1"],
  ];
  for (const [method, path] of mustBePrivate) {
    it(`${method} ${path} needs a staff sign-in`, async () => {
      assert.equal(await api.call(method, path, method === "GET" ? undefined : {}), 401);
    });
  }

  it("a made-up staff token is rejected", async () => {
    assert.equal(await api.call("GET", "/api/finance", undefined, { authorization: "Bearer a.b.c" }), 401);
  });
});

describe("public website routes stay reachable (never 401/403)", () => {
  const publicRoutes: [string, string, unknown?][] = [
    ["GET", "/api/health"], ["GET", "/api/cms/global"], ["GET", "/api/cms"], ["GET", "/api/testimonials"],
    ["GET", "/api/turf/availability"], ["GET", "/api/facilities"], ["GET", "/api/pool/cms"],
    ["POST", "/api/auth/send-otp", {}], ["POST", "/api/staff/login", {}],
    ["POST", "/api/coupons/validate", {}], ["POST", "/api/club-updates/subscribe", {}],
  ];
  for (const [method, path, body] of publicRoutes) {
    it(`${method} ${path}`, async () => {
      const status = await api.call(method, path, body);
      assert.ok(status !== 401 && status !== 403, `got ${status}`);
    });
  }
});

describe("cancelling a booking", () => {
  it("anonymous caller cannot cancel, even with is_admin: true in the body", async () => {
    const status = await api.call("POST", "/api/bookings/11111111-1111-1111-1111-111111111111/cancel", { is_admin: true });
    assert.equal(status, 401);
  });
});
