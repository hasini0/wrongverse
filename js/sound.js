// Small synthesised sounds. Nothing is downloaded, nothing to license.
let ctx, on = true; try { on = localStorage.wvSound !== 'off'; } catch {}
export const soundOn = () => on;
export const toggleSound = () => { on = !on; try { localStorage.wvSound = on ? 'on' : 'off'; } catch {} };
function tone(f, at, d, type = 'sine', g = 0.12, to = f) { const o = ctx.createOscillator(), a = ctx.createGain(), t = ctx.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.01); a.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(a).connect(ctx.destination); o.start(t); o.stop(t + d); }
const S = { tap: () => tone(520, 0, 0.09, 'triangle'), law: () => { tone(180, 0, 0.5, 'sawtooth', 0.05, 60); [330, 415, 494].forEach((f, i) => tone(f, 0.1 + i * 0.09, 0.4, 'triangle')); }, whoosh: () => tone(140, 0, 0.6, 'triangle', 0.14, 620), heal: () => [392, 494, 587, 784, 988].forEach((f, i) => tone(f, i * 0.08, 0.6, 'sine', 0.1)), no: () => tone(200, 0, 0.3, 'square', 0.04, 110) };
export function play(k) { if (!on) return; try { ctx ||= new AudioContext(); ctx.resume(); S[k]?.(); } catch {} }
