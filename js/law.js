// The law engine. One equation of motion with a few "wrong" terms, and the
// inverse: given a sketch, find the law that would make the sketch true.
// Pure functions, no DOM, so the same file runs in the browser and in the tests.

export const NEWTON = Object.freeze({ drag: 0, wait: 0, spent: 0, fall: 0, curve: 0, out: 0, mass: 0 });
export const makeLaw = (o = {}) => ({ ...NEWTON, ...o });
export const M_REF = 70; // kg. The body that falls normally in a "heavy falls faster" universe.

// Advance one body. b: {x, y, vx, vy, m, t, w}. field(x, y) returns Newton's gravity there.
// b.ks / b.ts / b.fs rescale drag, waiting time and fall speed for scenes drawn as a time-lapse.
export function step(b, dt, L, field) {
  b.t = (b.t || 0) + dt;
  const waitFor = L.wait * (b.ts ?? 1);
  const waiting = L.wait > 0 && b.t < waitFor;
  if (L.wait > 0 && L.spent && !waiting && !b.spent) { b.vx = 0; b.vy = 0; b.spent = 1; }
  const G = field(b.x, b.y);
  if (!waiting) {
    if (L.fall > 0) {
      const n = Math.hypot(G[0], G[1]);
      if (n > 0) { const u = L.fall * (b.fs ?? 1); b.x += (G[0] / n) * u * dt; b.y += (G[1] / n) * u * dt; }
    } else {
      const k = L.mass ? Math.pow((b.m ?? M_REF) / M_REF, L.mass) : 1;
      b.vx += G[0] * k * dt; b.vy += G[1] * k * dt;
    }
  }
  if (L.drag) { const e = Math.exp(-L.drag * (b.ks ?? 1) * dt); b.vx *= e; b.vy *= e; }
  if (L.curve && b.w) {
    const a = L.curve * b.w * dt, c = Math.cos(a), s = Math.sin(a);
    [b.vx, b.vy] = [b.vx * c - b.vy * s, b.vx * s + b.vy * c];
  }
  b.x += b.vx * dt; b.y += b.vy * dt;
  return b;
}

// ---------- The four questions ----------
export const CLIFF = { h: 10, v0: 5, g: 9.8, xmax: 18 };
const down = () => [0, -CLIFF.g];

export function cliffTrace(L, dt = 0.02) { // metres, y up, origin at the foot of the cliff edge
  const b = { x: 0, y: CLIFF.h, vx: CLIFF.v0, vy: 0, t: 0 }, pts = [[b.x, b.y]];
  for (let i = 0; i < 4000 && b.y > 0 && b.x < CLIFF.xmax; i++) { step(b, dt, L, down); pts.push([b.x, Math.max(b.y, 0)]); }
  return pts;
}

// Radius 1, angular speed 1, screen axes (y down). The string breaks at the top, moving right.
export function stringTrace(L, len = 4, ds = 0.05) {
  const b = { x: 0, y: -1, vx: Math.cos(L.out), vy: -Math.sin(L.out), w: 1, t: 0 }, pts = [[b.x, b.y]];
  for (let s = 0; s < len; s += ds) { step(b, ds, L, () => [0, 0]); pts.push([b.x, b.y]); }
  return pts;
}

export const spaceTrace = (L, n = 4) => Array.from({ length: n }, (_, i) => (L.drag > 1e-6 ? (1 - Math.exp(-L.drag * (i + 1))) / L.drag : i + 1));

export const DROP = { heavy: 6, light: 0.06 };
export const dropFraction = (L) => Math.pow(DROP.light / DROP.heavy, L.mass); // how far the light ball fell when the heavy one lands

// ---------- Geometry ----------
export function resample(pts, n = 48) {
  const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = d[d.length - 1], out = []; let j = 1;
  if (!total) return Array.from({ length: n }, () => [...pts[0]]);
  for (let i = 0; i < n; i++) {
    const s = (total * i) / (n - 1); while (j < d.length - 1 && d[j] < s) j++;
    const f = (s - d[j - 1]) / (d[j] - d[j - 1] || 1);
    out.push([pts[j - 1][0] + f * (pts[j][0] - pts[j - 1][0]), pts[j - 1][1] + f * (pts[j][1] - pts[j - 1][1])]);
  }
  return out;
}
export const pathLength = (p) => p.reduce((a, q, i) => (i ? a + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);
function toLine(p, line) {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1], dx = line[i][0] - ax, dy = line[i][1] - ay, l = dx * dx + dy * dy;
    const f = l ? Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / l)) : 0;
    const e = (p[0] - ax - f * dx) ** 2 + (p[1] - ay - f * dy) ** 2; if (e < best) best = e;
  }
  return Math.sqrt(best);
}
// Mean distance between two lines, measured both ways so neither can hide a missing piece.
export const gap = (a, b) => (a.reduce((s, p) => s + toLine(p, b), 0) / a.length + b.reduce((s, p) => s + toLine(p, a), 0) / b.length) / 2;

function search(lo, hi, cost, n = 28) { // coarse scan, then two zooms
  let best = [Infinity, lo];
  for (let pass = 0; pass < 3; pass++) {
    const w = (hi - lo) / n;
    for (let i = 0; i <= n; i++) { const v = lo + i * w, c = cost(v); if (c < best[0]) best = [c, v]; }
    lo = Math.max(lo, best[1] - w); hi = Math.min(hi, best[1] + w); n = 8;
  }
  return best;
}

// ---------- Inference ----------
// Every candidate law draws its own line. The law whose line lies closest to the sketch wins.
// The small handicap stops a law with a free knob from beating Newton by noise alone.
function choose(cands, reject) {
  cands.sort((a, b) => a.err + a.cost - b.err - b.cost);
  const w = cands[0];
  if (w.err > reject) return { family: null, err: w.err, law: makeLaw(), ranking: cands };
  return { family: w.family, law: makeLaw(w.law), err: w.err, ranking: cands };
}

export function fitCliff(raw) {
  const none = (why) => ({ q: 'cliff', family: null, why, err: Infinity, law: makeLaw(), ranking: [] });
  const ahead = raw.filter((p) => p[0] > -1.5);
  if (ahead.length < raw.length * 0.7 || Math.max(...raw.map((p) => p[0])) < -0.3) return none('scribble'); // drawn into the cliff
  if (Math.max(...raw.map((p) => p[1])) > CLIFF.h + 1.6) return none('scribble'); // nothing here throws the ball upwards
  if (raw[raw.length - 1][1] > 2.5 && Math.max(...raw.map((p) => p[0])) < 14) return none('short'); // stops in mid-air
  const sk = resample([[0, CLIFF.h], ...ahead], 48);
  const landed = sk[sk.length - 1][1] < 1.2, ymin = landed ? 0 : Math.min(...sk.map((p) => p[1])), xmax = Math.max(...sk.map((p) => p[0]));
  const err = (L) => {
    let tr = cliffTrace(L, 0.03);
    let cut = tr.findIndex((p) => p[1] < ymin || (!landed && p[0] > xmax + 0.2)); if (cut > 1) tr = tr.slice(0, cut + 1);
    return gap(sk, resample(tr, 48));
  };
  // People draw the right shape at the wrong size, so Newton may stretch sideways a little.
  const newton = Math.min(...[0.75, 0.87, 1, 1.15, 1.32].map((s) => gap(sk, resample(cliffTrace(NEWTON, 0.03).filter((p) => p[1] >= ymin).map(([x, y]) => [x * s, y]), 48))));
  const c = [{ family: 'newton', law: {}, err: newton, cost: 0 }];
  const add = (family, key, lo, hi, cost, extra = {}) => { const [e, v] = search(lo, hi, (v) => err(makeLaw({ [key]: v, ...extra }))); c.push({ family, law: { [key]: v, ...extra }, err: e, cost }); };
  add('tired', 'drag', 0.5, 8, 0.12);
  add('wait', 'wait', 0.3, 3.6, 0.12, { spent: 1 });
  add('wait', 'wait', 0.3, 3.6, 0.16, { spent: 0 });
  add('fall', 'fall', 1.2, 30, 0.12);
  return { q: 'cliff', ...choose(c, 1.1) };
}

export function fitString(raw) {
  const sk0 = [[0, -1], ...raw], len = Math.min(pathLength(sk0), 7), sk = resample(sk0, 40);
  const err = (L) => gap(sk, resample(stringTrace(L, len), 40)) / Math.max(1, len / 3);
  const c = [{ family: 'newton', law: {}, err: err(NEWTON), cost: 0 }];
  let [e, v] = search(0, 1.4, (v) => err(makeLaw({ curve: v }))); c.push({ family: 'curve', law: { curve: v }, err: e, cost: v < 0.2 ? 9 : 0.05 });
  [e, v] = search(0, 1.9, (v) => err(makeLaw({ out: v }))); c.push({ family: 'out', law: { out: v }, err: e, cost: v < 0.3 ? 9 : 0.05 });
  return { q: 'string', ...choose(c, 0.45) };
}

export function fitSpace(d) { // four distances after the engine stops, in "one second at cruising speed"
  const cost = (k) => Math.sqrt(d.reduce((s, x, i) => s + (x - (Math.abs(k) < 1e-6 ? i + 1 : (1 - Math.exp(-k * (i + 1))) / k)) ** 2, 0) / d.length);
  const [e, k] = search(-0.6, 8, cost, 80);
  const gaps = d.map((x, i) => x - (i ? d[i - 1] : 0)), early = gaps[0] + gaps[1], late = gaps[2] + gaps[3];
  if (k < -0.12 || late > early * 1.35) return { q: 'space', family: null, err: e, law: makeLaw() }; // speeding up with the engine off
  if (Math.min(...gaps) > 0.7 && Math.max(...gaps) < Math.min(...gaps) * 1.2) return { q: 'space', family: 'newton', law: makeLaw(), err: cost(0) }; // even taps mean steady speed
  return k < 0.1 ? { q: 'space', family: 'newton', law: makeLaw(), err: cost(0) } : { q: 'space', family: 'tired', law: makeLaw({ drag: k }), err: e };
}

export function fitDrop(f) { // f: fraction of the tower the light ball has fallen, 0..1
  const F = Math.max(0.001, Math.min(1, f));
  return F > 0.93 ? { q: 'drop', family: 'newton', law: makeLaw(), err: 1 - F } : { q: 'drop', family: 'mass', law: makeLaw({ mass: Math.log(F) / Math.log(DROP.light / DROP.heavy) }), err: 0 };
}

export const FITS = { cliff: fitCliff, string: fitString, space: fitSpace, drop: fitDrop };

// ---------- What a law does to real things ----------
// A free throw that goes in, in our universe. Used by the scene and by its caption, so they cannot disagree.
export const SHOT = { v: 7.443, a: 0.9076, x: 4.6, y: 3.05 };
export function shotScores(L) {
  const b = { x: 0, y: 2.1, vx: SHOT.v * Math.cos(SHOT.a), vy: SHOT.v * Math.sin(SHOT.a), t: 0 };
  for (let i = 0; i < 1200 && b.y > 0; i++) { const y = b.y; step(b, 1 / 120, L, () => [0, -9.8]); if (y > SHOT.y && b.y <= SHOT.y) return Math.abs(b.x - SHOT.x) < 0.2; }
  return false;
}
export const facts = {
  stopKm: (L, kms) => kms / L.drag,                     // distance covered before drag wins, km
  moonFallDays: () => 4.82,                             // free fall from the Moon's distance, both masses: pi/(2*sqrt2)*sqrt(r^3/GM)
  accel: (L, m) => 9.8 * Math.pow(m / M_REF, L.mass),   // m/s^2
  fallTime: (L, m, h) => Math.sqrt((2 * h) / facts.accel(L, m)),
};

// ---------- Share codes ----------
const KEYS = { tired: 'drag', wait: 'wait', fall: 'fall', curve: 'curve', out: 'out', mass: 'mass' };
export const keyOf = (family) => KEYS[family];
export const encode = (q, family, L) => [q, family, Math.round(L[KEYS[family]] * 1000), ...(L.spent ? ['s'] : [])].join('_');
export function decode(code) {
  const [q, family, n, s] = String(code).split('_'), v = Number(n) / 1000;
  if (!FITS[q] || !KEYS[family] || !(v > 0) || v > 40) return null;
  return { q, family, law: makeLaw({ [KEYS[family]]: v, spent: s === 's' ? 1 : 0 }) };
}
