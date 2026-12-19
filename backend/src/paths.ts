import fs from "node:fs";
import path from "node:path";

/**
 * The API can run on its own (cwd = backend/) or inside the Next.js app (cwd = frontend/).
 * These helpers find the right folders in both cases instead of assuming a working directory.
 */
const cwd = process.cwd();

function firstWith(candidates: string[], marker: string, fallback: string): string {
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, marker))) return dir;
  }
  return fallback;
}

export const BACKEND_ROOT = firstWith(
  [cwd, path.resolve(cwd, "../backend"), path.resolve(cwd, "backend")],
  path.join("src", "db", "schema.sql"),
  cwd
);

export const FRONTEND_PUBLIC = firstWith(
  [path.resolve(cwd, "../frontend/public"), path.resolve(cwd, "frontend/public"), path.resolve(cwd, "public")],
  "images",
  path.resolve(cwd, "../frontend/public")
);

export const SCHEMA_PATH = path.join(BACKEND_ROOT, "src", "db", "schema.sql");
export const UPLOADS_DIR = path.join(FRONTEND_PUBLIC, "uploads");
