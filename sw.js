/* Simpan app dalam phone supaya boleh dibuka tanpa internet. Data sendiri disimpan oleh runtime.js. */
const V = '2026.12.19-12';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-180.png'];
const SHELL = 'studio-' + V, SC = self.registration.scope, NET_MS = 3000;
/* Fasa 1B: precache shell Studio + editor. Senarai fail dibaca dari HTML sendiri (index.html guna ?v=<versi>, editor.html guna ?v=<hash isi>),
   jadi kunci cache sentiasa sama dengan apa yang page minta dan fail lapuk tak boleh terhidang. Semua diambil terus dari rangkaian (cache: 'reload'). */
const PAGES = [['index.html', ''], ['editor/editor.html', 'editor/v/x/'], ['editor/index.html', 'editor/']];
const EXTRA = ['editor/manifest.webmanifest', 'icons/editor-180.png', 'icons/editor-192.png', 'img/nav/t-to-shoot.webp', 'img/nav/t-new.webp', 'img/nav/i-screenshot.webp', 'img/nav/i-idea.webp', 'img/nav/i-star.webp', 'img/nav/jobs.webp', 'img/nav/editor.webp', 'img/nav/published.webp', 'img/nav/home.webp', 'img/nav/shoot.webp', 'img/nav/video.webp', 'img/nav/photo.webp', 'img/nav/post.webp', 'img/nav/vo.webp', 'img/nav/s-aied.webp', 'img/nav/s-caption.webp', 'img/nav/s-footage.webp', 'img/nav/s-guides.webp', 'img/nav/s-ideas.webp', 'img/nav/s-insight.webp', 'img/nav/s-inspiration.webp', 'img/nav/s-kalendar.webp', 'img/nav/s-kit.webp', 'img/nav/s-media-kit.webp', 'img/nav/s-pertama.webp', 'img/nav/s-plans.webp', 'img/nav/s-pov.webp', 'img/nav/s-reference.webp', 'img/nav/s-tests.webp', 'img/nav/s-tracker.webp', 'img/nav/s-transcribe.webp', 'img/nav/s-youtube.webp', 'img/nav/cover-proj.webp', 'img/nav/t-vo.webp', 'img/nav/t-start-edit.webp', 'img/nav/t-draft.webp', 'img/nav/t-open-video.webp', 'img/nav/t-post.webp', 'img/nav/t-photo-post.webp', 'img/nav/t-upload.webp', 'img/nav/t-upload-vo.webp', 'img/ted/make-new.webp', 'img/ted/pill-start.webp', 'img/ted/pill-turn.webp', 'img/ted/pill-work.webp', 'img/ted/row-approved.webp', 'img/ted/row-check.webp', 'img/ted/row-done.webp', 'img/ted/row-draft.webp', 'img/ted/row-open.webp', 'img/ted/row-storyboard.webp', 'img/ted/sq-dr.webp', 'img/ted/sq-fn.webp', 'img/ted/sq-ft.webp', 'img/ted/sq-os.webp', 'img/ted/sq-sb.webp', 'img/ted/sq-vo.webp', 'img/edst/tab-draft.webp', 'img/edst/tab-storyboard.webp', 'img/edst/tab-footage.webp', 'img/edst/check.webp', 'img/edst/working.webp', 'img/edst/start-edit.webp', 'img/edst/start.webp', 'img/edst/approved.webp', 'img/edst/done.webp', 'img/edst/final.webp', 'img/edst/your-turn.webp', 'img/edst/to-approve.webp', 'img/edapp/logo.webp', 'img/edapp/tab-draft.webp', 'img/edapp/tab-storyboard.webp', 'img/edapp/tab-footage.webp'];
async function precache() {
  const c = await caches.open(SHELL);
  await c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })));   // wajib: gagal = versi lama terus dipakai
  const grab = async url => { try { const r = await fetch(new Request(url, { cache: 'reload' })); if (r.ok) await c.put(url, r.clone()); return r.ok ? r : null; } catch (e) { return null; } };
  const urls = new Set(EXTRA.map(u => SC + u));
  await Promise.all(PAGES.map(async ([page, base]) => {
    const r = await grab(SC + page); if (!r) return;
    (await r.text()).replace(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^"]+)"/g, (m, u) => { try { const x = new URL(u, SC + base); x.hash = ''; if (x.href.startsWith(SC)) urls.add(x.href); } catch (e) {} return m; });
  }));
  await Promise.all([...urls].map(grab));   // selebihnya: cuba sebaik mungkin
}
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(precache()); });   // versi baru terus aktif (editor PWA perlukan laluan terbaru)
/* 13 Dis 2026: buang HANYA cangkerang versi lama. Video yang dah diambil ke phone (ready-vid, trial-vid, vo-prev, ed-*) kekal bila Studio update.
   Cangkerang versi sebelum ini disimpan satu pusingan: halaman lama yang masih terbuka dapat fail versinya sendiri bila internet putus */
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k === 'ed-mk1' || (k.startsWith('studio-') && k !== SHELL && k !== ks.filter(x => x.startsWith('studio-') && x !== SHELL).pop())).map(k => caches.delete(k)))).then(() => self.clients.claim())); });

/* ---- Editor reel PWA: editor/v/<id>/<fail> dihidang dari Google Drive (manifest dari ed-boot.js), disimpan dalam cache phone ----
   Media v2 (3 Dis 2026, Mira: "footage masuk editor lambat, dah play lama tapi gambar tak keluar").
   Punca yang diukur: iPhone / Safari minta video sebagai SATU julat tertutup (bytes=0-<hujung fail>), dan versi lama hanya menjawab selepas
   SEMUA keping julat tu siap dimuat turun (proxy 19 MB = 18 s dalam kes terbaik, jauh lebih lama bila Apps Script tersangkut).
   Sekarang:
     - fail dipecah ikut BAHAGIAN 2 MB (PS). Cache 'ed-media': edc/<id Drive>/meta = {size, n, type}, edc/<id Drive>/<i>.<k> = bahagian ke-k dalam keping ke-i.
       Keping 8 MB format lama (edc/<id>/<i>) terus dibaca; format paling lama (edm/<id> = satu blob) kekal macam dulu.
     - jawapan DIALIRKAN (ReadableStream): bahagian pertama sampai = video dapat bait, tak tunggu yang lain. Julat yang semuanya dah ada dalam phone
       dijawab sebagai Blob macam dulu (laluan yang dah terbukti di iPhone).
     - giliran ikut keutamaan: 0 = diminta video sekarang, 2 = isi baki fail ni, 3 = panaskan video lain. Paling banyak EDBG panggilan latar serentak.
     - panggilan Apps Script yang lambat lebih HEDGE ms dihantar sekali lagi (yang pertama siap menang); gagal = cuba 3 kali.
     - 'edstat' = berapa bait dah ada dalam phone (loader peratus dalam editor); 'edlog' = rekod permintaan [ms, fail, a, b, c | s | b, ms ke bait pertama, vid]; 'edmode' = suis aliran (stream 0 = cara lama). */
const ED = {}, EDIN = {}, EDI = {}, EDFULL = {}, EDMIG = {}, EDHV = {}, EDSC = {};
const CS = 8000000, PS = 2000000, PPC = CS / PS;
const EDBG = 4, EDTOP = 12, AHEAD = 3, HEDGE = 9000, EDT0 = Date.now();
const EDST = { calls: 0, hedge: 0, retry: 0, fail: 0, stream: 0, blob: 0, noput: 0 }, EDLOG = [];
const EDMODE = { stream: true };
const edModeP = caches.open('ed-meta').then(c => c.match('/edmode')).then(r => r ? r.json() : null).then(j => { if (j && j.stream === false) EDMODE.stream = false; }).catch(() => {});
const MIME = { mp4: 'video/mp4', mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', json: 'application/json', svg: 'image/svg+xml' };
const edType = name => MIME[(name.split('.').pop() || '').toLowerCase()] || 'application/octet-stream';
const edKey = id => SC + 'edc/' + encodeURIComponent(id);
self.addEventListener('message', e => {
  const d = e.data || {}, back = v => { if (e.ports[0]) e.ports[0].postMessage(v); };
  if (d.t === 'edping') { back('ed1'); return; }   // pintu masuk editor: sw ni kenal laluan editor/v/
  if (d.t === 'edclean') { e.waitUntil(edClean(d.keep || [], d.vids || []).catch(() => -1).then(back)); return; }
  /* 1 Dis 2026: panaskan video LAIN di belakang (bahagian lain produk yang sama) supaya dah ada dalam phone bila dibuka.
     Satu fail pada satu masa melalui giliran edQ, keutamaan paling rendah, jadi tak berebut dengan video yang sedang dibuka. Manifest disimpan hanya kalau belum ada. */
  if (d.t === 'edwarm') { e.waitUntil(edWarm(d).catch(() => 0).then(back)); return; }
  if (d.t === 'edstat') { e.waitUntil(edStat(d).catch(() => null).then(back)); return; }
  if (d.t === 'edlog') { back({ st: EDST, log: EDLOG.slice(-30), mode: EDMODE.stream ? 1 : 0, up: Date.now() - EDT0 }); return; }
  if (d.t === 'edmode') {
    EDMODE.stream = d.stream !== false && d.stream !== 0;
    e.waitUntil(caches.open('ed-meta').then(c => c.put('/edmode', new Response(JSON.stringify({ stream: EDMODE.stream, at: Date.now() })))).catch(() => {}).then(() => back(EDMODE.stream ? 1 : 0)));
    return;
  }
  if (d.t !== 'edman') return;
  ED[d.vid] = d;
  e.waitUntil(caches.open('ed-meta').then(c => c.put('/edmeta/' + encodeURIComponent(d.vid), new Response(JSON.stringify(d)))).then(() => back('ok')));
});
async function edMeta(vid) {
  if (ED[vid]) return ED[vid];
  const r = await (await caches.open('ed-meta')).match('/edmeta/' + encodeURIComponent(vid));
  if (r) return (ED[vid] = await r.json());
  for (let i = 0; i < 40 && !ED[vid]; i++) await new Promise(ok => setTimeout(ok, 250));   // fail awal (cth watermark) tunggu manifest dari ed-boot.js
  return ED[vid] || null;
}
/* uji localhost: seluruh fail dari devserver, tak disimpan */
async function edLocal(vid, rest, type) {
  const r = await fetch(SC + 'edlocal/' + encodeURIComponent(vid) + '/' + rest); if (!r.ok) throw new Error('local ' + r.status);
  return new Blob([await r.arrayBuffer()], { type });
}
/* satu panggilan Apps Script ed_chunk (akses rawak ikut start). Diukur 3 Dis: ~3 s walaupun 2 bait, 2 MB = 5 hingga 6 s, kadang 17 hingga 25 s. */
async function edGet(meta, id, start, len, signal) {
  EDST.calls++;
  const r = await fetch(meta.api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow', signal,
    body: JSON.stringify({ action: 'ed_chunk', code: meta.code, id, start, len }) });
  const j = await r.json();
  if (!j.ok) throw new Error(j.error || 'ed_chunk');
  const bin = atob(j.b64 || ''), u8 = new Uint8Array(bin.length);
  for (let k = 0; k < bin.length; k++) u8[k] = bin.charCodeAt(k);
  return { u8, total: Number(j.total) || 0 };
}
/* panggilan lambat lebih HEDGE ms: hantar satu lagi, yang pertama siap menang, yang kalah dibatalkan. Setiap panggilan dimatikan selepas 45 s. */
function edRace(meta, id, start, len) {
  return new Promise((res, rej) => {
    const acs = []; let done = false, left = 0, tm = 0;
    const fin = (ok, v) => { if (done) return; done = true; clearTimeout(tm); acs.forEach(a => { try { a.abort(); } catch (e) {} }); ok ? res(v) : rej(v); };
    const go = () => {
      const ac = new AbortController(); acs.push(ac); left++;
      const kill = setTimeout(() => { try { ac.abort(); } catch (e) {} }, 45000);
      edGet(meta, id, start, len, ac.signal).then(v => { clearTimeout(kill); fin(true, v); }, err => { clearTimeout(kill); if (--left === 0) fin(false, err); });
    };
    go(); tm = setTimeout(() => { if (!done) { EDST.hedge++; go(); } }, HEDGE);
  });
}
async function edGetH(meta, id, start, len) {
  let last;
  for (let t = 0; t < 3; t++) {
    try { return await edRace(meta, id, start, len); }
    catch (err) { last = err; EDST.retry++; await new Promise(ok => setTimeout(ok, 700 * (t + 1))); }
  }
  EDST.fail++; throw last;
}
/* giliran: kerja keutamaan 0 (diminta sekarang) jalan dulu dan boleh sampai EDTOP serentak; kerja latar paling banyak EDBG serentak */
const EDQ = []; let edRun = 0, edSeq = 0;
function edPump() {
  for (;;) {
    if (!EDQ.length) return;
    EDQ.sort((a, b) => a.pr - b.pr || a.s - b.s);
    if (edRun >= (EDQ[0].pr === 0 ? EDTOP : EDBG)) return;
    const j = EDQ.shift(); j.on = true; edRun++;
    j.fn().then(j.res, j.rej).then(() => { edRun--; edPump(); });
  }
}
function edSched(pr, fn) {
  const j = { pr, fn, s: edSeq++, on: false };
  j.p = new Promise((res, rej) => { j.res = res; j.rej = rej; });
  EDQ.push(j); edPump();
  return j;
}
const edLen = (info, i) => Math.min(CS, info.size - i * CS);
const edPLen = (info, p) => Math.max(0, Math.min(PS, info.size - p * PS));
const edNP = info => Math.ceil(info.size / PS);
async function edSetInfo(cache, K, total, type) {
  const old = EDI[K];
  if (old && old.size === total) return old;
  if (old) {   // fail di Drive dah berubah saiz: buang semua yang lama
    for (let j = 0; j < old.n; j++) { await cache.delete(K + '/' + j); for (let k = 0; k < PPC; k++) await cache.delete(K + '/' + j + '.' + k); }
    delete EDFULL[K]; delete EDHV[K];
  }
  const info = EDI[K] = { size: total, n: Math.ceil(total / CS), type };
  await cache.put(K + '/meta', new Response(JSON.stringify(info), { headers: { 'Content-Type': 'application/json' } })).catch(() => {});
  return info;
}
/* apa yang dah ada dalam phone untuk fail ni: satu bait setiap bahagian (0 tiada, 1 bahagian, 2 dalam keping 8 MB format lama) */
function edScan(cache, K, info) {
  const np = edNP(info);
  if (EDHV[K] && EDHV[K].length === np) return Promise.resolve(EDHV[K]);
  return (EDSC[K] = EDSC[K] || (async () => {
    const hv = new Uint8Array(np);
    for (let i = 0; i < info.n; i++) {
      const full = await cache.match(K + '/' + i);
      for (let k = 0; k < PPC && i * PPC + k < np; k++) hv[i * PPC + k] = full ? 2 : (await cache.match(K + '/' + i + '.' + k)) ? 1 : 0;
    }
    if (EDHV[K] && EDHV[K].length === np) for (let p = 0; p < np; p++) if (EDHV[K][p] && !hv[p]) hv[p] = EDHV[K][p];
    return (EDHV[K] = hv);
  })().finally(() => { delete EDSC[K]; }));
}
/* bahagian ke-p dari cache (saiz disemak), atau null */
async function edHit(cache, K, info, p) {
  const i = Math.floor(p / PPC), k = p % PPC, want = edPLen(info, p);
  const a = await cache.match(K + '/' + i + '.' + k);
  if (a) { const b = await a.blob(); if (b.size === want) return b; }
  const c = await cache.match(K + '/' + i);
  if (c) { const b = await c.blob(); if (b.size === edLen(info, i)) return b.slice(k * PS, k * PS + want, info.type); }
  return null;
}
/* bahagian ke-p: dari cache kalau ada, kalau tak muat turun (satu muat turun sahaja walau diminta serentak; permintaan lebih penting menaikkan giliran) dan simpan */
function edPiece(cache, K, meta, id, p, type, pr) {
  const key = K + '#' + p, cur = EDIN[key];
  if (cur) { if (pr < cur.st.pr) { cur.st.pr = pr; const j = cur.st.j; if (j && !j.on) { j.pr = pr; edPump(); } } return cur.run; }
  const st = { pr, j: null };
  const run = (async () => {
    if (EDI[K]) {
      if (p >= edNP(EDI[K])) return new Blob([], { type });
      const hit = await edHit(cache, K, EDI[K], p); if (hit) { if (EDHV[K] && !EDHV[K][p]) EDHV[K][p] = 1; return hit; }
      if (EDHV[K]) EDHV[K][p] = 0;
    }
    st.j = edSched(st.pr, () => edGetH(meta, id, p * PS, PS));
    const { u8, total } = await st.j.p;
    const info = await edSetInfo(cache, K, total, type);
    if (u8.length !== edPLen(info, p)) throw new Error('bahagian tak lengkap');
    const b = new Blob([u8], { type });
    if (u8.length) {
      const ok = await cache.put(K + '/' + Math.floor(p / PPC) + '.' + (p % PPC), new Response(b, { headers: { 'Content-Type': type } })).then(() => true, () => false);   // storan penuh: tetap hidang dari memori
      if (!ok) EDST.noput++; else if (EDHV[K] && p < EDHV[K].length && !EDHV[K][p]) EDHV[K][p] = 1;
    }
    return b;
  })();
  const rec = EDIN[key] = { run, st }, done = () => { if (EDIN[key] === rec) delete EDIN[key]; };
  run.then(done, done);
  return run;
}
async function edInfo(cache, K, meta, id, type, pr, big) {
  if (EDI[K]) return EDI[K];
  const r = await cache.match(K + '/meta');
  if (r) return (EDI[K] = await r.json());
  if (big) for (let p = 1; p < PPC; p++) edPiece(cache, K, meta, id, p, type, pr).catch(() => {});   // saiz belum diketahui: proxy.mp4 hampir pasti lebih 2 MB, mula 4 bahagian serentak (fail kecil lain: satu panggilan sahaja)
  await edPiece(cache, K, meta, id, 0, type, pr);   // bahagian pertama beritahu saiz fail
  return EDI[K];
}
/* isi baki fail di belakang (keutamaan 2, EDBG serentak); permintaan sebenar dari video sentiasa didahulukan */
function edFill(cache, K, meta, id, type) {
  if (EDFULL[K]) return null;
  EDFULL[K] = 1;
  return (async () => {
    try {
      const info = EDI[K], hv = await edScan(cache, K, info), js = [];
      for (let p = 0; p < hv.length; p++) if (!hv[p]) js.push(edPiece(cache, K, meta, id, p, type, 2));
      await Promise.all(js); EDFULL[K] = hv.every(x => x) ? 2 : 3;   // 3 = ada bahagian tak dapat disimpan (storan penuh): jangan ulang muat turun, hidang ikut permintaan
    } catch (e) { delete EDFULL[K]; }   // cuba lagi pada permintaan seterusnya
  })();
}
/* format lama (satu blob) -> keping. Blob lama hanya dibuang selepas semua keping + meta selamat disimpan. */
function edMigrate(cache, K, oldKey, blob, type) {
  if (EDMIG[K]) return null;
  return (EDMIG[K] = (async () => {
    const info = { size: blob.size, n: Math.ceil(blob.size / CS), type };
    try {
      for (let i = 0; i < info.n; i++) await cache.put(K + '/' + i, new Response(blob.slice(i * CS, (i + 1) * CS, type), { headers: { 'Content-Type': type } }));
      await cache.put(K + '/meta', new Response(JSON.stringify(info), { headers: { 'Content-Type': 'application/json' } }));
      EDI[K] = info; EDFULL[K] = 2; delete EDHV[K];
      await cache.delete(oldKey);
    } catch (e) { for (let i = 0; i < info.n; i++) await cache.delete(K + '/' + i).catch(() => {}); }   // gagal (cth storan penuh): kekal guna blob lama
    delete EDMIG[K];
  })());
}
function edRange(req, size) {
  const mm = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
  if (!mm || (mm[1] === '' && mm[2] === '')) return { a: 0, b: size - 1, full: true };
  if (mm[1] === '') return { a: Math.max(0, size - Number(mm[2])), b: size - 1 };
  const a = Number(mm[1]), open = mm[2] === '';
  return { a, b: open ? size - 1 : Math.min(Number(mm[2]), size - 1), open };
}
function edReply(body, r, size, type) {
  if (r.full) return new Response(body, { headers: { 'Content-Type': type, 'Content-Length': String(size), 'Accept-Ranges': 'bytes' } });
  return new Response(body, { status: 206, headers: { 'Content-Type': type, 'Content-Range': `bytes ${r.a}-${r.b}/${size}`, 'Content-Length': String(r.b - r.a + 1), 'Accept-Ranges': 'bytes' } });
}
const ed416 = size => new Response('', { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
function edNote(vid, rest, r, how, t0) {
  const row = [t0 - EDT0, rest.slice(-14), r.a, r.b, how, -1, vid];
  if (EDLOG.length >= 60) EDLOG.shift(); EDLOG.push(row);
  return () => { if (row[5] < 0) row[5] = Date.now() - t0; };
}
/* julat a..b sebagai aliran: bahagian dihantar sebaik sampai, AHEAD bahagian seterusnya dimuat turun serentak. Pembaca berhenti (video seek / tutup) = berhenti minta. */
function edStream(e, cache, K, meta, id, type, r, first) {
  let p = Math.floor(r.a / PS), off = r.a, dead = false, fin;
  const last = Math.floor(r.b / PS), ended = new Promise(ok => { fin = ok; });
  e.waitUntil(ended);
  return new ReadableStream({
    async pull(ctl) {
      try {
        const cur = edPiece(cache, K, meta, id, p, type, 0);   // yang diperlukan sekarang masuk giliran dulu, kemudian yang di depan
        for (let q = p + 1; q <= Math.min(last, p + AHEAD - 1); q++) edPiece(cache, K, meta, id, q, type, 0).catch(() => {});
        const blob = await cur;
        if (dead) return;
        const s = off - p * PS, t = Math.min(r.b - p * PS + 1, blob.size);
        if (t <= s) throw new Error('bahagian kosong');
        const u8 = new Uint8Array(await blob.slice(s, t).arrayBuffer());
        if (dead) return;
        off += u8.length; p++; first();
        ctl.enqueue(u8);
        if (off > r.b) { ctl.close(); fin(); }
      } catch (err) { fin(); if (!dead) { try { ctl.error(err); } catch (x) {} } }
    },
    cancel() { dead = true; fin(); }
  });
}
async function edMedia(e, vid, rest) {
  const req = e.request, meta = await edMeta(vid), t0 = Date.now();
  const id = meta && meta.files && meta.files[rest];
  if (!id) return new Response('tiada', { status: 404 });
  const type = edType(rest);
  if (meta.local) {
    const lk = 'L-' + vid + '/' + rest;
    const blob = await (EDIN[lk] = EDIN[lk] || edLocal(vid, rest, type).finally(() => { delete EDIN[lk]; }));
    const r = edRange(req, blob.size);
    if (!r.full && (r.a >= blob.size || r.b < r.a)) return ed416(blob.size);
    return edReply(r.full ? blob : blob.slice(r.a, r.b + 1, type), r, blob.size, type);
  }
  const cache = await caches.open('ed-media');
  const K = edKey(id), oldKey = SC + 'edm/' + encodeURIComponent(id);
  if (!EDI[K] && !(await cache.match(K + '/meta'))) {
    const old = await cache.match(oldKey);
    if (old) {   // format lama: hidang macam dulu, pindah ke keping di belakang
      const blob = await old.blob(), r = edRange(req, blob.size);
      const mg = edMigrate(cache, K, oldKey, blob, type); if (mg) e.waitUntil(mg);
      if (!r.full && (r.a >= blob.size || r.b < r.a)) return ed416(blob.size);
      return edReply(r.full ? blob : blob.slice(r.a, r.b + 1, type), r, blob.size, type);
    }
  }
  await edModeP;
  const info = await edInfo(cache, K, meta, id, type, 0, rest === 'proxy.mp4'), size = info.size;
  const r = edRange(req, size);
  if (!r.full && (r.a >= size || r.b < r.a)) return ed416(size);
  if (!size) return edReply(new Blob([], { type }), r, 0, type);
  const hv = await edScan(cache, K, info);
  const fill = edFill(cache, K, meta, id, type); if (fill) e.waitUntil(fill);
  const p0 = Math.floor(r.a / PS);
  let have = true; for (let p = p0; p <= Math.floor(r.b / PS); p++) if (!hv[p]) { have = false; break; }
  if (!have && EDMODE.stream && typeof ReadableStream === 'function') {
    EDST.stream++;
    return edReply(edStream(e, cache, K, meta, id, type, r, edNote(vid, rest, r, 's', t0)), r, size, type);
  }
  /* semuanya dah ada dalam phone (atau aliran dimatikan): satu Blob macam dulu. Aliran mati + Range terbuka (bytes=a-) = jawab sampai hujung keping 8 MB sahaja. */
  if (!have && r.open) r.b = Math.min(r.b, (Math.floor(r.a / CS) + 1) * CS - 1);
  const first = edNote(vid, rest, r, have ? 'c' : 'b', t0), parts = [];
  if (!have) for (let p = p0; p <= Math.floor(r.b / PS); p++) edPiece(cache, K, meta, id, p, type, 0).catch(() => {});   // mula semua serentak, kumpul ikut susunan
  for (let p = p0; p <= Math.floor(r.b / PS); p++) {
    const b = await edPiece(cache, K, meta, id, p, type, 0), s = Math.max(r.a - p * PS, 0), t = Math.min(r.b - p * PS + 1, PS);
    parts.push(s === 0 && t >= b.size ? b : b.slice(s, t, type));
  }
  EDST.blob++; first();
  return edReply(new Blob(parts, { type }), r, size, type);
}
let edQ = Promise.resolve();
async function edWarm(d) {
  if (!d.vid || !d.files || d.local) return 0;
  const mc = await caches.open('ed-meta'), mk = '/edmeta/' + encodeURIComponent(d.vid);
  if (!ED[d.vid] && !(await mc.match(mk))) { ED[d.vid] = { t: 'edman', vid: d.vid, files: d.files, local: false, code: d.code, api: d.api }; await mc.put(mk, new Response(JSON.stringify(ED[d.vid]))); }
  const meta = await edMeta(d.vid), cache = await caches.open('ed-media'); let n = 0;
  for (const name of d.names || []) {
    const id = meta && meta.files && meta.files[name]; if (!id) continue;
    const type = edType(name), K = edKey(id);
    if (EDFULL[K]) continue;
    await (edQ = edQ.then(async () => {
      try { const info = await edInfo(cache, K, meta, id, type, 3, name === 'proxy.mp4'), hv = await edScan(cache, K, info); for (let p = 0; p < hv.length; p++) if (!hv[p]) await edPiece(cache, K, meta, id, p, type, 3); if (!EDFULL[K]) EDFULL[K] = 2; n++; } catch (e) {}
    }));
  }
  return n;
}
/* berapa bait setiap fail dah ada dalam phone. Tak memuat turun apa-apa: fail yang belum pernah diminta = size 0. */
async function edStat(d) {
  const meta = await edMeta(d.vid), cache = await caches.open('ed-media'), files = {};
  for (const name of d.names || []) {
    const id = meta && meta.files && meta.files[name]; if (!id) continue;
    if (meta.local) { files[name] = { size: 1, have: 1 }; continue; }
    const K = edKey(id);
    let info = EDI[K]; if (!info) { const r = await cache.match(K + '/meta'); if (r) info = EDI[K] = await r.json(); }
    if (!info) { files[name] = { size: 0, have: 0, old: (await cache.match(SC + 'edm/' + encodeURIComponent(id))) ? 1 : 0 }; continue; }
    const hv = await edScan(cache, K, info); let have = 0;
    for (let p = 0; p < hv.length; p++) if (hv[p]) have += edPLen(info, p);
    files[name] = { size: info.size, have };
  }
  return { files, mode: EDMODE.stream ? 1 : 0, q: EDQ.length, run: edRun, hedge: EDST.hedge, retry: EDST.retry, fail: EDST.fail, noput: EDST.noput };
}
/* buang media projek yang dah final / published / tiada lagi. keep = id Drive yang masih diguna, vids = projek yang masih diedit (dari page). */
async function edClean(keep, vids) {
  if (!keep.length) return 0;
  const ok = new Set(keep.map(String)), c = await caches.open('ed-media'); let n = 0;
  for (const r of await c.keys()) {
    const m = new URL(r.url).pathname.match(/\/ed[mc]\/([^/]+)/);
    if (!m || ok.has(decodeURIComponent(m[1]))) continue;
    await c.delete(r); n++;
    const K = SC + 'edc/' + m[1]; delete EDI[K]; delete EDFULL[K]; delete EDHV[K];
  }
  const vs = new Set(vids.map(String)), mc = await caches.open('ed-meta');
  for (const r of await mc.keys()) {
    const pn = new URL(r.url).pathname; if (!pn.startsWith('/edmeta/')) continue;   // '/edmode' (suis aliran) bukan rekod projek
    const vid = decodeURIComponent(pn.split('/').pop());
    if (!vs.has(vid)) { await mc.delete(r); delete ED[vid]; }
  }
  return n;
}

/* ---- fetch biasa: rangkaian dulu; kalau lebih NET_MS (atau offline) guna cache, rangkaian tetap kemas kini cache di belakang ---- */
function netFirst(e, req, key, o) {
  const open = caches.open(SHELL);
  const net = fetch(req).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(open.then(x => x.put(key, c)).catch(() => {})); } return r; });
  e.waitUntil(net.catch(() => {}));
  const cached = async () => {
    const c = await open;
    return (await c.match(key)) || (o.same && await caches.match(key)) || (o.same && await c.match(key, { ignoreSearch: true })) || (o.nav && await c.match(SC + o.nav)) || null;   // index.html hanya untuk navigasi
  };
  return new Promise((res, rej) => {
    let done = false;
    const t = setTimeout(() => cached().then(c => { if (c && !done) { done = true; res(c); } }), NET_MS);
    net.then(async r => {
      // 3 Dis: guna cache jika pelayan gagal.
      clearTimeout(t); if (done) return;
      const c = r.status >= 500 && r.status < 600 ? await cached().catch(() => null) : null;
      if (!done) { done = true; res(c || r); }
    },
      err => { clearTimeout(t); if (done) return; cached().then(c => { if (done) return; done = true; c ? res(c) : rej(err); }); });
  });
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  const em = e.request.method === 'GET' && u.origin === location.origin && u.pathname.match(/\/editor\/v\/([^/]+)\/(.*)$/);
  if (em) {
    const vid = decodeURIComponent(em[1]), rest = decodeURIComponent(em[2]);
    if (rest === '' || rest === 'index.html') { const shell = SC + 'editor/editor.html'; e.respondWith(netFirst(e, new Request(shell, { cache: 'no-cache' }), shell, {})); }
    else e.respondWith(edMedia(e, vid, rest).catch(err => new Response(String(err && err.message || err), { status: 502 })));
    return;
  }
  if (e.request.method !== 'GET' || u.hostname === 'script.google.com' || u.hostname.endsWith('googleusercontent.com') && u.pathname.startsWith('/macros')) return;
  const same = u.origin === location.origin;
  const font = u.hostname.includes('fonts.g') || u.hostname === 'cdnjs.cloudflare.com';
  if (!same && !font) return;
  // fail editor sentiasa semak semula (elak HTTP cache lama)
  const ed = same && u.pathname.includes('/editor/');
  const nav = e.request.mode === 'navigate' && same ? (/\/editor\/$|\/editor\/index\.html$/.test(u.pathname) ? 'editor/index.html' : 'index.html') : '';
  e.respondWith(netFirst(e, ed ? new Request(e.request, { cache: 'no-cache' }) : e.request, e.request, { same, nav }));
});

/* 25 Nov 2026: notifikasi draf siap (Web Push dari worker Mac mini) */
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.showNotification(d.title || 'Miracikcit Studio', { body: d.body || '', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'ed-' + (d.vid || ''), data: { vid: d.vid || '' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const vid = (e.notification.data || {}).vid, u = self.registration.scope + (vid ? 'editor/?v=' + encodeURIComponent(vid) : '');
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => { const c = cs.find(x => 'focus' in x); return c ? c.focus() : self.clients.openWindow(u); }));
});
