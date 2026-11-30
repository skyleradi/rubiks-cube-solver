# Rubik's Cube solver: two-phase, searching from 24 orientations

A solver for make.fun's "Build the best Rubik's Cube solver, 29 November 2026" bounty.

## What it does

Given a scrambled 3x3x3 cube as a 54-letter facelet string, it writes a move string that
solves it, in the half-turn metric, as short as its search budget allows.

## How it works

The search is Herbert Kociemba's two-phase algorithm: phase 1 walks the cube into the
subgroup `<U, D, R2, F2, L2, B2>`, phase 2 finishes inside it. The kit's house baseline
stops at its first solution of at most 22 moves. This entry changes two things:

1. **It keeps searching.** Each cube gets a node budget and the search continues for
   shorter answers until the budget is spent, so a cube with a 19-move solution is
   answered in 19 moves instead of whatever length its first solution happened to be.
2. **It holds the cube 24 ways.** Turning the whole cube in your hands does not change how
   hard it is, but it changes which phase-1 branches the search meets first and where the
   phase boundary falls. So the same budget spent from 24 orientations buys a different
   answer: on the practice set the spread across orientations is 3 to 4 moves, and the best
   orientation is usually not the one the cube arrived in. Solving from all 24 and keeping
   the shortest took the practice set from 666,433 to 684,838.

`views.mjs` builds the 24 orientations from scratch rather than tabulating them: each
rotation is a signed permutation matrix of determinant +1, each facelet sits at an integer
point with an outward normal, and a rotation maps point to point. `views.test.mjs` asserts
that the set is closed under composition (576 of 576 products land back in the set), that
every one of the 24 permutations leaves the solved cube's facelet string unchanged, and that
`inverseCube` is an involution. A solution found in a view is put back in the cube's own
frame by `unmapMoves`, and the test checks that an unmapped answer really solves the original.

## Budget

Nothing reads the clock: every view gets the same node budget, so two runs on the same set
write the same bytes. An entry whose two runs differ is unranked, and a budget cut by the
clock would answer differently from one that was not.

The budget per view is 2,000,000 nodes, about 2.4 s per cube and 24-27 s for a set of ten
against the 60 s wall. Swept on one core over the practice set, the score plateaus at that
budget: 1M scores 661,659, 1.5M scores 670,704, and 2M and 3M both score 684,838. The
ceiling is kept well under the wall on purpose, since the grader's CPU may be slower than
the one this was measured on and a run past the wall scores nothing at all.

## Why shorter is better

An instance pays `200 + 800 x min(1, par / moves)^2`, where `par` is the scramble's length
less two. Every move saved is worth more than the one before it, so the whole entry is
aimed at the move count rather than at merely solving.

## Layout

- `main.ts` — reads each `/input/<id>/cube.txt`, writes `/output/<id>/solution.txt`
- `twophase.mjs` — the two-phase search, from cubejs 1.3.2 (MIT)
- `cube.mjs` — the cubie model and move tables (MIT)
- `views.mjs` — the 24 orientations and `inverseCube`, built from geometry
- `views.test.mjs` — assertions for both (`node views.test.mjs`)
- `LICENSE`, `NOTICE` — MIT, with the upstream copyright lines

Cubie model and phase tables derive from cubejs 1.3.2 (MIT,
https://github.com/ldez/cubejs) by Petri Lehtinen and Ludovic Fernandez; the two-phase
algorithm is Herbert Kociemba's. See `NOTICE`.
