// First-run setup: creates backend/.env with fresh random secrets.
// Usage:  npm run setup -- "postgresql://user:password@host:5432/dbname"
// The database URL is optional here; you can also edit backend/.env afterwards.
import { existsSync, readFileSync, writeFileSync, chmodSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envPath = path.join(root, "backend", ".env");
const examplePath = path.join(root, "backend", ".env.example");

if (existsSync(envPath)) {
  console.log("backend/.env already exists. Nothing changed.");
  console.log("Delete it and run `npm run setup` again if you want a fresh one.");
  process.exit(0);
}

const secret = () => randomBytes(32).toString("base64url");
const adminPassword = randomBytes(9).toString("base64url"); // 12 characters
const databaseUrl = process.argv[2];

const values = {
  DATABASE_URL: databaseUrl || "postgresql://postgres:postgres@localhost:5432/porunai",
  JWT_SECRET: secret(),
  OTP_HMAC_SECRET: secret(),
  QR_HMAC_SECRET: secret(),
  SUPER_ADMIN_KEY: secret(),
  ADMIN_BOOTSTRAP_USERNAME: "admin",
  ADMIN_BOOTSTRAP_PASSWORD: adminPassword,
  ADMIN_BOOTSTRAP_NAME: "Club Admin",
  ADMIN_BOOTSTRAP_STAFF_CODE: "ADM-001",
};

let text = readFileSync(examplePath, "utf8");
for (const [key, value] of Object.entries(values)) {
  const line = new RegExp(`^${key}=.*$`, "m");
  text = line.test(text) ? text.replace(line, `${key}=${value}`) : text + `\n${key}=${value}`;
}
// Owner-only, and fail instead of overwriting if the file appeared in the meantime.
try {
  writeFileSync(envPath, text, { mode: 0o600, flag: "wx" });
} catch (err) {
  if (err && err.code === "EEXIST") {
    console.log("backend/.env already exists. Nothing changed.");
    process.exit(0);
  }
  throw err;
}
try { chmodSync(envPath, 0o600); } catch { /* not supported on this platform */ }

console.log("Created backend/.env\n");
console.log(databaseUrl ? "Database: using the URL you passed." : "Database: still the placeholder. Edit DATABASE_URL in backend/.env.");
console.log("\nFirst admin account (created automatically the first time the app starts):");
console.log("  Username: admin");
console.log(`  Password: ${adminPassword}`);
console.log("\nSave that password now. It is not shown again. Then run: npm run dev");
