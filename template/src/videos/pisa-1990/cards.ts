// Paper insert cards: the cross-sections and the wait, drawn as 2D cutouts (white paper margin + grey cut edge) and
// pinned to a wooden A-frame that stands in the campo. Square sheet, no text anywhere.
import * as THREE from "three";

export type CardKind = "sinking" | "critical" | "extract" | "calendar" | "rulerLine";

const W = 1200, H = 1200;

const paperPath = (g: CanvasRenderingContext2D, draw: () => void, margin = 26) => {
  const stroke = (col: string, lw: number) => { g.strokeStyle = col; g.lineWidth = lw; g.lineJoin = "round"; draw(); g.stroke(); };
  stroke("#8e8272", margin + 7);
  stroke("#fffaf0", margin);
  draw();
  g.fillStyle = "#efe4cf"; g.fill();
};

const strata = (g: CanvasRenderingContext2D, x0: number, x1: number, y: number, h: number) => {
  const bands: [string, number][] = [["#6b5442", 0.42], ["#8a6d54", 0.34], ["#a98a6b", 0.24]];
  let yy = y;
  for (const [c, k] of bands) {
    const bh = h * k;
    g.fillStyle = c;
    g.fillRect(x0, yy, x1 - x0, bh);
    yy += bh;
  }
  g.strokeStyle = "rgba(40,32,26,0.35)"; g.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    const zz = y + 14 + i * (h / 5.4);
    g.beginPath(); g.moveTo(x0 + 8, zz); g.lineTo(x1 - 8, zz + (i % 2 ? 7 : -6)); g.stroke();
  }
};

const towerProfile = (g: CanvasRenderingContext2D, cx: number, gy: number, h: number, wBase: number, wTop: number, lean: number) => {
  const xb = cx, xt = cx + Math.tan(lean) * h;
  g.beginPath();
  g.moveTo(xb - wBase / 2, gy);
  g.lineTo(xt - wTop / 2, gy - h);
  g.lineTo(xt + wTop / 2, gy - h);
  g.lineTo(xb + wBase / 2, gy);
  g.closePath();
  g.fillStyle = "#f2e9d6"; g.fill();
  g.strokeStyle = "#2b2622"; g.lineWidth = 6; g.stroke();
  g.strokeStyle = "rgba(43,38,34,0.5)"; g.lineWidth = 3;
  for (let i = 1; i < 8; i++) {
    const t = i / 8, y = gy - h * t;
    const x = xb + (xt - xb) * t, w = wBase + (wTop - wBase) * t;
    g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x + w / 2, y); g.stroke();
    for (let c = -3; c <= 3; c++) {
      g.beginPath(); g.moveTo(x + (c * w) / 7.4, y); g.lineTo(x + (c * w) / 7.4, y + h / 9.6); g.stroke();
    }
  }
  return { xb, xt };
};

const arrow = (g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, col: string, lw = 8) => {
  g.strokeStyle = col; g.fillStyle = col; g.lineWidth = lw; g.lineCap = "round";
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  const a = Math.atan2(y1 - y0, x1 - x0), s = 26;
  g.beginPath(); g.moveTo(x1, y1);
  g.lineTo(x1 - Math.cos(a - 0.42) * s, y1 - Math.sin(a - 0.42) * s);
  g.lineTo(x1 - Math.cos(a + 0.42) * s, y1 - Math.sin(a + 0.42) * s);
  g.closePath(); g.fill();
};

export const makeCard = (kind: CardKind): THREE.Mesh => {
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const g = cv.getContext("2d")!;
  g.clearRect(0, 0, W, H);
  const cx = 600, gy = 1000, h = 900;
  const red = "#b8342c", blue = "#2f5f8f", ink = "#2b2622";

  if (kind === "sinking") {
    paperPath(g, () => {
      strata(g, 80, 1120, gy, 120);
      towerProfile(g, cx, gy, h, 370, 240, 0.085);
      arrow(g, cx + 250, gy + 30, cx + 300, gy + 140, ink);
    });
    g.fillStyle = "#6b5442";
    g.beginPath(); g.ellipse(cx + 190, gy + 6, 86, 26, 0.2, 0, Math.PI * 2); g.fill();
  } else if (kind === "critical") {
    paperPath(g, () => {
      strata(g, 80, 1120, gy, 90);
      towerProfile(g, cx, gy, h, 380, 250, 0.115);
      g.setLineDash([18, 14]); g.strokeStyle = red; g.lineWidth = 7;
      g.beginPath(); g.moveTo(cx - 40, gy + 10); g.lineTo(cx + 500, gy - h - 30); g.stroke();
      g.setLineDash([]);
      g.fillStyle = red; g.beginPath(); g.arc(cx + 500, gy - h - 30, 14, 0, Math.PI * 2); g.fill();
    });
  } else if (kind === "extract") {
    paperPath(g, () => {
      strata(g, 80, 1120, gy, 150);
      const p = towerProfile(g, cx, gy, h, 370, 240, 0.105);
      g.fillStyle = "#3c3128";
      g.beginPath(); g.ellipse(p.xb - 250, gy + 46, 92, 40, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "#3c3128"; g.lineWidth = 7;
      g.beginPath(); g.moveTo(p.xb - 250, gy + 6); g.lineTo(p.xb - 250, gy - 120); g.stroke();
      g.setLineDash([14, 12]); g.strokeStyle = blue; g.lineWidth = 7;
      g.beginPath(); g.arc(p.xb, gy, h * 0.82, -Math.PI / 2 - 0.2, -Math.PI / 2 + 0.02); g.stroke();
      g.setLineDash([]);
      arrow(g, p.xb - 20, gy - h * 0.86, p.xb - 210, gy - h * 0.86 + 40, blue, 10);
    });
  } else if (kind === "calendar") {
    paperPath(g, () => {
      // six blank pages peeling off, one per week
      for (let i = 5; i >= 0; i--) {
        const x = 210 + i * 150, y = 200 + i * 60;
        g.save(); g.translate(x, y); g.rotate(-0.1 - i * 0.045);
        g.fillStyle = "#fdf6e6"; g.strokeStyle = ink; g.lineWidth = 5;
        g.beginPath(); g.rect(0, 0, 300, 380); g.fill(); g.stroke();
        for (let r = 0; r < 5; r++) {
          g.strokeStyle = "rgba(43,38,34,0.32)"; g.beginPath(); g.moveTo(30, 80 + r * 60); g.lineTo(270, 80 + r * 60); g.stroke();
        }
        g.restore();
      }
    }, 30);
  } else {
    paperPath(g, () => {
      g.fillStyle = "#f7f1e2"; g.strokeStyle = ink; g.lineWidth = 6;
      g.beginPath(); g.rect(430, 120, 340, 960); g.fill(); g.stroke();
      for (let i = 0; i < 16; i++) {
        const y = 180 + i * 56;
        g.beginPath(); g.moveTo(430, y); g.lineTo(430 + (i % 5 === 0 ? 150 : 90), y); g.stroke();
      }
      arrow(g, 480, 1020, 480, 800, red, 9);
    }, 30);
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, toneMapped: true });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  mesh.castShadow = true;
  mesh.visible = false;
  return mesh;
};

export const makeCards = (): Record<CardKind, THREE.Mesh> => ({
  sinking: makeCard("sinking"),
  critical: makeCard("critical"),
  extract: makeCard("extract"),
  calendar: makeCard("calendar"),
  rulerLine: makeCard("rulerLine"),
});
