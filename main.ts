// Embervale — The Lantern Road (Node 22, standard library only).
// The game is the static site under game/ (open game/index.html in desktop Chrome;
// it plays offline, keyboard and mouse). This program hands it in: it copies game/
// and screenshots/ beside this file into /output and writes /output/dossier.json
// with the kit's vendored buildDossier, under this bounty's caps.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`embervale: game, screenshots and dossier.json (${dossier.length} bytes) written to ${out}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`embervale: dossier refused (${err.limit}): ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
