import type { Pool } from "pg";

/**
 * The permanent test customer. A normal user row in the LOCAL / CI database, nothing more: it has no
 * password and no login shortcut, so signing in still goes through the one-time code (which the
 * development site shows on screen: "Dev Test OTP ... Tap to fill").
 *
 * It is never created in production: the database guard in db.ts only lets the tests (and
 * scripts/test-account.mjs) touch a database on this machine. Change the number with E2E_TEST_PHONE.
 */
export const TEST_ACCOUNT = {
  name: "Permanent Test Account",
  phone: process.env.E2E_TEST_PHONE || "9000000000",
};

/** Creates the account if it is missing. Safe to call every run; the test cleanup never deletes it. */
export async function ensureTestAccount(pool: Pool): Promise<void> {
  const full = `+91${TEST_ACCOUNT.phone.replace(/\D/g, "").slice(-10)}`;
  await pool.query(
    `INSERT INTO users (full_name, phone, whatsapp_phone, is_profile_complete, is_verified)
     VALUES ($1, $2, $2, TRUE, TRUE)
     ON CONFLICT DO NOTHING`,
    [TEST_ACCOUNT.name, full]
  );
}
