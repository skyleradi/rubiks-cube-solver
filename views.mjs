// The 24 orientations of the cube as facelet permutations, plus the inverse cube.
//
// Why this is here: a two-phase search answers a cube in about 18 to 20 moves, but the
// search's own length depends on which way the cube is held. Turning the whole cube in
// your hands does not change how hard it is, yet it changes which phase-1 branches the
// search meets first, and it changes where the phase boundary falls. Solving the same cube
// from 24 orientations and 24 inverses and keeping the shortest answer is therefore a real
// gain, not a cosmetic one: the search stays the same size, and each view gives it a
// different first guess.
//
// The geometry is built from scratch rather than tabulated, so it can be checked: the 24
// rotations are the signed permutation matrices of determinant +1, each facelet is placed
// at an integer point with an outward normal, and a rotation maps point to point. Two
// properties are asserted in views.test.mjs: the set is closed under composition (576 of
// 576 products land back in the set), and every one of the 24 permutations leaves the
// solved cube's facelet string unchanged.
//
// A rotation moves the centres too, so the facelet string it produces no longer starts
// UUUUUUUUU...: the colour that used to be up is now somewhere else. Each view therefore
// carries `src`, the original face each new face block came from, and viewString renames
// the colours so the centres read URFDLB again. A turn of new face k is then a turn of
// old face src[k], which is what unmapMoves uses to put a solution back in the original
// frame.

export const FACES = 'URFDLB';

import { Cube } from './cube.mjs';

const K = (v) => `${v[0]},${v[1]},${v[2]}`;

/** Every facelet: its index in the string, its position on the cube, its outward normal. */
function faceletGeometry() {
  const out = [];
  for (const face of FACES) {
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        let p;
        let n;
        // Each face read row by row from outside, U up: the kit's header fixes the
        // orientation of every face, and these are those conventions in integers.
        switch (face) {
          case 'U': p = [col - 1, 1, row - 1]; n = [0, 1, 0]; break;
          case 'D': p = [col - 1, -1, 1 - row]; n = [0, -1, 0]; break;
          case 'F': p = [col - 1, 1 - row, 1]; n = [0, 0, 1]; break;
          case 'B': p = [1 - col, 1 - row, -1]; n = [0, 0, -1]; break;
          case 'R': p = [1, 1 - row, 1 - col]; n = [1, 0, 0]; break;
          case 'L': p = [-1, 1 - row, col - 1]; n = [-1, 0, 0]; break;
        }
        out.push({ index: out.length, p, n });
      }
    }
  }
  return out;
}

const GEOMETRY = faceletGeometry();
const AT = new Map(GEOMETRY.map((g) => [K(g.p) + '|' + K(g.n), g]));

const mul = (m, v) => [
  m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
  m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
  m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
];

/** The 24 rotation matrices: signed permutations with determinant +1. */
function rotationMatrices() {
  const mats = [];
  const orders = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  for (const order of orders) {
    for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) {
      const sign = [a, b, c];
      const m = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
      for (let i = 0; i < 3; i++) m[i][order[i]] = sign[i];
      const det =
        m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
        m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
        m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
      if (det === 1) mats.push(m);
    }
  }
  return mats;
}

/**
 * The 24 views. `perm[i]` is the facelet that shows at index i after the rotation;
 * `src[k]` is the original face that new face block k came from.
 */
export function buildViews() {
  const views = [];
  for (const m of rotationMatrices()) {
    const perm = new Array(54).fill(-1);
    let ok = true;
    for (const g of GEOMETRY) {
      const at = AT.get(K(mul(m, g.p)) + '|' + K(mul(m, g.n)));
      if (at === undefined) { ok = false; break; }
      perm[at.index] = g.index;
    }
    if (!ok) continue;
    const src = [];
    for (let k = 0; k < 6; k++) src.push((perm[4 + 9 * k] / 9) | 0);
    if (new Set(src).size !== 6) continue;
    views.push({ perm, src });
  }
  return views;
}

/** The facelet string of `s` seen through `view`, with the colours renamed so centres read URFDLB. */
export function viewString(s, view) {
  const moved = new Array(54);
  for (let i = 0; i < 54; i++) moved[i] = s[view.perm[i]];
  const rename = {};
  for (let k = 0; k < 6; k++) rename[FACES[view.src[k]]] = FACES[k];
  return moved.map((ch) => rename[ch]).join('');
}

/** A move list on a view, put back in the original frame. */
export const unmapMoves = (moves, view) => moves.map((m) => view.src[(m / 3) | 0] * 3 + (m % 3));

/** The inverse of a cube in cubie form: the cube that undoes it. */
export function inverseCube(cube) {
  const out = { cp: new Array(8), co: new Array(8), ep: new Array(12), eo: new Array(12) };
  for (let to = 0; to < 8; to++) {
    const from = cube.cp[to];
    out.cp[from] = to;
    out.co[from] = (3 - cube.co[to]) % 3;
  }
  for (let to = 0; to < 12; to++) {
    const from = cube.ep[to];
    out.ep[from] = to;
    out.eo[from] = (2 - cube.eo[to]) % 2;
  }
  return new Cube(out);
}

const INVERT_POWER = [2, 1, 0];
const invertMove = (m) => ((m / 3) | 0) * 3 + INVERT_POWER[m % 3];

/** The move list that undoes `moves`. */
export const invertMoves = (moves) => {
  const out = new Array(moves.length);
  for (let i = 0; i < moves.length; i++) out[moves.length - 1 - i] = invertMove(moves[i]);
  return out;
};
