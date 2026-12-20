# Browser tests

A real browser (Chromium, driven by Playwright) and the real API with a real database. They exist so that large screens, starting with the turf booking page, can be changed or split with a safety net.

Run them: `npm run test:e2e` inside `frontend/`. The first time on a machine, also run `npx playwright install chromium`.

## What they cover (30 tests)

| File | What it checks |
|---|---|
| `smoke.spec.ts` | Home, turf, pool, coworking, banquet, cafe, passes and about load without script errors; private pages carry `noindex`; `robots.txt` and `sitemap.xml` are served; the API answers health checks and refuses staff routes without sign-in. |
| `booking-api.spec.ts` | A guest books pay-at-venue and the slot is then taken (a second try gets 409); a guest cannot cancel; a signed-in customer books, sees it in My Bookings and cancels it, and a different customer cannot cancel it (403); wrong login codes are rejected. |
| `booking-all-services.spec.ts` | For each of turf, pool, coworking, banquet and cafe, the permanent test customer books, sees the booking under My Bookings, and cancels it so the slot is free again. Turf is confirmed at once (pay at venue); the other four are paid online, so they are created as a 10-minute PENDING hold. Whole-venue slots (turf, banquet) disappear from the free list while booked. |
| `password-login.spec.ts` | Mobile + password sign-in: register, stay signed in, log in again, wrong password and unknown number get the same answer, short password and bad number are refused, the permanent test account logs in, an unconfirmed password account is not given someone else's guest booking, and a number with guest bookings cannot be claimed. |
| `booking-ui.spec.ts` | Clicks through the turf booking page: sport, date, slot, details, Pay at Venue, confirm, "Booking Confirmed!". A guest is asked to sign in before the booking is placed. The page will not continue when the club rules are unticked. |

## How they run

- Playwright starts its own copy of the site (with the API inside it) on port 3100 in **development mode**. Only development mode returns the one-time login code in the response (`dev_otp`), which is how the tests sign in without a real SMS.
- **They only run against a database on this machine** (or CI). `e2e/db.ts` refuses any other host unless `ALLOW_REMOTE_E2E=1`.
- Before the tests (`e2e/global-setup.ts`): the rate-limit counters are cleared (so repeated local runs are not blocked by the login-code limit) and "Pay at venue" is switched on for the turf. After the tests: the setting is put back and every row the tests created (names starting with "E2E Test") is deleted.
- CI: the `e2e` job in `.github/workflows/ci.yml` runs them against a fresh Postgres; on failure the report and screenshots are kept as a downloadable artifact for 7 days.

## Things learned while writing them (errors and fixes)

| Problem | Cause | Fix |
|---|---|---|
| Booking returned 400 | The club only accepts bookings up to 30 days ahead; the test used dates up to 55 days out | Tests use 3 to 27 days ahead |
| Slots looked "free" but were not | Slot availability is the `status` field (`AVAILABLE`), not `is_booked` | Filter on `status` |
| Signed-in UI test still saw a guest | The site only trusts a session found in local storage (`porunai_user`, `porunai_token`), not the cookie alone | The test copies the session into local storage after the API sign-in |
| Login code missing on later runs | The login-code limit (20 per hour per address) persists in the database; also phone numbers starting with 5 are invalid | Setup clears the counters; tests use numbers starting 6 to 9 |
| "Empty name" test could not work | For a signed-in customer the name field refills itself | Replaced by the "rules not accepted" check |
| Heading text lookups failed | Titles come from the CMS and can change; the heading also appeared as a toast | Tests anchor on form fields and roles |

## Gap found by the tests, now fixed

The club can switch **Pay at venue** off for the turf (it is off by default) and the booking page hides the button, but the server did not check the setting: anyone sending the request directly, with only a phone number, got a CONFIRMED booking without paying. The server now answers 403 with code `PAY_AT_VENUE_DISABLED` (turf only; the other services have no such setting). Covered by `server refuses pay-at-venue bookings when the club has switched it off` here and by a check in `backend/tests/integration.manual.ts`.

## Limits

- Only Chromium, desktop size. No phone-size layout and no Razorpay checkout (there are no payment keys yet).
- The booking page test depends on the turf using fixed 75-minute slots (the club's current setting). If the club switches to flexible timing, `reachReviewStep` in `booking-ui.spec.ts` needs the start-time-then-end-time version.

## The permanent test account

A normal customer row in the local / CI database: **name** "Permanent Test Account", **phone** `9000000000` (change it with `E2E_TEST_PHONE`). It signs in with mobile number and password (default `Porunai-Test-1234`, change with `E2E_TEST_PASSWORD`; a throw-away value for local and CI databases only). The one-time code login is switched off in the screen (`OTP_LOGIN_ENABLED` in `AuthModal.tsx`) and can be turned back on later.

- The tests create it if it is missing and never delete it (cleanup only removes rows named "E2E Test...").
- To use it by hand on the local site: `npm run test-account` inside `frontend/` (creates it if needed), then sign in with the number and password above.
- It is never created in production: `frontend/scripts/test-account.mjs` and the tests refuse any database that is not on this machine.
- Its bookings are named "E2E Test ...", so a test run removes them. If you book by hand with it, use another name to keep the booking.

## Finding: only the turf can be confirmed without online payment

Pay at venue is honoured for the turf only. For pool, coworking, banquet and cafe the server creates a PENDING booking that expires after 10 minutes unless it is paid online. Until the Razorpay keys are added, those four services cannot complete a booking (the tests therefore stop at the hold). If the club wants pay-at-venue for them too, that is a separate decision.

## Mobile and password login

Customers register and log in with mobile number + password. The number is **not** confirmed by a code, so such an account is never linked to guest bookings made with that number, My Bookings only shows bookings made while signed in, and a number that already has guest bookings or a confirmed (code) account cannot be claimed. When the code login returns, confirming the number by code should unlock the linking. Existing code-only accounts have no password yet and cannot register one until then.

**Before the code login is switched back on:** confirming a number by code clears a password that was set before the number was confirmed, but a session token the squatter already holds (up to 30 days) is not revoked. Revoke existing sessions when an unconfirmed account becomes confirmed (for example a session version stored on the user and checked with the token) before setting `OTP_LOGIN_ENABLED = true`.
