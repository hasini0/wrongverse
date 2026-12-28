// Drawing helpers. Everything on screen is drawn here with the canvas API: no image files.
export const C = { ink: '#14213a', coral: '#ff5638', sun: '#ffc93c', mint: '#5fd6b0', sky: '#8ad4ff', pink: '#ff9fb8', white: '#ffffff', sea: '#2f7fe0', land: '#58c472' };
export const TAU = Math.PI * 2;
export function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, Math.max(r, 0), 0, TAU); c.fill(); }
export function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
export function line(c, pts, col, w, dash) { if (pts.length < 2) return; c.save(); c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; if (dash) c.setLineDash(dash); c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); c.restore(); }
export function text(c, s, x, y, size, col, align = 'center', weight = 700, font = 'Bricolage Grotesque') { c.fillStyle = col; c.textAlign = align; c.textBaseline = 'middle'; c.font = `${weight} ${size}px "${font}", sans-serif`; c.fillText(s, x, y); }
export function tag(c, s, x, y, size = 26, bg = C.white, fg = C.ink) { c.font = `700 ${size}px "Bricolage Grotesque", sans-serif`; const w = c.measureText(s).width + size; box(c, x - w / 2, y - size * 0.8, w, size * 1.6, size * 0.8, bg); text(c, s, x, y + 1, size, fg); }

// mood: 0 calm, 1 worried, 2 screaming. look: direction of the eyes.
export function face(c, x, y, r, mood = 0, look = [0, 0], col = C.ink) {
  c.save(); c.translate(x, y);
  const e = r * 0.34, big = mood === 2 ? 0.27 : 0.2;
  for (const s of [-1, 1]) { disc(c, s * e, -r * 0.12, r * (big + 0.06), C.white); disc(c, s * e + look[0] * r * 0.09, -r * 0.12 + look[1] * r * 0.09, r * (mood === 2 ? 0.1 : 0.14), col); }
  c.strokeStyle = c.fillStyle = col; c.lineWidth = Math.max(1.5, r * 0.09); c.lineCap = 'round'; c.beginPath();
  if (mood === 0) { c.arc(0, r * 0.22, r * 0.26, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); }
  else if (mood === 1) { c.arc(0, r * 0.62, r * 0.2, 1.2 * Math.PI, 1.8 * Math.PI); c.stroke(); }
  else { c.ellipse(0, r * 0.46, r * 0.18, r * 0.26, 0, 0, TAU); c.fill(); }
  c.restore();
}
export function ball(c, x, y, r, col, mood = 0, look) { disc(c, x, y, r, col); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); disc(c, x - r * 0.55, y + r * 0.6, r * 1.1, 'rgba(20,33,58,.10)'); c.restore(); face(c, x, y, r, mood, look); }
export function earth(c, x, y, r, spin = 0, mood = 0, look) {
  disc(c, x, y, r * 1.16, 'rgba(138,212,255,.25)'); disc(c, x, y, r, C.sea); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip();
  for (const [a, b, w, h] of [[0, -0.5, 0.55, 0.32], [1.1, 0.35, 0.42, 0.5], [2.1, -0.15, 0.6, 0.38], [3.1, 0.55, 0.4, 0.3]]) { const px = ((((a + spin) % 4) + 4) % 4) - 2; c.fillStyle = C.land; c.beginPath(); c.ellipse(x + px * r, y + b * r, w * r, h * r, 0.4, 0, TAU); c.fill(); }
  c.restore(); face(c, x, y, r, mood, look);
}
export function sunny(c, x, y, r, t, mood = 0) { for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + t * 0.12; c.save(); c.translate(x, y); c.rotate(a); box(c, r * 1.16, -r * 0.09, r * (0.26 + 0.06 * Math.sin(t * 2 + i)), r * 0.18, r * 0.09, C.sun); c.restore(); } disc(c, x, y, r, C.sun); face(c, x, y, r, mood); }
export function moon(c, x, y, r, mood = 0, look) { disc(c, x, y, r, '#e9edf5'); for (const [a, b, s] of [[-0.5, 0.5, 0.18], [0.55, 0.45, 0.13], [0.1, -0.65, 0.14]]) disc(c, x + a * r, y + b * r, s * r, '#c4cddd'); face(c, x, y, r, mood, look); }
export function person(c, x, y, h, col, mood = 0, pose = 0) { // feet at (x, y)
  const w = h * 0.3; c.strokeStyle = C.ink; c.lineWidth = h * 0.08; c.lineCap = 'round'; c.beginPath();
  const k = Math.sin(pose) * h * 0.12; c.moveTo(x - w * 0.2, y - h * 0.32); c.lineTo(x - w * 0.3 - k, y); c.moveTo(x + w * 0.2, y - h * 0.32); c.lineTo(x + w * 0.3 + k, y);
  const up = mood === 2 ? -1 : 0.5; c.moveTo(x - w * 0.45, y - h * 0.58); c.lineTo(x - w * 1.05, y - h * (0.55 - up * 0.2)); c.moveTo(x + w * 0.45, y - h * 0.58); c.lineTo(x + w * 1.05, y - h * (0.55 - up * 0.2)); c.stroke();
  box(c, x - w / 2, y - h * 0.68, w, h * 0.42, w * 0.4, col); disc(c, x, y - h * 0.83, h * 0.18, '#ffd9b8'); face(c, x, y - h * 0.82, h * 0.18, mood);
}
export function car(c, x, y, a, col = C.coral, mood = 0) { c.save(); c.translate(x, y); c.rotate(a); for (const [i, j] of [[-34, -30], [22, -30], [-34, 22], [22, 22]]) box(c, i, j, 22, 9, 4, C.ink); box(c, -56, -26, 112, 52, 20, col); box(c, 6, -20, 22, 40, 8, C.sky); disc(c, -14, 0, 15, '#ffd9b8'); face(c, -14, 0, 15, mood); c.restore(); }
export function ship(c, x, y, s, burn, mood = 0, t = 0, a = 0) { c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); if (burn) { c.fillStyle = C.sun; c.beginPath(); c.moveTo(-52, -16); c.lineTo(-96 - 16 * Math.sin(t * 40), 0); c.lineTo(-52, 16); c.fill(); } c.fillStyle = C.coral; c.beginPath(); c.moveTo(-54, -34); c.lineTo(-10, -20); c.lineTo(-10, 20); c.lineTo(-54, 34); c.fill(); c.fillStyle = C.white; c.beginPath(); c.moveTo(-52, -20); c.lineTo(20, -22); c.quadraticCurveTo(70, 0, 20, 22); c.lineTo(-52, 20); c.closePath(); c.fill(); face(c, 14, 0, 21, mood); c.restore(); }
export function stars(c, n = 90, t = 0) { for (let i = 0; i < n; i++) { const x = (i * 397.13) % 1900 - 150, y = (i * 211.7 + i * i * 7.3) % 1300 - 150, r = 1.2 + ((i * 7) % 5) * 0.6; disc(c, x, y, r, `rgba(255,255,255,${0.35 + 0.3 * Math.sin(t * 1.3 + i)})`); } }
export function cloud(c, x, y, s, col = 'rgba(255,255,255,.75)') { c.fillStyle = col; c.beginPath(); c.arc(x - 44 * s, y, 26 * s, 0, TAU); c.arc(x, y - 16 * s, 40 * s, 0, TAU); c.arc(x + 46 * s, y, 28 * s, 0, TAU); c.rect(x - 44 * s, y, 90 * s, 26 * s); c.arc(x - 44 * s, y, 26 * s, 0, TAU); c.fill(); }
export function burst(c, x, y, k, col = C.sun) { if (k <= 0 || k >= 1) return; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, r = 40 + 130 * Math.sqrt(k); line(c, [[x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6], [x + Math.cos(a) * r, y + Math.sin(a) * r]], col, 14 * (1 - k)); } }
