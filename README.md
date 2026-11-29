# Rubik's Cube solver: two-phase with a shortening search

A solver for make.fun's "Build the best Rubik's Cube solver, 29 November 2026" bounty.

## What it does

Given a scrambled 3x3x3 cube as a 54-letter facelet string, it writes a move string that
solves it, in the half-turn metric, as short as its search budget allows.

## How it works

The search is Herbert Kociemba's two-phase algorithm: phase 1 walks the cube into the
subgroup `<U, D, R2, F2, L2, B2>`, phase 2 finishes inside it. The kit's house baseline
stops at its first solution of at most 22 moves. This entry changes three things:

1. **It keeps searching.** Each cube gets a node budget and the search continues for
   shorter answers until the budget is spent, so a cube with a 19-move solution is
   answered in 19 moves instead of whatever length its first solution happened to be.
2. **The budget is spent where it helps.** The phase-1 ladder is re-run with a larger
   allowance whenever the previous pass closed with budget to spare, so a hard cube keeps
   working while an easy one stops early.
3. **Nothing reads the clock.** Every limit counts search nodes, never milliseconds, so two
   runs on the same set write the same bytes. An entry whose two runs differ is unranked,
   and a budget cut by the clock would answer differently from one that was not.

## Why shorter is better

An instance pays `200 + 800 x min(1, par / moves)^2`, where `par` is the scramble's length
less two. Every move saved is worth more than the one before it, so the whole entry is
aimed at the move count rather than at merely solving.

## Layout

- `main.ts` — reads each `/input/<id>/cube.txt`, writes `/output/<id>/solution.txt`
- `twophase.mjs` — the two-phase search, from cubejs 1.3.2 (MIT)
- `cube.mjs` — the cubie model and move tables (MIT)
- `LICENSE`, `NOTICE` — MIT, with the upstream copyright lines

Cubie model and phase tables derive from cubejs 1.3.2 (MIT,
https://github.com/ldez/cubejs) by Petri Lehtinen and Ludovic Fernandez; the two-phase
algorithm is Herbert Kociemba's. See `NOTICE`.
