/* ---------- SET GAYA (30 Nov 2026, Mira lulus lakaran https://claude.ai/artifact/GdtqFUJEcUphxQDQauMm7i) ----------
   Segmen pertama tab Gaya (dulu Rujukan). Satu set = fon + warna tajuk (3 baris), fon caption, kata kunci dan fon effect.
   - 8 set bina dalam (enjin Editor, GSETS dalam src/editor.js): dipapar sahaja di sini.
   - Set sendiri = koleksi `gsets`: dari screenshot (job gset_make, mac-mini/gset.py: Claude baca gambar SEKALI, warna dari piksel)
     atau dari butang "Simpan set" dalam app Editor. status queued | run | semak | aktif | error. Editor hanya guna yang `aktif`.
   - Skrin Semak: rujukan dan hasil sebelah-menyebelah, 3 calon fon setiap baris, warna dari gambar. Tiada set masuk editor
     selagi Mira tak tekan Simpan set.
   - Set lalai ikut folder: settings/main.gsFold {'01': 'krim' | 'u-<id>', ...}. */
const GS_BUILT=[
 ['halus','Halus + Tebal',[['Poppins',300,0,'#fff',.47],['Poppins',800,0,'#fff',.68],['Poppins',300,0,'#fff',.43]]],
 ['krim','Tangan + Krim',[['Patrick Hand SC',400,0,'#fff',.32],['Fredoka',700,0,'#fff',.75],['Caveat',700,0,'#fff',.31]]],
 ['pastel','Italic + Pastel',[['Instrument Serif',400,1,'#fff',.5],['Poppins',800,0,'#f6a8d8',.65],['Poppins',800,0,'#f7e27c',.58]]],
 ['tinggi','Huruf Tinggi',[['Anton',400,0,'#d9a72f',.75,'upper'],['Libre Caslon Text',400,0,'#fff6e4',.33],['Anton',400,0,'#fff',.75,'upper']]],
 ['butter','Butter + Italic',[['Poppins',800,0,'#fbf3a6',.8],['Instrument Serif',400,1,'#fbf3a6',.8],['Poppins',500,0,'#fff',.26]]],
 ['campur','Pastel Campur',[['Fredoka',700,0,'#a9c6ff',.8],['Fredoka',700,0,'#f7e27c',.8],['Fredoka',700,0,'#f6a8d8',.8]]],
 ['sign','Sans + Tandatangan',[['Poppins',800,0,'#fff',.7],['Mrs Saint Delafield',400,0,'#fff',1.05],['Libre Caslon Text',400,0,'#fff',.42]]],
 ['lilac','Lilac 3D',[['Poppins',800,0,'#e3b5f2',.68],['Poppins',800,0,'#e3b5f2',.68],['Poppins',800,0,'#fff',.8,'upper']]]];
const GS_TXT=['perah mop','tak payah','baldi pun'];
const GS_FOLD=[['01','Hard Sell'],['02','Soft Sell VO'],['03','Vlog & Rumah'],['04','Masak']];
const GS_ST={queued:'Menunggu Mac mini',run:'Sedang dibaca',semak:'Perlu semak',error:'Gagal'};
const gsLoaded=new Set();
function gsFont(f,w,i){if(!f)return;const k=f+'|'+w+'|'+(i?1:0);if(gsLoaded.has(k))return;gsLoaded.add(k);
  const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family='+encodeURIComponent(f).replace(/%20/g,'+')+':ital,wght@'+(i?1:0)+','+(w||400)+'&display=swap';document.head.appendChild(l)}
const gsSafe=f=>String(f||'Poppins').replace(/[^A-Za-z0-9 ]/g,'');
/* satu baris pratonton: [fon, tebal, italic, warna, saiz (em, 1 = 20% lebar kad), huruf] */
function gsPrev(lines,txt){return `<div class="gsprev"><div>${lines.map((L,k)=>{if(!L)return '';gsFont(L[0],L[1],L[2]);
  return `<span style="font-family:'${gsSafe(L[0])}',sans-serif;font-weight:${+L[1]||400};font-style:${L[2]?'italic':'normal'};color:${/^#[0-9a-f]{3,8}$/i.test(L[3])?L[3]:'#fff'};font-size:${(+L[4]||.5).toFixed(2)}em;text-transform:${{upper:'uppercase',lower:'lowercase',title:'capitalize'}[L[5]]||'none'}">${esc((txt&&txt[k])||GS_TXT[k])}</span>`}).join('')}</div></div>`}
/* baris set sendiri: saiz ikut templat Hx enjin (a, c = 8.6cqw, b = 20cqw) x peratus set */
const gsOrd=d=>Array.isArray(d.ord)&&d.ord.length===3&&['a','b','c'].every(k=>d.ord.includes(k))?d.ord:['a','b','c'];
const gsDocLines=d=>gsOrd(d).map(r=>{const L=d[r];if(!L||!L.f)return null;return [L.f,L.w,L.i,L.c,(r==='b'?1:.43)*(+L.size||100)/100,L.u]});
const gsUser=()=>S.gsets.filter(g=>g.status==='aktif'&&g.b&&g.b.f).sort((a,b)=>(b.updated||0)-(a.updated||0));
const gsName=id=>{if(!id)return 'Belum pilih';const b=GS_BUILT.find(x=>x[0]===id);if(b)return b[1];const u=S.gsets.find(g=>'u-'+g.id===id);return u?(u.name||'Set saya'):'Belum pilih'};
function gsCard(prev,name,attr,tag){return `<button type="button" class="gscard" ${attr||'disabled'}>${prev}<b>${esc(name)}</b>${tag||''}</button>`}
function gsView(){const users=gsUser(),pend=S.gsets.filter(g=>g.status!=='aktif').sort((a,b)=>(b.created||0)-(a.created||0));
  const imgs=S.inspo.filter(i=>i.asset).sort((a,b)=>(b.created||0)-(a.created||0)),made=new Set(S.gsets.map(g=>g.src).filter(Boolean)),pick=ui.gsPick&&imgs.find(i=>i.id===ui.gsPick),fold=(S.settings&&S.settings.gsFold)||{};
  return `${pend.length?`<p class="eyebrow" style="margin:0 0 8px">Dari screenshot · ${pend.length}</p>${pend.map(g=>{const busy=g.status==='queued'||g.status==='run';
     return `<div class="card glass gspend">${g.asset?`<img src="${blobUrl(esc(g.asset))}" alt="">`:''}<div><b>${esc(g.name||'Set baru')}</b>
       <span class="meta">${busy?`<i class="spin"></i>${esc(g.msg||GS_ST[g.status])} · ${+g.pct||0}%`:g.status==='error'?'Gagal: '+esc(g.err||'tak diketahui'):GS_ST[g.status]||''}</span></div>
       ${g.status==='semak'?`<button class="btn sm solid tab" data-act="gsOpen" data-id="${esc(g.id)}">Semak</button>`:g.status==='error'?`<button class="btn sm" data-act="gsRetry" data-id="${esc(g.id)}">Cuba lagi</button><button class="btn sm icon" data-act="gsDrop" data-id="${esc(g.id)}" aria-label="Buang">${IC.trash}</button>`:''}</div>`}).join('')}`:''}
   <p class="eyebrow" style="margin:16px 0 8px">Set aku · ${GS_BUILT.length+users.length}</p>
   <div class="gsgrid">${users.map(g=>gsCard(gsPrev(gsDocLines(g),gsOrd(g).map(r=>g.txt&&g.txt[r])),g.name||'Set saya',`data-act="gsOpen" data-id="${esc(g.id)}"`,'<em>sendiri</em>')).join('')}${GS_BUILT.map(b=>gsCard(gsPrev(b[2]),b[1])).join('')}</div>
   <p class="eyebrow" style="margin:16px 0 8px">Set lalai ikut folder</p>
   <div class="gsfold">${GS_FOLD.map(f=>`<button type="button" class="btn sm" data-act="gsFold" data-x="${f[0]}"><b>${f[0]}</b> ${esc(f[1])}: ${esc(gsName(fold[f[0]]))}</button>`).join('')}</div>
   <div class="btns" style="margin-top:16px"><button type="button" class="btn sm" data-act="inSeg" data-x="dump">${IC.plus}Set baru dari screenshot</button></div>`}
/* 4 Dis 2026 (Fasa 2): grid rujukan + Jadikan Set pindah ke segmen Rujukan: tekan gambar > Jadikan Set (tetingkap inOpen, inspiration.js) */
function gsRefAct(i){if(!i||!i.asset)return '';const g=S.gsets.find(x=>x.src===i.id);
  return g?`<div class="card glass gsact" style="margin:0 0 12px"><span>✓ Dah jadi set${g.name?': '+esc(g.name):''}</span><button class="btn sm" data-act="gsSeeSet">Lihat di Set</button></div>`
   :`<div class="card glass gsact" style="margin:0 0 12px"><span>Jadikan Set gaya teks dari gambar ni</span>${tok(TOK.gset,'Claude baca satu gambar sekali')}<button class="btn solid tab" data-act="gsFromRef" data-id="${esc(i.id)}"${ui.gsBusy?' disabled':''}>Jadikan Set</button></div>`}
A.gsFromRef=el=>{ui.gsPick=el.dataset.id;closeModal();ui.inSeg='set';A.gsMake()};
A.gsSeeSet=()=>{closeModal();ui.inSeg='set';render(true)};
A.gsPick=el=>{ui.gsPick=ui.gsPick===el.dataset.id?null:el.dataset.id;render(true)};
async function gsSend(g,note){await studioCall('job_add',{type:'gset_make',input:{id:g.id,asset:g.asset,note:note||''}})}
A.gsMake=async()=>{const i=S.inspo.find(x=>x.id===ui.gsPick);if(!i||!i.asset)return;ui.gsBusy=true;render(true);let g=null;
  try{g=save('gsets',{name:i.title||'Set baru',src:i.id,asset:i.asset,status:'queued',pct:0},true);await gsSend(g);ui.gsPick=null;toast('Dihantar. Mac mini sedang baca gambar')}
  catch(e){if(g)save('gsets',Object.assign({},g,{status:'error',err:'tak sampai ke Mac mini'}));toast('Tak dapat hantar ke Mac mini. Tekan Cuba lagi dalam Set')}   /* 4 Dis: dulu kekal 'queued' tanpa butang Cuba lagi */finally{ui.gsBusy=false;render(true)}};
A.gsRetry=async el=>{const g=get('gsets',el.dataset.id);if(!g)return;try{save('gsets',Object.assign({},g,{status:'queued',pct:0,err:''}));await gsSend(g);toast('Dihantar semula ke Mac mini')}catch(e){toast('Tak dapat hantar ke Mac mini')}};
A.gsDrop=el=>{const id=el.dataset.id;confirmBox('Buang set ni?',()=>{closeModal();del('gsets',id);toast('Set dibuang')})};
/* ---- skrin Semak (juga untuk ubah set sendiri yang dah aktif) ---- */
function gsSemak(d){const tx=d.txt||{},rows=['a','b','c'].filter(r=>d[r]&&d[r].f),sw=[...new Set((d.pal||[]).concat(['#ffffff','#1d1b1a']))].filter(c=>/^#[0-9a-f]{3,8}$/i.test(c)).slice(0,12);
  const cand=(list,cur,act,r,sample)=>`<div class="gscand">${list.map((c,k)=>{gsFont(c.f,c.w,c.i);return `<button type="button" class="${cur&&c.f===cur.f&&(+c.w||400)===(+cur.w||400)?'on':''}" data-act="${act}"${r?` data-r="${r}"`:''} data-k="${k}"><span style="font-family:'${gsSafe(c.f)}',sans-serif;font-weight:${+c.w||400};font-style:${c.i?'italic':'normal'}">${esc(sample)}</span><small>${esc(c.f)}</small></button>`}).join('')}</div>`;
  return `<h2>${d.status==='aktif'?'Ubah set':'Semak set'}</h2>
   <div class="gscmp"><figure>${d.asset?`<img src="${blobUrl(esc(d.asset))}" alt="Gambar rujukan">`:'<div class="gsprev"><div></div></div>'}<figcaption>Rujukan</figcaption></figure><figure>${gsPrev(gsDocLines(d),gsOrd(d).map(r=>tx[r]))}<figcaption>Hasil</figcaption></figure></div>
   <p class="eyebrow" style="margin:4px 0 6px">Susunan hasil · tekan ↑ ↓ ikut rujukan</p><div class="gsfold" style="margin-bottom:10px">${gsOrd(d).filter(r=>d[r]&&d[r].f).map((r,k,arr)=>`<span class="btn sm" style="gap:6px"><b>${esc(tx[r]||GS_TXT[{a:0,b:1,c:2}[r]])}</b><button type="button" class="btn sm icon" data-act="gsMv" data-r="${r}" data-d="-1" aria-label="Naik"${k?'':' disabled'}>↑</button><button type="button" class="btn sm icon" data-act="gsMv" data-r="${r}" data-d="1" aria-label="Turun"${k<arr.length-1?'':' disabled'}>↓</button></span>`).join('')}</div>
   ${d.note?`<p class="meta" style="margin:0 0 10px">Tak dapat ditiru: ${esc(d.note)}</p>`:''}
   <label class="f"><span>Nama set</span><input class="inp" id="gsName" value="${esc(d.name||'')}" maxlength="40"></label>
   ${rows.map(r=>`<p class="eyebrow" style="margin:12px 0 6px">${{a:'Baris atas',b:'Baris besar',c:'Baris bawah'}[r]}${r!=='b'?` · saiz ${+d[r].size||100}% <button type="button" class="btn sm icon" data-act="gsSize" data-r="${r}" data-d="-10" aria-label="Kecilkan">−</button><button type="button" class="btn sm icon" data-act="gsSize" data-r="${r}" data-d="10" aria-label="Besarkan">+</button>`:''}</p>
     ${cand((d.cand&&d.cand[r]&&d.cand[r].length?d.cand[r]:[d[r]]),d[r],'gsCand',r,tx[r]||GS_TXT[{a:0,b:1,c:2}[r]])}
     <div class="gssw">${sw.map(c=>`<button type="button" class="${String(d[r].c).toLowerCase()===c.toLowerCase()?'on':''}" data-act="gsCol" data-r="${r}" data-c="${c}" style="background:${c}" aria-label="Warna ${c}"></button>`).join('')}</div>`).join('')}
   <p class="eyebrow" style="margin:12px 0 6px">Fon caption</p>${cand((d.capc&&d.capc.length?d.capc:[d.cap||d.b]),d.cap||d.b,'gsCap','','pernah pakai')}
   ${d.src?`<label class="f" style="margin-top:12px"><span>Nota kalau nak cuba lagi</span><input class="inp" id="gsNote" placeholder="cth. fon baris besar patut lebih bulat"></label>`:''}
   <div class="btns" style="justify-content:space-between;align-items:center;margin-top:12px"><button class="btn bad" data-act="gsDrop" data-id="${esc(d.id)}">Buang</button>
     <span class="btns">${d.src?`<button class="btn" data-act="gsRedo">Cuba lagi</button>${tok(TOK.gset)}`:''}<button class="btn solid tab" data-act="gsOk">Simpan set</button></span></div>`}
const gsKeep=()=>{const d=ui.gsEd;if(!d)return;const n=$('#gsName');if(n)d.name=n.value;const t=$('#gsNote');if(t)ui.gsNote=t.value};
const gsDraw=()=>{const m=$('#modal'),y=m.scrollTop;modal(gsSemak(ui.gsEd));m.scrollTop=y;const t=$('#gsNote');if(t&&ui.gsNote)t.value=ui.gsNote};
A.gsOpen=el=>{const g=get('gsets',el.dataset.id);if(!g)return;ui.gsEd=JSON.parse(JSON.stringify(g));ui.gsNote='';modal(gsSemak(ui.gsEd))};
A.gsCand=el=>{gsKeep();const d=ui.gsEd,r=el.dataset.r,c=((d.cand||{})[r]||[])[+el.dataset.k];if(!c)return;d[r]=Object.assign({},d[r],{f:c.f,w:c.w,i:c.i?1:0});gsDraw()};
A.gsCol=el=>{gsKeep();const d=ui.gsEd,r=el.dataset.r;d[r]=Object.assign({},d[r],{c:el.dataset.c});gsDraw()};
A.gsSize=el=>{gsKeep();const d=ui.gsEd,r=el.dataset.r;d[r]=Object.assign({},d[r],{size:Math.max(40,Math.min(220,(+d[r].size||100)+(+el.dataset.d)))});gsDraw()};
A.gsMv=el=>{gsKeep();const d=ui.gsEd,o=gsOrd(d).slice(),vis=o.filter(r=>d[r]&&d[r].f),i=vis.indexOf(el.dataset.r),j=i+(+el.dataset.d);if(i<0||j<0||j>=vis.length)return;const a=o.indexOf(vis[i]),b=o.indexOf(vis[j]);[o[a],o[b]]=[o[b],o[a]];d.ord=o;gsDraw()};
A.gsCap=el=>{gsKeep();const d=ui.gsEd,c=(d.capc||[])[+el.dataset.k];if(!c)return;d.cap={f:c.f,w:c.w,z:(d.cap&&d.cap.z)||1};gsDraw()};
A.gsOk=()=>{gsKeep();const d=ui.gsEd;if(!d||!d.b)return;const small=d.a||d.c;
  d.name=(d.name||'').trim()||'Set saya';d.status='aktif';d.pct=100;d.key={f:d.b.f,w:d.b.w,i:d.b.i?1:0};d.col={t:small?small.c:'#ffffff',k:d.b.c};
  if(!d.cap)d.cap={f:(small||d.b).f,w:(small||d.b).w,z:1};if(!d.capStyle)d.capStyle='bigkey';if(!d.fxf)d.fxf=d.b.f;
  save('gsets',d);ui.gsEd=null;closeModal();toast('"'+d.name+'" disimpan. Buka app Editor untuk guna')};
A.gsRedo=async()=>{gsKeep();const d=ui.gsEd;if(!d||!d.asset)return;const note=(ui.gsNote||'').trim();
  try{const g=save('gsets',Object.assign({},get('gsets',d.id)||d,{status:'queued',pct:0,err:''}));await gsSend(g,note);ui.gsEd=null;closeModal();toast('Dihantar semula. Mac mini baca sekali lagi')}catch(e){toast('Tak dapat hantar ke Mac mini')}};
/* ---- set lalai ikut folder ---- */
A.gsFold=el=>{const f=el.dataset.x,cur=((S.settings&&S.settings.gsFold)||{})[f]||'';const opt=(id,n)=>`<button type="button" class="btn${cur===id?' solid tab':''}" data-act="gsFoldSet" data-x="${f}" data-id="${esc(id)}">${esc(n)}</button>`;
  modal(`<h2>Set lalai folder ${esc(f)}</h2><p class="meta" style="margin:0 0 10px">Draf baru dalam folder ni mula dengan set ni.</p><div class="gsfold">${opt('','Tiada')}${gsUser().map(g=>opt('u-'+g.id,g.name||'Set saya')).join('')}${GS_BUILT.map(b=>opt(b[0],b[1])).join('')}</div>
   <div class="btns" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-act="closeModal">Tutup</button></div>`)};
A.gsFoldSet=el=>{const m=Object.assign({},(S.settings&&S.settings.gsFold)||{});if(el.dataset.id)m[el.dataset.x]=el.dataset.id;else delete m[el.dataset.x];
  S.settings=Object.assign({},S.settings||{},{gsFold:m});saveDoc('settings/main',S.settings);closeModal();render(true);toast('Set lalai folder '+el.dataset.x+' disimpan')};
/* ---- Photo Editor: Gaya aku ikut Set Gaya (peai.js plGayaHtml). s = tajuk (baris besar), h = baris kecil / tangan, n = caption ---- */
const GS_PL={halus:[['Poppins',800,0],['Poppins',300,0],['Poppins',500,0]],krim:[['Fredoka',700,0],['Patrick Hand SC',400,0],['Patrick Hand SC',400,0]],pastel:[['Poppins',800,0],['Instrument Serif',400,1],['Instrument Serif',400,0]],
 tinggi:[['Anton',400,0],['Libre Caslon Text',400,0],['Josefin Sans',300,0]],butter:[['Poppins',800,0],['Instrument Serif',400,1],['Poppins',500,0]],campur:[['Fredoka',700,0],['Fredoka',700,0],['Fredoka',700,0]],
 sign:[['Poppins',800,0],['Mrs Saint Delafield',400,0],['Libre Caslon Text',400,0]],lilac:[['Poppins',800,0],['Caveat',500,0],['Caveat',500,0]]};
function gsPlSets(){return gsUser().map(g=>{const sm=g.a||g.c||g.b,cp=g.cap||sm;return {id:'u-'+g.id,n:g.name||'Set saya',f:[[g.b.f,g.b.w,g.b.i],[sm.f,sm.w,sm.i],[cp.f,cp.w,0]]}}).concat(GS_BUILT.map(b=>({id:b[0],n:b[1],f:GS_PL[b[0]]})))}
A.plGSet=el=>{const s=gsPlSets().find(x=>x.id===el.dataset.x);if(!s)return;const css=L=>(L[2]?'italic ':'')+(+L[1]||400)+" SZpx '"+gsSafe(L[0])+"',sans-serif",fam={};
  s.f.forEach(L=>{gsFont(L[0],L[1],L[2]);fam[gsSafe(L[0])]=css(L)});
  /* satu keluarga satu gaya: tajuk menang kalau keluarga sama dipakai dua peranan */
  fam[gsSafe(s.f[2][0])]=css(s.f[2]);fam[gsSafe(s.f[1][0])]=css(s.f[1]);fam[gsSafe(s.f[0][0])]=css(s.f[0]);
  plSetSettings({plGaya:Object.assign({},plGaya(),{s:gsSafe(s.f[0][0]),h:gsSafe(s.f[1][0]),n:gsSafe(s.f[2][0]),gs:s.id,fam})});plFontsP=null;plFonts().then(()=>{if(typeof plPaint==='function')plPaint()});
  if(document.querySelector('#modal .pl-gaya'))A.plGaya();else render(true);toast('Carousel guna set "'+s.n+'"')};
/* ---- Cover reel ikut Set Gaya (editor.js edCoverModal; Mac mini design_kits.slide_set). def = baris a / b / c + cap untuk PIL ---- */
function gsCoverSets(){const L=(x,size)=>({f:x[0],w:x[1],i:x[2]?1:0,c:x[3],u:x[5]||'',size});
  return gsUser().map(g=>({id:'u-'+g.id,n:g.name||'Set saya',lines:gsDocLines(g),def:{a:g.a,b:g.b,c:g.c,cap:g.cap}}))
    .concat(GS_BUILT.map(b=>({id:b[0],n:b[1],lines:b[2],def:{a:L(b[2][0],Math.round(b[2][0][4]/.43*100)),b:L(b[2][1],Math.round(b[2][1][4]*100)),c:L(b[2][2],Math.round(b[2][2][4]/.43*100)),cap:{f:GS_PL[b[0]][2][0],w:GS_PL[b[0]][2][1],i:0}}})))}
