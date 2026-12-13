/* ---------- TO DO HARI NI (4 Dis 2026, Mira) ----------
   Kad paling atas Home. Tertutup = nombor tugasan belum settle sahaja. Tekan = senarai gaya notepad, kerja HARI INI sahaja:
   posting reels hari ni (platform yang belum), Trial Reels IG, posting gambar, shoot bertarikh hari ni, deadline sample / paid job.
   Tick datang sendiri bila kerja dibuat dalam kad asal (tiada tick manual). Setiap baris belum siap ada butang DO NOW ke kad projek.
   Bukan notifikasi luar: hanya dalam Studio. 0 token. */
function smpNext(it){try{const g=parseSheet();if(!g)return null;const pl=schedPlan(g);const L=[];
  g.forEach(x=>{if(x.tab==='PRODUCTS'&&itMatch(it,x.name))x.rows.forEach(r=>{if(isSettled(r))return;const v=pl.get(schKey(r))||{};if(v.status==='Excluded')return;L.push({r,k:(v.date||'9999')+(v.time||'')})})});
  L.sort((a,b)=>a.k.localeCompare(b.k));return L.length?L[0].r:null}catch(e){return null}}
function todoList(){const td=ymd(nowMY()),L=[];
  const add=o=>L.push(Object.assign({t:'',sub:'',done:false},o));
  /* 1. Reels dalam jadual posting hari ni (kad posting To Publish) */
  try{const groups=parseSheet();if(groups){const plan=schedPlan(groups);groups.forEach(g=>g.rows.forEach(r=>{const v=plan.get(schKey(r));
    if(!v||v.date!==td||v.status==='Excluded')return;const done=v.status==='Posted'||tpDone(r);
    const left=tpLeft(r).map(p=>TP_SH[p.pl]+(p.x?' juga':''));
    add({k:'reel',t:v.time||'',title:'Post '+r.group.name+(r.vid?' · VID '+r.vid:''),sub:[v.acc?'@'+v.acc:'',done?'semua platform':left.join(' + ')].filter(Boolean).join(' · '),done,
      go:'ready',ids:['rv-'+r.tab+'-'+r.row,'tpd-'+td]})}))}}catch(e){}
  /* 2. Trial Reels IG: yang jatuh hari ni + tertunggak belum post; yang dah post hari ni ditanda */
  try{if(S.trials.length){const due=new Set(trDue().map(o=>o.t.id+'|'+o.k));trPlan().filter(o=>o.k!=='feed90'&&!o.skip&&(o.date===td||(o.date<td&&!o.posted))).forEach(o=>{
    if(!o.posted&&!due.has(o.t.id+'|'+o.k))return;
    add({k:'trial',t:o.time||'',title:trTitle2(o.t),sub:TR_TAG[o.k]+' · IG'+(o.date<td?' · tertunggak':''),done:!!o.posted,
      go:'ready',ids:['trt-'+o.t.id+'-'+o.k,'trv-'+o.t.id+'-'+o.k,'trtoday','trbox']})})}}catch(e){}
  /* 2b. YouTube Shorts (5 Dis 2026): kotak merah YOUTUBE TODAY dalam To Publish */
  try{if(typeof ytNeedOk==='function'){const W=ytNeedOk();if(W.length)add({k:'yt',t:'',title:'Check '+W.length+' YouTube Short'+(W.length>1?'s':''),sub:'approve before posting',done:false,go:'youtube',ids:['ytwait']})}}catch(e){}
  try{if(typeof ytDue==='function')ytDue().forEach(y=>add({k:'yt',t:y.time||'',title:'YouTube Short · '+ytName(y.id),sub:(ytEn(y)?'English':'Malay')+(y.date<td?' · tertunggak':''),done:!!y.done,
      go:'ready',ids:['yttoday']}))}catch(e){}
  /* 2b2. Klip POV (7 Dis 2026): final siap, tunggu Mira semak */
  try{if(typeof pvBy==='function')pvBy('semak').forEach(d=>add({k:'pov',t:'',title:'Semak video POV · '+d.f,sub:'lulus atau minta baiki',done:false,go:'pov',ids:['pv-'+d.id]}))}catch(e){}
  /* 2b3. Stories (8 Dis 2026): set hari ni untuk dipost + set menunggu approve */
  try{if(typeof stToday==='function'){stToday().forEach(o=>add({k:'story',t:'21:00',title:'Post Stories · '+stTitle(o.d),sub:stKind(o.d)+' · IG + FB Story',done:!!o.done,go:'ready',ids:['st-'+o.d.id,'sttoday']}));
    stBy('semak').forEach(d=>add({k:'storyap',t:'',title:'Approve Stories · '+stTitle(d),sub:stKind(d),done:false,go:'ready',ids:['stc-'+d.id]}))}}catch(e){}
  /* 2b4. Enhance (9 Dis 2026): Mira perlu export dalam CapCut / tutup CapCut */
  try{if(typeof enTodo==='function')enTodo().forEach(o=>add(o))}catch(e){}
  /* 2c. Video AI (5 Dis 2026): Flow 22:00 + MuseTalk malam mesti ada kerja setiap hari */
  try{if(typeof aiTodo==='function')aiTodo().forEach(o=>add(o))}catch(e){}
  /* 3. Posting gambar (Photo Editor) hari ni */
  try{if(typeof ppPlanC==='function')ppPlanC().filter(o=>o.date===td||(o.date&&o.date<td&&o.st!=='done')).forEach(o=>{const rows=(o.u&&o.u.rows)||[];const done=ppDone(o.u||{});
    add({k:'photo',t:o.time||'',title:'Post gambar '+ppNo(o.p)+' · '+(o.p.title||'Posting gambar'),sub:done?'semua platform':[...new Set(rows.filter(r=>!r.ok).map(r=>PP_L[r.p]))].join(' + '),done,
      go:'ready',ids:['pp-'+o.p.id+'-'+o.i]})})}catch(e){}
  /* 4. Shoot bertarikh hari ni (kad Shoot) */
  /* dah dipindah keluar dari Shoot hari ni = ditanda siap */
  try{S.items.filter(it=>it.shootDate===td&&it.stage!=='ideas').forEach(it=>add({k:'shoot',title:'Shoot '+(it.title||'video'),sub:isJob(it)?'Job':'Creative',done:it.stage!=='toshoot',
    go:'to-shoot',tab:isJob(it)?'job':'creative',ids:['tsc-'+it.id]}))}catch(e){}
  /* 4 Dis: app Editor tak boleh baca Sheet, jadi senarai sample yang deadline dah selesai (smpMet) disimpan dalam sync/smpmet; ditulis hanya bila berubah dan Sheet dah dimuat */
  try{if(sheetView()&&S.items.length){const ids=S.items.filter(it=>it.sample&&it.sample.postBy&&!it.sample.done&&smpMet(it)).map(it=>it.id).sort().join(',');if(localStorage.getItem('ms:smpmet')!==ids){localStorage.setItem('ms:smpmet',ids);saveDoc('sync/smpmet',{ids:ids?ids.split(','):[],at:Date.now()})}}}catch(e){}
  /* 5. Deadline hari ni / lewat: akhir post sample, tarikh paid job (kad Projects) */
  /* satu video produk dah post = deadline selesai, tak masuk (smpMet, sample.js) */
  try{S.items.filter(it=>it.sample&&it.sample.postBy&&it.sample.postBy<=td&&!smpMet(it)).sort((a,b)=>a.sample.postBy.localeCompare(b.sample.postBy)).forEach(it=>{const late=it.sample.postBy<td;
    /* 6 Dis (Mira): Do Now terus ke kad posting video pertama yang belum post (macam kad Reels), bukan tracker produk. Tiada video dalam Sheet lagi = tracker. */
    const nx=smpNext(it);add({k:'proj',title:it.title||'Sample',sub:'Akhir post sample · '+(late?'lewat '+(-daysTo(it.sample.postBy))+' hari':'hari ni'),late,
      go:nx?'ready':'links',ids:nx?['rv-'+nx.tab+'-'+nx.row,'pc-'+it.id]:['pc-'+it.id]})})}catch(e){}
  /* langkah job dikira siap ikut status (Draf dihantar = Draf siap, Siap post = Posting / Submission siap) */
  const JSTEP={draftDate:2,postDate:3,submitDate:3,deadline:5};
  try{S.jobs.filter(j=>j.paid!==false).forEach(j=>JDATES.forEach(([k,l])=>{if(j[k]!==td)return;const done=jobDone(j)||jobStep(j)>=(JSTEP[k]||5);
    add({k:'proj',title:l+' · '+(j.brand||j.no||'Paid job'),sub:'Paid job · hari ni',done,go:'links',ids:['pc-'+j.id]})}))}catch(e){}
  /* susunan: posting hari ni ikut masa dulu (Mira: "publish video hari ni"), kemudian shoot / deadline (lewat dulu), yang siap di bawah */
  const ord=o=>(o.done?'2':/reel|trial|photo/.test(o.k)?'0':'1')+(o.late?'0':'1')+(o.t||'99:99');
  return L.sort((a,b)=>ord(a).localeCompare(ord(b)))}
const TODO_IC={enh:'CapCut',story:'Stories',storyap:'Stories',reel:'Reels',trial:'Trial IG',yt:'YouTube',pov:'POV',photo:'Gambar',shoot:'Shoot',proj:'Deadline',ai:'Video AI'};
function todoOpen(){if(ui.todoOpen==null){try{ui.todoOpen=localStorage.getItem('ms:todoOpen')==='1'}catch(e){ui.todoOpen=false}}return ui.todoOpen}
/* 6 Dis 2026: salinan senarai ke sync/todo untuk widget Maskot di Mac mini (collector baca dengan studio.py get, 0 token).
   Ditulis hanya bila Sheet dah dimuat (senarai lengkap) dan isinya berubah. */
/* Ditangguh 4 s (render terakhir menang): data Studio sempat masuk penuh, sheetView() tak dikira setiap render.
   Tanda tangan disimpan hanya bila DB ada (tanpa DB saveDoc simpan lokal sahaja, jadi cuba lagi kemudian). */
let TODO_SYNC_T=0;
function todoSync(L,wait){clearTimeout(TODO_SYNC_T);TODO_SYNC_T=setTimeout(()=>{try{if(typeof DB==='undefined'||!DB||!sheetView())return;const td=ymd(nowMY());
  const items=L.map(o=>({k:o.k,t:o.t||'',title:o.title,sub:o.sub||'',done:!!o.done,late:!!o.late}));
  const sig=td+JSON.stringify(items);if(localStorage.getItem('ms:todosync')===sig)return;
  saveDoc('sync/todo',{d:td,items,at:Date.now()});localStorage.setItem('ms:todosync',sig)}catch(e){}},wait==null?4000:wait)}
/* 6 Dis 2026 (Mira: pop-out Mac kena terkini): render() tab lain pun hantar senarai (tick di To Publish / phone tanpa buka Home).
   todoList() dikira sekali selepas 6 s senyap sahaja; Home guna todoSync(L) terus macam dulu. */
function todoSyncSoon(){if(ui.view==='home')return;clearTimeout(TODO_SYNC_T);TODO_SYNC_T=setTimeout(()=>{let L=null;try{L=todoList()}catch(e){}if(L)todoSync(L,0)},3000)}
/* 6 Dis 2026: butang DO NOW dalam pop-out Maskot (Mac) buka Studio dengan ?todo=<jenis>&tt=<tajuk>&tn=<ke-berapa>
   (tn = baris ke-n yang sama jenis + tajuk dalam senarai, supaya dua job sama jenama tak tertukar).
   Bila Sheet dah dimuat (senarai lengkap), cari baris tu dan jalankan DO NOW macam ditekan di Home. Param dibuang dari URL terus.
   Pemasa "tiada" bermula hanya selepas Sheet siap dimuat (phone / net lambat tak tersilap luput). */
let TODO_DEEP=null;
try{const u=new URL(location.href),k=u.searchParams.get('todo');if(k){TODO_DEEP={k,tt:u.searchParams.get('tt')||'',tn:+u.searchParams.get('tn')||0,at:0};
  ['todo','tt','tn'].forEach(x=>u.searchParams.delete(x));history.replaceState(null,'',u.pathname+u.search+u.hash)}}catch(e){}
function todoDeep(L){const D=TODO_DEEP;if(!D)return;try{if(!sheetView())return}catch(e){return}
  if(!D.at){D.at=Date.now();setTimeout(()=>{if(TODO_DEEP===D){TODO_DEEP=null;toast('Task tu dah tiada dalam To Do hari ni')}},10000)}
  let n=-1;const i=L.findIndex(o=>o.k===D.k&&o.title===D.tt&&++n===D.tn);if(i<0||L[i].done)return;
  TODO_DEEP=null;ui.todoL=L;setTimeout(()=>A.todoGo({dataset:{id:String(i)}}),0)}
function todoHome(){let L=[];try{L=todoList()}catch(e){}todoSync(L);todoDeep(L);const n=L.filter(o=>!o.done).length,open=todoOpen(),D=new Date();
  const hd=`<button type="button" class="tdhd" data-act="todoTog" aria-expanded="${open}" aria-controls="tdpad"><b class="tdn${n?'':' zero'}">${n}</b>
    <span class="tdtt"><strong>To Do</strong><em>${n?n+' task'+(n>1?'s':'')+' to settle today':L.length?'All settled today':'No tasks today'}</em></span><i class="tdch" aria-hidden="true">${IC.next}</i></button>`;
  if(!open)return `<div class="card glass tdc">${hd}</div>`;
  /* 8 Dis 2026 (Mira lulus lakaran v7): kerja sejenis digabung jadi satu baris dengan kiraan, SELURUH baris boleh ditekan (tiada butang DO NOW besar),
     dan ia buka tempat yang betul: post = To Publish › Today, approve = To Publish › Bank. Yang dah siap dilipat di bawah. Senarai penuh (ui.todoL / sync/todo) tak berubah. */
  ui.todoL=L;const X=L.map((o,i)=>({o,i})),openX=X.filter(x=>!x.o.done),doneX=X.filter(x=>x.o.done),used=new Set(),R=[];
  const names=xs=>[...new Set(xs.map(x=>String(x.o.title).replace(/^Post /,'').replace(/ · VID.*$/,'')))].slice(0,3).join(', ')+(xs.length>3?' …':'');
  const grp=(f,k,title,sub,seg,id,bank)=>{const xs=openX.filter(x=>!used.has(x.i)&&f(x.o));if(xs.length<2)return;xs.forEach(x=>used.add(x.i));
    R.push({at:xs[0].i,html:`<li class="tdl grp${xs.some(x=>x.o.late)?' late':''}"><button type="button" class="tdgo" data-act="todoGrp" data-seg="${seg}" data-id="${id||''}" data-x="${bank||''}"><span class="tdtx"><span class="tdk">${k}${xs[0].o.t?' · '+timeLbl(xs[0].o.t):''}</span><b>${esc(title(xs))}</b><i>${esc(sub(xs))}</i></span><span class="tdct">${xs.length}</span></button></li>`})};
  const isAp=o=>(o.k==='yt'&&o.go==='youtube')||o.k==='pov'||o.k==='storyap'||(o.k==='ai'&&/^(Approve storyboard|Press Make storyboard|Mark ✓ images|Luluskan|Tekan Buat|Tanda gambar)/.test(o.title));
  grp(o=>o.k==='reel','Reels',xs=>'Post '+xs.length+' videos',names,'today','');
  grp(o=>o.k==='trial','Trial IG',xs=>'Post '+xs.length+' Trial IG',names,'today','trtoday');
  grp(o=>o.k==='yt'&&o.go==='ready','YouTube',xs=>'Post '+xs.length+' YouTube Shorts',()=>'opens To Publish › Today','today','yttoday');
  grp(isAp,'Approve',xs=>{const n=k=>xs.filter(x=>x.o.k===k).length;return 'Approve: '+[n('ai')?n('ai')+' Video AI':'',n('yt')?'YouTube Shorts':'',n('pov')?n('pov')+' POV':'',n('storyap')?n('storyap')+' Stories':''].filter(Boolean).join(', ')},()=>'opens To Publish › Bank','bank','','');
  openX.filter(x=>!used.has(x.i)).forEach(({o,i})=>R.push({at:i,html:`<li class="tdl${o.late?' late':''}"><button type="button" class="tdgo" data-act="todoGo" data-id="${i}" aria-label="Open: ${esc(o.title)}"><span class="tdtx"><span class="tdk">${TODO_IC[o.k]||''}${o.t?' · '+timeLbl(o.t):''}</span><b>${esc(o.title)}</b>${o.sub?`<i>${esc(o.sub)}</i>`:''}</span><span class="tdch2" aria-hidden="true">›</span></button></li>`}));
  R.sort((a,b)=>a.at-b.at);
  const dn=doneX.length?`<details class="tddn"><summary>Done today · ${doneX.length}</summary><ol class="tdlist">${doneX.map(({o})=>`<li class="tdl done"><span class="tdbox" aria-hidden="true">${IC.check}</span><span class="tdtx"><span class="tdk">${TODO_IC[o.k]||''}${o.t?' · '+timeLbl(o.t):''}</span><b>${esc(o.title)}</b></span></li>`).join('')}</ol></details>`:'';
  return `<div class="card glass tdc on">${hd}<div class="tdpad" id="tdpad"><p class="tddate">${esc(HARI[D.getDay()])}, ${D.getDate()} ${BULAN[D.getMonth()]}</p>
    ${R.length?`<ol class="tdlist">${R.map(r=>r.html).join('')}</ol>`:L.length?'<p class="tdnone">All done for today ♡</p>':'<p class="tdnone">Tiada kerja bertarikh hari ni. Rehat sikit ♡</p>'}${dn}</div></div>`}
/* baris gabungan: buka To Publish pada segmen yang betul, kemudian tatal ke kotak berkenaan */
A.todoGrp=el=>{ui.tpSeg=el.dataset.seg;ui.tpBank=el.dataset.x||'';const id=el.dataset.id;
  const f=n=>{const c=id&&document.getElementById(id);if(c){c.scrollIntoView({block:'start'});return}if(!id){window.scrollTo(0,0);return}if(n<20)setTimeout(()=>f(n+1),250)};
  if(location.hash.replace('#','')==='ready'){render(true);setTimeout(()=>f(0),150)}else{go('ready');setTimeout(()=>f(0),450)}};
A.todoTog=()=>{ui.todoOpen=!todoOpen();try{localStorage.setItem('ms:todoOpen',ui.todoOpen?'1':'0')}catch(e){}render(true)};
/* DO NOW: buka tab kad tu, cari kad pertama yang wujud, tatal ke tengah dan kelip (sama macam tpFlash) */
A.todoGo=el=>{const o=(ui.todoL||[])[+el.dataset.id];if(!o)return;
  /* buka segmen yang betul dan kosongkan carian / penapis supaya kad tak tersorok */
  if(o.go==='links'){ui.prMain='job';ui.prSeg='all';if(ui.q)ui.q.pr='';try{localStorage.setItem('ms:prMain','job')}catch(e){}}
  if(o.go==='youtube')ui.ytSeg='shorts';
  if(o.go==='to-shoot')sgOpenCard(String((o.ids||[])[0]||'').replace(/^tsc-/,''));
  if(o.go==='to-edit'&&/^en-/.test((o.ids||[])[0]||'')){ui.edSeg='hs';ui.edSegPick=1;ui.teSeg='';(ui.tdO=ui.tdO||{})['te-'+o.ids[0].slice(3)]=true}   /* Enhance = projek Hard Sell sahaja: buka segmen + baris projek tu */
  if(o.pre){o.pre();if(o.k==='ai'){if(location.hash.replace('#','')===o.go)render(true);else go(o.go);window.scrollTo(0,0);return}}
  if(o.go==='ready'&&typeof tpSegFor==='function'){for(const id of o.ids||[]){if(/^(rv-|tpd-|pp-|trt-|trv-|trtoday|trbox|yttoday|st-|stc-|sttoday)/.test(id)){tpSegFor(id);break}}}
  const find=()=>{for(const id of o.ids){const c=document.getElementById(id);if(c)return c}return null};
  /* tab To Publish melukis semula selepas data sampai (kad beralih / tatal lancar terhenti): semak 5 kali, tatal semula kalau kad belum di skrin */
  const keep=n=>setTimeout(()=>{const c=find();if(!c)return;const r=c.getBoundingClientRect();
    if(r.top<60||r.bottom>innerHeight-90)c.scrollIntoView({block:'center'});if(n<4)keep(n+1)},700);
  /* 5 Dis 2026 (Mira: butang deadline tak jalan): kad dalam <details> tertutup dibuka dulu; phone lambat lukis = tunggu sampai ~8 s */
  const f=(n)=>{const c=find();if(c){let d=c.parentElement;while(d){if(d.tagName==='DETAILS')d.open=true;d=d.parentElement}tpFlash(c);keep(0);return}if(n===12)render(true);if(n<32)setTimeout(()=>f(n+1),250);else toast('Kad tak jumpa. Cuba tatal dalam tab ni')};
  if(location.hash.replace('#','')===o.go){render(true);setTimeout(()=>f(0),150)}else{go(o.go);setTimeout(()=>f(0),450)}};
