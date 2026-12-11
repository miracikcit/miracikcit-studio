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
function gsView(){const users=gsUser(),pend=S.gsets.filter(g=>g.status!=='aktif'&&g.status!=='tpl').sort((a,b)=>(b.created||0)-(a.created||0));
  const imgs=S.inspo.filter(i=>i.asset).sort((a,b)=>(b.created||0)-(a.created||0)),made=new Set(S.gsets.map(g=>g.src).filter(Boolean)),pick=ui.gsPick&&imgs.find(i=>i.id===ui.gsPick),fold=(S.settings&&S.settings.gsFold)||{};
  const st=gsStarId(),all=gsAll(),me=all.find(x=>x[0]===st),rest=all.filter(x=>x!==me),anyFold=Object.values(fold).some(Boolean);   /* 11 Dis (Mira pening): bintang sahaja kad besar, set lain petak kecil */
  return `${me?`<p class="eyebrow" style="margin:0 0 8px">★ My default</p>${gsRoleCard(me[0],me[1],me[2],me[3],me[4])}`:`<div class="card glass gspickst"><b>Pick your ★ default</b><span class="meta">Tap a set below, then ★ Make default. It is used for video titles and photo posts.</span></div>`}
   <p class="eyebrow" style="margin:16px 0 8px">${me?'Other sets':'All sets'} · ${rest.length}</p>
   <div class="gsmini">${rest.map(x=>`<button type="button" class="gsmi" data-act="gsMini" data-id="${esc(x[0])}">${x[2]}<b>${esc(x[1].name||'Set saya')}</b>${x[3]?'<small>mine</small>':''}</button>`).join('')}</div>
   ${pend.length?`<p class="eyebrow" style="margin:16px 0 8px">Dari screenshot · ${pend.length}</p>${pend.map(g=>{const busy=g.status==='queued'||g.status==='run';
     return `<div class="card glass gspend">${g.asset?`<img src="${blobUrl(esc(g.asset))}" alt="">`:''}<div><b>${esc(g.name||'Set baru')}</b>
       <span class="meta">${busy?`<i class="spin"></i>${esc(g.msg||GS_ST[g.status])} · ${+g.pct||0}%`:g.status==='error'?'Gagal: '+esc(g.err||'tak diketahui'):GS_ST[g.status]||''}</span></div>
       ${g.status==='semak'?`<button class="btn sm solid tab" data-act="gsOpen" data-id="${esc(g.id)}">Semak</button>`:g.status==='error'?`<button class="btn sm" data-act="gsRetry" data-id="${esc(g.id)}">Cuba lagi</button><button class="btn sm icon" data-act="gsDrop" data-id="${esc(g.id)}" aria-label="Buang">${IC.trash}</button>`:''}</div>`}).join('')}`:''}
   ${anyFold?`<p class="eyebrow" style="margin:16px 0 8px">Set lalai ikut folder</p><div class="gsfold">${GS_FOLD.map(f=>`<button type="button" class="btn sm" data-act="gsFold" data-x="${f[0]}"><b>${f[0]}</b> ${esc(f[1])}: ${esc(gsName(fold[f[0]]))}</button>`).join('')}</div>`:''}
   <div class="btns" style="margin-top:16px"><button type="button" class="btn sm" data-act="gsNewFont">${IC.plus}New set from fonts</button><button type="button" class="btn sm" data-act="inSeg" data-x="dump">${IC.plus}New set from screenshot</button></div>`}
const gsAll=()=>gsUser().map(g=>['u-'+g.id,g,gsPrev(gsDocLines(g),gsOrd(g).map(r=>g.txt&&g.txt[r])),1,gsDocLines(g)]).concat(GS_BUILT.map(b=>[b[0],gsBuiltDoc(b),gsPrev(b[2]),0,b[2]]));
A.gsMini=el=>{const x=gsAll().find(y=>y[0]===el.dataset.id);if(x)modal(`<div class="gsmodal">${gsRoleCard(x[0],x[1],x[2],x[3],x[4])}</div><div class="btns" style="justify-content:space-between;margin-top:10px">${x[3]?`<button class="btn bad" data-act="gsDrop" data-id="${esc(x[0].slice(2))}">Delete set</button>`:'<span></span>'}<button class="btn solid tab" data-act="closeModal">Done</button></div>`)};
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
/* font semasa (cth dipilih dari Rak melalui Tukar) ditambah di HUJUNG calon supaya indeks gsCand / gsCap kekal */
const gsWithCur=(list,cur)=>cur&&cur.f&&!list.some(c=>c.f===cur.f&&(+c.w||400)===(+cur.w||400))?list.concat([cur]):list;
function gsSemak(d){const tx=d.txt||{},rows=['a','b','c'].filter(r=>d[r]&&d[r].f),sw=[...new Set((d.pal||[]).concat(['#ffffff','#1d1b1a']))].filter(c=>/^#[0-9a-f]{3,8}$/i.test(c)).slice(0,12);
  const cand=(list,cur,act,r,sample)=>`<div class="gscand">${list.map((c,k)=>{gsFont(c.f,c.w,c.i);return `<button type="button" class="${cur&&c.f===cur.f&&(+c.w||400)===(+cur.w||400)?'on':''}" data-act="${act}"${r?` data-r="${r}"`:''} data-k="${k}"><span style="font-family:'${gsSafe(c.f)}',sans-serif;font-weight:${+c.w||400};font-style:${c.i?'italic':'normal'}">${esc(sample)}</span><small>${esc(c.f)}</small></button>`}).join('')}</div>`;
  return `<h2>${d.status==='aktif'?'Ubah set':'Semak set'}</h2>
   <div class="gscmp"><figure>${d.asset?`<img src="${blobUrl(esc(d.asset))}" alt="Gambar rujukan">`:'<div class="gsprev"><div></div></div>'}<figcaption>Rujukan</figcaption></figure><figure>${gsPrev(gsDocLines(d),gsOrd(d).map(r=>tx[r]))}<figcaption>Hasil</figcaption></figure></div>
   <p class="eyebrow" style="margin:4px 0 6px">Susunan hasil · tekan ↑ ↓ ikut rujukan</p><div class="gsfold" style="margin-bottom:10px">${gsOrd(d).filter(r=>d[r]&&d[r].f).map((r,k,arr)=>`<span class="btn sm" style="gap:6px"><b>${esc(tx[r]||GS_TXT[{a:0,b:1,c:2}[r]])}</b><button type="button" class="btn sm icon" data-act="gsMv" data-r="${r}" data-d="-1" aria-label="Naik"${k?'':' disabled'}>↑</button><button type="button" class="btn sm icon" data-act="gsMv" data-r="${r}" data-d="1" aria-label="Turun"${k<arr.length-1?'':' disabled'}>↓</button></span>`).join('')}</div>
   ${d.note?`<p class="meta" style="margin:0 0 10px">Tak dapat ditiru: ${esc(d.note)}</p>`:''}
   <label class="f"><span>Nama set</span><input class="inp" id="gsName" value="${esc(d.name||'')}" maxlength="40"></label>
   ${rows.map(r=>`<p class="eyebrow" style="margin:12px 0 6px">${{a:'Baris atas',b:'Baris besar',c:'Baris bawah'}[r]}${r!=='b'?` · saiz ${+d[r].size||100}% <button type="button" class="btn sm icon" data-act="gsSize" data-r="${r}" data-d="-10" aria-label="Kecilkan">−</button><button type="button" class="btn sm icon" data-act="gsSize" data-r="${r}" data-d="10" aria-label="Besarkan">+</button>`:''}</p>
     ${cand(gsWithCur(d.cand&&d.cand[r]&&d.cand[r].length?d.cand[r]:[d[r]],d[r]),d[r],'gsCand',r,tx[r]||GS_TXT[{a:0,b:1,c:2}[r]])}
     <div class="gssw">${sw.map(c=>`<button type="button" class="${String(d[r].c).toLowerCase()===c.toLowerCase()?'on':''}" data-act="gsCol" data-r="${r}" data-c="${c}" style="background:${c}" aria-label="Warna ${c}"></button>`).join('')}</div>`).join('')}
   <p class="eyebrow" style="margin:12px 0 6px">Fon caption</p>${cand(gsWithCur(d.capc&&d.capc.length?d.capc:[d.cap||d.b],d.cap||d.b),d.cap||d.b,'gsCap','','pernah pakai')}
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
/* ---- Fasa 3a (4 Dis 2026, lakaran https://claude.ai/artifact/2efLvN8rYnFVCZbHjSd4ma): font TIGA PERANAN setiap set ----
   Tajuk = baris a / b / c set; Highlight = sama dengan tajuk kecuali `hl: {b, s}` (baris besar / baris kecil; enjin p88 gsFromDoc -> g.hff);
   Caption = `cap`. Lencana "font selaras" = paling banyak 2 keluarga font merentas tiga peranan. Font dipilih dari Rak Font (rak.js).
   Set bina dalam (GS_BUILT) fontnya terkunci dalam templat enjin: Tukar / Selaraskan = buat SALINAN set aku, yang asal kekal.
   Salinan (`base: <id set bina dalam>`) KEKAL guna templat, palet dan gaya caption asal dalam Editor; hanya font yang Mira tukar berubah:
   `tf: {a, b, c}` (baris tajuk yang ditukar), `hl`, dan `capx: 1` + `cap` (font caption ditukar). Medan a / b / c salinan = untuk pratonton Studio sahaja,
   jadi skrin Semak (saiz, warna, susunan) TAK dibuka untuk salinan. */
const gsF=x=>x&&x.f?{f:x.f,w:+x.w||400,i:x.i?1:0}:null;
function gsBuiltDoc(b){const L=(x,k)=>({f:x[0],w:x[1],i:x[2]?1:0,c:x[3],u:x[5]||'',al:'',size:Math.max(40,Math.min(220,Math.round(x[4]/(k==='b'?1:.43)*100/10)*10))}),p=GS_PL[b[0]];
  return {name:b[1],a:L(b[2][0],'a'),b:L(b[2][1],'b'),c:L(b[2][2],'c'),cap:{f:p[2][0],w:p[2][1],z:1}}}
/* font setiap peranan: t = [besar, kecil...], h = sama kecuali hl, c = caption */
function gsRoles(d){const tb=gsF(d.b),sm=[gsF(d.a),gsF(d.c)].filter(Boolean),ts=sm.length?sm:[tb],h=d.hl||{},own=!!(gsF(h.b)||gsF(h.s));
  const uniq=l=>l.filter((x,i)=>x&&l.findIndex(y=>y&&y.f===x.f&&y.w===x.w&&y.i===x.i)===i);
  return {t:uniq([tb].concat(ts)),h:own?uniq([gsF(h.b)||tb].concat(gsF(h.s)?[gsF(h.s)]:ts)):null,c:gsF(d.cap)||gsF(d.a)||tb}}
function gsFams(d){const r=gsRoles(d);return [...new Set(r.t.concat(r.h||[],[r.c]).filter(Boolean).map(x=>x.f))]}
const gsFontHtml=l=>l.filter(Boolean).map(x=>{gsFont(x.f,x.w,x.i);return `<span style="font-family:'${gsSafe(x.f)}',sans-serif;font-weight:${x.w};font-style:${x.i?'italic':'normal'}">${esc(typeof rkShow==='function'?rkShow(x.f):x.f)}</span>`}).join(' + ');
function gsRoleCard(id,d,prev,user,lines){const st=gsStarId()===id,r=gsRoles(d),n=gsFams(d).length,row=(k,lab,html)=>`<div class="gsrl"><i>${lab}</i><em>${html}</em><button type="button" data-act="gsRole" data-id="${esc(id)}" data-x="${k}">Tukar</button></div>`;
  return `<div class="card glass gsrole${st?' star':''}"><div class="gsrh"><button type="button" class="gsrp" ${user&&!d.base?`data-act="gsOpen" data-id="${esc(id.slice(2))}" aria-label="Ubah set ${esc(d.name||'Set saya')}"`:'disabled'}>${prev}</button>
     <div><b>${esc(d.name||'Set saya')}</b>${st?'<span class="gsbadge star">★ Default</span>':''}<span class="gsbadge${n<=2?' ok':''}">${n<=2?'font selaras':n+' font berlainan'}</span>${user?'<small>set aku</small>':''}</div></div>
    ${row('t','Tajuk',gsFontHtml(r.t))}${row('h','Highlight',r.h?gsFontHtml(r.h):'<span class="gssame">sama dengan tajuk</span>')}${row('c','Caption',gsFontHtml([r.c]))}
    ${n>2?`<button type="button" class="btn sm solid tab gssel" data-act="gsAlign" data-id="${esc(id)}">Selaraskan font</button>`:''}
    ${gsFour(id,prev,lines)}${st?'':`<button type="button" class="btn sm gsmk" data-act="gsStar" data-id="${esc(id)}">★ Make default</button>`}</div>`}
/* doc set yang boleh diubah untuk id kad. Set bina dalam = salinan baru (disimpan hanya bila Mira betul-betul pilih font) */
function gsEditable(id){if(id.indexOf('u-')===0){const g=get('gsets',id.slice(2));return g?JSON.parse(JSON.stringify(g)):null}
  const b=GS_BUILT.find(x=>x[0]===id);if(!b)return null;const d=gsBuiltDoc(b);
  return Object.assign(d,{name:(b[1]+' (aku)').slice(0,40),status:'aktif',pct:100,from:'salin',base:b[0],tf:{},capStyle:'bigkey',fxf:d.b.f,key:{f:d.b.f,w:d.b.w,i:d.b.i},col:{t:d.a.c,k:d.b.c},_new:1})}
function gsPut(d){const nw=!!d._new;delete d._new;const g=save('gsets',d,nw);return g&&g.id?g.id:d.id}
const gsRak=k=>(typeof rkAll==='function'?rkAll():[]).filter(Q=>Q.v&&(k==='th'?rkOn(Q,'t')&&rkOn(Q,'h'):rkOn(Q,k))&&!(k==='c'&&Q.i));   /* th = Tajuk dan Highlight sekali */
const gsIs=(x,Q)=>!!x&&x.f===Q.f&&(+x.w||400)===(+Q.w||400)&&!x.i===!Q.i;
function gsChips(k,cur,act,part,sample){const L=gsRak(k);if(!L.length)return `<p class="meta">Senarai font belum dimuat. Tutup dan buka semula Studio.</p>`;
  if(cur&&!L.some(Q=>gsIs(cur,Q)))L.unshift({f:cur.f,w:cur.w,i:cur.i,z:cur.z});   /* font semasa yang suisnya dah mati kekal nampak, dengan skala asalnya */
  return `<div class="gscand gsrk">${L.map(Q=>{if(typeof rkLoad==='function'&&Q.v)rkLoad(Q);else gsFont(Q.f,Q.w,Q.i);return `<button type="button" class="${gsIs(cur,Q)?'on':''}" data-act="${act}" data-p="${part}" data-f="${esc(Q.f)}" data-w="${+Q.w||400}" data-i="${Q.i?1:0}" data-z="${+Q.z||1}"><span style="font-family:'${gsSafe(Q.f)}',sans-serif;font-weight:${+Q.w||400};font-style:${Q.i?'italic':'normal'}">${esc(sample)}</span><small>${esc(Q.n||Q.f)}</small></button>`}).join('')}</div>`}
/* Tukar font satu peranan */
function gsRoleHtml(){const u=ui.gsRole,d=u.d,r=gsRoles(d),h=d.hl||{},own=!!r.h,sm=gsF(d.a)||gsF(d.c);
  const body=u.x==='t'?`<p class="eyebrow" style="margin:6px 0">Baris besar</p>${gsChips('t',gsF(d.b),'gsRoleSet','b','tak payah')}${sm?`<p class="eyebrow" style="margin:14px 0 6px">Baris kecil</p>${gsChips('t',sm,'gsRoleSet','s','perah mop')}`:''}`
    :u.x==='h'?`<div class="btns" style="margin:0 0 10px"><button type="button" class="btn sm${own?'':' solid tab'}" data-act="gsRoleSame">Sama dengan tajuk</button></div><p class="eyebrow" style="margin:6px 0">Baris besar</p>${gsChips('h',gsF(h.b)||gsF(d.b),'gsRoleSet','hb','senang')}<p class="eyebrow" style="margin:14px 0 6px">Baris kecil</p>${gsChips('h',gsF(h.s)||sm||gsF(d.b),'gsRoleSet','hs','memang')}`
    :gsChips('c',Object.assign({z:+(d.cap||{}).z||1},gsF(d.cap)||r.c),'gsRoleSet','c','pernah pakai');
  return `<h2>${{t:'Font tajuk',h:'Font highlight',c:'Font caption'}[u.x]}</h2><p class="meta" style="margin:0 0 10px">${esc(d.name||'Set saya')}${d._new?' · set asal kekal, ini jadi salinan':''}</p>${body}
   <div class="btns" style="justify-content:space-between;margin-top:14px">${d.id&&!d._new?`<button class="btn bad" data-act="gsDrop" data-id="${esc(d.id)}">Buang set</button>`:'<span></span>'}<button class="btn solid tab" data-act="closeModal">Siap</button></div>`}
const gsRoleDraw=()=>{const m=$('#modal'),y=m?m.scrollTop:0;modal(gsRoleHtml());const n=$('#modal');if(n)n.scrollTop=y};
A.gsRole=el=>{const d=gsEditable(el.dataset.id);if(!d)return;ui.gsRole={d,x:el.dataset.x};modal(gsRoleHtml())};
A.gsRoleSet=el=>{const u=ui.gsRole;if(!u)return;const d=u.d,p=el.dataset.p,F={f:el.dataset.f,w:+el.dataset.w||400,i:+el.dataset.i?1:0},nw=!!d._new;
  if(p==='b'){d.b=Object.assign({},d.b,F);d.key={f:F.f,w:F.w,i:F.i};d.fxf=F.f;if(d.base)d.tf=Object.assign({},d.tf||{},{b:F})}
  else if(p==='s'){['a','c'].forEach(k=>{if(d[k]&&d[k].f){d[k]=Object.assign({},d[k],F);if(d.base)d.tf=Object.assign({},d.tf||{},{[k]:F})}})}
  else if(p==='hb'||p==='hs'){d.hl=Object.assign({},d.hl||{},{[p==='hb'?'b':'s']:F})}
  else if(p==='c'){d.cap={f:F.f,w:F.w,z:+el.dataset.z||1};if(d.base)d.capx=1}
  d.id=gsPut(d);gsStarSync(d);if(nw)toast('Salinan "'+d.name+'" dibuat. Set asal kekal');gsRoleDraw();render(true)};
A.gsRoleSame=()=>{const u=ui.gsRole;if(!u||!u.d.hl)return;const d=u.d;delete d.hl;if(!d._new)d.id=gsPut(Object.assign(d,{hl:null}));gsRoleDraw();render(true)};
/* Selaraskan font / Set baru dari font: satu font untuk Tajuk + Highlight, satu untuk Caption */
function gsPairHtml(){const u=ui.gsPair,nw=u.mode==='new';
  return `<h2>${nw?'Set baru dari font':'Selaraskan font'}</h2>${nw?`<label class="f"><span>Nama set</span><input class="inp" id="gsPairN" value="${esc(u.name||'')}" maxlength="40" placeholder="cth. Tulisan Mira"></label>`:`<p class="meta" style="margin:0 0 10px">${esc(u.d.name||'Set saya')}${u.d._new?' · set asal kekal, ini jadi salinan':''}</p>`}
   <p class="eyebrow" style="margin:10px 0 6px">Tajuk dan Highlight</p>${gsChips('th',u.f1,'gsPairSet','1','tak payah')}
   <p class="eyebrow" style="margin:14px 0 6px">Caption</p>${gsChips('c',u.f2,'gsPairSet','2','pernah pakai')}
   <div class="btns" style="justify-content:flex-end;margin-top:14px"><button class="btn" data-act="closeModal">Batal</button><button class="btn solid tab" data-act="gsPairOk"${u.f1&&u.f2?'':' disabled'}>${nw?'Simpan set':'Selaraskan'}</button></div>`}
const gsPairKeep=()=>{const n=$('#gsPairN');if(n&&ui.gsPair)ui.gsPair.name=n.value};
A.gsNewFont=()=>{ui.gsPair={mode:'new',name:'',f1:null,f2:null};modal(gsPairHtml())};
A.gsAlign=el=>{const d=gsEditable(el.dataset.id);if(!d)return;const c=gsF(d.cap);ui.gsPair={mode:'sel',d,f1:gsF(d.b),f2:c?Object.assign(c,{z:+(d.cap||{}).z||1}):null};modal(gsPairHtml())};
A.gsPairSet=el=>{const u=ui.gsPair;if(!u)return;gsPairKeep();u[el.dataset.p==='1'?'f1':'f2']={f:el.dataset.f,w:+el.dataset.w||400,i:+el.dataset.i?1:0,z:+el.dataset.z||1};const m=$('#modal'),y=m?m.scrollTop:0;modal(gsPairHtml());const n=$('#modal');if(n)n.scrollTop=y};
A.gsPairOk=()=>{const u=ui.gsPair;if(!u||!u.f1||!u.f2)return;gsPairKeep();const F={f:u.f1.f,w:u.f1.w,i:u.f1.i},cap={f:u.f2.f,w:u.f2.w,z:u.f2.z||1};let d;
  if(u.mode==='new'){const L=sz=>Object.assign({c:'#ffffff',u:'',al:'',size:sz},F);
    d={name:(u.name||'').trim().slice(0,40)||F.f,a:L(100),b:L(100),c:L(100),cap,key:F,col:{t:'#ffffff',k:'#ffd447'},capStyle:'biasa',fxf:F.f,status:'aktif',pct:100,from:'font',_new:1}}
  else{d=u.d;['a','b','c'].forEach(k=>{if(d[k]&&d[k].f)d[k]=Object.assign({},d[k],F)});d.hl=null;d.key=F;d.fxf=F.f;d.cap=cap;if(d.base){d.tf={a:F,b:F,c:F};d.capx=1}}
  const nw=!!d._new;d.id=gsPut(d);gsStarSync(d);ui.gsPair=null;closeModal();render(true);toast(u.mode==='new'?'"'+d.name+'" disimpan. Buka app Editor untuk guna':nw?'Salinan "'+d.name+'" dibuat dengan font selaras':'Font "'+d.name+'" diselaraskan')};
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
const gsPhOk=p=>!!p&&Array.isArray(p.f)&&p.f.length===3&&p.f.every(L=>Array.isArray(L)&&L[0]);
function gsPlSets(){return gsUser().map(g=>{const sm=g.a||g.c||g.b,cp=g.cap||sm,ph=gsPhOk(g.ph)?g.ph:null;return {id:'u-'+g.id,n:g.name||'Set saya',f:ph?ph.f:[[g.b.f,g.b.w,g.b.i],[sm.f,sm.w,sm.i],[cp.f,cp.w,0]],bg:ph&&ph.bg,ink:ph&&ph.ink}}).concat(GS_BUILT.map(b=>({id:b[0],n:b[1],f:GS_PL[b[0]]})))}
function gsPlApply(id,quiet){const s=gsPlSets().find(x=>x.id===id);if(!s)return;const css=L=>(L[2]?'italic ':'')+(+L[1]||400)+" SZpx '"+gsSafe(L[0])+"',sans-serif",fam={};
  s.f.forEach(L=>{gsFont(L[0],L[1],L[2]);fam[gsSafe(L[0])]=css(L)});
  /* satu keluarga satu gaya: tajuk menang kalau keluarga sama dipakai dua peranan */
  fam[gsSafe(s.f[2][0])]=css(s.f[2]);fam[gsSafe(s.f[1][0])]=css(s.f[1]);fam[gsSafe(s.f[0][0])]=css(s.f[0]);
  const C=c=>/^#[0-9a-f]{3,8}$/i.test(c||'')?c:'';
  plSetSettings({plGaya:Object.assign({},plGaya(),{s:gsSafe(s.f[0][0]),h:gsSafe(s.f[1][0]),n:gsSafe(s.f[2][0]),gs:s.id,fam},C(s.bg)?{bg:s.bg}:{},C(s.ink)?{ink:s.ink}:{})});plFontsP=null;plFonts().then(()=>{if(typeof plPaint==='function')plPaint()});
  try{const t=ui.th;if(t&&(C(s.bg)||C(s.ink))){t.imgs.forEach(x=>{const L=x.deco&&x.deco.L;if(L&&L.blank&&C(s.bg))L.bg=s.bg;if(L&&C(s.ink)&&!plFull(L))L.ink=s.ink});thDirty()}}catch(e){}   /* slide yang sedang dibuka ikut warna set, sama macam plGayaSet */
  if(quiet)return;if(document.querySelector('#modal .pl-gaya'))A.plGaya();else render(true);toast('Carousel guna set "'+s.n+'"')}
A.plGSet=el=>gsPlApply(el.dataset.x);
/* ---- Cover reel ikut Set Gaya (editor.js edCoverModal; Mac mini design_kits.slide_set). def = baris a / b / c + cap untuk PIL ---- */
function gsCoverSets(){const L=(x,size)=>({f:x[0],w:x[1],i:x[2]?1:0,c:x[3],u:x[5]||'',size});
  return gsUser().map(g=>({id:'u-'+g.id,n:g.name||'Set saya',lines:gsDocLines(g),def:{a:g.a,b:g.b,c:g.c,cap:g.cap}}))
    .concat(GS_BUILT.map(b=>({id:b[0],n:b[1],lines:b[2],def:{a:L(b[2][0],Math.round(b[2][0][4]/.43*100)),b:L(b[2][1],Math.round(b[2][1][4]*100)),c:L(b[2][2],Math.round(b[2][2][4]/.43*100)),cap:{f:GS_PL[b[0]][2][0],w:GS_PL[b[0]][2][1],i:0}}})))}
/* ---- Gaya Mira Fasa 1 (11 Dis 2026, Mira lulus lakaran https://claude.ai/artifact/7KZ7Agcs68dg7j8C29vYbm) ----
   SATU set bintang = lalai semua tempat: settings/main.gsStar ('krim' | 'u-<id>').
   - Editor: video baru pakai set folder (gsFold) dulu, kalau tiada = set bintang (ed-boot.js ED_GSDEF); cip "Back to my style" bila lari.
   - Photo: bintang ditukar = Gaya aku ikut sekali (gsPlApply). plGaya.gs !== bintang = "Off style" (peai.js plGayaHtml).
   - Bahagian gambar set = doc.ph {f:[[tajuk],[tangan],[kecil]] (f, w, i), bg, ink}; tiada ph = diterbit dari font set (gsPlSets).
     "Save to my style" dalam Gaya aku tulis ph ke set bintang (set bina dalam = salinan dulu, bintang pindah ke salinan).
   - Cover reel: kit lalai = set bintang (editor.js A.edCover). Draf pertama auto: mac-mini/sbhs.py gs_default(). */
const gsStarId=()=>{const s=(S.settings&&S.settings.gsStar)||'';return s&&(GS_BUILT.some(b=>b[0]===s)||gsUser().some(g=>'u-'+g.id===s))?s:''};
const gsSetOk=()=>{if(DB&&S.settings===null){toast('Settings not loaded yet. Try again in a moment');return false}return true};
A.gsStar=el=>{const id=el.dataset.id;if(!gsSetOk()||!gsPlSets().some(x=>x.id===id))return;plSetSettings({gsStar:id});gsPlApply(id,1);if(document.querySelector('#modal .gsmodal'))closeModal();render(true);toast('★ "'+gsName(id)+'" is now your default for video and photo')};
/* empat pratonton pada kad set: tajuk video, cover (baris tajuk set), slide gambar dan story (font gambar set) */
function gsFour(id,prev,lines){const P=(gsPlSets().find(x=>x.id===id)||{}).f;if(!P||!lines)return '';const G=plGaya(),u=gsUser().find(g=>'u-'+g.id===id),ph=u&&gsPhOk(u.ph)?u.ph:{};
  const pl=(ink,z)=>[[P[1][0],P[1][1],P[1][2],ink,.34*z],[P[0][0],P[0][1],P[0][2],ink,.62*z],[P[2][0],P[2][1],P[2][2],ink,.26*z]],bg=/^#[0-9a-f]{3,8}$/i.test(ph.bg||'')?ph.bg:G.bg,ink=/^#[0-9a-f]{3,8}$/i.test(ph.ink||'')?ph.ink:G.ink;
  const f=(c,h,l,st)=>`<figure class="${c}"${st||''}>${h}<figcaption>${l}</figcaption></figure>`;
  return `<div class="gs4">${f('t916',prev,'Video title')}${f('t916',gsPrev(lines,['mop paling','senang','aku pernah guna']),'Cover')}${f('t34 sl',gsPrev(pl(ink,1),['sebab 1','perah','tangan tak basah']),'Photo slide',` style="--bgc:${esc(bg)}"`)}${f('t916',gsPrev(pl('#ffffff',1),['baru sampai','mop baru','jom try']),'Story')}</div>`}
/* Gaya aku (Photo) lari dari set bintang? */
const gsPlOff=()=>{const st=gsStarId();return !!st&&plGaya().gs!==st};
A.plGSave=()=>{const st=gsStarId();if(!st||!gsSetOk())return;const G=plGaya(),L=k=>{const c=String(plFS(k)||'');return [gsSafe(G[k]),+((c.match(/\b(\d{3})\b/)||[0,400])[1]),/^italic/.test(c)?1:0]};
  const d=gsEditable(st);if(!d)return;const copy=!!d._new;d.ph={f:[L('s'),L('h'),L('n')],bg:G.bg,ink:G.ink};const nid=gsPut(d);
  const sid=copy?'u-'+nid:st;plSetSettings(Object.assign({plGaya:Object.assign({},G,{gs:sid})},copy?{gsStar:sid}:{}));
  if(document.querySelector('#modal .pl-gaya'))A.plGaya();else render(true);toast(copy?'Saved as "'+d.name+'" (your copy). It is now ★ Default':'Saved to ★ "'+(d.name||'Set saya')+'"')};
/* font set bintang ditukar di Studio = Gaya aku (Photo) ikut sekali, selagi Photo memang sedang ikut bintang */
function gsStarSync(d){try{const st=gsStarId();if(st&&d&&st==='u-'+d.id&&plGaya().gs===st)gsPlApply(st,1)}catch(e){}}
