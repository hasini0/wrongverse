import test from 'node:test'; import assert from 'node:assert/strict';
import { makeLaw, NEWTON, cliffTrace, stringTrace, spaceTrace, dropFraction, fitCliff, fitString, fitSpace, fitDrop, encode, decode, step, facts, shotScores } from '../js/law.js';
import { cleanAnswer } from '../js/classroom.js';
import { caption } from '../js/words.js';
import { evaluate } from '../tools/eval.js';
const near = (a, b, t) => assert.ok(Math.abs(a - b) <= t, `${a} is not within ${t} of ${b}`);

test('Newton lands where the textbook says', () => { const p = cliffTrace(NEWTON).at(-1); near(p[0], 5 * Math.sqrt(20 / 9.8), 0.15); assert.equal(p[1], 0); });
test('a true parabola is recognised as our universe', () => assert.equal(fitCliff(cliffTrace(NEWTON)).family, 'newton'));
test('"runs out of push, then drops" is recovered with its delay', () => { const r = fitCliff(cliffTrace(makeLaw({ wait: 1.2, spent: 1 }))); assert.equal(r.family, 'wait'); assert.equal(r.law.spent, 1); near(r.law.wait, 1.2, 0.1); });
test('a straight diagonal means constant falling speed', () => { const r = fitCliff([[0, 10], [7, 0]]); assert.equal(r.family, 'fall'); near(r.law.fall, 50 / 7, 0.4); });
test('straight down means motion dies', () => assert.equal(fitCliff([[0, 10], [0.2, 5], [0.3, 0]]).family, 'tired'));
test('scribbles are refused, not forced into a law', () => assert.equal(fitCliff([[0, 10], [6, 14], [2, 3], [12, 12], [1, 1], [14, 2]]).family, null));
test('space: speeding up is sent back, even taps are steady speed', () => { assert.equal(fitSpace([0.34, 0.94, 2, 4.34]).family, null); assert.equal(fitSpace([0.8, 1.6, 2.4, 3.2]).family, 'newton'); assert.equal(fitSpace([0.9, 1.7, 2.4, 3]).family, 'tired'); assert.equal(fitSpace([0.95, 2.05, 3, 4.1]).family, 'newton'); });
test('backwards and unfinished lines are sent back, not guessed', () => { assert.equal(fitCliff([[0, 10], [-3, 5], [-5, 0]]).family, null); assert.equal(fitCliff([[0, 10], [3, 10]]).why, 'short'); assert.equal(fitCliff([[0, 10], [9, 10], [18, 10]]).family, 'wait'); });
test('a straight line drawn a little off angle still counts as straight', () => { for (const d of [-12, -6, 6, 12]) assert.equal(fitString(Array.from({ length: 20 }, (_, i) => [i * 0.15 * Math.cos(d / 57.3), -1 - i * 0.15 * Math.sin(d / 57.3)])).family, 'newton'); });
test('the basketball caption agrees with the basketball scene', () => { assert.equal(shotScores(NEWTON), true); for (let w = 0.3; w < 2; w += 0.05) { const L = makeLaw({ wait: w, spent: 1 }); assert.equal(/ruined/.test(caption('court', 'wait', L)[0]), !shotScores(L)); } });
test('string: tangent, curve and outward', () => {
  assert.equal(fitString(stringTrace(NEWTON)).family, 'newton');
  const c = fitString(stringTrace(makeLaw({ curve: 0.7 }))); assert.equal(c.family, 'curve'); near(c.law.curve, 0.7, 0.05);
  const o = fitString(stringTrace(makeLaw({ out: 1.4 }))); assert.equal(o.family, 'out'); near(o.law.out, 1.4, 0.05); });
test('space: even dots are Newton, bunching dots give the drag', () => { assert.equal(fitSpace([1, 2, 3, 4]).family, 'newton'); const r = fitSpace(spaceTrace(makeLaw({ drag: 0.6 }))); assert.equal(r.family, 'tired'); near(r.law.drag, 0.6, 0.03); assert.equal(fitSpace([1.5, 3.5, 7, 12]).family, null); });
test('space: stopping dead is a law too', () => assert.equal(fitSpace([0, 0, 0, 0]).family, 'tired'));
test('drop: position turns into a mass exponent and back', () => { assert.equal(fitDrop(1).family, 'newton'); near(dropFraction(fitDrop(0.5).law), 0.5, 1e-9); near(fitDrop(0.01).law.mass, 1, 1e-9); });
test('Newton conserves orbital energy, drag does not', () => { const f = (x, y) => { const r = Math.hypot(x, y) ** 3; return [-x / r, -y / r]; }, e = (b) => (b.vx ** 2 + b.vy ** 2) / 2 - 1 / Math.hypot(b.x, b.y);
  for (const [L, ok] of [[NEWTON, true], [makeLaw({ drag: 0.2 }), false]]) { const b = { x: 1, y: 0, vx: 0, vy: 1 }, e0 = e(b); for (let i = 0; i < 4000; i++) step(b, 0.002, L, f); assert.equal(Math.abs(e(b) - e0) < 0.01, ok); } });
test('share codes survive a round trip and junk is refused', () => { for (const [q, f, L] of [['cliff', 'wait', { wait: 1.25, spent: 1 }], ['string', 'curve', { curve: 0.3 }], ['drop', 'mass', { mass: 0.151 }]]) assert.deepEqual(decode(encode(q, f, makeLaw(L))), { q, family: f, law: makeLaw(L) }); assert.equal(decode('<script>'), null); assert.equal(decode('cliff_wait_99999999'), null); });
test('Moon free-fall time matches the closed form', () => near(Math.PI / (2 * Math.SQRT2) * Math.sqrt(3.844e8 ** 3 / (3.986e14 + 4.9e12)) / 86400, facts.moonFallDays(), 0.03));
test('normally shaky sketches are read correctly at least 85% of the time', () => { const r = evaluate(60, 1); assert.ok(r.cliff.accuracy >= 85 && r.string.accuracy >= 85, JSON.stringify(r)); });
test('messages from phones are checked before use', () => {
  const ok = { type: 'answer', id: 'abc12345', name: 'An', q: 'cliff', raw: [[0, 10], [3, 5]] }; assert.deepEqual(cleanAnswer(ok), ok);
  for (const bad of [null, {}, { ...ok, id: '<img>' }, { ...ok, q: 'x' }, { ...ok, raw: [[0, 'a'], [1, 2]] }, { ...ok, raw: Array(500).fill([0, 1]) }, { ...ok, raw: [[NaN, 1], [2, 3]] }, { ...ok, q: 'drop', raw: 7 }]) assert.equal(cleanAnswer(bad), null);
  assert.equal(cleanAnswer({ ...ok, name: 'x'.repeat(99) }).name.length, 18); });
