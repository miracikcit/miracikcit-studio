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
    stBy('semak').forEach(d=>add({k:'storyap',t:'',title:'Approve Stories · '+stTitle(d),sub:stKind(d),done:false,go:'threads',ids:[],sid:d.id}))}}catch(e){}   /* 18 Dis: buka Photo Editor terus (Bank › Stories dibuang) */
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
  try{S.items.filter(it=>it.shootDate===td&&it.stage!=='ideas').forEach(it=>{const pk=sgParked(it);add({k:'shoot',title:'Shoot '+(it.title||'video'),sub:isJob(it)?'Job':'Creative',done:it.stage!=='toshoot',
    go:pk?'ideas':'to-shoot',tab:isJob(it)?'job':'creative',ids:pk?['idr-'+it.id]:['tsc-'+it.id]})})}catch(e){}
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
  try{S.jobs.forEach(j=>JDATES.forEach(([k,l])=>{if(j[k]!==td)return;const done=jobDone(j)||jobStep(j)>=(JSTEP[k]||5);
    add({k:'proj',title:l+' · '+(j.brand||j.no||'Job'),sub:(j.paid===false?'Collab':'Paid job')+' · hari ni',done,go:'links',ids:['pc-'+j.id]})}))}catch(e){}
  /* susunan: posting hari ni ikut masa dulu (Mira: "publish video hari ni"), kemudian shoot / deadline (lewat dulu), yang siap di bawah */
  const ord=o=>(o.done?'2':/reel|trial|photo/.test(o.k)?'0':'1')+(o.late?'0':'1')+(o.t||'99:99');
  return L.sort((a,b)=>ord(a).localeCompare(ord(b)))}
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
  if(!D.at){D.at=Date.now();setTimeout(()=>{if(TODO_DEEP===D){TODO_DEEP=null;toast('That task is no longer in Your turn')}},10000)}
  let n=-1;const i=L.findIndex(o=>o.k===D.k&&o.title===D.tt&&++n===D.tn);if(i<0||L[i].done)return;
  TODO_DEEP=null;ui.todoL=L;setTimeout(()=>A.todoGo({dataset:{id:String(i)}}),0)}
/* ---------- YOUR TURN (14 Dis 2026, Mira lulus P1; ganti kad To Do + kad merah YouTube, POV, Tests, Trial, Stories, AI) ----------
   Satu senarai di atas Home. Kerja sejenis = satu baris dengan kiraan; tertutup = 3 baris pertama, "Show all" = semua + Done today.
   Merah = hari ni / lewat, kuning = menunggu bila-bila. todoList() dan doc sync/todo (widget Maskot) TAK berubah; terjemahan di sini sahaja.
   Tiada tick manual: baris hilang sendiri bila kerja dibuat. */
const TD_EN=[[/^Draf · /,'Draft · '],[/^Flow gagal · /,'Flow failed · '],[/^Semak video POV · /,'Check POV video · ']];
const tdEn=t=>TD_EN.reduce((o,[a,b])=>o.replace(a,b),String(t||''));
function todoRows(L){const X=L.map((o,i)=>({o,i})).filter(x=>!x.o.done),used=new Set(),R=[],pl=(n,w)=>n+' '+(n>1?w.replace(/ory$/,'orie')+'s':w);
  const put=(at,c,t,r,act,d)=>R.push({at,c,t,r,act,d:d||{}});
  const grp=(f,c,title,right,act,d)=>{const xs=X.filter(x=>!used.has(x.i)&&f(x.o));if(!xs.length)return;xs.forEach(x=>used.add(x.i));const one=xs.length===1,o=xs[0].o,late=xs.some(x=>x.o.late||/tertunggak/.test(x.o.sub||''));
    put(xs[0].i,c,title(xs.length,o),(late?'late':'')||(right||(o.t?timeLbl(o.t):'today')),one&&!d.one?'todoGo':act,one&&!d.one?{id:xs[0].i}:d)};
  const nm=o=>String(o.title).replace(/^Post (gambar )?/,'').replace(/^YouTube Short · /,'').replace(/^Stories · /,'');
  const post=(k,w,seg,id)=>grp(o=>o.k===k&&o.go==='ready','r',(n,o)=>n>1?'Post '+pl(n,w)+' today':'Post '+nm(o)+(k==='reel'?'':' · '+w),'','todoGrp',{seg,id});
  post('reel','video','today','');post('trial','Trial Reel','today','trtoday');post('yt','YouTube Short','today','yttoday');post('photo','photo post','today','');post('story','Story','today','sttoday');
  grp(o=>o.k==='storyap','y',n=>n+(n>1?' Stories':' Story')+' to approve','Stories','pp2StGo',{one:1});
  grp(o=>o.k==='pov','y',n=>pl(n,'POV video')+' to check','POV','go',{one:1,id:'pov'});
  X.forEach(x=>{if(x.o.k==='yt'&&x.o.go==='youtube')used.add(x.i)});   /* diganti kiraan penuh di bawah */
  /* 15 Dis 2026 (Mira, papan Video AI E): satu baris MERAH "Video AI · n waiting for you", tekan = papan */
  {const ai=X.filter(x=>!used.has(x.i)&&x.o.k==='ai'),st=ai.filter(x=>/^Stuck /.test(x.o.title)).length,yo=ai.length-st;
   grp(o=>o.k==='ai','r',()=>'Video AI · '+(yo?yo+' waiting for you':'')+(yo&&st?' · ':'')+(st?st+' stuck':''),'Video AI','go',{one:1,id:'aied'})}
  X.filter(x=>!used.has(x.i)).forEach(({o,i})=>{const smp=o.k==='proj'&&/^Akhir post sample/.test(o.sub||''),dl=/lewat (\d+) hari/.exec(o.sub||'');
    put(i,o.k==='enh'?'y':'r',smp?o.title.split(/\s+/).slice(0,3).join(' ')+' sample due':tdEn(o.title),dl?dl[1]+(dl[1]==='1'?' day late':' days late'):o.k==='enh'?'CapCut':o.t?timeLbl(o.t):'today','todoGo',{id:i})});
  /* yang dulu kad merah sendiri */
  const T=f=>{try{f()}catch(e){}};
  /* 15 Dis 2026 (Mira, Lakaran 2 no. 4): kad dah mula tapi belum Settled. Bulat merah di Home sahaja, tiada notifikasi luar */
  T(()=>{const sv=sheetView();const n=sv?sv.ready.filter(rowStarted).length:0;if(n)put(-0.5,'r','Finish posting · '+pl(n,'video'),'started','todoGrp',{seg:'cards',id:'tpfin'})});
  /* 15 Dis 2026 (Mira, lakaran missed no. 7): terlepas 3 kali = Mira putuskan (Post now atau Excluded dalam kad). Hilang bila TikTok / IG / FB ditick, Excluded atau Settled */
  T(()=>{const G=parseSheet();if(!G)return;const P=schedPlan(G);G.forEach(g=>g.rows.forEach(r=>{const v=P.get(schKey(r)),m=v&&missAsk(r,v);if(m)put(-0.45,'r','Missed '+m.n+'×: '+g.name+(r.vid?' · VID '+r.vid:''),'decide','tpGo',{id:'rv-'+r.tab+'-'+r.row})}))});
  T(()=>{const n=vsHoldAll().length;if(n)put(-0.36,'r','VO saved · press Done'+(n>1?' ('+n+')':''),'VO','vsHome')});   /* 17 Dis: VO disimpan belum Done, Mac mini tak mula sendiri */
  T(()=>{const n=typeof bagLeft==='function'?bagLeft().length:0;if(n)put(-0.38,'r','Add bag on Instagram · '+pl(n,'video'),'IG','todoGrp',{seg:'cards',id:'addbag'})});   /* 16 Dis: video IG dah naik belum ada beg (addbag.js) */
  T(()=>{const n=typeof svList==='function'?svList().length:0;if(n)put(-0.4,'r','Shopee Video · '+pl(n,'video'),'today','todoGrp',{seg:'cards',id:'tpsv'})});   /* 15 Dis: kotak Shopee Video harian */
  T(()=>{const P=(S.ytplan||[]).filter(y=>!y.done&&!y.skip&&!ytOk(y)),fx=P.filter(y=>y.fix).length,n=P.length,soon=ytNeedOk().length;if(n)put(90,soon?'r':'y',[n-fx?pl(n-fx,'Short')+' to check':'',fx?fx+(n-fx?'':' Short'+(fx>1?'s':''))+' to fix':''].filter(Boolean).join(' · '),'YouTube','ytHome',{x:'youtube'})});
  T(()=>(S.ytlong||[]).filter(d=>d.st==='clips'||d.st==='export').forEach(d=>put(91,'y',d.name+(d.st==='clips'?': finish in CapCut':': ready to post'),'YouTube','tdYtLong')));
  T(()=>{const n=pvBy('idea').length;if(n)put(92,'y',pl(n,'POV idea')+' to check','POV','go',{id:'pov'})});
  T(()=>{const t=trTurn();if(t.bad)put(-1,'r','Trial post failed','Trial','trGo');if(t.ap)put(93,'r',pl(t.ap,'trial hook')+' to approve','Trial','trBankGo');if(t.vd)put(94,'y',t.vd+' trial view'+(t.vd>1?'s':'')+' ready to read','Trial','trBankGo')});
  T(()=>{const n=ftBest().length;if(n)put(95,'y',pl(n,'best clip set')+' to check','Video','teSeg',{x:'best'})});
  T(()=>{const L=tsAll(),d=L.filter(tsDue).length,w=L.filter(x=>x.st==='wait').length;if(d||w)put(96,'y',[d?pl(d,'test report')+' due':'',w?(d?w:pl(w,'test'))+' waiting for you':''].filter(Boolean).join(' · '),'Tests','tsHome')});
  return R.sort((a,b)=>(a.c!=='r')-(b.c!=='r')||a.at-b.at)}   /* merah dulu */
A.tdYtLong=()=>{ui.ytSeg='long';go('youtube')};
function todoHome(){let L=[];try{L=todoList()}catch(e){}todoSync(L);todoDeep(L);ui.todoL=L;const R=todoRows(L),n=R.length,open=todoOpen(),cutN=n>4&&!open,done=L.filter(o=>o.done);
  const row=r=>`<button type="button" class="tnr" data-act="${r.act}"${Object.entries(r.d).filter(([k])=>k!=='one').map(([k,v])=>` data-${k}="${esc(v)}"`).join('')}><u class="${r.c}" aria-hidden="true"></u><span>${esc(r.t)}</span><em${/late/.test(r.r)?' class="late"':''}>${esc(r.r)}</em></button>`;
  const dn=open&&done.length?`<p class="tndn">Done today · ${done.length}</p>${done.map(o=>`<div class="tnr dn"><i aria-hidden="true">${IC.check}</i><span>${esc(tdEn(o.title))}</span></div>`).join('')}`:'';
  return `<p class="hsec">Your turn${n?' · '+n:''}</p><div class="card glass tnbox">${n?(cutN?R.slice(0,3):R).map(row).join(''):`<p class="meta" style="margin:0;padding:8px 4px">All done for today ♡</p>`}${dn}
    ${n>4||done.length?`<button type="button" class="tnr more" data-act="todoTog" aria-expanded="${open}"><span>${open?'Show less':n>4?'Show all '+n:'Done today · '+done.length}</span><i class="${open?'up':''}">${IC.chev}</i></button>`:''}</div>`}
/* baris gabungan: buka To Publish pada segmen yang betul, kemudian tatal ke kotak berkenaan */
A.todoGrp=el=>{ui.tpSeg=el.dataset.seg;ui.tpBank=el.dataset.x||'';const id=el.dataset.id;if(id==='tpfin'||id==='tpsv')ui.tpCardDay='';
  const f=n=>{const c=id&&document.getElementById(id);if(c){c.scrollIntoView({block:'start'});return}if(!id){window.scrollTo(0,0);return}if(n<20)setTimeout(()=>f(n+1),250)};
  if(location.hash.replace('#','')==='ready'){render(true);setTimeout(()=>f(0),150)}else{go('ready');setTimeout(()=>f(0),450)}};
A.todoTog=()=>{ui.todoOpen=!todoOpen();try{localStorage.setItem('ms:todoOpen',ui.todoOpen?'1':'0')}catch(e){}render(true)};
/* DO NOW: buka tab kad tu, cari kad pertama yang wujud, tatal ke tengah dan kelip (sama macam tpFlash) */
A.todoGo=el=>{const o=(ui.todoL||[])[+el.dataset.id];if(!o)return;if(o.k==='storyap'&&o.sid&&typeof A.stEdit==='function'){A.stEdit({dataset:{id:o.sid}});return}
  /* buka segmen yang betul dan kosongkan carian / penapis supaya kad tak tersorok */
  if(o.go==='links'){ui.prSeg='all';if(ui.q)ui.q.pr=''}
  if(o.go==='ideas'){ui.idV=false;ui.sgOpen=String((o.ids||[])[0]||'').replace(/^idr-/,'')}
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
  const f=(n)=>{const c=find();if(c){let d=c.parentElement;while(d){if(d.tagName==='DETAILS')d.open=true;d=d.parentElement}tpFlash(c);keep(0);return}if(n===12)render(true);if(n<32)setTimeout(()=>f(n+1),250);else toast('Card not found. Try scrolling in this tab')};
  if(location.hash.replace('#','')===o.go){render(true);setTimeout(()=>f(0),150)}else{go(o.go);setTimeout(()=>f(0),450)}};

A.vsHome=()=>{ui.sgTab='proj';ui.sgCF='all';go('to-shoot')};
