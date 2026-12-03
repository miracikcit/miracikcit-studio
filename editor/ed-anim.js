/* Footage tak cukup = pilih gaya animasi (3 Dis 2026, Mira lulus lakaran claude.ai/artifact/HNAhGUhWFSkSLfEcUBAMb7: A storyboard, B kad video VO, C loader).
   Data: doc anim/<edpwa id> (ditulis sesi Claude `anim.py ask` + worker: rows, status tanya|proses|limit|siap|error|shoot, pct, step, lukis, gerak, reset, chat),
         animsel/<id> (pilihan Mira: style 0-9, mode {i: anim|shoot}), settings/animgaya (gaya lalai setiap folder {"03": 7}).
   Kerja: job anim_go {id, style, mode, doodle, def} (mac-mini/anim.py) buka sesi Claude yang buat animasi ("ChatGPT lukis, Claude gerak") dan render draf.
   Paparan: listBox() atas senarai Video, route #an/<id> (pilih / loader), sbBox(sbId, k) dalam storyboard satu video, helaian pratonton gaya.
   Gaya: ../css/editor-list.css blok "Animasi (.an-*)". Dipanggil oleh ed-list.js dan ed-sb.js. */
(function () {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const GAYA = ['Doodle pastel', 'Paper cut', 'Cat air', 'Flat vector', 'Clay', '3D kartun', 'Krayon / pensel', 'Anime', 'Pixel art', 'Line art + coral'];
  const IMG = i => 'anim/g' + i + '.jpg';
  const SESI = 200000;   /* anggaran token satu sesi animasi (Opus M, sama kelas dengan EDIT NOW) */
  const IC = { back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>', x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>', ok: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    cam: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3"/><path d="M3 3l18 18"/></svg>', warn: '<svg viewBox="0 0 24 24"><path d="M12 4 2.5 20h19z"/><path d="M12 10v4M12 17h.01"/></svg>',
    chev: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>', play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l10-6.5z"/></svg>', cut: '<svg viewBox="0 0 24 24"><circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M8.2 7.5 20 18M8.2 16.5 20 6"/></svg>' };
  let E = null;
  const U = { sheet: null, def: false, pend: {}, wait: {}, busy: {}, sent: {}, sx: {} };
  const now = () => Date.now();
  const tier = n => !n ? '<span class="an-tok free">0 TOKEN</span>' : n < 10000 ? '<span class="an-tok lo">RENDAH</span>' : n < 100000 ? '<span class="an-tok md">SEDERHANA</span>' : '<span class="an-tok hi">TINGGI</span>';

  /* ---- data ---- */
  const docs = () => (E.T.anim || []).filter(d => d && Array.isArray(d.rows) && d.rows.length && !d.hidden);
  const docOf = id => docs().find(d => d.id === id) || null;
  const sel = d => { const s = (E.T.animsel || []).find(x => x.id === d.id) || {}, p = U.pend[d.id] || {}; return Object.assign({}, s, p, { mode: Object.assign({}, s.mode, p.mode) }); };
  const defStyle = d => { const v = (E.T.animgaya || {})[d.folder]; return Number.isInteger(v) && v >= 0 && v < GAYA.length ? v : 0; };
  const styleOf = d => { const s = sel(d).style; return Number.isInteger(s) && s >= 0 && s < GAYA.length ? s : defStyle(d); };
  const modeOf = (d, r) => sel(d).mode[r.i] === 'shoot' ? 'shoot' : 'anim';
  const stuck = d => d.status === 'proses' && now() - (d.updated || d.t0 || 0) > 45 * 60000;
  /* butang ditekan, Mac mini belum tulis apa-apa (doc lebih lama dari masa hantar): kekal "Menunggu Mac mini", 15 minit kemudian = gagal */
  const queued = d => { const t = U.sent[d.id]; return t && (d.updated || 0) < t ? (now() - t < 15 * 60000 ? 'q' : 'late') : ''; };
  /* status yang dipapar: tanya (pilih), jalan, limit, gagal, siap (30 minit), shoot (7 hari) */
  function st(d) {
    const q = queued(d); if (q) return q === 'q' ? 'jalan' : 'gagal';
    if (stuck(d)) return 'gagal';
    if (d.status === 'proses') return 'jalan';
    if (d.status === 'limit') return 'limit';
    if (d.status === 'error') return 'gagal';
    if (d.status === 'siap') return 'siap';
    if (d.status === 'shoot') return 'shoot';
    return 'tanya';
  }
  /* senarai: siap hilang lepas 30 minit, shoot lepas 7 hari */
  const old = d => (d.status === 'siap' && !queued(d) && now() - (d.doneAt || d.updated || 0) > 30 * 60000) || (d.status === 'shoot' && !queued(d) && now() - (d.updated || 0) > 7 * 864e5);
  const live = () => docs().filter(d => !old(d)).sort((a, b) => (b.updated || 0) - (a.updated || 0));
  const count = () => live().length;
  /* peratus: yang lebih besar antara Mac mini / sesi dan anggaran ikut masa (bar sentiasa bergerak, maks 95 sampai siap) */
  const pctOf = d => { if (queued(d)) return 3; const est = Math.min(95, Math.round(3 + 92 * (now() - (d.t0 || now())) / (12 * 60000))); return Math.max(+d.pct || 0, d.status === 'proses' ? est : 0); };
  const nAnim = d => d.rows.filter(r => modeOf(d, r) === 'anim').length;
  const nBank = d => { const s = styleOf(d); return d.rows.filter(r => modeOf(d, r) === 'anim' && (r.bank || []).includes(s)).length; };

  /* ---- simpan pilihan Mira (terus ke animsel, phone lain nampak) ---- */
  async function save(d, patch) {
    const p = U.pend[d.id] = Object.assign({}, U.pend[d.id]);
    Object.keys(patch).forEach(k => { p[k] = k === 'mode' ? Object.assign({}, p.mode, patch.mode) : patch[k]; }); E.render(true);
    try { const db = await claude.use('db'); const s = sel(d); delete s.id; s.at = now(); const w = db.doc('animsel/' + d.id).set(s); delete U.pend[d.id]; await w; return true; }
    catch (e) { E.toast('Disimpan dalam phone ni sahaja'); return false; }
  }
  async function saveDef(d, i) {
    if (!/^\d{2}$/.test(String(d.folder || ''))) return;
    E.T.animgaya = Object.assign({}, E.T.animgaya, { [d.folder]: i }); E.render(true);
    try { const db = await claude.use('db'); const g = Object.assign({}, E.T.animgaya); delete g.id; await db.doc('settings/animgaya').set(g); } catch (e) { E.toast('Lalai folder tak disimpan'); }
  }
  async function go(d, extra) {
    if (U.busy[d.id]) return; U.busy[d.id] = 1; E.render(true);
    const mode = {}; d.rows.forEach(r => { mode[r.i] = modeOf(d, r); });
    try { await studioCall('job_add', { type: 'anim_go', input: Object.assign({ id: d.id, style: styleOf(d), mode, doodle: false }, extra || {}) });
      const anyAnim = Object.values(mode).some(m => m === 'anim');
      U.sent[d.id] = now();
      const dood = !!(extra && extra.doodle), n = nAnim(d);
      if (anyAnim) Object.assign(d, { status: 'proses', pct: 3, step: 'Menunggu Mac mini', t0: now(), msg: '', chat: '', doodle: dood, style: styleOf(d), lukis: [0, dood ? 0 : n - nBank(d)], gerak: [0, n] });
      else Object.assign(d, { status: 'shoot' });
      delete U.wait[d.id]; return true; }
    catch (e) { E.toast('Tak dapat hantar ke Mac mini. Cuba lagi'); return false; }
    finally { delete U.busy[d.id]; E.render(true); }
  }

  /* ---- kepingan ---- */
  const strip = (d, small) => { const s = styleOf(d), df = defStyle(d);
    return `<div class="an-strip${small ? ' sm' : ''}" data-sx="${esc(d.id)}${small ? ':s' : ''}" role="group" aria-label="Gaya animasi">${GAYA.map((g, i) => `<button class="an-g${i === s ? ' on' : ''}" data-act="anOpen" data-id="${esc(d.id)}" data-i="${i}" aria-label="${i}. ${esc(g)}${i === s ? ' (dipilih)' : ''}"><img src="${IMG(i)}" alt="" loading="lazy">${small ? '' : `<span class="n">${i}</span>${i === df ? `<span class="df">LALAI ${esc(d.folder || '')}</span>` : ''}`}</button>`).join('')}</div>`; };
  const rowsHtml = d => d.rows.map(r => { const m = modeOf(d, r), bank = (r.bank || []).includes(styleOf(d));
    return `<div class="an-row"><div class="tx"><b>“${esc(r.text)}”</b><span><i>${esc(r.t || '')}</i> · ${esc(r.what || '')}${bank ? '<em>Bank</em>' : ''}</span></div>
      <div class="an-seg"><button data-act="anMode" data-id="${esc(d.id)}" data-i="${esc(r.i)}" data-m="anim" aria-pressed="${m === 'anim'}">Animasi</button><button data-act="anMode" data-id="${esc(d.id)}" data-i="${esc(r.i)}" data-m="shoot" aria-pressed="${m === 'shoot'}">Shoot</button></div></div>`; }).join('');
  /* A: kad pilih (dipakai dalam #an/<id> dan storyboard) */
  function chooser(d) { const n = nAnim(d), b = nBank(d);
    return `<section class="an-box"><div class="an-hd"><span class="ic">${IC.cam}</span><div><b>Footage tak cukup</b><span>${n} ayat animasi · ${d.rows.length - n} ayat shoot tambah</span></div></div>
      ${rowsHtml(d)}<div class="an-gh"><b>Gaya</b><span>${styleOf(d)}. ${esc(GAYA[styleOf(d)])}</span></div>${strip(d)}</section>
      <div class="an-cta-w"><button class="an-cta" data-act="anGo" data-id="${esc(d.id)}"${U.busy[d.id] ? ' disabled' : ''}>${U.busy[d.id] ? 'Menghantar…' : n ? 'Buat draf' : 'Simpan: shoot tambah'} ${n ? tier(SESI) : tier(0)}</button>
      ${n ? `<span class="an-sub">ChatGPT lukis ${n - b} babak · ${b} dari bank</span>` : ''}</div>`; }
  /* C: loader / limit / gagal / siap */
  function progress(d) { const s = st(d), p = s === 'siap' ? 100 : pctOf(d), lk = d.lukis || [0, 0], gr = d.gerak || [0, 0], dood = d.doodle;
    const stepRow = (state, name, frac) => `<div class="an-step ${state === 'run' && (s === 'limit' || s === 'gagal') ? 'stop' : state}"><span class="dot">${state === 'ok' ? IC.ok : ''}</span><b>${esc(name)}</b>${frac ? `<i>${frac[0]}/${frac[1]}</i>` : ''}</div>`;
    const q = queued(d), lukisOk = !q && (dood || !lk[1] || lk[0] >= lk[1]), gerakOk = !q && gr[1] && gr[0] >= gr[1];
    const steps = (dood ? stepRow(gerakOk || s === 'siap' ? 'ok' : 'run', 'Claude letak doodle', gr[1] ? gr : null)
      : stepRow(lukisOk || s === 'siap' ? 'ok' : 'run', 'ChatGPT lukis', lk[1] ? lk : null) + stepRow(s === 'siap' || gerakOk ? 'ok' : lukisOk ? 'run' : '', 'Claude gerak', gr[1] ? gr : null))
      + stepRow(s === 'siap' ? 'ok' : gerakOk ? 'run' : '', 'Render draf');
    const warn = s === 'limit' && !U.wait[d.id] ? `<div class="an-warn" role="alert">${IC.warn}<span>Limit ChatGPT habis${d.reset ? ' · reset ' + esc(d.reset) : ''}</span></div>
        <div class="an-two"><button class="el-btn" data-act="anWait" data-id="${esc(d.id)}">Tunggu</button><button class="an-cta" data-act="anDoodle" data-id="${esc(d.id)}">Guna doodle ${tier(SESI)}</button></div>`
      : s === 'limit' ? `<div class="an-warn soft">${IC.warn}<span>Tunggu limit ChatGPT reset${d.reset ? ' (' + esc(d.reset) + ')' : ''}</span></div><button class="an-cta" data-act="anRetry" data-id="${esc(d.id)}">Cuba lagi ${tier(SESI)}</button>`
      : s === 'gagal' ? `<div class="an-warn" role="alert">${IC.warn}<span>${esc(queued(d) === 'late' ? 'Mac mini tak ambil kerja lebih 15 minit' : stuck(d) ? 'Tiada berita dari Mac mini lebih 45 minit' : d.msg || 'Animasi tak jadi')}</span></div><button class="an-cta" data-act="anRetry" data-id="${esc(d.id)}">Cuba lagi ${tier(SESI)}</button>`
      : s === 'siap' ? `<a class="an-cta ok" href="./?v=${encodeURIComponent(d.vid || d.id)}">${IC.cut}Buka editor</a>` : '';
    return `<div class="an-prog"><div class="an-big"><img src="${IMG(Number.isInteger(d.style) ? d.style : styleOf(d))}" alt="${esc(GAYA[Number.isInteger(d.style) ? d.style : styleOf(d)])}"><b>${s === 'siap' ? '✓' : p + '%'}</b></div>
      <div class="el-bar an-bar"><i style="width:${Math.max(3, p)}%"></i></div>${s === 'jalan' && (queued(d) || d.step) ? `<span class="an-sub">${esc(queued(d) ? 'Menunggu Mac mini' : d.step)}</span>` : ''}
      <div class="an-steps">${steps}</div>${warn}${d.chat && s === 'jalan' ? `<a class="el-btn" href="${esc(d.chat)}" target="_blank" rel="noopener">Chat Claude</a>` : ''}</div>`; }

  /* B: kad atas senarai Video */
  function card(d) { const s = st(d), id = esc(d.id);
    const meta = [d.folder ? esc(d.folder) : '', d.dur ? Math.round(d.dur) + ' s' : ''].filter(Boolean).join(' · ');
    const line = s === 'tanya' ? `<span class="an-l warn">${IC.warn}${d.rows.length} ayat tiada footage</span>`
      : s === 'jalan' ? `<span class="an-l"><i class="sb-spin"></i>Animasi ${pctOf(d)}%</span><div class="el-bar"><i style="width:${Math.max(3, pctOf(d))}%"></i></div>`
      : s === 'limit' ? `<span class="an-l bad">${IC.warn}Limit ChatGPT habis</span>` : s === 'gagal' ? `<span class="an-l bad">${IC.warn}Animasi tak jadi</span>`
      : s === 'siap' ? `<span class="an-l ok">${IC.ok}Draf animasi siap</span>` : `<span class="an-l">Shoot tambah · ${d.rows.length} ayat</span>`;
    return `<article class="an-card${s === 'tanya' ? ' ask' : ''}"><a class="an-top" href="#an/${id}"><img src="${IMG(s !== 'tanya' && Number.isInteger(d.style) ? d.style : styleOf(d))}" alt=""><span class="inf"><b>${esc(d.title || d.id)}</b><small>${meta}</small>${line}</span>${IC.chev}</a>
      ${s === 'tanya' ? `${strip(d, 1)}<div class="an-two"><button class="el-btn" data-act="anShoot" data-id="${id}">Shoot tambah</button><button class="an-cta" data-act="anGo" data-id="${id}"${U.busy[d.id] ? ' disabled' : ''}>Buat animasi ${tier(SESI)}</button></div>` : ''}</article>`; }
  function listBox() { const L = live(); if (!L.length) return ''; return `<p class="el-eye">Footage tak cukup</p><div class="an-list">${L.map(card).join('')}</div>`; }

  /* helaian pratonton gaya (✕ kiri, ✓ kanan) */
  function sheet() { const o = U.sheet; if (!o) return ''; const d = docOf(o.id); if (!d) { U.sheet = null; return ''; }
    return `<div class="el-dim" data-act="anClose"></div><div class="el-sheet an-sh" role="dialog" aria-modal="true" aria-label="Gaya ${o.i}. ${esc(GAYA[o.i])}">
      <button class="an-cx" data-act="anClose" aria-label="Tutup">${IC.x}</button><button class="an-ck" data-act="anPick" aria-label="Pilih gaya ni">${IC.ok}</button>
      <b class="an-st">${o.i}. ${esc(GAYA[o.i])}</b><div class="an-pv"><img src="${IMG(o.i)}" alt="${esc(GAYA[o.i])}"></div>
      ${/^\d{2}$/.test(String(d.folder || '')) ? `<label class="an-def"><input type="checkbox" id="anDef"${U.def ? ' checked' : ''}> Jadikan lalai folder ${esc(d.folder)}</label>` : ''}</div>`; }

  /* #an/<id> */
  const route = () => { const m = location.hash.match(/^#an\/([A-Za-z0-9_-]+)$/); return m ? { id: m[1] } : null; };
  function view() { const r = route(); if (!r) return ''; const d = docOf(r.id);
    const head = `<div class="el-top sb-top"><button class="el-ib" data-act="anBack" aria-label="Balik ke senarai">${IC.back}</button><b>${esc(d ? d.title || d.id : 'Animasi')}</b>${d && d.folder ? `<span class="el-meta">${esc(d.folder)}${d.dur ? ' · ' + Math.round(d.dur) + ' s' : ''}</span>` : ''}</div>`;
    if (!d) return `<div class="edlist sbv">${head}<div class="el-empty">${E.T.loaded ? 'Kad animasi ni tiada lagi.' : 'Memuatkan…'}</div></div>`;
    const s = st(d);
    return `<div class="edlist sbv an-v">${head}${s === 'tanya' || s === 'shoot' ? chooser(d) : progress(d)}${sheet()}</div>`; }
  /* dalam storyboard satu video (ed-sb.js vidView) */
  function sbBox(sbId, k) { const d = docs().find(x => x.sb === sbId && String(x.k) === String(k)); if (!d) return ''; const s = st(d);
    return `<div class="an-sbw">${s === 'tanya' || s === 'shoot' ? chooser(d) : progress(d)}</div>${sheet()}`; }

  /* lepas lukis: jalur gaya ditatal supaya gaya dipilih nampak di tengah */
  /* Mira dah tatal sendiri = kekal di situ bila skrin dilukis semula; pilih gaya baru = ke tengah semula */
  function after(root) { (root || document).querySelectorAll('.an-strip').forEach(s => { const k = s.dataset.sx; if (k in U.sx) { s.scrollLeft = U.sx[k]; return; }
    const on = s.querySelector('.an-g.on'); if (on && s.scrollWidth > s.clientWidth) s.scrollLeft = Math.max(0, on.offsetLeft - (s.clientWidth - on.offsetWidth) / 2); }); }
  function init(api) { E = api; const A = E.A;
    const dOf = el => docOf(el.dataset.id);
    A.anBack = () => { U.sheet = null; location.hash = ''; };
    A.anOpen = el => { const d = dOf(el); if (!d) return; const i = +el.dataset.i; U.sheet = { id: d.id, i }; U.def = i === defStyle(d); E.render(true); };
    A.anClose = () => { U.sheet = null; E.render(true); };
    A.anPick = async () => { const o = U.sheet, d = o && docOf(o.id); if (!d) return; const cb = document.getElementById('anDef'), def = !!(cb && cb.checked);
      U.sheet = null; delete U.sx[d.id]; delete U.sx[d.id + ':s']; await Promise.all([save(d, { style: o.i }), def && o.i !== defStyle(d) ? saveDef(d, o.i) : null]); E.toast('Gaya ' + o.i + '. ' + GAYA[o.i] + (def ? ' · lalai folder ' + d.folder : '')); };
    A.anMode = el => { const d = dOf(el); if (!d) return; save(d, { mode: { [el.dataset.i]: el.dataset.m === 'shoot' ? 'shoot' : 'anim' } }); };
    A.anGo = async el => { const d = dOf(el); if (!d) return; if (await go(d)) { E.toast(nAnim(d) ? 'Mac mini buka sesi Claude untuk animasi' : 'Ditanda: shoot tambah'); if (nAnim(d) && !route()) location.hash = '#an/' + d.id; } };
    A.anShoot = async el => { const d = dOf(el); if (!d) return; const m = {}; d.rows.forEach(r => { m[r.i] = 'shoot'; }); await save(d, { mode: m }); if (await go(d)) E.toast('Ditanda: shoot tambah ' + d.rows.length + ' ayat'); };
    A.anDoodle = async el => { const d = dOf(el); if (d && await go(d, { doodle: true, force: true })) E.toast('Claude guna doodle paper cut'); };
    A.anWait = el => { const d = dOf(el); if (!d) return; U.wait[d.id] = now(); E.render(true); E.toast('Okay, tekan Cuba lagi bila limit reset'); };
    A.anRetry = async el => { const d = dOf(el); if (d && await go(d, { force: true, doodle: !!d.doodle })) E.toast('Cuba lagi: sesi Claude dibuka'); };
    document.addEventListener('scroll', e => { const t = e.target; if (t && t.classList && t.classList.contains('an-strip') && t.dataset.sx) U.sx[t.dataset.sx] = t.scrollLeft; }, true);
    document.addEventListener('change', e => { if (e.target && e.target.id === 'anDef') U.def = e.target.checked; });
    window.addEventListener('hashchange', () => { U.sheet = null; });
    setInterval(() => { if (document.visibilityState === 'visible' && !U.sheet && live().some(d => d.status === 'proses' || queued(d))) E.render(); }, 5000);
  }
  window.EdAnim = { init, view, route, listBox, sbBox, sheet, count, after, GAYA };
})();
