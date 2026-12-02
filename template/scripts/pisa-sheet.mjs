// usage: node scripts/pisa-sheet.mjs [outDir=out/sheet] [scale=0.34] [beats=1..19]
// Renders one still in the middle of every narration beat, so the whole 19-shot plan can be judged on one sheet.
import fs from "node:fs";
import path from "node:path";
import { setupTempDir, resolveBrowser, resolveChromiumOptions } from "./_remotion_env.mjs";

setupTempDir();
const { bundle } = await import("@remotion/bundler");
const { renderStill, selectComposition } = await import("@remotion/renderer");

const [out = "out/sheet", scale = "0.34", beatArg = "1-19"] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });

const beatsJson = JSON.parse(fs.readFileSync("src/videos/pisa-1990/beats.json", "utf8"));
const want = beatArg.includes("-")
  ? (() => { const [a, b] = beatArg.split("-").map(Number); return Array.from({ length: b - a + 1 }, (_, i) => a + i); })()
  : beatArg.split(",").map(Number);

const browserExecutable = resolveBrowser();
const chromiumOptions = resolveChromiumOptions();
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });

for (const n of want) {
  const b = beatsJson.find((x) => x.n === n);
  if (!b) { console.log(`beat ${n}: not in beats.json`); continue; }
  const frame = Math.round((b.f0 + b.f1) / 2);
  const inputProps = { beat: n };
  const composition = await selectComposition({ serveUrl, id: "PisaShort", inputProps, browserExecutable, chromiumOptions, timeoutInMilliseconds: 180000 });
  const file = path.join(out, `b${String(n).padStart(2, "0")}.png`);
  const t0 = Date.now();
  await renderStill({ composition, serveUrl, frame, output: file, imageFormat: "png", scale: Number(scale), browserExecutable, chromiumOptions, inputProps, timeoutInMilliseconds: 240000 });
  console.log(`beat ${n} frame ${frame} -> ${file} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
}
