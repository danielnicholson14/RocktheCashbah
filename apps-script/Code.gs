/**
 * CashBoard: Google Sheet backend.
 * 1. Run setup() once. It makes the tabs and prints your sync key.
 * 2. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
 * 3. Paste the /exec link and the key into the site.
 * Anyone holding both the link and the key can read and change everything here. Never put either in GitHub.
 * If the key leaks, run newKey() and reconnect your devices.
 */
var TX = 'Transactions', FILES = 'Imports', DATA = 'Data';
var HEAD = {
  Transactions: ['Import', 'Account', 'Date', 'Description', 'Amount (+ is money out)', 'Who'],
  Imports: ['Import', 'Account', 'From', 'To', 'Added', 'Rev'],
  Data: ['Path', 'JSON', 'Rev']
};

function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), p = PropertiesService.getScriptProperties();
  p.setProperty('sheet', ss.getId());
  Object.keys(HEAD).forEach(function (n) {
    var s = ss.getSheetByName(n) || ss.insertSheet(n);
    if (s.getLastRow() === 0) { s.appendRow(HEAD[n]); s.setFrozenRows(1); }
  });
  if (!p.getProperty('key')) newKey(); else showKey();
}
function newKey() {
  PropertiesService.getScriptProperties().setProperty('key', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''));
  showKey();
}
function showKey() { Logger.log('Sync key: ' + PropertiesService.getScriptProperties().getProperty('key')); }

function doGet() { return out({ ok: true, app: 'CashBoard' }); }
function doPost(e) {
  var q;
  try { q = JSON.parse(e.postData.contents); } catch (x) { return out({ error: 'bad-request' }); }
  var key = PropertiesService.getScriptProperties().getProperty('key');
  if (!key || typeof q.key !== 'string' || digest(q.key) !== digest(key)) { Utilities.sleep(800); return out({ error: 'bad-key' }); }
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return out({ error: 'busy' });
  try {
    if (q.op === 'load') return out({ docs: load() });
    if (q.op === 'write') return out(write(q.path, q.doc, q.rev || 0));
    if (q.op === 'restore') return out(restore(q.docs));
    return out({ error: 'bad-request' });
  } catch (x) {
    console.error(x);
    return out({ error: 'server' });
  } finally { SpreadsheetApp.flush(); lock.releaseLock(); }
}
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function digest(s) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s)); }

function sheet(n) { return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('sheet')).getSheetByName(n); }
function read(n) {
  var s = sheet(n), last = s.getLastRow();
  return last < 2 ? [] : s.getRange(2, 1, last - 1, HEAD[n].length).getValues();
}
// Dates and text are stored as plain text so Sheets never reformats or runs them.
function text(v) { v = String(v == null ? '' : v); return /^[=+\-@']/.test(v) ? "'" + v : v; }
function untext(v) { return String(v).replace(/^'(?=[=+\-@'])/, ''); }
function day(v) { return v instanceof Date ? Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd') : String(v); }
function put(n, rows, textCols) {
  if (!rows.length) return;
  var s = sheet(n), at = s.getLastRow() + 1;
  var need = at + rows.length - 1 - s.getMaxRows();
  if (need > 0) s.insertRowsAfter(s.getMaxRows(), need);
  textCols.forEach(function (c) { s.getRange(at, c, rows.length, 1).setNumberFormat('@'); });
  s.getRange(at, 1, rows.length, HEAD[n].length).setValues(rows);
}
// Rewrites a tab without the rows that match, in one step.
function drop(n, test, textCols) {
  var all = read(n), keep = all.filter(function (r) { return !test(r); });
  if (keep.length === all.length) return;
  var s = sheet(n);
  s.getRange(2, 1, all.length, HEAD[n].length).clearContent();
  put(n, keep.map(function (r) { return r.map(function (v, i) { return textCols.indexOf(i + 1) >= 0 ? text(untext(day(v))) : v; }); }), textCols);
}
var TXT = { Transactions: [1, 2, 3, 4, 6], Imports: [1, 2, 3, 4, 5], Data: [1, 2] };

function load() {
  var by = {}, docs = [];
  read(FILES).forEach(function (r) {
    var d = { acct: untext(r[1]), from: day(r[2]), to: day(r[3]), rows: [] };
    if (day(r[4]) === 'manual') d.manual = true; else if (r[4]) d.imported = day(r[4]);
    by[r[0]] = d; docs.push({ path: 'tx/' + r[0], doc: d, rev: Number(r[5]) });
  });
  read(TX).forEach(function (r) { if (by[r[0]]) by[r[0]].rows.push({ d: day(r[2]), t: untext(r[3]), a: Number(r[4]), w: untext(r[5]) }); });
  read(DATA).forEach(function (r) { docs.push({ path: String(r[0]), doc: JSON.parse(r[1]), rev: Number(r[2]) }); });
  return docs;
}
function revOf(path) {
  var tx = path.indexOf('tx/') === 0, id = tx ? path.slice(3) : path, rows = read(tx ? FILES : DATA);
  for (var i = 0; i < rows.length; i++) if (String(rows[i][0]) === id) return Number(rows[i][tx ? 5 : 2]);
  return 0;
}
function valid(path) { return typeof path === 'string' && /^(tx|snaps|actions|config)\/[\w-]{1,80}$/.test(path); }
function write(path, doc, rev) {
  if (!valid(path)) return { error: 'bad-request' };
  var now = revOf(path);
  if (now !== rev) return { error: 'conflict' };
  remove(path);
  if (!doc) return { ok: true };
  add([[path, doc, now + 1]]);
  return { ok: true, rev: now + 1 };
}
function remove(path) {
  if (path.indexOf('tx/') === 0) {
    var id = path.slice(3), same = function (r) { return String(r[0]) === id; };
    drop(TX, same, TXT.Transactions); drop(FILES, same, TXT.Imports);
  } else drop(DATA, function (r) { return String(r[0]) === path; }, TXT.Data);
}
function add(list) {
  var t = [], f = [], d = [];
  list.forEach(function (x) {
    var p = x[0], o = x[1];
    if (p.indexOf('tx/') === 0) {
      var id = p.slice(3);
      f.push([id, text(o.acct), o.from, o.to, o.manual ? 'manual' : (o.imported || ''), x[2]]);
      o.rows.forEach(function (r) { t.push([id, text(o.acct), r.d, text(r.t), Number(r.a), text(r.w)]); });
    } else {
      var j = JSON.stringify(o);
      if (j.length > 49000) throw new Error('too big for one cell: ' + p);
      d.push([p, j, x[2]]);
    }
  });
  put(TX, t, TXT.Transactions); put(FILES, f, TXT.Imports); put(DATA, d, TXT.Data);
}
function restore(docs) {
  var paths = Object.keys(docs || {});
  if (!paths.length || !paths.every(valid)) return { error: 'bad-request' };
  paths.forEach(function (p) { if (p.indexOf('tx/') && JSON.stringify(docs[p]).length > 49000) throw new Error('too big'); });
  [TX, FILES, DATA].forEach(function (n) { var s = sheet(n), last = s.getLastRow(); if (last > 1) s.getRange(2, 1, last - 1, HEAD[n].length).clearContent(); });
  add(paths.map(function (p) { return [p, docs[p], 1]; }));
  return { ok: true };
}
