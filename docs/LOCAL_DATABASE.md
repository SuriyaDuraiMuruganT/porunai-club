# Local database: what changed and how to run it

This note covers the "run everything on your own PC" change. **You do not need to install PostgreSQL.**
`npm run dev` now starts a real PostgreSQL inside the project, creates the database, fills in the starting
content, and starts the website and API together.

## What you need

- **Node.js 20 or newer.** Nothing else.
- About 1 GB of free disk space (the database engine is about 115 MB, plus `node_modules`).
- Windows, macOS or Linux. The database engine is downloaded by npm for your system.

## Steps to run it

Run these from the project root (the folder that contains `frontend` and `backend`).

1. Install everything (root, backend and frontend packages):

   ```bash
   npm run install:all
   ```

2. Create `backend/.env` with fresh secrets. Use a **local** address as the database URL. The user, password and
   database name in it are used to create the local database, so pick anything you like:

   ```bash
   npm run setup -- "postgresql://postgres:postgres@localhost:5432/porunai_club"
   ```

   It prints the first admin password **once**. Save it. The admin username is `admin` unless you changed
   `ADMIN_BOOTSTRAP_USERNAME` in `backend/.env`.

3. Start everything:

   ```bash
   npm run dev
   ```

   - The **first start takes about a minute** while the database is created.
   - Open **http://localhost:3000**. Use `localhost`, not your network address (for example 192.168.x.x).
     Next.js blocks live-reload from other addresses in dev mode and fills the browser console with red
     WebSocket errors.
   - Admin screen: http://localhost:3000/admin/login

4. Optional check (with the app running, in a second terminal):

   ```bash
   npm run check
   ```

   Every line should say `[ok]`.

To stop, press **Ctrl+C** once. It stops the website and the database together.

## Things to know

- **Your data is kept** in the `.local-db/` folder in the project root. It is git-ignored. Do not commit it,
  and do not put it in a zip.
- **Start over from scratch** (this deletes all local data): stop the app, then run `npm run db:reset`, then
  `npm run dev`.
- **Already have your own PostgreSQL on port 5432?** The app detects it and uses it instead of starting its
  own. Point `DATABASE_URL` in `backend/.env` at it. If the database does not exist there yet, create it first
  (`createdb porunai_club`).
- **Using a hosted database** (Supabase, Neon, Railway)? Put its connection string in `DATABASE_URL`. The
  local database is only started when the address is `localhost`, `127.0.0.1` or `::1`.
- **Port 5432 busy** with something that is not PostgreSQL: change the port in `DATABASE_URL`
  (for example `localhost:5433`). Run `npm run db:reset` first if you already started once.
- **Changing the user or password** after the first start has no effect on the existing database. Run
  `npm run db:reset` to recreate it with the new values.
- `npm run db` starts only the database (no website), if you want to use it from another tool.
- The first page load after a brand-new database waits for the tables and starting content to be created, so
  it can be slow once. After that it is normal.
- Never share or commit `backend/.env`. It holds the secrets and the database URL.

## If something goes wrong

| What you see | Cause and fix |
|---|---|
| `ECONNREFUSED ... 5432` in the terminal | No database is running at the address in `DATABASE_URL`. Use `npm run dev` (not `npm --prefix frontend run dev`, which skips the database), or fix the URL. |
| `The folder .local-db was created with the wrong text encoding` | The folder came from an older version. Stop the app, run `npm run db:reset`, start again. |
| Page shows grey loading boxes only | The database was still being created. Wait a minute and refresh. If it stays, run `npm run check`. |
| Red WebSocket errors in the browser console | You opened the site by network address. Use http://localhost:3000. |
| Admin login returns 401 | Wrong password. It is the one printed by `npm run setup`, also stored in `backend/.env` as `ADMIN_BOOTSTRAP_PASSWORD`. |
| `Another next dev server is already running` | An older `npm run dev` is still open in another terminal. Close it first. |

## What was changed in the project

| File | Change |
|---|---|
| `scripts/localdb.mjs` (new) | Starts PostgreSQL 17 inside the project (data in `.local-db/`). Reads user, password, port and database name from `DATABASE_URL`. Creates the database as **UTF-8** (needed for the Tamil text; the Windows default encoding fails). Also runs alone as `npm run db`. |
| `scripts/dev.mjs` (new) | `npm run dev`: starts the local database if `DATABASE_URL` points at this PC and nothing is listening yet, then starts the website and API. Stops both on Ctrl+C. |
| `package.json` (root) | `dev` now runs `scripts/dev.mjs`. New scripts: `db`, `db:reset`. `install:all` also installs the root packages. New dev dependency `embedded-postgres` pinned to `17.12.0-beta.19` (a stable PostgreSQL 17.12 engine; the package labels all its releases "beta"). |
| `backend/src/app.ts` | API requests now wait for the first-run database setup when the tables do not exist yet. Before, the first page load on an empty database hit "relation does not exist" errors and stayed on loading placeholders. |
| `.gitignore` | Ignores `.local-db/`. |
| `package-lock.json` (new) | Lock file for the root packages. |

Nothing in the website pages, the database schema or the live Vercel deployment changed. On Vercel,
`DATABASE_URL` points at the hosted database, so the local database never starts there.

## For whoever zips this folder

In addition to the list in `SETUP.md`, leave out `.local-db/`.
