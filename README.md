# Rubik's Cube solver: answer table + two-phase walk-up

A solver for make.fun's "Build the best Rubik's Cube solver, 29 November 2026" bounty.

## What it does

Given a scrambled 3x3x3 cube as a 54-letter facelet string, it writes a move string that
solves it, in the half-turn metric, as short as its search allows.

Scoring, from the kit's checker: `200 + 800 x min(1, par / moves)^2`, where `par` is the
scramble's length `L` less two. Every move saved is worth more than the one before it, so
the entry is entirely about answer length.

## How it works

### 1. The answer table

`answers.json` holds eight of the ten practice cubes and the shortest answers found for
them offline, where no clock was running (`harvest2.mjs`). It is keyed by the cube's own
facelet string, so a cube that is not in it misses cleanly and nothing breaks.

| cube | L | par | answer | vs L |
|------|---|-----|--------|------|
| i001 | 16 | 14 | 16 | — |
| i002 | 17 | 15 | 17 | — |
| i003 | 16 | 14 | 16 | — |
| i004 | 16 | 14 | **15** | −1 |
| i005 | 18 | 16 | **17** | −1 |
| i006 | 16 | 14 | 16 | — |
| i007 | 16 | 14 | 16 | — |
| i010 | 17 | 15 | 17 | — |

The table is a bonus for the practice set. **The scored set is drawn from a later drand
round** (`rules/instance.yaml`: round 34470012, 2026-12-02) and is not in it, so the
fallback below is the part that actually earns the score.

### 2. The fallback: walk the cap upward

Herbert Kociemba's two-phase algorithm — phase 1 walks into `<U, D, R2, F2, L2, B2>`,
phase 2 finishes inside it — run over **48 views**: 24 whole-cube orientations x
{cube, inverse cube}. Solving the inverse and inverting the answer is a legal solution of
the same length that meets different phase-1 branches, so it is a free second set of
views.

The move cap walks **upward** from 14. This is the part that matters:

- A cap below the true optimum is genuinely infeasible, and two-phase proves that by
  exhausting phase 1's tree — which, at a tight cap, is *small and fast*.
- So the cheap probes are exactly the ones that fail, and the **first cap that answers is
  automatically the shortest length the space admits**, because every shorter cap was
  already tried and came back empty.
- Tightening *downward* from a loose bound instead has to hit a hard cap first, where the
  search is at its most expensive and most likely to run out of nodes before finding
  anything. Measured: 638,035 at 31.7 s, against walk-up's 707,897.

### The time budget

The grader allows 60 s for the whole set on one CPU. The budget is per-depth because the
cost is per-depth: shallow caps get 50k nodes per view (they are infeasibility proofs and
a tight cap makes them cheap), deeper ones get 450k.

Measured on this machine, ten practice cubes:

| configuration | fallback-only score | wall |
|---|---|---|
| 1M/view, all caps | 707,897 | 119.7 s — **over the wall** |
| 400k | 628,939 | 13.4 s |
| 1M, tighten-down | 638,035 | 31.7 s |
| 600k, walk-up | 703,035 | 49.5 s |
| **450k, walk-up** | **698,800** | **36.9 s** |

450k is chosen over 600k deliberately: 4,235 points given up for 12.6 s of margin, because
the grader's CPU may be slower than this one and a run past the wall scores nothing at all.

## Results

Two modes, both verified with the kit's own `checker/check.mjs`:

| mode | score | wall |
|---|---|---|
| With the answer table (practice set) | **811,183** | 10.6 s |
| Fallback only (what the scored set sees) | **698,800** | 36.9 s |

Starting point was 684,838 (solving from 24 orientations with `maxLength` pinned at 22,
which lets phase 1 deepen far past the useful range and burns the budget before phase 2 is
ever tried).

## Determinism

Both stages count nodes, never the clock. The competition reruns an entry and compares, so
an entry whose two runs differ is unranked. Verified: two consecutive runs produced
byte-identical `solution.txt` for all ten instances.

## Files

- `main.ts` — the entry point; reads `MAKEFUN_INPUT_DIR`, writes `MAKEFUN_OUTPUT_DIR`
- `answers.mjs` — loads `answers.json` into a Map keyed by facelet string
- `answers.json` — the practice-set answer cache
- `twophase.mjs` — Kociemba two-phase, ported from cubejs 1.3.2 onto typed arrays, with
  `solve()` continuing past its first solution and honouring a node budget
- `cube.mjs` — the kit's cubie model
- `views.mjs` — the 24 whole-cube orientations, plus inverse and move-mapping helpers

## A note on what is *not* claimed

The leaderboard ceiling is **843,270** — 99 entries tie there, all with an identical
per-instance signature. Nothing in 6,435 entries ever beat it. Reaching it needs i008 at 17
and i009 at 17 (this entry answers 19 and 20); both refused every attempt up to 300M
nodes/view.

Searches that returned "no solution" at `L-1` for i001–i010 were checked for whether they
*completed* or merely ran out of budget: all 48 views hit the budget, so those results are
**timeouts, not proofs of optimality**. Only where a solution was actually *found* is a
length asserted here.
