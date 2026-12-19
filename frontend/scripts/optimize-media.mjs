// Shrinks heavy images and videos in public/ IN PLACE, keeping each file's name and format
// (so every reference, including links stored in the CMS database, keeps working).
//   node scripts/optimize-media.mjs            # do it
//   node scripts/optimize-media.mjs --dry      # only report
// Needs: sharp (comes with Next.js) and ffmpeg on PATH (videos are skipped without it).
// Originals stay recoverable through git (git checkout -- public).
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";

sharp.cache(false);
const dry = process.argv.includes("--dry");
const root = path.resolve(import.meta.dirname, "..", "public");
const IMG_MIN = 400 * 1024;
const VID_MIN = 2 * 1024 * 1024;
const MAX_W = 1920;
const MIN_SAVING = 0.15; // only replace when at least 15% smaller

const files = execFileSync("git", ["ls-files", "-z", "--", root], { encoding: "utf8" })
  .split("\0").filter(Boolean).map((f) => path.resolve(f));

const hasFfmpeg = spawnSync("ffmpeg", ["-version"]).status === 0;
let before = 0, after = 0, changed = 0;
const mb = (n) => (n / 1048576).toFixed(1) + "MB";

for (const file of files) {
  const ext = path.extname(file).toLowerCase();
  const size = fs.statSync(file).size;
  const isImg = [".png", ".jpg", ".jpeg", ".webp"].includes(ext);
  const isVid = ext === ".mp4";
  if (!((isImg && size > IMG_MIN) || (isVid && size > VID_MIN))) continue;
  if (isVid && !hasFfmpeg) { console.log("skip (no ffmpeg)", path.relative(root, file)); continue; }

  const tmp = path.join(os.tmpdir(), "porunai-opt-" + Date.now() + ext);
  try {
    if (isImg) {
      let img = sharp(fs.readFileSync(file), { animated: ext === ".webp" }).rotate(); // buffer, not path: on Windows sharp keeps a path-opened file locked
      const meta = await img.metadata();
      if ((meta.width || 0) > MAX_W) img = img.resize({ width: MAX_W, withoutEnlargement: true });
      if (ext === ".webp") img = img.webp({ quality: 80, effort: 5 });
      else if (ext === ".png") img = img.png({ compressionLevel: 9, effort: 8, adaptiveFiltering: true });
      else img = img.jpeg({ quality: 80, mozjpeg: true });
      await img.toFile(tmp);
    } else {
      execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", file,
        "-vf", "scale='min(1280,iw)':-2", "-c:v", "libx264", "-crf", "28", "-preset", "slow",
        "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-c:a", "aac", "-b:a", "96k", tmp]);
    }
    const out = fs.statSync(tmp).size;
    const rel = path.relative(root, file);
    if (out < size * (1 - MIN_SAVING)) {
      console.log(`${dry ? "would shrink" : "shrunk"}  ${rel}  ${mb(size)} -> ${mb(out)}`);
      before += size; after += out; changed++;
      if (!dry) {
        // Windows can briefly lock a file (antivirus, dev server): retry a few times.
        const data = fs.readFileSync(tmp);
        for (let i = 0; ; i++) {
          try { fs.writeFileSync(file, data); break; }
          catch (e) { if (i >= 5) throw e; await new Promise((r) => setTimeout(r, 400 * (i + 1))); }
        }
      }
    } else {
      console.log(`kept        ${rel}  (${mb(size)}, no worthwhile saving)`);
    }
  } catch (e) {
    console.log("failed", path.relative(root, file), String(e.message).split("\n")[0]);
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}
console.log(`\n${changed} files: ${mb(before)} -> ${mb(after)} (saved ${mb(before - after)})${dry ? " [dry run]" : ""}`);
