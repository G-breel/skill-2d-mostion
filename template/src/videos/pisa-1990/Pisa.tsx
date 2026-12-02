// Pisa 1990 — shot host. Reads the beat table (beats.ts), renders the matching shot from shots.ts, cross-dissolves
// between places (never a hard cut inside a place), and keeps the diorama post chain (lens BEFORE N8AO).
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer, N8AO } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode, HueSaturationEffect, BrightnessContrastEffect, VignetteEffect } from "postprocessing";
import type { Kit } from "./world";
import { PisaSet } from "./set";
import { makeEnvTexture, makeSkyTexture } from "./kit";
import { makeCards } from "./cards";
import { makeCast } from "./cast";
import { SHOTS, prepareShot, type Ctx } from "./shots";
import { BEATS } from "./beats";
import { LensBlur } from "./lensblur";

export const PISA_FRAMES = 1975; // 65.77 s at 30 fps
const XF = 8;                    // dissolve length between shots

type Post = { ao: boolean; lens: boolean; bloom: boolean; grade: boolean; fast: boolean };
const toggles = (): Post => ({ ao: true, lens: true, bloom: true, grade: true, fast: false, ...((getInputProps() as { post?: Partial<Post> }).post ?? {}) });

const makeBloom = (fast = false) => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.32, luminanceThreshold: 1.2, luminanceSmoothing: 0.25, mipmapBlur: true, levels: fast ? 4 : 6, radius: 0.7 });
  const mip = b.mipmapBlurPass, setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  useEffect(() => { setKit({ sky: makeSkyTexture(), env: makeEnvTexture() }); }, []);
  return kit;
};

const fwd = new THREE.Vector3(), fp = new THREE.Vector3();

const Inner: React.FC<{ kit: Kit; beat: number }> = ({ kit, beat }) => {
  const f = useCurrentFrame();
  const { camera, scene, gl } = useThree();
  const on = useMemo(toggles, []);
  // the pre-render FX gate reads these lines to prove each effect is really on (and silent when off)
  useEffect(() => {
    (Object.keys(on) as (keyof Post)[]).forEach((n) => { if (on[n]) console.log(`[FX] ${n} active`); });
  }, [on]);
  const set = useMemo(() => new PisaSet(kit, gl, scene), [kit, gl, scene]);
  const cast = useMemo(() => makeCast(set.root), [set]);
  const cards = useMemo(() => {
    const c = makeCards();
    (Object.values(c) as THREE.Mesh[]).forEach((m) => set.root.add(m));
    return c;
  }, [set]);
  const fx = useMemo(() => ({
    lens: new LensBlur({ maxCoC: on.fast ? 16 : 30, nearScale: 1.4 }),
    bloom: makeBloom(on.fast),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    sat: new HueSaturationEffect({ saturation: 0.32 }),
    con: new BrightnessContrastEffect({ contrast: 0.06, brightness: -0.03 }),
    vig: new VignetteEffect({ offset: 0.3, darkness: 0.5 }),
  }), [on.fast]);
  const post = useMemo(() => {
    const list: [boolean, object][] = [[on.bloom, fx.bloom], [true, fx.tone], [on.grade, fx.sat], [on.grade, fx.con], [on.grade, fx.vig]];
    return (
      <EffectComposer multisampling={on.fast ? 0 : 4}>
        <>
          {on.lens && <primitive object={fx.lens.pre} dispose={null} />}
          {on.lens && <primitive object={fx.lens.main} dispose={null} />}
          {on.ao && <N8AO aoRadius={0.9} distanceFalloff={0.6} intensity={2.2} aoSamples={on.fast ? 8 : 16} denoiseSamples={on.fast ? 4 : 8} denoiseRadius={8} halfRes={on.fast} />}
          {list.filter(([u]) => u).map(([, o], i) => <primitive key={i} object={o} dispose={null} />)}
        </>
      </EffectComposer>
    );
  }, [fx, on]);

  const shot = SHOTS[beat];
  const b = BEATS.find((x) => x.n === beat) ?? BEATS[0];
  const cam = camera as THREE.PerspectiveCamera;
  const c = shot.cam(f, b.f0, b.f1);
  cam.position.copy(c.pos);
  cam.lookAt(fp.copy(c.look));
  if (cam.fov !== c.fov) { cam.fov = c.fov; cam.updateProjectionMatrix(); }
  set.update(f, cam, shot.light);

  const ctx: Ctx = { set, cast, cards, cam, f };
  prepareShot(shot, ctx);
  shot.update(f, b.f0, b.f1, ctx);

  cam.getWorldDirection(fwd);
  fx.lens.focus = Math.max(0.3, c.focus.clone().sub(cam.position).dot(fwd));
  fx.lens.cInf = c.cInf;

  return (
    <>
      <primitive object={set.root} dispose={null} />
      {post}
    </>
  );
};

const beatIndexAt = (f: number) => {
  let i = 0;
  for (let k = 0; k < BEATS.length; k++) if (f >= BEATS[k].f0) i = k;
  return i;
};
/** during the last XF frames of a beat the next shot fades in over this one */
const layersAt = (f: number): { beat: number; alpha: number }[] => {
  const i = beatIndexAt(f);
  const b = BEATS[i], next = BEATS[i + 1];
  if (next && next.f0 - f <= XF && next.f0 - f > 0) {
    const a = (XF - (next.f0 - f)) / XF;
    return [{ beat: b.n, alpha: 1 }, { beat: next.n, alpha: a }];
  }
  return [{ beat: b.n, alpha: 1 }];
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;
export const PisaShort: React.FC = () => {
  const kit = useKit();
  const f = useCurrentFrame();
  const pinned = (getInputProps() as { beat?: number }).beat;   // debug: ink a single shot
  if (!kit) return null;
  const layers = pinned ? [{ beat: pinned, alpha: 1 }] : layersAt(f);
  return (
    <AbsoluteFill style={{ background: "#9cc4ea" }}>
      {layers.map((l) => (
        <AbsoluteFill key={l.beat} style={{ opacity: l.alpha }}>
          <ThreeCanvas width={1080} height={1920} dpr={dprOverride()} shadows="soft"
            gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 0.92 }}
            camera={{ fov: 40, near: 0.15, far: 1500 }}>
            <Inner kit={kit} beat={l.beat} />
          </ThreeCanvas>
        </AbsoluteFill>
      ))}
    </AbsoluteFill>
  );
};
