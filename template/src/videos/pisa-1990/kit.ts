// Our own environment for the Pisa set: the template usually reads an HDRI + sky jpg from public/, but this repo
// ships neither, so both are generated here (gradient sky + soft cloud blobs, and a small equirect IBL that gives
// the warm bounce the diorama look needs). No external asset, nothing to download, no 404 at render time.
import * as THREE from "three";

const SKY_TOP = "#7fa6cc";
const SKY_MID = "#b9cfe0";
const SKY_LOW = "#e8dcc4";
const SUN = "#fff0cf";

export const makeSkyTexture = (): THREE.Texture => {
  const cv = document.createElement("canvas");
  cv.width = 2048; cv.height = 1024;
  const g = cv.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 0, cv.height);
  grad.addColorStop(0, SKY_TOP);
  grad.addColorStop(0.55, SKY_MID);
  grad.addColorStop(0.70, SKY_LOW);
  grad.addColorStop(1, "#cbbfa4");
  g.fillStyle = grad;
  g.fillRect(0, 0, cv.width, cv.height);

  // warm sun glow, upper left (the sun sits front-left of the campo)
  const sun = g.createRadialGradient(430, 300, 10, 430, 300, 420);
  sun.addColorStop(0, "rgba(255,244,214,0.95)");
  sun.addColorStop(0.35, "rgba(255,232,190,0.28)");
  sun.addColorStop(1, "rgba(255,232,190,0)");
  g.fillStyle = sun;
  g.fillRect(0, 0, cv.width, cv.height);

  // soft cloud bands: flattened blobs, no hard edges
  let seed = 1234;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 34; i++) {
    const x = rnd() * cv.width, y = 300 + rnd() * 330, w = 220 + rnd() * 520, h = 30 + rnd() * 70;
    const c = g.createRadialGradient(x, y, 2, x, y, w / 2);
    const a = 0.16 + rnd() * 0.22;
    c.addColorStop(0, `rgba(255,253,248,${a})`);
    c.addColorStop(1, "rgba(255,253,248,0)");
    g.save(); g.translate(x, y); g.scale(1, h / (w / 2)); g.translate(-x, -y);
    g.fillStyle = c; g.fillRect(x - w, y - w, w * 2, w * 2);
    g.restore();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
};

/** small equirect IBL: sky above, warm bounce below, one bright sun patch (what PMREM turns into soft light) */
export const makeEnvTexture = (): THREE.DataTexture => {
  const w = 128, h = 64;
  const data = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const v = y / (h - 1);                       // 0 = top of the sphere
    for (let x = 0; x < w; x++) {
      const u = x / (w - 1);
      const up = 1 - Math.abs(v - 0.15) * 2.0;   // upper hemisphere
      const ground = Math.max(0, (v - 0.52) / 0.48);
      let r = 0.85 + 0.35 * Math.max(0, up) - 0.42 * ground;
      let g = 0.80 + 0.30 * Math.max(0, up) - 0.40 * ground;
      let b = 0.72 + 0.22 * Math.max(0, up) - 0.36 * ground;
      // sun patch around u ~ 0.22, v ~ 0.26
      const d = Math.hypot((u - 0.22) * 2.2, (v - 0.26) * 3.0);
      const k = Math.max(0, 1 - d * 2.4);
      r += 2.6 * k * k; g += 2.3 * k * k; b += 1.7 * k * k;
      // warm ground bounce (the campo is sand/grass)
      if (ground > 0) { r += 0.22 * ground; g += 0.16 * ground; b += 0.04 * ground; }
      const i = 4 * (y * w + x);
      data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = 1;
    }
  }
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  return tex;
};
