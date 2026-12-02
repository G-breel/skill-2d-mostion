// The 19-shot plan: one entry per narration beat (beats.ts). Camera, props and acting only - no text anywhere.
// Staging (metres): tower base centre (0,-6) leaning toward +x; trial foundation LEFT (-6.6,-3.2); drill rig and
// ruler close to the base's right foot; gate RIGHT (9.2,-3.4); cathedral behind-left. Camera distances are chosen
// from the subject size: a 2.16 m card needs ~6 m at fov 26-30, the whole tower needs ~26 m at fov 38.
import * as THREE from "three";
import type { PisaSet } from "./set";
import type { CardKind } from "./cards";
import type { Cast } from "./cast";

export type Light = "noon" | "grey" | "dust" | "golden";
export type Cam = { pos: THREE.Vector3; look: THREE.Vector3; fov: number; focus: THREE.Vector3; cInf: number };
export type Ctx = { set: PisaSet; cast: Cast; cards: Record<CardKind, THREE.Mesh>; cam: THREE.PerspectiveCamera; f: number };

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const u = (f: number, f0: number, f1: number) => Math.min(1, Math.max(0, (f - f0) / Math.max(1, f1 - f0)));
const cam = (p: [number, number, number], l: [number, number, number], fov: number, cInf = 14, focus?: [number, number, number]): Cam =>
  ({ pos: V(...p), look: V(...l), fov, cInf, focus: V(...(focus ?? l)) });
const drift = (a: Cam, b: Cam, t: number): Cam => ({
  pos: a.pos.clone().lerp(b.pos, ease(t)), look: a.look.clone().lerp(b.look, ease(t)),
  fov: a.fov + (b.fov - a.fov) * ease(t), cInf: a.cInf, focus: a.focus.clone().lerp(b.focus, ease(t)),
});

const hideAll = (c: Ctx) => {
  c.cast.eng.mesh.visible = false;
  c.cast.mayor.mesh.visible = false;
  c.cast.crowd.forEach((k) => (k.mesh.visible = false));
  c.cast.experts.forEach((k) => (k.mesh.visible = false));
  (Object.keys(c.cards) as CardKind[]).forEach((k) => (c.cards[k].visible = false));
};

/** the paper card goes on the A-frame that stands in the campo (world space, not camera space) */
const showCard = (c: Ctx, kind: CardKind) => {
  const m = c.cards[kind];
  m.visible = true;
  c.set.board.visible = true;
  if (m.parent !== c.set.board) c.set.board.add(m);
  m.position.set(0, 1.62, 0.07);
  m.rotation.set(-0.03, 0, 0);
  m.scale.setScalar(2.32);
  return m;
};
/** the fixed camera for a card shot: square on the A-frame, tower behind it */
const boardCam = (f: number, f0: number, f1: number): Cam => drift(
  cam([-0.4, 2.15, 9.9], [-2.4, 1.7, 3.2], 40, 9, [-2.4, 1.7, 3.2]),
  cam([-0.1, 2.1, 9.4], [-2.4, 1.7, 3.2], 40, 9, [-2.4, 1.7, 3.2]),
  u(f, f0, f1));

const walk = (card: Cast["crowd"][number], f: number, i: number, c: Ctx, opts: { from: [number, number]; to: [number, number]; expr?: string }) => {
  const { from, to } = opts;
  const k = Math.min(1, (f % 90) / 90);
  card.draw({ mode: "stroll", phase: (f + i * 7) / 15, expr: (opts.expr ?? "unbothered") as never, facing: 1, turn: 0.8,
    lean: 2 + Math.sin(f * 0.2 + i) * 1.4, headTilt: Math.sin(f * 0.16 + i) * 3, talk: 0,
    seed: 20 + i, blink: (f + i * 13) % 74 > 70 ? 1 : 0 });
  card.mesh.visible = true;
  card.place(from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, c.cam, 0.94 - i * 0.05);
};

export type Shot = {
  light: Light;
  show: Partial<Record<"ring" | "rig" | "holes" | "ruler" | "pavia" | "foundation" | "nitrogen", boolean>>;
  cam: (f: number, f0: number, f1: number) => Cam;
  update: (f: number, f0: number, f1: number, c: Ctx) => void;
};

export const SHOTS: Record<number, Shot> = {
  // 1 "…insinyur membor tanah dari bawah Menara Miring Pisa. Dengan sengaja."
  1: {
    light: "noon",
    show: { rig: true },
    cam: (f, f0, f1) => drift(
      cam([6.4, 1.9, 0.4], [2.3, 1.6, -4.2], 46, 8, [2.3, 1.0, -4.2]),
      cam([5.9, 1.85, 0.0], [2.3, 1.6, -4.2], 46, 8, [2.3, 1.0, -4.2]),
      u(f, f0, f1)),
    update: (f, _f0, _f1, c) => {
      c.set.rig.position.set(2.35, 0, -4.35);
      c.set.rig.rotation.y = -0.8;
      c.set.rig.rotation.z = Math.sin(f * 3.1) * 0.012;
    },
  },

  // 2 "satu sisi menara itu tenggelam ke tanah liat selama delapan abad."
  2: {
    light: "noon",
    show: {},
    cam: (f, f0, f1) => boardCam(f, f0, f1),
    update: (f, f0, f1, c) => {
      const m = showCard(c, "sinking");
      m.rotation.z = Math.sin(u(f, f0, f1) * Math.PI) * 0.008;
    },
  },

  // 3 "menara lonceng di Pavia tiba-tiba runtuh sendiri…"
  3: {
    light: "grey",
    show: { pavia: true },
    cam: (f, f0, f1) => drift(
      cam([-4.6, 4.2, 12.4], [-13.5, 4.6, 2.6], 44, 14, [-13.5, 4.6, 2.6]),
      cam([-4.0, 4.1, 11.7], [-13.5, 4.3, 2.6], 44, 14, [-13.5, 4.3, 2.6]),
      u(f, f0, f1)),
    update: (f, f0, f1, c) => {
      const k = u(f, f0 + (f1 - f0) * 0.45, f0 + (f1 - f0) * 0.82);
      c.set.pavia.rotation.z = -1.05 * ease(k);
      c.set.pavia.position.y = -0.5 * ease(k) * ease(k);
    },
  },

  // 4 "Pisa panik, menara ditutup, dan satu juta turis per tahun hilang."
  4: {
    light: "grey",
    show: {},
    cam: (f, f0, f1) => drift(
      cam([4.2, 2.1, 4.8], [7.8, 1.5, -1.6], 40, 9, [7.6, 1.2, -1.6]),
      cam([4.7, 2.15, 5.3], [7.8, 1.5, -1.6], 40, 9, [7.6, 1.2, -1.6]),
      u(f, f0, f1)),
    update: (f, _f0, _f1, c) => {
      c.cast.crowd.forEach((card, i) => {
        walk(card, f, i, c, { from: [6.3 + i * 0.45, 0.4 - i * 0.5], to: [8.0 + i * 0.35, 2.0 - i * 0.45], expr: i % 2 ? "annoyed" : "cringe" });
      });
    },
  },

  // 5 "Pejabat kota marah besar."
  5: {
    light: "grey",
    show: {},
    cam: () => cam([11.4, 1.9, 7.0], [7.2, 1.45, 0.6], 30, 9, [7.2, 1.45, 0.6]),
    update: (f, _f0, _f1, c) => {
      c.cast.mayor.mesh.visible = true;
      c.cast.mayor.draw({ mode: "stand", expr: "furious", flush: 0.35, arm: "point", armK: 1, facing: -1, turn: 0.6,
        lean: 5 + Math.sin(f * 0.6) * 2, headTilt: -3, talk: 0.55 + 0.45 * Math.sin(f * 1.7), seed: 4,
        blink: f % 68 > 64 ? 1 : 0, drag: Math.sin(f * 0.5) * 3 });
      c.cast.mayor.place(7.2, 0.6, c.cam, 1);
    },
  },

  // 6 "Menurut model komputer, menara ini seharusnya sudah tumbang sebelum ditutup."
  6: {
    light: "grey",
    show: {},
    cam: (f, f0, f1) => boardCam(f, f0, f1),
    update: (f, f0, f1, c) => {
      const m = showCard(c, "critical");
      m.rotation.z = -0.006 + 0.003 * Math.sin(u(f, f0, f1) * 6);
    },
  },

  // 7 "Jadi mereka menyewa empat belas ahli. Sebelas tahun kemudian, hasilnya: empat puluh lima sentimeter."
  7: {
    light: "grey",
    show: { ruler: true },
    cam: (f, f0, f1) => drift(
      cam([0.3, 2.6, 6.8], [0.1, 1.25, -2.6], 38, 9, [0.1, 1.2, -2.6]),
      cam([1.9, 2.35, 5.6], [1.4, 1.3, -2.9], 36, 8, [1.5, 1.3, -2.9]),
      u(f, f0 + (f1 - f0) * 0.45, f1)),
    update: (f, _f0, _f1, c) => {
      c.set.ruler.position.set(2.5, 0, -2.4);
      c.set.ruler.rotation.y = -0.35;
      c.cast.experts.forEach((card, i) => {
        card.mesh.visible = true;
        const x = -1.9 + i * 0.72, z = -2.6 - (i % 2) * 0.26;
        card.draw({ mode: "stand", expr: i % 3 === 0 ? "bored" : i % 3 === 1 ? "thinking" : "unimpressed", facing: 1, turn: 0.7,
          lean: Math.sin(f * 0.13 + i) * 1.6, headTilt: Math.sin(f * 0.11 + i * 2) * 3, seed: 30 + i,
          blink: (f + i * 9) % 71 > 67 ? 1 : 0, arm: i === 2 ? "fold" : undefined, armK: 1 });
        card.place(x, z, c.cam, 0.82);
      });
    },
  },

  // 8 "Percobaan pertama: membekukan tanah dengan nitrogen cair. Tanah Italia menolak dibekukan. Rencana dibuang."
  8: {
    light: "grey",
    show: { nitrogen: true },
    cam: (f, f0, f1) => drift(
      cam([3.6, 2.2, 1.4], [-2.8, 0.9, -6.2], 42, 10, [-2.8, 0.8, -6.2]),
      cam([3.2, 2.25, 1.8], [-2.6, 0.9, -6.2], 42, 10, [-2.8, 0.8, -6.2]),
      u(f, f0, f1)),
    update: (f, _f0, _f1, c) => {
      c.set.nitrogen.position.set(1.2, 0, 1.6);
      c.set.nitrogen.scale.setScalar(1 + 0.012 * Math.sin(f * 2.2));
    },
  },

  // 9 "Percobaan kedua: menggantung sembilan ratus ton timbal di sisi utara."
  9: {
    light: "grey",
    show: { ring: true },
    cam: (f, f0, f1) => drift(
      cam([6.6, 1.9, 1.9], [0.4, 1.25, -3.8], 42, 9, [0.4, 1.2, -3.8]),
      cam([6.1, 1.85, 1.4], [0.4, 1.2, -3.8], 42, 9, [0.4, 1.2, -3.8]),
      u(f, f0, f1)),
    update: (f, _f0, _f1, c) => { c.set.ring.rotation.y = Math.sin(f * 0.06) * 0.02; },
  },

  // 10 "Menara itu tidak diperbaiki. Dia ditindih. Dan itu berhasil, sementara."
  10: {
    light: "grey",
    show: { ring: true },
    cam: () => cam([5.8, 1.7, 1.0], [0.9, 1.0, -3.9], 36, 8, [0.9, 1.0, -3.9]),
    update: (f, f0, f1, c) => {
      c.set.towerLift.position.x = -0.05 * ease(u(f, f0, f1));
      c.set.ring.rotation.z = Math.sin(f * 1.7) * 0.005;
    },
  },

  // 11 "Lalu ide gilanya: berlatih di atas ketiadaan."
  11: {
    light: "dust",
    show: { foundation: true },
    cam: (f, f0, f1) => drift(
      cam([-1.2, 4.0, 8.6], [-6.6, 0.5, -3.2], 42, 12, [-6.6, 0.4, -3.2]),
      cam([-1.9, 3.8, 7.9], [-6.6, 0.5, -3.2], 42, 12, [-6.6, 0.4, -3.2]),
      u(f, f0, f1)),
    update: () => {},
  },

  // 12 "Mereka membangun pondasi tanpa menara… dan membor terlalu banyak sampai pondasi itu nyaris tumbang."
  12: {
    light: "dust",
    show: { foundation: true, rig: true },
    cam: (f, f0, f1) => drift(
      cam([-1.6, 2.2, 4.4], [-5.2, 0.95, -3.2], 38, 9, [-5.2, 0.9, -3.2]),
      cam([-2.0, 2.15, 3.9], [-5.2, 0.9, -3.2], 38, 9, [-5.2, 0.9, -3.2]),
      u(f, f0, f1)),
    update: (f, f0, f1, c) => {
      const k = u(f, f0 + (f1 - f0) * 0.48, f0 + (f1 - f0) * 0.6);
      c.set.foundation.rotation.z = -0.1 * ease(k);
      c.set.foundation.position.y = -0.14 * ease(k);
      c.set.rig.position.set(-6.9, 0, -3.6);
      c.set.rig.rotation.z = 0;
      c.set.rig.rotation.y = 0.7;
      c.cast.eng.mesh.visible = true;
      c.cast.eng.draw({ mode: "stand", expr: k > 0.15 ? "alarmed" : "determined", arm: "up", armK: 1, facing: 1, turn: 0.5,
        lean: -5, crouch: 0.25, talk: k > 0.15 ? 0.7 : 0.2, headTilt: -6, seed: 11, blink: f % 66 > 62 ? 1 : 0 });
      c.cast.eng.place(-4.2, -1.6, c.cam, 0.98);
    },
  },

  // 13 "Butuh enam minggu untuk menenangkannya."
  13: {
    light: "dust",
    show: {},
    cam: (f, f0, f1) => boardCam(f, f0, f1),
    update: (f, _f0, _f1, c) => { showCard(c, "calendar"); void f; },
  },

  // 14 "Ambil tanah dari bawah sisi yang tinggi, dan menara itu miring menjauhi lubang."
  14: {
    light: "dust",
    show: {},
    cam: (f, f0, f1) => boardCam(f, f0, f1),
    update: (f, f0, f1, c) => {
      const m = showCard(c, "extract");
      m.rotation.z = 0.004 * Math.sin(u(f, f0, f1) * 9);
    },
  },

  // 15 "Dua puluh liter sekali sedot… empat puluh satu lubang."
  15: {
    light: "dust",
    show: { holes: true, rig: true },
    cam: (f, f0, f1) => drift(
      cam([4.6, 1.55, 1.0], [0.0, 0.2, -2.8], 40, 10, [0.0, 0.18, -2.8]),
      cam([0.4, 1.45, 1.0], [-1.6, 0.2, -2.8], 40, 10, [-1.6, 0.18, -2.8]),
      u(f, f0, f1)),
    update: (_f, _f0, _f1, c) => {
      c.set.rig.position.set(1.9, 0, -4.2);
      c.set.rig.rotation.y = -0.6;
    },
  },

  // 16 "Hasilnya: menara naik empat puluh lima sentimeter, kembali ke posisi tahun 1838."
  16: {
    light: "golden",
    show: { ruler: true },
    cam: (f, f0, f1) => drift(
      cam([6.2, 2.0, 1.6], [2.9, 1.4, -3.2], 32, 8, [2.9, 1.4, -3.2]),
      cam([5.8, 1.95, 1.2], [2.9, 1.45, -3.2], 32, 8, [2.9, 1.4, -3.2]),
      u(f, f0, f1)),
    update: (f, f0, f1, c) => {
      c.set.ruler.position.set(2.9, 0, -3.2);
      c.set.ruler.rotation.y = -0.35;
      c.set.towerLift.position.y = 0.85 * ease(u(f, f0, f1));
    },
  },

  // 17 "Masih miring empat derajat."
  17: {
    light: "golden",
    show: {},
    cam: () => cam([10.5, 7.4, 22.5], [-0.4, 5.0, -6], 38, 16, [0, 5.2, -6]),
    update: () => {},
  },

  // 18 "Dan sejak 2001, tanpa disentuh siapa pun, dia menegak sendiri empat sentimeter lagi."
  18: {
    light: "golden",
    show: {},
    cam: (f, f0, f1) => drift(
      cam([9.0, 5.6, 15.5], [0, 5.2, -6], 36, 14, [0, 5.2, -6]),
      cam([8.4, 5.5, 14.6], [0, 5.2, -6], 36, 14, [0, 5.2, -6]),
      u(f, f0, f1)),
    update: (f, f0, f1, c) => {
      c.set.tower.rotation.z = -0.096 + 0.008 * ease(u(f, f0, f1));
    },
  },

  // 19 "Untung tanah di bawah Pisa lunak. Sayangnya itu justru seluruh masalahnya."
  19: {
    light: "golden",
    show: {},
    cam: (f, f0, f1) => drift(
      cam([3.6, 1.0, 1.4], [1.0, 0.35, -1.8], 36, 12, [1.0, 0.35, -1.8]),
      cam([5.4, 6.0, 9.6], [0, 5.2, -6], 36, 15, [0, 4.6, -6]),
      u(f, f0, f1)),
    update: () => {},
  },
};

export const prepareShot = (shot: Shot, c: Ctx) => {
  hideAll(c);
  const s = c.set;
  s.ring.visible = !!shot.show.ring;
  s.rig.visible = !!shot.show.rig;
  s.holes.visible = !!shot.show.holes;
  s.ruler.visible = !!shot.show.ruler;
  s.pavia.visible = !!shot.show.pavia;
  s.foundation.visible = !!shot.show.foundation;
  s.nitrogen.visible = !!shot.show.nitrogen;
  s.board.visible = false;
  if (!shot.show.ring) s.ring.rotation.set(0, 0, 0);
  if (!shot.show.pavia) { s.pavia.rotation.set(0, 0, 0); s.pavia.position.y = 0; }
  if (!shot.show.foundation) { s.foundation.rotation.set(0, 0, 0); s.foundation.position.y = 0; }
  if (shot.light !== "golden") s.towerLift.position.set(0, 0, 0);
  if (shot.light !== "grey") s.ring.rotation.set(0, 0, 0);
  if (shot.light !== "golden") s.tower.rotation.z = -0.096;
};
