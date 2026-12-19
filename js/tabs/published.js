/* ---------- PUBLISHED ----------
   Masuk sendiri bila video ditanda Settled dalam To Publish. Kad: No, nama produk, jumlah video.
   Tekan kad untuk isi link TT / IG / FB / SV setiap video (lajur LINK SUBMISSION, Q, dalam Sheet). */
const subParse=t=>{const o={TT:'',IG:'',FB:'',SV:'',YT:''};String(t||'').split('\n').forEach(l=>{const m=l.match(/^\s*(TT|IG|FB|SV|YT)\s*:\s*(.*)$/i);if(m)o[m[1].toUpperCase()]=m[2].trim()});return o};
/* 16 Dis 2026: YT (YouTube Shorts, postlinks.py) disimpan selepas SV bila ada; jangan buang masa edit link lain */
const subText=o=>[...PLAT4,...(o.YT?['YT']:[])].map(p=>p+': '+(o[p]||'')).join('\n\n');
/* Platform yang perlu link: yang ditanda Posted; kalau tiada tanda langsung, semua 4 */
const subPlats=r=>{const on=PLAT4.filter((p,i)=>r.posted[i]);return on.length?on:PLAT4};
const pubRows=e=>e.groups.filter(g=>g.tab==='PRODUCTS'||g.tab==='NON').flatMap(g=>g.rows.filter(isSettled));
/* 2026-11-23 (Mira): Published ada tab Jobs (PRODUCTS) dan Creative (NON PRODUCT), format sama, link dua-dua ke Sheet */
const pubKind=e=>e.groups.some(g=>g.tab==='PRODUCTS')?'job':e.tab==='NON'||e.groups.some(g=>g.tab==='NON')?'creative':'job';
A.pubTab=el=>{ui.pubTab=el.dataset.id;render(true)};
A.pubF=el=>{ui.pubF=el.dataset.id;render(true)};
/* 18 Dis 2026 (Mira, keputusan 17 Dis): SV tanpa link = kelabu, tak dikira missing (Shopee Video tiada senarai awam) */
function linkGaps(e){return pubRows(e).reduce((n,r)=>{const o=subParse(r.sub);return n+subPlats(r).filter(p=>p!=='SV'&&r.posted[PLAT4.indexOf(p)]&&!o[p]).length},0)}
/* 2026-11-25 (Mira): kad Published disusun tiga bahagian: Video dan link (tekan kotak platform untuk tampal link),
   Footage asal (di mana footage duduk), START EDIT (pindah ke tab Edit sebagai VIDEO BARU dari footage sama; 0 token).
   Folder footage: padanan nama sendiri, atau pilihan Mira disimpan dalam sync/pubfoot {<kunci produk>: "<folder utama>/<projek>"}. */
function pubFolderKey(e){const m=(S.sync.pubfoot||{})[e.key];if(m)return m;
  const k=nrm(e.name),near=n=>{const a=nrm(n);return pMatch(n,e.name)||(a.length>=5&&k.length>=5&&(a.includes(k)||k.includes(a)))};
  const f=fuFolders().find(o=>{const n=o.v.split('/').slice(1).join('/');return !HELPER_DIR.test(n)&&near(n)});if(f)return f.v;
  const t=S.editor.find(x=>x.folder&&!/#r\d+$/.test(x.folder)&&near(x.name));return t?t.folder:''}
function folderInfo(key){if(!key)return null;const [st,...rest]=key.split('/'),nm=rest.join('/');const s=(((S.sync.toedit||{}).stages)||[]).find(x=>x.name===st);return (s&&(s.items||[]).find(x=>x.name===nm))||null}
const folderLabel=key=>String(key||'').replace(/^(\d+)\.\s*/,'$1 · ').replace('/',' › ');
const pubRedo=e=>S.redo.filter(x=>x.pubKey===e.key&&!redoDone(x));
function pubFoot(e){const key=pubFolderKey(e),fi=folderInfo(key);const best=(S.footage||[]).filter(d=>/TO HARD DRIVE/i.test(d.folder||d.clips||'')&&(pMatch(d.product,e.name)||pMatch(d.name,e.name)));
  const fin=(((S.sync.topost||{}).files)||[]).filter(x=>{const t=nrm(String(x.name||'').split(/[_-]+/)[0]),k=nrm(e.name);return t.length>=4&&(k.startsWith(t)||t.startsWith(k))}).length;
  const line=(c,h)=>`<p class="pbl"><i class="pbdot ${c}"></i><span>${h}</span></p>`;
  const raw=fi?line('ok',`<b>Mac mini</b> · ${esc(folderLabel(key))} · ${fi.clips||0} klip${fi.images?' + '+fi.images+' gambar':''}`)+rawBar(key)
    :key?line('bad',`<b>Mac mini</b> · ${esc(folderLabel(key))} · folder tak dijumpai`)+rawBar(key)
    :line('bad','<b>Folder footage belum dipaut</b>');
  const bst=best.map(d=>{const hd=d.moved||d.location;return line(hd?'hd':'wait',`<b>Klip terbaik</b> · ${esc(d.name||'')} · ${esc(String(d.files||d.clips||'').slice(0,12))} klip <span class="pill" style="--pc:${hd?'#5A8FB5':'var(--warn)'}">${hd?'Dalam Hard Disk':'Waiting to transfer'}</span>${d.backedUp?' · Drive ✓':''}`)}).join('');
  return raw+bst+(fin?line('ok',`<b>Video final</b> · 00 · SIAP POST · ${fin} fail`):'')+
    `<button type="button" class="pblink" data-act="pubFolder" data-id="${esc(e.key)}">${key?'Tukar folder footage':'Pilih folder footage'}</button>`}
/* 11 Dis 2026 (Mira, Shoot gabung lakaran 4): Published = senarai LIPAT ikut bulan, baris padat, income kecil di atas.
   Isi setiap produk bila dibuka (link, footage asal, Start edit, Carousel) = sama macam dulu (pubBody). */
/* 17 Dis 2026 (Mira: "masukkan klip setiap video yang dihasilkan dekat sini supaya aku boleh tengok"): salinan tengok kecil yang KEKAL
   (mac-mini/tengok.py, Drive TO POST FINAL/TENGOK, sync/tengok {files:{<metaKey>:{d,z,n}}}). Tekan gambar = main dalam Studio. */
const PBV={};let pbUrl='';
const tgOf=r=>(((S.sync.tengok||{}).files)||{})[rmKey(r)]||null;
const tgBtn=r=>{const t=tgOf(r);return t?`<button type="button" class="trth" data-act="pubPlay" data-id="${esc(rmKey(r))}" style="background-image:url('https://drive.google.com/thumbnail?id=${encodeURIComponent(t.d)}&sz=w200')" aria-label="Watch video"></button>`:'<span class="trth none" title="Video file not found"></span>'};
const pubPaint=k=>ldPaint('data-pbvp',k,PBV[k]||{});
/* 18 Dis 2026 (Mira): ▶ Watch final di Home (kad New final) + To Post (New videos), guna pemain sama (A.pubPlay). Ditonton = keluar dari kad New final. */
const tgSeen=()=>{try{return JSON.parse(localStorage.getItem('ms:tgSeen')||'{}')}catch(e){return {}}};
function tgNew(){const F=((S.sync.tengok||{}).files)||{},mt={},now=Date.now(),seen=tgSeen();(((S.sync.topost||{}).files)||[]).forEach(f=>{mt[f.name]=+f.mtime||0});
  return Object.entries(F).filter(([k,t])=>mt[t.n]&&now-mt[t.n]<48*36e5&&!seen[k]).map(([k,t])=>({k,t,m:mt[t.n]})).sort((a,b)=>b.m-a.m)}
const tgWatch=k=>`<button type="button" class="btn sm solid tgw" data-act="pubPlay" data-id="${esc(k)}">▶ Watch final</button>`;
function tgHome(){const L=tgNew();if(!L.length)return '';const R={};try{(parseSheet()||[]).forEach(g=>g.rows.forEach(r=>{R[rmKey(r)]=r}))}catch(e){}
  return `<section class="card glass tgnew"><p class="eyebrow" style="margin:0">New final · ${L.length}</p>${L.slice(0,4).map(({k,t})=>{const r=R[k];
    return `<div class="pbv">${r?tgBtn(r):''}<span class="pbt"><b>${esc(r?r.group.name+(r.vid?' · VID '+r.vid:''):String(t.n).replace(/\.\w+$/,'').replace(/[_-]+/g,' '))}</b>${r?' · '+esc(noEmoji(String(r.caption||'').split('\n')[0]).slice(0,50)):''}</span>${tgWatch(k)}<button type="button" class="tgx" data-act="tgHide" data-id="${esc(k)}" aria-label="Already watched, hide">✕</button></div>`}).join('')}</section>`}
/* 19 Dis 2026 (Mira): ✕ = dah tengok di tempat lain, buang dari kad New final */
A.tgHide=el=>{try{const s=tgSeen();s[el.dataset.id]=Date.now();localStorage.setItem('ms:tgSeen',JSON.stringify(s))}catch(e){}render()};
A.pubPlay=async el=>{const k=el.dataset.id,t=(((S.sync.tengok||{}).files)||{})[k];if(!t)return;if(!trLive()){toast('Needs Studio connection');return}
  try{const s=tgSeen(),now=Date.now();if(!s[k]){s[k]=now;Object.keys(s).forEach(x=>{if(now-s[x]>7*864e5)delete s[x]});localStorage.setItem('ms:tgSeen',JSON.stringify(s))}}catch(e){}
  const key='pb|'+t.d;
  modal(`<div class="trpvm"><div class="trpvv" id="pbvv" data-k="${esc(key)}"><button type="button" class="btn trpost ldbar" data-pbvp="${esc(key)}" style="--p:0%">${ldTxt({})}</button></div><p class="meta">${esc(String(t.n||'').replace(/\.\w+$/,''))}</p><div class="btns" style="justify-content:flex-end"><button class="btn" data-act="closeModal">Close</button></div></div>`);
  Object.keys(PBV).forEach(x=>{if(!PBV[x].busy&&(x!==key||PBV[x].err))delete PBV[x]});if(pbUrl){URL.revokeObjectURL(pbUrl);pbUrl=''}   /* satu video sahaja dalam memori */
  await trvGet(key,{drive:t.d,file:t.n,size:t.z},{st:PBV,cn:'tengok-vid',paint:pubPaint,pr:0});
  for(let i=0;i<600&&(PBV[key]||{}).busy;i++)await new Promise(r=>setTimeout(r,200));
  const box=document.getElementById('pbvv'),q=PBV[key]||{};if(!box||box.dataset.k!==key)return;
  if(!q.file){box.innerHTML='<p class="meta" style="color:var(--bad)">Could not get the video. Try again.</p>';return}
  box.innerHTML=`<video src="${pbUrl=URL.createObjectURL(q.file)}" controls playsinline autoplay></video>`;
  /* simpan 12 video terakhir sahaja dalam phone */
  try{const c=await caches.open('tengok-vid'),L=await c.keys();for(const rq of L.slice(0,Math.max(0,L.length-12)))if(trvBase(rq.url)!==trvU(t.d))await c.delete(rq)}catch(x){}};
function pubBody(e){const rows=pubRows(e),more=e.groups.filter(g=>g.tab==='PRODUCTS'||g.tab==='NON').flatMap(g=>g.rows.filter(r=>!isSettled(r)&&tgOf(r)));return `${rows.length?`<p class="eyebrow pbh">Video dan link</p>${rows.map((r,i)=>{const o=subParse(r.sub);return `<div class="pbv">${tgBtn(r)}<span class="pbt"><b>${esc(String(r.vid||i+1))}</b> · ${esc(noEmoji(String(r.caption).split('\n')[0]).slice(0,70))}</span><span class="pbxs">${subPlats(r).map(p=>{const po=r.posted[PLAT4.indexOf(p)];return `<button type="button" class="pbx${o[p]?' ok':p==='SV'?' na':po?' bad':''}" data-act="pubLink" data-id="${esc(e.key)}" data-x="${r.tab||''}|${r.row}|${p}" aria-label="Link ${p}${o[p]?' ada':po&&p!=='SV'?' belum ada':''}">${p}</button>`}).join('')}${o.YT?`<button type="button" class="pbx ok" data-act="pubLink" data-id="${esc(e.key)}" data-x="${r.tab||''}|${r.row}|YT" aria-label="Link YouTube ada">YT</button>`:''}</span></div>`}).join('')}`:''}
      ${more.length?`<p class="eyebrow pbh">Rendered, not settled yet</p>${more.map(r=>`<div class="pbv">${tgBtn(r)}<span class="pbt">${r.vid?`<b>${esc(String(r.vid))}</b> · `:''}${esc(noEmoji(String(r.caption).split('\n')[0]).slice(0,70))}</span></div>`).join('')}`:''}
      <p class="eyebrow pbh">Footage asal</p>${pubFoot(e)}
      <div class="pbs"><div class="btns pbbt"><button class="btn solid tab pbgo" data-act="pubStart" data-id="${esc(e.key)}">Start edit${IC.next}</button><button class="btn pbcar" data-act="carNew" data-id="${esc(e.key)}">${IC.plus}Carousel</button></div><span class="pbsn">${tok(0)} Pindah ke tab Edit sebagai video baru</span></div>`}
function pubDate(e){let d='',s='';const up=x=>{if(x&&x>d)d=x};
  pubRows(e).forEach(r=>{const m=get('readymeta',rmKey(r));const t=m&&m.settledAt?ymd(new Date(m.settledAt)):'';if(t>s)s=t;up(r.sch&&r.sch.date)});if(s)return s;
  if(e.item)up(ymd(new Date((e.item.stageAt&&e.item.stageAt.published)||e.item.created||0)));if(e.legacy)up(String(e.legacy.date||'').slice(0,10));return d}
const BULAN_EN=['January','February','March','April','May','June','July','August','September','October','November','December'];
const pubSmp=e=>e.item&&e.item.sample?e.item:S.items.find(it=>it.sample&&itMatch(it,e.name))||null;
const pubCat=e=>{const it=e.item||S.items.find(x=>x.cat&&itMatch(x,e.name));return it&&it.cat&&SG_CAT[it.cat]?it.cat:pubKind(e)==='job'?'hard':'creative'};
A.pubC=el=>{ui.pubC=el.dataset.id;render(true)};
V.published=()=>{if(ui.carOpen&&get('carousel',ui.carOpen))return carView(get('carousel',ui.carOpen));const sv=sheetView();
  if(ui.pubTab){ui.pubC=ui.pubTab==='creative'?'creative':'hard';ui.pubTab=''}
  const every=publishedEntries(sv).map(e=>Object.assign(e,{d:pubDate(e),c:pubCat(e),s:pubSmp(e)}));const pc=ui.pubC||'all',pf=ui.pubF||'';
  const all=every.filter(e=>pc==='all'||e.c===pc),n=k=>every.filter(e=>e.c===k).length;
  const gapN=all.filter(e=>linkGaps(e)>0).length,edN=all.filter(e=>pubRedo(e).length).length;
  const list=all.filter(e=>hit('pub',e.name)&&(pf==='link'?linkGaps(e)>0:pf==='edit'?pubRedo(e).length>0:true)).sort((a,b)=>b.d.localeCompare(a.d)||a.name.localeCompare(b.name));
  const yr=String(new Date().getFullYear()),paid=rmTotal(S.jobs.filter(j=>j.paid!==false&&jobYear(j)===yr).map(j=>j.fee)),prod=rmTotal(every.filter(e=>e.s&&(!e.d||e.d.slice(0,4)===yr)).map(e=>e.s.sample.price));
  const cip=(k,l)=>`<button type="button" class="cip${pc===k?' on':''}" data-act="pubC" data-id="${k}">${l}</button>`;
  const chip=(id,t)=>`<button type="button" class="cip${pf===id?' on':''}" data-act="pubF" data-id="${id}">${t}</button>`;
  const by=new Map();list.forEach(e=>{const m=e.d?e.d.slice(0,7):'';if(!by.has(m))by.set(m,[]);by.get(m).push(e)});
  const cur=ymd(nowMY()).slice(0,7),q=!!(ui.q.pub||'').trim(),om=ui.pubM||{};
  const mLab=m=>m?BULAN_EN[+m.slice(5,7)-1]+(m.slice(0,4)===yr?'':' '+m.slice(0,4)):'Earlier';
  const row=e=>{const gap=linkGaps(e),open=ui.openPub===e.key,rd=pubRedo(e);
    const sub=[e.vids+' video'+(e.vids>1?'s':''),e.d?dmy(e.d):'',e.s&&e.s.sample.price?'sample RM '+e.s.sample.price:'',rd.length?rd.length+' being edited':'',e.tab==='APP'||e.tab==='FAIL'?'not in Sheet':''].filter(Boolean).join(' · ');
    return `<details class="sgr" style="--kc:${SG_CAT[e.c][1]}" data-pub="${esc(e.key)}"${open?' open':''}><summary class="sgs"><span class="sgtx"><b>${esc(e.name)}</b><small>${sgTag(e.c)}${esc(sub)}</small></span>${gap?`<span class="pill" style="--pc:var(--bad)">${gap} missing</span>`:''}<span class="ic chev">${IC.chev}</span></summary>${open?`<div class="sgo">${pubBody(e)}</div>`:''}</details>`};
  const months=[...by.entries()].map(([m,L])=>{const op=q||(m in om?om[m]:m===cur);const rm=rmTotal(L.filter(e=>e.s).map(e=>e.s.sample.price));
    return `<details class="pbm"${op?' open':''} data-pubm="${esc(m)}"><summary><b>${esc(mLab(m))} · ${L.length}</b>${rm?`<span>${rmBig(rm)}</span>`:''}<span class="ic chev">${IC.chev}</span></summary>${op?`<div class="sgl">${L.map(row).join('')}</div>`:''}</details>`}).join('');
  return `<div class="head"><div><p class="eyebrow">Published</p><h1>Published</h1></div><div class="rmtot pbtot"><span>Paid ${yr}</span><b>${rmBig(paid)}</b><span>Products</span><b>${rmBig(prod)}</b></div></div>`+sheetNote()+
  `<div class="sgcips">${cip('all','All · '+every.length)}${cip('hard','Hard sell · '+n('hard'))}${n('soft')?cip('soft','Soft sell · '+n('soft')):''}${cip('creative','Creative · '+n('creative'))}</div>`+searchBox('pub','Search')+
  `<div class="sgcips">${chip('','All')}${chip('link','Links missing · '+gapN)}${chip('edit','Being edited · '+edN)}</div>
  ${months||`<div class="empty">${all.length?'Tiada padanan.':'Belum ada video settled.'}</div>`}
  <p class="meta" style="margin-top:16px">Kotak platform: hijau = link ada, merah = dah posted tapi link belum. Link disimpan dalam Sheet (PRODUCTS Q, NON PRODUCT N).</p>`};
AFTER.published=()=>{const cur=ymd(nowMY()).slice(0,7);if(!(ui.q.pub||'').trim())document.querySelectorAll('details[data-pubm]').forEach(d=>d.addEventListener('toggle',()=>{const m=d.dataset.pubm,om=ui.pubM=ui.pubM||{},was=m in om?om[m]:m===cur;if(was===d.open)return;om[m]=d.open;render(true)}));
  document.querySelectorAll('details[data-pub]').forEach(d=>d.addEventListener('toggle',()=>{if(d.open){if(ui.openPub!==d.dataset.pub){ui.openPub=d.dataset.pub;render(true)}}else if(ui.openPub===d.dataset.pub){ui.openPub=null}}))};
const pubEntry=key=>publishedEntries(sheetView()).find(x=>x.key===key);
const pubRowOf=(e,x)=>{const [tab,row]=x.split('|');return pubRows(e).find(r=>String(r.row)===row&&String(r.tab||'')===tab)};
/* Tampal link satu platform terus dari kotak */
A.pubLink=el=>{const e=pubEntry(el.dataset.id);if(!e)return;const x=el.dataset.x,p=x.split('|')[2],r=pubRowOf(e,x);if(!r)return;const o=subParse(r.sub);
  modal(`<h2>Link ${esc(p)}</h2><p class="meta">${esc(e.name)} · ${r.vid?'VID '+esc(String(r.vid)):''} ${esc(noEmoji(String(r.caption).split('\n')[0]).slice(0,50))}</p>
   <label class="f"><span>Link ${esc(p)}</span><input class="inp" id="pbL" value="${esc(o[p])}" placeholder="https://" inputmode="url" autocapitalize="off" autocorrect="off"></label>
   <div class="btns" style="justify-content:flex-end;flex-wrap:wrap"><button class="btn" data-act="pubPaste">Paste</button>${isUrl(o[p])?`<a class="btn" href="${esc(o[p])}" target="_blank" rel="noopener">${IC.ext}Buka</a>`:''}<button class="btn" data-act="closeModal">Batal</button><button class="btn solid tab" data-act="pubLinkSave" data-id="${esc(e.key)}" data-x="${esc(x)}">Simpan</button></div>`,TAB.published.c)};
A.pubPaste=async()=>{try{const t=await navigator.clipboard.readText();const i=$('#pbL');if(i&&t)i.value=pickUrl(t)||t.trim()}catch(e){toast('Tekan lama dalam kotak, pilih Paste')}};
A.pubLinkSave=async el=>{const e=pubEntry(el.dataset.id);if(!e)return;if(!MCP){toast('Sheet belum bersambung');return}const x=el.dataset.x,p=x.split('|')[2],r=pubRowOf(e,x);if(!r)return;
  const raw=($('#pbL')||{}).value||'',v=pickUrl(raw)||raw.trim();if(v&&!isUrl(v)){toast('Link mesti mula https://');return}
  const o=subParse(r.sub);if(v===o[p]){closeModal();return}o[p]=v;const txt=subText(o),non=r.tab==='NON',rw=non?sheetRaw.NON:sheetRaw.PRODUCTS;el.disabled=true;el.innerHTML='<i class="spin"></i>Simpan';
  try{await rowSave1(r.tab,r.row,[[non?14:17,[txt]]]);if(rw){const a=rw[r.row-1]=(rw[r.row-1]||[]).slice();a[non?13:16]=txt}closeModal();render(true);toast('Link '+p+' disimpan dalam Sheet')}
  catch(err){el.disabled=false;el.textContent='Simpan';toast(sheetErrText(err.code))}};
/* Pilih / tukar folder footage untuk satu produk published */
A.pubFolder=el=>{const e=pubEntry(el.dataset.id);if(!e)return;modal(`<h2>Folder footage</h2><p class="meta">${esc(e.name)}</p>
  <label class="f"><span>Folder dalam CLAUDE EDITS</span>${fuSel('pbF',pubFolderKey(e),false,e.name)}</label><p class="meta">Footage yang dishoot sekali untuk banyak video (cth GENTING): pilih folder yang sama untuk setiap produk.</p>
  <div class="btns" style="justify-content:flex-end"><button class="btn" data-act="closeModal">Batal</button><button class="btn solid tab" data-act="pubFolderSave" data-id="${esc(e.key)}"${el.dataset.x?' data-x="1"':''}>Simpan</button></div>`,TAB.published.c)};
A.pubFolderSave=el=>{const v=($('#pbF')||{}).value||'';if(!v){toast('Pilih folder dulu');return}const m=Object.assign({},S.sync.pubfoot||{},{[el.dataset.id]:v});S.sync.pubfoot=m;saveDoc('sync/pubfoot',m);closeModal();
  if(el.dataset.x)A.pubStart(el);else{render(true);toast('Folder footage disimpan')}};
/* START EDIT: buat kad "video baru" dalam tab Edit (koleksi redo). Tiada sesi Claude dibuka di sini. */
const redoTracker=x=>S.editor.find(t=>t.folder===x.folder+'#r'+x.n)||null;
const redoDone=x=>{const t=redoTracker(x);return !!(t&&edDone(t))};
A.pubStart=el=>{const e=pubEntry(el.dataset.id);if(!e)return;const key=pubFolderKey(e);
  if(!key){toast('Pilih folder footage dulu');A.pubFolder({dataset:{id:e.key,x:'1'}});return}
  const n=Math.max(e.vids,...S.redo.filter(x=>x.pubKey===e.key).map(x=>x.n||0))+1;
  save('redo',{id:'r'+uid(),title:e.name,folder:key,n,pubKey:e.key,kind:pubKind(e),at:Date.now()});
  toast('Video baru #'+n+' masuk tab Edit. Tekan EDIT NOW di sana');location.hash='#to-edit'};

/* ---------- RAW FOOTAGE (2026-11-25, Mira: "Ya auto buang") ----------
   App tulis pelan `sync/rawplan` {folders:{<kunci folder>:{since, hold, names}}}: hanya folder yang SEMUA produknya dah published.
   Mac mini (rawfoot.py) salin video ke PERTAMA › WORK 2026 › CLAUDE EDITS, buang dari Mac sebaik salinan disahkan (KEEP_DAYS 0, 4 Dis), dan tulis
   status `sync/rawfoot`. `hold` = footage masih diguna (kad Shoot / Edit / Video baru), kiraan berhenti. `sync/rawhold` = masa tamat "Tahan 7 hari". */
/* 4 Dis 2026 (Mira): raw pindah ke PERTAMA SEBAIK semua video projek siap render final (tak tunggu post / 30 hari).
   Dulu regex hanya terima folder lama 20–49, jadi sejak folder jadi 01–04 (29 Nov) tiada satu projek pun dihantar. */
/* 7 Dis 2026: + 05. CREATIVE. Folder "POV ..." dikecualikan: klipnya salinan raw yang asalnya dah di PERTAMA. */
const RAWKEY=/^(0[1-5]|[2-4]\d)\. [^\/]+\/(?!POV )[^\/]+$/;
const edFin=t=>edMulti(t)?((edParts(t).length||t.finals)?edFinN(t)>=edTot(t):!!(t.final||/siap/i.test(t.status||''))):!!(t.final||/siap/i.test(t.status||''));
function rawPlan(){const sv=sheetView();if(!sv||!S.sync.toedit)return null;const by={},old=((S.sync.rawplan||{}).folders)||{},hd=S.sync.rawhold||{};
  const mk=key=>by[key]||(by[key]={names:[],since:0,open:false});
  publishedEntries(sv).filter(e=>e.groups.some(g=>g.tab==='PRODUCTS'||g.tab==='NON')).forEach(e=>{const key=pubFolderKey(e);if(!key||!RAWKEY.test(key))return;
    const o=mk(key);o.names.push(e.name);if(e.vids<e.total)o.open=true;
    pubRows(e).forEach(r=>{const t=r.sch&&r.sch.date?Date.parse(r.sch.date+'T00:00:00'):0;if(t>o.since)o.since=t})});
  S.editor.forEach(t=>{const key=t.folder;if(!key||/#r\d+$/.test(key)||!RAWKEY.test(key)||!edFin(t))return;
    const o=mk(key);if(t.name&&!o.names.includes(t.name))o.names.push(t.name);o.since=Math.max(o.since,+t.updated||0)});
  const live=new Set(toEditFolders().map(f=>f.key)),out={};
  Object.keys(by).sort().forEach(key=>{const o=by[key],[st,nm]=key.split('/');
    const hold=o.open||live.has(key)||S.redo.some(x=>x.folder===key&&!redoDone(x))||S.editor.some(t=>t.folder&&(t.folder===key||t.folder.startsWith(key+'#r'))&&!edFin(t))
      ||S.items.some(it=>['toshoot','shot','toedit'].includes(it.stage)&&(it.folder===key||(it.folder===st&&pMatch(it.title,nm))));
    out[key]={since:Math.max(o.since||(old[key]||{}).since||Date.now(),hd[key]||0),hold:!!hold,names:o.names.slice(0,12)}});
  return out}
function rawPlanSync(force){if(mode!=='live'||!DB)return;const p=rawPlan();if(!p)return;const cur=((S.sync.rawplan||{}).folders)||{};
  if(!force&&JSON.stringify(p)===JSON.stringify(cur))return;const doc={folders:p,updated:Date.now()};S.sync.rawplan=doc;saveDoc('sync/rawplan',doc)}
const rawInfo=key=>(((S.sync.rawfoot||{}).folders)||{})[key]||null;
function rawCopy(key){const c=(S.sync.rawfoot||{}).copy||{};return c.running&&c.key===key?c:null}
function rawBar(key){const r=rawInfo(key);if(!r||r.state==='none')return '';const keep=Math.max(7,(S.sync.rawfoot||{}).keepDays||0),c=rawCopy(key);
  const pill=(t,col)=>`<span class="pill" style="--pc:${col}">${t}</span>`,HD=pill('Dalam Hard Disk','#5A8FB5');
  const prog=c?`<div class="stbar" style="--c:var(--warn)"><div class="stt"><span><i class="spin"></i> ${c.kind==='back'?'Salin balik dari PERTAMA':'Salin ke PERTAMA'} (${c.done}/${c.total})</span><span>${c.total?Math.round(c.done/c.total*100):0}%</span></div><div class="stg"><i style="width:${Math.max(3,c.total?c.done/c.total*100:5)}%"></i></div></div>`:'';
  if(r.state==='hdonly')return `<div class="rwb">${HD}<span class="meta">${r.gone} video · dah dibuang dari Mac</span></div>${prog}`;
  if(r.state==='wait')return `<div class="rwb">${pill('Waiting to transfer','var(--warn)')}<span class="meta">${r.disk}/${r.n} video dalam PERTAMA · Mac tak buang selagi belum disalin</span></div>${prog}`;
  const col=r.left<=5?'var(--bad)':r.left<=12?'var(--warn)':'var(--ok)';
  return `<div class="rwb">${HD}<span class="meta">${r.n} video disalin</span></div>${r.hold?`<p class="meta rwh">Kiraan berhenti: footage ni masih diguna.</p>`:`<div class="stbar" style="--c:${col}"><div class="stt"><span>${r.left?'Ditahan di Mac':'Dibuang dari Mac'}</span><span>${r.left?r.left+' hari':'sekejap lagi'}</span></div><div class="stg"><i style="width:${Math.max(3,Math.round(r.left/keep*100))}%"></i></div></div>`}${prog}`}
/* Footage library › Lokasi: satu folder untuk satu kumpulan, dengan semua produk yang lahir darinya */
function rawGroups(){const R=S.sync.rawfoot||{},F=R.folders||{},keys=Object.keys(F).filter(k=>F[k].state!=='none').sort();if(!keys.length)return '';
  return `<div class="card glass rwg" style="margin-bottom:14px"><p class="eyebrow" style="margin:0">Raw footage projek siap edit · ${keys.length}</p>
    <p class="meta" style="margin:4px 0 0">Sebaik semua video projek siap render final, raw disalin ke PERTAMA › WORK 2026 › CLAUDE EDITS (folder sama macam Mac) dan terus dibuang dari Mac bila salinan disahkan. ${R.mounted?'PERTAMA disambung.':'PERTAMA belum disambung.'}</p>
    ${keys.map(k=>{const r=F[k];const busy=(R.copy||{}).running;return `<div class="rwf"><strong>${esc(folderLabel(k))}</strong><span class="meta">${r.state==='hdonly'?r.gone:r.n} video · ${gb(r.state==='hdonly'?r.goneSize:r.size)}${(r.names||[]).length?' · untuk '+esc(r.names.join(', ')):''}</span>${rawBar(k)}
      <div class="btns rwa">${r.state==='wait'?`<button class="btn sm" data-act="rawNow"${R.mounted&&!busy?'':' disabled'}>${R.mounted?'Simpan ke PERTAMA sekarang':'Sambung PERTAMA dulu'}</button>`:''}${(r.state==='hd'||r.state==='wait')&&!r.hold?`<button class="btn sm" data-act="rawHold" data-id="${esc(k)}">Tahan 7 hari</button>`:''}${r.state==='hdonly'?rawBackBtn(k):''}${tok(0)}</div></div>`}).join('')}</div>`}
function rawBackBtn(key){const r=rawInfo(key),R=S.sync.rawfoot||{},c=rawCopy(key);
  if(c)return `<button class="btn sm st-run edgo" disabled><i class="spin"></i>Salin balik ${c.total?Math.round(c.done/c.total*100):0}%</button>`;
  if(!r||r.state!=='hdonly')return `<button class="btn sm edgo" disabled>Footage tiada di Mac mini</button>`;
  return R.mounted?`<button class="btn sm solid tab edgo" data-act="rawBack" data-id="${esc(key)}"${(R.copy||{}).running?' disabled':''}>Salin balik dari PERTAMA</button>`:`<button class="btn sm edgo" disabled>Sambung PERTAMA dulu</button>`}
A.rawNow=async el=>{el.disabled=true;try{await studioJob('raw_now',{},2*60000);toast('Mac mini mula salin ke PERTAMA. Peratus naik di sini')}catch(e){el.disabled=false;toast(String((e&&(e.message||e.code))||'Mac mini tak jawab').slice(0,90))}};
A.rawHold=el=>{const k=el.dataset.id,m=Object.assign({},S.sync.rawhold||{},{[k]:Date.now()+7*DAY});S.sync.rawhold=m;saveDoc('sync/rawhold',m);rawPlanSync(true);render(true);toast('Raw ditahan di Mac 7 hari lagi')};
A.rawBack=async el=>{el.disabled=true;try{await studioJob('raw_back',{key:el.dataset.id},2*60000);toast('Mac mini salin balik dari PERTAMA. EDIT NOW keluar bila siap')}catch(e){el.disabled=false;toast(String((e&&(e.message||e.code))||'Mac mini tak jawab').slice(0,90))}};

/* ---------- CAROUSEL gambar 3:4 (2026-11-25, Mira) ----------
   Butang ＋ Carousel pada kad Published. Mac mini (carousel.py) kumpul gambar + frame paling tajam setiap video (0 token),
   Mira ketik ikut turutan slide, isi teks (sendiri / caption video / Claude Sonnet L), Mac mini render 1080x1440 + watermark
   ke 00. SIAP POST/<nama> carousel dan Drive. Siap = keluar dalam To Publish sampai ditanda Posted. Doc `carousel/<id>`. */
const TOK_CAR=6000;
const carFold=id=>'https://drive.google.com/drive/folders/'+encodeURIComponent(id);
A.carNew=el=>{const e=pubEntry(el.dataset.id);if(!e)return;const key=pubFolderKey(e);if(!key){toast('Pilih folder footage dulu');A.pubFolder({dataset:{id:e.key}});return}
  if(!folderInfo(key)){toast('Footage tiada di Mac mini. Salin balik dari PERTAMA dulu');return}
  const cur=S.carousel.find(c=>c.pubKey===e.key&&!c.posted&&c.status!=='siap');if(cur){carOpen(cur.id);return}
  const d=save('carousel',{id:'c'+uid(),title:e.name,folder:key,pubKey:e.key,status:'scan',pct:3,msg:'Menunggu Mac mini',picks:[],texts:[],caption:''});carOpen(d.id);
  studioJob('car_scan',{id:d.id},3*60000).catch(x=>save('carousel',Object.assign({},get('carousel',d.id),{status:'error',msg:'Mac mini tak jawab. Semak Mac mini hidup.'})))};
function carOpen(id){const d=get('carousel',id);ui.carOpen=id;ui.car={step:1,f:'',picks:(d.picks||[]).slice(),texts:(d.texts||[]).slice(),caption:d.caption||''};if(location.hash!=='#published')location.hash='#published';else render(true);window.scrollTo(0,0)}
A.carOpen=el=>carOpen(el.dataset.id);
A.carBack=()=>{carKeep();ui.carOpen=null;render(true)};
function carKeep(){const c=ui.car;if(!c)return;c.picks.forEach((p,k)=>{const i=document.getElementById('carT'+k);if(i)c.texts[k]=i.value});const t=document.getElementById('carCap');if(t)c.caption=t.value}
const carSave=(d,o)=>save('carousel',Object.assign({},d,{picks:ui.car.picks.slice(),texts:ui.car.picks.map((p,k)=>ui.car.texts[k]||''),caption:ui.car.caption||''},o||{}));
function carView(d){carKeep();const c=ui.car||(ui.car={step:1,f:'',picks:[],texts:[],caption:''});const by={};(d.cands||[]).forEach(x=>by[x.i]=x);
  const top=`<div class="head"><div><p class="eyebrow">Carousel · 3:4 · 1080×1440</p><h1>${esc(d.title||'Carousel')}</h1></div><div class="btns"><button class="btn sm" data-act="carBack">‹ Kembali</button></div></div>`;
  const bar=(t,p)=>`<div class="card glass"><div class="stbar" style="--c:var(--c)"><div class="stt"><span><i class="spin"></i> ${esc(t)}</span><span>${Math.round(p||0)}%</span></div><div class="stg"><i style="width:${Math.max(3,p||0)}%"></i></div></div><p class="meta" style="margin:8px 0 0">Boleh tutup app. Mac mini teruskan sendiri.</p></div>`;
  if(d.status==='scan'||d.status==='make'){const stale=Date.now()-(d.updated||0)>20*60000;return top+bar(d.msg||(d.status==='scan'?'Kumpul gambar':'Susun slide'),d.pct)+(stale?`<div class="btns" style="margin-top:10px"><button class="btn sm" data-act="carRetry" data-id="${esc(d.id)}">Cuba lagi</button><button class="btn sm bad" data-act="carDel" data-id="${esc(d.id)}">Buang</button></div>`:'')}
  if(d.status==='error')return top+`<div class="card glass"><p style="margin:0;color:var(--bad)">Tak jadi: ${esc(d.msg||'')}</p><div class="btns" style="margin-top:10px"><button class="btn sm solid tab" data-act="carRetry" data-id="${esc(d.id)}">Cuba lagi</button><button class="btn sm bad" data-act="carDel" data-id="${esc(d.id)}">Buang</button></div></div>`;
  if(d.status==='siap'){const S2=d.slides||[];return top+`<div class="card glass"><p class="eyebrow" style="margin:0">Siap · ${S2.length} slide</p><div class="carstrip">${S2.map((id,k)=>`<a href="${esc(gyDView(id))}" target="_blank" rel="noopener"><img src="${esc(gyImg(id,400))}" alt="Slide ${k+1}" loading="lazy" referrerpolicy="no-referrer"></a>`).join('')}</div>
      <p class="meta">Fail penuh: ${esc(String(d.out||'').replace(/^(\d+)\.\s*/,'$1 · '))}. Download dari Drive untuk post.</p>
      <div class="btns" style="flex-wrap:wrap">${d.drive?`<a class="btn solid tab" href="${esc(carFold(d.drive))}" target="_blank" rel="noopener">${IC.ext}Buka folder Drive</a>`:''}${d.caption?`<button class="btn" data-act="copy" data-x="${esc(d.caption)}">Copy caption</button>`:''}<button class="btn" data-act="carPosted" data-id="${esc(d.id)}">${d.posted?'Dah posted ✓':'Tanda Posted'}</button><button class="btn icon bad" data-act="carDel" data-id="${esc(d.id)}" aria-label="Buang">${IC.trash}</button></div></div>`}
  /* pilih gambar */
  if(c.step!==2){const L=(d.cands||[]).filter(x=>!c.f||x.kind===c.f);const ni=(d.cands||[]).filter(x=>x.kind==='img').length,nv=(d.cands||[]).length-ni;
    const chip=(f,t)=>`<button type="button" class="pbf${c.f===f?' on':''}" data-act="carF" data-id="${f}">${t}</button>`;
    return top+`<div class="pbfs">${chip('','Semua · '+(d.cands||[]).length)}${chip('img','Gambar · '+ni)}${chip('vid','Dari video · '+nv)}</div>
      <p class="meta" style="margin:0 0 8px">Ketik ikut turutan slide. Ketik sekali lagi untuk buang.</p>
      <div class="cargrid">${L.map(x=>{const k=c.picks.indexOf(x.i);return `<button type="button" class="carth${k>=0?' on':''}" data-act="carPick" data-id="${x.i}" aria-pressed="${k>=0}" aria-label="${x.kind==='img'?'Gambar':'Frame video'} ${esc(x.src)}"><img src="${esc(gyImg(x.thumb,400))}" alt="" loading="lazy" referrerpolicy="no-referrer">${k>=0?`<b class="carn">${k+1}</b>`:''}${x.kind==='vid'?'<i>▶</i>':''}</button>`}).join('')}</div>
      <div class="carbar"><span class="meta">${c.picks.length} dipilih · cadangan 6 hingga 10 ${tok(0)}</span><button class="btn solid tab" data-act="carNext"${c.picks.length>=2?'':' disabled'}>Seterusnya${IC.next}</button></div>`}
  /* teks slide */
  return top+`<div class="card glass"><p class="eyebrow" style="margin:0 0 8px">Teks slide (boleh kosong)</p>
    ${c.picks.map((i,k)=>`<div class="carrow"><img src="${esc(gyImg((by[i]||{}).thumb,200))}" alt="" referrerpolicy="no-referrer"><b>${k+1}</b><input class="inp" id="carT${k}" value="${esc(c.texts[k]||'')}" maxlength="120" aria-label="Teks slide ${k+1}" placeholder="${k===0?'Hook: buat orang swipe':'Satu point'}"></div>`).join('')}
    <label class="f" style="margin-top:10px"><span>Caption posting</span><textarea class="inp" id="carCap" rows="4">${esc(c.caption||'')}</textarea></label>
    <div class="btns carfx"><button class="btn sm" data-act="carCapUse" data-id="${esc(d.id)}">Guna caption video</button>${tok(0)}</div>
    <div class="btns carfx"><button class="btn sm" data-act="carText" data-id="${esc(d.id)}"${ui.carBusy?' disabled':''}>${ui.carBusy?'<i class="spin"></i>Claude menulis':'Claude tulis teks + caption'}</button>${tok(TOK_CAR,'tanpa tengok gambar; guna caption / nota','Sonnet L')}</div></div>
    <div class="carbar"><button class="btn" data-act="carStep1">‹ Tukar gambar</button><button class="btn solid tab" data-act="carMake" data-id="${esc(d.id)}">Buat carousel</button></div>`}
A.carF=el=>{ui.car.f=el.dataset.id;render(true)};
A.carPick=el=>{const i=+el.dataset.id,c=ui.car,k=c.picks.indexOf(i);if(k>=0){c.picks.splice(k,1);c.texts.splice(k,1)}else{if(c.picks.length>=20){toast('Paling banyak 20 slide');return}c.picks.push(i);c.texts[c.picks.length-1]=''}render(true)};
A.carNext=()=>{ui.car.step=2;carSave(get('carousel',ui.carOpen));window.scrollTo(0,0)};
A.carStep1=()=>{carKeep();ui.car.step=1;render(true)};
A.carCapUse=el=>{carKeep();const d=get('carousel',el.dataset.id),e=pubEntry(d.pubKey),r=e&&pubRows(e)[0];if(!r||!r.caption){toast('Tiada caption video dalam Sheet');return}ui.car.caption=String(r.caption);render(true);toast('Caption video dimasukkan')};
A.carText=async el=>{carKeep();const d=carSave(get('carousel',el.dataset.id));const e=pubEntry(d.pubKey),r=e&&pubRows(e)[0];ui.carBusy=1;render(true);
  try{const o=await studioJob('car_text',{id:d.id,src:ui.car.caption||(r&&r.caption)||''},4*60000);const n=get('carousel',d.id)||{};ui.car.texts=((o&&o.texts)||n.texts||[]).slice();if(n.caption)ui.car.caption=n.caption;toast('Teks siap. Semak dan ubah kalau perlu')}
  catch(x){toast('Claude tak jawab: '+String((x&&(x.message||x.code))||'').slice(0,80))}finally{ui.carBusy=0;const cap=document.getElementById('carCap');if(cap)cap.value=ui.car.caption||'';ui.car.picks.forEach((p,k)=>{const i=document.getElementById('carT'+k);if(i)i.value=ui.car.texts[k]||''});render(true)}};
A.carMake=el=>{carKeep();const d=carSave(get('carousel',el.dataset.id),{status:'make',pct:3,msg:'Menunggu Mac mini'});
  studioJob('car_make',{id:d.id},3*60000).catch(x=>save('carousel',Object.assign({},get('carousel',d.id),{status:'error',step:'make',msg:'Mac mini tak jawab. Semak Mac mini hidup.'})))};
A.carRetry=el=>{const d=get('carousel',el.dataset.id);const mk=d.step==='make'||d.status==='make';save('carousel',Object.assign({},d,{status:mk?'make':'scan',step:'',pct:3,msg:'Menunggu Mac mini'}));
  studioJob(mk?'car_make':'car_scan',{id:d.id},3*60000).catch(()=>toast('Mac mini tak jawab'))};
A.carDel=el=>{const d=get('carousel',el.dataset.id);confirmBox('Buang carousel "'+(d.title||'')+'" dari senarai? Fail yang dah dibuat tak dipadam.',()=>{if(ui.carOpen===d.id)ui.carOpen=null;del('carousel',d.id);toast('Dibuang dari senarai')},'Ya, buang')};
A.carPosted=el=>{const d=get('carousel',el.dataset.id);save('carousel',Object.assign({},d,{posted:d.posted?0:Date.now()}));toast(d.posted?'Tanda Posted dibuang':'Ditanda Posted')};
/* To Publish: carousel yang siap dan belum posted, di bawah senarai video */
function carReadyBox(){const L=S.carousel.filter(c=>c.status==='siap'&&!c.posted).sort((a,b)=>(b.doneAt||0)-(a.doneAt||0));if(!L.length)return '';
  return `<div class="card glass carbox"><p class="eyebrow" style="margin:0">Carousel untuk post · ${L.length}</p>${L.map(d=>`<div class="carit"><div class="carstrip sm">${(d.slides||[]).slice(0,5).map(id=>`<img src="${esc(gyImg(id,200))}" alt="" loading="lazy" referrerpolicy="no-referrer">`).join('')}</div>
    <strong>${esc(d.title||'Carousel')}</strong><span class="meta">${(d.slides||[]).length} slide · gambar 3:4</span>
    <div class="btns" style="flex-wrap:wrap;margin-top:6px">${d.drive?`<a class="btn sm solid tab" href="${esc(carFold(d.drive))}" target="_blank" rel="noopener">${IC.ext}Drive</a>`:''}${d.caption?`<button class="btn sm" data-act="copy" data-x="${esc(d.caption)}">Copy caption</button>`:''}<button class="btn sm" data-act="carOpen" data-id="${esc(d.id)}">Lihat</button><button class="btn sm st-done" data-act="carPosted" data-id="${esc(d.id)}">Posted</button></div></div>`).join('')}</div>`}
{const prevReady=V.ready;V.ready=()=>prevReady()+carReadyBox()}   /* 27 Nov: posting gambar di bawah Reels (Mira), bukan paling atas */
