/* Piano Service Reports — admin dashboard, PDF report and Excel export.
 * Loaded only when an admin logs in. Uses the shared helpers from app.js (window.__psrCore).
 * PDF: pdf-lib (vendor/pdf-lib.min.js). Excel: JSZip (vendor/jszip.min.js). Both load on first download.
 */
(() => {
  'use strict';
  const SERVICES = ['Tuning', 'Regulation', 'Voicing', 'Repair'];
  const COLOR_LABELS = { PE: 'Polished Ebony (PE)', PW: 'Polished White (PW)', OTHER: 'Other Special Finish' };

  let core;            // helpers from app.js
  const A = {          // admin state
    data: null, error: null, loading: false,
    f: { from: '', to: '', country: '', tech: '', service: '', q: '', deleted: false },
    shown: 40,
  };

  // ------------------------------------------------------------------
  // Data
  // ------------------------------------------------------------------
  async function load(force) {
    if (A.loading) return;
    A.loading = true;
    if (!A.data) {
      const cached = await core.kv.get('admin_data').catch(() => null);
      if (cached) A.data = cached;
    }
    renderResults();
    try {
      const res = await core.callApi('admin_list');
      A.data = { reports: res.reports || [], technicians: res.technicians || [], sheetUrl: res.sheetUrl || '', loadedAt: new Date().toISOString() };
      A.error = null;
      core.kv.set('admin_data', A.data).catch(() => {});
    } catch (e) {
      A.error = e instanceof core.NetworkError ? 'offline' : e.message;
      if (e.code === 'AUTH' || e.code === 'INACTIVE') return core.handleAuthFailure(e);
    } finally { A.loading = false; }
    if (core.state.view === 'home') { renderFiltersOptions(); renderResults(); }
  }

  function colorText(r) {
    if (r.color === 'OTHER') return r.specialFinish ? `Other: ${r.specialFinish}` : 'Other Special Finish';
    return COLOR_LABELS[r.color] || r.color || '';
  }

  function filtered() {
    if (!A.data) return [];
    const f = A.f, q = f.q.trim().toLowerCase();
    return A.data.reports.filter(r => {
      if (!f.deleted && r.status === 'Deleted') return false;
      if (f.from && r.serviceDate < f.from) return false;
      if (f.to && r.serviceDate > f.to) return false;
      if (f.country && r.country !== f.country) return false;
      if (f.tech && r.techId !== f.tech) return false;
      if (f.service && !(r.services || []).includes(f.service)) return false;
      if (q && ![r.model, r.serial, r.location, r.comments, r.techName, r.techId, r.country, r.company, colorText(r)].join(' ').toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => String(b.serviceDate).localeCompare(String(a.serviceDate)) || String(b.submittedAt).localeCompare(String(a.submittedAt)));
  }

  function filterSummary() {
    const f = A.f, parts = [];
    if (f.from || f.to) parts.push(`${f.from ? core.fmtDate(f.from) : 'start'} – ${f.to ? core.fmtDate(f.to) : 'today'}`);
    if (f.country) parts.push(f.country);
    if (f.tech) { const t = (A.data.technicians || []).find(x => x.techId === f.tech); parts.push(t ? `${t.name} (${t.techId})` : f.tech); }
    if (f.service) parts.push(f.service);
    if (f.q) parts.push(`"${f.q}"`);
    if (f.deleted) parts.push('incl. deleted');
    return parts.length ? parts.join(' · ') : 'All reports';
  }

  function stats(list) {
    const count = (keyFn) => {
      const m = new Map();
      for (const r of list) { const k = keyFn(r); if (k) m.set(k, (m.get(k) || 0) + 1); }
      return [...m.entries()].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])));
    };
    const techName = new Map((A.data ? A.data.technicians : []).map(t => [t.techId, t]));
    return {
      total: list.length,
      pianos: new Set(list.map(r => (r.model + '|' + r.serial).toUpperCase())).size,
      techs: new Set(list.map(r => r.techId)).size,
      countries: new Set(list.map(r => r.country).filter(Boolean)).size,
      photos: list.reduce((n, r) => n + (r.photoIds || []).length, 0),
      services: SERVICES.map(s => [s, list.filter(r => (r.services || []).includes(s)).length]),
      byCountry: count(r => r.country),
      byTech: count(r => r.techId).map(([id, n]) => {
        const r = list.find(x => x.techId === id); const t = techName.get(id);
        return [(t && t.name) || (r && r.techName) || id, n, (t && t.country) || (r && r.country) || ''];
      }),
      byModel: count(r => r.model),
      byMonth: count(r => String(r.serviceDate).slice(0, 7)).sort((a, b) => a[0].localeCompare(b[0])),
    };
  }

  // ------------------------------------------------------------------
  // Dashboard UI
  // ------------------------------------------------------------------
  let els = {};

  function render() {
    const h = core.h;
    const s = core.state.session;
    const f = A.f;
    const onF = (key, el, prop = 'value') => el.addEventListener(el.type === 'search' ? 'input' : 'change', () => { f[key] = el[prop]; A.shown = 40; renderResults(); });

    els.from = h('input', { class: 'input', type: 'date', value: f.from, 'aria-label': 'From date' });
    els.to = h('input', { class: 'input', type: 'date', value: f.to, 'aria-label': 'To date' });
    els.country = h('select', { class: 'select', 'aria-label': 'Country' });
    els.tech = h('select', { class: 'select', 'aria-label': 'Technician' });
    els.service = h('select', { class: 'select', 'aria-label': 'Service' },
      h('option', { value: '', text: 'All services' }), SERVICES.map(sv => h('option', { value: sv, text: sv, selected: f.service === sv })));
    els.q = h('input', { class: 'input', type: 'search', placeholder: 'Search model, serial, location, comments…', value: f.q, 'aria-label': 'Search' });
    els.deleted = h('input', { type: 'checkbox', checked: f.deleted });
    onF('from', els.from); onF('to', els.to); onF('country', els.country); onF('tech', els.tech); onF('service', els.service); onF('q', els.q); onF('deleted', els.deleted, 'checked');

    els.results = h('div');
    els.status = h('p', { class: 'list-status' });
    els.pdfBtn = h('button', { class: 'btn', type: 'button', onclick: downloadPdf }, 'Download PDF report');
    els.xlsBtn = h('button', { class: 'btn secondary', type: 'button', onclick: downloadXlsx }, 'Download Excel (raw data)');

    const dash = h('div', { class: 'admin' },
      h('h1', { text: 'Admin dashboard' }),
      h('p', { class: 'sub' }, `Signed in as ${s.name} · `,
        h('button', { class: 'linkish', type: 'button', text: 'Refresh data', onclick: () => load(true) })),
      h('div', { class: 'btn-row' }, els.pdfBtn, els.xlsBtn),
      h('div', { class: 'btn-row', style: 'margin-top:10px' },
        h('button', { class: 'btn ghost small', type: 'button', text: '+ Submit a report myself', onclick: () => core.go('new') }),
        els.sheetLink = h('a', { class: 'btn ghost small', target: '_blank', rel: 'noopener', text: 'Open Google Sheet ↗', hidden: true })),
      h('details', { class: 'card filters', open: window.innerWidth >= 640 },
        h('summary', null, 'Filters', els.filterCount = h('span', { class: 'chip', hidden: true })),
        h('div', { class: 'filter-grid' },
          h('label', { class: 'field' }, h('span', { class: 'label', text: 'From' }), els.from),
          h('label', { class: 'field' }, h('span', { class: 'label', text: 'To' }), els.to),
          h('label', { class: 'field' }, h('span', { class: 'label', text: 'Country' }), els.country),
          h('label', { class: 'field' }, h('span', { class: 'label', text: 'Technician' }), els.tech),
          h('label', { class: 'field' }, h('span', { class: 'label', text: 'Service' }), els.service),
          h('label', { class: 'field span2' }, h('span', { class: 'label', text: 'Search' }), els.q)),
        h('div', { class: 'filter-foot' },
          h('label', { class: 'inline-check' }, els.deleted, 'Include deleted reports'),
          h('button', { class: 'btn ghost small', type: 'button', text: 'Clear filters', onclick: () => {
            Object.assign(f, { from: '', to: '', country: '', tech: '', service: '', q: '', deleted: false });
            render();
          } }))),
      els.results, els.status);
    core.render(dash);
    renderFiltersOptions();
    renderResults();
    if (!A.data || !A.loading) load();
    preloadLibs();
  }

  function renderFiltersOptions() {
    if (!els.country || !A.data) return;
    const h = core.h, f = A.f;
    const countries = [...new Set(A.data.reports.map(r => r.country).concat(A.data.technicians.map(t => t.country)).filter(Boolean))].sort();
    els.country.replaceChildren(h('option', { value: '', text: 'All countries' }), ...countries.map(c => h('option', { value: c, text: c, selected: f.country === c })));
    const techs = [...A.data.technicians].sort((a, b) => String(a.name).localeCompare(String(b.name)));
    for (const r of A.data.reports) if (!techs.some(t => t.techId === r.techId)) techs.push({ techId: r.techId, name: r.techName });
    els.tech.replaceChildren(h('option', { value: '', text: 'All technicians' }), ...techs.map(t => h('option', { value: t.techId, text: `${t.name || t.techId} (${t.techId})`, selected: f.tech === t.techId })));
    if (A.data.sheetUrl && /^https:\/\//.test(A.data.sheetUrl)) { els.sheetLink.href = A.data.sheetUrl; els.sheetLink.hidden = false; }
  }

  function renderResults() {
    if (!els.results) return;
    const h = core.h;
    const n = Object.entries(A.f).filter(([, v]) => v).length;
    els.filterCount.hidden = !n; els.filterCount.textContent = String(n);
    if (!A.data) {
      els.results.replaceChildren(h('div', { class: 'empty card' }, A.error ? (A.error === 'offline' ? 'You are offline. Connect to load the reports.' : 'Could not load: ' + A.error) : h('span', null, h('span', { class: 'spinner' }), ' Loading all reports…')));
      els.pdfBtn.disabled = els.xlsBtn.disabled = true;
      return;
    }
    const list = filtered();
    const st = stats(list);
    els.pdfBtn.disabled = els.xlsBtn.disabled = false;
    const tile = (num, label) => h('div', { class: 'tile' }, h('b', { text: String(num) }), h('span', { text: label }));
    const max = Math.max(1, ...st.services.map(x => x[1]));
    els.results.replaceChildren(
      h('div', { class: 'tiles' }, tile(st.total, st.total === 1 ? 'Report' : 'Reports'), tile(st.pianos, 'Pianos'), tile(st.techs, 'Technicians'), tile(st.countries, 'Countries')),
      h('div', { class: 'card svc-bars' }, st.services.map(([name, c]) =>
        h('div', { class: 'svc-row' }, h('span', { text: name }), h('div', { class: 'bar' }, h('i', { style: `width:${(c / max) * 100}%` })), h('b', { text: String(c) })))),
      h('h2', { text: `Reports (${list.length})` }),
      list.length ? h('ul', { class: 'report-list' }, list.slice(0, A.shown).map(item)) :
        h('div', { class: 'empty card' }, h('b', { text: 'No reports' }), A.data.reports.length ? 'Nothing matches these filters.' : 'Reports will appear here as technicians submit them.'),
      list.length > A.shown ? h('button', { class: 'btn secondary block', type: 'button', style: 'margin-top:12px', text: `Show more (${list.length - A.shown} left)`, onclick: () => { A.shown += 60; renderResults(); } }) : null,
    );
    els.status.textContent = A.error === 'offline' ? `Offline — showing data from ${core.fmtDateTime(A.data.loadedAt)}` :
      A.error ? 'Could not refresh: ' + A.error : (A.loading ? 'Refreshing…' : `Updated ${core.fmtDateTime(A.data.loadedAt)}`);
  }

  function item(r) {
    const h = core.h;
    const chips = (r.services || []).map(sv => h('span', { class: 'chip', text: sv }));
    if (r.status === 'Deleted') chips.unshift(h('span', { class: 'chip del', text: 'Deleted' }));
    return h('li', null, h('button', { class: 'report-item' + (r.status === 'Deleted' ? ' is-deleting' : ''), type: 'button', onclick: () => showDetail(r) },
      h('div', { class: 'ri-top' }, h('span', { class: 'ri-model', text: r.model }), h('span', { class: 'ri-date', text: core.fmtDate(r.serviceDate) })),
      h('div', { class: 'ri-meta', text: `${r.techName} · ${r.country}` }),
      h('div', { class: 'ri-meta', text: [`S/N ${r.serial}`, colorText(r), r.location, (r.photoIds || []).length ? `${r.photoIds.length} photo${r.photoIds.length > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ') }),
      h('div', { class: 'chips' }, chips)));
  }

  function showDetail(r) {
    const h = core.h;
    const rows = [
      ['Technician', `${r.techName} (${r.techId})`], ['Country', r.country], ['Company', r.company],
      ['Piano model', r.model], ['Serial number', r.serial], ['Color / finish', colorText(r)],
      ['Service date', core.fmtDate(r.serviceDate)], ['Service provided', (r.services || []).join(', ')],
      ['Location / customer', r.location || '—'], ['Comments', r.comments || '—'],
      ['Submitted', core.fmtDateTime(r.submittedAt)], r.editedAt ? ['Last edited', core.fmtDateTime(r.editedAt)] : null,
      ['Status', r.status], ['Report ID', r.reportId],
    ].filter(Boolean);
    let close;
    close = core.modal(h('div', { class: 'modal wide', role: 'dialog', 'aria-modal': 'true' },
      h('h3', { text: `${r.model} · S/N ${r.serial}` }),
      h('div', { class: 'detail' }, h('dl', null, rows.flatMap(([k, v]) => [h('dt', { text: k }), h('dd', { text: v || '—' })]))),
      (r.photoUrls || []).length ? h('div', { class: 'btn-row', style: 'margin-top:14px' },
        r.photoUrls.filter(u => /^https:\/\//.test(u)).map((u, i) => h('a', { class: 'btn secondary small', href: u, target: '_blank', rel: 'noopener', text: `Photo ${i + 1} ↗` }))) : null,
      h('div', { class: 'btn-row', style: 'margin-top:16px' }, h('button', { class: 'btn', type: 'button', text: 'Close', onclick: () => close() }))));
  }

  // ------------------------------------------------------------------
  // Library loading
  // ------------------------------------------------------------------
  const libs = {};
  function loadScript(src) {
    if (!libs[src]) libs[src] = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = () => { delete libs[src]; rej(new Error('Could not load ' + src + '. Check your connection.')); };
      document.head.append(s);
    });
    return libs[src];
  }
  function preloadLibs() { setTimeout(() => { loadScript('vendor/pdf-lib.min.js').catch(() => {}); loadScript('vendor/jszip.min.js').catch(() => {}); }, 1500); }

  function saveBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  function stamp() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }

  async function busy(btn, label, fn) {
    const old = [...btn.childNodes];
    btn.disabled = true; btn.replaceChildren(core.h('span', { class: 'spinner' }), ' ' + label);
    try { await fn(); } catch (e) { console.error(e); core.toast('Download failed: ' + (e.message || e), 6000); }
    finally { btn.disabled = false; btn.replaceChildren(...old); }
  }

  // ------------------------------------------------------------------
  // Excel (raw data)
  // ------------------------------------------------------------------
  function downloadXlsx() {
    return busy(els.xlsBtn, 'Preparing…', async () => {
      await loadScript('vendor/jszip.min.js');
      const blob = await buildXlsx(filtered(), A.data.technicians);
      saveBlob(blob, `piano-service-reports_raw_${stamp()}.xlsx`);
      core.toast('Excel file downloaded.');
    });
  }

  const XML_BAD = /[^\x09\x0A\x0D\x20-퟿-�\u{10000}-\u{10FFFF}]/gu;
  const xmlEsc = v => String(v).replace(XML_BAD, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const colName = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  // Excel stores dates as days since 1899-12-30 (local time, no zone)
  function excelSerial(y, mo, d, hh = 0, mi = 0) { return (Date.UTC(y, mo - 1, d, hh, mi) - Date.UTC(1899, 11, 30)) / 86400000; }
  function dateCell(s) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? { date: excelSerial(+m[1], +m[2], +m[3]) } : (s || ''); }
  function dateTimeCell(iso) { if (!iso) return ''; const d = new Date(iso); return isNaN(d) ? iso : { datetime: excelSerial(d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes()) }; }

  function sheetXml(header, rows, widths) {
    const out = [];
    const cell = (v, ref) => {
      if (v === '' || v == null) return '';
      if (typeof v === 'boolean') return `<c r="${ref}" t="b"><v>${v ? 1 : 0}</v></c>`;
      if (typeof v === 'number' && isFinite(v)) return `<c r="${ref}"><v>${v}</v></c>`;
      if (v && typeof v === 'object' && 'date' in v) return `<c r="${ref}" s="2"><v>${v.date}</v></c>`;
      if (v && typeof v === 'object' && 'datetime' in v) return `<c r="${ref}" s="3"><v>${v.datetime}</v></c>`;
      return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xmlEsc(v)}</t></is></c>`;
    };
    out.push(`<row r="1">${header.map((t, i) => `<c r="${colName(i)}1" t="inlineStr" s="1"><is><t>${xmlEsc(t)}</t></is></c>`).join('')}</row>`);
    rows.forEach((row, ri) => out.push(`<row r="${ri + 2}">${row.map((v, ci) => cell(v, colName(ci) + (ri + 2))).join('')}</row>`));
    const last = colName(header.length - 1) + (rows.length + 1);
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
      '<sheetFormatPr defaultRowHeight="15"/>' +
      `<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>` +
      `<sheetData>${out.join('')}</sheetData>` +
      `<autoFilter ref="A1:${last}"/>` +
      '</worksheet>';
  }

  async function buildXlsx(reports, technicians) {
    const RH = ['Report ID', 'Status', 'Submitted At', 'Last Edited', 'Service Date', 'Technician ID', 'Technician Name', 'Country', 'Company / Distributor',
      'Piano Model', 'Serial Number', 'Color', 'Special Finish', 'Tuning', 'Regulation', 'Voicing', 'Repair', 'Services',
      'Location / Customer', 'Comments', 'Photo Count', 'Photo 1', 'Photo 2', 'Photo 3'];
    const RW = [38, 9, 17, 17, 12, 14, 22, 14, 24, 18, 15, 22, 18, 9, 11, 9, 9, 30, 28, 60, 11, 45, 45, 45];
    const rrows = reports.map(r => {
      const sv = r.services || [], urls = r.photoUrls || [];
      return [r.reportId, r.status || 'Active', dateTimeCell(r.submittedAt), dateTimeCell(r.editedAt), dateCell(r.serviceDate), r.techId, r.techName, r.country, r.company || '',
        r.model, r.serial, COLOR_LABELS[r.color] || r.color, r.specialFinish || '',
        sv.includes('Tuning'), sv.includes('Regulation'), sv.includes('Voicing'), sv.includes('Repair'), sv.join(', '),
        r.location || '', r.comments || '', (r.photoIds || []).length, urls[0] || '', urls[1] || '', urls[2] || ''];
    });
    const counts = new Map(); for (const r of reports) counts.set(r.techId, (counts.get(r.techId) || 0) + 1);
    const TH = ['Technician ID', 'Name', 'Country', 'Company / Distributor', 'Role', 'Active', 'Reports (in this export)'];
    const TW = [16, 26, 16, 26, 12, 9, 22];
    const trows = technicians.map(t => [t.techId, t.name, t.country, t.company, t.role, !!t.active, counts.get(t.techId) || 0]);

    const zip = new JSZip();
    zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>');
    zip.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>');
    zip.file('docProps/core.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>Piano Service Reports — raw data</dc:title><dc:creator>${xmlEsc(core.state.session.name || '')}</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().replace(/\.\d+Z$/, 'Z')}</dcterms:created></cp:coreProperties>`);
    const lastR = `$X$${rrows.length + 1}`, lastT = `$G$${trows.length + 1}`;
    zip.file('xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Reports" sheetId="1" r:id="rId1"/><sheet name="Technicians" sheetId="2" r:id="rId2"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">Reports!$A$1:${lastR}</definedName><definedName name="_xlnm._FilterDatabase" localSheetId="1" hidden="1">Technicians!$A$1:${lastT}</definedName></definedNames></workbook>`);
    zip.file('xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
    zip.file('xl/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="yyyy-mm-dd"/><numFmt numFmtId="165" formatCode="yyyy-mm-dd hh:mm"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF3B1F6B"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>');
    zip.file('xl/worksheets/sheet1.xml', sheetXml(RH, rrows, RW));
    zip.file('xl/worksheets/sheet2.xml', sheetXml(TH, trows, TW));
    return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', compression: 'DEFLATE' });
  }

  // ------------------------------------------------------------------
  // PDF report
  // ------------------------------------------------------------------
  function downloadPdf() {
    return busy(els.pdfBtn, 'Building PDF…', async () => {
      await loadScript('vendor/pdf-lib.min.js');
      const list = filtered();
      const bytes = await buildPdf(list, stats(list));
      saveBlob(new Blob([bytes], { type: 'application/pdf' }), `piano-service-report_${stamp()}.pdf`);
      core.toast('PDF downloaded.');
    });
  }

  async function buildPdf(list, st) {
    const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
    const doc = await PDFDocument.create();
    doc.setTitle('Piano Service Report');
    doc.setAuthor(core.state.session.name || '');
    doc.setCreator('Piano Service Reports');
    const F = await doc.embedFont(StandardFonts.Helvetica);
    const FB = await doc.embedFont(StandardFonts.HelveticaBold);
    const hex = s => rgb(parseInt(s.slice(1, 3), 16) / 255, parseInt(s.slice(3, 5), 16) / 255, parseInt(s.slice(5, 7), 16) / 255);
    const C = { accent: hex('#3b1f6b'), accent2: hex('#5a34a0'), soft: hex('#efe9f9'), ink: hex('#1c1a22'), muted: hex('#6b6876'), line: hex('#e4e1ea'), zebra: hex('#faf9fc'), white: rgb(1, 1, 1), bad: hex('#b3261e'), bar: hex('#7c5cc4') };
    const W = 841.89, H = 595.28, M = 34;
    const pages = [];
    const newPage = () => { const p = doc.addPage([W, H]); pages.push(p); return p; };
    const generated = new Date().toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

    // --- text measuring / wrapping (Helvetica), with an image fallback for non-Latin text ---
    const clean = t => String(t == null ? '' : t).replace(/\r\n?/g, '\n').replace(/\t/g, ' ');
    const encodable = (font, t) => { try { font.widthOfTextAtSize(t, 10); return true; } catch { return false; } };
    function wrap(font, text, size, maxW, maxLines) {
      const lines = [];
      for (const para of clean(text).split('\n')) {
        let line = '';
        for (const word of para.split(/ +/)) {
          let w = word;
          while (font.widthOfTextAtSize(w, size) > maxW && w.length > 1) { // break very long words
            let k = w.length - 1; while (k > 1 && font.widthOfTextAtSize(w.slice(0, k), size) > maxW) k--;
            if (line) { lines.push(line); line = ''; }
            lines.push(w.slice(0, k)); w = w.slice(k);
          }
          const cand = line ? line + ' ' + w : w;
          if (font.widthOfTextAtSize(cand, size) <= maxW) line = cand; else { if (line) lines.push(line); line = w; }
        }
        lines.push(line);
      }
      while (lines.length > 1 && lines[lines.length - 1] === '') lines.pop();
      if (maxLines && lines.length > maxLines) {
        const keep = lines.slice(0, maxLines);
        let last = keep[maxLines - 1];
        while (last && font.widthOfTextAtSize(last + '…', size) > maxW) last = last.slice(0, -1);
        keep[maxLines - 1] = last + '…';
        return keep;
      }
      return lines;
    }
    const imgCache = new Map();
    async function textImage(text, size, bold, maxW, color, maxLines) {
      const key = [text, size, bold, maxW, color, maxLines].join('|');
      if (imgCache.has(key)) return imgCache.get(key);
      const S = 4; // render at 4x for sharp print
      const c = document.createElement('canvas'); const ctx = c.getContext('2d');
      const font = `${bold ? '700' : '400'} ${size * S}px "Helvetica Neue", Helvetica, Arial, "Noto Sans", "Segoe UI", Tahoma, sans-serif`;
      ctx.font = font;
      const rtl = /[֐-ࣿ]/.test(text) && !/[A-Za-zЀ-ӿ]{4,}/.test(text);
      const lines = [];
      for (const para of clean(text).split('\n')) {
        let line = '';
        for (const word of para.split(/ +/)) {
          const cand = line ? line + ' ' + word : word;
          if (ctx.measureText(cand).width <= maxW * S || !line) line = cand; else { lines.push(line); line = word; }
        }
        lines.push(line);
      }
      let out = lines;
      if (maxLines && lines.length > maxLines) { out = lines.slice(0, maxLines); out[maxLines - 1] += '…'; }
      const lh = size * 1.25;
      c.width = Math.ceil(maxW * S); c.height = Math.ceil(out.length * lh * S + size * 0.3 * S);
      ctx.font = font; ctx.fillStyle = color; ctx.textBaseline = 'top';
      ctx.direction = rtl ? 'rtl' : 'ltr'; ctx.textAlign = rtl ? 'right' : 'left';
      out.forEach((l, i) => ctx.fillText(l, rtl ? c.width : 0, i * lh * S));
      const png = await doc.embedPng(c.toDataURL('image/png'));
      const res = { png, w: maxW, h: c.height / S, lines: out.length };
      imgCache.set(key, res);
      return res;
    }
    // Lay out a block of text: returns {height, draw(page, x, yTop)}
    async function block(text, { size = 8.5, bold = false, color = C.ink, colorCss = '#1c1a22', maxW, maxLines, lh } = {}) {
      text = clean(text);
      const font = bold ? FB : F;
      lh = lh || size * 1.25;
      if (!text) return { height: 0, draw() {} };
      if (encodable(font, text)) {
        const lines = wrap(font, text, size, maxW, maxLines);
        return { height: lines.length * lh, draw(p, x, yTop) { lines.forEach((l, i) => { if (l) p.drawText(l, { x, y: yTop - size - i * lh + size * 0.18, size, font, color }); }); } };
      }
      const img = await textImage(text, size, bold, maxW, colorCss, maxLines);
      return { height: img.h, draw(p, x, yTop) { p.drawImage(img.png, { x, y: yTop - img.h, width: img.w, height: img.h }); } };
    }
    const txt = (p, t, x, y, size, font, color) => { // single short line, safe fallback
      t = clean(t);
      if (!encodable(font, t)) t = t.replace(/[^\x20-\x7E -ÿ]/g, '?');
      p.drawText(t, { x, y, size, font, color });
    };
    const fit = (font, t, size, maxW) => { t = clean(t); if (font.widthOfTextAtSize(t, size) <= maxW) return t; while (t && font.widthOfTextAtSize(t + '…', size) > maxW) t = t.slice(0, -1); return t + '…'; };

    // ================= Page 1: summary =================
    const p1 = newPage();
    p1.drawRectangle({ x: 0, y: H - 92, width: W, height: 92, color: C.accent });
    txt(p1, 'Piano Service Report', M, H - 46, 24, FB, C.white);
    const sumBlock = await block(filterSummary(), { size: 10.5, color: hex('#d9cff0'), colorCss: '#d9cff0', maxW: W - M * 2 - 230, maxLines: 2 });
    sumBlock.draw(p1, M, H - 56);
    const r1 = `Generated ${generated}`, r2 = `by ${core.state.session.name || ''}`;
    txt(p1, r1, W - M - F.widthOfTextAtSize(r1, 9.5), H - 38, 9.5, F, hex('#d9cff0'));
    if (encodable(F, r2)) txt(p1, r2, W - M - F.widthOfTextAtSize(r2, 9.5), H - 52, 9.5, F, hex('#d9cff0'));

    // KPI tiles
    const tiles = [[st.total, 'Reports'], [st.pianos, 'Pianos serviced'], [st.techs, 'Technicians'], [st.countries, 'Countries'], [st.photos, 'Photos']];
    const gap = 12, tw = (W - M * 2 - gap * (tiles.length - 1)) / tiles.length, ty = H - 92 - 22 - 62;
    tiles.forEach(([n, label], i) => {
      const x = M + i * (tw + gap);
      p1.drawRectangle({ x, y: ty, width: tw, height: 62, color: C.soft });
      p1.drawRectangle({ x, y: ty, width: 4, height: 62, color: C.accent });
      txt(p1, String(n), x + 16, ty + 28, 24, FB, C.accent);
      txt(p1, label.toUpperCase(), x + 16, ty + 12, 8, FB, C.muted);
    });

    if (!list.length) {
      txt(p1, 'No reports match the selected filters.', M, ty - 50, 14, F, C.muted);
    } else {
      // Three panels
      const top = ty - 26, colGap = 22, cw = (W - M * 2 - colGap * 2) / 3;
      const panelTitle = (p, t, x, y) => { txt(p, t.toUpperCase(), x, y, 8.5, FB, C.accent); p.drawLine({ start: { x, y: y - 6 }, end: { x: x + cw, y: y - 6 }, thickness: 1, color: C.line }); return y - 22; };
      // Panel 1: services + monthly chart
      let y = panelTitle(p1, 'Services provided', M, top);
      const smax = Math.max(1, ...st.services.map(s => s[1]));
      for (const [name, n] of st.services) {
        txt(p1, name, M, y, 9.5, F, C.ink);
        const bx = M + 70, bw = cw - 70 - 58;
        p1.drawRectangle({ x: bx, y: y - 2, width: bw, height: 11, color: C.soft });
        if (n) p1.drawRectangle({ x: bx, y: y - 2, width: Math.max(2, bw * n / smax), height: 11, color: C.bar });
        const lab = `${n}  ${Math.round(n / st.total * 100)}%`;
        txt(p1, lab, M + cw - FB.widthOfTextAtSize(lab, 9), y, 9, FB, C.ink);
        y -= 20;
      }
      y -= 10;
      y = panelTitle(p1, 'Reports per month', M, y);
      const months = st.byMonth.slice(-12);
      const chartH = Math.min(110, y - 60), chartBottom = y - chartH;
      const mmax = Math.max(1, ...months.map(m => m[1]));
      const bwm = Math.min(28, (cw - 4) / Math.max(months.length, 1) - 6);
      months.forEach(([ym, n], i) => {
        const x = M + 2 + i * (bwm + 6);
        const bh = Math.max(1.5, (chartH - 26) * n / mmax);
        p1.drawRectangle({ x, y: chartBottom + 14, width: bwm, height: bh, color: C.bar });
        const ns = String(n); txt(p1, ns, x + bwm / 2 - FB.widthOfTextAtSize(ns, 7.5) / 2, chartBottom + 17 + bh, 7.5, FB, C.ink);
        const [yy, mm] = ym.split('-');
        const ml = new Date(+yy, +mm - 1, 1).toLocaleDateString('en-GB', { month: 'short' }) + (i === 0 || mm === '01' ? " '" + yy.slice(2) : '');
        txt(p1, ml, x + bwm / 2 - F.widthOfTextAtSize(ml, 6.5) / 2, chartBottom + 3, 6.5, F, C.muted);
      });

      // Generic ranked list panel
      async function rankPanel(title, rows, x, yTop, maxRows, sub) {
        let yy = panelTitle(p1, title, x, yTop);
        const shown = rows.slice(0, maxRows);
        for (const row of shown) {
          const [label, n, extra] = row;
          const nstr = String(n);
          const labW = cw - 40;
          const b = await block(sub && extra ? `${label}  ·  ${extra}` : label, { size: 9.5, maxW: labW, maxLines: 1 });
          b.draw(p1, x, yy + 9.5 * 0.82);
          txt(p1, nstr, x + cw - FB.widthOfTextAtSize(nstr, 9.5), yy, 9.5, FB, C.ink);
          p1.drawLine({ start: { x, y: yy - 5 }, end: { x: x + cw, y: yy - 5 }, thickness: 0.5, color: C.line });
          yy -= 18;
        }
        if (rows.length > maxRows) { txt(p1, `+ ${rows.length - maxRows} more`, x, yy, 8.5, F, C.muted); yy -= 16; }
        return yy - 12;
      }
      let y2 = await rankPanel('Reports by country', st.byCountry, M + cw + colGap, top, 7);
      await rankPanel('Most serviced models', st.byModel, M + cw + colGap, y2, 7);
      await rankPanel('Reports by technician', st.byTech, M + (cw + colGap) * 2, top, 16, true);
    }

    // ================= Pages 2+: all reports table =================
    if (list.length) {
      const showStatus = list.some(r => r.status === 'Deleted');
      const cols = [
        { key: 'date', title: 'Date', w: 68 },
        { key: 'tech', title: 'Technician', w: 108 },
        { key: 'model', title: 'Model', w: 80 },
        { key: 'serial', title: 'Serial no.', w: 70 },
        { key: 'finish', title: 'Finish', w: 78 },
        { key: 'services', title: 'Services', w: 86 },
        { key: 'loc', title: 'Location / customer', w: 94 },
        { key: 'comments', title: 'Comments', w: 0 },
        { key: 'photos', title: 'Photos', w: 44 },
      ];
      const fixed = cols.reduce((s, c) => s + c.w, 0);
      cols.find(c => c.key === 'comments').w = W - M * 2 - fixed;
      const PAD = 5, HEAD_H = 20, TOP = H - M - 26, BOTTOM = M + 22;
      let page, y;
      const drawHead = () => {
        page.drawRectangle({ x: M, y: y - HEAD_H, width: W - M * 2, height: HEAD_H, color: C.accent });
        let x = M;
        for (const c of cols) { txt(page, c.title.toUpperCase(), x + PAD, y - 13.5, 7.5, FB, C.white); x += c.w; }
        y -= HEAD_H;
      };
      const startPage = (first) => {
        page = newPage(); y = TOP;
        txt(page, first ? `All reports (${list.length})` : `All reports (continued)`, M, y + 6, 13, FB, C.accent);
        y -= 10;
        drawHead();
      };
      startPage(true);
      let zebra = false;
      for (const r of list) {
        const cellW = c => c.w - PAD * 2;
        const cells = {};
        const dateParts = [await block(core.fmtDate(r.serviceDate), { size: 8.5, maxW: cellW(cols[0]) })];
        if (showStatus && r.status === 'Deleted') dateParts.push(await block('DELETED', { size: 7, bold: true, color: C.bad, colorCss: '#b3261e', maxW: cellW(cols[0]) }));
        cells.date = dateParts;
        cells.tech = [await block(r.techName || r.techId, { size: 8.5, bold: true, maxW: cellW(cols[1]), maxLines: 2 }),
          await block([r.country, r.company].filter(Boolean).join(' · '), { size: 7.2, color: C.muted, colorCss: '#6b6876', maxW: cellW(cols[1]), maxLines: 2 })];
        cells.model = [await block(r.model, { size: 8.5, bold: true, maxW: cellW(cols[2]), maxLines: 3 })];
        cells.serial = [await block(r.serial, { size: 8.5, maxW: cellW(cols[3]), maxLines: 2 })];
        cells.finish = [await block(colorText(r), { size: 8.5, maxW: cellW(cols[4]), maxLines: 3 })];
        cells.services = [await block((r.services || []).join(', '), { size: 8.5, maxW: cellW(cols[5]), maxLines: 3 })];
        cells.loc = [await block(r.location || '', { size: 8.5, maxW: cellW(cols[6]), maxLines: 4 })];
        cells.comments = [await block(r.comments || '', { size: 8, maxW: cellW(cols[7]), maxLines: 14, colorCss: '#1c1a22' })];
        cells.photos = [await block(String((r.photoIds || []).length || '—'), { size: 8.5, maxW: cellW(cols[8]) })];
        const cellH = k => cells[k].reduce((s, b) => s + b.height, 0) + (cells[k].length - 1) * 2;
        const rowH = Math.max(18, ...cols.map(c => cellH(c.key))) + PAD * 2;
        if (y - rowH < BOTTOM) { startPage(false); zebra = false; }
        if (zebra) page.drawRectangle({ x: M, y: y - rowH, width: W - M * 2, height: rowH, color: C.zebra });
        page.drawLine({ start: { x: M, y: y - rowH }, end: { x: W - M, y: y - rowH }, thickness: 0.5, color: C.line });
        let x = M;
        for (const c of cols) {
          let yy = y - PAD;
          for (const b of cells[c.key]) { b.draw(page, x + PAD, yy); yy -= b.height + 2; }
          x += c.w;
        }
        y -= rowH; zebra = !zebra;
      }
    }

    // Footers
    pages.forEach((p, i) => {
      const left = `Piano Service Reports · ${generated}`;
      const right = `Page ${i + 1} of ${pages.length}`;
      txt(p, left, M, 16, 7.5, F, C.muted);
      txt(p, right, W - M - F.widthOfTextAtSize(right, 7.5), 16, 7.5, F, C.muted);
    });
    return doc.save();
  }

  window.PSRAdmin = {
    init(c) { core = c; },
    render() { render(); },
    // for automated tests
    _buildXlsx: (r, t) => buildXlsx(r, t), _buildPdf: (l) => buildPdf(l, stats(l)), _A: A, _filtered: filtered,
  };
})();
