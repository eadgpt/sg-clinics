/* Private notes and Client / Not yet marks. Kept only in this browser's localStorage.
   Same keys and same backup file format as the first version of this site, so older notes and backups keep working.
   Nothing here sends data anywhere. */
(() => {
  const K = { notes: 'sgc-notes', acc: 'sgc-accounts', meta: 'sgc-backup' };
  const read = (k) => { try { const v = JSON.parse(localStorage.getItem(k) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };

  const listeners = [], changed = () => listeners.forEach((f) => f());
  addEventListener('storage', (e) => { if (e.key === K.notes || e.key === K.acc || e.key === K.meta) changed(); });

  /* ---- private store: notes + marks, this browser only ---- */
  const now = () => new Date().toISOString();
  let asked = false;
  const persist = () => { if (asked) return; asked = true; try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {} };
  function touch(key) { const m = read(K.meta); m.dirty = m.dirty && typeof m.dirty === 'object' ? m.dirty : {}; m.dirty[key] = now(); write(K.meta, m); }

  window.SGCStore = {
    notes: () => read(K.notes), marks: () => read(K.acc), onChange: (f) => listeners.push(f),
    setNote(clinic, text, at) {
      const n = read(K.notes); n[clinic] = { text: String(text).slice(0, 20000), at: at || now() };
      const ok = write(K.notes, n); if (ok) { touch('n:' + clinic); persist(); }
      changed(); return ok;
    },
    setStatus(clinic, status) {
      const a = read(K.acc); a[clinic] = { status: status === 'client' || status === 'prospect' ? status : '', at: now() };
      const ok = write(K.acc, a); if (ok) { touch('s:' + clinic); persist(); }
      changed(); return ok;
    },
    pending() { const m = read(K.meta); return m.dirty ? Object.keys(m.dirty).length : 0; },
    oldestPending() { const m = read(K.meta); const v = m.dirty ? Object.values(m.dirty).sort() : []; return v[0] || null; },
    lastBackup() { return read(K.meta).lastBackup || null; },
    hasAny() { return Object.values(read(K.notes)).some((v) => v && String(v.text || '').trim()) || Object.values(read(K.acc)).some((v) => v && v.status); },
    exportData() { return { format: 'sg-clinics-notes', version: 1, exported: now(), notes: read(K.notes), accounts: read(K.acc) }; },
    markBackedUp() { const m = read(K.meta); m.lastBackup = now(); m.dirty = {}; write(K.meta, m); changed(); },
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
      changed();
      return res;
    }
  };
})();
