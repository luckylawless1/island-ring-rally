// Island Ring Rally — the hand-in program (Node 22, standard library only).
//
// The game is plain static files under game/ (game/index.html and its ES
// modules, no library, no network request) and 3 or 4 screenshots under
// screenshots/. This program hands them in: it empties the output directory
// (never the directory itself), copies game/ and screenshots/ into it, and
// writes dossier.json with the vendored make.fun library.
//
// Run it outside the grader with MAKEFUN_OUTPUT_DIR standing in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Run it twice and the two outputs are byte for byte the same.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, from the gate: game/ at most 993 entries and 48 MiB,
// index.html at most 1 MiB, screenshots at most 4 files of 256 KiB each,
// the whole of /output under 1,000 entries and 64 MiB. Refuse early rather
// than hand in an entry the gate would refuse.
const GAME_MAX_FILES = 993;
const GAME_MAX_BYTES = 48 * 1024 * 1024;
const SHOT_MAX = 4;
const SHOT_MAX_BYTES = 256 * 1024;

function countGameEntries(dir) {
  let files = 0;
  let bytes = 0;
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const info = statSync(path);
    if (info.isDirectory()) {
      const sub = countGameEntries(path);
      files += sub.files;
      bytes += sub.bytes;
    } else if (info.isFile()) {
      files += 1;
      bytes += info.size;
    }
  }
  return { files, bytes };
}

function checkShots(dir) {
  if (!existsSync(dir)) throw new Error('screenshots/ is missing: the game needs 3 or 4 screenshots');
  const names = readdirSync(dir).filter((name) => !name.startsWith('.')).sort();
  if (names.length < 3 || names.length > SHOT_MAX) {
    throw new Error(`screenshots/ holds ${names.length} images, the gate needs 3 or 4`);
  }
  for (const name of names) {
    const size = statSync(join(dir, name)).size;
    if (size > SHOT_MAX_BYTES) throw new Error(`screenshots/${name} is ${size} bytes, over the 256 KiB cap`);
  }
  return names;
}

const gameStats = countGameEntries(join(here, 'game'));
if (gameStats.files > GAME_MAX_FILES) {
  throw new Error(`game/ holds ${gameStats.files} files, over the 993 cap`);
}
if (gameStats.bytes > GAME_MAX_BYTES) {
  throw new Error(`game/ is ${gameStats.bytes} bytes, over the 48 MiB cap`);
}
const shotNames = checkShots(join(here, 'screenshots'));

// Empty the output directory's contents, never the directory itself:
// the grader mounts /output and this program must not remove its root.
mkdirSync(out, { recursive: true });
for (const name of readdirSync(out)) {
  rmSync(join(out, name), { recursive: true, force: true });
}

cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: SHOT_MAX, max_bytes: SHOT_MAX_BYTES },
    game_max_files: GAME_MAX_FILES,
    game_max_bytes: GAME_MAX_BYTES,
    game_path_max_bytes: 1000,
  }),
);

console.log(
  `Island Ring Rally handed in: ${gameStats.files} game files, ${shotNames.length} screenshots (${shotNames.join(', ')}), dossier written to ${out}/dossier.json`,
);
