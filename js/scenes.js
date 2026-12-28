// The universes. Every scene moves its bodies with step() from law.js, so what you see is
// the student's own law at work, not a canned animation. The stage is 1600 x 1000.
import { step, NEWTON, facts, CLIFF, cliffTrace, spaceTrace, dropFraction, makeLaw, SHOT } from './law.js';
import { C, TAU, disc, box, line, text, tag, face, ball, earth, sunny, moon, person, car, ship, stars, cloud, burst } from './art.js';

const DT = 1 / 120, zero = () => [0, 0];
const pull = (cx, cy, GM) => (x, y) => { const dx = cx - x, dy = cy - y, r = Math.max(Math.hypot(dx, dy), 40); return [(GM * dx) / r ** 3, (GM * dy) / r ** 3]; };
const calm = (L) => !L.drag && !L.wait && !L.fall && !L.curve && !L.out && !L.mass;
const extend = (c, col, y, h) => { c.fillStyle = col; c.fillRect(-3000, y, 7600, h); };

// Each entry: bg colour, dark (light text?), make(L) -> { step(dt), draw(c), dead }
export const SCENES = {
  // ---- a free throw that goes in, in our universe ----
  court: { bg: '#ffb26b', make(L) {
    const S = 150, X0 = 420, Y0 = 850, { a, v } = SHOT; let b, tr, t, score = 0, res;
    const reset = () => { b = { x: 0, y: 2.1, vx: v * Math.cos(a), vy: v * Math.sin(a), t: 0 }; tr = []; t = 0; res = 0; }; reset();
    return { get dead() { return true; }, reset, step(dt) { t += dt; if (t < 0.9) return; if (!res) { const py = b.y; step(b, dt, L, () => [0, -9.8]); tr.push([X0 + b.x * S, Y0 - b.y * S]);
        if (py > 3.05 && b.y <= 3.05 && Math.abs(b.x - 4.6) < 0.2) { score = 1; b.vx *= 0.1; b.x = 4.6; }
        if (b.y < 0.16 || b.y > 7.5 || b.x > 8.4 || t > 9) { res = t; } } else if (t > res + 1.3) { reset(); score = 0; } },
      draw(c) { extend(c, '#e8874a', Y0, 2000); c.fillStyle = '#f3a468'; c.beginPath(); c.ellipse(1110, Y0 + 62, 330, 34, 0, 0, TAU); c.fill(); disc(c, 250, 230, 105, '#ffd06b'); cloud(c, 760, 150, 1.3, 'rgba(255,255,255,.5)');
        const hx = X0 + 4.6 * S, hy = Y0 - 3.05 * S; box(c, hx + 74, hy - 130, 16, 580, 6, C.ink); box(c, hx + 42, hy - 150, 18, 170, 6, C.white); 
        person(c, X0 - 40, Y0, 270, C.sea, res && !score ? 2 : 0); line(c, tr.filter((_, i) => i % 3 === 0), 'rgba(255,255,255,.75)', 9, [1, 20]);
        const px = X0 + b.x * S, py = Y0 - b.y * S; ball(c, px, py, 34, '#ff6b2c', t > 0.9 && !calm(L) ? 2 : 0, [1, 0]);
        line(c, [[hx - 40, hy], [hx + 42, hy]], C.coral, 12); for (let i = 0; i < 5; i++) line(c, [[hx - 36 + i * 18, hy + 8], [hx - 24 + i * 12, hy + 70]], 'rgba(255,255,255,.8)', 4);
        if (score) burst(c, hx, hy, (t % 1.3) / 1.3); } }; } },

  // ---- Earth around the Sun ----
  orbit: { bg: '#1b2a5c', dark: 1, make(L) {
    const cx = 800, cy = 520, R = 340, w = TAU / 8, GM = w * w * R ** 3; let b, tr, t, boom;
    const reset = () => { b = { x: cx + R, y: cy, vx: 0, vy: -w * R, t: 0 }; tr = []; t = 0; boom = 0; }; reset();
    return { get dead() { return boom || Math.hypot(b.x - cx, b.y - cy) < R * 0.93; }, reset, step(dt) { t += dt; if (boom) { if (t > boom + 2.4) reset(); return; } step(b, dt, L, pull(cx, cy, GM)); tr.push([b.x, b.y]); if (tr.length > 700) tr.shift(); if (Math.hypot(b.x - cx, b.y - cy) < 128) boom = t; },
      draw(c) { stars(c, 90, t); c.save(); c.setLineDash([4, 18]); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke(); c.restore(); line(c, tr, C.coral, 8);
        const d = Math.hypot(b.x - cx, b.y - cy); sunny(c, cx, cy, 96, t, d < 260 ? 1 : 0); if (!boom) { const lk = [(cx - b.x) / d, (cy - b.y) / d]; earth(c, b.x, b.y, 50, t * 0.6, calm(L) ? 0 : d < 300 ? 2 : 1, lk); } else { burst(c, b.x, b.y, (t - boom) / 0.8, C.coral); disc(c, cx, cy, 96 * (1 + 0.25 * Math.exp(-3 * (t - boom))), 'rgba(255,86,56,.45)'); } } }; } },

  // ---- the Moon around Earth ----
  moon: { bg: '#233a6b', dark: 1, make(L) {
    const cx = 800, cy = 540, R = 340, w = TAU / 9, GM = w * w * R ** 3; let b, tr, t, boom;
    const reset = () => { b = { x: cx, y: cy - R, vx: w * R, vy: 0, t: 0, fs: (w * R) / 1022 }; tr = []; t = 0; boom = 0; }; reset();
    return { get dead() { return boom || !calm(L); }, reset, step(dt) { t += dt; if (boom) { if (t > boom + 2.4) reset(); return; } step(b, dt, L, pull(cx, cy, GM)); tr.push([b.x, b.y]); if (tr.length > 900) tr.shift(); const d = Math.hypot(b.x - cx, b.y - cy); if (d < 158) boom = t; if (d > 1500) reset(); },
      draw(c) { stars(c, 90, t); c.save(); c.setLineDash([4, 18]); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke(); c.restore(); line(c, tr, C.coral, 8);
        const d = Math.hypot(b.x - cx, b.y - cy); earth(c, cx, cy, 112, t * 0.4, boom ? 2 : calm(L) ? 0 : d < 300 || d > 520 ? 2 : 1, [(b.x - cx) / d, (b.y - cy) / d]); moon(c, b.x, b.y, 50, calm(L) ? 0 : 2); if (boom) burst(c, b.x, b.y, (t - boom) / 0.8); } }; } },

  // ---- a probe with its engine off ----
  voyager: { bg: '#2b1f56', dark: 1, make(L) {
    let b, tr, t; const V = 330, reset = () => { b = { x: 330, y: 500, vx: V, vy: 0, t: 0 }; tr = []; t = 0; }; reset();
    return { get dead() { return true; }, reset, step(dt) { t += dt; const burning = b.x < 480 && t < 2; step(b, dt, burning ? NEWTON : L, zero); if (Math.floor(t / 0.35) > tr.length) tr.push([b.x, b.y]); if (t > 6.5) reset(); },
      draw(c) { stars(c, 110, t); disc(c, 1500, 700, 90, '#e8b06a'); c.save(); c.translate(1500, 700); c.rotate(-0.3); c.strokeStyle = '#f6d9a4'; c.lineWidth = 14; c.beginPath(); c.ellipse(0, 0, 160, 34, 0, 0, TAU); c.stroke(); c.restore(); disc(c, 1080, 250, 74, '#d98b5f'); box(c, 1010, 238, 140, 14, 7, '#f0b88c'); 
        earth(c, 150, 500, 130, t * 0.2, 0, [1, 0]); tr.forEach((p) => disc(c, p[0], p[1], 7, 'rgba(255,255,255,.6)')); ship(c, b.x, b.y, 1.25, b.x < 480 && t < 2, Math.abs(b.vx) < 30 ? 2 : calm(L) ? 0 : 1, t); } }; } },

  // ---- fountains ----
  fountain: { bg: '#7fd8e8', make(L) {
    const S = 74, Y = 830; let ps, t, acc; const reset = () => { ps = []; t = 0; acc = 0; }; reset();
    return { get dead() { return false; }, reset, step(dt) { t += dt; acc += dt * 260; while (acc > 1) { acc--; const j = ps.n = ((ps.n || 0) + 1) % 5, a = Math.PI / 2 + (j - 2) * 0.2 + (Math.random() - 0.5) * 0.03, v = 10.2 + (Math.random() - 0.5) * 0.3; ps.push({ x: (j - 2) * 0.35, y: 0.4, vx: v * Math.cos(a), vy: v * Math.sin(a), t: 0, r: 5 + Math.random() * 7, c: j % 2 }); }
        for (const p of ps) step(p, dt, L, () => [0, -9.8]); const keep = ps.filter((p) => p.y > 0 && p.y < 13.5 && Math.abs(p.x) < 13 && p.t < 9); keep.n = ps.n; ps = keep; },
      draw(c) { cloud(c, 260, 190, 1.7); cloud(c, 1330, 260, 1.3); extend(c, '#58c472', Y, 2000); person(c, 250, Y + 10, 210, C.coral, calm(L) ? 0 : 2); person(c, 1370, Y + 10, 180, C.sun, calm(L) ? 0 : 1); for (const p of ps) disc(c, 800 + p.x * S, Y - p.y * S, p.r, p.c ? '#ffffff' : '#2f7fe0'); box(c, 520, Y - 44, 560, 70, 34, C.ink); box(c, 540, Y - 38, 520, 26, 13, C.sky); } }; } },

  // ---- three people step off three ledges ----
  jumpers: { bg: '#ffd0dc', make(L) {
    const S = 62, Y = 860, H = [1, 4, 10], X = [380, 800, 1220], K = [C.sea, C.coral, C.mint]; let bs, t; const reset = () => { t = 0; bs = H.map((h) => ({ x: 0, y: h, vx: 0.8, vy: 0, t: 0, hit: 0 })); }; reset();
    return { get dead() { return true; }, reset, step(dt) { t += dt; if (t < 0.7) return; for (const b of bs) { if (b.hit) continue; const y = b.y; step(b, dt, L, () => [0, -9.8]); if (b.y <= 0) { b.hit = (y - b.y) / dt; b.y = 0; b.at = t; } } if (bs.every((b) => b.hit) && t > Math.max(...bs.map((b) => b.at)) + 2.2) reset(); if (t > 12) reset(); },
      draw(c) { cloud(c, 230, 200, 1.5); cloud(c, 1000, 170, 1.2); extend(c, '#f28aa5', Y, 2000); bs.forEach((b, i) => { const top = Y - H[i] * S; box(c, X[i] - 170, top, 150, H[i] * S + 20, 10, C.ink); for (let k = 0; k < H[i] - 1; k += 1.5) box(c, X[i] - 125, top + 34 + k * S, 60, 34, 6, C.sun); text(c, `${H[i]} m`, X[i] - 95, Y + 60, 34, C.ink); const px = X[i] + b.x * S - 20; person(c, px, Y - b.y * S, 120, K[i], calm(L) ? 0 : b.hit ? 0 : t < 0.7 ? 0 : 1, b.hit || t < 0.7 ? 0 : b.t * 12); if (b.hit) tag(c, `${b.hit.toFixed(1)} m/s`, px + 40, Y - 160, 32); }); } }; } },

  // ---- leaving a roundabout ----
  roundabout: { bg: '#6fcf97', make(L) {
    const cx = 620, cy = 610, R = 215, w = 2.1; let b, tr, t, th, free; const reset = () => { t = 0; th = -Math.PI; free = 0; tr = []; b = null; }; reset();
    return { get dead() { return true; }, reset, step(dt) { t += dt; if (!free) { th += w * dt; if (th >= -Math.PI / 2) { free = 1; const v = w * R; b = { x: cx, y: cy - R, vx: v * Math.cos(L.out), vy: -v * Math.sin(L.out), w, t: 0 }; } } else { step(b, dt, L, zero); tr.push([b.x, b.y]); if (tr.length > 900) tr.shift(); if (b.x > 1900 || b.x < -400 || b.y < -300 || b.y > 1400 || t > 9) reset(); } },
      draw(c) { const road = '#3d4a63'; box(c, cx - 40, cy - R - 62, 3400, 124, 0, road); for (let i = 0; i < 22; i++) box(c, cx + 260 + i * 90, cy - R - 4, 46, 8, 4, C.white); disc(c, cx, cy, R + 62, road); disc(c, cx, cy, R - 62, '#8fe0ae'); disc(c, cx, cy, 70, C.sun); face(c, cx, cy, 70, calm(L) ? 0 : 1);
        for (const [x, y] of [[1130, 640], [1290, 760], [1450, 610], [170, 230], [1060, 190], [1380, 170]]) { box(c, x - 9, y, 18, 60, 6, '#7a5230'); disc(c, x, y - 20, 48, '#2f9e6a'); }
        line(c, tr, C.white, 10, [2, 22]); if (free) car(c, b.x, b.y, L.out && !calm(L) ? 0 : Math.atan2(b.vy, b.vx), C.coral, calm(L) ? 0 : 2); else car(c, cx + R * Math.cos(th), cy + R * Math.sin(th), th + Math.PI / 2, C.coral, 0); } }; } },

  // ---- hammer throw, seen from above ----
  hammer: { bg: '#ff8f70', make(L) {
    const cx = 480, cy = 600, R = 165, w = 6; let b, tr, t, th, free, marks = []; const reset = () => { t = 0; th = -Math.PI / 2 - TAU * 2; free = 0; tr = []; b = null; }; reset();
    return { get dead() { return true; }, reset, step(dt) { t += dt; if (!free) { th += w * dt; if (th >= -Math.PI / 2) { free = t; const v = w * R * 0.62; b = { x: cx, y: cy - R, vx: v * Math.cos(L.out), vy: -v * Math.sin(L.out), w: w * 0.62, t: 0 }; } } else if (b.t < 1.35) { step(b, dt, L, zero); tr.push([b.x, b.y]); } else { if (!b.done) { b.done = 1; marks.push([b.x, b.y]); if (marks.length > 6) marks.shift(); } if (t > free + 2.8) reset(); } },
      draw(c) { extend(c, '#ffd9b8', -900, 1000); for (let r = 0; r < 3; r++) for (let i = 0; i < 24; i++) { const x = -60 + i * 76 + (r % 2) * 38, y = 30 + r * 36, hot = b && Math.hypot(b.x - x, b.y - y) < 300; disc(c, x, y, 24, [C.sea, C.mint, C.pink, C.sun][(i * 3 + r) % 4]); face(c, x, y, 22, hot ? 2 : 0); }
        c.fillStyle = '#7ad69a'; c.beginPath(); c.moveTo(cx, cy - R); c.lineTo(3400, cy - R - 680); c.lineTo(3400, cy - R + 680); c.fill(); disc(c, cx, cy, R + 26, '#fff1e2'); marks.forEach((m) => { line(c, [[m[0] - 14, m[1] - 14], [m[0] + 14, m[1] + 14]], C.ink, 7); line(c, [[m[0] + 14, m[1] - 14], [m[0] - 14, m[1] + 14]], C.ink, 7); });
        line(c, tr, C.white, 10, [2, 22]); const x = b ? b.x : cx + R * Math.cos(th), y = b ? b.y : cy + R * Math.sin(th); if (!b) line(c, [[cx, cy], [x, y]], C.ink, 6); disc(c, cx, cy, 58, C.sea); disc(c, cx, cy, 38, '#ffd9b8'); face(c, cx, cy, 38, b && !calm(L) ? 2 : 0, b ? [1, -1] : [0, 0]); ball(c, x, y, 32, '#5b6b8c', 0); } }; } },

  // ---- a Catherine wheel: every spark is a ball whose string just broke ----
  catherine: { bg: '#1a1440', dark: 1, make(L) {
    const cx = 800, cy = 510, R = 96, w = 5; let ps, t, acc; const reset = () => { ps = []; t = 0; acc = 0; }; reset(); const cols = ['#ffc93c', '#ff5638', '#ffffff', '#5fd6b0'];
    return { get dead() { return false; }, reset, step(dt) { t += dt; acc += dt * 560; while (acc > 1) { acc--; const arm = Math.floor(Math.random() * 4), a = w * t + (arm * TAU) / 4, v = 430 * (0.92 + Math.random() * 0.16), h = a + Math.PI / 2 - L.out; ps.push({ x: cx + R * Math.cos(a), y: cy + R * Math.sin(a), vx: v * Math.cos(h), vy: v * Math.sin(h), w: 4.2, t: 0, life: 1.6 + Math.random() * 0.8, c: cols[arm] }); } for (const p of ps) step(p, dt, L, zero); ps = ps.filter((p) => p.t < p.life); },
      draw(c) { stars(c, 60, t); c.save(); c.lineCap = 'round'; for (const p of ps) { c.globalAlpha = Math.max(0, 1 - p.t / p.life); c.strokeStyle = p.c; c.lineWidth = 6; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035); c.stroke(); } c.restore(); c.save(); c.translate(cx, cy); c.rotate(w * t); for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); box(c, 0, -13, R + 10, 26, 13, C.coral); } c.restore(); ball(c, cx, cy, 54, C.sun, calm(L) ? 0 : 1); } }; } },

  // ---- elephant, person, cat, mouse, raindrop ----
  menagerie: { bg: '#9fdcff', make(L) {
    const X = [240, 540, 800, 1050, 1290], M = [5000, 70, 4, 0.02, 4e-6], S = 60, Y = 850; let bs, t; const reset = () => { t = 0; bs = M.map((m) => ({ x: 0, y: 10, vx: 0, vy: 0, m, t: 0, hit: 0 })); }; reset();
    return { get dead() { return true; }, reset, step(dt) { t += dt; if (t < 0.6) return; for (const b of bs) if (!b.hit) { step(b, dt, L, () => [0, -9.8]); if (b.y <= 0) { b.y = 0; b.hit = b.t; } } if (t > 6.5) reset(); },
      draw(c) { cloud(c, 1290, 190, 2); cloud(c, 420, 150, 1.3); extend(c, '#58c472', Y, 2000); bs.forEach((b, i) => { const y = Y - b.y * S, x = X[i], m = calm(L) ? 0 : b.hit ? 1 : i < 1 ? 2 : 1; c.save(); c.translate(x, y);
          if (i === 0) { for (const k of [-62, -20, 30, 66]) box(c, k - 14, -44, 28, 44, 8, '#7c8db0'); c.fillStyle = '#93a4c6'; c.beginPath(); c.ellipse(0, -92, 104, 68, 0, 0, TAU); c.fill(); disc(c, 98, -112, 52, '#93a4c6'); disc(c, 66, -118, 36, '#7c8db0'); line(c, [[138, -96], [156, -50], [142, -24]], '#93a4c6', 22); face(c, 106, -118, 36, m); }
          if (i === 1) person(c, 0, 0, 160, C.coral, m); 
          if (i === 2) { box(c, -44, -46, 78, 42, 20, '#ff9d45'); line(c, [[-40, -26], [-70, -66]], '#ff9d45', 12); c.fillStyle = '#ff9d45'; c.beginPath(); c.moveTo(12, -76); c.lineTo(18, -104); c.lineTo(36, -84); c.lineTo(54, -104); c.lineTo(62, -76); c.fill(); disc(c, 38, -58, 30, '#ff9d45'); face(c, 38, -58, 27, m); }
          if (i === 3) { c.fillStyle = '#c4cddd'; c.beginPath(); c.ellipse(0, -18, 34, 20, 0, 0, TAU); c.fill(); disc(c, 16, -38, 12, C.pink); disc(c, 30, -24, 16, '#c4cddd'); face(c, 30, -24, 14, m); line(c, [[-32, -14], [-60, -22]], C.pink, 6); }
          if (i === 4) { c.fillStyle = C.sea; c.beginPath(); c.moveTo(0, -78); c.quadraticCurveTo(34, -30, 0, 0); c.quadraticCurveTo(-34, -30, 0, -78); c.fill(); face(c, 0, -24, 20, m); } c.restore();
          text(c, b.hit ? `${b.hit.toFixed(2)} s` : `${b.t.toFixed(2)} s`, x, Y + 70, 42, b.hit ? C.ink : 'rgba(20,33,58,.55)'); }); } }; } },

  // ---- space station and the astronaut beside it ----
  station: { bg: '#16305a', dark: 1, make(L) {
    const cx = 800, cy = 560, R = 370, w = TAU / 9, GM = w * w * R ** 3; let a, b, t, ta, tb, boom; const reset = () => { t = 0; boom = 0; ta = []; tb = []; const v = w * R; a = { x: cx, y: cy - R, vx: v, vy: 0, m: 420000, t: 0 }; const q = -0.24; b = { x: cx + R * Math.sin(q), y: cy - R * Math.cos(q), vx: v * Math.cos(q), vy: v * Math.sin(q), m: 70, t: 0 }; }; reset();
    return { get dead() { return boom; }, reset, step(dt) { t += dt; if (!boom) { step(a, dt, L, pull(cx, cy, GM)); ta.push([a.x, a.y]); if (Math.hypot(a.x - cx, a.y - cy) < 205) boom = t; } step(b, dt, L, pull(cx, cy, GM)); tb.push([b.x, b.y]); if (ta.length > 500) ta.shift(); if (tb.length > 500) tb.shift(); if (boom && t > boom + 3.4) reset(); },
      draw(c) { stars(c, 90, t); earth(c, cx, cy, 175, t * 0.3, boom ? 2 : 0); line(c, tb, 'rgba(255,255,255,.45)', 5, [2, 14]); line(c, ta, C.coral, 8);
        if (!boom) { c.save(); c.translate(a.x, a.y); c.rotate(Math.atan2(a.vy, a.vx)); for (const s of [-1, 1]) { box(c, s * 74 - 30, -56, 60, 112, 6, C.sea); line(c, [[s * 74 - 28, 0], [s * 74 + 28, 0]], C.white, 4); } box(c, -80, -7, 160, 14, 6, '#c4cddd'); box(c, -34, -26, 68, 52, 20, C.white); face(c, 0, 0, 24, calm(L) ? 0 : 2); c.restore(); } else burst(c, a.x, a.y, (t - boom) / 0.8);
        const q = Math.atan2(b.vy, b.vx); c.save(); c.translate(b.x, b.y); c.rotate(q); person(c, 0, 48, 92, C.white, calm(L) ? 0 : 1); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 6; c.beginPath(); c.arc(0, -29, 23, 0, TAU); c.stroke(); c.restore(); } }; } },

  // ---- Galileo's knot: one law, two answers ----
  knot: { bg: '#ffc93c', make(L) {
    const Y = 850, S = 62, top = 10, X = [330, 800, 1270]; let bs, t; const reset = () => { t = 0; const r = (m) => Math.pow(m / 6, L.mass); bs = [1, r(9), (6 + 3 * r(3)) / 9].map((k) => ({ k, y: top, v: 0, hit: 0 })); }; reset();
    return { get dead() { return true; }, reset, step(dt) { t += dt; if (t < 0.6) return; for (const b of bs) if (!b.hit) { b.v += 9.8 * b.k * dt * 0.5; b.y -= b.v * dt; if (b.y <= 0) { b.y = 0; b.hit = t - 0.6; } } if (t > 5.2) reset(); },
      labels: ['a', 'b', 'c'], draw(c, L2) { extend(c, '#f0a92a', Y, 2000); const first = Math.min(...bs.map((b) => b.hit || 99)), firstY = Math.min(...bs.map((b) => b.y)); line(c, [[-200, Y - firstY * S], [1800, Y - firstY * S]], 'rgba(20,33,58,.25)', 5, [2, 18]);
        bs.forEach((b, i) => { const y = Y - b.y * S - 62, x = X[i], mood = calm(L) ? 0 : i ? 1 : 0; if (i) { line(c, [[x - 30, y], [x + 78, y + 22]], C.ink, 7); ball(c, x + 84, y + 24, 38, C.mint, mood); } ball(c, x - (i ? 40 : 0), y, 62, C.coral, mood); if (L2) { text(c, L2[i][0], x, Y + 58, 40, C.ink); text(c, L2[i][1], x, Y + 100, 27, C.ink, 'center', 500, 'Be Vietnam Pro'); } }); } }; } },
};

// ---------- Question scenes ----------
export const MAP = {
  cliff: { S: 62, X: 420, Y: 850, to: ([x, y]) => [420 + x * 62, 850 - y * 62], from: ([X, Y]) => [(X - 420) / 62, (850 - Y) / 62] },
  string: { to: ([x, y]) => [600 + x * 190, 560 + y * 190], from: ([X, Y]) => [(X - 600) / 190, (Y - 560) / 190] },
  space: { x0: 480, d: 235, y: 540 },
  drop: { y0: 215, y1: 800, xh: 640, xl: 960 },
};
export const QBG = { cliff: '#ffb199', string: '#8fe3c8', space: '#22305f', drop: '#a9dcff' };

// Draws the question world. p: { t, stroke, dots, frac, run: {L, col, t}, ghost: {…} }
export function drawQuestion(c, q, p) {
  const t = p.t, runs = p.runs || [];
  if (q === 'cliff') {
    const { to } = MAP.cliff; disc(c, 1270, 330, 120, '#ffd06b'); cloud(c, 980, 190, 1.2, 'rgba(255,255,255,.55)'); extend(c, '#e8674d', 850, 2000); c.fillStyle = '#8c2f43'; c.fillRect(-3000, 230, 3420, 625); c.fillStyle = '#a63c4e'; c.fillRect(-3000, 230, 3420, 34);
    for (const [x, y, w] of [[60, 380, 130], [250, 520, 110], [90, 660, 150], [280, 760, 90]]) box(c, x, y, w, 22, 11, '#a63c4e');
    if (p.stroke) line(c, p.stroke.map(to), C.white, 15);
    for (const r of runs) { const tr = r.tr ||= cliffTrace(r.L, 1 / 60), i = Math.min(tr.length - 1, Math.floor(Math.max(0, r.t) * 60)); line(c, tr.slice(0, i + 1).filter((_, k) => k % 6 === 0).map(to), r.col, 11, [1, 22]); }
    if (!runs.length) { const roll = Math.min(1, t / 1.3), x = 60 + 340 * roll; ball(c, x, 196, 34, C.coral, 0, [1, 0]); }
    for (const r of runs) { const i = Math.min(r.tr.length - 1, Math.floor(Math.max(0, r.t) * 60)), [x, y] = to(r.tr[i]); if (r.t < 0) ball(c, 420 + r.t * 310, 196, 34, r.ball || r.col); else ball(c, x, y - 34, 34, r.ball || r.col, r.mood || 0, [1, 0]); }
  }
  if (q === 'string') {
    const { to } = MAP.string, R = 190, o = to([0, 0]); disc(c, o[0], o[1], 260, 'rgba(255,255,255,.25)'); c.save(); c.setLineDash([3, 18]); c.lineCap = 'round'; c.strokeStyle = 'rgba(20,33,58,.45)'; c.lineWidth = 6; c.beginPath(); c.arc(o[0], o[1], R, 0, TAU); c.stroke(); c.restore();
    if (p.stroke) line(c, p.stroke.map(to), C.white, 15); 
    const spin = !runs.length && !p.hold, th = spin ? t * 3.4 - Math.PI / 2 : -Math.PI / 2, x = o[0] + R * Math.cos(th), y = o[1] + R * Math.sin(th);
    if (!runs.length) { line(c, [o, [x, y]], C.ink, 6, spin ? null : [16, 14]); }
    disc(c, o[0], o[1], 62, C.sun); disc(c, o[0], o[1], 40, '#ffd9b8'); face(c, o[0], o[1], 40, 0, [0, -1]);
    for (const r of runs) { const b0 = r.tr ||= (() => { const b = { x: 0, y: -1, vx: Math.cos(r.L.out), vy: -Math.sin(r.L.out), w: 1, t: 0 }, a = [[0, -1]]; for (let i = 0; i < 900; i++) { step(b, 1 / 60, r.L, zero); a.push([b.x, b.y]); } return a; })(); const i = Math.min(b0.length - 1, Math.floor(Math.max(0, r.t) * 60 * 2.4)); line(c, b0.slice(0, i + 1).filter((_, k) => k % 8 === 0).map(to), r.col, 11, [1, 22]); const e = to(b0[i]); ball(c, e[0], e[1], 34, r.ball || r.col, r.mood || 0, [1, 0]); }
    if (!runs.length) ball(c, x, y, 34, C.coral, 0, [1, 0]);
  }
  if (q === 'space') {
    const { x0, d, y } = MAP.space; stars(c, 100, t); line(c, [[-200, y], [1800, y]], 'rgba(255,255,255,.22)', 4, [2, 16]); for (let i = 0; i < 3; i++) disc(c, x0 - d * i, y + 92, 13, C.sun); box(c, x0 - 4, y - 150, 8, 300, 4, C.coral);
    (p.dots || []).forEach((v, i) => { const X = x0 + v * d; disc(c, X, y + 92, 24, C.white); text(c, i + 1, X, y + 93, 28, C.ink); });
    if (!runs.length) { const k = Math.min(1, t / 1.6); ship(c, x0 - d * 1.6 * (1 - k), y, 1.1, k < 1, 0, t); }
    for (const r of runs) { const T = Math.max(r.t, 0), k = r.L.drag, X = x0 + d * (k > 1e-6 ? (1 - Math.exp(-k * T)) / k : T); for (let i = 1; i <= Math.min(4, Math.floor(T)); i++) disc(c, x0 + spaceTrace(r.L)[i - 1] * d, y + (r.dy || 0) + 40, 9, r.col); ship(c, r.t < 0 ? x0 + r.t * d : X, y + (r.dy || 0), 1.1, r.t < 0, r.mood || 0, t); }
  }
  if (q === 'drop') {
    const { y0, y1, xh, xl } = MAP.drop, H = y1 - y0; cloud(c, 230, 260, 1.5); cloud(c, 1370, 380, 1.3); extend(c, '#58c472', y1 + 62, 2000); c.save(); c.translate(150, 862); c.rotate(0.07); for (let i = 0; i < 6; i++) { box(c, 0, -110 * (i + 1), 210, 104, 8, i % 2 ? '#fff1e2' : '#ffe0c2'); for (let k = 0; k < 4; k++) box(c, 20 + k * 47, -110 * (i + 1) + 34, 26, 70, 13, '#d98b5f'); } c.restore();
    line(c, [[xl, y0], [xl, y1]], 'rgba(20,33,58,.3)', 5, [2, 16]); line(c, [[xh, y0], [xh, y1]], 'rgba(20,33,58,.3)', 5, [2, 16]);
    if (p.stroke) line(c, p.stroke, C.white, 12);
    if (!runs.length) { const k = p.placed ? 1 : 0; ball(c, xh, k ? y1 : y0, 62, C.ink, 0); if (k) disc(c, xl, y0, 26, 'rgba(20,33,58,.15)'); ball(c, xl, y0 + (p.frac || 0) * H, 30, C.sun, 0); text(c, '6 kg', xh, y1 + 104, 38, C.ink); text(c, '60 g', xl, y1 + 104, 38, C.ink); }
    runs.forEach((r) => { const s = Math.min(1, (Math.max(0, r.t) / 1.3) ** 2); ball(c, xh + (r.dx || 0), y0 + H * s, 62, C.ink, 0); ball(c, xl + (r.dx || 0), y0 + H * Math.min(1, s * dropFraction(r.L)), 30, r.ball || C.sun, r.mood || 0); });
  }
}
export { NEWTON, makeLaw, facts };
