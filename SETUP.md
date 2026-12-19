# Setup guide

You need **Node.js 20 or newer** and **any PostgreSQL database**. Nothing else.

## 1. Get a database

Pick one and copy its connection string (it starts with `postgresql://`):

| Option | How |
|---|---|
| Hosted, free tier | Supabase, Neon or Railway: create a project and copy the connection string. For Supabase, use the *Transaction pooler* string and add `?sslmode=no-verify` at the end. |
| On your PC | Install PostgreSQL, run `createdb porunai`, and use `postgresql://postgres:YOUR_PASSWORD@localhost:5432/porunai`. |

The database can be **empty**. On first start the app creates all its tables and fills in the starting content by itself.

## 2. Install and configure

```bash
npm run install:all
npm run setup -- "postgresql://user:password@host:5432/dbname"
```

`setup` writes `backend/.env` with fresh random secrets and prints the first admin password **once**. Save it.
(If you skip the database URL, open `backend/.env` and set `DATABASE_URL` yourself.)

## 3. Run

```bash
npm run dev
```

- Website: http://localhost:3000
- Admin: http://localhost:3000/admin/login (user `admin`, the password `setup` printed)

Website and API run together in one app on one port.

## 4. Check that everything works

With the app running, open a second terminal:

```bash
npm run check
```

It checks Node, the database connection, that every image and video the database points to exists, and that each page and the API answer. Every line should say `[ok]`. Then look at http://localhost:3000: the hero video should be playing and the five facility cards should show photos.

## Production / deploying

```bash
npm run build
npm start
```

or deploy the `frontend` folder to Vercel with "Include source files outside of the Root Directory" enabled, and set these environment variables there: `DATABASE_URL`, `JWT_SECRET`, `OTP_HMAC_SECRET`, `QR_HMAC_SECRET`, `SUPER_ADMIN_KEY` (copy them from `backend/.env`).

## Notes

- Photos and videos uploaded in the admin screen are saved to `frontend/public/uploads`, which is lost on serverless hosts. For a deployed site, set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and `SUPABASE_STORAGE_BUCKET` so uploads go to Supabase Storage.
- Payments (Razorpay) and WhatsApp/SMS are off until you add their keys in `backend/.env`.
- Folder layout and more detail: `README.md`.

## For whoever is zipping this folder

Do **not** include these (they hold passwords or are huge and get recreated):

| Leave out | Why |
|---|---|
| `backend/.env`, `backend/.env.local`, `frontend/.env.local` | your database password, secrets and a Vercel access token. If `backend/.env` is in the zip, `npm run setup` will refuse to run |
| `.git` | old history still contains keys that were rotated |
| `backend/.vercel` and `frontend/.vercel` | link to your Vercel projects |
| `node_modules` (root, `frontend`, `backend`) | about 1 GB, `npm run install:all` recreates it |
| `frontend/.next` | build cache |
| `.agent`, `.agents`, `.impeccable`, `skills-lock.json` | local AI tooling |
| `frontend/public/uploads` | optional, no longer needed (the starting content lives in `frontend/public/media`) |

Keep `frontend/public/images`, `videos` and `media`: the pictures and videos live there.
