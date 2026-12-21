// `npm run dev`: starts the local database when DATABASE_URL points at localhost and nothing
// is listening there yet, then starts the website + API together.
import { spawn } from "node:child_process";
import { readDatabaseUrl, isLocalUrl, portOpen, startLocalDb, root } from "./localdb.mjs";

const url = readDatabaseUrl();
let pg = null;
if (url && isLocalUrl(url)) {
  const port = Number(url.port) || 5432;
  if (await portOpen(port)) console.log(`Using the PostgreSQL already running on port ${port}.`);
  else {
    console.log(`Starting the local PostgreSQL on port ${port} (data in .local-db)...`);
    try { pg = await startLocalDb(url); console.log("Local PostgreSQL is ready.\n"); }
    catch (e) { console.error("Could not start the local PostgreSQL:", e?.message ?? e); process.exit(1); }
  }
}

const child = spawn("npm --prefix frontend run dev", { stdio: "inherit", shell: true, cwd: root });
let stopping = false;
async function stop(code = 0) {
  if (stopping) return; stopping = true;
  if (process.platform === "win32" && child.pid) spawn("taskkill", ["/pid", String(child.pid), "/f", "/t"]); else child.kill();
  if (pg) await pg.stop().catch(() => {});
  process.exit(code);
}
process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));
child.on("exit", (code) => stop(code ?? 0));
