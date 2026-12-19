// Run once per deploy:  npm run migrate   (from the repo root or backend/)
import "../src/config";
import { runMigrations } from "../src/db/migrate";
import { ensureBootstrapAdmin } from "../src/services/bootstrapAdmin";
import { pool } from "../src/db";

runMigrations()
  .then(async (applied) => {
    await ensureBootstrapAdmin();
    console.log(applied.length ? `Done. Applied: ${applied.join(", ")}` : "Done. Database is up to date.");
  })
  .catch((err) => {
    console.error(err.message || err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
