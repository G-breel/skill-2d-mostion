// Pisa campo as a diorama: the leaning tower on a sliced block of ground (strata visible at the edge), the
// cathedral flank behind, a small gate, hills, and the story props (lead ring, drill rig, 41 holes, ruler).
// Toy scale on purpose: characters are 2.16 m cards, the tower is ~8.9 m, so the plinth reads as a table maquette.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { stoneTex, stoneBump, rng, paperBump, stuccoTex, grassTex, pavingTex, terracottaTex } from "./tex";
import type { Kit } from "./world";

export const TOWER_LEAN = -0.096;                 // rad, ~5.5 deg toward +x (right of frame)
export const TOWER_BASE: [number, number] = [0, -6];
const TIERS = 8;

const bump = paperBump();   // one shared fibre map: flat-coloured props stop reading as plastic
const marble = () => new THREE.MeshStandardMaterial({ map: stoneTex(), bumpMap: stoneBump(), bumpScale: 0.9, color: new THREE.Color(0.79, 0.77, 0.7), roughness: 0.92 });
const plain = (r: number, g: number, b: number, rough = 0.95) => new THREE.MeshStandardMaterial({ color: new THREE.Color(r, g, b), roughness: rough, bumpMap: bump, bumpScale: 0.24 });
/** tinted plaster: neutral stucco map keeps the colour, adds stains and grain */
const plaster = (r: number, g: number, b: number, repeat = 2, rough = 0.95) => new THREE.MeshStandardMaterial({ color: new THREE.Color(r, g, b), map: stuccoTex(repeat), bumpMap: bump, bumpScale: 0.3, roughness: rough });
/** material whose map already carries the colour (grass, paving, tiles) */
const mapped = (map: THREE.Texture, rough = 0.95) => new THREE.MeshStandardMaterial({ map, color: new THREE.Color(1, 1, 1), roughness: rough, bumpMap: bump, bumpScale: 0.28 });

export class PisaSet {
  root = new THREE.Group();
  sun: THREE.DirectionalLight;
  fill: THREE.DirectionalLight;
  skyMesh: THREE.Mesh;
  /** whole leaning structure, pivots at the base */
  tower = new THREE.Group();
  /** the part that visibly moves for "45 cm" and "self-straightening" beats */
  towerLift = new THREE.Group();
  pavia = new THREE.Group();
  ring = new THREE.Group();
  rig = new THREE.Group();
  holes = new THREE.Group();
  ruler = new THREE.Group();
  gate = new THREE.Group();
  /** the empty trial foundation (no tower on it) that nearly fell over */
  foundation = new THREE.Group();
  /** nitrogen pipes + frost ring for the frozen-ground attempt */
  nitrogen = new THREE.Group();
  /** the A-frame that holds a paper card */
  board = new THREE.Group();

  constructor(kit: Kit, gl: THREE.WebGLRenderer, scene: THREE.Scene) {
    const pm = new THREE.PMREMGenerator(gl);
    scene.environment = pm.fromEquirectangular(kit.env).texture;
    scene.environmentIntensity = 0.7;
    scene.environmentRotation.set(0, 1.2, 0);
    pm.dispose();

    this.sun = new THREE.DirectionalLight(new THREE.Color(1.0, 0.9, 0.76), 2.15);
    this.sun.position.set(-15, 19, -13);
    this.sun.target.position.set(0, 0, -6);
    this.sun.castShadow = true;
    const sc = this.sun.shadow.camera as THREE.OrthographicCamera;
    sc.left = -26; sc.right = 26; sc.top = 26; sc.bottom = -26; sc.near = 1; sc.far = 90;
    this.sun.shadow.mapSize.set(4096, 4096);
    this.sun.shadow.bias = -0.0003; this.sun.shadow.normalBias = 0.03; this.sun.shadow.radius = 3;
    this.root.add(this.sun, this.sun.target);

    this.fill = new THREE.DirectionalLight(new THREE.Color(1.0, 0.82, 0.6), 0.3);
    this.fill.position.set(3, 4, 16); this.fill.target.position.set(0, 1, -6);
    this.root.add(this.fill, this.fill.target);

    // sky dome
    this.skyMesh = new THREE.Mesh(
      new THREE.SphereGeometry(260, 32, 16),
      new THREE.MeshBasicMaterial({ map: kit.sky, side: THREE.BackSide, depthWrite: false }),
    );
    this.root.add(this.skyMesh);

    this.buildGround();
    this.buildTower();
    this.buildCathedral();
    this.buildGate();
    this.buildHills();
    this.buildRing();
    this.buildRig();
    this.buildHoles();
    this.buildRuler();
    this.buildPavia();
    this.buildFoundation();
    this.buildNitrogen();
    this.buildBoard();
  }

  private buildFoundation() {
    const slab = new THREE.Mesh(new RoundedBoxGeometry(4.4, 0.34, 4.4, 2, 0.05), plaster(0.78, 0.76, 0.7, 3));
    slab.position.y = 0.17; slab.castShadow = slab.receiveShadow = true; this.foundation.add(slab);
    const kerb = new THREE.Mesh(new RoundedBoxGeometry(4.8, 0.16, 4.8, 2, 0.04), plain(0.62, 0.6, 0.55, 0.95));
    kerb.position.y = 0.06; kerb.receiveShadow = true; this.foundation.add(kerb);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), plain(0.55, 0.55, 0.57, 0.6));
    pole.position.set(1.9, 0.75, 1.9); this.foundation.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.3), new THREE.MeshStandardMaterial({ color: new THREE.Color(0.78, 0.24, 0.2), roughness: 1, side: THREE.DoubleSide }));
    flag.position.set(2.15, 1.4, 1.9); this.foundation.add(flag);
    this.foundation.position.set(-6.6, 0, -3.2);
    this.foundation.visible = false;
    this.root.add(this.foundation);
  }

  /** a wooden A-frame that holds the paper cross-section cards */
  private buildBoard() {
    const wood = plain(0.42, 0.29, 0.18, 0.85);
    for (const dx of [-0.95, 0.95]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.15, 6), wood);
      leg.position.set(dx, 1.07, 0.28); leg.rotation.x = 0.2; leg.castShadow = true; this.board.add(leg);
      const leg2 = leg.clone(); leg2.position.z = -0.1; leg2.rotation.x = -0.28; this.board.add(leg2);
    }
    const rail = new THREE.Mesh(new RoundedBoxGeometry(2.45, 0.09, 0.1, 2, 0.02), wood);
    rail.position.set(0, 0.62, 0.1); rail.castShadow = true; this.board.add(rail);
    this.board.position.set(-2.4, 0, 3.2);
    this.board.rotation.y = 0.28;
    this.board.visible = false;
    this.root.add(this.board);
  }

  private buildNitrogen() {
    const steel = plain(0.55, 0.57, 0.6, 0.4);
    const frost = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.92, 0.95, 1), roughness: 0.95, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 3; i++) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.5, 8), steel);
      pipe.position.set(-2.6 + i * 0.55, 0.75, -7.4); pipe.rotation.z = 0.16; pipe.castShadow = true; this.nitrogen.add(pipe);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 8), steel);
      cap.position.set(-2.6 + i * 0.55, 1.5, -7.4); this.nitrogen.add(cap);
    }
    // the dewar: a horizontal white tank on legs, with hoses running to the pipes
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 2.6, 20), plain(0.93, 0.94, 0.95, 0.35));
    tank.rotation.z = Math.PI / 2; tank.position.set(-4.6, 1.15, -5.6); tank.castShadow = true; this.nitrogen.add(tank);
    for (const dx of [-1.0, 1.0]) {
      const foot = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.55, 0.9, 2, 0.03), plain(0.3, 0.31, 0.34, 0.6));
      foot.position.set(-4.6 + dx, 0.28, -5.6); foot.castShadow = true; this.nitrogen.add(foot);
    }
    for (let i = 0; i < 2; i++) {
      const hose = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.075, 6, 18, Math.PI * 0.7), plain(0.24, 0.25, 0.28, 0.7));
      hose.position.set(-3.5, 0.6, -5.3 + i * 0.5); hose.rotation.set(0.2, 0.5 + i * 0.3, 0.9); hose.castShadow = true; this.nitrogen.add(hose);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.13, 8, 40), frost);
    ring.rotation.x = Math.PI / 2; ring.position.set(0, 0.05, -6); this.nitrogen.add(ring);
    const patch = new THREE.Mesh(new THREE.CircleGeometry(2.4, 32), frost);
    patch.rotation.x = -Math.PI / 2; patch.position.set(-1.8, 0.03, -7.0); this.nitrogen.add(patch);
    this.nitrogen.visible = false;
    this.root.add(this.nitrogen);
  }

  // ---------------------------------------------------------------- ground
  private buildGround() {
    const m = marble();
    // sliced plinth: three strata so the model edge reads as a cut through the ground
    const strata: [number, number, number, number][] = [
      [-2.2, -1.35, 0.55, 0.44],   // deep clay (dark)
      [-1.35, -0.6, 0.7, 0.58],    // middle clay
      [-0.6, 0, 0.82, 0.7],        // topsoil
    ];
    strata.forEach(([y0, y1, c], i) => {
      const box = new RoundedBoxGeometry(46 - i * 1.2, y1 - y0, 46 - i * 1.2, 2, 0.05);
      const mesh = new THREE.Mesh(box, plaster(c * 0.62, c * 0.5, c * 0.4, 5));
      mesh.position.set(0, (y0 + y1) / 2, -8);
      mesh.receiveShadow = true;
      this.root.add(mesh);
    });

    // campo: paving circle + grass
    const paving = new THREE.Mesh(new THREE.CircleGeometry(4.9, 48), mapped(pavingTex(3)));
    paving.rotation.x = -Math.PI / 2; paving.position.set(0, 0.012, -6); paving.receiveShadow = true;
    this.root.add(paving);

    const grass = new THREE.Mesh(new THREE.CircleGeometry(26, 64), mapped(grassTex(), 1));
    grass.rotation.x = -Math.PI / 2; grass.position.set(0, 0.006, -8); grass.receiveShadow = true;
    this.root.add(grass);

    // paving joints
    const joint = plain(0.7, 0.67, 0.6, 1);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      const g = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.012, 4.8), joint);
      g.position.set(Math.cos(a) * 2.45, 0.02, -6 + Math.sin(a) * 2.45);
      g.rotation.y = -a; g.receiveShadow = true;
      this.root.add(g);
    }
    void m;
  }

  // ---------------------------------------------------------------- tower
  private buildTower() {
    const mat = marble();
    const shadowed = plain(0.19, 0.17, 0.15, 1);
    const [bx, bz] = TOWER_BASE;
    this.tower.position.set(bx, 0, bz);
    this.tower.rotation.z = TOWER_LEAN;
    this.tower.add(this.towerLift);
    this.root.add(this.tower);

    // base course
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.02, 2.1, 0.5, 32), mat);
    base.position.y = 0.25; base.castShadow = base.receiveShadow = true; this.towerLift.add(base);
    const baseRing = new THREE.Mesh(new THREE.TorusGeometry(2.04, 0.05, 8, 40), mat);
    baseRing.rotation.x = Math.PI / 2; baseRing.position.y = 0.5; baseRing.castShadow = true; this.towerLift.add(baseRing);

    let y = 0.5;
    for (let i = 0; i < TIERS; i++) {
      const k = i / (TIERS - 1);
      const r = 1.86 - k * 0.56;                 // 1.86 -> 1.30 (slender, 3.4:1 like the real tower)
      const h = 1.06;
      // drum (the wall behind the arcade)
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.78, r * 0.8, h, 28), mat);
      drum.position.y = y + h / 2; drum.castShadow = drum.receiveShadow = true; this.towerLift.add(drum);
      // arcade ring: colonnettes on the outer edge
      const n = 22;
      for (let c = 0; c < n; c++) {
        const a = (c / n) * Math.PI * 2;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, h * 0.86, 7), mat);
        col.position.set(Math.cos(a) * r, y + h * 0.45, Math.sin(a) * r);
        col.castShadow = true; this.towerLift.add(col);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.16), mat);
        cap.position.set(Math.cos(a) * r, y + h * 0.9, Math.sin(a) * r); cap.castShadow = true; this.towerLift.add(cap);
      }
      // floor band / cornice
      const band = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.03, r + 0.03, 0.09, 28), mat);
      band.position.y = y + h; band.castShadow = band.receiveShadow = true; this.towerLift.add(band);
      // dark recess behind the colonnade so the arcade reads at 200 px
      const shade = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r * 0.95, h * 0.8, 28, 1, true), shadowed);
      shade.position.y = y + h / 2; this.towerLift.add(shade);
      y += h;
    }
    // belfry
    const bel = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.2, 1.15, 24), mat);
    bel.position.y = y + 0.58; bel.castShadow = bel.receiveShadow = true; this.towerLift.add(bel);
    for (let c = 0; c < 12; c++) {
      const a = (c / 12) * Math.PI * 2;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.1, 7), mat);
      col.position.set(Math.cos(a) * 1.24, y + 0.55, Math.sin(a) * 1.24); col.castShadow = true; this.towerLift.add(col);
    }
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.26, 1.16, 0.08, 24), mat);
    cap.position.y = y + 1.17; cap.castShadow = true; this.towerLift.add(cap);
    // small dome-ish crown (kept low so it never reads as a church spire)
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 1.06, 0.26, 24), mat);
    crown.position.y = y + 1.32; crown.castShadow = true; this.towerLift.add(crown);
  }

  // ---------------------------------------------------------------- cathedral flank
  private buildCathedral() {
    const mat = marble();
    const g = new THREE.Group();
    g.position.set(-11.5, 0, -12);
    const body = new THREE.Mesh(new RoundedBoxGeometry(7, 8.4, 16, 3, 0.12), mat);
    body.position.y = 4.2; body.castShadow = body.receiveShadow = true; g.add(body);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.35, 16.6), mapped(terracottaTex(4), 1));
    roof.position.y = 8.5; roof.castShadow = true; g.add(roof);
    // pilasters along the visible flank
    for (let i = 0; i < 6; i++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.42, 8.0, 0.5), mat);
      p.position.set(3.55, 4.0, -7 + i * 2.8); p.castShadow = true; g.add(p);
    }
    // blind arches
    for (let i = 0; i < 5; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.09, 6, 18, Math.PI), mat);
      ring.position.set(3.6, 4.2, -5.6 + i * 2.8); ring.rotation.y = Math.PI / 2; g.add(ring);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.4, 0.14), mat);
      leg.position.set(3.6, 3.1, -6.45 + i * 2.8); leg.castShadow = true; g.add(leg);
      const leg2 = leg.clone(); leg2.position.z = -4.75 + i * 2.8; g.add(leg2);
    }
    this.root.add(g);
  }

  // ---------------------------------------------------------------- small gate (tourists leave through it)
  private buildGate() {
    const mat = marble();
    const dark = plain(0.16, 0.14, 0.12, 1);
    this.gate.position.set(9.2, 0, -3.4);
    const pier = (x: number) => {
      const p = new THREE.Mesh(new RoundedBoxGeometry(0.9, 3.4, 1.0, 2, 0.05), mat);
      p.position.set(x, 1.7, 0); p.castShadow = p.receiveShadow = true; this.gate.add(p);
    };
    pier(-1.5); pier(1.5);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.42, 8, 24, Math.PI), mat);
    arch.position.y = 3.4; arch.castShadow = true; this.gate.add(arch);
    const lintel = new THREE.Mesh(new RoundedBoxGeometry(4.0, 1.2, 1.0, 2, 0.05), mat);
    lintel.position.y = 5.5; lintel.castShadow = lintel.receiveShadow = true; this.gate.add(lintel);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(1.35, 24), dark);
    hole.position.set(0, 1.5, 0.02); this.gate.add(hole);
    // barrier chain across the opening
    const chain = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.07, 0.07), plain(0.72, 0.7, 0.66, 0.6));
    chain.position.set(0, 1.15, 0.55); this.gate.add(chain);
    this.root.add(this.gate);
  }

  private buildHills() {
    const hillMat = plain(0.38, 0.46, 0.26, 1);
    const far = plain(0.44, 0.5, 0.34, 1);
    const r = rng(7);
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(9 + r() * 7, 16, 10), i % 2 ? hillMat : far);
      m.position.set(-40 + i * 11 + r() * 4, -6 - r() * 3, -46 - r() * 16);
      m.scale.set(1, 0.44, 1);
      this.root.add(m);
    }
    // a few cypress props for the Tuscan read
    const cyp = plain(0.22, 0.3, 0.18, 1);
    for (let i = 0; i < 7; i++) {
      const t = new THREE.Mesh(new THREE.ConeGeometry(0.5, 3.6 + r() * 1.4, 8), cyp);
      t.position.set(-16 + r() * 30, 1.8, -26 - r() * 8); t.castShadow = true;
      this.root.add(t);
    }
  }

  // ---------------------------------------------------------------- story props
  /** concrete ring round the base + 900 t of lead ingots hanging off the high (north) side */
  private buildRing() {
    const [bx, bz] = TOWER_BASE;
    this.ring.position.set(bx, 0, bz);
    // concrete collar round the foot
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(3.45, 3.55, 0.55, 40), plaster(0.72, 0.7, 0.66, 4));
    collar.position.y = 0.27; collar.castShadow = collar.receiveShadow = true; this.ring.add(collar);
    const lead = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.34, 0.35, 0.39), roughness: 0.34, metalness: 0.55 });
    const cable = plain(0.16, 0.16, 0.17, 0.85);
    // three courses of ingots on the camera side of the collar, each block ~1 m
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 9; i++) {
        const a = (-0.42 + (i / 8) * 0.84) * Math.PI + Math.PI / 2;
        const r = 3.5 - row * 0.06;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        const b = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.42, 0.72, 2, 0.05), lead);
        b.position.set(x, 0.72 + row * 0.44, z);
        b.rotation.y = -a + Math.PI / 2;
        b.castShadow = b.receiveShadow = true;
        this.ring.add(b);
      }
    }
    for (let row = 0; row < 2; row++) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.055, 8, 44), plain(0.3, 0.3, 0.33, 0.5));
      hoop.rotation.x = Math.PI / 2; hoop.position.y = 0.95 + row * 1.4;
      this.ring.add(hoop);
    }
    for (let i = 0; i < 6; i++) {
      const a = (-0.4 + (i / 5) * 0.8) * Math.PI + Math.PI / 2;
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.6, 6), cable);
      c.position.set(Math.cos(a) * 3.5, 1.35, Math.sin(a) * 3.5); c.castShadow = true; this.ring.add(c);
    }
    this.ring.visible = false;
    this.root.add(this.ring);
  }

  private buildRig() {
    const steel = plain(0.46, 0.47, 0.5, 0.42);
    const yellow = plain(0.86, 0.63, 0.13, 0.55);
    const rubber = plain(0.1, 0.1, 0.11, 0.9);
    const spoil = plain(0.5, 0.42, 0.33, 1);
    this.rig.position.set(0, 0, 0);
    // tripod
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 2.35, 6), steel);
      leg.position.set(Math.cos(a) * 0.62, 1.1, Math.sin(a) * 0.62);
      leg.rotation.z = -Math.cos(a) * 0.29; leg.rotation.x = Math.sin(a) * 0.29;
      leg.castShadow = true; this.rig.add(leg);
    }
    // mast + motor
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.5, 10), steel);
    mast.position.set(0, 1.55, 0); mast.castShadow = true; this.rig.add(mast);
    const motor = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.42, 0.46, 2, 0.05), yellow);
    motor.position.set(0, 2.62, 0); motor.castShadow = true; this.rig.add(motor);
    const drum = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.07, 6, 14), rubber);
    drum.position.set(0.28, 2.62, 0); drum.rotation.y = Math.PI / 2; this.rig.add(drum);
    // the auger that goes into the ground
    const auger = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.1, 10), plain(0.62, 0.62, 0.64, 0.35));
    auger.position.set(0, 0.55, 0); auger.castShadow = true; this.rig.add(auger);
    for (let i = 0; i < 7; i++) {
      const flight = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 5, 12), plain(0.55, 0.55, 0.57, 0.4));
      flight.position.set(0, 0.12 + i * 0.26, 0); flight.rotation.x = Math.PI / 2 + 0.22;
      this.rig.add(flight);
    }
    // spoil heap (what came out of the hole)
    const heap = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), spoil);
    heap.scale.set(1, 0.42, 1); heap.position.set(0.85, 0.02, 0.35); heap.castShadow = heap.receiveShadow = true;
    this.rig.add(heap);
    this.rig.visible = false;
    this.root.add(this.rig);
  }

  private buildHoles() {
    const dark = plain(0.08, 0.07, 0.06, 1);
    const spoil = plain(0.6, 0.53, 0.42, 1);
    for (let i = 0; i < 41; i++) {
      const x = -4.4 + i * 0.22;
      const z = -2.75 + Math.abs(x) * 0.06;      // slight bow away from the tower
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.09, 10), spoil);
      rim.position.set(x, 0.045, z); rim.receiveShadow = true; this.holes.add(rim);
      const h = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 10), dark);
      h.position.set(x, 0.06, z); this.holes.add(h);
    }
    this.holes.visible = false;
    this.root.add(this.holes);
  }

  private buildRuler() {
    const white = plain(0.95, 0.94, 0.9, 0.7);
    const black = plain(0.12, 0.12, 0.12, 0.8);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.34, 2.6, 0.06), white);
    body.position.y = 1.3; body.castShadow = true; this.ruler.add(body);
    for (let i = 0; i < 13; i++) {
      const t = new THREE.Mesh(new THREE.BoxGeometry(i % 5 === 0 ? 0.19 : 0.12, 0.035, 0.07), black);
      t.position.set(-0.06 + (i % 5 === 0 ? 0 : 0.02), 0.18 + i * 0.19, 0.02);
      this.ruler.add(t);
    }
    this.ruler.visible = false;
    this.root.add(this.ruler);
  }

  /** the other tower: Pavia, ~10 m to the left, falls on its own (shot 3) */
  private buildPavia() {
    const mat = plaster(0.76, 0.62, 0.5, 2);
    const b = new THREE.Mesh(new RoundedBoxGeometry(2.2, 9.0, 2.2, 3, 0.08), mat);
    b.position.y = 4.5; b.castShadow = b.receiveShadow = true; this.pavia.add(b);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.3, 2.6), mat);
    cap.position.y = 9.1; cap.castShadow = true; this.pavia.add(cap);
    const win = plain(0.2, 0.16, 0.13, 1);
    for (let r = 0; r < 6; r++) {
      for (let c = -1; c <= 1; c++) {
        const w = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.8, 0.06), win);
        w.position.set(c * 0.62, 1.5 + r * 1.25, 1.11);
        this.pavia.add(w);
        const w2 = w.clone(); w2.position.z = -1.11; this.pavia.add(w2);
      }
    }
    const band = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.12, 2.34), plain(0.62, 0.5, 0.42, 1));
    band.position.y = 8.9; this.pavia.add(band);
    this.pavia.position.set(-13.5, 0, 2.6);
    this.pavia.visible = false;
    this.root.add(this.pavia);
  }

  /** per-shot light: "noon" warm and high, "grey" flat and cool, "golden" low and warm */
  update(frame: number, cam: THREE.Camera, light: "noon" | "grey" | "golden" | "dust" = "noon") {
    if (light === "dust") {
      this.sun.position.set(-19, 13, 4); this.sun.target.position.set(-1, 0, -7);
      this.sun.color.setRGB(1.0, 0.79, 0.58); this.sun.intensity = 3.0; this.fill.intensity = 0.5;
      this.sun.shadow.radius = 5;
    } else if (light === "grey") {
      this.sun.position.set(-16, 16, 8); this.sun.target.position.set(-1, 0, -8);
      this.sun.color.setRGB(0.86, 0.9, 1.0); this.sun.intensity = 2.1; this.fill.intensity = 0.35;
    } else if (light === "golden") {
      this.sun.position.set(-18, 8.5, 6); this.sun.target.position.set(0, 1, -6);
      this.sun.color.setRGB(1.0, 0.76, 0.5); this.sun.intensity = 4.0; this.fill.intensity = 1.2;
    } else {
      this.sun.position.set(-15, 19, -13); this.sun.target.position.set(0, 0, -6);
      this.sun.color.setRGB(1.0, 0.88, 0.72); this.sun.intensity = 2.6; this.fill.intensity = 0.8;
    }
    this.skyMesh.position.copy(cam.position);
    void frame;
  }
}
