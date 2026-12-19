# Phase 1: security and payment fixes (branch `phase1-security-fixes`)

Date: 19 Dec 2026. Based on `docs/AUDIT_REPORT.md` items C1-C6 plus the small fixes (H5, H6, health endpoint).
Status: **done and tested, not committed** (nothing is committed until you approve).

## 1. What changed, item by item

| ID | Problem found | What was done | File |
|---|---|---|---|
| C1 | If `RAZORPAY_KEY_SECRET` was missing, payment verification and the Razorpay webhook were skipped, so a forged request confirmed a booking as PAID. Same for the PlaySpots webhook. | **Fail closed.** Missing secret in production now returns `503`. Local development keeps a test-mode fallback. | `config.ts`, `routes/bookingEngine.ts` |
| C1b | Booking creation silently used a fake `order_test_...` order when Razorpay failed or had no keys. | Online payment without keys returns `503 ONLINE_PAYMENT_UNAVAILABLE` ("Please choose Pay at venue"). If real keys are set and Razorpay rejects the order, it returns `502` instead of a fake order. Pay-at-venue still works. | `routes/bookingEngine.ts` |
| C2 | A payment for one order could confirm any other booking (order id was never matched to the booking, amount never compared). | Verify now requires `razorpay_order_id` to equal the order stored for **that** booking. The webhook compares the captured amount (paise) with the booking total and ignores mismatches. | `routes/bookingEngine.ts` |
| C3 | `POST /api/bookings` and `POST /api/pool/bookings` were public, trusted the client's amount and status, and the pool one issued a QR. The frontend never used them. | **Deleted both routes.** `/api/splits` and `/api/open-spots` now validate types, lengths and ranges. `academy-blocks` stays staff-only. | `routes/bookings.ts`, `routes/pool.ts` |
| C4 | Anyone could cancel any booking (and trigger a refund) by sending `is_admin: true`, or by sending no session at all. | Removed `is_admin`. Cancelling needs a **staff sign-in** or the **customer's own session**; a customer can only cancel their own booking. Without keys, production no longer records a fake "PROCESSED" refund (it stays `PENDING`). | `routes/bookingEngine.ts` |
| C5 | `user_id` in the request body overrode the signed-in user, so a booking could be attached to another account. | `user_id` from the body is ignored; only the signed-in session counts. | `routes/bookingEngine.ts` |
| C6 | Routes were protected by a hand-kept list, so any new route was public by default. | **Default deny.** Every `/api` route needs a staff sign-in unless it is on `PUBLIC_API_ROUTES` (a short list in `app.ts`, grouped and commented). | `app.ts` |
| H5 | Every route accepted an 80 MB JSON body before any auth check. | Guard runs first; JSON bodies are limited to 1 MB; 80 MB only for the staff-only `/api/admin/upload`. | `app.ts` |
| H6 | OTP codes were printed to logs when sending failed, and `dev_otp` was returned whenever `NODE_ENV !== "production"`. | Codes are printed/returned only when `NODE_ENV === "development"`. Elsewhere only a masked phone number is logged. | `routes/auth.ts` |
| Health | `/api/health` exposed the database name. | Returns only `{ "ok": true }`. | `app.ts` |

## 2. Behaviour you will notice

- **Until Razorpay keys are added in production:** online payment shows "Online payment is not available yet. Please choose Pay at venue." Pay-at-venue, walk-in and staff bookings work as before. When `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` (and `NEXT_PUBLIC_RAZORPAY_KEY_ID` on the frontend) are set, online payment turns on by itself.
- **Customers must be signed in to cancel.** Guest bookings (made without an account) can only be cancelled by staff.
- **An unknown `/api/...` path now answers `401` instead of `404`** for anonymous callers (default deny).
- **Local `npm run dev`** is unchanged: it runs through Next.js (`NODE_ENV=development`), so the OTP still shows in the terminal and `dev_otp` still appears in the API response. If you run the backend alone (`tsx` with no `NODE_ENV`), the OTP is no longer printed; set `NODE_ENV=development` for that.
- **Adding a public route:** add one line to `PUBLIC_API_ROUTES` in `backend/src/app.ts`. Forgetting it makes the route private (safe), and the route-protection test lists the current public routes.

## 3. Errors and problems met while doing it, and how each was fixed

| # | What went wrong | Cause | Fix |
|---|---|---|---|
| E1 | `npm run typecheck` printed the `tsc` help text instead of checking. | The root script runs `npm --prefix frontend exec tsc -- --noEmit` and the output looked like a help screen. | Ran `tsc -p . --noEmit` directly in `backend/` and `frontend/`; both pass (exit 0). The root script should be reviewed in Phase 3. |
| E2 | `npm run lint` looked clean in the background log. | The output was cut short. Running ESLint directly shows 53 errors and 431 warnings (15 errors are inside `frontend/.agents`). | Not part of Phase 1. Recorded for Phase 3 (ESLint must ignore `.agents`). |
| E3 | Test "forged payment is refused (503)" returned `500`. | The verify handler took a database connection **before** checking the secret, so a missing database gave 500 first. | Moved the secret/signature check above `pool.connect()`. Forged requests are now rejected without touching the database. |
| E4 | Test "anonymous caller cannot cancel" returned `500`, not `401`. | Same pattern in the cancel handler (connection first, auth check second). | Moved the staff/customer check above `pool.connect()`. |
| E5 | The online-payment guard in `bookings/initiate` also ran after the connection was taken. | Same pattern. | Moved the guard to the first lines of the handler. |
| E6 | `Cannot find module '/tmp/eslint.json'` when summarising lint results. | Git Bash `/tmp` is not the same folder Node sees on Windows. | Wrote the file to the session scratch folder with a Windows path. |
| E7 | `top-level await` failed with `TransformError` in a quick `tsx` script. | The backend compiles to CommonJS, which has no top-level await. | Wrapped the script in `async function main()`. |
| E8 | Integration check: "legit payment confirms" and "right-amount webhook confirms" failed. | Test bookings were made with Pay-at-venue, which starts as `CONFIRMED`, so the payment code returned early. A test-design error, not a code error. | The test now turns each booking into an unpaid online booking (`PENDING_PAYMENT`, slots `PENDING`) before attacking it. |
| E9 | Integration check: "user_id ignored" failed with `owner is null`. | The booking helper links a booking to whatever account owns the **phone number** typed in, so the owner was not null. | The check now asserts the owner is **not** the spoofed account. The phone-linking behaviour itself is logged as new finding N2 below. |
| E10 | A **deadlock** (`DeadLockReport`, postgres `deadlock.c`) was logged when the app started against the local database. | Two processes ran `initDatabase()` (the full schema) at the same moment against one database. | Not caused by Phase 1. Logged as N1; fixed properly by running migrations once, outside app start (Phase 2, item H8). |
| E11 | Git warnings: "LF will be replaced by CRLF". | Windows line-ending setting. | Harmless; no change needed. |

## 4. How it was tested

**Automatic tests, no database needed:** `cd backend && npm test`, **46 pass, 0 fail**.
- `tests/routeProtection.test.ts`: an unlisted new route is `401`; 27 staff-only routes return `401` anonymously and with a made-up token; 11 public website routes are never `401/403`; anonymous cancel with `is_admin:true` is `401`.
- `tests/paymentsFailClosed.test.ts` (production mode, no Razorpay keys): forged verify `503`, unsigned Razorpay webhook `503`, unsigned PlaySpots webhook refused, online booking `503` while pay-at-venue is not blocked, no `dev_otp` in responses.

**Attack check against the real local database:** `cd backend && npm run test:integration` (start `npm run db` first). It creates three throw-away bookings, attacks them, and deletes them (0 left over). **13 of 13 checks passed:**
- spoofed `user_id` ignored; forged signature `400`; payment for order A cannot confirm booking B (`400`, B stays unpaid); right payment still confirms (`PAID`);
- webhook with the wrong amount ignored; webhook with the right amount confirms;
- anonymous cancel with `is_admin:true` `401`; signed-in stranger `403`; staff cancel `200`.

Also: `tsc` passes in `backend/` and `frontend/`; the frontend was not changed. I confirmed that every `/api/...` path the frontend calls is either on the public list or an admin call that sends the staff token.

**Not tested:** real Razorpay payments and webhooks (no keys yet), real SMS/WhatsApp sending, and a deployed Vercel run.

## 5. Files and directories

```
PORUNAI NEW/
├── backend/
│   ├── package.json                  (changed: added "test" and "test:integration" scripts)
│   ├── src/
│   │   ├── app.ts                    (changed: default-deny guard, PUBLIC_API_ROUTES, body limits, health)
│   │   ├── config.ts                 (changed: isProduction, razorpayConfigured(), allowTestPayments())
│   │   ├── middleware/
│   │   │   └── staffAuth.ts          (changed: new getStaffFromRequest(); requireStaff uses it)
│   │   └── routes/
│   │       ├── auth.ts               (changed: OTP logging and dev_otp only in development)
│   │       ├── bookingEngine.ts      (changed: initiate, verify, webhooks, cancel)
│   │       ├── bookings.ts           (changed: removed public POST /api/bookings; validation)
│   │       └── pool.ts               (changed: removed public POST /api/pool/bookings)
│   └── tests/                        (NEW)
│       ├── helpers.ts                starts the real app on a random port
│       ├── routeProtection.test.ts   default-deny and public-route tests
│       ├── paymentsFailClosed.test.ts production-mode payment tests
│       └── integration.manual.ts     attack check against a real local database
└── docs/
    ├── AUDIT_REPORT.md               (NEW, from the audit step)
    └── PHASE1_CHANGES.md             (NEW, this file)
```

Other files show as modified or new in `git status` but were **already like that before Phase 1** and were not touched by it: `.gitignore`, `SETUP.md`, root `package.json`, `package-lock.json`, `scripts/dev.mjs`, `scripts/localdb.mjs`, `docs/LOCAL_DATABASE.md/.pdf`, `graphify-out/`, `.claude/`.

## 6. New findings discovered during Phase 1 (for Phase 2)

- **N1. Concurrent database setup deadlocks** (E10). Run schema/migrations once at deploy time, not on every start.
- **N2. Bookings link to an account by phone number.** A guest who types someone else's phone number attaches the booking to that person's account (it shows in their "My bookings"). Low money risk, but it is spam/privacy noise. Fix: link by phone only after OTP verification.
- **N3. Staff permissions are still not enforced per module on the server** (audit H2), and staff tokens still live 12 h after suspension (H3).
- **N4. No rate limit on OTP or staff login** (audit H1). This is the next most important item.
- **N5. The refund request to Razorpay is still sent inside the database transaction** (audit H9).
- **N6. `POST /api/pool/academy-blocks`, CMS and turf admin bodies are not validated** (zod planned for Phase 2).

## 7. Before deploying this branch

1. Make sure `JWT_SECRET`, `OTP_HMAC_SECRET`, `QR_HMAC_SECRET` are set on Vercel (the app refuses to start without them in production).
2. Optionally set `SUPER_ADMIN_KEY` and `ADMIN_BOOTSTRAP_*` as before.
3. Razorpay and PlaySpots keys can be added later; until then online payment and those webhooks answer `503` on purpose.
4. Redeploy after changing environment variables.

## 8. Next

Review this file and the diff (`git diff`), then tell me whether to commit this branch. Phase 2 (rate limits, server-side permissions, token re-check, direct uploads, migrations, validation) is next when you approve.
