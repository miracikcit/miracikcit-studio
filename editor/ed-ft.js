/* Tapis footage dalam app Editor (1 Dis 2026, Mira lulus lakaran claude.ai/artifact/SbNiZu6AqQYS9oCtGZFLkx).
   Tab "Footage" di halaman utama + skrin #ft/<id>. Footage folder VO (02. / 03.) dan 05. CREATIVE ditapis IKUT BAHAGIAN oleh Mac mini (0 token):
   hijau = elok, kuning = Mac mini ragu (sebab ditulis), merah = Mira buang. Tekan satu bahagian untuk tukar.
   Satu tapisan, dua gaya: Laju (semua yang lulus, dicepatkan) / Potong klip (bahagian berbintang).
   Data: ftap/<id> (worker mac-mini/ftapis.py SAHAJA) + ftsel/<id> (app SAHAJA: dec, gaya). Kerja: ft_scan / ft_save (0 token), ft_sens (Claude, pilihan).
   Gaya: ../css/editor-list.css blok "Tapis footage", kelas .ft-*. Dipanggil oleh ed-list.js (EdFt.init / view / section / count). */
(function () {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const IC = { back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>', chev: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>', warn: '<svg viewBox="0 0 24 24"><path d="M12 4 2.5 20h19z"/><path d="M12 10v4M12 17h.01"/></svg>',
    redo: '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/></svg>', eye: '<svg viewBox="0 0 24 24"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/></svg>' };
  /* semak sensitif diukur 1 Dis pada salinan: 18 bahagian (satu grid) = 6.4k token masuk + 0.3k keluar. Anggaran: 4k asas + 70 setiap bahagian. */
  const sensTok = d => { let n = 0; (d.files || []).forEach(f => { n += (f.segs || []).length; }); return [4000 + 70 * n, 'Sonnet L']; };
  const tk = (n, note, m) => typeof window.tok === 'function' ? window.tok(n, note || '', m || '') : `<span class="tokn${n ? '' : ' free'}">${n ? '~' + Math.round(n / 1000) + 'k' : '0 token'}</span>`;
  let E = null; const U = { pend: {}, spr: {}, saveT: {}, err: {}, sens: {}, pile: {} };
  const now = () => Date.now(), stale = (t, m) => t && now() - t > m * 60000;
  const est = (t0, secs, lo = 3, hi = 95) => Math.max(lo, Math.min(hi, Math.round(lo + (hi - lo) * (now() - (t0 || now())) / (secs * 1000))));
  const docs = () => (E.T.ftap || []).filter(d => d && d.v && !d.hidden);
  const docOf = id => docs().find(d => d.id === id) || null;
  const route = () => { const m = location.hash.match(/^#ft\/([A-Za-z0-9_-]+)(?:\/(\d+))?$/); return m ? { id: m[1], fi: m[2] === undefined ? -1 : +m[2] } : null; };
  const selOf = id => { const s = (E.T.ftsel || []).find(d => d.id === id) || {}, p = U.pend[id] || {}; return { gaya: p.gaya || s.gaya || 'laju', dec: Object.assign({}, s.dec, p.dec), off: Object.assign({}, s.off, p.off), cut: Object.assign({}, s.cut, p.cut), ok: p.ok || s.ok || 0 }; };
  const key = (f, sg) => f.f + '|' + String(+sg[0]);
  /* idea 3 + 4 (19 Dis): cut{f: [[a, b]]} = julat saat yang Mira lorek merah / buang dari Tukar Klip; dibuang walaupun bahagiannya elok */
  const ovl = (rs, a, b) => (rs || []).reduce((n, r) => n + Math.max(0, Math.min(b, r[1]) - Math.max(a, r[0])), 0);
  const norm = rs => { const o = []; (rs || []).map(r => [+(+r[0]).toFixed(2), +(+r[1]).toFixed(2)]).filter(r => r[1] - r[0] > .05).sort((x, y) => x[0] - y[0]).forEach(r => { const l = o[o.length - 1]; if (l && r[0] <= l[1] + .01) l[1] = Math.max(l[1], r[1]); else o.push(r); }); return o; };
  const minus = (rs, a, b) => norm((rs || []).flatMap(r => r[1] <= a || r[0] >= b ? [r] : [[r[0], a], [b, r[1]]]));
  /* keadaan satu bahagian selepas keputusan Mira: g elok, w ragu (belum diputus), x dibuang */
  function stOf(d, sel, f, sg) { const k = key(f, sg), dc = sel.dec[k], fl = (d.flag || {})[k]; return dc === 'x' ? 'x' : dc === 'g' ? 'g' : sg[2] === 'm' ? 'm' : (sg[2] === 'w' || fl) ? 'w' : 'g'; }
  /* 19 Dis 2026 (Mira "Bina semua", lakaran KN9KXunPqvzxm5zaooaZos): m = Mac mini tanda tak elok (tiada pergerakan / terlindung / terlalu dekat / sama berulang), dibuang kecuali Mira tekan. */
  const lulus = (d, sel) => !!(d && d.status === 'sedia' && sel.ok && sel.ok >= (d.t0 || 0));   /* Lulus · Start selepas tapisan terakhir bermula */
  /* nama kamera dari nama fail (0 token): Sony C####.MP4, DJI, iPhone IMG_ */
  const camOf = n => /^C\d{4}\.MP4$/i.test(n) ? 'Sony' : /DJI/i.test(n) ? 'DJI' : /^(IMG|VID)[_-]?\d/i.test(n) || /\.mov$/i.test(n) ? 'iPhone' : n.replace(/\.[^.]+$/, '').slice(0, 14);
  const camNames = d => { const c = {}, t = {}; (d.files || []).forEach(f => { const k = camOf(f.f); t[k] = (t[k] || 0) + 1; }); return (d.files || []).map(f => { const k = camOf(f.f); c[k] = (c[k] || 0) + 1; return t[k] > 1 ? k + ' ' + c[k] : k; }); };
  function fTally(d, sel, f) { let keep = 0, out = 0, mk = 0; const cu = sel.cut[f.f]; (f.segs || []).forEach(sg => { const s = stOf(d, sel, f, sg), L = sg[1] - sg[0]; if (s === 'x' || s === 'm') out += L; else { const c = ovl(cu, sg[0], sg[1]); keep += L - c; out += c; } if (s === 'm') mk++; }); return { keep, out, mk, all: keep < .5 && out > 0 }; }
  const whyOf = (d, f, sg) => (d.flag || {})[key(f, sg)] || sg[3] || '';
  function tally(d) { const sel = selOf(d.id); let ok = 0, cut = 0, rag = 0, pick = 0, n = 0; (d.files || []).forEach(f => (f.segs || []).forEach(sg => { const s = stOf(d, sel, f, sg), L = sg[1] - sg[0]; n++; if (s === 'x' || s === 'm') { cut += L; return; } const c = ovl(sel.cut[f.f], sg[0], sg[1]); cut += c; if (s === 'w') rag++; else { ok += L - c; if (sg[4]) pick++; } })); return { ok, cut, rag, pick, n, gaya: sel.gaya }; }
  const mmss = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
  const loader = (txt, pct, sub) => `<div class="sb-ld" role="status"><div class="r"><span><i class="sb-spin"></i>${esc(txt)}</span><b>${Math.round(pct || 0)}%</b></div><div class="el-bar"><i style="width:${Math.max(3, Math.min(100, pct || 0))}%"></i></div>${sub ? `<span class="el-note">${esc(sub)}</span>` : ''}</div>`;
  const fail = (title, msg, act, attrs, badge) => `<div class="sb-fail" role="alert"><b>${IC.warn}${esc(title)}</b><span>${esc(msg || 'Mac mini tak jawab')}</span><button class="el-btn" data-act="${act}" ${attrs || ''}>Cuba lagi ${badge || tk(0)}</button></div>`;

  function sprite(d) { const sp = d.sprite; if (!sp || !sp.id) return null; const c = U.spr[sp.id]; if (c !== undefined) return c; U.spr[sp.id] = null;
    (async () => { try { const ca = await caches.open('ed-posters'); let r = await ca.match('/fts/' + sp.id);
        if (!r) { const parts = []; let start = 0; for (let i = 0; i < 6; i++) { const j = await studioCall('ed_chunk', { id: sp.id, start, len: 2500000 }); const bin = atob(j.b64 || ''); if (!bin.length) break; const u = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) u[k] = bin.charCodeAt(k); parts.push(u); start += bin.length; if (bin.length < 2500000) break; }
          if (!parts.length) throw 0; r = new Response(new Blob(parts, { type: 'image/jpeg' })); await ca.put('/fts/' + sp.id, r.clone()); }
        U.spr[sp.id] = URL.createObjectURL(await r.blob()); E.render(); } catch (e) { U.spr[sp.id] = ''; E.render(); } })();   /* 12 Dis: bukan render(true) (carian yang sedang ditaip tak diganggu); gagal pun lukis semula supaya sprite seterusnya dimuat */
    return null; }
  function cellBg(d, i) { const sp = d.sprite || {}, u = sprite(d); if (!u) return ''; const cols = sp.cols || 20, rows = sp.rows || 1, c = i % cols, r = Math.floor(i / cols);
    return `background-image:url(${u});background-size:${cols * 100}% ${rows * 100}%;background-position:${cols > 1 ? c / (cols - 1) * 100 : 0}% ${rows > 1 ? r / (rows - 1) * 100 : 0}%`; }

  /* ---- tab Footage ---- */
  /* 12 Dis 2026 (Mira): gambar kecil setiap projek = petak pertama sprite footage. Satu sprite dimuat pada satu masa (sprite besar), selebihnya menyusul. */
  const rth = d => { const sp = d.sprite, have = sp && sp.id && U.spr[sp.id], busy = Object.values(U.spr).some(v => v === null);
    return `<span class="sb-rw">${have || (sp && sp.id && !busy && U.spr[sp.id] === undefined && (sprite(d), 0)) ? `<span class="sb-rth" style="${cellBg(d, 0)}"></span>` : ''}</span>`; };
  const VO = /^0[235]\. /;   /* 05. CREATIVE ditapis juga (7 Dis 2026); folder "POV ..." tak */
  const untap = () => { const have = new Set(docs().map(d => d.key)); const out = []; (((E.T.toedit || {}).stages) || []).forEach(s => { if (!VO.test(s.name)) return; (s.items || []).forEach(i => { const k = s.name + '/' + i.name; if (!/^POV /i.test(i.name) && i.clips > 0 && !have.has(k)) out.push({ key: k, name: i.name, stage: s.name, clips: i.clips }); }); }); return out; };
  const count = () => docs().filter(d => d.status === 'proses' || d.status === 'error' || tally(d).rag || d.nNew).length;
  function section() { const L = docs().sort((a, b) => (b.updated || 0) - (a.updated || 0)), N = untap();
    const row = d => { const t = d.status === 'sedia' ? tally(d) : null;
      const sub = d.status === 'proses' && !stale(d.updated, 30) ? `Ditapis ${Math.round(d.pct || 0)}% · ${d.step || 'Mac mini sedang tapis'}` : d.status === 'error' || d.status === 'proses' ? 'Tak siap: ' + (d.status === 'proses' ? 'Mac mini senyap' : d.msg || '') :
        `${(d.files || []).length} footage · ${mmss(t.ok)} lulus${t.rag ? ' · ' + t.rag + ' perlu putuskan' : ''}${d.nNew ? ' · ' + d.nNew + ' baru' : ''}`;
      const st = d.status === 'proses' && !stale(d.updated, 30) ? ['working', 'Sedang ditapis'] : d.status !== 'sedia' ? null : t.rag || d.nNew ? ['your-turn', 'Giliran kau'] : ['done', 'Dah ditapis'];
      return `<a class="sb-row ft" href="#ft/${esc(d.id)}">${rth(d)}<span class="inf"><b>${esc(d.name || d.key)}</b><span class="el-meta" style="color:${d.status === 'error' ? 'var(--el-bad)' : t && t.rag ? 'var(--el-warn)' : ''}">${esc(sub)}</span>${d.status === 'proses' ? `<span class="el-bar"><i style="width:${Math.max(3, d.pct || 0)}%"></i></span>` : ''}</span>${st ? `<span class="el-tag ${({ 'your-turn': 'a', done: 'o', working: 'w' })[st[0]] || ''}" title="${st[1]}">${st[0] === 'working' ? '<i class="sb-spin"></i>' : ''}${({ 'your-turn': 'Your turn', done: 'Done', working: 'Working' })[st[0]] || st[1]}</span>` : IC.chev}</a>`; };
    const nrow = x => { const busy = U.err['n' + x.key] === 'send'; return `<div class="sb-row ft no"><span class="sb-rw"></span><span class="inf"><b>${esc(x.name)}</b><span class="el-meta">${esc(x.stage.replace(/^\d+\.\s*/, ''))} · ${x.clips} klip · belum ditapis ${tk(0)}</span></span><button class="sb-stkb" data-act="ftScan" data-k="${esc(x.key)}" aria-label="Tapis footage ${esc(x.name)}"${busy ? ' disabled' : ''}>${busy ? '<i class="sb-spin"></i>' : '<span class="el-tag f">Start</span>'}</button></div>`; };
    if (!L.length && !N.length) return `<div class="el-empty">${E.T.loaded ? 'Tiada footage lagi. Masukkan footage ke 02. SOFT SELL VO, 03. VLOG & RUMAH atau 05. CREATIVE, Mac mini tapis sendiri.' : 'Memuatkan…'}</div>`;
    return `<div class="sb-rows">${L.map(row).join('')}</div>${N.length ? `<p class="el-eye">Projek lama, belum ditapis</p><div class="sb-rows">${N.map(nrow).join('')}</div>` : ''}`; }

  /* ---- skrin satu projek ---- */
  /* 19 Dis 2026 (Mira "Bina semua", lakaran KN9KXunPqvzxm5zaooaZos idea 1): skrin utama = SATU kad setiap rakaman (3 gambar, nama kamera, panjang, ✕ buang
     seluruh rakaman sekali tekan), "Tinggal x daripada y", butang bawah Lulus · Start. Tekan kad = buka rakaman tu (#ft/<id>/<n>, petak bahagian).
     Lulus · Start = kuning jadi hijau + ftsel.ok; projek pakej / One Shoot menunggu = terus mula (Creative + Soft Sell: draf tunggu tekanan ni). */
  const cellsOf = (f, n) => { const L = (f.segs || []).length; if (!L) return []; const c0 = f.c0 || 0; return n === 1 || L === 1 ? [c0] : L === 2 ? [c0, c0 + 1, c0 + 1] : [c0, c0 + Math.floor(L / 2), c0 + L - 1]; };
  const IC2 = { x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>', undo: '<svg viewBox="0 0 24 24"><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>' };
  function view() { const r = route(); if (!r) return ''; const d = docOf(r.id);
    const f1 = d && r.fi >= 0 ? (d.files || [])[r.fi] : null, nm = d ? camNames(d) : [];
    const head = `<div class="el-top sb-top"><button class="el-ib" data-act="ftBack" aria-label="Balik">${IC.back}</button><b>${f1 ? esc(nm[r.fi]) : esc((d && (d.name || d.key)) || 'Footage')}</b><span class="el-meta">${f1 ? mmss(f1.dur || 0) : d && d.files ? d.files.length + ' rakaman' : ''}</span></div>`;
    if (!d) return `<div class="edlist sbv">${head}<div class="el-empty">${E.T.loaded ? 'Tapisan ni tiada lagi.' : 'Memuatkan…'}</div></div>`;
    if (d.status === 'proses' && !stale(d.updated, 30)) return `<div class="edlist sbv">${head}${loader('Mac mini tapis footage', d.pct || 2, d.step)}</div>`;
    if (d.status !== 'sedia') return `<div class="edlist sbv">${head}${fail('Tapisan tak siap', d.status === 'proses' ? 'Mac mini senyap lebih 30 minit' : d.msg, 'ftScan', `data-k="${esc(d.key)}"`)}</div>`;
    const sel = selOf(d.id);
    if (f1) return fileView(d, sel, f1, r.fi, head);
    const t = tally(d), tot = (d.files || []).reduce((a, f) => a + (f.dur || 0), 0), keep = Math.max(0, tot - t.cut), sn = d.sens || {}, t0 = U.sens[d.id] || sn.t0 || sn.at;
    const sensRun = (sn.status === 'proses' || U.err['s' + d.id] === 'send') && !stale(t0, 15);
    const sens = sensRun ? loader('Claude semak sensitif', est(t0, 120)) : sn.status === 'error' || (sn.status === 'proses' && stale(t0, 15)) ? fail('Semakan tak siap', sn.msg || 'Claude tak jawab', 'ftSens', '', tk(sensTok(d)[0], 'Claude tengok gambar kecil setiap bahagian', sensTok(d)[1]))
      : `<button class="el-btn" data-act="ftSens">${IC.eye}Semak sensitif ${tk(sensTok(d)[0], 'Claude tengok gambar kecil setiap bahagian', sensTok(d)[1])}</button>`;
    const card = (f, i) => { const ft = fTally(d, sel, f), out = ft.all, rag = (f.segs || []).filter(sg => stOf(d, sel, f, sg) === 'w').length;
      return `<div class="ft-rec${out ? ' out' : ''}"><a class="ft-rb" href="#ft/${esc(d.id)}/${i}" aria-label="Buka ${esc(nm[i])}"><span class="th">${cellsOf(f, 3).map(c => `<i style="${cellBg(d, c)}"></i>`).join('')}</span>
        <span class="inf"><b>${f.new && !lulus(d, sel) ? '<i class="ft-new">baru</i>' : ''}${esc(nm[i])}</b><span>${mmss(f.dur || 0)}${!out && ft.out ? ' · tinggal ' + mmss(ft.keep) : ''}</span>${ft.mk || rag ? `<span class="tg">${ft.mk ? `<em class="m">${ft.mk} ditanda</em>` : ''}${rag ? `<em class="w">${rag} ragu</em>` : ''}</span>` : ''}</span></a>
        <button class="ft-rx" data-act="ftRecX" data-i="${i}" aria-pressed="${out}" aria-label="${out ? 'Simpan balik' : 'Buang'} ${esc(nm[i])}">${out ? IC2.undo : IC2.x}</button></div>`; };
    return `<div class="edlist sbv ftv">${head}
      <div class="el-seg ft-gaya" role="group" aria-label="Gaya video"><button data-act="ftGaya" data-g="laju" aria-pressed="${sel.gaya === 'laju'}">Laju (speed)</button><button data-act="ftGaya" data-g="potong" aria-pressed="${sel.gaya === 'potong'}">Potong klip</button></div>
      <div class="ft-recs">${(d.files || []).map(card).join('')}</div>
      <p class="ft-left"><b>Tinggal ${mmss(keep)}</b> daripada ${mmss(tot)}${t.rag ? ` · <span class="w">${t.rag} ragu</span>` : ''}</p>
      <div class="ft-acts">${sens}<button class="el-btn" data-act="ftScan" data-k="${esc(d.key)}">${IC.redo}Tapis semula ${tk(0)}</button></div>
      <p class="el-meta sb-c" id="ftSave">${stTxt(d.id)}</p>
      ${bar(d, sel, t)}</div>`; }
  /* satu rakaman: petak bahagian (idea 3 ganti dengan gambar setiap 2 s + lorek) */
  function fileView(d, sel, f, fi, head) {
    const cellB = (sg, k) => { const s = stOf(d, sel, f, sg), why = s === 'w' || s === 'm' ? whyOf(d, f, sg).replace(/^sama ×\d+$/, 'sama') : '';
      return `<button class="ft-c ${s}${sg[4] && s === 'g' && sel.gaya === 'potong' ? ' pick' : ''}" data-act="ftTog" data-f="${esc(f.f)}" data-a="${+sg[0]}" style="${cellBg(d, (f.c0 || 0) + k)}" aria-label="${mmss(sg[0])} hingga ${mmss(sg[1])}, ${s === 'x' ? 'dibuang' : s === 'm' ? 'ditanda: ' + esc(why) : s === 'w' ? 'ragu: ' + esc(why) : 'elok'}"><i>${mmss(sg[0])}</i>${why ? `<em>${esc(why)}</em>` : ''}</button>`; };
    /* idea 2 (19 Dis): longgok "Sama ×N" = bahagian bersebelahan yang hampir sama; satu terbaik disimpan, lain dilipat. Tekan longgok = buka (tekan petak = simpan balik). */
    const pk = {}, keepAt = {}; (f.dup || []).forEach(([kp, ids], gi) => { keepAt[kp] = gi; ids.forEach(i => { if (i !== kp) pk[i] = gi; }); });
    const g = (f.segs || []).map((sg, k) => { if (pk[k] !== undefined) return U.pile[d.id + '|' + fi + '|' + pk[k]] ? cellB(sg, k) : '';
      const gi = keepAt[k]; if (gi === undefined) return cellB(sg, k);
      const ids = f.dup[gi][1].filter(i => i !== k), op = U.pile[d.id + '|' + fi + '|' + gi], back = ids.filter(i => stOf(d, sel, f, f.segs[i]) === 'g').length;
      return cellB(sg, k) + `<button class="ft-pile${op ? ' op' : ''}" data-act="ftPile" data-k="${esc(d.id + '|' + fi + '|' + gi)}" aria-expanded="${!!op}" style="${cellBg(d, (f.c0 || 0) + ids[0])}"><b>Sama ×${ids.length + 1}</b><span>${back ? back + ' disimpan' : 'simpan 1'}</span></button>`; }).join('');
    const ft = fTally(d, sel, f);
    if (f.sn) return `<div class="edlist sbv ftv">${head}<p class="ft-left"><b>Tinggal ${mmss(ft.keep)}</b> daripada ${mmss(f.dur || 0)}</p>${stripView(d, sel, f, fi)}
      <div class="ft-bar"><button class="el-btn go" data-act="ftBack">Siap</button></div></div>`;
    return `<div class="edlist sbv ftv">${head}<p class="ft-left"><b>Tinggal ${mmss(ft.keep)}</b> daripada ${mmss(f.dur || 0)}</p><div class="ft-g">${g}</div>
      <div class="ft-bar"><button class="el-btn go" data-act="ftBack">Siap</button></div></div>`; }
  /* idea 3 (19 Dis 2026, Mira "Bina semua"): satu rakaman = satu gambar setiap ss saat (tapis.py, dalam sprite sama).
     Seret jari ke tepi = lorek merah (mula di petak merah = padam lorek), tekan = main bahagian tu laju (12x, gambar demi gambar). */
  const segAt = (f, t) => (f.segs || []).find(sg => t >= sg[0] && t < sg[1]) || (f.segs || [])[(f.segs || []).length - 1];
  function frSt(d, sel, f, i) { const ss = f.ss || 2, m = i * ss + ss / 2, sg = segAt(f, m); if ((sel.cut[f.f] || []).some(r => m >= r[0] && m < r[1])) return 'c'; return sg ? stOf(d, sel, f, sg) : 'g'; }
  function stripView(d, sel, f, fi) { const ss = f.ss || 2, pv = U.pv && U.pv.id === d.id && U.pv.fi === fi ? U.pv : null; let prev = null;
    try { if (!localStorage.getItem('edft:hint3')) { localStorage.setItem('edft:hint3', '1'); setTimeout(() => E.toast('Seret ke tepi = lorek merah · Tekan = main laju'), 500); } } catch (e) {}
    const fr = Array.from({ length: f.sn }, (_, i) => { const t = i * ss, s = frSt(d, sel, f, i), sg = segAt(f, t + ss / 2), w = sg && sg !== prev && (s === 'm' || s === 'w') ? whyOf(d, f, sg).replace(/ ×\d+$/, '') : ''; prev = sg;
      return `<div class="ft-f ${s === 'c' || s === 'x' ? 'r' : s}${pv && pv.i === i ? ' on' : ''}" data-i="${i}" style="${cellBg(d, f.s0 + i)}">${t % 10 === 0 ? `<i>${mmss(t)}</i>` : ''}${w ? `<em>${esc(w)}</em>` : ''}</div>`; }).join('');
    return `<div class="ft-pv${pv ? '' : ' off'}" id="ftPv" data-act="ftPvX" style="${pv ? cellBg(d, f.s0 + pv.i) : ''}"><b>${pv ? mmss(pv.i * ss) : ''}</b><span>12×</span></div><div class="ft-s" id="ftS" data-f="${fi}">${fr}</div>`; }
  const P = { st: null, tm: 0 };
  function pvGo(d, fi, i) { const f = (d.files || [])[fi]; if (!f) return; clearInterval(P.tm); U.pv = { id: d.id, fi, i }; E.render(true);
    P.tm = setInterval(() => { const pv = U.pv, el = document.getElementById('ftPv'); if (!pv || !el || pv.id !== d.id) return pvStop(); pv.i++; if (pv.i >= f.sn) return pvStop(true);
      el.setAttribute('style', cellBg(d, f.s0 + pv.i)); el.querySelector('b').textContent = mmss(pv.i * (f.ss || 2));
      const g = document.getElementById('ftS'); if (g) { const o = g.querySelector('.ft-f.on'); if (o) o.classList.remove('on'); const n = g.querySelector(`.ft-f[data-i="${pv.i}"]`); if (n) n.classList.add('on'); } }, 150); }
  function pvStop(draw) { clearInterval(P.tm); P.tm = 0; if (U.pv) { U.pv = null; if (draw !== false) E.render(true); } }
  function paintRange(g, a, b, mode) { g.querySelectorAll('.ft-f').forEach(el => { const i = +el.dataset.i, on = i >= Math.min(a, b) && i <= Math.max(a, b); el.classList.toggle('pp', on && mode === 'p'); el.classList.toggle('pe', on && mode === 'e'); }); }
  function paintDone(d, fi, a, b, mode) { const f = (d.files || [])[fi]; if (!f) return; const sel = selOf(d.id), ss = f.ss || 2, lo = Math.min(a, b), hi = Math.max(a, b), dec = {};
    let cut = (sel.cut[f.f] || []).slice();
    if (mode === 'p') { for (let i = lo; i <= hi; i++) if (!/^[cxm]$/.test(frSt(d, sel, f, i))) cut.push([i * ss, Math.min(f.dur || 1e9, (i + 1) * ss)]); cut = norm(cut); }
    else { const back = new Set();
      for (let i = lo; i <= hi; i++) { const s = frSt(d, sel, f, i), t = i * ss; if (s === 'c') cut = minus(cut, t, t + ss); if (s === 'x' || s === 'm' || s === 'c') { const sg = segAt(f, t + ss / 2); if (sg && /^[xm]$/.test(stOf(d, sel, f, sg))) back.add(sg); } }
      back.forEach(sg => { dec[key(f, sg)] = 'g'; for (let j = 0; j < f.sn; j++) { const m = j * ss + ss / 2; if ((j < lo || j > hi) && m >= sg[0] && m < sg[1]) cut.push([j * ss, (j + 1) * ss]); } });   /* bahagian merah dipulangkan hanya pada gambar yang dipadam; selebihnya kekal merah */
      cut = norm(cut); }
    save(d, { dec, cut: { [f.f]: cut } }); }
  function pDown(e) { const el = e.target.closest && e.target.closest('#ftS .ft-f'); if (!el || (e.pointerType === 'mouse' && e.button)) return; const r = route(), d = cur(); if (!r || !d) return;
    const f = (d.files || [])[r.fi]; if (!f) return; const i = +el.dataset.i, s = frSt(d, selOf(d.id), f, i);
    P.st = { d, fi: r.fi, i0: i, i, x: e.clientX, y: e.clientY, go: false, mode: /^[cxm]$/.test(s) ? 'e' : 'p', pid: e.pointerId }; }
  function pMove(e) { const st = P.st; if (!st || e.pointerId !== st.pid) return; const dx = e.clientX - st.x, dy = e.clientY - st.y;
    if (!st.go) { if (Math.abs(dx) > 9 && Math.abs(dx) > Math.abs(dy)) { st.go = true; if (U.pv) pvStop(false); } else if (Math.abs(dy) > 9) { P.st = null; return; } else return; }
    e.preventDefault(); const t = document.elementFromPoint(e.clientX, e.clientY), fe = t && t.closest && t.closest('#ftS .ft-f'); if (fe) st.i = +fe.dataset.i;
    const g = document.getElementById('ftS'); if (g) paintRange(g, st.i0, st.i, st.mode); }
  function pUp(e) { const st = P.st; if (!st || e.pointerId !== st.pid) return; P.st = null;
    if (st.go) { paintDone(st.d, st.fi, st.i0, st.i, st.mode); return; }
    if (U.pv && U.pv.i === st.i0) return pvStop(); pvGo(st.d, st.fi, st.i0); }
  /* bar bawah: Lulus · Start (19 Dis). Kuning dari semakan sensitif yang belum diputus = tanya dulu (mungkin sensitif). */
  function bar(d, sel, t) { const done = lulus(d, sel), sf = sensLeft(d, sel), ask = U.ask === d.id && sf, os = osOf(d);
    if (done && os && os.st === 'wait' && !os.closed) return `<div class="ft-bar"><button class="el-btn go" data-act="ftOk">Lulus · Start ${tk(0)}</button></div>`;
    if (done) return `<div class="ft-bar ok" role="status"><b>Dah lulus ✓</b><span>${os && (os.st === 'scan' || os.st === 'style' || os.st === 'ask' || (os.parts || []).length) && !os.closed ? 'Claude sedang buat video dari footage yang tinggal.' : 'Claude guna footage yang tinggal sahaja.'}</span></div>`;
    return `<div class="ft-bar${ask ? ' ask' : ''}">${ask ? `<span>${sf} petak mungkin sensitif akan dipakai. Betul?</span><div class="r"><button class="el-btn" data-act="ftOkNo">Belum</button><button class="el-btn go" data-act="ftOk" data-y="1">Ya, Lulus · Start ${tk(0)}</button></div>`
      : `<button class="el-btn go" data-act="ftOk">Lulus · Start ${tk(0)}</button>`}</div>`; }
  const sensLeft = (d, sel) => { let n = 0; (d.files || []).forEach(f => (f.segs || []).forEach(sg => { const k = key(f, sg); if ((d.flag || {})[k] && stOf(d, sel, f, sg) === 'w') n++; })); return n; };
  const osOf = d => (E.T.oneshoot || []).find(x => x.id === d.id) || null;
  const nvOf = d => (E.T.newvid || []).find(x => x.id === d.id && x.key === d.key && x.pkg && !x.closed) || null;

  async function job(type, input, k) { if (k) { U.err[k] = 'send'; E.render(true); }
    try { await studioCall('job_add', { type, input }); return true; } catch (e) { E.toast('Tak dapat hantar ke Mac mini. Cuba lagi'); return false; } finally { if (k) { delete U.err[k]; E.render(true); } } }
  /* 3 Dis 2026 (Codex): keputusan petak terus masuk simpanan phone (ftsel, outbox segerak), dulu hanya dalam memori 2.5 s dan hilang bila app ditutup.
     U.pend dibuang sebaik ditulis (dulu kekal, lalu menimpa perubahan dari phone lain). Kerja ft_save ke Mac mini kekal ditangguh 2.5 s; gagal = status jujur + cuba lagi. */
  const stTxt = id => U.err['v' + id] ? 'Disimpan dalam phone. Mac mini belum dapat tahu, cuba lagi sendiri.' : U.saveT[id] ? 'Menyimpan…' : 'Disimpan sendiri. Claude hanya guna bahagian hijau.';
  const stSet = id => { const r = route(); if (!r || r.id !== id) return; const el = document.getElementById('ftSave'); if (el) el.textContent = stTxt(id); };   /* 3 Dis (Codex 2): status projek lain tak tulis atas projek yang dibuka */
  /* 3 Dis (Codex 2): ft_save hanya dihantar SELEPAS pilihan (ftsel) sampai ke Sheet, kalau tak Mac mini baca pilihan lama. Giliran disimpan dalam phone (edft:q), app ditutup = sambung bila dibuka semula. */
  const Q = { get() { try { return JSON.parse(localStorage.getItem('edft:q') || '[]'); } catch (e) { return []; } }, set(a) { try { localStorage.setItem('edft:q', JSON.stringify(a)); } catch (e) {} } };
  const qAdd = id => { const a = Q.get(); if (!a.includes(id)) { a.push(id); Q.set(a); } }, qDel = id => Q.set(Q.get().filter(x => x !== id));
  async function ftJob(id, n, w) { clearTimeout(U.saveT[id]); U.saveT[id] = 0; n = n || 0; w = w || 0;
    try { const db = await claude.use('db'), dc = db.doc('ftsel/' + id); if (dc.pending && dc.pending() && w < 80) { U.saveT[id] = setTimeout(() => ftJob(id, n, w + 1), 1500); stSet(id); return; } } catch (e) {}
    try { await studioCall('job_add', { type: 'ft_save', input: { id } }); U.err['v' + id] = 0; qDel(id); }
    catch (e) { if (!U.err['v' + id]) E.toast('Mac mini belum dapat tahu. Cuba lagi sendiri'); U.err['v' + id] = 1; if (n < 3) U.saveT[id] = setTimeout(() => ftJob(id, n + 1), 20000); }
    stSet(id); }
  async function save(d, patch, wait) { const p = U.pend[d.id] = Object.assign({}, U.pend[d.id]); if (patch.dec) p.dec = Object.assign({}, p.dec, patch.dec); if (patch.off) p.off = Object.assign({}, p.off, patch.off); if (patch.cut) p.cut = Object.assign({}, p.cut, patch.cut); if (patch.gaya) p.gaya = patch.gaya; if (patch.ok) p.ok = patch.ok;
    clearTimeout(U.saveT[d.id]); U.saveT[d.id] = setTimeout(() => ftJob(d.id), wait === undefined ? 2500 : wait); qAdd(d.id); E.render(true);
    try { const db = await claude.use('db'); const s = selOf(d.id); Object.keys(s.dec).forEach(k => { if (!s.dec[k]) delete s.dec[k]; }); Object.keys(s.off).forEach(k => { if (!s.off[k]) delete s.off[k]; }); Object.keys(s.cut).forEach(k => { if (!(s.cut[k] || []).length) delete s.cut[k]; }); s.at = now(); delete s.id;
      const w = db.doc('ftsel/' + d.id).set(s); delete U.pend[d.id]; if (w && w.catch) w.catch(() => {}); }
    catch (e) { E.toast('Tak dapat simpan. Cuba lagi'); }
    stSet(d.id); }
  const cur = () => { const r = route(); return r ? docOf(r.id) : null; };
  /* 19 Dis 2026 (Mira): Creative + Soft Sell, draf / One Shoot mula HANYA selepas Lulus · Start. One Shoot menunggu (st wait) = terus mula;
     kad pakej yang belum tekan Start di Studio = doc oneshoot ditulis di sini (sama dengan osQueue, oneshoot.js) lalu mula. Job dihantar selepas tulisan sampai ke Sheet. */
  const OS_DEF = { vlog: 1, sty: 'voa', pov: 3, vo: 1, vom: 'later', long: 0, short: 0, clip: 3, photo: 3, col: 'cerah' };   /* = osDef (oneshoot.js), MESTI sama */
  async function osGo(d) { const o = osOf(d), nv = nvOf(d), wait = o && o.st === 'wait' && !o.closed, idle = nv && (!o || !o.st || (o.st === 'wait' && o.closed));
    if (!wait && !idle) { E.toast('Footage diluluskan'); return; }
    try { const db = await claude.use('db'), dc = db.doc('oneshoot/' + d.id);
      if (idle) { const w = dc.set(Object.assign({}, o || {}, { id: d.id, key: d.key, stage: nv.stage || d.stage, name: nv.name || d.name, pick: Object.assign({}, OS_DEF, nv.pick || {}), note: String(nv.dir || '').trim().slice(0, 800), ed: (o && o.ed) || '',
          st: 'wait', closed: 0, pct: 1, status: 'Menunggu Mac mini', q: null, parts: ((o && o.parts) || []).filter(p => p.sty), chat: '', sessionAt: now() })); if (w && w.catch) w.catch(() => {}); }
      for (let i = 0; i < 80 && dc.pending && dc.pending(); i++) await new Promise(r => setTimeout(r, 1500));
      for (let i = 0; i < 80; i++) { const sd = db.doc('ftsel/' + d.id); if (!(sd.pending && sd.pending())) break; await new Promise(r => setTimeout(r, 1500)); }
      await studioCall('job_add', { type: 'os_start', input: { id: d.id } }); E.toast('Claude mula buat video'); }
    catch (e) { E.toast('Mac mini belum dapat tahu. Tekan Lulus · Start sekali lagi'); } }
  function init(api) { E = api; const A = E.A;
    A.ftBack = () => { const r = route(); location.hash = r && r.fi >= 0 ? '#ft/' + r.id : ''; scrollTo(0, 0); };
    /* 19 Dis: ✕ satu rakaman = semua bahagiannya dibuang (dec x, tapis.json terus ikut tanpa ubah Mac mini); tekan lagi = keputusan rakaman tu dipadam (balik asal) */
    A.ftRecX = el => { const d = cur(); if (!d) return; const f = (d.files || [])[+el.dataset.i]; if (!f) return; const sel = selOf(d.id), out = fTally(d, sel, f).all, dec = {};
      (f.segs || []).forEach(sg => { dec[key(f, sg)] = out ? '' : 'x'; }); save(d, Object.assign({ dec, off: { [f.f]: out ? 0 : 1 } }, out ? { cut: { [f.f]: [] } } : {})); E.toast(out ? 'Rakaman disimpan balik' : 'Rakaman dibuang'); };
    A.ftTog = el => { const d = cur(); if (!d) return; const f = (d.files || []).find(x => x.f === el.dataset.f); if (!f) return; const sg = (f.segs || []).find(s => +s[0] === +el.dataset.a); if (!sg) return;
      const sel = selOf(d.id), k = key(f, sg), s = stOf(d, sel, f, sg), base = sg[2] === 'w' || (d.flag || {})[k] ? 'w' : 'g';
      /* elok: g <-> x. ragu: w -> x -> g -> w. ditanda Mac mini (19 Dis): m -> g (simpan balik) -> m */
      if (sg[2] === 'm') { save(d, { dec: { [k]: s === 'g' ? '' : 'g' } }); return; }
      const nx = s === 'x' ? (base === 'w' ? 'g' : '') : s === 'w' ? 'x' : base === 'w' ? '' : 'x'; save(d, { dec: { [k]: nx } }); };
    A.ftOkNo = () => { U.ask = null; E.render(true); };
    A.ftPvX = () => pvStop();
    document.addEventListener('pointerdown', pDown); document.addEventListener('pointermove', pMove, { passive: false }); document.addEventListener('pointerup', pUp); document.addEventListener('pointercancel', e => { if (P.st && e.pointerId === P.st.pid) { P.st = null; const g = document.getElementById('ftS'); if (g) paintRange(g, -1, -1, ''); } });
    addEventListener('hashchange', () => pvStop(false));
    A.ftPile = el => { const k = el.dataset.k; U.pile[k] = !U.pile[k]; E.render(true); };
    A.ftOk = el => { const d = cur(); if (!d) return; const sel = selOf(d.id), dec = {};
      (d.files || []).forEach(f => (f.segs || []).forEach(sg => { if (stOf(d, sel, f, sg) === 'w') dec[key(f, sg)] = 'g'; }));
      if (sensLeft(d, sel) && !el.dataset.y) { U.ask = d.id; E.render(true); return; }
      U.ask = null; save(d, { dec, ok: now() }, 0); osGo(d); };
    A.ftGaya = el => { const d = cur(); if (d) save(d, { gaya: el.dataset.g === 'potong' ? 'potong' : 'laju' }); };
    A.ftScan = async el => { const k = el.dataset.k; if (await job('ft_scan', { key: k }, 'n' + k)) { const d = docs().find(x => x.key === k); if (d) Object.assign(d, { status: 'proses', pct: 1, step: 'Menunggu Mac mini', updated: now() }); E.toast('Mac mini tapis footage. Tiada token'); E.render(true); } };
    A.ftSens = async () => { const d = cur(); if (!d) return; if (await job('ft_sens', { id: d.id }, 's' + d.id)) { U.sens[d.id] = now(); d.sens = { status: 'proses', pct: 3, at: now(), t0: now() }; E.toast('Claude semak gambar setiap bahagian'); E.render(true); } };
    setInterval(() => { if (document.visibilityState !== 'visible') return; const d = cur(); if (d && (d.status === 'proses' || (d.sens || {}).status === 'proses')) E.render(); }, 4000);
    /* 3 Dis: app disorok / ditutup = hantar ft_save yang masih menunggu (keputusan dah dalam simpanan phone) */
    const out = () => Object.keys(U.saveT).forEach(id => { if (U.saveT[id] && !U.err['v' + id]) ftJob(id); });
    addEventListener('pagehide', out); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') out(); });
    Q.get().forEach(id => { if (!U.saveT[id]) U.saveT[id] = setTimeout(() => ftJob(id), 4000); });   /* sambung giliran dari sesi lepas */
    const q = new URLSearchParams(location.search).get('ft'); if (q && !route() && !location.hash) location.hash = '#ft/' + q.replace(/[^A-Za-z0-9_-]/g, '');
  }
  window.EdFt = { init, view, section, route, count, U };
})();
