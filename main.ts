// Hands in THE MENDED EIGHT: copies game/ and screenshots/ to the output folder, then writes
// dossier.json with make.fun's own library. Outside the grader:
//   MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repository = import.meta.dirname;
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The limits the bounty's rules state for this competition.
const bountyLimits: DossierCaps = {
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

mkdirSync(output, { recursive: true });
for (const folder of ['game', 'screenshots']) {
  cpSync(join(repository, folder), join(output, folder), {
    recursive: true,
    filter: (path) => !path.endsWith('.gitkeep'),
  });
}

try {
  writeFileSync(join(output, 'dossier.json'), buildDossier(output, bountyLimits));
} catch (problem) {
  if (!(problem instanceof DossierError)) throw problem;
  console.error(`No dossier written: ${problem.message}`);
  process.exitCode = 1;
}
