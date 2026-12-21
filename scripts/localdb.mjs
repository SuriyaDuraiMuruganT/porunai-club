// Starts a PostgreSQL server inside this project (data in .local-db/), so nothing needs to be
// installed on the PC. It takes the user, password, port and database name from DATABASE_URL.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.join(root, ".local-db");

export function readDatabaseUrl() {
  let raw = process.env.DATABASE_URL;
  const envPath = path.join(root, "backend", ".env");
  if (!raw && existsSync(envPath)) raw = (readFileSync(envPath, "utf8").match(/^DATABASE_URL=(.*)$/m) || [])[1]?.trim();
  if (!raw) return null;
  try { return new URL(raw); } catch { return null; }
}

export const isLocalUrl = (u) => ["localhost", "127.0.0.1", "[::1]", "::1"].includes(u.hostname);

export function portOpen(port, host = "127.0.0.1", timeout = 1000) {
  return new Promise((resolve) => {
    const s = net.connect({ port, host });
    const done = (v) => { s.destroy(); resolve(v); };
    s.setTimeout(timeout, () => done(false));
    s.once("connect", () => done(true));
    s.once("error", () => done(false));
  });
}

export async function startLocalDb(url) {
  const { default: EmbeddedPostgres } = await import("embedded-postgres");
  const pg = new EmbeddedPostgres({
    databaseDir: dataDir,
    user: decodeURIComponent(url.username) || "postgres",
    password: decodeURIComponent(url.password) || "postgres",
    port: Number(url.port) || 5432,
    persistent: true,
    // The site has Tamil text, so the database must be UTF-8 (the Windows default is not).
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
    onLog: () => {},
    onError: (e) => { const m = String(e?.message ?? e).trim(); if (m && !/checkpoint|database system/i.test(m)) console.error("[db]", m); },
  });
  const marker = path.join(dataDir, "utf8.ok");
  if (!existsSync(path.join(dataDir, "PG_VERSION"))) {
    console.log("Creating the local database for the first time (one minute)...");
    await pg.initialise();
    writeFileSync(marker, "created with --encoding=UTF8\n");
  } else if (!existsSync(marker)) {
    throw new Error("The folder .local-db was created with the wrong text encoding (Tamil text would fail). Stop the app, run: npm run db:reset   then start again.");
  }
  await pg.start();
  const name = decodeURIComponent(url.pathname.slice(1)) || "postgres";
  try { await pg.createDatabase(name); }
  catch (e) { if (!/already exists/i.test(String(e?.message ?? e))) throw e; }
  return pg;
}

// `npm run db` runs it on its own, in the foreground.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const url = readDatabaseUrl();
  if (!url || !isLocalUrl(url)) { console.log("DATABASE_URL in backend/.env is not a localhost address; nothing to start."); process.exit(0); }
  const port = Number(url.port) || 5432;
  if (await portOpen(port)) { console.log(`A PostgreSQL is already running on port ${port}.`); process.exit(0); }
  const pg = await startLocalDb(url);
  console.log(`Local PostgreSQL ready on localhost:${port}, database "${decodeURIComponent(url.pathname.slice(1))}". Press Ctrl+C to stop.`);
  const stop = async () => { await pg.stop(); process.exit(0); };
  process.on("SIGINT", stop); process.on("SIGTERM", stop);
  setInterval(() => {}, 1 << 30);
}
