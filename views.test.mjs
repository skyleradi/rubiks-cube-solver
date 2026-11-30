// Tests for views.mjs. Run: node views.test.mjs
//
// These are the properties the entry depends on. A wrong rotation would still "work" —
// it would produce a cube-shaped string and a solution that does not solve the real cube,
// which the checker would reject silently, answering an instance in 0 points. So the
// geometry is proved here rather than trusted.

import assert from 'node:assert/strict';
import { buildViews, viewString, unmapMoves, inverseCube, invertMoves, FACES } from './views.mjs';
import { Cube } from './cube.mjs';

const SOLVED = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB';
const views = buildViews();

// There are exactly 24 orientations of a cube, they are distinct, and each is a bijection
// of the 54 facelets.
assert.equal(views.length, 24, 'twenty-four orientations');
assert.equal(new Set(views.map((v) => v.perm.join(','))).size, 24, 'all distinct');
assert.equal(new Set(views.map((v) => v.src.join(','))).size, 24, 'all face maps distinct');
for (const v of views) assert.equal(new Set(v.perm).size, 54, 'each view is a bijection');

// The set is the rotation group: closed under composition, and it holds the identity.
const key = (p) => p.join(',');
const permSet = new Set(views.map((v) => key(v.perm)));
let products = 0;
for (const a of views) {
  for (const b of views) {
    const c = new Array(54);
    for (let i = 0; i < 54; i++) c[i] = a.perm[b.perm[i]];
    assert.ok(permSet.has(key(c)), 'closed under composition');
    products++;
  }
}
assert.equal(products, 576, 'all 576 products checked');
assert.ok(views.some((v) => v.perm.every((x, i) => x === i)), 'identity present');

// Every rotation leaves the solved cube solved, once its colours are renamed.
for (const v of views) assert.equal(viewString(SOLVED, v), SOLVED, 'solved cube is fixed');

// A rotation really is a rotation: it preserves the set of colours and their counts.
for (const v of views) {
  const s = viewString(SOLVED, v);
  assert.equal(s.length, 54, 'length preserved');
  for (const f of FACES) assert.equal(s.split(f).length - 1, 9, 'nine of every colour');
}

// The inverse cube really is the inverse: the scramble that made `c` undoes `inv`.
const turns = [0, 4, 8, 13, 1, 7, 9, 2];
const c = Cube.fromFacelets(SOLVED);
c.apply(turns);
assert.ok(!c.isSolved(), 'the scrambled cube is not solved');
const inv = inverseCube(c);

// The inverse is a cube: it takes turns and reads back as facelets.
assert.equal(typeof inv.turn, 'function', 'inverse is a Cube');
assert.ok(!inv.isSolved(), 'the inverse of a scramble is not solved');

// The defining property, tested both ways: what scrambles c solves inv, and reading
// the definition backwards, c itself is the cube that scrambles inv. So applying
// `turns` twice composes to the identity.
{
  const undo = inv.clone();
  undo.apply(turns);
  assert.ok(undo.isSolved(), 'the scramble undoes the inverse cube');
}

// inverseCube is an involution: inverting twice gives the same cube back.
{
  const back = inverseCube(inv);
  assert.deepEqual(back.cp, c.cp, 'cp restored by double inversion');
  assert.deepEqual(back.co, c.co, 'co restored by double inversion');
  assert.deepEqual(back.ep, c.ep, 'ep restored by double inversion');
  assert.deepEqual(back.eo, c.eo, 'eo restored by double inversion');
}

// And the use the entry makes of it: if `s` solves the inverse, then invertMoves(s)
// solves the original. `turns` is a known solution of `inv`, so this needs no search.
{
  const asSolution = turns; // solves the inverse, as asserted above
  const onOriginal = c.clone();
  onOriginal.apply(invertMoves(asSolution));
  assert.ok(onOriginal.isSolved(), 'inverting the inverse\u2019s solution solves the original');

  // Sanity: that same list is not a solution of the original, or the test would prove
  // nothing about the inversion step.
  const wrongTarget = c.clone();
  wrongTarget.apply(asSolution);
  assert.ok(!wrongTarget.isSolved(), 'the un-inverted list does not solve the original');
}

// unmapMoves: a turn of view face k is a turn of original face src[k], same power.
for (let k = 0; k < 6; k++) {
  for (let pow = 0; pow < 3; pow++) {
    const v = views[3];
    const mapped = unmapMoves([k * 3 + pow], v);
    assert.equal(mapped[0], v.src[k] * 3 + pow, 'face relabelled, power kept');
  }
}

// The views are not all the same view of the cube: solving through them must be able to
// disagree, or the whole file would be dead weight.
{
  const different = new Set(views.map((v) => v.perm[0]));
  assert.ok(different.size > 1, 'the views differ');
}

console.log('views.test.mjs: all assertions passed');
