// Duskwater: Last Cast — entry packager.
// Copies game/ and screenshots/ next to this file into the output
// directory, then writes dossier.json built by the vendored helper.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// Resolve paths from this file, never from the process working
// directory: the grader runs with cwd=/ and a read-only repo mount.
const repoDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoDir, 'game'), join(outputDir, 'game'), { recursive: true });
cpSync(join(repoDir, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outputDir, {
  text_max_bytes: 1024 * 1024,
  screenshots: { max: 8, max_bytes: 256 * 1024 },
  game_max_files: 64,
  game_max_bytes: 4 * 1024 * 1024,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);
