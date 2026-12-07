/* Piano Service Reports — technician app
 * Works offline: every report is saved on the device first (IndexedDB "outbox"),
 * then sent to the Google Apps Script backend when there is a connection.
 */
(() => {
  'use strict';

  const CFG = window.APP_CONFIG || {};
  const DEMO = !CFG.API_URL;
  const MAX_PHOTOS = CFG.MAX_PHOTOS || 3;
  const CATALOG = window.PIANO_CATALOG || { models: {}, codes: [], finishLabels: {} };

  const COLORS = [
    { value: 'PE', label: 'Polished Ebony (PE)' },
    { value: 'PW', label: 'Polished White (PW)' },
    { value: 'OTHER', label: 'Other Special Finish' },
  ];
  const SERVICES = ['Tuning', 'Regulation', 'Voicing', 'Repair'];
  const LOCATIONS = ['Showroom', 'Music School/Institute', 'Customer Residence', 'Rental Company/Rental Piano', 'Other'];
  const MAX_PARTS = 4; // the work system file has four part slots

  // ------------------------------------------------------------------
  // Small DOM helper — all text goes in via textContent, never innerHTML
  // ------------------------------------------------------------------
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v == null || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'text') el.textContent = v;
        else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else if (k in el && typeof v !== 'string') el[k] = v;
        else el.setAttribute(k, v === true ? '' : v);
      }
    }
    for (const kid of kids.flat()) {
      if (kid == null || kid === false) continue;
      el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
    }
    return el;
  }
  function svgIcon(path, size = 22) {
    const ns = 'http://www.w3.org/2000/svg';
    const s = document.createElementNS(ns, 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size); s.setAttribute('height', size);
    s.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', path); p.setAttribute('fill', 'none'); p.setAttribute('stroke', 'currentColor');
    p.setAttribute('stroke-width', '2'); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round');
    s.append(p);
    return s;
  }
  const ICON_PLUS = 'M12 5v14M5 12h14';
  const ICON_CAMERA = 'M4 8h3l2-3h6l2 3h3v11H4z M12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z';
  const ICON_SEARCH = 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z M20 20l-4-4';
  const ICON_IMAGE = 'M4 5h16v14H4z M4 16l5-5 4 4 3-3 4 4 M15 9.5a1.5 1.5 0 1 0 0-.01';

  const $ = (sel, root = document) => root.querySelector(sel);
  const app = $('#app');
  const render = (...nodes) => app.replaceChildren(...nodes.flat().filter(x => x != null && x !== false && x !== ''));

  // ------------------------------------------------------------------
  // IndexedDB: outbox (unsent changes) + key/value cache
  // ------------------------------------------------------------------
  let dbPromise;
  function openDb() {
    if (!dbPromise) {
      dbPromise = new Promise((resolve, reject) => {
        const r = indexedDB.open('piano-service-reports', 1);
        r.onupgradeneeded = () => {
          const d = r.result;
          if (!d.objectStoreNames.contains('outbox')) d.createObjectStore('outbox', { keyPath: 'id' });
          if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv');
        };
        r.onsuccess = () => resolve(r.result);
        r.onerror = () => reject(r.error);
      });
    }
    return dbPromise;
  }
  function idbReq(store, mode, op) {
    return openDb().then(d => new Promise((resolve, reject) => {
      const t = d.transaction(store, mode);
      const r = op(t.objectStore(store));
      let val;
      r.onsuccess = () => { val = r.result; };
      t.oncomplete = () => resolve(val);
      t.onerror = () => reject(t.error || r.error);
      t.onabort = () => reject(t.error || new Error('Storage aborted'));
    }));
  }
  const outboxDb = {
    all: () => idbReq('outbox', 'readonly', s => s.getAll()),
    get: id => idbReq('outbox', 'readonly', s => s.get(id)),
    put: item => idbReq('outbox', 'readwrite', s => s.put(item)),
    del: id => idbReq('outbox', 'readwrite', s => s.delete(id)),
  };
  const kv = {
    get: k => idbReq('kv', 'readonly', s => s.get(k)),
    set: (k, v) => idbReq('kv', 'readwrite', s => s.put(v, k)),
    del: k => idbReq('kv', 'readwrite', s => s.delete(k)),
  };

  // ------------------------------------------------------------------
  // State
  // ------------------------------------------------------------------
  const state = {
    session: loadSession(),   // { techId, pin, name, country, company }
    reports: [],              // from server (or cache)
    reportsLoadedAt: null,
    listError: null,
    outbox: [],               // pending items for current technician
    photoCache: new Map(),    // reportId -> [{id, dataUrl}]
    search: '',
    view: null,
  };

  function loadSession() {
    try { return JSON.parse(localStorage.getItem('psr_session') || 'null'); } catch { return null; }
  }
  function saveSession(s) {
    state.session = s;
    try {
      if (s) localStorage.setItem('psr_session', JSON.stringify(s));
      else localStorage.removeItem('psr_session');
    } catch { /* private mode */ }
  }

  // ------------------------------------------------------------------
  // API
  // ------------------------------------------------------------------
  class ApiError extends Error { constructor(msg, code) { super(msg); this.code = code; } }
  class NetworkError extends Error { constructor(m) { super(m); this.name = 'NetworkError'; } }

  async function callApi(action, data = {}) {
    const s = state.session || {};
    const body = Object.assign({ action, techId: s.techId, pin: s.pin }, data);
    if (DEMO) return demoApi(body);
    if (!navigator.onLine) throw new NetworkError('You are offline');
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 90000);
    let res;
    try {
      res = await fetch(CFG.API_URL, {
        method: 'POST',
        // text/plain avoids a CORS pre-flight, which Apps Script does not answer
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(body),
        redirect: 'follow',
        signal: ctrl.signal,
      });
    } catch (e) {
      throw new NetworkError('Could not reach the server');
    } finally { clearTimeout(timer); }
    let json;
    try { json = await res.json(); } catch { throw new NetworkError('The server sent an unexpected reply'); }
    if (!json || !json.ok) throw new ApiError((json && json.error) || 'Something went wrong', json && json.code);
    return json;
  }

  // ---------- Demo backend (used while API_URL is empty) ----------
  async function demoApi(body) {
    await new Promise(r => setTimeout(r, 350));
    if (!navigator.onLine) throw new NetworkError('You are offline');
    const techs = {
      DEMO01: { pin: '1234', name: 'Demo Technician', country: 'UAE', company: 'Demo Dealer', role: 'technician', serviceCenter: 'Demo Service Center', distributorCode: 'DEMO' },
      ADMIN: { pin: 'admin', name: 'Demo Admin', country: 'UAE', company: 'Yamaha Music Gulf', role: 'admin', serviceCenter: 'Yamaha Music Gulf', distributorCode: 'YMG' },
    };
    const techId = String(body.techId || '').toUpperCase();
    const t = techs[techId];
    if (!t || t.pin !== String(body.pin)) throw new ApiError('Wrong Technician ID or PIN.', 'AUTH');
    let reports = (await kv.get('demo_reports')) || [];
    const saveAll = () => kv.set('demo_reports', reports);
    const savePhotos = async (dataUrls) => {
      const ids = [];
      for (const d of dataUrls) { const id = 'p_' + uid(); await kv.set('demo_photo_' + id, d); ids.push(id); }
      return ids;
    };
    const now = new Date().toISOString();
    switch (body.action) {
      case 'login':
        return { ok: true, technician: { techId, name: t.name, country: t.country, company: t.company, role: t.role } };
      case 'admin_list':
        if (t.role !== 'admin') throw new ApiError('This page is for admins only.', 'FORBIDDEN');
        return { ok: true, sheetUrl: '', codeOverrides: [], technicians: Object.entries(techs).map(([id, x]) => ({ techId: id, name: x.name, country: x.country, company: x.company, active: true, role: x.role === 'admin' ? 'Admin' : 'Technician', serviceCenter: x.serviceCenter, distributorCode: x.distributorCode })),
          reports: reports.map(r => Object.assign({}, r, { status: r.deleted ? 'Deleted' : 'Active', photoUrls: [] })) };
      case 'list':
        return { ok: true, reports: reports.filter(r => r.techId === techId && !r.deleted) };
      case 'parts': {
        const version = 'demo-' + DEMO_PARTS.length;
        return body.have === version ? { ok: true, unchanged: true, version } : { ok: true, parts: DEMO_PARTS, version };
      }
      case 'get_photos': {
        const r = reports.find(x => x.reportId === body.reportId && x.techId === techId);
        if (!r) throw new ApiError('Report not found', 'NOT_FOUND');
        const photos = [];
        for (const id of r.photoIds) photos.push({ id, dataUrl: await kv.get('demo_photo_' + id) });
        return { ok: true, photos };
      }
      case 'create': {
        if (reports.some(r => r.reportId === body.report.reportId)) return { ok: true, duplicate: true };
        const photoIds = await savePhotos(body.photos || []);
        reports.push(Object.assign({}, body.report, { techId, techName: t.name, country: t.country, company: t.company, photoIds, submittedAt: now, editedAt: '' }));
        await saveAll();
        return { ok: true, reportId: body.report.reportId, photoIds };
      }
      case 'update': {
        const r = reports.find(x => x.reportId === body.report.reportId && x.techId === techId && !x.deleted);
        if (!r) throw new ApiError('This report no longer exists.', 'NOT_FOUND');
        const keep = (body.keepPhotoIds || []).filter(id => r.photoIds.includes(id));
        const added = await savePhotos(body.photos || []);
        Object.assign(r, body.report, { photoIds: keep.concat(added).slice(0, MAX_PHOTOS), editedAt: now });
        await saveAll();
        return { ok: true, photoIds: r.photoIds };
      }
      case 'delete': {
        const r = reports.find(x => x.reportId === body.reportId && x.techId === techId);
        if (r) { r.deleted = true; await saveAll(); }
        return { ok: true };
      }
    }
    throw new ApiError('Unknown action');
  }

  // Sample parts for demo mode only (made-up part numbers)
  const DEMO_PARTS = [
    ['DEMO-1001', 'Hammer assembly, bass section', 'U1J, U3J', 'Action'],
    ['DEMO-1002', 'Hammer assembly, treble section', 'U1J, U3J', 'Action'],
    ['DEMO-1003', 'Hammer shank', 'U1J, U3J, YUS1', 'Action'],
    ['DEMO-1004', 'Damper felt, treble', 'U1J, U3J', 'Action'],
    ['DEMO-1005', 'Damper spring', '', 'Action'],
    ['DEMO-1006', 'Wippen assembly', 'U1J, U3J', 'Action'],
    ['DEMO-1007', 'Bridle strap', '', 'Action'],
    ['DEMO-1008', 'Center pin 1.30 mm (pack of 100)', '', 'Action'],
    ['DEMO-2001', 'Key front bushing cloth', '', 'Keys'],
    ['DEMO-2002', 'Key balance hole bushing', '', 'Keys'],
    ['DEMO-2003', 'Key top, white (natural)', 'C1X-C3X', 'Keys'],
    ['DEMO-2004', 'Front rail punching, paper 0.1 mm', '', 'Keys'],
    ['DEMO-3001', 'Grand hammer assembly, full set', 'C1X, C2X, C3X', 'Action'],
    ['DEMO-3002', 'Repetition spring', 'C1X-C7X', 'Action'],
    ['DEMO-3003', 'Grand damper felt set', 'C3X', 'Action'],
    ['DEMO-3004', 'Jack spring', 'C1X-C7X, GB1K', 'Action'],
    ['DEMO-4001', 'Pedal spring, sostenuto', 'C1X-C7X', 'Pedals'],
    ['DEMO-4002', 'Pedal felt washer', '', 'Pedals'],
    ['DEMO-5001', 'Bass string, note A0', 'U1J', 'Strings'],
    ['DEMO-5002', 'Music wire No. 16 (coil)', '', 'Strings'],
    ['DEMO-6001', 'Silent unit sensor board', 'U1SH, U1SC3', 'Silent / electronics'],
  ].map(([pn, d, m, sec]) => ({ pn, d, m, s: sec }));

  // ------------------------------------------------------------------
  // Outbox & sync
  // ------------------------------------------------------------------
  let syncPromise = null;
  let lastSyncError = null;

  async function refreshOutbox() {
    const all = await outboxDb.all();
    const me = state.session && state.session.techId;
    state.outbox = all.filter(i => i.techId === me).sort((a, b) => a.queuedAt - b.queuedAt);
    renderSyncPill();
    return state.outbox;
  }

  async function enqueue(type, { report, photos = [], keepPhotoIds = [], reportId }) {
    if (syncPromise) { try { await syncPromise; } catch { /* ignore */ } }
    const id = reportId || report.reportId;
    const existing = await outboxDb.get(id);
    const base = { id, techId: state.session.techId, queuedAt: Date.now(), error: null };
    if (type === 'delete') {
      if (existing && existing.type === 'create') { await outboxDb.del(id); }
      else await outboxDb.put(Object.assign(base, { type: 'delete' }));
    } else if (type === 'update' && existing && existing.type === 'create') {
      // Never sent yet — just replace the pending new report
      await outboxDb.put(Object.assign(base, { type: 'create', report, photos }));
    } else {
      await outboxDb.put(Object.assign(base, { type, report, photos, keepPhotoIds }));
    }
    await refreshOutbox();
  }

  function sync() {
    if (syncPromise) return syncPromise;
    syncPromise = (async () => {
      let sent = 0;
      let blocked = false;
      renderSyncPill(true);
      try {
        const items = await refreshOutbox();
        for (const it of items) {
          try {
            if (it.type === 'create') await callApi('create', { report: it.report, photos: it.photos || [] });
            else if (it.type === 'update') await callApi('update', { report: it.report, photos: it.photos || [], keepPhotoIds: it.keepPhotoIds || [] });
            else if (it.type === 'delete') await callApi('delete', { reportId: it.id });
            await outboxDb.del(it.id);
            state.photoCache.delete(it.id);
            sent++;
          } catch (e) {
            if (e instanceof NetworkError) { blocked = true; lastSyncError = null; break; }
            it.error = e.message || 'Could not be sent';
            await outboxDb.put(it);
            lastSyncError = it.error;
            if (e.code === 'AUTH' || e.code === 'LOCKED' || e.code === 'INACTIVE') { blocked = true; break; }
          }
        }
        if (!blocked) lastSyncError = (await refreshOutbox()).some(i => i.error) ? lastSyncError : null;
      } finally {
        syncPromise = null;
        await refreshOutbox();
      }
      if (sent > 0) await loadReports({ silent: true });
      return { sent, blocked };
    })();
    return syncPromise;
  }

  async function loadReports({ silent = false } = {}) {
    const me = state.session && state.session.techId;
    if (!me) return;
    try {
      const res = await callApi('list');
      state.reports = res.reports || [];
      state.reportsLoadedAt = new Date();
      state.listError = null;
      kv.set('reports_' + me, { reports: state.reports, at: state.reportsLoadedAt.toISOString() }).catch(() => {});
    } catch (e) {
      const cached = await kv.get('reports_' + me).catch(() => null);
      if (cached && !state.reportsLoadedAt) { state.reports = cached.reports; state.reportsLoadedAt = new Date(cached.at); }
      state.listError = e instanceof NetworkError ? 'offline' : e.message;
      if (e.code === 'AUTH' || e.code === 'INACTIVE') return handleAuthFailure(e);
    }
    const typing = document.activeElement && document.activeElement.classList.contains('search');
    if (state.view === 'home' && !(silent && typing)) renderHome();
  }

  function handleAuthFailure(e) {
    toast(e.message || 'Please log in again.');
    saveSession(null);
    go('login');
  }

  // Merge server reports with unsent local changes, for display
  function mergedReports() {
    const byId = new Map(state.reports.map(r => [r.reportId, Object.assign({}, r, { pending: null })]));
    for (const it of state.outbox) {
      const cur = byId.get(it.id);
      if (it.type === 'create') {
        byId.set(it.id, Object.assign({}, it.report, { pending: 'create', error: it.error, photoCount: (it.photos || []).length, localPhotos: it.photos || [] }));
      } else if (it.type === 'update' && cur) {
        byId.set(it.id, Object.assign({}, cur, it.report, { pending: 'update', error: it.error, photoCount: (it.keepPhotoIds || []).length + (it.photos || []).length, keepPhotoIds: it.keepPhotoIds, localPhotos: it.photos || [] }));
      } else if (it.type === 'delete' && cur) {
        cur.pending = 'delete'; cur.error = it.error;
      }
    }
    return [...byId.values()].sort((a, b) =>
      String(b.serviceDate).localeCompare(String(a.serviceDate)) ||
      String(b.submittedAt || '9').localeCompare(String(a.submittedAt || '9')));
  }

  // ------------------------------------------------------------------
  // Helpers
  // ------------------------------------------------------------------
  function uid() {
    if (crypto.randomUUID) return crypto.randomUUID();
    return 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }
  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function fmtDate(s) {
    if (!s) return '';
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
    if (!m) return s;
    const d = new Date(+m[1], +m[2] - 1, +m[3]);
    return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function fmtDateTime(s) {
    if (!s) return '';
    const d = new Date(s);
    if (isNaN(d)) return s;
    return d.toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
  function colorText(r) {
    if (r.color === 'OTHER') return r.specialFinish ? `Other: ${r.specialFinish}` : 'Other Special Finish';
    const c = COLORS.find(c => c.value === r.color);
    return c ? c.label : (r.color || '');
  }
  let toastTimer;
  function toast(msg, ms = 3800) {
    const t = $('#toast');
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, ms);
  }
  function modal(content) {
    const m = $('#modal');
    m.replaceChildren(content);
    m.hidden = false;
    const close = () => { m.hidden = true; m.replaceChildren(); document.removeEventListener('keydown', onKey); };
    const onKey = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    m.onclick = e => { if (e.target === m) close(); };
    return close;
  }
  function confirmBox({ title, body, okText, danger }) {
    return new Promise(resolve => {
      let close;
      const done = v => { close(); resolve(v); };
      close = modal(h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true' },
        h('h3', { text: title }),
        h('p', { text: body }),
        h('div', { class: 'btn-row' },
          h('button', { class: 'btn secondary', type: 'button', onclick: () => done(false), text: 'Cancel' }),
          h('button', { class: 'btn ' + (danger ? 'danger solid' : ''), type: 'button', onclick: () => done(true), text: okText || 'OK' }))));
    });
  }
  function showImage(src) {
    modal(h('div', { class: 'modal image' }, h('img', { src, alt: 'Photo' })));
  }

  // Resize a photo to keep uploads small on mobile data
  function resizeImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const max = CFG.PHOTO_MAX_PIXELS || 1600;
        let { naturalWidth: w, naturalHeight: hgt } = img;
        const scale = Math.min(1, max / Math.max(w, hgt));
        w = Math.round(w * scale); hgt = Math.round(hgt * scale);
        const c = document.createElement('canvas');
        c.width = w; c.height = hgt;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, hgt);
        ctx.drawImage(img, 0, 0, w, hgt);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', CFG.PHOTO_QUALITY || 0.8));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('This photo format could not be read. Try a JPEG or PNG.')); };
      img.src = url;
    });
  }

  // ------------------------------------------------------------------
  // Model matching (simple model names from models.js, e.g. "U1J", "C3X", "GB1K SC3")
  // ------------------------------------------------------------------
  const norm = s => String(s || '').toLowerCase().replace(/yamaha/g, '').replace(/[^a-z0-9]/g, '');
  const MODEL_INDEX = Object.keys(CATALOG.models).map((label, i) => ({ label, i, n: norm(label), kind: CATALOG.models[label].kind }));
  const MODEL_BY_NORM = new Map(MODEL_INDEX.map(m => [m.n, m]));
  // Edit distance that also counts swapped neighbours ("CX3" vs "C3X") as one typo
  function lev(a, b) {
    if (a === b) return 0;
    const m = a.length, n = b.length;
    if (!m) return n; if (!n) return m;
    const d = Array.from({ length: m + 1 }, (_, i) => [i]);
    for (let j = 1; j <= n; j++) d[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[m][n];
  }
  function suggestModels(q, limit = 10) {
    const qn = norm(q);
    if (!qn) return [];
    const scored = [];
    for (const m of MODEL_INDEX) {
      let s = null;
      if (m.n === qn) s = 0;
      else if (m.n.startsWith(qn)) s = 1 + m.n.length * 0.01;
      else if (qn.length >= 2 && m.n.includes(qn)) s = 2 + m.n.length * 0.01;
      else if (qn.length >= 2 && lev(qn, m.n.slice(0, qn.length)) === 1) s = 3 + m.n.length * 0.01;
      if (s != null) scored.push({ m, s });
    }
    scored.sort((a, b) => a.s - b.s || a.m.label.localeCompare(b.m.label));
    return scored.slice(0, limit).map(x => x.m);
  }
  // exact (ignoring case/spaces) → canonical name; otherwise a "did you mean" candidate
  function checkModel(value) {
    const qn = norm(value);
    if (!qn) return { status: 'empty' };
    const exact = MODEL_BY_NORM.get(qn);
    if (exact) return { status: 'exact', model: exact };
    let best = null, bestD = Infinity;
    const rank = m => (m.n[0] === qn[0] ? 0 : 10) + Math.abs(m.n.length - qn.length);
    for (const m of MODEL_INDEX) {
      const d = lev(qn, m.n);
      if (d < bestD || (d === bestD && best && rank(m) < rank(best))) { best = m; bestD = d; }
    }
    const allowed = qn.length <= 3 ? 1 : 2;
    if (best && bestD <= allowed) return { status: 'suggest', model: best };
    return { status: 'unknown' };
  }
  function modelKind(m) { return m.kind || ''; }
  // Finishes for the "Other Special Finish" dropdown (PE and PWH have their own colour options)
  function finishOptions(modelName) {
    const m = MODEL_BY_NORM.get(norm(modelName));
    const all = Object.keys(CATALOG.finishLabels);
    const codes = m ? Object.keys(CATALOG.models[m.label].finishes).filter(Boolean) : all;
    return codes.filter(c => c !== 'PE' && c !== 'PWH' && all.includes(c));
  }
  const finishText = code => (CATALOG.finishLabels[code] ? `${code} – ${CATALOG.finishLabels[code]}` : code);

  // ------------------------------------------------------------------
  // Parts registry: cached on the device so search works offline
  // ------------------------------------------------------------------
  const parts = { list: [], version: null, at: null, loaded: false, refreshing: null, error: null, idx: null, lastCheck: 0 };
  const STOP = new Set(['a', 'an', 'the', 'of', 'for', 'and', 'with', 'to', 'in', 'on', 'part', 'parts', 'piano', 'yamaha', 'no']);
  const SYN = { whippen: 'wippen', wippens: 'wippen', centre: 'center', bushing: 'bush', bushings: 'bush', bushes: 'bush', bridal: 'bridle',
    colour: 'color', grey: 'gray', felts: 'felt', springs: 'spring', keys: 'key', hammers: 'hammer', dampers: 'damper', strings: 'string',
    pedals: 'pedal', shanks: 'shank', screws: 'screw', pins: 'pin', jacks: 'jack', flanges: 'flange', punchings: 'punching',
    buttons: 'button', butts: 'butt', wires: 'wire', assy: 'assembly', ass: 'assembly' };
  function stem(w) {
    w = w.toLowerCase();
    if (SYN[w]) return SYN[w];
    if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
    if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') && !/\d/.test(w)) return SYN[w.slice(0, -1)] || w.slice(0, -1);
    return w;
  }
  // "5KEY" → "5", "key"; "1.3X10X2000" → "1.3", "x", "10"…
  const words = t => String(t || '').toLowerCase()
    .replace(/(\d)([a-z])/g, '$1 $2').replace(/([a-z])(\d)/g, '$1 $2')
    .split(/[^a-z0-9.]+/).map(w => w.replace(/^\.+|\.+$/g, ''))
    .filter(w => w && !STOP.has(w)).map(stem);
  const isNum = w => /^[\d.]+$/.test(w);
  // Upright or grand, so a grand search doesn't list upright-only parts (and the reverse)
  function family(modelNorm) {
    if (!modelNorm) return '';
    const m = MODEL_BY_NORM.get(modelNorm);
    const kind = m ? String(m.kind || '').toLowerCase() : '';
    if (/grand/.test(kind)) return 'grand';
    if (/upright/.test(kind)) return 'upright';
    if (/^(c\d|gc|gb|g\d|s\d|cf|a1|dc|dgc|dgb|dc)/.test(modelNorm)) return 'grand';
    if (/^(u\d|yus|b\d|ju|jx|su|ym|p\d|yu|dyus|du)/.test(modelNorm)) return 'upright';
    return '';
  }
  // "U1J, U3J" / "C1X-C7X" / "C1X to C7X" → normalised model names
  function parseModels(t) {
    const out = [];
    for (const raw of String(t || '').split(/[,;\/\n]+/)) {
      const piece = raw.trim();
      if (!piece) continue;
      const rng = /^([A-Za-z]+)(\d+)([A-Za-z]*)\s*(?:-|–|to)\s*([A-Za-z]+)?(\d+)([A-Za-z]*)$/.exec(piece);
      if (rng && (!rng[4] || rng[4].toLowerCase() === rng[1].toLowerCase()) && (!rng[6] || !rng[3] || rng[6].toLowerCase() === rng[3].toLowerCase()) && +rng[5] > +rng[2] && +rng[5] - +rng[2] < 15) {
        for (let n = +rng[2]; n <= +rng[5]; n++) out.push(norm(rng[1] + n + (rng[3] || rng[6] || '')));
      } else out.push(norm(piece));
    }
    return [...new Set(out.filter(Boolean))];
  }
  // a fits b when they are the same, or one is the other plus letters ("U1" ↔ "U1J", but not "U1" ↔ "U10")
  const modelFits = (a, b) => a === b || (a.startsWith(b) && !/^\d/.test(a.slice(b.length))) || (b.startsWith(a) && !/^\d/.test(b.slice(a.length)));
  function buildPartsIndex() {
    const vocab = new Map(); // word → Map(part index → weight)
    const items = parts.list.map((p, i) => {
      // the part's name counts most, then its remarks (after " — "), then the section name
      const d = String(p.d || '');
      const cut = d.indexOf(' — ');
      const name = cut >= 0 ? d.slice(0, cut) : d, rest = cut >= 0 ? d.slice(cut + 3) : '';
      const w = new Map();
      const put = (txt, wt) => { for (const x of words(txt)) if ((w.get(x) || 0) < wt) w.set(x, wt); };
      put(p.s, 0.35); put(rest, 0.6); put(name, 1);
      for (const [x, wt] of w) { if (!vocab.has(x)) vocab.set(x, new Map()); vocab.get(x).set(i, wt); }
      const sec = String(p.s || '').toLowerCase();
      return { p, i, pnN: norm(p.pn), models: parseModels(p.m), fam: /^upright/.test(sec) ? 'upright' : /^grand/.test(sec) ? 'grand' : '' };
    });
    parts.idx = { items, vocab };
  }
  function setParts(list, version, at) {
    parts.list = Array.isArray(list) ? list : []; parts.version = version || null; parts.at = at || null; parts.loaded = true;
    buildPartsIndex();
  }
  async function loadPartsCache() {
    if (parts.loaded) return;
    const c = await kv.get('parts_cache').catch(() => null);
    if (c && !parts.loaded) setParts(c.parts, c.version, c.at); else parts.loaded = true;
    if (!parts.idx) buildPartsIndex();
  }
  // Ask the server for the parts list; only downloads it when it has changed
  function refreshParts({ force = false } = {}) {
    if (parts.refreshing) return parts.refreshing;
    if (!state.session || (!DEMO && !navigator.onLine)) return Promise.resolve(false);
    if (!force && Date.now() - parts.lastCheck < 10 * 60 * 1000) return Promise.resolve(false);
    parts.refreshing = (async () => {
      try {
        await loadPartsCache();
        const res = await callApi('parts', { have: parts.version || '' });
        parts.lastCheck = Date.now(); parts.error = null;
        const at = new Date().toISOString();
        if (res.unchanged) { parts.at = at; kv.set('parts_cache', { parts: parts.list, version: parts.version, at }).catch(() => {}); return false; }
        setParts(res.parts, res.version, at);
        await kv.set('parts_cache', { parts: parts.list, version: parts.version, at }).catch(() => {});
        return true;
      } catch (e) {
        parts.error = e instanceof NetworkError ? 'offline' : e.message;
        if (e.code === 'AUTH' || e.code === 'INACTIVE') handleAuthFailure(e);
        return false;
      } finally { parts.refreshing = null; }
    })();
    return parts.refreshing;
  }
  // Match each typed word against the words used in part descriptions (typo tolerant)
  function matchWord(t) {
    const hits = new Map(); // part index → best score for this word
    const add = (m, sc) => { for (const [i, wt] of m) { const v = sc * wt; if ((hits.get(i) || 0) < v) hits.set(i, v); } };
    const num = isNum(t);
    for (const [w, m] of parts.idx.vocab) {
      let sc = 0;
      if (w === t) sc = 3;
      else if (num) continue; // numbers (sizes, key numbers) must match exactly
      else if (t.length >= 2 && w.startsWith(t) && !isNum(w)) sc = 2.2;
      else if (t.length >= 4 && w.includes(t)) sc = 1.6;
      if (sc) add(m, sc);
    }
    // Typos only when the word matched nothing real ("spring" must not also find "string")
    if (!hits.size && !num && t.length >= 4) {
      for (const [w, m] of parts.idx.vocab) {
        if (Math.abs(w.length - t.length) <= 2 && lev(t, w) <= (t.length >= 7 ? 2 : 1)) add(m, 1.5);
      }
    }
    return hits;
  }
  function searchParts(model, query) {
    if (!parts.idx) buildPartsIndex();
    const { items } = parts.idx;
    const mN = norm(model);
    const fam = family(mN);
    // exact model listed = 2, related model (U1 for U1J) = 1, fits all = 0.5, doesn't fit = 0
    const fitScore = it => {
      if (!mN) return 1;
      if (!it.models.length) return fam && it.fam && it.fam !== fam ? 0 : 0.5;
      if (it.models.includes(mN)) return 2;
      return it.models.some(x => modelFits(x, mN)) ? 1 : 0;
    };
    const fits = it => fitScore(it) > 0;
    const raw = String(query || '').trim();
    const ts = [...new Set(words(raw))];
    const qN = norm(raw);
    let scored;
    if (!ts.length && !qN) {
      scored = items.filter(fits).map(it => ({ it, sc: fitScore(it) }));
      scored.sort((a, b) => b.sc - a.sc || String(a.it.p.s).localeCompare(String(b.it.p.s)) || a.it.p.d.localeCompare(b.it.p.d));
      return scored.map(x => x.it.p);
    }
    const perWord = ts.map(matchWord);
    const allow = ts.length >= 3 ? 1 : 0; // with 3+ words, one may miss
    scored = [];
    for (const it of items) {
      const fs = fitScore(it);
      if (!fs) continue;
      let sc = 0, miss = 0;
      perWord.forEach(m => { const v = m.get(it.i); if (v) sc += v; else miss++; });
      const pnHit = qN.length >= 3 && it.pnN.includes(qN);
      if (pnHit) sc += it.pnN === qN ? 20 : 10;
      else if (miss > allow || (!ts.length)) continue;
      if (mN) sc += fs * 0.3; // made for this exact model beats related models and "fits all"
      scored.push({ it, sc });
    }
    scored.sort((a, b) => b.sc - a.sc || a.it.p.d.length - b.it.p.d.length || a.it.p.pn.localeCompare(b.it.p.pn));
    return scored.map(x => x.it.p);
  }

  // A model text box with suggestions (used by the parts finder)
  function modelCombo({ value = '', placeholder, onChange, id }) {
    const input = h('input', { class: 'input', id, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder, value, role: 'combobox', 'aria-autocomplete': 'list', 'aria-expanded': 'false' });
    const list = h('ul', { class: 'ac-list', role: 'listbox', hidden: true });
    let items = [], idx = -1;
    const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); idx = -1; };
    const pick = m => { input.value = m.label; close(); onChange(input.value); };
    const show = () => {
      items = suggestModels(input.value, 8);
      if (!items.length || (items.length === 1 && items[0].label.toLowerCase() === input.value.trim().toLowerCase())) return close();
      list.replaceChildren(...items.map((m, i) => {
        const li = h('li', { role: 'option', 'aria-selected': String(i === idx) }, h('span', { text: m.label }), h('span', { class: 'kind', text: modelKind(m) }));
        li.addEventListener('mousedown', e => { e.preventDefault(); pick(m); });
        return li;
      }));
      list.hidden = false; input.setAttribute('aria-expanded', 'true');
    };
    input.addEventListener('input', () => { idx = -1; show(); onChange(input.value); });
    input.addEventListener('focus', () => { if (input.value) show(); });
    input.addEventListener('blur', () => setTimeout(() => {
      close();
      const c = checkModel(input.value);
      if (c.status === 'exact' && input.value !== c.model.label) { input.value = c.model.label; onChange(input.value); }
    }, 120));
    input.addEventListener('keydown', e => {
      if (list.hidden) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); idx = Math.min(idx + 1, items.length - 1); show(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); idx = Math.max(idx - 1, 0); show(); }
      else if (e.key === 'Enter' && idx >= 0) { e.preventDefault(); pick(items[idx]); }
      else if (e.key === 'Escape') close();
    });
    return { el: h('div', { class: 'ac' }, input, list), input };
  }

  function copyText(t) {
    const done = () => toast(`Copied ${t}`, 2000);
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t).then(done, () => toast(t));
    toast(t);
  }

  // The search panel, shared by the Parts finder page and the "add a part" picker on the report form
  function partsPanel({ model = '', onPick }) {
    const st = { model, q: '', shown: 40 };
    const results = h('div', { class: 'parts-results', 'aria-live': 'polite' });
    const status = h('div', { class: 'parts-status' });
    const combo = modelCombo({ value: model, id: onPick ? 'pp-model' : 'pf-model', placeholder: 'Any model, or type e.g. U1J, C3X', onChange: v => { st.model = v; st.shown = 40; draw(); } });
    const qIn = h('input', { class: 'input', type: 'search', id: onPick ? 'pp-q' : 'pf-q', placeholder: 'What part? e.g. hammer, damper felt, key bush', autocomplete: 'off', enterkeyhint: 'search', 'aria-label': 'Describe the part or type a part number' });
    let timer;
    qIn.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { st.q = qIn.value; st.shown = 40; draw(); }, 120); });

    function partRow(p) {
      const fitsTxt = p.m ? `Fits: ${p.m}` : 'Fits all models';
      const info = h('div', { class: 'part-info' },
        h('div', { class: 'part-pn', text: p.pn }),
        h('div', { class: 'part-desc', text: p.d || '(no description)' }),
        h('div', { class: 'part-meta', text: [p.s, fitsTxt].filter(Boolean).join(' · ') }));
      if (onPick) return h('li', null, h('button', { class: 'part-item pick', type: 'button', onclick: () => onPick(p) }, info, h('span', { class: 'part-add', text: 'Add' })));
      return h('li', { class: 'part-item' }, info,
        h('button', { class: 'btn ghost small', type: 'button', text: 'Copy', 'aria-label': `Copy part number ${p.pn}`, onclick: () => copyText(p.pn) }));
    }

    function draw() {
      const n = parts.list.length;
      const upd = parts.at ? `updated ${fmtDateTime(parts.at)}` : '';
      if (parts.refreshing && !n) {
        results.replaceChildren(h('p', { class: 'list-status' }, h('span', { class: 'spinner' }), ' Downloading the parts list…'));
      } else if (!n) {
        results.replaceChildren(h('div', { class: 'empty card' }, h('b', { text: 'No parts list on this device yet' }),
          parts.error === 'offline' || !navigator.onLine ? 'Connect to the internet once to download it. After that it works offline.' :
            parts.error ? 'Could not download it: ' + parts.error : 'The parts list is empty. Parts will appear here once they are added.'));
      } else {
        const found = searchParts(st.model, st.q);
        const hasQuery = st.q.trim() || norm(st.model);
        if (!hasQuery) {
          results.replaceChildren(h('p', { class: 'parts-hint', text: 'Pick the piano model and describe the part in a few words. You do not need the part number.' }));
        } else if (!found.length) {
          results.replaceChildren(h('div', { class: 'empty card' }, h('b', { text: 'No matching parts' }),
            'Try fewer or different words (e.g. "felt" instead of "damper felt treble"), or clear the model.'));
        } else {
          results.replaceChildren(
            h('div', { class: 'parts-count', text: `${found.length} part${found.length > 1 ? 's' : ''}${norm(st.model) ? ' for ' + st.model.trim() : ''}` }),
            h('ul', { class: 'part-list' }, found.slice(0, st.shown).map(partRow)),
            ...(found.length > st.shown ? [h('button', { class: 'btn secondary block', type: 'button', text: `Show more (${found.length - st.shown} left)`, onclick: () => { st.shown += 60; draw(); } })] : []));
        }
      }
      status.replaceChildren(
        h('span', { text: n ? `${n.toLocaleString()} parts on this device${upd ? ' · ' + upd : ''}` : (parts.refreshing ? 'Checking for parts…' : '') }),
        (DEMO || navigator.onLine) ? h('button', { class: 'link-btn', type: 'button', text: parts.refreshing ? 'Checking…' : 'Check for updates', disabled: !!parts.refreshing, onclick: async () => {
          const p = refreshParts({ force: true }); draw();
          const changed = await p; draw();
          toast(parts.error ? (parts.error === 'offline' ? 'You are offline.' : 'Could not update: ' + parts.error) : changed ? 'Parts list updated.' : 'The parts list is up to date.');
        } }) : h('span', { class: 'off', text: 'Offline' }));
    }

    loadPartsCache().then(() => { draw(); const p = refreshParts(); if (p && p.then) { draw(); p.then(ch => { if (ch !== undefined) draw(); }); } });
    draw();
    const el = h('div', { class: 'parts-panel' },
      h('div', { class: 'parts-form' },
        h('div', { class: 'field' }, h('label', { class: 'label', for: combo.input.id, text: 'Piano model' }), combo.el),
        h('div', { class: 'field' }, h('label', { class: 'label', for: qIn.id, text: 'Part description or number' }), qIn)),
      status, results);
    return { el, focus: () => (model ? qIn : combo.input).focus() };
  }

  function renderParts() {
    const panel = partsPanel({});
    render(
      h('button', { class: 'btn ghost back', type: 'button', text: '‹ Home', onclick: () => go('home') }),
      h('h1', { text: 'Parts finder' }),
      h('p', { class: 'sub', text: 'Find a part number by piano model and a rough description. Works offline once downloaded.' }),
      panel.el);
    setTimeout(() => panel.focus(), 50);
  }

  function pickPart(model) {
    return new Promise(resolve => {
      let close;
      const panel = partsPanel({ model, onPick: p => { close(); resolve(p); } });
      close = modal(h('div', { class: 'modal wide parts-picker', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Find a part' },
        h('div', { class: 'picker-head' }, h('h3', { text: 'Find a part' }),
          h('button', { class: 'btn ghost small', type: 'button', text: 'Close', onclick: () => { close(); resolve(null); } })),
        panel.el));
      setTimeout(() => panel.focus(), 50);
    });
  }

  // ------------------------------------------------------------------
  // Router
  // ------------------------------------------------------------------
  let adminShown = false;
  const isAdmin = () => !!(state.session && state.session.role === 'admin');
  const adminScripts = {};
  function loadScriptOnce(src) {
    if (!adminScripts[src]) adminScripts[src] = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = () => { delete adminScripts[src]; rej(new Error('Could not load the admin page. Check your connection.')); };
      document.head.append(s);
    });
    return adminScripts[src];
  }
  async function renderAdminHome() {
    adminShown = true;
    render(h('p', { class: 'list-status' }, h('span', { class: 'spinner' }), ' Loading admin dashboard…'));
    try {
      await loadScriptOnce('admin.js');
      window.PSRAdmin.init(core);
      if (state.view === 'home') window.PSRAdmin.render();
    } catch (e) {
      adminShown = false;
      render(h('div', { class: 'empty card' }, h('b', { text: 'Admin dashboard unavailable' }), e.message));
    }
  }

  function go(view, arg) {
    state.view = view;
    adminShown = false;
    $('#menu').hidden = true;
    window.scrollTo(0, 0);
    $('#topbar').hidden = view === 'login';
    if (view === 'login') return renderLogin();
    if (!state.session) return go('login');
    if (view === 'home') return renderHome();
    if (view === 'new') return renderForm(null);
    if (view === 'edit') return renderForm(arg);
    if (view === 'detail') return renderDetail(arg);
    if (view === 'parts') return renderParts();
  }

  // ------------------------------------------------------------------
  // Views
  // ------------------------------------------------------------------
  function renderSyncPill(busy) {
    const pill = $('#syncPill');
    if (!pill) return;
    const n = state.outbox.length;
    const errors = state.outbox.filter(i => i.error).length;
    let text, cls = '';
    if (busy || syncPromise) { text = 'Sending…'; cls = 'pending'; }
    else if (!navigator.onLine) { text = n ? `Offline · ${n} waiting` : 'Offline'; cls = 'offline'; }
    else if (errors) { text = `${errors} not sent`; cls = 'error'; }
    else if (n) { text = `${n} waiting`; cls = 'pending'; }
    else { text = 'All sent'; cls = 'ok'; }
    pill.className = 'sync-pill ' + cls;
    pill.setAttribute('aria-label', text);
    pill.replaceChildren(h('span', { class: 'pill-text', text }));
  }


  // Static artwork (no user data), so innerHTML is safe here
  const LOGO_SVG = `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="lg-bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#8b5cf6"/><stop offset=".55" stop-color="#4c1d95"/><stop offset="1" stop-color="#2a1052"/>
      </linearGradient>
      <radialGradient id="lg-glow" cx=".85" cy=".1" r=".75">
        <stop offset="0" stop-color="#f472b6" stop-opacity=".85"/><stop offset=".6" stop-color="#f472b6" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="lg-glow2" cx=".1" cy="1" r=".7">
        <stop offset="0" stop-color="#22d3ee" stop-opacity=".45"/><stop offset=".7" stop-color="#22d3ee" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="lg-key" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e6dcff"/>
      </linearGradient>
      <linearGradient id="lg-black" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#2b2140"/><stop offset="1" stop-color="#0d0918"/>
      </linearGradient>
      <linearGradient id="lg-shine" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <rect x="4" y="4" width="112" height="112" rx="32" fill="url(#lg-bg)"/>
    <rect x="4" y="4" width="112" height="112" rx="32" fill="url(#lg-glow)"/>
    <rect x="4" y="4" width="112" height="112" rx="32" fill="url(#lg-glow2)"/>
    <path d="M36 10h48a32 32 0 0 1 28 18H8a32 32 0 0 1 28-18z" fill="url(#lg-shine)"/>
    <g transform="translate(25 40)">
      <rect x="0" y="0" width="70" height="46" rx="9" fill="#1a1030" opacity=".35" transform="translate(0 4)"/>
      <rect x="0" y="0" width="16" height="46" rx="5" fill="url(#lg-key)"/>
      <rect x="18" y="0" width="16" height="46" rx="5" fill="url(#lg-key)"/>
      <rect x="36" y="0" width="16" height="46" rx="5" fill="url(#lg-key)"/>
      <rect x="54" y="0" width="16" height="46" rx="5" fill="url(#lg-key)"/>
      <rect x="11" y="-1" width="10" height="27" rx="3.5" fill="url(#lg-black)"/>
      <rect x="29" y="-1" width="10" height="27" rx="3.5" fill="url(#lg-black)"/>
      <rect x="47" y="-1" width="10" height="27" rx="3.5" fill="url(#lg-black)"/>
    </g>
    <path d="M92 22a12 12 0 0 1 0 17M98 16a20 20 0 0 1 0 29" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="3" stroke-linecap="round"/>
    <path d="M22 98l2.2-5.2L29.4 90.6 24.2 88.4 22 83.2 19.8 88.4 14.6 90.6 19.8 92.8z" fill="#fff" opacity=".9"/>
  </svg>`;
  function loginLogo() {
    const wrap = h('div', { class: 'login-logo', 'aria-hidden': 'true' });
    wrap.innerHTML = LOGO_SVG;
    return wrap;
  }

  function renderLogin() {
    const err = h('div', { class: 'error-msg', role: 'alert', hidden: true });
    const idIn = h('input', { class: 'input', id: 'techId', name: 'techId', autocomplete: 'username', autocapitalize: 'characters', spellcheck: 'false', required: true });
    const pinIn = h('input', { class: 'input', id: 'pin', name: 'pin', type: 'password', autocomplete: 'current-password', required: true });
    const btn = h('button', { class: 'btn block', type: 'submit', text: 'Log in' });
    const form = h('form', { class: 'card stack', novalidate: true },
      h('label', { class: 'field' }, h('span', { class: 'label', text: 'Technician ID' }), idIn),
      h('label', { class: 'field' }, h('span', { class: 'label', text: 'PIN / password' }), pinIn),
      err, btn);
    form.addEventListener('submit', async e => {
      e.preventDefault();
      err.hidden = true;
      const techId = idIn.value.trim().toUpperCase();
      const pin = pinIn.value.trim();
      if (!techId || !pin) { err.textContent = 'Enter your Technician ID and PIN.'; err.hidden = false; return; }
      btn.disabled = true; btn.replaceChildren(h('span', { class: 'spinner' }), ' Logging in…');
      try {
        const res = await callApi('login', { techId, pin });
        saveSession(Object.assign({ pin }, res.technician));
        state.reports = []; state.reportsLoadedAt = null; state.photoCache.clear();
        await refreshOutbox();
        go('home');
        loadReports();
        if (state.outbox.length) sync();
        refreshParts({ force: true });
      } catch (ex) {
        err.textContent = ex instanceof NetworkError ? 'No internet connection. You need to be online the first time you log in.' : ex.message;
        err.hidden = false;
      } finally {
        btn.disabled = false; btn.textContent = 'Log in';
      }
    });
    render(h('div', { class: 'login-wrap' },
      loginLogo(),
      h('h1', { text: CFG.APP_NAME || 'Piano Service Reports' }),
      h('p', { class: 'sub', text: 'Log in with the Technician ID and PIN you were given.' }),
      form,
      h('p', { class: 'login-foot', text: 'Forgot your PIN? Contact Yamaha Music Gulf after-sales service.' })));
    setTimeout(() => idIn.focus(), 50);
  }

  let deferredInstall = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; if (state.view === 'home') renderHome(); });

  function installCard() {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (standalone || localStorage.getItem('psr_install_dismissed')) return null;
    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    let body, action = null;
    if (deferredInstall) {
      body = 'Install this app on your device so it opens like a normal app and works offline.';
      action = h('button', { class: 'btn small', type: 'button', text: 'Install', onclick: async () => { deferredInstall.prompt(); await deferredInstall.userChoice; deferredInstall = null; renderHome(); } });
    } else if (isIOS) {
      body = 'To install: tap the Share button, then “Add to Home Screen”.';
    } else return null;
    return h('div', { class: 'notice info' }, h('span', { text: body }),
      h('div', { class: 'btn-row', style: 'flex:0 0 auto' }, action,
        h('button', { class: 'btn ghost small', type: 'button', text: 'Dismiss', onclick: () => { localStorage.setItem('psr_install_dismissed', '1'); renderHome(); } })));
  }

  function renderHome() {
    if (isAdmin()) { if (!adminShown) renderAdminHome(); return; }
    const s = state.session;
    const list = mergedReports();
    const q = state.search.trim().toLowerCase();
    const shown = q ? list.filter(r => [r.model, r.serial, r.comments, colorText(r), (r.services || []).join(' '), (r.parts || []).map(p => p.pn + ' ' + p.desc).join(' ')].join(' ').toLowerCase().includes(q)) : list;
    const errored = state.outbox.filter(i => i.error);
    const waiting = state.outbox.length;

    const searchIn = h('input', { class: 'input search', type: 'search', placeholder: 'Search model, serial, comments…', value: state.search, 'aria-label': 'Search reports' });
    searchIn.addEventListener('input', () => { state.search = searchIn.value; const pos = searchIn.selectionStart; renderHome(); const n = $('.search'); n.focus(); n.setSelectionRange(pos, pos); });

    let statusLine = '';
    if (state.listError === 'offline') statusLine = state.reportsLoadedAt ? `Offline — showing reports from ${fmtDateTime(state.reportsLoadedAt)}` : 'Offline — your past reports will appear when you are online.';
    else if (state.listError) statusLine = 'Could not load your reports: ' + state.listError;
    else if (!state.reportsLoadedAt) statusLine = 'Loading your reports…';

    render(
      h('h1', { text: `Hello, ${(s.name || '').split(' ')[0] || s.techId}` }),
      h('p', { class: 'sub', text: [s.company, s.country].filter(Boolean).join(' · ') || ' ' }),
      h('button', { class: 'btn new-report-btn', type: 'button', onclick: () => go('new') }, svgIcon(ICON_PLUS, 24), 'New service report'),
      h('button', { class: 'btn secondary parts-btn', type: 'button', onclick: () => go('parts') }, svgIcon(ICON_SEARCH, 20), 'Parts finder'),
      installCard(),
      waiting ? h('div', { class: 'notice ' + (errored.length ? 'err' : 'pending') },
        h('span', { text: errored.length
          ? `${errored.length} report${errored.length > 1 ? 's' : ''} could not be sent: ${errored[0].error}`
          : `${waiting} change${waiting > 1 ? 's are' : ' is'} saved on this device and will send automatically when you're online.` }),
        h('button', { class: 'btn small', type: 'button', text: 'Send now', disabled: !navigator.onLine, onclick: async () => {
          const r = await sync();
          if (r.blocked && !navigator.onLine) toast('Still offline.');
          else if (state.outbox.length === 0) toast('Everything has been sent.');
          renderHome();
        } })) : null,
      h('h2', { text: 'My reports' }),
      list.length > 3 ? searchIn : null,
      shown.length ? h('ul', { class: 'report-list' }, shown.map(reportItem)) :
        (state.reportsLoadedAt || state.listError === 'offline' || list.length) ?
          h('div', { class: 'empty card' }, h('b', { text: q ? 'No matching reports' : 'No reports yet' }), q ? 'Try a different search.' : 'Tap “New service report” to add your first one.') : null,
      statusLine ? h('p', { class: 'list-status', text: statusLine }) : null,
    );
  }

  function reportItem(r) {
    const chips = (r.services || []).map(sv => h('span', { class: 'chip', text: sv }));
    if (r.pending === 'create') chips.unshift(h('span', { class: 'chip ' + (r.error ? 'err' : 'pending'), text: r.error ? 'Not sent' : 'Waiting to send' }));
    if (r.pending === 'update') chips.unshift(h('span', { class: 'chip ' + (r.error ? 'err' : 'pending'), text: r.error ? 'Changes not sent' : 'Changes waiting' }));
    if (r.pending === 'delete') chips.unshift(h('span', { class: 'chip del', text: 'Deleting…' }));
    const nPhotos = r.photoCount != null ? r.photoCount : (r.photoIds || []).length;
    return h('li', null, h('button', { class: 'report-item' + (r.pending === 'delete' ? ' is-deleting' : ''), type: 'button', onclick: () => go('detail', r.reportId) },
      h('div', { class: 'ri-top' }, h('span', { class: 'ri-model', text: r.model }), h('span', { class: 'ri-date', text: fmtDate(r.serviceDate) })),
      h('div', { class: 'ri-meta', text: [`S/N ${r.serial}`, colorText(r), r.reRepair ? 'Re-repair' : '', (r.parts || []).length ? `${r.parts.length} part${r.parts.length > 1 ? 's' : ''}` : '', nPhotos ? `${nPhotos} photo${nPhotos > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ') }),
      h('div', { class: 'chips' }, chips)));
  }

  async function loadServerPhotos(reportId) {
    if (state.photoCache.has(reportId)) return state.photoCache.get(reportId);
    const res = await callApi('get_photos', { reportId });
    state.photoCache.set(reportId, res.photos || []);
    return res.photos || [];
  }

  function renderDetail(reportId) {
    const r = mergedReports().find(x => x.reportId === reportId);
    if (!r) { toast('That report could not be found.'); return go('home'); }
    const s = state.session;
    const rows = [
      ['Piano model', r.model], ['Serial number', r.serial], ['Color / finish', colorText(r)],
      ['Service date', fmtDate(r.serviceDate)], ['Location', r.serviceLocation || '—'], ['Service provided', (r.services || []).join(', ')],
      ['Re-repair', r.reRepair ? 'Yes' : 'No'], ['Comments', r.comments || '—'],
      ['Parts used', (r.parts || []).length ? r.parts.map(p => `${p.pn} × ${p.qty}${p.desc ? ' — ' + p.desc : ''}`).join('\n') : '—'],
      ['Technician', `${r.techName || s.name} (${r.techId || s.techId})`],
      ['Submitted', r.submittedAt ? fmtDateTime(r.submittedAt) : 'Not sent yet'],
    ];
    if (r.editedAt) rows.push(['Last edited', fmtDateTime(r.editedAt)]);

    const photoBox = h('div', { class: 'photos' });
    const localPhotos = r.localPhotos || [];
    const serverIds = r.pending === 'create' ? [] : (r.pending === 'update' ? (r.keepPhotoIds || []) : (r.photoIds || []));
    const total = serverIds.length + localPhotos.length;
    if (total) {
      for (const d of localPhotos) photoBox.append(h('div', { class: 'photo' }, h('img', { src: d, alt: 'Report photo', onclick: () => showImage(d) })));
      if (serverIds.length) {
        const placeholders = serverIds.map(() => h('div', { class: 'photo' }, h('span', { class: 'spinner' })));
        photoBox.prepend(...placeholders);
        loadServerPhotos(reportId).then(photos => {
          serverIds.forEach((id, i) => {
            const p = photos.find(x => x.id === id);
            placeholders[i].replaceChildren(p && p.dataUrl ? h('img', { src: p.dataUrl, alt: 'Report photo', onclick: () => showImage(p.dataUrl) }) : h('span', { text: 'Not available' }));
          });
        }).catch(e => placeholders.forEach(ph => ph.replaceChildren(h('span', { text: e instanceof NetworkError ? 'Go online to view' : 'Could not load' }))));
      }
    }

    const del = async () => {
      const ok = await confirmBox({ title: 'Delete this report?', body: `${r.model}, S/N ${r.serial} will be removed from your reports.`, okText: 'Delete', danger: true });
      if (!ok) return;
      await enqueue('delete', { reportId });
      go('home');
      if (navigator.onLine) { await sync(); toast(state.outbox.some(i => i.id === reportId) ? 'Delete will be sent when you are online.' : 'Report deleted.'); renderHome(); }
      else toast('Delete saved. It will be sent when you are online.');
    };

    render(
      h('button', { class: 'btn ghost back', type: 'button', text: '‹ My reports', onclick: () => go('home') }),
      h('h1', { text: r.model }),
      h('p', { class: 'sub', text: `S/N ${r.serial}` }),
      r.error ? h('div', { class: 'notice err' }, h('span', { text: 'Not sent: ' + r.error })) : null,
      h('div', { class: 'card detail' },
        h('dl', null, rows.flatMap(([k, v]) => [h('dt', { text: k }), h('dd', { text: v })])),
        total ? h('div', null, h('h2', { text: 'Photos', style: 'margin-top:18px' }), photoBox) : null),
      r.pending === 'delete' ? null : h('div', { class: 'form-actions' },
        h('button', { class: 'btn', type: 'button', text: 'Edit report', onclick: () => go('edit', reportId) }),
        h('button', { class: 'btn danger', type: 'button', text: 'Delete report', onclick: del })),
      r.pending === 'create' && r.error ? h('div', { class: 'form-actions' },
        h('button', { class: 'btn secondary', type: 'button', text: 'Discard this unsent report', onclick: async () => {
          if (await confirmBox({ title: 'Discard report?', body: 'This report was never sent and will be removed from this device.', okText: 'Discard', danger: true })) {
            await outboxDb.del(reportId); await refreshOutbox(); go('home');
          }
        } })) : null,
    );
  }

  // ---------- New / edit form ----------
  function renderForm(reportId) {
    const s = state.session;
    const editing = !!reportId;
    const existing = editing ? mergedReports().find(x => x.reportId === reportId) : null;
    if (editing && !existing) { toast('That report could not be found.'); return go('home'); }
    const r = existing || {};

    // Photos in the form: {kind:'server', id, dataUrl?} or {kind:'new', dataUrl}
    let photos = [];
    if (editing) {
      const serverIds = r.pending === 'create' ? [] : (r.pending === 'update' ? (r.keepPhotoIds || []) : (r.photoIds || []));
      photos = serverIds.map(id => ({ kind: 'server', id })).concat((r.localPhotos || []).map(d => ({ kind: 'new', dataUrl: d })));
    }

    const errs = {};
    const errEl = key => (errs[key] = h('div', { class: 'error-msg', hidden: true }));

    // Model
    const modelIn = h('input', { class: 'input', id: 'f-model', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'Start typing, e.g. U1J, C3X, GB1K', value: r.model || '', role: 'combobox', 'aria-autocomplete': 'list', 'aria-expanded': 'false', 'aria-controls': 'ac-list' });
    const acList = h('ul', { class: 'ac-list', id: 'ac-list', role: 'listbox', hidden: true });
    const dym = h('div', { class: 'dym', hidden: true });
    let acItems = [], acIdx = -1;
    const pick = m => { modelIn.value = m.label; closeAc(); dym.hidden = true; clearErr('model'); refreshFinishes(); };
    const closeAc = () => { acList.hidden = true; modelIn.setAttribute('aria-expanded', 'false'); acIdx = -1; };
    const renderAc = () => {
      acItems = suggestModels(modelIn.value);
      const exactSame = acItems.length === 1 && acItems[0].label.toLowerCase() === modelIn.value.trim().toLowerCase();
      if (!acItems.length || exactSame) return closeAc();
      acList.replaceChildren(...acItems.map((m, i) => {
        const li = h('li', { role: 'option', id: 'ac-' + i, 'aria-selected': String(i === acIdx) }, h('span', { text: m.label }), h('span', { class: 'kind', text: modelKind(m) }));
        li.addEventListener('mousedown', e => { e.preventDefault(); pick(m); });
        return li;
      }));
      acList.hidden = false; modelIn.setAttribute('aria-expanded', 'true');
    };
    modelIn.addEventListener('input', () => { acIdx = -1; dym.hidden = true; renderAc(); });
    modelIn.addEventListener('focus', () => { if (modelIn.value) renderAc(); });
    modelIn.addEventListener('keydown', e => {
      if (acList.hidden) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); acIdx = Math.min(acIdx + 1, acItems.length - 1); renderAc(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); acIdx = Math.max(acIdx - 1, 0); renderAc(); }
      else if (e.key === 'Enter' && acIdx >= 0) { e.preventDefault(); pick(acItems[acIdx]); }
      else if (e.key === 'Escape') closeAc();
    });
    const runModelCheck = () => {
      const c = checkModel(modelIn.value);
      dym.hidden = true;
      if (c.status === 'exact') { if (modelIn.value !== c.model.label) modelIn.value = c.model.label; }
      else if (c.status === 'suggest') {
        dym.replaceChildren(h('span', null, 'Did you mean ', h('b', { text: c.model.label }), '?'),
          h('button', { type: 'button', text: 'Use this', onclick: () => pick(c.model) }),
          h('button', { type: 'button', text: 'Keep mine', onclick: () => { dym.hidden = true; } }));
        dym.hidden = false;
      }
      refreshFinishes();
    };
    modelIn.addEventListener('blur', () => setTimeout(() => { closeAc(); runModelCheck(); }, 120));

    // Serial
    const serialIn = h('input', { class: 'input', id: 'f-serial', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', value: r.serial || '', maxlength: '30' });
    serialIn.addEventListener('input', () => {
      const pos = serialIn.selectionStart;
      const cleaned = serialIn.value.toUpperCase().replace(/[^A-Z0-9\-\/ ]/g, '');
      if (cleaned !== serialIn.value) { serialIn.value = cleaned; serialIn.setSelectionRange(pos, pos); }
    });

    // Color
    const colorSel = h('select', { class: 'select', id: 'f-color' },
      h('option', { value: '', text: 'Select color…' }),
      COLORS.map(c => h('option', { value: c.value, text: c.label, selected: r.color === c.value })));
    // "Other Special Finish": pick a real finish (filtered by model), or type one as a last resort
    const OTHER_TYPED = '__typed';
    const finishSel = h('select', { class: 'select', id: 'f-finish-sel' });
    const finishIn = h('input', { class: 'input', id: 'f-finish', placeholder: 'Type the finish', maxlength: '80', hidden: true });
    const finishField = h('div', { class: 'field', hidden: r.color !== 'OTHER' },
      h('label', { class: 'label', for: 'f-finish-sel' }, 'Finish', h('span', { class: 'req', text: '*' })), finishSel, finishIn, errEl('finish'));
    function refreshFinishes() {
      const keep = finishSel.value || '';
      const opts = finishOptions(modelIn.value);
      finishSel.replaceChildren(
        h('option', { value: '', text: 'Select finish…' }),
        ...opts.map(code => h('option', { value: finishText(code), text: finishText(code) })),
        h('option', { value: OTHER_TYPED, text: 'Something else (type it)' }));
      if (keep && [...finishSel.options].some(o => o.value === keep)) finishSel.value = keep;
      finishIn.hidden = finishSel.value !== OTHER_TYPED;
    }
    refreshFinishes();
    if (r.specialFinish) {
      if ([...finishSel.options].some(o => o.value === r.specialFinish)) finishSel.value = r.specialFinish;
      else { finishSel.value = OTHER_TYPED; finishIn.value = r.specialFinish; finishIn.hidden = false; }
    }
    finishSel.addEventListener('change', () => {
      finishIn.hidden = finishSel.value !== OTHER_TYPED;
      if (!finishIn.hidden) finishIn.focus();
      clearErr('finish');
    });
    colorSel.addEventListener('change', () => {
      finishField.hidden = colorSel.value !== 'OTHER';
      if (!finishField.hidden) { refreshFinishes(); finishSel.focus(); }
      clearErr('color');
    });

    // Date
    const dateIn = h('input', { class: 'input', id: 'f-date', type: 'date', value: r.serviceDate || todayStr(), max: todayStr() });
    dateIn.addEventListener('click', () => { try { dateIn.showPicker(); } catch { /* not supported */ } });

    // Services
    const svcWrap = h('div', { class: 'checks' }, SERVICES.map(sv =>
      h('label', { class: 'check' }, h('input', { type: 'checkbox', name: 'services', value: sv, checked: (r.services || []).includes(sv), onchange: () => clearErr('services') }), sv)));

    // Location (type of place only — no addresses or customer details)
    const locSel = h('select', { class: 'select', id: 'f-location' },
      h('option', { value: '', text: 'Select location…' }),
      LOCATIONS.map(l => h('option', { value: l, text: l, selected: r.serviceLocation === l })));
    locSel.addEventListener('change', () => clearErr('location'));

    // Re-repair
    const rrYes = h('input', { type: 'radio', name: 'rerepair', value: 'yes', checked: r.reRepair === true });
    const rrNo = h('input', { type: 'radio', name: 'rerepair', value: 'no', checked: r.reRepair !== true });
    const rrWrap = h('div', { class: 'checks two' },
      h('label', { class: 'check' }, rrNo, 'No'),
      h('label', { class: 'check' }, rrYes, 'Yes'));

    // Comments
    const comIn = h('textarea', { class: 'textarea', id: 'f-comments', placeholder: 'Anything worth noting: condition, problem found, follow-up needed…', maxlength: '5000' });
    comIn.value = r.comments || '';

    // Parts used (optional, up to MAX_PARTS)
    let usedParts = (r.parts || []).map(p => ({ pn: p.pn, desc: p.desc || '', qty: p.qty || 1 }));
    const partsBox = h('div', { class: 'used-parts' });
    const partsBtns = h('div', { class: 'photo-btns' });
    const partsHint = h('div', { class: 'hint' });
    const renderUsed = () => {
      partsBox.replaceChildren(...usedParts.map((p, i) => {
        const qty = h('input', { class: 'input qty', type: 'number', inputmode: 'numeric', min: '1', max: '999', value: String(p.qty), 'aria-label': `Quantity for part ${i + 1}` });
        qty.addEventListener('input', () => { p.qty = qty.value; });
        qty.addEventListener('blur', () => { p.qty = Math.min(999, Math.max(1, parseInt(qty.value, 10) || 1)); qty.value = String(p.qty); });
        let main;
        if (p.manual) {
          const pnIn = h('input', { class: 'input', placeholder: 'Part number', value: p.pn, maxlength: '40', autocapitalize: 'characters', spellcheck: 'false', 'aria-label': `Part number ${i + 1}` });
          pnIn.addEventListener('input', () => { p.pn = pnIn.value.toUpperCase().trim(); });
          const dIn = h('input', { class: 'input', placeholder: 'What is it? (optional)', value: p.desc, maxlength: '150', 'aria-label': `Part ${i + 1} description` });
          dIn.addEventListener('input', () => { p.desc = dIn.value; });
          main = h('div', { class: 'up-main manual' }, pnIn, dIn);
        } else {
          main = h('div', { class: 'up-main' }, h('div', { class: 'part-pn', text: p.pn }), h('div', { class: 'part-desc', text: p.desc || '' }));
        }
        return h('div', { class: 'used-part' }, main,
          h('label', { class: 'up-qty' }, h('span', { text: 'Qty' }), qty),
          h('button', { class: 'remove-part', type: 'button', 'aria-label': `Remove part ${i + 1}`, text: '×', onclick: () => { usedParts.splice(i, 1); renderUsed(); } }));
      }));
      const left = MAX_PARTS - usedParts.length;
      partsBtns.hidden = left <= 0;
      partsBox.hidden = !usedParts.length;
      partsHint.textContent = left > 0 ? (usedParts.length ? `You can add ${left} more part${left > 1 ? 's' : ''}.` : 'Only if you replaced or fitted parts.') : `Maximum of ${MAX_PARTS} parts reached.`;
    };
    partsBtns.append(
      h('button', { class: 'btn secondary small', type: 'button', onclick: async () => {
        const p = await pickPart(modelIn.value.trim());
        if (!p) return;
        const same = usedParts.find(x => x.pn === p.pn);
        if (same) { same.qty = (parseInt(same.qty, 10) || 1) + 1; toast(`${p.pn} is already listed — quantity is now ${same.qty}.`); }
        else if (usedParts.length < MAX_PARTS) usedParts.push({ pn: p.pn, desc: p.d || '', qty: 1 });
        renderUsed();
      } }, svgIcon(ICON_SEARCH, 18), 'Find a part'),
      h('button', { class: 'btn secondary small', type: 'button', onclick: () => {
        usedParts.push({ pn: '', desc: '', qty: 1, manual: true }); renderUsed();
        const ins = partsBox.querySelectorAll('.up-main.manual input'); if (ins.length) ins[ins.length - 2].focus();
      } }, svgIcon(ICON_PLUS, 18), 'Type a part number'));
    renderUsed();

    // Photos
    const photoGrid = h('div', { class: 'photos' });
    const camIn = h('input', { type: 'file', accept: 'image/*', capture: 'environment', hidden: true });
    const galIn = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true });
    const photoBtns = h('div', { class: 'photo-btns' },
      h('button', { class: 'btn secondary small', type: 'button', onclick: () => camIn.click() }, svgIcon(ICON_CAMERA, 18), 'Take photo'),
      h('button', { class: 'btn secondary small', type: 'button', onclick: () => galIn.click() }, svgIcon(ICON_IMAGE, 18), 'Choose from gallery'));
    const photoHint = h('div', { class: 'hint' });
    const renderPhotos = () => {
      photoGrid.replaceChildren(...photos.map((p, i) => {
        const img = p.dataUrl ? h('img', { src: p.dataUrl, alt: `Photo ${i + 1}`, onclick: () => showImage(p.dataUrl) }) : h('span', { text: navigator.onLine ? 'Loading…' : 'Saved photo' });
        return h('div', { class: 'photo' }, img,
          h('button', { class: 'remove', type: 'button', 'aria-label': `Remove photo ${i + 1}`, text: '×', onclick: () => { photos.splice(i, 1); renderPhotos(); } }));
      }));
      const left = MAX_PHOTOS - photos.length;
      photoBtns.hidden = left <= 0;
      photoGrid.hidden = !photos.length;
      photoHint.textContent = left > 0 ? `You can add ${left} more photo${left > 1 ? 's' : ''}.` : `Maximum of ${MAX_PHOTOS} photos reached. Remove one to add another.`;
    };
    const addFiles = async files => {
      const list = [...files];
      const room = MAX_PHOTOS - photos.length;
      if (list.length > room) toast(`Only ${MAX_PHOTOS} photos per report — the first ${room} were added.`);
      for (const f of list.slice(0, Math.max(room, 0))) {
        try { photos.push({ kind: 'new', dataUrl: await resizeImage(f) }); }
        catch (e) { toast(e.message); }
      }
      renderPhotos();
    };
    camIn.addEventListener('change', () => { addFiles(camIn.files); camIn.value = ''; });
    galIn.addEventListener('change', () => { addFiles(galIn.files); galIn.value = ''; });
    renderPhotos();
    if (photos.some(p => p.kind === 'server')) {
      loadServerPhotos(reportId).then(list => {
        for (const p of photos) if (p.kind === 'server') { const f = list.find(x => x.id === p.id); if (f) p.dataUrl = f.dataUrl; }
        renderPhotos();
      }).catch(() => renderPhotos());
    }

    function setErr(key, msg, inputEl) {
      const el = errs[key]; if (el) { el.textContent = msg; el.hidden = false; }
      if (inputEl) inputEl.setAttribute('aria-invalid', 'true');
    }
    function clearErr(key) {
      const el = errs[key]; if (el) el.hidden = true;
      const map = { model: modelIn, serial: serialIn, color: colorSel, finish: finishIn, date: dateIn, location: locSel };
      if (map[key]) map[key].removeAttribute('aria-invalid');
      if (key === 'finish') finishSel.removeAttribute('aria-invalid');
      if (key === 'services') svcWrap.classList.remove('invalid');
      formErr.hidden = true;
    }
    [['model', modelIn], ['serial', serialIn], ['finish', finishIn], ['date', dateIn]].forEach(([k, el]) => el.addEventListener('input', () => clearErr(k)));

    const formErr = h('div', { class: 'form-error-box', role: 'alert', hidden: true });
    const submitBtn = h('button', { class: 'btn', type: 'submit', text: editing ? 'Save changes' : 'Submit report' });

    const form = h('form', { class: 'card', novalidate: true },
      h('dl', { class: 'auto-box' },
        h('dt', { text: 'Technician' }), h('dd', { text: `${s.name} (${s.techId})` }),
        h('dt', { text: 'Country' }), h('dd', { text: s.country || '—' }),
        s.company ? [h('dt', { text: 'Company' }), h('dd', { text: s.company })] : null),
      h('div', { class: 'field' },
        h('label', { class: 'label', for: 'f-model' }, 'Piano model', h('span', { class: 'req', text: '*' })),
        h('div', { class: 'ac' }, modelIn, acList), dym, errEl('model')),
      h('label', { class: 'field' }, h('span', { class: 'label' }, 'Serial number', h('span', { class: 'req', text: '*' })), serialIn, errEl('serial')),
      h('label', { class: 'field' }, h('span', { class: 'label' }, 'Color', h('span', { class: 'req', text: '*' })), colorSel, errEl('color')),
      finishField,
      h('label', { class: 'field' }, h('span', { class: 'label' }, 'Service date', h('span', { class: 'req', text: '*' })), dateIn, errEl('date')),
      h('label', { class: 'field' }, h('span', { class: 'label' }, 'Location', h('span', { class: 'req', text: '*' })), locSel, errEl('location')),
      h('fieldset', null, h('legend', { class: 'label' }, 'Service provided', h('span', { class: 'req', text: '*' }), h('span', { class: 'opt', text: 'select all that apply' })), svcWrap, errEl('services')),
      h('fieldset', null, h('legend', { class: 'label' }, 'Re-repair?', h('span', { class: 'opt', text: 'was this piano repaired before for the same problem?' })), rrWrap),
      h('label', { class: 'field' }, h('span', { class: 'label' }, 'Comments', h('span', { class: 'opt', text: 'optional' })), comIn),
      h('div', { class: 'field' }, h('span', { class: 'label' }, 'Parts used', h('span', { class: 'opt', text: `optional · up to ${MAX_PARTS}` })), partsBox, partsBtns, partsHint),
      h('div', { class: 'field' }, h('span', { class: 'label' }, 'Pictures', h('span', { class: 'opt', text: `optional · up to ${MAX_PHOTOS}` })), photoGrid, photoBtns, photoHint, camIn, galIn),
      formErr,
      h('div', { class: 'form-actions' }, submitBtn,
        h('button', { class: 'btn secondary', type: 'button', text: 'Cancel', onclick: () => editing ? go('detail', reportId) : go('home') })));

    form.addEventListener('submit', async e => {
      e.preventDefault();
      closeAc();
      // Canonicalise exact model matches before validating
      const c = checkModel(modelIn.value);
      if (c.status === 'exact') modelIn.value = c.model.label;
      const data = {
        reportId: reportId || uid(),
        model: modelIn.value.trim(),
        serial: serialIn.value.trim(),
        color: colorSel.value,
        specialFinish: colorSel.value === 'OTHER' ? (finishSel.value === OTHER_TYPED ? finishIn.value.trim() : finishSel.value) : '',
        serviceDate: dateIn.value,
        services: [...svcWrap.querySelectorAll('input:checked')].map(i => i.value),
        serviceLocation: locSel.value,
        reRepair: rrYes.checked,
        comments: comIn.value.trim(),
        parts: usedParts.map(p => ({ pn: String(p.pn || '').trim().toUpperCase(), desc: String(p.desc || '').trim(), qty: Math.min(999, Math.max(1, parseInt(p.qty, 10) || 1)) })).filter(p => p.pn),
      };
      let first = null;
      const fail = (key, msg, el) => { setErr(key, msg, el); if (!first) first = el || errs[key]; };
      if (!data.model) fail('model', 'Enter the piano model.', modelIn);
      if (!data.serial) fail('serial', 'Enter the serial number.', serialIn);
      if (!data.color) fail('color', 'Select the color.', colorSel);
      if (data.color === 'OTHER' && !data.specialFinish) fail('finish', finishSel.value === OTHER_TYPED ? 'Type the finish.' : 'Select the finish.', finishSel.value === OTHER_TYPED ? finishIn : finishSel);
      if (!data.serviceDate) fail('date', 'Pick the service date.', dateIn);
      else if (data.serviceDate > todayStr()) fail('date', 'The service date cannot be in the future.', dateIn);
      if (!data.serviceLocation) fail('location', 'Select the location.', locSel);
      if (!data.services.length) { fail('services', 'Select at least one service.'); svcWrap.classList.add('invalid'); }
      if (first) {
        formErr.textContent = 'Please fix the highlighted fields.'; formErr.hidden = false;
        (first.focus ? first : svcWrap).scrollIntoView({ behavior: 'smooth', block: 'center' });
        if (first.focus) setTimeout(() => first.focus({ preventScroll: true }), 300);
        return;
      }
      formErr.hidden = true;
      submitBtn.disabled = true; submitBtn.replaceChildren(h('span', { class: 'spinner' }), ' Saving…');

      const newPhotos = photos.filter(p => p.kind === 'new').map(p => p.dataUrl);
      const keepPhotoIds = photos.filter(p => p.kind === 'server').map(p => p.id);
      try {
        await enqueue(editing ? 'update' : 'create', { report: data, photos: newPhotos, keepPhotoIds });
      } catch (ex) {
        submitBtn.disabled = false; submitBtn.textContent = editing ? 'Save changes' : 'Submit report';
        formErr.textContent = 'Could not save on this device: ' + (ex.message || ex); formErr.hidden = false;
        return;
      }
      state.photoCache.delete(data.reportId);
      go('home');
      if (navigator.onLine) {
        toast('Sending…', 60000);
        await sync();
        const still = state.outbox.find(i => i.id === data.reportId);
        if (!still) toast(editing ? 'Changes saved ✓' : 'Report sent ✓');
        else if (still.error) toast('Not sent: ' + still.error, 6000);
        else toast('Saved on this device. It will send when the connection is back.', 5000);
        renderHome();
      } else {
        toast('You are offline. The report is saved and will send automatically.', 5000);
      }
    });

    render(
      h('button', { class: 'btn ghost back', type: 'button', text: editing ? '‹ Back' : '‹ My reports', onclick: () => editing ? go('detail', reportId) : go('home') }),
      h('h1', { text: editing ? 'Edit report' : 'New service report' }),
      h('p', { class: 'sub', text: 'Fields marked * are required.' }),
      form);
    if (!editing) setTimeout(() => modelIn.focus(), 50);
  }

  // ------------------------------------------------------------------
  // Top bar & lifecycle
  // ------------------------------------------------------------------
  $('#homeBtn').addEventListener('click', () => go('home'));
  $('#syncPill').addEventListener('click', async () => {
    if (state.outbox.length && navigator.onLine) { await sync(); toast(state.outbox.length ? 'Some reports are still waiting.' : 'Everything has been sent.'); }
    else if (!navigator.onLine) toast('You are offline. Reports will send automatically when you reconnect.');
    else toast('All your reports have been sent.');
    if (state.view === 'home') renderHome();
  });
  $('#menuBtn').addEventListener('click', e => {
    e.stopPropagation();
    const m = $('#menu');
    const s = state.session || {};
    $('#menuWho').replaceChildren(h('b', { text: s.name || '' }), `${s.techId || ''}${s.country ? ' · ' + s.country : ''}${s.role === 'admin' ? ' · Admin' : ''}`);
    m.hidden = !m.hidden;
  });
  document.addEventListener('click', e => { if (!e.target.closest('#menu')) $('#menu').hidden = true; });
  $('#partsBtn').addEventListener('click', () => go('parts'));
  $('#logoutBtn').addEventListener('click', async () => {
    const n = state.outbox.length;
    const ok = await confirmBox({
      title: 'Log out?',
      body: n ? `${n} change${n > 1 ? 's have' : ' has'} not been sent yet. They stay on this device and will send the next time you log in here.` : 'You will need your Technician ID and PIN to log in again.',
      okText: 'Log out',
    });
    if (!ok) return;
    saveSession(null);
    state.reports = []; state.reportsLoadedAt = null; state.outbox = []; state.photoCache.clear();
    go('login');
  });

  window.addEventListener('online', () => { renderSyncPill(); if (state.session) { sync(); loadReports(); refreshParts(); } });
  window.addEventListener('offline', () => { renderSyncPill(); if (state.view === 'home') renderHome(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && state.session && navigator.onLine) { if (state.outbox.length) sync(); loadReports({ silent: true }); }
  });
  setInterval(() => { if (state.session && navigator.onLine && state.outbox.length && !syncPromise) sync(); }, 60000);

  if (DEMO) $('#demoBanner').hidden = false;

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  // Start
  (async () => {
    if (state.session) {
      await refreshOutbox();
      const cached = await kv.get('reports_' + state.session.techId).catch(() => null);
      if (cached) { state.reports = cached.reports; state.reportsLoadedAt = new Date(cached.at); }
      go('home');
      loadReports();
      if (state.outbox.length) sync();
      loadPartsCache().then(() => refreshParts());
    } else go('login');
  })();

  // Shared helpers for admin.js
  const core = { h, render, callApi, toast, go, state, kv, modal, fmtDate, fmtDateTime, handleAuthFailure, NetworkError };
  // Exposed for automated tests only
  window.__psr = { suggestModels, checkModel, state, searchParts, parseModels, parts };
})();
