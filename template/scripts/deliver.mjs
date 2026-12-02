// usage: node scripts/deliver.mjs [file ...]
// Copies finished videos to the delivery folder (G:\My Drive\ai video v2), keeping the project file name.
// Defaults to every mp4 in out/ that starts with the slug.
import fs from "node:fs";
import path from "node:path";

const DEST = process.env.DELIVER_DIR || "G:\\My Drive\\ai video v2";
const SLUG = process.env.SLUG || "pisa-1990";

const args = process.argv.slice(2);
const files = args.length
  ? args
  : fs.readdirSync("out").filter((f) => f.endsWith(".mp4") && f.startsWith(SLUG)).map((f) => path.join("out", f));

if (!files.length) {
  console.error(`deliver: nothing to send (no out/${SLUG}*.mp4). Render first.`);
  process.exit(1);
}
if (!fs.existsSync(DEST)) {
  console.error(`deliver: destination missing: ${DEST}`);
  process.exit(1);
}

for (const f of files) {
  if (!fs.existsSync(f)) { console.error(`deliver: skipping missing ${f}`); continue; }
  const to = path.join(DEST, path.basename(f));
  fs.copyFileSync(f, to);
  const mb = (fs.statSync(to).size / 1048576).toFixed(1);
  console.log(`delivered ${path.basename(f)} (${mb} MB) -> ${DEST}`);
}
