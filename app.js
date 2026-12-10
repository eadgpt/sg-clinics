(() => {
  const root = document.getElementById('sgc');
  const $ = (id) => document.getElementById(id);
  const AREAS = [
    { key: 'orchard', area: 'Orchard', label: 'Orchard & Tanglin', s: 'Orchard', c: '--c-orchard' },
    { key: 'novena', area: 'Novena', label: 'Novena & Thomson', s: 'Novena', c: '--c-novena' },
    { key: 'cbd', area: 'CBD & Marina', label: 'CBD & Marina', s: 'CBD', c: '--c-cbd' },
    { key: 'east', area: 'East', label: 'East', s: 'East', c: '--c-east' },
    { key: 'west', area: 'West', label: 'West', s: 'West', c: '--c-west' },
    { key: 'north', area: 'North & North-East', label: 'North & North-East', s: 'North', c: '--c-north' },
    { key: 'chains', area: 'Islandwide chain', label: 'Islandwide chains', s: 'Chains', c: '--c-chains' }
  ];
  const areaOf = (a) => AREAS.find((x) => x.area === a) || AREAS[0];
  const S = window.SGC = { term: '', area: '', sort: 'years', allYears: false, drawn: {}, sel: null, tags: new Set(), qmr: false, wa: false, group: 'area', cat: '', status: '', pend: new Map(), expanded: new Set(), animNext: true };
  const anim = () => !root.classList.contains('no-anim');
  const fx = () => root.classList.contains('fx') && anim();
  const compact = () => root.classList.contains('d-compact');
  let notes = {};
  function refreshNotes() {
    const d = dash.data('my_notes'), o = {};
    if (d.status === 'ok' && Array.isArray(d.data)) d.data.forEach((n) => { if (n && n.clinic && String(n.text || '').trim()) o[n.clinic] = { text: String(n.text), at: n.at }; });
    notes = o;
    return d.status;
  }

  dash.calc('n_clinics', { inputs: ['clinics'], title: 'Clinics listed', description: 'Count of clinics in the list.',
    fn: (clinics) => clinics.length });
  dash.calc('n_doctors', { inputs: ['clinics'], title: 'Doctors named', description: 'Sum of doctors named in sources for each clinic.',
    fn: (clinics) => clinics.reduce((s, r) => s + (+r.doctor_count_named || 0), 0) });
  dash.calc('median_years', { inputs: ['clinics'], title: 'Median years in business', description: 'Median of years in business, clinics with a known founding year only.',
    fn: (clinics) => { const v = clinics.map((r) => r.years).filter((y) => y != null).map(Number).sort((a, b) => a - b); if (!v.length) return null; const m = Math.floor(v.length / 2); return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; } });
  dash.calc('n_unknown', { inputs: ['clinics'], title: 'Founding year not found', description: 'Clinics with no founding year in sources.',
    fn: (clinics) => clinics.filter((r) => r.founded == null).length });
  dash.calc('by_area', { inputs: ['clinics'], title: 'Clinics by area', description: 'Count of clinics in each area group.',
    fn: (clinics) => { const order = ['Orchard', 'Novena', 'CBD & Marina', 'East', 'West', 'North & North-East', 'Islandwide chain']; return order.map((area) => ({ area, count: clinics.filter((r) => r.area === area).length })); } });

  dash.calc('n_joint', { inputs: ['clinics'], title: 'Joint & physio clinics', description: 'Clinics whose category is joints and physio (regenerative, shockwave, QMR and rehab).',
    fn: (clinics) => clinics.filter((r) => r.category === 'Joints & physio').length });
  dash.calc('by_tag', { inputs: ['clinics'], title: 'Clinics by treatment', description: 'Count of clinics carrying each treatment tag; a clinic can carry several.',
    fn: (clinics) => { const order = ['Joints & physio', 'Regenerative', 'Injectables', 'Lifting & tightening', 'Lasers', 'Acne & scars', 'Pigmentation', 'Body & fat', 'Hair', 'Surgery']; return order.map((tag) => ({ tag, count: clinics.filter((r) => String(r.tags || '').split(';').map((s) => s.trim()).includes(tag)).length })); } });

  dash.calc('by_category', { inputs: ['clinics'], title: 'Clinics by type', description: 'Count of aesthetic clinics and of joint, physio and regenerative clinics.',
    fn: (clinics) => ['Aesthetic', 'Joints & physio'].map((category) => ({ category, count: clinics.filter((r) => (r.category || 'Aesthetic') === category).length })) });
  dash.calc('pipeline', { inputs: ['clinics', 'my_accounts'], title: 'My accounts by status', description: 'Clinics you marked as your client, not yet, or left unmarked. Each person sees only their own marks.',
    fn: (clinics, my_accounts) => { const st = new Map((my_accounts || []).map((a) => [a.clinic, a.status])); const c = { client: 0, prospect: 0, none: 0 }; clinics.forEach((r) => { const s = st.get(r.clinic); c[s === 'client' || s === 'prospect' ? s : 'none']++; }); return [{ status: 'Our client', count: c.client }, { status: 'Not yet', count: c.prospect }, { status: 'Unmarked', count: c.none }]; } });

  const NS = 'http://www.w3.org/2000/svg';
  const icon = (id, cls) => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'ic' + (cls ? ' ' + cls : '')); s.setAttribute('aria-hidden', 'true'); const u = document.createElementNS(NS, 'use'); u.setAttribute('href', '#i-' + id); s.append(u); return s; };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const isUrl = (u) => typeof u === 'string' && (u.startsWith('https://') || u.startsWith('http://'));
  const enc = (s) => String(s).replace(/%/g, '%25').replace(/&/g, '%26').replace(/=/g, '%3D');
  const mark = (e, field, r) => { e.dataset.source = 'clinics'; e.dataset.field = field; e.dataset.where = 'clinic=' + enc(r.clinic); return e; };
  const initials = (n) => String(n).replace(/[(].*$/, '').replace(/^(The|Dr)[ .]+/i, '').replace(/[^A-Za-z0-9 ]+/g, ' ').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const matches = (r, q) => !q || [r.clinic, r.doctors, r.specialty, r.addresses, r.serves_areas, r.summary, r.tags, r.joints, r.therapies, r.qmr ? 'qmr q-physio telea' : ''].join(' ').toLowerCase().includes(q);
  const tagsOf = (r) => String(r.tags || '').split(';').map((s) => s.trim()).filter(Boolean);
  const sorter = (a, b) => S.sort === 'az' ? a.clinic.localeCompare(b.clinic) : (((b.years ?? -1) - (a.years ?? -1)) || a.clinic.localeCompare(b.clinic));
  const host = (u) => { try { return new URL(u).hostname.replace(/^www[.]/, ''); } catch (e) { return u; } };
  const ext = (href, text, cls) => { const a = el('a', cls || null, text); a.href = href; a.target = '_blank'; a.rel = 'noopener'; return a; };
  const small = (t) => el('small', null, t);
  const copyBtn = (text, label) => { const b = el('button', 'sgc-copy'); b.type = 'button'; b.dataset.copy = text; b.setAttribute('aria-label', 'Copy ' + label); b.append(icon('copy', 'cp'), icon('check', 'ok')); return b; };
  const line = (ic, content, acts) => { const l = el('div', 'sgc-cl'); const t = el('div', 'sgc-cl-txt'); t.append(...content); l.append(icon(ic), t); if (acts && acts.length) { const a = el('div', 'sgc-acts'); a.append(...acts); l.append(a); } return l; };
  const waLink = (w) => { const digits = String(w || '').split('(')[0].replace(/[^0-9]/g, ''); return digits.length >= 8 ? 'https://wa.me/' + (digits.length === 8 ? '65' + digits : digits) : null; };
  const mapLink = (q) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);

  /* ---- figures ---- */
  const num = (name, id) => dash.draw(name, (e) => {
    const d = dash.data(id);
    if (d.status === 'loading') return;
    e.classList.remove('dash-skeleton');
    d3.select(e).interrupt();
    if (d.status !== 'ok' || d.data == null) { e.textContent = '—'; return; }
    const v = +d.data, txt = String(d.data);
    if (!S.drawn[name] && anim() && Number.isFinite(v)) {
      S.drawn[name] = true;
      d3.select(e).transition().duration(1100).ease(d3.easeCubicOut)
        .tween('text', () => { const i = d3.interpolateNumber(0, v); return (t) => { e.textContent = String(Math.round(i(t))); }; })
        .on('end', () => { e.textContent = txt; }).on('interrupt', () => { e.textContent = txt; });
    } else { S.drawn[name] = true; e.textContent = txt; }
  });
  num('n-clinics', 'n_clinics'); num('n-doctors', 'n_doctors'); num('median-years', 'median_years'); num('n-unknown', 'n_unknown'); num('n-joint', 'n_joint');

  dash.draw('chip-all', (e) => { const d = dash.data('n_clinics'); e.textContent = d.status === 'ok' && d.data != null ? String(d.data) : '—'; });
  AREAS.forEach((A) => {
    const cnt = (e) => { const d = dash.data('by_area'); const row = d.status === 'ok' ? (d.data || []).find((r) => r.area === A.area) : null; e.textContent = row ? String(row.count) : '—'; };
    dash.draw('chip-' + A.key, cnt);
  });

  dash.draw('lede', (e) => {
    const d = dash.data('clinics');
    if (d.status === 'loading') return;
    e.classList.remove('dash-skeleton');
    e.replaceChildren();
    if (d.status !== 'ok' || !d.data.length) { e.textContent = 'The clinic list could not load.'; return; }
    const known = d.data.filter((r) => r.years != null).sort((a, b) => b.years - a.years);
    const orchard = d.data.filter((r) => r.area === 'Orchard').length;
    const oldest = known[0], newest = known[known.length - 1];
    const span = (t, attrs) => { const s = el('span', null, t); Object.assign(s.dataset, attrs); return s; };
    e.append(span(String(d.data.length), { source: 'n_clinics' }), ' clinics and chains. Orchard holds the most (',
      span(String(orchard), { source: 'by_area', field: 'count', where: 'area=Orchard' }), '). Longest-running is ' + oldest.clinic + ' (',
      mark(el('span', null, String(oldest.years)), 'years', oldest), ' years); newest is ' + newest.clinic + ' (founded ',
      mark(el('span', null, String(newest.founded)), 'founded', newest), '). Includes ', span(String(d.data.filter((r) => r.category === 'Joints & physio').length), { source: 'n_joint' }), ' joint, physio and regenerative clinics. Tap any clinic for its card.');
  });

  /* ---- map ---- */
  const LAND = [[103.605,1.315],[103.62,1.345],[103.65,1.372],[103.675,1.4],[103.7,1.422],[103.73,1.445],[103.76,1.452],[103.79,1.449],[103.81,1.458],[103.835,1.468],[103.86,1.462],[103.875,1.445],[103.9,1.43],[103.915,1.415],[103.94,1.4],[103.965,1.385],[103.99,1.378],[104.02,1.368],[104.04,1.345],[104.035,1.325],[104.0,1.318],[103.97,1.31],[103.935,1.3],[103.9,1.295],[103.875,1.287],[103.862,1.272],[103.845,1.262],[103.82,1.264],[103.795,1.272],[103.77,1.285],[103.74,1.297],[103.71,1.3],[103.68,1.292],[103.65,1.298],[103.625,1.305]];
  const ISLETS = [[103.828,1.249,.017,.005],[103.958,1.409,.026,.007],[103.705,1.263,.03,.009]];
  const SPOT = { 'Orchard': { at: [103.832,1.304], d: [103.79,1.336] }, 'Novena': { at: [103.844,1.322], d: [103.878,1.357] }, 'CBD & Marina': { at: [103.851,1.283], d: [103.888,1.257] }, 'East': { at: [103.945,1.352], d: [103.948,1.352] }, 'West': { at: [103.74,1.35], d: [103.722,1.362] }, 'North & North-East': { at: [103.83,1.41], d: [103.818,1.418] } };
  dash.draw('area-map', (box) => {
    const d = dash.data('by_area');
    if (d.status === 'loading') return;
    box.replaceChildren();
    if (d.status !== 'ok' || !d.data) { box.append(el('div', 'msg', d.status === 'error' ? 'This map failed to load.' : '—')); return; }
    const first = !S.drawn.map && anim(); S.drawn.map = true;
    const W = box.clientWidth || 320;
    const L0 = 103.59, L1 = 104.06, A0 = 1.235, A1 = 1.482, padB = 14;
    const H0 = Math.round(W * (A1 - A0) / (L1 - L0)), H = H0 + padB;
    const px = (lon) => (lon - L0) / (L1 - L0) * W, py = (lat) => (A1 - lat) / (A1 - A0) * H0;
    const svg = d3.select(box).append('svg').attr('width', W).attr('height', H).attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', 'Map of Singapore with one bubble per area, sized by number of clinics');
    svg.append('ellipse').attr('class', 'ring-i').attr('cx', px(103.825)).attr('cy', py(1.36)).attr('rx', W * 0.485).attr('ry', H0 * 0.47);
    const land = svg.append('path').attr('class', 'land' + (first ? ' draw' : '')).attr('d', d3.line().curve(d3.curveCatmullRomClosed.alpha(0.5))(LAND.map(([a, b]) => [px(a), py(b)])));
    if (first) land.style('--len', String(Math.ceil(land.node().getTotalLength())));
    ISLETS.forEach(([a, b, rx, ry]) => svg.append('ellipse').attr('class', 'islet').attr('cx', px(a)).attr('cy', py(b)).attr('rx', rx / (L1 - L0) * W).attr('ry', ry / (A1 - A0) * H0));
    const tip = d3.select(box).append('div').attr('class', 'sgc-tip').style('display', 'none');
    const showTip = (ev, t) => { const [x, y] = d3.pointer(ev, box); tip.style('display', null).text(t); const tw = tip.node().offsetWidth; tip.style('left', Math.min(Math.max(0, x + 12), box.clientWidth - tw) + 'px').style('top', (y + 16) + 'px'); };
    const placed = d.data.filter((r) => SPOT[r.area]);
    const maxc = d3.max(placed, (r) => r.count) || 1;
    const rad = (c) => 7 + W * 0.05 * Math.sqrt(c / maxc);
    placed.forEach((r, i) => {
      const A = areaOf(r.area), sp = SPOT[r.area], R = rad(r.count);
      const ax = px(sp.at[0]), ay = py(sp.at[1]), bx = px(sp.d[0]), by = py(sp.d[1]);
      if (Math.hypot(ax - bx, ay - by) > R) { svg.append('path').attr('class', 'lead').attr('d', `M${ax},${ay}L${bx},${by}`); svg.append('circle').attr('class', 'pin').attr('cx', ax).attr('cy', ay).attr('r', 2.4); }
      const g = svg.append('g').attr('class', 'bub' + (S.area === r.area ? ' sel' : '') + (first ? ' enter' : '')).attr('transform', `translate(${bx},${by})`)
        .attr('data-filter', r.area).attr('tabindex', '0').attr('role', 'button').attr('aria-label', `${A.label}: ${r.count} clinics. Show only this area`)
        .style('--c', `var(${A.c})`).style('--d', (0.9 + i * 0.12) + 's').style('--p', (i * 0.45) + 's');
      const inner = g.append('g').attr('class', 'inner');
      inner.append('circle').attr('class', 'ring').attr('r', R);
      inner.append('circle').attr('class', 'b').attr('r', R);
      inner.append('text').attr('class', 'n').attr('data-source', 'by_area').attr('data-field', 'count').attr('data-where', 'area=' + enc(r.area)).text(String(r.count));
      inner.append('text').attr('class', 'l').attr('y', R + 11).text(A.s);
      g.on('pointermove', (ev) => showTip(ev, `${A.label}: ${r.count} clinics`)).on('pointerleave', () => tip.style('display', 'none'));
    });
    const ch = d.data.find((r) => r.area === 'Islandwide chain');
    if (ch) {
      const pw = 104, ph = 24;
      const g = svg.append('g').attr('class', 'bub chainb' + (S.area === ch.area ? ' sel' : '') + (first ? ' enter' : '')).attr('transform', `translate(${Math.min(W - pw - 2, px(103.955))},${Math.min(H - ph - 2, py(1.268))})`)
        .attr('data-filter', ch.area).attr('tabindex', '0').attr('role', 'button').attr('aria-label', `Islandwide chains: ${ch.count} groups. Show only chains`).style('--d', '1.7s');
      const inner = g.append('g').attr('class', 'inner');
      inner.append('rect').attr('width', pw).attr('height', ph).attr('rx', ph / 2);
      const t = inner.append('text').attr('x', 12).attr('y', ph / 2);
      t.append('tspan').text('Chains · ');
      t.append('tspan').attr('data-source', 'by_area').attr('data-field', 'count').attr('data-where', 'area=' + enc(ch.area)).text(String(ch.count));
      t.append('tspan').text(' islandwide');
      g.on('pointermove', (ev) => showTip(ev, `Islandwide chains: ${ch.count} groups with outlets across the island`)).on('pointerleave', () => tip.style('display', 'none'));
    }
    const lg = el('div', 'sgc-legend');
    d.data.forEach((r) => {
      const A = areaOf(r.area);
      const b = el('button', S.area === r.area ? 'sel' : null); b.type = 'button'; b.dataset.filter = r.area; b.style.setProperty('--c', `var(${A.c})`);
      const n = el('b', null, String(r.count)); n.dataset.source = 'by_area'; n.dataset.field = 'count'; n.dataset.where = 'area=' + enc(r.area);
      b.append(el('span', 'dot'), A.s + ' ', n); lg.append(b);
    });
    box.append(lg);
  });

  /* ---- years chart ---- */
  function bars(box, rows, o) {
    box.replaceChildren();
    const w = box.clientWidth || 300;
    const fs = parseFloat(getComputedStyle(box).fontSize) || 16;
    const rowH = Math.round(fs * (compact() ? 1.45 : 1.75)), top = 2;
    const svg = d3.select(box).append('svg').attr('width', w).attr('height', rows.length * rowH + top + 4).attr('role', 'img').attr('aria-label', o.aria);
    const probe = svg.append('g');
    let lw = 0;
    rows.forEach((r) => { const t = probe.append('text').text(r[o.label]); lw = Math.max(lw, t.node().getComputedTextLength()); });
    const vw = probe.append('text').attr('class', 'v').text(String(d3.max(rows, (r) => r[o.value]) || 0)).node().getComputedTextLength();
    probe.remove();
    lw = Math.min(lw + 10, w * 0.46);
    const x = d3.scaleLinear().domain([0, d3.max(rows, (r) => r[o.value]) || 1]).range([0, Math.max(20, w - lw - vw - 14)]);
    const tip = d3.select(box).append('div').attr('class', 'sgc-tip').style('display', 'none');
    const g = svg.selectAll('g.r').data(rows).join('g').attr('class', 'r').attr('transform', (r, i) => `translate(0,${top + i * rowH})`);
    g.append('rect').attr('width', w).attr('height', rowH).style('fill', 'transparent');
    const maxc = Math.max(6, Math.floor((lw - 10) / (fs * 0.43)));
    g.append('text').attr('x', lw - 10).attr('y', rowH / 2).attr('dy', '0.35em').attr('text-anchor', 'end').text((r) => { const s = String(r[o.label]); return s.length > maxc ? s.slice(0, maxc - 1) + '…' : s; });
    const b = g.append('rect').attr('class', 'bar').attr('x', lw).attr('y', rowH * 0.18).attr('height', rowH * 0.64).attr('rx', Math.min(6, rowH * 0.22)).attr('width', (r) => Math.max(3, x(r[o.value]))).style('fill', (r) => o.color(r));
    g.append('text').attr('class', 'v').attr('x', (r) => lw + Math.max(3, x(r[o.value])) + 6).attr('y', rowH / 2).attr('dy', '0.35em').text((r) => o.fmt(r));
    if (o.animate) { b.classed('pre', true).style('transition-delay', (r, i) => (Math.min(i, 20) * 0.035) + 's'); requestAnimationFrame(() => requestAnimationFrame(() => b.classed('pre', false))); }
    g.on('pointermove', (ev, r) => { const [px, py] = d3.pointer(ev, box); tip.style('display', null).text(o.tip(r)); const tw = tip.node().offsetWidth; tip.style('left', Math.min(Math.max(0, px + 12), box.clientWidth - tw) + 'px').style('top', (py + 16) + 'px'); })
      .on('pointerleave', () => tip.style('display', 'none'));
  }
  dash.draw('years-chart', (box) => {
    const d = dash.data('clinics');
    if (d.status === 'loading') return;
    if (d.status !== 'ok') { box.replaceChildren(el('div', 'msg', d.status === 'error' ? 'This chart failed to load.' : '—')); return; }
    const first = !S.drawn.years && anim(); S.drawn.years = true;
    let rows = d.data.filter((r) => r.years != null).map((r) => ({ ...r, years: +r.years, c: areaOf(r.area).c })).sort((a, b) => b.years - a.years || a.clinic.localeCompare(b.clinic));
    if (!S.allYears) rows = rows.slice(0, compact() ? 10 : 12);
    bars(box, rows, { label: 'clinic', value: 'years', color: (r) => `var(${r.c})`, fmt: (r) => String(r.years), tip: (r) => `${r.clinic}: founded ${r.founded}, ${r.years} years · ${areaOf(r.area).label}`, aria: 'Bar chart of years in business for clinics with a known founding year', animate: first });
  });

  /* ---- directory ---- */
  const ST_LABEL = { client: 'Our client', prospect: 'Not yet', none: 'Unmarked' };
  function statusMap() {
    const m = new Map(), d = dash.data('my_accounts');
    if (d.status === 'ok' && Array.isArray(d.data)) d.data.forEach((a) => { if (a && a.clinic) m.set(a.clinic, a.status === 'client' || a.status === 'prospect' ? a.status : ''); });
    S.pend.forEach((v, k) => m.set(k, v));
    return m;
  }
  function stToggle(r, st, big) {
    const g = el('div', 'sgc-st' + (big ? ' big' : '')); g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Account status for ' + r.clinic); g.dataset.clinic = r.clinic;
    const mk = (val, ic, label) => { const b = el('button'); b.type = 'button'; b.dataset.act = 'status'; b.dataset.val = val; b.setAttribute('aria-pressed', st === val ? 'true' : 'false'); if (ic) b.append(icon(ic)); b.append(label); return b; };
    g.append(mk('client', 'check', 'Client'), mk('prospect', null, 'Not yet'));
    return g;
  }
  function trEl(r, st, delay) {
    const A = areaOf(r.area);
    const w = el('div', 'sgc-tr' + (st ? ' st-' + st : '') + (delay != null ? ' enter' : ''));
    if (delay != null) w.style.animationDelay = delay + 's';
    w.dataset.clinic = r.clinic; w.style.setProperty('--c', `var(${A.c})`);
    const main = el('button', 'sgc-tr-main'); main.type = 'button'; main.setAttribute('aria-haspopup', 'dialog');
    const ava = el('span', 'sgc-ava', initials(r.clinic)); ava.setAttribute('aria-hidden', 'true');
    const nm = mark(el('span', 'nm', r.clinic), 'clinic', r);
    if (notes[r.clinic]) { const dot = el('span', 'has-note'); dot.title = 'You have notes on this clinic'; nm.append(dot); }
    const tx = el('span', 'tx'); tx.append(nm, el('span', 'lc', r.location || ''));
    main.append(ava, tx);
    const meta = el('span', 'c-meta');
    const area = el('span', 'c-area'); area.append(el('span', 'dot'), A.s);
    const tags = el('span', 'c-tags');
    if (r.qmr) tags.append(el('span', 'sgc-tagp qmr', 'QMR'));
    tagsOf(r).slice(0, 2).forEach((t) => tags.append(el('span', 'sgc-tagp' + (t === 'Joints & physio' || t === 'Regenerative' ? ' jt' : ''), t)));
    const n = +r.doctor_count_named || 0;
    const docs = el('span', 'c-docs'); docs.append(icon('person'));
    if (n) docs.append(mark(el('span', null, String(n)), 'doctor_count_named', r)); else docs.append('—');
    const yrs = el('span', 'c-yrs');
    if (r.years != null) yrs.append(mark(el('span', null, String(r.years)), 'years', r), ' yrs'); else yrs.append('—');
    meta.append(area, tags, docs, yrs);
    const acts = el('div', 'c-acts');
    const wl = waLink(r.whatsapp);
    if (wl) { const a = ext(wl, null, 'sgc-mini'); a.setAttribute('aria-label', 'WhatsApp ' + r.clinic); a.append(icon('chat')); acts.append(a); }
    if (r.phone) { const p = el('button', 'sgc-mini'); p.type = 'button'; p.dataset.copy = r.phone; p.setAttribute('aria-label', 'Copy phone number of ' + r.clinic); p.append(icon('phone')); acts.append(p); }
    if (isUrl(r.website)) { const a = ext(r.website, null, 'sgc-mini'); a.setAttribute('aria-label', 'Website of ' + r.clinic); a.append(icon('globe')); acts.append(a); }
    w.append(main, meta, stToggle(r, st), acts);
    return w;
  }
  const keyOf = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120) || 'clinic';
  function saveStatus(clinic, status) {
    const ok = SGCStore.setStatus(clinic, status);
    $('unsaved').hidden = ok;
    if (S.sel) dash.draw('detail');
    for (const b of root.querySelectorAll('.sgc-acc-b')) b.setAttribute('aria-pressed', S.status === b.dataset.val ? 'true' : 'false');
  }
  function rowEl(r, A, delay) {
    const wrap = el('div', 'sgc-row' + (delay != null ? ' enter' : ''));
    if (delay != null) wrap.style.animationDelay = delay + 's';
    wrap.dataset.clinic = r.clinic;
    wrap.style.setProperty('--c', `var(${A.c})`);
    const head = el('button', 'sgc-row-head rip'); head.type = 'button'; head.setAttribute('aria-haspopup', 'dialog');
    const ava = el('span', 'sgc-ava', initials(r.clinic)); ava.setAttribute('aria-hidden', 'true');
    const main = el('span', 'sgc-row-main');
    main.append(mark(el('span', 'sgc-name', r.clinic), 'clinic', r), el('span', 'sgc-sub', r.location), el('span', 'sgc-sub2', r.specialty));
    const end = el('span', 'sgc-row-end');
    if (r.years != null) { const p = el('span', 'sgc-pill' + (r.years >= 15 ? ' old' : r.years <= 5 ? ' new' : '')); p.append(mark(el('span', null, String(r.years)), 'years', r), ' yrs'); end.append(p); }
    if (r.qmr) end.prepend(el('span', 'sgc-tagp qmr', 'QMR'));
    end.append(icon('chevr', 'sgc-chev-r'));
    head.append(ava, main, end);
    wrap.append(head);
    return wrap;
  }
  const TAGS = ['Joints & physio', 'Regenerative', 'Injectables', 'Lifting & tightening', 'Lasers', 'Acne & scars', 'Pigmentation', 'Body & fat', 'Hair', 'Surgery'];
  const TAG_IC = { 'Joints & physio': 'joint', 'Regenerative': 'spark', 'Injectables': 'drop', 'Lifting & tightening': 'lift', 'Lasers': 'beam', 'Acne & scars': 'face', 'Pigmentation': 'sun', 'Body & fat': 'body', 'Hair': 'hair', 'Surgery': 'scalpel' };
  const TAGC = ['--c-novena', '--tint', '--c-orchard', '--c-cbd', '--c-east', '--c-west', '--c-north', '--c-chains', '--c-orchard', '--c-cbd'];
  const JTAGS = ['Joints & physio', 'Regenerative'];
  const ATAGS = TAGS.filter((t) => !JTAGS.includes(t));
  const filtering = () => !!(S.area || S.term.trim() || S.tags.size || S.qmr || S.wa || S.status || S.cat);
  const filtered = (rows, sm) => { const q = S.term.trim().toLowerCase(); return rows.filter((r) => (!S.cat || (r.category || 'Aesthetic') === S.cat) && (!S.area || r.area === S.area) && matches(r, q) && [...S.tags].every((t) => tagsOf(r).includes(t)) && (!S.qmr || r.qmr) && (!S.wa || waLink(r.whatsapp)) && (!S.status || (sm.get(r.clinic) || 'none') === S.status)).sort(sorter); };

  function cardEl(r, delay) {
    const A = areaOf(r.area);
    const c = el('div', 'sgc-cc' + (delay != null ? ' enter' : ''));
    if (delay != null) c.style.animationDelay = delay + 's';
    c.dataset.clinic = r.clinic; c.style.setProperty('--c', `var(${A.c})`);
    const b = el('button', 'sgc-cc-btn rip'); b.type = 'button'; b.setAttribute('aria-haspopup', 'dialog');
    const top = el('span', 'sgc-cc-top');
    const ava = el('span', 'sgc-ava', initials(r.clinic)); ava.setAttribute('aria-hidden', 'true');
    top.append(ava, el('span', 'sgc-cc-area', A.s));
    if (r.years != null) { const p = el('span', 'sgc-pill' + (r.years >= 15 ? ' old' : r.years <= 5 ? ' new' : '')); p.append(mark(el('span', null, String(r.years)), 'years', r), ' yrs'); top.append(p); }
    const tg = el('span', 'sgc-cc-tags');
    if (r.qmr) tg.append(el('span', 'sgc-tagp qmr', 'QMR'));
    tagsOf(r).slice(0, 3).forEach((t) => tg.append(el('span', 'sgc-tagp' + (t === 'Joints & physio' || t === 'Regenerative' ? ' jt' : ''), t)));
    b.append(top, mark(el('span', 'sgc-cc-name', r.clinic), 'clinic', r), el('span', 'sgc-cc-loc', r.location || ''), tg);
    const foot = el('div', 'sgc-cc-foot');
    const n = +r.doctor_count_named || 0;
    const who = el('span', 'who'); who.append(icon('person'));
    if (n) who.append(mark(el('span', null, String(n)), 'doctor_count_named', r), n === 1 ? ' doctor' : ' doctors');
    else who.append(r.category === 'Joints & physio' ? 'Therapist-led' : 'Team not listed');
    const acts = el('span', 'acts');
    const wl = waLink(r.whatsapp);
    if (wl) { const a = ext(wl, null, 'sgc-mini'); a.setAttribute('aria-label', 'WhatsApp ' + r.clinic); a.append(icon('chat')); acts.append(a); }
    if (r.phone) { const p = el('button', 'sgc-mini'); p.type = 'button'; p.dataset.copy = r.phone; p.setAttribute('aria-label', 'Copy phone number of ' + r.clinic); p.append(icon('phone')); acts.append(p); }
    if (isUrl(r.website)) { const a = ext(r.website, null, 'sgc-mini'); a.setAttribute('aria-label', 'Website of ' + r.clinic); a.append(icon('globe')); acts.append(a); }
    foot.append(who, acts);
    c.append(b, foot);
    return c;
  }
  function groupsOf(rows, sm) {
    const free = !filtering();
    if (S.group === 'status') {
      return [['client', '--ok'], ['prospect', '--warn'], ['none', '--label3']].map(([k, c]) => ({ key: 's:' + k, label: ST_LABEL[k], c, rows: rows.filter((r) => (sm.get(r.clinic) || 'none') === k), cnt: free ? { source: 'pipeline', where: 'status=' + enc(ST_LABEL[k]) } : null }));
    }
    if (S.group === 'treatment') {
      const base = S.cat === 'Aesthetic' ? ATAGS : S.cat ? JTAGS : TAGS;
      const list = S.tags.size ? base.filter((t) => S.tags.has(t)) : base;
      const gs = list.map((t) => ({ key: 't:' + t, label: t, c: TAGC[TAGS.indexOf(t)], rows: rows.filter((r) => tagsOf(r).includes(t)), cnt: free ? { source: 'by_tag', where: 'tag=' + enc(t) } : null }));
      if (!S.tags.size) gs.push({ key: 't:other', label: 'Other', c: '--label3', rows: rows.filter((r) => !tagsOf(r).length) });
      return gs;
    }
    return AREAS.map((A) => ({ key: 'a:' + A.key, label: A.label, c: A.c, rows: rows.filter((r) => r.area === A.area), cnt: free ? { source: 'by_area', where: 'area=' + enc(A.area) } : null }));
  }
  dash.draw('dir', (box) => {
    const d = dash.data('clinics');
    if (d.status === 'loading') return;
    box.classList.remove('dash-skeleton');
    box.replaceChildren();
    if (d.status !== 'ok') { box.append(el('div', 'sgc-empty', d.status === 'error' ? 'The directory failed to load.' : '—')); return; }
    const enter = S.animNext && anim(); S.animNext = false;
    const sm = statusMap(); refreshNotes();
    const gs = groupsOf(filtered(d.data, sm), sm).filter((g) => g.rows.length);
    if (!gs.length) {
      const e = el('div', 'sgc-empty'); e.append(icon('search'), el('p', null, 'No clinics match. Try a doctor’s surname, a mall, or fewer treatment filters.'));
      const b = el('button', 'sgc-btn rip', 'Clear all filters'); b.type = 'button'; b.dataset.act = 'clear'; e.append(b); box.append(e); return;
    }
    const head = el('div', 'sgc-thead'); head.setAttribute('aria-hidden', 'true');
    ['Clinic', 'Area', 'Treatments', 'Doctors', 'Years', 'Status', 'Contact'].forEach((t) => head.append(el('span', null, t)));
    const LIMIT = 8;
    let k = 0;
    gs.forEach((g) => {
      const open = S.expanded.has(g.key) || g.rows.length <= LIMIT + 2;
      const sec = el('section', 'sgc-grp');
      sec.dataset.key = g.key; sec.style.setProperty('--c', `var(${g.c})`);
      const h = el('div', 'sgc-grp-h');
      const h3 = el('h3'); h3.append(el('span', 'dot'), g.label); h.append(h3);
      if (g.cnt) { const n = el('span', 'cnt', String(g.rows.length)); n.dataset.source = g.cnt.source; n.dataset.field = 'count'; n.dataset.where = g.cnt.where; h.append(n); }
      sec.append(h, head.cloneNode(true));
      const tb = el('div', 'sgc-table');
      (open ? g.rows : g.rows.slice(0, LIMIT)).forEach((r, i) => tb.append(trEl(r, sm.get(r.clinic) || '', enter && i < 12 ? Math.min(k++, 30) * 0.02 + i * 0.025 : null)));
      sec.append(tb);
      if (g.rows.length > LIMIT + 2) { const more = el('button', 'sgc-grp-more', open ? 'Show fewer' : 'Show all in ' + g.label); more.type = 'button'; more.dataset.act = 'all'; sec.append(more); }
      box.append(sec);
    });
  });
  dash.draw('facets', (box) => {
    const d = dash.data('by_tag');
    if (d.status === 'loading') return;
    box.classList.remove('dash-skeleton'); box.replaceChildren();
    if (d.status !== 'ok' || !d.data) return;
    const mk = (act, val, label, cls, on, ic) => { const b = el('button', 'sgc-facet rip' + (cls ? ' ' + cls : '')); b.type = 'button'; b.dataset.act = act; if (val) b.dataset.val = val; b.setAttribute('aria-pressed', on ? 'true' : 'false'); if (ic) b.append(icon(ic, 'fi')); b.append(label); return b; };
    const tagBtn = (t) => { const b = mk('tag', t.tag, t.tag + ' ', JTAGS.includes(t.tag) ? 'jt' : '', S.tags.has(t.tag), TAG_IC[t.tag]); const n = el('span', 'n', String(t.count)); n.dataset.source = 'by_tag'; n.dataset.field = 'count'; n.dataset.where = 'tag=' + enc(t.tag); b.append(n); return b; };
    const row = (cls, label, items) => { const r = el('div', 'sgc-frow ' + cls); const c = el('div', 'sgc-fchips'); c.append(...items); r.append(el('span', 'sgc-flab', label), c); return r; };
    if (S.cat !== 'Joints & physio') box.append(row('arow', 'Aesthetic', d.data.filter((t) => ATAGS.includes(t.tag)).map(tagBtn)));
    if (S.cat !== 'Aesthetic') box.append(row('jrow', 'Joints', [...d.data.filter((t) => JTAGS.includes(t.tag)).map(tagBtn), mk('qmr', null, 'QMR therapy', 'qmr', S.qmr, 'wave')]));
    const more = [mk('wa', null, 'Has WhatsApp', '', S.wa, 'chat')];
    if (S.tags.size || S.qmr || S.wa) more.push(mk('clear-facets', null, 'Clear filters', 'clear', false, 'x'));
    box.append(row('orow', 'Contact', more));
  });
  ['client', 'prospect', 'none'].forEach((k, i) => dash.draw('acc-' + k, (e) => { const d = dash.data('pipeline'); e.textContent = d.status === 'ok' && d.data ? String(d.data[i].count) : '—'; }));
  dash.draw('acc-bar', (box) => {
    const d = dash.data('pipeline');
    if (d.status === 'loading') return;
    box.replaceChildren();
    if (d.status !== 'ok' || !d.data) return;
    const tot = d3.sum(d.data, (r) => r.count) || 1;
    d.data.forEach((r, i) => { const s = el('span', 'seg s' + i); s.style.width = (r.count / tot * 100) + '%'; s.title = r.status + ': ' + r.count; box.append(s); });
  });
  ['all', 'a', 'j'].forEach((k) => dash.draw('cat-' + k, (e) => {
    if (k === 'all') { const d = dash.data('n_clinics'); e.textContent = d.status === 'ok' && d.data != null ? String(d.data) : '—'; return; }
    const d = dash.data('by_category'); const r = d.status === 'ok' && d.data ? d.data[k === 'a' ? 0 : 1] : null; e.textContent = r ? String(r.count) : '—';
  }));
  function setCat(c) {
    S.cat = c;
    const keep = c === 'Aesthetic' ? ATAGS : c ? JTAGS : TAGS;
    [...S.tags].forEach((t) => { if (!keep.includes(t)) S.tags.delete(t); });
    if (c === 'Aesthetic') S.qmr = false;
    for (const b of root.querySelectorAll('#cat-seg button')) b.setAttribute('aria-pressed', b.dataset.cat === c ? 'true' : 'false');
  }
  for (const b of root.querySelectorAll('#cat-seg button')) b.addEventListener('click', () => { pop(b); setCat(b.dataset.cat); S.animNext = true; redrawDir(); });
  function redrawDir() {
    dash.draw('dir'); dash.draw('facets');
    if (S.sel) dash.draw('detail');
    for (const b of root.querySelectorAll('.sgc-acc-b')) b.setAttribute('aria-pressed', S.status === b.dataset.val ? 'true' : 'false');
  }


  /* ---- pop-out clinic card ---- */
  dash.draw('detail', (box) => {
    box.replaceChildren();
    if (!S.sel) return;
    const d = dash.data('clinics');
    if (d.status !== 'ok') { box.append(el('div', 'sgc-empty', d.status === 'loading' ? 'Loading…' : 'Details failed to load.')); return; }
    const r = d.data.find((x) => x.clinic === S.sel); if (!r) return;
    const A = areaOf(r.area);
    box.style.setProperty('--c', `var(${A.c})`);
    let i = 0; const st = (e) => { e.classList.add('stg'); e.style.setProperty('--i', String(i++)); return e; };

    const cv = el('div', 'sgc-cover');
    const mono = el('span', 'mono', initials(r.clinic)); mono.setAttribute('aria-hidden', 'true');
    const badges = el('div', 'badges');
    badges.append(el('span', 'bdg', A.label));
    if (r.years != null) { const b = el('span', 'bdg'); b.append(mark(el('span', null, String(r.years)), 'years', r), ' years'); badges.append(b); }
    if (r.qmr) badges.append(el('span', 'bdg qmr', r.qmr === 'Reported' ? 'QMR · reported' : 'QMR'));
    if (r.outlets && r.outlets !== '1') badges.append(el('span', 'bdg', r.outlets + ' outlets'));
    const h = mark(el('h2', null, r.clinic), 'clinic', r); h.id = 'modal-title';
    cv.append(el('i', 'blob'), mono, badges, h, el('div', 'loc', r.location), stToggle(r, statusMap().get(r.clinic) || '', true));
    box.append(cv);

    const qas = el('div', 'sgc-qas');
    const qa = (ic, label, o) => {
      let b;
      if (o && o.href) { b = ext(o.href, null, 'sgc-qa rip'); }
      else if (o && o.copy) { b = el('button', 'sgc-qa rip'); b.type = 'button'; b.dataset.copy = o.copy; b.setAttribute('aria-label', 'Copy ' + label.toLowerCase()); }
      else { b = el('span', 'sgc-qa off'); b.setAttribute('aria-disabled', 'true'); }
      b.append(icon(ic), el('span', null, label)); qas.append(st(b));
    };
    const wl = waLink(r.whatsapp);
    const firstAddr = String(r.addresses || '').split(';')[0].trim();
    qa('phone', 'Phone', r.phone ? { copy: r.phone } : null);
    qa('chat', 'WhatsApp', wl ? { href: wl } : null);
    qa('mail', 'Email', r.email ? { copy: r.email } : null);
    qa('globe', 'Website', isUrl(r.website) ? { href: r.website } : null);
    qa('pin', 'Map & photos', { href: mapLink(r.clinic + ' ' + (firstAddr || 'Singapore')) });
    box.append(qas);

    const body = el('div', 'sgc-mbody');
    const c1 = el('div', 'sgc-col'), c2 = el('div', 'sgc-col');
    if (r.summary) c1.append(st(el('p', 'sgc-summary', r.summary)));
    const facts = el('div', 'sgc-facts');
    const fact = (v, lab, field) => { const f = el('div', 'sgc-fact'); const bv = el('b', null, v); if (field && v !== '—') mark(bv, field, r); f.append(bv, el('span', null, lab)); return f; };
    facts.append(fact(r.founded != null ? String(r.founded) : '—', 'Founded', 'founded'), fact(r.years != null ? String(r.years) : '—', 'Years', 'years'),
      fact(String(r.doctor_count_named || 0), 'Doctors named', 'doctor_count_named'), fact(String(r.outlets || '—'), 'Outlets'));
    c1.append(st(facts));
    const docs = String(r.doctors || '').split(';').map((s) => s.trim()).filter(Boolean);
    if (docs.length) {
      const wd = el('div'); wd.append(el('p', 'sgc-sec-t', r.category === 'Joints & physio' ? 'Doctors & therapists' : 'Doctors'));
      const grid = el('div', 'sgc-docgrid');
      docs.forEach((s) => { const dc = el('div', 'sgc-doc'); const av = el('span', 'av', initials(s) || '•'); av.setAttribute('aria-hidden', 'true'); dc.append(av, el('span', 't', s)); grid.append(dc); });
      wd.append(grid); c1.append(st(wd));
    }
    if (r.specialty) { const k = el('div'); k.append(el('p', 'sgc-sec-t', 'Known for'), el('p', 'sgc-tag', r.specialty)); c1.append(st(k)); }
    if (r.joints || r.therapies) {
      const jw = el('div'); jw.append(el('p', 'sgc-sec-t', 'Joints & therapies'));
      if (r.joints) { const jt = el('div', 'sgc-jt'); String(r.joints).split(';').map((s) => s.trim()).filter(Boolean).forEach((s) => jt.append(el('span', null, s))); jw.append(jt); }
      if (r.therapies) jw.append(el('p', 'sgc-tag', String(r.therapies).split(';').map((s) => s.trim()).filter(Boolean).join(' · ')));
      c1.append(st(jw));
    }
    if (r.tags) { const tg = el('div', 'sgc-cc-tags'); tagsOf(r).forEach((t) => tg.append(el('span', 'sgc-tagp' + (t === 'Joints & physio' || t === 'Regenerative' ? ' jt' : ''), t))); c1.append(st(tg)); }
    if (r.founded_note) { const n = el('p', 'sgc-note'); n.append(icon('info'), el('span', null, r.founded_note)); c1.append(st(n)); }

    const ct = el('div'); ct.append(el('p', 'sgc-sec-t', 'Contact'));
    const card = el('div', 'sgc-contact');
    const addrs = String(r.addresses || '').split(';').map((s) => s.trim()).filter(Boolean);
    if (addrs.length) {
      const blocks = addrs.map((a) => { const b = el('div', 'sgc-addr'); const t = el('div'); t.append(el('span', null, a), el('br'), ext(mapLink(a + ', Singapore'), 'Open in Maps')); b.append(t, copyBtn(a, 'address')); return b; });
      card.append(line('pin', [small(addrs.length > 1 ? addrs.length + ' addresses' : 'Address'), ...blocks]));
    }
    if (r.phone) card.append(line('phone', [small('Phone'), el('span', null, r.phone)], [copyBtn(r.phone, 'phone number')]));
    if (r.whatsapp) {
      const acts = [copyBtn(r.whatsapp, 'WhatsApp number')];
      if (wl) { const a = ext(wl, null, 'sgc-copy'); a.setAttribute('aria-label', 'Open WhatsApp chat'); a.append(icon('out')); acts.unshift(a); }
      card.append(line('chat', [small('WhatsApp'), el('span', null, r.whatsapp)], acts));
    }
    if (r.email) card.append(line('mail', [small('Email'), el('span', null, r.email)], [copyBtn(r.email, 'email address')]));
    if (isUrl(r.website)) card.append(line('globe', [small('Website'), ext(r.website, host(r.website))]));
    if (r.hours) card.append(line('clock', [small('Hours'), el('span', null, r.hours)]));
    if (!r.phone && !r.whatsapp && !r.email) card.append(el('div', 'sgc-none', 'No phone or email found in sources; try the website or source page.'));
    ct.append(card); c2.append(st(ct));
    const foot = el('div', 'sgc-foot');
    if (r.serves_areas) foot.append(el('span', null, 'Serves: ' + r.serves_areas));
    if (isUrl(r.source)) { const a = ext(r.source, 'Source'); a.append(icon('out')); foot.append(a); }
    c2.append(st(foot));
    body.append(c1, c2); box.append(body);
  });

  const modal = $('modal'), mcard = $('modal-card'), mbody = $('modal-body');
  const rowFor = (name) => [...root.querySelectorAll('.sgc-dir [data-clinic]')].find((x) => x.dataset.clinic === name);
  const visibleNames = () => [...new Set([...root.querySelectorAll('.sgc-dir [data-clinic]')].map((x) => x.dataset.clinic))];
  const fitModal = () => { if (modal.hidden) return; const R = root.getBoundingClientRect(); modal.style.top = (-R.top) + 'px'; modal.style.height = innerHeight + 'px'; };
  const navState = () => { const l = visibleNames(), k = l.indexOf(S.sel); $('modal-prev').disabled = k <= 0; $('modal-next').disabled = k < 0 || k >= l.length - 1; };
  const zoomFrom = (src) => { const a = src.getBoundingClientRect(), b = mcard.getBoundingClientRect(); const s = Math.max(0.25, Math.min(1, a.width / b.width)); return `translate(${(a.left + a.width / 2) - (b.left + b.width / 2)}px,${(a.top + a.height / 2) - (b.top + b.height / 2)}px) scale(${s})`; };
  const ntxt = $('pnote-text'), nst = $('pnote-st');
  let noteFor = null, noteT = null;
  const when = (iso) => { try { return new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; } };
  let noteDirty = false;
  function saveNote() {
    clearTimeout(noteT); noteT = null;
    if (!noteFor) return;
    const clinic = noteFor, t = ntxt.value.slice(0, 20000), at = new Date().toISOString();
    noteDirty = false;
    const ok = SGCStore.setNote(clinic, t, at);
    refreshNotes();
    if (noteFor === clinic) nst.textContent = ok ? (t.trim() ? 'Saved on this device ' + when(at) : '') : 'Couldn’t save: this browser’s storage is full or blocked';
    updateBackup();
  }
  function showNote() {
    if (noteT) saveNote();
    noteFor = S.sel; noteDirty = false;
    refreshNotes();
    const n = noteFor && notes[noteFor];
    ntxt.value = n ? n.text : '';
    nst.textContent = n ? 'Saved ' + when(n.at) : '';
  }
  ntxt.addEventListener('input', () => { noteDirty = true; nst.textContent = 'Typing…'; clearTimeout(noteT); noteT = setTimeout(saveNote, 600); });
  ntxt.addEventListener('blur', () => { if (noteT) saveNote(); });
  dash.onData(() => {
    refreshNotes();
    if (!modal.hidden && noteFor && !noteDirty && !noteT && document.activeElement !== ntxt) { const n = notes[noteFor]; ntxt.value = n ? n.text : ''; }
    updateBackup();
  });

  /* ---- backup: reminder bar, destination chooser, Google Drive, iCloud, file ---- */
  const DAY = 864e5;
  const GOOGLE_CLIENT_ID = '559260781320-s56se8o4gp9gm5p959ev2pve3hbjj08g.apps.googleusercontent.com';
  const DRIVE_NAME = 'SG Clinics notes backup.json';
  const DEST_LABEL = { gdrive: 'Google Drive', icloud: 'iCloud Drive', file: 'a file' };
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} };
  const getDest = () => { const d = lsGet('sgc-bk-dest'); return DEST_LABEL[d] ? d : null; };
  const isTouch = () => matchMedia('(pointer: coarse)').matches;
  const isApple = () => /iP(hone|ad|od)|Macintosh/.test(navigator.userAgent);
  const bkMsg = (t, kind) => { const m = $('bk-msg'); m.textContent = t; m.dataset.kind = kind || ''; };
  const stamp = () => { const d = new Date(), p = (x) => String(x).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()); };
  const backupBody = () => JSON.stringify(SGCStore.exportData(), null, 1);

  function updateBackup() {
    const bar = $('backup'); if (!bar) return;
    const n = SGCStore.pending(), last = SGCStore.lastBackup(), old = SGCStore.oldestPending(), dest = getDest();
    const late = n > 0 && old && Date.now() - Date.parse(old) > 3 * DAY;
    bar.classList.toggle('due', n > 0); bar.classList.toggle('late', !!late);
    $('bk-title').textContent = n > 0 ? (n === 1 ? '1 change not backed up' : n + ' changes not backed up') : last ? 'All backed up' : SGCStore.hasAny() ? 'Saved on this device only' : 'Notes stay on this device';
    const where = dest ? 'Backs up to ' + DEST_LABEL[dest] + '.' : '';
    $('bk-sub').textContent = n > 0
      ? (late ? 'Over 3 days old. Tap Back up so you don’t lose them.' : 'Tap Back up to keep a copy safe. ' + where)
      : last ? 'Last backup ' + when(last) + '. ' + where : 'Nothing is uploaded unless you tap Back up.';
    $('bk-change').hidden = !dest;
  }

  /* chooser sheet (shared by Back up and Import) */
  const pick = $('pick');
  let pickMode = 'save';
  function openPick(mode) {
    pickMode = mode;
    $('pick-title').textContent = mode === 'save' ? 'Where should we save your backup?' : 'Where is your backup?';
    $('pick-sub').textContent = mode === 'save' ? 'We’ll remember your choice, so next time it’s one tap.' : 'Your notes from the backup are added to this device. If a clinic has notes in both, the newer one is kept.';
    $('pick-gd-sub').textContent = mode === 'save' ? 'Easiest. Sign in once, then it’s one tap. Saved in your own Drive.' : 'Finds your newest backup by itself.';
    $('pick-ic-sub').textContent = mode === 'save' ? 'We’ll show you where to tap. Takes a few taps each time.' : 'Pick the backup file from iCloud Drive.';
    $('pick-fl-t').textContent = mode === 'save' ? 'Save a file myself' : 'Choose a file';
    $('pick-fl-sub').textContent = mode === 'save' ? 'Saves to Downloads. You move it where you like.' : 'From Downloads, Google Drive or anywhere else.';
    $('pick-guide').hidden = true; $('pick-opts').hidden = false;
    pick.hidden = false; requestAnimationFrame(() => pick.classList.add('in'));
    if (mode === 'save' || getDest() === 'gdrive') loadGis();
  }
  function closePick() { pick.classList.remove('in'); setTimeout(() => { pick.hidden = true; }, anim() ? 300 : 0); }
  $('pick-close').addEventListener('click', closePick);
  $('pick-scrim').addEventListener('click', closePick);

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
    SGCStore.markBackedUp(); afterImport();
    bkMsg('Backed up to your Google Drive. The file is called “' + DRIVE_NAME.replace('.json', '') + '”.', 'ok');
  }
  async function gdRestore() {
    const f = await gdFind();
    if (!f) { bkMsg('No backup found in this Google Drive yet. On your other device, tap Back up and choose Google Drive first.', 'warn'); return; }
    reportImport(await gdPull(f), 'Google Drive (saved ' + when(f.modifiedTime) + ')');
  }

  /* iCloud Drive: share sheet on phones, chosen folder on Chrome/Edge computers, else download */
  const idb = (fn) => new Promise((res, rej) => { try { const o = indexedDB.open('sgc', 1); o.onupgradeneeded = () => o.result.createObjectStore('kv'); o.onsuccess = () => { const tx = o.result.transaction('kv', 'readwrite'); const st = tx.objectStore('kv'); const q = fn(st); tx.oncomplete = () => res(q && q.result); tx.onerror = () => rej(tx.error); }; o.onerror = () => rej(o.error); } catch (e) { rej(e); } });
  const canShareFile = () => { try { return isTouch() && navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.json', { type: 'application/json' })] }); } catch (e) { return false; } };
  function download(name, body) {
    const url = URL.createObjectURL(new Blob([body], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  function showGuide(steps, btnText) {
    $('pick-opts').hidden = true; $('pick-guide').hidden = false;
    $('pick-steps').replaceChildren(...steps.map((t) => { const li = el('li'); li.innerHTML = t; return li; }));
    $('pick-go').textContent = btnText;
    pick.hidden = false; requestAnimationFrame(() => pick.classList.add('in'));
  }
  let guideAct = null;
  $('pick-go').addEventListener('click', async () => { const f = guideAct; guideAct = null; closePick(); if (f) await run(f); });
  $('pick-back').addEventListener('click', () => { $('pick-guide').hidden = true; $('pick-opts').hidden = false; });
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
  function afterImport() { refreshNotes(); S.animNext = false; redrawDir(); if (!modal.hidden) showNote(); updateBackup(); }
  function reportImport(r, from) {
    afterImport();
    const parts = [];
    if (r.notes) parts.push(r.notes + (r.notes === 1 ? ' note' : ' notes'));
    if (r.marks) parts.push(r.marks + (r.marks === 1 ? ' client mark' : ' client marks'));
    bkMsg(parts.length ? 'Restored ' + parts.join(' and ') + ' from ' + from + '.' + (r.kept ? ' Kept ' + r.kept + ' newer ones already here.' : '') : 'You’re up to date. Nothing newer in ' + from + '.', 'ok');
  }

  async function run(fn) {
    const bs = [$('bk-save'), $('bk-load')]; bs.forEach((b) => { b.disabled = true; });
    $('backup').classList.add('busy');
    try { if (noteT) saveNote(); await fn(); }
    catch (e) { console.error(e); bkMsg((e && e.message && e.message.length < 160) ? e.message : 'Something went wrong. Please try again.', 'warn'); }
    finally { bs.forEach((b) => { b.disabled = false; }); $('backup').classList.remove('busy'); updateBackup(); }
  }
  function doSave(dest) {
    lsSet('sgc-bk-dest', dest); updateBackup();
    if (dest === 'gdrive') { bkMsg('Saving to Google Drive…'); return run(gdBackup); }
    if (dest === 'icloud') return run(icloudSave);
    return run(async () => fileSave());
  }
  function doLoad(src) {
    if (src === 'gdrive') { bkMsg('Looking in Google Drive…'); return run(gdRestore); }
    $('bk-file').value = ''; $('bk-file').click();
  }
  for (const b of pick.querySelectorAll('[data-dest]')) b.addEventListener('click', () => {
    const d = b.dataset.dest;
    if (pickMode === 'save') { if (d !== 'icloud' || !canShareFile()) closePick(); doSave(d); }
    else { closePick(); doLoad(d); }
  });
  $('bk-save').addEventListener('click', (ev) => { pop(ev.currentTarget); const d = getDest(); if (d) doSave(d); else openPick('save'); });
  $('bk-load').addEventListener('click', (ev) => { pop(ev.currentTarget); openPick('load'); });
  $('bk-change').addEventListener('click', (ev) => { ev.preventDefault(); openPick('save'); });
  $('bk-file').addEventListener('change', async (ev) => {
    const f = ev.target.files && ev.target.files[0]; if (!f) return;
    try { if (f.size > 5e6) throw new Error('too big'); reportImport(SGCStore.importData(JSON.parse(await f.text())), 'that file'); }
    catch (e) { bkMsg('That file isn’t a clinic notes backup. Pick a file named clinic-notes-backup-….json.', 'warn'); }
  });
  if (getDest() === 'gdrive') loadGis().catch(() => {});
  updateBackup();

  /* ---- Add to Home Screen tip (iPhone/iPad Safari) ---- */
  (() => {
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
    let off = false; try { off = localStorage.getItem('sgc-hometip') === 'off'; } catch (e) {}
    const tip = $('home-tip'); if (!tip) return;
    tip.hidden = !(ios && !standalone && !off);
    $('home-tip-x').addEventListener('click', () => { tip.hidden = true; try { localStorage.setItem('sgc-hometip', 'off'); } catch (e) {} });
  })();
  $('pnote-copy').addEventListener('click', (ev) => {
    refreshNotes();
    const names = Object.keys(notes).sort();
    const txt = names.length ? names.map((k) => k + ' (' + when(notes[k].at) + ')\n' + notes[k].text).join('\n\n') : '';
    if (!txt) { nst.textContent = 'No notes yet'; return; }
    ev.stopPropagation();
    const b = ev.currentTarget; b.dataset.copy = txt; doCopy(b);
  });
  function openClinic(name, src) {
    S.sel = name; mbody.classList.remove('swap-n', 'swap-p');
    dash.draw('detail'); showNote();
    modal.hidden = false; fitModal(); mcard.scrollTop = 0;
    if (anim() && src) { mcard.style.transition = 'none'; mcard.style.transform = zoomFrom(src); mcard.style.opacity = '0'; void mcard.offsetWidth; mcard.style.transition = ''; }
    requestAnimationFrame(() => { modal.classList.add('in'); mcard.style.transform = ''; mcard.style.opacity = ''; });
    navState();
    $('modal-close').focus({ preventScroll: true });
  }
  function closeModal() {
    if (modal.hidden) return;
    if (noteT) saveNote();
    if (SGCStore.pending()) { const b = $('backup'); b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge'); }
    const src = S.sel && rowFor(S.sel);
    modal.classList.remove('in');
    if (anim() && src) { mcard.style.transform = zoomFrom(src); mcard.style.opacity = '0'; }
    setTimeout(() => { modal.hidden = true; mcard.style.transform = ''; mcard.style.opacity = ''; const h = src && src.querySelector('button'); S.sel = null; if (h) h.focus({ preventScroll: true }); }, anim() ? 420 : 0);
  }
  function step(dir) {
    const l = visibleNames(), k = l.indexOf(S.sel), n = l[k + dir];
    if (!n) return;
    S.sel = n; dash.draw('detail'); showNote();
    mbody.classList.remove('swap-n', 'swap-p'); void mbody.offsetWidth; mbody.classList.add(dir > 0 ? 'swap-n' : 'swap-p');
    mcard.scrollTop = 0; navState();
  }
  $('modal-close').addEventListener('click', closeModal);
  $('modal-scrim').addEventListener('click', closeModal);
  $('modal-prev').addEventListener('click', () => step(-1));
  $('modal-next').addEventListener('click', () => step(1));
  let sw = null;
  mcard.addEventListener('pointerdown', (ev) => { if (ev.target.closest('textarea, .sgc-pnote')) { sw = null; return; } sw = { x: ev.clientX, y: ev.clientY, top: mcard.scrollTop }; });
  mcard.addEventListener('pointerup', (ev) => {
    if (!sw) return; const dx = ev.clientX - sw.x, dy = ev.clientY - sw.y;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) step(dx < 0 ? 1 : -1);
    else if (dy > 110 && sw.top <= 0 && Math.abs(dy) > Math.abs(dx) * 1.6) closeModal();
    sw = null;
  });

  /* ---- controls ---- */
  const search = $('clinic-search'), clear = $('search-clear');
  search.addEventListener('input', () => { S.term = search.value; clear.hidden = !search.value; redrawDir(); });
  clear.addEventListener('click', (ev) => { ev.preventDefault(); search.value = ''; S.term = ''; clear.hidden = true; redrawDir(); search.focus(); });

  const pop = (e) => { if (!anim()) return; e.classList.remove('pop'); void e.getBoundingClientRect(); e.classList.add('pop'); };
  root.addEventListener('animationend', (ev) => { const t = ev.target; if (!t.classList) return; if (ev.animationName === 'sgcPop') t.classList.remove('pop'); if (ev.animationName === 'sgcRip') t.classList.remove('rippling'); });

  function selectArea(area, scroll) {
    S.area = area;
    let chip = null;
    for (const c of root.querySelectorAll('.sgc-chip')) { const on = c.dataset.area === area; c.setAttribute('aria-pressed', on ? 'true' : 'false'); if (on) chip = c; }
    for (const b of root.querySelectorAll('[data-filter]')) b.classList.toggle('sel', !!area && b.dataset.filter === area);
    if (chip) { pop(chip); chip.scrollIntoView({ behavior: anim() ? 'smooth' : 'auto', block: 'nearest', inline: 'center' }); }
    S.animNext = true; redrawDir();
    if (scroll) { const dir = $('directory'); const t = dir.getBoundingClientRect().top; if (t > innerHeight * 0.5 || t < 0) dir.scrollIntoView({ behavior: anim() ? 'smooth' : 'auto', block: 'start' }); }
  }
  for (const chip of root.querySelectorAll('.sgc-chip')) chip.addEventListener('click', () => selectArea(chip.dataset.area, true));
  for (const b of root.querySelectorAll('#sort-seg button')) b.addEventListener('click', () => { S.sort = b.dataset.sort; for (const x of root.querySelectorAll('#sort-seg button')) x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); pop(b); S.animNext = true; redrawDir(); });
  for (const b of root.querySelectorAll('#group-seg button')) b.addEventListener('click', () => { S.group = b.dataset.group; pressSeg('#group-seg', 'group', S.group); pop(b); S.animNext = true; redrawDir(); });
  for (const b of root.querySelectorAll('#view-seg button')) b.addEventListener('click', () => { S.view = b.dataset.view; pressSeg('#view-seg', 'view', S.view); pop(b); S.animNext = true; redrawDir(); });
  $('years-toggle').addEventListener('click', () => { S.allYears = !S.allYears; $('years-more').hidden = S.allYears; $('years-less').hidden = !S.allYears; $('years-toggle').setAttribute('aria-expanded', S.allYears ? 'true' : 'false'); S.drawn.years = false; dash.draw('years-chart'); });

  let toastT;
  const toast = (ok) => { const t = $('toast'); $('toast-ok').hidden = !ok; $('toast-fail').hidden = ok; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 1800); };
  function doCopy(btn) {
    const ok = () => { btn.classList.add('done'); pop(btn); toast(true); setTimeout(() => btn.classList.remove('done'), 1600); };
    try { if (!navigator.clipboard) throw new Error('no clipboard'); navigator.clipboard.writeText(btn.dataset.copy).then(ok, () => toast(false)); } catch (e) { toast(false); }
  }
  root.addEventListener('click', (ev) => {
    const cb = ev.target.closest('[data-copy]');
    if (cb) { ev.preventDefault(); doCopy(cb); return; }
    const f = ev.target.closest('[data-filter]');
    if (f) { const a = f.dataset.filter; selectArea(S.area === a ? '' : a, true); return; }
    const act = ev.target.closest('[data-act]');
    if (act) {
      const a = act.dataset.act, sec = act.closest('.sgc-grp');
      if (a === 'tag') { const v = act.dataset.val; if (S.tags.has(v)) S.tags.delete(v); else S.tags.add(v); S.animNext = true; redrawDir(); return; }
      if (a === 'qmr') { S.qmr = !S.qmr; S.animNext = true; redrawDir(); return; }
      if (a === 'wa') { S.wa = !S.wa; S.animNext = true; redrawDir(); return; }
      if (a === 'clear-facets') { S.tags.clear(); S.qmr = false; S.wa = false; S.animNext = true; redrawDir(); return; }
      if (a === 'status') { const it = act.closest('[data-clinic]'); if (!it) return; const cur = statusMap().get(it.dataset.clinic) || ''; pop(act); saveStatus(it.dataset.clinic, cur === act.dataset.val ? '' : act.dataset.val); return; }
      if (a === 'sfilter') { pop(act); S.status = S.status === act.dataset.val ? '' : act.dataset.val; selectArea(S.area, true); return; }
      if (a === 'clear') { setCat(''); S.status = ''; S.tags.clear(); S.qmr = false; S.wa = false; S.term = ''; search.value = ''; clear.hidden = true; selectArea('', false); return; }
      if (a === 'spot') { pop(act); setCat('Joints & physio'); selectArea('', true); return; }
      if (a === 'all' && sec) { const kk = sec.dataset.key; if (S.expanded.has(kk)) { S.expanded.delete(kk); sec.scrollIntoView({ behavior: anim() ? 'smooth' : 'auto', block: 'start' }); } else S.expanded.add(kk); redrawDir(); return; }
      if ((a === 'left' || a === 'right') && sec) { const sh = sec.querySelector('.sgc-shelf'); if (sh) sh.scrollBy({ left: (a === 'left' ? -1 : 1) * sh.clientWidth * 0.85, behavior: anim() ? 'smooth' : 'auto' }); return; }
    }
    const head = ev.target.closest('.sgc-tr-main, .sgc-row-head, .sgc-cc-btn') || (!ev.target.closest('button, a, .sgc-st') && ev.target.closest('.sgc-tr'));
    if (head) { const item = head.closest('[data-clinic]'); openClinic(item.dataset.clinic, item); }
  });

  /* ---- settings ---- */
  const sheet = $('settings'), scrim = $('scrim'), sBtn = $('settings-btn');
  const setSheet = (on) => { sheet.classList.toggle('show', on); scrim.classList.toggle('show', on); sBtn.setAttribute('aria-expanded', on ? 'true' : 'false'); if (on) pop(sBtn); };
  sBtn.addEventListener('click', () => setSheet(!sheet.classList.contains('show')));
  $('settings-done').addEventListener('click', () => setSheet(false));
  scrim.addEventListener('click', () => setSheet(false));
  const prefs = { theme: 'auto', anim: true, fx: true, density: 'compact', fs: 16 };
  try { Object.assign(prefs, JSON.parse(localStorage.getItem('sgc-prefs') || '{}')); } catch (e) {}
  if (prefs.density !== 'standard') prefs.density = 'compact';
  const save = () => { try { localStorage.setItem('sgc-prefs', JSON.stringify(prefs)); } catch (e) {} };
  let chartT;
  const redrawCharts = () => { cancelAnimationFrame(chartT); chartT = requestAnimationFrame(() => { dash.draw('area-map'); dash.draw('years-chart'); }); };
  const pressSeg = (sel, attr, val) => { for (const b of root.querySelectorAll(sel + ' button')) b.setAttribute('aria-pressed', b.dataset[attr] === val ? 'true' : 'false'); };
  const applyTheme = () => { root.classList.remove('t-light', 't-dark', 't-auto'); root.classList.add('t-' + prefs.theme); pressSeg('#theme-seg', 'theme', prefs.theme); };
  const applyMotion = () => { root.classList.toggle('no-anim', !prefs.anim); root.classList.toggle('fx', !!prefs.anim && !!prefs.fx); $('anim-switch').checked = !!prefs.anim; $('fx-switch').checked = !!prefs.fx; $('fx-switch').disabled = !prefs.anim; $('fx-row').classList.toggle('dim', !prefs.anim); if (!fx()) for (const e of root.querySelectorAll('.reveal')) e.classList.add('seen'); };
  const applyDensity = () => { root.classList.toggle('d-compact', prefs.density === 'compact'); pressSeg('#density-seg', 'density', prefs.density); };
  const applyFs = () => { const v = Math.min(21, Math.max(13, +prefs.fs || 16)); root.style.setProperty('--fs', v + 'px'); $('font-size').value = String(v); };
  applyTheme(); applyMotion(); applyDensity(); applyFs();
  for (const b of root.querySelectorAll('#theme-seg button')) b.addEventListener('click', () => { prefs.theme = b.dataset.theme; applyTheme(); pop(b); save(); });
  for (const b of root.querySelectorAll('#density-seg button')) b.addEventListener('click', () => { prefs.density = b.dataset.density; applyDensity(); pop(b); save(); redrawCharts(); });
  $('anim-switch').addEventListener('change', (ev) => { prefs.anim = ev.target.checked; applyMotion(); save(); });
  $('fx-switch').addEventListener('change', (ev) => { prefs.fx = ev.target.checked; applyMotion(); save(); });
  $('font-size').addEventListener('input', (ev) => { prefs.fs = +ev.target.value; applyFs(); save(); redrawCharts(); });

  /* ---- ambient motion: ripple, tilt, reveal, bar shadow ---- */
  root.addEventListener('pointerdown', (ev) => {
    if (!anim()) return;
    const t = ev.target.closest('.rip'); if (!t) return;
    const b = t.getBoundingClientRect();
    t.style.setProperty('--px', (ev.clientX - b.left) + 'px'); t.style.setProperty('--py', (ev.clientY - b.top) + 'px');
    t.classList.remove('rippling'); void t.offsetWidth; t.classList.add('rippling');
  });
  let tilted = null;
  root.addEventListener('pointermove', (ev) => {
    if (ev.pointerType !== 'mouse') return;
    const t = fx() ? ev.target.closest('.tilt') : null;
    if (tilted && tilted !== t) { tilted.style.setProperty('--rx', '0deg'); tilted.style.setProperty('--ry', '0deg'); }
    tilted = t; if (!t) return;
    const b = t.getBoundingClientRect();
    t.style.setProperty('--rx', (((ev.clientX - b.left) / b.width - 0.5) * 5).toFixed(2) + 'deg');
    t.style.setProperty('--ry', ((0.5 - (ev.clientY - b.top) / b.height) * 5).toFixed(2) + 'deg');
  });
  root.addEventListener('pointerleave', () => { if (tilted) { tilted.style.setProperty('--rx', '0deg'); tilted.style.setProperty('--ry', '0deg'); tilted = null; } });
  const reveals = [...root.querySelectorAll('.reveal')];
  let io = null;
  const onSeen = (ents) => ents.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); } });
  try { io = new IntersectionObserver(onSeen, { root: document, rootMargin: '0px 0px -6% 0px', threshold: 0.04 }); }
  catch (e) { try { io = new IntersectionObserver(onSeen, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 }); } catch (e2) { io = null; } }
  if (io) reveals.forEach((e) => io.observe(e)); else reveals.forEach((e) => e.classList.add('seen'));
  const bar = $('bar');
  const onScroll = () => { bar.classList.toggle('scrolled', root.getBoundingClientRect().top < -8); fitModal(); place(); };
  document.addEventListener('scroll', onScroll, { passive: true, capture: true });
  addEventListener('resize', () => { fitModal(); place(); });

  /* ---- help guide ---- */
  const coach = $('coach'), spot = $('coach-spot'), bub = $('coach-bubble'), up = $('arrow-up'), down = $('arrow-down');
  const steps = [...coach.querySelectorAll('.sgc-step')];
  let ci = -1, placeT = [];
  const targetOf = (s) => s.dataset.target === 'first-row' ? root.querySelector('.sgc-dir [data-clinic] button') : $(s.dataset.target);
  function place() {
    if (ci < 0) return;
    const t = targetOf(steps[ci]); if (!t) return;
    const R = root.getBoundingClientRect(), r = t.getBoundingClientRect(), pad = 6;
    spot.style.top = (r.top - R.top - pad) + 'px'; spot.style.left = (r.left - R.left - pad) + 'px';
    spot.style.width = (r.width + pad * 2) + 'px'; spot.style.height = (r.height + pad * 2) + 'px';
    const bw = bub.offsetWidth, bh = bub.offsetHeight, W = root.clientWidth;
    const below = r.bottom + bh + 80 < innerHeight || r.top < bh + 80;
    const bl = Math.min(Math.max(16, r.left - R.left + r.width / 2 - bw / 2), W - bw - 16);
    const bt = below ? (r.bottom - R.top + pad + 58) : (r.top - R.top - pad - 58 - bh);
    bub.style.left = bl + 'px'; bub.style.top = bt + 'px';
    up.hidden = !below; down.hidden = below;
    const ax = Math.min(Math.max(12, r.left - R.left + Math.min(r.width, 600) / 2 - bl - 15), bw - 42);
    up.style.left = ax + 'px'; down.style.left = ax + 'px';
  }
  function show(i) {
    if (i < 0 || i >= steps.length) return endTour();
    if (!targetOf(steps[i])) return show(i + (i >= ci ? 1 : -1));
    ci = i;
    steps.forEach((s, k) => { s.hidden = k !== i; });
    $('coach-back').disabled = i === 0;
    $('coach-nx').hidden = i === steps.length - 1; $('coach-dn').hidden = i !== steps.length - 1;
    const t = targetOf(steps[i]);
    if (!bar.contains(t)) t.scrollIntoView({ behavior: anim() ? 'smooth' : 'auto', block: 'center' });
    placeT.forEach(clearTimeout);
    place(); placeT = [setTimeout(place, 300), setTimeout(place, 700)];
    $('coach-next').focus({ preventScroll: true });
  }
  function endTour() { ci = -1; coach.hidden = true; placeT.forEach(clearTimeout); $('help-btn').focus({ preventScroll: true }); }
  /* help panel: saving and backing up notes */
  const help = $('help');
  const setDev = (d) => {
    for (const b of help.querySelectorAll('#help-dev button')) b.setAttribute('aria-pressed', b.dataset.dev === d ? 'true' : 'false');
    for (const e of help.querySelectorAll('.hp-sec [data-dev]')) e.hidden = e.dataset.dev !== d;
  };
  const guessDev = () => { const ua = navigator.userAgent; if (/iP(hone|ad|od)/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'iphone'; if (/Android/i.test(ua)) return 'android'; return 'computer'; };
  setDev(guessDev());
  for (const b of help.querySelectorAll('#help-dev button')) b.addEventListener('click', () => { pop(b); setDev(b.dataset.dev); });
  const openHelp = () => { setSheet(false); closeModal(); pop($('help-btn')); help.hidden = false; $('help-card').scrollTop = 0; requestAnimationFrame(() => help.classList.add('in')); $('help-close').focus({ preventScroll: true }); };
  const closeHelp = (back) => { if (help.hidden) return; help.classList.remove('in'); setTimeout(() => { help.hidden = true; }, anim() ? 300 : 0); if (back !== false) $('help-btn').focus({ preventScroll: true }); };
  $('help-btn').addEventListener('click', openHelp);
  $('help-close').addEventListener('click', () => closeHelp());
  $('help-scrim').addEventListener('click', () => closeHelp());
  $('help-tour').addEventListener('click', () => { closeHelp(false); coach.hidden = false; ci = -1; show(0); });
  $('coach-next').addEventListener('click', () => show(ci + 1));
  $('coach-back').addEventListener('click', () => show(ci - 1));
  $('coach-close').addEventListener('click', endTour);
  document.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Escape' && ev.target && ev.target.closest && ev.target.closest('textarea, input')) return;
    if (ev.key === 'Escape') { if (!help.hidden) closeHelp(); else if (ci >= 0) endTour(); else if (!modal.hidden) closeModal(); else if (sheet.classList.contains('show')) setSheet(false); return; }
    if (!help.hidden) return;
    if (ci >= 0) { if (ev.key === 'ArrowRight') show(ci + 1); if (ev.key === 'ArrowLeft' && ci > 0) show(ci - 1); return; }
    if (!modal.hidden) { if (ev.key === 'ArrowRight') step(1); if (ev.key === 'ArrowLeft') step(-1); return; }
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.closest && ev.target.closest('svg [data-filter]')) { ev.preventDefault(); const a = ev.target.closest('[data-filter]').dataset.filter; selectArea(S.area === a ? '' : a, true); }
  });
})();
