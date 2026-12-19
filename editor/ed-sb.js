/* Storyboard dalam app Editor (Fasa 4, 29 Nov 2026, Mira lulus rupa "Bahagian 7" claude.ai/artifact/TygWQ5FZjFXHYAXg5L8rdE).
   Skrin 1 (#sb/<id>): senarai 6 video satu produk (pil HS kuning / CERITA biru, akaun, panjang) + "Lulus semua, buat draf" (0 token).
   Skrin 2 (#sb/<id>/<k>): pratonton kecil (tajuk + caption), trek klip / B-roll, babak ikut saat (ayat + label take / shot),
   Tukar hook (pilih = 0 token; hook baru = Claude Rendah), Buat semula (Sederhana), Lulus video ni (0).
   Data: doc sb/<id tracker> (ditulis worker mac-mini/sbhs.py SAHAJA), pilihan hook Mira dalam doc sbsel/<id>.
   Kerja: job sb_hs / sb_hook / sb_redo / sb_ok (Mac mini, tanpa sesi Terminal). Video Cerita = sesi EDIT NOW (job edit_now).
   Gaya: ../css/editor-list.css blok "Storyboard (Fasa 4)", kelas .sb-*. Dipanggil oleh ed-list.js (EdSb.init / view / section). */
(function () {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const IC = { back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>', chev: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
    swap: '<svg viewBox="0 0 24 24"><path d="M4 8h13l-3-3M20 16H7l3 3"/></svg>', redo: '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/></svg>',
    ok: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>', cut: '<svg viewBox="0 0 24 24"><circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M8.2 7.5 20 18M8.2 16.5 20 6"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l10-6.5z"/></svg>', x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>', warn: '<svg viewBox="0 0 24 24"><path d="M12 4 2.5 20h19z"/><path d="M12 10v4M12 17h.01"/></svg>',
    chat: '<svg viewBox="0 0 24 24"><path d="M5 5h14v10H9l-4 4z"/></svg>', pen: '<svg viewBox="0 0 24 24"><path d="M4 20l1-4L16 5l3 3L8 19z"/></svg>' };
  const TK = { sbhs: [25000, 'Sonnet L'], sbhook: [5000, 'Sonnet L'], sbredo: [20000, 'Sonnet L'], edit: [250000, 'Opus M'] };
  /* badge token sama dengan tok() Studio (js/core/utils.js); fallback kalau utils tak dimuat */
  const tk = (k, note) => { const [n, m] = !k ? [0, ''] : (typeof TOK !== 'undefined' && TOK[k] ? [TOK[k], (typeof TOKM !== 'undefined' && TOKM[k]) || ''] : (TK[k] || [0, ''])); if (typeof window.tok === 'function') return window.tok(n, note || '', m);
    return `<span class="tokn${n ? '' : ' free'}">${n ? esc(m) + ' · ~' + Math.round(n / 1000) + 'k' : '0 token'}</span>`; };
  let E = null;   // { T, A, render, toast }
  const U = { hk: null, redo: null, note: '', pend: {}, err: {}, spr: {}, own: null, lab: null, old: {} };
  const now = () => Date.now();

  /* ---- data ---- */
  const docs = () => (E.T.sb || []).filter(d => d && d.v && !d.hidden);
  const docOf = id => docs().find(d => d.id === id) || null;
  const selOf = id => { const s = (E.T.sbsel || []).find(d => d.id === id) || {}, p = U.pend[id] || {}; return Object.assign({}, s, p, { txt: Object.assign({}, s.txt, p.txt), lab: Object.assign({}, s.lab, p.lab), off: Object.assign({}, s.off, p.off) }); };
  /* 1 Dis 2026 (Mira lulus lakaran claude.ai/artifact/X6qYAJ7eKeAJtnAtdupYG7 + "tambah option tulis hook sendiri"):
     sbsel/<id> = { HS1: indeks hook, txt: { HS1: teks hook tulis sendiri }, lab: { fail: label klip yang Mira tukar } } */
  const ownTxt = (d, v) => String((selOf(d.id).txt || {})[v.k] || '').trim();
  const offK = d => selOf(d.id).off || {};
  const hkTxt = (d, v, h) => ownTxt(d, v) || (h && h.text) || '';
  async function selSave(d, patch) { const p = U.pend[d.id] = Object.assign({}, U.pend[d.id]); Object.keys(patch).forEach(k => { p[k] = patch[k] && typeof patch[k] === 'object' ? Object.assign({}, p[k], patch[k]) : patch[k]; }); E.render(true);
    try { const db = await claude.use('db'); const s = selOf(d.id); s.at = now(); delete s.id; const w = db.doc('sbsel/' + d.id).set(s); delete U.pend[d.id]; await w; return true; } catch (e) { E.toast('Disimpan dalam phone ni sahaja'); return false; } }   /* 3 Dis (Codex): U.pend dibuang sebaik ditulis (set() terus masuk cache), kalau tak pilihan lama menimpa perubahan dari phone lain */
  /* storyboard lama yang dibuat dengan Claude (artifact): tracker editor/<id> masih Storyboard / Lulus dan tiada storyboard auto */
  const isUrl = u => /^https?:\/\//i.test(String(u || '').trim());
  const olds = () => (E.T.tracker || []).filter(e => e && !e.final && isUrl(e.url) && !/\/editor\/\?/.test(e.url) && (/storyboard|lulus/i.test(e.status || '') || (e.parts || []).some(p => p && !p.final && /storyboard|lulus/i.test(p.status || ''))) && !docOf(e.id) && !(e.parts || []).some(p => p && /\/editor\/\?/.test(p.url || '')));
  const oldOf = id => olds().find(e => e.id === id) || null;
  const LAB = { C: 'B-roll · senyap', R: 'Ditolak · cakap bawah 3 s', X: 'Bercakap · tak dipakai', H1: 'Bercakap · HS1', H2: 'Bercakap · HS2', H3: 'Bercakap · HS3', V4: 'Bercakap · Cerita 1', V5: 'Bercakap · Cerita 2', V6: 'Bercakap · Cerita 3' };
  const labTxt = l => LAB[l] || (/^C\d/.test(l) ? 'B-roll · ' + l : /^V\d/.test(l) ? 'Bercakap · ' + l : l);
  const route = () => { const m = location.hash.match(/^#sb\/([A-Za-z0-9_-]+)(?:\/(.+))?$/); return m ? { id: m[1], k: m[2] ? decodeURIComponent(m[2]) : '' } : null; };
  const vOf = (d, k) => (d.vids || []).find(v => v.k === k) || null;
  const isHS = v => v.kind === 'hs' || v.kind === 'faceless';
  const hookI = (d, v) => { const s = selOf(d.id); const i = s[v.k] != null ? +s[v.k] : (v.hook || 0); return Math.max(0, Math.min(i, (v.hooks || []).length - 1)); };
  const T0 = d => d.t0 || d.updated || now();
  /* peratus anggaran ikut masa bila worker tak tulis peratus (kerja Claude / render) */
  const est = (t0, secs, lo = 3, hi = 95) => Math.max(lo, Math.min(hi, Math.round(lo + (hi - lo) * (now() - (t0 || now())) / (secs * 1000))));
  const stale = (t, mins) => t && now() - t > mins * 60000;

  /* ---- sprite gambar babak (Drive, dimuat melalui ed_chunk, cache phone) ---- */
  function sprite(d) { const sp = d.sprite; if (!sp || !sp.id) return null; const c = U.spr[sp.id]; if (c !== undefined) return c; U.spr[sp.id] = null;
    (async () => { try { const ca = await caches.open('ed-posters'); let r = await ca.match('/sbs/' + sp.id);
        if (!r) { const j = await studioCall('ed_chunk', { id: sp.id, start: 0, len: 2500000 }); const bin = atob(j.b64 || ''); if (!bin.length) throw 0; const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
          r = new Response(new Blob([u], { type: 'image/jpeg' })); await ca.put('/sbs/' + sp.id, r.clone()); }
        U.spr[sp.id] = URL.createObjectURL(await r.blob()); E.render(); } catch (e) { U.spr[sp.id] = ''; } })();   /* 3 Dis (Codex): bukan render(true), supaya kotak hook yang sedang ditaip tak dilukis semula */
    return null; }
  function frame(d, i, cls) { const sp = d.sprite || {}, u = sprite(d); if (!u || i == null || i < 0) return `<span class="${cls} sb-ph"></span>`;
    const cols = sp.cols || 20, rows = sp.rows || Math.ceil((sp.n || cols) / cols), c = i % cols, r = Math.floor(i / cols);
    return `<span class="${cls}" style="background-image:url(${u});background-size:${cols * 100}% ${rows * 100}%;background-position:${cols > 1 ? c / (cols - 1) * 100 : 0}% ${rows > 1 ? r / (rows - 1) * 100 : 0}%"></span>`; }

  /* ---- status ---- */
  function vst(d, v) {
    const busy = v.busy && !stale(v.bt0, 6) ? v.busy : '', pend = U.err[d.id + v.k];
    if (pend === 'send') return { t: 'Menghantar…', c: 'var(--el-warn)', spin: 1 };
    if (busy) return { t: (busy === 'hook' ? 'Hook baru ' : 'Buat semula ') + est(v.bt0, busy === 'hook' ? 45 : 80) + '%', c: 'var(--el-warn)', spin: 1, pct: est(v.bt0, busy === 'hook' ? 45 : 80) };
    if (v.st === 'build') { const p = v.pct >= 72 ? Math.max(v.pct, est(v.dt0, 150, 72, 98)) : (v.pct || 3);
      return stale(v.updated || v.bt0, 45) ? { t: 'Tersangkut', c: 'var(--el-bad)', bad: 1 } : { t: 'Membina ' + p + '%', c: 'var(--el-warn)', spin: 1, pct: p, sub: v.step || '' }; }
    if (v.st === 'sedia') return v.err ? { t: 'Draf gagal', c: 'var(--el-bad)', bad: 1 } : { t: 'Draf siap', c: 'var(--el-ok)' };
    if (v.st === 'error') return { t: 'Gagal', c: 'var(--el-bad)', bad: 1 };
    if (v.st === 'kurang') { const pk = (d.pickup || []).find(x => x.k === v.k); return pk && pk.vo ? { t: 'Perlu VO', c: 'var(--el-warn)' } : { t: 'Perlu rakam', c: 'var(--el-bad)' }; }
    if (v.st === 'cerita') return { t: 'EDIT NOW', c: '#7DB3EA' };
    if (v.old) return { t: 'Storyboard baru', c: 'var(--el-warn)' };
    return { t: 'Semak', c: 'var(--el-teal)' };
  }
  const pill = v => isHS(v) ? '<span class="sb-pl hs">HS</span>' : '<span class="sb-pl ct">CERITA</span>';
  const accTxt = v => '@' + esc(v.acc || 'miracikcit') + ' · ' + (isHS(v) ? (v.acc === 'miracikcit' ? 'TikTok' : 'TT IG FB') : 'IG FB TT') + (v.dur ? ' · ' + Math.round(v.dur) + ' s' : '');
  const loader = (txt, pct, sub) => `<div class="sb-ld" role="status"><div class="r"><span><i class="sb-spin"></i>${esc(txt)}</span><b>${Math.round(pct || 0)}%</b></div><div class="el-bar"><i style="width:${Math.max(3, Math.min(100, pct || 0))}%"></i></div>${sub ? `<span class="el-note">${esc(sub)}</span>` : ''}</div>`;
  const fail = (title, msg, act, attrs, tkk) => `<div class="sb-fail" role="alert"><b>${IC.warn}${esc(title)}</b><span>${esc(msg || 'Mac mini tak jawab')}</span>${act ? `<button class="el-btn" data-act="${act}" ${attrs || ''}>Cuba lagi ${tk(tkk)}</button>` : ''}</div>`;

  /* ---- senarai storyboard di atas senarai video (app Editor) ---- */
  function section() {
    const L = docs().sort((a, b) => (b.updated || 0) - (a.updated || 0)), O = olds().sort((a, b) => (b.updated || 0) - (a.updated || 0));
    if (!L.length && !O.length) return `<div class="el-empty">${E.T.loaded ? 'Tiada storyboard lagi. Tekan Storyboard auto pada kad produk dalam Studio › Edit.' : 'Memuatkan…'}</div>`;
    /* 19 Dis 2026 (Latte): status = tag tulisan (dulu sticker doodle 12 Dis). a = tunggu Mira (espresso), w = sedang dibuat, o = siap */
    const stk = (k, alt) => { const [l, c] = ({ 'to-approve': ['To approve', 'a'], approved: ['Approved', 'o'], working: ['Working', 'w'] })[k] || [k, '']; return `<span class="el-tag ${c}" title="${alt}">${c === 'w' ? '<i class="sb-spin"></i>' : ''}${l}</span>`; };
    const oldRow = e => `<a class="sb-row old" href="#sb/${esc(e.id)}"><span class="sb-rw"><span class="sb-rth sb-ph"></span></span><span class="inf"><b>${esc(e.name || 'Storyboard')}</b><span class="el-meta">${(e.parts || []).length || e.videos || 1} video · storyboard dengan Claude</span></span>${/lulus/i.test(e.status || '') ? stk('approved', 'Dah lulus') : stk('to-approve', 'Tunggu kau lulus')}</a>`;
    return `<div class="sb-rows">${O.map(oldRow).join('')}${L.map(d => { const hs = (d.vids || []).filter(isHS), ok = hs.filter(v => v.st === 'sedia').length, bld = hs.filter(v => v.st === 'build').length;
      const first = hs.find(v => (v.hooks || [])[0]) || null;
      const sub = d.status === 'proses' ? `Disediakan ${Math.round(d.pct || 0)}% · ${d.step || 'Mac mini sedang buat'}` : d.status === 'error' ? 'Ralat: ' + (d.msg || '') :
        `${(d.vids || []).length} video · ${hs.length} Hard Sell${ok ? ' · ' + ok + ' draf siap' : ''}${bld ? ' · ' + bld + ' sedang dibina' : ''}`;
      const st = d.status === 'proses' || bld ? stk('working', 'Sedang dibuat') : d.status === 'error' ? '' : hs.some(v => v.st === 'draf') ? stk('to-approve', 'Tunggu kau lulus') : hs.some(v => v.err) ? '' : hs.length && ok === hs.length ? stk('approved', 'Dah lulus') : '';
      return `<a class="sb-row" href="#sb/${esc(d.id)}"><span class="sb-rw">${first ? frame(d, (first.hooks[0] || {}).i, 'sb-rth') : '<span class="sb-rth sb-ph"></span>'}</span><span class="inf"><b>${esc(d.title || d.name)}</b><span class="el-meta" style="color:${d.status === 'error' ? 'var(--el-bad)' : ''}">${esc(sub)}</span>${d.status === 'proses' ? `<span class="el-bar"><i style="width:${Math.max(3, d.pct || 0)}%"></i></span>` : ''}</span>${st || IC.chev}</a>`; }).join('')}</div>`;
  }

  const count = () => docs().length + olds().length;
  /* ---- storyboard lama (artifact) dalam Editor: senarai video + satu butang teruskan. Bina draf = sesi Claude (bukan 0 token: format lama perlukan Claude). ---- */
  function oldView(e) { const P = (e.parts || []).filter(p => p && typeof p === 'object'), t0 = U.old[e.id] || 0, chat = t0 && isUrl(e.chat) && (e.sessionAt || 0) >= t0 - 5000 ? e.chat : '';   /* link chat lama (sesi dah tutup) tak dikira */
    const opening = t0 && !chat && now() - t0 < 4 * 60000 && !/perlu/i.test(e.status || ''), stuck = t0 && !chat && !opening;
    return `<div class="edlist sbv"><div class="el-top sb-top"><button class="el-ib" data-act="sbBack" aria-label="Balik ke senarai">${IC.back}</button><b>${esc(e.name || 'Storyboard')}</b><span class="el-meta">${P.length || e.videos || 1} video</span></div>
      <p class="el-note">Storyboard ni kau buat dengan Claude. Video di bawah ikut storyboard tu, tak diganti.</p>
      <div class="sb-list">${P.map(p => `<div class="sb-vc" style="cursor:default"><span class="sb-th ct sb-ph"></span><span class="inf"><b>${esc(p.name || p.id || 'Video')}</b><small>${esc(p.file || '')}</small></span><span class="sb-st" style="--pc:var(--el-teal)">${esc(p.status || 'Storyboard')}</span></div>`).join('')}</div>
      <a class="el-btn" href="${esc(e.url)}" target="_blank" rel="noopener">${IC.play}Buka storyboard</a>
      ${opening ? loader('Buka sesi Claude di Mac mini', est(t0, 100), 'Link chat keluar di sini bila sedia') : stuck ? fail('Sesi tak buka', /perlu/i.test(e.status || '') ? e.status : 'Mac mini tak jawab dalam 4 minit', 'sbOldOk', `data-id="${esc(e.id)}"`, 'edit')
        : chat ? `<a class="el-btn go" href="${esc(chat)}" target="_blank" rel="noopener">${IC.chat}Buka chat Claude</a><p class="el-note sb-c">Claude sedang bina draf. Draf masuk tab Video bila siap.</p>`
        : `<button class="sb-cta" data-act="sbOldOk" data-id="${esc(e.id)}"><span>Lulus semua, buat draf</span>${tk('edit', 'sesi Claude bina draf dari storyboard yang dah lulus')}</button><p class="el-note sb-c">Mac mini buka sesi Claude untuk bina draf. Guna token (tinggi).</p>`}</div>`; }

  /* ---- Skrin 1: satu produk ---- */
  function setView(d) {
    const OFF = offK(d), hs = (d.vids || []).filter(v => isHS(v) && !OFF[v.k]), todo = hs.filter(v => v.st === 'draf' || v.st === 'error'), building = hs.some(v => v.st === 'build');
    const head = `<div class="el-top sb-top"><button class="el-ib" data-act="sbBack" aria-label="Balik ke senarai">${IC.back}</button><b>${esc(d.title || d.name || 'Storyboard')}</b><span class="el-meta">${(d.vids || []).length} video</span></div>`;
    if (d.status === 'proses' && !stale(d.updated, 20)) return `<div class="edlist sbv">${head}${loader('Mac mini buat storyboard', d.pct || 2, d.step)}<p class="el-note">Dengar setiap take, padan label shot list, pilih B-roll. Kau boleh tutup app, notifikasi masuk bila siap.</p></div>`;
    if (d.status === 'error' || d.status === 'proses') return `<div class="edlist sbv">${head}${fail('Storyboard tak siap', d.status === 'proses' ? 'Mac mini senyap lebih 20 minit' : d.msg, 'sbMake', `data-id="${esc(d.id)}"`, 'sbhs')}</div>`;
    const miss = (d.miss || []).length ? `<div class="sb-warn">${IC.warn}<div>${(d.miss || []).map(m => `<span>${esc(m)}</span>`).join('')}</div></div>` : '';
    const notes = (d.notes || []).filter(Boolean).length ? `<details class="sb-notes"><summary>Nota Claude (${d.notes.filter(Boolean).length})</summary>${d.notes.filter(Boolean).map(n => `<p>${esc(n)}</p>`).join('')}</details>` : '';
    const nB = (d.takes || []).filter(t => /^C/.test(t[1] || '')).length;
    const card = v => { const s = vst(d, v), hi = isHS(v) ? hookI(d, v) : 0, h = (v.hooks || [])[hi] || {}, own = isHS(v) ? ownTxt(d, v) : ''; v = hi && h.dur ? Object.assign({}, v, { dur: h.dur }) : v;
      const pk = (d.pickup || []).find(x => x.k === v.k), free = (v.st === 'draf' || v.st === 'error') && !v.vo && (v.hooks || []).length;
      /* hook terus atas kad (macam artifact): tekan = pilih (0 token), pensel = tulis sendiri */
      const hooks = free ? `<div class="sb-hkc" role="group" aria-label="Pilihan hook ${esc(v.k)}">${v.hooks.map((x, i) => `<button class="sb-hc" data-act="sbPick" data-k="${esc(v.k)}" data-i="${i}" aria-pressed="${i === hi && !own}">${esc(x.text || x.say || 'Hook ' + (i + 1))}</button>`).join('')}<button class="sb-hc own" data-act="sbOwn" data-k="${esc(v.k)}" aria-pressed="${!!own}">${IC.pen}${own ? esc(own) : 'Tulis sendiri'}</button></div>` : '';
      const why = v.st === 'kurang' ? `<div class="sb-why">${v.kind === 'faceless' ? `<span class="${nB ? 'ok' : 'bad'}">${nB ? 'B-roll ada: ' + nB + ' klip senyap' : 'Tiada klip B-roll (klip senyap) lagi'}</span><span class="warn">${pk && pk.vo ? 'Perlu VO: rakam suara ' + ((pk.lines || []).length || '') + ' ayat dalam tab VO Studio' : esc((pk && pk.why) || v.note || 'Perlu VO')}</span>` : `<span class="bad">${esc((pk && pk.why) || v.note || 'Tiada klip kau sebut ayat ' + v.k)}</span>`}</div>` : '';
      return `<div class="sb-vcw"><button class="sb-vc" data-act="sbOpen" data-k="${esc(v.k)}">${frame(d, h.i, 'sb-th ' + (isHS(v) ? 'hs' : 'ct'))}<span class="inf"><b>${pill(v)}${esc(own || h.text || h.say || v.title || v.k)}</b><small>${esc(v.k)} · ${v.kind === 'faceless' ? 'video tangan (B-roll) + VO · ' : ''}${accTxt(v)}</small>${s.pct ? `<span class="el-bar"><i style="width:${s.pct}%"></i></span>` : ''}</span><span class="sb-st" style="--pc:${s.c}">${s.spin ? '<i class="sb-spin"></i>' : ''}${esc(s.t)}</span></button><button class="sb-del" data-act="sbDel" data-k="${esc(v.k)}" aria-label="Buang ${esc(v.k)}, tak nak buat">${IC.x}</button>${hooks}${why}</div>`; };
    /* footage satu folder: label yang Mac mini bagi, tekan untuk tukar (dipakai bila Buat storyboard semula) */
    const sel = selOf(d.id), LO = ['H1', 'H2', 'H3', 'V4', 'V5', 'C', 'R'], chg = Object.keys(sel.lab || {}).filter(f => (d.takes || []).some(t => t[0] === f && t[1] !== sel.lab[f])).length;
    const takes = (d.takes || []).length ? `<details class="sb-notes sb-tk"${U.lab || chg ? ' open' : ''}><summary>Footage dalam folder · ${d.takes.length} klip</summary>${d.takes.map(t => { const f = t[0], l = (sel.lab || {})[f] || t[1], on = U.lab === f;
      return `<div class="sb-tkr"><span class="n"><b>${esc(f)}</b>${t[2] ? ' · ' + Math.round(t[2]) + ' s' : ''}${t[3] ? `<small>“${esc(t[3])}”</small>` : ''}</span><button class="sb-hc${l !== t[1] ? ' chg' : ''}" data-act="sbLabOpen" data-f="${esc(f)}" aria-expanded="${on}">${esc(labTxt(l))}</button>${on ? `<div class="sb-hkc">${LO.map(o => `<button class="sb-hc" data-act="sbLab" data-f="${esc(f)}" data-l="${o}" aria-pressed="${o === l}">${esc(labTxt(o))}</button>`).join('')}</div>` : ''}</div>`; }).join('')}
      ${chg ? `<p class="el-meta" style="color:var(--el-warn)">${chg} label ditukar. Tekan Buat storyboard semula di bawah untuk guna.</p>` : '<p class="el-meta">Klip senyap jadi B-roll. Cakap bawah 3 saat ditolak. Salah? Tekan label untuk tukar.</p>'}</details>` : '';
    const cer = (d.vids || []).filter(v => v.kind === 'cerita'), e = (E.T.tracker || []).find(x => x.id === d.id), chat = e && /^https?:\/\//.test(e.chat || '') ? e.chat : '';
    /* 30 Nov Fasa C: rakam tambah 1 minit (take tiada / tiada CTA / VO faceless belum) */
    const pick = (d.pickup || []).length ? `<details class="sb-notes sb-pick" open><summary>Rakam tambah · ${d.pickup.length}</summary>${d.pickup.map(x => `<div class="sb-pk"><b>${esc(x.k)} · ${esc(x.why || '')}</b>${x.vo ? '<span class="el-meta">Rakam dalam tab VO Studio</span>' : '<span class="el-meta">Depan kamera, satu take pendek</span>'}<ol>${(x.lines || []).filter(Boolean).map(l => `<li>${esc(l)}</li>`).join('')}</ol></div>`).join('')}<p class="el-meta">Lepas AirDrop ke kad, tekan Buat storyboard semula.</p></details>` : '';
    return `<div class="edlist sbv">${head}${miss}${pick}${notes}${takes}<div class="sb-list">${[...hs, ...(d.vids || []).filter(v => !isHS(v) && !OFF[v.k])].map(card).join('')}</div>${Object.keys(OFF).filter(k => OFF[k]).length ? `<div class="sb-offs"><span class="el-meta">Dibuang:</span>${Object.keys(OFF).filter(k => OFF[k]).map(k => `<button class="sb-hc" data-act="sbUnDel" data-k="${esc(k)}">↺ ${esc(k)}</button>`).join('')}</div>` : ''}
      ${todo.length ? `<button class="sb-cta" data-act="sbOkAll"${building ? ' disabled' : ''}><span>${building ? 'Sedang bina draf…' : 'Lulus semua, buat draf'}</span>${tk(0)}</button>` : hs.length && hs.every(v => v.st === 'sedia') ? `<p class="el-note sb-c">Semua draf Hard Sell siap. Buka setiap video dari senarai Editor.</p>` : ''}
      ${cer.length ? `<div class="sb-cer"><span><b>${cer.length} video Cerita</b><span class="el-note">Dibuat dalam sesi Claude (EDIT NOW), effect berat Mod Cerita.</span></span>${chat ? `<a class="el-btn" href="${esc(chat)}" target="_blank" rel="noopener">${IC.chat}Chat Claude</a>` : `<button class="el-btn" data-act="sbCerita">${IC.chat}EDIT NOW ${tk('edit', 'sesi Claude untuk video Cerita')}</button>`}</div>` : ''}
      <button class="el-btn sb-again" data-act="sbMake" data-id="${esc(d.id)}">${IC.redo}Buat storyboard semula ${tk('sbhs', 'dengar semula take + susun 4 video')}</button>${U.own ? ownSheet(d, vOf(d, U.own)) : ''}</div>`;
  }

  /* ---- Skrin 2: satu video ---- */
  function vidView(d, v) {
    const s = vst(d, v), hi = hookI(d, v), h = (v.hooks || [])[hi] || {}, dur = (hi && h.dur) || v.dur, SC = (hi && h.sc) || v.sc || [], TR = (hi && h.track) || v.track || [];
    const head = `<div class="el-top sb-top"><button class="el-ib" data-act="sbUp" aria-label="Balik ke ${esc(d.title || '')}">${IC.back}</button><b>${esc(v.k)}${dur ? ' · ' + Math.round(dur) + ' s' : ''}</b><span class="sb-st" style="--pc:${s.c}">${s.spin ? '<i class="sb-spin"></i>' : ''}${esc(s.t)}</span></div>`;
    if (v.kind === 'cerita') { const e = (E.T.tracker || []).find(x => x.id === d.id), chat = e && /^https?:\/\//.test(e.chat || '') ? e.chat : '';
      return `<div class="edlist sbv">${head}<div class="sb-card"><b>${pill(v)}${esc(v.title || v.k)}</b><span class="el-meta">${accTxt(v)}</span><p class="el-note">Video Cerita (soft, 60–90 s) guna take V4 dengan effect berat Mod Cerita: highlight belakang kepala, sticker paper cut, end card. Buat masa ni dibuat dalam sesi Claude (EDIT NOW).</p>
        ${chat ? `<a class="el-btn go" href="${esc(chat)}" target="_blank" rel="noopener">${IC.chat}Buka chat Claude</a>` : `<button class="el-btn go" data-act="sbCerita">${IC.chat}Buka sesi EDIT NOW ${tk('edit', 'sesi Claude untuk video Cerita')}</button>`}</div></div>`; }
    if (v.st === 'kurang') { const pk = (d.pickup || []).find(x => x.k === v.k), nB = (d.takes || []).filter(t => /^C/.test(t[1] || '')).length;
      return `<div class="edlist sbv">${head}<div class="sb-card"><b>${pill(v)}${esc(v.title || v.k)}</b><span class="el-meta">${v.kind === 'faceless' ? 'Video tangan (B-roll) + VO, tiada cakap depan kamera' : 'Cakap depan kamera'}</span>
        <div class="sb-why">${v.kind === 'faceless' ? `<span class="${nB ? 'ok' : 'bad'}">${nB ? 'B-roll ada: ' + nB + ' klip senyap' : 'Tiada klip B-roll (klip senyap) lagi'}</span>` : ''}<span class="${pk && pk.vo ? 'warn' : 'bad'}">${esc((pk && pk.why) || v.note || 'Footage tak cukup untuk video ni')}</span></div>
        ${pk && (pk.lines || []).filter(Boolean).length ? `<p class="el-eye">${pk.vo ? 'Ayat untuk VO' : 'Ayat untuk rakam'}</p><ol class="sb-ol">${pk.lines.filter(Boolean).map(l => `<li>${esc(l)}</li>`).join('')}</ol>` : ''}
        <p class="el-note">${pk && pk.vo ? 'Rakam dalam Studio › tab VO. Bila VO siap, video ni masuk sendiri.' : 'Rakam, masukkan ke folder yang sama, kemudian tekan Buat storyboard semula.'}</p></div></div>`; }
    const kw = new Set((v.kw || []).map(x => String(x).toLowerCase()));
    const cap = String(v.cap || '').split(/\s+/).filter(Boolean).map(w => kw.has(w.toLowerCase().replace(/[^\w]/g, '')) ? `<em>${esc(w.toUpperCase())}</em>` : esc(w.toUpperCase())).join(' ');
    const tot = TR.reduce((a, x) => a + (+x[0] || 0), 0) || 1;
    const prev = `<div class="sb-prev">${frame(d, h.i, 'sb-pf')}<span class="tt">${esc((v.top || [])[0] || '')}<br><i>${esc((v.top || [])[1] || '')}</i></span><span class="hk">${esc(hkTxt(d, v, h))}</span><span class="cc">${cap}</span><span class="wm">MIRACIKCIT</span></div>`;
    const track = `<div class="sb-track" aria-label="Trek klip dan B-roll">${TR.map(x => `<span class="${x[1] ? 'b' : ''}" style="flex:${(+x[0] / tot * 100).toFixed(2)}"></span>`).join('')}</div><div class="sb-leg"><span><i></i>A-roll</span><span><i class="b"></i>B-roll atas suara</span></div>`;
    const sc = SC.map(x => `<div class="sb-sc">${frame(d, x[3], 'sb-sth')}<span class="s">${Math.round(+x[0] || 0)}s</span><div>${x[1] ? '“' + esc(x[1]) + '”' : '<span class="el-meta">(atas suara)</span>'}<small>${esc(x[2] || '')}</small></div></div>`).join('');
    const busy = s.spin && v.busy, built = v.st === 'sedia' && v.vid, building = v.st === 'build';
    const pw = built ? (E.T.edpwa || []).find(x => x.id === v.vid) : null, dr = pw && pw.draft;
    const err = v.err ? fail(v.st === 'sedia' ? 'Draf tak jadi' : v.busy === '' && /hook|claude/i.test(v.err) ? 'Claude tak jawab' : 'Tak jadi', v.err, v.st === 'sedia' || v.st === 'error' ? 'sbOk' : '', `data-k="${esc(v.k)}"`, 0) : '';
    const acts = building ? loader('Bina draf ' + v.k, s.pct, s.sub) : busy ? loader(v.busy === 'hook' ? 'Claude cari hook baru' : 'Claude susun semula', s.pct) :
      built ? `<div class="sb-btns2"><a class="el-btn go" href="./?v=${encodeURIComponent(v.vid)}">${IC.cut}Buka editor</a>${dr && dr.status === 'sedia' && dr.id ? `<a class="el-btn" href="https://drive.google.com/file/d/${encodeURIComponent(dr.id)}/view" target="_blank" rel="noopener">${IC.play}Tengok draf</a>` : dr && dr.status === 'proses' ? `<span class="el-btn" aria-disabled="true"><i class="sb-spin"></i>Render draf</span>` : ''}</div>
        <button class="el-btn sb-rb" data-act="sbOk" data-k="${esc(v.k)}">${IC.redo}Bina semula dari storyboard ${tk(0)}</button>` :
      v.vo ? `<p class="el-meta">Faceless: suara dari VO kau, gambar aksi tangan berganti. Nak tukar ayat: rakam VO semula dalam tab VO Studio.</p>
       <button class="sb-cta" data-act="sbOk" data-k="${esc(v.k)}"><span>Lulus video ni</span>${tk(0)}</button>` :
      /* 4 Dis 2026 (Mira: "aku tak nampak pun 3 hook tu"): semua hook terus atas page, tekan = pilih (0 token); tulis sendiri; minta baru = token */
      `<p class="el-eye">Pilih hook · tekan satu (0 token)</p><div class="sb-hks">${(v.hooks || []).map((x, i) => { const on = i === hookI(d, v) && !ownTxt(d, v); return `<button class="sb-hk" data-act="sbPick" data-k="${esc(v.k)}" data-i="${i}" aria-pressed="${on}">${frame(d, x.i, 'sb-hth')}<span><b>${i + 1}. ${esc(x.text || '')}</b><small>Kau cakap: “${esc(x.say || '')}”</small></span>${on ? IC.ok : ''}</button>`; }).join('')}
       <button class="sb-hk" data-act="sbOwn" data-k="${esc(v.k)}" aria-pressed="${!!ownTxt(d, v)}"><span><b>${IC.pen} ${ownTxt(d, v) ? esc(ownTxt(d, v)) : 'Tulis teks hook sendiri'}</b><small>Tukar tulisan atas video sahaja</small></span>${ownTxt(d, v) ? IC.ok : ''}</button></div>
       <div class="sb-btns2"><button class="el-btn" data-act="sbHookNew" data-k="${esc(v.k)}">${IC.swap}<span>Minta 3 hook baru</span>${tk('sbhook')}</button><button class="el-btn" data-act="sbRedo" data-k="${esc(v.k)}">${IC.redo}<span>Buat semula</span>${tk('sbredo')}</button></div>
       <button class="sb-cta" data-act="sbOk" data-k="${esc(v.k)}"><span>Lulus video ni</span>${tk(0)}</button>`;
    return `<div class="edlist sbv">${head}<div class="sb-vtop">${prev}<div class="sb-vinf"><b>${pill(v)}${esc(v.title || v.k)}</b><span class="el-meta">${accTxt(Object.assign({}, v, { dur }))}</span>
      <div class="sb-hook"><span class="el-eye">Hook ${hi + 1}/${(v.hooks || []).length}${h.type ? ' · ' + esc(h.type) : ''}</span><b>“${esc(h.say || '')}”</b><small>${esc(h.lab || '')} · teks: ${esc(hkTxt(d, v, h))}${ownTxt(d, v) ? ' (tulis sendiri)' : ''}</small></div>
      ${(v.kw || []).length ? `<div class="sb-kw">${v.kw.map(k => `<span>${esc(k)}</span>`).join('')}</div>` : ''}</div></div>
      ${track}${window.EdAnim ? EdAnim.sbBox(d.id, v.k) : ''}${err}${acts}${v.old && !built && !building ? '<p class="el-note">Storyboard dibuat semula: Lulus sekali lagi untuk bina draf baru.</p>' : ''}
      <p class="el-eye">Babak</p><div class="sb-scs">${sc}</div>${v.note ? `<p class="el-note">${esc(v.note)}</p>` : ''}
      ${U.hk === v.k ? hookSheet(d, v) : U.redo === v.k ? redoSheet(v) : U.own === v.k ? ownSheet(d, v) : ''}</div>`;
  }
  function hookSheet(d, v) { const hi = hookI(d, v), busy = v.busy === 'hook' && !stale(v.bt0, 6);
    return `<div class="el-dim" data-act="sbShut"></div><div class="el-sheet" role="dialog" aria-modal="true" aria-label="Tukar hook ${esc(v.k)}"><div class="hd"><b>Tukar hook · ${esc(v.k)}</b><button class="el-ib" data-act="sbShut" aria-label="Tutup">${IC.x}</button></div>
      <div class="sb-hks">${(v.hooks || []).map((h, i) => `<button class="sb-hk" data-act="sbPick" data-k="${esc(v.k)}" data-i="${i}" aria-pressed="${i === hi}">${frame(d, h.i, 'sb-hth')}<span><b>${esc(h.text || '')}</b><small>“${esc(h.say || '')}”</small><small>${esc(h.lab || '')}${h.type ? ' · ' + esc(h.type) : ''}</small></span>${i === hi ? IC.ok : ''}</button>`).join('')}</div>
      <span class="el-note">Pilih hook = 0 token. Ayat hook dikeluarkan dari tengah video dan hujung loop ikut hook baru.</span>
      ${busy ? loader('Claude cari hook baru', est(v.bt0, 45)) : `<button class="el-btn" data-act="sbHookNew" data-k="${esc(v.k)}">${IC.redo}Minta 3 hook baru ${tk('sbhook')}</button>`}</div>`; }
  function ownSheet(d, v) { if (!v) return ''; const h = (v.hooks || [])[hookI(d, v)] || {}, own = ownTxt(d, v);
    return `<div class="el-dim" data-act="sbShut"></div><div class="el-sheet" role="dialog" aria-modal="true" aria-label="Tulis hook ${esc(v.k)}"><div class="hd"><b>Tulis hook sendiri · ${esc(v.k)}</b><button class="el-ib" data-act="sbShut" aria-label="Tutup">${IC.x}</button></div>
      <label class="el-fld"><span>Teks hook atas video</span><textarea class="inp" id="sbOwnT" rows="2" maxlength="80" placeholder="Contoh: Tong toilet korang busuk? Cuba ni.">${esc(U.ownD && U.ownD.k === v.k ? U.ownD.t : (own || h.text || ''))}</textarea></label>
      <span class="el-note">Ini teks yang keluar atas video. Ayat pembuka yang kau cakap kekal: “${esc(String(h.say || '').slice(0, 70))}”. Nak tukar ayat pembuka, pilih hook lain.</span>
      <button class="sb-cta" data-act="sbOwnSave" data-k="${esc(v.k)}"><span>Guna hook ni</span>${tk(0)}</button>${own ? `<button class="el-btn" data-act="sbOwnClr" data-k="${esc(v.k)}">Buang, guna pilihan asal</button>` : ''}</div>`; }
  function redoSheet(v) { const busy = v.busy === 'redo' && !stale(v.bt0, 6);
    return `<div class="el-dim" data-act="sbShut"></div><div class="el-sheet" role="dialog" aria-modal="true" aria-label="Buat semula ${esc(v.k)}"><div class="hd"><b>Buat semula · ${esc(v.k)}</b><button class="el-ib" data-act="sbShut" aria-label="Tutup">${IC.x}</button></div>
      <label class="el-fld"><span>Apa nak ubah? (boleh kosong)</span><textarea class="inp" id="sbNote" rows="3" placeholder="Contoh: pendekkan, buang bahagian sinki, B-roll lebih awal">${esc(U.note)}</textarea></label>
      ${busy ? loader('Claude susun semula', est(v.bt0, 80)) : `<button class="sb-cta" data-act="sbRedoGo" data-k="${esc(v.k)}"><span>Buat semula video ni</span>${tk('sbredo')}</button>`}</div>`; }

  function view() { const r = route(); if (!r) return ''; const d = docOf(r.id);
    if (!d && oldOf(r.id)) return oldView(oldOf(r.id));
    if (!d) return `<div class="edlist sbv"><div class="el-top sb-top"><button class="el-ib" data-act="sbBack" aria-label="Balik">${IC.back}</button><b>Storyboard</b></div><div class="el-empty">${E.T.loaded ? 'Storyboard ni tiada lagi. Tekan Storyboard auto dalam Studio › Edit.' : 'Memuatkan…'}</div></div>`;
    const v = r.k ? vOf(d, r.k) : null; return v ? vidView(d, v) : setView(d); }

  /* ---- tindakan ---- */
  async function job(type, input, key) { if (key) { U.err[key] = 'send'; E.render(true); }
    try { await studioCall('job_add', { type, input }); return true; }
    catch (e) { E.toast('Tak dapat hantar ke Mac mini. Cuba lagi'); return false; }
    finally { if (key) { delete U.err[key]; E.render(true); } } }
  const cur = () => { const r = route(); return r ? docOf(r.id) : null; };
  function init(api) { E = api; const A = E.A;
    A.sbBack = () => { U.hk = U.redo = null; location.hash = ''; };
    A.sbUp = () => { const r = route(); U.hk = U.redo = null; location.hash = r ? '#sb/' + r.id : ''; };
    A.sbOpen = el => { const r = route(); if (r) location.hash = '#sb/' + r.id + '/' + encodeURIComponent(el.dataset.k); };
    A.sbShut = () => { U.hk = U.redo = U.own = U.ownD = null; E.render(true); };
    document.addEventListener('input', e => { if (e.target && e.target.id === 'sbOwnT' && U.own) U.ownD = { k: U.own, t: e.target.value }; });   /* 3 Dis: draf hook kekal kalau borang dilukis semula */
    A.sbHook = el => { U.hk = el.dataset.k; U.redo = null; E.render(true); };
    A.sbRedo = el => { U.redo = el.dataset.k; U.hk = null; E.render(true); setTimeout(() => { const t = document.getElementById('sbNote'); if (t) t.focus(); }, 60); };
    A.sbPick = async el => { const d = cur(); if (!d) return; const k = el.dataset.k, i = +el.dataset.i; if (await selSave(d, { [k]: i, txt: { [k]: '' } })) E.toast('Hook ' + (i + 1) + ' dipilih'); };
    A.sbOwn = el => { U.own = el.dataset.k; U.hk = U.redo = U.ownD = null; E.render(true); setTimeout(() => { const t = document.getElementById('sbOwnT'); if (t) { t.focus(); t.select(); } }, 60); };
    A.sbOwnSave = async el => { const d = cur(), t = document.getElementById('sbOwnT'), v = t ? t.value.replace(/\s+/g, ' ').trim().slice(0, 80) : ''; if (!d) return; if (!v) { E.toast('Tulis hook dulu'); return; } U.own = U.ownD = null; if (await selSave(d, { txt: { [el.dataset.k]: v } })) E.toast('Hook kau disimpan'); };
    A.sbOwnClr = async el => { const d = cur(); if (!d) return; U.own = U.ownD = null; if (await selSave(d, { txt: { [el.dataset.k]: '' } })) E.toast('Balik ke pilihan asal'); };
    A.sbLabOpen = el => { U.lab = U.lab === el.dataset.f ? null : el.dataset.f; E.render(true); };
    A.sbLab = async el => { const d = cur(); if (!d) return; U.lab = null; if (await selSave(d, { lab: { [el.dataset.f]: el.dataset.l } })) E.toast('Label ditukar. Tekan Buat storyboard semula untuk guna'); };
    A.sbOldOk = async el => { const e = oldOf(el.dataset.id); if (!e) return; const [stage, ...rest] = String(e.folder || '').split('/'), name = rest.join('/') || e.name;
      if (await job('edit_now', { stage, name, key: e.folder, style: { tpl: '', looks: [] }, round: 0, jenis: '', product: '',
        nota: 'STORYBOARD DAH DILULUSKAN oleh Mira (' + e.url + '). JANGAN buat storyboard semula dan jangan tanya lulus lagi: terus bina draf SEMUA video ikut storyboard tu dan hantar ke app Editor. Kemas kini tracker (status Draf, parts dengan link editor).' }, e.id + 'old')) { U.old[e.id] = now(); E.toast('Sesi Claude dibuka di Mac mini'); E.render(true); } };
    A.sbHookNew = async el => { const d = cur(); if (!d) return; const k = el.dataset.k, v = vOf(d, k); if (await job('sb_hook', { id: d.id, key: d.key, k }, d.id + k)) { v.busy = 'hook'; v.bt0 = now(); v.err = ''; E.toast('Claude cari hook baru'); E.render(true); } };
    A.sbRedoGo = async el => { const d = cur(); if (!d) return; const t = document.getElementById('sbNote'); U.note = t ? t.value.trim() : ''; const k = el.dataset.k, v = vOf(d, k);
      if (await job('sb_redo', { id: d.id, key: d.key, k, note: U.note }, d.id + k)) { v.busy = 'redo'; v.bt0 = now(); v.err = ''; U.note = ''; E.toast('Claude susun semula ' + k); E.render(true); } };
    const okGo = async (d, ks) => { const sel = selOf(d.id), hooks = {}; ks.forEach(k => { const v = vOf(d, k); if (v) hooks[k] = hookI(d, v); });
      if (await job('sb_ok', { id: d.id, key: d.key, ks, hooks }, d.id + (ks.length === 1 ? ks[0] : '*'))) { ks.forEach(k => { const v = vOf(d, k); if (v) Object.assign(v, { st: 'build', pct: 3, step: 'Menunggu Mac mini', bt0: now(), updated: now(), err: '' }); }); E.toast(ks.length > 1 ? 'Mac mini bina ' + ks.length + ' draf satu-satu' : 'Mac mini bina draf ' + ks[0]); E.render(true); } };
    A.sbDel = async el => { const d = cur(); if (!d) return; const k = el.dataset.k; if (!confirm('Buang ' + k + '? Video ni tak dibuat. Boleh pulihkan di bawah senarai.')) return; if (await selSave(d, { off: { [k]: 1 } })) E.toast(k + ' dibuang'); };
    A.sbUnDel = async el => { const d = cur(); if (!d) return; const k = el.dataset.k; if (await selSave(d, { off: { [k]: 0 } })) E.toast(k + ' dipulihkan'); };
    A.sbOk = el => { const d = cur(); if (d) okGo(d, [el.dataset.k]); };
    A.sbOkAll = () => { const d = cur(); if (!d) return; const OFF = offK(d), ks = (d.vids || []).filter(v => isHS(v) && !OFF[v.k] && (v.st === 'draf' || v.st === 'error')).map(v => v.k); if (ks.length) okGo(d, ks); };
    A.sbMake = async el => { const d = docOf(el.dataset.id) || cur(); if (!d) return; if (await job('sb_hs', { key: d.key, stage: d.stage, name: d.name, item: d.item || '', product: d.product || '' }, d.id)) { Object.assign(d, { status: 'proses', pct: 2, step: 'Menunggu Mac mini', updated: now(), t0: now() }); E.render(true); } };
    A.sbCerita = async () => { const d = cur(); if (!d) return;
      if (await job('edit_now', { stage: d.stage, name: d.name, key: d.key, style: { tpl: '', looks: [] }, round: 0, jenis: '', product: d.product || '',
        nota: 'Buat video CERITA SAHAJA (Cerita 1, Cerita 2, ikut skrip). Video Hard Sell HS1-HS4 dah dibina oleh Mac mini dari storyboard dalam app Editor, jangan buat semula.' }, d.id + 'cer')) E.toast('Sesi Claude dibuka di Mac mini. Link chat muncul di sini sekejap lagi'); };
    window.addEventListener('hashchange', () => { U.hk = U.redo = U.own = U.lab = U.ownD = null; E.render(true); scrollTo(0, 0); });
    setInterval(() => { if (document.visibilityState === 'visible' && route() && !U.hk && !U.redo && !U.own) { const d = cur(), r = route(); if ((d && (d.status === 'proses' || (d.vids || []).some(v => v.st === 'build' || v.busy))) || (!d && r && U.old[r.id] && now() - U.old[r.id] < 5 * 60000)) E.render(); } }, 4000);
    const q = new URLSearchParams(location.search).get('sb'); if (q && !route()) location.hash = '#sb/' + q.replace(/[^a-z0-9-]/g, '');
  }
  window.EdSb = { init, view, section, route, count, U };
})();
