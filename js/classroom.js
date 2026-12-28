// Live classroom. Phones talk straight to the teacher's screen over WebRTC (PeerJS introduces them),
// and tabs of the same browser use a BroadcastChannel, so there is no server that stores answers.
const PRE = 'wrongverse-hcm-';
const hasPeer = () => typeof window.Peer === 'function';
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => 'ACDEFHJKLMNPRTUVWXY3479'[b % 23]).join('');

// Nothing from the network is trusted: sizes, types and ranges are checked before use.
export function cleanAnswer(m) {
  const num = (v) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 60;
  if (!m || !['answer', 'again', 'hi'].includes(m.type) || typeof m.id !== 'string' || !/^[a-z0-9]{6,16}$/.test(m.id)) return null;
  const o = { type: m.type, id: m.id, name: String(m.name || '?').replace(/[\u0000-\u001f]/g, '').slice(0, 18) };
  if (m.type === 'hi') return o;
  if (!['cliff', 'string', 'space', 'drop'].includes(m.q)) return null; o.q = m.q;
  if (m.type === 'again') { o.ok = m.ok === true; return o; }
  const r = m.raw; 
  if (m.q === 'drop') { if (!num(r) || r < 0 || r > 1) return null; }
  else if (m.q === 'space') { if (!Array.isArray(r) || r.length !== 4 || !r.every(num)) return null; }
  else if (!Array.isArray(r) || r.length < 2 || r.length > 80 || !r.every((p) => Array.isArray(p) && p.length === 2 && p.every(num))) return null;
  o.raw = r; return o;
}

export function host(code, { onMessage, onState, hello }) {
  const bc = new BroadcastChannel(PRE + code), conns = new Set(); let peer;
  bc.onmessage = (e) => { if (e.data?.to !== 'host') return; const m = cleanAnswer(e.data.m); if (m) { onMessage(m); if (m.type === 'hi') bc.postMessage({ to: 'class', m: hello() }); } };
  // The public broker can be slow or drop out, so keep trying instead of giving up.
  let closed = false, tries = 0;
  const retry = () => { if (closed) return; onState('offline'); if (tries++ < 20) setTimeout(open, 4000); };
  function open() {
    if (closed) return;
    if (peer && !peer.destroyed) peer.destroy();
    const p = (peer = new window.Peer(PRE + code)); let lost = false;
    const drop = () => { if (!lost && p === peer) { lost = true; retry(); } };
    p.on('open', () => { tries = 0; onState('open'); }); p.on('disconnected', () => { if (!closed && p === peer && !p.destroyed) { try { p.reconnect(); } catch { drop(); } } }); p.on('error', (e) => { if (['network', 'server-error', 'socket-error', 'socket-closed', 'unavailable-id'].includes(e.type)) drop(); });
    p.on('connection', (c) => { if (conns.size > 80) return c.close(); conns.add(c); c.on('open', () => c.send(hello())); c.on('data', (d) => { const m = cleanAnswer(d); if (m) onMessage(m); }); c.on('close', () => conns.delete(c)); });
  }
  if (hasPeer()) open(); else onState('offline');
  return { send(m) { bc.postMessage({ to: 'class', m }); conns.forEach((c) => c.open && c.send(m)); }, close() { closed = true; bc.close(); peer?.destroy(); } };
}

export function join(code, me, { onQuestion, onState }) {
  const bc = new BroadcastChannel(PRE + code); let peer, conn, local = false; const queue = [];
  const got = (m) => { if (m?.type === 'question' && ['cliff', 'string', 'space', 'drop'].includes(m.q)) onQuestion(m.q); };
  bc.onmessage = (e) => { if (e.data?.to === 'class') { local = true; onState('open'); got(e.data.m); } };
  bc.postMessage({ to: 'host', m: { type: 'hi', ...me } });
  let closed = false, tries = 0, timer;
  const retry = () => { clearTimeout(timer); if (closed || local) return; if (tries++ < 8) timer = setTimeout(dial, 2500); else onState('offline'); };
  function dial() {
    if (closed || local) return; clearTimeout(timer);
    if (!hasPeer()) return onState('offline');
    if (!peer || peer.destroyed || peer.disconnected) { peer?.destroy(); peer = new window.Peer(); peer.on('open', call); peer.on('error', retry); } else call();
  }
  function call() {
    if (conn?.open) return;
    const c = (conn = peer.connect(PRE + code, { reliable: true }));
    c.on('open', () => { tries = 0; clearTimeout(timer); onState('open'); c.send({ type: 'hi', ...me }); queue.splice(0).forEach((m) => c.send(m)); });
    c.on('data', got); c.on('close', () => c === conn && retry());
  }
  setTimeout(dial, 500);
  return { send(m) { const x = { ...m, ...me }; if (local) bc.postMessage({ to: 'host', m: x }); else if (conn?.open) conn.send(x); else queue.push(x); }, close() { closed = true; clearTimeout(timer); bc.close(); peer?.destroy(); } };
}

// ---------- A sample class, so a teacher can try the wall alone ----------
import { makeLaw, cliffTrace, stringTrace, spaceTrace, resample } from './law.js';
const NAMES = ['An', 'Bình', 'Chi', 'Dũng', 'Giang', 'Hà', 'Huy', 'Khánh', 'Lan', 'Linh', 'Long', 'Mai', 'Minh', 'My', 'Nam', 'Ngọc', 'Nhi', 'Phúc', 'Quân', 'Thảo', 'Trang', 'Trí', 'Tú', 'Vy'];
export function sampleClass(q) {
  const g = () => Math.random() + Math.random() + Math.random() - 1.5, r = (a, b) => a + Math.random() * (b - a);
  const shaky = (pts, s) => { const a = g(), b = g(), k = 1 + g() * 0.1; const [x0, y0] = pts[0]; return resample(pts, 40).map(([x, y], i) => { const u = i / 40, w = s * Math.min(1, 5 * u); return [x0 + (x - x0) * k + w * a * Math.sin(5 * u + b), y0 + (y - y0) * k + w * b * Math.sin(6 * u + a)]; }); };
  return NAMES.map((name, i) => { const id = 'sample' + String(i).padStart(2, '0'), x = i / NAMES.length; let raw;
    if (q === 'cliff') raw = shaky(cliffTrace(makeLaw(x < 0.29 ? {} : x < 0.62 ? { wait: r(0.7, 1.8), spent: 1 } : x < 0.8 ? { fall: r(5, 11) } : { drag: r(1.5, 6) })), 0.35).map(([a, b]) => [a, Math.max(0, b)]);
    if (q === 'string') raw = shaky(stringTrace(makeLaw(x < 0.38 ? {} : x < 0.75 ? { curve: r(0.4, 1) } : { out: r(0.6, 1.5) }), r(2.4, 3.8)), 0.06);
    if (q === 'space') raw = spaceTrace(makeLaw(x < 0.34 ? {} : { drag: r(0.25, 1.4) })).map((d) => d + g() * 0.03);
    if (q === 'drop') raw = x < 0.42 ? 1 : r(0.12, 0.85);
    return { type: 'answer', id, name, q, raw, sample: true }; });
}
