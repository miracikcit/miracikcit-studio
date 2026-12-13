/* ---------- PROJECTS (Confirmed Projects + Jobs jadi satu) ----------
   Satu kotak upload (Mac mini tentukan Paid atau Sample), dua jumlah RM di kanan atas,
   tab kecil Semua / Paid / Sample / Produk Sheet, satu bentuk kad dengan slider, tugasan boleh tick dan butang Edit.
   Kad pindah ke "Dah siap" bila semua tugasan ditick (atau sample published / bayaran diterima). */
const JSTEPS=['Brief','Shoot','Draf','Posting','Invois','Bayaran'];
const jobStep=j=>Math.max(0,JOB_STATUS.indexOf(j.status||'Baru'));
const taskList=o=>lines(o.kind==='paid'?o.j.deliverables:(o.it.sample||{}).tasks);
const taskDone=o=>(o.kind==='paid'?o.j.taskDone:(o.it.sample||{}).taskDone)||[];
const allTicked=o=>{const t=taskList(o);const d=taskDone(o);return t.length>0&&t.every(x=>d.includes(x))};
const jobDone=j=>/bayaran/i.test(j.status||'')||allTicked({kind:'paid',j});
function projItems(){const sv=sheetView();const gs=sv?sv.groups.filter(g=>g.tab==='PRODUCTS'):[];
  const smp=S.items.filter(it=>it.sample).map(it=>{const g=gs.find(x=>itMatch(it,x.name))||null;const eds=S.editor.filter(e=>pMatch(e.name,it.title));
    return {kind:'sample',it,id:it.id,name:it.title,date:it.sample.postBy||'9',done:sampleDone(it),step:prodDone([it],eds,g,sv),g}});
  const paid=S.jobs.filter(j=>j.paid!==false).map(j=>{const nx=jobNext(j);return {kind:'paid',j,id:j.id,name:j.brand||j.no||'Job baru',date:nx?nx.date:'9',done:jobDone(j),step:jobStep(j)}});
  return smp.concat(paid)}
function projCount(){return projItems().filter(o=>!o.done).length}
function taskHtml(o){const t=taskList(o);if(!t.length)return '';const d=taskDone(o);const k=o.kind==='paid'?'j':'s';
  return `<div class="tasks">${t.map((x,i)=>`<button type="button" class="tk${d.includes(x)?' on':''}" data-act="tTick" data-id="${esc(o.id)}" data-x="${k}|${i}" aria-pressed="${d.includes(x)}"><i>${IC.check}</i><span>${esc(x)}</span></button>`).join('')}</div>`}
function projCard(o){
  if(o.kind==='sample'){const it=o.it,s=it.sample;const p=samplePlan(it);const wait=s.afterRecv&&!s.received;
    return `<div class="card glass pc" id="pc-${esc(o.id)}"><div class="rowh" style="align-items:flex-start;gap:10px"><div style="min-width:0">${o.g?`<span class="bigno" style="font-size:20px;margin-right:6px">${esc(o.g.no)}</span>`:''}<h3 style="display:inline">${esc(it.title)}</h3>
      <div class="meta"><span class="kchip smp">SAMPLE${s.price?' RM'+esc(s.price):''}</span> ${esc([smpPlat(s.plat),it.brand].filter(Boolean).join(' · '))}</div></div>${o.done?`<span class="pill" style="--pc:var(--ok)">${IC.check}Siap</span>`:smpBadge(it)}</div>
     ${timeline(o.step,'','s|'+it.id)}${wait&&!o.done?`<p class="meta" style="margin:6px 0 0;color:var(--warn)">Deadline kira ${s.afterRecv} hari dari terima barang.</p>`:''}${taskHtml(o)}
     <div class="btns" style="margin-top:10px;gap:6px">${wait&&!o.done?`<button class="btn sm solid tab" data-act="smpRecv" data-id="${it.id}">${IC.check}Dah terima</button>`:''}${linkRow(it).replace(/^<div class="btns"[^>]*>|<\/div>$/g,'')}<span style="flex:1"></span><button class="btn sm" data-act="smpEdit" data-id="${it.id}">${IC.edit}Edit</button></div></div>`}
  const j=o.j;const nx=jobNext(j);const left=nx?daysTo(nx.date):null;const col=left===null?'var(--muted)':left>7?'var(--ok)':left>=3?'var(--warn)':'var(--bad)';const unpaid=!/bayaran/i.test(j.status||'');
  return `<div class="card glass pc${j.review?' jrev':''}" id="pc-${esc(o.id)}"><div class="rowh" style="align-items:flex-start;gap:10px"><div style="min-width:0"><h3>${esc(o.name)}</h3>
    <div class="meta"><span class="kchip paid">PAID RM${esc(rm2(j.fee)||'0')}</span> ${esc([j.no,j.review?'semak dulu':j.status||'Baru'].filter(Boolean).join(' · '))}</div></div>
    ${o.done?`<span class="pill" style="--pc:${unpaid?'var(--warn)':'var(--ok)'}">${unpaid?'Belum dibayar':IC.check+'Dibayar'}</span>`:nx?`<div class="smpb" style="--pc:${col}"><span class="pill smpp"><b>${Math.max(left,0)}</b>${left<0?'lewat':'hari'}</span><span class="smpd" style="cursor:default">${esc(nx.label)} ${dmy(nx.date)}</span></div>`:''}</div>
   ${timeline(o.step,'','j|'+j.id,JSTEPS)}
   ${taskHtml(o)}<div class="btns" style="margin-top:10px;gap:6px">${!o.done&&o.step<5?`<button class="btn sm solid tab" data-act="jobNextStep" data-id="${j.id}">${IC.next}${esc(JOB_STATUS[o.step+1])}</button>`:''}<button class="btn sm" data-act="jobPdf" data-id="${j.id}" data-x="invoice">Invoice</button><span style="flex:1"></span><button class="btn sm" data-act="jobEdit" data-id="${j.id}">${IC.edit}Edit</button></div></div>`}
/* 30 Nov (Mira): Projects = dua bahagian utama Jobs / Creatives (ui.prMain, diingat dalam localStorage).
   Jobs: cip kecil Semua / Paid / Sample + Produk Sheet. Creatives: kad creative (item Shoot bukan job + kad NON PRODUCT Sheet). */
const prMain=()=>{if(!ui.prMain){try{ui.prMain=localStorage.getItem('ms:prMain')||'job'}catch(e){ui.prMain='job'}}return ui.prMain==='cre'?'cre':'job'};
const prMainSeg=(m,nj,nc)=>`<div class="seg prmain">${[['job','Jobs',nj],['cre','Creatives',nc]].map(([k,l,n])=>`<button type="button" class="${m===k?'on':''}" data-act="prMain" data-x="${k}" aria-pressed="${m===k}">${l} · ${n}</button>`).join('')}</div>`;
V.links=()=>{const m=prMain();const all=projItems(),cre=creItems();const nj=all.filter(o=>!o.done).length,nc=cre.filter(o=>!o.done).length;
  if(m==='cre')return creHead(cre)+sheetNote()+prMainSeg(m,nj,nc)+creView(cre);
  const seg=ui.prSeg||'all';const yr=String(new Date().getFullYear());
  const pj=S.jobs.filter(j=>j.paid!==false);const yj=pj.filter(j=>jobYear(j)===yr);const total=rmTotal(yj.map(j=>j.fee)),unpaid=rmTotal(yj.filter(j=>!/bayaran/i.test(j.status||'')).map(j=>j.fee));
  const smp=S.items.filter(it=>it.sample);const smpVal=rmTotal(smp.map(it=>it.sample.price));
  const pick=all.filter(o=>seg==='all'||(seg==='paid'?o.kind==='paid':o.kind==='sample')).filter(o=>hit('pr',o.name));
  const live=pick.filter(o=>!o.done).sort((a,b)=>String(a.date).localeCompare(String(b.date))),done=pick.filter(o=>o.done);
  const cnt=k=>all.filter(o=>!o.done&&(k==='all'||o.kind===k)).length;
  const chip=(k,l,n,x)=>`<button type="button" class="pbf${x?' '+x:''}${seg===k?' on':''}" data-act="prSeg" data-x="${k}" aria-pressed="${seg===k}">${l}${n!==''?' · '+n:''}</button>`;
  const others=S.jobs.filter(j=>j.paid===false);
  return `<div class="head"><div><p class="eyebrow">Paid job dan sample</p><h1>Projects</h1></div><div class="rmtot"><b>${rmBig(total)}</b><span>Paid ${yr}${unpaid?' · '+rmBig(unpaid)+' belum dibayar':''}</span><b style="font-size:clamp(18px,5vw,24px);margin-top:6px;color:${TAB.links.c}">${rmBig(smpVal)}</b><span>Nilai ${smp.length} sample</span></div></div>`+sheetNote()+
  prMainSeg(m,nj,nc)+`<div class="pbfs prsub">${chip('all','Semua',cnt('all'))}${chip('paid','Paid',cnt('paid'))}${chip('sample','Sample',cnt('sample'))}${chip('sheet','Produk Sheet','','sheet')}</div>`+
  (seg==='sheet'?prodSheetView():chatDrop()+searchBox('pr','Cari projek')+
  `<div class="list">${live.map(projCard).join('')||`<div class="empty">Tiada projek ongoing. Tambah dari screenshot di atas.</div>`}</div>
  ${seg!=='paid'&&others.length?`<p class="eyebrow" style="margin-top:20px">Job non paid lain · ${others.length}</p><div class="list">${others.map(j=>`<div class="card glass"><div class="rowh" style="align-items:center"><div style="flex:1;min-width:0"><h3>${esc(j.brand||j.no||'Job')}</h3><div class="meta">${esc(j.status||'Baru')}</div></div><button class="btn sm" data-act="jobEdit" data-id="${j.id}">${IC.edit}Edit</button></div></div>`).join('')}</div>`:''}
  ${doneFold(done,o=>`<span class="kchip ${o.kind==='paid'?'paid':'smp'}">${o.kind==='paid'?'PAID':'SAMPLE'}</span>`,projCard)}`)};
const doneFold=(done,tag,card,more)=>done.length?`<details class="col card glass pubgrp" style="margin-top:16px"${ui.prDone?' open':''} data-prdone="1"><summary><div class="rowh" style="align-items:center"><div><p class="eyebrow" style="margin:0">Dah siap</p><h3>${done.length} projek</h3></div><span class="ic chev">${IC.chev}</span></div></summary>
    <div class="list" style="margin-top:12px">${done.map(o=>`<details class="col pubrow"><summary><div class="rowh" style="align-items:center">${tag(o)}<strong style="flex:1;min-width:0;margin-left:6px">${esc(o.name)}</strong><span class="ic chev">${IC.chev}</span></div></summary><div style="margin-top:10px">${card(o)}</div></details>`).join('')}${more||''}</div></details>`:'';
/* ---------- Creatives ---------- */
const CSTEPS=['Idea','Shoot','Edit','To Post','Published'];
function creStep(its,eds,g){const st=its.map(i=>i.stage);const rows=g?g.rows:[];
  /* stage kad Shoot menang: kad masih dalam Shoot = langkah Shoot walaupun nama serupa folder / Sheet lain */
  if(st.length&&st.every(s=>s==='ideas'||s==='toshoot'))return 0;
  let d=st.length?1:0;if(!st.length&&eds.length)d=1;
  if(rows.length||st.includes('ready')||(st.includes('toedit')&&eds.some(e=>e.final||/siap/i.test(e.status||''))))d=2;
  if(rows.some(r=>isSettled(r)||r.posted.some(Boolean)))d=3;
  if(rows.length&&rows.every(isSettled))d=4;
  return d}
function creItems(){const sv=sheetView();const ng=sv?sv.groups.filter(g=>g.tab==='NON'):[];const used=new Set();
  const its=S.items.filter(it=>!isJob(it)&&['toshoot','shot','toedit','ready'].includes(it.stage)).map(it=>{const g=ng.find(x=>!used.has(x)&&itMatch(it,x.name))||null;if(g)used.add(g);
    return {kind:'cre',it,g,id:it.id,name:it.title||'Tanpa tajuk',date:it.shootDate||'9',step:creStep([it],S.editor.filter(e=>pMatch(e.name,it.title)),g)}});
  const gs=ng.filter(g=>!used.has(g)).map(g=>({kind:'non',g,id:String(g.start),name:g.name,date:'9',step:creStep([],[],g)}));
  return its.concat(gs).map(o=>Object.assign(o,{done:o.step>=4}))}
const creKey=o=>o.it?'c|'+o.it.id:'n|'+o.g.start;
function creCardP(o){const it=o.it,g=o.g;const left=it&&it.shootDate?daysTo(it.shootDate):null;const col=left===null?'var(--muted)':left>7?'var(--ok)':left>=0?'var(--warn)':'var(--bad)';
  const n=g?g.rows.length:0,np=g?g.rows.filter(isSettled).length:0;
  const meta=[it&&it.account,it&&it.media==='gambar'?'gambar':'',n?n+' video'+(np?' · '+np+' dah post':''):''].filter(Boolean).join(' · ');
  const badge=o.done?`<span class="pill" style="--pc:var(--ok)">${IC.check}Siap</span>`:o.step===0&&it?`<button class="pill crd" style="--pc:${col}" data-act="tsDate" data-id="${it.id}">${it.shootDate?'Shoot '+dmy(it.shootDate):'Set tarikh'}</button>`:'';
  return `<div class="card glass pc"><div class="rowh" style="align-items:flex-start;gap:10px"><div style="min-width:0">${g&&g.no?`<span class="bigno" style="font-size:20px;margin-right:6px">${esc(g.no)}</span>`:''}<h3 style="display:inline">${esc(o.name)}</h3>
    <div class="meta"><span class="kchip cre">CREATIVE</span> ${esc(meta)}</div></div>${badge}</div>${timeline(o.step,'',creKey(o),CSTEPS)}</div>`}
function creHead(cre){const live=cre.filter(o=>!o.done);return `<div class="head"><div><p class="eyebrow">Video creative dan tips</p><h1>Projects</h1></div><div class="rmtot"><b style="color:#9A4F5D">${live.length}</b><span>Dalam proses</span><b style="font-size:clamp(18px,5vw,24px);margin-top:6px;color:#9A4F5D">${live.filter(o=>o.step>=2).length}</b><span>Nak post</span></div></div>`}
function creView(cre){const list=cre.filter(o=>hit('cr',o.name));const live=list.filter(o=>!o.done).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  const done=list.filter(o=>o.done).sort((a,b)=>(+(b.g&&b.g.no)||0)-(+(a.g&&a.g.no)||0));const MAX=30;
  const ideas=S.items.filter(it=>it.stage==='ideas'&&!isJob(it)).length;
  const sec=(t,a)=>a.length?`<p class="eyebrow" style="margin-top:16px">${t} · ${a.length}</p><div class="list">${a.map(creCardP).join('')}</div>`:'';
  return `<div class="btns prcre"><button class="btn sm solid tab" data-act="tsNew">${IC.plus}Creative</button><button class="btn sm" data-act="prIdeas">${ideas} idea${IC.next}</button></div>`+searchBox('cr','Cari video creative')+
  (live.length?sec('Nak post',live.filter(o=>o.step>=2))+sec('Dalam edit',live.filter(o=>o.step===1))+sec('Nak shoot',live.filter(o=>o.step===0)):`<div class="empty">Tiada video creative dalam proses.</div>`)+
  doneFold(done.slice(0,MAX),o=>o.g&&o.g.no?`<span class="bigno" style="font-size:16px;min-width:28px">${esc(o.g.no)}</span>`:`<span class="kchip cre">CREATIVE</span>`,creCardP,done.length>MAX?`<button class="btn sm" data-act="prPubCre" style="align-self:flex-start">${done.length-MAX} lagi dalam Published${IC.next}</button>`:'')}
A.prMain=el=>{ui.prMain=el.dataset.x;try{localStorage.setItem('ms:prMain',ui.prMain)}catch(e){}render(true)};
A.prIdeas=()=>{ui.idV=false;go('ideas')};
A.prPubCre=()=>{ui.pubTab='creative';go('published')};
AFTER.links=()=>{const d=document.querySelector('details[data-prdone]');if(d)d.addEventListener('toggle',()=>{ui.prDone=d.open});const g=document.querySelector('details[data-pubgrp]:not([data-prdone])');if(g)g.addEventListener('toggle',()=>{ui.pubOpen=g.open})};
A.prSeg=el=>{ui.prSeg=el.dataset.x;render(true)};
A.jobNextStep=el=>{const j=get('jobs',el.dataset.id);const st=JOB_STATUS[Math.min(jobStep(j)+1,JOB_STATUS.length-1)];const o=save('jobs',Object.assign({},j,{status:st}));toast('Status: '+st);jobToSheet(o).catch(()=>{})};
/* Tick tugasan: semua ditick = kad pindah ke Dah siap (sample ditanda siap) */
A.tTick=el=>{const [k,i]=el.dataset.x.split('|');const id=el.dataset.id;
  if(k==='j'){const j=get('jobs',id);const t=lines(j.deliverables)[+i];const d=(j.taskDone||[]).slice();const at=d.indexOf(t);at>=0?d.splice(at,1):d.push(t);const o=save('jobs',Object.assign({},j,{taskDone:d}));
    if(allTicked({kind:'paid',j:o}))toast('Semua tugasan siap. Dipindah ke Dah siap');return}
  const it=get('items',id);const s=it.sample;const t=lines(s.tasks)[+i];const d=(s.taskDone||[]).slice();const at=d.indexOf(t);at>=0?d.splice(at,1):d.push(t);
  const all=lines(s.tasks).every(x=>d.includes(x));save('items',Object.assign({},it,{sample:Object.assign({},s,{taskDone:d,done:all?true:(s.doneByTask?false:s.done),doneByTask:all||undefined})}));
  if(all)toast('Semua tugasan siap. Sample dipindah ke Dah siap')};
const chatDrop=()=>`<button type="button" class="jdrop" data-act="jobAdd">${IC.up}<span><b>Tambah dari screenshot chat / WhatsApp</b><span class="meta" style="display:block">Mac mini baca sendiri. Job berbayar masuk Paid; sample, kupon atau barter masuk Sample dan Shoot</span></span></button>`;
/* ---------- Bulatan timeline -> kad kerja (30 Nov, Mira) ----------
   Kunci: s|item (sample / produk belum dalam Sheet), g|baris mula PRODUCTS, c|item creative, n|baris mula NON PRODUCT, j|job paid.
   Langkah siap / sekarang = pergi ke tab berkenaan, skrol ke kad dan kelip. Langkah akan datang = toast sahaja. */
function pjCtx(key){const i=String(key).indexOf('|'),k=key.slice(0,i),id=key.slice(i+1);const sv=sheetView();const G=t=>sv?sv.groups.filter(g=>g.tab===t):[];
  if(k==='j'){const j=get('jobs',id);if(!j)return null;const it=j.brand?S.items.find(x=>x.stage&&x.stage!=='ideas'&&x.brand&&pMatch(x.brand,j.brand))||null:null;return {k,j,it,g:null,name:j.brand||j.no||'',job:1}}
  if(k==='s'||k==='c'){const it=get('items',id);if(!it)return null;return {k,it,g:G(k==='s'?'PRODUCTS':'NON').find(x=>itMatch(it,x.name))||null,name:it.title||'',cre:k==='c'}}
  if(k==='g'||k==='n'){const g=G(k==='g'?'PRODUCTS':'NON').find(x=>String(x.start)===id);if(!g)return null;return {k,g,it:S.items.find(x=>x.stage&&x.stage!=='ideas'&&itMatch(x,g.name))||null,name:g.name,cre:k==='n'}}
  return null}
function pjFind(sel,name,it){const c=sel&&document.querySelector('#main '+sel);if(c)return c;if(!name&&!it)return null;
  const txt=x=>{const h=x.querySelector('h3,.crt b,strong,.tym b');return h?h.textContent:''};
  return [...document.querySelectorAll('#main .card,#main .crow,#main .ter')].find(x=>{const t=txt(x);return t&&((name&&pMatch(t,name))||(it&&itMatch(it,t)))})||null}
function pjJump(tab,o){o.pre&&o.pre();if(location.hash.slice(1)===tab)render(true);else go(tab);let n=0;
  const t=setInterval(()=>{n++;const c=ui.view===tab?pjFind(o.sel,o.name,o.it):null;if(c||n>16){clearInterval(t);if(c)tpFlash(c);else toast(o.miss||'Kad tak jumpa dalam tab tu')}},120)}
const PJ_DO={p:['nota','shoot','edit','edit','post','pub'],c:['shoot','shoot','edit','post','pub'],j:['form','shoot','edit','post','form','form']};
A.pjGo=el=>{const x=pjCtx(el.dataset.id);if(!x){toast('Projek tak jumpa');return}const i=+el.dataset.x,d=+el.dataset.n;
  const steps=x.job?JSTEPS:x.cre?CSTEPS:PSTEPS;const what=PJ_DO[x.job?'j':x.cre?'c':'p'][i];
  if(i>d+1&&what!=='form'){toast('Belum sampai '+steps[i]);return}
  const it=x.it,g=x.g,name=x.name;
  if(what==='form'){A.jobEdit({dataset:{id:x.j.id}});return}
  if(what==='nota'){if(it&&(it.nota||it.productId)){A.nota({dataset:{id:it.id}});return}
    if(it&&it.stage==='toshoot'){pjJump('to-shoot',{pre:()=>sgOpenCard(it.id),sel:'#'+CSS.escape('tsc-'+it.id),name,it,miss:'Nota belum ada. Tekan Nota dalam kad Shoot'});return}
    toast('Tiada nota untuk projek ni');return}
  if(what==='shoot'){if(!it){toast(x.job?'Job ni belum ada kad Shoot':'Dah lepas Shoot');return}
    if(it.stage==='ideas'){pjJump('ideas',{pre:()=>{ui.idV=false;ui.sgOpen=it.id},sel:'[data-sg="'+CSS.escape(it.id)+'"]',name,it});return}
    if(it.stage==='toshoot'){pjJump('to-shoot',{pre:()=>sgOpenCard(it.id),sel:'#'+CSS.escape('tsc-'+it.id),name,it});return}
    if(it.stage==='shot'){pjJump('to-edit',{pre:()=>{ui.teSeg=''},name,it,miss:'Kad Dah shoot tak jumpa'});return}
    toast('Dah lepas Shoot. Kad tiada lagi dalam tab Shoot');return}
  if(what==='edit'){pjJump('to-edit',{pre:()=>{ui.teSeg='';edSegFor(it)},name,it,miss:'Tiada kad dalam tab Edit. Mungkin video dah final'});return}
  if(what==='post'){pjJump('ready',{sel:g?'#'+CSS.escape('rg-'+g.tab+'-'+g.start):null,name:g?g.name:name,it,miss:'Belum ada dalam To Publish'});return}
  if(what==='pub'){const key=nrm(g?g.name:name);if(!publishedEntries(sheetView()).some(e=>e.key===key)){toast('Belum ada dalam Published');return}
    pjJump('published',{pre:()=>{ui.pubTab=x.cre?'creative':'job';ui.pubF='';ui.q.pub='';ui.openPub=key},sel:'[data-pub="'+CSS.escape(key)+'"]',miss:'Kad Published tak jumpa'})}};
