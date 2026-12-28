// Records the real app, one frame at a time, under a clock this script controls.
//   node render.mjs            everything -> work/<segment>.mp4
//   node render.mjs cliff      one segment;  add "still" to save one picture every 2 seconds instead
import puppeteer from 'puppeteer-core'; import { spawn } from 'node:child_process'; import fs from 'node:fs';
const FPS = 30, URL = process.env.APP || 'http://127.0.0.1:8124/', TL = JSON.parse(fs.readFileSync('work/timeline.json')), line = Object.fromEntries(TL.lines.map((l) => [l.id, l]));
const args = process.argv.slice(2), still = args.includes('still'), only = args.filter((a) => a !== 'still'), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const clock = () => { let now = performance.now(); const raf = []; performance.now = () => now; window.requestAnimationFrame = (f) => raf.push(f); const real = window.setTimeout, q = []; window.setTimeout = (f, ms = 0, ...a) => (window.__virtual ? q.push([now + ms, f]) : real(f, ms, ...a)); Math.random = ((s) => () => ((s = (s * 16807) % 2147483647) / 2147483647))(4242);
  window.__step = (dt) => { now += dt * 1000; for (let i = q.length - 1; i >= 0; i--) if (q[i][0] <= now) q.splice(i, 1)[0][1](); raf.splice(0).forEach((f) => f(now)); }; };

const APP = {
  cliff: { hash: '#/q/cliff', plan(a) { const { b1, b2, b3, b4, b5, b6, b7, b8, b9, b10 } = line, pts = [[420, 232], [500, 228], [600, 233], [700, 229], [770, 232], [800, 262], [806, 380], [803, 560], [810, 720], [806, 846]], par = Array.from({ length: 16 }, (_, i) => { const t = (i / 15) * 1.43; return [420 + 310 * t, 850 - (10 - 4.9 * t * t) * 62]; });
    a.go(0, [700, 420]); a.go(b1.e - 1.1, a.st(pts[0]), 0.8); a.draw(b1.e - 0.1, pts, 1.7); a.tap(b2.s + 0.25, '[data-act=fit]', 0.45);
    a.tap(b4.s - 0.1, '[data-act=tour]', 0.6); a.tap(b5.s - 0.35, '[data-act=step]', 0.4); a.tap(b6.s - 0.35, '[data-act=step]', 0.4); a.tap(b7.s - 0.35, '[data-act=step]', 0.4);
    a.dial(b7.s + 2.0, 3.0); a.tap(b8.s - 0.1, '[data-act=truth]', 0.5); a.tap(b9.s - 0.1, '[data-act=again]', 0.5); a.go(b9.e - 0.75, a.st(par[0]), 0.55); a.draw(b9.e - 0.1, par, 1.1); a.tap(b10.s - 0.15, '[data-act=fit]', 0.4); } },
  road: { hash: '#/u/string_curve_720', plan(a) { a.go(0, [1000, 620]); } },
  station: { hash: '#/u/drop_mass_150', before: async (p) => { await p.click('[data-act=step]'); }, plan(a) { a.go(0, [1000, 620]); } },
  teach: { hash: '#/teach', before: async (p) => { await p.waitForFunction(() => document.querySelector('.room p')?.textContent.startsWith('Phones'), { timeout: 60000, polling: 300 }); await p.evaluate(() => { window.__virtual = true; }); }, plan(a) { const { e1, e2, e3 } = line; a.go(0, [760, 420]); a.tap(e1.s + 1.6, '[data-act=sample]', 0.8); a.go(e3.s - 0.4, [1130, 760], 0.8); a.tap(e3.s + 2.9, '[data-run]', 0.7); } },
  lang: { hash: '#/q/drop', plan(a) { const { f1 } = line; a.go(0, [900, 300]); a.tap(f1.s + 1.0, '[data-act=lang]', 0.7); } },
};

async function record(b, seg) {
  const { name, from, to } = seg, app = APP[name], n0 = Math.round(from * FPS), n1 = Math.round(to * FPS), p = await b.newPage(); p.on('pageerror', (e) => console.log('PAGE ERROR', name, e.message));
  await p.setViewport(app ? { width: 1440, height: 810, deviceScaleFactor: 4 / 3 } : { width: 1920, height: 1080 }); await p.evaluateOnNewDocument(clock);
  await p.evaluateOnNewDocument((cues) => { window.CUES = cues; try { localStorage.wvLang = 'en'; localStorage.wvSound = 'off'; } catch {} }, Object.fromEntries(TL.lines.filter((l) => l.seg === name).map((l) => [l.id, l.s - from])));
  await p.goto(URL + (app ? app.hash : 'video/cards.html#' + name)); await wait(500); await p.evaluate(() => document.fonts.ready.then(() => 1)); for (let i = 0; i < 3; i++) await p.evaluate(() => __step(0.001));
  const jobs = []; let cur = [700, 400];
  if (app) {
    await app.before?.(p);
    await p.evaluate(() => { const d = document.createElement('div'); d.id = 'cur'; d.style.cssText = 'position:fixed;left:0;top:0;z-index:99;pointer-events:none;width:34px;height:44px'; d.innerHTML = '<svg viewBox="0 0 34 44"><path d="M3 3v32l8-7 6 13 7-3-6-13h11z" fill="#14213a" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></svg>'; document.body.append(d); });
    const spot = (xy) => p.evaluate(([x, y]) => { const c = document.querySelector('#c'), r = c.getBoundingClientRect(), d = c.width / r.width, s = Math.min(c.width / 1600, c.height / 1000); return [r.left + (x * s + (c.width - 1600 * s) / 2) / d, r.top + (y * s + (c.height - 1000 * s) / 2) / d]; }, xy);
    const mid = async (sel) => { const e = await p.waitForSelector(sel, { timeout: 3000 }), r = await e.boundingBox(); return [r.x + r.width * 0.72, r.y + r.height * 0.72]; };
    const ez = (k) => k * k * (3 - 2 * k), glide = async (j, t, target) => { j.a ||= [...cur]; j.b ||= await target(); const k = ez(Math.min(1, (t - j.t) / j.d)); cur = [j.a[0] + (j.b[0] - j.a[0]) * k, j.a[1] + (j.b[1] - j.a[1]) * k]; await p.mouse.move(...cur); };
    const add = (t, d, run) => jobs.push({ t, d: d || 0.001, run });
    app.plan({ st: (xy) => ({ stage: xy }), go: (t, xy, d = 0) => add(t || from, d, (j, t) => glide(j, t, () => (xy.stage ? spot(xy.stage) : xy))),
      tap: (t, sel, d) => { add(t - d, d, (j, t) => glide(j, t, () => mid(sel))); add(t, 0, async () => { await mid(sel); await p.mouse.down(); await p.mouse.up(); }); },
      draw: (t, pts, d) => { add(t, d, async (j, t) => { j.pts ||= await Promise.all(pts.map(spot)); if (!j.on) { j.on = 1; cur = j.pts[0]; await p.mouse.move(...cur); await p.mouse.down(); } const k = Math.min(1, (t - j.t) / j.d) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(k)), f = k - i; const next = [j.pts[i][0] + (j.pts[i + 1][0] - j.pts[i][0]) * f, j.pts[i][1] + (j.pts[i + 1][1] - j.pts[i][1]) * f]; await p.mouse.move(...next, { steps: 3 }); cur = next; if (t >= j.t + j.d) await p.mouse.up(); }); },
      dial: (t, d) => { add(t - 0.7, 0.6, (j, t) => glide(j, t, async () => { const r = await (await p.$('#dial')).boundingBox(), v = await p.$eval('#dial', (e) => e.value / e.max); return [r.x + 21 + (r.width - 42) * v, r.y + r.height / 2]; }));
        add(t, d, async (j, t) => { if (j.end) return; if (!j.on) { j.on = 1; j.a = [...cur]; await p.mouse.down(); } const r = await (await p.$('#dial'))?.boundingBox(); if (!r) { j.end = 1; return p.mouse.up(); } const k = ez(Math.min(1, (t - j.t) / j.d)); cur = [j.a[0] + (r.x + 10 - j.a[0]) * k, j.a[1]]; await p.mouse.move(...cur); if (t >= j.t + j.d) { j.end = 1; await p.mouse.up(); } }); } });
  }
  let ff; if (!still) ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', FPS, '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', FPS, `work/${name}.mp4`]);
  for (let f = n0; f < n1; f++) { const t = f / FPS;
    for (const j of jobs) if (!j.over && t >= j.t) { await j.run(j, t); if (t >= j.t + j.d) j.over = 1; }
    await p.evaluate((dt, xy) => { __step(dt); const c = document.getElementById('cur'); if (c) c.style.transform = `translate(${xy[0] - 3}px,${xy[1] - 3}px)`; }, 1 / FPS, cur);
    if (still && (f - n0) % (FPS * 2) !== FPS) continue; const shot = await p.screenshot({ type: 'jpeg', quality: still ? 60 : 93, optimizeForSpeed: true });
    if (still) fs.writeFileSync(`work/still-${name}-${String(f).padStart(5, '0')}.jpg`, shot); else if (!ff.stdin.write(shot)) await new Promise((r) => ff.stdin.once('drain', r)); }
  if (ff) { const end = new Promise((r) => ff.on('close', r)); ff.stdin.end(); await end; } await p.close(); console.log('done', name, n1 - n0, 'frames');
}
const list = TL.segs.filter((s) => !only.length || only.includes(s.name)).sort((a, b) => b.to - b.from - a.to + a.from);
await Promise.all(Array.from({ length: 4 }, async () => { const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio'] }); while (list.length) await record(b, list.shift()); }));

process.exit(0); // Chrome can be slow to close
