# Porunai Club: review report (what needs correcting)

Checked 19 Dec 2026 on the local copy (`Z:\projects\PORUNAI NEW`, friend's `main` at `cf63907`), running against the Supabase `porunai-club` database.
Method: opened all 16 public routes in a browser and read headings, images and text; read the backend routes; ran `npm audit`, ESLint and `next build`.
Not tested: payments (Razorpay), WhatsApp/OTP sending, admin screens after login, and mobile layouts. Write endpoints were **not** called, to avoid changing live data.

## A. Fix first (security)

1. **The backend write endpoints have no login check.** In `backend/src/index.ts` I found no auth check on these routes:
   - `PUT /api/cms/:pageKey/:sectionKey` (line 110): anyone can overwrite any page content.
   - `PATCH /api/cms/.../visibility` (line 140), `PUT /api/facilities/:id` (173), `PUT /api/pool/pricing` (490).
   - `POST /api/staff` (212): anyone can create a staff account with any role.
   - Read endpoints also answer without login: `/api/bookings`, `/api/admin/users`, `/api/staff`, `/api/finance`, `/api/pool/members`, `/api/pool/ledger`. They returned empty lists here, but once real bookings exist they will expose customer data.
   - Fix: add an admin-auth middleware (staff JWT or the `SUPER_ADMIN_KEY` header) to every non-public route.
2. **Fallback secrets in code.** `routes/auth.ts:7` and `services/bookingHelpers.ts:21` use `"porunai-dev-otp-secret"` / `"porunai-dev-qr-secret"` if the env var is missing. Anyone who reads the repo could forge login tokens and QR passes. Fix: fail at startup in production if `JWT_SECRET`, `OTP_HMAC_SECRET`, `QR_HMAC_SECRET` are unset, and set all three on Vercel (I did not set them).
3. **Old secrets in Git history.** The first commits contained a `backend/.env` with a database password and `SUPER_ADMIN_KEY`. Rotate both. No CORS lock-down, rate limiting or `helmet` was found (only `cors` in `index.ts:22`), so OTP sending can be spammed.

## B. Content to correct

1. **Founder name** shows "Selva Kumar" (seed default in `backend/src/db/init.ts:583` and fallback in `FounderSection.tsx:34`). You said it should be Ashok Thayal; spelling still to confirm, and the DB copy needs the same change.
2. **Browser tab title is the same on 14 of 16 pages** ("Porunai Sports & Recreation Club | Tirunelveli"). Only `/turf` has its own. Add a title and description per page (pool, coworking, banquet, cafe, passes, about).
3. **Footer has no contact details.** It shows hours and "Porunai Riverfront, Tirunelveli" only: no phone, email, full address, map or social links. Customers cannot reach the club.
4. **Policy pages are one sentence each** on `/about` (etiquette, cancellation/refund, privacy). Real refund and privacy terms are needed before taking payments.
5. **Wording to review:** "Olympic-grade athletic infrastructure" on `/about`; "Zero spam, ever" on the alerts form; "₹0.00 direct booking fee" repeated everywhere (confirm it is true with Razorpay fees); the pass preview card shows demo data ("POR-GOLD-2026").
6. **Empty media in your database:** `hero.videoUrl`, `hero.posterUrl`, `founder_section.portraitUrl`, and five `reels_grid` videos/posters. Needs the real files.
7. **Example emails** as placeholders (`arjun@example.com`, `you@example.com`) are fine, but check they are not mistaken for defaults.

## C. Site structure

1. **Duplicate routes:** `/cowork`, `/co-working`, `/coworking` (real page), `/swimming-pool` → `/pool`, `/banquet-hall` → `/banquet`, `/membership` → `/passes`. They redirect correctly, but the homepage links to `/cowork#booking-panel`; confirm the `#booking-panel` anchor survives the redirect.
2. Pick one URL per page and update the nav and links to it.
3. The Membership menu item and "All-Access Passes" in the footer lead to the same page.

## D. Images and uploads

1. `public/uploads/` is git-ignored, so every CMS `/uploads/...` image 404s on any deployment (this is why the live site had empty boxes). The merged fallback PR hides it with stock photos, but the real fix is to commit the originals or finish Supabase Storage uploads.
2. Fallback matches by alt text; a renamed card title would lose its picture. The founder portrait has no fallback.
3. Several files in `public/images` have spaces or typos in their names ("Banqurt hall.jpg", "swiiming pool.jpg", "memebership background image.webp", `porunai-logo-ta.png.png`). They work but are fragile (`next/image` double-encodes `%20`).
4. `goat.png` is 4.5 MB; compress large images (check the rest for size).
5. Local admin uploads write into the local `public/uploads`; they do not persist on Vercel until the Supabase Storage keys (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET`) are set.

## E. Code quality

1. `next build` passes. `npm audit`: 0 vulnerabilities in both apps.
2. ESLint reports **38 errors**: 36 × `react-hooks/set-state-in-effect`, 1 × `preserve-manual-memoization`, 1 × `purity` (e.g. `TurfHeroSection.tsx:64`). They do not stop the build but cause extra re-renders; also add `eslint` to CI.
3. `ensureSchema` was removed in the friend's version, but check the schema runs on a fresh database (the old duplicate `ON CONFLICT` error on `whatsapp_templates`).
4. The old docs I wrote (`ANTIGRAVITY_HANDOFF.md`) are partly out of date; `DEPLOYMENT_NOTES.md` is awaiting merge (PR #1).

## F. Setup still missing

- `NEXT_PUBLIC_RAZORPAY_KEY_ID` and the backend `RAZORPAY_*`, `WHATSAPP_*`/Twilio keys: not set, so payments and OTP sending cannot work yet.
- Local Postgres is down, so the old local data was never copied.
- `CORS_ORIGIN` must list the real production domains.
- No custom domain, analytics, or error monitoring.

## Suggested order

1. Auth on write/read admin endpoints and fail-fast secrets (A1–A2).
2. Rotate the old key and database password (A3).
3. Founder name, contact details, real policies (B1, B3, B4).
4. Real images or Supabase Storage (D1, D5), then page titles (B2).
5. Lint, naming and compression cleanup (C, D3–D4, E).
