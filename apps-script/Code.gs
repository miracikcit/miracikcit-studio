/**
 * Miracikcit Studio + Transcribe: backend dalam Google Sheet CONTENT 2026.
 * Satu web app untuk tiga pengguna:
 *   - Mac mini worker (kunci WORKER_KEY, sama dengan config.json)
 *   - app Studio PWA (kod rahsia APP_CODE yang Mira cipta sendiri dalam app)
 * Tiada rahsia dalam kod ni. Kunci disimpan dalam Script Properties.
 */
const TZ = 'Asia/Kuala_Lumpur';
const TR_TAB = 'Transcribe';
const TR_COLS = ['id', 'link', 'tarikh_tambah', 'status', 'platform', 'tajuk', 'tempoh', 'bahasa',
                 'transkrip', 'transkrip_timestamp', 'isi_penting', 'ralat', 'tarikh_siap'];
const DATA_TAB = 'STUDIO_DATA';   // path | json | updated(ms) | deleted
const JOB_TAB = 'STUDIO_JOBS';    // id | type | status | input | output | created | done
const CAL_MARK = '#miracikcitstudio';
const DRIVE_FOLDER = 'Miracikcit Studio Files';

function doGet() { return out({ ok: true, msg: 'Miracikcit Studio aktif' }); }

function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (err) { return out({ ok: false, error: 'permintaan rosak' }); }
  const props = PropertiesService.getScriptProperties();
  try {
    // ---- Mac mini worker ----
    if (b.key !== undefined) {
      let wk = props.getProperty('WORKER_KEY');
      if (!wk && String(b.key).length >= 20) { props.setProperty('WORKER_KEY', String(b.key)); wk = String(b.key); }
      if (b.key !== wk) return out({ ok: false, error: 'kunci salah' });
      return out(worker(b));
    }
    // ---- app Studio ----
    const code = props.getProperty('APP_CODE');
    if (b.action === 'hello') return out({ ok: true, hasCode: !!code });
    if (b.action === 'setup') {
      if (code) return out({ ok: false, error: 'kod dah wujud' });
      if (!b.code || String(b.code).length < 6) return out({ ok: false, error: 'kod terlalu pendek' });
      props.setProperty('APP_CODE', String(b.code));
      return out({ ok: true });
    }
    const au = authApp(b, code, props);
    if (!au.ok) return out(au);
    const r = app(b, true);
    if (au.tok && r && r.ok) r.tok = au.tok;   // peranti tukar kod kepada token sendiri
    return out(r);
  } catch (err) {
    return out({ ok: false, error: String(err && err.message || err) });
  }
}

/* 13 Dis 2026: kod masuk. App simpan TOKEN (dijana dari kod), bukan kod. Kod salah 20 kali dalam 15 minit = cubaan kod ditutup
   sementara; peranti yang dah ada token tak terkesan, jadi Mira tak terkunci di luar. */
function authApp(b, code, props) {
  if (!code) return { ok: false, error: 'kod salah', auth: true };
  let salt = props.getProperty('TOK_SALT');
  if (!salt) { salt = Utilities.getUuid() + Utilities.getUuid(); props.setProperty('TOK_SALT', salt); }
  const tok = 'T.' + Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(code, salt)).replace(/=+$/, '');
  if (b.code === tok) return { ok: true };
  const c = CacheService.getScriptCache(), n = Number(c.get('kodsalah')) || 0;
  if (n >= 20) return { ok: false, error: 'Terlalu banyak cubaan kod. Tunggu 15 minit' };
  if (b.code !== code) { c.put('kodsalah', String(n + 1), 900); return { ok: false, error: 'kod salah', auth: true }; }
  return { ok: true, tok: tok };
}

/* ================= worker ================= */
function worker(b) {
  const ss = SpreadsheetApp.getActive();
  if (b.action === 'ping') { seen(); return { ok: true }; }
  if (b.action === 'poll' || b.action === 'update') return withLock(() => {
    seen();
    const sh = ss.getSheetByName(TR_TAB);
    if (!sh) return { ok: false, error: 'tab Transcribe tiada' };
    if (b.action === 'poll') {
      const last = sh.getLastRow(), jobs = [];
      if (last >= 2) sh.getRange(2, 1, last - 1, TR_COLS.length).getDisplayValues().forEach((r, i) => {
        const st = r[3];
        if (!r[0] || !r[1]) return;
        if (st === 'Dalam giliran' || st === 'Jana semula' || (b.reset && st === 'Sedang transkrip'))
          jobs.push({ row: i + 2, id: r[0], link: r[1], status: st === 'Sedang transkrip' ? 'Dalam giliran' : st,
                      transkrip: st === 'Jana semula' ? r[8] : '', bahasa: r[7] });
      });
      return { ok: true, jobs };
    }
    let row = Number(b.row);
    if (!(row >= 2) || sh.getRange(row, 1).getDisplayValue() !== b.id) {
      const ids = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 1).getDisplayValues().map(r => r[0]);
      row = ids.indexOf(String(b.id)) + 1;
      if (row < 2) return { ok: false, error: 'baris dengan id ni tiada' };
    }
    Object.keys(b.fields || {}).forEach(k => {
      const c = TR_COLS.indexOf(k);
      if (c >= 0) sh.getRange(row, c + 1).setNumberFormat('@').setValue(String(b.fields[k]).slice(0, 49000));
    });
    return { ok: true, row };
  });
  if (b.action === 'jpoll') { seen(); return { ok: true, jobs: jobList('queued').map(j => ({ id: j.id, type: j.type, input: j.input })) }; }
  if (b.action === 'jstart') return withLock(() => jobSet(b.id, { status: 'running' }));
  if (b.action === 'jdone') return withLock(() => jobSet(b.id, { status: b.error ? 'error' : 'done', output: b.output || { error: b.error }, done: Date.now() }));
  /* 13 Dis 2026: kerja yang masih 'running' masa worker baru mula = tergantung (Mac mini restart). Worker pilih: sambung sekali, atau tutup dengan ralat */
  if (b.action === 'jorphan') return { ok: true, jobs: jobList('running').map(j => ({ id: j.id, type: j.type, input: j.input, created: j.created })) };
  if (b.action === 'jrequeue') return withLock(() => jobSet(b.id, { status: 'queued', input: b.input }));
  if (b.action === 'dget') return { ok: true, doc: dataGet(b.path) };
  /* gabung medan atas sahaja, dalam satu kunci: perubahan phone pada medan lain tak tertimpa */
  if (b.action === 'dmerge') return withLock(() => { const d = dataGet(b.path) || {}; Object.keys(b.patch || {}).forEach(k => { if (k !== '__proto__') d[k] = b.patch[k]; }); (b.del || []).forEach(k => delete d[k]); return { ok: true, u: dataPut(b.path, d), doc: d }; });
  if (b.action === 'dset') return withLock(() => ({ ok: true, u: dataPut(b.path, b.data) }));
  if (b.action === 'upload') return app(b);
  // Drive untuk Mac mini: video final (00. TO POST FINAL) dan arkib product listing. Token kekal dalam Google;
  // Mac mini hanya dapat link muat naik sekali guna untuk satu fail.
  if (b.action === 'dpath') return { ok: true, id: drivePath(b.base, b.path || [], b.share) };
  if (b.action === 'rstart') {
    const r = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id', {
      method: 'post', contentType: 'application/json; charset=UTF-8', muteHttpExceptions: true,
      payload: JSON.stringify({ name: String(b.name), parents: [String(b.parent)] }),
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Upload-Content-Type': b.mime || 'application/octet-stream', 'X-Upload-Content-Length': String(b.size) } });
    const loc = r.getHeaders().Location || r.getHeaders().location;
    return loc ? { ok: true, url: loc } : { ok: false, error: 'Drive tolak: ' + r.getContentText().slice(0, 200) };
  }
  if (b.action === 'dquota') return { ok: true, used: DriveApp.getStorageUsed(), limit: DriveApp.getStorageLimit() };
  if (b.action === 'dtrash') { try { DriveApp.getFileById(String(b.id)).setTrashed(true); } catch (e) { try { DriveApp.getFolderById(String(b.id)).setTrashed(true); } catch (e2) {} } return { ok: true }; }
  if (b.action === 'dcount') return { ok: true, n: countFiles(DriveApp.getFolderById(String(b.id))) };
  if (b.action === 'dchunk') {   // Tiru Gaya: Mac mini muat turun video rujukan dari Drive, sekeping-sekeping
    const f = DriveApp.getFileById(String(b.id));
    const total = f.getSize(), start = Math.max(0, Number(b.start) || 0);
    if (start >= total) return { ok: true, total: total, start: start, name: f.getName(), b64: '' };
    const end = Math.min(total, start + Math.min(Number(b.len) || 15000000, 20000000)) - 1;
    const r = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + f.getId() + '?alt=media', {
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), Range: 'bytes=' + start + '-' + end }, muteHttpExceptions: true });
    if (r.getResponseCode() >= 300) return { ok: false, error: 'Drive ' + r.getResponseCode() };
    return { ok: true, total: total, start: start, name: f.getName(), mime: f.getMimeType(), b64: Utilities.base64Encode(r.getBlob().getBytes()) };
  }
  if (b.action === 'file_get') {
    const f = DriveApp.getFileById(String(b.id).split('~')[0]);
    if (f.getSize() > 35 * 1048576) return { ok: false, error: 'fail terlalu besar' };
    return { ok: true, name: f.getName(), mime: f.getMimeType(), b64: Utilities.base64Encode(f.getBlob().getBytes()) };
  }
  return app(b);   // Mac mini (pemilik sama) boleh guna semua tindakan app, untuk ujian dan migrasi
}

function seen() {
  const sh = SpreadsheetApp.getActive().getSheetByName(TR_TAB);
  if (!sh) return;
  sh.getRange('O1').setValue('mac_last_seen');
  sh.getRange('P1').setNumberFormat('@').setValue(new Date().toISOString());
}

/* ================= app ================= */
/* lim = panggilan dari app (kod Studio): hanya Sheet ni, folder Studio dan acara Studio. Mac mini (kunci sendiri) tak dihadkan */
function app(b, lim) {
  switch (b.action) {
    case 'check': return { ok: true, v: 2 };
    case 'pull': {
      /* skip: awalan rekod yang app tak perlukan (Studio: edx/ = edit video). only: awalan rekod yang dibuka sahaja (app Editor) */
      const since = Number(b.since) || 0, rows = dataRows(), docs = [], skip = (b.skip || []).map(String).filter(Boolean), only = String(b.only || '');
      if (b.only !== undefined && only.length < 5) return { ok: false, error: 'awalan terlalu pendek' };
      rows.forEach(r => { if (r.u > since && (!only || r.p.indexOf(only) === 0) && !skip.some(x => r.p.indexOf(x) === 0)) docs.push({ p: r.p, d: r.del ? null : JSON.parse(r.j || 'null'), u: r.u }); });
      return { ok: true, docs, now: Date.now(), v: 2 };
    }
    case 'put': return withLock(() => {
      const ws = b.writes || [{ p: b.p, d: b.d }];
      const res = ws.map(w => dataPut(w.p, w.d)); return { ok: true, u: res[res.length - 1] };
    });
    case 'put2': return withLock(() => {   // nama berasingan: app baru + skrip lama = ralat biasa, bukan rekod terpadam
      const ws = b.writes || [];
      /* 13 Dis 2026: setiap rekod berasingan. Satu yang ditolak tak menyekat yang lain. w.ops = [[laluan, nilai] | [laluan]] = medan yang berubah sahaja */
      const rows = dataRows(), res = ws.map(w => {
        try {
          let d = w.d;
          if (w.ops) { const r = rows.find(x => x.p === w.p); if (!r || r.del) return { p: w.p, miss: 1 }; d = applyOps(JSON.parse(r.j), w.ops); if (!d) return { p: w.p, miss: 1 }; }
          return { p: w.p, u: dataPut(w.p, d, rows) };
        } catch (err) { return { p: w.p, e: String(err && err.message || err) }; }
      });
      return { ok: true, res: res };
    });
    case 'row_write': return withLock(() => rowWrite(b));
    case 'row_new': return withLock(() => rowNew(b));
    case 'get_values': {
      const rng = openSs(b.spreadsheetId, lim).getRange(b.range);
      return { ok: true, payload: { values: trimValues(rng.getDisplayValues()) } };
    }
    case 'update_values': return withLock(() => {
      const ss = openSs(b.spreadsheetId, lim);
      const vals = b.values || [[]], w = Math.max.apply(null, vals.map(r => r.length).concat([1]));
      const pad = vals.map(r => { const a = r.slice(); while (a.length < w) a.push(''); return a; });
      ss.getRange(b.range).offset(0, 0, pad.length, w).setValues(pad);
      return { ok: true, payload: {} };
    });
    case 'cal_list': return { ok: true, payload: { events: calList(b) } };
    case 'cal_create': return { ok: true, payload: calSave(null, b) };
    case 'cal_update': if (lim && !calMine(b.eventId)) return { ok: false, error: 'acara ni bukan dari Studio' }; return { ok: true, payload: calSave(b.eventId, b) };
    case 'cal_delete': { const ev = CalendarApp.getDefaultCalendar().getEventById(b.eventId); if (ev && lim && !calMine(b.eventId)) return { ok: false, error: 'acara ni bukan dari Studio' }; if (ev) ev.deleteEvent(); return { ok: true, payload: {} }; }
    case 'upload': {
      const blob = Utilities.newBlob(Utilities.base64Decode(b.b64), b.mime || 'application/octet-stream', b.name || 'fail');
      /* b.dir (27 Nov): subfolder dalam folder aset Studio, cth 'PHOTO POSTS/P-014' (posting gambar Photo Editor) */
      const dirs = String(b.dir || '').split('/').map(function (x) { return x.replace(/[^\w .-]/g, '').trim(); }).filter(Boolean).slice(0, 3);
      const f = (dirs.length ? DriveApp.getFolderById(drivePath('', dirs)) : folder()).createFile(blob);
      f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      const kind = /^image\//.test(b.mime) ? 'i' : /^audio\//.test(b.mime) ? 'a' : /pdf/.test(b.mime) ? 'p' : 'f';
      return { ok: true, id: f.getId() + '~' + kind };
    }
    case 'file_chunk': {   // video final ke phone, sekeping-sekeping (Google sekat fetch terus dari app)
      const f = DriveApp.getFileById(String(b.id));
      // 3 Dis 2026: fail Trial Reels (TO POST FINAL/TRIAL REELS) pun dibenarkan, untuk butang Post ke IG
      // 5 Dis 2026: mana-mana subfolder dalam TO POST FINAL (sampai 3 tingkat), cth YOUTUBE/SHORTS EN untuk YT Shorts English
      let okp = false, lv = [f.getParents()];
      for (let d = 0; d < 3 && !okp; d++) { const nx = []; lv.forEach(ps => { while (ps.hasNext()) { const x = ps.next(); if (x.getName() === 'TO POST FINAL') okp = true; nx.push(x.getParents()); } }); lv = nx; }
      if (!okp) return { ok: false, error: 'fail ni bukan video final' };
      const total = f.getSize(), start = Math.max(0, Number(b.start) || 0);
      const end = Math.min(total, start + Math.min(Number(b.len) || 8000000, 20000000)) - 1;
      const r = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + f.getId() + '?alt=media', {
        headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), Range: 'bytes=' + start + '-' + end }, muteHttpExceptions: true });
      if (r.getResponseCode() >= 300) return { ok: false, error: 'Drive ' + r.getResponseCode() };
      return { ok: true, total: total, start: start, b64: Utilities.base64Encode(r.getBlob().getBytes()) };
    }
    case 'ed_chunk': {   // Editor reel PWA: media editor (Drive EDITOR PWA/...) ke phone, sekeping-sekeping
      const f = DriveApp.getFileById(String(b.id));
      let okp = false, lv = [f.getParents()];
      for (let d = 0; d < 3 && !okp; d++) { const nx = []; lv.forEach(ps => { while (ps.hasNext()) { const x = ps.next(); if (x.getName() === 'EDITOR PWA') okp = true; nx.push(x.getParents()); } }); lv = nx; }
      if (!okp) return { ok: false, error: 'fail ni bukan media editor' };
      const total = f.getSize(), start = Math.max(0, Number(b.start) || 0);
      if (start >= total) return { ok: true, total: total, start: start, b64: '' };
      const end = Math.min(total, start + Math.min(Number(b.len) || 8000000, 20000000)) - 1;
      const r = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + f.getId() + '?alt=media', {
        headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), Range: 'bytes=' + start + '-' + end }, muteHttpExceptions: true });
      if (r.getResponseCode() >= 300) return { ok: false, error: 'Drive ' + r.getResponseCode() };
      return { ok: true, total: total, start: start, b64: Utilities.base64Encode(r.getBlob().getBytes()) };
    }
    case 'ustart': {   // Tiru Gaya: upload video rujukan dari phone terus ke Drive FOOTAGE/GAYA/_UPLOAD (sekeping-sekeping)
      const parent = drivePath('studio', ['FOOTAGE', 'GAYA', '_UPLOAD']);
      // 26 Nov: Origin app = Drive benarkan browser PUT terus ke sesi ni (upload footage laju, tanpa uchunk)
      const og = /^(https:\/\/miracikcit\.github\.io|http:\/\/localhost:8790)$/.test(String(b.origin || '')) ? String(b.origin) : '';
      const r = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id', {
        method: 'post', contentType: 'application/json; charset=UTF-8', muteHttpExceptions: true,
        payload: JSON.stringify({ name: String(b.name || 'rujukan.mp4'), parents: [parent] }),
        headers: Object.assign({ Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Upload-Content-Type': b.mime || 'video/mp4', 'X-Upload-Content-Length': String(b.size) }, og ? { Origin: og } : {}) });
      const loc = r.getHeaders().Location || r.getHeaders().location;
      return loc ? { ok: true, url: loc, direct: !!og } : { ok: false, error: 'Drive tolak: ' + r.getContentText().slice(0, 200) };
    }
    case 'uchunk': {
      if (!/^https:\/\/www\.googleapis\.com\/upload\/drive\//.test(String(b.url))) return { ok: false, error: 'link upload tak sah' };
      const bytes = Utilities.base64Decode(b.b64), start = Number(b.start) || 0, end = start + bytes.length - 1;
      const r = UrlFetchApp.fetch(String(b.url), { method: 'put', payload: bytes, contentType: 'application/octet-stream', muteHttpExceptions: true,
        headers: { 'Content-Range': 'bytes ' + start + '-' + end + '/' + b.total } });
      const code = r.getResponseCode();
      if (code === 308) return { ok: true, next: end + 1 };
      if (code === 200 || code === 201) return { ok: true, id: JSON.parse(r.getContentText()).id };
      return { ok: false, error: 'Drive ' + code + ': ' + r.getContentText().slice(0, 150) };
    }
    case 'product_add': return withLock(() => productAdd(b));   // Caption: simpan produk / VID baru ke tab PRODUCTS
    case 'file_delete': { let f = null; try { f = DriveApp.getFileById(String(b.id).split('~')[0]); } catch (e) {} if (f && lim && !inStudio(f)) return { ok: false, error: 'fail ni bukan dalam folder Studio' }; if (f) f.setTrashed(true); return { ok: true }; }
    case 'job_add': return withLock(() => {
      const sh = jobSheet();
      const id = 'j' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      sh.appendRow([id, b.type, 'queued', JSON.stringify(b.input || {}), '', Date.now(), '']);
      return { ok: true, id };
    });
    case 'job_get': { const j = jobOne(b.id); return j ? { ok: true, job: j } : { ok: false, error: 'kerja tiada' }; }
    case 'status': {
      const sh = SpreadsheetApp.getActive().getSheetByName(TR_TAB);
      const q = jobList('queued'), k = b.id ? q.findIndex(x => x.id === b.id) : -1;
      return { ok: true, macSeen: sh ? sh.getRange('P1').getDisplayValue() : '', queued: q.length, pos: k < 0 ? 0 : k + 1 };
    }
  }
  return { ok: false, error: 'tindakan tak dikenali' };
}

/* ================= data store ================= */
/* 13 Dis 2026: rekod lebih besar dari satu sel (had Sheet 50,000) disambung ke sel json2..json5 dalam baris yang sama. Setiap sambungan
   bermula '~' supaya Sheet tak baca sebagai formula / nombor. Had baru ~240,000 aksara satu rekod; semua pembaca dapat rekod penuh macam biasa. */
const CELL = 49000, DATA_HEAD = ['path', 'json', 'updated', 'deleted', 'json2', 'json3', 'json4', 'json5'], MORE = 4;
function wide(sh, n) { const m = sh.getMaxColumns(); if (m < n) sh.insertColumnsAfter(m, n - m); return sh; }
function cut(t) {   // teks -> [sel pertama, '~sambungan', ...]; tak potong di tengah emoji
  const o = []; let i = 0;
  while (i < t.length || !o.length) { let e = Math.min(t.length, i + CELL); const c = t.charCodeAt(e - 1); if (e < t.length && c >= 0xD800 && c <= 0xDBFF) e--; o.push((o.length ? '~' : '') + t.slice(i, e)); i = e; }
  return o;
}
const joinCells = a => a.map(x => String(x === null || x === undefined ? '' : x)).map(x => x.charAt(0) === '~' ? x.slice(1) : x).join('');
function dataRows() {
  const sh = wide(sheet(DATA_TAB, DATA_HEAD), DATA_HEAD.length);
  const last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, DATA_HEAD.length).getValues().map((r, i) => ({ row: i + 2, p: String(r[0]), j: r[4] ? String(r[1]) + joinCells(r.slice(4)) : String(r[1]), u: Number(r[2]) || 0, del: r[3] === true || r[3] === 'TRUE' }));
}
function dataGet(path) { const r = dataRows().find(x => x.p === path && !x.del); return r ? JSON.parse(r.j) : null; }
function dataPut(path, data, rows) {
  if (!/^[A-Za-z0-9_\-.~:@+]+(\/[A-Za-z0-9_\-.~:@+]+)+$/.test(String(path))) throw new Error('path salah');
  const sh = wide(sheet(DATA_TAB, DATA_HEAD), DATA_HEAD.length);
  const json = data === null || data === undefined ? '' : JSON.stringify(data);
  const parts = cut(json);
  if (parts.length > MORE + 1) throw new Error('dokumen terlalu besar');
  let u = Date.now();
  rows = rows || dataRows(); let r = rows.find(x => x.p === path);
  const maxU = rows.reduce((m, x) => Math.max(m, x.u), 0);
  if (u <= maxU) u = maxU + 1;             // masa sentiasa naik, supaya pull tak terlepas
  const ext = parts.slice(1); while (ext.length < MORE) ext.push('');
  const vals = [[path, parts[0], u, json === ''].concat(ext)];
  if (!r) { r = { row: rows.reduce((m, x) => Math.max(m, x.row), 1) + 1, p: path }; rows.push(r); }
  if (r.row > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 50);
  sh.getRange(r.row, 1, 1, DATA_HEAD.length).setValues(vals);
  r.j = json; r.u = u; r.del = json === '';
  return u;
}
/* medan yang berubah sahaja: [[['a','b'], nilai]] = tetapkan, [[['a','b']]] = buang. Senarai (array) dianggap satu nilai */
function applyOps(d, ops) {
  const ob = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  if (!ob(d)) return null;
  ops.forEach(o => {
    const path = o[0].map(String); if (!path.length || path.indexOf('__proto__') >= 0) return;
    let t = d;
    for (let i = 0; i < path.length - 1; i++) { if (!ob(t[path[i]])) { if (o.length < 2) return; t[path[i]] = {}; } t = t[path[i]]; }
    if (o.length < 2) delete t[path[path.length - 1]]; else t[path[path.length - 1]] = o[1];
  });
  return d;
}

/* ================= baris Sheet (13 Dis 2026) =================
   row_write: tulis ke baris video yang BETUL. Setiap item: {row, id: {lajur: teks yang app nampak}, was: {lajur: teks}, sets: [[lajur mula, [nilai..]]]}.
   Baris tu bukan lagi video yang sama = cari satu-satunya baris yang padan; tiada / lebih dari satu = tak ditulis ('moved').
   was = nilai lama sel yang akan ditulis; dah berubah = tak ditulis ('changed'). */
const ROW_TABS = ['PRODUCTS', 'NON PRODUCT', 'JOBS'];
function rowTab(b) {
  if (ROW_TABS.indexOf(b.tab) < 0) throw new Error('tab tak dibenarkan');
  return SpreadsheetApp.getActive().getSheetByName(b.tab);
}
function rowWrite(b) {
  const sh = rowTab(b), all = sh.getDataRange().getDisplayValues(), n = x => String(x === null || x === undefined ? '' : x).replace(/\r\n/g, '\n').trim();
  const same = (row, id) => { const r = all[row - 1]; return !!r && Object.keys(id).every(c => n(r[c - 1]) === n(id[c])); };
  const res = (b.list || []).map(it => {
    const id = it.id || {}; let row = Number(it.row);
    if (!Object.keys(id).some(c => n(id[c]))) return { row: row, e: 'moved' };
    if (!same(row, id)) {
      const hit = []; for (let i = 1; i <= all.length; i++) if (same(i, id)) hit.push(i);
      if (hit.length !== 1) return { row: row, e: 'moved' };
      row = hit[0];
    }
    if (it.was && !Object.keys(it.was).every(c => n((all[row - 1] || [])[c - 1]) === n(it.was[c]))) return { row: row, e: 'changed' };
    (it.sets || []).forEach(x => sh.getRange(row, x[0], 1, x[1].length).setValues([x[1]]));
    return { row: row, ok: 1 };
  });
  return { ok: true, res: res };
}
/* row_new: Sheet sendiri pilih baris kosong selepas baris terakhir yang berisi (kotak tick kosong dikira kosong), dalam satu kunci.
   no = lajur nombor berturutan diisi sendiri (lajur 1). uniq {lajur: teks} = baris yang dah ada dipulangkan, tiada baris kedua. */
function rowNew(b) {
  const sh = rowTab(b), all = sh.getDataRange().getDisplayValues(), full = r => r.some(x => String(x).trim() !== '' && String(x).toUpperCase() !== 'FALSE');
  const first = b.tab === 'JOBS' ? 2 : 5, uq = b.uniq || null;
  let last = first - 1, no = 0;
  for (let i = first; i <= all.length; i++) {
    const r = all[i - 1];
    if (uq && Object.keys(uq).every(c => String(r[c - 1] || '').trim() === String(uq[c]).trim())) return { ok: true, row: i, no: r[0], dup: 1 };
    if (full(r)) { last = i; if (/^\d+$/.test(String(r[0]).trim()) && (b.tab !== 'PRODUCTS' || String(r[3]).trim() !== '')) no = Math.max(no, Number(r[0])); }
  }
  const out_ = [], list = b.list || [];
  let row = last + 1;
  if (b.gap && last >= first) row += Number(b.gap) || 0;
  if (row + list.length > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), row + list.length - sh.getMaxRows() + 20);
  list.forEach((sets, k) => {
    if (b.no) { no++; sh.getRange(row + k, 1).setValue(String(no)); }
    sets.forEach(x => sh.getRange(row + k, x[0], 1, x[1].length).setValues([x[1]]));
    out_.push({ row: row + k, no: b.no ? String(no) : '' });
  });
  return { ok: true, row: row, no: out_.length ? out_[0].no : '', rows: out_ };
}

/* ================= jobs ================= */
const JOB_HEAD = ['id', 'type', 'status', 'input', 'output', 'created', 'done', 'out2', 'out3', 'out4', 'out5'];
const jobObj = (r, row) => ({ row: row, id: String(r[0]), type: String(r[1]), status: String(r[2]), input: safe(r[3]), output: safe(r[7] ? String(r[4]) + joinCells(r.slice(7)) : r[4]), created: Number(r[5]) || 0, done: Number(r[6]) || 0 });
function jobSheet() { return wide(sheet(JOB_TAB, JOB_HEAD), JOB_HEAD.length); }
function jobList(status) {
  const sh = jobSheet(), last = sh.getLastRow();
  if (last < 2) return [];
  const st = sh.getRange(2, 3, last - 1, 1).getValues(), L = [];
  if (!status) return sh.getRange(2, 1, last - 1, JOB_HEAD.length).getValues().map((r, i) => jobObj(r, i + 2));
  st.forEach((r, i) => { if (String(r[0]) === status) L.push(i + 2); });   // baca status dulu, kemudian baris yang padan sahaja
  return L.map(row => jobObj(sh.getRange(row, 1, 1, JOB_HEAD.length).getValues()[0], row));
}
function jobOne(id) {
  const sh = jobSheet(), last = sh.getLastRow(); if (last < 2 || !id) return null;
  const ids = sh.getRange(2, 1, last - 1, 1).getValues(); let k = -1;
  for (let i = ids.length - 1; i >= 0; i--) if (String(ids[i][0]) === String(id)) { k = i; break; }
  return k < 0 ? null : jobObj(sh.getRange(k + 2, 1, 1, JOB_HEAD.length).getValues()[0], k + 2);
}
function jobSet(id, patch) {
  const j = jobOne(id);
  if (!j) return { ok: false, error: 'kerja tiada' };
  const sh = jobSheet();
  if (patch.input !== undefined && patch.input !== null) sh.getRange(j.row, 4).setValue(JSON.stringify(patch.input));
  if (patch.output !== undefined) {   // hasil panjang disambung ke sel sebelah, tak lagi dipotong di tengah
    let parts = cut(JSON.stringify(patch.output));
    if (parts.length > MORE + 1) { parts = [JSON.stringify({ error: 'Hasil terlalu panjang untuk disimpan' })]; patch.status = 'error'; }
    const ext = parts.slice(1); while (ext.length < MORE) ext.push('');
    sh.getRange(j.row, 5).setValue(parts[0]); sh.getRange(j.row, 8, 1, MORE).setValues([ext]);
  }
  if (patch.status) sh.getRange(j.row, 3).setValue(patch.status);   // status paling akhir: 'done' hanya selepas hasil tersimpan
  if (patch.done) sh.getRange(j.row, 7).setValue(patch.done);
  return { ok: true };
}

/* ================= calendar ================= */
function fmt(d) { return Utilities.formatDate(d, TZ, "yyyy-MM-dd'T'HH:mm:ss"); }
function parse(s) { return new Date(String(s).slice(0, 19) + '+08:00'); }
function calList(b) {
  const cal = CalendarApp.getDefaultCalendar();
  return cal.getEvents(parse(b.startTime), parse(b.endTime), { search: b.fullText || 'miracikcitstudio' })
    .filter(ev => String(ev.getDescription() || '').indexOf(CAL_MARK) >= 0 || !b.fullText)
    .map(ev => ({
      id: ev.getId(), summary: ev.getTitle(), description: ev.getDescription(), status: 'confirmed',
      start: ev.isAllDayEvent() ? { date: Utilities.formatDate(ev.getAllDayStartDate(), TZ, 'yyyy-MM-dd') } : { dateTime: fmt(ev.getStartTime()) }
    }));
}
function calSave(id, b) {
  const cal = CalendarApp.getDefaultCalendar();
  const s = parse(b.startTime), e = parse(b.endTime);
  let ev = id ? cal.getEventById(id) : null;
  if (ev) {
    ev.setTitle(b.summary || ''); ev.setDescription(b.description || '');
    if (b.allDay) ev.setAllDayDate(s); else ev.setTime(s, e);
  } else {
    ev = b.allDay ? cal.createAllDayEvent(b.summary || '', s, { description: b.description || '' })
                  : cal.createEvent(b.summary || '', s, e, { description: b.description || '' });
  }
  if (b.noRemind) { try { ev.removeAllReminders(); } catch (x) {} }   /* 24 Nov: jadual posting / deadline tanpa notifikasi */
  return { id: ev.getId() };
}

/* ================= helpers ================= */
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function withLock(fn) { const l = LockService.getScriptLock(); l.waitLock(25000); try { return fn(); } finally { l.releaseLock(); } }
function safe(v) { try { return v === '' ? null : JSON.parse(v); } catch (e) { return v; } }
function openSs(id, lim) { const a = SpreadsheetApp.getActive(); if (!id || id === a.getId()) return a; if (lim) throw new Error('Sheet ni bukan Sheet Studio'); return SpreadsheetApp.openById(id); }
function calMine(id) { const ev = CalendarApp.getDefaultCalendar().getEventById(id); return !ev || String(ev.getDescription() || '').indexOf(CAL_MARK) >= 0; }
function inStudio(f) {   // fail duduk dalam folder aset Studio / arkib listing (sampai 5 tingkat)
  let lv = [f.getParents()];
  for (let d = 0; d < 5 && lv.length; d++) { const nx = []; for (const ps of lv) while (ps.hasNext()) { const x = ps.next(); if (x.getName() === DRIVE_FOLDER || x.getName() === 'ARCHIVE PRODUCT LISTING') return true; nx.push(x.getParents()); } lv = nx; }
  return false;
}
function sheet(name, header) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.getRange(1, 1, 1, header.length).setValues([header]); sh.hideSheet(); }
  return sh;
}
function folder() {
  const it = DriveApp.getFoldersByName(DRIVE_FOLDER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(DRIVE_FOLDER);
}
function trimValues(v) {
  const outv = v.map(r => { let n = r.length; while (n > 0 && r[n - 1] === '') n--; return r.slice(0, n); });
  let m = outv.length; while (m > 0 && outv[m - 1].length === 0) m--;
  return outv.slice(0, m);
}

/** Jalankan sekali dari editor (butang Run) untuk beri kebenaran Drive dan Calendar. */
function izinkan() { folder(); CalendarApp.getDefaultCalendar().getName(); UrlFetchApp.fetch('https://www.google.com', { muteHttpExceptions: true }); return 'OK'; }
function drivePath(base, path, share) {
  let f;
  if (base === 'archive') { const it = DriveApp.getFoldersByName('ARCHIVE PRODUCT LISTING'); f = it.hasNext() ? it.next() : DriveApp.createFolder('ARCHIVE PRODUCT LISTING'); }
  else f = folder();
  path.forEach(n => { n = String(n); const it = f.getFoldersByName(n); f = it.hasNext() ? it.next() : f.createFolder(n); });
  if (share) f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return f.getId();
}
/* Tambah caption ke PRODUCTS ikut format sedia ada.
   Produk dah ada (b.start = baris produk): sisip satu baris VID di bawah produk tu dan naikkan TOTAL VID.
   Produk baru: dua baris di hujung (baris produk + baris link beli), selepas satu baris kosong. Format, checkbox
   dan senarai akaun disalin dari baris produk terakhir. */
function productAdd(b) {
  const sh = SpreadsheetApp.getActive().getSheetByName('PRODUCTS');
  const last = sh.getLastRow(), W = 20;
  const vals = sh.getRange(1, 1, last, W).getValues();
  const caption = String(b.caption || '').trim(); if (!caption) return { ok: false, error: 'caption kosong' };
  const tmpl = 'TT: \n\nIG: \n\nFB: \n\nSV: ';
  const F = [false, false, false, false, false, false, false, false];
  const copyFmt = (from, to) => {
    [SpreadsheetApp.CopyPasteType.PASTE_FORMAT, SpreadsheetApp.CopyPasteType.PASTE_DATA_VALIDATION, SpreadsheetApp.CopyPasteType.PASTE_CONDITIONAL_FORMATTING]
      .forEach(t => sh.getRange(from, 1, 1, W).copyTo(sh.getRange(to, 1, 1, W), t, false));
  };
  if (b.start) {
    const st = Number(b.start); if (String(vals[st - 1][3]).trim() === '') return { ok: false, error: 'baris produk tak sah' };
    let end = st, maxVid = Number(vals[st - 1][4]) || 0;
    for (let r = st + 1; r <= last; r++) { const row = vals[r - 1]; if (String(row[3]).trim() !== '' || String(row[4]).trim() === '') break; end = r; maxVid = Math.max(maxVid, Number(row[4]) || 0); }
    sh.insertRowAfter(end); copyFmt(end, end + 1);
    sh.getRange(end + 1, 5, 1, 13).setValues([[maxVid + 1, caption].concat(F, ['', '', tmpl])]);
    sh.getRange(st, 4).setValue((Number(vals[st - 1][3]) || 0) + 1);
    return { ok: true, row: end + 1, vid: maxVid + 1, no: vals[st - 1][0] };
  }
  let maxNo = 0, lastProd = 0;
  vals.forEach((r, i) => { const n = Number(r[0]); if (n && String(r[3]).trim() !== '') { maxNo = Math.max(maxNo, n); lastProd = i + 1; } });
  const row = last + 2, no = maxNo + 1;
  copyFmt(lastProd, row); copyFmt(lastProd, row + 1);
  sh.getRange(row, 1, 1, 17).setValues([[no, String(b.name || '').toUpperCase(), String(b.shopee || ''), 1, 1, caption].concat(F, ['', '', tmpl])]);
  sh.getRange(row + 1, 1, 1, 17).setValues([['', b.shopee ? '✅ Beli di Shopee: ' + b.shopee + (b.tt ? '\n✅ Beli di Tiktok: ' + b.tt : '') : '', String(b.tt || ''), '', ''].concat(['', '', '', '', '', '', '', '', '', '', '', ''])]);
  sh.getRange(row + 1, 7, 1, 10).clearDataValidations();
  return { ok: true, row: row, vid: 1, no: no };
}
function countFiles(f) { let n = 0; const fi = f.getFiles(); while (fi.hasNext()) { fi.next(); n++; } const fo = f.getFolders(); while (fo.hasNext()) n += countFiles(fo.next()); return n; }
