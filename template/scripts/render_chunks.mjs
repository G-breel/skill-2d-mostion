// Chunked final render with resume. Same encoder settings and FX gate as render_final.mjs, but the
// 1,975 frames are rendered in independent chunks, so a crash or a closed lid costs one chunk, not the film.
// usage: node scripts/render_chunks.mjs <Composition> <out.mp4> <gateDir> <mix.wav> [--chunk 250] [--concurrency 1] [--check 100] [--backup <dir>] [--out-size 1440x2560]
// Render at scale 1 (1080x1920 native), then upscale to 1440x2560 at the mux: a 4/3 scale is not an integer size in Remotion.
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { setupTempDir, resolveBrowser, resolveChromiumOptions, resolvePython } from "./_remotion_env.mjs";

setupTempDir();
const { bundle } = await import("@remotion/bundler");
const { renderMedia, selectComposition } = await import("@remotion/renderer");

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const [comp, out, gateDir, mix] = args;
const CHUNK = Number(opt("--chunk", "250"));
const BACKUP = opt("--backup", null);
if (BACKUP) fs.mkdirSync(BACKUP, { recursive: true });
const FX = (opt("--fx", null) || (() => {
  try { return [...fs.readFileSync(path.join(gateDir, "fx_gate.md"), "utf8").matchAll(/\| effect: (\w+) \|/g)].map((m) => m[1]).join(","); }
  catch { return "ink,lens,bloom,grade"; }
})()).split(",");
const check = Number(opt("--check", "300"));
const scale = Number(opt("--scale", "1"));   // composition is already 1440x2560; a 4/3 scale is not an integer size

const gate = fs.readFileSync(path.join(gateDir, "fx_gate.md"), "utf8");
if (!gate.includes("ALL GREEN")) { console.error("FX gate is not green: run scripts/fx_gate.mjs first"); process.exit(1); }

const browserExecutable = resolveBrowser();
const chromiumOptions = resolveChromiumOptions();
const PYTHON = resolvePython();
const serveUrl = await bundle({ entryPoint: path.resolve(process.env.BRIDGE_ENTRY || "src/index.ts"), publicDir: path.resolve("public") });
const composition = await selectComposition({ serveUrl, id: comp, browserExecutable, chromiumOptions });
const total = composition.durationInFrames;

const dir = path.join("out", "chunks");
fs.mkdirSync(dir, { recursive: true });
const logs = new Set();
let renderedAny = false;

const chunks = [];
for (let a = 0; a < total; a += CHUNK) {
  const b = Math.min(total - 1, a + CHUNK - 1);
  const silent = path.join(dir, `c${String(a).padStart(5, "0")}-${String(b).padStart(5, "0")}_silent.mp4`);
  const done = silent.replace(/\.mp4$/, ".done");
  chunks.push({ a, b, silent, done });
}

for (const [i, c] of chunks.entries()) {
  const bdir = BACKUP ? path.join(BACKUP, path.basename(c.silent)) : null;
  if (bdir && !fs.existsSync(c.silent) && fs.existsSync(bdir)) {
    fs.copyFileSync(bdir, c.silent);
    fs.writeFileSync(c.done, "restored");
    console.log(`chunk ${i + 1}/${chunks.length}: dipulihkan dari backup`);
  }
  if (fs.existsSync(c.done) && fs.existsSync(c.silent)) {
    console.log(`chunk ${i + 1}/${chunks.length}: ${path.basename(c.silent)} already done`);
    continue;
  }
  console.log(`chunk ${i + 1}/${chunks.length}: frames ${c.a}-${c.b}`);
  let last = -1;
  await renderMedia({
    composition, serveUrl, codec: "h264", crf: 16, scale, outputLocation: c.silent,
    browserExecutable, chromiumOptions, timeoutInMilliseconds: 600000,
    frameRange: [c.a, c.b],
    concurrency: Number(opt("--concurrency", "1")),   // 2 is slower here: two Chromes fight over the same GPU (3.9 vs 0.7 s/frame)
    onBrowserLog: (l) => { if (l.text.includes("[FX]")) logs.add(l.text.trim().replace(/ \(.*\)$/, "")); },
    onProgress: ({ progress }) => {
      const p = Math.floor(progress * 10);
      if (p !== last) { last = p; console.log(`  ${Math.round(progress * 100)} %`); }
    },
  });
  fs.writeFileSync(c.done, new Date().toISOString());
  renderedAny = true;
  if (bdir) {
    fs.copyFileSync(c.silent, bdir);
    fs.writeFileSync(path.join(BACKUP, path.basename(c.done)), new Date().toISOString());
    console.log(`  backup -> ${bdir}`);
  }
}

// join the silent chunks (identical codec settings), then lay the mix on top
const list = path.join(dir, "list.txt");
fs.writeFileSync(list, chunks.map((c) => `file '${path.resolve(c.silent).replace(/'/g, "'\\''")}'`).join("\n") + "\n");
const silentAll = out.replace(/\.mp4$/, "_silent.mp4");
execSync(`ffmpeg -y -v error -f concat -safe 0 -i "${list}" -c copy "${silentAll}"`, { stdio: "inherit" });
const OUT_SIZE = opt("--out-size", "1440x2560");
const [OW, OH] = OUT_SIZE.split("x").map(Number);
const rw = Math.round(composition.width * scale), rh = Math.round(composition.height * scale);
const vArgs = (OW !== rw || OH !== rh)
  ? `-vf scale=${OW}:${OH}:flags=lanczos -c:v libx264 -crf 14 -pix_fmt yuv420p`
  : "-c:v copy";
execSync(`ffmpeg -y -v error -i "${silentAll}" -i "${mix}" -map 0:v:0 -map 1:a:0 ${vArgs} -c:a aac -b:a 192k -shortest "${out}"`, { stdio: "inherit" });

// prove the FX survived the chunk boundaries and the concat, against the gate stills
const rows = [];
let ok = true;
for (const n of FX) {
  const y = logs.has(`[FX] ${n} active`);
  // a run that only restored chunks never opens a browser, so no log can be printed: say so instead of failing
  if (!y && !renderedAny) { rows.push([`log: ${n}`, "n/a", "semua chunk dipulihkan dari backup; log tidak diputar ulang"]); continue; }
  if (!y) ok = false;
  rows.push([`log: ${n}`, y ? "OK" : "FAIL", y ? "printed during a chunk" : "never printed"]);
}
const vf = path.join(gateDir, `final_f${check}.png`);
execSync(`ffmpeg -v error -y -i "${out}" -vf "select=eq(n\\,${check}),scale=540:960:flags=area" -frames:v 1 "${vf}"`);
const diff = (a, b) => JSON.parse(execSync(`"${PYTHON}" -I "${path.resolve("scripts/fx_diff.py")}" "${a}" "${b}"`, { encoding: "utf8" }));
const on = path.join(gateDir, `f${check}_on.png`);
const dOn = diff(vf, on).mean;
for (const n of FX) {
  const offPng = path.join(gateDir, `f${check}_no-${n}.png`);
  if (!fs.existsSync(offPng) || diff(on, offPng).pct < 0.5) { rows.push([`final frame ${check} vs ${n} OFF`, "n/a", `${n} does not show in frame ${check}`]); continue; }
  const y = dOn < diff(vf, offPng).mean;
  if (!y) ok = false;
  rows.push([`final frame ${check} vs ${n} OFF`, y ? "OK" : "FAIL", `mean |d| to ON ${dOn.toFixed(2)}`]);
}
const dur = Number(execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 "${out}"`, { encoding: "utf8" }).trim());
if (Math.abs(dur - total / composition.fps) > 0.15) { ok = false; rows.push(["duration", "FAIL", `${dur.toFixed(2)} s, expected ${(total / composition.fps).toFixed(2)} s`]); }
else rows.push(["duration", "OK", `${dur.toFixed(2)} s, ${total} frames @ ${composition.fps} fps`]);

const md = [`# Chunked final: ${comp} -> ${out}`, "", `${chunks.length} chunks of ${CHUNK} frames, render ${rw}x${rh}, delivery ${OW}x${OH}.`, "", "| check | status | evidence |", "|---|---|---|",
  ...rows.map((r) => `| ${r.join(" | ")} |`), "", ok ? "**ALL GREEN: the chunks joined cleanly and every effect is present.**" : "**NOT GREEN: do not deliver.**"].join("\n");
fs.writeFileSync(out.replace(/\.mp4$/, "_fxcheck.md"), md + "\n");
console.log("\n" + md);
process.exit(ok ? 0 : 1);
