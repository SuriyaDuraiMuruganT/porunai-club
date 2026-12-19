# Porunai Club: full project audit (senior developer + senior tester view)

Date: 19 Dec 2026. Scope: whole repo (`backend/`, `frontend/`, `scripts/`, `docs/`).
Method: read the backend end to end where it matters (app wiring, auth, booking/payment engine, uploads, DB init), read the frontend API layer, config and admin gate, ran typecheck, ESLint and `npm audit`, and used the knowledge graph (1,067 nodes) to find the biggest files and most-connected code.

**Not done (be aware):** no live penetration test, no payment/OTP test against real providers, no `next build` re-run, no Lighthouse or mobile-device pass, no query against the real database. Findings marked *(verify)* need a runtime check before we act on them.

**Severity key:** **Critical** = money or data can be lost or stolen now. **High** = serious, fix before launch. **Medium** = fix soon. **Low** = cleanup.

## 0. Scorecard

| Area | State |
|---|---|
| Backend typecheck / frontend typecheck | Pass |
| `npm audit` (both apps) | 0 vulnerabilities |
| ESLint | **53 errors, 431 warnings** (15 errors are false alarms from `frontend/.agents`) |
| Automated tests | **None** (0 test files, no test script) |
| CI (GitHub Actions) | **None** |
| Payment integrity | **Broken in 3 ways** (see C1-C3) |
| Access control | Better than the old report (staff routes now guarded), but still has holes (C4-C6, H1-H3) |
| Docs | `docs/REVIEW_REPORT.md` is out of date (its item A1 is fixed; its lint count is 38, now 53) |

---

## 1. Critical (fix first)

### C1. Razorpay payment check is skipped when the secret is missing
`backend/src/routes/bookingEngine.ts:491-504` (verify) and `:581-595` (webhook).
`if (secret) { ...verify signature... }`: if `RAZORPAY_KEY_SECRET` is unset, **any request with made-up `razorpay_*` values confirms the booking as PAID** and issues a QR pass. `initiate` (`:390`) also hands out a fake `order_test_...` id when keys are missing. One missing env var on Vercel turns the whole shop into "free bookings".
Fix: in production, refuse to start (or refuse the route) when Razorpay keys are missing; never "fail open". Same for the PlaySpots webhook (`:782-795`, signature only checked `if (secret)`).

### C2. A paid order can be reused for a different booking
`bookingEngine.ts:480-517` + `services/bookingHelpers.ts:858-930`.
`verify` takes `booking_id` and `razorpay_order_id` from the client. The signature proves "this order was paid", but nothing checks that this order belongs to **this** booking, or that the amount paid equals the booking total. `confirmBookingAndIssueQr` then sets `payment_status = 'PAID'` and `amount_paid = total` unconditionally.
Attack: pay Rs 1 for a cheap booking, then send that order/payment/signature with the `booking_id` of an expensive slot. The webhook has the same gap (it never compares the captured amount).
Fix: load the booking, require `booking.razorpay_order_id === razorpay_order_id`, and (webhook/verify) fetch or read the payment amount and compare it with `total_amount_paise`.

### C3. Anyone can create "Confirmed" bookings and free pool tickets
`backend/src/routes/bookings.ts:19-33` (`POST /api/bookings`) and `routes/pool.ts:104-121` (`POST /api/pool/bookings`) have **no auth and trust the client for amount, status and GST** (`status = "Confirmed"`, `total_amount = 300`...). The pool route also issues a working QR token. The frontend never calls either (I searched), so they are dead but live. `POST /api/pool/academy-blocks`, `/api/splits`, `/api/open-spots` are also unauthenticated and unvalidated.
Fix: delete the two booking routes, route all pool bookings through the booking engine (server-priced), and add validation to the rest.

### C4. Anyone can cancel any booking and trigger a refund
`bookingEngine.ts:1411-1432`. The body field `is_admin` comes **from the client**, and the owner check only runs `if (authUserId && booking.user_id ...)`, so an unauthenticated caller skips it entirely. Anyone who learns a booking id (it is returned in API responses and sits in URLs) can cancel it; the refund call to Razorpay (`:1481-1511`) then runs.
Fix: cancel needs either the owning customer's session or `requireStaff`; remove `is_admin` from the body; decide refund policy server-side only.

### C5. A caller can book "as" another user
`bookingEngine.ts:331`: `const userId = body.user_id || authUserId`. The client-supplied `user_id` wins over the signed session. Bookings (and coupons, my-bookings, QR) can be attached to someone else's account. Use only the session user.

### C6. The one-line permission list is fragile ("deny by default" is missing)
`backend/src/app.ts:68-94` protects routes by listing them one by one. Every new route is **public until someone remembers to add it**. Already visible: `PUT /api/pool/cms`, `GET /api/pool/slots`, etc. rely on that list. Fix: make staff routes live under one router with `requireStaff` applied once (or default-deny and whitelist public paths), and add a test that fails if a non-whitelisted route answers 200 without a token.

---

## 2. High

| # | Finding | Where | Fix |
|---|---|---|---|
| H1 | **No rate limiting anywhere.** OTP can be requested without limit (SMS/WhatsApp bill abuse) and each new OTP resets the 5-try counter, so a 6-digit code can be brute-forced. Staff login has no lockout. | `routes/auth.ts:137-173, 284-326`, `routes/staff.ts` login | Per-phone and per-IP limits (store in Postgres or Upstash, memory does not work on serverless), OTP lockout per phone, staff login lockout + delay |
| H2 | **Staff permissions are not enforced on the server.** `requireStaff` only checks "signed in". `permissions_json` and roles are used only by the admin UI, so any staff account can call finance, turf, pool, CMS and upload APIs directly. | `middleware/staffAuth.ts`, `app.ts` | Add `requirePermission("finance")` etc. per router |
| H3 | **Staff tokens are not revoked.** A suspended or deleted staff member keeps working for up to 12 hours (`requireStaff` never re-reads the user). The `x-admin-key` header is a permanent Super Admin bypass with no audit identity. | `staffAuth.ts:66-83` | Re-check status (cached 1 min), keep the key for break-glass only and log its use |
| H4 | **Admin uploads cannot work on Vercel.** Files are sent as base64 inside JSON (`routes/homeCms.ts:8-33`, limit `80mb`), but Vercel functions accept ~4.5 MB bodies. Your hero videos are 8-12 MB. | `app.ts:30-37` | Browser uploads straight to Supabase Storage using a signed upload URL |
| H5 | **80 MB JSON body limit on every public route**, parsed before any auth. Easy memory/CPU abuse. | `app.ts:30` | 100 KB default; larger limit only on the upload route (or remove after H4) |
| H6 | **Secrets and OTPs in logs.** Failed provider sends print the OTP to the log even in production (`auth.ts:214,246`); `dev_otp` is returned to the browser when `NODE_ENV !== "production"` and no provider is set (a staging deploy with a wrong NODE_ENV leaks login codes). | `auth.ts` | Log only in `development`; never return OTP outside local |
| H7 | **Customer JWT is hand-written**, valid 30 days, no revocation, also returned in the JSON body. Works, but it is security code to maintain yourself. | `auth.ts:48-85`, `staffAuth.ts` (a second copy) | Use `jose`; shorter access token + refresh, or server-side sessions |
| H8 | **Database setup runs on every cold start.** `initDatabase` executes the whole 753-line `schema.sql` plus data updates on each new serverless instance, with `pg` pool `max: 10` per instance (connection-limit risk on Supabase). | `db/init.ts`, `db/index.ts` | Versioned migrations run once in CI/deploy; pool max 1-3 + Supabase pooler (6543) |
| H9 | **Refund is sent to Razorpay inside an open DB transaction.** If `COMMIT` fails after the refund call, the money is refunded but the booking still shows paid. When keys are missing it records a fake `rfnd_test_...` as `PROCESSED`. | `bookingEngine.ts:1481-1521` | Commit status "REFUND_PENDING" first, call Razorpay after, store the result; fail closed in production |
| H10 | **No automated tests and no CI** for a system that takes payments. | repo | See section 6 |

## 3. Medium

- **No input validation layer.** Handlers destructure `req.body` and pass values to SQL (parameterised, so no injection found; the only template-built SQL is a harmless `turfEngine.ts:445`). Bad types become 500s or bad data. Add `zod` schemas per route.
- **No security headers on the API / no `helmet`**, no CSP on pages, and the staff token lives in `localStorage` (`lib/api.ts:34-47`), so any XSS steals an admin session. Prefer an httpOnly cookie for staff too.
- **`/api/health` is public and returns the database name** (`app.ts:97-105`). Return only `{ok:true}`.
- **Error handling:** no global error middleware, no request IDs, `console.error` only. Add structured logging (pino) and error monitoring (Sentry).
- **Weak data integrity in the schema:** 44 tables but only 13 foreign keys and 7 indexes. Booking tables (`service_bookings`, `booking_slots`, `booking_qr_passes`) need indexes on `resource_id`, `start_at/end_at`, `booking_status`, `razorpay_order_id`, plus a database-level **exclusion constraint** so two bookings can never overlap on the same resource even if app code has a race.
- **Slot-hold expiry:** pending slots expire via `expires_at`; I did not find a scheduled cleanup, and `release-lock` is open to anyone with a booking id *(verify)*.
- **Business-logic file sizes** make bugs hard to catch: `bookingEngine.ts` 1,924 lines, `turfAdmin.ts` 1,846, `bookingHelpers.ts` 1,553, `turfEngine.ts` 1,459, `init.ts` 1,207; frontend `BookingSlotsSection.tsx` 1,851, `CoworkingCmsStudio.tsx` 1,793, `HomePageSettingsPanel.tsx` 1,591, `UnifiedDeskPanel.tsx` 1,456.
- **"Selva Kumar"** is still the seeded founder name (`db/init.ts:584`, `FounderSection.tsx`).

## 4. Frontend and performance

- **ESLint: 53 errors.** 36 are `react-hooks/set-state-in-effect` (setting state inside `useEffect`, extra renders and flicker, e.g. `BookingSlotsSection`, `AuthModal`, `PoolBookingSection`, `TurfOpsDeskPanel`), 1 `purity` (`Math.random()` during render, `PassesExperience.tsx:149`), 1 `preserve-manual-memoization` (`MembershipsSection.tsx:109`). The other 15 errors are from `frontend/.agents/skills/...`; add it to ESLint ignores.
- **Unused code:** 184 unused-variable and 110 unused-expression warnings, 62 anonymous default exports.
- **Images:** 73 raw `<img>` and **0 `next/image`**, so no resizing, no lazy loading by default, no modern formats. `frontend/public` is 302 MB; hero/pool videos 8-12 MB each, some duplicated (`media/` and `uploads/` copies), `mascot-swim.webp` 7 MB, `goat.png` 4.5 MB. Move large media to Supabase Storage/CDN, compress, and use poster images.
- **Fonts** are loaded with a `<link>` to Google Fonts in `layout.tsx` (`no-page-custom-font`). Use `next/font` (faster, no third-party request, privacy-friendlier).
- **82 client components** with data fetched in `useEffect` in many of them. Move first-load data to server components and use SWR/TanStack Query for the rest.
- **SEO:** only `/turf` has its own title/description; 14 pages share one. No sitemap, robots, canonical or Open Graph tags found.
- **Accessibility:** not tested. Heavy animation (GSAP, framer-motion, three.js) needs a `prefers-reduced-motion` pass and keyboard/contrast checks on the booking flow.
- **Server calls itself over HTTP during SSR** (`lib/api.ts:7-14`): pages fetch `https://<this site>/api/...`. This is slow, breaks during build on a fresh deploy, and double-counts function invocations. Call the data layer directly from server components.

## 5. Tech stack: what I would change

| Today | Concern | Recommendation |
|---|---|---|
| Express app mounted inside a Next.js `pages/api` catch-all | Works, but mixes `pages/` with the `app/` router, runs a long-lived framework in short-lived functions, and shares one 4.5 MB body limit | Short term: keep it, fix H4/H8. Medium term: move routes to Next **Route Handlers** (or deploy the Express API as its own service) so each endpoint is small, typed and testable |
| Two `package.json`s with the same dependencies (`express`, `pg`, `cors`, `dotenv` in both) | Versions can drift; different TypeScript (backend 7.0.2, frontend 5.9.3) and `@types/node` (26 vs 20) | npm/pnpm **workspaces**, one lockfile, one TypeScript version |
| Raw SQL strings, 44 tables, schema applied at startup | No migration history, no types from the DB, hard to review changes | Versioned migrations (Supabase migrations, Drizzle or `node-pg-migrate`) and generated types |
| Hand-rolled JWT, OTP, rate limits | Easy to get subtly wrong | `jose`, `zod`, `helmet`, a rate-limit store (Upstash Redis or Postgres) |
| `tsx` runs the backend in `npm start` | Compiles TypeScript at runtime | Fine on Vercel; for any other host build with `tsc` and run `node dist` |
| Experimental Next flags `cacheComponents`, `partialPrefetching` | Stability risk while the booking pages depend on live data | Keep only if you have verified caching of live availability; otherwise turn off |
| No tests, no CI, no monitoring | Regressions go straight to customers | Vitest + Supertest (API), Playwright (flows), GitHub Actions (typecheck, lint, test, build), Sentry |
| Stale deployment files | `backend/vercel.json`, `backend/.vercelignore` after the "one app" merge | Delete or confirm unused |

## 6. Tester view: what must be tested (nothing is covered today)

**P0, money and access:**
1. Try to confirm a booking with no/forged Razorpay signature (with and without `RAZORPAY_KEY_SECRET`).
2. Pay a cheap order, replay it on an expensive booking id.
3. Cancel someone else's booking with and without a session, and with `is_admin:true`.
4. Hit every `/api/*` route with no token, a customer token and a staff token; expect 401/403 where required (auto-generate from the route list).
5. Webhook replay (same event id twice), webhook with wrong signature, amount mismatch.

**P1, booking logic:**
- Two people book the same turf slot at the same moment (race); pending-hold expiry; confirming after expiry.
- Refund boundaries: exactly 24 h and 6 h before start, 0 h, already started; partial 50%.
- Coupons: expired, usage limit reached concurrently, wrong service, stacking, percent vs flat, zero total.
- GST inclusive vs exclusive rounding; Rs 0 totals; `PAY_AT_VENUE`.
- Recurring bookings, reschedule, collect-balance, walk-in, maintenance blocks vs existing bookings, IST date edges (23:30-00:30, month end).
- QR: check-in twice, expired/revoked pass, forged token, pool QR.
- Split-bill rounding; open-spot last seat claimed by two players.

**P2, auth:** OTP expiry, wrong code x5, resend, new vs existing user, handle collisions, logout, token expiry, staff suspend while logged in.

**P3, UX and non-functional:** mobile (375 px) for turf/pool/coworking booking, slow 3G load of home page, reduced-motion, keyboard-only checkout, Lighthouse budget (LCP under 2.5 s), upload of a 10 MB file on the deployed site, admin screens with empty database.

## 7. Content and product gaps (carried over from the earlier report, still open unless noted)
- Founder name (seed default "Selva Kumar"), contact details in the footer, real cancellation/refund/privacy policy text, per-page titles, empty hero/reel media, demo numbers on the admin overview, `/about` marketing claims to confirm ("Olympic-grade", "Zero spam", "Rs 0 booking fee").
- Image file names with spaces/typos (`Banqurt hall.jpg`, `swiiming pool.jpg`, `porunai-logo-ta.png.png`).
- Old DB password and `SUPER_ADMIN_KEY` in git history must be rotated if not already.

## 8. Proposed order of work (for your approval)

**Phase 1: stop the bleeding (security and money), about 1-2 days**
C1, C2, C3 (delete dead routes), C4, C5, C6, H5, H6; add a route-protection test.

**Phase 2: harden, about 2-3 days**
H1 rate limits, H2 server-side permissions, H3 token re-check, H4 direct uploads, H8 migrations + pool settings, H9 refund flow, `zod` validation, helmet, health endpoint, DB indexes + overlap constraint.

**Phase 3: quality and tests, about 3-4 days**
Vitest/Supertest suite for sections 6 P0-P2, Playwright smoke flows, GitHub Actions CI, fix the 38 real ESLint errors, ignore `.agents`, remove dead code and stale files, TypeScript/dependency alignment (workspaces).

**Phase 4: performance and polish, about 3-4 days**
`next/image` + media compression/CDN, `next/font`, server-side data loading for public pages, SEO metadata/sitemap, accessibility pass, split the 1,500-2,000 line files, content fixes from section 7.

**Phase 5 (optional): architecture**
Move API to Route Handlers or a separate service, Sentry + structured logs.
