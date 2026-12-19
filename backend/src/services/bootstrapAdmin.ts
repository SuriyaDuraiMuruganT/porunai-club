import { query } from "../db";
import { hashPassword } from "./passwords";

/**
 * Creates the first Super Admin from ADMIN_BOOTSTRAP_USERNAME / ADMIN_BOOTSTRAP_PASSWORD
 * when no account with that username exists yet. Never overwrites an existing account.
 */
export async function ensureBootstrapAdmin(): Promise<void> {
  const username = process.env.ADMIN_BOOTSTRAP_USERNAME?.trim();
  const password = process.env.ADMIN_BOOTSTRAP_PASSWORD;
  if (!username || !password) return;
  if (password.length < 10) {
    console.warn("[bootstrap-admin] ADMIN_BOOTSTRAP_PASSWORD must be at least 10 characters; skipped.");
    return;
  }
  const existing = await query(`SELECT 1 FROM staff_users WHERE username = $1`, [username]);
  if (existing.rows.length > 0) return;
  const permissions = {
    overview: true, activity: true, cms: true, turf: true, pool: true,
    cowork: true, banquet: true, cafe: true, passes: true, finance: true, staff: true,
  };
  await query(
    `INSERT INTO staff_users (staff_code, full_name, username, password_hash, role, status, permissions_json)
     VALUES ($1, $2, $3, $4, 'Super Admin', 'Active', $5::jsonb)
     ON CONFLICT DO NOTHING`,
    [
      process.env.ADMIN_BOOTSTRAP_STAFF_CODE?.trim() || "PSC-ADM-001",
      process.env.ADMIN_BOOTSTRAP_NAME?.trim() || "Super Admin",
      username,
      hashPassword(password),
      JSON.stringify(permissions),
    ]
  );
  console.log(`[bootstrap-admin] created Super Admin "${username}".`);
}
