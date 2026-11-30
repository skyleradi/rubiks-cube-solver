// A two-phase Rubik's cube solver that answers from 24 orientations and keeps the shortest.
//
// The kit's house baseline runs one two-phase search from the cube as handed to it and stops at
// its first solution of at most 22 moves: about 20 or 21 half turns. This entry changes two
// things, and the score comes from the length, since an instance pays
// 200 + 800 x min(1, par / moves)^2, where par is the scramble's length less two, so every move
// saved is worth more than the one before it.
//
//   1. It does not stop at the first solution. Each cube gets a node budget and the search keeps
//      going for shorter answers until that budget is spent, so a cube with a 19-move solution is
//      answered in 19 moves rather than in the 22 its first solution happened to be.
//   2. It holds the cube 24 ways. Turning the whole cube in your hands does not change how hard
//      it is, but it does change which phase-1 branches the search meets first and where the
//      phase boundary falls, so the same budget spent from 24 orientations buys a different
//      answer. Measured on the practice set the spread across orientations is 3 to 4 moves, and
//      the best orientation is usually not the one the cube arrived in: solving from all 24 and
//      keeping the shortest takes the practice set from 666,433 to 684,838.
//
// Nothing depends on the clock. Every view gets the same node budget, so two runs on the same
// set write the same bytes; a run cut off by the clock would answer differently from one that
// was not, and an entry whose two runs differ is unranked.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { buildViews, viewString, unmapMoves } from './views.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/**
 * Nodes one view may spend on one cube. 24 views at this budget is about 2.4 s per cube and
 * 24 s for a set of ten, against the 60 s wall. Swept on one core over the practice set: 1M
 * scores 661,659, 1.5M scores 670,704, and 2M to 3M both score 684,838, so the plateau starts
 * at 2M and every node past it is spent for nothing. 2M therefore keeps the whole score and
 * spends 24 s rather than 35 s, which matters because the grader's CPU may be slower than this
 * one and a run past the wall scores nothing at all.
 */
const NODES_PER_VIEW = 2000000;

/** The longest answer the search will accept, the scramble's own upper bound. */
const MAX_LENGTH = 22;

initTables();
const VIEWS = buildViews();

/**
 * The shortest solution of `cube` found across all 24 orientations. `best` is a move list on the
 * view that produced it, so it is unmapped through that same view to come back to the cube's own
 * frame.
 */
function solveBest(facelets) {
  let best = null;
  let bestView = null;
  for (const view of VIEWS) {
    const seen = Cube.fromFacelets(viewString(facelets, view));
    const { moves } = solve(seen, { maxLength: MAX_LENGTH, nodes: NODES_PER_VIEW });
    if (moves !== null && (best === null || moves.length < best.length)) {
      best = moves;
      bestView = view;
    }
  }
  return best === null ? null : unmapMoves(best, bestView);
}

for (const id of readdirSync(I).sort()) {
  const text = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  if (Cube.fromFacelets(text) === null) throw new Error(`${id}/cube.txt names no cube`);
  const moves = solveBest(text);
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (moves ?? []).map(moveName).join(' ') + '\n');
}
