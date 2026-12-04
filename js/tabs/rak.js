/* ---------- RAK FONT (4 Dis 2026, Mira lulus lakaran https://claude.ai/artifact/1jsPfZRTwiTv9tvrYxJdiM, Fasa 1) ----------
   Segmen Font dalam tab Gaya: SATU senarai font untuk Editor (Tajuk, Caption, Highlight) dan Photo Editor (Gambar).
   Senarai = window.RAK_BASE (js/core/rak.js, DIJANA build_editor.py --pwa dari pek font enjin: fonts/index.json + fonts/photo.json).
   Setiap font: {f, w, i, d (suis lalai, huruf t c h g), v (ada fail render), own (font Mira sendiri), z, fb, sys}.
   Suis yang Mira ubah: settings/main.rak {"<font>|<berat>|<0/1 italic>": "thcg"}; app Editor baca doc yang sama (ed-boot -> rakLoad).
   Font Mira sendiri dimuat dari fonts/own.css; font lain dari Google (gsFont). Tambah font baru = Claude daftar dalam fonts/index.json. */
const RK_SW=[['t','Tajuk'],['c','Caption'],['h','Highlight'],['g','Gambar']];
/* font asal Photo Editor dipadan TEPAT dengan satu entri rak (kunci "<font>|<berat>|<italic>"), supaya suis setiap berat berasingan */
const RK_TD={chewy:'Chewy|400|0',fredoka:'Fredoka|700|0',patrick:'Patrick Hand|400|0',gochi:'Gochi Hand|400|0',caveat:'Caveat|500|0',jost:'Jost|500|0',fraunces:'Fraunces|600|1'};   /* Hiasan (thdeco.js TD_FACE) */
const RK_PL={'Instrument Serif':'Instrument Serif|400|0','Fraunces':'Fraunces|600|1','Caveat':'Caveat|700|0','Patrick Hand':'Patrick Hand|400|0','Gochi Hand':'Gochi Hand|400|0','Chewy':'Chewy|400|0','Fredoka':'Fredoka|700|0','Jost':'Jost|500|0','Helvetica Neue':'Helvetica Neue|500|0'};   /* Gaya aku (pelay.js PL_FAM) */
const rkAll=()=>window.RAK_BASE||[];
const rkKey=Q=>Q.f+'|'+Q.w+'|'+(Q.i?1:0);
const rkSw=Q=>{const s=((S.settings&&S.settings.rak)||{})[rkKey(Q)];return typeof s==='string'?s:Q.d||''};
const rkOn=(Q,k)=>rkSw(Q).includes(k);
/* font gambar sahaja tiada fail render (Tajuk / Caption / Highlight tak tersedia); caption tiada italic */
const rkCan=(Q,k)=>k==='g'||(!!Q.v&&!(k==='c'&&Q.i));
const rkSafe=v=>String(v).replace(/["'<>\;&]/g,'');
const rkFb=Q=>Q.fb||(Q.own?'cursive':'sans-serif');
const rkCss=Q=>`font-family:'${rkSafe(Q.f)}',${rkFb(Q)};font-weight:${+Q.w||400};font-style:${Q.i?'italic':'normal'}`;
const rkCv=Q=>`${Q.i?'italic ':''}${+Q.w||400} SZpx '${rkSafe(Q.f)}',${rkFb(Q)}`;
const rkWt=Q=>({300:'Nipis',400:'Biasa',500:'Sederhana',600:'Separa tebal',700:'Tebal',800:'Tebal',900:'Paling tebal'}[Q.w]||Q.w)+(Q.i?' · italic':'');
function rkLoad(Q){if(Q.own||Q.sys)return;if(typeof gsFont==='function')gsFont(Q.f,Q.w,Q.i)}
const rkShow=f=>{const Q=rkAll().find(x=>x.f===f&&x.n);return Q?Q.n:f};   /* nama paparan pendek (MB, MPA...); nama sebenar kekal dalam data */
const rkFind=key=>rkAll().find(Q=>rkKey(Q)===key);
/* nama pilihan TETAP (tak bergantung pada suis): keluarga dengan satu entri = "Nama"; lebih = "Nama 800" / "Nama 400 italic" */
const rkLabel=Q=>rkAll().filter(x=>x.f===Q.f).length>1?Q.f+' '+Q.w+(Q.i?' italic':''):Q.f;

/* ---- Photo Editor: Gaya aku (pelay.js / peai.js) ---- */
const rkGOn=()=>rkAll().filter(Q=>rkOn(Q,'g'));
/* senarai nama untuk <select> Gaya aku: asas (PL_FAM) yang entrinya masih hidup + font rak lain yang suis Gambar hidup + yang sedang dipakai */
function rakPhotoNames(base,cur){const taken=new Set(Object.values(RK_PL));
  const out=base.filter(n=>{const Q=RK_PL[n]&&rkFind(RK_PL[n]);return !Q||rkOn(Q,'g')||n===cur});
  rkGOn().forEach(Q=>{const l=rkLabel(Q);if(!taken.has(rkKey(Q))&&!out.includes(l))out.push(l)});
  if(cur&&!out.includes(cur))out.push(cur);return out}
/* nama pilihan -> entri rak. Nama tepat dulu; "Nama" lama tanpa berat = entri keluarga tu (yang hidup dulu) supaya draf lama kekal */
function rkByName(name){if(!name)return null;const all=rkAll();
  return all.find(Q=>rkLabel(Q)===name)||all.find(Q=>name===Q.f+' '+Q.w+(Q.i?' italic':''))||all.find(Q=>Q.f===name&&rkOn(Q,'g'))||all.find(Q=>Q.f===name)||null}
function rakCv(name){const Q=rkByName(name);return Q?rkCv(Q):''}
/* dipanggil plFonts: muat font Gambar yang hidup DAN yang sedang dipakai (walaupun suisnya dah mati); pulangkan rentetan canvas untuk ditunggu */
function rakPhotoCv(cur){const qs=rkGOn();(cur||[]).forEach(n=>{if(typeof PL_FAM!=='undefined'&&PL_FAM[n])return;const Q=rkByName(n);if(Q&&!qs.includes(Q))qs.push(Q)});
  qs.forEach(rkLoad);return qs.map(rkCv)}

/* ---- Photo Editor: Hiasan (thdeco.js). SEMUA font rak didaftar dalam TD_FACE dengan kunci "r:<kunci rak>" (draf lama kekal jumpa fontnya);
   cip ditapis ikut suis Gambar (rakDecoOn). Font asal Hiasan kekal dengan kunci sendiri dan ikut suis entri padanannya (RK_TD). ---- */
let rkDecoN=-1;
function rakDeco(){if(typeof TD_FACE==='undefined')return;const all=rkAll();if(rkDecoN!==all.length){rkDecoN=all.length;const own=new Set(Object.values(RK_TD));
    all.forEach(Q=>{const k='r:'+rkKey(Q);if(!own.has(rkKey(Q))&&!TD_FACE[k]){TD_FACE[k]=[Q.n||rkLabel(Q),rkCv(Q)];tdFontsP=null}})}
  rkGOn().forEach(rkLoad)}
function rakDecoOn(k,cur){const Q=k.indexOf('r:')===0?rkFind(k.slice(2)):rkFind(RK_TD[k]||'');
  if(k===cur){if(Q)rkLoad(Q);return true}return Q?rkOn(Q,'g'):k.indexOf('r:')!==0}
if(typeof tdFonts==='function'){const rkTdFonts=tdFonts;tdFonts=function(){rakDeco();return rkTdFonts()}}

/* ---- Segmen Font dalam tab Gaya ---- */
function rakView(){const all=rkAll();if(!all.length)return `<div class="empty">Senarai font belum dimuat. Tutup dan buka semula Studio.</div>`;
  all.forEach(rkLoad);
  const row=Q=>`<div class="card glass rk-row"><div class="rk-s" style="${rkCss(Q)}">Jom tengok, best ke?</div>
    <div class="rk-n"><b>${esc(Q.n||Q.f)}</b><span>${rkWt(Q)}</span>${Q.own?'<em>tulisan aku</em>':!Q.v?'<em>gambar sahaja</em>':''}</div>
    <div class="rk-sw">${RK_SW.map(([k,l])=>`<button type="button" data-act="rakTog" data-id="${esc(rkKey(Q))}" data-x="${k}" aria-pressed="${rkOn(Q,k)}"${rkCan(Q,k)?'':' disabled'}>${l}</button>`).join('')}</div></div>`;
  const own=all.filter(Q=>Q.own),rest=all.filter(Q=>!Q.own);
  return `${own.length?`<p class="eyebrow" style="margin:0 0 8px">Font aku · ${own.length}</p>${own.map(row).join('')}`:''}
   <p class="eyebrow" style="margin:16px 0 8px">Font lain · ${rest.length}</p>${rest.map(row).join('')}`}
A.rakTog=el=>{const Q=rkAll().find(x=>rkKey(x)===el.dataset.id),k=el.dataset.x;if(!Q||!rkCan(Q,k))return;
  if(DB&&S.settings===null){toast('Tetapan belum dimuat. Cuba sekejap lagi');return}   /* plSetSettings tulis seluruh doc: jangan timpa gsFold / plGaya dengan doc kosong */
  const cur=rkSw(Q),nx=RK_SW.map(s=>s[0]).filter(c=>c===k?!cur.includes(c):cur.includes(c)).join('');
  const m=Object.assign({},(S.settings&&S.settings.rak)||{});if(nx===(Q.d||''))delete m[rkKey(Q)];else m[rkKey(Q)]=nx;
  plSetSettings({rak:m});if(typeof tdFontsP!=='undefined')tdFontsP=null;if(typeof plFontsP!=='undefined')plFontsP=null;render(true)};
