# Cleanup and admin sign-in: what changed (branch `cleanup-and-admin-auth`)

## Removed from the repo (still on your disk where noted)
- **AI-tool folders**: `.agent`, `.agents`, `.impeccable`, `skills-lock.json` at the root and in `frontend/` (about 3,400 files, 80 MB, duplicated). Now git-ignored; the files stay on disk.
- **22 unused source files**: stubs and old panels nothing imported (`SubAdminView`, `SuperAdminPanel`, `Turf*Panel` copies, `CoworkExperience`, `ClubReelsSection`, `MascotServicesSection`, `AboutTurfSection`, `SquadBoardSection`, empty `lib/*.ts`, `liquid-glass.d.ts`, ...).
- **`frontend/schema.sql`**: an old schema that disagreed with the real one in `backend/src/db/schema.sql`.
- **Frontend `pg` dependency and `lib/db.ts`**: the frontend never talks to the database; only the backend does.
- **17 unreferenced files in `public/`** (about 24 MB): unused mascot and membership backgrounds, default Next.js icons, and others.
- **5 duplicate route files** (`/cowork`, `/co-working`, `/swimming-pool`, `/banquet-hall`, `/membership`) replaced by redirects in `next.config.ts`. Old links stored in the database still work.

## Simplified
- One API address in `src/lib/api.ts` (it was copied into 38 files).
- Backend: added `tsconfig.json` and `npm run dev | start | typecheck`.
- Canonical URLs everywhere: `/coworking`, `/pool`, `/banquet`, `/passes`.

## Admin and login (new)
- Every `/api/admin/*` route, every write route and every private list now needs a staff sign-in (token) or the `SUPER_ADMIN_KEY` header.
- `/admin` shows the Command Studio only after sign-in. Otherwise it goes to `/admin/login`. Sign-out button added.
- Staff tokens are signed with a separate key from customer tokens and expire after 12 hours.
- The staff screen now uses real accounts from the database. The fake demo staff, the "Preview Sidebar" user switch and the default password `Porunai@123` are gone; new staff need a password of 10+ characters.
- In production the server refuses to start if `JWT_SECRET`, `OTP_HMAC_SECRET` or `QR_HMAC_SECRET` is missing. **Set these on Vercel before deploying this branch.**
- First admin: set `ADMIN_BOOTSTRAP_USERNAME` and `ADMIN_BOOTSTRAP_PASSWORD` in `backend/.env`. The account is created on startup if it does not exist.

## Still to do
- Overview numbers on the admin dashboard (revenue, pH, passes) are hard-coded demo values.
- Duplicate images with different names remain (`mascot-swim.webp` twice, banquet gallery copies).
- Large media (11 MB, 9 MB, 8 MB files) should be compressed.
- 38 ESLint errors (React hook patterns), unchanged.
- Policies, contact details and founder name (see `REVIEW_REPORT.md`).

## Layout changes (second pass)
- `porunai-club/` renamed to `frontend/`; `backend/src/db.ts` moved to `backend/src/db/index.ts`.
- `backend/src/index.ts` (640 lines) split: `app.ts` builds the Express app, `index.ts` only starts the server, and the inline routes moved to `routes/cms.ts`, `facilities.ts`, `staff.ts`, `finance.ts`, `bookings.ts`, `pool.ts`.
- Reports moved to `docs/`; root README rewritten; root `package.json` added with shortcut scripts.

## One app (third pass)
- The API is served from inside the Next.js app: `frontend/src/pages/api/[...path].ts` hands every `/api/*` request to the Express app in `backend/src/app.ts`. One server, one port (3000), one deployment.
- `frontend/next.config.ts` sets `turbopack.root` to the repo root so `backend/` is compiled in. `express`, `cors`, `dotenv`, `pg` were added to the frontend.
- `backend/src/paths.ts` finds `backend/` and `frontend/public` whatever the working directory is.
- `API_BASE_URL` now defaults to the site's own address.
- `usePathname()` can return null once a `pages/` folder exists; three components default it to "".
