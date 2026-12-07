/* Piano Service Reports — "My summary" downloads for technicians.
 * Loaded only when a technician taps Download. Builds the files on the phone;
 * nothing extra is sent to the server. Uses the same vendor libraries as the admin page.
 */
(() => {
  'use strict';

  const libs = {};
  function loadScript(src) {
    if (!libs[src]) libs[src] = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = () => { delete libs[src]; rej(new Error('Could not reach the server')); };
      document.head.append(s);
    });
    return libs[src];
  }
  function saveBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  const pad = n => String(n).padStart(2, '0');
  function stamp() { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
  const safeName = s => String(s || '').replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || 'technician';
  function fileName(ctx, ext) {
    const s = ctx.core.state.session || {};
    return `my-service-summary_${safeName(s.techId)}_${stamp()}.${ext}`;
  }

  function counts(list, keyFn) {
    const m = new Map();
    for (const r of list) for (const k of [].concat(keyFn(r))) if (k) m.set(k, (m.get(k) || 0) + 1);
    return [...m.entries()];
  }
  const SERVICES = ['Tuning', 'Regulation', 'Voicing', 'Repair'];
  const photoCount = r => (r.photoCount != null ? r.photoCount : (r.photoIds || []).length);
  const partsLine = (r, sep) => (r.parts || []).map(p => `${p.pn} × ${p.qty}${p.desc ? ' (' + p.desc + ')' : ''}`).join(sep);

  // ==================================================================
  // PDF
  // ==================================================================
  async function pdf(ctx) {
    await loadScript('vendor/pdf-lib.min.js');
    const bytes = await buildPdf(ctx);
    saveBlob(new Blob([bytes], { type: 'application/pdf' }), fileName(ctx, 'pdf'));
  }

  async function buildPdf(ctx) {
    const { core, T, I18N, list, stats: st, filterText, monthLabel, svcLabel, locLabel } = ctx;
    const RTL = I18N.rtl;
    const sess = core.state.session || {};
    const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
    const doc = await PDFDocument.create();
    doc.setTitle(T('s.pdfTitle'));
    doc.setAuthor(sess.name || '');
    doc.setCreator('Piano Service Reports');
    const F = await doc.embedFont(StandardFonts.Helvetica);
    const FB = await doc.embedFont(StandardFonts.HelveticaBold);
    const hex = s => rgb(parseInt(s.slice(1, 3), 16) / 255, parseInt(s.slice(3, 5), 16) / 255, parseInt(s.slice(5, 7), 16) / 255);
    const CSS = { accent: '#3b1f6b', ink: '#1c1a22', muted: '#6b6876', white: '#ffffff', light: '#d9cff0', bad: '#b3261e' };
    const C = { accent: hex('#3b1f6b'), soft: hex('#efe9f9'), ink: hex('#1c1a22'), muted: hex('#6b6876'), line: hex('#e4e1ea'), zebra: hex('#faf9fc'), white: rgb(1, 1, 1), bar: hex('#7c5cc4'), light: hex('#d9cff0'), bad: hex('#b3261e') };
    const W = 841.89, H = 595.28, M = 34;
    const pages = [];
    const newPage = () => { const p = doc.addPage([W, H]); pages.push(p); return p; };
    const generated = new Date().toLocaleString(I18N.locale, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

    // ---- text: Helvetica for Latin text, a sharp canvas image for anything else (Cyrillic, Arabic, Devanagari…) ----
    const clean = t => String(t == null ? '' : t).replace(/\r\n?/g, '\n').replace(/\t/g, ' ');
    const encodable = (font, t) => { try { font.widthOfTextAtSize(t, 10); return true; } catch { return false; } };
    function wrap(font, text, size, maxW, maxLines) {
      const lines = [];
      for (const para of clean(text).split('\n')) {
        let line = '';
        for (const word of para.split(/ +/)) {
          let w = word;
          while (font.widthOfTextAtSize(w, size) > maxW && w.length > 1) {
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
    // Same fonts the app screens use, so the PDF looks like what the technician reads on the phone
    const FAMILY = (getComputedStyle(document.body).fontFamily || '') + ', "Noto Sans", "Noto Sans Devanagari", "Noto Sans Arabic", sans-serif';
    const imgCache = new Map();
    async function textImage(text, size, bold, maxW, color, maxLines, alignRight) {
      const key = [text, size, bold, maxW, color, maxLines, alignRight].join('|');
      if (imgCache.has(key)) return imgCache.get(key);
      const S = 3;
      const c = document.createElement('canvas'); const g = c.getContext('2d');
      const font = `${bold ? '700' : '400'} ${size * S}px ${FAMILY}`;
      g.font = font;
      const lines = [];
      for (const para of clean(text).split('\n')) {
        let line = '';
        for (const word of para.split(/ +/)) {
          const cand = line ? line + ' ' + word : word;
          if (g.measureText(cand).width <= maxW * S || !line) line = cand; else { lines.push(line); line = word; }
        }
        lines.push(line);
      }
      let out = lines;
      if (maxLines && lines.length > maxLines) { out = lines.slice(0, maxLines); out[maxLines - 1] += '…'; }
      const lh = size * 1.3;
      const top = size * 0.45; // headroom: Hindi reph and Arabic marks sit above the line box
      c.width = Math.max(1, Math.ceil(maxW * S)); c.height = Math.max(1, Math.ceil((top + out.length * lh + size * 0.35) * S));
      const rtlText = /[֐-ࣿ]/.test(text);
      g.font = font; g.fillStyle = color; g.textBaseline = 'top';
      g.direction = rtlText ? 'rtl' : 'ltr';
      const right = alignRight || (rtlText && RTL);
      g.textAlign = right ? 'right' : 'left';
      // 'right' with direction rtl/ltr both anchor at the x we pass
      out.forEach((l, i) => g.fillText(l, right ? c.width : 0, (top + i * lh) * S));
      const png = await doc.embedPng(c.toDataURL('image/png'));
      const res = { png, w: maxW, h: c.height / S - top, top };
      imgCache.set(key, res);
      return res;
    }
    // A laid-out block of text: {height, draw(page, xLeft, yTop)}; right-aligned in Arabic
    async function block(text, { size = 8.5, bold = false, color = 'ink', maxW, maxLines, align } = {}) {
      text = clean(text);
      const font = bold ? FB : F;
      const lh = size * 1.25;
      const right = align === 'right' || (align !== 'left' && RTL);
      if (!text) return { height: 0, draw() {} };
      if (encodable(font, text)) {
        const lines = wrap(font, text, size, maxW, maxLines);
        return { height: lines.length * lh, draw(p, x, yTop) {
          lines.forEach((l, i) => { if (!l) return; const dx = right ? maxW - font.widthOfTextAtSize(l, size) : 0; p.drawText(l, { x: x + dx, y: yTop - size - i * lh + size * 0.18, size, font, color: C[color] }); });
        } };
      }
      const img = await textImage(text, size, bold, maxW, CSS[color], maxLines, right);
      return { height: img.h, draw(p, x, yTop) { p.drawImage(img.png, { x, y: yTop - img.h, width: img.w, height: img.h + img.top }); } };
    }
    const put = async (p, text, x, yTop, opts) => { const b = await block(text, opts); b.draw(p, x, yTop); return b.height; };

    // ================= Page 1: overview =================
    const p1 = newPage();
    p1.drawRectangle({ x: 0, y: H - 96, width: W, height: 96, color: C.accent });
    const headW = W - M * 2 - 240;
    const hx = RTL ? W - M - headW : M, sx = RTL ? M : W - M - 220;
    await put(p1, T('s.pdfTitle'), hx, H - 22, { size: 22, bold: true, color: 'white', maxW: headW, maxLines: 1 });
    await put(p1, `${sess.name || ''} (${sess.techId || ''})${[sess.company, sess.country].filter(Boolean).length ? ' · ' + [sess.company, sess.country].filter(Boolean).join(' · ') : ''}`, hx, H - 52, { size: 10.5, color: 'light', maxW: headW, maxLines: 1 });
    await put(p1, filterText, hx, H - 68, { size: 10.5, bold: true, color: 'white', maxW: headW, maxLines: 1 });
    await put(p1, T('s.generated', { when: generated }), sx, H - 26, { size: 9, color: 'light', maxW: 220, align: RTL ? 'left' : 'right', maxLines: 2 });

    const tiles = [[st.total, T('s.reports')], [st.pianos, T('s.pianos')], [st.rerepairs, T('s.rerepairs')], [st.parts, T('s.partsUsed')], [st.photos, T('s.photos')]];
    if (RTL) tiles.reverse();
    const gap = 12, tw = (W - M * 2 - gap * (tiles.length - 1)) / tiles.length, ty = H - 96 - 20 - 62;
    for (const [i, [n, label]] of tiles.entries()) {
      const x = M + i * (tw + gap);
      p1.drawRectangle({ x, y: ty, width: tw, height: 62, color: C.soft });
      p1.drawRectangle({ x: RTL ? x + tw - 4 : x, y: ty, width: 4, height: 62, color: C.accent });
      await put(p1, String(n), x + 14, ty + 54, { size: 22, bold: true, color: 'accent', maxW: tw - 28 });
      await put(p1, label, x + 14, ty + 22, { size: 8.5, bold: true, color: 'muted', maxW: tw - 28, maxLines: 1 });
    }

    // three panels: services · months · models
    const top = ty - 24, colGap = 24, cw = (W - M * 2 - colGap * 2) / 3;
    const colX = i => (RTL ? M + (2 - i) * (cw + colGap) : M + i * (cw + colGap));
    async function panelTitle(p, t, x, y) {
      await put(p, t, x, y + 9, { size: 9, bold: true, color: 'accent', maxW: cw, maxLines: 1 });
      p.drawLine({ start: { x, y: y - 6 }, end: { x: x + cw, y: y - 6 }, thickness: 1, color: C.line });
      return y - 24;
    }
    function bar(p, x, y, w, n, max) {
      p.drawRectangle({ x, y: y - 2, width: w, height: 11, color: C.soft });
      if (n) { const bw = Math.max(2, w * n / max); p.drawRectangle({ x: RTL ? x + w - bw : x, y: y - 2, width: bw, height: 11, color: C.bar }); }
    }
    // Panel 1: services
    {
      const x = colX(0);
      let y = await panelTitle(p1, T('s.byService'), x, top);
      const sv = SERVICES.map(s => [s, list.filter(r => (r.services || []).includes(s)).length]);
      const max = Math.max(1, ...sv.map(s => s[1]));
      const labW = 82, numW = 54, bw = cw - labW - numW - 8;
      for (const [name, n] of sv) {
        const lab = `${n}  ${st.total ? Math.round(n / st.total * 100) : 0}%`;
        await put(p1, svcLabel(name), RTL ? x + cw - labW : x, y + 9, { size: 9.5, maxW: labW, maxLines: 1 });
        bar(p1, RTL ? x + numW + 4 : x + labW, y, bw, n, max);
        await put(p1, lab, RTL ? x : x + cw - numW, y + 9, { size: 9, bold: true, maxW: numW, align: RTL ? 'left' : 'right' });
        y -= 22;
      }
      // re-repairs + parts headline under the bars
      y -= 8;
      const extra = [[T('s.rerepairs'), st.rerepairs], [T('s.partsUsed'), st.parts], [T('s.photos'), st.photos]];
      for (const [label, n] of extra) {
        await put(p1, label, RTL ? x + 40 : x, y + 9, { size: 9, color: 'muted', maxW: cw - 40, maxLines: 1 });
        await put(p1, String(n), RTL ? x : x + cw - 40, y + 9, { size: 9, bold: true, maxW: 40, align: RTL ? 'left' : 'right' });
        p1.drawLine({ start: { x, y: y - 5 }, end: { x: x + cw, y: y - 5 }, thickness: 0.5, color: C.line });
        y -= 18;
      }
    }
    // Panel 2: reports per month (last 12 months that have reports)
    {
      const x = colX(1);
      const y = await panelTitle(p1, T('s.byMonth'), x, top);
      const months = counts(list, r => String(r.serviceDate || '').slice(0, 7)).filter(([m]) => /^\d{4}-\d{2}$/.test(m)).sort((a, b) => a[0].localeCompare(b[0])).slice(-12);
      if (RTL) months.reverse();
      const chartH = Math.min(200, y - M - 40), base = y - chartH;
      const mmax = Math.max(1, ...months.map(m => m[1]));
      const slot = cw / Math.max(months.length, 1), bwm = Math.min(30, slot - 6);
      for (const [i, [ym, n]] of months.entries()) {
        const bx = x + i * slot + (slot - bwm) / 2;
        const bh = Math.max(1.5, (chartH - 34) * n / mmax);
        p1.drawRectangle({ x: bx, y: base + 18, width: bwm, height: bh, color: C.bar });
        const ns = String(n);
        p1.drawText(ns, { x: bx + bwm / 2 - FB.widthOfTextAtSize(ns, 8) / 2, y: base + 21 + bh, size: 8, font: FB, color: C.ink });
        const [yy, mm] = ym.split('-');
        const ml = new Date(+yy, +mm - 1, 1).toLocaleDateString(I18N.locale, { month: 'short' }) + (i === 0 || mm === '01' ? ` ${yy.slice(2)}` : '');
        await put(p1, ml, x + i * slot, base + 13, { size: 6.5, color: 'muted', maxW: slot, maxLines: 1, align: 'left' });
      }
    }
    // Panel 3: models
    {
      const x = colX(2);
      let y = await panelTitle(p1, T('s.byModel'), x, top);
      const rows = counts(list, r => r.model).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      const maxRows = 13;
      for (const [label, n] of rows.slice(0, maxRows)) {
        await put(p1, label, RTL ? x + 40 : x, y + 9, { size: 9.5, maxW: cw - 40, maxLines: 1 });
        await put(p1, String(n), RTL ? x : x + cw - 40, y + 9, { size: 9.5, bold: true, maxW: 40, align: RTL ? 'left' : 'right' });
        p1.drawLine({ start: { x, y: y - 5 }, end: { x: x + cw, y: y - 5 }, thickness: 0.5, color: C.line });
        y -= 18;
      }
      if (rows.length > maxRows) await put(p1, `+ ${rows.length - maxRows}`, x, y + 9, { size: 8.5, color: 'muted', maxW: cw });
    }

    // ================= Pages 2+: every report =================
    const showStatus = list.some(r => r.pending === 'create');
    const cols = [
      { key: 'date', title: T('f.date'), w: 66 },
      { key: 'model', title: T('f.model'), w: 78 },
      { key: 'serial', title: T('f.serial'), w: 70 },
      { key: 'finish', title: T('f.colorFinish'), w: 78 },
      { key: 'services', title: T('f.services'), w: 92 },
      { key: 'loc', title: T('f.location'), w: 84 },
      { key: 're', title: T('f.rerepair'), w: 54 },
      { key: 'comments', title: T('f.comments'), w: 0 },
      { key: 'photos', title: T('s.photos'), w: 42 },
    ];
    cols.find(c => c.key === 'comments').w = W - M * 2 - cols.reduce((s, c) => s + c.w, 0);
    const order = RTL ? [...cols].reverse() : cols;
    const xOf = new Map(); { let x = M; for (const c of order) { xOf.set(c.key, x); x += c.w; } }
    const PAD = 5, TOP = H - M - 26, BOTTOM = M + 22;
    const heads = await Promise.all(cols.map(c => block(c.title, { size: 7.5, bold: true, color: 'white', maxW: c.w - PAD * 2, maxLines: 2 })));
    const HEAD_H = Math.max(20, ...heads.map(b => b.height + 9));
    let page, y;
    const drawHead = () => {
      page.drawRectangle({ x: M, y: y - HEAD_H, width: W - M * 2, height: HEAD_H, color: C.accent });
      cols.forEach((c, i) => heads[i].draw(page, xOf.get(c.key) + PAD, y - 5));
      y -= HEAD_H;
    };
    const startPage = async (first) => {
      page = newPage(); y = TOP;
      await put(page, first ? T('s.table', { n: list.length }) : T('s.continued'), M, y + 20, { size: 13, bold: true, color: 'accent', maxW: W - M * 2, maxLines: 1 });
      y -= 10;
      drawHead();
    };
    await startPage(true);
    let zebra = false;
    for (const r of list) {
      const cw2 = k => cols.find(c => c.key === k).w - PAD * 2;
      const cells = {
        date: [await block(core.fmtDate(r.serviceDate), { size: 8.5, maxW: cw2('date') })],
        model: [await block(r.model, { size: 8.5, bold: true, maxW: cw2('model'), maxLines: 3 })],
        serial: [await block(r.serial, { size: 8.5, maxW: cw2('serial'), maxLines: 2 })],
        finish: [await block(core.colorText(r), { size: 8.5, maxW: cw2('finish'), maxLines: 3 })],
        services: [await block((r.services || []).map(svcLabel).join(', '), { size: 8.5, maxW: cw2('services'), maxLines: 4 })],
        loc: [await block(r.serviceLocation ? locLabel(r.serviceLocation) : '—', { size: 8.5, maxW: cw2('loc'), maxLines: 3 })],
        re: [await block(r.reRepair ? T('yes') : T('no'), { size: 8.5, bold: !!r.reRepair, maxW: cw2('re') })],
        comments: [await block(r.comments || '', { size: 8, maxW: cw2('comments'), maxLines: 14 })],
        photos: [await block(String(photoCount(r) || '—'), { size: 8.5, maxW: cw2('photos') })],
      };
      if (showStatus && r.pending === 'create') cells.date.push(await block(T('item.notSent'), { size: 7, bold: true, color: 'bad', maxW: cw2('date'), maxLines: 2 }));
      if ((r.parts || []).length) cells.comments.push(await block(T('f.parts') + ': ' + partsLine(r, ', '), { size: 7.5, bold: true, color: 'accent', maxW: cw2('comments'), maxLines: 4 }));
      const cellH = k => cells[k].reduce((s, b) => s + b.height, 0) + (cells[k].length - 1) * 2;
      const rowH = Math.max(18, ...cols.map(c => cellH(c.key))) + PAD * 2;
      if (y - rowH < BOTTOM) { await startPage(false); zebra = false; }
      if (zebra) page.drawRectangle({ x: M, y: y - rowH, width: W - M * 2, height: rowH, color: C.zebra });
      page.drawLine({ start: { x: M, y: y - rowH }, end: { x: W - M, y: y - rowH }, thickness: 0.5, color: C.line });
      for (const c of cols) {
        let yy = y - PAD;
        for (const b of cells[c.key]) { b.draw(page, xOf.get(c.key) + PAD, yy); yy -= b.height + 2; }
      }
      y -= rowH; zebra = !zebra;
    }

    // footers
    for (const [i, p] of pages.entries()) {
      const left = `Piano Service Reports · ${sess.techId || ''}`;
      p.drawText(left, { x: RTL ? W - M - F.widthOfTextAtSize(left, 7.5) : M, y: 16, size: 7.5, font: F, color: C.muted });
      await put(p, T('s.page', { n: i + 1, m: pages.length }), RTL ? M : W - M - 140, 24, { size: 7.5, color: 'muted', maxW: 140, align: RTL ? 'left' : 'right', maxLines: 1 });
    }
    return doc.save();
  }

  // ==================================================================
  // Excel
  // ==================================================================
  async function xlsx(ctx) {
    await loadScript('vendor/jszip.min.js');
    const blob = await buildXlsx(ctx);
    saveBlob(blob, fileName(ctx, 'xlsx'));
  }

  const XML_BAD = /[^\x09\x0A\x0D\x20-퟿-�\u{10000}-\u{10FFFF}]/gu;
  const xmlEsc = v => String(v).replace(XML_BAD, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const colName = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  function excelSerial(y, mo, d, hh = 0, mi = 0) { return (Date.UTC(y, mo - 1, d, hh, mi) - Date.UTC(1899, 11, 30)) / 86400000; }
  function dateCell(s) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? { date: excelSerial(+m[1], +m[2], +m[3]) } : (s || ''); }
  function dateTimeCell(iso) { if (!iso) return ''; const d = new Date(iso); return isNaN(d) ? iso : { datetime: excelSerial(d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes()) }; }
  const sheetName = s => String(s).replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 31) || 'Sheet';

  function sheetXml(header, rows, widths, { rtl, bold = new Set(), filter = true } = {}) {
    const out = [];
    const cell = (v, ref, b) => {
      if (v === '' || v == null) return '';
      if (typeof v === 'number' && isFinite(v)) return `<c r="${ref}"${b ? ' s="4"' : ''}><v>${v}</v></c>`;
      if (v && typeof v === 'object' && 'date' in v) return `<c r="${ref}" s="2"><v>${v.date}</v></c>`;
      if (v && typeof v === 'object' && 'datetime' in v) return `<c r="${ref}" s="3"><v>${v.datetime}</v></c>`;
      return `<c r="${ref}" t="inlineStr"${b ? ' s="4"' : ' s="5"'}><is><t xml:space="preserve">${xmlEsc(v)}</t></is></c>`;
    };
    out.push(`<row r="1">${header.map((t, i) => `<c r="${colName(i)}1" t="inlineStr" s="1"><is><t>${xmlEsc(t)}</t></is></c>`).join('')}</row>`);
    rows.forEach((row, ri) => out.push(`<row r="${ri + 2}">${row.map((v, ci) => cell(v, colName(ci) + (ri + 2), bold.has(ri))).join('')}</row>`));
    const last = colName(header.length - 1) + (rows.length + 1);
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      `<sheetViews><sheetView workbookViewId="0"${rtl ? ' rightToLeft="1"' : ''}><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>` +
      '<sheetFormatPr defaultRowHeight="15"/>' +
      `<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>` +
      `<sheetData>${out.join('')}</sheetData>` +
      (filter ? `<autoFilter ref="A1:${last}"/>` : '') +
      '</worksheet>';
  }

  async function buildXlsx(ctx) {
    const { core, T, I18N, list, stats: st, filterText, monthLabel, svcLabel, locLabel } = ctx;
    const sess = core.state.session || {};
    const rtl = I18N.rtl;
    const showStatus = list.some(r => r.pending === 'create');

    // Sheet 1: reports
    const RH = [T('f.date'), T('f.model'), T('f.serial'), T('f.colorFinish'), T('f.location'), T('f.services'),
      ...SERVICES.map(svcLabel), T('f.rerepair'), T('f.comments'), T('f.parts'), T('s.photos'), T('d.submitted')];
    const RW = [13, 16, 15, 24, 26, 30, 11, 11, 11, 11, 12, 60, 45, 9, 17];
    if (showStatus) { RH.push(T('s.status')); RW.push(16); }
    const rrows = list.map(r => {
      const sv = r.services || [];
      const row = [dateCell(r.serviceDate), r.model, r.serial, core.colorText(r), r.serviceLocation ? locLabel(r.serviceLocation) : '',
        sv.map(svcLabel).join(', '), ...SERVICES.map(s => (sv.includes(s) ? T('yes') : '')), r.reRepair ? T('yes') : T('no'),
        r.comments || '', partsLine(r, '; '), photoCount(r), r.submittedAt ? dateTimeCell(r.submittedAt) : T('d.notSentYet')];
      if (showStatus) row.push(r.pending === 'create' ? T('item.notSent') : T('s.sent'));
      return row;
    });

    // Sheet 2: summary (section · item · count)
    const SH = [T('s.section'), T('s.item'), T('s.count')];
    const srows = [], bold = new Set();
    const section = (title, rows) => { bold.add(srows.length); srows.push([title, '', '']); rows.forEach(([k, n]) => srows.push(['', k, n])); srows.push(['', '', '']); };
    srows.push([T('f.tech'), `${sess.name || ''} (${sess.techId || ''})`, '']);
    srows.push([T('s.title'), filterText, '']);
    srows.push([T('s.generated', { when: '' }).trim(), new Date().toLocaleString(I18N.locale), '']);
    srows.push(['', '', '']);
    section(T('s.reports'), [[T('s.reports'), st.total], [T('s.pianos'), st.pianos], [T('s.rerepairs'), st.rerepairs], [T('s.partsUsed'), st.parts], [T('s.photos'), st.photos]]);
    section(T('s.byService'), SERVICES.map(s => [svcLabel(s), list.filter(r => (r.services || []).includes(s)).length]));
    section(T('s.byModel'), counts(list, r => r.model).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])));
    section(T('s.byMonth'), counts(list, r => String(r.serviceDate || '').slice(0, 7)).filter(([m]) => /^\d{4}-\d{2}$/.test(m)).sort((a, b) => b[0].localeCompare(a[0])).map(([m, n]) => [monthLabel(m), n]));
    const partTotals = new Map();
    for (const r of list) for (const p of r.parts || []) { const k = p.pn + (p.desc ? ' — ' + p.desc : ''); partTotals.set(k, (partTotals.get(k) || 0) + (+p.qty || 1)); }
    if (partTotals.size) section(T('s.partsUsed'), [...partTotals.entries()].sort((a, b) => b[1] - a[1]));
    while (srows.length && srows[srows.length - 1].every(v => v === '')) srows.pop();

    const n1 = sheetName(T('s.sheetSummary')), n2 = sheetName(T('s.sheetReports'));
    const zip = new JSZip();
    zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>');
    zip.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>');
    zip.file('docProps/core.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${xmlEsc(T('s.pdfTitle'))}</dc:title><dc:creator>${xmlEsc(sess.name || '')}</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().replace(/\.\d+Z$/, 'Z')}</dcterms:created></cp:coreProperties>`);
    const q = n => `'${n.replace(/'/g, "''")}'`;
    zip.file('xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${xmlEsc(n1)}" sheetId="1" r:id="rId1"/><sheet name="${xmlEsc(n2)}" sheetId="2" r:id="rId2"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="1" hidden="1">${xmlEsc(q(n2))}!$A$1:$${colName(RH.length - 1)}$${rrows.length + 1}</definedName></definedNames></workbook>`);
    zip.file('xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
    zip.file('xl/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="yyyy-mm-dd"/><numFmt numFmtId="165" formatCode="yyyy-mm-dd hh:mm"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FF3B1F6B"/><name val="Calibri"/><family val="2"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF3B1F6B"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"><alignment wrapText="1" vertical="center"/></xf><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"><alignment vertical="top"/></xf><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"><alignment vertical="top"/></xf><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>');
    zip.file('xl/worksheets/sheet1.xml', sheetXml(SH, srows, [26, 46, 10], { rtl, bold, filter: false }));
    zip.file('xl/worksheets/sheet2.xml', sheetXml(RH, rrows, RW, { rtl }));
    return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', compression: 'DEFLATE' });
  }

  window.PSRSummary = { pdf, xlsx, _buildPdf: buildPdf, _buildXlsx: buildXlsx };
})();
