// Creates (or confirms) the permanent test customer in the LOCAL database.
//   npm run test-account
// Then, on the local site (npm run dev), sign in with the phone number below; the login window shows
// the one-time code on screen ("Dev Test OTP ... Tap to fill"). Never run against a live database.
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import pg from "pg";

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(here, "../../backend/.env"), quiet: true });

const NAME = process.env.E2E_TEST_NAME || "Permanent Test Account";
const PASSWORD = process.env.E2E_TEST_PASSWORD || "Porunai-Test-1234";
// Same format as backend/src/services/passwords.ts (salt:scrypt).
function hashPassword(p) {
  const salt = crypto.randomBytes(16).toString("hex");
  return salt + ":" + crypto.scryptSync(p, salt, 64).toString("hex");
}
const PHONE = (process.env.E2E_TEST_PHONE || "9000000000").replace(/\D/g, "").slice(-10);

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set (backend/.env).");
const host = new URL(url).hostname;
if (!["localhost", "127.0.0.1", "::1", "[::1]"].includes(host) || process.env.NODE_ENV === "production") {
  throw new Error(`Refusing to create a test account on the database at "${host}". Local databases only.`);
}

const pool = new pg.Pool({ connectionString: url });
try {
  await pool.query(
    `INSERT INTO users (full_name, phone, whatsapp_phone, password_hash, is_profile_complete, is_verified)
     VALUES ($1, $2, $2, $3, TRUE, TRUE) ON CONFLICT DO NOTHING`,
    [NAME, `+91${PHONE}`, hashPassword(PASSWORD)]
  );
  await pool.query(`UPDATE users SET password_hash = $2 WHERE phone = $1 AND password_hash IS NULL`, [
    `+91${PHONE}`,
    hashPassword(PASSWORD),
  ]);
  const { rows } = await pool.query(`SELECT id, full_name, phone FROM users WHERE phone = $1`, [`+91${PHONE}`]);
  console.log("Test account ready:", rows[0]);
  console.log(`Sign in on the local site with mobile ${PHONE} and the test password (E2E_TEST_PASSWORD, default in this script).`);
} finally {
  await pool.end();
}
