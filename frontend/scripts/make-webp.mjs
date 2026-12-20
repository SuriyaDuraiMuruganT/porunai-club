// Writes a resized .webp next to every png/jpg under public/{banquet,coworking,images,media}.
// next.config.ts serves the .webp at the original URL to browsers that accept it.
// Re-run after adding images:  node scripts/make-webp.mjs
import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = path.join(import.meta.dirname, "..", "public");
const dirs = ["banquet", "coworking", "images", "media"];
const MAX_WIDTH = 1920;
let before = 0, after = 0, count = 0;

async function walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) await walk(p);
    else if (/\.(png|jpe?g)$/i.test(e.name)) await convert(p);
  }
}

async function convert(file) {
  const out = file.replace(/\.(png|jpe?g)$/i, ".webp");
  await sharp(file).rotate().resize({ width: MAX_WIDTH, withoutEnlargement: true }).webp({ quality: 78 }).toFile(out);
  before += (await stat(file)).size;
  after += (await stat(out)).size;
  count++;
}

for (const d of dirs) await walk(path.join(root, d)).catch(() => {});
const mb = (n) => (n / 1048576).toFixed(1);
console.log(`${count} images: ${mb(before)} MB -> ${mb(after)} MB`);
