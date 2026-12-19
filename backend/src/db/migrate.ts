import fs from "node:fs";
import { pool } from "./index";
import { initDatabase } from "./init";
import { MIGRATIONS_DIR } from "../paths";

// Any fixed number: all processes that migrate take the same lock, so they run one at a time
// (two servers starting together used to deadlock while applying the schema).
const MIGRATION_LOCK_KEY = 7_240_001;

/**
 * 1. applies the baseline schema + seed defaults (idempotent), then
 * 2. applies numbered files from src/db/migrations once each, recorded in schema_migrations.
 * Safe to call from several processes at the same time.
 */
export async function runMigrations(): Promise<string[]> {
  const lock = await pool.connect();
  const applied: string[] = [];
  try {
    await lock.query("SELECT pg_advisory_lock($1)", [MIGRATION_LOCK_KEY]);
    await initDatabase();

    await lock.query(
      `CREATE TABLE IF NOT EXISTS schema_migrations (
         name TEXT PRIMARY KEY,
         applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
       )`
    );
    const done = new Set((await lock.query<{ name: string }>("SELECT name FROM schema_migrations")).rows.map((r) => r.name));
    const files = fs.existsSync(MIGRATIONS_DIR)
      ? fs.readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith(".sql")).sort()
      : [];
    for (const file of files) {
      if (done.has(file)) continue;
      const sql = fs.readFileSync(`${MIGRATIONS_DIR}/${file}`, "utf8");
      await lock.query("BEGIN");
      try {
        await lock.query(sql);
        await lock.query("INSERT INTO schema_migrations (name) VALUES ($1)", [file]);
        await lock.query("COMMIT");
        applied.push(file);
        console.log(`[migrate] applied ${file}`);
      } catch (err) {
        await lock.query("ROLLBACK").catch(() => {});
        throw new Error(`Migration ${file} failed: ${(err as Error).message}`);
      }
    }
    return applied;
  } finally {
    await lock.query("SELECT pg_advisory_unlock($1)", [MIGRATION_LOCK_KEY]).catch(() => {});
    lock.release();
  }
}
