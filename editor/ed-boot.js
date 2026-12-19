/* Editor reel dalam Studio PWA (2026-11-22). Dimuat SELEPAS runtime.js dan SEBELUM enjin editor (src/ dalam reel-page-template).
   - claude.use("db"): doc editor (edits/current, prefs/style, ...) disimpan dalam STUDIO_DATA sebagai edx/<id>~<path>.
     Doc lebih 45k aksara dipecah ke ~c0, ~c1 ... (had satu sel Sheet 49k).
   - Media (proxy.mp4, data.json, sfx/...) dihidang oleh sw.js dari Google Drive (manifest doc edpwa/<id>), disimpan dalam cache phone.
   - Butang Siap (sendUp) -> ED_SEND -> job ed_send: Mac mini buka sesi Claude dengan arahan yang sama. */
(function () {
  const m = location.pathname.match(/\/editor\/v\/([^/]+)\//);
  const VID = m ? decodeURIComponent(m[1]) : '';
  window.ED_VID = VID;
  try { sessionStorage.removeItem('ed404'); } catch (e) {}
  const LOCAL = location.hostname === 'localhost';
  const orig = claude.use.bind(claude);
  const err = (code, msg) => Object.assign(new Error(msg || code), { code });
  const key = p => 'edx/' + VID + '~' + String(p).replace(/\//g, '~');
  let base = null, pullOk = false;

  const once = path => new Promise(res => { let done = false, off = null; off = base.doc(path).onSnapshot(s => { if (done) return; done = true; res(s.exists ? s.data() : null); if (off) off(); else setTimeout(() => off && off(), 0); }); });   /* 3 Dis: langganan dibuang lepas bacaan (dulu bertambah setiap semakan 5 s) */
  const RC = new Map();
  async function readDoc(path, tries) {
    const d = await once(path);
    if (!d || !d._c) return d;
    const parts = [];
    for (let i = 0; i < d._c; i++) { const c = await once(path + '~c' + i); if (!c) throw err('chunk', 'bahagian simpanan hilang'); parts.push(c.s); }
    /* 30 Nov: semakan sync enjin baca doc ni setiap 5 saat. Kalau teks keping sama macam bacaan lepas, pulangkan hasil parse yang disimpan (pemanggil tak ubah objek ni; get() beri salinan). */
    const js = parts.join(''), rc = RC.get(path); if (rc && rc.s === js) return rc.v;
    try { const v = JSON.parse(js); RC.set(path, { s: js, v }); return v; }
    catch (e) {
      /* Fasa 1A: keping tak sepadan (device lain sedang menyimpan separuh jalan). Tunggu sync seterusnya dan cuba lagi, jangan terus gagal. */
      if ((tries || 0) >= 3) throw err('chunk', 'simpanan belum lengkap, cuba buka semula sekejap lagi');
      await new Promise(r => setTimeout(r, 4000));
      return readDoc(path, (tries || 0) + 1);
    }
  }
  async function writeDoc(path, obj) {
    const s = JSON.stringify(obj);
    if (s.length <= 45000) return base.doc(path).set(obj);
    const n = Math.ceil(s.length / 44000), w = [];
    /* Fasa 1A: semua keping DAN kepala doc masuk giliran serentak (tiada await di tengah), jadi runtime hantar dalam satu panggilan `put`
       dan app yang ditutup separuh jalan tak tinggalkan keping tanpa kepala. Format ~c0.. kekal (worker Mac mini baca format ni). */
    for (let i = 0; i < n; i++) w.push(base.doc(path + '~c' + i).set({ s: s.slice(i * 44000, (i + 1) * 44000) }));
    w.push(base.doc(path).set({ _c: n, at: Date.now() }));
    return Promise.all(w);
  }

  /* 25 Nov 2026: notifikasi "draf siap" (Web Push). Minta izin masa Mira tekan Draf / UPLOAD (mesti dari ketikan), simpan langganan dalam push/subs; worker Mac mini hantar. */
  const PUSH_PUB = 'BOrwjub_k4y0gXG5KoweaHjtivWFmb3qp45RUIRSGyqHVHWC24jMfjEpRSpGPc1XFy5IRXGODl8aaULWzyEslfM';
  let pushDone = false;
  async function pushSub() {
    if (pushDone || !('serviceWorker' in navigator) || !('PushManager' in window)) return;
    const reg = await navigator.serviceWorker.ready; if (!reg.pushManager) return;
    let sb = await reg.pushManager.getSubscription();
    if (!sb) { const r = atob(PUSH_PUB.replace(/-/g, '+').replace(/_/g, '/') + '='); sb = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(r, c => c.charCodeAt(0)) }); }
    const j = sb.toJSON(), id = String((j.keys || {}).auth || '').slice(0, 12); if (!id) return;
    const d = (await readDoc('push/subs')) || {}, subs = d.subs || {};
    if (!subs[id] || subs[id].endpoint !== j.endpoint) { subs[id] = j; await writeDoc('push/subs', { subs, at: Date.now() }); }
    pushDone = true;
  }
  document.addEventListener('click', e => {
    if (!(e.target.closest && e.target.closest('#upload, #ccDSheet button')) || !('Notification' in window)) return;
    try {
      if (Notification.permission === 'granted') pushSub().catch(() => {});
      else if (Notification.permission === 'default') { const q = Notification.requestPermission(p => { if (p === 'granted') pushSub().catch(() => {}); }); if (q && q.then) q.then(p => { if (p === 'granted') pushSub().catch(() => {}); }).catch(() => {}); }
    } catch (x) {}
  }, true);

  const LT = window.__edLT = { t0: Math.round(performance.now()) };   // p67: masa setiap langkah muat (ms dari mula page), dihantar dalam eddiag.ld
  const lt = k => { LT[k] = Math.round(performance.now()) - LT.t0; };
  const dbReady = (async () => {
    if (!VID) throw err('novid', 'Link editor tiada id video.');
    if (Studio.scope) Studio.scope('edx/' + VID + '~');   // 13 Dis 2026: rekod edit video ni sahaja, bukan semua video
    await Studio.ready(); lt('rdy');
    pullOk = await Studio.pulled; lt('pull');
    base = await orig('db');
    /* p63: pembetulan caption dikongsi antara video yang kongsi transkrip (doc Studio capfix/<kunci>) */
    window.ED_CAPFIX = { sub: (k, cb) => base.doc('capfix/' + k).onSnapshot(sn => cb(sn.exists ? sn.data() : null)), put: (k, o) => base.doc('capfix/' + k).set(o) };
    /* p67: potongan footage dikongsi antara video yang kongsi transkrip (doc Studio cutfix/<kunci>) */
    /* 12 Dis 2026 (Mira): ★ Cover frame. Saat footage asal yang Mira pilih disimpan dalam doc Studio edcov/<vid>; Mac mini guna masa render final (edcover.py) */
    window.ED_COVER = { pin: o => base.doc('edcov/' + VID).set(o) };
    window.ED_CUTFIX = { sub: (k, cb) => base.doc('cutfix/' + k).onSnapshot(sn => cb(sn.exists ? sn.data() : null)), put: (k, o) => base.doc('cutfix/' + k).set(o) };
    /* p66: Semak Caption. Cadangan Claude dalam doc Studio capsug/<kunci> (dikongsi macam capfix); status kerja Mac mini dalam edcap/<vid> */
    window.ED_CAPSUG = { sub: (k, cb) => base.doc('capsug/' + k).onSnapshot(sn => cb(sn.exists ? sn.data() : null)), put: (k, o) => base.doc('capsug/' + k).set(o),
      poll: async (since, k) => { const j = await studioCall('pull', { since: since - 1 }); const f = q => ((j.docs || []).find(x => x.p === q) || {}).d || null; return { st: f('edcap/' + VID), sug: f('capsug/' + k) }; } };
    /* p43 Set Gaya sendiri: koleksi gsets (Studio \u203a Gaya) -> enjin gsLoad; ED_GSAVE = Simpan set dari editor */
    { let gsL = [];
      window.ED_GSETS = () => gsL;
      window.ED_GSAVE = o => base.doc('gsets/' + o.id).set(o);
      /* p44: set lalai ikut folder (settings/main.gsFold). Folder dibaca dari laluan projek: .../CLAUDE EDITS/01. HARD SELL/... */
      let gsFoldMap = {}, gsStar = '', gcDef = null, gcCards = {};   /* p111 (11 Dis 2026): lalai ikut JENIS video = settings/main.gcDef {hs, cr, pov, ai} -> doc gcard/<id>.s (set id; '' / '*' = set bintang) */
      /* Gaya Mira Fasa 1 (11 Dis 2026): settings/main.gsStar = set bintang, lalai bila folder tiada set sendiri */
      try { base.doc('settings/main').onSnapshot(sn => { gsFoldMap = (sn.exists && sn.data().gsFold) || {}; { const g = sn.exists && sn.data().gcDef; gcDef = g && typeof g === 'object' ? g : null; } { const s0 = gsStar; gsStar = (sn.exists && sn.data().gsStar) || ''; if (s0 !== gsStar && window.gsLoad) try { window.gsLoad(gsL); } catch (e) {} } window.RAK_SW = (sn.exists && sn.data().rak) || {}; if (window.rakLoad) window.rakLoad(window.RAK_SW); window.PERANAN = (sn.exists && sn.data().peranan) || {}; if (window.perLoad) window.perLoad(window.PERANAN);   /* p88 3b */   /* p86 Rak Font */ }); } catch (e) {}
      /* jenis video dari laluan projek: CLAUDE EDITS/01. = hs, 06. = ai, folder projek mula "POV " = pov, folder CLAUDE EDITS lain = cr */
      const gsType = () => { const m = String((window.ED_MAN || {}).dir || '').match(/CLAUDE EDITS\/(\d\d)\.[^/]*(?:\/([^/]*))?/); if (!m) return ''; return m[1] === '01' ? 'hs' : m[1] === '06' ? 'ai' : /^POV\s/i.test(m[2] || '') ? 'pov' : 'cr'; };
      /* jenis -> kad (gcDef) -> kad.s -> kosong / '*' / tiada = set bintang -> ''. gcDef belum wujud = cara lama (gsFold ikut folder) supaya tiada yang rosak */
      window.ED_GSDEF = () => {
        const dir = String((window.ED_MAN || {}).dir || '');
        if (!gcDef) { const m = dir.match(/CLAUDE EDITS\/(\d\d)\./); return (m && gsFoldMap[m[1]]) || gsStar || ''; }
        const t = gsType(), cid = t && gcDef[t], c = cid ? gcCards[cid] : null, sid = c && c.status === 'aktif' && typeof c.s === 'string' ? c.s.trim() : '';
        /* set kad dah dipadam = set bintang (Codex 11 Dis); set bina dalam = id tanpa u- */
        const ok = sid && sid !== '*' && (sid.indexOf('u-') !== 0 || (Array.isArray(gsL) && gsL.some(g => g && 'u-' + g.id === sid && g.status === 'aktif')));
        return ok ? sid : gsStar || '';
      };
      window.ED_GSTYPE = gsType;
      window.ED_GSSTAR = () => gsStar;
      /* Gaya Mira Fasa 1: Templat saya (effect) + template tajuk yang disorok dikongsi semua device: doc settings/ed-fxMine + settings/ed-ttHide. Enjin: lsSet -> ED_SYNCOUT, edSyncIn */
      /* satu doc setiap senarai (settings/ed-fxMine, settings/ed-ttHide = {list, updated}) supaya dua device yang ubah senarai berlainan tak saling timpa */
      try { const got = {}, pend = {}, seen = {};
        window.ED_SYNCOUT = (k, v) => { if (!seen[k]) { pend[k] = v; return; } base.doc('settings/ed-' + k).set({ list: v, updated: Date.now() }); };
        ['fxMine', 'ttHide'].forEach(k => base.doc('settings/ed-' + k).onSnapshot(sn => { const first = !seen[k]; seen[k] = 1; got[k] = sn.exists && Array.isArray(sn.data().list) ? sn.data().list : null;
          if (window.edSyncIn) window.edSyncIn({ [k]: got[k] }, k); if (first && k in pend) { const v = pend[k]; delete pend[k]; window.ED_SYNCOUT(k, v); } })); } catch (e) {}
      try { base.collection('gcard').onSnapshot(snap => { const o = {}; snap.docs.forEach(d => { o[d.id] = d.data() || {}; }); gcCards = o; }); } catch (e) {}   /* p111: kad gaya ikut jenis video */
      try { base.collection('gsets').onSnapshot(snap => { gsL = snap.docs.map(d => Object.assign({ id: d.id }, d.data())); if (window.gsLoad) window.gsLoad(gsL); }); } catch (e) {} }
  })();

  /* 30 Nov 2026: rekod kecil dari device sebenar, supaya Claude boleh semak main / scrub di iPhone tanpa meneka (diag penuh enjin kekal tak dihantar).
     Satu doc setiap device (ditulis ganti), paling kerap sekali setiap 30 s dan hanya selepas video dimainkan. Baca: python3 ~/MiracikcitTranscribe/studio.py list eddiag
     Medan: pl = log Play ("go:<ms>" = berapa lama video ambil untuk mula bergerak, "wd-ok" / "rl-ok" = pengawal tendang / muat semula), kick / rl = bilangannya,
     smp = [ms, tag, masa video, paused, seeking, readyState, frame sesaat, pos], sw = sambungan [ms, klip, jenis, readyState, jalan, saat ke dalam klip baru, ms JS], swc = kiraan jenis,
     lf = frame lambat semasa main [ms, tempoh], slow = kerja JS lebih 12 ms [ms, gl / cut / head / tick, tempoh] (lf tanpa slow yang sepadan = tersekat di luar kod kita),
     wa = Web Audio [status, hidup, konteks, lengah s, potongan dimainkan, selaras semula, wave ada], cutb = cutout [bitmap dibuat, matte dari bitmap, matte dari <img> (nyahkod segerak)], fl = kelancaran follow() (js = kali follow() lebih 12 ms, jmax = paling lama) (n frame, max ms antara frame, o50 / o100 = frame lebih 50 / 100 ms, halt, wait s). */
  const BOOT_V = ((document.currentScript.src.match(/[?&]v=([\w.-]+)/) || [])[1]) || '';
  let dgAt = 0, dgSig = '';
  function diagLite(o) {
    try {
      const now = Date.now(); if (LOCAL || !base || !o || !(o.smp && o.smp.length) || now - dgAt < 30000) return;
      let dev = localStorage.getItem('edDev');
      if (!dev) { const u = navigator.userAgent; dev = (/iPhone/.test(u) ? 'iphone' : /iPad/.test(u) ? 'ipad' : /Android/.test(u) ? 'android' : 'mac') + '-' + Math.random().toString(36).slice(2, 6); localStorage.setItem('edDev', dev); }
      const fl = Object.assign({}, window.__edFl || {}), pl = o.pl || [];
      const sig = [o.kick || 0, o.rl || 0, pl.length && pl[pl.length - 1][0], o.smp[o.smp.length - 1][0], fl.n].join('|'); if (sig === dgSig) return; dgSig = sig; dgAt = now;
      /* p67: au = bunyi [jenis sesi, keadaan sesi, kali app disorok, konteks dibina semula, kali diganggu, globalMute, origVol, klip di-mute, kadar konteks, kadar buffer];
         ld = masa muat ms [Studio sedia, tarik data, manifest, service worker | parts, data.json, db, doc suntingan, editor terbuka];
         ft = footage [aliran hidup, ms ke gambar pertama, ms ke 100%, mula sejuk, sandaran, diulang sebab lambat, cuba lagi, gagal] (lihat footWatch);
         hist = ringkasan 3 sesi sebelum ni (supaya rekod sesi yang bermasalah tak hilang bila editor dibuka semula). */
      const mk = o.marks || {}, ld = [LT.rdy || 0, LT.pull || 0, LT.man || 0, LT.sw || 0, mk.parts || 0, mk.data || 0, mk.db || 0, mk.doc || 0, mk.shown || 0];
      let hist = []; try { hist = JSON.parse(localStorage.getItem('edDiagH') || '[]'); } catch (e) {}
      const me = { id: o.id, at: new Date().toISOString(), vid: VID, wa: o.wa || [], au: o.au || [], wk: (o.wk || []).slice(-8), pl: pl.slice(-6), ld, ft: ftArr() };
      hist = hist.filter(h => h && h.id !== o.id).slice(-3);
      try { localStorage.setItem('edDiagH', JSON.stringify(hist.concat([me]))); } catch (e) {}
      base.doc('eddiag/' + dev).set({ at: new Date().toISOString(), vid: VID, ver: BOOT_V, au: o.au || [], ld, ft: ftArr(), hist, ua: String(o.ua || '').slice(0, 110), w: o.w || 0, sa: !!(navigator.standalone || matchMedia('(display-mode: standalone)').matches),
        kick: o.kick || 0, rl: o.rl || 0, ss: o.ss || 0, lat: o.lat || 0, ev: o.ev || {}, pl: pl.slice(-14), wa: o.wa || [], cutb: o.cutb || [], sw: (o.sw || []).slice(-14), swc: o.swc || {}, lf: (o.lf || []).slice(-20), vg: (o.vg || []).slice(-20), wk: (o.wk || []).slice(-24), slow: (o.slow || []).slice(-16), smp: o.smp.slice(-16), err: (o.err || []).slice(-5), fl });
    } catch (e) {}
  }
  const shim = {
    doc(p) {
      const path = key(p);
      return {
        async get() {
          const d = await readDoc(path);
          // offline dan doc belum pernah sampai ke phone ni: jangan mula dari kosong (nanti tertindih edit sebenar)
          if (d == null && !pullOk && /^edits\//.test(p)) throw err('unavailable', 'Tak dapat sync');
          return { exists: d != null, at: d == null ? null : d.at, data: () => (d == null ? undefined : JSON.parse(JSON.stringify(d))) };
        },
        async set(obj) { if (/^diag\//.test(p)) return diagLite(obj); return writeDoc(path, obj); }
      };
    }
  };
  claude.use = async name => {
    if (name === 'db') { await dbReady; return shim; }
    if (name === 'room' || name === 'comments') throw err('capability_disabled');
    return orig(name);
  };

  /* ---- media: beri manifest kepada service worker ---- */
  async function manifest() {
    if (LOCAL) { try { const r = await fetch('/edlocal/' + encodeURIComponent(VID) + '/__manifest'); if (r.ok) return Object.assign(await r.json(), { local: true }); } catch (e) {} }
    const d = await readDoc('edpwa/' + VID);
    if (!d || !d.files) throw err('nomedia', 'Video ni belum dihantar ke Studio. Minta Claude jalankan edpwa.py untuk folder editor ni.');
    return d;
  }
  async function toSW(man) {
    const reg = await navigator.serviceWorker.ready;
    const sw = navigator.serviceWorker.controller || reg.active;
    if (!sw) throw err('nosw', 'Service worker belum sedia. Muat semula page.');
    let code = ''; try { code = JSON.parse(localStorage.getItem('mstudio:code') || '""'); } catch (e) {}
    if (LOCAL) code = 'mac-mini-dev';
    const api = new URL(STUDIO_CONFIG.api, location.href).href;
    await new Promise((res, rej) => {
      const ch = new MessageChannel(); const t = setTimeout(() => rej(err('nosw', 'Service worker tak jawab. Muat semula page.')), 8000);
      ch.port1.onmessage = () => { clearTimeout(t); res(); };
      sw.postMessage({ t: 'edman', vid: VID, files: man.files, local: !!man.local, code, api }, [ch.port2]);
    });
  }
  window.ED_READY = dbReady.then(async () => {
    const man = await manifest(); lt('man');
    window.ED_MAN = man;
    if (man.title) document.title = man.title + ' · Editor';
    await toSW(man); lt('sw');
    edTidy(man);
    footWatch(man).catch(() => {});
  });
  /* Fasa 1B: minta phone jangan buang storan editor, dan suruh service worker buang media projek yang dah final / published / tiada lagi.
     Hanya selepas tarikan pertama berjaya (senarai edpwa terkini); projek yang sedang dibuka sentiasa dikekalkan. */
  /* p67: video lain dalam siri yang sama (id <keluarga>-p1..pN), ikut nombor part */
  const FAM = VID.replace(/-(?:p|hs)\d+$/, ''), PARTN = +((VID.match(/-(?:p|hs)(\d+)$/) || [])[1] || 0);
  let SIBS = [];
  window.ED_SIBS = () => SIBS.slice();
  function sibsFrom(docs) {
    if (!PARTN) return;
    SIBS = docs.map(d => ({ id: d.id, n: +((d.id.match(/-(?:p|hs)(\d+)$/) || [])[1] || 0), x: d.data() || {} })).filter(q => q.n && q.id.replace(/-(?:p|hs)\d+$/, '') === FAM && q.x.files).sort((a, b) => a.n - b.n);
  }
  let warmed = false;
  function warmSibs() {   // selepas video ni terbuka: muat turun data + video bahagian lain di belakang (satu fail pada satu masa)
    if (warmed || LOCAL || !pullOk) return; warmed = true;
    setTimeout(async () => {
      try {
        const sw = navigator.serviceWorker.controller; if (!sw) return;
        let code = ''; try { code = JSON.parse(localStorage.getItem('mstudio:code') || '""'); } catch (e) {}
        const api = new URL(STUDIO_CONFIG.api, location.href).href;
        SIBS.filter(q => q.id !== VID && !q.x.final && !q.x.pub).slice(0, 8).forEach(q => sw.postMessage({ t: 'edwarm', vid: q.id, files: q.x.files, code, api, names: ['data.json', 'poster.jpg', 'strip.jpg', 'proxy.mp4'] }));
      } catch (e) {}
    }, 12000);
  }
  function edTidy(man) {
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {}
    try { base.collection('edpwa').onSnapshot(snap => { sibsFrom(snap.docs); warmSibs(); }); } catch (e) {}
    if (LOCAL || !pullOk || window.ED_TIDY) return;
    window.ED_TIDY = 1;
    let done = false;
    base.collection('edpwa').onSnapshot(snap => {
      if (done) return; done = true;
      const keep = new Set(Object.values(man.files || {})), vids = [VID];
      snap.docs.forEach(d => { const x = d.data() || {}; if (x.final || x.pub || !x.files) return; vids.push(d.id); Object.values(x.files).forEach(id => keep.add(id)); });
      const sw = navigator.serviceWorker.controller;
      if (sw && keep.size) sw.postMessage({ t: 'edclean', keep: [...keep], vids });
    });
  }
  /* ---- 3 Dis 2026 (Mira: "footage masuk editor lambat, dah play lama tapi gambar tak keluar"): loader footage + rekod.
     Service worker ('edstat') beritahu berapa bait proxy.mp4 dah ada dalam phone. Pil "Footage N%" atas pratonton hanya keluar kalau video
     belum lengkap selepas 1.2 s (video yang dah ada dalam phone = tiada pil). Tiada kemajuan 25 s = pil merah "Footage tersangkut" + cuba lagi.
     footKick: minta 2 bait pertama supaya service worker mula muat turun SEMUA footage sebaik editor dibuka, walaupun iPhone belum minta video.
     eddiag.ft = [aliran hidup, ms ke gambar pertama, ms ke 100%, mula sejuk, sandaran dipakai, panggilan diulang sebab lambat, cuba lagi, gagal] (ms dari mula page).
     Sandaran (footGuard): service worker dah alirkan bait pertama video lebih 12 s lalu tapi video masih tiada metadata = aliran tak serasi di device ni;
     tukar ke cara lama ('edmode' stream 0, kekal dalam phone tu) dan muat semula video. ---- */
  const FT = window.__edFt = { mode: 1, first: 0, full: 0, cold: 0, fb: 0, pct: 0, h: 0, r: 0, f: 0 };
  const ftArr = () => [FT.mode, FT.first, FT.full, FT.cold, FT.fb, FT.h, FT.r, FT.f];
  function swAsk(m, ms) {
    return new Promise(res => {
      const sw = navigator.serviceWorker && navigator.serviceWorker.controller; if (!sw) return res(null);
      const ch = new MessageChannel(), t = setTimeout(() => res(null), ms || 2500);
      ch.port1.onmessage = e => { clearTimeout(t); res(e.data); };
      try { sw.postMessage(m, [ch.port2]); } catch (e) { clearTimeout(t); res(null); }
    });
  }
  const footKick = () => { try { fetch(new URL('proxy.mp4', location.href).href, { headers: { Range: 'bytes=0-1' } }).then(r => r.arrayBuffer()).catch(() => {}); } catch (e) {} };
  let ftG = 0, ftW0 = 0;
  async function footGuard(v) {
    if (FT.fb || !FT.mode || !v || v.readyState > 0 || !v.currentSrc || Date.now() - ftG < 4000) return; ftG = Date.now();
    const g = await swAsk({ t: 'edlog' }); if (!g || !g.log) return;
    const age = performance.now() - ftW0;   // hanya rekod video NI dari sesi page NI (bukan projek lain, bukan bukaan sebelum ni)
    const hit = g.log.some(r => r[6] === VID && /proxy\.mp4$/.test(r[1]) && r[4] === 's' && r[2] === 0 && r[3] > 1000 && r[5] >= 0 && g.up - r[0] < age && g.up - (r[0] + r[5]) > 12000);
    if (!hit || v.readyState > 0) return;
    FT.fb = 1; await swAsk({ t: 'edmode', stream: false });
    ['mv', 'mvb'].forEach(id => { try { const x = document.getElementById(id); if (x && x.readyState === 0) x.load(); } catch (e) {} });
  }
  async function footWatch(man) {
    if (!man || !man.files || !man.files['proxy.mp4']) return;
    const now = () => Math.round(performance.now()) - LT.t0, w0 = now(); let el = null, last = -1, lastAt = w0, miss = 0, n = 0, cold = false;
    ftW0 = performance.now();
    const seen = () => { const v = document.getElementById('mv'); if (v && !FT.first && v.readyState >= 2) FT.first = now(); return v; };
    const paint = (pct, bad) => {
      if (!el) { const st = document.getElementById('stage'); if (!st) return; st.insertAdjacentHTML('beforeend', '<div class="ccft" id="ccFt" role="status"><span></span><i><b></b></i></div>'); el = document.getElementById('ccFt'); }
      el.classList.toggle('bad', !!bad); el.firstChild.textContent = bad === 2 ? 'Storan phone penuh. Footage tak dapat disimpan' : bad ? 'Footage tersangkut ' + pct + '%. Semak internet' : 'Footage ' + pct + '%'; el.querySelector('b').style.width = pct + '%';
    };
    footKick();
    for (;;) {
      await new Promise(r => setTimeout(r, n++ ? 700 : 250));
      const v = seen();
      if (document.hidden) { lastAt = now(); continue; }
      const s = await swAsk({ t: 'edstat', vid: VID, names: ['proxy.mp4'] }), f = s && s.files && s.files['proxy.mp4'];
      if (!f) { if (++miss > 25) break; continue; }   // service worker lama (tiada edstat): diam
      FT.mode = s.mode; FT.h = s.hedge; FT.r = s.retry; FT.f = s.fail;
      if (f.old) break;   // format paling lama: seluruh fail dah ada
      const pct = f.size ? Math.min(100, Math.floor(f.have / f.size * 100)) : 0; FT.pct = pct;
      if (f.size && f.have >= f.size) { FT.full = now(); if (el) { paint(100); const x = el; setTimeout(() => x.remove(), 900); } break; }
      FT.cold = 1; cold = true;
      if (s.noput && !s.run && !s.q) { paint(pct, 2); const x = el; setTimeout(() => x && x.remove(), 6000); break; }   // storan penuh: video tetap main (dimuat ikut permintaan), beritahu sekali
      if (pct !== last) { last = pct; lastAt = now(); }
      const stuck = now() - lastAt > 25000;
      if (stuck && now() - lastAt > 25000 + 20000 * (FT.kick || 0)) { FT.kick = (FT.kick || 0) + 1; footKick(); }
      if (now() - w0 > 1200) paint(pct, stuck);
      footGuard(v).catch(() => {});
    }
    /* selepas footage lengkap: kalau video masih tiada metadata (aliran tak serasi, atau aliran pertama gagal sebelum bait pertama), jaga 30 s lagi dan muat semula sekali */
    let k = 0, re = false;
    const t = setInterval(() => {
      const v = seen(); if (FT.first || ++k > 60) return clearInterval(t);
      if (!cold || !v || v.readyState > 0 || !v.currentSrc) return;
      footGuard(v).catch(() => {});
      if (!re && k > 8 && (v.error || v.networkState === 3)) { re = true; ['mv', 'mvb'].forEach(id => { try { const x = document.getElementById(id); if (x && x.readyState === 0) x.load(); } catch (e) {} }); }
    }, 500);
  }
  /* 19 Dis 2026 (Mira "Bina semua", lakaran KN9KXunPqvzxm5zaooaZos idea 4): scene yang dibuang (Filter atau ✕ dalam Tukar Klip) dikongsi SEMUA video projek.
     Sumber: ftap/<id> (bahagian x / ditanda m) + ftsel/<id>.cut {fail: [[a,b]]}. key projek = folder fail raw dalam CLAUDE EDITS. Tulis ftsel (app SAHAJA) + ft_save (tapis.json ikut). */
  const ftId = k => 'ed-f-' + String(k).toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 40);
  const ftKeyOf = abs => { const m = String(abs || '').match(/\/CLAUDE EDITS\/(.+)\/([^/]+)$/); return m ? { key: m[1], f: m[2] } : null; };
  const FTC = {};
  async function ftLoad(key) { if (!base) return null; const id = ftId(key); const [t, s] = await Promise.all([once('ftap/' + id), once('ftsel/' + id)]); if (!t || t.key !== key) return null;
    const sel = s || {}, dec = sel.dec || {}, rm = {};
    (t.files || []).forEach(f => (f.segs || []).forEach(sg => { const k = f.f + '|' + String(+sg[0]), d = dec[k]; if (d === 'x' || (sg[2] === 'm' && d !== 'g')) (rm[f.f] = rm[f.f] || []).push([+sg[0], +sg[1], d === 'x' ? 'f' : 'm']); }));
    Object.entries(sel.cut || {}).forEach(([f, L]) => (L || []).forEach(c => (rm[f] = rm[f] || []).push([+c[0], +c[1], 'c'])));
    return FTC[key] = { id, rm, sel, t }; }
  window.ED_FT = {
    keyOf: ftKeyOf,
    /* {key: {rm: {fail: [[a, b, sumber f Filter | m Mac mini | c Tukar Klip]]}}} untuk fail raw yang diberi */
    async load(abss) { const ks = [...new Set((abss || []).map(a => (ftKeyOf(a) || {}).key).filter(Boolean))], out = {};
      await Promise.all(ks.map(async k => { try { const r = await ftLoad(k); if (r) out[k] = r; } catch (e) {} })); return out; },
    /* on = true buang [a, b] dari projek; false = pulangkan (julat c yang bertindih dibuang dari cut) */
    async cut(abs, a, b, on) { const w = ftKeyOf(abs); if (!w || !base) throw err('ft', 'Footage ni bukan dari folder projek'); const r = FTC[w.key] || await ftLoad(w.key); if (!r) throw err('ft', 'Footage projek ni belum ditapis');
      const fresh = (await once('ftsel/' + r.id)) || {}, cut = Object.assign({}, fresh.cut || {}), L = (cut[w.f] || []).slice();
      if (on) L.push([+(+a).toFixed(2), +(+b).toFixed(2)]); const nl = on ? L : L.filter(c => !(c[0] < b - .05 && c[1] > a + .05)); if (nl.length) cut[w.f] = nl; else delete cut[w.f];
      const dec = Object.assign({}, fresh.dec || {});
      if (!on) ((r.t.files || []).find(f => f.f === w.f) || { segs: [] }).segs.forEach(sg => { if (!(+sg[0] < b - .05 && +sg[1] > a + .05)) return; const k = w.f + '|' + String(+sg[0]);
        if (dec[k] === 'x') delete dec[k]; else if (sg[2] === 'm') dec[k] = 'g'; });   /* pulangkan scene yang dibuang di Filter / ditanda Mac mini juga */
      const doc = Object.assign({}, fresh, { cut, dec, at: Date.now() }); delete doc.id; await base.doc('ftsel/' + r.id).set(doc);
      for (let i = 0; i < 60; i++) { const dc = base.doc('ftsel/' + r.id); if (!(dc.pending && dc.pending())) break; await new Promise(z => setTimeout(z, 1500)); }
      studioCall('job_add', { type: 'ft_save', input: { id: r.id } }).catch(() => {});
      return ftLoad(w.key); }
  };
  /* 23 Nov: footage dari folder lain (job ed_foot di Mac mini, 0 token) */
  window.ED_FOOT = {
    job: input => studioCall('job_add', { type: 'ed_foot', input }),
    poll: async since => { const j = await studioCall('pull', { since: since - 1 }); return ((j.docs || []).find(x => x.p === 'edfoot/' + VID) || {}).d || null; },
    refresh: async since => { const j = await studioCall('pull', { since: (since || Date.now()) - 1 }); const d = ((j.docs || []).find(x => x.p === 'edpwa/' + VID) || {}).d; const man = d && d.files ? d : await manifest(); window.ED_MAN = man; await toSW(LOCAL ? await manifest() : man); },
    /* p100 (9 Dis): status kerja dalam doc sendiri (edcat / edswap / edpick), dan muat turun fail baru ke phone sebelum video ditukar (tanpa muat semula editor) */
    pollDoc: async (path, since) => { const j = await studioCall('pull', { since: since - 1 }); return ((j.docs || []).find(x => x.p === path) || {}).d || null; },
    warm: async (names, onp) => {
      if (LOCAL || !window.ED_MAN || !window.ED_MAN.files) return;
      const sw = navigator.serviceWorker.controller; if (!sw) return;
      let code = ''; try { code = JSON.parse(localStorage.getItem('mstudio:code') || '""'); } catch (e) {}
      const api = new URL(STUDIO_CONFIG.api, location.href).href;
      const ask = (m, ms) => new Promise(res => { const ch = new MessageChannel(), t = setTimeout(() => res(null), ms); ch.port1.onmessage = e => { clearTimeout(t); res(e.data); }; sw.postMessage(m, [ch.port2]); });
      const tk = setInterval(async () => { const s = await ask({ t: 'edstat', vid: VID, names }, 4000); if (!s || !s.files || !onp) return; let a = 0, b = 0; Object.values(s.files).forEach(f => { a += f.have || 0; b += f.size || 0; }); if (b) onp(Math.min(100, Math.round(100 * a / b))); }, 800);
      try { await ask({ t: 'edwarm', vid: VID, files: window.ED_MAN.files, code, api, names }, 600000); } finally { clearInterval(tk); }
    }
  };
  /* 26 Nov 2026: cutout (tukar latar + "Belakang saya"). Mac mini job ed_cut, status doc edcut/<id>; gambar latar dalam editor/bg/ */
  window.ED_CUT = {
    bg: new URL('../../bg/', location.href).href,
    job: input => studioCall('job_add', { type: 'ed_cut', input }),
    poll: async since => { const j = await studioCall('pull', { since: since - 1 }); return ((j.docs || []).find(x => x.p === 'edcut/' + VID) || {}).d || null; },
    refresh: since => window.ED_FOOT.refresh(since)
  };
  /* 4 Dis 2026 (p85): satu gambar HD pegun untuk panel Adjust. Mac mini job ed_still, status doc edstill/<id>; gambar diambil terus dari Drive (saiz asal) */
  window.ED_STILL = {
    job: input => studioCall('job_add', { type: 'ed_still', input }),
    poll: async since => { const j = await studioCall('pull', { since: since - 1 }); return ((j.docs || []).find(x => x.p === 'edstill/' + VID) || {}).d || null; },
    get: async id => { const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 45000);   /* had 45 s: loader tak boleh tergantung */
      try { const r = await fetch('https://lh3.googleusercontent.com/d/' + encodeURIComponent(String(id).split('~')[0]) + '=s0', { referrerPolicy: 'no-referrer', signal: ac.signal }); if (!r.ok) throw new Error('http ' + r.status); const b = await r.blob(); if (!/^image\//.test(b.type)) throw new Error('bukan gambar'); return b; } finally { clearTimeout(tm); } }
  };
  window.ED_FAIL = e => {
    const b = document.getElementById('boot');
    if (b) { b.dataset.x = '1'; b.hidden = false; b.innerHTML = 'Editor tak dapat dibuka: ' + String((e && e.message) || e) + '<br><a href="../../../#editor">Balik ke Studio</a>'; }
  };

  /* ---- Siap: Draf = Mac mini render terus (0 token); Final / Render All = sesi Claude di Mac mini ---- */
  const dview = id => 'https://drive.google.com/file/d/' + encodeURIComponent(id) + '/view';
  let draftT = 0, DRB = 0;   // DRB: draf sedang dirender (butang dikunci)
  async function watchDraft(upMsg, t0) {
    clearTimeout(draftT);
    try {
      const j = await studioCall('pull', { since: t0 - 1 });
      const d = ((j.docs || []).find(x => x.p === 'edpwa/' + VID) || {}).d;
      const dr = d && d.draft;
      if (dr && dr.at >= t0 - 5000) {
        if (dr.status === 'sedia') { DRB = 0; finDraw(); upMsg('Draf siap (' + (dr.mb || '?') + ' MB). '); const m = document.getElementById('upMsg'); if (m) m.insertAdjacentHTML('beforeend', `<a href="${dview(dr.id)}" target="_blank" rel="noopener"><b>▶ Tonton draf</b></a>`); return; }
        if (dr.status === 'error') { DRB = 0; finDraw(); upMsg('Draf gagal: ' + (dr.msg || 'ralat') + '. Pilihan kau dah disimpan; tekan Render sekali lagi atau pilih Final supaya Claude bantu.'); return; }
      }
    } catch (e) {}
    draftT = setTimeout(() => watchDraft(upMsg, t0), 15000);
  }
  /* p23 (2026-11-23, Mira): render final = satu tekan sahaja, bar % ikut langkah sesi Claude (finPct/finStep dalam edpwa/<id>),
     butang link chat bila sesi keluar. Status kekal walaupun page ditutup dan dibuka semula. */
  let FIN = null, finT = 0;
  const FIN_STALE = 90 * 60e3;
  const finRun = () => FIN && FIN.finStatus === 'proses' && Date.now() - (FIN.finAt || 0) < FIN_STALE;
  /* 5 Dis 2026 (Mira lulus lakaran Cp8CUSP5): render dari DONE; status ikut video yang menghantar (edFinRun), jadi pil kekal bila tukar video siri */
  const runVid = () => { try { const r = JSON.parse(localStorage.getItem('edFinRun') || 'null'); if (r && r.fam === FAM && Date.now() - r.at < FIN_STALE) return r.vid; } catch (e) {} return VID; };
  window.ED_FINSTATE = () => FIN;
  function finDraw() {
    try { window.ED_FINUI && window.ED_FINUI(FIN, finRun()); } catch (e) {}
    const box = document.getElementById('finBox'), up = document.getElementById('upload');
    if (up) { const run = finRun() || (DRB && Date.now() - DRB < 20 * 60e3); up.disabled = run; if (run) up.dataset.busy = '1'; else delete up.dataset.busy; }
    if (!box) return;
    if (!FIN || !FIN.finAt) { box.innerHTML = ''; return; }
    const pct = Math.max(0, Math.min(100, +FIN.finPct || 0)), st = FIN.finStatus, ok = st === 'siap', bad = st === 'error' || (!ok && !finRun());
    const head = ok ? '✅ Render siap' : bad ? '⚠️ Render terhenti' : '⏳ Sedang render…';
    const chat = FIN.finChat ? `<a class="fchat" href="${FIN.finChat}" target="_blank" rel="noopener">💬 Buka chat Claude</a>` : '';
    box.innerHTML = `<div class="finbar${!ok && !bad ? ' run' : ''}"><div class="fbt"><span>${head}</span><span>${pct}%</span></div><div class="fbg"><i style="width:${Math.max(3, pct)}%"></i></div><small>${(FIN.finStep || '').replace(/[<>&]/g, '')}${bad && st !== 'error' ? ' (tiada berita lebih 90 minit; semak chat Claude atau tekan render semula)' : ''}</small>${chat}</div>`;
  }
  async function finRead() {
    try { const j = await studioCall('pull', { since: (FIN && FIN.finAt ? FIN.finAt : Date.now() - FIN_STALE) - 60e3 }); const d = ((j.docs || []).find(x => x.p === 'edpwa/' + runVid()) || {}).d; if (d && d.finAt && (!FIN || d.finAt >= FIN.finAt - 120e3) && !(FIN && FIN.sentAt && d.finAt < FIN.sentAt - 30e3)) FIN = { ...(FIN || {}), ...d, finAt: Math.max(d.finAt, (FIN || {}).finAt || 0) }; } catch (e) {}
  }
  async function finWatch() { clearTimeout(finT); await finRead(); finDraw(); if (finRun()) finT = setTimeout(finWatch, 6000); }
  /* 2026-11-23 (Mira): jenis render ikut Shoot list. Item Shoot yang ada attachment (sample / produk / brand / bayaran) = Jobs, lain = Creative. */
  let KIND = undefined, KDIR = false, KMAN = false;
  const nk = x => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  async function kindOf() {
    if (KIND !== undefined && (KDIR || KMAN || !(window.ED_MAN || {}).dir)) return KIND;   /* dikira sebelum manifest sampai = kira semula */
    KIND = null; KMAN = !!(window.ED_MAN || {}).dir;
    /* 9 Dis 2026 (Mira): folder projek menang (ANAK AKU dari 05. CREATIVE tersalah masuk PRODUCTS). 01 / 06 = Jobs, 02–05 = Creative. */
    { const fm = String((window.ED_MAN || {}).dir || '').match(/CLAUDE EDITS\/(\d\d)\./); if (fm && /^0[1-6]$/.test(fm[1])) { KDIR = true; return (KIND = /^0[16]$/.test(fm[1]) ? 'product' : 'non'); } }
    try {
      const docs = await new Promise(res => { let done = 0; base.collection('items').onSnapshot(s => { if (!done) { done = 1; res(s.docs.map(d => d.data())); } }); setTimeout(() => { if (!done) { done = 1; res([]); } }, 4000); });
      const man = window.ED_MAN || {}, dir = String(man.dir || ''), keys = [man.title, dir.split('/').slice(-3).join(' '), (dir.match(/CLAUDE EDITS\/[^/]+\/([^/]+)/) || [])[1]].map(nk).filter(k => k.length >= 4);
      const it = docs.find(d => { const t = nk(d.title); return t.length >= 4 && keys.some(k => k.includes(t.slice(0, 10)) || t.includes(k.slice(0, 10))); });
      if (it) KIND = (it.kind ? it.kind === 'job' : !!(it.sample || it.productId || it.brand || it.paid)) ? 'product' : 'non';
    } catch (e) {}
    return KIND;
  }
  window.ED_KIND = () => KIND;
  window.ED_FIN = () => { kindOf().then(k => { try { if (k && (0, eval)(KDIR ? `S.final.tab !== '${k}'` : '!S.final.tab')) { (0, eval)(`S.final.tab = '${k}'; touched(); drawPanel();`); } } catch (e) {} }); finDraw(); if (!FIN) { FIN = {}; readDoc('edpwa/' + runVid()).then(d => { if (d && d.finAt && Date.now() - d.finAt < FIN_STALE * 4) { FIN = d; finDraw(); if (finRun()) finWatch(); } }).catch(() => {}); } };
  window.ED_PROMPT = p => {
    if (!p || p.render === 'draft') return 'Draf tak perlukan Claude. Tekan butang render sekali lagi.';
    const multi = p.multi, src = p.failAsal === 'buang' ? 'fail asal ke Trash' : /^pindah/.test(p.failAsal || '') ? 'pindah folder footage asal projek ke "' + (p.srcTo || '?') + '"' : 'fail asal disimpan';
    return `FINAL PWA (mod jimat token) untuk ${p.title} (id editor ${VID}${multi ? ', ' + p.total + ' video' : ''}). Jangan baca PERATURAN-EDIT.md, jangan tengok frame.
1. python3 ~/MiracikcitTranscribe/studio.py get 'edx/${VID}~edits~${multi ? 'pN' : 'current'}' > edits.json${multi ? ' (N = 1..' + p.total + ')' : ''}; project = medan project dalam studio.py get 'edpwa/${VID}'.
2. python3 ~/.claude/assets/reel-page-template/render_draft.py <project> edits.json <build dalam scratchpad> --final <Produk>_N.mp4
3. Salin mp4 ke 00. SIAP POST.
4. Sheet CONTENT 2026 tab ${p.sheet === 'product' ? 'PRODUCTS' : 'NON PRODUCT'}${p.product ? ' (produk ' + p.product + ')' : ''}: satu baris + caption setiap video.
5. python3 ~/MiracikcitTranscribe/studio.py merge 'edpwa/${VID}' '{"final":"siap"}' dan studio.py scan.
6. ${src}; product listing ${p.productListing === 'buang' ? 'ke Trash' : 'disimpan'}. Fail sementara ke Trash. Laporan 2-3 baris.`;
  };
  window.ED_KINDOF = kindOf;
  setTimeout(() => { try { window.ED_FIN(); } catch (e) {} }, 1500);   // pil render muncul sendiri bila editor dibuka
  window.ED_SEND = async (btn, payload, text, upMsg) => {
    if (finRun() || (DRB && Date.now() - DRB < 20 * 60e3)) { upMsg('Render sedang berjalan. Tunggu siap dulu.'); return; }
    upMsg('Menyimpan pilihan terakhir…');
    try {
      try { await (0, eval)('dbDoc && dbDoc.set(docBody())'); } catch (e) {}   // pastikan edit terbaru dah sampai ke Sheet
      const draft = payload && payload.action === 'upload' && payload.render === 'draft' && (window.ED_MAN || {}).project;
      if (draft) {
        const t0 = Date.now();
        await studioCall('job_add', { type: 'ed_draft', input: { vid: VID } }); DRB = Date.now(); finDraw();
        upMsg('Mac mini sedang render draf 720×1280 (2–6 minit). Kau boleh tutup page ni; draf juga keluar dalam tab Editor Studio.');
        watchDraft(upMsg, t0);
        return;
      }
      if (payload && payload.action === 'render-all' && !payload.combined && !(payload.editors || []).length) {
        const ids = SIBS.map(q => q.id);
        if (ids.length !== +payload.total || SIBS.some((q, i) => q.n !== i + 1)) { upMsg('Tak jumpa semua ' + payload.total + ' video siri ni dalam Studio (jumpa ' + ids.length + '). Render tak dihantar. Beritahu Claude.'); return; }
        payload.editors = ids;
      }
      FIN = { finAt: Date.now(), sentAt: Date.now(), finPct: 2, finStep: 'Menghantar ke Mac mini…', finStatus: 'proses', finChat: '', finRes: [] }; finDraw();
      await studioCall('job_add', { type: 'ed_send', input: { vid: VID, title: (window.ED_MAN || {}).title || '', dir: (window.ED_MAN || {}).dir || '', text, payload } });
      try { localStorage.setItem('edFinRun', JSON.stringify({ vid: VID, fam: FAM, at: Date.now(), T: +payload.total || 1 })); } catch (e) {}
      FIN.finPct = 4; FIN.finStep = 'Arahan sampai di Mac mini'; finDraw(); upMsg(''); finWatch();
    } catch (e) { FIN = null; finDraw(); upMsg('Tak dapat hantar (' + ((e && (e.message || e.code)) || 'ralat') + '). Pilihan kau dah disimpan, cuba lagi.'); }
  };
})();

/* ---- Layout gaya CapCut (2026-11-22 v2): ✕ + Siap di atas, rel tab kiri, video sentiasa di tengah, SATU baris butang,
   timeline semua trek dengan playhead tetap di tengah (seret timeline = seek bila jari berhenti, cubit = zoom),
   tab selain Cut jadi helaian bawah. Butang lama dipanggil terus (click proxy), enjin tak diubah. ---- */
(function () {
  const $ = id => document.getElementById(id);
  const H = document.documentElement;
  H.classList.add('pwa');
  try { if (localStorage.getItem('reelRows') === null) localStorage.setItem('reelRows', '1'); } catch (e) {}   // semua trek (VO, effect, bunyi...) dalam Cut
  const click = id => { const b = $(id); if (b) b.click(); };
  const curTab = () => { const t = document.querySelector('#tabs [aria-selected="true"]'); return t ? t.dataset.tab : ''; };
  const goTab = n => { const t = document.querySelector(`#tabs [data-tab="${n}"]`); if (t) { t.click(); return true; } return false; };
  const G = n => { try { return (0, eval)(n); } catch (e) { return undefined; } };   // pembolehubah enjin (let di skrip editor)
  /* setiap tab tunjuk trek timeline yang berkaitan sahaja (sentiasa nampak di atas panel) */
  const ROWS = { Title: /^(Video|Tajuk)$/, Caption: /^(Video|Caption|Highlight)$/, Highlight: /^(Video|Highlight)$/, Effects: /^(Video|Effects|Zoom)$/, Sticker: /^(Video|Sticker)$/,
    Bunyi: /^(Video|Bunyi|Suara|Suara asal|VO|Muzik|Music|BGM)/i, Warna: /^Video$/, 'Style Board': /^(Video|Tajuk|Caption)$/ };
  function rows() {
    const t = curTab(), re = ROWS[t], ok = n => !re || re.test(n || '');
    const labs = [...document.querySelectorAll('#labels > span')];
    labs.forEach(l => l.classList.toggle('edhide', !ok(l.getAttribute('title'))));
    // trek dipadan ikut id (enjin kadang-kadang pindah trek tajuk keluar dari #inner), trek tanpa id ikut label "ro"
    const ID = { hookTrack: 'Tajuk', capTrack: 'Caption', hlTrack: 'Highlight', zmTrack: 'Zoom', fxTrack: 'Effects', stTrack: 'Sticker', sfxTrack: 'Bunyi', voTrack: 'VO' };
    const roNames = labs.filter(l => l.classList.contains('ro')).map(l => l.getAttribute('title')); let ri = 0;
    document.querySelectorAll('.ed .track, .ed .vrow').forEach(tr => {
      const n = tr.classList.contains('vrow') ? 'Video' : ID[tr.id] || (tr.classList.contains('ro') ? roNames[ri++] : '');
      tr.classList.toggle('edhide', !!n && !ok(n));
    });
    H.classList.toggle('ednotl', t === 'Siap');
  }
  /* 23 Nov (Mira): tab Cut, pembaris + trek video melekat di atas (dalam .rbar); trek lain + panel naik turun bersama (#edlow) */
  function pinVideo() {
    if (curTab() !== 'Potong') return;
    const v = $('vrow'), ri = $('rinner'); if (!v || !ri || v.parentNode === ri) return;
    ri.appendChild(v); v.classList.add('fxsticky');
    const rl = document.querySelector('#rbar > span'); if (rl) rl.innerHTML = '<span class="rlab lv"><svg class="ic"><use href="#i-film"/></svg></span>';
    const lab = document.querySelector('#labels [title="Video"]'); if (lab) lab.hidden = true;
  }
  function sync() {
    const t = curTab();
    H.classList.toggle('edsheet', !!t && (t !== 'Potong' || G('jnSel') > 0 || G('spOpen') || G('!!brSel()')));   /* p24 / p25 / p58: sambungan, kelajuan atau B-roll dipilih = helaian pilih */
    [...H.classList].filter(c => c.startsWith('edtab-')).forEach(c => H.classList.remove(c)); if (t) H.classList.add('edtab-' + t.replace(/\s+/g, ''));
    rows(); pinVideo();
    const l = $('ccTab'); if (l) l.textContent = (document.querySelector('#tabs [aria-selected="true"] .tl, #tabs [aria-selected="true"]') || {}).textContent || t;
  }
  /* playhead tetap di tengah: #inner dan #rinner ada margin 50% (CSS), jadi scrollLeft = masa × pps.
     Enjin juga cuba scroll timeline semasa main (drawHead) — tulisan tu diabaikan supaya tak bergegar; hanya ed-boot yang scroll.
     Semasa main, kedudukan dilicinkan setiap frame (pos enjin bergerak berperingkat). */
  let snapT = 0, touchSc = null, seekT = 0, pinch = null, own = false, disp = 0, lastT = 0, off = null, phDrag = null;
  /* 25 Nov: scrub licin. scrubbing = jari / momentum sedang gerakkan timeline; satu seek setiap frame (enjin tunggu video siap cari frame). */
  let scrubbing = false, finger = false, wheelAt = 0, endTm = 0, sent = -1, prevD = null, edgeL = null, phX = {}, trimOn = 0, trimX = 0, lastPX = 0, lastPY = 0;
  /* 30 Nov 2026 (Mira: scrubber tersangkut / tersekat bila tekan Play di iPhone). Main licin:
     - wasPlay / still / pPos: timeline tunggu sampai jam video betul-betul bergerak (tak merangkak ke depan lalu tersekat masa video baru nak mula).
     - FR: baki sub-piksel. scrollLeft hanya nombor bulat, jadi timeline dulu melompat 1 px berperingkat dan playhead bergetar. Sekarang scrollLeft = bahagian bulat,
       bakinya (0 hingga 1 px) dianjak dengan transform pada #inner / #rinner; playhead duduk tepat di tengah sepanjang main.
     - halt(): hentikan momentum iOS bila Play ditekan sejurus lepas seret (scroller yang masih meluncur berebut dengan scrollLeft dari kod).
     - GEO: saiz scroller diukur bila berubah sahaja (ResizeObserver), bukan setiap frame (elak layout paksa 60 kali sesaat).
     - state(): baca pembolehubah enjin melalui satu fungsi, bukan eval setiap frame. */
  let wasPlay = false, still = 0, pPos = -1, gDirty = true, gAt = 0, gPps = 0, peek = null, haltN = 0, rawT = 0;
  const GEO = new Map(), FR = {}, FL = window.__edFl = { n: 0, max: 0, o50: 0, o100: 0, halt: 0, wait: 0 };
  const state = () => { try { if (!peek) peek = (0, eval)('(function () { return [pps, pos, playing, dr]; })'); return peek(); } catch (e) { return null; } };
  function measure(t) { gDirty = false; gAt = t; [$('tscroll'), $('rscroll')].forEach(el => { if (!el) return; let g = GEO.get(el); if (!g) GEO.set(el, g = {}); g.w = el.clientWidth; g.max = Math.max(0, el.scrollWidth - g.w); g.ol = el.offsetLeft; }); }
  function setFr(el, v) { const id = el.id === 'tscroll' ? 'inner' : 'rinner'; v = v > 0.01 ? Math.round(v * 100) / 100 : 0; if ((FR[id] || 0) === v) return; FR[id] = v; const n = $(id); if (n) n.style.transform = v ? 'translate3d(' + (-v) + 'px,0,0)' : ''; }
  function halt() { [$('tscroll'), $('rscroll')].forEach(el => { if (el) el.style.overflowX = 'hidden'; }); haltN = 2; FL.halt++; }
  const eng = s => { try { return (0, eval)(s); } catch (e) {} };   /* 24 Nov: off = jarak playhead dari kiri timeline (px); tak lagi tetap di tengah */
  const SL = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollLeft');
  function lock(sc) {
    if (sc.dataset.lk) return; sc.dataset.lk = '1';
    Object.defineProperty(sc, 'scrollLeft', { configurable: true, get() { return SL.get.call(this); }, set(v) { if (own) SL.set.call(this, v); } });
  }
  function setSL(sc, x) { own = true; SL.set.call(sc, x); own = false; }
  // tab Cut: timeline penuh (#tscroll). Tab lain: hanya trek tab tu di bawah pembaris (#rscroll), trek video disorok.
  const scroller = () => (H.classList.contains('edsheet') ? $('rscroll') : $('tscroll'));
  function flash() { try { if (navigator.vibrate) navigator.vibrate(8); } catch (x) {} H.classList.add('edsnap'); clearTimeout(snapT); snapT = setTimeout(() => H.classList.remove('edsnap'), 260); }
  function scrubStart() {
    scrubbing = true; sent = -1; prevD = null; if (G('playing')) eng('stop()');
    [$('tscroll'), $('rscroll')].forEach(el => { if (el) setFr(el, 0); });
    edgeL = null; try { const S = G('S'), st = G('startOf'); edgeL = S.clips.map((c, i) => st(i)); edgeL.push(G('total()')); } catch (e) {}
    eng('scrubSet(1)');
  }
  function scrubEnd() {
    if (!scrubbing) return; scrubbing = false; clearTimeout(endTm);
    const pps = G('pps');   /* lepas jari: kalau dalam 3 px dari hujung klip, duduk tepat di situ (semasa seret tak melekat) */
    if (pps && edgeL) { const thr = 3 / pps, hit = edgeL.find(e => Math.abs(e - disp) < thr); if (hit != null && hit !== disp) { disp = hit; flash(); } }
    window.__edSeek = disp; eng('seek(window.__edSeek); scrubSet(0)');
  }
  function follow(t) {
    const f0 = performance.now(), st = state(), pps = st && st[0], pos = st ? st[1] : null, playing = !!(st && st[2]), sc = scroller();
    const dt = lastT ? Math.min(0.1, (t - lastT) / 1000) : 0, raw = rawT ? t - rawT : 0; lastT = t; rawT = t;
    if (sc && pps && pos != null) {
      if (playing && !wasPlay) {   /* Play baru ditekan */
        if (scrubbing) halt();   // timeline masih meluncur: hentikan momentum dulu
        scrubbing = false; clearTimeout(endTm); disp = pos; pPos = pos; still = 1;
      }
      if (playing !== wasPlay) document.body.classList.toggle('edplay', playing);   /* 30 Nov (Mira lulus): semasa main, kabur kaca dimatikan pada bar yang ada video / timeline di belakangnya (ed-capcut.css, body.edplay) */
      if (!playing && wasPlay) [$('tscroll'), $('rscroll')].forEach(el => { if (el) setFr(el, 0); });   // main tamat: buang baki sub-piksel dulu (sebelum blok tarik pemegang guna transform yang sama)
      if (playing && wasPlay) { FL.n++; if (raw > FL.max) FL.max = Math.round(raw); if (raw > 50) FL.o50++; if (raw > 100) FL.o100++; }   // rekod kelancaran (lihat diagLite)
      wasPlay = playing;
      if (scrubbing && playing) { scrubbing = false; clearTimeout(endTm); }
      if (scrubbing) { if (disp !== sent) { sent = disp; window.__edSeek = disp; eng('seek(window.__edSeek)'); } }   // gambar ikut jari, satu seek setiap frame
      else if (playing) {   // ikut jam video dengan lembut, tanpa lompat
        if (pos !== pPos) { pPos = pos; still = 0; } else { still += dt; if (still > 0.12) FL.wait += dt; }
        const err = pos - disp, run = still < 0.12;   /* run = jam video sedang bergerak. Kalau belum (video baru nak mula / buffering), timeline tunggu di situ, tak jalan dulu */
        if (Math.abs(err) > 0.5) disp = pos; else disp += (run ? dt : 0) + err * Math.min(1, dt * (run ? 6 : 12));
      }
      else disp = pos;
      { const d = st[3], tr = d && d.k === 'trim';   /* 25 Nov (ikut CapCut): tarik pemegang KIRI = hujung kiri klip ikut jari (timeline dianjak), hujung kanan kekal */
        if (tr && d.moved) { try { const c = G('S').clips[d.i], ts = $('tscroll'), sp = c.sp || 1; if (d._sl == null) { d._sl = SL.get.call(ts); const rs0 = $('rscroll'); d._slr = rs0 ? SL.get.call(rs0) : d._sl; }   /* dua scroller boleh beza beberapa px (lebar tak sama): simpan asas masing-masing */
          /* jari dekat tepi timeline: timeline bergerak sendiri dan klip terus dipanjangkan / dipendekkan (ikut CapCut). Berhenti bila footage klip dah habis. */
          { const r = ts.getBoundingClientRect(), EDGE = 44, dir = lastPX < r.left + EDGE ? -1 : lastPX > r.right - EDGE ? 1 : 0;
            if (dir) { const depth = Math.min(1, (dir < 0 ? r.left + EDGE - lastPX : lastPX - (r.right - EDGE)) / EDGE), grow = (d.side === 'l') === (dir < 0);
              const can = grow ? (d.side === 'l' ? c.in > c.srcMin + 1e-3 : c.out < c.srcMax - 1e-3) : (c.out - c.in > G('MIN_CLIP') + .02);
              if (can) { d.ax = (d.ax || 0) + dir * (90 + 260 * depth) * dt; document.dispatchEvent(new PointerEvent('pointermove', { clientX: lastPX, clientY: lastPY, bubbles: true })); } } }
          const want = d._sl + (d.ax || 0), rs = $('rscroll');   /* timeline TAK dianjak semasa tarik (enjin gerakkan klip sendiri); hanya bergerak bila jari di tepi skrin (ax) */
          [[ts, want], [rs, d._slr + (d.ax || 0)]].forEach(([el, w]) => { if (!el) return; const x = Math.max(0, w); if (Math.abs(SL.get.call(el) - x) > 0.5) setSL(el, x); });
          /* di hujung timeline scroll tak boleh pergi lagi: baki dianjak dengan transform supaya hujung klip tetap ikut jari */
          const res = Math.round(want - SL.get.call(ts)); if (res !== trimX) { trimX = res; ['inner', 'rinner'].forEach(id => { const el = $(id); if (el) { el.style.transition = ''; el.style.transform = res ? 'translateX(' + (-res) + 'px)' : ''; } }); } } catch (e) {} }
        if (!tr && trimX) { trimX = 0; ['inner', 'rinner'].forEach(id => { const el = $(id); if (el) { el.style.transition = 'transform .26s ease-out'; el.style.transform = ''; setTimeout(() => { el.style.transition = ''; }, 300); } }); }
        if (tr && scrubbing) { scrubbing = false; clearTimeout(endTm); eng('scrubOn = false; vsWant = null'); }   /* pemegang disentuh semasa timeline masih meluncur: tamatkan scrub, jangan lompat balik */
        /* semasa tarik, mesej panjang video (#lenbar) boleh muncul / hilang dan tolak timeline naik turun di bawah jari: kunci tingginya sampai jari dilepas */
        if (tr && !trimOn) { const lb = $('lenbar'); if (lb) { const h = lb.offsetHeight; if (h) { lb.style.height = h + 'px'; lb.style.overflow = 'hidden'; } else lb.style.display = 'none'; } }
        if (tr) trimOn = 1; else if (trimOn) { trimOn = 0;   /* lepas jari: timeline TAK bergerak; playhead kekal di tengah dan gambar tunjuk saat di bawah playhead (macam CapCut) */
          try { window.__edSeek = Math.max(0, SL.get.call($('tscroll')) / pps); eng('seek(window.__edSeek)'); disp = G('pos'); } catch (e) {} const lb = $('lenbar'); if (lb) { lb.style.height = ''; lb.style.overflow = ''; lb.style.display = ''; } } }   /* lepas jari: timeline meluncur balik ke playhead, bukan melompat */
      if (haltN && !--haltN) { [$('tscroll'), $('rscroll')].forEach(el => { if (el) el.style.overflowX = ''; }); gDirty = true; }
      if (gDirty || pps !== gPps || t - gAt > 400) { gPps = pps; measure(t); }
      const cw = (GEO.get(sc) || {}).w || sc.clientWidth; off = cw / 2;   /* Fasa 2 (24 Nov, Mira): playhead ikut CapCut, tetap di tengah */
      const drive = !scrubbing && !finger && !phDrag, sub = drive && playing && !trimOn;   /* sub = main: gerak sub-piksel, playhead dikunci di tengah */
      [$('tscroll'), $('rscroll')].forEach(el => { if (!el) return; const g = GEO.get(el) || {}, cur = SL.get.call(el); g.vs = cur;   /* g.vs = kedudukan yang KELIHATAN (scroll + baki sub-piksel) */
        if (!drive) { setFr(el, 0); return; }
        const w = g.w || cw, x = Math.max(0, Math.min(g.max || 0, disp * pps + w / 2 - off));
        if (sub) { const xi = Math.floor(x + 1e-3); if (cur !== xi) setSL(el, xi); setFr(el, x - xi); g.vs = x; }
        else { setFr(el, 0); if (Math.abs(cur - x) > 0.5) { setSL(el, x); g.vs = Math.round(x); } } });
      [['edph', $('tscroll')], ['edph2', $('rscroll')]].forEach(([id, el]) => { const ph = $(id); if (!ph || !el) return; const g = GEO.get(el) || {}, w = g.w || 0;
        const x = (scrubbing && el === touchSc) || trimOn ? w / 2 : w / 2 + disp * pps - (g.vs || 0)   /* semasa tarik pemegang playhead kekal di tengah (ikut CapCut) */, L = Math.round(((g.ol || 0) + x) * 4) / 4, vis = x < -2 || x > w + 2 ? 'hidden' : '';
        const o = phX[id] || (phX[id] = {}); if (o.l !== L) { o.l = L; ph.style.left = L + 'px'; } if (o.v !== vis) { o.v = vis; ph.style.visibility = vis; } });
    }
    if (playing) { const fd = performance.now() - f0; if (fd > 12) { FL.js = (FL.js || 0) + 1; if (fd > (FL.jmax || 0)) FL.jmax = Math.round(fd); } }
    requestAnimationFrame(follow);
  }
  function timeline() {
    const tsc = $('tscroll'), rsc = $('rscroll'); if (!tsc || !rsc || tsc.dataset.cc) return; tsc.dataset.cc = '1';
    const ed = document.querySelector('.ed'), rb = document.querySelector('.rbar');
    if (ed && !$('edph')) ed.insertAdjacentHTML('beforeend', '<div class="edph" id="edph" aria-hidden="true"></div>');
    if (rb && !$('edph2')) rb.insertAdjacentHTML('beforeend', '<div class="edph" id="edph2" aria-hidden="true"></div>');
    [$('edph'), $('edph2')].forEach(ph => { if (!ph) return; const sc = ph.id === 'edph' ? tsc : rsc;
      const mv = e => { if (!phDrag) return; e.preventDefault(); const r = sc.getBoundingClientRect(); const pps = G('pps'); if (!pps) return;
        off = Math.max(0, Math.min(r.width, e.clientX - r.left)); const t = Math.max(0, (SL.get.call(sc) + off - sc.clientWidth / 2) / pps); disp = t;
        clearTimeout(seekT); seekT = setTimeout(() => { try { window.__edSeek = t; (0, eval)('seek(window.__edSeek); drawStickers && drawStickers();'); } catch (e2) {} }, 30); };
      ph.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); phDrag = 1; ph.setPointerCapture(e.pointerId); if (G('playing')) { try { (0, eval)('stop()'); } catch (e2) {} } });
      ph.addEventListener('pointermove', mv);
      ['pointerup', 'pointercancel'].forEach(ev => ph.addEventListener(ev, () => { phDrag = null; }));
    });
    const arm = () => { clearTimeout(endTm); endTm = setTimeout(() => { if (finger) return; scrubEnd(); }, 140); };
    /* 25 Nov: lepas tarik pemegang klip, enjin lukis semula timeline pada pointerup, jadi touchend hilang (elemen dah dibuang) dan "finger" tersangkut hidup:
       timeline berhenti ikut playhead sampai sentuhan seterusnya. pointerup (fasa capture, sebelum lukis semula) sentiasa sampai. */
    ['pointerdown', 'pointermove'].forEach(ev => addEventListener(ev, e => { lastPX = e.clientX; lastPY = e.clientY; }, true));
    addEventListener('pointerup', e => { if (e.pointerType !== 'mouse' && finger) { finger = false; if (scrubbing) arm(); } }, true);
    try { const ro = new ResizeObserver(() => { gDirty = true; }); [tsc, rsc, $('inner'), $('rinner')].forEach(el => { if (el) ro.observe(el); }); } catch (e) {}
    addEventListener('resize', () => { gDirty = true; });
    [tsc, rsc].forEach(sc => {
      lock(sc);
      const mark = () => { touchSc = sc; };
      ['touchstart', 'touchmove', 'pointerdown', 'wheel'].forEach(ev => sc.addEventListener(ev, mark, { passive: true }));
      sc.addEventListener('wheel', () => { wheelAt = Date.now(); }, { passive: true });
      /* 30 Nov (Mira lulus, ikut CapCut): sentuh timeline semasa main = terus pause. Dulu video terus jalan selagi jari tak diseret, dan timeline beku di bawah jari. */
      sc.addEventListener('touchstart', () => { if (G('playing')) eng('stop()'); }, { passive: true });
      const fin = e => { finger = e.touches.length > 0; if (!finger && scrubbing) arm(); };
      ['touchstart', 'touchend', 'touchcancel'].forEach(ev => sc.addEventListener(ev, fin, { passive: true }));
      /* 30 Nov: kalau timeline dilukis semula semasa jari masih di atasnya (pinch zoom, sync dari device lain), elemen yang disentuh dah dibuang dari page,
         jadi touchend tak naik ke scroller dan "finger" tersangkut hidup (scrub tak tamat, timeline tak ikut). touchend SENTIASA dihantar ke elemen asal: dengar di situ juga. */
      sc.addEventListener('touchstart', e => { const tg = e.target; if (!tg || tg === sc || tg.__edFin) return; tg.__edFin = 1;
        const end = ev => { if (ev.touches.length) return; tg.__edFin = 0; tg.removeEventListener('touchend', end); tg.removeEventListener('touchcancel', end); if (!tg.isConnected) fin(ev); };
        tg.addEventListener('touchend', end, { passive: true }); tg.addEventListener('touchcancel', end, { passive: true }); }, { passive: true });
      sc.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { finger = true; const up = () => { finger = false; removeEventListener('pointerup', up, true); if (scrubbing) arm(); }; addEventListener('pointerup', up, true); } }, { passive: true });
      sc.addEventListener('scroll', () => {
        if (sc !== touchSc || G('dr') || (window.ED_CLIPMOVE && window.ED_CLIPMOVE.on)) return;   /* 3 Dis (Codex 2): skrol tepi semasa susun klip bukan scrub */
        if (!scrubbing) { if (!finger && Date.now() - wheelAt > 250) return; scrubStart(); }   // scroll oleh program, bukan jari
        const x = SL.get.call(sc), other = sc === tsc ? rsc : tsc; if (Math.abs(SL.get.call(other) - x) > 0.5) setSL(other, x);
        const pps = G('pps'); if (!pps) return;   /* seret timeline = scrub video; playhead tetap di tengah, video ikut jari tepat (tak melekat di hujung klip) */
        disp = Math.max(0, x / pps);
        if (edgeL && prevD != null && prevD !== disp) { const a = Math.min(prevD, disp), b = Math.max(prevD, disp); if (edgeL.some(e => e > a && e <= b)) flash(); }   // lalu hujung klip: kelip kuning + getaran (di phone yang benarkan)
        prevD = disp; arm();
      }, { passive: true });
      sc.addEventListener('touchstart', e => { if (e.touches.length === 2) { const z = $('zoom'); pinch = { d: Math.abs(e.touches[0].clientX - e.touches[1].clientX) || 1, z: +(z && z.value) || 25 }; } }, { passive: true });
      sc.addEventListener('touchmove', e => {
        if (!pinch || e.touches.length !== 2) return;
        const d = Math.abs(e.touches[0].clientX - e.touches[1].clientX) || 1, z = $('zoom'); if (!z) return;
        const v = Math.max(+z.min || 0, Math.min(+z.max || 100, Math.round(pinch.z + (d / pinch.d - 1) * 60)));
        if (+z.value !== v) { z.value = v; z.dispatchEvent(new Event('input', { bubbles: true })); }
      }, { passive: true });
      sc.addEventListener('touchend', e => { if (e.touches.length < 2) pinch = null; }, { passive: true });
    });
    requestAnimationFrame(follow);
  }
  function build() {
    const top = $('top'), sc = document.querySelector('.stagecol'), tr = document.querySelector('.transport');
    if (!top || !sc || !tr || !$('tscroll')) return false;
    if (top.dataset.cc) return true;
    top.dataset.cc = '1';
    const edApp = (() => { try { return localStorage.getItem('edApp') === '1'; } catch (e) { return false; } })();   // app Editor sendiri (Home Screen): ✕ balik ke senarai projek, bukan Studio
    top.insertAdjacentHTML('afterbegin', edApp ? '<a class="edx" href="../../" aria-label="Senarai projek">✕</a>' : '<a class="edx" href="../../../#editor" aria-label="Balik ke Studio">✕</a>');
    top.insertAdjacentHTML('beforeend', '<button class="edsiap" id="edSiap" type="button">Siap</button>');
    const ic = n => `<svg class="ic"><use href="#${n}"/></svg>`;
    tr.insertAdjacentHTML('afterbegin', `<span class="cctc" id="ccTc">0:00</span>
      <button type="button" class="chip cc" data-p="toStart" aria-label="Ke permulaan">${ic('i-start')}</button>
      <button type="button" class="chip cc" data-p="fBack" aria-label="Undur 1 frame">${ic('i-fback')}</button>
      <button type="button" class="chip cc ccplay" data-p="play" aria-label="Main / henti"><svg class="ic"><use id="ccPlayIc" href="#i-play"/></svg></button>
      <button type="button" class="chip cc" data-p="fFwd" aria-label="Maju 1 frame">${ic('i-ffwd')}</button>
      <button type="button" class="chip cc" data-p="undo" aria-label="Undo">${ic('i-undo')}</button>
      <button type="button" class="chip cc ccredo" data-p="redo" aria-label="Redo">${ic('i-undo')}</button>
      <button type="button" class="chip cc cckey" data-p="split" aria-label="Belah klip">${ic('i-split')}</button>
      <button type="button" class="chip cc cckey" data-p="del" aria-label="Buang">${ic('i-del')}</button>
      <button type="button" class="chip cc ccswap" data-p="swapClip" aria-label="Tukar klip dipilih">⇄</button>
      <span class="ccsep" aria-hidden="true"></span>`);
    tr.insertAdjacentHTML('beforeend', `<button type="button" class="chip cc cctool" data-p="resetAll" aria-label="Reset ke editing asal">${ic('i-reset')}</button>`);
    /* 24 Nov: zoom di hujung kanan bar (sentiasa nampak): swipe kanan = besar, kiri = kecil. Butang main kedua di tepi kanan video. */
    tr.insertAdjacentHTML('beforeend', `<div class="cczoom" id="ccZoom" role="slider" aria-label="Zoom timeline, swipe kiri kanan"><span>−</span><b>🔍</b><span>+</span><i id="ccZv"></i></div>`);
    sc.insertAdjacentHTML('beforeend', `<button type="button" class="ccplay2" id="ccPlay2" aria-label="Main / henti"><svg class="ic"><use id="ccPlayIc2" href="#i-play"/></svg></button>`);
    $('ccPlay2').addEventListener('pointerdown', e => e.stopPropagation());
    $('ccPlay2').onclick = e => { e.stopPropagation(); e.preventDefault(); click('play'); };
    { const zb = $('ccZoom'); let z0 = null;
      const zv = () => { const z = $('zoom'); const v = $('ccZv'); if (z && v) v.style.width = ((+z.value - +z.min) / ((+z.max - +z.min) || 1) * 100) + '%'; };
      zb.addEventListener('pointerdown', e => { const z = $('zoom'); if (!z) return; e.preventDefault(); z0 = { x: e.clientX, v: +z.value }; zb.setPointerCapture(e.pointerId); zb.classList.add('on'); });
      zb.addEventListener('pointermove', e => { const z = $('zoom'); if (!z0 || !z) return; const v = Math.max(+z.min, Math.min(+z.max, Math.round(z0.v + (e.clientX - z0.x) * 0.6)));
        if (+z.value !== v) { z.value = v; z.dispatchEvent(new Event('input', { bubbles: true })); zv(); } });
      ['pointerup', 'pointercancel'].forEach(ev => zb.addEventListener(ev, () => { z0 = null; zb.classList.remove('on'); }));
      zv(); }
    const st = $('stage'); if (st) st.insertAdjacentHTML('beforeend', `<button type="button" class="ccbig" id="ccBig" aria-label="Besarkan video" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2.2"/></svg></button>`);
    sc.insertAdjacentHTML('afterend', `<div class="edshd" id="edshd"><b id="ccTab"></b><span class="sp"></span></div>`);
    tr.addEventListener('click', e => { const b = e.target.closest('button[data-p]'); if (b) { e.stopPropagation(); click(b.dataset.p); } }, true);
    $('ccBig').addEventListener('pointerdown', e => e.stopPropagation());
    $('ccBig').onclick = e => { e.stopPropagation(); e.preventDefault(); const on = H.classList.toggle('edbig'); $('ccBig').setAttribute('aria-pressed', on); window.dispatchEvent(new Event('resize')); };
    /* ===== Fasa 2 (24 Nov 2026, Mira lulus lakaran v2): tepi kanan (DONE, masa, simpan, besarkan, main), MORE, lompat ‹ ›, + footage ===== */
    sc.insertAdjacentHTML('beforeend', `<div class="ccside" id="ccSide"><div class="ccrow"><a class="ccback" href="${edApp ? '../../' : '../../../#editor'}" aria-label="${edApp ? 'Balik ke senarai projek' : 'Balik ke Studio'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></a><button type="button" class="ccdone" id="ccDone">DONE</button></div><span class="cctc2" id="ccTc2">0:00</span><span class="ccsv" id="ccSv" role="status"></span><span class="sp"></span></div>
      <button type="button" class="ccmore" id="ccMore" aria-haspopup="true" aria-expanded="false">MORE</button>`);
    $('ccSide').append($('ccBig'), $('ccPlay2'));
    /* 5 Dis 2026 (Mira lulus lakaran https://claude.ai/artifact/Cp8CUSP5JEWcsAHpJNodxm): DONE = render terus, tab Siap dibuang.
       Helaian: nombor video siri boleh ditick (yang dah final = "siap", tak ditick), baris amaran (Go satu-satu), "Render N video dipilih" + "Render video ni sahaja".
       Pil "Render k/T · NN%" bawah status simpan (ikut video yang menghantar, edFinRun), toast setiap video siap, helaian keputusan ✓ / ✕ + Cuba lagi.
       Jenis video ikut Shoot list (ED_KINDOF); tak jumpa = tanya Jobs / Creative dalam helaian. Fail asal + listing sentiasa simpan (p69). */
    document.body.insertAdjacentHTML('beforeend', `<div class="ccveil" id="ccDVeil" hidden></div><div class="ccdsheet" id="ccDSheet" hidden role="dialog" aria-label="Render final"></div>`);
    { const sh = $('ccDSheet'), ve = $('ccDVeil'), open = on => { sh.hidden = ve.hidden = !on; if (!on) sh.querySelectorAll('video').forEach(v => { try { v.pause(); } catch (e) {} }); };
      const vid = window.ED_VID || '', sibs = () => (window.ED_SIBS ? window.ED_SIBS() : []);
      const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
      const dot = n => `<i class="tkdot t-${n > 1 ? 'md' : 'lo'}" aria-label="Token ${n > 1 ? 'sederhana' : 'rendah'}: caption Claude setiap video"></i>`;
      const goVid = id => { location.href = '../' + encodeURIComponent(id) + '/'; };
      let pick = null, view = 'main', kind = null, lastF = null;
      const series = () => { const L = sibs(); return L.length > 1 ? L : [{ id: vid, n: 1, x: {} }]; };
      const isDone = q => !!(q.x && (q.x.final === 'siap' || q.x.pub));
      const checks = () => { try { return (G('runChecks()') || []).filter(x => !x.ok); } catch (e) { return []; } };
      const title = () => String(G('D.title') || (window.ED_MAN || {}).title || '').replace(/\s*\d+\s*·.*$/, '').replace(/\s+(?:hs|p|part|vid)\s*\d+$/i, '');
      function main() {
        const L = series(), multi = L.length > 1;
        if (!pick) pick = new Set(L.filter(q => !isDone(q)).map(q => q.id));
        const n = L.filter(q => pick.has(q.id)).length, bad = checks().length;
        const cur = L.find(q => q.id === vid) || L[0];
        sh.innerHTML = `<b class="dh">Render final${title() ? ' · ' + E(title()) : ''}</b>
          ${multi ? `<div class="dparts">${L.map(q => `<button type="button" class="dpart${pick.has(q.id) ? ' on' : ''}${isDone(q) ? ' done' : ''}${q.id === vid ? ' cur' : ''}" data-tk="${E(q.id)}" aria-pressed="${pick.has(q.id)}" aria-label="Video ${q.n}${isDone(q) ? ', dah siap' : ''}">${q.n}</button>`).join('')}</div>` : ''}
          ${bad ? `<button type="button" class="dwarn2" data-v="chk"><span>${bad} perkara perlu tengok</span><em>Go</em></button>` : ''}
          ${kind ? '' : `<div class="dkind"><span>Jenis video?</span><button type="button" data-kd="product">Jobs</button><button type="button" data-kd="non">Creative</button></div>`}
          ${multi ? `<button type="button" class="big fin" data-r="pick"${n && kind ? '' : ' disabled'}><b>Render ${n} video dipilih</b><span>Final 1080×1920</span>${dot(n)}</button>` : ''}
          <button type="button" class="big${multi ? '' : ' fin'}" data-r="one"${kind && !isDone(cur) ? '' : ' disabled'}><b>Render video ni${multi ? ' sahaja' : ''}</b><span>${isDone(cur) ? 'Video ni dah siap final' : 'Final 1080×1920'}</span>${dot(1)}</button>
          <button type="button" class="x" data-r="">Tutup</button>`;
      }
      function chk() {
        const c = checks();
        sh.innerHTML = `<b class="dh">Perlu tengok</b>${c.map((x, i) => `<div class="drow"><b class="bad">!</b><span>${E(x.text)}</span>${x.go !== undefined ? `<button type="button" class="dmini" data-cg="${i}">Go</button>` : ''}</div>`).join('') || '<div class="drow"><b class="ok">✓</b><span>Semua okay</span></div>'}
          <button type="button" class="big fin" data-v="main"><b>Render juga</b><span>Balik ke pilihan render</span></button><button type="button" class="x" data-r="">Tutup</button>`;
      }
      const RES_SEEN = 'edFinSeen';
      /* 18 Dis 2026 (Mira): ▶ Watch final dalam skrin Render siap. Main salinan tengok 720p (~8 MB, tengok.py, doc sync/tengok)
         terus dari Drive dengan studioChunk, bukan tunggu fail penuh naik ke Drive. Padanan ikut nama fail dalam finStep. */
      let TGD = null, tgAt = 0, tgUrl = '';
      async function tgLoad(F) { if (!F || F.finStatus !== 'siap' || tgAt === F.finAt) return; tgAt = F.finAt;
        try { const j = await studioCall('pull', { since: (F.finAt || Date.now()) - 120e3 }); const d = ((j.docs || []).find(x => x.p === 'sync/tengok') || {}).d;
          if (d && d.files) { TGD = d.files; if (!sh.hidden && view === 'res') draw(); } } catch (e) { tgAt = 0; } }
      const tgFor = F => { const N = String((F && F.finStep) || '').split(', ').filter(Boolean); return Object.values(TGD || {}).filter(t => N.includes(t.n)); };
      const tgNm = t => String(t.n || '').replace(/\.\w+$/, '').replace(/[_-]+/g, ' ');
      async function tgPlay(t) { view = 'tg';
        sh.innerHTML = `<b class="dh">${E(tgNm(t))}</b><div class="drow"><b class="ok">⏳</b><span id="tgPc">Ambil video · 0%</span></div><button type="button" class="x" data-v="res">Tutup</button>`;
        try { const L = 5e6, tot = +t.z || +(await studioChunk(t.d, 0, 2)).total || 0, parts = [], offs = []; let got = 0; if (!tot) throw new Error('kosong');
          for (let s = 0; s < tot; s += L) offs.push(s);
          await Promise.all(offs.map(async (s, i) => { let j; for (let n = 0; ; n++) { try { j = await studioChunk(t.d, s, L); break; } catch (e) { if (n >= 2) throw e; await new Promise(r => setTimeout(r, 1500)); } }
            const b = atob(j.b64 || ''), a = new Uint8Array(b.length); for (let k = 0; k < b.length; k++) a[k] = b.charCodeAt(k);
            parts[i] = a; got += a.length; const p = document.getElementById('tgPc'); if (p) p.textContent = 'Ambil video · ' + Math.min(99, Math.round(got / tot * 100)) + '%'; }));
          if (view !== 'tg' || sh.hidden) return;
          if (tgUrl) URL.revokeObjectURL(tgUrl); tgUrl = URL.createObjectURL(new Blob(parts, { type: 'video/mp4' }));
          sh.innerHTML = `<b class="dh">${E(tgNm(t))}</b><video class="tgv" src="${tgUrl}" controls playsinline autoplay></video><button type="button" class="x" data-v="res">Tutup</button>`;
        } catch (e) { if (view === 'tg') sh.innerHTML = `<b class="dh">${E(tgNm(t))}</b><div class="drow"><b class="bad">✕</b><span>Tak dapat ambil video. Cuba lagi.</span></div><button type="button" class="x" data-v="res">Tutup</button>`; } }
      function res(F) {
        const R = (F && F.finRes) || [], L = series(), bad = R.filter(r => !r.ok).length, ok = R.length - bad; tgLoad(F);
        const T = R.length || 1, err = F && F.finStatus === 'error', run = F && F.finStatus === 'proses';
        sh.innerHTML = `<b class="dh">${run ? 'Sedang render · ' + (+F.finPct || 0) + '%' : err && !ok ? 'Render gagal' : err ? 'Render terhenti · ' + ok + ' / ' + T : 'Render siap · ' + ok + ' / ' + T}</b>
          ${R.map(r => { const q = L.find(z => z.n === r.n); return `<div class="drow"><b class="${r.ok ? 'ok' : 'bad'}">${r.ok ? '✓' : '✕'}</b><span>Video ${r.n} · ${r.ok ? (run ? 'dirender' : err ? 'dirender, Sheet belum ditulis' : 'masuk To Publish') : E(r.err || 'gagal')}</span>${!r.ok && q && !run ? `<button type="button" class="dmini" data-rt="${E(q.id)}" data-rn="${r.n}">Cuba lagi</button>` : ''}</div>`; }).join('')}
          ${run ? `<div class="drow"><span>${E(F.finStep || '')}</span></div>` : ''}${!run && F && F.finStatus === 'siap' ? tgFor(F).map(t => `<button type="button" class="big fin" data-tg="${E(t.d)}"><b>▶ Watch final</b><span>${E(tgNm(t))}</span></button>`).join('') : ''}${!R.length && err ? `<div class="drow"><b class="bad">✕</b><span>${E(F.finStep || 'ralat')}</span><button type="button" class="dmini" data-v="main">Cuba lagi</button></div>` : ''}
          <button type="button" class="x" data-r="">Tutup</button>`;
      }
      const draw = () => (view === 'chk' ? chk() : view === 'res' ? res(lastF || (window.ED_FINSTATE && window.ED_FINSTATE())) : main());
      async function send(L) {
        const items = L.map(q => ({ vid: q.id, n: q.n }));
        const pay = { label: 'RENDER ' + title(), action: 'render-all', total: items.length, editors: items, combined: false, render: 'final', failAsal: 'simpan', srcTo: '', productListing: 'simpan', sheet: kind, product: String(G('S.final.product') || '') };
        const txt = 'RENDER ' + items.length + ' video (' + items.map(i => i.n).join(', ') + '): final, fail asal simpan, sheet ' + (kind === 'product' ? 'PRODUCTS' : 'NON PRODUCT') + '.';
        open(false); pick = null;
        try { localStorage.removeItem(RES_SEEN); } catch (e) {}
        await window.ED_SEND(null, pay, txt, m => { if (m && window.toast) toast(m); });
      }
      $('ccDone').onclick = async e => { e.stopPropagation(); const F = window.ED_FINSTATE && window.ED_FINSTATE();
        if (F && F.finStatus === 'proses' && Date.now() - (F.finAt || 0) < 90 * 60e3) return window.toast && toast('Render sedang berjalan: ' + (F.finPct || 0) + '%');
        view = 'main'; pick = null; kind = (window.ED_KINDOF && await window.ED_KINDOF()) || kind || G('S.final.tab') || null; draw(); open(true); };
      ve.onclick = () => open(false);
      sh.onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
        if (d.tk) { pick.has(d.tk) ? pick.delete(d.tk) : pick.add(d.tk); return draw(); }
        if (d.kd) { kind = d.kd; try { (0, eval)(`S.final.tab = '${kind === 'product' ? 'product' : 'non'}'; touched();`); } catch (er) {} return draw(); }
        if (d.v) { view = d.v; return draw(); }
        if (d.tg) { const t = Object.values(TGD || {}).find(x => x.d === d.tg); if (t) tgPlay(t); return; }
        if (d.cg !== undefined) { const x = checks()[+d.cg]; open(false); if (!x) return;
          try { G(`(function(){ if (playing) stop(); clearPick(); ${x.to && x.to.st !== undefined ? `stSel = ${+x.to.st}; tab = tabOf(S.stickers[stSel]);` : `tab = ${JSON.stringify((x.to && x.to.tab) || 'Potong')};`} ${x.to && x.to.w !== undefined ? `wSel = ${+x.to.w};` : ''} seek(${+x.go} + .05); draw(); })()`); } catch (er) {}
          return; }
        if (d.rt) { const q = series().find(z => z.id === d.rt); if (!q) return;
          (async () => { if (!kind) kind = (window.ED_KINDOF && await window.ED_KINDOF()) || G('S.final.tab') || null; if (!kind) { view = 'main'; pick = new Set([q.id]); return draw(); } send([q]); })(); return; }
        if (d.r === 'pick') return send(series().filter(q => pick.has(q.id)));
        if (d.r === 'one') { const q = series().find(z => z.id === vid) || series()[0]; return send([q]); }
        open(false); };
      /* pil + toast + helaian keputusan, dipanggil finDraw() */
      let seenOk = null;
      window.ED_FINUI = (F, run) => {
        lastF = F; if (!sh.hidden && view === 'res') draw();
        let p = $('ccRun'); if (!p) { $('ccSv').insertAdjacentHTML('afterend', '<span class="ccrun" id="ccRun" role="status" hidden></span>'); p = $('ccRun'); p.onclick = () => { view = 'res'; draw(); open(true); }; }
        if (!F || !F.finAt) { p.hidden = true; return; }
        const R = F.finRes || [], T = (() => { try { return JSON.parse(localStorage.getItem('edFinRun') || '{}').T || R.length || 1; } catch (e) { return R.length || 1; } })();
        const okN = R.filter(r => r.ok).map(r => r.n);
        if (seenOk) okN.filter(n => !seenOk.includes(n)).forEach(n => window.toast && toast('Video ' + n + ' siap dirender'));
        seenOk = okN;
        if (run) { const pc = Math.max(0, Math.min(99, +F.finPct || 0)); p.hidden = false; p.innerHTML = `Render ${Math.min(R.length + 1, T)}/${T} · ${pc}%<i><b style="width:${Math.max(3, pc)}%"></b></i>`; return; }
        p.hidden = true;
        let seen = ''; try { seen = localStorage.getItem(RES_SEEN) || ''; } catch (e) {}
        if ((F.finStatus === 'siap' || F.finStatus === 'error') && seen !== String(F.finAt)) { try { localStorage.setItem(RES_SEEN, String(F.finAt)); } catch (e) {} view = 'res'; draw(); open(true); }
      };
      try { const F = window.ED_FINSTATE && window.ED_FINSTATE(); if (F) window.ED_FINUI(F, F.finStatus === 'proses'); } catch (e) {}
    }
    /* 24 Nov (Mira lulus): tekan lama kad preset = tengok warna ASAL selagi ditekan (banding sebelum / selepas). Tak ubah apa-apa, tak simpan. */
    { let tm = 0, held = false, x0 = 0, y0 = 0;
      const off = () => { clearTimeout(tm); if (!held) return; held = false; H.classList.remove('edcmp');
        try { (0, eval)('(function(){ const h = window.__edCmp; if (!h) return; const c = S.clips[h.i]; if (c) { if (h.g) c.grade = h.g; else delete c.grade; } window.__edCmp = null; lastGrade = ""; applyGrade(S.clips[curIdx]); gradeKick(); })()'); } catch (e) {} };
      document.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('#panel .preset'); if (!b) return; x0 = e.clientX; y0 = e.clientY; clearTimeout(tm);
        tm = setTimeout(() => { try { (0, eval)('(function(){ const c = S.clips[curIdx]; if (!c || !c.grade) return; window.__edCmp = { i: curIdx, g: c.grade }; delete c.grade; lastGrade = ""; applyGrade(c); gradeKick(); })()'); } catch (e2) {}
          if (window.__edCmp) { held = true; H.classList.add('edcmp'); } }, 380); }, true);
      document.addEventListener('pointermove', e => { if (!held && (Math.abs(e.clientX - x0) > 8 || Math.abs(e.clientY - y0) > 8)) clearTimeout(tm); }, true);
      ['pointerup', 'pointercancel'].forEach(ev => document.addEventListener(ev, () => { const was = held; off(); if (was) { const stop = c => { c.stopPropagation(); c.preventDefault(); }; document.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => document.removeEventListener('click', stop, true), 400); } }, true));
      document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('#panel .preset')) e.preventDefault(); }); }
    { const sv = $('saved'), out = $('ccSv');
      const svs = () => { out.textContent = (sv.textContent || '').replace('Semua perubahan disimpan', 'Disimpan'); out.className = 'ccsv' + (/\berr\b/.test(sv.className) ? ' err' : ''); };
      if (sv) { new MutationObserver(svs).observe(sv, { childList: true, characterData: true, subtree: true, attributes: true }); svs(); } }
    /* MORE = bar ikon satu baris di bawah edit bar (Mira 24 Nov: bukan menu tulisan) */
    { const ic2 = n => `<svg class="ic" aria-hidden="true"><use href="#${n}"/></svg>`, sv = d => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
      const bt = (attr, label, icon) => `<button type="button" ${attr} aria-label="${label}" title="${label}">${icon}</button>`;
      tr.insertAdjacentHTML('afterend', `<div class="ccmenu" id="ccMenu" hidden role="toolbar" aria-label="More">` +
        bt('data-t="Sticker"', 'Stickers', ic2('i-star')) + bt('data-t="Bunyi"', 'Sounds', ic2('i-note')) + bt('data-t="Style Board"', 'Style Board', ic2('i-palette')) + bt('data-t="Siap"', 'Render', ic2('i-up')) + bt('data-cv="1"', 'Cover frame: guna frame ni sebagai cover', sv('M5 3.5h14a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V5A1.5 1.5 0 0 1 5 3.5zM12 7.6l1.3 2.7 3 .4-2.2 2.1.5 3-2.6-1.4-2.6 1.4.5-3-2.2-2.1 3-.4z')) +
        `<i aria-hidden="true"></i>` +
        bt('data-c="swapClip"', 'Tukar klip', sv('M4 8h14l-3-3M20 16H6l3 3')) + bt('data-c="muteClip"', 'Mute klip', ic2('i-sound')) + bt('data-c="mvL"', 'Alih klip ke kiri', ic2('i-left')) + bt('data-c="mvR"', 'Alih klip ke kanan', ic2('i-right')) + bt('data-sp="1"', 'Kelajuan klip', ic2('i-speed')) +
        bt('data-c="fBack"', 'Undur 1 frame', ic2('i-fback')) + bt('data-c="fFwd"', 'Maju 1 frame', ic2('i-ffwd')) + bt('data-c="resetAll"', 'Reset semua', ic2('i-reset')) +
        `<i aria-hidden="true"></i>` + bt('data-x="1"', 'Keluar editor', sv('M6 6l12 12M18 6L6 18')) + `</div>`); }
    { const menu = $('ccMenu'), more = $('ccMore');
      const open = on => { menu.hidden = !on; more.setAttribute('aria-expanded', on); window.dispatchEvent(new Event('resize')); };
      more.addEventListener('pointerdown', e => e.stopPropagation());
      more.onclick = e => { e.stopPropagation(); open(menu.hidden); };
      menu.onclick = e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation();
        if (b.dataset.t) { open(false); if (b.dataset.t === 'Siap') $('ccDone').click(); else goTab(b.dataset.t); }
        else if (b.dataset.sp) { const f = G('spToggle'); if (f) f(); }   /* p25 */
        else if (b.dataset.cv) {   /* ★ Cover frame: frame A-roll yang sedang dijeda (kiraan sama dengan butang HD, hdGo) */
          const say = m => window.toast && toast(m);
          const r = G(`(() => { if (playing) return { e: 'Jeda video dulu pada frame yang nak jadi cover' }; if (typeof adjSync === 'function') adjSync(); const v = document.getElementById('mv'), c = S.clips[curIdx];
            if (!v || !c || !c.file || c.pStart == null || c.srcMin == null || !/\\.(mp4|mov|m4v)$/i.test(c.file)) return { e: 'Klip ni tiada footage asal untuk cover' };
            return { file: c.file, t: +Math.max(c.srcMin, Math.min((c.srcMax ?? 1e9) - .02, c.srcMin + (v.currentTime - c.pStart))).toFixed(3) }; })()`);
          if (!r || r.e) return say((r && r.e) || 'Cover frame tak dapat ditetapkan');
          if (!window.ED_COVER) return say('Belum sedia. Cuba sekejap lagi');
          Promise.resolve(window.ED_COVER.pin({ file: r.file, t: r.t, at: Date.now() })).then(() => say('★ Frame ni jadi cover bila render final'), () => say('Tak dapat simpan. Semak internet dan cuba lagi')); }
        else if (b.dataset.c) click(b.dataset.c);          // alat klip: bar kekal terbuka (cth tekan frame berkali-kali)
        else if (b.dataset.x) location.href = edApp ? '../../' : '../../../#editor'; };
      const moreOn = () => more.classList.toggle('on', !menu.hidden || /^(Sticker|Bunyi|Style Board)$/.test(curTab()));
      new MutationObserver(moreOn).observe($('tabs'), { attributes: true, childList: true, subtree: true, attributeFilter: ['aria-selected'] });
      new MutationObserver(moreOn).observe(menu, { attributes: true, attributeFilter: ['hidden'] }); moreOn(); }
    tr.insertAdjacentHTML('beforeend', `<span class="ccjump"><button type="button" id="ccPrev" aria-label="Lompat ke effect / highlight / sticker sebelum"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 6l-6 6 6 6"/></svg></button><button type="button" id="ccNext" aria-label="Lompat ke effect / highlight / sticker seterusnya"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 6l6 6-6 6"/></svg></button></span>`);
    { const jump = dir => {
        const S = G('S'), pos = G('pos') || 0, t = curTab(), f = G('tabOf'); let xs = (S && S.stickers) || [];
        if (f && /^(Title|Highlight|Effects|Sticker)$/.test(t)) xs = xs.filter(x => { try { return f(x) === t; } catch (e) { return false; } });
        const ts = [...new Set(xs.map(x => +x.t).filter(v => v >= 0))].sort((a, b) => a - b);
        const to = dir > 0 ? ts.find(v => v > pos + 0.05) : ts.slice().reverse().find(v => v < pos - 0.05);
        if (to == null) { if (window.toast) toast(dir > 0 ? 'Tiada lagi selepas ni' : 'Tiada lagi sebelum ni'); return; }
        window.__edSeek = to; try { (0, eval)('if (playing) stop(); seek(window.__edSeek); drawStickers && drawStickers();'); } catch (e) {} };
      $('ccPrev').onclick = e => { e.stopPropagation(); jump(-1); }; $('ccNext').onclick = e => { e.stopPropagation(); jump(1); }; }
    { const rb = $('rbar'); if (rb) { rb.insertAdjacentHTML('beforeend', '<button type="button" class="ccadd" id="ccAdd" aria-label="Tambah footage">+</button>');
        $('ccAdd').addEventListener('pointerdown', e => e.stopPropagation()); $('ccAdd').onclick = e => { e.stopPropagation(); click('addFoot'); }; } }
    $('edSiap').onclick = () => $('ccDone').click();   /* 5 Dis: render dari helaian DONE */
    const tc = $('tc'), pi = $('playIc');
    const tcs = () => { const v = (tc.textContent || '').replace(/\s*·\s*f\d+/, ''); $('ccTc').textContent = v; const t2 = $('ccTc2'); if (t2) t2.textContent = v; };
    if (tc) { new MutationObserver(tcs).observe(tc, { childList: true, characterData: true, subtree: true }); tcs(); }
    if (pi) new MutationObserver(() => { $('ccPlayIc').setAttribute('href', pi.getAttribute('href')); const p2 = $('ccPlayIc2'); if (p2) p2.setAttribute('href', pi.getAttribute('href')); }).observe(pi, { attributes: true });
    new MutationObserver(sync).observe($('tabs'), { attributes: true, childList: true, subtree: true, attributeFilter: ['aria-selected'] });
    const inn = $('inner'); if (inn) new MutationObserver(() => { const j = curTab() === 'Potong' && (G('jnSel') > 0 || !!G('spOpen') || !!G('!!brSel()')); if (curTab() === 'Potong' && H.classList.contains('edsheet') !== j) sync(); else { rows(); pinVideo(); } }).observe(inn, { childList: true });
    const ed = document.querySelector('.ed'), pnl = $('panel');
    if (ed && pnl && !$('edlow')) { const low = document.createElement('div'); low.id = 'edlow'; low.className = 'edlow'; ed.parentNode.insertBefore(low, ed); low.append(ed, pnl); }
    /* p93 (7 Dis 2026, Mira lulus lakaran): tutup / buka baris timeline tab Cut. Lalai tutup; pilihan diingat dalam device. */
    const rbx = document.querySelector('.rbar');
    if (rbx && !$('edFold')) {
      rbx.insertAdjacentHTML('beforeend', '<button class="edfoldb" id="edFold" type="button"><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button>');
      const fold = on => { H.classList.toggle('edfold', on); const b = $('edFold'); b.setAttribute('aria-expanded', !on); b.setAttribute('aria-label', on ? 'Buka semua baris' : 'Tutup baris'); try { localStorage.setItem('edFold', on ? '1' : '0'); } catch (e) {} };
      let f0 = '1'; try { f0 = localStorage.getItem('edFold') || '1'; } catch (e) {} fold(f0 === '1');
      $('edFold').onclick = () => fold(!H.classList.contains('edfold'));
      $('inner').addEventListener('click', e => { if (e.target.closest('#sumTrack')) { e.stopPropagation(); fold(false); } }, true);
    }
    sync(); timeline();
    return true;
  }
  let n = 0; const t = setInterval(() => { if (build() || ++n > 160) clearInterval(t); }, 250);
})();

/* ---- Caption gaya CapCut (2026-11-22): pratonton kecil, senarai Baris (▶ masa + ayat) atau Perenggan.
   Cara edit kekal: perkataan menyala ikut video, tap untuk betulkan terus. + Buang emm sekali tekan. ---- */
(function () {
  const $ = id => document.getElementById(id), H = document.documentElement;
  const G = n => { try { return (0, eval)(n); } catch (e) { return undefined; } };
  let mode = 'baris'; try { mode = localStorage.getItem('edCapMode') || 'baris'; } catch (e) {}
  const FILL = /^(e+m+|e+r+m+|a+h*|u+h+|u+m+|h+m+|e+h+)$/i;
  const fmt = t => { t = Math.max(0, t || 0); return Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'); };
  /* p53 (30 Nov 2026, Mira lulus lakaran B): satu bar kepala sahaja. Baris / Perenggan + ★ Highlight dulu duduk dalam bar "Caption" berasingan (#edshd);
     kini jadi baris cip kecil DALAM panel, terus di bawah bar Tajuk / Caption / Highlight, dan hanya nampak dalam bahagian Perkataan. Enjin lukis semula #panel, jadi kotak ni dipasang semula setiap kali. */
  let capBox = null;
  function head() {
    const p = $('panel'); if (!p) return;
    let box = capBox;
    if (!H.classList.contains('edtab-Caption')) { if (box && box.parentNode) box.remove(); return; }
    if (!box) {
      box = capBox = document.createElement('div'); box.id = 'ccCap'; box.className = 'cccap';
      box.innerHTML = `<span class="ccseg" role="group" aria-label="Paparan caption"><button type="button" data-cm="baris">Baris</button><button type="button" data-cm="para">Perenggan</button></span><button type="button" id="ccFind" aria-label="Cari perkataan" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg></button><button type="button" id="ccSug" hidden></button><button type="button" id="ccHl">★ Highlight</button>
        <span class="ccfind" hidden><input type="search" id="ccFindIn" placeholder="Cari perkataan" enterkeyhint="search" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Cari perkataan dalam caption"><span id="ccFindN" aria-live="polite"></span><button type="button" data-ccf="-1" aria-label="Sebelum">‹</button><button type="button" data-ccf="1" aria-label="Seterusnya">›</button><button type="button" data-ccf="0" aria-label="Tutup carian">×</button></span>`;
      /* p55 (30 Nov 2026, Mira lulus lakaran D): cari perkataan. Taip = lompat ke padanan pertama; ‹ › = padanan lain; padanan ditanda. */
      { const fr = box.querySelector('.ccfind'), fi = box.querySelector('#ccFindIn'), fn = box.querySelector('#ccFindN'), fb = box.querySelector('#ccFind'); let hits = [], at = 0;
        const clear = () => { document.querySelectorAll('#words .w.ccf, #words .w.ccfn').forEach(w => w.classList.remove('ccf', 'ccfn')); };
        const show = () => { document.querySelectorAll('#words .w.ccfn').forEach(w => w.classList.remove('ccfn')); const w = hits[at]; fn.textContent = hits.length ? (at + 1) + '/' + hits.length : (fi.value.trim() ? '0' : ''); if (w) { w.classList.add('ccfn'); w.scrollIntoView({ block: 'center', behavior: 'smooth' }); } };
        const run = () => { clear(); const q = fi.value.trim().toLowerCase(); hits = q ? [...document.querySelectorAll('#words .w')].filter(w => (w.textContent || '').toLowerCase().includes(q)) : []; hits.forEach(w => w.classList.add('ccf')); at = 0; show(); };
        fi.addEventListener('input', run);
        fi.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (hits.length) { at = (at + 1) % hits.length; show(); } } });
        box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
          if (b.id === 'ccFind') { const open = fr.hidden; fr.hidden = !open; fb.setAttribute('aria-expanded', open); box.classList.toggle('finding', open); if (open) fi.focus(); else { fi.value = ''; run(); } }
          if (b.dataset.ccf !== undefined) { const d = +b.dataset.ccf; if (!d) { fr.hidden = true; fb.setAttribute('aria-expanded', 'false'); box.classList.remove('finding'); fi.value = ''; run(); } else if (hits.length) { at = (at + d + hits.length) % hits.length; show(); } } }); }
      box.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.cm) { mode = b.dataset.cm; try { localStorage.setItem('edCapMode', mode); } catch (x) {} const w = $('words'); if (w) delete w.dataset.cc; apply(); }
        if (b.id === 'ccHl') { const o = $('hlBtn'); if (o) o.click(); setTimeout(head, 50); }
        if (b.id === 'ccSug') { G('csTap()'); setTimeout(head, 50); }   /* p66: semak ejaan / lompat ke cadangan seterusnya */
      });
    }
    { const tk = p.querySelector(':scope > .ccteks'); if (box.parentNode !== p || (tk ? box.previousElementSibling !== tk : p.firstElementChild !== box)) { if (tk) tk.after(box); else p.prepend(box); } }
    box.querySelectorAll('[data-cm]').forEach(b => b.setAttribute('aria-pressed', b.dataset.cm === mode));
    /* butang ★ highlight di kepala (23 Nov): ikut perkataan yang dipilih dalam senarai */
    const wSel = G('wSel'), KS = G('KEYSET'), hb = box.querySelector('#ccHl'), on = wSel >= 0 && KS && KS.has(wSel);
    { const tx = wSel >= 0 ? (on ? '★ Buang highlight' : '★ Jadi highlight') : '★ Highlight'; if (hb.textContent !== tx) hb.textContent = tx; }   /* p53: kotak ni kini DALAM #panel; tulis teks hanya bila berubah, kalau tak pemerhati panel berpusing tanpa henti */
    hb.classList.toggle('on', !!on); hb.classList.toggle('ready', wSel >= 0);
    /* p66: butang ✦ Semak Caption. Isi datang dari enjin (csBtn: lencana token / spinner + % / bilangan cadangan); tulis hanya bila berubah (lihat p53) */
    { const sb = box.querySelector('#ccSug'), o = G('csBtn()'), h = o ? o.h : '';
      if (sb && sugH !== h + '|' + (o ? o.c : '')) { sugH = h + '|' + (o ? o.c : ''); sb.innerHTML = h; sb.hidden = !o; sb.className = o && o.c ? o.c : ''; if (o) sb.setAttribute('aria-label', o.l); } }
  }
  let sugH = null; window.ED_CAPHEAD = () => { try { head(); } catch (e) {} };
  function emm() {
    try {
      const S = G('S'); let n = 0;
      try { (0, eval)('snapshot()'); } catch (e) {}
      S.words.forEach(w => { if (!w.cut && FILL.test(String(w.t || '').replace(/[^\p{L}]/gu, ''))) { w.cut = true; n++; } });
      (0, eval)('touched(); refreshGroups(); draw();');
      if (window.toast) toast(n + ' emm dibuang. Undo kalau silap');
    } catch (e) { if (window.toast) toast('Tak dapat buang emm'); }
  }
  function apply() {
    head();
    const box = $('words'); if (!box || !H.classList.contains('edtab-Caption')) return;
    const want = mode === 'baris' ? 'baris' : 'para';
    if (box.dataset.cc === want) { G('csPaint()'); return; }
    const spans = [...box.querySelectorAll('.w')];
    if (want === 'para') { box.classList.remove('edrows'); spans.forEach(s => box.appendChild(s)); box.querySelectorAll('.edrow').forEach(r => r.remove()); box.dataset.cc = 'para'; G('csPaint()'); return; }
    let WT = null; try { WT = (0, eval)('WT || (WT = wordTimes())'); } catch (e) {}
    const tOf = {}; (WT || []).forEach(x => { if (x) tOf[x.i] = x.es; });
    const frag = document.createDocumentFragment(); let row = null, n = 0, last = -9;
    spans.forEach(s => {
      const i = +s.dataset.w, t = tOf[i], txt = s.textContent || '';
      const brk = !row || n >= 8 || (t != null && last > -9 && t - last > 0.7) || /[.?!]$/.test(row.lastTxt || '');
      if (brk) {
        row = document.createElement('div'); row.className = 'edrow';
        row.innerHTML = `<button type="button" class="edt" data-t="${t != null ? t : ''}" aria-label="Main dari sini">${t != null ? fmt(t) : '–'}</button><span class="edws"></span><button type="button" class="edeye" aria-pressed="false" aria-label="Sorok baris ni dari caption"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="o" d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle class="o" cx="12" cy="12" r="3"/><path class="x" d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3 3.6M6.6 6.6A17 17 0 0 0 2 12s4 7 10 7a10 10 0 0 0 4.4-1M10 10a3 3 0 0 0 4 4"/></svg></button>`;   /* 17 Dis 2026 (Mira, lakaran B): sorok / keluarkan satu baris caption */
        frag.appendChild(row); n = 0;
      }
      row.querySelector('.edws').appendChild(s); row.lastTxt = txt; n++;
      if (t != null) { const b = row.querySelector('.edt'); if (b.dataset.t === '') { b.dataset.t = t; b.textContent = fmt(t); } }
      if (t != null) last = t;
    });
    box.innerHTML = ''; box.appendChild(frag); box.classList.add('edrows'); box.dataset.cc = 'baris';
    eyePaint(box);
    G('csPaint()');   /* p66 */
  }
  /* Butang mata (17 Dis 2026, Mira lulus lakaran B): satu tekan = semua perkataan baris tu masuk / keluar S.capOff (disorok dari caption
     pratonton DAN render: save() tulis fixes "" + hidT). Baris tertutup bila semua perkataannya (yang tak dipotong) dalam capOff. */
  const rowIdx = r => [...r.querySelectorAll('.edws .w')].map(w => +w.dataset.w).filter(i => { const w = G('S.words[' + i + ']'); return w && !w.cut; });
  function eyePaint(box) {
    const off = new Set(G('S.capOff') || []);
    (box || document).querySelectorAll('.edrow').forEach(r => {
      const ix = rowIdx(r), b = r.querySelector('.edeye'); if (!b) return;
      const hid = ix.length > 0 && ix.every(i => off.has(i));
      b.hidden = !ix.length; b.setAttribute('aria-pressed', hid); b.setAttribute('aria-label', hid ? 'Keluarkan baris ni dalam caption' : 'Sorok baris ni dari caption');
      r.classList.toggle('edoff', hid);
      r.querySelectorAll('.edws .w').forEach(w => w.classList.toggle('co', off.has(+w.dataset.w)));
    });
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('.edrow .edeye'); if (!b) return;
    e.stopPropagation(); e.preventDefault();
    const S = G('S'); if (!S) return;
    const ix = rowIdx(b.closest('.edrow')); if (!ix.length) return;
    const off = new Set(S.capOff || []), hid = ix.every(i => off.has(i));
    ix.forEach(i => hid ? off.delete(i) : off.add(i));
    S.capOff = [...off].sort((a, c) => a - c);
    G('touched(); refreshGroups(); draw();');
    eyePaint($('words'));
    if (window.toast) toast(hid ? 'Baris keluar balik dalam caption' : 'Baris disorok dari caption');
  }, true);
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#words')) setTimeout(head, 30); });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('.edrow .edt'); if (!b || b.dataset.t === '') return;
    e.stopPropagation();
    window.__edSeek = +b.dataset.t;
    try { (0, eval)('if (playing) stop(); seek(window.__edSeek);'); const p = document.querySelector('[data-p="play"]'); if (p) p.click(); } catch (x) {}
  }, true);
  /* Mira 2 Dis: ketik ruang kosong dalam senarai caption = main / henti (perkataan, butang, kotak taip kekal cara lama) */
  document.addEventListener('click', e => {
    if (!document.documentElement.classList.contains('edtab-Caption') || !e.target.closest) return;
    const box = e.target.closest('#words'); if (!box) return;
    if (e.target.closest('.w, button, input, textarea, select, a, label, [contenteditable], .sgc, .edt')) return;
    if (getSelection && String(getSelection()).length) return;
    const p = document.querySelector('[data-p="play"]') || $('play'); if (p) setTimeout(() => p.click(), 0);   /* lepas pengendali enjin #words (yang henti main bila diketik) */
  }, true);
  let t = setInterval(() => {
    const p = $('panel'); if (!p) return; clearInterval(t);
    new MutationObserver(() => apply()).observe(p, { childList: true, subtree: true });
    new MutationObserver(() => { apply(); }).observe(H, { attributes: true, attributeFilter: ['class'] });
    apply();
  }, 300);
})();

/* ===== 25 Nov 2026 (Mira): panel Title / Caption / Highlight / Effects disusun gaya Adjust (bar ikon bahagian), butang safe zone di tepi video ===== */
(function () {
  const $ = id => document.getElementById(id), H = document.documentElement;
  const G = n => { try { return (0, eval)(n); } catch (e) { return undefined; } };
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  const SEG = {
    words: ['Perkataan', 'M4 7h16M4 12h16M4 17h10'],
    pick: ['Pilih gaya', 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],
    set: ['Laras', 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4'],
    list: ['Dalam video ni', 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01']
  };
  const ORDER = { Title: ['pick', 'set'], Caption: ['words', 'pick', 'set'], Highlight: ['pick', 'set'], Effects: ['pick', 'set', 'list'] };
  const cur = {}, had = {};
  const tabNow = () => { const c = [...H.classList].find(x => x.startsWith('edtab-')); return c ? c.slice(6) : ''; };
  function items(p, tab) {
    const out = []; let after = false;
    [...p.children].forEach(el => {
      if (el.classList.contains('ccpseg') || el.classList.contains('ccteks') || el.hidden) return;
      if (el.id === 'ccCap') { out.push([el, 'words']); return; }   /* p53: Baris / Perenggan + ★ hanya dalam bahagian Perkataan */
      if (tab === 'Highlight' && el.id === 'ttTop') {
        [...el.children].forEach(c => out.push([c, c.classList.contains('hlwl') ? '' : c.classList.contains('grid') ? 'pick' : 'set']));
        return;
      }
      let k = 'set';
      if (tab === 'Effects') {
        if (el.classList.contains('catbar')) after = true;
        k = after ? 'pick' : el.id === 'fxList' || el.querySelector('[data-readd]') ? 'list' : 'set';
      } else if (el.querySelector('#words')) k = 'words';
      else if (el.querySelector('.grid')) k = 'pick';
      out.push([el, k]);
    });
    return out;
  }
  /* p41 (30 Nov 2026, Mira lulus lakaran): tab Teks. Title, Caption dan Highlight di bawah SATU ikon rel; tiga cip di atas panel
     tukar antara tiga tab enjin (klik butang #tabs yang disorok). Bar bahagian (.ccpseg) duduk dalam baris yang sama (.ccslot). */
  const TEKS = [['Title', 'Tajuk'], ['Caption', 'Caption'], ['Highlight', 'Highlight']];
  function teks(p, tab) {
    let tk = p.querySelector(':scope > .ccteks');
    const have = TEKS.filter(x => document.querySelector(`#tabs [data-tab="${x[0]}"]`));
    if (!TEKS.some(x => x[0] === tab) || have.length < 2) { if (tk) { const b = tk.querySelector('.ccpseg'); if (b) p.prepend(b); tk.remove(); } return null; }
    const sig = have.map(x => x[0]).join(',');
    if (!tk || tk.dataset.sig !== sig) {
      const old = tk && tk.querySelector('.ccpseg'); if (tk) tk.remove();
      tk = document.createElement('div'); tk.className = 'ccteks'; tk.dataset.sig = sig; tk.setAttribute('role', 'group'); tk.setAttribute('aria-label', 'Teks');
      tk.innerHTML = have.map(x => `<button type="button" data-cct="${x[0]}">${x[1]}</button>`).join('') + '<span class="ccslot"></span>';
      tk.addEventListener('click', e => { const b = e.target.closest('button[data-cct]'); if (!b) return; e.stopPropagation(); const t = document.querySelector(`#tabs [data-tab="${b.dataset.cct}"]`); if (t) t.click(); });
      if (old) tk.lastElementChild.appendChild(old);
    }
    if (p.firstElementChild !== tk) p.prepend(tk);
    { const cl = !!document.querySelector('#tabs [data-tab="Highlight"].clash');   /* p73: titik merah bila dua perkataan besar bertindih */
      tk.querySelectorAll('button[data-cct]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.cct === tab); const on = cl && b.dataset.cct === 'Highlight'; if (b.classList.contains('clash') !== on) b.classList.toggle('clash', on); }); }
    return tk;
  }
  function apply() {
    const p = $('panel'); if (!p) return;
    const tab = tabNow(), ord = ORDER[tab], tk = teks(p, tab); let bar = p.querySelector('.ccpseg');
    { const tl = document.querySelector('#tabs [data-tab="Title"]'); if (tl && tl.title !== 'Teks') { tl.title = 'Teks'; tl.setAttribute('aria-label', 'Teks'); const lb = tl.querySelector('.tlab'); if (lb) lb.textContent = 'Teks'; } }
    const put = b => { if (tk) { const sl = tk.lastElementChild; if (b.parentNode !== sl) sl.appendChild(b); } else if (p.firstElementChild !== b) p.prepend(b); };
    if (!ord) { if (bar) bar.remove(); return; }
    const its = items(p, tab), kinds = ord.filter(k => its.some(x => x[1] === k));
    if (kinds.length < 2) { if (bar) bar.remove(); its.forEach(x => x[0].removeAttribute('data-ccoff')); return; }
    /* pilih effect / zoom pada timeline: borang muncul, terus ke bahagian Laras */
    const hasSet = kinds.includes('set');
    if (tab === 'Effects' && hasSet && !had[tab]) cur[tab] = 'set';
    had[tab] = hasSet;
    if (!kinds.includes(cur[tab])) cur[tab] = kinds[0];
    const sig = tab + ':' + kinds.join(',');
    if (!bar || bar.dataset.sig !== sig) {
      if (bar) bar.remove();
      bar = document.createElement('div'); bar.className = 'gseg ccpseg'; bar.dataset.sig = sig; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Bahagian ' + tab);
      bar.style.gridTemplateColumns = `repeat(${kinds.length}, 1fr)`;
      bar.innerHTML = kinds.map(k => `<button type="button" data-ccs="${k}" aria-label="${SEG[k][0]}" title="${SEG[k][0]}">${svg(SEG[k][1])}</button>`).join('');
      bar.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); cur[tabNow()] = b.dataset.ccs; apply(); p.scrollTop = 0; });
      put(bar);
    } else put(bar);
    bar.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.ccs === cur[tab]));
    its.forEach(([el, k]) => { if (k && k !== cur[tab]) el.setAttribute('data-ccoff', '1'); else el.removeAttribute('data-ccoff'); });
  }
  let q = 0; const later = () => { if (q) return; q = requestAnimationFrame(() => { q = 0; apply(); }); };
  let t = setInterval(() => {
    const p = $('panel'), side = $('ccSide'), big = $('ccBig'); if (!p || !side || !big) return; clearInterval(t);
    new MutationObserver(later).observe(p, { childList: true, subtree: true });
    new MutationObserver(later).observe(H, { attributes: true, attributeFilter: ['class'] });
    apply();
    /* safe zone: butang kecil bawah butang besarkan */
    big.insertAdjacentHTML('afterend', `<button type="button" class="ccbig ccsafe" id="ccSafe" aria-label="Tunjuk safe zone" title="Safe zone" aria-pressed="false">${svg('M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4M9 9h6v6H9z')}</button>`);
    const sb = $('ccSafe');
    sb.addEventListener('pointerdown', e => e.stopPropagation());
    sb.onclick = e => {
      e.stopPropagation(); e.preventDefault();
      const b = document.createElement('button'); b.dataset.sz = '1'; b.hidden = true; p.appendChild(b); b.click(); b.remove();
      sb.setAttribute('aria-pressed', !!G('safeOn'));
    };
  }, 300);
})();

/* Kit Gaya dalam Style Board dibuang 30 Nov 2026 (p46, Set Gaya ganti). Kit Gaya kekal untuk Design / cover dalam Studio. */

/* 2 Dis 2026 (Mira: "tak ada option nak swipe klip footage, aku nak alihkan klip ke depan"): TEKAN LAMA klip dalam timeline (0.35 s, getar) lalu SERET ke kiri / kanan,
   lepas jari = klip pindah ke situ (satu Undo). Gerak jari sebelum 0.35 s = skrol timeline macam biasa. Dekat tepi skrin = timeline skrol sendiri. Butang Alih kiri / kanan dalam MORE kekal. */
(function () {
  const G = s => (0, eval)(s), $ = id => document.getElementById(id);
  let D = null, hold = 0;
  const clips = () => [...document.querySelectorAll('#vrow .clip[data-c]')];
  function cancel() { clearTimeout(hold); hold = 0; }
  function slotAt(x) { const cs = clips(); let j = 0; cs.forEach((c, i) => { const r = c.getBoundingClientRect(); if (x > r.left + r.width / 2) j = i + (i >= D.i ? 0 : 1); }); return Math.max(0, Math.min(cs.length - 1, j)); }
  function mark() { const cs = clips(), j = D.j; cs.forEach(c => c.classList.remove('edmv-l', 'edmv-r')); if (j === D.i) { D.bar.hidden = true; return; } const t = cs[j], r = t.getBoundingClientRect(), ir = $('rinner').getBoundingClientRect();
    D.bar.hidden = false; D.bar.style.left = ((j > D.i ? r.right : r.left) - ir.left - 2) + 'px'; }
  function begin(el, x, y, tid) {
    const i = +el.dataset.c; try { if (G('playing')) G('stop()'); } catch (e) {}
    const r = el.getBoundingClientRect(), gh = el.cloneNode(true); gh.className = 'clip edmv-ghost'; gh.style.width = Math.min(r.width, 120) + 'px'; gh.style.height = r.height + 'px';
    gh.style.left = (x - Math.min(r.width, 120) / 2) + 'px'; gh.style.top = (r.top - 8) + 'px'; document.body.appendChild(gh);
    const bar = document.createElement('i'); bar.className = 'edmv-bar'; bar.hidden = true; $('rinner').appendChild(bar);
    el.classList.add('edmv-src'); let cid = ''; try { cid = G(`(S.clips[${i}] || {}).id || ''`); } catch (e) {} D = { i, j: i, el, gh, bar, x, w: Math.min(r.width, 120), raf: 0, id: tid, cid };
    if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {}
    /* 3 Dis (Codex): klip duduk dalam #tscroll (bukan #rscroll), dan setter scrollLeft dikunci oleh timeline(); jadi skrol tepi dulu tak bergerak langsung. Tulis terus melalui setter asal, pembaris ikut sekali. */
    const SLd = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollLeft'), sc = $('tscroll'), rs = $('rscroll');
    const edge = () => { if (!D) return; const sr = sc.getBoundingClientRect(), z = 44; let v = 0; if (D.x < sr.left + z) v = -Math.ceil((sr.left + z - D.x) / 4); else if (D.x > sr.right - z) v = Math.ceil((D.x - sr.right + z) / 4);
      if (v) { const cur = SLd.get.call(sc), nx = Math.max(0, Math.min(sc.scrollWidth - sc.clientWidth, cur + v)); if (nx !== cur) { SLd.set.call(sc, nx); if (rs) SLd.set.call(rs, nx); } D.j = slotAt(D.x); mark(); } D.raf = requestAnimationFrame(edge); }; D.raf = requestAnimationFrame(edge);
  }
  function finish(ok) {
    const d = D; D = null; if (!d) return; cancelAnimationFrame(d.raf); d.gh.remove(); d.bar.remove(); d.el.classList.remove('edmv-src'); clips().forEach(c => c.classList.remove('edmv-l', 'edmv-r'));
    if (!ok || d.j === d.i) return;
    /* 3 Dis (Codex 2): cari semula klip ikut id (susunan mungkin berubah semasa jari ditahan); klip dah tiada = batal */
    try { G(`(() => { const i = ${d.cid ? `S.clips.findIndex(c => c.id === ${JSON.stringify(d.cid)})` : d.i}; if (i < 0 || i >= S.clips.length) return toast("Klip dah berubah, cuba lagi"); const j = Math.max(0, Math.min(S.clips.length - 1, ${d.j})); if (i === j) return; snapshot(); const c = S.clips.splice(i, 1)[0]; S.clips.splice(j, 0, c); sel = j; clearPick(); seek(startOf(sel)); touched(); draw(); toast("Klip dipindah"); })()`); } catch (e) {}
  }
  document.addEventListener('touchstart', e => {
    if (e.touches.length !== 1 || D) { cancel(); return; }
    const el = e.target.closest && e.target.closest('#vrow .clip[data-c]'); if (!el || e.target.closest('.handle, .jn')) return;
    const t = e.touches[0], x0 = t.clientX, y0 = t.clientY; cancel();
    hold = setTimeout(() => { hold = 0; begin(el, x0, y0, t.identifier); }, 350);
    const mv = ev => { const p = ev.touches[0]; if (!p) return; if (hold && Math.hypot(p.clientX - x0, p.clientY - y0) > 8) cancel(); };
    const up = () => { cancel(); removeEventListener('touchmove', mv, true); removeEventListener('touchend', up, true); removeEventListener('touchcancel', up, true); };
    addEventListener('touchmove', mv, true); addEventListener('touchend', up, true); addEventListener('touchcancel', up, true);
  }, { passive: true, capture: true });
  const mine = L => [...L].find(q => q.identifier === D.id);
  addEventListener('touchmove', e => { if (!D) return; e.preventDefault(); e.stopPropagation(); const p = mine(e.touches) || e.touches[0]; if (!p) return; D.x = p.clientX; D.gh.style.left = (p.clientX - D.w / 2) + 'px'; D.j = slotAt(p.clientX); mark(); }, { passive: false, capture: true });
  addEventListener('touchend', e => { if (!D) return; if (D.id != null && !mine(e.changedTouches) && e.touches.length) return;   /* 3 Dis (Codex): jari kedua diangkat = belum lepas klip; tiada jari lagi di skrin = sentiasa lepas (jangan tersangkut) */
    e.preventDefault(); e.stopPropagation(); finish(true); }, { passive: false, capture: true });
  addEventListener('touchcancel', () => finish(false), true);
  /* tetikus / desktop: tekan lama juga */
  document.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; const el = e.target.closest && e.target.closest('#vrow .clip[data-c]'); if (!el || e.target.closest('.handle, .jn')) return;
    const x0 = e.clientX, y0 = e.clientY; cancel(); hold = setTimeout(() => { hold = 0; begin(el, x0, y0); }, 350);
    const mv = ev => { if (hold && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 6) cancel(); if (D) { D.x = ev.clientX; D.gh.style.left = (ev.clientX - D.w / 2) + 'px'; D.j = slotAt(ev.clientX); mark(); } };
    const up = () => { cancel(); finish(true); removeEventListener('pointermove', mv, true); removeEventListener('pointerup', up, true); };
    addEventListener('pointermove', mv, true); addEventListener('pointerup', up, true); }, true);
  window.ED_CLIPMOVE = { get on() { return !!D; } };
})();

/* 2 Dis 2026 (p74, Mira lulus lakaran Qh3djN5v): gambar sendiri atas video. Seret = alih (enjin). Besar-kecil: tarik bulatan putih di penjuru, atau cubit dua jari atas pratonton.
   Semasa jari bergerak hanya zoom elemen diubah (bina semula elemen bawah jari putuskan sentuhan di iOS); lepas jari = satu Undo + lukis semula. */
(function () {
  const G = s => (0, eval)(s);
  let R = null;
  const cur = () => { try { const i = G('stSel'), x = G('S').stickers[i]; return x && x.k === 'e-img' ? { i, x } : null; } catch (e) { return null; } };
  const elOf = i => document.querySelector(`#stlayer .stk[data-st="${i}"]`);
  function put(s) { const x = G('S').stickers[R.i]; x.s = +Math.max(.05, Math.min(.9, s)).toFixed(4); const z = R.el && R.el.firstElementChild; if (z) z.style.zoom = (x.s / .19).toFixed(3); }
  function done() { if (!R) return; R = null; try { G('touched(); drawStickers(); if (typeof drawPanel === "function") drawPanel();'); } catch (e) {} }
  function start(c, d0) { try { G('snapshot(); dr = null;'); } catch (e) {} const el = elOf(c.i); R = { i: c.i, el, s0: c.x.s || .19, d0: Math.max(10, d0) }; }
  /* bulatan putih */
  addEventListener('pointerdown', e => {
    const h = e.target.closest && e.target.closest('.e-img .qh'); if (!h) return; const c = cur(); if (!c) return;
    e.preventDefault(); e.stopPropagation();
    const r = elOf(c.i).getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    start(c, Math.hypot(e.clientX - cx, e.clientY - cy)); R.cx = cx; R.cy = cy;
    const mv = ev => { if (!R) return; ev.preventDefault(); put(R.s0 * Math.hypot(ev.clientX - R.cx, ev.clientY - R.cy) / R.d0); };
    const up = () => { removeEventListener('pointermove', mv, true); removeEventListener('pointerup', up, true); removeEventListener('pointercancel', up, true); done(); };
    addEventListener('pointermove', mv, true); addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
  }, true);
  /* cubit dua jari */
  const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  addEventListener('touchstart', e => { if (e.touches.length !== 2 || R || !(e.target.closest && e.target.closest('#stage'))) return; const c = cur(); if (!c) return; start(c, dist(e.touches)); }, { passive: true, capture: true });
  addEventListener('touchmove', e => { if (!R || R.cx != null || e.touches.length !== 2) return; e.preventDefault(); put(R.s0 * dist(e.touches) / R.d0); }, { passive: false, capture: true });
  addEventListener('touchend', e => { if (R && R.cx == null && e.touches.length < 2) done(); }, true);
})();
