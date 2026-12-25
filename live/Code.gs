/**
 * Radha Kalyanam Live: the Google Sheet side of the app.
 * Paste this into Extensions > Apps Script of a new Google Sheet, then see README.md.
 * The passcode is NOT stored in this file, so the file is safe to keep on GitHub.
 */
const TABS = {
  Settings: ['Key', 'Value'],
  Programme: ['Day', 'Time', 'Title', 'Note', 'Status', 'Title Tamil', 'Note Tamil'],
  Unchavruthi: ['Date', 'Time', 'Place', 'Note', 'Place Tamil', 'Note Tamil'],
  Updates: ['Id', 'Time', 'Text', 'Photo', 'Text Tamil'],
  Gallery: ['Id', 'Time', 'File', 'Caption', 'Type'],
  'Radha Kalyanam Accounts': ['Id', 'Date', 'Type', 'Details', 'Amount'],
  'Unchavruthi Accounts': ['Id', 'Date', 'Type', 'Details', 'Amount'],
  'Unchavruthi Saman': ['Id', 'Item', 'Quantity', 'Who', 'Ready']
};
const SETTINGS = ['relayLink', 'relayOn', 'signupLink', 'unchavruthi', 'unchavruthiTa'];
// These three are sent only to organisers who are signed in, never to the public.
const PRIVATE = { rkAccounts: 'Radha Kalyanam Accounts', uvAccounts: 'Unchavruthi Accounts', saman: 'Unchavruthi Saman' };
const GUEST_UPLOADS_PER_DAY = 500; // stops anyone from filling your Drive
const CACHE_KEY = 'public-data';

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Radha Kalyanam')
    .addItem('1. Set up this sheet', 'setup')
    .addItem('2. Set organiser passcode', 'setPasscode')
    .addToUi();
}

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(TABS).forEach(function (name) {
    let s = ss.getSheetByName(name);
    if (s) { // already there: only refresh the headings and add any new setting names
      s.getRange(1, 1, 1, TABS[name].length).setValues([TABS[name]]).setFontWeight('bold');
      if (name === 'Settings') {
        const have = s.getDataRange().getDisplayValues().map(function (r) { return r[0]; });
        SETTINGS.forEach(function (k) { if (have.indexOf(k) < 0) setting_(k, ''); });
      }
      return;
    }
    s = ss.insertSheet(name);
    s.getRange(1, 1, s.getMaxRows(), TABS[name].length).setNumberFormat('@'); // plain text, so times stay as typed
    s.getRange(1, 1, 1, TABS[name].length).setValues([TABS[name]]).setFontWeight('bold');
    s.setFrozenRows(1);
    if (name === 'Settings') {
      s.getRange(2, 1, SETTINGS.length, 1).setValues(SETTINGS.map(function (k) { return [k]; }));
    }
  });
  photoFolder_();
  SpreadsheetApp.getUi().alert('The sheet is ready. Next, choose "2. Set organiser passcode" from the same menu.');
}

function setPasscode() {
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt('Organiser passcode', 'At least 8 characters. Share it only with people who should post updates.', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const code = r.getResponseText().trim();
  if (code.length < 8) { ui.alert('Please use at least 8 characters.'); return; }
  PropertiesService.getScriptProperties().setProperty('PASSCODE', code);
  ui.alert('Passcode saved.');
}

/** Everyone: read the public content. */
function doGet() {
  try {
    const cache = CacheService.getScriptCache();
    const hit = cache.get(CACHE_KEY);
    return text_(hit || remember_(JSON.stringify(read_())));
  } catch (e) {
    return text_(JSON.stringify({ ok: false, error: String(e.message || e) }));
  }
}

/** Anyone may add a photo or video to the gallery. Every other change needs the passcode. */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const b = JSON.parse(e.postData.contents);
    if (b.action === 'guest') return guest_(b, lock);
    const code = PropertiesService.getScriptProperties().getProperty('PASSCODE');
    if (!code) throw new Error('Set the organiser passcode from the sheet menu first.');
    if (String(b.code || '') !== code) { Utilities.sleep(700); throw new Error('That passcode is not right.'); }
    if (b.action !== 'check') {
      const photo = b.image ? savePhoto_(b.image) : ''; // slow part, done before taking the lock
      lock.waitLock(20000);
      change_(b, photo);
      SpreadsheetApp.flush();
    } else {
      lock.waitLock(20000);
    }
    const out = read_();
    remember_(JSON.stringify(out)); // saved for the public BEFORE the private part is added
    out.private = private_();
    return text_(JSON.stringify(out));
  } catch (err) {
    return text_(JSON.stringify({ ok: false, error: String(err.message || err) }));
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

function change_(b, photo) {
  const now = new Date().toISOString();
  if (b.action === 'update') {
    if (!b.text && !b.textTa && !photo) throw new Error('The update is empty.');
    append_('Updates', [Utilities.getUuid(), now, String(b.text || '').slice(0, 600), photo, String(b.textTa || '').slice(0, 600)]);
  } else if (b.action === 'relay') {
    setting_('relayLink', String(b.link || ''));
    setting_('relayOn', b.on ? 'yes' : 'no');
  } else if (b.action === 'now') {
    const s = tab_('Programme');
    const n = s.getLastRow() - 1;
    const i = Number(b.row) - 2;
    if (!(i >= 0 && i < n) || s.getRange(i + 2, 3).getDisplayValue() !== b.title) {
      throw new Error('The programme has just changed. Wait a few seconds and choose again.');
    }
    const status = [];
    for (let k = 0; k < n; k++) status.push([k < i ? 'done' : k === i ? 'now' : '']);
    s.getRange(2, 5, n, 1).setValues(status);
  } else if (b.action === 'account') {
    const amount = Number(b.amount);
    if (b.kind !== 'rkAccounts' && b.kind !== 'uvAccounts') throw new Error('Unknown accounts.');
    if (!(amount > 0) || !b.details) throw new Error('Enter the amount and what it is for.');
    const s = tab_(PRIVATE[b.kind]);
    append_(PRIVATE[b.kind], [Utilities.getUuid(), String(b.date || '').slice(0, 20), b.type === 'out' ? 'Spent' : 'Received', String(b.details).slice(0, 140), '']);
    s.getRange(s.getLastRow(), 5).setNumberFormat('0.00').setValue(amount); // a real number, so you can total it in the sheet
  } else if (b.action === 'saman') {
    if (!b.item) throw new Error('Write the item name.');
    append_(PRIVATE.saman, [Utilities.getUuid(), String(b.item).slice(0, 80), String(b.qty || '').slice(0, 40), String(b.who || '').slice(0, 60), '']);
  } else if (b.action === 'tick') {
    const s = tab_(PRIVATE.saman);
    const at = s.getDataRange().getDisplayValues().map(function (r) { return r[0]; }).indexOf(String(b.id));
    if (at < 1) throw new Error('That item is no longer in the list.');
    s.getRange(at + 1, 5).setValue(b.done ? 'yes' : '');
  } else if (b.action === 'remove') {
    const name = { updates: 'Updates', gallery: 'Gallery', rkAccounts: PRIVATE.rkAccounts, uvAccounts: PRIVATE.uvAccounts, saman: PRIVATE.saman }[b.kind];
    if (!name) throw new Error('Unknown item.');
    const s = tab_(name);
    const rows = s.getDataRange().getDisplayValues();
    for (let r = rows.length - 1; r > 0; r--) {
      if (rows[r][0] === b.id) { 
        if (b.kind === 'gallery') try { DriveApp.getFileById(rows[r][2]).setTrashed(true); } catch (e) { /* already gone */ }
        s.deleteRow(r + 1);
        return;
      }
    }
  } else {
    throw new Error('Unknown action.');
  }
}

function read_() {
  const settings = {};
  rows_('Settings').forEach(function (r) { if (SETTINGS.indexOf(r[0]) >= 0) settings[r[0]] = r[1]; });
  const programme = [];
  rows_('Programme').forEach(function (r, i) {
    if (r[2] || r[5]) programme.push({ row: i + 2, day: r[0].replace(/\D/g, '') || '1', time: r[1], title: r[2], note: r[3], status: r[4], titleTa: r[5] || '', noteTa: r[6] || '' });
  });
  return {
    ok: true, settings: settings, programme: programme,
    unchavruthi: rows_('Unchavruthi').filter(function (r) { return r[0] || r[2] || r[4]; })
      .map(function (r) { return { date: r[0], time: r[1], place: r[2], note: r[3], placeTa: r[4], noteTa: r[5] }; }),
    updates: rows_('Updates').filter(function (r) { return r[0]; }).slice(-60).reverse()
      .map(function (r) { return { id: r[0], time: r[1], text: r[2], photo: r[3], textTa: r[4] || '' }; }),
    gallery: rows_('Gallery').filter(function (r) { return r[0] && r[2]; }).slice(-300).reverse()
      .map(function (r) { return { id: r[0], photo: r[2], caption: r[3], type: r[4] }; })
  };
}

/** Accounts and saman. Rows typed straight into the sheet get an Id here, so they can be removed from the app too. */
function private_() {
  const get = function (name) {
    const s = tab_(name);
    return s.getDataRange().getDisplayValues().map(function (r, i) {
      if (i > 0 && !r[0] && (r[1] || r[3])) { r[0] = Utilities.getUuid(); s.getRange(i + 1, 1).setValue(r[0]); }
      return r;
    }).slice(1).filter(function (r) { return r[0]; });
  };
  const book = function (name) {
    return get(name).map(function (r) {
      return { id: r[0], date: r[1], type: /^(spent|out|expense)/i.test(r[2].trim()) ? 'out' : 'in', details: r[3], amount: Number(r[4].replace(/[^\d.]/g, '')) || 0 };
    });
  };
  return {
    rkAccounts: book(PRIVATE.rkAccounts), uvAccounts: book(PRIVATE.uvAccounts),
    saman: get(PRIVATE.saman).map(function (r) { return { id: r[0], item: r[1], qty: r[2], who: r[3], done: /^(yes|y|true|done|ready)/i.test(r[4].trim()) }; })
  };
}

function remember_(json) {
  try { CacheService.getScriptCache().put(CACHE_KEY, json, 15); } catch (e) { /* too big to cache: still works, only slower */ }
  return json;
}
function text_(json) { return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON); }
function tab_(name) {
  const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!s) throw new Error('Run "1. Set up this sheet" from the sheet menu first.');
  return s;
}
function rows_(name) { return tab_(name).getDataRange().getDisplayValues().slice(1); }
function append_(name, row) {
  const s = tab_(name);
  const at = s.getLastRow() + 1;
  if (at > s.getMaxRows()) s.insertRowsAfter(s.getMaxRows(), 100);
  const safe = row.map(function (v) { return /^[=+]/.test(v) ? ' ' + v : v; }); // never let text become a formula
  s.getRange(at, 1, 1, row.length).setNumberFormat('@').setValues([safe]);
}
function setting_(key, value) {
  const s = tab_('Settings');
  const keys = s.getDataRange().getDisplayValues().map(function (r) { return r[0]; });
  const i = keys.indexOf(key);
  s.getRange(i < 0 ? s.getLastRow() + 1 : i + 1, 1, 1, 2).setNumberFormat('@').setValues([[key, value]]);
}
function photoFolder_() {
  const p = PropertiesService.getScriptProperties();
  const id = p.getProperty('FOLDER');
  if (id) { try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) { /* make a new one */ } }
  const f = DriveApp.createFolder('Radha Kalyanam photos');
  p.setProperty('FOLDER', f.getId());
  return f;
}
/** One photo or video from anyone. */
function guest_(b, lock) {
  const m = String(b.file || '').match(/^data:(image\/jpeg|video\/(?:mp4|quicktime|webm|3gpp));base64,/);
  if (!m) throw new Error('Only photos and videos can be added.');
  if (b.file.length > 42 * 1024 * 1024) throw new Error('That file is too big.');
  const p = PropertiesService.getScriptProperties();
  const today = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd');
  lock.waitLock(20000);
  const used = String(p.getProperty('GUEST') || '').split(' ');
  const n = used[0] === today ? Number(used[1]) : 0;
  if (n >= GUEST_UPLOADS_PER_DAY) throw new Error('The gallery is full for today. Please try again tomorrow.');
  p.setProperty('GUEST', today + ' ' + (n + 1));
  lock.releaseLock(); // saving the file is slow, so others need not wait for it
  const video = m[1].indexOf('video') === 0;
  const id = saveFile_(b.file.slice(m[0].length), m[1], { 'image/jpeg': 'jpg', 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm', 'video/3gpp': '3gp' }[m[1]]);
  lock.waitLock(20000);
  append_('Gallery', [Utilities.getUuid(), new Date().toISOString(), id, String(b.caption || '').slice(0, 140), video ? 'video' : '']);
  SpreadsheetApp.flush();
  return text_(remember_(JSON.stringify(read_())));
}
function savePhoto_(dataUrl) {
  const m = String(dataUrl).match(/^data:image\/jpeg;base64,(.+)$/);
  if (!m) throw new Error('That photo format is not supported.');
  return saveFile_(m[1], 'image/jpeg', 'jpg');
}
function saveFile_(base64, type, ext) {
  const name = 'rk-' + Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyyMMdd-HHmmss') + '.' + ext;
  const file = photoFolder_().createFile(Utilities.newBlob(Utilities.base64Decode(base64), type, name));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return file.getId();
}
