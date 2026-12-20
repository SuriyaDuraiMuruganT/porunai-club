# Frontend report and pre-launch checklist

Date: 20 Dec 2026. Covers the customer site and admin screens in `frontend/`, plus what has to be true before the site goes on the company's private server.

What was **measured** is marked as such. What was **not measured** (no Lighthouse run, no bundle analysis, no real phone testing) is listed at the end so nothing here is read as a promise.

## 1. My opinion: where the site is now

**As given (19 Dec audit):** the screens worked and looked finished, but the system underneath was not safe to take money or real customers. Payments could be confirmed without paying, any booking could be cancelled and refunded by a stranger, there was no rate limiting on login codes, no tests, and no automated checks.

**Now:**

| Area | Then | Now |
|---|---|---|
| Payment and booking safety | 3 ways to get paid bookings for free | Fixed and covered by tests; the server refuses online payment until Razorpay keys exist |
| Access control | Open routes, client-controlled admin flag | Fixed; staff permissions enforced on the server |
| Login code abuse | No limits | Limits per address and per phone number |
| Automated checks | None | CI on every change: typecheck, lint, build, backend tests, 23 browser tests |
| Lint | 53 errors, 431 warnings | 0 errors, 228 warnings |
| Speed and search | Media 242 MB, no sitemap/robots | Media about 75 MB tracked, fonts via `next/font`, sitemap, robots, noindex on private pages |
| Biggest booking page | One 1,851-line file | 164-line frame plus small files |
| Dependencies | 0 known vulnerabilities | 0 known vulnerabilities (rechecked today) |

**Honest verdict:** the foundations are now sound and I would be comfortable with a **closed pilot** (staff and a few invited customers). I would **not** open it to the public yet, for three reasons that are not code quality problems:

1. **Customers cannot log in on the live site** until SMS or WhatsApp code delivery works. This is the biggest blocker, because booking, My Bookings and cancelling all need sign-in.
2. **Online payment has never been run with real Razorpay keys.** Everything about it is tested only in the local test mode.
3. **Only the turf can be confirmed without online payment.** Pool, coworking, banquet and cafe bookings stay as a 10-minute hold until paid online.

## 2. Frontend things that should change

### Fix before public launch

| # | Change | Why | Measured |
|---|---|---|---|
| F1 | **Add error, not-found and loading pages** (`error.tsx`, `not-found.tsx`, `loading.tsx` in `src/app`) | None exist, so a crash or a wrong address shows the framework default instead of a branded page with a way back | Yes: none found in `src/app` |
| F2 | **Make login failures visible to the customer** | The server answers "ok" when the code could not be sent; the screen then waits for a code that never comes. It needs a "didn't get it? resend / try another way" path and a clear message when delivery fails | Read from the code |
| F3 | **Full mobile pass on a real phone** for the five booking pages, login and checkout | Most customers will book on a phone; only desktop-size browser runs were done | Not measured |
| F4 | **Lighthouse run on home, turf and one booking page** (performance, accessibility, SEO) | There are no numbers yet; the media was shrunk and fonts fixed but nothing was scored | Not measured |
| F5 | **Real Razorpay test-mode run** of the payment window, success, failure and a closed window | The payment screen is only tested with the local fallback | Not measured |

### Fix soon after launch

| # | Change | Why | Measured |
|---|---|---|---|
| F6 | **Move 73 `<img>` tags to `next/image`** | Automatic resizing and modern formats; fewer bytes on phones. (Only 1 `<img>` lacks `alt` text, which is good.) | Yes |
| F7 | **Split the 8 admin screens over 900 lines**: `CoworkingCmsStudio` (1,793), `HomePageSettingsPanel` (1,591), `UnifiedDeskPanel` (1,456), `TurfCalendarSuitePanel` (1,272), `PoolCmsStudio` (1,148), `TurfSettingsModePanel` (1,043), `TurfOpsDeskPanel` (988), `TurfCmsStudio` (960). Write browser tests for each first | Hard to change safely; the browser tests do not cover any admin screen | Yes |
| F8 | **Clear the 228 lint warnings**: 78 unused expressions, 73 `<img>`, 40 unused variables, 36 state-set-in-effect, 1 hook dependency | Each one is small, but together they hide new problems | Yes |
| F9 | **Reduce client-side code**: 93 of 107 component files are marked `"use client"` | More JavaScript than needed for pages that are mostly text | File count only; bundle size not measured |
| F10 | **Trim media further**: two 2 MB videos on the home page plus a 2 MB pool video | Slow on mobile data | Yes |

### Nice to have

- Keyboard-only and screen-reader pass on the booking steps (the date and slot buttons already carry labels).
- English and Tamil text check on every screen (the booking page has a switch; other pages were not checked).
- Remove the login "Dev Test OTP" hint from production builds if it is ever bundled (it only appears when the server returns a code, which only happens in development).

## 3. Checklist: before deploying to the private server

Work top to bottom. Do not skip a section.

### A. Accounts and keys (you)
- [ ] Generate `JWT_SECRET`, `OTP_HMAC_SECRET`, `QR_HMAC_SECRET` yourself (long random values); never reuse the development ones.
- [ ] Razorpay: create the account, get **test** keys first, then live keys; set the webhook secret.
- [ ] SMS provider working for Indian numbers (sender registration is usually required) and/or WhatsApp **message templates** approved by Meta.
- [ ] Decide who gets the staff accounts and what each role may do.

### B. Server
- [ ] PostgreSQL 14 or newer, with a daily backup and a tested restore.
- [ ] HTTPS in front of the site (reverse proxy), `TRUST_PROXY` set correctly so rate limits see real visitor addresses.
- [ ] `NODE_ENV=production`; run `npm run build` then `npm start`, never `next dev`.
- [ ] Set `NEXT_PUBLIC_SITE_URL` to the real address; `AUTO_MIGRATE` and `UPLOADS_DIR` as in `SETUP.md`; `STRICT_PERMISSIONS` on.
- [ ] Uploads folder on disk that survives restarts and is backed up.
- [ ] Firewall: only the proxy ports open to the public; the database not reachable from outside.

### C. Before the first customer
- [ ] Log in on the live site from a real phone and receive the code (this is today's blocker).
- [ ] Razorpay **test mode** end to end on the live address: pay, fail, close the window, cancel, refund. Check the webhook confirms the booking.
- [ ] Turf: decide whether Pay at venue stays on; same decision for the other four services.
- [ ] Run `npm run test:e2e` against a staging copy; all 23 must pass.
- [ ] Add the error, not-found and loading pages (F1) and a visible resend path on login (F2).
- [ ] Lighthouse and a real-phone pass (F3, F4).
- [ ] Switch to Razorpay **live** keys, make one small real booking yourself, then refund it.

### D. After launch
- [ ] Watch the logs for the first week (failed code sends, payment webhooks, 5xx errors).
- [ ] Set a reminder for dependency updates (`npm audit`) each month.
- [ ] Plan F6 to F10 as normal work, one at a time.

## 4. Not measured

No Lighthouse score, no bundle-size analysis, no test on a real phone or on other browsers than Chromium, no load test, no check of the admin screens by browser tests, and no run against real SMS, WhatsApp or Razorpay.
