import path from "node:path";
import dotenv from "dotenv";
import { Pool, QueryResultRow } from "pg";
import { BACKEND_ROOT } from "../paths";

dotenv.config({ path: path.join(BACKEND_ROOT, ".env") });

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is missing in backend/.env");
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: process.env.VERCEL ? 3 : 10, // each serverless instance has its own pool; many instances would exhaust the database
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 15_000,
});

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
) {
  return pool.query<T>(text, params);
}