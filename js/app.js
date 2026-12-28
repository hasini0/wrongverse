import { FITS, NEWTON, makeLaw, keyOf, encode, decode, cliffTrace, stringTrace, spaceTrace, dropFraction, resample, pathLength, CLIFF } from './law.js';
import { SCENES, MAP, QBG, drawQuestion } from './scenes.js';
import { C, line, disc, text } from './art.js';
import { Q, FAM, L, getLang, setLang, caption, tourOf, knotLabels, num } from './words.js';
import { play, soundOn, toggleSound } from './sound.js';
import * as room from './classroom.js';
import qrcode from '../vendor/qrcode.mjs';

const $ = (s) => document.querySelector(s), cv = $('#c'), ctx = cv.getContext('2d'), panel = $('#panel'), page = $('#page'), over = $('#over'), stage = $('#stage');
const esc = (s) => String(s).replace(/[&<>"']/g, (m) => `&#${m.charCodeAt(0)};`);
const ORDER = ['cliff', 'string', 'space', 'drop'];
let saved = {}; try { saved = JSON.parse(localStorage.wvVerses || '{}'); } catch {}
const save = () => { try { localStorage.wvVerses = JSON.stringify(saved); } catch {} };

// ---------- view state ----------
let V = { mode: 'ask', q: 'cliff' }, t0 = 0, now = 0, tf = { s: 1, x: 0, y: 0 }, klass = null, me = null;
const age = () => now - t0;
const enter = (o) => { V = { ...V, ...o }; t0 = now; paint(); };

// ---------- stage ----------
function size() { const d = Math.min(devicePixelRatio || 1, 2), r = stage.getBoundingClientRect(); cv.width = Math.max(1, r.width * d); cv.height = Math.max(1, r.height * d); const s = Math.min(cv.width / (r.width < 700 ? 1360 : 1600), cv.height / 1000); /* phones trim the empty edges */ tf = { s, x: (cv.width - 1600 * s) / 2, y: (cv.height - 1000 * s) / 2, d }; if (V && !stage.hidden) draw(0); }
new ResizeObserver(size).observe(stage);
function begin(c, w, h, bg, f) { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = bg; c.fillRect(0, 0, w, h); c.setTransform(f.s, 0, 0, f.s, f.x, f.y); }

function frame(ms) {
  const n = ms / 1000, dt = Math.min(0.05, Math.max(0, n - now)); now = n; V.t = (V.t || 0) + dt;
  if (!stage.hidden) draw(dt);
  requestAnimationFrame(frame);
}
function draw(dt) {
  const m = V.mode, a = age();
  if (V.scene && (m === 'tour' || m === 'repair')) { V.acc = (V.acc || 0) + dt; while (V.acc > 1 / 120) { V.scene.step(1 / 120); V.acc -= 1 / 120; } begin(ctx, cv.width, cv.height, SCENES[V.sid].bg, tf); V.scene.draw(ctx, V.sid === 'knot' ? knotLabels() : null); return; }
  begin(ctx, cv.width, cv.height, QBG[V.q], tf);
  if (m === 'ask') drawQuestion(ctx, V.q, { t: a, stroke: V.stroke, dots: V.dots, frac: V.frac, placed: true, hold: !!V.stroke || !!V.drawing });
  if (m === 'law') { const r = V.run ||= { L: V.fit.law, col: V.q === 'space' ? '#fff' : C.ink, ball: V.q === 'drop' ? C.sun : C.coral }; r.t = ((a) % 4.6) - 0.7; r.mood = V.fit.family === 'newton' ? 0 : 1; drawQuestion(ctx, V.q, { t: a, stroke: V.stroke, runs: [r] }); }
  if (m === 'truth') { const [x, y] = V.runs ||= [{ L: V.fit.law, col: FAM[V.fit.family].col, ball: FAM[V.fit.family].col, mood: 1, dy: 70, dx: 480 }, { L: NEWTON, col: V.q === 'space' ? '#fff' : C.ink, ball: C.coral, mood: 0, dy: -70, dx: 0 }]; x.t = y.t = (a % 4.6) - 0.7; drawQuestion(ctx, V.q, { t: a, runs: [x, y] }); }
  if (m === 'teach') { drawQuestion(ctx, V.q, { t: 9, hold: true, runs: V.q === 'drop' ? [{ L: NEWTON, t: -1 }] : [], placed: false }); drawWall(); }
}

// ---------- drawing input ----------
const at = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) * tf.d - tf.x) / tf.s, ((e.clientY - r.top) * tf.d - tf.y) / tf.s]; };
cv.addEventListener('pointerdown', (e) => { if (V.mode !== 'ask') return; cv.setPointerCapture(e.pointerId); const p = at(e); V.drawing = true;
  if (MAP[V.q].from) { V.stroke = [MAP[V.q].from(p)]; V.err = 0; }
  if (V.q === 'space') { const x = Math.max(0, (p[0] - MAP.space.x0) / MAP.space.d), d = V.dots || []; if (d.length < 4) { V.dots = [...d, Math.max(x, d.at(-1) ?? 0)]; play('tap'); paint(); } }
  if (V.q === 'drop') moveLight(p); });
cv.addEventListener('pointermove', (e) => { if (!V.drawing || V.mode !== 'ask') return; const p = at(e); if (MAP[V.q].from) { const w = MAP[V.q].from(p), l = V.stroke.at(-1); if (Math.hypot(w[0] - l[0], w[1] - l[1]) > (V.q === 'cliff' ? 0.12 : 0.03)) V.stroke.push(V.q === 'cliff' ? [w[0], Math.max(0, w[1])] : w); } if (V.q === 'drop') moveLight(p); });
const lift = () => { if (!V.drawing) return; V.drawing = false; if (V.stroke && pathLength(V.stroke) < (V.q === 'cliff' ? 3 : 0.8)) V.stroke = null; paint(); };
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
function moveLight(p) { V.frac = Math.max(0, Math.min(1, (p[1] - MAP.drop.y0) / (MAP.drop.y1 - MAP.drop.y0))); V.placedLight = true; }

const raw = () => (V.q === 'drop' ? V.frac : V.q === 'space' ? V.dots : V.stroke && resample(V.stroke, Math.min(60, V.stroke.length)).map((p) => p.map((v) => +v.toFixed(3))));
const ready = () => (V.q === 'drop' ? V.placedLight : V.q === 'space' ? V.dots?.length === 4 : !!V.stroke);

// Ready-made answers for anyone who cannot or would rather not draw.
const PICKS = { cliff: () => [{}, { wait: 1.1, spent: 1 }, { fall: 7 }, { drag: 6 }].map((l) => cliffTrace(makeLaw(l))), string: () => [{ curve: 0.75 }, {}, { out: 1.35 }].map((l) => stringTrace(makeLaw(l), 3)), space: () => [{ drag: 0.6 }, {}, { drag: 8 }].map((l) => spaceTrace(makeLaw(l))), drop: () => [0.12, 0.5, 1] };
function pickHtml() { const P = PICKS[V.q](); return `<div class="picks" role="group" aria-label="${L('Pick an answer instead', 'Chọn thay vì vẽ')}">${P.map((p, i) => { if (V.q === 'drop') return `<button class="pick words" data-pick="${i}">${[L('Barely moved', 'Gần như chưa rơi'), L('Halfway down', 'Nửa đường'), L('Landing too', 'Cũng chạm đất')][i]}</button>`; if (V.q === 'space') return `<button class="pick words" data-pick="${i}">${[L('Slowing down', 'Chậm dần'), L('Same speed', 'Tốc độ như cũ'), L('Stops at once', 'Dừng ngay')][i]}</button>`; const b = V.q === 'cliff' ? [-1, -1, 12, 12] : [-1.3, -4, 4.8, 4.8]; const pts = p.map(([x, y]) => `${x.toFixed(2)},${(V.q === 'cliff' ? 10 - y : y).toFixed(2)}`).join(' '); return `<button class="pick" data-pick="${i}" aria-label="${L('Path', 'Đường')} ${i + 1}"><svg viewBox="${b.join(' ')}"><polyline points="${pts}" fill="none" stroke="#14213a" stroke-width="${V.q === 'cliff' ? 0.7 : 0.26}" stroke-linecap="round"/><circle cx="0" cy="${V.q === 'cliff' ? 0 : -1}" r="${V.q === 'cliff' ? 1 : 0.38}" fill="#ff5638"/></svg></button>`; }).join('')}</div>`; }

// ---------- panel ----------
const btn = (act, label, cls = 'go') => `<button class="${cls}" data-act="${act}">${label}</button>`;
const say = (h, p = '', x = '') => `<div class="say">${x}<h1>${h}</h1>${p ? `<p>${p}</p>` : ''}</div>`;
function paint() {
  const m = V.mode, f = V.fit?.family, F = FAM[f];
  document.body.classList.toggle('teach', m === 'teach'); stage.classList.toggle('draw', m === 'ask');
  const onPage = m === 'verses' || m === 'join'; stage.hidden = panel.hidden = onPage; page.hidden = !onPage;
  document.documentElement.style.setProperty('--fam', F?.col || C.coral); over.innerHTML = ''; paintBar();
  if (m === 'ask') {
    const again = V.again ? L('Draw it again. ', 'Vẽ lại nhé. ') : '';
    const how = V.err ? `<span class="err">${V.err === 'short' ? L('Keep going until the ball lands.', 'Hãy vẽ tiếp đến khi bóng chạm đất.') : V.q === 'space' ? L('Speeding up with the engine off? Try again.', 'Tắt động cơ mà lại tăng tốc? Thử lại nhé.') : L('No universe we know moves like that. Try one clean line.', 'Không vũ trụ nào chuyển động như vậy. Thử một nét gọn gàng.')}</span>` : Q[V.q].how();
    panel.innerHTML = say(again + Q[V.q].ask(), how) + `<div class="acts">${V.picking ? pickHtml() : ready() ? btn('clear', L('Redo', 'Vẽ lại'), 'quiet') + btn('fit', L('That’s my answer', 'Đây là câu trả lời'), 'go hot') : btn('pick', L('Pick an answer instead', 'Chọn thay vì vẽ'), 'quiet')}</div>`;
  }
  if (m === 'law') panel.innerHTML = f === 'newton'
    ? say(V.again ? L('That’s our universe. You fixed it.', 'Đúng là vũ trụ của chúng ta. Bạn đã sửa được nó.') : L('You drew our universe.', 'Bạn đã vẽ đúng vũ trụ của chúng ta.'), V.again ? FAM[saved[V.q]?.f || 'wait'].why() : L('Your line is what really happens. Plenty of people draw something else. Want to see the universe they live in?', 'Nét vẽ của bạn đúng như thực tế. Nhiều người vẽ khác hẳn. Muốn xem vũ trụ của họ không?')) + `<div class="acts">${V.again ? '' : btn('peek', L('Break it anyway', 'Cứ phá thử xem'), 'quiet')}${btn('next', nextLabel())}</div>`
    : `<div class="say"><div class="law"><h1>${L('You just invented a law:', 'Bạn vừa phát minh một định luật:')} ${F.name()}</h1><span class="eq">${F.eq(V.fit.law)}</span></div><p>${F.says(V.fit.law)} ${fitNote()}</p></div><div class="acts">${btn('tour', L('Run a universe on it', 'Chạy cả vũ trụ theo luật này'), 'go hot')}</div>`;
  if (m === 'tour') { const [h, p] = caption(V.sid, f, V.fit.law), list = tourOf(V.q, f, V.fit.law); panel.innerHTML = say(h, p, `<div class="dots">${list.map((_, i) => `<i class="${i <= V.i ? 'on' : ''}"></i>`).join('')}</div>`) + `<div class="acts">${btn('step', V.i < list.length - 1 ? L('What else breaks?', 'Còn gì hỏng nữa?') : L('Repair the universe', 'Sửa lại vũ trụ'), 'go')}</div>`; over.innerHTML = `<span class="chip"><i style="background:${F.col}"></i>${esc(V.owner ? V.owner + ': ' : '')}${F.name()}</span>`; }
  if (m === 'repair') { const k = keyOf(f), top = Math.max(F.max, Math.abs(V.fit.law[k])); panel.innerHTML = V.healed
      ? say(L('The universe holds together.', 'Vũ trụ đã yên ổn trở lại.'), f === 'fall' ? L('Speed is free to build up again. That is what gravity does.', 'Tốc độ lại được tự do tăng dần. Đó chính là việc trọng lực làm.') : L('It only works when your extra rule is exactly zero. Now see why.', 'Nó chỉ ổn khi quy tắc bạn thêm vào bằng đúng không. Giờ hãy xem vì sao.')) + `<div class="acts">${btn('truth', L('Show me why', 'Cho tôi xem vì sao'), 'go hot')}</div>`
      : `<div class="say" style="flex:1"><h1>${L('Turn your law down until the universe works.', 'Giảm định luật của bạn cho đến khi vũ trụ hoạt động.')}</h1><div class="dial" style="margin-top:12px"><label for="dial"><span>${F.dial()}</span><span class="val">${F.eq(V.live)}</span></label><input id="dial" type="range" min="0" max="${top}" step="${top / 200}" value="${Math.abs(V.live[k])}"></div></div>`; }
  if (m === 'truth') { const c = FAM[f].col; panel.innerHTML = say(f === 'fall' ? L('Falling speeds up all the way down.', 'Rơi càng lúc càng nhanh.') : V.q === 'cliff' ? L('Gravity never waits, and forward motion never stops.', 'Trọng lực không chờ, và chuyển động tới không dừng.') : V.q === 'string' ? L('No string, no turn. It leaves in a straight line.', 'Không còn dây, không còn rẽ. Bóng bay thẳng.') : V.q === 'space' ? L('With nothing to slow it, the ship never slows.', 'Không gì cản lại, con tàu không bao giờ chậm.') : L('They land together.', 'Chúng chạm đất cùng lúc.'), F.why()) + `<div class="acts">${btn('again', klass?.role === 'teacher' && V.owner ? L('Back to the class', 'Về lại lớp') : L('Draw it again', 'Vẽ lại'), 'go hot')}</div>`; over.innerHTML = `<span class="chip"><i style="background:${c}"></i>${L('Your universe', 'Vũ trụ của bạn')}</span><span class="chip"><i style="background:${V.q === 'space' ? '#fff;border:2px solid #14213a' : C.ink}"></i>${L('Ours', 'Của chúng ta')}</span>`; }
  if (m === 'teach') paintTeach();
  if (m === 'verses') paintVerses();
  if (m === 'join') { page.innerHTML = `<div class="join"><h1>${L('Join your class', 'Vào lớp học')}</h1><p>${L('Type the code on your teacher’s screen. A nickname is enough.', 'Nhập mã trên màn hình của thầy cô. Chỉ cần biệt danh.')}</p><form><label for="code">${L('Class code', 'Mã lớp')}</label><input id="code" maxlength="4" autocomplete="off" value="${esc(V.code || '')}" required pattern="[A-Za-z0-9]{4}"><label for="nick">${L('Nickname', 'Biệt danh')}</label><input id="nick" maxlength="18" autocomplete="off" required><button class="go hot">${L('Join', 'Vào lớp')}</button></form></div>`; page.querySelector('form').onsubmit = (e) => { e.preventDefault(); joinClass($('#code').value.toUpperCase(), $('#nick').value.trim()); }; (V.code ? $('#nick') : $('#code')).focus(); }
}
function fitNote() { if (V.q === 'cliff') { const cm = Math.max(1, Math.round(V.fit.err * 100)); return L(`On average it stays within ${cm} cm of your 10 m line.`, `Trung bình chỉ lệch ${cm} cm so với nét vẽ cao 10 m của bạn.`); } if (V.q === 'drop') return L('Worked out from where you put the ball.', 'Tính từ vị trí bạn đặt quả bóng.'); return L('Worked out from your line.'.replace('line', V.q === 'space' ? 'four taps' : 'line'), V.q === 'space' ? 'Tính từ bốn điểm bạn chạm.' : 'Tính từ nét vẽ của bạn.'); }
const nextQ = () => ORDER[(ORDER.indexOf(V.q) + 1) % 4];
const nextLabel = () => (klass?.role === 'student' ? L('Done', 'Xong') : V.q === 'drop' ? L('See my universes', 'Xem các vũ trụ của tôi') : L('Next question', 'Câu tiếp theo'));
function paintBar() {
  const on = (m) => (V.mode === m ? 'aria-current="true"' : '');
  $('#bar').innerHTML = `<a class="brand" href="#/"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="#ff5638"/><circle cx="21" cy="27" r="9" fill="#fff"/><circle cx="43" cy="27" r="9" fill="#fff"/><circle cx="23" cy="27" r="4.5" fill="#14213a"/><circle cx="45" cy="27" r="4.5" fill="#14213a"/><ellipse cx="32" cy="47" rx="5.5" ry="8" fill="#14213a"/></svg>Wrongverse</a><a class="quiet" href="#/verses" ${on('verses')}>${L('My universes', 'Vũ trụ của tôi')}</a><a class="quiet wide" href="#/teach" ${on('teach')}>${L('For teachers', 'Cho giáo viên')}</a><button class="quiet wide" data-act="sound" aria-pressed="${soundOn()}">${soundOn() ? L('Sound on', 'Bật tiếng') : L('Sound off', 'Tắt tiếng')}</button><button class="quiet" data-act="lang" lang="${getLang() === 'vi' ? 'en' : 'vi'}"><span class="long">${getLang() === 'vi' ? 'English' : 'Tiếng Việt'}</span><span class="short" aria-hidden="true">${getLang() === 'vi' ? 'EN' : 'VI'}</span></button>`;
}

// ---------- actions ----------
const load = (sid, law) => ({ sid, scene: SCENES[sid].make(law), acc: 0 });
const fresh = (q, o = {}) => ({ q, stroke: null, dots: null, frac: 0, placedLight: false, fit: null, run: null, runs: null, picking: false, err: 0, healed: false, again: false, owner: '', scene: null, ...o });
function doFit() {
  const r = raw(), fit = FITS[V.q](r);
  if (!fit.family) { play('no'); return enter({ err: fit.why === 'short' ? 'short' : 1, stroke: null, dots: null, picking: false }); }
  const ok = fit.family === 'newton';
  if (V.again) { klass?.role === 'student' && klass.link.send({ type: 'again', q: V.q, ok }); if (ok && saved[V.q]) { saved[V.q].fixed = true; save(); } }
  else { klass?.role === 'student' && klass.link.send({ type: 'answer', q: V.q, raw: r }); saved[V.q] = { f: fit.family, l: fit.law, fixed: ok }; save(); }
  play(ok ? 'heal' : 'law'); enter({ mode: 'law', fit, run: null, runs: null });
}
const tourAt = (i) => { const sid = tourOf(V.q, V.fit.family, V.fit.law)[i]; play('whoosh'); enter({ mode: 'tour', i, ...load(sid, V.fit.law) }); };
const ACT = {
  clear: () => enter({ stroke: null, dots: null, frac: 0, placedLight: false }), pick: () => enter({ picking: true }), fit: doFit,
  tour: () => tourAt(0),
  step: () => { const list = tourOf(V.q, V.fit.family, V.fit.law); if (V.i < list.length - 1) return tourAt(V.i + 1); const live = makeLaw(V.fit.law), k = keyOf(V.fit.family); live[k] = Math.abs(live[k]); enter({ mode: 'repair', live, healed: false, ...load(V.sid, live) }); },
  truth: () => enter({ mode: 'truth', runs: null }), again: () => klass?.role === 'teacher' && V.owner ? go('teach') : (V.owner && !klass ? go('') : enter({ mode: 'ask', ...fresh(V.q, { again: true }) })),
  peek: () => { const f = { cliff: ['wait', { wait: 1.2, spent: 1 }], string: ['curve', { curve: 0.7 }], space: ['tired', { drag: 0.6 }], drop: ['mass', { mass: 0.3 }] }[V.q]; V.fit = { q: V.q, family: f[0], law: makeLaw(f[1]), err: 0 }; tourAt(0); },
  next: () => { if (klass?.role === 'student') return go('verses'); if (V.q === 'drop') return go('verses'); go('q/' + nextQ()); },
  sound: () => { toggleSound(); paint(); }, lang: () => { setLang(getLang() === 'vi' ? 'en' : 'vi'); paint(); },
  sample: () => { V.answers = V.answers.filter((a) => !a.sample || a.q !== V.q); room.sampleClass(V.q).forEach((m, i) => setTimeout(() => V.mode === 'teach' && receive(m), i * 70)); },
  copyjoin: () => copy(joinUrl()),
};
document.addEventListener('click', (e) => { const b = e.target.closest('[data-act],[data-pick],[data-share],[data-q],[data-run]'); if (!b) return;
  if (b.dataset.act) ACT[b.dataset.act]?.();
  if (b.dataset.pick) { const p = PICKS[V.q]()[b.dataset.pick]; if (V.q === 'space') V.dots = p; else if (V.q === 'drop') { V.frac = p; V.placedLight = true; } else V.stroke = p; doFit(); }
  if (b.dataset.share) copy(location.href.split('#')[0] + '#/u/' + b.dataset.share);
  if (b.dataset.q && V.mode === 'teach') { V.q = b.dataset.q; klass.link.send({ type: 'question', q: V.q }); paint(); }
  if (b.dataset.run) runClassLaw(b.dataset.run); });
document.addEventListener('input', (e) => { if (e.target.id !== 'dial' || V.healed) return; const k = keyOf(V.fit.family); let v = +e.target.value; if (v < +e.target.max * 0.04) v = 0; V.live[k] = v; document.querySelector('.val').innerHTML = FAM[V.fit.family].eq(V.live); if (V.scene.dead) V.scene.reset(); if (!v) { V.scene.reset(); play('heal'); enter({ healed: true }); } });
function toast(s) { $('#toast')?.remove(); const d = document.createElement('div'); d.id = 'toast'; d.role = 'status'; d.textContent = s; document.body.append(d); setTimeout(() => d.remove(), 2600); }
async function copy(s) { try { await navigator.clipboard.writeText(s); toast(L('Link copied', 'Đã chép liên kết')); } catch { prompt(L('Copy this link', 'Chép liên kết này'), s); } }

// ---------- my universes ----------
function paintVerses() {
  const got = ORDER.filter((q) => saved[q]);
  page.innerHTML = `<h1>${L('Universes you have made', 'Những vũ trụ bạn đã tạo')}</h1><p>${got.length ? L('Every wrong idea is a place. Share one and let a friend try to live there.', 'Mỗi ý tưởng sai là một thế giới. Chia sẻ để bạn bè thử sống ở đó.') : L('None yet. Answer a question and yours will appear here.', 'Chưa có gì. Trả lời một câu hỏi và vũ trụ của bạn sẽ hiện ở đây.')}</p><div class="verses">${ORDER.map((q) => { const s = saved[q], F = s && FAM[s.f]; return `<article class="verse"><canvas data-thumb="${q}" width="960" height="480"></canvas><div><span><h2>${s ? F.name() : Q[q].name()}</h2><p>${s ? (s.f === 'newton' ? L('Right first time', 'Đúng ngay lần đầu') : s.fixed ? L('Repaired', 'Đã sửa') : L('Still broken', 'Vẫn còn hỏng')) : L('Not visited yet', 'Chưa ghé thăm')}</p></span><span class="acts">${s && s.f !== 'newton' ? `<button class="quiet" data-share="${encode(q, s.f, s.l)}">${L('Copy link', 'Chép liên kết')}</button>` : ''}<a class="go" href="#/q/${q}">${s ? L('Play again', 'Chơi lại') : L('Draw it', 'Vẽ thử')}</a></span></div></article>`; }).join('')}</div>`;
  page.querySelectorAll('[data-thumb]').forEach((el) => { const q = el.dataset.thumb, s = saved[q], c = el.getContext('2d'), f = { s: 0.6, x: 0, y: -70 }; if (s && s.f !== 'newton') { const sid = tourOf(q, s.f, s.l)[0], sc = SCENES[sid].make(makeLaw(s.l)); for (let i = 0; i < 250; i++) sc.step(1 / 120); begin(c, 960, 480, SCENES[sid].bg, f); sc.draw(c, null); } else { begin(c, 960, 480, QBG[q], f); drawQuestion(c, q, { t: 1.4, hold: true, placed: true, runs: [] }); } });
}

// ---------- classroom ----------
const joinUrl = () => location.href.split('#')[0] + '#/join/' + klass.code;
function openClass() { if (klass?.role === 'teacher') return; klass?.link.close(); const code = room.newCode(); klass = { role: 'teacher', code, state: 'connecting' }; klass.link = room.host(code, { onMessage: receive, onState: (s) => { klass.state = s; if (V.mode === 'teach') paint(); }, hello: () => ({ type: 'question', q: V.q }) }); V.answers = []; V.people = new Map(); V.after = []; }
function receive(m) {
  V.people.set(m.id, m.name); 
  if (m.type === 'answer') { const fit = FITS[m.q](m.raw); V.answers = V.answers.filter((a) => a.id !== m.id || a.q !== m.q); V.answers.push({ ...m, family: fit.family || 'none', law: fit.law, born: now }); play('tap'); }
  if (m.type === 'again') { V.after = V.after.filter((a) => a.id !== m.id || a.q !== m.q); V.after.push(m); }
  if (V.mode === 'teach') paint();
}
const colour = (f) => FAM[f]?.col || '#8794ad';
function drawWall() {
  const list = V.answers.filter((a) => a.q === V.q);
  list.forEach((a, i) => { const k = Math.min(1, (now - a.born) / 0.7), col = a.family === 'newton' ? (V.q === 'space' ? '#ffffff' : C.ink) : colour(a.family); ctx.globalAlpha = V.focus && V.focus !== a.family ? 0.12 : 0.8;
    if (V.q === 'cliff' || V.q === 'string') { const p = a.raw.map(MAP[V.q].to); line(ctx, p.slice(0, Math.max(2, Math.ceil(p.length * k))), col, 7); }
    if (V.q === 'space') { const y = 250 + (i % 24) * 25 + 8; a.raw.forEach((d, j) => disc(ctx, MAP.space.x0 + d * MAP.space.d * k, y, 9 - j, col)); line(ctx, [[MAP.space.x0, y], [MAP.space.x0 + a.raw[3] * MAP.space.d * k, y]], col, 3); }
    if (V.q === 'drop') { const y = MAP.drop.y0 + a.raw * k * (MAP.drop.y1 - MAP.drop.y0), x = MAP.drop.xl + 60 + (i % 24) * 22; disc(ctx, x, y, 14, col); }
    ctx.globalAlpha = 1; });
}
function paintTeach() {
  const list = V.answers.filter((a) => a.q === V.q), groups = {}; list.forEach((a) => (groups[a.family] ||= []).push(a)); const keys = Object.keys(groups).sort((a, b) => (b === 'newton') - (a === 'newton') || groups[b].length - groups[a].length), wrong = keys.filter((k) => FAM[k] && k !== 'newton').sort((a, b) => groups[b].length - groups[a].length), after = V.after.filter((a) => a.q === V.q);
  // Pair students who believe different things: they have something to argue about.
  const pool = keys.flatMap((k) => groups[k]).filter((a) => FAM[a.family]), half = Math.ceil(pool.length / 2), pairs = []; for (let i = 0; i + half < pool.length; i++) if (pool[i].family !== pool[i + half].family) pairs.push([pool[i], pool[i + half]]);
  const qr = qrcode(0, 'M'); qr.addData(joinUrl()); qr.make(); const n = qr.getModuleCount(); let d = ''; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
  const samples = list.some((a) => a.sample), scroll = panel.scrollTop;
  panel.innerHTML = `<div class="room"><svg viewBox="0 0 ${n} ${n}" role="img" aria-label="${L('QR code to join', 'Mã QR để vào lớp')}"><path d="${d}" fill="#14213a"/></svg><div><div class="big">${klass.code}</div><p>${klass.state === 'open' ? L('Phones can join now.', 'Điện thoại có thể vào lớp.') : klass.state === 'offline' ? L('No internet: only tabs on this computer can join.', 'Không có mạng: chỉ các tab trên máy này vào được.') : L('Opening the room…', 'Đang mở lớp…')}</p>${btn('copyjoin', L('Copy join link', 'Chép liên kết lớp'), 'quiet" style="margin-left:-14px')}</div></div>
  <div class="tabs" role="group" aria-label="${L('Question', 'Câu hỏi')}">${ORDER.map((q) => `<button class="quiet" data-q="${q}" aria-current="${q === V.q}">${Q[q].name()}</button>`).join('')}</div>
  ${list.length ? `<div><h1>${L(`${groups.newton?.length || 0} of ${list.length} live in our universe`, `${groups.newton?.length || 0}/${list.length} em sống trong vũ trụ của chúng ta`)}</h1>${samples ? `<p>${L('Includes a made-up sample class.', 'Có gồm lớp mẫu giả lập.')}</p>` : ''}</div>
  <div>${keys.map((k) => `<div class="group"><b>${FAM[k]?.name() || L('Unreadable', 'Không đọc được')}</b><b>${groups[k].length}</b><span><i style="width:${(groups[k].length / list.length) * 100}%;background:${colour(k)}"></i></span></div>`).join('')}</div>
  ${wrong.length ? `<button class="go hot" data-run="${wrong[0]}">${L('Run their biggest universe', 'Chạy vũ trụ phổ biến nhất')}</button>` : ''}
  ${after.length ? `<p><b>${L(`After the visit: ${after.filter((a) => a.ok).length} of ${after.length} redrew it right`, `Sau chuyến thăm: ${after.filter((a) => a.ok).length}/${after.length} em vẽ lại đúng`)}</b></p>` : ''}
  ${pairs.length ? `<div><h2>${L('Let these pairs argue', 'Cho các cặp này tranh luận')}</h2><div class="pairs">${pairs.slice(0, 12).map((p) => `<div>${p.map((a) => `<i style="background:${colour(a.family)}"></i>${esc(a.name)}`).join(` <em>${L('and', 'và')}</em> `)}</div>`).join('')}</div></div>` : ''}`
    : `<div><h1>${L('Waiting for the first line', 'Đang chờ nét vẽ đầu tiên')}</h1><p>${L('Students scan the code and draw on their phones. Every line lands on this wall, sorted by the law behind it.', 'Học sinh quét mã và vẽ trên điện thoại. Mỗi nét vẽ hiện trên bảng này, xếp theo định luật ẩn sau nó.')}</p></div>`}
  ${samples ? '' : btn('sample', L('Try it with a sample class', 'Thử với lớp mẫu'), list.length ? 'quiet' : 'go')}`;
  panel.scrollTop = scroll;
}
function runClassLaw(f) { const g = V.answers.filter((a) => a.q === V.q && a.family === f), k = keyOf(f), v = g.map((a) => a.law).sort((a, b) => a[k] - b[k])[Math.floor(g.length / 2)]; V.fit = { q: V.q, family: f, law: v, err: 0 }; V.owner = L(`${g.length} of you`, `${g.length} em trong lớp`); tourAt(0); }
function joinClass(code, name) { let id; try { id = sessionStorage.wvId ||= Math.random().toString(36).slice(2, 12).padEnd(8, '0'); } catch { id = Math.random().toString(36).slice(2, 12).padEnd(8, '0'); } me = { id, name }; klass?.link.close(); klass = { role: 'student', code, link: room.join(code, me, { onQuestion: (q) => { if (V.mode === 'join' || V.q !== q) { V.q = q; go('q/' + q); enter({ mode: 'ask', ...fresh(q) }); } }, onState: (s) => toast(s === 'open' ? L('You are in!', 'Bạn đã vào lớp!') : L('Can’t reach the class. Check the code.', 'Không vào được lớp. Kiểm tra lại mã.')) }) }; toast(L('Joining…', 'Đang vào…')); }

// ---------- routes ----------
const go = (h) => { if (location.hash === '#/' + h) route(); else location.hash = '#/' + h; };
function route() {
  const [a, b] = location.hash.replace(/^#\/?/, '').split('/');
  if (a === 'teach') { openClass(); return enter({ mode: 'teach', owner: '', scene: null }); }
  if (a === 'verses') return enter({ mode: 'verses' });
  if (a === 'join') return enter({ mode: 'join', code: (b || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 4).toUpperCase() });
  if (a === 'u') { const u = decode(b || ''); if (u) { V = { ...V, ...fresh(u.q, { owner: L('A friend’s universe', 'Vũ trụ của một người bạn') }), fit: { ...u, err: 0 } }; return tourAt(0); } }
  enter({ mode: 'ask', ...fresh(Q[b] ? b : 'cliff') });
}
addEventListener('hashchange', route);
// A link to the page we are already on fires no hashchange, but it should still take you back to its start.
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (a && a.getAttribute('href') === (location.hash || '#/')) route(); });
setLang(getLang()); size(); now = performance.now() / 1000; route(); requestAnimationFrame(frame);
document.fonts?.ready.then(() => V.mode === 'verses' && paint());
