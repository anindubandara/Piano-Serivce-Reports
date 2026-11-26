/**
 * Piano Service Reports: Google Apps Script backend
 * ---------------------------------------------------------------
 * Paste this whole file into Extensions → Apps Script of your Google Sheet.
 * Then run setup() once and deploy as a Web app (see README).
 *
 * Sheets it uses:
 *   Technicians: one row per technician or admin. You manage logins here.
 *   Reports:     one row per report. The app writes here.
 * Photos are saved to a Google Drive folder (created by setup()).
 */

// ===================== SETTINGS =====================
const SETTINGS = {
  ADMIN_EMAIL: 'anindu.bandara@music.yamaha.com', // who gets an email for each new report
  EMAIL_ON_NEW_REPORT: true,
  EMAIL_ON_EDIT: false,          // set to true to also get an email when a report is edited
  ATTACH_PHOTOS_TO_EMAIL: true,
  PHOTO_FOLDER_NAME: 'Piano Service Report Photos',
  MAX_PHOTOS: 3,
  MAX_FAILED_LOGINS: 8,          // wrong PINs allowed before a 15-minute lockout
};
// ====================================================

const TECH_SHEET = 'Technicians';
const REPORT_SHEET = 'Reports';
const TECH_HEADERS = ['Technician ID', 'PIN', 'Name', 'Country', 'Company / Distributor', 'Active', 'Role', 'Notes'];
const ROLE_COL = 6; // column G: "Technician" or "Admin"
const REPORT_HEADERS = [
  'Report ID', 'Submitted At', 'Last Edited', 'Technician ID', 'Technician Name', 'Country', 'Company / Distributor',
  'Piano Model', 'Serial Number', 'Color', 'Special Finish', 'Service Date', 'Services',
  'Tuning', 'Regulation', 'Voicing', 'Repair', 'Location / Customer', 'Comments',
  'Photo 1', 'Photo 2', 'Photo 3', 'Photo File IDs', 'Status',
];
const COLOR_LABELS = { PE: 'Polished Ebony (PE)', PW: 'Polished White (PW)', OTHER: 'Other Special Finish' };
const SERVICES = ['Tuning', 'Regulation', 'Voicing', 'Repair'];
const COL = {}; REPORT_HEADERS.forEach((h, i) => { COL[h] = i; });

// ---------------------------------------------------------------
// One-time setup: creates the sheets, formats and photo folder
// ---------------------------------------------------------------
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  let tech = ss.getSheetByName(TECH_SHEET);
  let adminMsg = '';
  if (!tech) tech = ss.insertSheet(TECH_SHEET);
  if (tech.getLastRow() === 0) {
    tech.getRange(1, 1, 1, TECH_HEADERS.length).setValues([TECH_HEADERS]);
    tech.getRange('A:B').setNumberFormat('@'); // keep IDs/PINs as text (leading zeros)
    const adminPass = randomPassword_();
    tech.getRange(2, 1, 2, TECH_HEADERS.length).setValues([
      ['ADMIN01', adminPass, 'Anindu Bandara', 'UAE', 'Yamaha Music Gulf', true, 'Admin', 'Admin login — change the password to your own'],
      ['TECH001', '4821', 'Sample Technician', 'UAE', 'Yamaha Music Gulf', true, 'Technician', 'Example row — change or delete'],
    ]);
    adminMsg = '\n\nYour admin login:\n  ID: ADMIN01\n  Password: ' + adminPass + '\n(You can change it on the Technicians tab.)';
  } else if (String(tech.getRange(1, ROLE_COL + 1).getValue()) !== 'Role') {
    // Sheet made by an older version: add the Role column
    tech.insertColumnBefore(ROLE_COL + 1);
    tech.getRange(1, ROLE_COL + 1).setValue('Role');
  }
  tech.getRange('F2:F1000').insertCheckboxes();
  tech.getRange('G2:G1000').setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(['Technician', 'Admin'], true).setAllowInvalid(false).build());
  styleHeader(tech, TECH_HEADERS.length);
  tech.setColumnWidths(1, TECH_HEADERS.length, 150);

  let rep = ss.getSheetByName(REPORT_SHEET);
  if (!rep) rep = ss.insertSheet(REPORT_SHEET);
  if (rep.getLastRow() === 0) rep.getRange(1, 1, 1, REPORT_HEADERS.length).setValues([REPORT_HEADERS]);
  rep.getRange(1, COL['Serial Number'] + 1, rep.getMaxRows(), 1).setNumberFormat('@');
  rep.getRange(1, COL['Service Date'] + 1, rep.getMaxRows(), 1).setNumberFormat('yyyy-mm-dd');
  rep.getRange(1, COL['Submitted At'] + 1, rep.getMaxRows(), 2).setNumberFormat('yyyy-mm-dd hh:mm');
  styleHeader(rep, REPORT_HEADERS.length);
  rep.setFrozenColumns(1);
  if (!rep.getFilter()) rep.getRange(1, 1, rep.getMaxRows(), REPORT_HEADERS.length).createFilter();

  const sheet1 = ss.getSheetByName('Sheet1');
  if (sheet1 && sheet1.getLastRow() === 0 && ss.getSheets().length > 2) ss.deleteSheet(sheet1);

  getPhotoFolder_();
  const msg = 'Setup complete.' + adminMsg + '\n\nNext: add your technicians on the "Technicians" sheet, then Deploy → New deployment → Web app (see README).';
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) { console.log(msg); } // getUi() isn't available when run from the editor
}

function styleHeader(sheet, n) {
  sheet.getRange(1, 1, 1, n).setFontWeight('bold').setBackground('#3b1f6b').setFontColor('#ffffff');
  sheet.setFrozenRows(1);
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Service Reports')
    .addItem('Run setup', 'setup')
    .addItem('Open photo folder', 'showPhotoFolder')
    .addItem('Send a test email', 'sendTestEmail')
    .addToUi();
}

function showPhotoFolder() {
  const url = getPhotoFolder_().getUrl();
  SpreadsheetApp.getUi().alert('Photo folder:\n' + url);
}

function sendTestEmail() {
  MailApp.sendEmail(SETTINGS.ADMIN_EMAIL, 'Piano Service Reports: test email', 'Email notifications are working.');
  SpreadsheetApp.getUi().alert('Test email sent to ' + SETTINGS.ADMIN_EMAIL);
}

// ---------------------------------------------------------------
// Web app entry points
// ---------------------------------------------------------------
function doGet() {
  return json_({ ok: true, app: 'Piano Service Reports', message: 'The server is running.' });
}

function doPost(e) {
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const tech = authenticate_(req.techId, req.pin);
    switch (req.action) {
      case 'login': return json_({ ok: true, technician: publicTech_(tech) });
      case 'admin_list': requireAdmin_(tech); return json_(Object.assign({ ok: true }, adminData_()));
      case 'list': return json_({ ok: true, reports: listReports_(tech) });
      case 'get_photos': return json_({ ok: true, photos: getPhotos_(tech, req.reportId) });
      case 'create': return json_(withLock_(() => createReport_(tech, req.report, req.photos)));
      case 'update': return json_(withLock_(() => updateReport_(tech, req.report, req.photos, req.keepPhotoIds)));
      case 'delete': return json_(withLock_(() => deleteReport_(tech, req.reportId)));
      default: throw appError_('Unknown action', 'BAD_REQUEST');
    }
  } catch (err) {
    if (err && err.appCode) return json_({ ok: false, error: err.message, code: err.appCode });
    console.error(err && err.stack || err);
    return json_({ ok: false, error: 'Server error: ' + (err && err.message || err), code: 'SERVER' });
  }
}

// ---------------------------------------------------------------
// Login
// ---------------------------------------------------------------
function authenticate_(techId, pin) {
  techId = String(techId || '').trim().toUpperCase();
  pin = String(pin || '').trim();
  if (!techId || !pin) throw appError_('Enter your Technician ID and PIN.', 'AUTH');

  const cache = CacheService.getScriptCache();
  const failKey = 'fail_' + techId;
  const fails = Number(cache.get(failKey) || 0);
  if (fails >= SETTINGS.MAX_FAILED_LOGINS) throw appError_('Too many wrong PINs. Try again in 15 minutes.', 'LOCKED');

  const rows = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TECH_SHEET).getDataRange().getDisplayValues();
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (String(r[0]).trim().toUpperCase() !== techId) continue;
    if (String(r[1]).trim() === '' || String(r[1]).trim() !== pin) break;
    if (String(r[5]).toUpperCase() !== 'TRUE') throw appError_('This account is not active. Please contact Yamaha Music Gulf.', 'INACTIVE');
    cache.remove(failKey);
    const role = String(r[ROLE_COL] || '').trim().toLowerCase() === 'admin' ? 'admin' : 'technician';
    return { techId: techId, name: String(r[2]).trim(), country: String(r[3]).trim(), company: String(r[4]).trim(), role: role };
  }
  cache.put(failKey, String(fails + 1), 15 * 60);
  throw appError_('Wrong Technician ID or PIN.', 'AUTH');
}

function publicTech_(t) { return { techId: t.techId, name: t.name, country: t.country, company: t.company, role: t.role }; }

function requireAdmin_(tech) {
  if (tech.role !== 'admin') throw appError_('This page is for admins only.', 'FORBIDDEN');
}

// Everything the admin dashboard needs: all reports (deleted ones flagged) and technicians (never PINs)
function adminData_() {
  const sh = reportSheet_();
  const values = sh.getLastRow() < 2 ? [] : sh.getRange(2, 1, sh.getLastRow() - 1, REPORT_HEADERS.length).getValues();
  const reports = values.filter(r => r[COL['Report ID']]).map(r => Object.assign(rowToReport_(r), {
    company: String(r[COL['Company / Distributor']]),
    status: String(r[COL['Status']] || 'Active'),
    photoUrls: [r[COL['Photo 1']], r[COL['Photo 2']], r[COL['Photo 3']]].filter(Boolean).map(String),
  }));
  const trows = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TECH_SHEET).getDataRange().getDisplayValues();
  const technicians = trows.slice(1).filter(r => r[0]).map(r => ({
    techId: String(r[0]).trim().toUpperCase(), name: r[2], country: r[3], company: r[4],
    active: String(r[5]).toUpperCase() === 'TRUE', role: String(r[ROLE_COL] || 'Technician'),
  }));
  return { reports: reports, technicians: technicians, sheetUrl: SpreadsheetApp.getActiveSpreadsheet().getUrl(), generatedAt: new Date().toISOString() };
}

function randomPassword_() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let out = '';
  for (let i = 0; i < 10; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
  return out;
}

// ---------------------------------------------------------------
// Reports
// ---------------------------------------------------------------
function reportSheet_() { return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(REPORT_SHEET); }

function listReports_(tech) {
  const sh = reportSheet_();
  if (sh.getLastRow() < 2) return [];
  const values = sh.getRange(2, 1, sh.getLastRow() - 1, REPORT_HEADERS.length).getValues();
  return values
    .filter(r => String(r[COL['Technician ID']]).toUpperCase() === tech.techId && r[COL['Status']] !== 'Deleted' && r[COL['Report ID']])
    .map(rowToReport_);
}

function rowToReport_(r) {
  const colorLabel = String(r[COL['Color']]);
  const color = Object.keys(COLOR_LABELS).find(k => COLOR_LABELS[k] === colorLabel) || colorLabel;
  return {
    reportId: String(r[COL['Report ID']]),
    submittedAt: iso_(r[COL['Submitted At']]),
    editedAt: iso_(r[COL['Last Edited']]),
    techId: String(r[COL['Technician ID']]),
    techName: String(r[COL['Technician Name']]),
    country: String(r[COL['Country']]),
    model: String(r[COL['Piano Model']]),
    serial: String(r[COL['Serial Number']]),
    color: color,
    specialFinish: String(r[COL['Special Finish']]),
    serviceDate: dateStr_(r[COL['Service Date']]),
    services: SERVICES.filter(s => r[COL[s]] === true),
    location: String(r[COL['Location / Customer']]),
    comments: String(r[COL['Comments']]),
    photoIds: String(r[COL['Photo File IDs']] || '').split(',').filter(Boolean),
  };
}

function findRow_(reportId) {
  const sh = reportSheet_();
  if (sh.getLastRow() < 2) return -1;
  const ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(reportId)) return i + 2;
  return -1;
}

function validate_(rep) {
  if (!rep || typeof rep !== 'object') throw appError_('Missing report data.', 'BAD_REQUEST');
  const r = {
    reportId: clean_(rep.reportId, 60),
    model: clean_(rep.model, 80),
    serial: clean_(rep.serial, 30).toUpperCase(),
    color: clean_(rep.color, 10),
    specialFinish: clean_(rep.specialFinish, 80),
    serviceDate: clean_(rep.serviceDate, 10),
    services: (Array.isArray(rep.services) ? rep.services : []).filter(s => SERVICES.indexOf(s) >= 0),
    location: clean_(rep.location, 150),
    comments: clean_(rep.comments, 5000),
  };
  if (!/^[A-Za-z0-9-]{6,60}$/.test(r.reportId)) throw appError_('Invalid report ID.', 'BAD_REQUEST');
  if (!r.model) throw appError_('Piano model is required.', 'INVALID');
  if (!r.serial) throw appError_('Serial number is required.', 'INVALID');
  if (!COLOR_LABELS[r.color]) throw appError_('Please choose a color.', 'INVALID');
  if (r.color === 'OTHER' && !r.specialFinish) throw appError_('Please type the special finish.', 'INVALID');
  if (r.color !== 'OTHER') r.specialFinish = '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(r.serviceDate)) throw appError_('Please pick the service date.', 'INVALID');
  const tomorrow = new Date(Date.now() + 36 * 3600 * 1000);
  if (parseDate_(r.serviceDate) > tomorrow) throw appError_('The service date cannot be in the future.', 'INVALID');
  if (!r.services.length) throw appError_('Select at least one service.', 'INVALID');
  return r;
}

function reportRow_(tech, r, photoIds, submittedAt, editedAt) {
  const row = new Array(REPORT_HEADERS.length).fill('');
  const urls = photoIds.map(id => 'https://drive.google.com/file/d/' + id + '/view');
  row[COL['Report ID']] = r.reportId;
  row[COL['Submitted At']] = submittedAt;
  row[COL['Last Edited']] = editedAt || '';
  row[COL['Technician ID']] = tech.techId;
  row[COL['Technician Name']] = safe_(tech.name);
  row[COL['Country']] = safe_(tech.country);
  row[COL['Company / Distributor']] = safe_(tech.company);
  row[COL['Piano Model']] = safe_(r.model);
  row[COL['Serial Number']] = safe_(r.serial);
  row[COL['Color']] = COLOR_LABELS[r.color];
  row[COL['Special Finish']] = safe_(r.specialFinish);
  row[COL['Service Date']] = parseDate_(r.serviceDate);
  row[COL['Services']] = r.services.join(', ');
  SERVICES.forEach(s => { row[COL[s]] = r.services.indexOf(s) >= 0; });
  row[COL['Location / Customer']] = safe_(r.location);
  row[COL['Comments']] = safe_(r.comments);
  row[COL['Photo 1']] = urls[0] || '';
  row[COL['Photo 2']] = urls[1] || '';
  row[COL['Photo 3']] = urls[2] || '';
  row[COL['Photo File IDs']] = photoIds.join(',');
  row[COL['Status']] = 'Active';
  return row;
}

function writeRow_(rowNum, row) {
  const sh = reportSheet_();
  sh.getRange(rowNum, 1, 1, row.length).setValues([row]);
  sh.getRange(rowNum, COL['Tuning'] + 1, 1, 4).insertCheckboxes();
}

function createReport_(tech, report, photos) {
  const r = validate_(report);
  if (findRow_(r.reportId) > 0) return { ok: true, duplicate: true, reportId: r.reportId }; // already received (retry)
  const blobs = decodePhotos_(photos, SETTINGS.MAX_PHOTOS);
  const photoIds = savePhotos_(blobs, r, tech);
  const row = reportRow_(tech, r, photoIds, new Date(), '');
  const sh = reportSheet_();
  writeRow_(sh.getLastRow() + 1, row);
  if (SETTINGS.EMAIL_ON_NEW_REPORT) notify_('New', tech, r, blobs, photoIds);
  return { ok: true, reportId: r.reportId, photoIds: photoIds };
}

function updateReport_(tech, report, photos, keepPhotoIds) {
  const r = validate_(report);
  const rowNum = findRow_(r.reportId);
  if (rowNum < 0) throw appError_('This report no longer exists.', 'NOT_FOUND');
  const sh = reportSheet_();
  const old = sh.getRange(rowNum, 1, 1, REPORT_HEADERS.length).getValues()[0];
  if (String(old[COL['Technician ID']]).toUpperCase() !== tech.techId) throw appError_('You can only edit your own reports.', 'FORBIDDEN');
  if (old[COL['Status']] === 'Deleted') throw appError_('This report was deleted.', 'NOT_FOUND');

  const oldIds = String(old[COL['Photo File IDs']] || '').split(',').filter(Boolean);
  const keep = (Array.isArray(keepPhotoIds) ? keepPhotoIds : []).filter(id => oldIds.indexOf(id) >= 0);
  const blobs = decodePhotos_(photos, SETTINGS.MAX_PHOTOS - keep.length);
  const added = savePhotos_(blobs, r, tech);
  oldIds.filter(id => keep.indexOf(id) < 0).forEach(id => { try { DriveApp.getFileById(id).setTrashed(true); } catch (e) { /* already gone */ } });

  const photoIds = keep.concat(added);
  const row = reportRow_(tech, r, photoIds, old[COL['Submitted At']], new Date());
  writeRow_(rowNum, row);
  if (SETTINGS.EMAIL_ON_EDIT) notify_('Edited', tech, r, blobs, photoIds);
  return { ok: true, photoIds: photoIds };
}

function deleteReport_(tech, reportId) {
  const rowNum = findRow_(reportId);
  if (rowNum < 0) return { ok: true };
  const sh = reportSheet_();
  const owner = String(sh.getRange(rowNum, COL['Technician ID'] + 1).getValue()).toUpperCase();
  if (owner !== tech.techId) throw appError_('You can only delete your own reports.', 'FORBIDDEN');
  // Soft delete: the row and photos stay in your sheet, marked "Deleted", so nothing is lost by accident
  sh.getRange(rowNum, COL['Status'] + 1).setValue('Deleted');
  sh.getRange(rowNum, COL['Last Edited'] + 1).setValue(new Date());
  return { ok: true };
}

// ---------------------------------------------------------------
// Photos
// ---------------------------------------------------------------
function getPhotoFolder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('PHOTO_FOLDER_ID');
  if (id) { try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) { /* recreate */ } }
  const folder = DriveApp.createFolder(SETTINGS.PHOTO_FOLDER_NAME);
  props.setProperty('PHOTO_FOLDER_ID', folder.getId());
  return folder;
}

function decodePhotos_(photos, max) {
  if (!Array.isArray(photos)) return [];
  if (photos.length > Math.max(max, 0)) throw appError_('A report can have at most ' + SETTINGS.MAX_PHOTOS + ' photos.', 'INVALID');
  return photos.map((p, i) => {
    const m = /^data:(image\/(jpeg|png|webp));base64,(.+)$/.exec(String(p));
    if (!m) throw appError_('Photo ' + (i + 1) + ' is not a valid image.', 'INVALID');
    const bytes = Utilities.base64Decode(m[3]);
    if (bytes.length > 10 * 1024 * 1024) throw appError_('Photo ' + (i + 1) + ' is too large.', 'INVALID');
    return Utilities.newBlob(bytes, m[1]);
  });
}

function savePhotos_(blobs, r, tech) {
  if (!blobs.length) return [];
  const folder = getPhotoFolder_();
  const stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd-HHmmss');
  return blobs.map((b, i) => {
    const ext = b.getContentType() === 'image/png' ? 'png' : (b.getContentType() === 'image/webp' ? 'webp' : 'jpg');
    b.setName([r.serviceDate, tech.techId, r.model, r.serial, stamp, i + 1].join('_').replace(/[^\w.-]+/g, '-') + '.' + ext);
    return folder.createFile(b).getId();
  });
}

function getPhotos_(tech, reportId) {
  const rowNum = findRow_(reportId);
  if (rowNum < 0) throw appError_('Report not found.', 'NOT_FOUND');
  const row = reportSheet_().getRange(rowNum, 1, 1, REPORT_HEADERS.length).getValues()[0];
  if (String(row[COL['Technician ID']]).toUpperCase() !== tech.techId) throw appError_('Not your report.', 'FORBIDDEN');
  return String(row[COL['Photo File IDs']] || '').split(',').filter(Boolean).map(id => {
    try {
      const b = DriveApp.getFileById(id).getBlob();
      return { id: id, dataUrl: 'data:' + b.getContentType() + ';base64,' + Utilities.base64Encode(b.getBytes()) };
    } catch (e) { return { id: id, dataUrl: null }; }
  });
}

// ---------------------------------------------------------------
// Email
// ---------------------------------------------------------------
function notify_(kind, tech, r, blobs, photoIds) {
  try {
    const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const color = r.color === 'OTHER' ? 'Other: ' + r.specialFinish : COLOR_LABELS[r.color];
    const rows = [
      ['Technician', tech.name + ' (' + tech.techId + ')'], ['Country', tech.country], ['Company', tech.company],
      ['Piano model', r.model], ['Serial number', r.serial], ['Color', color], ['Service date', r.serviceDate],
      ['Service provided', r.services.join(', ')], ['Location / customer', r.location || '—'], ['Comments', r.comments || '—'],
      ['Photos', photoIds.length ? photoIds.length + ' (see sheet / attachments)' : 'None'],
    ];
    const html = '<div style="font-family:Arial,sans-serif;font-size:14px;color:#1c1a22">' +
      '<h2 style="color:#3b1f6b;margin:0 0 12px">' + esc(kind) + ' piano service report</h2>' +
      '<table cellpadding="6" style="border-collapse:collapse">' +
      rows.map(x => '<tr><td style="color:#5b5866;vertical-align:top;border-bottom:1px solid #eee">' + esc(x[0]) + '</td><td style="border-bottom:1px solid #eee;white-space:pre-wrap"><b>' + esc(x[1]) + '</b></td></tr>').join('') +
      '</table><p><a href="' + SpreadsheetApp.getActiveSpreadsheet().getUrl() + '">Open the reports sheet</a></p></div>';
    MailApp.sendEmail({
      to: SETTINGS.ADMIN_EMAIL,
      subject: kind + ' service report: ' + r.model + ' S/N ' + r.serial + ' (' + tech.name + ', ' + tech.country + ')',
      htmlBody: html,
      attachments: SETTINGS.ATTACH_PHOTOS_TO_EMAIL ? blobs : [],
      name: 'Piano Service Reports',
    });
  } catch (e) {
    console.error('Email failed: ' + e); // never block saving the report because of email
  }
}

// ---------------------------------------------------------------
// Utilities
// ---------------------------------------------------------------
function withLock_(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw appError_('The server is busy. Please try again.', 'BUSY');
  try { return fn(); } finally { lock.releaseLock(); }
}
function appError_(msg, code) { const e = new Error(msg); e.appCode = code; return e; }
function json_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
function clean_(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max); }
// Stop text starting with = + - @ from being treated as a spreadsheet formula
function safe_(v) { v = String(v == null ? '' : v); return /^[=+\-@]/.test(v) ? "'" + v : v; }
function parseDate_(s) { const p = String(s).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
function dateStr_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  return String(v || '');
}
function iso_(v) { return v instanceof Date ? v.toISOString() : String(v || ''); }
