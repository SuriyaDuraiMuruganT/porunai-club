// Health check: `npm run check`
// Verifies Node, backend/.env, the database, that every image/video the database points to
// exists in frontend/public, and (if the app is running) that the pages and API respond.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pub = path.join(root, "frontend", "public");
let failed = 0;
const ok = (m) => console.log(`  [ok]   ${m}`);
const bad = (m, fix) => { failed++; console.log(`  [FAIL] ${m}${fix ? `\n         -> ${fix}` : ""}`); };
const info = (m) => console.log(`  [info] ${m}`);

console.log("\n1. Environment");
const major = Number(process.versions.node.split(".")[0]);
major >= 20 ? ok(`Node ${process.versions.node}`) : bad(`Node ${process.versions.node} is too old`, "install Node 20 or newer");
const envPath = path.join(root, "backend", ".env");
let envText = "";
if (existsSync(envPath)) { ok("backend/.env found"); envText = readFileSync(envPath, "utf8"); }
else bad("backend/.env is missing", 'run: npm run setup -- "<your database url>"');
const fromFile = (k) => (envText.match(new RegExp(`^${k}=(.*)$`, "m")) || [])[1]?.trim();
const databaseUrl = process.env.DATABASE_URL || fromFile("DATABASE_URL");
for (const k of ["JWT_SECRET", "OTP_HMAC_SECRET", "QR_HMAC_SECRET"]) {
  fromFile(k) || process.env[k] ? ok(`${k} set`) : info(`${k} not set (fine for local dev, required in production)`);
}

console.log("\n2. Database");
const refs = new Set();
let Client;
try {
  const req = createRequire(path.join(root, "backend", "package.json"));
  Client = req("pg").Client;
} catch { bad("dependencies not installed", "run: npm run install:all"); }
if (Client && databaseUrl) {
  const db = new Client({ connectionString: databaseUrl, connectionTimeoutMillis: 15000 });
  try {
    await db.connect();
    ok("connected");
    try {
      const { rows } = await db.query("select count(*)::int n from cms_sections");
      if (rows[0].n > 0) ok(`${rows[0].n} content sections found`);
      else info("tables exist but are empty. Start the app once (npm run dev); it fills in the starting content");
      for (const t of ["cms_sections", "testimonials", "service_resources", "turf_sports", "sports"]) {
        try {
          const r = await db.query(`select to_jsonb(x)::text j from ${t} x`);
          for (const row of r.rows) for (const m of row.j.matchAll(/"(\/[^"\s]+?\.(?:png|jpe?g|webp|avif|gif|svg|mp4|webm|mov|ico))"/gi)) refs.add(m[1]);
        } catch { /* table not created yet */ }
      }
    } catch { info("connected, but the tables are not created yet. Start the app once (npm run dev); it creates them"); }
  } catch (e) {
    bad(`cannot connect: ${e.message}`, "check DATABASE_URL in backend/.env (for Supabase add ?sslmode=no-verify)");
  } finally { await db.end().catch(() => {}); }
} else if (Client) bad("DATABASE_URL is not set", "edit backend/.env");

console.log("\n3. Images and videos");
for (const d of ["images", "videos", "media"]) existsSync(path.join(pub, d)) ? ok(`frontend/public/${d}/ present`) : bad(`frontend/public/${d}/ is missing`, "the zip is incomplete; ask for it again");
const exact = (rel) => { // case-sensitive, like Vercel/Linux
  let cur = pub;
  for (const part of rel.split("/").filter(Boolean)) {
    let names; try { names = readdirSync(cur); } catch { return false; }
    if (!names.includes(part)) return false;
    cur = path.join(cur, part);
  }
  return true;
};
if (refs.size) {
  const missing = [...refs].filter((r) => { let d = r; try { d = decodeURIComponent(r); } catch {} return !exact(d.split("?")[0]); });
  missing.length ? missing.forEach((m) => bad(`file missing: ${m}`)) : ok(`all ${refs.size} files the database points to exist`);
}

console.log("\n4. Running app (http://localhost:3000)");
const base = process.env.APP_URL || "http://localhost:3000";
const get = async (p) => { try { return await fetch(base + p, { redirect: "manual", signal: AbortSignal.timeout(60000) }); } catch { return null; } };
const health = await get("/api/health");
if (!health) info("the app is not running. Start it with: npm run dev   then run: npm run check");
else {
  health.ok ? ok("API answers (/api/health)") : bad(`/api/health returned ${health.status}`, "see the terminal where npm run dev is running");
  for (const p of ["/", "/about", "/turf", "/pool", "/coworking", "/banquet", "/cafe", "/passes", "/admin/login"]) {
    const r = await get(p); r && r.status === 200 ? ok(`page ${p}`) : bad(`page ${p} returned ${r ? r.status : "no answer"}`);
  }
  const s = await get("/api/staff"); s && s.status === 401 ? ok("admin API is protected (401 without sign-in)") : bad("admin API is NOT protected");
}
console.log(failed ? `\n${failed} problem(s) found. Fix the [FAIL] lines above.\n` : "\nEverything looks good.\n");
process.exit(failed ? 1 : 0);
