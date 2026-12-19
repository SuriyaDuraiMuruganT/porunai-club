/**
 * Manual Phase 2 check against a REAL local database:  npm run db  (root), then
 *   npm run test:integration:phase2   (from backend/)
 * Creates two throw-away staff users and some rate-limit rows, then removes them.
 */
import http from "node:http";

let failed = 0;
const check = (name: string, ok: boolean, extra = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? "  (" + extra + ")" : ""}`);
  if (!ok) failed++;
};

async function main() {
  process.env.NODE_ENV = "test";
  process.env.SUPER_ADMIN_KEY = "integration-admin-key";
  const { runMigrations } = await import("../src/db/migrate");
  const { app } = await import("../src/app");
  const { pool } = await import("../src/db");
  const { signStaffToken } = await import("../src/middleware/staffAuth");
  const { clearStaffCache } = await import("../src/middleware/staffAccess");

  // --- migrations: run twice, and twice at the same moment (used to deadlock)
  await runMigrations();
  const second = await runMigrations();
  check("migrations are idempotent (nothing re-applied)", second.length === 0);
  const par = await Promise.allSettled([runMigrations(), runMigrations(), runMigrations()]);
  check("3 migration runs at once, no deadlock", par.every((r) => r.status === "fulfilled"));
  const { rows: t } = await pool.query(`SELECT to_regclass('rate_limits') AS r`);
  check("rate_limits table exists", !!t[0].r);

  const server = http.createServer(app);
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${(server.address() as any).port}`;
  const call = async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
    const res = await fetch(base + path, {
      method, headers: { "content-type": "application/json", ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, retry: res.headers.get("retry-after") };
  };

  const tag = "p2test" + Date.now();
  const mk = async (suffix: string, perms: object, status = "Active", role = "Manager") =>
    (await pool.query(
      `INSERT INTO staff_users (staff_code, full_name, username, password_hash, role, status, permissions_json)
       VALUES ($1,$2,$3,'x',$4,$5,$6::jsonb) RETURNING id`,
      [`${tag}-${suffix}`, "P2 Test", `${tag}-${suffix}`, role, status, JSON.stringify(perms)]
    )).rows[0].id as number;
  const tok = (id: number, role = "Manager") => `Bearer ${signStaffToken({ id, role, full_name: "P2 Test" })}`;

  try {
    // --- staff permissions enforced on the server
    const noPool = await mk("nopool", { pool: false });
    const okStaff = await mk("ok", {});
    const susp = await mk("susp", {}, "Suspended");
    const superAdmin = await mk("sa", { pool: false }, "Active", "Super Admin");

    check("permitted staff reaches pool admin route", (await call("GET", "/api/pool/bookings", undefined, { authorization: tok(okStaff) })).status < 400);
    clearStaffCache();
    check("staff with pool:false gets 403 on pool route", (await call("GET", "/api/pool/bookings", undefined, { authorization: tok(noPool) })).status === 403);
    check("staff with pool:false can still use a non-module route", (await call("GET", "/api/admin/bookings", undefined, { authorization: tok(noPool) })).status < 400);
    check("Super Admin is never blocked by permissions", (await call("GET", "/api/pool/bookings", undefined, { authorization: tok(superAdmin, "Super Admin") })).status < 400);
    check("suspended staff with a still-valid token gets 401", (await call("GET", "/api/staff", undefined, { authorization: tok(susp) })).status === 401);
    check("deleted account token gets 401", (await call("GET", "/api/staff", undefined, { authorization: tok(2147483000) })).status === 401);
    check("x-admin-key still works", (await call("GET", "/api/pool/bookings", undefined, { "x-admin-key": "integration-admin-key" })).status < 400);

    // --- rate limits
    const phone = "9" + String(Date.now()).slice(-9);
    let last = { status: 0, retry: null as string | null };
    const statuses: number[] = [];
    for (let i = 0; i < 7; i++) {
      last = await call("POST", "/api/auth/verify-otp", { phone, otp: "000000" });
      statuses.push(last.status);
    }
    check("verify-otp: first 10 tries allowed, none 429 yet", !statuses.includes(429), statuses.join(","));
    for (let i = 0; i < 5; i++) last = await call("POST", "/api/auth/verify-otp", { phone, otp: "000000" });
    check("verify-otp: 11th+ attempt for one phone is 429 with Retry-After", last.status === 429 && !!last.retry, `${last.status}`);

    const ident = tag + "-login";
    const ls: number[] = [];
    for (let i = 0; i < 10; i++) ls.push((await call("POST", "/api/staff/login", { identifier: ident, password: "wrong-password" })).status);
    check("staff login: 9th+ wrong try for one username is 429", ls.slice(0, 8).every((s) => s === 401) && ls[9] === 429, ls.join(","));

    // review fix: rotating the second phone field must not dodge the per-phone limit
    const fixed = "7" + String(Date.now()).slice(-9);
    let rot = 0;
    for (let i = 0; i < 12; i++) rot = (await call("POST", "/api/auth/verify-otp", { phone: fixed, whatsapp_phone: "6" + String(1000000000 + i).slice(-9), otp: "000000" })).status;
    check("rotating whatsapp_phone cannot dodge the per-phone OTP limit", rot === 429, String(rot));

    // review fix: a stale "Super Admin" token for a demoted account must not pass requireSuperAdmin
    const demoted = await mk("demoted", {}, "Active", "Manager");
    clearStaffCache();
    check("token claiming Super Admin for a demoted account gets 403", (await call("GET", "/api/staff", undefined, { authorization: tok(demoted, "Super Admin") })).status === 403);

    // review fix: public cancel route applies the same staff checks
    const { checkStaffAccess, moduleForService } = await import("../src/middleware/staffAccess");
    clearStaffCache();
    const sus = await checkStaffAccess({ id: String(susp), role: "Manager", name: "x" }, moduleForService("turf"));
    check("suspended staff fails the shared check used by cancel (401)", !sus.ok && sus.status === 401);
    const np = await checkStaffAccess({ id: String(noPool), role: "Manager", name: "x" }, moduleForService("pool"));
    check("staff without pool permission fails the check for a pool booking (403)", !np.ok && np.status === 403);

    // different phone is unaffected
    const other = await call("POST", "/api/auth/verify-otp", { phone: "8" + String(Date.now()).slice(-9), otp: "000000" });
    check("another phone number is not blocked", other.status !== 429);
  } finally {
    await pool.query(`DELETE FROM staff_users WHERE username LIKE $1`, [tag + "%"]);
    await pool.query(`DELETE FROM rate_limits WHERE bucket LIKE 'otp-verify-%' OR bucket LIKE 'staff-login-%'`);
    server.close();
    await pool.end();
  }
  console.log(failed ? `\n${failed} check(s) FAILED` : "\nAll Phase 2 checks passed");
  process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
