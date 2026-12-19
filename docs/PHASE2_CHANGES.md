# Phase 2: abuse protection, server-side permissions, migrations (branch `phase1-security-fixes`)

Date: 19 Dec 2026. Builds on `docs/PHASE1_CHANGES.md`. Status: **done and tested, not committed.**

## 1. What changed

| Item | Problem | What was done | Files |
|---|---|---|---|
| H1 Rate limits | OTP send/verify, staff login, coupons, booking, cancel, enquiries had no limits (OTP guessing, SMS-bill abuse, password guessing). | Limits keep their counters in **PostgreSQL** (table `rate_limits`), so they are shared by every server and survive restarts. Over the limit gives `429` + `Retry-After`. Table below. | `middleware/rateLimit.ts`, `app.ts`, migration 0001 |
| H2 Permissions | Staff permissions (turf, pool, cowork, banquet, cms, finance) only hid buttons; the API let any staff member call any admin route. | New `enforceStaffAccess` checks the permission on the server for those modules. Super Admin is never blocked. Shared tools (walk-in desk, gate scan, uploads, coupons) stay open to all active staff. | `middleware/staffAccess.ts`, `app.ts` |
| H3 Suspended staff | A suspended or deleted staff member kept access until the 12 h token expired. | Every staff request re-checks the account (cached 30 s): must exist and be `Active`. The role comes from the database, not the token. | `middleware/staffAccess.ts` |
| H8 Migrations | The schema ran on every start; two servers starting together **deadlocked**. | `runMigrations()` takes a database advisory lock, so concurrent starts queue. Numbered SQL files in `src/db/migrations/` are applied once and recorded in `schema_migrations`. New command `npm run migrate`; `AUTO_MIGRATE=false` stops the app from migrating at start. | `db/migrate.ts`, `scripts/migrate.ts`, `app.ts` |
| Indexes | Hot lookups had no index. | Added indexes for `booking_slots(booking_id)`, bookings by user, pending-expiry sweep, OTP by phone. (The slot double-booking guards already existed in the schema.) | `migrations/0001_*.sql` |
| H9 Refunds | The Razorpay refund call ran inside the database transaction; a failed commit could refund money while the booking stayed paid. | The cancellation is committed first as `refund_status = PENDING`; the gateway call happens after, then the result (`PROCESSED` / `FAILED`) is saved. A crash in between leaves `PENDING`, which staff can see. A `receipt` is now sent to Razorpay. | `routes/bookingEngine.ts` |
| Validation | Most bodies were unchecked. | `zod` schemas (type and size limits, unknown fields kept) for OTP send/verify, staff login, staff create (password min 10 chars), coupons, booking initiate, subscribe, pool pricing, academy blocks. Bad input gives `400`. | `validation/schemas.ts`, `middleware/validate.ts` |
| Headers | No security headers on API responses. | `helmet` on `/api`; `x-powered-by` off. | `app.ts` |
| Proxy | Behind nginx the app would see the proxy's address, which breaks rate limits. | `TRUST_PROXY` setting (off by default). | `app.ts` |
| Storage | Upload folder was fixed to `frontend/public/uploads`. | `UPLOADS_DIR` setting for a persistent folder on a private server. | `paths.ts` |

### Rate limits

| Action | Limit |
|---|---|
| Send OTP | 5 per hour per phone, 20 per hour per IP |
| Verify OTP | 10 per 15 min per phone, 60 per 15 min per IP |
| Staff login | 8 per 15 min per username, 30 per 15 min per IP |
| Coupon check | 60 per 10 min per IP |
| Start a booking | 10 per 10 min per phone, 30 per 10 min per IP |
| Cancel | 20 per 10 min per IP |
| Newsletter / enquiries | 10 per hour per IP |
| Splits / open spots | 30 per 10 min per IP |

If the database cannot be reached the limiter lets the request through and logs it (the route needs the database anyway).

## 2. New settings (all optional)

| Variable | Meaning |
|---|---|
| `TRUST_PROXY` | Number of proxies in front (e.g. `1`), or `loopback`, or `true`. Set it when running behind nginx / a load balancer, otherwise every visitor shares one rate-limit bucket. Leave unset when there is no proxy. |
| `AUTO_MIGRATE` | `false` = the app does not touch the schema at start; run `npm run migrate` once per deploy instead (recommended on a private server). |
| `UPLOADS_DIR` | Folder for admin uploads when Supabase Storage is not used. Must be persistent and backed up. |
| `STRICT_PERMISSIONS` | `true` = a module permission must be explicitly `true`. Default keeps today's behaviour (only `false` blocks), so existing staff are not locked out. |

## 3. Behaviour you will notice

- Wrong-OTP guessing and password guessing now stop with "Too many attempts" (429).
- A staff member with a permission switched off now gets `403` from the API, not just a hidden menu.
- Suspending a staff account takes effect within about 30 seconds.
- Staff passwords created from now on need at least 10 characters.
- `x-admin-key` still works everywhere but every use is written to the log.

## 4. Errors and problems met, and fixes

| # | Problem | Cause | Fix |
|---|---|---|---|
| E1 | My own test "staff with pool:false can use another route" failed with 403. | The test used `GET /api/staff`, which is Super Admin only by design. | Test now uses `GET /api/admin/bookings`. Code was right. |
| E2 | Unit tests printed `rate-limit check failed, letting the request through` many times. | Unit tests run with an unreachable database on purpose. | Expected (fail-open path); the count of tests is unaffected. |
| E3 | Wanted to run `scripts/migrate.ts` under `tsc`. | `tsconfig` only included `src/`. | Added `scripts/` to `include`. |
| E5 | An automated security review found that the permission check matched paths case-sensitively, while Express routes case-insensitively, so `/POOL/...` or `//pool/...` would skip the permission check. | Path was compared as written. | `moduleForRequest` now lower-cases the path and collapses repeated slashes; 4 regression assertions added. |
| E6 | Review: the per-phone OTP limit counted `phone` first, but some OTP handlers read `whatsapp_phone` first, so rotating the second field dodged the limit. | Limiter and handler picked different fields. | The limiter now counts every phone field present (`phone`, `whatsapp_phone`, `customer_phone`). |
| E7 | Review: `requireSuperAdmin` re-read the role from the token and overwrote the database role, so a demoted account with an old "Super Admin" token still passed. | `requireStaff` always re-parsed the token. | `requireStaff` now keeps the identity already resolved by the global guard. |
| E8 | Review: the booking-cancel route is public for customers, so a suspended staff token (or one without the module permission) skipped the staff checks there. | The global staff check does not run on public routes. | Shared `checkStaffAccess()` (active account + module permission for the booking's service) is called from cancel. |
| E4 | Possible double-run of the schema from `initDatabase()` at import. | Old code started it at import time. | Replaced by `runMigrations()` (locked); `AUTO_MIGRATE=false` skips it. |

## 5. Tests

- `cd backend && npm test`: **49 pass, 0 fail** (3 new: permission mapping, 400 on bad bodies, fake token).
- `npm run test:integration:phase2` (real local Postgres, 14 checks, all pass): migrations are idempotent; **3 migrations at once do not deadlock**; permitted staff passes; `pool:false` gets 403; Super Admin passes; suspended and deleted accounts get 401; `x-admin-key` works; wrong OTP is 429 after 10 tries (other phones unaffected); staff login is 429 after 8 wrong tries. Test data is removed afterwards.
- `npm run test:integration` (Phase 1 attacks, re-run after the refund change): all pass.
- `tsc` passes in `backend/` and `frontend/`; `npm audit`: 0 vulnerabilities.

**Not tested:** a real Razorpay refund (no keys), several servers behind a real proxy, a deploy.

## 6. Files

```
backend/
├── package.json                    (+ zod, helmet; scripts: migrate, test:integration:phase2)
├── tsconfig.json                   (include scripts/)
├── scripts/migrate.ts              NEW  run once per deploy
├── src/
│   ├── app.ts                      limits, validation, helmet, trust proxy, access check, migrations
│   ├── paths.ts                    UPLOADS_DIR, MIGRATIONS_DIR
│   ├── db/migrate.ts               NEW  locked migration runner
│   ├── db/migrations/0001_rate_limits_and_indexes.sql   NEW
│   ├── middleware/rateLimit.ts     NEW
│   ├── middleware/staffAccess.ts   NEW
│   ├── middleware/validate.ts      NEW
│   ├── validation/schemas.ts       NEW
│   └── routes/bookingEngine.ts     refund moved after commit
└── tests/
    ├── validationAndAccess.test.ts NEW
    └── integration.phase2.manual.ts NEW
package.json (root)                 + "migrate" script
docs/PHASE2_CHANGES.md              NEW (this file)
```

## 7. Not done yet (and why)

- **Direct browser-to-storage uploads (H4).** Needs the company's decision on storage (local disk vs Supabase). Until then uploads still go through the server (80 MB limit, staff only). On a private server, files saved to `UPLOADS_DIR` must be served by nginx; Next.js does not serve files added after the build.
- **Phone-number linking (N2).** A guest booking still attaches to the account that owns the typed phone number. Fixing it changes the booking flow (link only after OTP), so I left it for your decision.
- **Validation for the remaining admin bodies** (CMS, turf admin): the high-risk public and money routes are covered; the long tail is Phase 3.
- **Frontend lint errors, `next build` re-run, CI, monitoring**: Phases 3 and 4.

## 8. Deploying on the private server

1. Phase 1 secrets (`JWT_SECRET`, `OTP_HMAC_SECRET`, `QR_HMAC_SECRET`), `NODE_ENV=production`, `DATABASE_URL`.
2. Set `TRUST_PROXY=1` if nginx or a load balancer is in front.
3. Run `npm run migrate` once, then start the app with `AUTO_MIGRATE=false` (safe with several copies).
4. Set `UPLOADS_DIR` (and have nginx serve it) or configure Supabase Storage.
