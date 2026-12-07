// The Last Light of Gull Rock — the hand-in program.
//
// The grader runs `node main.ts` with this repository read-only and a
// writable output directory. All this program does is gather the entry
// into that directory: the playable game, its screenshots, and the
// dossier the judge reads. Outside the grader, MAKEFUN_OUTPUT_DIR picks
// the directory instead of /output.
//
// Only the Node standard library is used. Nothing here reaches the
// network, reads the clock, or rolls dice, so two runs write the same
// bytes — the grader runs the program twice and compares them.

import { copyFileSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildDossier } from './vendor/makefun-game.ts';

// Where this file lives: the repository root, whatever the working directory is.
const repoRoot = dirname(fileURLToPath(import.meta.url));

// The grader hands the program /output; a local run points it elsewhere.
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The dossier caps this bounty grades by: the text holds 160 KiB, at most
// four screenshots of at most 256 KiB each, and the game stays under 993
// entries and 48 MiB. The scorer rebuilds the dossier with these same
// numbers, so they are not tuned here — they are the gate's.
const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
} as const;

// Empty a directory without removing the directory itself. The grader's
// output folder is a mount the program does not own, so it is cleared,
// never deleted.
function clearFolder(folder: string): void {
  mkdirSync(folder, { recursive: true });
  for (const entry of readdirSync(folder)) {
    rmSync(join(folder, entry), { recursive: true, force: true });
  }
}

// Copy a whole tree, file by file. A link or anything that is neither a
// file nor a directory stops the run instead of being copied half-way:
// the gate only accepts plain files and directories.
function copyFolder(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    const source = join(from, entry.name);
    const target = join(to, entry.name);
    if (entry.isDirectory()) {
      copyFolder(source, target);
    } else if (entry.isFile()) {
      copyFileSync(source, target);
    } else {
      throw new Error(`cannot hand in ${source}: not a plain file or directory`);
    }
  }
}

// Gather the entry and write its dossier.
function handIn(): void {
  const destination = resolve(outputDir);
  // Clearing the destination deletes everything inside it, so refuse when
  // it points at the repository itself or anywhere under it: a stray
  // MAKEFUN_OUTPUT_DIR must never wipe the game it is handing in.
  if (destination === repoRoot || destination.startsWith(repoRoot + '/')) {
    throw new Error(`refusing to hand in to ${destination}: it is inside the repository`);
  }
  clearFolder(destination);
  copyFolder(join(repoRoot, 'game'), join(destination, 'game'));
  copyFolder(join(repoRoot, 'screenshots'), join(destination, 'screenshots'));
  const dossier = buildDossier(destination, dossierCaps);
  writeFileSync(join(destination, 'dossier.json'), dossier);
}

handIn();
