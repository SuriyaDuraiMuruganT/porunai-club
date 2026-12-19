import { testPool } from "./db";
import { ensureTestAccount } from "./testAccount";

/**
 * Before the tests: reset the rate-limit counters (the login-code limit would otherwise stop repeated
 * local runs) and switch "Pay at venue" on for the turf, because without payment keys it is the only way
 * to complete a booking. After the tests: put that setting back and delete everything the tests created
 * (rows named "E2E Test...").
 */
export default async function globalSetup() {
  const pool = testPool();
  let previous: Array<{ config_scope: string; pay_at_venue_enabled: boolean }> = [];
  try {
    // The site creates the config row when it starts; wait for it.
    for (let i = 0; i < 60 && previous.length === 0; i++) {
      previous = (await pool.query(`SELECT config_scope, pay_at_venue_enabled FROM turf_config`).catch(() => ({ rows: [] }))).rows;
      if (previous.length === 0) await new Promise((r) => setTimeout(r, 1000));
    }
    await pool.query(`DELETE FROM rate_limits`);
    await pool.query(`UPDATE turf_config SET pay_at_venue_enabled = TRUE`);
    await ensureTestAccount(pool);
  } finally {
    await pool.end();
  }

  return async () => {
    const p = testPool();
    try {
      for (const row of previous) {
        await p.query(`UPDATE turf_config SET pay_at_venue_enabled = $2 WHERE config_scope = $1`, [row.config_scope, row.pay_at_venue_enabled]);
      }
      await p.query(`DELETE FROM service_bookings WHERE customer_name LIKE 'E2E Test%'`);
      await p.query(`DELETE FROM otp_verifications WHERE full_name LIKE 'E2E Test%'`);
      await p.query(`DELETE FROM users WHERE full_name LIKE 'E2E Test%'`);
      await p.query(`DELETE FROM rate_limits`);
    } finally {
      await p.end();
    }
  };
}
