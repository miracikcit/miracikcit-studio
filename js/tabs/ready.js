/* ---------- READY TO PUBLISH ---------- */
/* 15 Dis 2026 (Mira): butang caption = versi siap ikut platform. `sell` diberi (kad To Post) = TikTok # topik sahaja; IG # topik + tag Shopee (hard sell sahaja);
   FB tanpa ayat "beg Mira", 2 # topik + tag Shopee (hard sell sahaja). sell '' (belum ditanda) = dikira hard. Tanpa `sell` (trial.js) = cara lama. Peraturan: ~/.claude/skills/caption-mira/platform.md */
/* 16 Dis 2026 (Mira, Add bag): IG juga tanpa ayat "beg Mira" (beg belum ada masa video naik; ditambah kemudian dari senarai Add bag, addbag.js). Tiada "link kat bio". TikTok kekal. */
/* 17 Dis 2026 (Mira): TikTok buang #aktiviticutisekolah. TikTok = # yang padan nama produk / jenama kad (nm) SAHAJA; tiada padan = # pertama; creative = tiada #. IG / FB kekal # topik */
const ttTags=(W,nm,sell)=>{const n=String(nm||'').toLowerCase().replace(/[^a-z0-9 ]/g,' '),flat=n.replace(/ /g,''),ws=n.split(' ').filter(w=>w.length>=3);
  const hit=W.filter(w=>{const t=w.slice(1).toLowerCase().replace(/[^a-z0-9]/g,'');return t.length>=3&&(flat.includes(t)||t.includes(flat)&&flat||ws.some(x=>t.includes(x)))});
  if(sell==='creative')return [];const sc=w=>{const t=w.slice(1).toLowerCase().replace(/[^a-z0-9]/g,'');return flat.includes(t)?0:1};
  return (hit.length?hit.sort((x,y)=>sc(x)-sc(y)):(!nm?[]:W.slice(0,1))).slice(0,2)};
function capVariants(cap,link,sell,nm){const c=noEmoji(cap);const ps=c.split(/\n\s*\n/).map(p=>p.trim()).filter(Boolean);const isTags=p=>p.split(/\s+/).every(w=>/^[#@]/.test(w));
  const body=ps.filter(p=>!isTags(p)),tags=ps.filter(isTags);
  const strip=p=>p.split(/\s+/).filter(w=>!/shopee/i.test(w)).join(' ');
  if(sell!==undefined){const W=tags.join(' ').split(/\s+/).filter(Boolean),sh=W.filter(w=>/shopee/i.test(w)),tp=sell==='creative'?[]:W.filter(w=>!/shopee/i.test(w)),keep=sell==='soft'||sell==='creative'?[]:sh;
    const B=body.join('\n\n'),J=a=>a.filter(Boolean).join('\n\n'),noBag=t=>t.replace(/[^.!?\n]*\bbeg\s+Mira\b[^.!?\n]*[.!?]*[ \t]*/gi,'').replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
    return {tt:J([B,ttTags(tp,nm,sell).join(' ')]),ig:J([noBag(B),[...tp.slice(0,5),...keep].join(' ')]),fb:J([noBag(B),link||'',[...tp.slice(0,2),...keep].join(' ')])}}
  return {fb:[body.join('\n\n'),link||'',tags.join('\n\n')].filter(Boolean).join('\n\n'),ig:[body.join('\n\n'),tags.join('\n\n')].filter(Boolean).join('\n\n'),tt:[body.join('\n\n'),tags.map(strip).filter(Boolean).join('\n\n')].filter(Boolean).join('\n\n')}}
/* 7 Dis 2026 (Mira): Link Shopee pada SEMUA kad, sebelah Settled. Ada link = copy; tiada = "+ Link Shopee" untuk tampal.
   x: p|<baris> = Sheet PRODUCTS (medan tampal dalam kad), n|<metaKey> = NON PRODUCT (readymeta.shopee), i|<id> = kad dari app (items.shopee) */
const lkBtn=(u,x)=>u?`<button type="button" class="btn solid shopee" data-act="copy" data-x="${esc(u)}">${IC.links}Link Shopee</button>`:`<button type="button" class="btn shopee lkadd" data-act="lkAdd" data-x="${esc(x)}">+ Link Shopee</button>`;
A.lkAdd=el=>{const x=el.dataset.x;if(x[0]==='p'){const n=document.getElementById('rs-'+x.slice(2));if(n){if(n.closest('[hidden]')){ui.tpQ='';const q=document.getElementById('tpQ');if(q)q.value='';tpQApply()}const d=n.closest('details');if(d)d.open=true;n.focus();n.scrollIntoView({block:'center'});return}}   /* 13 Dis: dalam Schedule tiada kotak link, jadi buka borang sama macam kad lain */
  modal(`<h2>Link Shopee</h2><input class="inp" id="lkNew" placeholder="Paste Shopee link here" inputmode="url"><div class="btns" style="justify-content:space-between;margin-top:14px"><button class="btn" data-act="closeModal">Cancel</button><button class="btn solid tab" data-act="lkAddSave" data-x="${esc(x)}">Save</button></div>`);const n=$('#lkNew');n&&n.focus()};
A.lkAddSave=el=>{const u=($('#lkNew')||{}).value.trim(),c=el.dataset.x[0]==='i'?'items':'readymeta',id=el.dataset.x.slice(2);if(!isUrl(u)){toast('Link must start with https://');return}
  if(el.dataset.x[0]==='p'){A.closeModal(el);saveLinks(+id,u);return}
  save(c,Object.assign({},get(c,id)||{id},{shopee:u}));A.closeModal(el);toast('Shopee link saved')};
/* 8 Dis 2026 (Mira lulus lakaran v7): satu blok video padat, diguna dalam Cards (dalam kad produk) dan Today (ikut akaun).
   Baris 1: Excluded (paling kiri) · tarikh ✎ · 🎥 · Shopee · Settled. Baris 2: tajuk. Baris 3: akaun (gambar + nama) + jenis. Kemudian platform 2 x 2 (rpBlock). */
function tpVid(r,multi,inToday){const sv=sheetView(),G=sv.groups||parseSheet()||[],plan=schedPlan(G);const rm=get('readymeta',rmKey(r))||{};const done=isPub(r);const k=schKey(r);const v=plan.get(k)||{};const exc=v.status==='Excluded';
  const late=!exc&&v.date&&v.status!=='Scheduled'&&!postStarted(r)&&dayDiff(ymd(nowMY()),v.date)<=3;const f=rowFile(r,sv);const sh=r.group&&r.group.shopee;
  return `<div class="vid tpv" id="rv-${r.tab}-${r.row}">
   <div class="tpv1">${chk(exc,'schExc',k,'Excluded')}${tpLine(k,v,late)}${f?(f.drive?vidBtn(f,rm.downloaded,rmKey(r)):''):`<button type="button" class="tpvb off" data-act="rowFileMissing" aria-label="Video file not ready">❌</button>`}${sh?`<button type="button" class="btn sm shopee tpsl" data-act="copy" data-x="${esc(sh)}">Shopee</button>`:''}${multi||inToday?chk(!!rm.settled,'settle',rmKey(r),'Settled'):''}</div>
   <div class="tptitle">${r.vid?'VID '+esc(r.vid)+' · ':''}${esc(noEmoji(String(r.caption).split('\n')[0]))}${done?` <span class="pill">All posted</span>`:''}</div>
   <div class="tpv2">${exc||!v.acc?'':tpAcc(v.acc)}${tpTag(tpKind(r,f))}${exc?'':tpMoved(r,v)}${!exc&&!done&&tpMoved(r,v)?`<button type="button" class="btn sm tpnow" data-act="postNow" data-x="${esc(rmKey(r))}">Post now</button>`:''}${f&&!f.drive?dlBtn(f,rm.downloaded,rmKey(r),'dl'):''}</div>
   ${tpPovLine(r,v)}${typeof cvBlock==='function'?cvBlock(f):''}${rpBlock(r,v,f)}</div>`}
/* 15 Dis 2026 (Mira, Lakaran 2 no. 6): POV tunggu video asal Settled. Suis POV only = Studio tersilap padan, jalan terus */
function tpPovLine(r,v){const rm=get('readymeta',rmKey(r))||{};if(!v.wait&&!rm.povOnly)return '';
  return `<div class="rpx povw">${v.wait?`Tunggu <b>${esc(v.wait)}</b>. POV ni dapat slot selepas video tu Settled.`:'POV only: dapat slot tanpa tunggu video asal.'} ${chk(!!rm.povOnly,'povOnly',rmKey(r),'POV only')}</div>`}
/* 15 Dis 2026 (Mira, Lakaran 2 no. 7): video terlepas slot = Post now. Sama macam tekan butang platform yang menyala (seterusnya) */
A.postNow=el=>{const c=el.closest('.tpv'),b=c&&c.querySelector('.rpb.nx');if(b){const id=el.dataset.x;if(id){const m=get('readymeta',id)||{id};save('readymeta',Object.assign({},m,{pnow:Date.now()}))}b.click()}else toast('Open the platforms below to post')};   /* 17 Dis: pnow = keluar hari ni, slot asal dilepas (sched.js outEarly) */
/* 15 Dis 2026 (Mira, lakaran butang akaun 3F7SRifhYty3DoWL9NV9aV): kotak topik Bonda DIBUANG. App pilih sendiri (bdAuto, sched.js); salah = ikon tukar pada butang TikTok (A.bdChg) */
A.bdChg=el=>{const d=el.dataset,o=(x,h,on)=>`<button type="button" class="bdo${x==='x'?' x':''}" data-act="bdSet" data-id="${esc(d.id)}" data-k="${esc(d.k)}" data-c="${esc(d.c||'')}" data-a="${esc(d.a||'')}" data-x="${x}" aria-pressed="${!!on}">${h}</button>`;
  modal(`<div class="rowh"><h2>Post this TikTok on</h2><button class="btn icon sm" data-act="closeModal" aria-label="Close">${IC.x}</button></div>
   <p class="meta">${d.t?'Auto pick: '+esc(d.t)+' video. ':''}One video of a project goes to TikTok Bonda. IG and FB stay on miracikcit.</p>
   <div class="bdos">${o('b',accAv(BONDA)+'<b>'+BONDA+'</b>',d.c==='b')}${o('m',d.a?accAv(d.a)+'<b>'+esc(d.a)+'</b>':'<b>Usual account</b> (not Bonda)',d.c==='m')}${o('x','Never send this project to Bonda',d.c==='x')}</div>`)};
A.bdSet=el=>{const d=el.dataset,x=d.x;if(x===d.c&&x!=='m'){closeModal();return}const rm=get('readymeta',d.id)||{id:d.id},m=Object.assign({},bdMap()),m0=JSON.stringify(m);
  if(x==='x')m[d.k]='-';else{if(m[d.k]==='-')delete m[d.k];if(x==='b'&&!m[d.k]&&!bdAuto()[d.k])m[d.k]='Bonda'}
  if(!!rm.nobd!==(x==='m')||!!rm.bd!==(x==='b'))save('readymeta',Object.assign({},rm,{nobd:x==='m',bd:x==='b'},x==='b'?{bdAt:Date.now()}:{}));   /* bd = video INI yang Mira nak di Bonda (bdPin, sched.js) */
  /* 15 Dis 2026 (Mira pilih A, MAGIBOX VID 5): pilihan terbaru menang. Video lain projek sama yang bertanda Bonda dan TikTok belum ditick = tanda dilepas, balik ke akaun biasa */
  let bdOld='';if(x==='b'){const G=parseSheet()||[];G.forEach(g=>(g.rows||[]).forEach(r=>{if(!r.group||rmKey(r)===d.id||projKey(r,G)!==d.k)return;const o=get('readymeta',rmKey(r))||{};
    if(r.sched[0]&&!isSettled(r)&&(r.sch.acc===BONDA))bdOld=(g.name||'')+(r.vid?' VID '+r.vid:'');else if(o.bd&&!r.sched[0])save('readymeta',Object.assign({},o,{bd:false}))}))}
  if(JSON.stringify(m)!==m0)saveSettings({bonda:m});
  /* 15 Dis 2026 (Mira: "patut ada loader, aku dah tekan beberapa kali"): butang TikTok jadi bar % + spinner sampai jadual siap ditulis; ikon tukar disorok masa tu */
  ui.bdBusy=ui.bdBusy||{};ui.bdBusy[d.id]={to:x==='b'?BONDA:d.a||'usual account',t:Date.now()};closeModal();dataBump();render(true);
  const iv=setInterval(()=>bdPaint(d.id),300);
  (async()=>{try{await new Promise(r=>setTimeout(r,800));for(let i=0;i<40&&schedBusy;i++)await new Promise(r=>setTimeout(r,500));await autoSched(true)}catch(e){}
    clearInterval(iv);delete ui.bdBusy[d.id];dataBump();render(true);
    let v=null,r0=null;(parseSheet()||[]).forEach(g=>g.rows.forEach(r=>{if(rmKey(r)===d.id){r0=r;v=schedPlan(parseSheet()).get(schKey(r))}}));const a=v&&v.acc||'';
    if(mode==='live'&&r0&&v&&(r0.sch.acc||'')!==a){toast('Schedule not saved yet. It updates the next time the app syncs');return}   /* Codex 15 Dis: jangan kata siap kalau Sheet belum ditulis */
    toast(x==='b'&&a!==BONDA?(bdOld?bdOld+' is already posted on Bonda. One video per project':'No free Bonda slot in the next 14 days. This video moves when one opens'):x==='x'?'This project stays off Bonda':'TikTok now on '+(a||'miracikcit')+(v&&v.date?' · '+tpDayLbl(v.date)+(v.time?' '+timeLbl(v.time):''):''))})()};
const bdPct=b=>{const e=Date.now()-b.t;return Math.round(Math.max(Math.min(30,e/40),schedBusy&&schedProg?40+(schedProg.pct||0)*.5:0,Math.min(92,e/160)))};
function bdPaint(id){const b=(ui.bdBusy||{})[id];if(!b)return;document.querySelectorAll('[data-bdp]').forEach(el=>{if(el.dataset.bdp!==id)return;const p=bdPct(b);el.style.setProperty('--p',p+'%');const t=el.querySelector('.rpst');if(t)t.innerHTML='<i class="spin"></i>Moving… '+p+'%'})}
A.povOnly=el=>{const id=el.dataset.id,rm=get('readymeta',id)||{id};save('readymeta',Object.assign({},rm,{povOnly:!rm.povOnly}));dataBump();render();setTimeout(()=>autoSched(true),800)};
V.ready=()=>{const sv=sheetView();const items=appReady(sv);
  if(!sv)return head('Sheet CONTENT 2026')+sheetNote()+lsChoice()+itemReady(items);
  const byG=new Map();sv.ready.concat(sv.pub.filter(justSettled)).forEach(r=>{if(!byG.has(r.group))byG.set(r.group,[]);byG.get(r.group).push(r)});   /* 15 Dis: baru Settled kekal 1 minit (Undo dalam kad) */
  const groups=[...byG.entries()].map(([g,rows])=>({g,rows:rows.map(r=>({r,d:deadline(rowStart(r,sv),7)}))}));
  /* 24 Nov (Mira): jadual posting dalam kad sedia ada; kad disusun ikut slot terawal */
  const plan=schedPlan(sv.groups||parseSheet()||[]);const g1=x=>x.rows.reduce((m,{r})=>{const v=plan.get(schKey(r));return v&&v.date&&v.status!=='Excluded'&&(v.date+v.time)<m?v.date+v.time:m},'9999');
  groups.sort((a,b)=>g1(a)<g1(b)?-1:g1(a)>g1(b)?1:Math.min(...a.rows.map(x=>x.d?x.d.left:99))-Math.min(...b.rows.map(x=>x.d?x.d.left:99)));
  const fresh=freshFinals().map(f=>({f,g:matchFile(f.name,sv.groups)}));
  /* 25 Nov (Mira): rupa baru. Tajuk nombor + kalendar mini + cip + jadual dua akaun (jadual.js), kemudian kad posting padat. */
  const allG=sv.groups||parseSheet()||[];
  /* 6 Dis 2026 (Mira): video AI kumpulan sendiri, kotak hijau berasingan di bawah kad biasa */
  /* 10 Dis 2026: Overview · Schedule · Bank · To Post (tpseg.js; lakaran 4 gabung Approval ke Bank) */
  const seg=tpSegGet();const T=tpTodayData(allG,plan);const left=SCHED_ACCV().reduce((n,a)=>n+T[a].rows.filter(o=>!o.empty&&!o.fin).length,0);
  const noCard=fresh.filter(({f,g})=>!(f.sr&&srRow(f.sr,allG))&&!(g&&sv.ready.some(x=>x.group.tab===g.tab&&x.group.start===g.start)));   /* 10 Dis (Mira "ini apa?"): video yang dah ada baris Sheet sendiri (termasuk yang dah Settled) BUKAN tanpa kad */
  const apN=(()=>{try{return tpTurnN(sv)}catch(e){return 0}})();
  const bar=tpSegBar({today:left,bank:apN,bankRed:1,cards:groups.length});
  let body='';
  if(seg==='today')body=tpSchedule(sv,plan,allG,o=>tpVid(o.r,1,1));
  else if(seg==='bank')body=tpBank(sv,plan,allG);
  else if(seg==='plan')body=(typeof tpWeek==='function'?tpWeek(plan,allG,sv):'')+`<p class="tpday" style="padding-top:0">Next 14 days · every slot</p>`+tpPlan14(plan,allG)+`<p class="tpday" style="margin-top:14px">Posts by platform</p>`+tpBoard(ymd(nowMY()),tpCounts(plan,allG,schedX(allG,plan)));
  else{/* 11 Dis 2026 (Mira lulus lakaran 5, artifact 9xtJYWVsBPpFqYQv99JNeL): To Post = baris kecil (gaya baris Schedule) ikut hari + tab akaun dengan grid IG (tpseg.js tpPostView) */
    const X=schedX(allG,plan),day=ui.tpCardDay||'',W=tpPostView(sv,plan,X,groups,day,o=>tpVid(o.r,1,1));
    body=(day?tpCardDayBar(day,W.n)+W.list:`<label class="tpq"><span aria-hidden="true">⌕</span><input type="search" id="tpQ" value="${esc(ui.tpQ||'')}" placeholder="Search product or hook" autocomplete="off" aria-label="Search product or hook"></label>`
    +(typeof bagBox==='function'?bagBox():'')+(typeof svBox==='function'?svBox():'')+W.fin+W.chips+W.fresh+freshStrip(noCard)+lsChoice()+W.grid+`<p class="tpday" style="margin-top:6px" id="tpQn" data-n="${W.n}">${W.n<W.all?'Found '+W.n+' of '+W.all:'Posting cards · '+W.all}</p>`+W.list+`<p class="empty tpqnone" hidden>No product with that name. Check the spelling or press All.</p>`)+(day?'':`
  ${itemReady(items)}
  ${sv.unmatched.length?`<p class="eyebrow" style="margin-top:22px">In the folder, not in the Sheet · ${sv.unmatched.length}</p><div class="list">${sv.unmatched.map(f=>`<div class="card glass"><div class="rowh"><div><h3>${esc(f.name.replace(/\.(mp4|mov|m4v)$/i,'').replace(/_FINAL$/i,'').replace(/[_-]+/g,' '))}</h3><div class="meta">${esc(f.name)}</div></div><button class="btn sm" data-act="filePub" data-x="${esc(f.name)}">${IC.check}Published</button></div>${trk(deadline(f.mtime,7),'Publish within 1 week')}</div>`).join('')}</div>`:''}`);
    if(ui.tpQ)setTimeout(tpQApply,0)}
  return `<div class="tp">${bar}${sheetNote()}${body}</div>`};
const itemReady=items=>items.length?`<p class="eyebrow" style="margin-top:22px">Dari app, belum dalam sheet · ${items.length}</p><div class="list">${items.map(it=>`<div class="card glass"><div class="rowh"><div><h3>${esc(it.title)}</h3><div class="meta">${esc([it.account,it.note].filter(Boolean).join(' · '))}</div></div>${dlBtn(itemFile(it),it.downloaded,it.id,'dlItem')}</div>${it.sample?sampleBlock(it):trk(deadline((it.stageAt&&it.stageAt.ready)||it.created,7),'Publish dalam 1 minggu')}<div class="btns" style="margin-top:12px"><button class="btn sm solid tab" data-act="itemPub" data-id="${it.id}">${IC.check}Settled</button>${lkBtn(it.shopee,'i|'+it.id)}<button class="btn icon sm bad" data-act="delItem" data-id="${it.id}" aria-label="Padam">${IC.trash}</button></div></div>`).join('')}</div>`:'';
/* Download: video final dari 00. SIAP POST, disalin ke Drive oleh Mac mini. */
/* 2 Dis 2026 (Mira: "kenapa video aku masih tak ada?"): nama final baru = Joybos_1.mp4 (tiada _ selepas nombor), dulu cuma _1_ dipadan jadi semua jadi ❌ */
/* 3 Dis: padan VID tepat, termasuk nama lama dengan akhiran selepas nombor. */
const fileVid=name=>/\.(?:mp4|mov|m4v)$/i.test(name)?(name.match(/_(\d+)(?=[_.])/)||[])[1]:undefined;   /* nombor PERTAMA selepas nama (Joybos_2_v2_1080.mp4 = 2) */
function rowFile(r,sv){const fs0=(sv.gf&&sv.gf.get(r.group))||[];
  {const ex=fs0.find(f=>f.sr&&srRow(f.sr,[r.group])===r);if(ex)return ex}   /* 5 Dis: baris Sheet tepat dari Mac mini */
  const fs=fs0.filter(f=>!f.sr||!srRow(f.sr,sv.groups||[]));   /* sr lapuk (baris tak wujud) = guna padanan nama */
  if(!r.vid)return fs.length===1&&r.group.rows.length===1?fs[0]:null;
  return fs.find(f=>fileVid(f.name)===String(r.vid).trim())||null}
A.rowFileMissing=()=>toast('Video file is not ready yet');
function itemFile(it){const files=((S.sync.topost||{}).files)||[];return files.find(f=>(it.files||[]).includes(f.name))||null}
const dlUrl=id=>'https://drive.usercontent.google.com/download?id='+encodeURIComponent(id)+'&export=download&confirm=t';
/* iPhone: link Drive tak boleh download dalam app home screen. Jadi app muat video dulu (tunjuk %),
   kemudian butang "Simpan video" buka menu Share iPhone (pilih Save Video untuk masuk Photos). */
const DLQ={};
function dlBtn(f,done,id,act){
  if(!f)return done?`<span class="pill" style="--pc:var(--ok)">${IC.check}Downloaded</span>`:`<span class="pill" title="Tiada fail dalam folder 00. SIAP POST">Tiada fail</span>`;
  if(!f.drive){const st=upState(f);return `<span class="pill" style="--pc:${st.c}"><i class="spin"></i>${st.pct!=null?'Upload '+st.pct+'%':st.t}</span>`}
  const q=DLQ[id];const a=`data-id="${esc(id)}" data-x="${act}" data-u="${esc(dlUrl(f.drive))}" data-n="${esc(f.name)}" data-f="${esc(f.drive)}" data-dlid="${esc(id)}"`;
  if(q&&q.file)return `<button class="btn sm solid tab" data-act="dlSave" ${a}>${IC.dl}Simpan video</button>`;
  if(q)return `<button class="btn sm" disabled ${a}>Memuat ${q.pct||0}%</button>`;
  const drv='https://drive.google.com/file/d/'+encodeURIComponent(f.drive)+'/view';
  /* 24 Nov (Mira): buang Download / Muat dalam app, guna butang Drive sahaja */
  return `<a class="btn sm ${done?'':'solid tab'}" href="${esc(drv)}" target="_blank" rel="noopener" data-drv="1" ${a}>${done?IC.check:IC.dl}Download</a>`}
/* 25 Nov petang (Mira): butang video bulat (emoji sahaja) di baris atas kad posting, buka fail di Drive */
function vidBtn(f,done,id){return `<a class="tpvb${done?' done':''}" href="${esc('https://drive.google.com/file/d/'+encodeURIComponent(f.drive)+'/view')}" target="_blank" rel="noopener" data-drv="1" data-id="${esc(id)}" data-x="dl" aria-label="Download video${done?' (downloaded)':''}">🎥</a>`}
/* Buka di Drive: link biasa (app Google Drive terbuka sendiri). Tanda Downloaded tanpa halang link. */
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('a[data-drv]');if(el)setTimeout(()=>dlMark(el),300)});
function dlMark(el){const id=el.dataset.id;
  if(el.dataset.x==='dlItem'){const it=get('items',id);if(it&&!it.downloaded)save('items',Object.assign({},it,{downloaded:true,downloadedAt:Date.now()}))}
  else{const rm=get('readymeta',id)||{id};if(!rm.downloaded)save('readymeta',Object.assign({},rm,{downloaded:true,downloadedAt:Date.now()}))}}
A.dlSave=async el=>{const id=el.dataset.id;const q=DLQ[id];if(!q||!q.file)return;
  try{if(navigator.canShare&&navigator.canShare({files:[q.file]})){await navigator.share({files:[q.file]})}
    else{const u=URL.createObjectURL(q.file);const a=document.createElement('a');a.href=u;a.download=q.file.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}
    dlMark(el);delete DLQ[id];render();toast('Video disimpan')}
  catch(e){if(e&&e.name==='AbortError')toast('Dibatalkan. Tekan Simpan video sekali lagi');else toast('Tak dapat buka menu simpan')}};
A.tick=el=>{const [tab,row,kind,idx]=el.dataset.x.split('|');sheetTick(tab,+row,kind,+idx)};
A.cap=el=>{const [tab,row,v]=el.dataset.x.split('|');const h=rpFind(tab,+row);if(!h)return;const nolink=v==='fb'&&h.g.tab==='PRODUCTS'&&!h.g.shopee;return copyText(rpCap(h,v),nolink?'Copied without link: no Shopee link yet':v==='sv'?'Shopee caption copied (5 hashtags)':({fb:'FB',ig:'IG',tt:'TikTok',yt:'YouTube title'}[v])+(v==='yt'?' copied':' caption copied'))};
A.lkSave=el=>saveLinks(+el.dataset.id);
A.dl=el=>{const id=el.dataset.id;const rm=get('readymeta',id)||{id};save('readymeta',Object.assign({},rm,{downloaded:!rm.downloaded}))};
/* 15 Dis 2026 (Mira: "jangan bagi kad auto hilang macam tu"; kad Day 1 Cuti Sekolah hilang lepas SATU tekanan Settled 1:12 pm masa post YouTube): Settled SENTIASA tanya dulu,
   dari mana-mana butang (kotak SETTLED atas kad, butang besar ✓ Settled, pill Settled dalam Finish these, Settled · all). Undo tak tanya. */
A.settle=(el,ok)=>{const id=el.dataset.id;const rm0=get('readymeta',id)||{};
  if(!rm0.settled&&!ok){const r0=(parseSheet()||[]).flatMap(g=>g.rows).find(x=>rmKey(x)===id),nm=r0?r0.group.name+(r0.vid?' · VID '+r0.vid:''):'this video';
    confirmBox(r0&&ytWait(r0)?'YT Shorts not posted yet. Settled now = video is removed from Drive tonight (11:30). Continue?':'Settled '+nm+'? The card leaves To Post.',()=>A.settle(el,1),'Yes, Settled');return}
  const rm=get('readymeta',id)||{id};const on=!rm.settled;
  const r=(parseSheet()||[]).flatMap(g=>g.rows).find(x=>rmKey(x)===id),sv=sheetView(),f=r&&sv&&postedFile(r,sv);
  /* 13 Dis 2026: tk = tanda Posted yang Settled sendiri buat, supaya Undo pulangkan semuanya */
  const tk=on?(r&&MCP?r.sched.map((sc,i)=>sc&&!r.posted[i]?i:-1).filter(i=>i>=0):[]):(rm.tk||[]);
  save('readymeta',Object.assign({},rm,{settled:on,settledAt:Date.now(),tk:on?tk:[]}));
  if(!on){toast('Undone');if(f&&window.studioJob)studioJob('final_undo',{name:f.name},120000).catch(()=>{});
    if(r&&MCP)tk.forEach(i=>{if(r.posted[i])sheetTick(r.tab,r.row,'posted',i)});return}
  toast('Settled. Undo stays in the card for 1 minute');setTimeout(()=>render(),SETTLE_HOLD+500);
  /* 2 Dis 2026 (Mira): video dah post -> PERTAMA, Drive dibuang. 13 Dis: malam 11:30, selepas semak masih Settled (posted.py) */
  if(f&&window.studioJob)studioJob('final_posted',{name:f.name,key:id},120000).catch(()=>{});
  if(r&&MCP)tk.forEach(i=>sheetTick(r.tab,r.row,'posted',i))};
A.settleG=(el,ok)=>{const ids=el.dataset.id.split(',');const on=el.getAttribute('aria-pressed')!=='true';
  const rows=(parseSheet()||[]).flatMap(g=>g.rows);if(on&&!ok&&ids.some(id=>{const r=rows.find(x=>rmKey(x)===id);return r&&!(get('readymeta',id)||{}).settled&&ytWait(r)})){confirmBox('YT Shorts not posted yet. Settled now = video is removed from Drive tonight (11:30). Continue?',()=>A.settleG(el,1),'Yes, Settled');return}
  /* 7 Dis: Settled atas kad = SEMUA video kad tu. Ada yang belum post = tanya dulu (video dibuang dari Drive) */
  if(on&&ok!==2&&ids.length>1){const n=ids.filter(id=>{const r=rows.find(x=>rmKey(x)===id);return r&&!tpDone(r)}).length;if(n){confirmBox(n+' video(s) in this card are not fully posted. Settled ALL = every video in this card is removed from Drive tonight (11:30). Continue?',()=>A.settleG(el,2),'Yes, settle all');return}}
  if(on&&!ok){confirmBox('Settled all '+ids.length+' videos? They leave To Post.',()=>A.settleG(el,2),'Yes, settle all');return}   /* 15 Dis (Mira): Settled sentiasa tanya */
  ids.forEach(id=>{const rm=get('readymeta',id)||{id};if(!!rm.settled!==on){const b=document.createElement('i');b.dataset.id=id;A.settle(b,1)}})};
A.dlItem=el=>{const it=get('items',el.dataset.id);save('items',Object.assign({},it,{downloaded:!it.downloaded}))};
A.itemPub=el=>moveItem(get('items',el.dataset.id),'published');
A.filePub=el=>{const n=el.dataset.x;save('published',{name:n,title:n.replace(/\.(mp4|mov|m4v)$/i,'').replace(/_FINAL$/i,'').replace(/[_-]+/g,' '),date:ymd(nowMY()),source:'file'});toast('Published')};
A.shConn=async()=>{try{const r=await MCP.callTool(GS,'get_values',{spreadsheetId:SHEET_ID,range:SH.PRODUCTS.range});sheetRaw.PRODUCTS=(r.payload||{}).values||[];dataBump();sheetState='ok';sheetErr=null;render();MCP.invalidate(GS,'get_values').catch(()=>{})}catch(e){sheetErr=e.code;toast(sheetErrText(e.code))}};
async function sheetAcc(tab,row,i,val){const t=SH[tab],raw=sheetRaw[tab];if(!raw)return;const ci=t.acc+i;const r=raw[row-1]=(raw[row-1]||[]).slice();const old=r[ci];r[ci]=val;
  try{await rowSave1(tab,row,[[ci+1,[val]]]);toast('Akaun disimpan dalam sheet')}catch(e){r[ci]=old;render();toast(e.code==='tool_error'?'Sheet tolak perubahan':sheetErrText(e.code))}}


/* Kad New Videos (2026-11-23, Mira): nama = ayat hook (baris pertama caption Sheet) supaya setiap video lain-lain,
   dengan status setiap video: tunggu upload / sedang upload ke Drive (bar %) / sedia download / belum dalam Sheet. */
function fileRow(f,g){if(!g)return null;return g.rows.find(r=>r.vid&&String(r.vid).trim()===fileVid(f.name))||(g.tab==='NON'&&g.rows.length===1?g.rows[0]:null)}
function newName(f,g){if(f.hook)return noEmoji(f.hook);const r=fileRow(f,g);const hook=r&&noEmoji(String(r.caption||'').split('\n')[0]).trim();return hook||f.name.replace(/\.(mp4|mov|m4v)$/i,'').replace(/_FINAL$/i,'').replace(/[_-]+/g,' ')}
function upState(f){const u=S.sync.finalsup||{};const fresh=Date.now()-(u.at||0)<15*60e3;
  if(f.drive)return {t:'Stored in GDrive',c:'var(--ok)'};
  if(fresh&&u.name===f.name)return {t:'Uploading to Drive',c:'var(--warn)',pct:u.pct||0};
  if(Date.now()-(f.mtime||0)<120e3)return {t:'Just rendered, wait a moment',c:'var(--warn)',spin:1};
  return {t:fresh&&(u.queue||[]).includes(f.name)?'In the upload queue':'Waiting to upload to Drive',c:'var(--muted)',spin:1}}
/* 24 Nov (Mira): New videos jadi senarai ringkas: nama hook + Preview (Drive) + POST NOW (lompat ke kad posting di bawah). */
function freshStrip(fr){if(!fr.length)return '';const sv=sheetView();
  return `<div class="card glass" id="tpnew" style="margin:10px 0;box-shadow:0 0 0 1.5px var(--ok) inset"><p class="eyebrow" style="margin:0">New videos without a card · ${fr.length}</p>
   ${fr.map(({f,g})=>{const st=upState(f),r=fileRow(f,g);const card=g&&sv&&sv.ready.some(x=>x.group.tab===g.tab&&x.group.start===g.start);
     const prev=f.drive?`<a class="btn sm" href="https://drive.google.com/file/d/${encodeURIComponent(f.drive)}/view" target="_blank" rel="noopener">${IC.ext}Preview</a>`:'';
     const stat=f.drive?'':st.pct!=null?`<div class="stbar" style="--c:${st.c}"><div class="stt"><span>${st.t}</span><span>${st.pct}%</span></div><div class="stg"><i style="width:${Math.max(3,st.pct)}%"></i></div></div>`:`<span class="pill" style="--pc:${st.c};margin-top:5px">${st.spin?'<i class="spin"></i>':''}${st.t}</span>`;
     return `<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--line,rgba(0,0,0,.08))"><div style="min-width:0"><strong>${esc(newName(f,g))}</strong><span class="meta" style="display:block">${esc(g?g.name+(r&&r.vid?' · VID '+r.vid:''):'Not in the Sheet yet')} · ${fmtD(f.mtime)}</span>${stat}</div>
       <div class="btns" style="gap:6px;margin-top:8px">${prev}<button class="btn sm solid tab" data-act="toCard" data-x="${card?`rg-${g.tab}-${g.start}`:''}" data-f="${esc(f.name)}">POST NOW</button></div></div>`}).join('')}</div>`}
/* 24 Nov (Mira): POST NOW tanpa kad (produk lama dah published / tiada dalam Sheet) = batch baru: baris baru dalam Sheet, kemudian lompat ke kad. */
/* 13 Dis 2026: baris kosong dan nombor dipilih oleh Sheet sendiri (row_new, dalam satu kunci), jadi dua peranti / Mac mini tak boleh dapat baris sama */
let batchBusy=false;
async function newBatch(fname){const files=((S.sync.topost||{}).files)||[];const f=files.find(x=>x.name===fname);if(!f)return;
  if(batchBusy)return;batchBusy=true;
  const groups=parseSheet()||[];const g=matchFile(f.name,groups);const tab=g?g.tab:'NON';
  const name=g?g.name:f.name.replace(/\.(mp4|mov|m4v)$/i,'').replace(/_FINAL$/i,'').replace(/[_-]+/g,' ').toUpperCase();const cap=f.hook||'';const F8=Array(8).fill('FALSE');
  const vals=tab==='PRODUCTS'?[name,g&&g.shopee||'','1',fileVid(f.name)||'1',cap,...F8]:[name,cap,...F8];
  toast('Buat baris baru dalam Sheet (batch baru)');
  try{const nw=await studioCall('row_new',{tab:ROWT[tab][0],no:1,list:[[[2,vals]]]}),row=nw.row;if(!row)throw {code:'tool_error'};MCP.invalidate(GS,'get_values').catch(()=>{});
    (sheetRaw[tab]||(sheetRaw[tab]=[]))[row-1]=[nw.no,...vals];dataBump();render(true);
    setTimeout(()=>{const c=document.getElementById(`rg-${tab}-${row}`);if(c)c.scrollIntoView({behavior:'smooth',block:'start'});toast('Kad baru dibuat. Tulis caption dan post')},300)}
  catch(e){toast(e&&e.code==='off'?'Sheet tak bersambung':'Tak dapat tulis ke Sheet')}finally{batchBusy=false}}
A.toCard=el=>{if(!el.dataset.x&&el.dataset.f){confirmBox('Video ni belum ada kad (produk lama dah published). Buat kad + baris baru dalam Sheet untuk batch baru?',()=>newBatch(el.dataset.f),'Ya, buat kad baru');return}
const c=document.getElementById(el.dataset.x);if(c){c.scrollIntoView({behavior:'smooth',block:'start'});c.animate&&c.animate([{boxShadow:'0 0 0 3px var(--ok) inset'},{boxShadow:'none'}],{duration:1600})}else toast('Video ni dah settled, tengok di tab Published')};
/* 2 Dis 2026: sekali setiap buka app, video Settled yang masih dalam 00. SIAP POST dihantar ke PERTAMA (Mac abaikan yang dah tiada) */
function postedSweep(){if(postedSweep.done||!window.studioJob)return;const sv=sheetView();if(!sv||!sv.gf)return;postedSweep.done=1;
  const keys={};(sv.groups||parseSheet()||[]).flatMap(g=>g.rows).filter(r=>isSettled(r)).forEach(r=>{const f=postedFile(r,sv);if(f)keys[f.name]=rmKey(r)});const names=Object.keys(keys);
  if(names.length)studioJob('final_posted',{names,keys},120000).catch(()=>{postedSweep.done=0})}
/* 3 Dis: proses Settled guna padanan fail yang sama dengan kad. */
function postedFile(r,sv){return rowFile(r,sv)}
/* sapu bila app dibuka (mana-mana tab), cuba setiap 5 s sampai data Sheet sedia */
{let n=0;const iv=setInterval(()=>{try{postedSweep()}catch(e){}if(postedSweep.done||++n>60)clearInterval(iv)},5000)}

/* ---------- Post ke platform (4 Dis 2026, Mira lulus lakaran https://claude.ai/artifact/9rtqAkNQLC9vBP3S4D7FrS) ----------
   Cara sama macam "Post ke IG" Trial (trial.js): satu butang setiap platform. Tekan di iPhone = caption platform tu (dengan #tag) disalin
   + video ke helaian kongsi iPhone, balik ke Studio = "Dah post ke X?" ✓ Dah = tick Scheduled r.sched[i] (data sama dengan baris DAH POST lama).
   Dah post = butang warna penuh "✓ X dah post", tekan = batal (confirm). "Copy caption" + "✓ Dah post" sentiasa ada (soalan hilang bila reload).
   Shopee Video (7 Dis): #tag sahaja (svTags) + buka page produk Shopee (link produk), bukan helaian kongsi. Komputer: salin caption + buka video di Drive.
   Video: trvGet (trial.js) sekeping-sekeping, Cache `ready-vid`. Auto ambil hanya video bertarikh hari ni / lewat; yang lain tekan "Ambil video". */
const RP_PL=[['tt',0,'TikTok'],['ig',1,'IG'],['fb',2,'FB'],['sv',3,'Shopee Video']];
const RPV={},RPQ=[];let rpRun=0;
/* 6 Dis 2026 (Mira): Shopee satu akaun sahaja, jadi SEMUA video (dua-dua akaun) dapat Shopee Video */
const rpPls=acc=>RP_PL;
/* YouTube Shorts (4 Dis 2026, Mira): video creative @miracikcit yang ada pelan dalam koleksi `ytplan` (id = nama fail) dapat baris "Post ke YT Shorts".
   Indeks 9 bukan lajur Sheet: tick disimpan dalam ytplan.done. Upload API dikunci Private oleh Google, jadi Mira upload sendiri dari app YouTube
   (helaian kongsi) dan pilih Schedule ikut tarikh di baris. Auto-Settled tunggu YT supaya video tak dibuang dari Drive sebelum masuk Shorts. */
const YT_I=9,YT_P=['yt',YT_I,'YT Shorts'];
const ytDoc=f=>f&&get('ytplan',f.name);
const ytOf=r=>{const sv=sheetView();return ytDoc(sv&&rowFile(r,sv))};
/* 5 Dis 2026 (Mira): YouTube = English. Video Creative VO yang ada salinan caption English (00. SIAP POST/YOUTUBE/SHORTS EN, Drive TO POST FINAL/YOUTUBE/SHORTS EN)
   bawa ytplan.en {file, drive}: butang Post ke YT Shorts buka fail English, bukan final Melayu. Tiada en = fail asal macam dulu. */
const ytFile=(y,f)=>y&&y.en&&y.en.drive&&!y.ms?{name:y.en.file,drive:y.en.drive}:f;
const ytWait=r=>{if(!freshData())return true;const y=ytOf(r);return !!y&&!y.done&&!y.skip};   /* data belum sedia = anggap tunggu YT (semakan Codex) */
const ytWhen=y=>{if(!y||!y.date)return '';const d=new Date(y.date+'T00:00');const [h,m]=String(y.time||'20:00').split(':').map(Number);
  return d.getDate()+' '+['Jan','Feb','Mac','Apr','Mei','Jun','Jul','Ogo','Sep','Okt','Nov','Dis'][d.getMonth()]+' · '+((h%12)||12)+(m?':'+String(m).padStart(2,'0'):'')+(h<12?' pagi':h<14?' tengah hari':h<19?' petang':' malam')};
/* 5 Dis 2026: kotak YT Shorts lama (ytBox) + baris YT dalam kad posting dibuang. Jadual penuh = tab YouTube › Shorts (youtube.js); hari ni = kotak merah YOUTUBE TODAY (ytToday). */
const ytTitle=y=>{const t=String(y.title||'').trim()||y.id.replace(/\.(mp4|mov)$/i,'').replace(/_FINAL$/i,'').replace(/[_-]+/g,' ');return /#shorts/i.test(t)?t.slice(0,100):t.slice(0,91).trim()+' #Shorts'};   /* had tajuk YouTube 100 (semakan Codex 5 Dis) */
A.ytCopy=el=>{const y=get('ytplan',el.dataset.id);if(y)copyText(ytTitle(y),'Tajuk YT Shorts dicopy')};
A.ytUndo=el=>{const y=get('ytplan',el.dataset.id);if(y)confirmBox('Tanda YT Shorts BELUM post?',()=>save('ytplan',Object.assign({},y,{done:false,doneAt:0})),'Ya, belum post')};
document.addEventListener('change',e=>{const i=e.target.closest&&e.target.closest('input[data-yt]');if(!i)return;const y=get('ytplan',i.dataset.yt);if(y&&y.title!==i.value.trim())save('ytplan',Object.assign({},y,{title:i.value.trim()}),true)});
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[data-ytd]');if(!a)return;const y=get('ytplan',a.dataset.ytd);if(y)copyText(typeof ytT==='function'?ytT(y):ytTitle(y),'Tajuk dicopy. Video dibuka di Drive: Share › YouTube')});
const ytCap=r=>{const t=noEmoji(String(r.caption||'').split('\n')[0]).replace(/\s+/g,' ').trim();return (t.length>90?t.slice(0,89).trim()+'…':t)+' #Shorts'};
/* rpAsk simpan juga awal caption: baris Sheet boleh beralih, jadi soalan hanya keluar pada video yang SAMA (semakan Codex 4 Dis) */
const rpSig=r=>noEmoji(String(r.caption||'')).replace(/\s+/g,' ').trim().slice(0,40);
function rpAskRaw(){try{const a=JSON.parse(localStorage.getItem('rpAsk')||'null');return a&&Date.now()-a.at<6*36e5?a:null}catch(e){return null}}
const rpAskGet=()=>{const a=rpAskRaw();return a?a.key:''};
const rpAskFor=(x,r)=>{const a=rpAskRaw();return !!a&&a.key===x&&a.sig===rpSig(r)};
function rpAskSet(key,r){try{if(key)localStorage.setItem('rpAsk',JSON.stringify({key,sig:r?rpSig(r):'',at:Date.now()}));else localStorage.removeItem('rpAsk')}catch(e){}}
function rpFind(tab,row){for(const g of parseSheet()||[])for(const r of g.rows)if(r.tab===tab&&r.row===row)return {g,r};return null}
/* 7 Dis 2026 (Mira): caption Shopee Video = #tag sahaja (tiada ayat, tiada @). Caption tanpa #tag = #tag Shopee biasa */
/* 15 Dis 2026 (Mira): caption Shopee = 5 #tag SAHAJA, campur BM + English, semua berkaitan produk (contoh plastik sampah: #PlastikSampah #TrashBag #TongSampah #Dustbin).
   TIADA tag umum (#BarangBerguna #ReviewJujur #MustHave dibuang, Mira: tak berkaitan). Tiada # yang ada "shopee", tiada ayat, tiada @.
   Sumber 1: doc sync/svtags {"NAMA PRODUK (huruf besar)":"#A #B #C #D #E"} ditulis Claude (studio.py merge) masa final / bila produk baru.
   Sumber 2 (produk belum ada dalam doc): #NamaProduk + # caption Sheet + SV_REL ikut kata kunci; kurang dari 5 lebih baik dari tag tak berkaitan. */
const SV_REL=[[/sampah|trash|garbage/,'#PlastikSampah #TrashBag #TongSampah #Dustbin'],[/kereta|dashcam|\bcar\b/,'#AksesoriKereta #CarAccessories'],[/pewangi|perfume|wangi|fragrance/,'#MinyakWangi #Fragrance'],
  [/mainan|\btoys?\b|kanak|budak|\bkids?\b/,'#MainanBudak #KidsToys'],[/period|haid|panties|\bpads?\b/,'#SeluarDalamHaid #PeriodCare'],[/blender|dapur|masak|kitchen|periuk|air ?fryer|kuali/,'#BarangDapur #KitchenTools'],
  [/baju|tudung|fesyen|fashion|dress|shawl/,'#BajuMuslimah #OOTD'],[/skincare|serum|krim|cream|kulit|sunscreen|cleanser/,'#PenjagaanKulit #Skincare'],[/makeup|lipstick|bedak|foundation/,'#MekapHarian #Makeup'],
  [/rumah|almari|\brak\b|storage|perabot/,'#BarangRumah #HomeOrganizer'],[/bayi|\bbaby\b/,'#BarangBaby #BabyEssentials'],[/\bmic|boya|microphone|kamera|camera|tripod|gadget|wireless/,'#MicWireless #ContentCreator'],
  [/cuci|pembersih|cleaning|\bmop\b|vacuum/,'#KemasRumah #HomeCleaning']];
const svName=n=>{const w=String(n||'').split(':')[0].replace(/&/g,' And ').replace(/\b(HS|CS|VID|BATCH|PART)\s*\d+\b/gi,'').match(/[\p{L}\p{N}]+/gu)||[];
  const t=w.map(x=>/\d/.test(x)?x.toUpperCase():x[0].toUpperCase()+x.slice(1).toLowerCase()).join('');return t&&t.length<=26?'#'+t:''};
const svClean=a=>{const seen=new Set();return a.filter(w=>{const k=String(w||'').toLowerCase();return /^#[\p{L}\p{N}_]+$/u.test(w)&&!/shopee/.test(k)&&!seen.has(k)&&seen.add(k)}).slice(0,5).join(' ')};
const svTags=(cap,name)=>{const M=(S.sync&&S.sync.svtags)||{},key=String(name||'').trim().toUpperCase(),fix=M[key];
  if(fix)return svClean(String(fix).split(/\s+/));
  const own=(String(cap||'').match(/#[\p{L}\p{N}\p{M}_]+/gu)||[]).filter(w=>!/shopee/i.test(w)).map(w=>w.replace(/(HS|CS)\d+$/i,'')).filter(w=>w.length>2),nm=svName(name);
  const src=(String(name||'').split(':')[0]+' '+own.join(' ')).toLowerCase(),rel=SV_REL.filter(([re])=>re.test(src)).flatMap(([,t])=>t.split(' '));
  return svClean([nm,...own,...rel])};
const rpCap=(h,pl)=>{if(pl==='yt'){const y=ytOf(h.r);return y&&String(y.title||'').trim()?ytTitle(y):ytCap(h.r)}const c=capVariants(h.r.caption,h.g.shopee,sellOf(h.r)||'',(h.g&&h.g.name)||(h.r.group&&h.r.group.name)||'');return pl==='sv'?svTags(h.r.caption,(h.g&&h.g.name)||(h.r.group&&h.r.group.name)):c[pl]};
const rpPlOf=i=>+i===YT_I?YT_P:+i===8?['tt',8,'TikTok juga']:RP_PL.find(z=>z[1]===+i);
const rpPhone=()=>typeof trPhone==='function'&&trPhone();
const rpLive=()=>typeof trLive==='function'&&trLive();
function rpPaint(key){ldPaint('data-rvp',key,RPV[key]||{});rpQPaint()}
/* butang yang menunggu: nombor giliran, dan boleh DITEKAN untuk diambil dulu (7 Dis 2026) */
const rpPos=key=>{const i=RPQ.findIndex(x=>x.key===key);return i<0?'':' · no. '+(i+1+(Object.values(RPV).some(q=>q.busy)?1:0))};
const rpWaitT=key=>'<i class="spin"></i>Queue'+rpPos(key).replace(' · no. ',' ');
function rpQPaint(){document.querySelectorAll('[data-rvq]').forEach(b=>{const q=RPV[b.dataset.rvq];if(!(q&&q.busy))(b.querySelector('.rpst')||b).innerHTML=rpWaitT(b.dataset.rvq)})}
const rpWaitBtn=(key,f)=>`<button type="button" class="rpb wait" data-act="rpGet" data-k="${esc(key)}" data-d="${esc(f.drive)}" data-n="${esc(f.name)}" data-z="${+f.size||0}" data-rvp="${esc(key)}" data-rvq="${esc(key)}" title="In queue. Tap to get this video first">${rpWaitT(key)}</button>`;
/* rk: 0 = hari ni, 1 = lewat / YouTube, 3 = esok. Giliran disusun ikut rk */
function rpWant(key,f,rk){rk=rk==null?1:rk;const q=RPV[key];if(q&&(q.file||q.busy||q.want))return;const h=RPQ.find(x=>x.key===key);if(h){if(rk>=h.rk)return;h.rk=rk}else RPQ.push({key,drive:f.drive,name:f.name,size:f.size,rk});RPQ.sort((a,b)=>a.rk-b.rk)}
const rpGetIt=(it,pr)=>trvGet(it.key,{drive:it.drive,file:it.name,size:it.size},{st:RPV,cn:'ready-vid',paint:rpPaint,pr});
async function rpQueue(){if(rpRun||!rpPhone()||!rpLive())return;rpRun=1;
  try{/* yang dah ada dalam phone: semua terus sedia, jangan beratur di belakang muat turun */
    let hit=0;for(const it of RPQ.slice())if(await trvHit(it.key,{drive:it.drive,file:it.name},RPV,'ready-vid')){const i=RPQ.indexOf(it);if(i>=0)RPQ.splice(i,1);hit=1}
    if(hit)trvShow();
    for(let n=0;n<12&&RPQ.length;n++){const it=RPQ.shift();const q=RPV[it.key]||{};if(q.file||q.busy)continue;
      await rpGetIt(it,it.rk>2?3:1);trvShow()}
    /* buang simpanan video yang dah tiada dalam 00. SIAP POST (Settled = Drive dibuang) */
    const sv=sheetView();if(sv&&sv.gf&&sv.gf.size&&freshData()&&window.caches){const keep=new Set([...sv.gf.values()].flat().filter(f=>f.drive).map(f=>f.svd||f.drive).concat((S.ytplan||[]).filter(y=>!y.done&&!y.skip).map(y=>y.en&&y.en.drive&&!y.ms?y.en.drive:'').filter(Boolean)).map(d=>'/trv/'+encodeURIComponent(d)));
      Object.keys(RPV).forEach(k=>{if(!RPV[k].busy&&!keep.has('/trv/'+encodeURIComponent(k.slice(3))))delete RPV[k]});
      const c=await caches.open('ready-vid');for(const rq of await c.keys()){if(keep.size&&!keep.has(trvBase(rq.url)))await c.delete(rq)}}}
  catch(e){}rpRun=0;if(RPQ.length)setTimeout(rpQueue,0)}
/* butang utama satu platform */
function rpMain(r,v,f,pl,i,lbl,x){const ph=rpPhone();
  if(!f)return `<button type="button" class="rpb ${pl} wait" data-act="rowFileMissing">${lbl}</button>`;
  if(!f.drive){const st=upState(f);return `<button type="button" class="rpb wait" disabled title="${esc(st.t)}">${esc(st.pct!=null?'Upload '+st.pct+'%':'Uploading')}</button>`}
  /* 7 Dis 2026 (Mira): Shopee Video = buka page produk Shopee, Mira post video dari page tu. Video di Drive = bulat 🎥. Tiada link = tampal dulu */
  if(pl==='sv'){const u=String((r.group&&r.group.shopee)||'').trim();
    return isUrl(u)?`<a class="rpb sv" href="${esc(u)}" target="_blank" rel="noopener" data-rpd="${esc(x)}" title="Copy hashtags + open the Shopee product page">${lbl}</a>`
      :`<button type="button" class="rpb sv wait" data-act="lkAdd" data-x="${esc(r.tab==='PRODUCTS'?'p|'+r.group.start:'n|'+rmKey(r))}">+ Link</button>`}
  if(!ph)return `<a class="rpb ${pl}" href="${esc('https://drive.google.com/file/d/'+encodeURIComponent(f.drive)+'/view')}" target="_blank" rel="noopener" data-rpd="${esc(x)}" title="Copy ${lbl} caption + open video">${lbl}</a>`;
  if(!rpLive())return `<button type="button" class="rpb wait" disabled>Offline</button>`;
  f=svF(f);   /* 15 Dis 2026 (Mira): iPhone tolak video besar (Kathwi 75 MB TikTok). Ada salinan kecil Mac mini = guna untuk SEMUA platform di phone; komputer kekal fail asal */
  const key='rv|'+f.drive,q=RPV[key]||{};const gd=`data-act="rpGet" data-k="${esc(key)}" data-d="${esc(f.drive)}" data-n="${esc(f.name)}" data-z="${+f.size||0}"`;
  if(q.file)return `<button type="button" class="rpb ${pl}" data-act="rpPost" data-x="${esc(x)}" data-k="${esc(key)}">${lbl}</button>`;
  if(q.busy||q.want)return `<button type="button" class="rpb wait ldbar" style="--p:${q.pct||0}%" disabled data-rvp="${esc(key)}" data-sh="1">${ldShort(q)}</button>`;
  if(RPQ.some(x=>x.key===key))return rpWaitBtn(key,f);
  if(q.err)return `<button type="button" class="rpb wait" ${gd} title="Video failed. Tap to try again">↻ Retry</button>`;
  const today=ymd(nowMY());if(v.date&&v.date<=today&&v.status!=='Excluded'){rpWant(key,f,v.date===today?0:1);setTimeout(rpQueue,0);return rpWaitBtn(key,f)}
  return `<button type="button" class="rpb wait" ${gd} title="Get video for ${lbl}">↓ ${lbl}</button>`}
/* YouTube: Short yang dah dirancang tapi belum Mira lulus = "Check first" (peraturan lulus dulu, 5 Dis). Ada salinan English = fail tu, diambil bila ditekan sahaja. */
function rpYt(r,v,f,y,x){if(y&&!y.skip&&!ytOk(y))return `<button type="button" class="rpb yt" data-act="ytCheck" title="Watch and approve this Short first">Check first</button>`;
  const g=y&&!y.skip?ytFile(y,f):f;return rpMain(r,g===f?v:{},g,'yt',YT_I,'Shorts',x)}
/* logo platform + ikon butang kad (15 Dis, lakaran butang akaun) */
const RP_PN={tt:'TikTok',ig:'IG',fb:'FB',yt:'YouTube',sv:'Shopee'};
/* 15 Dis 2026 (Mira): logo platform = sticker doodle paper cut buatan Codex (img/pl/*.webp, sumber CODEX GAMBAR/2026-12-15 Logo platform + profil Bonda), ganti lukisan SVG */
const rpLogo=pl=>`<img class="rplg" src="img/pl/${pl}.webp" alt="" width="32" height="32">`;
const RP_CPI='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M15 5.5V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h.5"/></svg>';
const RP_SWI='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"/></svg>';
function rpBlock(r,v,f){
  /* 8 Dis 2026 (Mira): butang ikut laluan (plRoute, sched.js). Hard sell slot @miracikcit: IG / FB = @miracikcitjuga pada tarikh lain, ditulis DALAM kad yang sama. 12 Dis (Mira): creative + soft sell ada Shopee Video dan YouTube (hasYT; tick dalam ytplan, bukan lajur Sheet, jadi tak masuk plRoute).
     8 Dis malam (lakaran v7): platform disusun 2 x 2 (TikTok, IG, FB, Shopee terakhir), setiap satu Post · Copy · ✓ sama saiz. */
  const G=parseSheet()||[];const pls=plRoute(r,v,schedX(G,schedPlan(G)));const xp=pls.find(p=>p.x);
  const y=hasYT(r)?ytDoc(f):null;if(hasYT(r)){const n=pls.findIndex(p=>p.pl==='sv');pls.splice(n<0?pls.length:n,0,{pl:'yt',i:YT_I,l:'Shorts',a:v.acc||''})}   /* 15 Dis (Mira): YouTube = Shorts sahaja; video panjang Mira upload dari desktop */
  /* 15 Dis 2026 (Mira, lakaran butang akaun, Gaya A): satu baris satu butang = logo platform + gambar profil + NAMA AKAUN PENUH; tarikh lain / keadaan = baris kecil dalam butang (kotak kuning dibuang) */
  const nmOf=p=>p.pl==='sv'?'Shopee Video':p.pl==='yt'?'miracikcit':p.a||'no account',lblOf=p=>p.pl==='sv'?'Shopee':RP_PN[p.pl]+' '+nmOf(p);
  /* 15 Dis 2026 (Mira, petang): SEMUA butang platform tunjuk waktu schedule. IG / FB juga = tarikh sendiri; TikTok / platform utama = tarikh slot kad (v.date · v.time) */
  /* 15 Dis 2026 (lakaran missed no. 6): tarikh dari plRoute (p.d / p.t). Platform belum ditick yang masanya dah lepas = masa baru (hari ni / esok), bukan tarikh lama */
  /* 15 Dis 2026 (lakaran missed): teks pendek ikut lakaran supaya masa tak terpotong di skrin 390 px (dulu "Schedule: Tomorrow · Wed 16 De..."): Today · 2pm / Wed 16 Dec · 12pm */
  const when=(d,t)=>(d===ymd(nowMY())?'Today':tpDayLbl(d).replace(/^.*· /,''))+(t?' · '+timeLbl(t):'');
  const subOf=p=>{const t=p.x?p.t:(p.t||v.time);return p.none?'<small class="d">No empty slot in 14 days</small>':p.pl==='yt'?'<small>Shorts</small>':p.pl!=='sv'&&p.d?`<small class="d">Schedule: ${esc(when(p.d,t))}</small>`:''};
  const face=(p,st)=>rpLogo(p.pl)+(p.pl==='sv'?'':accAv(nmOf(p)))+`<span class="rpn"><b>${esc(nmOf(p))}</b>${st?`<small${p.x||p.none?' class="d"':''}><span class="rpst">${st}</span>${p.none?' · no slot':p.x&&p.d?' · '+esc(when(p.d,p.t)):''}</small>`:subOf(p)}</span>`;
  const wrap=(p,h)=>{const m=h.match(/^(<(button|a)\b[^>]*>)([\s\S]*)<\/\2>$/);if(!m)return h;const c=m[3],l=lblOf(p),st=c===l||c==='Shorts'?'':c==='↓ '+l||c==='↓ Shorts'?'Tap to get video':c;return m[1]+face(p,st)+'</'+m[2]+'>'};
  const pk=projKey(r,G),bdm=bdMap()[pk],rm0=get('readymeta',rmKey(r))||{},bdc=isAiRow(r)||tpIsPov(r,f)?'':v.acc===BONDA?'b':bdm==='-'?'x':rm0.nobd||bdProj(pk)?'m':'';   /* Codex 15 Dis: semua video projek layak ada ikon, supaya Mira boleh pilih video LAIN untuk Bonda */
  let ask='';
  /* 15 Dis 2026 (Mira, Lakaran 2 no. 1): platform seterusnya menyala sendiri; semua siap = butang Settled besar di tempat sama; selepas Settled = Undo 1 minit */
  const onP=p=>p.pl==='yt'?!!(y&&y.done):p.i===8?tpOn(r,8):!!r.sched[p.i];const cnt=pls.filter(p=>p.pl!=='yt'&&p.pl!=='sv'&&!p.none),nOn=cnt.filter(onP).length,nx=pls.find(p=>!p.none&&p.pl!=='sv'&&!onP(p));   /* 15 Dis (Lakaran 2 no. 11): Shopee tak dikira dalam kad, ada kotak Shopee Video sendiri */
  const js=justSettled(r),st=isSettled(r),all=cnt.length>0&&nOn===cnt.length;
  const prog=cnt.length?`<div class="rpprog${all?' all':''}"><span><b>${nOn} of ${cnt.length}</b> posted${nx&&!all?' · next: '+esc(lblOf(nx)):''}</span><i><s style="width:${Math.round(nOn/cnt.length*100)}%"></s></i></div>`:'';
  const setB=js?`<div class="rpset done" role="status"><span>✓ Settled</span><button type="button" class="rps" data-act="settle" data-id="${esc(rmKey(r))}">Undo</button><small>Kad ni tutup dalam 1 minit</small></div>`
    :!st&&all?`<button type="button" class="rpset" data-act="settle" data-id="${esc(rmKey(r))}">✓ Settled</button>`:'';
  const cells=pls.map(p=>{const pl=p.pl,i=p.i,lbl=lblOf(p);const x=r.tab+'|'+r.row+'|'+i;const on=pl==='yt'?!!(y&&y.done):i===8?tpOn(r,8):!!r.sched[i];
    const cap=`<button type="button" class="rps ic" data-act="cap" data-x="${r.tab}|${r.row}|${pl}" aria-label="Copy ${pl==='sv'?'hashtags':pl==='yt'?'title':'caption'} for ${lbl}">${RP_CPI}</button>`;
    const chg=pl==='tt'&&i===0&&bdc&&!on?`<button type="button" class="rpchg" data-act="bdChg" data-id="${esc(rmKey(r))}" data-k="${esc(pk)}" data-c="${bdc}" data-a="${esc(v.acc&&v.acc!==BONDA?v.acc:r.tab==='NON'?'miracikcit':'')}" data-t="${esc(bdAuto()[pk]||'')}" aria-label="Change TikTok account for this video">${RP_SWI}</button>`:'';
    if(!on&&rpAskFor(x,r))ask=`<div class="rpask" role="group" aria-label="Posted to ${lbl}?"><b>Posted to ${lbl}?</b><button type="button" class="rps y" data-act="rpYes" data-x="${esc(x)}">✓ Yes</button><button type="button" class="rps" data-act="rpNo">Not yet</button><button type="button" class="rpl" data-act="cap" data-x="${r.tab}|${r.row}|${pl}">Copy caption again</button></div>`;
    /* 10 Dis 2026 (Mira): tanda posted = bulatan berwarna di KIRI butang platform (dulu kotak putih ✓ sebelah Copy: tak nampak, senang tertekan). Copy kekal di kanan. */
    if(on)return `<div class="rpc"><button type="button" class="rpk on" data-act="rpUndo" data-x="${esc(x)}" aria-pressed="true" aria-label="${lbl} posted. Tap to undo">✓</button><button type="button" class="rpb ${pl} on" data-act="rpUndo" data-x="${esc(x)}" aria-pressed="true" aria-label="${lbl} posted. Tap to undo">${face(p)}</button>${cap}</div>`;
    const bz=pl==='tt'&&i===0&&(ui.bdBusy||{})[rmKey(r)];
    if(bz){const pp=bdPct(bz);return `<div class="rpc"><span class="rpk" aria-hidden="true"></span><button type="button" class="rpb wait ldbar" disabled data-bdp="${esc(rmKey(r))}" style="--p:${pp}%" aria-label="Moving TikTok to ${esc(bz.to)}">${rpLogo('tt')}${accAv(bz.to)}<span class="rpn"><b>${esc(bz.to)}</b><small><span class="rpst"><i class="spin"></i>Moving… ${pp}%</span></small></span></button>${cap}</div>`}
    const mb=pl==='yt'?rpYt(r,v,f,y,x):rpMain(r,v,f,pl,i,lbl,x);
    return `<div class="rpc"><button type="button" class="rpk" data-act="rpYes" data-x="${esc(x)}" aria-pressed="false" aria-label="Mark ${lbl} as posted"></button>${wrap(p,nx===p&&!st?mb.replace('class="rpb ','class="rpb nx '):mb)}${chg}${cap}</div>`}).join('');
  return `<div class="rpg rp1">${prog}${ask}${cells}${setB}</div>`}
/* tekan = salin caption + helaian kongsi DALAM ketikan yang sama (tiada await sebelum share, macam A.trIg) */
A.rpPost=async el=>{const x=el.dataset.x,q=RPV[el.dataset.k];if(!q||!q.file){render(true);return}
  const [tab,row,i]=x.split('|');const h=rpFind(tab,+row);const p=rpPlOf(i);if(!h||!p)return;
  const d={files:[q.file]};if(!navigator.canShare(d)){toast('Phone ni tak boleh kongsi video. Update iOS');return}
  let copied=true;const cp=navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(rpCap(h,p[0])).catch(()=>{copied=false}):(copied=false,Promise.resolve());
  const t0=Date.now(),sh=navigator.share(d);rpAskSet(x,h.r);el.classList.add('ldbar','go');el.innerHTML='<i class="spin"></i>Opening…';
  try{await sh;await cp;toast(copied?p[2]+' caption copied. In '+p[2]+': Paste':'Tap Copy, then paste')}
  catch(e){await cp;rpAskSet('');const ms=Date.now()-t0,fast=ms<700,mb=Math.round((q.file.size||0)/1e6);   /* 15 Dis (Mira, Kathwi VID 3 TikTok): tolak < 0.7 s = iPhone tolak fail, bukan Mira tutup. Sama macam svShare */
    try{saveDoc('sync/sharediag',{at:Date.now(),pl:p[2],name:q.file.name,mb,ms,en:String(e&&e.name||''),em:String(e&&e.message||'').slice(0,200),ua:navigator.userAgent.slice(0,160)})}catch(_){}
    toast(e&&e.name==='AbortError'&&!fast?'Cancelled':'iPhone could not open this video ('+mb+' MB). Tap again, or post from Drive')}
  render(true)};
A.rpGet=async el=>{const key=el.dataset.k;if(RPV[key]&&RPV[key].busy)return;const it={key,drive:el.dataset.d,name:el.dataset.n,size:+el.dataset.z||0};const i=RPQ.findIndex(x=>x.key===key);if(i>=0)RPQ.splice(i,1);
  if(!(RPV[key]&&RPV[key].file))RPV[key]={want:1,pr:0};const p=rpGetIt(it,0);render(true);await p;trvShow();if(RPV[key]&&RPV[key].file)toast('Video ready. Tap the platform to post')};
/* 7 Dis 2026: siapkan video SEBELUM Mira buka To Publish. Bila Studio dibuka (mana-mana tab) atau dibuka semula: hari ni dulu, lewat, kemudian esok.
   iPhone tak benarkan muat turun masa app ditutup, sebab tu esok diambil awal. */
let rpWarmAt=0;
function rpWarm(){if(!rpPhone()||!rpLive()||!freshData()||document.hidden||Date.now()-rpWarmAt<6e5)return false;
  let L=[];window.__rm={};try{const sv=sheetView();if(!sv||!sv.gf||!sv.gf.size)return false;const plan=schedPlan(sv.groups||parseSheet()||[]),today=ymd(nowMY()),tmr=addDays(today,1);
    sv.ready.forEach(r=>{const v=plan.get(schKey(r));if(!v||!v.date||v.date>tmr||v.status==='Excluded'||plRoute(r,v).every(p=>p.pl==='sv'||p.none||(p.i===8?tpOn(r,8):r.sched[p.i])))return;const f=rowFile(r,sv);if(f&&f.drive)L.push([svF(f),v.date===today?0:v.date<today?1:3])})}
  catch(e){return false}finally{window.__rm=null}
  rpWarmAt=Date.now();L.forEach(([f,rk])=>rpWant('rv|'+f.drive,f,rk));rpQueue();return true}
(function(){let n=0;const t=setInterval(()=>{if(rpWarm()||++n>30)clearInterval(t)},4000)})();
/* balik ke Studio: video yang terputus masa phone tidur disambung sendiri */
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;let e=0;[RPV,typeof TRV==='object'?TRV:{}].forEach(S0=>Object.keys(S0).forEach(k=>{if(S0[k].err&&!S0[k].busy){delete S0[k];e=1}}));
  if(e){rpWarmAt=0;trvShow()}setTimeout(rpWarm,1500)});
const rpTick=(tab,row,i)=>A.tick({dataset:{x:tab+'|'+row+'|sched|'+i}});
const ytSet=(r,on)=>{const sv=sheetView();const f=sv&&rowFile(r,sv);if(!f){toast('Video file not found yet. Try again later');render(true);return}const y=ytDoc(f);
  /* tiada pelan Short: rekod dibuat masa ditanda (card:1); dibatalkan = skip, supaya tak masuk giliran Shorts */
  const b=y||{id:f.name,date:ymd(nowMY()),time:'20:00',card:1};
  save('ytplan',Object.assign({},b,on?{done:true,doneAt:Date.now(),skip:false}:{done:false,doneAt:0,skip:!!b.card}))};
A.rpYes=el=>{const [tab,row,i]=el.dataset.x.split('|');rpAskSet('');const h=rpFind(tab,+row);if(+i===YT_I){if(h)ytSet(h.r,true);return}if(h&&!(+i===8?tpOn(h.r,8):h.r.sched[+i]))rpTick(tab,row,i);else render(true)};
A.rpNo=()=>{rpAskSet('');render(true)};
A.rpUndo=el=>{const [tab,row,i]=el.dataset.x.split('|');const p=rpPlOf(i)||[];
  confirmBox('Mark '+(p[2]||'')+' as NOT posted?',()=>{const h=rpFind(tab,+row);if(!h)return;if(+i===YT_I)ytSet(h.r,false);else if(+i===8?tpOn(h.r,8):h.r.sched[+i])rpTick(tab,row,i)},'Yes, not posted')};
/* komputer: link Drive biasa (buka video), salin caption pada ketikan yang sama, kemudian tanya "Dah post?" */
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[data-rpd]');if(!a)return;const x=a.dataset.rpd;const [tab,row,i]=x.split('|');
  const h=rpFind(tab,+row);const p=rpPlOf(i);if(h&&p)copyText(rpCap(h,p[0]),p[0]==='sv'?'Hashtags copied. Shopee product page opened':p[2]+' caption copied. Video opened in Drive');rpAskSet(x,h&&h.r);setTimeout(()=>render(true),400)});
/* lukis semula hanya dalam To Publish tanpa medan sedang ditaip (trvShow), jangan ganggu tab lain (semakan Codex 4 Dis) */
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&rpAskGet()&&typeof trvShow==='function')trvShow()});

/* 10 Dis 2026: carian To Post (nama produk + teks hook / caption). Tapis terus dalam DOM supaya papan kekunci tak tertutup */
function tpQApply(){const q=String(ui.tpQ||'').trim().toLowerCase(),C=[...document.querySelectorAll('.tp .tpc[data-q]')];let n=0;
  C.forEach(c=>{const ok=!q||c.dataset.q.includes(q);c.hidden=!ok;if(ok)n++});
  document.querySelectorAll('.tp .tpdg').forEach(s=>{s.hidden=!s.querySelector('.tpc[data-q]:not([hidden])')});
  const h=document.getElementById('tpQn');if(h){const t=+h.dataset.n||C.length;h.textContent=q||ui.tpPF?'Found '+n+' of '+C.length:'Posting cards · '+t}
  const z=document.querySelector('.tp .tpqnone');if(z)z.hidden=!q||n>0}
document.addEventListener('input',e=>{if(e.target&&e.target.id==='tpQ'){ui.tpQ=e.target.value;tpQApply()}});
A.tpPF=el=>{ui.tpPF=el.dataset.id||'';render(true)};
/* 15 Dis 2026 (Mira, Lakaran 2 no. 11): KOTAK SHOPEE VIDEO HARIAN (atas To Post). Hard sell + soft sell (creative yang ada link Shopee) yang harinya dah sampai
   dan Shopee belum ditanda. Save all = ambil semua video (bar % + spinner), kemudian simpan ke Photos sekali gus atau 3 sekali (phone lambat).
   Setiap baris: Caption = salin 5 #tag Shopee (A.cap, x = tab|row|sv); Open = salin #tag + buka page produk Shopee (pengendali a[data-rpd]), bulatan = dah post (tick Shopee). Kad video siap tanpa Shopee (tpDone). */
const svN=n=>n+' video'+(n>1?'s':'');
const svDay=v=>v.free?(v.live||v.date):v.date;
/* 15 Dis 2026 (Mira: "download semua, ABIG tak ada, macam kena ganti"): jadual Auto bergerak sepanjang hari (slot lepas masa tanpa tick = esok,
   video lain naik ke hari ni). Dulu senarai dikira semula setiap kali, jadi video yang dah disimpan ke Photos boleh hilang dari senarai dan video lain masuk.
   Sekarang senarai HARI INI dibekukan dalam phone (localStorage svDay: d tarikh, k = rmKey ikut susunan, sv = id Drive yang dah disimpan ke Photos).
   Video kekal dalam senarai sampai bulatan Shopee ditanda / Settled / Excluded walaupun jadual mengalihnya. Video baru masuk = ditambah di bawah, belum disimpan.
   Butang simpan hanya simpan video yang BELUM disimpan, ikut id Drive (data-ids), bukan nombor kedudukan. Setiap baris tunjuk "in Photos" bila dah disimpan. */
const svSnap=()=>{let o=null;try{o=JSON.parse(localStorage.getItem('svDay')||'null')}catch(e){}const td=ymd(nowMY());return o&&o.d===td&&Array.isArray(o.k)?Object.assign({sv:[]},o):{d:td,k:[],sv:[]}};
const svSnapPut=o=>{try{localStorage.setItem('svDay',JSON.stringify(o))}catch(e){}};
function svList(){const sv=sheetView();if(!sv)return [];const G=sv.groups||parseSheet()||[],plan=schedPlan(G),td=ymd(nowMY()),sn=svSnap();
  const ok=({r,v})=>!isSettled(r)&&!r.sched[3]&&!isAiRow(r)&&v.status!=='Excluded'&&(r.tab==='PRODUCTS'||isUrl(String((r.group&&r.group.shopee)||'').trim()));
  const all=sv.ready.map(r=>({r,v:plan.get(schKey(r))||{},f:rowFile(r,sv)})).filter(ok);
  const old=sn.k.map(k=>all.find(o=>rmKey(o.r)===k)).filter(Boolean);
  const neu=all.filter(o=>!old.includes(o)&&svDay(o.v)&&svDay(o.v)<=td).sort((a,b)=>((a.v.date||'')+(a.v.time||'')).localeCompare((b.v.date||'')+(b.v.time||'')));
  if(neu.length){sn.k=sn.k.concat(neu.map(o=>rmKey(o.r)));svSnapPut(sn)}
  return old.concat(neu)}
/* 15 Dis 2026: final besar (> 80 MB) ditolak helaian kongsi iOS (AbortError terus). Mac mini buat salinan kecil untuk Shopee SAHAJA
   (sync/topost medan svd = id Drive, svz = saiz; worker.py sv_small_run). Kotak Shopee guna salinan kecil kalau ada, kalau tiada fail asal. */
const svF=f=>f&&f.drive&&f.svd?{name:f.name,drive:f.svd,size:f.svz||0}:f;
const svKeys=L=>L.filter(o=>o.f&&o.f.drive).map(o=>'rv|'+svF(o.f).drive);
const svSaved=o=>{if(!o.f||!o.f.drive)return false;const L=svSnap().sv;return L.includes(svF(o.f).drive)||L.includes(o.f.drive)};
const svPct=ks=>ks.length?Math.round(ks.reduce((s,k)=>{const q=RPV[k]||{};return s+(q.file?100:(+q.pct||0))},0)/ks.length):0;
const svBarH=ks=>`<i class="spin"></i>Getting videos · <b>${ks.filter(k=>RPV[k]&&RPV[k].file).length} of ${ks.length}</b> · ${svPct(ks)}%`;
function svBox(){if(ui.tpCardDay)return '';const L=svList();if(!L.length)return '';const ph=rpPhone(),T=L.filter(o=>!svSaved(o)),ks=svKeys(T),got=ks.filter(k=>RPV[k]&&RPV[k].file).length,nSaved=L.length-T.length;
  const ids=(x,y)=>ks.slice(x,y).map(k=>k.slice(3)).join(',');
  const busy=ks.some(k=>{const q=RPV[k];return (q&&(q.busy||q.want)&&!q.file)||RPQ.some(x=>x.key===k)});let save='';
  if(ph&&ks.length){if(got===ks.length){const ch=[];for(let i=0;i<ks.length;i+=3)ch.push([i,Math.min(i+3,ks.length)]);
      save=`<div class="btns svsv"><button type="button" class="btn solid shopee" data-act="svShare" data-ids="${esc(ids(0,ks.length))}">Save ${nSaved?svN(ks.length).replace(' ',' new '):svN(ks.length)} to Photos</button></div>`
        +(ks.length>3?`<div class="svch"><span>Phone lambat? Simpan 3 sekali:</span>${ch.map(([a,b])=>`<button type="button" class="btn sm" data-act="svShare" data-ids="${esc(ids(a,b))}">${a+1}–${b}</button>`).join('')}</div>`:'')}
    else if(busy)save=`<div class="svbar ldbar" id="svbar" role="status" style="--p:${svPct(ks)}%">${svBarH(ks)}</div>`;
    else save=`<div class="btns svsv"><button type="button" class="btn solid shopee" data-act="svGet">${nSaved?'Save new · '+svN(ks.length):'Save all · '+svN(ks.length)}</button></div>`}
  if(ph&&nSaved)save=`<p class="tpfinn svok">${ks.length?nSaved+' video dah dalam Photos. '+svN(ks.length).replace(/videos?/,'video')+' baru masuk senarai, simpan yang baru sahaja.':'Semua '+svN(nSaved).replace(/videos?/,'video')+' dah disimpan ke Photos.'}</p>`+(ks.length?save:'');
  else if(!ph)save=`<p class="tpfinn">Buka Studio dalam phone untuk simpan video ke Photos.</p>`;
  const rows=L.map(o=>{const r=o.r,x=r.tab+'|'+r.row+'|3',u=String((r.group&&r.group.shopee)||'').trim(),k=tpKind(r,o.f);
    const open=isUrl(u)?`<a class="btn sm shopee svo" href="${esc(u)}" target="_blank" rel="noopener" data-rpd="${esc(x)}" aria-label="Copy hashtags and open the Shopee page for ${esc(r.group.name)}">Open</a>`
      :`<button type="button" class="btn sm svo" data-act="lkAdd" data-x="${esc(r.tab==='PRODUCTS'?'p|'+r.group.start:'n|'+rmKey(r))}">+ Link</button>`;
    return `<div class="svr"><button type="button" class="rpk" data-act="rpYes" data-x="${esc(x)}" aria-pressed="false" aria-label="Mark Shopee as posted for ${esc(r.group.name)}"></button><span class="svn"><b>${esc(r.group.name)}</b><small>${tpTag(k)}${r.vid?' VID '+esc(r.vid):''}${o.f&&!o.f.drive?' · uploading':!o.f?' · no file yet':svSaved(o)?' · <span class="svin">✓ in Photos</span>':''}</small></span><button type="button" class="btn sm svc" data-act="cap" data-x="${esc(r.tab+'|'+r.row+'|sv')}" aria-label="Copy Shopee caption for ${esc(r.group.name)}">Caption</button>${open}</div>`}).join('');
  return `<section class="tpdg tpsv" id="tpsv"><p class="tpday">Shopee Video today · ${L.length}</p><p class="tpfinn">Simpan semua video ke Photos sekali, kemudian post satu-satu dari page Shopee. Tekan bulatan lepas post.</p>${save}<div class="svl">${rows}</div></section>`}
let svT=0;
A.svGet=()=>{const ks0=svList().filter(o=>o.f&&o.f.drive&&!svSaved(o));ks0.forEach(o=>{const f=svF(o.f);rpWant('rv|'+f.drive,f,0)});const ks=svKeys(ks0);setTimeout(rpQueue,0);render(true);clearInterval(svT);
  svT=setInterval(()=>{const b=document.getElementById('svbar'),got=ks.filter(k=>RPV[k]&&RPV[k].file).length,err=ks.some(k=>RPV[k]&&RPV[k].err&&!RPV[k].busy);
    if(b){b.style.setProperty('--p',svPct(ks)+'%');b.innerHTML=svBarH(ks)}
    if(got===ks.length||err||!b){clearInterval(svT);render(true);if(err)toast('One video failed. Tap Save all again');else if(got===ks.length)toast('Videos ready. Tap Save to Photos')}},700)};
/* tekan = helaian kongsi terus (tiada await sebelum share). Banyak video sekali tak lepas = cadang 3 sekali */
A.svShare=async el=>{const ids=String(el.dataset.ids||'').split(',').filter(Boolean),ks=ids.map(i=>'rv|'+i),files=ks.map(k=>RPV[k]&&RPV[k].file).filter(Boolean);
  if(!files.length||files.length<ks.length){render(true);return}const d={files};
  if(!navigator.canShare||!navigator.canShare(d)){toast(files.length>3?'Too many at once. Save 3 at a time':'This phone cannot share videos. Update iOS');return}
  const t0=Date.now();try{await navigator.share(d);const sn=svSnap();ids.forEach(i=>{if(!sn.sv.includes(i))sn.sv.push(i)});svSnapPut(sn);render(true);toast('Saved. Now tap Open for each video')}catch(e){const fast=Date.now()-t0<700,mb=Math.round(files.reduce((a,f)=>a+(f.size||0),0)/1e6);   /* 15 Dis: tolak < 0.7 s = iPhone tolak, bukan Mira tutup */
    toast(e&&e.name==='AbortError'&&!fast?'Cancelled':files.length>1?'iPhone could not open these '+files.length+' videos ('+mb+' MB). Save 1 at a time':'iPhone could not open this video ('+mb+' MB). Wait for the smaller copy, then try again')}};
