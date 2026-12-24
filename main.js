// Small helpers: icons, search, opening hours, contact links.
const P = {
  phone: 'M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',
  chat: 'M20.5 12a8.5 8.5 0 0 1-12.3 7.6L3.5 20.5l1-4.4A8.5 8.5 0 1 1 20.5 12z',
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18',
  pin: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M20 20l-3.6-3.6',
  sliders: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4M9 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4',
  check: 'M5 12.5l4.5 4.5L19 7.5', x: 'M6 6l12 12M18 6L6 18', back: 'M15 6l-6 6 6 6', next: 'M9 6l6 6-6 6', down: 'M6 9l6 6 6-6',
  up: 'M12 4v11M7.5 8.5L12 4l4.5 4.5M4.5 15.5V19a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-3.5',
  list: 'M9 6h11M9 12h11M9 18h11M4.5 6h.1M4.5 12h.1M4.5 18h.1',
  star: 'M12 4l2.4 5 5.4.7-4 3.8 1 5.4-4.8-2.7-4.8 2.7 1-5.4-4-3.8 5.4-.7z',
  chart: 'M4 20h16M7 16v-5M12 16V6M17 16v-8', note: 'M5 4h10l4 4v12H5zM15 4v4h4M8.5 12.5h7M8.5 16h5',
  bldg: 'M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16M15 9h4a1 1 0 0 1 1 1v11M3 21h18M8 8h3M8 12h3M8 16h3'
};
const ic = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[k]}"/></svg>`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const $ = q => document.querySelector(q);
D.forEach((c, i) => { c.i = i; c.st = ''; c.note = ''; c.ago = null; });

const ST = { c: 'Client', p: 'Not yet', '': 'Unmarked' };
const AREAS = ['Orchard', 'Novena', 'CBD & Marina', 'East', 'West', 'North & North-East', 'Chains'];
let dow = 0, now = 0;
const tm = m => `${(m / 60 | 0) % 12 || 12}${m % 60 ? ':' + String(m % 60).padStart(2, '0') : ''}${m >= 720 ? 'pm' : 'am'}`;
function open(c) {
  const v = c.wk && c.wk[dow];
  if (v == null) return { k: 'u', t: c.h ? 'See hours' : 'Hours not listed' };
  if (!v) return { k: 'n', t: 'Closed today' };
  if (now < v[0]) return { k: 'n', t: `Opens ${tm(v[0])}` };
  return now < v[1] ? { k: 'y', t: `Open to ${tm(v[1])}` } : { k: 'n', t: `Closed at ${tm(v[1])}` };
}
const agoT = c => c.ago == null ? 'No note yet' : c.ago === 0 ? 'Saved today' : `Saved ${c.ago} day${c.ago === 1 ? '' : 's'} ago`;
const flr = c => c.f == null ? '' : c.f < 0 ? `B${-c.f}` : `L${c.f}`;
const TAGS = [...new Set(D.flatMap(c => c.t))].sort();
const hit = (c, q) => !q || q.toLowerCase().split(/\s+/).every(w => (c.n + ' ' + c.b + ' ' + c.l + ' ' + c.dr + ' ' + c.sp + ' ' + c.t.join(' ') + ' ' + [c.ad, c.sv, c.sm, c.jn, c.th, c.q ? 'qmr q-physio telea' : ''].flat().join(' ')).toLowerCase().includes(w));
const telH = p => 'tel:' + p.replace(/[^+\d]/g, '').slice(0, 11);
const mark = c => `<div class="mark" role="group" aria-label="Status of ${esc(c.n)}">${['c', 'p'].map(k => `<button data-mark="${k}" data-i="${c.i}" aria-pressed="${c.st === k}">${c.st === k ? ic('check') : ''}${ST[k]}</button>`).join('')}${c.st ? `<button class="rs" data-mark="" data-i="${c.i}" aria-label="Reset ${esc(c.n)} to unmarked">${ic('x')}<span>Reset</span></button>` : ''}</div>`;
const noteBox = c => `<label class="note"><span>${ic('note')}My notes<em>${c.note ? agoT(c) : ''}</em></span><textarea data-note="${c.i}" id="note-${c.i}" placeholder="Contact person, last visit, next step">${esc(c.note)}</textarea></label>`;
addEventListener('click', e => {
  const b = e.target.closest('[data-mark]'); if (!b) return;
  const c = D[b.dataset.i]; c.st = c.st === b.dataset.mark ? '' : b.dataset.mark; draw();
});

// Map, directory and overview share one set of filters (F).
const phone = () => innerWidth <= 760, by = (L, f) => L.reduce((o, c) => ((o[f(c)] ??= []).push(c), o), {});
const BL = by(D, c => c.b); for (const k in BL) BL[k].sort((a, b) => (b.f ?? -9) - (a.f ?? -9));
const AR = { Orchard: ['Orchard', 'orchard'], Novena: ['Novena & Thomson', 'novena'], 'CBD & Marina': ['CBD & Marina', 'cbd'], East: ['East', 'east'], West: ['West', 'west'], 'North & North-East': ['North & North-East', 'north'], Chains: ['Chains', 'chains'] };
const col = a => `--c:var(--${AR[a][1]})`, JT = ['Joints & physio', 'Regenerative'];
const HUES = 6; for (const b in BL) { const k = [...b].reduce((t, x) => t + x.charCodeAt(0), 0); BL[b].forEach((c, i) => { c.hu = (k + i) % HUES + 1; }); }
const hue = c => `--c:var(--h${c.hu})`, ini = c => esc(c.n.replace(/^(The|Dr) /, '').split(/\s+/).filter(w => /^\w/.test(w)).slice(0, 2).map(w => w[0]).join('').toUpperCase());
const F = { q: '', cat: '', area: '', tags: new Set(), qm: false, wa: false, open: false, st: null };
let view = 'map', list = 'b', group = 'area', sort = 'years', exp = new Set(), all = false, yrs = false, cur = null, sel = null, trip = [], ff = false;
P.plus = 'M12 6v12M6 12h12'; P.map = 'M3.5 6.5l5.5-2 6 2 5.5-2v13l-5.5 2-6-2-5.5 2zM9 4.5v13M15 6.5v13'; P.med = 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8M4.5 20.5c.6-3.800 3.600-6 7.500-6s6.900 2.200 7.500 6';
const NAV = () => $('.h1>.seg').offsetHeight, PEEK = 44, EXAMPLE = ['Wheelock Place', 'Wisma Atria', 'Paragon', 'Tong Building'];
const prefs = { theme: 'auto', fs: 14, motion: true, pw: 288, L: true, R: false, trip: [], seen: false };
try { const p = JSON.parse(localStorage.getItem('sgc-walk2')), q = p ? null : JSON.parse(localStorage.getItem('sgc-prefs')); // first visit after the redesign: keep the old theme and motion choice
  if (q) { if (['light', 'dark', 'auto'].includes(q.theme)) prefs.theme = q.theme; prefs.motion = q.anim !== false; } Object.assign(prefs, p); } catch (e) {}
trip = prefs.trip.filter(b => BL[b]);
const keep = () => { prefs.trip = trip; try { localStorage.setItem('sgc-walk2', JSON.stringify(prefs)); } catch (e) {} };
const clock = () => { const t = new Date(Date.now() + 288e5); dow = (t.getUTCDay() + 6) % 7; now = t.getUTCHours() * 60 + t.getUTCMinutes(); }; clock();
const ok = (c, skip) => hit(c, F.q) && (!F.cat || (F.cat === 'j') === !!c.j) && (skip === 'area' || !F.area || c.a === F.area) && [...F.tags].every(t => c.t.includes(t)) && (!F.qm || c.q) && (!F.wa || c.wa) && (!F.open || open(c).k === 'y') && (F.st == null || c.st === F.st);
const order = L => [...L].sort((a, b) => sort === 'az' ? a.n.localeCompare(b.n) : (b.y || 0) - (a.y || 0) || a.n.localeCompare(b.n));
const nf = () => F.tags.size + (F.cat ? 1 : 0) + F.qm + F.wa + F.open + (F.st != null) + (F.area ? 1 : 0) + (F.q ? 1 : 0);
const s = n => n === 1 ? '' : 's';
let tt, undo = null; const toast = (t, u = null, ms = u ? 8000 : 3200) => { undo = u; $('#toast').innerHTML = `<span>${esc(t)}</span>${u ? '<button data-go="undo">Undo</button>' : ''}`; $('#toast').hidden = false; clearTimeout(tt); tt = setTimeout(() => $('#toast').hidden = true, ms); };

// Marks and notes live in SGCStore (notes.js), keyed by clinic name. D holds a copy for drawing.
const SK = { client: 'c', prospect: 'p' }, KS = { c: 'client', p: 'prospect', '': '' }; let was = [];
const pull = () => { const N = SGCStore.notes(), A = SGCStore.marks(); D.forEach(c => { const n = N[c.n], m = A[c.n]; c.note = n && typeof n.text === 'string' ? n.text : ''; c.ago = c.note && Date.parse(n.at) ? Math.max(0, Math.floor((Date.now() - Date.parse(n.at)) / 864e5)) : null; c.st = (m && SK[m.status]) || ''; }); was = D.map(c => c.st); };
let mine = false; const FULL = 'Couldn\u2019t save. This browser\u2019s storage is full or blocked.';
const saveMarks = () => { mine = true; const good = D.map((c, i) => c.st === was[i] || SGCStore.setStatus(c.n, KS[c.st])).every(Boolean); mine = false; pull(); if (!good) { draw(); setTimeout(() => toast(FULL, null, 7000)); } };
pull(); SGCStore.onChange(() => { if (mine) return; pull(); if (!document.activeElement?.matches('textarea')) draw(); });
const putBack = old => () => { D.forEach((c, i) => c.st = old[i]); saveMarks(); draw(); };
const ask = () => { const n = k => D.filter(c => c.st === k).length, a = n('c'), b = n('p'); hideTip(); $('#ask').hidden = false; $('#askb').innerHTML = `<h3>Which marks do you want to reset?</h3><p>These clinics go back to unmarked, in every area. Your notes stay.</p>${a ? `<button class="btn" data-wipe="c"><span class="dot" style="--c:var(--ok)"></span>${a} marked Client</button>` : ''}${b ? `<button class="btn" data-wipe="p"><span class="dot" style="--c:var(--wn)"></span>${b} marked Not yet</button>` : ''}${a && b ? `<button class="btn" data-wipe="cp">All ${a + b}</button>` : ''}<button class="tx" data-go="noask">Cancel</button>`; $('#askb button').focus({ preventScroll: true }); };
const wipe = k => { const old = D.map(c => c.st), n = D.filter(c => c.st && k.includes(c.st)).length; D.forEach(c => { if (c.st && k.includes(c.st)) c.st = ''; }); F.st = null; $('#ask').hidden = true; saveMarks(); draw(); toast(`${n} clinic${n === 1 ? '' : 's'} back to unmarked`, putBack(old)); };
addEventListener('input', e => { const i = e.target.dataset?.note; if (i == null) return; const c = D[i], em = e.target.closest('.note').querySelector('em'); mine = true; const good = SGCStore.setNote(c.n, e.target.value); mine = false; c.note = e.target.value; c.ago = c.note ? 0 : null; em.textContent = good ? 'Saved on this device' : FULL; em.classList.toggle('bad', !good); due(); });

/* ---------- map ---------- */
const cv = $('#cv'), g = cv.getContext('2d'), TILT = .74, C = {};
const un = a => { const o = [a[0], a[1]]; for (let i = 2; i < a.length; i += 2) o.push(o[i - 2] + a[i], o[i - 1] + a[i + 1]); return o; };
const box = a => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < a.length; i += 2) { x0 = Math.min(x0, a[i]); x1 = Math.max(x1, a[i]); y0 = Math.min(y0, a[i + 1]); y1 = Math.max(y1, a[i + 1]); } return { a, x0, y0, x1, y1 }; };
const W = { land: M.land.map(a => box(un(a))), w: M.w.map(a => box(un(a))), g: M.g.map(a => box(un(a))), r: M.r.map(L => L.map(a => box(un(a)))), b: M.b.map(([h, b, a]) => ({ ...box(un(a)), h, b })).sort((p, q) => p.y1 - q.y1) };
// Every building gets the area it stands in: its own clinics' area, or the nearest area within 900 m for the rest.
const AT = {}; { const own = Object.keys(BL).filter(b => G[b]).map(b => [b, G[b], BL[b].find(c => c.a !== 'Chains')?.a]), known = own.filter(o => o[2]);
  const nearest = (x, y, max) => { let a = null, m = max; known.forEach(o => { const d = Math.hypot(o[1][0] - x, o[1][1] - y); if (d < m) { m = d; a = o[2]; } }); return a; };
  own.forEach(([b, [x, y], a]) => { AT[b] = a || nearest(x, y, 1e9); });
  W.b.forEach(o => { o.at = o.b ? AT[o.b] : nearest((o.x0 + o.x1) / 2, (o.y0 + o.y1) / 2, 900); }); }
const TOWN = ['Woodlands', 'Yishun', 'Ang Mo Kio', 'Bishan', 'Punggol', 'Tampines', 'Bedok', 'Changi Airport', 'Jurong East', 'Clementi', 'Boon Lay', 'Sembawang', 'Choa Chu Kang', 'Pasir Ris', 'HarbourFront', 'Serangoon', 'Tuas Link'];
let V = { x: -900, y: -600, z: .9 }, raf = 0, live = {}, route = [];
const px = x => (x - V.x) * V.z + innerWidth / 2, py = y => (y - V.y) * V.z * TILT + innerHeight / 2;
const free = () => { const t = $('.hd').offsetHeight; if (phone()) return { l: 0, r: innerWidth, t: t + 40, b: innerHeight - NAV() - ($('#L').classList.contains('shut') ? PEEK : Math.min($('#L').offsetHeight, innerHeight * .5)) }; const l = prefs.L ? prefs.pw + 20 : 10, r = innerWidth - (prefs.R ? 284 : 10); return r - l < 320 ? { l: 0, r: innerWidth, t, b: innerHeight - 46 } : { l, r, t, b: innerHeight - 46 }; };
const colours = () => { const p = document.createElement('i'); document.body.append(p); for (const k of ['land', 'sea', 'gr', 'rd', 'rd2', 'bt', 'bw', 'lab', 'ink', 'bg', 'ok', 'wn', 'un', 'acc']) { p.style.color = `var(--${k})`; C[k] = getComputedStyle(p).color; }
  const rgb = v => v.match(/[\d.]+/g).slice(0, 3).map(Number), mix = (a, b, k) => `rgb(${rgb(a).map((v, i) => Math.round(v * k + rgb(b)[i] * (1 - k)))})`;
  for (const a in AR) { p.style.color = `var(--${AR[a][1]})`; const v = getComputedStyle(p).color; C['on' + a] = mix(v, C.bt, .62); C['top' + a] = mix(v, C.bt, .17); C['side' + a] = mix(v, C.bw, .11); } p.remove(); };
const poly = (a, dy = 0) => { g.moveTo(px(a[0]), py(a[1]) - dy); for (let i = 2; i < a.length; i += 2) g.lineTo(px(a[i]), py(a[i + 1]) - dy); };
const near = (r, L) => { r = [r]; L = [...L]; while (L.length) { const a = G[r[r.length - 1]], d = b => Math.hypot(G[b][0] - a[0], G[b][1] - a[1]); L.sort((p, q) => d(p) - d(q)); r.push(L.shift()); } return r; };
const len = r => r.slice(1).reduce((t, b, i) => t + Math.hypot(G[b][0] - G[r[i]][0], G[b][1] - G[r[i]][1]), 0);
const best = L => L.length < 3 ? [...L] : L.map(b => near(b, L.filter(x => x !== b))).sort((a, b) => len(a) - len(b))[0];
function paint() {
  raf = 0; if (view !== 'map') return;
  const dpr = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight, z = V.z, fs = prefs.fs / 14;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = C.sea; g.fillRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round';
  const X0 = V.x - w / 2 / z, X1 = V.x + w / 2 / z, Y0 = V.y - h / 2 / z / TILT, Y1 = V.y + h / 2 / z / TILT, on = (o, m = 0) => o.x1 > X0 - m && o.x0 < X1 + m && o.y1 > Y0 - m && o.y0 < Y1 + m + 150;
  for (const [k, c] of [['land', 'land'], ['g', 'gr'], ['w', 'sea']]) { g.fillStyle = C[c]; g.beginPath(); W[k].forEach(o => { if (on(o)) { poly(o.a); g.closePath(); } }); g.fill(); }
  W.r.forEach((L, k) => { if (z < [.32, .22, .1, 0, 0][k]) return; g.strokeStyle = C[k > 2 ? 'rd2' : 'rd']; g.lineWidth = Math.max([7, 10, 13, 15, 19][k] * z, [.7, 1, 1.3, 1.1, 1.8][k]); g.beginPath(); L.forEach(o => on(o) && poly(o.a)); g.stroke(); });
  g.textAlign = 'center';
  if (z > .5) { g.fillStyle = C.lab; g.font = `500 ${11.5 * fs}px Onest,system-ui,sans-serif`; const put = []; M.n.forEach(([n, x, y, r]) => { const X = px(x), Y = py(y); if (X < 0 || X > w || Y < 0 || Y > h || put.some(p => Math.hypot(p[0] - X, p[1] - Y) < 150)) return; put.push([X, Y]); g.save(); g.translate(X, Y); g.rotate(Math.atan(Math.tan(r * Math.PI / 180) * TILT)); g.fillText(n, 0, 4); g.restore(); }); }
  if (z > .3) W.b.forEach(o => {
    if (!on(o, 60)) return; const L = o.b && live[o.b], a = o.a, t = Math.min(o.h, 110) * z * .62;
    const c = L ? C['on' + o.at] : o.at ? C['top' + o.at] : C.bt, side = o.at ? C['side' + o.at] : C.bw, st = L && (L.some(c => c.st === 'c') ? C.ok : L.some(c => c.st === 'p') ? C.wn : null);
    g.beginPath(); for (let i = 0; i + 3 < a.length; i += 2) { let x1 = px(a[i]), y1 = py(a[i + 1]), x2 = px(a[i + 2]), y2 = py(a[i + 3]); if (x2 < x1) [x1, y1, x2, y2] = [x2, y2, x1, y1]; g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x2, y2 - t); g.lineTo(x1, y1 - t); g.closePath(); }
    g.fillStyle = L ? c : side; g.fill(); if (L) { g.fillStyle = 'rgba(20,30,40,.2)'; g.fill(); }
    g.fillStyle = c; g.beginPath(); poly(a, t); g.closePath(); g.fill(); g.strokeStyle = o.b && o.b === cur ? C.ink : st || (L ? 'rgba(255,255,255,.5)' : side); g.lineWidth = o.b && o.b === cur ? 2.4 : st ? 3 : L ? 1.2 : .7; g.stroke();
  });
  const tag = (n, x, y, hot) => { const X = px(x), Y = py(y); if (X < 0 || X > w || Y < 0 || Y > h) return; if (hot) { g.fillStyle = C.lab; g.beginPath(); g.roundRect(X - 7, Y - 7, 14, 14, 4); g.fill(); g.fillStyle = C.bg; g.font = '700 9px Onest,system-ui,sans-serif'; g.fillText('M', X, Y + 3.3); } g.font = `600 ${(hot ? 11 : 12) * fs}px Onest,system-ui,sans-serif`; g.lineWidth = 3.5; g.strokeStyle = C.land; g.fillStyle = C.lab; const y2 = Y + (hot ? 19 : 4); g.strokeText(n, X, y2); g.fillText(n, X, y2); };
  if (z > .42) M.s.forEach(([n, x, y]) => tag(n, x, y, true));
  let d = ''; if (z > .14) route.forEach((b, i) => { const [x, y] = G[b]; if (!i) d = `M${px(x)} ${py(y)}`; else { const [a, e] = G[route[i - 1]]; d += `Q${(px(a) + px(x)) / 2 + (py(e) - py(y)) * .14} ${(py(e) + py(y)) / 2 + (px(x) - px(a)) * .14} ${px(x)} ${py(y)}`; } }); document.querySelectorAll('#rt path').forEach(p => p.setAttribute('d', d));
  const cl = z < .3, seen = [], groups = [];
  document.querySelectorAll('.pin:not(.cl)').forEach(p => { const b = p.dataset.b, [x, y, f, o] = G[b], X = px(x), Y = py(y) - (o && z > .3 ? Math.min(f * 3.6, 110) * z * .62 : 0);
    if (cl) { p.hidden = true; const n = live[b].length, q = groups.find(q => Math.hypot(q.X / q.n - X, q.Y / q.n - Y) < 44); if (q) { q.X += X * n; q.Y += Y * n; q.n += n; q.bs.push(b); } else groups.push({ X: X * n, Y: Y * n, n, bs: [b] }); return; }
    const off = X < -160 || X > w + 20 || Y < 40 || Y > h + 40; p.hidden = off; if (off) return;
    seen.push([p, b, X, Y]); p.style.transform = `translate(${X - 16}px,${Y - 26}px)`; });
  const put = []; seen.forEach(([p, b, X, Y]) => { const l = X + 14, r = l + b.length * 6.7 * fs + (route.includes(b) ? 32 : 16), y = Y - 10; // label only where it covers no other pin or label
    const clash = b !== cur && (seen.some(q => q[1] !== b && q[2] + 14 > l && q[2] - 13 < r && Math.abs(q[3] - 10 - y) < 22) || put.some(q => q[0] < r && q[1] > l && Math.abs(q[2] - y) < 21)); p.classList.toggle('tiny', clash); if (!clash) put.push([l, r, y]); });
  const pool = document.querySelectorAll('.pin.cl'), MID = ['Orchard', 'Novena', 'CBD & Marina'], used = groups.map(q => [q.X / q.n - 18, q.X / q.n + 18, q.Y / q.n]);
  const hitB = (l, r, y, skip = -1) => used.some((q, i) => i !== skip && q[0] < r && q[1] > l && Math.abs(q[2] - y) < 26);
  const said = new Set(); groups.sort((a, b) => b.n - a.n); used.length = 0; groups.forEach(q => used.push([q.X / q.n - 18, q.X / q.n + 18, q.Y / q.n]));
  for (let i = 0; i < Math.max(pool.length, groups.length); i++) {
    let p = pool[i]; const q = groups[i]; if (!q) { p.hidden = true; continue; } if (!p) { p = document.createElement('button'); p.className = 'pin cl'; p.innerHTML = '<b></b><span></span>'; $('#pins').append(p); }
    const as = [...new Set(q.bs.flatMap(b => live[b].map(c => c.a)))], own = as.filter(a => a !== 'Chains'), mid = own.filter(a => MID.includes(a)), nm = q.bs.length === 1 ? q.bs[0] : mid.length > 1 ? 'Central' : AR[own[0] || 'Chains'][0], X = q.X / q.n, Y = q.Y / q.n, l = X + 19, r = l + nm.length * 6.7 * fs + 16, wide = r - l, right = !hitB(l, r, Y, i), left = !right && !hitB(X - 19 - wide, X - 19, Y, i), clash = (!right && !left) || (q.bs.length > 1 && said.has(nm)); if (!clash) said.add(nm);
    if (!clash) used.push(right ? [l, r, Y] : [X - 19 - wide, X - 19, Y]);
    p.hidden = false; p.g = q.bs; p.classList.toggle('tiny', clash); p.style.cssText = `${mid.length > 1 ? '--c:var(--acc)' : col(own[0] || 'Chains')};transform:translate(${left ? `calc(${X + 20}px - 100%)` : X - 20 + 'px'},${Y - 20}px)`; p.classList.toggle('lft', left); p.firstChild.textContent = q.n; p.lastChild.textContent = nm; p.setAttribute('aria-label', `${nm}, ${q.n} clinics. Zoom in`); p.dataset.tip = `${q.n} clinic${q.n === 1 ? '' : 's'} here. Click to zoom in`; }
  if (cl && z < .2) M.s.forEach(([n, x, y]) => { if (!TOWN.includes(n)) return; const X = px(x), Y = py(y), m = n.length * 3.9 * fs + 6; if (hitB(X - m, X + m, Y)) return; used.push([X - m, X + m, Y]); tag(n, x, y); });
  $('#pins').classList.toggle('far', cl);
}
const req = () => { raf ||= requestAnimationFrame(paint); };
let fl = 0, busy = 0; function fly(x, y, z) { const f = free(), id = ++fl, tx = x - ((f.l + f.r) / 2 - innerWidth / 2) / z, ty = y - ((f.t + f.b) / 2 - innerHeight / 2) / z / TILT, a = { ...V }; if (!prefs.motion) { V = { x: tx, y: ty, z }; return req(); } const t0 = performance.now(); busy = t0 + 800; setTimeout(() => { if (id === fl) { fl++; V = { x: tx, y: ty, z }; paint(); } }, 850); const run = t => { if (id !== fl) return; const k = Math.min(1, (t - t0) / 750), e = 1 - (1 - k) ** 3, nz = a.z * (z / a.z) ** e, m = Math.abs(z - a.z) < 1e-4 ? e : (1 / a.z - 1 / nz) / (1 / a.z - 1 / z); V = { x: a.x + (tx - a.x) * m, y: a.y + (ty - a.y) * m, z: nz }; paint(); if (k < 1) requestAnimationFrame(run); }; requestAnimationFrame(run); }
function fit(bs, max = 1.5) { if (!bs.length) return; const f = free(), P = bs.map(b => G[b]), x = P.map(p => p[0]), y = P.map(p => p[1]), a = Math.min(...x), b = Math.max(...x), c = Math.min(...y), d = Math.max(...y); fly((a + b) / 2, (c + d) / 2 - 12, Math.max(.005, Math.min(max, (f.r - f.l - (phone() ? 90 : 150)) / (b - a + 60), (f.b - f.t - 110) / ((d - c + 60) * TILT)))); }

const HOME = W.land.reduce((a, b) => (b.x1 - b.x0 > a.x1 - a.x0 ? b : a));
function island() { const f = free(); fly((HOME.x0 + HOME.x1) / 2, (HOME.y0 + HOME.y1) / 2, Math.max(.005, Math.min((f.r - f.l - 24) / (HOME.x1 - HOME.x0), (f.b - f.t - 24) / ((HOME.y1 - HOME.y0) * TILT)))); }

/* ---------- pieces ---------- */
const chip = (k, v, label, n, on, dot = '', tip = '') => `<button class="chip"${tip && ` data-tip="${esc(tip)}"`} data-${k}="${esc(v)}" aria-pressed="${!!on}">${dot}${esc(label)}${n == null ? '' : `<i>${n}</i>`}</button>`;
const TIC = { 'Injectables': 'drop', 'Lifting & tightening': 'lift', 'Lasers': 'beam', 'Acne & scars': 'face', 'Pigmentation': 'sun', 'Body & fat': 'body', 'Hair': 'hair', 'Surgery': 'scalpel', 'Joints & physio': 'joint', 'Regenerative': 'spark' };
Object.assign(P, { clock: 'M12 3.5a8.5 8.5 0 1 0 0 17.0a8.5 8.5 0 0 0 0-17.0M12 7.500V12l3 2', drop: 'M12 3.5s6 6.4 6 10.5a6 6 0 0 1-12 0c0-4.100 6-10.500 6-10.500z', lift: 'M12 20V5M6.500 10.500L12 5l5.500 5.500M5 20h14', beam: 'M3 12h7M14 12h7M12 3v4M12 17v4M12 10a2 2 0 1 0 0 4a2 2 0 0 0 0-4', face: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M8.500 14.500c1 1.200 2.200 1.800 3.500 1.800s2.500-.6 3.500-1.800M9 9.500h.1M15 9.500h.1', sun: 'M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8M12 2.500v2M12 19.500v2M4.900 4.900l1.400 1.400M17.700 17.700l1.400 1.400M2.500 12h2M19.500 12h2M4.900 19.100l1.400-1.400M17.700 6.300l1.400-1.400', body: 'M12 2.5a2 2 0 1 0 0 4a2 2 0 0 0 0-4M8 21l1.500-7L7 9h10l-2.500 5L16 21M7 9l-2.500 3M17 9l2.500 3', hair: 'M6 20c0-8 2-15 6-15s6 7 6 15M9 20c0-6 1-11 3-11s3 5 3 11', scalpel: 'M4 20l9-9M13 11l6-7c1 3 0 6-3 9z', joint: 'M9 3v6.500a3 3 0 0 0 6 0V3M9 21v-5.500a3 3 0 0 1 6 0V21M7.500 12h9', spark: 'M11 3.500l1.800 4.700 4.700 1.800-4.700 1.800L11 16.500l-1.800-4.700L4.500 10l4.700-1.800zM18.500 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z', wave: 'M3 9c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0' });
// Filter groups: one colour each, and an icon per filter. A group with something on gets its own Clear.
const GR = { aes: [() => [...F.tags].some(t => !JT.includes(t)), () => F.tags.forEach(t => JT.includes(t) || F.tags.delete(t))], jnt: [() => F.qm || JT.some(t => F.tags.has(t)), () => { F.qm = false; JT.forEach(t => F.tags.delete(t)); }], con: [() => F.wa || F.open, () => { F.wa = F.open = false; }], sta: [() => F.st != null, () => { F.st = null; }] };
const facets = () => { const n = t => D.filter(c => c.t.includes(t)).length, tag = t => chip('tag', t, t, n(t), F.tags.has(t), ic(TIC[t])), row = (g, l, h) => `<div class="lb g-${g}">${l}${GR[g][0]() ? `<button class="tx" data-greset="${g}" data-tip="Stop filtering by ${l.toLowerCase()}">Clear</button>` : ''}</div><div class="fr g-${g}">${h}</div>`;
  return (F.cat !== 'j' ? row('aes', 'Aesthetic', TAGS.filter(t => !JT.includes(t)).sort((a, b) => n(b) - n(a)).map(tag).join('')) : '') + (F.cat !== 'a' ? row('jnt', 'Joints', JT.map(tag).join('') + chip('f', 'qm', 'QMR therapy', D.filter(c => c.q).length, F.qm, ic('wave'), 'Quantum Molecular Resonance therapy')) : '') +
    row('con', 'Contact', chip('f', 'wa', 'Has WhatsApp', D.filter(c => c.wa).length, F.wa, ic('chat')) + chip('f', 'open', 'Open now', D.filter(c => open(c).k === 'y').length, F.open, ic('clock'))) + row('sta', 'Status', [['c', 'Client'], ['p', 'Not yet'], ['', 'Unmarked']].map(([k, l]) => chip('st', k, l, D.filter(c => c.st === k).length, F.st === k, `<span class="dot"></span>`)).join('') + resetB('tx')); };
const resetB = c => D.some(x => x.st) ? `<button class="${c}" data-go="ask" data-tip="Put clinics back to unmarked">Reset marks</button>` : '';
const segs = (k, L, v) => `<div class="seg" role="group">${L.map(([a, t]) => `<button data-${k}="${a}" aria-pressed="${a === v}">${t}</button>`).join('')}</div>`;
const addB = b => { const on = trip.includes(b); return `<button class="add" data-add="${esc(b)}" aria-pressed="${on}" data-tip="${on ? 'In your visit plan. Click to remove' : 'Add to visit plan'}" aria-label="${on ? 'Remove' : 'Add'} ${esc(b)} ${on ? 'from' : 'to'} visit plan">${ic(on ? 'check' : 'plus')}</button>`; };
const planB = (b, c) => `<button class="${c}" data-add="${esc(b)}" aria-pressed="${trip.includes(b)}" data-tip="${trip.includes(b) ? 'Click to remove' : 'Plan which buildings to visit, in order, with directions'}">${trip.includes(b) ? ic('check') + 'In visit plan' : 'Add to visit plan'}</button>`;
const groups = (L, k) => { const o = {}; const put = (n, c) => (o[n] ??= []).push(c); L.forEach(c => k === 'treatment' ? (c.t.length ? c.t : ['Not listed']).forEach(t => put(t, c)) : put(k === 'area' ? c.a : k === 'building' ? c.b : ST[c.st], c)); const ks = Object.keys(o); return (k === 'area' ? Object.keys(AR).filter(a => o[a]) : k === 'status' ? ['Client', 'Not yet', 'Unmarked'].filter(a => o[a]) : ks.sort((a, b) => o[b].length - o[a].length || a.localeCompare(b))).map(n => [n, k === 'area' ? AR[n][0] : n, order(o[n])]); };
const gdot = (k, n, L) => k === 'area' ? col(n) : k === 'status' ? `--c:var(--${{ Client: 'ok', 'Not yet': 'wn', Unmarked: 'un' }[n]})` : k === 'building' ? col(L[0].a) : JT.includes(n) ? '--c:var(--novena)' : '--c:var(--orchard)';

/* ---------- backup: Google Drive, iCloud Drive or a file ---------- */
const DAY = 864e5, GOOGLE_CLIENT_ID = '559260781320-s56se8o4gp9gm5p959ev2pve3hbjj08g.apps.googleusercontent.com', DRIVE_NAME = 'SG Clinics notes backup.json', DEST_LABEL = { gdrive: 'Google Drive', icloud: 'iCloud Drive', file: 'a file' };
Object.assign(P, { gdrive: 'M8.5 3.5h7l6 10.5-3.5 6h-12L2.5 14zM8.5 3.5L15 14.5M15.5 3.5L9 14.5M2.500 14h19', cloud: 'M7 18.500h10.500a4 4 0 0 0 .6-7.950A6 6 0 0 0 6.500 9.600 4.500 4.500 0 0 0 7 18.500z', file: 'M6 3.500h8l4 4v13H6zM14 3.500v4h4' });
const lsGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, lsSet = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} };
const getDest = () => { const d = lsGet('sgc-bk-dest'); return DEST_LABEL[d] ? d : null; }, isTouch = () => matchMedia('(pointer: coarse)').matches, isApple = () => /iP(hone|ad|od)|Macintosh/.test(navigator.userAgent);
const when = (iso) => { try { return new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; } };
const stamp = () => { const d = new Date(), p = (x) => String(x).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()); };
const backupBody = () => JSON.stringify(SGCStore.exportData(), null, 1);
let msg = ['', ''], bkBusy = false;
const isLate = () => { const o = SGCStore.oldestPending(); return !!o && Date.now() - Date.parse(o) > 3 * DAY; };
const bkBox = () => { const n = SGCStore.pending(), last = SGCStore.lastBackup(), dest = getDest(), where = dest ? ` Backs up to ${DEST_LABEL[dest]}.` : '', off = bkBusy ? ' disabled' : '';
  return `<div><b>${n ? `${n} change${s(n)} not backed up` : last ? 'All backed up' : SGCStore.hasAny() ? 'Saved on this device only' : 'Notes stay on this device'}</b><small>${n ? (isLate() ? 'Over 3 days old. Tap Back up so you don\u2019t lose them.' : 'Tap Back up to keep a copy safe.' + where) : last ? `Last backup ${esc(when(last))}.${where}` : 'Nothing is uploaded unless you tap Back up.'}</small></div><button class="btn pr" data-go="bk"${off}>${ic('up')}Back up</button><button class="btn" data-go="imp"${off}>Import</button>${msg[0] ? `<small class="msg ${msg[1]}">${esc(msg[0])}</small>` : ''}${dest || SGCStore.hasAny() ? `<span class="lk">${dest ? '<button class="tx" data-go="bkdest">Change where backups go</button>' : ''}${SGCStore.hasAny() ? '<button class="tx" data-go="copynotes">Copy all notes</button>' : ''}</span>` : ''}`; };
const due = () => { const n = SGCStore.pending(), l = n > 0 && isLate(); document.body.classList.toggle('due', n > 0); document.body.classList.toggle('late', l); for (const q of ['#bkS', '#bkO']) { const x = $(q); if (x) { x.innerHTML = bkBox(); x.classList.toggle('due', n > 0); x.classList.toggle('late', l); } } };
const bkMsg = (t, kind) => { msg = [t, kind || '']; due(); toast(t, null, kind === 'warn' ? 8000 : kind ? 5000 : 60000); };

// Chooser, shared by Back up and Import
let pickMode = 'save', guideAct = null;
const bkClose = () => { $('#pick').hidden = true; };
const show = h => { hideTip(); pops(); $('#pick').hidden = false; $('#pickb').innerHTML = h; $('#pickb button').focus({ preventScroll: true }); };
const opt = (d, c, icon, t, x, rec = '') => `<button class="opt ${c}" data-dest="${d}">${ic(icon)}<b>${t}${rec}</b><small>${x}</small></button>`;
function openPick(mode) { pickMode = mode; const sv = mode === 'save';
  show(`<h3>${sv ? 'Where should we save your backup?' : 'Where is your backup?'}</h3><p>${sv ? 'We\u2019ll remember your choice, so next time it\u2019s one tap.' : 'Notes from the backup are added to this device. If a clinic has notes in both, the newer one is kept.'}</p>${opt('gdrive', 'o1', 'gdrive', 'Google Drive', sv ? 'Sign in once, then it\u2019s one tap. Saved in your own Drive.' : 'Finds your newest backup by itself.', '<em>Easiest</em>')}${opt('icloud', 'o2', 'cloud', 'iCloud Drive', sv ? 'We\u2019ll show you where to tap.' : 'Pick the backup file from iCloud Drive.')}${opt('file', 'o3', 'file', sv ? 'Save a file myself' : 'Choose a file', sv ? 'Saves to Downloads. You move it where you like.' : 'From Downloads or anywhere else.')}<p><small>Your backup goes only to the place you pick. Nobody else can see it.</small></p><button class="tx" data-go="bkclose">Cancel</button>`);
  loadGis().catch(() => {}); }
const showGuide = (steps, btn) => show(`<h3>Saving to iCloud Drive takes 3 taps</h3><ol>${steps.map(x => `<li>${x}</li>`).join('')}</ol><button class="go" data-go="bkgo">${btn}</button><button class="tx" data-go="bkdest">Choose somewhere else</button>`);

/* Google Drive (only files this site creates; scope drive.file) */
let gisP = null, tokenClient = null, token = null, tokenExp = 0, tokenWait = null;
function loadGis() {
  if (gisP) return gisP;
  gisP = new Promise((res, rej) => {
    if (window.google && google.accounts && google.accounts.oauth2) return res();
    const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
    s.onload = () => res(); s.onerror = () => { gisP = null; rej(new Error('Couldn’t reach Google. Check your internet.')); };
    document.head.append(s);
  });
  return gisP;
}
function getToken() {
  if (token && Date.now() < tokenExp - 60e3) return Promise.resolve(token);
  if (!(window.google && google.accounts && google.accounts.oauth2)) return Promise.reject(new Error('Google is still loading. Tap again in a second.'));
  if (!tokenClient) tokenClient = google.accounts.oauth2.initTokenClient({
    client_id: GOOGLE_CLIENT_ID, scope: 'https://www.googleapis.com/auth/drive.file',
    callback: (r) => { const w = tokenWait; tokenWait = null; if (!w) return; if (r.error) w.rej(new Error(r.error === 'access_denied' ? 'Google sign-in was cancelled.' : 'Google sign-in didn’t finish.')); else { token = r.access_token; tokenExp = Date.now() + (r.expires_in || 3600) * 1000; lsSet('sgc-gd-linked', '1'); w.res(token); } },
    error_callback: (e) => { const w = tokenWait; tokenWait = null; if (w) w.rej(new Error(e && e.type === 'popup_closed' ? 'Google sign-in was closed before it finished.' : 'Google sign-in was blocked. Allow pop-ups for this site and try again.')); }
  });
  return new Promise((res, rej) => { tokenWait = { res, rej }; tokenClient.requestAccessToken({ prompt: lsGet('sgc-gd-linked') ? '' : 'consent' }); });
}
async function gd(path, opt) {
  const t = await getToken();
  const r = await fetch('https://www.googleapis.com' + path, Object.assign({}, opt, { headers: Object.assign({ Authorization: 'Bearer ' + t }, (opt && opt.headers) || {}) }));
  if (r.status === 401) { token = null; throw new Error('Google sign-in expired. Tap again.'); }
  if (!r.ok) throw new Error('Google Drive said no (' + r.status + '). Try again in a moment.');
  return r;
}
async function gdFind() {
  const q = encodeURIComponent("name = '" + DRIVE_NAME + "' and trashed = false");
  const r = await gd('/drive/v3/files?q=' + q + '&orderBy=modifiedTime%20desc&fields=files(id,modifiedTime)&spaces=drive');
  const j = await r.json(); return (j.files || [])[0] || null;
}
async function gdPull(f) { const r = await gd('/drive/v3/files/' + f.id + '?alt=media'); return SGCStore.importData(await r.json()); }
async function gdBackup() {
  const f = await gdFind();
  if (f) { try { await gdPull(f); } catch (e) { if (!/not a backup/.test(e.message)) throw e; } }
  const body = backupBody();
  if (f) await gd('/upload/drive/v3/files/' + f.id + '?uploadType=media', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body });
  else {
    const b = 'sgc' + Math.random().toString(36).slice(2);
    const meta = { name: DRIVE_NAME, mimeType: 'application/json', description: 'Backup of your private clinic notes from SG Aesthetic & Joint Clinics. Open the website and tap Import to restore.' };
    await gd('/upload/drive/v3/files?uploadType=multipart', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body: '--' + b + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(meta) + '\r\n--' + b + '\r\nContent-Type: application/json\r\n\r\n' + body + '\r\n--' + b + '--' });
  }
  SGCStore.markBackedUp();
  bkMsg('Backed up to your Google Drive. The file is called “' + DRIVE_NAME.replace('.json', '') + '”.', 'ok');
}
async function gdRestore() {
  const f = await gdFind();
  if (!f) { bkMsg('No backup found in this Google Drive yet. On your other device, tap Back up and choose Google Drive first.', 'warn'); return; }
  reportImport(await gdPull(f), 'Google Drive (saved ' + when(f.modifiedTime) + ')');
}


// iCloud Drive: share menu on phones, a chosen folder in Chrome or Edge, otherwise a download
const idb = (fn) => new Promise((res, rej) => { try { const o = indexedDB.open('sgc', 1); o.onupgradeneeded = () => o.result.createObjectStore('kv'); o.onsuccess = () => { const tx = o.result.transaction('kv', 'readwrite'); const st = tx.objectStore('kv'); const q = fn(st); tx.oncomplete = () => res(q && q.result); tx.onerror = () => rej(tx.error); }; o.onerror = () => rej(o.error); } catch (e) { rej(e); } });
const canShareFile = () => { try { return isTouch() && navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.json', { type: 'application/json' })] }); } catch (e) { return false; } };
function download(name, body) {
  const url = URL.createObjectURL(new Blob([body], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
async function icloudSave() {
  const name = 'clinic-notes-backup-' + stamp() + '.json';
  if (canShareFile()) {
    showGuide(['Tap <b>Open save menu</b> below.', 'In the menu that slides up, tap <b>Save to Files</b>.', 'Tap <b>iCloud Drive</b>, then <b>Save</b>.'], 'Open save menu');
    guideAct = async () => {
      try { await navigator.share({ files: [new File([backupBody()], name, { type: 'application/json' })], title: 'Clinic notes backup' }); SGCStore.markBackedUp(); bkMsg('Backed up. Saved as ' + name + '.', 'ok'); }
      catch (e) { bkMsg(e && e.name === 'AbortError' ? 'Backup cancelled. Nothing was saved.' : 'Couldn’t open the save menu. Try “Save a file myself”.', 'warn'); }
    };
    return;
  }
  if (window.showDirectoryPicker) {
    let dir = null; try { dir = await idb((s) => s.get('icloud-dir')); } catch (e) {}
    if (dir && (await dir.queryPermission({ mode: 'readwrite' })) !== 'granted' && (await dir.requestPermission({ mode: 'readwrite' })) !== 'granted') dir = null;
    if (!dir) {
      bkMsg('Pick your iCloud Drive folder (or any folder). We’ll save there every time after this.');
      try { dir = await window.showDirectoryPicker({ id: 'sgc-icloud', mode: 'readwrite', startIn: 'documents' }); } catch (e) { bkMsg('No folder picked. Nothing was saved.', 'warn'); return; }
      try { await idb((s) => s.put(dir, 'icloud-dir')); } catch (e) {}
    }
    const fh = await dir.getFileHandle(name, { create: true }); const w = await fh.createWritable(); await w.write(backupBody()); await w.close();
    SGCStore.markBackedUp(); bkMsg('Backed up to the “' + dir.name + '” folder as ' + name + '.', 'ok'); return;
  }
  download(name, backupBody()); SGCStore.markBackedUp();
  bkMsg(isApple() ? 'Saved ' + name + ' to Downloads. In Finder, drag it into iCloud Drive to use it on your phone.' : 'Saved ' + name + ' to Downloads. Move it into your iCloud Drive folder to use it on your phone.', 'ok');
}
function fileSave() {
  const name = 'clinic-notes-backup-' + stamp() + '.json';
  download(name, backupBody()); SGCStore.markBackedUp();
  bkMsg('Saved ' + name + ' to your Downloads folder.', 'ok');
}
function reportImport(r, from) {
  const parts = [];
  if (r.notes) parts.push(r.notes + (r.notes === 1 ? ' note' : ' notes'));
  if (r.marks) parts.push(r.marks + (r.marks === 1 ? ' client mark' : ' client marks'));
  bkMsg(parts.length ? 'Restored ' + parts.join(' and ') + ' from ' + from + '.' + (r.kept ? ' Kept ' + r.kept + ' newer ones already here.' : '') : 'You’re up to date. Nothing newer in ' + from + '.', 'ok');
}


async function run(fn) { bkBusy = true; due(); try { await fn(); } catch (e) { console.error(e); bkMsg(e && e.message && e.message.length < 160 ? e.message : 'Something went wrong. Please try again.', 'warn'); } finally { bkBusy = false; due(); } }
function doSave(dest) { lsSet('sgc-bk-dest', dest); if (dest === 'gdrive') { bkMsg('Saving to Google Drive\u2026'); return run(gdBackup); } return run(dest === 'icloud' ? icloudSave : async () => fileSave()); }
function doLoad(from) { if (from === 'gdrive') { bkMsg('Looking in Google Drive\u2026'); return run(gdRestore); } $('#bk-file').value = ''; $('#bk-file').click(); }
const bkPick = d => { bkClose(); pickMode === 'save' ? doSave(d) : doLoad(d); };
const copyNotes = async () => { const N = SGCStore.notes(), k = Object.keys(N).filter(x => N[x] && String(N[x].text || '').trim()).sort(); if (!k.length) return toast('No notes yet'); try { await navigator.clipboard.writeText(k.map(x => `${x} (${when(N[x].at)})\n${N[x].text}`).join('\n\n')); toast(`Copied ${k.length} note${s(k.length)}`); } catch (e) { toast('Couldn\u2019t copy. Your browser blocked it.'); } };
const BK = { bk: () => { const d = getDest(); d ? doSave(d) : openPick('save'); }, imp: () => openPick('load'), bkdest: () => openPick('save'), bkclose: bkClose, bkgo: () => { const f = guideAct; guideAct = null; bkClose(); if (f) run(f); }, copynotes: copyNotes, tipx: () => { lsSet('sgc-hometip', 'off'); draw(); } };
$('#bk-file').addEventListener('change', async (ev) => { const f = ev.target.files && ev.target.files[0]; if (!f) return; try { if (f.size > 5e6) throw new Error('too big'); reportImport(SGCStore.importData(JSON.parse(await f.text())), 'that file'); } catch (e) { bkMsg('That file isn\u2019t a clinic notes backup. Pick a file named clinic-notes-backup-\u2026.json.', 'warn'); } });
if (getDest() === 'gdrive') loadGis().catch(() => {});
// iPhone and iPad: Safari can delete a site's data after a week, but not for a Home Screen icon
const homeTip = () => (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches && lsGet('sgc-hometip') !== 'off' ? `<div class="tipb"><p><b>Keep your notes safe on iPhone.</b> In Safari, tap Share, then Add to Home Screen, and open it from that icon.</p><button class="ib" data-go="tipx" aria-label="Hide this tip">${ic('x')}</button></div>` : '';

/* ---------- views ---------- */
const chips = () => { const x = $('#chips').scrollLeft, n = nf(); $('#chips').innerHTML = chip('area', '', 'All', D.length, !F.area, '', 'Show every area') + Object.keys(AR).map(a => chip('area', a, AR[a][0], D.filter(c => c.a === a).length, F.area === a, `<span class="dot" style="${col(a)}"></span>`, a === 'Chains' ? 'Clinics with several outlets, shown at their main address' : `Show only ${AR[a][0]}`)).join(''); $('#chips').scrollLeft = x;
  $('#clr').hidden = !n; $('#clr').innerHTML = ic('x') + (phone() ? 'Clear all' : `Clear all filters (${n})`); };
const why = () => (F.open && !D.some(c => open(c).k === 'y') ? `Nothing is open at ${tm(now)}.` : 'No clinics match these filters.') + '<br><button class="tx" data-go="clear" style="margin-top:5px">Clear all filters</button>';
const side = A => {
  const bs = Object.keys(live).sort((a, b) => live[b].length - live[a].length || a.localeCompare(b)), y = $('#lb').scrollTop, n = nf() - (F.area ? 1 : 0) - (F.q ? 1 : 0);
  $('#lt').textContent = cur ? cur : `${A.length} clinic${s(A.length)}, ${bs.length} building${s(bs.length)}`; $('#lh').hidden = !!cur;
  $('#lh').innerHTML = segs('list', [['b', 'Buildings'], ['c', 'All clinics']], list) + `<div class="fr"><button class="chip" data-go="filters" aria-pressed="${ff}" aria-expanded="${ff}" data-tip="Narrow by treatment, contact or status">${ic('sliders')}Filters${n ? `<i>${n}</i>` : ''}</button>${chip('f', 'open', 'Open now', null, F.open, '', 'Only clinics open at this moment')}</div>`;
  $('#lb').innerHTML = cur ? `<button class="bk" data-go="back">${ic('back')}All buildings</button><div class="bt"><p class="hint">${esc(BL[cur][0].s)}${cur === 'Joo Chiat Rd' ? '. Unit not listed, so the pin only marks the road.' : ''}</p>${planB(cur, 'btn')}</div>${(live[cur] || BL[cur]).map(c => { const o = open(c); return `<button class="ci fl" data-c="${c.i}" style="${hue(c)}"><i${c.f == null ? ' data-tip="Floor not listed"' : ''}>${flr(c) || ic('pin')}</i><b>${esc(c.n)}</b>${c.st ? `<span class="pill s${c.st}">${ST[c.st]}</span>` : ''}<small class="${o.k}">${o.t}</small></button>`; }).join('')}`
    : (ff ? `<div class="fc in">${facets()}</div>` : '') + (!A.length ? `<p class="empty">${why()}</p>`
    : list === 'b' ? bs.map(b => `<div class="b"><button data-b="${esc(b)}"><b class="cut">${esc(b)}</b><small>${live[b].length} clinic${s(live[b].length)}</small></button>${addB(b)}</div>`).join('')
    : groups(A, 'area').map(([n, l, L]) => `<div class="gh"><span class="dot" style="${col(n)}"></span>${esc(l)}<i>${L.length}</i></div>${L.map(c => `<button class="ci" data-c="${c.i}"><b class="cut">${esc(c.n)}</b><span class="sm t${c.st.toUpperCase()}">${c.st ? ST[c.st] : ''}</span><small class="cut">${esc(c.b)}${flr(c) ? ', ' + flr(c) : ''}</small></button>`).join('')}`).join(''));
  $('#lb').scrollTop = y;
};
const fm = m => m < 950 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(1) + ' km';
const round = () => {
  route = best(trip); const n = route.reduce((t, b) => t + BL[b].length, 0), q = route.map(b => encodeURIComponent(`${b}, ${BL[b][0].s}, Singapore`)), km = len(route);
  $('#rb').innerHTML = !route.length ? `<p class="hint">Going out to see clinics? Add the buildings you want to visit with ${phone() ? 'the + button' : '+ in the list'}. You get an order to visit them in, the distance, and directions in Google Maps.</p><button class="btn" data-go="example" style="margin-top:9px">Try an example</button>`
    : `<p class="hint">${n} clinic${s(n)} in ${route.length} building${s(route.length)}${km ? `, ${fm(km)} in a straight line` : ''}</p><ol>${route.map((b, i) => `<li><b class="cut">${esc(b)}</b><small>${i ? fm(len([route[i - 1], b])) + ' further on' : 'Start here'}</small><button class="ib" data-add="${esc(b)}" aria-label="Remove ${esc(b)}">${ic('x')}</button></li>`).join('')}</ol><div class="pf"><a class="go" target="_blank" rel="noopener" data-tip="Opens Google Maps with these stops" href="https://www.google.com/maps/dir/?api=1&amp;travelmode=${km > 5000 ? 'transit' : 'walking'}&amp;destination=${q[q.length - 1]}${q.length > 1 ? '&amp;origin=' + q[0] : ''}${q.length > 2 && km <= 5000 ? '&amp;waypoints=' + q.slice(1, -1).join('%7C') : ''}">Get directions</a><button class="tx" data-go="noplan">Clear plan</button></div>`;
  $('#tR').innerHTML = `${ic('pin')}Visit plan${route.length ? ` (${route.length})` : ''}`; panels();
};
const panels = () => { $('#L').classList.toggle('shut', !prefs.L); $('#R').classList.toggle('shut', !prefs.R); $('#tL').hidden = prefs.L || view !== 'map'; $('#tR').hidden = prefs.R || view !== 'map'; document.documentElement.style.setProperty('--pw', prefs.pw + 'px'); };
const LIMIT = 8, row = (c, k) => `<div class="tr" style="${col(c.a)}"><button class="nm" data-c="${c.i}"><span class="av" style="${hue(c)}">${ini(c)}</span><span><b class="cut">${esc(c.n)}</b><small class="cut">${esc(c.l)}</small></span></button><span class="ar sm"><span class="dot"></span><span class="cut">${esc(c.a === 'Chains' ? 'Chain' : AR[c.a][0])}</span></span><span class="tags">${[...c.t].sort((x, y) => F.tags.has(y) - F.tags.has(x)).slice(0, 2).map(t => `<span class="tg${JT.includes(t) ? ' j' : ''}">${esc(t)}</span>`).join('')}${c.q ? '<span class="tg j">QMR</span>' : ''}</span><span class="dc sm">${c.dc || '–'}</span><span class="yr sm">${c.y ? c.y + ' yrs' : '–'}</span>${mark(c)}<span class="cx">${c.wa ? `<a target="_blank" rel="noopener" href="https://wa.me/${c.wa.replace(/\D/g, '').slice(0, 10)}" data-tip="WhatsApp" aria-label="WhatsApp ${esc(c.n)}">${ic('chat')}</a>` : ''}${c.ph ? `<a href="${telH(c.ph)}" data-tip="Call ${esc(c.ph)}" aria-label="Call ${esc(c.n)}">${ic('phone')}</a>` : ''}${c.w ? `<a target="_blank" rel="noopener" href="${esc(c.w)}" data-tip="Website" aria-label="Website of ${esc(c.n)}">${ic('globe')}</a>` : ''}<button data-show="${c.i}" aria-label="Show ${esc(c.n)} on the map" data-tip="Show on the map">${ic('pin')}</button></span></div>`;
const dir = A => {
  const y = $('#P').scrollTop, x = [...document.querySelectorAll('#P .fr')].map(e => e.scrollLeft), gs = groups(A, group);
  $('#P').innerHTML = `<div class="w"><div class="dh"><h2>Directory</h2><button class="btn" data-go="all" aria-pressed="${all}">${all ? 'Show fewer' : `Show all ${A.length}`}</button><button class="btn" data-go="tomap">${ic('pin')}Show ${A.length === D.length ? 'on map' : `${A.length} on map`}</button></div>
  <div class="cd tl"><div class="ct">${[['', 'All', D.length], ['a', 'Aesthetics', D.filter(c => !c.j).length], ['j', 'Joints, physio & QMR', D.filter(c => c.j).length]].map(([k, t, n]) => `<button data-cat="${k}" aria-pressed="${F.cat === k}">${esc(t)} <i>${n}</i></button>`).join('')}</div>
  <div class="rw"><div><span class="lb">Group</span>${segs('group', [['area', 'Area'], ['building', 'Building'], ['treatment', 'Treatment'], ['status', 'Status']], group)}</div><div><span class="lb">Sort</span>${segs('sort', [['years', 'Oldest first'], ['az', 'A–Z']], sort)}</div></div><div class="fc">${facets()}</div></div>
  ${gs.map(([n, l, L]) => { const op = all || exp.has(n) || L.length <= LIMIT + 2; return `<section class="cd"><div class="sec" style="${gdot(group, n, L)}"><span class="dot"></span>${esc(l)}<i>${L.length}</i>${group === 'building' ? planB(n, 'btn') : ''}</div><div class="th"><span>Clinic</span><span>Area</span><span>Treatments</span><span data-tip="Number of doctors listed">Doctors</span><span data-tip="Years in business">Years</span><span>Status</span><span style="text-align:right">Contact and map</span></div>${(op ? L : L.slice(0, LIMIT)).map(c => row(c)).join('')}${L.length > LIMIT + 2 && !all ? `<button class="more" data-exp="${esc(n)}">${op ? 'Show fewer' : `Show all ${L.length} in ${esc(l)}`}</button>` : ''}</section>`; }).join('') || `<div class="cd"><p class="empty">${why()}</p></div>`}</div>`;
  document.querySelectorAll('#P .fr').forEach((e, i) => e.scrollLeft = x[i] || 0); $('#P').scrollTop = y;
};
const over = () => {
  const y = $('#P').scrollTop, Y = D.filter(c => c.y).sort((a, b) => b.y - a.y), n = k => D.filter(c => c.st === k).length, md = Y.map(c => c.y).sort((a, b) => a - b), med = md.length % 2 ? md[md.length >> 1] : (md[md.length / 2 - 1] + md[md.length / 2]) / 2, nw = [...Y].pop(), as = Object.keys(AR).map(a => [a, D.filter(c => c.a === a).length]).sort((a, b) => b[1] - a[1]);
  $('#P').innerHTML = `<div class="w"><h2>Singapore Aesthetic & Joint Clinics</h2><p class="ld">${D.length} clinics and chains in ${Object.keys(BL).length} buildings. Longest-running is ${esc(Y[0].n)} (${Y[0].y} years); newest is ${esc(nw.n)}${nw.fy ? ` (founded ${nw.fy})` : ''}.</p>
  <div class="ts"><div><b>${D.length}</b><span>Clinics</span></div><div><b>${D.reduce((t, c) => t + (c.dc || 0), 0)}</b><span>Doctors</span></div><div><b>${med}</b><span>Median years</span></div><div><b>${D.length - Y.length}</b><span>Opening year unknown</span></div><div><b>${D.filter(c => c.j).length}</b><span>Joints and physio</span></div></div>
  <div class="cd pd"><div class="bh"><div><h3>My accounts</h3><p>Mark each clinic as your client or not yet. Tap a box to see them.</p></div>${resetB('btn')}</div><div class="sb">${[['c', 'ok'], ['p', 'wn'], ['', 'un']].filter(([k]) => n(k)).map(([k, c]) => `<i style="flex:${n(k)};background:var(--${c})"></i>`).join('')}</div><div class="s3">${[['c', 'Our clients', 'ok'], ['p', 'Not yet', 'wn'], ['', 'Unmarked', 'un']].map(([k, l, c]) => `<button data-goto="${k}"><b>${n(k)}</b><span><span class="dot" style="--c:var(--${c})"></span>${l}</span></button>`).join('')}</div>
  <div class="bu" id="bkO">${bkBox()}</div>${homeTip()}</div>
  <div class="g2"><div class="cd pd"><h3>Clinics by area</h3><p>Tap one to see it on the map.</p><div style="margin-top:10px">${as.map(([a, k]) => `<button class="br" data-amap="${esc(a)}" style="${col(a)}"><span class="cut">${esc(AR[a][0])}</span><i style="width:${k / as[0][1] * 100}%"></i><b>${k}</b></button>`).join('')}</div></div>
  <div class="cd pd"><div class="bh"><div><h3>Longest-running clinics</h3><p>Years in business as of 2026, coloured by area.</p></div><button class="btn" data-go="yrs">${yrs ? 'Show top 10' : `Show all ${Y.length}`}</button></div><div style="margin-top:10px">${(yrs ? Y : Y.slice(0, 10)).map(c => `<button class="br" data-c="${c.i}" style="${col(c.a)}"><span class="cut">${esc(c.n)}</span><i style="width:${c.y / Y[0].y * 100}%"></i><b>${c.y}</b></button>`).join('')}</div></div></div>${$('#about').innerHTML}</div>`; $('#P').scrollTop = y;
};
let seq = [];
const act = (c, k, icon, label, attrs, tag = 'a') => c && `<${tag} class="act k-${k}" ${attrs}>${ic(icon)}<span>${label}</span></${tag}>`;
const cardActs = c => { const ext = 'target="_blank" rel="noopener" href=', on = trip.includes(c.b); return `<div class="acts">${[
  act(c.ph, 'call', 'phone', 'Call', `href="${telH(c.ph || '')}"`),
  act(c.wa, 'wa', 'chat', 'WhatsApp', `${ext}"https://wa.me/${(c.wa || '').replace(/\D/g, '').slice(0, 10)}"`),
  act(c.w, 'web', 'globe', 'Website', `${ext}"${esc(c.w)}"`),
  act(1, 'dir', 'pin', 'Directions', `${ext}"https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(c.n + ' ' + c.l)}"`),
  act(1, 'map', 'map', 'Show on map', `data-show="${c.i}"`, 'button'),
  act(1, 'plan', on ? 'check' : 'plus', on ? 'In visit plan' : 'Visit plan', `data-add="${esc(c.b)}" aria-pressed="${on}" data-tip="${on ? 'Click to remove' : 'Add this building to your visit plan'}"`, 'button')].filter(Boolean).join('')}</div>`; };
const tags = c => c.t.length || c.q ? `<div class="tags">${c.t.map(t => `<span class="tg${JT.includes(t) ? ' j' : ''}">${ic(TIC[t])}${esc(t)}</span>`).join('')}${c.q ? `<span class="tg j">${ic('wave')}QMR therapy</span>` : ''}</div>` : '';
const box2 = (k, icon, h, body, side = '') => `<section class="fx x-${k}"><h3>${ic(icon)}${h}${side}</h3>${body}</section>`, lines = L => `<ul>${L.map(x => `<li>${x}</li>`).join('')}</ul>`, dl = L => `<dl>${L.filter(x => x[1]).map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl>`;
const card = () => { if (sel == null) return; const c = D[sel], o = open(c), i = seq.indexOf(sel), t = $('#C').scrollTop, dr = c.dr ? c.dr.split(/; (?![^(]*\))/) : [];
  $('#C').innerHTML = `<header style="${hue(c)}"><div class="bar"><button class="ib" data-step="-1" aria-label="Previous clinic" ${i <= 0 ? 'disabled' : ''}>${ic('back')}</button><button class="ib" data-step="1" aria-label="Next clinic" ${i < 0 || i >= seq.length - 1 ? 'disabled' : ''}>${ic('next')}</button>${i >= 0 && seq.length > 1 ? `<small>${i + 1} of ${seq.length}</small>` : ''}<button class="ib" data-go="close" aria-label="Close">${ic('x')}</button></div>
  <div class="who"><span class="av">${ini(c)}</span><div><h2>${esc(c.n)}</h2><p class="sub">${esc([c.b, c.u].filter(Boolean).join(', '))}</p></div></div><p class="pl"><span class="pill o${o.k}">${ic('clock')}${o.t}</span>${c.y ? `<span class="pill"${c.fn ? ` data-tip="${esc(c.fn)}"` : ''}>${c.y} years in business</span>` : ''}${c.ou && c.ou !== '1' ? `<span class="pill">${esc(c.ou)} outlets</span>` : ''}</p></header>
  ${mark(c)}${cardActs(c)}${tags(c)}${noteBox(c)}${homeTip()}
  ${box2('con', 'pin', 'Contact', dl([[c.ad ? 'Addresses' : 'Address', (c.ad || [c.l]).map(esc).join('<br>')], ['Phone', esc(c.ph)], ['WhatsApp', esc(c.wa)], ['Email', c.em && `<a href="mailto:${esc(c.em)}">${esc(c.em)}</a>`]]))}
  ${box2('hrs', 'clock', 'Hours', c.h ? lines(c.h.split('; ').map(esc)) : '<p>Not listed. Call before visiting.</p>')}
  ${dr.length ? box2('doc', 'med', 'Doctors', lines(dr.map(x => esc(x).replace(/(\(.*\))$/, '<span>$1</span>')))) : ''}
  ${c.jn || c.th ? box2('hrs', 'joint', 'Joints and therapies', dl([['Joints', c.jn && esc(c.jn.join(', '))], ['Therapies', c.th && esc(c.th.join(', '))]])) : ''}
  ${box2('abt', 'star', 'Known for', `<p>${esc(c.sp)}</p><p class="smy">${esc(c.sm)}</p>`)}<p class="ft">${c.fn ? esc(c.fn) + '. ' : ''}${c.sv ? `Serves: ${esc(c.sv)}. ` : ''}${c.src ? `<a href="${esc(c.src)}" target="_blank" rel="noopener">Where this came from</a>` : ''}</p>`; $('#C').scrollTop = t; };
function draw() {
  due();
  hideTip();
  const A = D.filter(c => ok(c)); live = by(order(A), c => c.b); for (const b in live) live[b].sort((a, c) => (c.f ?? -9) - (a.f ?? -9));
  document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === view)); chips(); $('#map').hidden = $('#L').hidden = $('#R').hidden = view !== 'map'; $('#P').hidden = view === 'map'; route = best(trip); $('#none').hidden = A.length > 0; $('#hello').hidden = prefs.seen || view !== 'map' || !$('#shade').hidden; if (!A.length) $('#none').innerHTML = why();
  if (view === 'map') { $('#pins').innerHTML = Object.keys(live).sort((a, b) => route.includes(b) - route.includes(a) || live[b].length - live[a].length).map(b => { const L = live[b], i = route.indexOf(b); return `<button class="pin ${i >= 0 ? 'r' : L.some(c => c.st === 'c') ? 'c' : L.some(c => c.st === 'p') ? 'p' : ''}" data-b="${esc(b)}" aria-pressed="${b === cur}" data-tip="${esc(L.slice(0, 4).map(c => c.n).join(', ') + (L.length > 4 ? ` and ${L.length - 4} more` : ''))}" aria-label="${esc(b)}, ${L.length} clinics${i >= 0 ? `, stop ${i + 1}` : ''}"><b>${i >= 0 ? i + 1 : L.length}</b><span>${esc(b)}${i >= 0 ? ` · ${L.length}` : ''}</span></button>`; }).join(''); side(A); paint(); }
  else if (view === 'dir') dir(A); else over();
  round(); card();
}
// After a filter changes, bring matches into view if none are showing.
const seek = () => { if (view !== 'map') return; const f = free(), bs = Object.keys(live); if (bs.length && !bs.some(b => { const x = px(G[b][0]), y = py(G[b][1]); return x > f.l && x < f.r && y > f.t && y < f.b; })) fit(bs); };
const go = v => { view = v; cur = null; draw(); $('#P').scrollTop = 0; if (location.hash !== '#' + v) history.replaceState(null, '', '#' + v); };
const shut = () => { document.body.classList.remove('card'); sel = null; };
const pick = b => { cur = b; if (phone()) { prefs.L = true; } draw(); $('#lb').scrollTop = 0; fly(G[b][0], G[b][1], Math.max(V.z, phone() ? 1.05 : 1.4)); };
const clear = () => { F.tags.clear(); F.qm = F.wa = F.open = false; F.cat = F.area = F.q = ''; F.st = null; $('#q').value = ''; };

/* ---------- events ---------- */
addEventListener('click', e => {
  const t = k => e.target.closest(`[data-${k}]`)?.dataset[k], a = t('add'), c = t('c'), b = t('b'), sh = t('show'), area = t('area'), G0 = t('go'), v = t('view'), cl = e.target.closest('.pin.cl');
  if (!e.target.closest('.pop') && !e.target.closest('#set, #hp')) pops();
  if (cl) return fit(cl.g, 1.3);
  if (v) return go(v);
  if (t('dest')) return bkPick(t('dest')); if (BK[G0]) return BK[G0](e); if (e.target.id === 'pick') return bkClose();
  if (t('mark') != null) { const i = +t('i'), old = was; saveMarks(); return t('mark') === '' ? toast(`${D[i].n} is back to unmarked`, putBack(old)) : undefined; }
  if (t('wipe')) return wipe(t('wipe'));
  if (G0 === 'ask') return ask(); if (G0 === 'noask' || e.target.id === 'ask') return void ($('#ask').hidden = true); if (G0 === 'undo') { undo?.(); return void ($('#toast').hidden = true); }
  if (a != null) { trip = trip.includes(a) ? trip.filter(x => x !== a) : [...trip, a]; keep(); if (trip.includes(a) && !prefs.R) toast(`${a} added to your visit plan`); return draw(); }
  if (c != null) { sel = +c; if (!e.target.closest('#C')) { const A = D.filter(x => ok(x)); seq = (cur ? live[cur] || BL[cur] : view === 'dir' ? groups(A, group).flatMap(g => g[2]) : groups(A, 'area').flatMap(g => g[2])).map(x => x.i); } card(); $('#C').scrollTop = 0; return document.body.classList.add('card'); }
  if (sh != null) { const x = D[sh]; if (!ok(x)) clear(); shut(); go('map'); return pick(x.b); }
  if (b != null) return pick(b);
  if (area != null) { F.area = F.area === area ? '' : area; cur = null; draw(); if (view === 'map') fit(Object.keys(live)); return; }
  if (t('amap') != null) { clear(); F.area = t('amap'); go('map'); return fit(Object.keys(live)); }
  if (t('goto') != null) { clear(); F.st = t('goto'); return go('dir'); }
  if (t('tag') != null) { const x = t('tag'); F.tags.has(x) ? F.tags.delete(x) : F.tags.add(x); draw(); return seek(); }
  if (t('f')) { F[t('f')] = !F[t('f')]; draw(); if (view === 'map' && Object.keys(live).length) fit(Object.keys(live)); return; }
  if (t('st') != null) { F.st = F.st === t('st') ? null : t('st'); draw(); return seek(); }
  if (t('cat') != null) { F.cat = t('cat'); F.tags.clear(); F.qm = false; return draw(); }
  if (t('group')) { group = t('group'); exp.clear(); return draw(); } if (t('sort')) { sort = t('sort'); return draw(); } if (t('list')) { list = t('list'); draw(); return void ($('#lb').scrollTop = 0); }
  if (t('greset')) { GR[t('greset')][1](); return draw(); }
  if (t('exp') != null) { exp.has(t('exp')) ? exp.delete(t('exp')) : exp.add(t('exp')); return draw(); }
  if (t('step')) { sel = seq[seq.indexOf(sel) + +t('step')] ?? sel; card(); return void ($('#C').scrollTop = 0); }
  if (t('zoom')) { const f = free(), z = Math.max(.005, Math.min(4, V.z * t('zoom'))), mx = (f.l + f.r) / 2 - innerWidth / 2, my = (f.t + f.b) / 2 - innerHeight / 2; return fly(V.x + mx / V.z, V.y + my / V.z / TILT, z); }
  if (t('th')) { prefs.theme = t('th'); return look(); }
  if (G0 === 'close') shut(); if (G0 === 'back') { cur = null; draw(); } if (G0 === 'clear') { clear(); draw(); } if (G0 === 'all') { all = !all; draw(); } if (G0 === 'yrs') { yrs = !yrs; draw(); }
  if (G0 === 'filters') { ff = !ff; draw(); $('#lb').scrollTop = 0; } if (G0 === 'island') { if (cur) { cur = null; draw(); } island(); } if (G0 === 'tour') tour(0); if (G0 === 'bye') { prefs.seen = true; keep(); $('#hello').hidden = true; } if (G0 === 'noplan') { trip = []; keep(); draw(); } if (G0 === 'example') { trip = [...EXAMPLE]; keep(); draw(); fit(trip, 1.1); } if (G0 === 'tomap') { go('map'); fit(Object.keys(live)); }
  if (G0 === 'hideL' || G0 === 'showL') { prefs.L = G0 === 'showL'; keep(); panels(); } if (G0 === 'hideR' || G0 === 'showR') { prefs.R = G0 === 'showR'; keep(); panels(); }
  if (G0 === 'reset') { Object.assign(prefs, { theme: 'auto', fs: 14, motion: true, pw: 288, L: true, R: false }); look(); toast('Settings are back to normal'); }
});
$('#scrim').onclick = shut; addEventListener('keydown', e => { if (e.key !== 'Escape') return; hideTip(); if (!$('#ask').hidden) $('#ask').hidden = true; else if (!$('#pick').hidden) bkClose(); else if (!$('#shade').hidden) endTour(); else if (document.querySelector('.pop:not(.shut)')) pops(); else shut(); });
$('#q').oninput = e => { F.q = e.target.value; cur = null; draw(); if (view === 'map' && F.q && Object.keys(live).length && Object.keys(live).length < 30) fit(Object.keys(live)); };
const POPS = { S: 'set', H: 'hp' }, pops = (o = '') => { for (const k in POPS) { $('#' + k).classList.toggle('shut', k !== o); $('#' + POPS[k]).setAttribute('aria-expanded', k === o); } };
for (const k in POPS) $('#' + POPS[k]).onclick = () => { hideTip(); pops($('#' + k).classList.contains('shut') ? k : ''); };

// Tooltips: anything with data-tip, icon-only buttons, and names cut short.
let tipT = 0, tipOn = 0; const hideTip = () => { clearTimeout(tipT); $('#tip').classList.remove('on'); };
const tipFor = t => { if (!t.closest) return; const c = t.closest('.cut'); if (c && c.scrollWidth > c.clientWidth + 1) return [c, c.textContent]; const m = t.closest('[data-mark]'); if (m && !m.dataset.mark) return [m, 'Back to unmarked']; if (m) return [m, m.getAttribute('aria-pressed') === 'true' ? 'Click to undo' : m.dataset.mark === 'c' ? 'Mark as your client' : 'Mark as not your client yet']; const d = t.closest('[data-tip]'); if (d) return [d, d.dataset.tip]; const b = t.closest('button[aria-label], a[aria-label]'); if (b && !b.textContent.trim()) return [b, b.getAttribute('aria-label')]; };
const showTip = ([el, text]) => { if (!el.isConnected || !text) return; const t = $('#tip'), r = el.getBoundingClientRect(); t.textContent = text; const w = t.offsetWidth, h = t.offsetHeight, up = r.bottom + h + 12 > innerHeight; t.style.transform = `translate(${Math.round(Math.max(8, Math.min(innerWidth - w - 8, r.x + r.width / 2 - w / 2)))}px,${Math.round(up ? r.y - h - 6 : r.bottom + 6)}px)`; t.classList.add('on'); tipOn = performance.now(); };
let tipEl = null; addEventListener('pointerover', e => { if (e.pointerType !== 'mouse' || e.buttons) return; const f = tipFor(e.target); if (f && f[0] === tipEl) return; hideTip(); tipEl = f ? f[0] : null; if (f) tipT = setTimeout(showTip, performance.now() - tipOn < 700 ? 60 : 380, f); });
addEventListener('focusin', e => { if (!e.target.matches?.(':focus-visible') || e.target.matches('input,textarea')) return; const f = tipFor(e.target); if (f) showTip(f); }); addEventListener('focusout', hideTip); addEventListener('pointerdown', hideTip, true); addEventListener('scroll', hideTip, true); addEventListener('wheel', hideTip, { passive: true });

// Short tour. Each step points at the real control.
const TOUR = [['.h1>.seg', 'Three ways to look', 'Map shows where clinics are. Directory is the full list. Overview has your totals.'], ['.cr', 'Pick an area', 'Tap one to jump there. When any filter is on, Clear all filters shows up here.'], ['.hr .search', 'Search', 'Type a clinic, doctor, treatment or building.'], ['#L', 'See who is inside', 'Tap a building to see its clinics, floor by floor. Filters narrows the list by treatment, contact or status.'], ['.zc', 'Move the map', 'Drag to move and scroll or pinch to zoom. Whole island takes you back out.'], ['#tR', 'Visit plan', 'Going out to see clinics? Tap + on the buildings you want. You get an order to visit them in and directions.'], ['#hp', 'Help is here', 'Open this any time to read more or see this again.']];
let step = 0; const endTour = () => { $('#shade').hidden = true; prefs.seen = true; keep(); $('#hp').focus({ preventScroll: true }); };
function tour(i) {
  if (!TOUR[i]) return endTour(); step = i; pops(); shut(); $('#hello').hidden = true; if (!i) { prefs.L = true; prefs.R = false; cur = null; go('map'); }
  const [q, h, t] = TOUR[i], c = $('#call'); $('#shade').hidden = false;
  c.innerHTML = `<h3>${h}</h3><p>${t}</p><div><em>${i + 1} of ${TOUR.length}</em>${i ? '<button class="tx" data-tour="-1">Back</button>' : '<button class="tx" data-tour="end">Skip</button>'}<button class="go" data-tour="1">${i === TOUR.length - 1 ? 'Done' : 'Next'}</button></div>`;
  const place = () => { const r = $(q).getBoundingClientRect(), p = 4, w = c.offsetWidth, H = c.offsetHeight, cx = Math.max(12, Math.min(innerWidth - w - 12, r.x + r.width / 2 - w / 2)), cy = Math.max(12, Math.min(innerHeight - H - 12, r.y + 40)); Object.assign($('#spot').style, { left: r.x - p + 'px', top: r.y - p + 'px', width: r.width + p * 2 + 'px', height: r.height + p * 2 + 'px' }); const at = r.bottom + H + 18 < innerHeight ? [cx, r.bottom + 14] : r.y - H - 18 > 0 ? [cx, r.y - H - 14] : [r.right + 14, cy]; c.style.left = at[0] + 'px'; c.style.top = at[1] + 'px'; };
  place(); setTimeout(place, 340); c.querySelector('.go').focus({ preventScroll: true });
}
$('#shade').addEventListener('click', e => { const t = e.target.closest('[data-tour]')?.dataset.tour; e.stopPropagation(); if (t) t === 'end' ? endTour() : tour(step + +t); });
const look = () => { const r = document.documentElement; if (prefs.theme === 'auto') delete r.dataset.theme; else r.dataset.theme = prefs.theme; r.style.setProperty('--fs', prefs.fs + 'px'); r.classList.toggle('still', !prefs.motion); $('#fs').value = prefs.fs; $('#mo').checked = prefs.motion; document.querySelectorAll('[data-th]').forEach(b => b.setAttribute('aria-pressed', b.dataset.th === prefs.theme)); keep(); colours(); draw(); };
$('#fs').oninput = e => { prefs.fs = +e.target.value; look(); }; $('#mo').onchange = e => { prefs.motion = e.target.checked; look(); };

// Drag a panel's edge to resize it; drag it far enough and it hides. On a phone the list is a sheet that drags up and down.
const grip = (el, k) => { let st = null; const h = el.querySelector('.gp'), zones = k === 'L' ? [h, el.querySelector('.pt')] : [h];
  zones.forEach(z => { z.onpointerdown = e => { if (e.target.closest('button') || (z !== h && !phone())) return; z.setPointerCapture(e.pointerId); st = { x: e.clientX, y: e.clientY, w: el.offsetWidth, h: el.offsetHeight, m: 0 }; el.classList.add('drag'); };
    z.onpointermove = e => { if (!st) return; const dx = (e.clientX - st.x) * (k === 'L' ? 1 : -1), dy = st.y - e.clientY; st.m = Math.max(st.m, Math.abs(dx), Math.abs(dy)); if (phone()) { st.to = Math.max(PEEK, Math.min(innerHeight - $('.hd').offsetHeight - NAV(), st.h + dy)); el.classList.remove('shut'); el.style.height = st.to + 'px'; return; } st.to = st.w + dx; if (k === 'L') document.documentElement.style.setProperty('--pw', Math.max(230, Math.min(520, st.to)) + 'px'); const cut = Math.min(0, st.to - (k === 'L' ? 230 : st.w)); el.style.transform = `translateX(${k === 'L' ? cut : -cut}px)`; };
    z.onpointerup = z.onpointercancel = () => { if (!st) return; const { to, m, h: h0 } = st; st = null; el.classList.remove('drag'); el.style.transform = '';
      if (phone()) { const full = innerHeight - $('.hd').offsetHeight - NAV(), half = innerHeight * .46, now0 = m < 6 ? (h0 < 80 ? half : PEEK) : [PEEK, half, full].sort((a, b) => Math.abs(a - to) - Math.abs(b - to))[0]; prefs.L = now0 > PEEK; el.style.height = ''; el.style.setProperty('--sh1', now0 + 'px'); }
      else if (m < 6) return; else if (to < (k === 'L' ? 165 : el.offsetWidth * .7)) prefs[k] = false; else if (k === 'L') prefs.pw = Math.max(230, Math.min(520, Math.round(to)));
      keep(); panels(); }; }); }; grip($('#L'), 'L'); grip($('#R'), 'R');

const PT = new Map(); let gap = 0;
const zoomAt = (x, y, k) => { const z = Math.max(.005, Math.min(4, V.z * k)), wx = x - innerWidth / 2, wy = (y - innerHeight / 2) / TILT; V.x += wx / V.z - wx / z; V.y += wy / V.z - wy / z; V.z = z; };
cv.onpointerdown = e => { fl++; busy = 0; cv.setPointerCapture(e.pointerId); PT.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; };
cv.onpointermove = e => { const o = PT.get(e.pointerId); if (!o) return; if (PT.size === 1) { V.x -= (e.clientX - o[0]) / V.z; V.y -= (e.clientY - o[1]) / V.z / TILT; } PT.set(e.pointerId, [e.clientX, e.clientY]); if (PT.size === 2) { const [a, b] = [...PT.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, d / gap); gap = d; } req(); };
cv.onpointerup = cv.onpointercancel = e => { PT.delete(e.pointerId); gap = 0; };
$('#map').addEventListener('wheel', e => { e.preventDefault(); if (performance.now() < busy) return; fl++; zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * .0022)); req(); }, { passive: false });
addEventListener('resize', () => { panels(); req(); }); document.fonts?.ready.then(req);
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', look); setInterval(() => { clock(); if (!document.activeElement?.matches('textarea,input')) draw(); }, 60000);
const h0 = location.hash.slice(1); if (['dir', 'over'].includes(h0)) view = h0;
look(); { const m = prefs.motion; prefs.motion = false; fit([...EXAMPLE, 'Liat Towers', 'International Building', 'Ngee Ann City'], 1.05); $('#hello').hidden = prefs.seen || view !== 'map'; if (phone()) { const [x, y] = G['Wisma Atria']; fly(x + 60, y - 20, .56); } prefs.motion = m; paint(); }
