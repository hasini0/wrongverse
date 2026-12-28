// How often does the engine recover the law behind a wobbly hand-drawn line?
// Synthetic test: take a known law, draw its line, then distort it the way hands do
// (slow wobble, size error, tilt, stopping early) and ask the engine which law it was.
import { makeLaw, cliffTrace, stringTrace, fitCliff, fitString, resample } from '../js/law.js';
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), g = () => rnd() + rnd() + rnd() - 1.5;
function shaky(pts, size, amount) {
  const n = 60, p = resample(pts, n), a = g(), b = g(), c = g(), d = g(), k = 1 + g() * 0.12 * amount, tilt = g() * 0.05 * amount, [x0, y0] = p[0];
  const keep = Math.round(n * (1 - rnd() * 0.06 * amount));
  return p.slice(0, keep).map(([x, y], i) => { const u = i / n, w = size * amount * Math.min(1, u * 5), X = (x - x0) * k, Y = (y - y0) * k;
    return [x0 + X - Y * tilt + w * (a * Math.sin(5 * u + b) + 0.4 * c * Math.sin(17 * u)), y0 + Y + X * tilt + w * (c * Math.sin(6 * u + d) + 0.4 * a * Math.sin(15 * u))]; });
}
const range = (lo, hi) => lo + rnd() * (hi - lo);
const cases = {
  cliff: [['newton', () => ({})], ['tired', () => ({ drag: range(1, 7) })], ['wait', () => ({ wait: range(0.6, 2.2), spent: 1 })], ['wait', () => ({ wait: range(0.8, 1.8), spent: 0 })], ['fall', () => ({ fall: range(3, 14) })]],
  string: [['newton', () => ({})], ['curve', () => ({ curve: range(0.4, 1.1) })], ['out', () => ({ out: range(0.5, 1.57) })]],
};
export function evaluate(N = 200, amount = 1) {
  const res = {};
  for (const q in cases) { let ok = 0, n = 0; const miss = {};
    for (const [fam, mk] of cases[q]) for (let i = 0; i < N; i++) {
      const L = makeLaw(mk()), line = q === 'cliff' ? cliffTrace(L) : stringTrace(L, range(2, 4.5));
      const r = (q === 'cliff' ? fitCliff : fitString)(shaky(line, q === 'cliff' ? 0.35 : 0.06, amount));
      n++; if (r.family === fam) ok++; else { const k = `${fam}${L.spent ? '*' : ''}>${r.family}`; miss[k] = (miss[k] || 0) + 1; }
    }
    res[q] = { n, accuracy: +(ok / n * 100).toFixed(1), miss }; }
  return res;
}
// One level per process (node tools/eval.js 2) lets the levels run side by side.
if (process.argv[1]?.endsWith('eval.js')) for (const a of process.argv[2] ? [+process.argv[2]] : [0, 0.5, 1, 2]) console.log(`shakiness ${a}`, JSON.stringify(evaluate(200, a)));
