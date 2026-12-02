#!/usr/bin/env node
// Scaffold a Remotion + three.js vertical 3D short project from cartoon-3d-short templates.
// Usage:
//   node <skill>/scripts/init_project.mjs <target-dir> [--template rail|bridge|palace|court|diorama] [--slug short] [--comp Short] [--dry]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SKILL_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TEMPLATES = path.join(SKILL_DIR, "templates");
const CAPTIONS_SCRIPTS = path.resolve(SKILL_DIR, "..", "captions", "scripts");

const argv = process.argv.slice(2);
const opt = (flag, def) => {
  const i = argv.indexOf(flag);
  return i >= 0 && i + 1 < argv.length ? argv[i + 1] : def;
};
const dry = argv.includes("--dry");
const targetArg = argv.find((a, i) => !a.startsWith("--") && (i === 0 || !["--template", "--slug", "--comp"].includes(argv[i - 1])));

if (!targetArg || argv.includes("--help") || argv.includes("-h")) {
  console.log("usage: node init_project.mjs <target-dir> [--template diorama|court|rail|bridge|palace] [--slug short] [--comp Short] [--dry]");
  process.exit(targetArg ? 0 : 2);
}

const template = opt("--template", "diorama");
const validTemplates = ["rail", "bridge", "palace", "court", "diorama"];
if (!validTemplates.includes(template)) {
  console.error(`Unknown template "${template}". Choose one of: ${validTemplates.join(", ")}`);
  process.exit(2);
}

const slug = opt("--slug", "short").replace(/[^a-zA-Z0-9_-]/g, "");
const compId = opt("--comp", "Short").replace(/[^a-zA-Z0-9_-]/g, "");
const target = path.resolve(targetArg);
const tplDir = path.join(TEMPLATES, template);

const rootTsx = (() => {
  if (template === "court" || template === "diorama") {
    return [
      'import React from "react";',
      'import { Composition } from "remotion";',
      `import { CourtTest, COURT_FRAMES } from "./videos/${slug}/Court";`,
      "",
      "export const Root: React.FC = () => (",
      "  <>",
      `    <Composition id="${compId}" component={CourtTest} durationInFrames={COURT_FRAMES} fps={30} width={1080} height={1920} />`,
      "  </>",
      ");",
      "",
    ].join("\n");
  }
  return [
    'import React from "react";',
    'import { Composition } from "remotion";',
    `import { BridgeShort } from "./videos/${slug}/Bridge";`,
    `import { TOTAL } from "./videos/${slug}/story";`,
    "",
    "export const Root: React.FC = () => (",
    "  <>",
    `    <Composition id="${compId}" component={BridgeShort} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />`,
    "  </>",
    ");",
    "",
  ].join("\n");
})();

console.log(`target  : ${target}`);
console.log(`template: ${template}`);
console.log(`video   : src/videos/${slug}/ (Composition id: ${compId})`);

if (dry) {
  console.log("(--dry) Would scaffold starter package.json, tsconfig.json, remotion.config.ts, src/index.ts, src/Root.tsx, src/videos/" + slug + "/, scripts/, audio/, public/, stories/" + slug + "/");
  process.exit(0);
}

fs.mkdirSync(target, { recursive: true });
fs.cpSync(path.join(TEMPLATES, "starter"), target, { recursive: true });
fs.copyFileSync(path.join(TEMPLATES, "tsconfig.json"), path.join(target, "tsconfig.json"));
fs.writeFileSync(path.join(target, "src", "Root.tsx"), rootTsx, "utf8");

const videoDir = path.join(target, "src", "videos", slug);
fs.mkdirSync(videoDir, { recursive: true });
fs.cpSync(tplDir, videoDir, { recursive: true });

const copyFilter = (src) => !src.includes("__pycache__") && !src.endsWith(".pyc");

const scriptsDst = path.join(target, "scripts");
fs.mkdirSync(scriptsDst, { recursive: true });
fs.cpSync(path.join(TEMPLATES, "scripts"), scriptsDst, { recursive: true, filter: copyFilter });
if (fs.existsSync(CAPTIONS_SCRIPTS)) {
  for (const entry of fs.readdirSync(CAPTIONS_SCRIPTS, { withFileTypes: true })) {
    if (entry.isFile() && !entry.name.endsWith(".pyc")) {
      fs.copyFileSync(path.join(CAPTIONS_SCRIPTS, entry.name), path.join(scriptsDst, entry.name));
    }
  }
}

const audioDst = path.join(target, "audio");
fs.mkdirSync(audioDst, { recursive: true });
fs.cpSync(path.join(TEMPLATES, "audio"), audioDst, { recursive: true, filter: copyFilter });

fs.mkdirSync(path.join(target, "public"), { recursive: true });
fs.mkdirSync(path.join(target, "stories", slug, "voice"), { recursive: true });
fs.mkdirSync(path.join(target, "out", slug), { recursive: true });

console.log("Done. Next steps:");
console.log(`  cd "${target}"`);
console.log("  npm install");
console.log("  npm ls postprocessing three @react-three/postprocessing");
console.log(`  COMP=${compId} node scripts/frame_check.mjs 6`);
