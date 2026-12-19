# Porunai backend

Express 5 + TypeScript API on PostgreSQL. See the [root README](../README.md) for the folder layout.

```bash
npm install
npm run dev         # http://localhost:4000
npm run typecheck
```

Copy `.env.example` to `.env` first. Admin and write endpoints need a staff sign-in (`POST /api/staff/login`) or the `x-admin-key` header.
