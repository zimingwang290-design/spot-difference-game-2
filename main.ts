// Snowglobe Market — hand-in program (Node 22, standard library only).
//
// The game is the static site under game/: plain HTML/CSS/JS, drawn
// procedurally on canvas, playable offline in desktop Chrome with no
// build step and no network requests. This entrypoint is the courier —
// it copies game/ and screenshots/ into /output (or MAKEFUN_OUTPUT_DIR
// outside the grader) and writes dossier.json with the vendored make.fun
// library, the summary the judge reads.
//
// Local check:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const ENTRY_NAME = "Snowglobe Market — Spot the Difference";
const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}

// Caps for the dossier builder: the standard text budget, at most four
// screenshots of 256 KiB each, and game/ kept well inside the output
// folder's shared entry and size limits.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// The gate wants 3–4 screenshots; warn loudly here rather than at
// submission time if the folder is ever emptied by accident.
const shotCount = readdirSync(join(out, "screenshots"))
  .filter((name) => /\.(png|jpe?g)$/i.test(name)).length;
if (shotCount < 3 || shotCount > 4) {
  console.error(`${ENTRY_NAME}: WARNING — screenshots/ holds ${shotCount} images, the gate wants 3 or 4`);
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, "dossier.json"), dossier);
  console.log(`${ENTRY_NAME}: game + ${shotCount} screenshots copied, dossier.json (${dossier.length} chars) written to ${out}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`${ENTRY_NAME}: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
