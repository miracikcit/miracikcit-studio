/* Miracikcit Studio runtime: ganti window.claude (artifact) dengan Apps Script dalam Sheet CONTENT 2026.
   Data: tab STUDIO_DATA (sync semua device, simpan offline dalam peranti, hantar bila online semula).
   Sheets + Calendar + Drive: melalui Apps Script.  AI Ideas: Claude dalam Mac mini (guna usage Claude Mira). */
(function () {
  const API = window.STUDIO_CONFIG.api;
  const LS = k => 'mstudio:' + k;
  const lsGet = (k, d) => { try { const v = localStorage.getItem(LS(k)); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(LS(k), JSON.stringify(v)); return true; } catch (e) { return false; } };
  let CODE = location.hostname === 'localhost' ? 'mac-mini-dev' : lsGet('code', '');   // localhost: devserver.py tambah kunci worker
  let srvV = 0;   /* versi skrip Sheet sesi ni: 2 = put2 (medan berubah sahaja, rekod ditolak tak menyekat), row_write, row_new */
  const err = (code, message) => Object.assign(new Error(message || code), { code });

  async function call(action, body, opt) {
    if (!navigator.onLine) throw err('unavailable');
    let r;
    try {
      r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(Object.assign({ action, code: CODE }, body || {})), redirect: 'follow' });
    } catch (e) { throw err('unavailable'); }
    let j; try { j = await r.json(); } catch (e) { throw err('unavailable'); }
    if (j.v) srvV = j.v;
    if (j.tok) { CODE = j.tok; lsSet('code', j.tok); }   /* 13 Dis 2026: peranti simpan token, bukan kod Mira */
    if (!j.ok) { if (j.auth && !(opt && opt.noAuth)) { lsSet('code', ''); location.reload(); } throw err('tool_error', j.error); }
    return j;
  }

  /* ---------------- data store ---------------- */
  const cache = lsGet('cache', {});          // path -> data
  let since = lsGet('since', 0);
  let outbox = lsGet('outbox', []);          // [{p, d, i}] rekod penuh | [{p, ops, i}] medan yang berubah sahaja (13 Dis 2026)
  const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  outbox.forEach(w => { if (!w.i) w.i = rid(); });
  /* 13 Dis 2026: rekod edit video (edx/, sepertiga simpanan phone) TAK disimpan dalam cache Studio. App Editor ambil rekod video yang dibuka
     sahaja (Studio.scope dipanggil ed-boot.js sebelum ready) dan simpan salinannya dalam kunci sendiri 'ed:<awalan>', 4 video terakhir. */
  const isEd = p => p.startsWith('edx/');
  let scope = '', edc = {};
  const box = p => isEd(p) ? edc : cache;
  Object.keys(cache).forEach(p => { if (isEd(p)) delete cache[p]; });
  const gone = new Set();                    // id tulisan yang tab ni dah hantar / ganti; tulisan tab lain dalam storan tak disentuh
  const colSubs = {}, docSubs = {};
  /* 24 Nov 2026 (Fasa 1A): storan phone (localStorage ~5 MB) boleh penuh. Dulu kegagalan ditelan senyap: edit nampak disimpan tapi hilang.
     Sekarang: outbox (edit belum dihantar) disimpan DULU. `since` hanya maju bila cache berjaya disimpan (kalau tak, device terlepas doc).
     Kalau outbox sendiri tak muat: buang salinan offline (cache) supaya outbox muat; cache ditarik semula penuh dari Sheet bila app dibuka. */
  let storeBad = '';
  function storeWarn(level) {
    if (level === storeBad) return; storeBad = level;
    let el = document.getElementById('storepill');
    if (!level) { if (el) el.remove(); return; }
    if (!document.body) return;
    if (!el) { el = document.createElement('div'); el.id = 'storepill'; el.setAttribute('role', 'alert');
      el.style.cssText = 'position:fixed;left:12px;right:12px;top:calc(env(safe-area-inset-top) + 8px);z-index:99999;padding:10px 14px;border-radius:14px;font:600 13px/1.35 system-ui,sans-serif;color:#fff;box-shadow:0 6px 20px rgba(0,0,0,.3)';
      document.body.appendChild(el); }
    el.style.background = level === 'err' ? '#c62828' : '#b26a00';
    el.textContent = level === 'err' ? 'Storan phone penuh. Edit BELUM selamat: jangan tutup app, pastikan ada internet sampai tulisan ni hilang.'
      : 'Storan phone hampir penuh. Edit selamat, tapi Studio perlukan internet bila dibuka semula.';
  }
  /* dua tab Studio: giliran tab lain yang belum dihantar dikekalkan (dulu tab kedua menimpa giliran tab pertama) */
  const saveOut = () => { const mine = new Set(outbox.map(w => w.i)); const lain = lsGet('outbox', []).filter(w => w.i && !mine.has(w.i) && !gone.has(w.i)); return lsSet('outbox', lain.concat(outbox.map(w => ({ p: w.p, d: w.d, ops: w.ops, i: w.i })))); };
  /* had storan: iPhone / Safari ~2.62 juta aksara, Chrome dua kali ganda */
  const LIM = /Chrome\//.test(navigator.userAgent) ? 5242880 : 2621440;
  function storage() { let n = 0; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); n += k.length + (localStorage.getItem(k) || '').length; } } catch (e) {} return { used: n, limit: LIM, pct: Math.round(n / LIM * 100) }; }
  const saveEd = () => { if (!scope || !Object.keys(edc).length) return;
    const K = 'ed:' + scope; if (lsSet(K, edc)) { const L = lsGet('edlru', []).filter(x => x !== K); L.unshift(K); L.splice(4).forEach(x => { try { localStorage.removeItem(LS(x)); } catch (e) {} }); lsSet('edlru', L); return; }
    lsGet('edlru', []).forEach(x => { if (x !== K) try { localStorage.removeItem(LS(x)); } catch (e) {} }); lsSet(K, edc) || (() => { try { localStorage.removeItem(LS(K)); } catch (e) {} })(); };
  const persist = () => {
    let o = saveOut(); saveEd();
    if (o && lsSet('cache', cache)) { lsSet('since', since); storeWarn(''); return; }
    try { localStorage.removeItem(LS('cache')); } catch (e) {}
    lsSet('since', 0);                       // lancar seterusnya: tarik semua doc semula
    if (!o) o = saveOut();
    storeWarn(!o && outbox.length ? 'err' : 'warn');
  };
  const colOf = p => p.split('/').slice(0, -1).join('/');
  function emitCol(col) {
    (colSubs[col] || []).forEach(cb => {
      const docs = Object.keys(cache).filter(p => colOf(p) === col && cache[p] != null)
        .map(p => ({ id: p.split('/').pop(), data: () => JSON.parse(JSON.stringify(cache[p])) }));
      try { cb({ docs }); } catch (e) { console.error(e); }
    });
  }
  function emitDoc(p) { const C = box(p); (docSubs[p] || []).forEach(cb => { try { cb({ exists: C[p] != null, data: () => C[p] == null ? undefined : JSON.parse(JSON.stringify(C[p])) }); } catch (e) { console.error(e); } }); }
  function apply(p, d) {
    if (isEd(p) && !(scope && p.startsWith(scope))) return;
    const C = box(p);
    if (d == null ? C[p] == null : C[p] != null && JSON.stringify(C[p]) === JSON.stringify(d)) return;   // 9 Dis 2026: doc tak berubah = tiada emit (dulu setiap tarikan lukis semula skrin)
    if (d == null) delete C[p]; else C[p] = d; emitCol(colOf(p)); emitDoc(p); }

  let pulling = false, flushing = false, firstPull = null;
  let pullOk = false, pulledRes; const pulled = new Promise(r => { pulledRes = r; });   // editor PWA tunggu tarikan pertama
  const afterPull = [];   // 3 Dis 2026: kerja auto app (autoAdvance, autoLinkFolders) jalan selepas tarikan siap, bukan di tengah
  async function pull() {
    if (pulling) return; pulling = true;
    try {
      await flush();
      const first = !pullOk, ed = scope && first ? call('pull', { since: 0, only: scope }) : null;   // kali pertama: rekod video ni diambil serentak dengan data lain
      if (ed) ed.catch(() => {});
      const j = await call('pull', scope && !first ? { since } : { since, skip: ['edx/'] });
      if (ed) j.docs = j.docs.filter(x => !isEd(x.p)).concat((await ed).docs.filter(x => x.p.startsWith(scope)).map(x => ({ p: x.p, d: x.d, u: 0 })));
      const pending = new Set(outbox.map(w => w.p));
      j.docs.forEach(x => { if (!pending.has(x.p)) apply(x.p, x.d); since = Math.max(since, x.u); });
      const kick = j.docs.length > 0 || !pullOk;
      persist(); setNet('ok'); pullOk = true;
      if (kick) setTimeout(() => afterPull.forEach(f => { try { f(); } catch (e) { console.error(e); } }), 0);
    } catch (e) { setNet(e.code === 'unavailable' ? 'offline' : 'err'); }
    finally { pulling = false; }
  }
  async function flush() {
    if (flushing || !outbox.length) return; flushing = true;
    try {
      await null;   // Fasa 1A: tunggu semua tulisan serentak (cth keping ~c0.. + kepala doc editor) masuk outbox, supaya dihantar dalam SATU panggilan
      while (outbox.length) {
        const batch = outbox.slice(0, 40), one = {}; batch.forEach(w => { w._f = 1; });
        let res = null;
        try {
          if (srvV < 2) await call('check', {});   // tahu versi skrip Sheet dulu; skrip lama = rekod penuh macam dulu
          if (srvV >= 2) res = (await call('put2', { writes: batch.map(w => w.ops ? { p: w.p, ops: w.ops } : { p: w.p, d: w.d }) })).res || [];
          else { const ws = batch.filter(w => !w.ops || box(w.p)[w.p] != null).map(w => ({ p: w.p, d: w.ops ? box(w.p)[w.p] : w.d }));   // medan sahaja tapi salinan penuh tiada = jangan hantar kosong (kosong = padam)
            if (ws.length) await call('put', { writes: ws }); }
        } finally { batch.forEach(w => { delete w._f; }); }
        const bad = [], full = [];
        if (res) batch.forEach((w, i) => { const r = res[i] || {};
          if (r.miss) { if (!one[w.p] && box(w.p)[w.p] != null) { one[w.p] = 1; full.push({ p: w.p, d: JSON.parse(JSON.stringify(box(w.p)[w.p])), i: rid() }); } }   // rekod tiada dalam Sheet: hantar penuh
          else if (r.e) bad.push({ p: w.p, e: r.e, at: Date.now() }); });
        batch.forEach(w => gone.add(w.i));
        outbox = full.concat(outbox.filter(w => !batch.includes(w))); persist();   // buang HANYA yang dah dihantar (tulisan baru ke doc sama semasa menunggu kekal dalam giliran)
        if (bad.length) { lsSet('outbad', lsGet('outbad', []).concat(bad).slice(-20)); if (window.toast) window.toast('Satu rekod tak dapat disimpan: ' + bad[0].e); }
      }
    } finally { flushing = false; }
  }
  /* 13 Dis 2026: hantar medan yang berubah sahaja, supaya phone dan Mac boleh ubah kad yang sama tanpa hilang. Banding dengan salinan terakhir.
     Objek dibanding sampai 4 tingkat; senarai (array) = satu nilai. Rekod edit video kekal dihantar penuh (kepingnya mesti sepadan). */
  const obj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  function diff(a, b, path, out) {
    Object.keys(b).forEach(k => { const x = a[k], y = b[k]; if (y === undefined) return;
      if (!(k in a)) out.push([path.concat(k), y]);
      else if (JSON.stringify(x) === JSON.stringify(y)) return;
      else if (obj(x) && obj(y) && path.length < 4) diff(x, y, path.concat(k), out);
      else out.push([path.concat(k), y]); });
    Object.keys(a).forEach(k => { if (b[k] === undefined) out.push([path.concat(k)]); });
    return out;
  }
  const under = (a, b) => b.length <= a.length && b.every((k, i) => a[i] === k);   // laluan a duduk di bawah b
  function write(p, d) {
    const C = box(p), old = C[p], ops = !isEd(p) && obj(old) && obj(d) ? diff(old, d, [], []) : null, k = outbox.map(w => w.p === p && !w._f).lastIndexOf(true), pend = k >= 0 ? outbox[k] : null;
    apply(p, d);
    if (ops && !ops.length && !outbox.some(w => w.p === p)) return Promise.resolve();   // tiada apa berubah
    const w = { p, i: rid() };
    if (!ops || (pend && !pend.ops)) w.d = d == null ? d : JSON.parse(JSON.stringify(d));
    else w.ops = JSON.parse(JSON.stringify((pend ? pend.ops.filter(o => !ops.some(n => under(o[0], n[0]))) : []).concat(ops)));
    if (pend) { gone.add(pend.i); outbox.splice(k, 1); }
    outbox.push(w); persist();
    return flush().catch(e => { setNet(e.code === 'unavailable' ? 'offline' : 'err'); });
  }
  const db = {
    collection(col) {
      return {
        onSnapshot(cb) { (colSubs[col] = colSubs[col] || []).push(cb); if (Object.keys(cache).length || firstPull === 'done') emitColSoon(col); return () => { colSubs[col] = (colSubs[col] || []).filter(f => f !== cb); }; },
        doc(id) { return db.doc(col + '/' + id); }
      };
    },
    doc(p) {
      return {
        onSnapshot(cb) { (docSubs[p] = docSubs[p] || []).push(cb); if (Object.keys(cache).length || Object.keys(edc).length || firstPull === 'done') setTimeout(() => emitDoc(p), 0); return () => { docSubs[p] = (docSubs[p] || []).filter(f => f !== cb); }; },   /* 3 Dis: batal langganan sebenar (editor baca doc setiap 5 s; dulu langganan bertimbun) */
        set(d) { return write(p, d); },
        delete() { return write(p, null); },
        pending() { return outbox.some(w => w.p === p); }   /* 3 Dis: tulisan doc ni belum sampai ke Sheet (Tapis tunggu ini sebelum suruh Mac mini baca) */
      };
    }
  };
  const soon = new Set();
  function emitColSoon(col) { soon.add(col); setTimeout(() => { soon.forEach(emitCol); soon.clear(); }, 0); }

  /* ---------------- Sheets + Calendar (bentuk sama dengan connector lama) ---------------- */
  const watchers = [];
  const TOOLMAP = { get_values: 'get_values', update_values: 'update_values', list_events: 'cal_list', create_event: 'cal_create', update_event: 'cal_update', delete_event: 'cal_delete' };
  async function callTool(server, tool, args) {
    const a = TOOLMAP[tool]; if (!a) throw err('not_in_manifest');
    const j = await call(a, args);
    return { payload: j.payload || {} };
  }
  function runWatch(w) {
    callTool(w.server, w.tool, w.args).then(r => {
      lsSet('w:' + w.key, r.payload);
      w.cb({ type: 'data', result: { payload: r.payload, cache: { storedAt: Date.now() } } });
    }).catch(e => w.cb({ type: 'error', error: { code: e.code } }));
  }
  const mcp = {
    callTool,
    watchTool(server, tool, args, cb, opt) {
      const w = { server, tool, args, cb, key: tool + JSON.stringify(args) };
      watchers.push(w);
      const c = lsGet('w:' + w.key, null);
      if (c) setTimeout(() => cb({ type: 'data', result: { payload: c, cache: { storedAt: 0 } } }), 0);
      runWatch(w);
      const ms = Math.max(20000, (opt && opt.refetchInterval) || 60000);
      setInterval(() => { if (document.visibilityState === 'visible') runWatch(w); }, ms);
      return () => {};
    },
    async invalidate(server, tool) { watchers.filter(w => w.tool === tool).forEach(runWatch); }
  };

  /* ---------------- fail (Google Drive) ---------------- */
  const toB64 = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(f); });
  const assets = {
    async upload(f, dir) { const j = await call('upload', Object.assign({ name: f.name, mime: f.type, b64: await toB64(f) }, dir ? { dir } : {})); return { id: j.id }; },   /* dir (27 Nov): subfolder dalam folder aset, cth 'PHOTO POSTS/P-014'; Apps Script lama abaikan */
    async delete(id) { await call('file_delete', { id }); }
  };
  window.studioFileUrl = id => {
    const [fid, kind] = String(id || '').split('~');
    if (!kind) return '';
    return kind === 'i' ? 'https://lh3.googleusercontent.com/d/' + fid : 'https://drive.google.com/uc?export=download&id=' + fid;
  };
  window.studioFileView = id => 'https://drive.google.com/file/d/' + String(id || '').split('~')[0] + '/view';

  /* ---------------- AI Ideas: Claude di Mac mini ---------------- */
  const hash = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return 'h' + (h >>> 0).toString(36); };
  const ask = msg => new Promise(res => {
    if (typeof window.confirmBox !== 'function') return res(confirm(msg));
    window.confirmBox(msg, () => res(true), 'Ya, generate');
    const off = () => { if (document.getElementById('scrim').hidden) { res(false); } else setTimeout(off, 400); };
    setTimeout(off, 400);
  });
  async function waitJob(id, maxMs) {
    const t0 = Date.now();
    while (Date.now() - t0 < maxMs) {
      await new Promise(r => setTimeout(r, 4000));
      let j; try { j = (await call('job_get', { id })).job; } catch (e) { continue; }
      if (j.status === 'done') return j.output;
      if (j.status === 'error') throw err('tool_error', (j.output && j.output.error) || 'gagal');
    }
    throw err('timeout');
  }
  window.studioUsage = () => { const m = new Date(Date.now() + 288e5).toISOString().slice(0, 7); return (lsGet('aiuse', {})[m]) || 0; };
  const sample = {
    async json(prompt, o = {}) {   // o.model 'opus', o.ref 'caption' (15 Dis: Mac mini tambah voice.md + platform.md)
      const key = hash((o.model || '') + (o.ref || '') + prompt), done = lsGet('ai:' + key, null);
      if (done) return done;                              // jawapan sama, tiada token baru
      const n = window.studioUsage();
      const ok = await ask((o.model === 'opus' ? 'Generate guna Opus (usage Claude kau, lebih kurang 15K token).' : 'Generate guna usage Claude kau (kecil, lebih kurang satu mesej pendek).') + ' Bulan ni dah ' + n + ' kali. Teruskan?');
      if (!ok) throw err('declined');
      let id = lsGet('aijob:' + key, '');
      if (!id) { id = (await call('job_add', { type: 'ai', input: Object.assign({ prompt }, o.model ? { model: o.model } : {}, o.ref ? { ref: o.ref } : {}) })).id; lsSet('aijob:' + key, id);
        const u = lsGet('aiuse', {}), m = new Date(Date.now() + 288e5).toISOString().slice(0, 7); u[m] = (u[m] || 0) + 1; lsSet('aiuse', u); }
      if (window.toast) window.toast('Mac mini sedang tanya Claude');
      let outp;
      try { outp = await waitJob(id, 6 * 60000); } catch (e) { if (e.code !== 'timeout') lsSet('aijob:' + key, ''); throw e; }
      lsSet('ai:' + key, outp.json); lsSet('aijob:' + key, '');
      return outp.json;
    }
  };
  window.studioProductAdd = b => call('product_add', b);
  window.studioChunk = (id, start, len) => call('file_chunk', { id, start, len });
  /* 13 Dis 2026: Mac mini baca rekod dari Sheet, jadi simpanan yang dah dibuat mesti sampai dulu, baru kerja dihantar */
  async function sent(ms = 30000) {
    await null;
    const P = new Set(outbox.map(w => w.p)), t0 = Date.now();
    while (outbox.some(w => P.has(w.p))) {
      if (Date.now() - t0 > ms) throw err('unavailable', 'belum sampai ke Sheet. Semak internet, cuba lagi');
      await flush().catch(() => {});
      if (outbox.some(w => P.has(w.p))) await new Promise(r => setTimeout(r, 400));
    }
  }
  const callJ = async (a, b) => { if (a === 'job_add') await sent(); return call(a, b); };
  window.studioSent = sent;
  window.studioStorage = storage;
  /* 13 Dis: buang salinan edit video lama dalam phone (kotak ed:). Edit yang belum sampai duduk dalam outbox, tak disentuh; video yang sedang dibuka kekal */
  window.studioFree = () => { const keep = scope ? LS('ed:' + scope) : ''; try { Object.keys(localStorage).filter(k => k.startsWith(LS('ed:')) && k !== keep).forEach(k => localStorage.removeItem(k)); } catch (e) {} lsSet('edlru', scope ? ['ed:' + scope] : []); return storage(); };
  window.studioJob = async (type, input, maxMs) => { const id = (await callJ('job_add', { type, input })).id; return waitJob(id, maxMs || 10 * 60000); };
  window.studioCall = callJ;
  window.studioWait = waitJob;

  /* ---------------- dictation (pengecaman suara browser) ---------------- */
  function dictation() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return null;
    let rec = null; const fin = [], st = [];
    return {
      start(o) {
        return new Promise((res, rej) => {
          rec = new SR(); rec.lang = (o && o.language === 'ms') ? 'ms-MY' : (o && o.language) || 'ms-MY';
          rec.continuous = true; rec.interimResults = false;
          rec.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) fin.forEach(f => f({ text: e.results[i][0].transcript })); };
          rec.onerror = e => rej(err(e.error === 'not-allowed' ? 'not_granted' : 'failed'));
          rec.onend = () => st.forEach(f => f({ state: 'idle' }));
          rec.onstart = () => res();
          try { rec.start(); } catch (e) { rej(err('failed')); }
        });
      },
      async stop() { rec && rec.stop(); },
      onFinal(f) { fin.push(f); }, onState(f) { st.push(f); }
    };
  }

  /* ---------------- downloads ---------------- */
  const downloads = {
    async save({ filename, data }) {
      const blob = data instanceof Blob ? data : new Blob([data]);
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    }
  };

  window.claude = {
    async use(name) {
      if (name === 'db') return db;
      if (name === 'mcp') return mcp;
      if (name === 'assets') return assets;
      if (name === 'sample') return sample;
      if (name === 'downloads') return downloads;
      if (name === 'dictation') { const d = dictation(); if (!d) throw err('capability_disabled'); return d; }
      throw err('capability_disabled');
    }
  };

  /* ---------------- status rangkaian ---------------- */
  let net = 'ok';
  function setNet(s) { if (s === net) return; net = s; const el = document.getElementById('netpill'); if (el) { el.hidden = s === 'ok'; el.textContent = s === 'offline' ? 'Offline · disimpan dalam phone' : 'Tak dapat sync'; } }
  window.addEventListener('online', () => pull());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') pull(); });
  setInterval(() => { if (document.visibilityState === 'visible') pull(); }, 15000);

  /* ---------------- kod rahsia ---------------- */
  function gate() {
    return new Promise(resolve => {
      if (CODE) return resolve();
      const box = document.createElement('div');
      box.className = 'gate';
      box.innerHTML = `<div class="gate-in glass"><p class="eyebrow">Miracikcit Studio</p><h1 style="margin-bottom:10px">Masuk</h1>
        <p class="meta" id="gMsg">Taip kod rahsia Studio kau.</p>
        <input class="inp" id="gCode" type="password" autocomplete="current-password" placeholder="Kod rahsia" style="margin:12px 0">
        <button class="btn solid rose" id="gGo" style="width:100%">Masuk</button></div>`;
      document.body.appendChild(box);
      let fresh = false;
      call('hello', {}, { noAuth: true }).then(j => { if (!j.hasCode) { fresh = true; document.getElementById('gMsg').textContent = 'Kali pertama: cipta kod rahsia (sekurang-kurangnya 6 aksara). Semua device guna kod yang sama.'; document.getElementById('gGo').textContent = 'Cipta kod'; } }).catch(() => {});
      const go = async () => {
        const v = document.getElementById('gCode').value.trim(); if (!v) return;
        CODE = v;
        try {
          if (fresh) await call('setup', { code: v }, { noAuth: true });
          await call('check', {}, { noAuth: true });
          lsSet('code', CODE); box.remove(); resolve();
        } catch (e) {
          if (fresh && /dah wujud/.test(String(e.message))) { fresh = false; return go(); }   /* kod dicipta di peranti lain semasa skrin ni terbuka */
          CODE = ''; document.getElementById('gMsg').textContent = e.code === 'unavailable' ? 'Tiada internet. Cuba lagi.' : /Terlalu banyak/.test(String(e.message)) ? e.message : 'Kod salah. Cuba lagi.'; }
      };
      document.getElementById('gGo').onclick = go;
      document.getElementById('gCode').onkeydown = e => { if (e.key === 'Enter') go(); };
    });
  }

  window.Studio = {
    ready: () => gate().then(() => { firstPull = 'started'; pull().then(() => { firstPull = 'done'; pulledRes(pullOk); Object.keys(colSubs).forEach(emitCol); Object.keys(docSubs).forEach(emitDoc); }); }),
    lock() { lsSet('code', ''); location.reload(); },
    pulled,
    scope(pre) { scope = pre; edc = lsGet('ed:' + pre, {}) || {}; },   /* app Editor: awalan rekod video yang dibuka, sebelum ready() */
    storage, srv: () => srvV,
    fresh: () => pullOk && !pulling,   /* 3 Dis 2026: true bila data dah ditarik dari Sheet sesi ni (bukan cache phone) dan tiada tarikan sedang berjalan */
    afterPull: f => { afterPull.push(f); },
  };
})();
