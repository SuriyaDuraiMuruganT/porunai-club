import type { Pool } from "pg";
import { hashPassword } from "../../backend/src/services/passwords";

/**
 * The permanent test customer. A normal user row in the LOCAL / CI database, nothing more. It signs in with
 * mobile number + password like any customer (the one-time code login is switched off in the screen).
 * The password below is a throw-away value for local and CI databases only; on a live site create the
 * account yourself from the sign-up screen with a password of your own.
 *
 * It is never created in production: the database guard in db.ts only lets the tests (and
 * scripts/test-account.mjs) touch a database on this machine. Change the values with
 * E2E_TEST_PHONE / E2E_TEST_PASSWORD.
 */
export const TEST_ACCOUNT = {
  name: "Permanent Test Account",
  phone: process.env.E2E_TEST_PHONE || "9000000000",
  password: process.env.E2E_TEST_PASSWORD || "Porunai-Test-1234",
};

/** Creates the account if it is missing and gives it the password if it has none. Safe every run; cleanup never deletes it. */
export async function ensureTestAccount(pool: Pool): Promise<void> {
  const full = `+91${TEST_ACCOUNT.phone.replace(/\D/g, "").slice(-10)}`;
  await pool.query(
    `INSERT INTO users (full_name, phone, whatsapp_phone, password_hash, is_profile_complete, is_verified, is_test_account)
     VALUES ($1, $2, $2, $3, TRUE, TRUE, TRUE)
     ON CONFLICT DO NOTHING`,
    [TEST_ACCOUNT.name, full, hashPassword(TEST_ACCOUNT.password)]
  );
  await pool.query(`UPDATE users SET is_test_account = TRUE WHERE phone = $1`, [full]);
  await pool.query(`UPDATE users SET password_hash = $2 WHERE phone = $1 AND password_hash IS NULL`, [
    full,
    hashPassword(TEST_ACCOUNT.password),
  ]);
}
