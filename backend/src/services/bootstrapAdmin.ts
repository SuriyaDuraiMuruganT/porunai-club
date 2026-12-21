import { query } from "../db";
import { hashPassword } from "./passwords";

/**
 * Creates the first Super Admin from ADMIN_BOOTSTRAP_USERNAME / ADMIN_BOOTSTRAP_PASSWORD
 * when no account with that username exists yet. Never overwrites an existing account.
 */
export async function ensureBootstrapAdmin(): Promise<void> {
  const username = process.env.ADMIN_BOOTSTRAP_USERNAME?.trim();
  const password = process.env.ADMIN_BOOTSTRAP_PASSWORD;
  if (!username || !password) {
    // Live sites have their own database: without these two settings no admin exists there and nobody can sign in.
    if (process.env.NODE_ENV === "production" || process.env.VERCEL) {
      const { rows } = await query(`SELECT 1 FROM staff_users LIMIT 1`);
      if (rows.length === 0) {
        console.warn("[bootstrap-admin] No staff accounts exist and ADMIN_BOOTSTRAP_USERNAME / ADMIN_BOOTSTRAP_PASSWORD are not set: nobody can sign in to /admin. Add them in the hosting environment variables and redeploy.");
      }
    }
    return;
  }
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
  // The staff code must be unique: when another account already has it, take the next free number.
  let staffCode = process.env.ADMIN_BOOTSTRAP_STAFF_CODE?.trim() || "PSC-ADM-001";
  const taken = await query(`SELECT 1 FROM staff_users WHERE staff_code = $1`, [staffCode]);
  if (taken.rows.length > 0) {
    const next = await query<{ n: number }>(`SELECT COALESCE(MAX(id), 0) + 1 AS n FROM staff_users`);
    staffCode = `PSC-ADM-${String(next.rows[0].n).padStart(3, "0")}`;
  }
  const inserted = await query(
    `INSERT INTO staff_users (staff_code, full_name, username, password_hash, role, status, permissions_json)
     VALUES ($1, $2, $3, $4, 'Super Admin', 'Active', $5::jsonb)
     ON CONFLICT DO NOTHING`,
    [
      staffCode,
      process.env.ADMIN_BOOTSTRAP_NAME?.trim() || "Super Admin",
      username,
      hashPassword(password),
      JSON.stringify(permissions),
    ]
  );
  if (inserted.rowCount) console.log(`[bootstrap-admin] created Super Admin "${username}".`);
  else console.warn(`[bootstrap-admin] could not create "${username}" (conflict).`);
}
