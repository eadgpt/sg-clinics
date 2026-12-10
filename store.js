/* Standalone runtime for the clinic dashboard.
   - window.dash: tiny stand-in for the drawing/data API the page script uses.
   - window.SGCStore: notes and client marks, kept only in this browser's localStorage.
   Nothing here sends data anywhere. */
(() => {
  const K = { notes: 'sgc-notes', acc: 'sgc-accounts', meta: 'sgc-backup' };
  const read = (k) => { try { const v = JSON.parse(localStorage.getItem(k) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };

  /* ---- data sources and derived values ---- */
  let clinics = null, clinicsStatus = 'loading';
  const SOURCES = {
    clinics: () => clinics,
    my_accounts: () => Object.entries(read(K.acc)).map(([clinic, v]) => ({ clinic, status: (v && v.status) || '', at: v && v.at })),
    my_notes: () => Object.entries(read(K.notes)).map(([clinic, v]) => ({ clinic, text: (v && typeof v.text === 'string') ? v.text : '', at: v && v.at }))
  };
  const calcs = new Map();
  const draws = new Map();
  const listeners = [];
  let cache = new Map();

  function data(id) {
    if (cache.has(id)) return cache.get(id);
    let r;
    if (id === 'clinics') r = clinicsStatus === 'ok' ? { status: 'ok', data: clinics } : { status: clinicsStatus, data: null };
    else if (SOURCES[id]) r = { status: 'ok', data: SOURCES[id]() };
    else if (calcs.has(id)) {
      const c = calcs.get(id);
      const ins = c.inputs.map(data);
      const bad = ins.find((d) => d.status !== 'ok');
      if (bad) r = { status: bad.status, data: null };
      else { try { r = { status: 'ok', data: c.fn(...ins.map((d) => d.data)) }; } catch (e) { console.error(id, e); r = { status: 'error', data: null }; } }
    } else r = { status: 'error', data: null };
    cache.set(id, r);
    return r;
  }
  const depends = (id, srcs) => srcs.includes(id) || (calcs.has(id) && calcs.get(id).inputs.some((i) => depends(i, srcs)));
  function render(name) {
    const fn = draws.get(name); if (!fn) return;
    for (const el of document.querySelectorAll('[data-draw="' + name + '"]')) { try { fn(el); } catch (e) { console.error('draw ' + name, e); } }
  }
  function changed(srcs) {
    cache = new Map();
    for (const name of draws.keys()) {
      const el = document.querySelector('[data-draw="' + name + '"]');
      const uses = el ? (el.dataset.source || '').split(/\s+/).filter(Boolean) : [];
      if (!srcs || uses.some((u) => depends(u, srcs))) render(name);
    }
    listeners.forEach((cb) => { try { cb(); } catch (e) { console.error(e); } });
  }

  window.dash = {
    calc: (name, o) => { calcs.set(name, { inputs: o.inputs || [], fn: o.fn }); cache = new Map(); },
    draw: (name, fn) => { if (fn) draws.set(name, fn); render(name); },
    data,
    onData: (cb) => listeners.push(cb)
  };

  fetch('clinics.json', { cache: 'no-cache' })
    .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then((rows) => { clinics = rows; clinicsStatus = 'ok'; changed(null); })
    .catch((e) => { console.error(e); clinicsStatus = 'error'; changed(null); });

  let rw = 0, rt;
  addEventListener('resize', () => { if (innerWidth === rw) return; rw = innerWidth; clearTimeout(rt); rt = setTimeout(() => { cache = new Map(); render('area-map'); render('years-chart'); }, 200); });
  rw = innerWidth;

  /* ---- private store: notes + marks, this browser only ---- */
  const now = () => new Date().toISOString();
  let asked = false;
  const persist = () => { if (asked) return; asked = true; try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {} };
  function touch(key) { const m = read(K.meta); m.dirty = m.dirty && typeof m.dirty === 'object' ? m.dirty : {}; m.dirty[key] = now(); write(K.meta, m); }

  window.SGCStore = {
    setNote(clinic, text, at) {
      const n = read(K.notes); n[clinic] = { text: String(text).slice(0, 20000), at: at || now() };
      const ok = write(K.notes, n); if (ok) { touch('n:' + clinic); persist(); }
      changed(['my_notes']); return ok;
    },
    setStatus(clinic, status) {
      const a = read(K.acc); a[clinic] = { status: status === 'client' || status === 'prospect' ? status : '', at: now() };
      const ok = write(K.acc, a); if (ok) { touch('s:' + clinic); persist(); }
      changed(['my_accounts']); return ok;
    },
    pending() { const m = read(K.meta); return m.dirty ? Object.keys(m.dirty).length : 0; },
    oldestPending() { const m = read(K.meta); const v = m.dirty ? Object.values(m.dirty).sort() : []; return v[0] || null; },
    lastBackup() { return read(K.meta).lastBackup || null; },
    hasAny() { return Object.values(read(K.notes)).some((v) => v && String(v.text || '').trim()) || Object.values(read(K.acc)).some((v) => v && v.status); },
    exportData() { return { format: 'sg-clinics-notes', version: 1, exported: now(), notes: read(K.notes), accounts: read(K.acc) }; },
    markBackedUp() { const m = read(K.meta); m.lastBackup = now(); m.dirty = {}; write(K.meta, m); changed([]); },
    importData(obj) {
      if (!obj || obj.format !== 'sg-clinics-notes' || typeof obj.notes !== 'object' || typeof obj.accounts !== 'object') throw new Error('not a backup');
      const res = { notes: 0, marks: 0, kept: 0 };
      const merge = (key, inc, ok, count) => {
        const cur = read(key);
        for (const [clinic, v] of Object.entries(inc || {})) {
          if (!v || typeof v !== 'object' || !ok(v)) continue;
          const at = typeof v.at === 'string' ? v.at : '';
          const mine = cur[clinic];
          if (mine && (mine.at || '') >= at) { if (JSON.stringify(mine) !== JSON.stringify(v)) res.kept++; continue; }
          cur[clinic] = key === K.notes ? { text: String(v.text).slice(0, 20000), at } : { status: v.status === 'client' || v.status === 'prospect' ? v.status : '', at };
          res[count]++;
        }
        if (!write(key, cur)) throw new Error('storage full');
      };
      merge(K.notes, obj.notes, (v) => typeof v.text === 'string', 'notes');
      merge(K.acc, obj.accounts, (v) => typeof v.status === 'string', 'marks');
      persist();
      changed(['my_notes', 'my_accounts']);
      return res;
    }
  };
})();
