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
  let E = null; const U = { pend: {}, spr: {}, saveT: {}, err: {}, sens: {} };
  const now = () => Date.now(), stale = (t, m) => t && now() - t > m * 60000;
  const est = (t0, secs, lo = 3, hi = 95) => Math.max(lo, Math.min(hi, Math.round(lo + (hi - lo) * (now() - (t0 || now())) / (secs * 1000))));
  const docs = () => (E.T.ftap || []).filter(d => d && d.v && !d.hidden);
  const docOf = id => docs().find(d => d.id === id) || null;
  const route = () => { const m = location.hash.match(/^#ft\/([A-Za-z0-9_-]+)$/); return m ? { id: m[1] } : null; };
  const selOf = id => { const s = (E.T.ftsel || []).find(d => d.id === id) || {}, p = U.pend[id] || {}; return { gaya: p.gaya || s.gaya || 'laju', dec: Object.assign({}, s.dec, p.dec), ok: p.ok || s.ok || 0 }; };
  const key = (f, sg) => f.f + '|' + String(+sg[0]);
  /* keadaan satu bahagian selepas keputusan Mira: g elok, w ragu (belum diputus), x dibuang */
  function stOf(d, sel, f, sg) { const k = key(f, sg), dc = sel.dec[k], fl = (d.flag || {})[k]; return dc === 'x' ? 'x' : dc === 'g' ? 'g' : (sg[2] === 'w' || fl) ? 'w' : 'g'; }
  const whyOf = (d, f, sg) => (d.flag || {})[key(f, sg)] || sg[3] || '';
  function tally(d) { const sel = selOf(d.id); let ok = 0, cut = 0, rag = 0, pick = 0, n = 0; (d.files || []).forEach(f => (f.segs || []).forEach(sg => { const s = stOf(d, sel, f, sg), L = sg[1] - sg[0]; n++; if (s === 'x') cut += L; else if (s === 'w') rag++; else { ok += L; if (sg[4]) pick++; } })); return { ok, cut, rag, pick, n, gaya: sel.gaya }; }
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
      return `<a class="sb-row ft" href="#ft/${esc(d.id)}">${rth(d)}<span class="inf"><b>${esc(d.name || d.key)}</b><span class="el-meta" style="color:${d.status === 'error' ? 'var(--el-bad)' : t && t.rag ? 'var(--el-warn)' : ''}">${esc(sub)}</span>${d.status === 'proses' ? `<span class="el-bar"><i style="width:${Math.max(3, d.pct || 0)}%"></i></span>` : ''}</span>${st ? `<img class="sb-stk" src="../img/edst/${st[0]}.webp" alt="${st[1]}">` : IC.chev}</a>`; };
    const nrow = x => { const busy = U.err['n' + x.key] === 'send'; return `<div class="sb-row ft no"><span class="sb-rw"></span><span class="inf"><b>${esc(x.name)}</b><span class="el-meta">${esc(x.stage.replace(/^\d+\.\s*/, ''))} · ${x.clips} klip · belum ditapis ${tk(0)}</span></span><button class="sb-stkb" data-act="ftScan" data-k="${esc(x.key)}" aria-label="Tapis footage ${esc(x.name)}"${busy ? ' disabled' : ''}>${busy ? '<i class="sb-spin"></i>' : '<img class="sb-stk" src="../img/edst/start.webp" alt="Start">'}</button></div>`; };
    if (!L.length && !N.length) return `<div class="el-empty">${E.T.loaded ? 'Tiada footage lagi. Masukkan footage ke 02. SOFT SELL VO, 03. VLOG & RUMAH atau 05. CREATIVE, Mac mini tapis sendiri.' : 'Memuatkan…'}</div>`;
    return `<div class="sb-rows">${L.map(row).join('')}</div>${N.length ? `<p class="el-eye">Projek lama, belum ditapis</p><div class="sb-rows">${N.map(nrow).join('')}</div>` : ''}`; }

  /* ---- skrin satu projek ---- */
  function view() { const r = route(); if (!r) return ''; const d = docOf(r.id);
    const head = `<div class="el-top sb-top"><button class="el-ib" data-act="ftBack" aria-label="Balik ke senarai">${IC.back}</button><b>${esc((d && (d.name || d.key)) || 'Footage')}</b><span class="el-meta">${d && d.files ? d.files.length + ' footage' : ''}</span></div>`;
    if (!d) return `<div class="edlist sbv">${head}<div class="el-empty">${E.T.loaded ? 'Tapisan ni tiada lagi.' : 'Memuatkan…'}</div></div>`;
    if (d.status === 'proses' && !stale(d.updated, 30)) return `<div class="edlist sbv">${head}${loader('Mac mini tapis footage', d.pct || 2, d.step)}<p class="el-note">Tiada token. Kau boleh tutup app, notifikasi masuk bila siap.</p></div>`;
    if (d.status !== 'sedia') return `<div class="edlist sbv">${head}${fail('Tapisan tak siap', d.status === 'proses' ? 'Mac mini senyap lebih 30 minit' : d.msg, 'ftScan', `data-k="${esc(d.key)}"`)}</div>`;
    const sel = selOf(d.id), t = tally(d), sn = d.sens || {}, t0 = U.sens[d.id] || sn.t0 || sn.at;
    const sensRun = (sn.status === 'proses' || U.err['s' + d.id] === 'send') && !stale(t0, 15);
    const sens = sensRun ? loader('Claude semak sensitif', est(t0, 120), 'Tengok satu gambar setiap bahagian') : sn.status === 'error' || (sn.status === 'proses' && stale(t0, 15)) ? fail('Semakan tak siap', sn.msg || 'Claude tak jawab', 'ftSens', '', tk(sensTok(d)[0], 'Claude tengok gambar kecil setiap bahagian', sensTok(d)[1]))
      : `<button class="el-btn" data-act="ftSens">${IC.eye}Semak sensitif ${tk(sensTok(d)[0], 'Claude tengok gambar kecil setiap bahagian', sensTok(d)[1])}</button>${sn.status === 'siap' ? `<span class="el-meta">Semakan terakhir: ${sn.n || 0} daripada ${sn.cells || 0} bahagian ditanda kuning.</span>` : ''}`;
    const file = f => `<div class="ft-f"><div class="h"><b>${esc(f.f)}</b><span>${f.new ? '<i class="ft-new">baru</i>' : ''}${mmss(f.dur || 0)}</span></div>
      <div class="ft-g">${(f.segs || []).map((sg, k) => { const s = stOf(d, sel, f, sg), why = s === 'w' ? whyOf(d, f, sg) : '';
        return `<button class="ft-c ${s}${sg[4] && s === 'g' && sel.gaya === 'potong' ? ' pick' : ''}" data-act="ftTog" data-f="${esc(f.f)}" data-a="${+sg[0]}" style="${cellBg(d, (f.c0 || 0) + k)}" aria-label="${mmss(sg[0])} hingga ${mmss(sg[1])}, ${s === 'x' ? 'dibuang' : s === 'w' ? 'ragu: ' + esc(why) : 'elok'}"><i>${mmss(sg[0])}</i>${why ? `<em>${esc(why)}</em>` : ''}</button>`; }).join('')}</div></div>`;
    return `<div class="edlist sbv ftv">${head}
      <div class="el-seg ft-gaya" role="group" aria-label="Gaya video"><button data-act="ftGaya" data-g="laju" aria-pressed="${sel.gaya === 'laju'}">Laju (speed)</button><button data-act="ftGaya" data-g="potong" aria-pressed="${sel.gaya === 'potong'}">Potong klip</button></div>
      <div class="ft-sum"><span class="ok">${mmss(t.ok)} lulus</span>${t.rag ? `<span class="warn">${t.rag} perlu kau putuskan</span>` : ''}${t.cut ? `<span class="bad">${mmss(t.cut)} dibuang</span>` : ''}${sel.gaya === 'potong' ? `<span>${t.pick} klip pilihan ★</span>` : ''}</div>
      <p class="el-note">Tekan satu bahagian: hijau elok, merah buang. Kuning = Mac mini ragu, kau putuskan. ${sel.gaya === 'laju' ? 'Gaya Laju guna semua yang hijau, dicepatkan ikut panjang ayat VO.' : 'Gaya Potong klip guna bahagian berbintang, 2 hingga 3 saat.'}</p>
      ${(d.files || []).map(file).join('')}
      <div class="ft-acts">${sens}<button class="el-btn" data-act="ftScan" data-k="${esc(d.key)}">${IC.redo}Tapis semula ${tk(0)}</button></div>
      <p class="el-note sb-c" id="ftSave">${stTxt(d.id)}</p>
      ${bar(d, sel, t)}</div>`; }
  /* 2 Dis 2026 (Mira: "mana button approve?"): bar Lulus melekat di bawah skrin. Kuning yang tinggal = tekan dua kali (tanya dulu), sebab kuning mungkin sensitif.
     Lulus = ftsel.ok (masa). Dikira lulus selagi tiada kuning dan tiada footage baru selepas masa tu. */
  function bar(d, sel, t) { const fresh = (d.files || []).some(f => f.new) && !(sel.ok > (d.updated || 0)), done = sel.ok && !t.rag && !fresh, ask = U.ask === d.id && t.rag;
    if (done) return `<div class="ft-bar ok" role="status"><b>Dah lulus ✓</b><span>${mmss(t.ok)} footage hijau sedia untuk edit. Tukar mana-mana petak bila-bila, simpan sendiri.</span></div>`;
    return `<div class="ft-bar${ask ? ' ask' : ''}">${ask ? `<span>${t.rag} petak kuning akan jadi hijau (dipakai dalam video). Betul?</span><div class="r"><button class="el-btn" data-act="ftOkNo">Belum, aku semak dulu</button><button class="el-btn go" data-act="ftOk" data-y="1">Ya, lulus semua ${tk(0)}</button></div>`
      : `<button class="el-btn go" data-act="ftOk">${t.rag ? 'Lulus footage · ' + t.rag + ' kuning belum diputus' : 'Lulus footage'} ${tk(0)}</button>`}</div>`; }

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
  async function save(d, patch, wait) { const p = U.pend[d.id] = Object.assign({}, U.pend[d.id]); if (patch.dec) p.dec = Object.assign({}, p.dec, patch.dec); if (patch.gaya) p.gaya = patch.gaya; if (patch.ok) p.ok = patch.ok;
    clearTimeout(U.saveT[d.id]); U.saveT[d.id] = setTimeout(() => ftJob(d.id), wait === undefined ? 2500 : wait); qAdd(d.id); E.render(true);
    try { const db = await claude.use('db'); const s = selOf(d.id); Object.keys(s.dec).forEach(k => { if (!s.dec[k]) delete s.dec[k]; }); s.at = now(); delete s.id;
      const w = db.doc('ftsel/' + d.id).set(s); delete U.pend[d.id]; if (w && w.catch) w.catch(() => {}); }
    catch (e) { E.toast('Tak dapat simpan. Cuba lagi'); }
    stSet(d.id); }
  const cur = () => { const r = route(); return r ? docOf(r.id) : null; };
  function init(api) { E = api; const A = E.A;
    A.ftBack = () => { location.hash = ''; };
    A.ftTog = el => { const d = cur(); if (!d) return; const f = (d.files || []).find(x => x.f === el.dataset.f); if (!f) return; const sg = (f.segs || []).find(s => +s[0] === +el.dataset.a); if (!sg) return;
      const sel = selOf(d.id), k = key(f, sg), s = stOf(d, sel, f, sg), base = sg[2] === 'w' || (d.flag || {})[k] ? 'w' : 'g';
      /* elok: g <-> x. ragu: w -> x -> g -> w */
      const nx = s === 'x' ? (base === 'w' ? 'g' : '') : s === 'w' ? 'x' : base === 'w' ? '' : 'x'; save(d, { dec: { [k]: nx } }); };
    A.ftOkNo = () => { U.ask = null; E.render(true); };
    A.ftOk = el => { const d = cur(); if (!d) return; const sel = selOf(d.id), dec = {}; let n = 0;
      (d.files || []).forEach(f => (f.segs || []).forEach(sg => { if (stOf(d, sel, f, sg) === 'w') { dec[key(f, sg)] = 'g'; n++; } }));
      if (n && !el.dataset.y) { U.ask = d.id; E.render(true); return; }
      U.ask = null; save(d, { dec, ok: now() }, 0); E.toast('Footage diluluskan'); };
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
