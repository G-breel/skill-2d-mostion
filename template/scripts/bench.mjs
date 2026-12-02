// Measure real render cost: same Chrome/GL as final, N frames, no audio.
// usage: node scripts/bench.mjs <Composition> [--frames 10] [--scale 1.3333] [--post '{"fast":true}'] [--from 0]
import path from "node:path";
import fs from "node:fs";
import { setupTempDir, resolveBrowser, resolveChromiumOptions } from "./_remotion_env.mjs";

setupTempDir();
const { bundle } = await import("@remotion/bundler");
const { renderMedia, selectComposition } = await import("@remotion/renderer");

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const comp = args[0];
const frames = Number(opt("--frames", "10"));
const scale = Number(opt("--scale", "1.3333"));
const from = Number(opt("--from", "0"));
const post = JSON.parse(opt("--post", "{}"));

const browserExecutable = resolveBrowser();
const chromiumOptions = resolveChromiumOptions();
const serveUrl = await bundle({ entryPoint: path.resolve(process.env.BRIDGE_ENTRY || "src/index.ts"), publicDir: path.resolve("public") });
const inputProps = { post };
const composition = await selectComposition({ serveUrl, id: comp, inputProps, browserExecutable, chromiumOptions });
const out = path.join(process.env.REMOTION_TMP || ".", `bench_${Date.now()}.mp4`);

const t0 = Date.now();
let err = null;
try {
  await renderMedia({
    composition, serveUrl, inputProps, codec: "h264", crf: 28, scale,
    outputLocation: out, browserExecutable, chromiumOptions,
    timeoutInMilliseconds: 600000, concurrency: Number(opt("--concurrency", "1")),
    frameRange: [from, from + frames - 1],
  });
} catch (e) {
  err = e;   // e.g. non-integer scale: frames still rendered, so report the timing
}
const secs = (Date.now() - t0) / 1000;
const px = Math.round(composition.width * scale) + "x" + Math.round(composition.height * scale);
console.log(`\n${comp} ${px} post=${JSON.stringify(post)} frames=${frames}`);
console.log(`total ${secs.toFixed(1)} s  |  ${(secs / frames).toFixed(2)} s/frame  |  projected 1975 frames: ${((secs / frames) * 1975 / 60).toFixed(0)} min (1 worker)`);
fs.rmSync(out, { force: true });
if (err) { console.log("catatan:", err.message.split("\n")[0]); process.exitCode = 0; }
