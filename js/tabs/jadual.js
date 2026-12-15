/* ---------- To Publish: jadual posting dalam kad sedia ada (24 Nov 2026, tiada tab / segmen berasingan) ----------
   Senarai ikut hari, dikumpul ikut masa. Setiap kad: lencana akaun, Jualan/Creative, produk, hook, Drive, salin caption / hashtag,
   Excluded (atas kad: post cepat, tak dikira kuota, tiada tarikh/masa) dan Scheduled. Ubah slot = status Tetap. Data dalam Sheet U:Z / P:U. 0 token. */
   /* coklat gelap / karamel, tiada hijau */
function capParts(cap){const c=noEmoji(cap||'');const ps=c.split(/\n\s*\n/).map(p=>p.trim()).filter(Boolean);const isTags=p=>p.split(/\s+/).every(w=>/^[#@]/.test(w));
  return {body:ps.filter(p=>!isTags(p)).join('\n\n'),tags:ps.filter(isTags).join(' ')}}
const schDayLbl=d=>{const x=new Date(d+'T00:00:00');const t=ymd(nowMY());const lbl=d===t?'Hari ni':d===addDays(t,1)?'Esok':HARI[x.getDay()];return lbl+' · '+x.getDate()+' '+BULAN[x.getMonth()]};

function jadualRows(){const groups=parseSheet();if(!groups)return null;const plan=schedPlan(groups);const sv=sheetView();const list=[];
  groups.forEach(g=>g.rows.forEach(r=>{const v=plan.get(schKey(r));if(!v||v.status==='Posted')return;list.push({r,v,f:sv?rowFile(r,sv):null})}));
  return {groups,plan,list}}

/* Baris atas setiap video dalam kad To Publish: akaun, jenis, tarikh·masa (tekan untuk ubah) */
function schLine(k,v,late){if(v.status==='Excluded')return `<span class="pill">Post cepat · tak dikira kuota</span>`;
  const when=v.date?`${schDayLbl(v.date)} · ${timeLbl(v.time)}`:'Belum ada slot';
  return `<button type="button" class="pill schwhen${late?' late':''}" data-act="schEdit" data-id="${esc(k)}">${esc(when)}${v.status==='Tetap'?' · Tetap':''} ✎</button>`}
/* Atas To Publish: loader, amaran, pelan produksi (tertutup asal) */
/* Tick Scheduled (TT/IG/FB/SV) = status Scheduled dalam jadual; buang semua tick = kembali Tetap */
A.tick=async el=>{const [tab,row,kind,idx]=el.dataset.x.split('|');
  /* 8 Dis: hard sell slot @miracikcit, IG / FB ditanda = tarikh @miracikcitjuga dibekukan (readymeta xd / xt); dua-dua dibuang = lepas semula */
  if(kind==='sched'&&(+idx===1||+idx===2)){const G=parseSheet()||[],r0=G.flatMap(g=>g.rows).find(x=>x.tab===tab&&x.row===+row);
    if(r0){const P=schedPlan(G),x=schedX(G,P).get(schKey(r0)),id=rmKey(r0),rm=get('readymeta',id)||{id},on=!r0.sched[+idx];
      if(on&&x&&x.date&&!x.fix&&!rm.xd)save('readymeta',Object.assign({},rm,{xd:x.date,xt:x.time||''}));
      else if(!on&&rm.xd&&!r0.sched[+idx===1?2:1])save('readymeta',Object.assign({},rm,{xd:'',xt:''}))}}
  const p=sheetTick(tab,+row,kind,+idx);if(kind!=='sched')return;await p;
  const r=(parseSheet()||[]).flatMap(g=>g.rows).find(x=>x.tab===tab&&x.row===+row);if(!r)return;const k=schKey(r);const v=schedPlan(parseSheet()).get(k)||{};const any=postStarted(r);
  /* 15 Dis 2026 (Mira, lakaran missed no. 1): tick Shopee (idx 3) tak ubah status. Dulu tick Shopee tulis Scheduled dan kad terkunci di tarikh lama */
  if(any&&v.status!=='Scheduled'&&v.status!=='Excluded')schSet(k,{status:'Scheduled'},'Marked Scheduled');else if(!any&&(+idx<3||+idx===8)&&/^scheduled$/i.test(r.sch.status||''))schSet(k,{status:'Tetap'},'Scheduled removed');
  /* 7 Dis 2026 (Mira: "jangan bagi auto hilang sendiri"): auto-Settled 29 Nov DIBUANG. Kad tunggu Mira tekan Settled. */
  if(r.sched[+idx]&&tpDone(r))toast('All platforms posted. Press Settled when done')};

/* Tulis satu baris ke Sheet (U:Z / P:U) */
async function schSet(k,patch,msg){const [tab,row]=k.split('|');const t=SH[tab];if(!sheetRaw[tab]||!MCP){toast('Sheet is not connected yet');return}
  if(schedBusy){toast('Schedule is updating');return}
  schedBusy=true;schedProg={pct:30,txt:'Simpan ke Sheet'};
  try{render();await schedRefresh();const plan=schedPlan(parseSheet());if(!plan.has(k))return;
    const v=Object.assign({},plan.get(k),patch);
    /* 3 Dis: halang slot akaun sama yang sudah ditempah, termasuk Auto. */
    if(patch.date&&[...plan].some(([id,x])=>id!==k&&x.date===v.date&&timeLbl(x.time)===timeLbl(v.time)&&x.acc===v.acc)){toast('That slot already has a video');return}
    if(patch.date)closeModal();
    const vals=[v.date||'',v.time||'',v.acc||'',v.kind||'',v.prod||'',v.status||''];
    await rowSave1(tab,+row,[[t.sc+1,vals]]);
    const a=sheetRaw[tab][+row-1]||(sheetRaw[tab][+row-1]=[]);vals.forEach((x,i)=>a[t.sc+i]=x);dataBump();
    schedProg={pct:70,txt:'Susun semula slot lain'};schedBusy=false;await autoSched(true);toast(msg||'Saved')}
  catch(e){toast('Could not save to the Sheet')}finally{schedBusy=false;schedProg=null;render()}}
/* 11 Dis 2026 (grid IG To Post): tulis banyak baris sekali (seret tukar giliran). L = [{k,date,time,status,old:{date,time}}].
   Batal kalau jadual berubah sejak dilihat atau mana-mana video dah ditanda di platform. pre() jalan selepas semakan lulus, sebelum tulis (pin IG silang akaun).
   Tulis gagal di tengah = baris yang dah ditulis dipulangkan ke nilai asal (semakan Codex 11 Dis). */
async function schMany(L,msg,pre){if(!MCP||L.some(o=>!sheetRaw[o.k.split('|')[0]])){toast('Sheet is not connected yet');return false}
  if(schedBusy){toast('Schedule is updating');return false}
  schedBusy=true;schedProg={pct:5,txt:'Saving the new order'};let ok=false;const done=[];
  const wr=async(tab,row,vals)=>{const t=SH[tab];await rowSave1(tab,+row,[[t.sc+1,vals]],false);
    const a=sheetRaw[tab][+row-1]||(sheetRaw[tab][+row-1]=[]);vals.forEach((x,j)=>a[t.sc+j]=x);dataBump()};
  try{render();await schedRefresh();const G=parseSheet()||[],plan=schedPlan(G),R=new Map();G.forEach(g=>g.rows.forEach(r=>R.set(schKey(r),r)));
    if(L.some(o=>{const v=plan.get(o.k);return !v||v.date!==o.old.date||timeLbl(v.time)!==timeLbl(o.old.time)})){toast('The schedule just changed. Try again');return false}
    if(L.some(o=>{const r=R.get(o.k);return !r||postStarted(r)})){toast('One of these videos is already scheduled. Not moved');return false}
    if(pre)pre();
    for(let i=0;i<L.length;i++){const o=L[i],[tab,row]=o.k.split('|'),t=SH[tab];
      const v=Object.assign({},plan.get(o.k),{date:o.date,time:o.time,status:o.status});
      const cur=[0,1,2,3,4,5].map(n=>String((sheetRaw[tab][+row-1]||[])[t.sc+n]??''));
      await wr(tab,row,[v.date||'',v.time||'',v.acc||'',v.kind||'',v.prod||'',v.status||'']);done.push([tab,row,cur]);
      schedProg={pct:5+Math.round((i+1)/L.length*75),txt:'Saving the new order'};render()}
    MCP.invalidate(GS,'get_values').catch(()=>{});
    schedProg={pct:88,txt:'Checking the other slots'};schedBusy=false;await autoSched(true);ok=true;toast(msg||'Saved')}
  catch(e){if(!ok&&done.length&&done.length<L.length){schedProg={pct:50,txt:'Putting the order back'};try{for(const [tab,row,cur] of done)await wr(tab,row,cur);toast('Could not save. The old order is back')}catch(e2){toast('Could not save. Check the schedule')}MCP.invalidate(GS,'get_values').catch(()=>{})}
    else if(!ok)toast('Could not save to the Sheet')}
  finally{schedBusy=false;schedProg=null;render()}
  return ok}
A.schExc=el=>{const k=el.dataset.id;const on=el.getAttribute('aria-pressed')!=='true';schSet(k,on?{status:'Excluded',date:'',time:''}:{status:'',date:'',time:''},on?'Excluded: not counted':'Back in the schedule')};
A.schEdit=el=>{const k=el.dataset.id;const v=schedPlan(parseSheet()).get(k)||{};const times=[...new Set(schedSlots().map(s=>s.t))].sort();
  modal(`<h2>Change slot</h2><p class="meta">${esc(v.prod||'')}</p>
   <label class="f"><span>Date</span><input class="inp" type="date" id="se-d" value="${esc(v.date||ymd(nowMY()))}"></label>
   <label class="f"><span>Time</span><select class="inp" id="se-t">${times.concat(times.includes(v.time)||!v.time?[]:[v.time]).map(t=>`<option value="${t}" ${t===v.time?'selected':''}>${timeLbl(t)}</option>`).join('')}</select></label>
   <label class="f"><span>Account</span><select class="inp" id="se-a">${SCHED_ACC.map(a=>`<option ${a===v.acc?'selected':''}>${a}</option>`).join('')}</select></label>
   <div class="btns" style="justify-content:space-between"><button class="btn" data-act="schAuto" data-id="${esc(k)}">Let the app pick</button><div class="btns"><button class="btn" data-act="closeModal">Cancel</button><button class="btn solid tab" data-act="schSave" data-id="${esc(k)}">Save</button></div></div>`,'#7A4E2D')};
A.schSave=el=>{const k=el.dataset.id;const date=$('#se-d').value,time=$('#se-t').value,acc=$('#se-a').value;if(!date||!time)return;
  schSet(k,{date,time,acc,status:'Tetap'},'Slot changed')};
A.schAuto=el=>{closeModal();schSet(el.dataset.id,{date:'',time:'',status:''},'The app will pick a slot')};

/* Pelan produksi (peringkat 3): job akan datang + deadline shoot / edit + berapa video lagi */
function prodBox(){const P=prodPlanC();if(!P)return '';const rows=P.jobs.concat(P.cres).map(it=>{const p=P.res[it.id];if(!p)return '';const red=p.late||p.urgent||!p.post;
    return `<div class="prodrow${red?' red':''}"><div style="min-width:0"><b>${esc(it.title||'Item')}</b> <span class="meta">${p.kind} · ${p.need} video</span><div class="meta">${p.post?`${p.shootBy?'Shoot by '+dmy(p.shootBy)+' · ':''}Edit by ${dmy(p.editBy)} · Post ${dmy(p.post)}${p.postEnd?'–'+dmy(p.postEnd):''}`:'No empty slot'}${p.late?' · later than deadline '+dmy(p.due):''}</div></div></div>`}).join('');
  const more=P.gapJ>0||P.gapC>0?`<div class="meta" style="margin-top:8px">To fill 14 days: need <b>${P.moreProducts} more product${P.moreProducts===1?'':'s'}</b> (${P.gapJ} hard sell video${P.gapJ===1?'':'s'})${P.gapC?` and <b>${P.gapC} creative video${P.gapC===1?'':'s'}</b>`:''}.</div>`:`<div class="meta" style="margin-top:8px">The next 14 days are full.</div>`;
  const open=ui.prodOpen!==false;
  return `<div class="card glass" style="margin:6px 0 0;padding:10px 14px;border-radius:16px"><button class="rowh" type="button" data-act="prodTog" style="width:100%;background:none;border:0;padding:0;text-align:left"><p class="eyebrow" style="margin:0">Production plan · ${P.jobs.length+P.cres.length} upcoming</p><span class="meta">${open?'Close':'Open'}</span></button>${open?rows+more:''}</div>`}
A.prodTog=()=>{ui.prodOpen=!ui.prodOpen;render(true)};

/* ---------- Peringkat 4: kad Home + Google Calendar ---------- */
function schedHome(){if(!sheetRaw.PRODUCTS)return '';const groups=parseSheet();if(!groups)return '';const plan=schedPlan(groups);const W=schedWarn(plan,groups);const now=nowMY(),today=ymd(now),nowT=pad(now.getHours())+':'+pad(now.getMinutes());
  const emp=W.days.slice(0,7).reduce((a,d)=>a+d.empty.length,0);const at={};groups.forEach(g=>g.rows.forEach(r=>{const v=plan.get(schKey(r));if(v&&v.date===today&&v.time)at[v.time+'|'+v.acc]={r,v}}));
  const slots=schedSlots(today);const accs=SCHED_ACC.map(a=>`<div class="hpacc"><b>@${esc(a)}</b><span>${slots.filter(s=>s.a===a).map(s=>{const o=at[s.t+'|'+a];const c=o?(o.v.status==='Posted'||tpDone(o.r)?'ok':'wait'):s.t<=nowT?'past':'em';return `<i class="${c}">${c==='ok'?'✓ ':''}${timeLbl(s.t)}</i>`}).join('')}</span></div>`).join('');
  const strip=W.days.map(d=>{const need=SCHED_ACC.reduce((n,a)=>n+d.quota[a].need,0),have=SCHED_ACC.reduce((n,a)=>n+d.quota[a].have,0);return `<i class="${have>=need?'f':have>0?'h':'e'}" title="${esc(tpDayLbl(d.date))}: ${have}/${need}"></i>`}).join('');
  const P=prodPlanC();const urg=P?Object.values(P.res).filter(p=>p.urgent||p.late).length:0;
  const chips=[W.short.length?`<span class="tpchip w"><b>${W.short.length}</b> product${W.short.length>1?'s':''} short</span>`:'',urg?`<span class="tpchip w"><b>${urg}</b> job${urg>1?'s':''} to shoot / edit now</span>`:'',P&&P.moreProducts?`<span class="tpchip">Need <b>${P.moreProducts}</b> more product${P.moreProducts>1?'s':''}</span>`:''].join('');
  return `<div class="card glass tp hpc"><button type="button" class="hphd" data-act="go" data-id="ready"><b class="tpn hpn ${emp?'bad':'good'}">${emp}</b><span><strong>Posting Schedule</strong><em>empty slot${emp===1?'':'s'} in the next 7 days</em></span></button>
   <p class="eyebrow" style="margin:2px 0 5px">${esc(tpDayLbl(today))}</p>${accs}
   <p class="eyebrow" style="margin:10px 0 5px">Stock · 14 days</p><div class="hpstock">${strip}</div>
   <div class="hplg"><span>Today</span><span>${W.fullUntil?'Full until '+esc(tpDayLbl(W.fullUntil).replace(/^.*· /,'')):'Full: under a day'}</span><span>${esc(tpDayLbl(addDays(today,13)).replace(/^\w+ /,''))}</span></div>
   ${chips?`<div class="tpchips">${chips}</div>`:''}<button type="button" class="ccmore hpmore" data-act="go" data-id="ready">Open schedule ${IC.next}</button></div>`}

/* Calendar: slot posting 7 hari ke depan (tajuk ada masa + akaun) dan deadline Shoot by / Edit by. noRemind = tiada notifikasi. */
/* 3 Dis: banding Ref penuh supaya baris 5 dan 50 kekal berasingan. */
const schedCalRef=note=>(note.match(/^Ref:[ \t]+((?:post|shoot|edit|vo|sb)-\S+)[ \t\r]*$/m)||[])[1];
let schCalBusy=false,schCalAt=0;
async function schedCal(){if(schCalBusy||mode!=='live'||calState!=='ok'||!MCP||!sheetRaw.PRODUCTS)return;if(Date.now()-schCalAt<180000)return;schCalAt=Date.now();schCalBusy=true;
  try{const J=jadualRows();if(!J)return;const today=ymd(nowMY()),end=addDays(today,7);const want=[];
    J.list.forEach(({r,v})=>{if(v.status==='Excluded'||!v.date||v.date<today||v.date>end)return;
      want.push({ref:'post-'+r.tab+'-'+r.row,date:v.date,time:v.time,title:`${timeLbl(v.time).toUpperCase()} · @${v.acc} · ${v.kind} · ${v.prod}`,acc:v.acc})});
    const P=prodPlanC();if(P)P.jobs.concat(P.cres).forEach(it=>{const p=P.res[it.id];if(!p||it.shootDate)return;
      if(p.shootBy&&p.shootBy>=today)want.push({ref:'shoot-'+it.id,date:p.shootBy,title:'Shoot by: '+(it.title||'')+' ('+p.need+' video)'});
      if(p.editBy&&p.editBy>=today)want.push({ref:'edit-'+it.id,date:p.editBy,title:'Edit by: '+(it.title||'')})});
    /* 29 Nov: kad yang ada hari shoot (Kalendar) = acara ikut hari shoot + langkah auto (rakam VO, lulus storyboard, semak draf) */
    kalItems().filter(it=>it.shootDate).forEach(it=>kalPlan(it).forEach(e=>{if(e.d<today||e.k==='sb'||e.k==='post')return;
      const ref={shoot:'shoot',vo:'vo',lulus:'sb',draf:'edit'}[e.k]+'-'+it.id;want.push({ref,date:e.d,title:(e.k==='shoot'?'Shoot: ':e.t+': ')+(it.title||'')})}));
    let n=0;const keep=new Set(want.map(w=>w.ref));
    for(const w of want){if(n>=15)break;const ex=calEvents.find(e=>schedCalRef(e.note)===w.ref);if(ex&&ex.date===w.date&&(ex.time||'')===(w.time||'')&&ex.title===w.title)continue;
      const nx=addDays(w.date,1);const st=w.time?w.date+'T'+w.time+':00':w.date+'T00:00:00';const en=w.time?w.date+'T'+(()=>{const [h,m]=w.time.split(':').map(Number);const t=h*60+m+15;return pad(Math.floor(t/60))+':'+pad(t%60)})()+':00':nx+'T00:00:00';
      const p={summary:w.title,description:[w.acc?'Akaun: '+w.acc:'','Ref: '+w.ref,MARK].filter(Boolean).join('\n'),allDay:!w.time,startTime:st,endTime:en,noRemind:true};
      if(ex)await MCP.callTool(GC,'update_event',Object.assign({eventId:ex.id},p));else await MCP.callTool(GC,'create_event',p);n++}
    /* slot / deadline yang dah tiada (Excluded, ditukar, dah lepas) dibuang */
    for(const e of calEvents){const ref=schedCalRef(e.note);if(!ref||keep.has(ref)||e.date<today||n>=25)continue;await MCP.callTool(GC,'delete_event',{eventId:e.id});n++}
    if(n)loadCal()}catch(e){}finally{schCalBusy=false}}

/* ---------- 25 Nov 2026 (Mira): rupa baru To Publish ----------
   Tajuk nombor berdenyut + kalendar mini 7 hari (bulat TT / IG / FB ikut tick Scheduled) + cip notis +
   jadual hari › masa › dua akaun sebelah-menyebelah. Butang ↓ lompat ke kad posting di bawah. Label Inggeris. 0 token. */
const TP_PL=[['TT',0,'tt'],['IG',1,'ig'],['FB',2,'fb']];
const TP_DOW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],TP_MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const tpOn=(r,i)=>i===8?!!(get('readymeta',rmKey(r))||{}).tj:!!(r.sched[i]||r.posted[i]);   /* i 8 = TikTok @miracikcitjuga untuk Video AI 9am (15 Dis) */
/* 8 Dis 2026: siap = semua platform dalam laluan video tu (plRoute, sched.js) ditanda; IG / FB tanpa slot @miracikcitjuga tak dikira */
/* 15 Dis 2026 (Mira, Lakaran 2 no. 11): kad siap tanpa Shopee. Shopee Video dibuat dalam kotak harian (svBox, ready.js) */
const tpDone=r=>rowRoute(r).filter(p=>!p.none&&p.pl!=='sv').every(p=>tpOn(r,p.i));
const tpLeft=r=>rowRoute(r).filter(p=>!p.none&&p.pl!=='sv'&&!tpOn(r,p.i));
const TP_SH={tt:'TT',ig:'IG',fb:'FB',sv:'SV',yt:'YT'},TP_COL={tt:'tt',ig:'ig',fb:'fb',sv:'shopee',yt:'yt'};
const tpXd=d=>{const x=new Date(d+'T00:00:00');return x.getDate()+' '+TP_MON[x.getMonth()]};
const tpSel=()=>{const t=ymd(nowMY());return ui.tpDay&&ui.tpDay>=t&&ui.tpDay<=addDays(t,6)?ui.tpDay:t};
/* bulat platform dalam sel jadual: ikut laluan; IG / FB hard sell @miracikcit bawa "juga · tarikh" */
const tpChips=(r,v,X)=>`<div class="tpck">${plRoute(r,v,X).map(p=>`<button type="button" class="${p.pl}${p.none?' none':''}" data-act="tick" data-x="${r.tab}|${r.row}|sched|${p.i}" aria-pressed="${!!r.sched[p.i]}" aria-label="Scheduled ${p.l} ${p.a==='shopee'?'':'@'+esc(p.a)}${p.x?(p.none?', no empty slot':', '+tpXd(p.d)):''}">${TP_SH[p.pl]}${p.x?`<small>${p.none?'no slot':'juga · '+esc(tpXd(p.d))}</small>`:''}</button>`).join('')}</div>`;
/* kiraan post setiap hari: {tarikh: {mtt:[dah,jumlah], mig, mfb, myt, jtt, jig, jfb, ssv}}. IG / FB hard sell @miracikcit dikira pada tarikh @miracikcitjuga */
function tpCounts(plan,groups,X){const M=rmScope();if(M&&M.tc&&groups===M.ps)return M.tc;const by={};
  const add=(d,k,on)=>{if(!d)return;const c=by[d]||(by[d]={});const o=c[k]||(c[k]=[0,0]);o[1]++;if(on)o[0]++};
  (groups||[]).forEach(g=>g.rows.forEach(r=>{const v=plan.get(schKey(r));if(!v||!v.date||v.status==='Excluded')return;const st=v.status==='Posted';
    plRoute(r,v,X).forEach(p=>{if(!p.none)add(p.d,(p.a==='shopee'?'s':p.a==='miracikcit'?'m':p.a==='abgwah'?'w':p.a===BONDA?'b':'j')+p.pl,st||tpOn(r,p.i))})}));
  (S.ytplan||[]).forEach(y=>{if(!y.skip&&y.date)add(y.date,'myt',!!y.done)});
  if(M&&groups===M.ps)M.tc=by;return by}
const tpTot=c=>Object.values(c||{}).reduce((a,o)=>[a[0]+o[0],a[1]+o[1]],[0,0]);
/* Papan kira satu hari: akaun x platform, "dah / sasaran". Sasaran = bilangan slot hari tu (TT 4 + 4, IG / FB @miracikcitjuga 4, creative + YT @miracikcit) */
function tpBoard(date,C){const c=C[date]||{},sl=schedSlots(date),n=(a,k)=>sl.filter(s=>s.a===a&&(!k||s.k===k)).length,nm=n('miracikcit'),nc=n('miracikcit','C'),nmj=n('miracikcit','J'),njj=n('miracikcitjuga','J'),na=n('miracikcitjuga','A'),nb=n(BONDA);
  /* 15 Dis 2026 (Lakaran 2): TT juga = 4 hard sell + 1 AI; IG / FB juga = 4 + 2 hard sell miracikcit + 2 AI */
  const need={mtt:nm,mig:nc+nb,mfb:nc+nb,myt:1,btt:nb,jtt:njj+(na?1:0),jig:njj+nmj+na,jfb:njj+nmj+na,wtt:na};let miss=0;
  const cell=(k,pl,who)=>{const o=c[k]||[0,0],nd=need[k]||0,t=Math.max(o[1],nd);if(!t)return `<div class="tpbc na" aria-label="${who} ${TP_SH[pl]}: none">–</div>`;if(o[1]<nd)miss+=nd-o[1];
    return `<div class="tpbc${o[0]>=t?' full':''}${o[1]<nd?' low':''}" style="--pc:var(--${TP_COL[pl]});--p:${Math.round(o[0]/t*100)}%" aria-label="${who} ${TP_SH[pl]}: ${o[0]} of ${t} posted${o[1]<nd?', '+(nd-o[1])+' empty':''}">${o[0]}/${t}<i></i></div>`};
  const ps=['tt','ig','fb','yt'];
  const rows=[['m','miracikcit'],['j','miracikcitjuga']].concat(nb?[['b',BONDA]]:[]).concat(na?[['w','abgwah']]:[]).map(([a,n])=>tpWho(n)+ps.map(p=>(a==='j'&&p==='yt')||((a==='w'||a==='b')&&p!=='tt')?`<div class="tpbc na">–</div>`:cell(a+p,p,'@'+n)).join('')).join('');   /* 15 Dis: baris TikTok abgwah & miracikcit (Video AI) */
  const sv=cell('ssv','sv','Shopee Video');const t=tpTot(c);
  return `<div class="tpb glass" id="tpboard"><div class="tpbh"><span class="eyebrow">${esc(tpDayLbl(date))}</span><b>${t[0]} / ${t[1]} posts${miss?` <small>· ${miss} empty</small>`:''}</b></div>
   <div class="tpbg"><span></span>${ps.map(p=>`<span class="hd" style="--pc:var(--${TP_COL[p]})">${TP_SH[p]}</span>`).join('')}${rows}</div>
   <div class="tpbsv"><span><b>Shopee Video</b> · one account</span>${sv}</div>
   <button type="button" class="tpbgo" data-act="tpDayGo" data-id="${date}">Slots for this day ↓</button></div>`}
const tpDayLbl=d=>{const x=new Date(d+'T00:00:00');const t=ymd(nowMY());return (d===t?'Today · ':d===addDays(t,1)?'Tomorrow · ':'')+TP_DOW[x.getDay()]+' '+x.getDate()+' '+TP_MON[x.getMonth()]};
const TP_SV=['SV',3,'sv'];
const tpFin=o=>o.v.status==='Posted'||tpDone(o.r);
/* 15 Dis 2026 (Mira, lakaran missed no. 6): label jujur. Sekali = "Missed 14 Dec"; lebih = "Missed 2× · last 14 Dec" (missInfo, sched.js) */
const tpMoved=(r,v)=>{const m=missInfo(r,v);if(!m)return '';const d=esc(tpDayLbl(m.last).replace(/^.*· /,'').replace(/^\w+ /,''));return `<span class="pill tpmv">${m.n>1?'Missed '+m.n+'× · last '+d:'Missed '+d}</span>`};
const tpWho=a=>`<span class="tpwho ${a==='miracikcitjuga'?'j':a===BONDA?'b':a==='abgwah'?'w':'m'}">@${esc(a||'no account')}</span>`;
/* Baris masa dalam kad posting (ganti schLine dalam To Publish) */
function tpLine(k,v,late){if(v.status==='Excluded')return `<span class="pill">Post anytime · not counted</span>`;
  const when=v.date?`${tpDayLbl(v.date).replace(/ · /,' ').replace(/^(Today|Tomorrow) \w+ \d+ \w+/,'$1').replace('Tomorrow','Tmrw').replace(/ (\d+) \w+$/,' $1')} · ${timeLbl(v.time)}`:'No slot yet';
  return `<button type="button" class="pill tpwhen${late?' late':''}" data-act="schEdit" data-id="${esc(k)}">${esc(when)}${v.status==='Tetap'?' · Fixed':''} ✎</button>`}
/* Video ikut hari untuk 7 hari ke depan (tanpa Excluded / Posted) */
function tpWeek(plan,groups){const today=ymd(nowMY());const by={};
  (groups||[]).forEach(g=>g.rows.forEach(r=>{const v=plan.get(schKey(r));if(!v||!v.date||v.status==='Excluded')return;(by[v.date]=by[v.date]||[]).push({r,v,g})}));
  return Array.from({length:7},(_,i)=>{const date=addDays(today,i);return {date,rows:by[date]||[]}})}
/* 7 hari: "dah / jumlah" POST (bukan video) setiap hari. Merah = ada slot TikTok kosong. sel = hari yang papan kira tunjuk */
function tpCal(plan,groups,act,sel,off){off=off||0;const today=ymd(nowMY()),W=schedWarn(plan,groups),C=tpCounts(plan,groups,schedX(groups,plan));
  return W.days.slice(off,off+7).map(({date,empty})=>{const x=new Date(date+'T00:00:00');const [d,t]=tpTot(C[date]);
    return `<button type="button" class="tpd${date===today?' today':''}${date===sel?' sel':''}${t?'':' none'}${empty.length?' low':''}" data-act="${act||'tpDay'}" data-id="${date}" aria-pressed="${date===sel}" aria-label="${tpDayLbl(date)}, ${t?d+' of '+t+' posts done':'no post'}${empty.length?', '+empty.length+' empty slots':''}"><span>${TP_DOW[x.getDay()]}</span><b>${x.getDate()}</b><em>${t?d+'/'+t:'none'}</em></button>`}).join('')}
function tpTop(plan,groups,ready,nNew,noHd){const W=schedWarn(plan,groups);const today=ymd(nowMY()),sel=tpSel();const C=tpCounts(plan,groups,schedX(groups,plan));
  const t0=tpTot(C[today]),n=t0[1]-t0[0];
  const emp=W.days.slice(0,7).reduce((a,d)=>a+d.empty.length,0);const chips=[];const dl=d=>esc(tpDayLbl(d).replace(/^.*· /,''));
  if(emp)chips.push(`<span class="tpchip w">⚠ <b>${emp}</b> empty slot${emp>1?'s':''}</span>`);
  chips.push(`<span class="tpchip${W.hsUntil?'':' w'}">Hard sell ${W.hsUntil?'until <b>'+dl(W.hsUntil)+'</b>':'<b>short today</b>'}</span>`);
  chips.push(`<span class="tpchip${W.creUntil?'':' w'}">Creative ${W.creUntil?'until <b>'+dl(W.creUntil)+'</b>':'<b>short today</b>'}</span>`);
  if(W.short.length)chips.push(`<button type="button" class="tpchip w" data-act="tpShort" data-x="${esc(W.short.map(s=>s.name).join(', '))}">⚠ <b>${W.short.length}</b> product${W.short.length>1?'s':''} short</button>`);
  if(nNew)chips.push(`<button type="button" class="tpchip" data-act="tpDay" data-id="new"><b>${nNew}</b> new</button>`);
  const pn=ppOpen().length;if(pn)chips.push(`<button type="button" class="tpchip" data-act="ppJump"><b>${pn}</b> photo post${pn>1?'s':''}</button>`);
  const busy=schedBusy?ldr((schedProg&&schedProg.txt)||'Updating schedule',schedProg&&schedProg.pct):'';
  return `${noHd?'':`<div class="tph"><b class="tpn${n?'':' zero'}">${n}</b><h1>POSTS LEFT TODAY</h1></div>`}
   <div class="tpcal glass"><div class="tpcalh"><span class="eyebrow">Next 7 days · posts done</span></div><div class="tpgrid">${tpCal(plan,groups,'tpDay',sel)}</div></div>
   ${tpBoard(sel,C)}
   <div class="tpchips">${trHomeChip()}${chips.join('')}<span style="margin-left:auto">${busy}</span></div>`}
/* tpSched (Slots · next 7 days) dibuang 10 Dis 2026: ganti segmen Schedule (tpseg.js) */
function tpFlash(c){if(!c)return;c.scrollIntoView({behavior:'smooth',block:'center'});c.animate&&c.animate([{boxShadow:'0 0 0 3px #E2B38F'},{boxShadow:'0 0 0 0 transparent'}],{duration:1600})}
A.tpJump=el=>{const id=el.dataset.id;if(tpSegFor(id))render(true);setTimeout(()=>{const c=document.getElementById(id);if(c){let d=c.parentElement;while(d){if(d.tagName==='DETAILS')d.open=true;d=d.parentElement}tpFlash(c)}else toast('Posting card not found')},60)};
/* 8 Dis: tekan hari = papan kira tukar ke hari tu (tak lompat); "Slots for this day" baru lompat ke jadual hari tu */
A.tpDay=el=>{if(el.dataset.id==='new'){ui.tpSeg='cards';render(true);return}ui.tpDay=el.dataset.id;if(tpSegGet()==='plan')ui.tpSeg='today';render(true)};
/* 10 Dis: "Slots for this day" = segmen Schedule hari tu */
A.tpDayGo=el=>{ui.tpSeg='today';ui.tpDay=el.dataset.id;render(true);window.scrollTo(0,0)};
A.tpShort=el=>toast('Under 3 videos per account: '+el.dataset.x);

/* 25 Nov (Mira): kad Home baru. Kad 1 To Publish (nombor, kalendar 7 hari, 3 video seterusnya, cip). Kad 2 Posting Schedule
   (slot kosong 7 hari, slot hari ni setiap akaun, stok 14 hari, amaran). Ganti kad lama dan schedHome lama. 0 token. */
function homePub(){const sv=sheetView();const groups=parseSheet();if(!sv||!groups)return '';const plan=schedPlan(groups);const wk=tpWeek(plan,groups);
  const open=sv.ready.map(r=>({r,v:plan.get(schKey(r))||{}})).filter(o=>o.v.status!=='Excluded'&&!tpDone(o.r));const n=open.length;
  const nx=open.filter(o=>o.v.date).sort((a,b)=>(a.v.date+a.v.time).localeCompare(b.v.date+b.v.time)).slice(0,3);
  const mv=open.filter(o=>tpMoved(o.r,o.v)).length,nw=freshFinals().length,gone=sv.ready.filter(r=>!rowFile(r,sv)).length;
  const rows=nx.map(({r,v})=>`<button type="button" class="hprow" data-act="tpGo" data-id="rv-${r.tab}-${r.row}"><span class="tm">${esc(tpDayLbl(v.date).replace(/ · .*$/,'').replace(/^(\w{3}) \d.*$/,'$1'))} · ${timeLbl(v.time)}</span><span class="nm"><b>${esc(r.group.name)}</b><i>@${esc(v.acc||'')}${r.vid?' · VID '+esc(r.vid):''}</i></span><span class="hpdots">${rowRoute(r).filter(p=>!p.none).map(p=>`<u class="${tpOn(r,p.i)?'on':''}" style="--pc:var(--${TP_COL[p.pl]})"></u>`).join('')}</span></button>`).join('');
  const chips=[trHomeChip(),mv?`<span class="tpchip w"><b>${mv}</b> missed · moved</span>`:'',nw?`<span class="tpchip ok"><b>${nw}</b> new today</span>`:'',gone?`<span class="tpchip"><b>${gone}</b> video file removed</span>`:''].join('');
  return `<div class="card glass tp hpc"><button type="button" class="hphd" data-act="go" data-id="ready"><b class="tpn${n?'':' zero'}">${n}</b><span><strong>To Publish</strong><em>video${n===1?'':'s'} to schedule</em></span></button>
   <div class="tpgrid">${tpCal(plan,groups,'tpGoDay')}</div>
   ${rows?`<p class="eyebrow" style="margin:10px 0 5px">Schedule these next</p>${rows}`:`<p class="meta" style="margin:10px 0 0">Nothing waiting. All videos scheduled.</p>`}
   ${ppHome()}${chips?`<div class="tpchips">${chips}</div>`:''}<button type="button" class="ccmore hpmore" data-act="go" data-id="ready">Open To Publish ${IC.next}</button></div>`}
A.tpGo=el=>{const id=el.dataset.id;tpSegFor(id);go('ready');setTimeout(()=>{const c=document.getElementById(id);if(c){let d=c.parentElement;while(d){if(d.tagName==='DETAILS')d.open=true;d=d.parentElement}}tpFlash(c)},450)};
A.tpGoDay=el=>{ui.tpDay=el.dataset.id;ui.tpSeg='today';go('ready');setTimeout(()=>window.scrollTo(0,0),60)};
