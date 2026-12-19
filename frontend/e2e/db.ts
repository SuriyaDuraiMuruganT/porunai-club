import path from "node:path";
import dotenv from "dotenv";
import { Pool } from "pg";

dotenv.config({ path: path.resolve(__dirname, "../../backend/.env"), quiet: true });

/** The tests create real bookings, so they only ever run against a database on this machine (or the CI one). */
export function testPool(): Pool {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set (backend/.env or the environment). The browser tests need a database.");
  const host = new URL(url).hostname;
  if (!["localhost", "127.0.0.1", "::1", "[::1]"].includes(host) && process.env.ALLOW_REMOTE_E2E !== "1") {
    throw new Error(`Refusing to run browser tests against the database on "${host}". Use a local database (npm run db) or set ALLOW_REMOTE_E2E=1 if you really mean it.`);
  }
  return new Pool({ connectionString: url });
}
