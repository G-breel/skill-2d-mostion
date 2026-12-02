// Tekstur prosedural untuk paper diorama. Salin ke src/videos/<slug>/materials.ts.
// Semua fungsi membuat canvas di browser (ThreeCanvas), bukan aset file.
//
// const stone = paperMaterial("#e0d2b8", { repeat: 4, seed: 3, bump: 0.01 });
// const { material, depthMaterial } = cutoutMaterial(artCanvas, { border: 14 });
// mesh.material = material; mesh.customDepthMaterial = depthMaterial;

import * as THREE from "three";

const TAU = Math.PI * 2;

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function cv(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  return c;
}

/** Serat kertas: noise hitam/putih ber-alpha + garis serat pendek. 512 px = 1 m. */
export function paperGrain(n = 512, seed = 7): HTMLCanvasElement {
  const c = cv(n, n);
  const x = c.getContext("2d")!;
  const R = mulberry32(seed);
  const img = x.createImageData(n, n);
  const d = img.data;
  for (let i = 0; i < n * n; i++) {
    const v = R();
    d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v < 0.5 ? 0 : 255;
    d[i * 4 + 3] = Math.abs(v - 0.5) * 34;
  }
  x.putImageData(img, 0, 0);
  x.lineCap = "round";
  for (let i = 0; i < n * 1.2; i++) {
    const px = R() * n, py = R() * n, a = R() * TAU, l = 4 + R() * 18;
    x.strokeStyle = R() < 0.5 ? "rgba(90,70,50,.10)" : "rgba(255,255,255,.22)";
    x.lineWidth = 0.6 + R() * 0.8;
    x.beginPath();
    x.moveTo(px, py);
    x.quadraticCurveTo(px + Math.cos(a + 0.5) * l * 0.5, py + Math.sin(a + 0.5) * l * 0.5, px + Math.cos(a) * l, py + Math.sin(a) * l);
    x.stroke();
  }
  return c;
}

let grainCache: HTMLCanvasElement | null = null;
export function grainCanvas(): HTMLCanvasElement {
  if (!grainCache) grainCache = paperGrain(512, 7);
  return grainCache;
}

export type SurfaceOpts = {
  size?: number;      // px, default 512
  seed?: number;
  mottle?: number;    // 0..1, default 0.05
  repeat?: number;    // tile per objek; 1 tile = 1 m
  bump?: number;      // bumpScale, default 0.008
};

/** Warna + mottling + grain. Untuk batu, plester, kayu, kain. */
export function paperSurface(color: string, o: SurfaceOpts = {}): THREE.CanvasTexture {
  const size = o.size ?? 512;
  const mottle = o.mottle ?? 0.05;
  const c = cv(size, size);
  const x = c.getContext("2d")!;
  const R = mulberry32(o.seed ?? 1);
  x.fillStyle = color;
  x.fillRect(0, 0, size, size);
  for (let i = 0; i < 70; i++) {
    const px = R() * size, py = R() * size, r = 40 + R() * 220;
    const g = x.createRadialGradient(px, py, 0, px, py, r);
    const dark = R() < 0.5;
    g.addColorStop(0, dark ? `rgba(120,90,60,${mottle * R()})` : `rgba(255,255,255,${mottle * 1.4 * R()})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g;
    x.fillRect(px - r, py - r, r * 2, r * 2);
  }
  x.save();
  x.globalAlpha = 0.9;
  x.fillStyle = x.createPattern(grainCanvas(), "repeat")!;
  x.fillRect(0, 0, size, size);
  x.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.setScalar(o.repeat ?? 1);
  t.anisotropy = 4;
  return t;
}

/** Tekstur linear untuk bumpMap (bukan warna). */
export function grainTexture(seed = 7): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(paperGrain(512, seed));
  t.colorSpace = THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/** Material standar: map + bump dari grain. Satu objek = satu material. */
export function paperMaterial(color: string, o: SurfaceOpts = {}): THREE.MeshStandardMaterial {
  const map = paperSurface(color, o);
  const bump = grainTexture(o.seed ?? 1);
  bump.repeat.copy(map.repeat);
  return new THREE.MeshStandardMaterial({
    map,
    bumpMap: bump,
    bumpScale: o.bump ?? 0.008,
    roughness: 0.92,
    metalness: 0,
  });
}

export type CutOpts = {
  border?: number;    // px border putih, default 14 (≈4 % dari 512)
  edge?: string;      // warna kardus, default #b9ad9c
  paper?: string;     // warna border, default #fffdf7
  grainAlpha?: number;
};

/**
 * Ubah art karakter/kartu jadi potongan kertas:
 * border putih (dilate 3 ring) + edge kardus offset 1,5 px + grain di atas art.
 */
export function finishCut(art: HTMLCanvasElement, o: CutOpts = {}): HTMLCanvasElement {
  const border = o.border ?? 14;
  const w = art.width, h = art.height;
  const out = cv(w, h);
  const x = out.getContext("2d")!;
  const dil = (r: number, col: string) => {
    const c = cv(w, h);
    const y = c.getContext("2d")!;
    const n = Math.max(16, Math.round(r * 1.2));
    for (const rr of [r, r * 0.66, r * 0.33]) {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        y.drawImage(art, Math.cos(a) * rr, Math.sin(a) * rr);
      }
    }
    y.globalCompositeOperation = "source-in";
    y.fillStyle = col;
    y.fillRect(0, 0, w, h);
    return c;
  };
  if (border > 0) {
    x.drawImage(dil(border + 2.5, o.edge ?? "#b9ad9c"), 0, 1.5);
    x.drawImage(dil(border, o.paper ?? "#fffdf7"), 0, 0);
  }
  x.drawImage(art, 0, 0);
  x.save();
  x.globalCompositeOperation = "source-atop";
  x.globalAlpha = o.grainAlpha ?? 0.85;
  x.fillStyle = x.createPattern(grainCanvas(), "repeat")!;
  x.fillRect(0, 0, w, h);
  x.restore();
  return out;
}

/** Material + depth material supaya bayangan ikut bentuk potongan, bukan persegi. */
export function cutoutMaterial(art: HTMLCanvasElement, o: CutOpts = {}) {
  const texture = new THREE.CanvasTexture(finishCut(art, o));
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const material = new THREE.MeshStandardMaterial({
    map: texture,
    alphaTest: 0.5,
    alphaToCoverage: true,
    roughness: 0.9,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  const depthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: texture,
    alphaTest: 0.5,
  });
  return { material, depthMaterial, texture };
}
