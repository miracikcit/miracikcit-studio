/* ---------- STORIES (8 Dis 2026, Mira lulus lakaran https://claude.ai/artifact/F8DB1ojBprzaXere7wPwLF v7) ----------
   12 Dis 2026 (Mira, lakaran https://claude.ai/artifact/4R1j3P4S4DFNu72AMBbqRR): creative = @miracikcit, hard sell = @miracikcitjuga SAHAJA, DUA giliran asing (setiap akaun satu set sehari).
   Set auto Mac mini (d.auto, item.blank = gambar kosong) dibuka dan diluluskan dalam Photo Editor (stphoto.js); kad post pendek (satu butang Save / Share).
   Koleksi `stories`, st: buat (sesi Claude) → semak (Mira approve) → ok (bank) → posted | buang.
   creative = klip 10-15 s tanpa tulisan + gambar dengan satu ayat (18 Dis: dipilih sesi START One Shoot); hardsell = gambar + ayat hook skrip + link produk dalam kad. Enjin: mac-mini/stories.py auto (0 token).
   18 Dis 2026 (Mira lulus lakaran CpJhL7pDUp3Q5tqo9LAc9n): SATU jalan. Buat = Start One Shoot (atau Enhance hard sell / Make Story from a project), Edit = Photo Editor (Edit Stories,
   Change photo), Post = To Publish › Today. Kad Bank › Stories, butang Make Stories lama + "Change scene / line" (sesi Claude story_go) DIBUANG: jangan bina balik.
   Hari post dikira dalam app (stPlan, 0 token): satu set sehari, gilir creative / hard sell; bank lebih 7 set = dua sehari.
   `stories/_set` = {auto, want}: auto hidup (hanya bila auto===true, 10 Dis) = Mac mini buka SATU sesi sehari (8–10 malam) bila bank bawah 3 set; want = video tanpa Stories ikut turutan. */
const stAll=()=>(S.stories||[]).filter(d=>d&&d.id&&d.id[0]!=='_'&&d.src);
const stBy=(...s)=>stAll().filter(d=>s.includes(d.st));
const stSet=()=>get('stories','_set')||{id:'_set'};
const stAuto=()=>stSet().auto===true;   /* 10 Dis: sama dengan stories.py quick (`not st.get("auto")` = OFF bila tiada); dulu app kata ON bila medan tiada */
const stKind=d=>d.kind==='creative'?'Creative':'Hard sell';
/* Fasa 4 (11 Dis 2026, Mira): Story GAMBAR (hard sell, atau semua item gambar) diluluskan dan disimpan di tab Photo (threads.js pp2*), bukan lagi dalam Bank › Stories.
   Hari post tetap dikira stPlan dan kotak Stories dalam To Publish › Today kekal satu-satunya senarai post harian. */
/* 12 Dis 2026 (Mira, lakaran SvpgyrsQbSJwCiM9TMTuEN): tab Photo jadi Photo & Stories, SEMUA set (gambar, klip, campur) diurus di sana; Bank › Stories tinggal kad penunjuk. */
const stIsPh=d=>!!d;
const stTitle=d=>String(d.hook||d.name||d.src||'').replace(/\.(mp4|mov|m4v)$/i,'').replace(/[_-]+/g,' ');
const stView=id=>'https://drive.google.com/file/d/'+encodeURIComponent(id)+'/view';
const stItemL=(d,it,i)=>it.type==='photo'?`Photo ${i+1}`:`Clip ${i+1}${it.dur?' · '+Math.round(it.dur)+' s':''}`;
/* jadual: set posted hari ni dulu, kemudian bank ok bergilir jenis */
const stAccOf=d=>d&&d.kind==='hardsell'?'miracikcitjuga':'miracikcit';
const stEditable=d=>!!d&&!['posted','buang','buat'].includes(d.st)&&!d.ovBusy&&(d.items||[]).length>0&&(d.items||[]).every(it=>(it.type==='photo'||it.type==='clip')&&(it.blank||it.drive));   /* 12 Dis: set lama (tiada blank) dibuka guna fail sedia ada; klip = tulisan + sticker, Mac mini cantum masa Approve */
/* 18 Dis 2026 (pelan Stories One Shoot Fasa 1): set yang failnya dah dikosongkan sweep (`cleared`) atau tiada item TAK masuk giliran (Genting Awana 5 masuk semula 16 Dis lepas tick dibuang) */
const stLive=d=>!!d&&!d.cleared&&(d.items||[]).length>0;
function stPlan(){const td=ymd(nowMY()),out=[];
  [1,0].forEach(c=>{const isK=d=>(d.kind==='creative')===!!c;const P=stAll().filter(d=>d.st==='posted'&&isK(d)&&ymd(new Date(d.postedAt||0))===td);P.forEach(d=>out.push({d,date:td,done:1}));
    let day=P.length?addDays(td,1):td;stBy('ok').filter(isK).filter(stLive).sort((a,b)=>(a.okAt||0)-(b.okAt||0)).forEach(d=>{out.push({d,date:day});day=addDays(day,1)})});
  return out.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0)}
const stToday=()=>{const td=ymd(nowMY());return stPlan().filter(o=>o.date===td)};

/* ----- ambil fail (klip / gambar) ke phone dan kongsi ----- */
const STV={};
/* 13 Dis: salinan dalam phone hanya sah kalau dari fail Drive yang SAMA. Set yang dah diedit (fail baru) = ambil semula, jangan kongsi klip lama */
const stV=(d,it)=>{const q=STV[d.id+'|'+it.k];return q&&(!q.drv||q.drv===it.drive)?q:{}};
const stPhone=()=>typeof trPhone==='function'&&trPhone()&&typeof trLive==='function'&&trLive();
async function stFetch(key,it){if(STV[key]&&STV[key].drv&&STV[key].drv!==it.drive&&!STV[key].busy)delete STV[key];const q=STV[key]=STV[key]||{};if(q.busy||q.file)return;Object.assign(q,{busy:1,err:0,pct:0,drv:it.drive});stPaint(key);
  try{if(it.type==='photo'){try{const r=await fetch('https://lh3.googleusercontent.com/d/'+encodeURIComponent(it.drive)+'=w1080',{referrerPolicy:'no-referrer'});if(r.ok){const b=await r.blob();if(b.size>3000&&/^image\//.test(b.type)){q.file=new File([b],(it.name||'story.jpg').replace(/\.\w+$/,'')+'.jpg',{type:'image/jpeg'});q.pct=100}}}catch(e){}}
    if(!q.file){const one=async(st,len)=>{for(let n=0;;n++){try{return await studioChunk(it.drive,st,len)}catch(e){if(n>=2)throw e;await new Promise(r=>setTimeout(r,1500))}}};
    const dec=j=>{const bin=atob(j.b64||'');const a=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);return a};
    const L=5000000;let total=+it.size||0;const parts=[];let got=0;
    if(!total){total=+(await one(0,2)).total||0}if(!total)throw new Error('empty');
    for(let st=0;st<total;st+=L){const j=await one(st,L);const a=dec(j);parts.push(a);got+=a.length;q.pct=Math.min(99,Math.round(got/total*100));stPaint(key)}
    const photo=it.type==='photo';const b=new Blob(parts,{type:photo?'image/jpeg':'video/mp4'});if(b.size!==total)throw new Error('short');
    q.file=new File([b],it.name||(photo?'story.jpg':'story.mp4'),{type:b.type});q.pct=100}}
  catch(e){q.err=1}
  q.busy=0;if(['ready','threads'].includes(location.hash.replace('#','')))(typeof renderSoon==='function'?renderSoon():render(true))}
function stPaint(key){document.querySelectorAll('[data-stv]').forEach(b=>{if(b.dataset.stv===key){const q=STV[key]||{};b.classList.add('ldbar');b.style.setProperty('--p',(q.pct||0)+'%');b.innerHTML='<i class="spin"></i>'+(q.pct||0)+'%'}});
  const id=String(key).split('|')[0],d=get('stories',id);if(d)document.querySelectorAll('[data-stall]').forEach(b=>{if(b.dataset.stall===id){const pc=stAllPct(d);b.style.setProperty('--p',pc+'%');b.innerHTML='<i class="spin"></i>Saving '+pc+'%'}})}
const stAllPct=d=>{const its=(d.items||[]).filter(it=>it.drive);return its.length?Math.round(its.reduce((n,it)=>{const q=stV(d,it);return n+(q.file?100:q.pct||0)},0)/its.length):0};
/* 12 Dis: SATU butang untuk semua fail set (Save N → bar % → Share N) */
/* 12 Dis: klip menunggu tulisan dicantum Mac mini (item.ov belum = ovDone). Sementara tu jangan Save / Share klip lama */
const stOvPend=d=>(d.items||[]).some(it=>it.ov&&it.ov!==it.ovDone);
function stAllBtn(d){if(stOvPend(d)){const run=d.ovBusy&&!d.ovErr&&Date.now()-d.ovBusy<20*60000;
    return run?`<span class="meta"><i class="spin"></i> Mac mini is putting your text on the clip…</span>`:`<span class="meta" style="color:var(--bad)">Your text is not on the clip yet${d.ovErr?': '+esc(String(d.ovErr).slice(0,90)):''}</span> <button type="button" class="btn sm" data-act="stOvRetry" data-id="${esc(d.id)}">Try again</button>`}const its=(d.items||[]).filter(it=>it.drive),n=its.length,w=its.every(it=>it.type==='photo')?'photo':'clip',lab=n+' '+w+(n===1?'':'s'),a=`data-id="${esc(d.id)}"`;
  if(!n)return `<button type="button" class="btn sm" disabled>No file yet</button>`;
  if(!stPhone())return `<a class="btn sm" href="${esc(stView(its[0].drive))}" target="_blank" rel="noopener">Open in Drive</a>`;
  const Q=its.map(it=>stV(d,it)),busy=Q.some(q=>q.busy);
  if(Q.every(q=>q.file))return `<button type="button" class="btn sm solid tab" data-act="stShareAll" ${a}>Share ${lab}</button>`;
  if(busy){const pc=stAllPct(d);return `<button type="button" class="btn sm ldbar" style="--p:${pc}%" disabled data-stall="${esc(d.id)}"><i class="spin"></i>Saving ${pc}%</button>`}
  return `<button type="button" class="btn sm" data-act="stGetAll" ${a}>${Q.some(q=>q.err)?'↻ Try again':'↓ Save '+lab}</button>`}
A.stShareAll=async el=>{const d=get('stories',el.dataset.id);if(!d)return;const fs=(d.items||[]).map(it=>stV(d,it).file).filter(Boolean);if(!fs.length){render(true);return}const x={files:fs};
  if(!navigator.canShare||!navigator.canShare(x)){toast('This phone cannot share these files. Update iOS');return}
  try{await navigator.share(x);toast('Save Images, or choose Instagram / Facebook › Story')}catch(e){toast(e&&e.name==='AbortError'?'Cancelled':'Could not open the share sheet. Try again')}};
A.stLink=el=>{modal(`<h2>Product link</h2><p class="meta">Hard sell Stories need the product link.</p><input class="inp" id="stLkNew" placeholder="Paste the product link here" inputmode="url"><div class="btns" style="justify-content:space-between;margin-top:14px"><button class="btn" data-act="closeModal">Cancel</button><button class="btn solid tab" data-act="stLinkSave" data-id="${esc(el.dataset.id)}" data-x="${esc(el.dataset.x||'')}">Save</button></div>`);const n=$('#stLkNew');n&&n.focus()};
A.stLinkSave=el=>{const d=get('stories',el.dataset.id),n=$('#stLkNew'),u=String(n&&n.value||'').trim();if(!d)return;if(!/^https?:\/\/\S+\.\S+/.test(u)){toast('Paste a full link (https://…)');return}
  save('stories',Object.assign({},d,{link:u}));if(typeof A.closeModal==='function')A.closeModal();toast('Link saved');if(el.dataset.x==='ap'&&typeof A.stApprove==='function')A.stApprove();else if(el.dataset.x==='ok')A.stOk({dataset:{id:d.id}})};
function stShareBtn(d,it,i){const key=d.id+'|'+it.k,q=stV(d,it),lbl=it.type==='photo'?'Share photo':'Share clip';const a=`data-id="${esc(d.id)}" data-k="${esc(it.k)}"`;
  if(!it.drive)return `<button type="button" class="rpb wait" disabled>No file</button>`;
  if(!stPhone())return `<a class="rpb ig" href="${esc(stView(it.drive))}" target="_blank" rel="noopener">Open</a>`;
  if(q.file)return `<button type="button" class="rpb ig" data-act="stShare" ${a}>${lbl}</button>`;
  if(q.busy)return `<button type="button" class="rpb wait ldbar" style="--p:${q.pct||0}%" disabled data-stv="${esc(key)}"><i class="spin"></i>${q.pct||0}%</button>`;
  return `<button type="button" class="rpb wait" data-act="stGet" ${a}>${q.err?'↻ Retry':'↓ Get'}</button>`}
A.stGet=el=>{const d=get('stories',el.dataset.id),it=d&&(d.items||[]).find(x=>x.k===el.dataset.k);if(it){stFetch(d.id+'|'+it.k,it);render(true)}};
A.stGetAll=el=>{const d=get('stories',el.dataset.id);if(d)(d.items||[]).forEach(it=>{if(it.drive)stFetch(d.id+'|'+it.k,it)});render(true)};
A.stShare=async el=>{const d0=get('stories',el.dataset.id),i0=d0&&(d0.items||[]).find(x=>x.k===el.dataset.k),q=i0&&stV(d0,i0);if(!q||!q.file){render(true);return}const x={files:[q.file]};
  if(!navigator.canShare(x)){toast('This phone cannot share this file. Update iOS');return}
  try{await navigator.share(x);toast('In Instagram / Facebook: choose Story')}catch(e){toast(e&&e.name==='AbortError'?'Cancelled':'Could not open the share sheet. Try again')}};
A.stTick=el=>{const d=get('stories',el.dataset.id);if(!d)return;if(d.cleared&&d.st==='posted'){toast('This set was posted and its files are cleared');return}const k=el.dataset.x,p=Object.assign({},d.p||{});if(p[k])delete p[k];else p[k]=Date.now();
  const all=!!(p.ig&&p.fb);save('stories',Object.assign({},d,{p},all?{st:'posted',postedAt:Date.now()}:d.st==='posted'?{st:'ok',postedAt:0}:{}));if(all)toast('Stories posted ✓')};

/* ----- kad ----- */
function stThumbs(d){return `<div class="stth">${(d.items||[]).map((it,i)=>it.drive?`<a href="${esc(stView(it.drive))}" target="_blank" rel="noopener" aria-label="Open ${stItemL(d,it,i)}"><img src="https://drive.google.com/thumbnail?id=${encodeURIComponent(it.drive)}&sz=w240" alt="" loading="lazy" onerror="this.style.visibility='hidden'"><span>${it.type==='photo'?'Photo':'▶ '+(it.dur?Math.round(it.dur)+' s':'Clip')}</span></a>`:'').join('')}</div>`}
const stLines=d=>(d.items||[]).filter(it=>it.line).map(it=>`<p class="stln">“${esc(it.line)}”</p>`).join('');
const stTagH=d=>`<i class="tptg s">STORIES</i><i class="tptg ${d.kind==='creative'?'c':'h'}">${d.kind==='creative'?'CREATIVE':'HARD SELL'}</i>`;
/* kad post (Today) */
function stPostCard(o){const d=o.d,p=d.p||{},jk='story:'+d.id;
  const tick=(k,l)=>`<button type="button" class="rpb ${k}${p[k]?' on':''}" data-act="stTick" data-id="${esc(d.id)}" data-x="${k}" aria-pressed="${!!p[k]}">${p[k]?'✓ ':''}${l}</button>`;
  return `<details class="tyr${o.done?' fin':''}" data-td="st-${esc(d.id)}"${(ui.tdO||{})['st-'+d.id]!=null?((ui.tdO||{})['st-'+d.id]?' open':''):o.done?'':' open'}><summary><span class="tyt">9<small>PM</small></span><span class="tym"><b>${esc(stTitle(d))}</b><span>${stTagH(d)}${(d.items||[]).length} ${(d.items||[]).some(it=>it.type!=='photo')?((d.items||[]).every(it=>it.type!=='photo')?'clip':'item'):'photo'}${(d.items||[]).length===1?'':'s'}</span></span>${o.done?'<span class="tyok" aria-label="Posted">✓</span>':`<span class="hpdots"><u class="${p.ig?'on':''}" style="--pc:var(--ig)"></u><u class="${p.fb?'on':''}" style="--pc:var(--fb)"></u></span>`}</summary>
   <div class="stc" id="st-${esc(d.id)}">${stThumbs(d)}
    <div class="stbt">${stAllBtn(d)}${d.link?`<button type="button" class="btn sm shopee" data-act="copy" data-x="${esc(d.link)}">${IC.links}Copy link</button>`:d.kind==='hardsell'?`<button type="button" class="btn sm shopee" data-act="stLink" data-id="${esc(d.id)}">+ Product link</button>`:''}</div>
    <div class="rpg rp2 stpl">${tick('ig','IG Story')}${tick('fb','FB Story')}</div>${stEditable(d)?`<button type="button" class="stedl" data-act="stEdit" data-id="${esc(d.id)}">✎ Edit in Photo Editor</button>`:''}</div></details>`}
/* 10 Dis 2026: klip Stories hari ni diambil sendiri ke phone bila Today dibuka (satu demi satu), jadi butang terus jadi Share */
let stQRun=0;async function stQueue(){if(stQRun||!stPhone())return;stQRun=1;
  try{for(const o of stToday()){if(o.done||stOvPend(o.d))continue;for(const it of o.d.items||[]){const q=stV(o.d,it);if(it.drive&&!q.file&&!q.busy&&!q.err)await stFetch(o.d.id+'|'+it.k,it)}}}catch(e){}stQRun=0}
function stTodayBox(){const all=stToday();if(all.some(o=>!o.done)&&stPhone())setTimeout(stQueue,0);
  const box=h=>{const L=all.filter(o=>(o.d.kind==='hardsell')===h),left=L.filter(o=>!o.done).length;
    return `<div class="tybox ${h?'j':'m'}" id="${h?'sttodayj':'sttoday'}"><div class="tygh">${tpAcc(h?'miracikcitjuga':'miracikcit',1)}<span class="tyw">Stories · ${h?'hard sell':'creative'} · 1 set a day</span><span class="tyn${left||!L.length?'':' ok'}">${L.length?(left?left+' left':'Done ✓'):'None ready'}</span></div>
   ${L.map(stPostCard).join('')||`<div class="tyr emp"><span class="tyt">9<small>PM</small></span><span class="tym"><b>No ${h?'hard sell':'creative'} Story approved for today</b><span>open Photo &amp; Stories to approve or make one</span></span><button type="button" class="btn sm" data-act="pp2StGo" data-id="st">Open</button></div>`}</div>`};
  return box(false)+box(true)}

/* kad approve (skrin satu set dalam Photo & Stories). 18 Dis 2026: tiada lagi "Change scene / line" (sesi Claude); ubah = Edit in Photo Editor, 0 token */
function stCheckCard(d){
  return `<div class="card glass tpc stk" id="stc-${esc(d.id)}"><div class="tpv2" style="margin:0 0 4px">${stTagH(d)}<span class="meta">${esc(d.name||'')}</span></div><div class="tptitle" style="margin:0 0 6px">${esc(stTitle(d))}</div>
   ${stThumbs(d)}${stLines(d)}${d.kind==='hardsell'?`<p class="meta" style="margin:4px 0 0">${d.link?'Product link is attached to this set.':'No product link on the card yet.'}</p>`:''}
   <div class="btns" style="margin-top:10px">${stEditable(d)?`<button class="btn solid tab" data-act="stEdit" data-id="${esc(d.id)}">✎ Edit Stories</button>`:''}<button class="btn" data-act="stOk" data-id="${esc(d.id)}">✓ Approve as is</button><button class="btn" data-act="stDel" data-id="${esc(d.id)}">Discard</button></div></div>`}
A.stOk=el=>{const d=get('stories',el.dataset.id);if(!d||d.st!=='semak')return;if(d.kind==='hardsell'&&!d.link){A.stLink({dataset:{id:d.id,x:'ok'}});return}save('stories',Object.assign({},d,{st:'ok',okAt:Date.now()}));toast('Approved. Added to the Stories bank')};
A.stBack=el=>{const d=get('stories',el.dataset.id);if(!d||d.st!=='ok')return;save('stories',Object.assign({},d,{st:'semak'}));toast('Back in To approve')};
A.stDel=el=>confirmBox('Discard this Stories set? Its clips and photos are removed.',()=>{const d=get('stories',el.dataset.id);if(d)save('stories',Object.assign({},d,{st:'buang',delAt:Date.now()}))},'Yes, discard');
A.stAutoT=()=>{const s=stSet();save('stories',Object.assign({},s,{id:'_set',auto:!stAuto()}));toast(stAuto()?'Auto Stories off':'Auto Stories on')};

