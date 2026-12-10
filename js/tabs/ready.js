/* ---------- READY TO PUBLISH ---------- */
function capVariants(cap,link){const c=noEmoji(cap);const ps=c.split(/\n\s*\n/).map(p=>p.trim()).filter(Boolean);const isTags=p=>p.split(/\s+/).every(w=>/^[#@]/.test(w));
  const body=ps.filter(p=>!isTags(p)),tags=ps.filter(isTags);
  const strip=p=>p.split(/\s+/).filter(w=>!/shopee/i.test(w)).join(' ');
  return {fb:[body.join('\n\n'),link||'',tags.join('\n\n')].filter(Boolean).join('\n\n'),ig:[body.join('\n\n'),tags.join('\n\n')].filter(Boolean).join('\n\n'),tt:[body.join('\n\n'),tags.map(strip).filter(Boolean).join('\n\n')].filter(Boolean).join('\n\n')}}
/* 7 Dis 2026 (Mira): Link Shopee pada SEMUA kad, sebelah Settled. Ada link = copy; tiada = "+ Link Shopee" untuk tampal.
   x: p|<baris> = Sheet PRODUCTS (medan tampal dalam kad), n|<metaKey> = NON PRODUCT (readymeta.shopee), i|<id> = kad dari app (items.shopee) */
const lkBtn=(u,x)=>u?`<button type="button" class="btn solid shopee" data-act="copy" data-x="${esc(u)}">${IC.links}Link Shopee</button>`:`<button type="button" class="btn shopee lkadd" data-act="lkAdd" data-x="${esc(x)}">+ Link Shopee</button>`;
A.lkAdd=el=>{const x=el.dataset.x;if(x[0]==='p'){const n=document.getElementById('rs-'+x.slice(2));if(n){n.focus();n.scrollIntoView({block:'center'})}return}
  modal(`<h2>Link Shopee</h2><input class="inp" id="lkNew" placeholder="Paste Shopee link here" inputmode="url"><div class="btns" style="justify-content:space-between;margin-top:14px"><button class="btn" data-act="closeModal">Cancel</button><button class="btn solid tab" data-act="lkAddSave" data-x="${esc(x)}">Save</button></div>`);const n=$('#lkNew');n&&n.focus()};
A.lkAddSave=el=>{const u=($('#lkNew')||{}).value.trim(),c=el.dataset.x[0]==='i'?'items':'readymeta',id=el.dataset.x.slice(2);if(!isUrl(u)){toast('Link must start with https://');return}
  save(c,Object.assign({},get(c,id)||{id},{shopee:u}));A.closeModal(el);toast('Shopee link saved')};
/* 8 Dis 2026 (Mira lulus lakaran v7): satu blok video padat, diguna dalam Cards (dalam kad produk) dan Today (ikut akaun).
   Baris 1: Excluded (paling kiri) · tarikh ✎ · 🎥 · Shopee · Settled. Baris 2: tajuk. Baris 3: akaun (gambar + nama) + jenis. Kemudian platform 2 x 2 (rpBlock). */
function tpVid(r,multi,inToday){const sv=sheetView(),G=sv.groups||parseSheet()||[],plan=schedPlan(G);const rm=get('readymeta',rmKey(r))||{};const done=isPub(r);const k=schKey(r);const v=plan.get(k)||{};const exc=v.status==='Excluded';
  const late=!exc&&v.date&&v.status!=='Scheduled'&&!r.sched.some(Boolean)&&dayDiff(ymd(new Date()),v.date)<=3;const f=rowFile(r,sv);const sh=r.group&&r.group.shopee;
  return `<div class="vid tpv" id="rv-${r.tab}-${r.row}">
   <div class="tpv1">${chk(exc,'schExc',k,'Excluded')}${tpLine(k,v,late)}${f?(f.drive?vidBtn(f,rm.downloaded,rmKey(r)):''):`<button type="button" class="tpvb off" data-act="rowFileMissing" aria-label="Video file not ready">❌</button>`}${sh?`<button type="button" class="btn sm shopee tpsl" data-act="copy" data-x="${esc(sh)}">Shopee</button>`:''}${multi||inToday?chk(false,'settle',rmKey(r),'Settled'):''}</div>
   <div class="tptitle">${r.vid?'VID '+esc(r.vid)+' · ':''}${esc(noEmoji(String(r.caption).split('\n')[0]))}${done?` <span class="pill">All posted</span>`:''}</div>
   <div class="tpv2">${exc||!v.acc?'':tpAcc(v.acc)}${tpTag(tpKind(r,f))}${exc?'':tpMoved(r,v)}${f&&!f.drive?dlBtn(f,rm.downloaded,rmKey(r),'dl'):''}</div>
   ${rpBlock(r,v,f)}</div>`}
V.ready=()=>{const sv=sheetView();const items=appReady(sv);
  if(!sv)return head('Sheet CONTENT 2026')+sheetNote()+lsChoice()+itemReady(items);
  const byG=new Map();sv.ready.forEach(r=>{if(!byG.has(r.group))byG.set(r.group,[]);byG.get(r.group).push(r)});
  const groups=[...byG.entries()].map(([g,rows])=>({g,rows:rows.map(r=>({r,d:deadline(rowStart(r,sv),7)}))}));
  /* 24 Nov (Mira): jadual posting dalam kad sedia ada; kad disusun ikut slot terawal */
  const plan=schedPlan(sv.groups||parseSheet()||[]);const g1=x=>x.rows.reduce((m,{r})=>{const v=plan.get(schKey(r));return v&&v.date&&v.status!=='Excluded'&&(v.date+v.time)<m?v.date+v.time:m},'9999');
  groups.sort((a,b)=>g1(a)<g1(b)?-1:g1(a)>g1(b)?1:Math.min(...a.rows.map(x=>x.d?x.d.left:99))-Math.min(...b.rows.map(x=>x.d?x.d.left:99)));
  const fresh=freshFinals().map(f=>({f,g:matchFile(f.name,sv.groups)}));
  /* 25 Nov (Mira): rupa baru. Tajuk nombor + kalendar mini + cip + jadual dua akaun (jadual.js), kemudian kad posting padat. */
  const allG=sv.groups||parseSheet()||[];
  /* 6 Dis 2026 (Mira): video AI kumpulan sendiri, kotak hijau berasingan di bawah kad biasa */
  const tpCard=({g,rows})=>{
    const sug=!g.shopee&&S.items.find(it=>it.shopee&&nrm(g.name).startsWith(nrm(it.title).slice(0,8)));
    const isNew=fresh.some(x=>x.g===g);
    const v0=plan.get(schKey(rows[0].r))||{},k0=tpKind(rows[0].r,sv?rowFile(rows[0].r,sv):null)[0],acc0=v0.acc==='miracikcitjuga'?'j':v0.acc==='miracikcit'?'m':'';
    const q0=[g.name].concat(rows.map(({r})=>tpHook(r))).join(' ').toLowerCase();
    return `<div class="card glass tpc" id="rg-${g.tab}-${g.start}" data-q="${esc(q0)}" data-pf="${acc0} ${k0}"${isNew?' style="box-shadow:0 0 0 1.5px var(--ok) inset"':''}><div class="rowh"><div><h3 style="font-size:14px">${isNew?'<span class="pill" style="--pc:var(--ok);margin-right:6px">New</span>':''}${esc(g.name)}</h3><div class="meta">${g.tab==='PRODUCTS'?'No. '+esc(g.no)+' · ':''}${rows.length} video${rows.length>1?'s':''} waiting</div></div>
     <div style="display:flex;align-items:center;gap:8px;flex:none">${lkBtn(g.shopee,g.tab==='PRODUCTS'?'p|'+g.start:'n|'+rmKey(rows[0].r))}${chk(rows.every(({r})=>(get('readymeta',rmKey(r))||{}).settled),'settleG',rows.map(({r})=>rmKey(r)).join(','),'Settled')}</div></div>
    ${g.tab==='PRODUCTS'&&!g.shopee?`<div class="btns" style="margin-top:8px;flex-wrap:nowrap"><input class="inp" id="rs-${g.start}" data-lk="${g.start}|s" value="${esc(sug?sug.shopee:'')}" placeholder="Paste Shopee link here" inputmode="url"><button class="btn solid shopee" data-act="lkSave" data-id="${g.start}">Save</button></div>`:''}
    ${rows.map(o=>tpVid(o.r,rows.length>1,0)).join('')}</div>`};
  const aiG=groups.filter(x=>x.rows.length&&x.rows.every(({r})=>isAiRow(r)));
  /* 10 Dis 2026: Overview · Schedule · Approval · Bank · To Post (tpseg.js, lakaran 2) */
  const seg=tpSegGet();const T=tpTodayData(allG,plan);const left=SCHED_ACC.reduce((n,a)=>n+T[a].rows.filter(o=>!o.empty&&!o.fin).length,0);stWantSync(sv);
  const noCard=fresh.filter(({f,g})=>!(f.sr&&srRow(f.sr,allG))&&!(g&&sv.ready.some(x=>x.group.tab===g.tab&&x.group.start===g.start)));   /* 10 Dis (Mira "ini apa?"): video yang dah ada baris Sheet sendiri (termasuk yang dah Settled) BUKAN tanpa kad */
  const apN=(()=>{try{return tpApList().length}catch(e){return 0}})();
  const bar=tpSegBar({today:left,approval:apN,approvalRed:1,cards:groups.length});
  let body='';
  if(seg==='today')body=tpSchedule(sv,plan,allG,o=>tpVid(o.r,1,1));
  else if(seg==='approval')body=tpApproval();
  else if(seg==='bank')body=tpBank(sv,plan,allG);
  else if(seg==='plan')body=`<p class="tpday" style="padding-top:0">Next 14 days · every slot</p>`+tpPlan14(plan,allG)+`<p class="tpday" style="margin-top:14px">Posts by platform</p>`+tpBoard(ymd(new Date()),tpCounts(plan,allG,schedX(allG,plan)));
  else if(ui.tpCardDay){const d=ui.tpCardDay,X=schedX(allG,plan);let n=0;
    const dg=groups.map(x=>{const rows=x.rows.map(o=>Object.assign({t:tpRowOnDay(o.r,d,plan,X)},o)).filter(o=>o.t).sort((a,b)=>a.t.localeCompare(b.t));n+=rows.length;return rows.length?{g:x.g,rows,t:rows[0].t}:null}).filter(Boolean).sort((a,b)=>a.t.localeCompare(b.t));
    body=tpCardDayBar(d,n)+`<div class="list">${dg.map(tpCard).join('')||`<div class="empty">No posting cards on this day.</div>`}</div>`}
  else{const pf=ui.tpPF||'',PF=[['','All'],['m','miracikcit'],['j','miracikcitjuga'],['h','Hard sell'],['c','Creative'],['p','POV'],['ai','Video AI']];
    const fit=x=>{if(!pf)return true;const r=x.rows[0].r,v=plan.get(schKey(r))||{};if(pf==='m'||pf==='j')return v.acc===(pf==='j'?'miracikcitjuga':'miracikcit');return tpKind(r,sv?rowFile(r,sv):null)[0]===pf};
    const nG2=groups.filter(x=>!aiG.includes(x)&&fit(x)),aiG2=aiG.filter(fit),tot=nG2.length+aiG2.length;
    body=`<label class="tpq"><span aria-hidden="true">⌕</span><input type="search" id="tpQ" value="${esc(ui.tpQ||'')}" placeholder="Search product or hook" autocomplete="off" aria-label="Search product or hook"></label>
    <div class="tpchips2">${PF.map(([k,l])=>`<button type="button" class="tpf" data-act="tpPF" data-id="${k}" aria-pressed="${pf===k}">${l}</button>`).join('')}</div>`
    +freshStrip(noCard)+lsChoice()+`<p class="tpday" style="margin-top:6px" id="tpQn" data-n="${tot}">${pf?'Found '+tot+' of '+groups.length:'Posting cards · '+groups.length}</p><div class="list">${nG2.map(tpCard).join('')||(items.length||aiG2.length?'':`<div class="empty">${pf?'No cards here. Press All.':'All videos settled.'}</div>`)}</div>${aiG2.length?`<div class="tp-ai"><p class="tpday">Video AI · miracikcitjuga · ${aiG2.length}</p><div class="list">${aiG2.map(tpCard).join('')}</div></div>`:''}
    <p class="empty tpqnone" hidden>No product with that name. Check the spelling or press All.</p>
  ${itemReady(items)}
  ${sv.unmatched.length?`<p class="eyebrow" style="margin-top:22px">In the folder, not in the Sheet · ${sv.unmatched.length}</p><div class="list">${sv.unmatched.map(f=>`<div class="card glass"><div class="rowh"><div><h3>${esc(f.name.replace(/\.(mp4|mov|m4v)$/i,'').replace(/_FINAL$/i,'').replace(/[_-]+/g,' '))}</h3><div class="meta">${esc(f.name)}</div></div><button class="btn sm" data-act="filePub" data-x="${esc(f.name)}">${IC.check}Published</button></div>${trk(deadline(f.mtime,7),'Publish within 1 week')}</div>`).join('')}</div>`:''}`;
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
A.cap=el=>{const [tab,row,v]=el.dataset.x.split('|');const h=rpFind(tab,+row);if(!h)return;const nolink=v==='fb'&&h.g.tab==='PRODUCTS'&&!h.g.shopee;return copyText(rpCap(h,v),nolink?'Copied without link: no Shopee link yet':v==='sv'?'Shopee hashtags copied':({fb:'FB',ig:'IG',tt:'TikTok',yt:'YT Shorts'}[v])+' caption copied')};
A.lkSave=el=>saveLinks(+el.dataset.id);
A.dl=el=>{const id=el.dataset.id;const rm=get('readymeta',id)||{id};save('readymeta',Object.assign({},rm,{downloaded:!rm.downloaded}))};
A.settle=(el,ok)=>{const id=el.dataset.id;const rm0=get('readymeta',id)||{};const r0=!rm0.settled&&!ok&&(parseSheet()||[]).flatMap(g=>g.rows).find(x=>rmKey(x)===id);
  if(r0&&ytWait(r0)){confirmBox('YT Shorts not posted yet. Settled now = video is removed from Drive. Continue?',()=>A.settle(el,1),'Yes, Settled');return}
  const rm=get('readymeta',id)||{id};const on=!rm.settled;save('readymeta',Object.assign({},rm,{settled:on,settledAt:Date.now()}));
  if(!on){toast('Undone');return}toast('Settled. Moved to Published');
  /* 2 Dis 2026 (Mira): video dah post -> Mac pindah ke PERTAMA, Drive dibuang (posted.py) */
  const r=(parseSheet()||[]).flatMap(g=>g.rows).find(x=>rmKey(x)===id);
  {const sv=sheetView();const f=r&&sv&&postedFile(r,sv);if(f&&window.studioJob)studioJob('final_posted',{name:f.name},120000).catch(()=>{})}
  if(!r||!MCP)return;const t=SH[r.tab];
  r.sched.forEach((sc,i)=>{if(sc&&!r.posted[i])sheetTick(r.tab,r.row,'posted',i)})};
A.settleG=(el,ok)=>{const ids=el.dataset.id.split(',');const on=el.getAttribute('aria-pressed')!=='true';
  const rows=(parseSheet()||[]).flatMap(g=>g.rows);if(on&&!ok&&ids.some(id=>{const r=rows.find(x=>rmKey(x)===id);return r&&!(get('readymeta',id)||{}).settled&&ytWait(r)})){confirmBox('YT Shorts not posted yet. Settled now = video is removed from Drive. Continue?',()=>A.settleG(el,1),'Yes, Settled');return}
  /* 7 Dis: Settled atas kad = SEMUA video kad tu. Ada yang belum post = tanya dulu (video dibuang dari Drive) */
  if(on&&ok!==2&&ids.length>1){const n=ids.filter(id=>{const r=rows.find(x=>rmKey(x)===id);return r&&!tpDone(r)}).length;if(n){confirmBox(n+' video(s) in this card are not fully posted. Settled ALL = every video in this card is removed from Drive. Continue?',()=>A.settleG(el,2),'Yes, settle all');return}}
  ids.forEach(id=>{const rm=get('readymeta',id)||{id};if(!!rm.settled!==on){const b=document.createElement('i');b.dataset.id=id;A.settle(b,1)}})};
A.dlItem=el=>{const it=get('items',el.dataset.id);save('items',Object.assign({},it,{downloaded:!it.downloaded}))};
A.itemPub=el=>moveItem(get('items',el.dataset.id),'published');
A.filePub=el=>{const n=el.dataset.x;save('published',{name:n,title:n.replace(/\.(mp4|mov|m4v)$/i,'').replace(/_FINAL$/i,'').replace(/[_-]+/g,' '),date:ymd(new Date()),source:'file'});toast('Published')};
A.shConn=async()=>{try{const r=await MCP.callTool(GS,'get_values',{spreadsheetId:SHEET_ID,range:SH.PRODUCTS.range});sheetRaw.PRODUCTS=(r.payload||{}).values||[];dataBump();sheetState='ok';sheetErr=null;render();MCP.invalidate(GS,'get_values').catch(()=>{})}catch(e){sheetErr=e.code;toast(sheetErrText(e.code))}};
async function sheetAcc(tab,row,i,val){const t=SH[tab],raw=sheetRaw[tab];if(!raw)return;const ci=t.acc+i;const col=String.fromCharCode(65+ci);const r=raw[row-1]=(raw[row-1]||[]).slice();const old=r[ci];r[ci]=val;
  try{await sheetWrite(`${t.q}!${col}${row}`,[[val]]);toast('Akaun disimpan dalam sheet')}catch(e){r[ci]=old;render();toast(e.code==='tool_error'?'Sheet tolak perubahan':sheetErrText(e.code))}}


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
/* 3 Dis: semak semua lajur dan baca semula baris sasaran sebelum tulis. */
const batchHasData=r=>(r||[]).some(v=>v!=null&&v!==''&&String(v).toUpperCase()!=='FALSE');   /* baris checkbox kosong (NON 27-40) = kosong */
async function batchEmptyRow(tab){const q=tab==='PRODUCTS'?"'PRODUCTS'":SH[tab].q;
  const rows=await sheetRead(q);
  let row=5;rows.forEach((r,i)=>{if(batchHasData(r))row=Math.max(row,i+2)});
  while((await sheetRead(q+'!'+row+':'+row)).some(batchHasData))row++;
  return row}
let batchBusy=false;
async function newBatch(fname){const files=((S.sync.topost||{}).files)||[];const f=files.find(x=>x.name===fname);if(!f)return;
  if(batchBusy)return;batchBusy=true;
  const groups=parseSheet()||[];const g=matchFile(f.name,groups);const tab=g?g.tab:'NON';
  const nos=groups.filter(x=>x.tab===tab).map(x=>+x.no||0);const no=String(Math.max(0,...nos)+1);
  const name=g?g.name:f.name.replace(/\.(mp4|mov|m4v)$/i,'').replace(/_FINAL$/i,'').replace(/[_-]+/g,' ').toUpperCase();const cap=f.hook||'';const F8=Array(8).fill('FALSE');
  const vals=tab==='PRODUCTS'?[[no,name,g&&g.shopee||'','1',fileVid(f.name)||'1',cap,...F8]]:[[no,name,cap,...F8]];const end=tab==='PRODUCTS'?'N':'K';
  toast('Buat baris baru dalam Sheet (batch baru)');
  try{const row=await batchEmptyRow(tab);await sheetWrite(`${SH[tab].q}!A${row}:${end}${row}`,vals);
    (sheetRaw[tab]||(sheetRaw[tab]=[]))[row-1]=vals[0].slice();dataBump();render(true);
    setTimeout(()=>{const c=document.getElementById(`rg-${tab}-${row}`);if(c)c.scrollIntoView({behavior:'smooth',block:'start'});toast('Kad baru dibuat. Tulis caption dan post')},300)}
  catch(e){toast(e&&e.code==='off'?'Sheet tak bersambung':'Tak dapat tulis ke Sheet')}finally{batchBusy=false}}
A.toCard=el=>{if(!el.dataset.x&&el.dataset.f){confirmBox('Video ni belum ada kad (produk lama dah published). Buat kad + baris baru dalam Sheet untuk batch baru?',()=>newBatch(el.dataset.f),'Ya, buat kad baru');return}
const c=document.getElementById(el.dataset.x);if(c){c.scrollIntoView({behavior:'smooth',block:'start'});c.animate&&c.animate([{boxShadow:'0 0 0 3px var(--ok) inset'},{boxShadow:'none'}],{duration:1600})}else toast('Video ni dah settled, tengok di tab Published')};
/* 2 Dis 2026: sekali setiap buka app, video Settled yang masih dalam 00. SIAP POST dihantar ke PERTAMA (Mac abaikan yang dah tiada) */
function postedSweep(){if(postedSweep.done||!window.studioJob)return;const sv=sheetView();if(!sv||!sv.gf)return;postedSweep.done=1;
  const names=[...new Set((sv.groups||parseSheet()||[]).flatMap(g=>g.rows).filter(r=>isSettled(r)).map(r=>{const f=postedFile(r,sv);return f&&f.name}).filter(Boolean))];
  if(names.length)studioJob('final_posted',{names},120000).catch(()=>{postedSweep.done=0})}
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
const svTags=cap=>{const t=String(cap||'').match(/#[\p{L}\p{N}\p{M}_]+/gu)||[];const seen=new Set();
  return (t.length?t:CAP_SHOPEE.split(' ').filter(w=>w[0]==='#')).filter(w=>{const k=w.toLowerCase();return !seen.has(k)&&seen.add(k)}).join(' ')};
const rpCap=(h,pl)=>{if(pl==='yt'){const y=ytOf(h.r);return y&&String(y.title||'').trim()?ytTitle(y):ytCap(h.r)}const c=capVariants(h.r.caption,h.g.shopee);return pl==='sv'?svTags(h.r.caption):c[pl]};
const rpPlOf=i=>+i===YT_I?YT_P:RP_PL.find(z=>z[1]===+i);
const rpPhone=()=>typeof trPhone==='function'&&trPhone();
const rpLive=()=>typeof trLive==='function'&&trLive();
function rpPaint(key){ldPaint('data-rvp',key,RPV[key]||{});rpQPaint()}
/* butang yang menunggu: nombor giliran, dan boleh DITEKAN untuk diambil dulu (7 Dis 2026) */
const rpPos=key=>{const i=RPQ.findIndex(x=>x.key===key);return i<0?'':' · no. '+(i+1+(Object.values(RPV).some(q=>q.busy)?1:0))};
const rpWaitT=key=>'<i class="spin"></i>Queue'+rpPos(key).replace(' · no. ',' ');
function rpQPaint(){document.querySelectorAll('[data-rvq]').forEach(b=>{const q=RPV[b.dataset.rvq];if(!(q&&q.busy))b.innerHTML=rpWaitT(b.dataset.rvq)})}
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
    const sv=sheetView();if(sv&&sv.gf&&sv.gf.size&&freshData()&&window.caches){const keep=new Set([...sv.gf.values()].flat().filter(f=>f.drive).map(f=>f.drive).concat((S.ytplan||[]).filter(y=>!y.done&&!y.skip).map(y=>y.en&&y.en.drive&&!y.ms?y.en.drive:'').filter(Boolean)).map(d=>'/trv/'+encodeURIComponent(d)));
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
  const key='rv|'+f.drive,q=RPV[key]||{};const gd=`data-act="rpGet" data-k="${esc(key)}" data-d="${esc(f.drive)}" data-n="${esc(f.name)}" data-z="${+f.size||0}"`;
  if(q.file)return `<button type="button" class="rpb ${pl}" data-act="rpPost" data-x="${esc(x)}" data-k="${esc(key)}">${lbl}</button>`;
  if(q.busy||q.want)return `<button type="button" class="rpb wait ldbar" style="--p:${q.pct||0}%" disabled data-rvp="${esc(key)}" data-sh="1">${ldShort(q)}</button>`;
  if(RPQ.some(x=>x.key===key))return rpWaitBtn(key,f);
  if(q.err)return `<button type="button" class="rpb wait" ${gd} title="Video failed. Tap to try again">↻ Retry</button>`;
  const today=ymd(new Date());if(v.date&&v.date<=today&&v.status!=='Excluded'){rpWant(key,f,v.date===today?0:1);setTimeout(rpQueue,0);return rpWaitBtn(key,f)}
  return `<button type="button" class="rpb wait" ${gd} title="Get video for ${lbl}">↓ ${lbl}</button>`}
function rpBlock(r,v,f){
  /* 8 Dis 2026 (Mira): butang ikut laluan (plRoute, sched.js). Hard sell slot @miracikcit: IG / FB = @miracikcitjuga pada tarikh lain, ditulis DALAM kad yang sama. Creative tiada Shopee Video.
     8 Dis malam (lakaran v7): platform disusun 2 x 2 (TikTok, IG, FB, Shopee terakhir), setiap satu Post · Copy · ✓ sama saiz. */
  const G=parseSheet()||[];const pls=plRoute(r,v,schedX(G,schedPlan(G)));const xp=pls.find(p=>p.x);
  const xn=!xp?'':xp.none?`<div class="rpx">IG + FB: no empty miracikcitjuga slot in 14 days. TikTok + Shopee only for now.</div>`
    :`<div class="rpx">IG + FB go on <b>miracikcitjuga</b>. Schedule for <b>${esc(tpDayLbl(xp.d))}${xp.t?' · '+timeLbl(xp.t):''}</b></div>`;
  let ask='';
  const cells=pls.map(p=>{const pl=p.pl,i=p.i,lbl=p.x?p.l+' juga':pl==='sv'?'Shopee':p.l;const x=r.tab+'|'+r.row+'|'+i;const on=!!r.sched[i];
    const cap=`<button type="button" class="rps" data-act="cap" data-x="${r.tab}|${r.row}|${pl}" aria-label="Copy ${pl==='sv'?'hashtags':'caption'} for ${lbl}">Copy</button>`;
    if(!on&&rpAskFor(x,r))ask=`<div class="rpask" role="group" aria-label="Posted to ${lbl}?"><b>Posted to ${lbl}?</b><button type="button" class="rps y" data-act="rpYes" data-x="${esc(x)}">✓ Yes</button><button type="button" class="rps" data-act="rpNo">Not yet</button><button type="button" class="rpl" data-act="cap" data-x="${r.tab}|${r.row}|${pl}">Copy caption again</button></div>`;
    /* 10 Dis 2026 (Mira): tanda posted = bulatan berwarna di KIRI butang platform (dulu kotak putih ✓ sebelah Copy: tak nampak, senang tertekan). Copy kekal di kanan. */
    if(on)return `<div class="rpc"><button type="button" class="rpk on" data-act="rpUndo" data-x="${esc(x)}" aria-pressed="true" aria-label="${lbl} posted. Tap to undo">✓</button><button type="button" class="rpb ${pl} on" data-act="rpUndo" data-x="${esc(x)}" aria-pressed="true" aria-label="${lbl} posted. Tap to undo">${lbl}</button>${cap}</div>`;
    return `<div class="rpc"><button type="button" class="rpk" data-act="rpYes" data-x="${esc(x)}" aria-pressed="false" aria-label="Mark ${lbl} as posted"></button>${rpMain(r,v,f,pl,i,lbl,x)}${cap}</div>`}).join('');
  return `<div class="rpg rp2">${ask}${cells}${xn}</div>`}
/* tekan = salin caption + helaian kongsi DALAM ketikan yang sama (tiada await sebelum share, macam A.trIg) */
A.rpPost=async el=>{const x=el.dataset.x,q=RPV[el.dataset.k];if(!q||!q.file){render(true);return}
  const [tab,row,i]=x.split('|');const h=rpFind(tab,+row);const p=rpPlOf(i);if(!h||!p)return;
  const d={files:[q.file]};if(!navigator.canShare(d)){toast('Phone ni tak boleh kongsi video. Update iOS');return}
  let copied=true;const cp=navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(rpCap(h,p[0])).catch(()=>{copied=false}):(copied=false,Promise.resolve());
  const sh=navigator.share(d);rpAskSet(x,h.r);el.classList.add('ldbar','go');el.innerHTML='<i class="spin"></i>Opening…';
  try{await sh;await cp;toast(copied?p[2]+' caption copied. In '+p[2]+': Paste':'Tap Copy, then paste')}
  catch(e){await cp;rpAskSet('');toast(e&&e.name==='AbortError'?'Cancelled':'Could not open the share sheet. Try again')}
  render(true)};
A.rpGet=async el=>{const key=el.dataset.k;if(RPV[key]&&RPV[key].busy)return;const it={key,drive:el.dataset.d,name:el.dataset.n,size:+el.dataset.z||0};const i=RPQ.findIndex(x=>x.key===key);if(i>=0)RPQ.splice(i,1);
  if(!(RPV[key]&&RPV[key].file))RPV[key]={want:1,pr:0};const p=rpGetIt(it,0);render(true);await p;trvShow();if(RPV[key]&&RPV[key].file)toast('Video ready. Tap the platform to post')};
/* 7 Dis 2026: siapkan video SEBELUM Mira buka To Publish. Bila Studio dibuka (mana-mana tab) atau dibuka semula: hari ni dulu, lewat, kemudian esok.
   iPhone tak benarkan muat turun masa app ditutup, sebab tu esok diambil awal. */
let rpWarmAt=0;
function rpWarm(){if(!rpPhone()||!rpLive()||!freshData()||document.hidden||Date.now()-rpWarmAt<6e5)return false;
  let L=[];window.__rm={};try{const sv=sheetView();if(!sv||!sv.gf||!sv.gf.size)return false;const plan=schedPlan(sv.groups||parseSheet()||[]),today=ymd(new Date()),tmr=addDays(today,1);
    sv.ready.forEach(r=>{const v=plan.get(schKey(r));if(!v||!v.date||v.date>tmr||v.status==='Excluded'||plRoute(r,v).every(p=>p.pl==='sv'||p.none||r.sched[p.i]))return;const f=rowFile(r,sv);if(f&&f.drive)L.push([f,v.date===today?0:v.date<today?1:3])})}
  catch(e){return false}finally{window.__rm=null}
  rpWarmAt=Date.now();L.forEach(([f,rk])=>rpWant('rv|'+f.drive,f,rk));rpQueue();return true}
(function(){let n=0;const t=setInterval(()=>{if(rpWarm()||++n>30)clearInterval(t)},4000)})();
/* balik ke Studio: video yang terputus masa phone tidur disambung sendiri */
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;let e=0;[RPV,typeof TRV==='object'?TRV:{}].forEach(S0=>Object.keys(S0).forEach(k=>{if(S0[k].err&&!S0[k].busy){delete S0[k];e=1}}));
  if(e){rpWarmAt=0;trvShow()}setTimeout(rpWarm,1500)});
const rpTick=(tab,row,i)=>A.tick({dataset:{x:tab+'|'+row+'|sched|'+i}});
const ytSet=(r,on)=>{const sv=sheetView();const f=sv&&rowFile(r,sv);const y=ytDoc(f);if(!y)return;save('ytplan',Object.assign({},y,{done:on,doneAt:on?Date.now():0}))};
A.rpYes=el=>{const [tab,row,i]=el.dataset.x.split('|');rpAskSet('');const h=rpFind(tab,+row);if(+i===YT_I){if(h)ytSet(h.r,true);return}if(h&&!h.r.sched[+i])rpTick(tab,row,i);else render(true)};
A.rpNo=()=>{rpAskSet('');render(true)};
A.rpUndo=el=>{const [tab,row,i]=el.dataset.x.split('|');const p=rpPlOf(i)||[];
  confirmBox('Mark '+(p[2]||'')+' as NOT posted?',()=>{const h=rpFind(tab,+row);if(!h)return;if(+i===YT_I)ytSet(h.r,false);else if(h.r.sched[+i])rpTick(tab,row,i)},'Yes, not posted')};
/* komputer: link Drive biasa (buka video), salin caption pada ketikan yang sama, kemudian tanya "Dah post?" */
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[data-rpd]');if(!a)return;const x=a.dataset.rpd;const [tab,row,i]=x.split('|');
  const h=rpFind(tab,+row);const p=rpPlOf(i);if(h&&p)copyText(rpCap(h,p[0]),p[0]==='sv'?'Hashtags copied. Shopee product page opened':p[2]+' caption copied. Video opened in Drive');rpAskSet(x,h&&h.r);setTimeout(()=>render(true),400)});
/* lukis semula hanya dalam To Publish tanpa medan sedang ditaip (trvShow), jangan ganggu tab lain (semakan Codex 4 Dis) */
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&rpAskGet()&&typeof trvShow==='function')trvShow()});

/* 10 Dis 2026: carian To Post (nama produk + teks hook / caption). Tapis terus dalam DOM supaya papan kekunci tak tertutup */
function tpQApply(){const q=String(ui.tpQ||'').trim().toLowerCase(),C=[...document.querySelectorAll('.tp .tpc[data-q]')];let n=0;
  C.forEach(c=>{const ok=!q||c.dataset.q.includes(q);c.hidden=!ok;if(ok)n++});
  document.querySelectorAll('.tp .tp-ai').forEach(s=>{s.hidden=!!q&&!s.querySelector('.tpc[data-q]:not([hidden])')});
  const h=document.getElementById('tpQn');if(h){const t=+h.dataset.n||C.length;h.textContent=q||ui.tpPF?'Found '+n+' of '+C.length:'Posting cards · '+t}
  const z=document.querySelector('.tp .tpqnone');if(z)z.hidden=!q||n>0}
document.addEventListener('input',e=>{if(e.target&&e.target.id==='tpQ'){ui.tpQ=e.target.value;tpQApply()}});
A.tpPF=el=>{ui.tpPF=el.dataset.id||'';render(true)};
