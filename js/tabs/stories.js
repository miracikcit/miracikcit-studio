/* ---------- STORIES (8 Dis 2026, Mira lulus lakaran https://claude.ai/artifact/F8DB1ojBprzaXere7wPwLF v7) ----------
   12 Dis 2026 (Mira, lakaran https://claude.ai/artifact/4R1j3P4S4DFNu72AMBbqRR): creative = @miracikcit, hard sell = @miracikcitjuga SAHAJA, DUA giliran asing (setiap akaun satu set sehari).
   Set auto Mac mini (d.auto, item.blank = gambar kosong) dibuka dan diluluskan dalam Photo Editor (stphoto.js); kad post pendek (satu butang Save / Share).
   Koleksi `stories`, st: buat (sesi Claude) → semak (Mira approve) → ok (bank) → posted | buang.
   creative = klip >= 10 s tanpa tulisan; hardsell = gambar + satu ayat + link produk dalam kad. Enjin: mac-mini/stories.py (job story_go, Opus M).
   Hari post dikira dalam app (stPlan, 0 token): satu set sehari, gilir creative / hard sell; bank lebih 7 set = dua sehari.
   `stories/_set` = {auto, want}: auto hidup (hanya bila auto===true, 10 Dis) = Mac mini buka SATU sesi sehari (8–10 malam) bila bank bawah 3 set; want = video tanpa Stories ikut turutan. */
const stAll=()=>(S.stories||[]).filter(d=>d&&d.id&&d.id[0]!=='_'&&d.src);
const stBy=(...s)=>stAll().filter(d=>s.includes(d.st));
const stSet=()=>get('stories','_set')||{id:'_set'};
const stAuto=()=>stSet().auto===true;   /* 10 Dis: sama dengan stories.py quick (`not st.get("auto")` = OFF bila tiada); dulu app kata ON bila medan tiada */
const stKind=d=>d.kind==='creative'?'Creative':'Hard sell';
/* Fasa 4 (11 Dis 2026, Mira): Story GAMBAR (hard sell, atau semua item gambar) diluluskan dan disimpan di tab Photo (threads.js pp2*), bukan lagi dalam Bank › Stories.
   Hari post tetap dikira stPlan dan kotak Stories dalam To Publish › Today kekal satu-satunya senarai post harian. */
const stIsPh=d=>!!d&&(d.kind==='hardsell'||((d.items||[]).length>0&&(d.items||[]).every(it=>it.type==='photo')));
const stTitle=d=>String(d.hook||d.name||d.src||'').replace(/\.(mp4|mov|m4v)$/i,'').replace(/[_-]+/g,' ');
const stView=id=>'https://drive.google.com/file/d/'+encodeURIComponent(id)+'/view';
const stItemL=(d,it,i)=>it.type==='photo'?`Photo ${i+1}`:`Clip ${i+1}${it.dur?' · '+Math.round(it.dur)+' s':''}`;
/* jadual: set posted hari ni dulu, kemudian bank ok bergilir jenis */
const stAccOf=d=>d&&d.kind==='hardsell'?'miracikcitjuga':'miracikcit';
const stEditable=d=>!!d&&d.st!=='posted'&&d.st!=='buang'&&(d.items||[]).length>0&&(d.items||[]).every(it=>it.type==='photo'&&it.blank);
function stPlan(){const td=ymd(new Date()),out=[];
  [1,0].forEach(c=>{const isK=d=>(d.kind==='creative')===!!c;const P=stAll().filter(d=>d.st==='posted'&&isK(d)&&ymd(new Date(d.postedAt||0))===td);P.forEach(d=>out.push({d,date:td,done:1}));
    let day=P.length?addDays(td,1):td;stBy('ok').filter(isK).sort((a,b)=>(a.okAt||0)-(b.okAt||0)).forEach(d=>{out.push({d,date:day});day=addDays(day,1)})});
  return out.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0)}
const stToday=()=>{const td=ymd(new Date());return stPlan().filter(o=>o.date===td)};
/* video final yang belum ada set Stories (untuk butang Make Stories dan senarai auto) */
function stMissing(sv){if(!sv)return [];const have=new Set(stAll().map(d=>d.src));   /* set yang dibuang pun dikira: jangan buat semula sendiri */const out=[];
  sv.ready.forEach(r=>{const f=rowFile(r,sv);if(!f||!f.drive||have.has(f.name))return;have.add(f.name);
    out.push({src:f.name,kind:r.tab==='NON'?'creative':'hardsell',name:r.group.name,hook:noEmoji(String(r.caption||'').split('\n')[0]).trim().slice(0,140),link:String(r.group.shopee||''),tab:r.tab,row:r.row,mt:f.mtime||0})});
  return out.sort((a,b)=>b.mt-a.mt)}
/* tulis senarai `want` untuk Mac mini (auto harian): gilir creative / hard sell, terbaru dulu. Hanya bila berubah */
function stWantSync(sv){try{if(!freshData()||!sv)return;const M=stMissing(sv),c=M.filter(x=>x.kind==='creative'),h=M.filter(x=>x.kind==='hardsell'),w=[];
    for(let i=0;i<4;i++){if(c[i])w.push(c[i]);if(h[i])w.push(h[i])}const want=w.slice(0,6).map(({mt,...x})=>x);const s=stSet();
    if(JSON.stringify(want)!==JSON.stringify(s.want||[]))save('stories',Object.assign({},s,{id:'_set',want}),true)}catch(e){}}

/* ----- ambil fail (klip / gambar) ke phone dan kongsi ----- */
const STV={};
const stPhone=()=>typeof trPhone==='function'&&trPhone()&&typeof trLive==='function'&&trLive();
async function stFetch(key,it){const q=STV[key]=STV[key]||{};if(q.busy||q.file)return;Object.assign(q,{busy:1,err:0,pct:0});stPaint(key);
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
const stAllPct=d=>{const its=(d.items||[]).filter(it=>it.drive);return its.length?Math.round(its.reduce((n,it)=>{const q=STV[d.id+'|'+it.k]||{};return n+(q.file?100:q.pct||0)},0)/its.length):0};
/* 12 Dis: SATU butang untuk semua fail set (Save N → bar % → Share N) */
function stAllBtn(d){const its=(d.items||[]).filter(it=>it.drive),n=its.length,w=its.every(it=>it.type==='photo')?'photo':'clip',lab=n+' '+w+(n===1?'':'s'),a=`data-id="${esc(d.id)}"`;
  if(!n)return `<button type="button" class="btn sm" disabled>No file yet</button>`;
  if(!stPhone())return `<a class="btn sm" href="${esc(stView(its[0].drive))}" target="_blank" rel="noopener">Open in Drive</a>`;
  const Q=its.map(it=>STV[d.id+'|'+it.k]||{}),busy=Q.some(q=>q.busy);
  if(Q.every(q=>q.file))return `<button type="button" class="btn sm solid tab" data-act="stShareAll" ${a}>Share ${lab}</button>`;
  if(busy){const pc=stAllPct(d);return `<button type="button" class="btn sm ldbar" style="--p:${pc}%" disabled data-stall="${esc(d.id)}"><i class="spin"></i>Saving ${pc}%</button>`}
  return `<button type="button" class="btn sm" data-act="stGetAll" ${a}>${Q.some(q=>q.err)?'↻ Try again':'↓ Save '+lab}</button>`}
A.stShareAll=async el=>{const d=get('stories',el.dataset.id);if(!d)return;const fs=(d.items||[]).map(it=>(STV[d.id+'|'+it.k]||{}).file).filter(Boolean);if(!fs.length){render(true);return}const x={files:fs};
  if(!navigator.canShare||!navigator.canShare(x)){toast('This phone cannot share these files. Update iOS');return}
  try{await navigator.share(x);toast('Save Images, or choose Instagram / Facebook › Story')}catch(e){toast(e&&e.name==='AbortError'?'Cancelled':'Could not open the share sheet. Try again')}};
A.stLink=el=>{modal(`<h2>Product link</h2><p class="meta">Hard sell Stories need the product link.</p><input class="inp" id="stLkNew" placeholder="Paste the product link here" inputmode="url"><div class="btns" style="justify-content:space-between;margin-top:14px"><button class="btn" data-act="closeModal">Cancel</button><button class="btn solid tab" data-act="stLinkSave" data-id="${esc(el.dataset.id)}" data-x="${esc(el.dataset.x||'')}">Save</button></div>`);const n=$('#stLkNew');n&&n.focus()};
A.stLinkSave=el=>{const d=get('stories',el.dataset.id),n=$('#stLkNew'),u=String(n&&n.value||'').trim();if(!d)return;if(!/^https?:\/\/\S+\.\S+/.test(u)){toast('Paste a full link (https://…)');return}
  save('stories',Object.assign({},d,{link:u}));if(typeof A.closeModal==='function')A.closeModal();toast('Link saved');if(el.dataset.x==='ap'&&typeof A.stApprove==='function')A.stApprove();else if(el.dataset.x==='ok')A.stOk({dataset:{id:d.id}})};
function stShareBtn(d,it,i){const key=d.id+'|'+it.k,q=STV[key]||{},lbl=it.type==='photo'?'Share photo':'Share clip';const a=`data-id="${esc(d.id)}" data-k="${esc(it.k)}"`;
  if(!it.drive)return `<button type="button" class="rpb wait" disabled>No file</button>`;
  if(!stPhone())return `<a class="rpb ig" href="${esc(stView(it.drive))}" target="_blank" rel="noopener">Open</a>`;
  if(q.file)return `<button type="button" class="rpb ig" data-act="stShare" ${a}>${lbl}</button>`;
  if(q.busy)return `<button type="button" class="rpb wait ldbar" style="--p:${q.pct||0}%" disabled data-stv="${esc(key)}"><i class="spin"></i>${q.pct||0}%</button>`;
  return `<button type="button" class="rpb wait" data-act="stGet" ${a}>${q.err?'↻ Retry':'↓ Get'}</button>`}
A.stGet=el=>{const d=get('stories',el.dataset.id),it=d&&(d.items||[]).find(x=>x.k===el.dataset.k);if(it){stFetch(d.id+'|'+it.k,it);render(true)}};
A.stGetAll=el=>{const d=get('stories',el.dataset.id);if(d)(d.items||[]).forEach(it=>{if(it.drive)stFetch(d.id+'|'+it.k,it)});render(true)};
A.stShare=async el=>{const q=STV[el.dataset.id+'|'+el.dataset.k];if(!q||!q.file){render(true);return}const x={files:[q.file]};
  if(!navigator.canShare(x)){toast('This phone cannot share this file. Update iOS');return}
  try{await navigator.share(x);toast('In Instagram / Facebook: choose Story')}catch(e){toast(e&&e.name==='AbortError'?'Cancelled':'Could not open the share sheet. Try again')}};
A.stTick=el=>{const d=get('stories',el.dataset.id);if(!d)return;const k=el.dataset.x,p=Object.assign({},d.p||{});if(p[k])delete p[k];else p[k]=Date.now();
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
  try{for(const o of stToday()){if(o.done)continue;for(const it of o.d.items||[]){const q=STV[o.d.id+'|'+it.k]||{};if(it.drive&&!q.file&&!q.busy&&!q.err)await stFetch(o.d.id+'|'+it.k,it)}}}catch(e){}stQRun=0}
function stTodayBox(){const all=stToday();if(all.some(o=>!o.done)&&stPhone())setTimeout(stQueue,0);
  const box=h=>{const L=all.filter(o=>(o.d.kind==='hardsell')===h),left=L.filter(o=>!o.done).length;
    return `<div class="tybox ${h?'j':'m'}" id="${h?'sttodayj':'sttoday'}"><div class="tygh">${tpAcc(h?'miracikcitjuga':'miracikcit',1)}<span class="tyw">Stories · ${h?'hard sell':'creative'} · 1 set a day</span><span class="tyn${left||!L.length?'':' ok'}">${L.length?(left?left+' left':'Done ✓'):'None ready'}</span></div>
   ${L.map(stPostCard).join('')||`<div class="tyr emp"><span class="tyt">9<small>PM</small></span><span class="tym"><b>No ${h?'hard sell':'creative'} Story approved for today</b><span>${h?'open Photo to approve or make one':'open Bank › Stories or Photo to approve one'}</span></span><button type="button" class="btn sm" data-act="${h?'pp2StGo':'tpBankGo'}" data-id="st">Open</button></div>`}</div>`};
  return box(false)+box(true)}

/* kad approve (Bank › Stories) */
function stCheckCard(d){const jk='story:'+d.id,fx=(ui.stFix||'')===d.id;
  return `<div class="card glass tpc stk" id="stc-${esc(d.id)}"><div class="tpv2" style="margin:0 0 4px">${stTagH(d)}<span class="meta">${esc(d.name||'')}</span></div><div class="tptitle" style="margin:0 0 6px">${esc(stTitle(d))}</div>
   ${stThumbs(d)}${stLines(d)}${d.kind==='hardsell'?`<p class="meta" style="margin:4px 0 0">${d.link?'Product link is attached to this set.':'No product link on the card yet.'}</p>`:''}
   ${fx?`<label class="meta" for="stta">What should change?</label><textarea class="inp" id="stta" placeholder="Example: photo 2 use another scene, line 1 is too salesy"></textarea><div class="btns" style="margin-top:8px"><button class="btn solid" data-act="stFixSend" data-id="${esc(d.id)}">Send to Claude</button><button class="btn" data-act="stFixX">Cancel</button></div>`
     :`<div class="btns" style="margin-top:10px">${jbOf(jk)?jbBtn(jk,'Opening session')+jbWait(jk):`<button class="btn solid" data-act="stOk" data-id="${esc(d.id)}">✓ Approve</button><button class="btn" data-act="stFix" data-id="${esc(d.id)}">Change scene / line</button><button class="btn" data-act="stDel" data-id="${esc(d.id)}">Discard</button>`}</div>`}
   ${jbFail(jk,'Session did not open','stFixSend',d.id)}</div>`}
function stMakeRow(x,i){const jk='story:new:'+x.src;return `<div class="stir"><span><i class="tptg ${x.kind==='creative'?'c':'h'}">${x.kind==='creative'?'CREATIVE':'HARD SELL'}</i>${esc(x.hook||x.name)}</span>${jbOf(jk)?jbBtn(jk,'Opening'):`<button type="button" class="btn sm" data-act="stMake" data-id="${i}">Make Stories</button>`}</div>`}
function stBankView(sv){const nPh=stBy('semak','buat','ok').filter(stIsPh).length,chk=stBy('semak').filter(d=>!stIsPh(d)).sort((a,b)=>(a.readyAt||0)-(b.readyAt||0)),mk=stBy('buat').filter(d=>!stIsPh(d)),P=stPlan().filter(o=>!o.done&&!stIsPh(o.d)),M=stMissing(sv);ui.stM=M;stWantSync(sv);
  const g=(t,h,body)=>`<p class="tpday" style="margin-top:14px">${t}</p>${h?`<p class="meta" style="margin:0 4px 8px">${h}</p>`:''}${body}`;
  return `<div class="card glass tpc"><b>Stories come from the project footage now</b><div class="meta">Mac mini saves the Story photos and clips at Filter footage / Enhance and puts the set together itself. No Claude. Photo sets are approved in the Photo editor.</div></div>`
   +`<div class="card glass tpc" hidden><div class="stauto"><div><b>Make Stories automatically</b><div class="meta">${stAuto()?'On: when the bank is under 3 sets, Mac mini opens one Claude session a day (8–10 pm) for the newest video without Stories.':'Off: Stories are made only when you press Make Stories or at a video final.'} Claude use: Low per set.</div></div><button type="button" class="stsw${stAuto()?' on':''}" data-act="stAutoT" role="switch" aria-checked="${stAuto()}" aria-label="Make Stories automatically"></button></div></div>`
   +`<div class="card glass tpc" style="margin-top:10px;display:flex;align-items:center;justify-content:space-between;gap:10px"><div><b>Photo Stories are in the Photo tab now</b><div class="meta">${nPh?nPh+' photo set'+(nPh===1?'':'s')+' there (to approve or in the bank).':'Approve and review them there.'} Only clip Stories stay here.</div></div><button type="button" class="btn sm" data-act="pp2StGo">Open Photo</button></div>`
   +g(`To approve · ${chk.length}`,'Watch each one. Only approved sets go into the daily slot.',chk.length?`<div class="list">${chk.map(stCheckCard).join('')}</div>`:'<div class="empty">Nothing waiting for you.</div>')
   +(mk.length?g(`Being made · ${mk.length}`,'',`<div class="list">${mk.map(d=>{const old=Date.now()-(d.updated||0)>45*60000;return `<div class="card glass tpc"><div class="tpv2" style="margin:0 0 4px">${stTagH(d)}</div><div class="tptitle" style="margin:0">${esc(stTitle(d))}</div><div class="meta">${esc(d.status||'Claude is working')} · ${+d.pct||0}%</div><div class="pvbar"><i style="width:${Math.max(2,Math.min(100,+d.pct||0))}%"></i></div>${old?'<p class="meta" style="color:var(--bad)">No news for over 45 minutes.</p>':''}<div class="btns" style="margin-top:8px">${d.chat?`<a class="btn sm" href="${esc(d.chat)}" target="_blank" rel="noopener">Open Claude chat</a>`:''}${old?`<button class="btn sm" data-act="stDel" data-id="${esc(d.id)}">Discard</button>`:''}</div></div>`}).join('')}</div>`):'')
   +g(`Bank · ${P.length} approved`,P.length?'One set a day on each account: creative on miracikcit, hard sell on miracikcitjuga.':'',P.length?`<div class="tybox">${P.map(o=>`<div class="tyr"><span class="tyt">${esc(tpDayLbl(o.date).replace(/ · .*$/,'').slice(0,5))}<small>${o.date===ymd(new Date())?'9 PM':esc(tpXd(o.date))}</small></span><span class="tym"><b>${esc(stTitle(o.d))}</b><span>${stTagH(o.d)}${(o.d.items||[]).length} item${(o.d.items||[]).length===1?'':'s'}</span></span><button type="button" class="btn sm" data-act="stBack" data-id="${esc(o.d.id)}">Review</button></div>`).join('')}</div>`:'<div class="empty">Bank is empty.</div>')
   +g(`Videos without Stories · ${M.length}`,'Old way, uses Claude: each press opens one Claude session on the Mac mini. Prefer Make Story from a project in the Photo tab.',M.length?`<div class="card glass tpc stit">${M.slice(0,8).map(stMakeRow).join('')}${M.length>8?`<p class="meta" style="margin:6px 0 0">${M.length-8} more.</p>`:''}</div>`:'<div class="empty">Every video in To Publish has Stories.</div>')}
A.stOk=el=>{const d=get('stories',el.dataset.id);if(!d||d.st!=='semak')return;if(d.kind==='hardsell'&&!d.link){A.stLink({dataset:{id:d.id,x:'ok'}});return}save('stories',Object.assign({},d,{st:'ok',okAt:Date.now()}));toast('Approved. Added to the Stories bank')};
A.stBack=el=>{const d=get('stories',el.dataset.id);if(!d||d.st!=='ok')return;save('stories',Object.assign({},d,{st:'semak'}));toast('Back in To approve')};
A.stDel=el=>confirmBox('Discard this Stories set? Its clips and photos are removed.',()=>{const d=get('stories',el.dataset.id);if(d)save('stories',Object.assign({},d,{st:'buang',delAt:Date.now()}))},'Yes, discard');
A.stFix=el=>{ui.stFix=el.dataset.id;render(true);const t=document.getElementById('stta');t&&t.focus()};
A.stFixX=()=>{ui.stFix='';render(true)};
A.stFixSend=el=>{const id=el.dataset.id,t=document.getElementById('stta'),note=(t&&t.value.trim())||ui.stNote||'';if(!note){toast('Write what should change');return}ui.stNote=note;ui.stFix='';
  jobGo('story:'+id,'story_go',{id,mode:'fix',note},{est:40,lab:'Opening Claude session'}).then(()=>toast('Claude session opened on the Mac mini')).catch(e=>toast('Could not send: '+String(e&&e.message||e).slice(0,80)))};
A.stMake=el=>{const x=(ui.stM||[])[+el.dataset.id];if(!x)return;const {mt,...inp}=x;
  jobGo('story:new:'+x.src,'story_go',inp,{est:40,lab:'Opening Claude session'}).then(()=>toast('Claude session opened on the Mac mini')).catch(e=>toast('Could not send: '+String(e&&e.message||e).slice(0,80)))};
A.stAutoT=()=>{const s=stSet();save('stories',Object.assign({},s,{id:'_set',auto:!stAuto()}));toast(stAuto()?'Auto Stories off':'Auto Stories on')};

/* petak Bank */
function bankST(sv){const chk=stBy('semak').length,mk=stBy('buat').length,P=stPlan(),bank=P.filter(o=>!o.done),td=ymd(new Date());const w7=Date.now()-7*864e5,posted=stAll().filter(d=>d.st==='posted'&&(d.postedAt||0)>=w7).length;
  const M=stMissing(sv).length,last=bank.map(o=>o.date).sort().pop()||'';const c=k=>bank.filter(o=>o.d.kind===k).length;
  const st=!bank.length?(chk?'you':mk?'low':'emp'):dayDiff(td,last)<2?'low':'run';
  const why=!bank.length?(chk?`Nothing approved: ${chk} set${chk===1?'':'s'} wait for you.`:mk?'Claude is making '+mk+' set'+(mk===1?'':'s')+'. Nothing ready yet.':'No Stories yet. '+(stAuto()?'Auto is on: the first set is made tonight (8–10 pm), or press Make Stories.':'Press Make Stories.')):st==='low'?`Approved sets cover until ${bkUntil(last)} only.`:'One set a day: creative on miracikcit, hard sell on miracikcitjuga.';
  return {id:'st',name:'Stories',st,why,ap:chk,bank:bank.length,until:last,
    flow:[['Daily · miracikcit + miracikcitjuga',[['No Stories yet',M],['Claude making',mk,3],['To approve',chk,1],['In bank',bank.length,4],['Posted 7d',posted,4]]],['In bank by type',[['Creative clips',c('creative')],['Hard sell photos',c('hardsell')]]]],
    you:[chk?chk+' set'+(chk>1?'s':'')+' to approve':''].filter(Boolean)}}
