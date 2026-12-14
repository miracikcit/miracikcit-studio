/* ---------- JOBS (sub tab dalam Projects sejak 14 Dis 2026; dulu tab `links`) ----------
   Paid, Sample dan Collab (tanpa bayaran: jobs.paid===false, RM 0, tiada invois). Masuk melalui sticker New (shootg.js).
   Satu kotak upload (Mac mini tentukan Paid atau Sample), dua jumlah RM di kanan atas,
   tab kecil Semua / Paid / Sample / Produk Sheet, satu bentuk kad dengan slider, tugasan boleh tick dan butang Edit.
   Kad pindah ke "Dah siap" bila semua tugasan ditick (atau sample published / bayaran diterima). */
const JSTEPS=['Brief','Shoot','Draf','Posting','Invois','Bayaran'];
const jobStep=j=>Math.max(0,JOB_STATUS.indexOf(j.status||'Baru'));
const taskList=o=>lines(o.j?o.j.deliverables:(o.it.sample||{}).tasks);
const taskDone=o=>(o.j?o.j.taskDone:(o.it.sample||{}).taskDone)||[];
const jobCo=o=>o.kind==='collab';
const allTicked=o=>{const t=taskList(o);const d=taskDone(o);return t.length>0&&t.every(x=>d.includes(x))};
const jobDone=j=>/bayaran/i.test(j.status||'')||(j.paid===false&&jobStep(j)>=3)||allTicked({kind:'paid',j});
function projItems(){const sv=sheetView();const gs=sv?sv.groups.filter(g=>g.tab==='PRODUCTS'):[];
  const smp=S.items.filter(it=>it.sample).map(it=>{const g=gs.find(x=>itMatch(it,x.name))||null;const eds=S.editor.filter(e=>pMatch(e.name,it.title));
    return {kind:'sample',it,id:it.id,name:it.title,date:it.sample.postBy||'9',done:sampleDone(it),step:prodDone([it],eds,g,sv),g}});
  const paid=S.jobs.map(j=>{const nx=jobNext(j);return {kind:j.paid===false?'collab':'paid',j,id:j.id,name:j.brand||j.no||'New job',date:nx?nx.date:'9',done:jobDone(j),step:jobStep(j)}});
  return smp.concat(paid)}
function projCount(){return projItems().filter(o=>!o.done).length}
function taskHtml(o){const t=taskList(o);if(!t.length)return '';const d=taskDone(o);const k=o.j?'j':'s';
  return `<div class="tasks">${t.map((x,i)=>`<button type="button" class="tk${d.includes(x)?' on':''}" data-act="tTick" data-id="${esc(o.id)}" data-x="${k}|${i}" aria-pressed="${d.includes(x)}"><i>${IC.check}</i><span>${esc(x)}</span></button>`).join('')}</div>`}
/* nilai status dalam data / Sheet kekal Melayu; paparan English */
const JSTEP_EN={'Draf':'Draft','Invois':'Invoice','Bayaran':'Paid'};
const JST_EN={'Baru':'New','Dalam proses':'In progress','Draf dihantar':'Draft sent','Siap post':'Posted','Invois dihantar':'Invoice sent','Bayaran diterima':'Paid'};
function projCard(o){
  if(o.kind==='sample'){const it=o.it,s=it.sample;const p=samplePlan(it);const wait=s.afterRecv&&!s.received;
    return `<div class="card glass pc" id="pc-${esc(o.id)}"><div class="rowh" style="align-items:flex-start;gap:10px"><div style="min-width:0">${o.g?`<span class="bigno" style="font-size:20px;margin-right:6px">${esc(o.g.no)}</span>`:''}<h3 style="display:inline">${esc(it.title)}</h3>
      <div class="meta"><span class="kchip smp">SAMPLE${s.price?' RM'+esc(s.price):''}</span> ${esc([smpPlat(s.plat),it.brand].filter(Boolean).join(' · '))}</div></div>${o.done?`<span class="pill" style="--pc:var(--ok)">${IC.check}Done</span>`:smpBadge(it)}</div>
     ${timeline(o.step,'','s|'+it.id)}${wait&&!o.done?`<p class="meta" style="margin:6px 0 0;color:var(--warn)">Deadline counts ${s.afterRecv} days from when the parcel arrives.</p>`:''}${taskHtml(o)}
     <div class="btns" style="margin-top:10px;gap:6px">${wait&&!o.done?`<button class="btn sm solid tab" data-act="smpRecv" data-id="${it.id}">${IC.check}Parcel arrived</button>`:''}${linkRow(it).replace(/^<div class="btns"[^>]*>|<\/div>$/g,'')}<span style="flex:1"></span><button class="btn sm" data-act="smpEdit" data-id="${it.id}">${IC.edit}Edit</button></div></div>`}
  const j=o.j;const nx=jobNext(j);const left=nx?daysTo(nx.date):null;const col=left===null?'var(--muted)':left>7?'var(--ok)':left>=3?'var(--warn)':'var(--bad)';const co=jobCo(o),unpaid=!co&&!/bayaran/i.test(j.status||''),last=co?3:5;
  return `<div class="card glass pc${j.review?' jrev':''}" id="pc-${esc(o.id)}"><div class="rowh" style="align-items:flex-start;gap:10px"><div style="min-width:0"><h3>${esc(o.name)}</h3>
    <div class="meta"><span class="kchip ${co?'col':'paid'}">${co?'COLLAB · NO PAY':'PAID RM'+esc(rm2(j.fee)||'0')}</span> ${esc([j.no,j.review?'check first':JST_EN[j.status||'Baru']||j.status].filter(Boolean).join(' · '))}</div></div>
    ${o.done?`<span class="pill" style="--pc:${unpaid?'var(--warn)':'var(--ok)'}">${unpaid?'Not paid yet':IC.check+(co?'Done':'Paid')}</span>`:nx?`<div class="smpb" style="--pc:${col}"><span class="pill smpp"><b>${Math.max(left,0)}</b>${left<0?'late':left===1?'day':'days'}</span><span class="smpd" style="cursor:default">${esc(nx.label==='Draf'?'Draft':nx.label)} ${dmy(nx.date)}</span></div>`:''}</div>
   ${timeline(Math.min(o.step,last),'','j|'+j.id,(co?JSTEPS.slice(0,4):JSTEPS).map(s=>JSTEP_EN[s]||s))}
   ${taskHtml(o)}<div class="btns" style="margin-top:10px;gap:6px">${!o.done&&o.step<last?`<button class="btn sm solid tab" data-act="jobNextStep" data-id="${j.id}">${IC.next}${esc(JST_EN[JOB_STATUS[o.step+1]]||JOB_STATUS[o.step+1])}</button>`:''}${co?'':`<button class="btn sm" data-act="jobPdf" data-id="${j.id}" data-x="invoice">Invoice</button>`}<span style="flex:1"></span><button class="btn sm" data-act="jobEdit" data-id="${j.id}">${IC.edit}Edit</button></div></div>`}
function jobsView(){const all=projItems(),seg=ui.prSeg||'all',yr=String(new Date().getFullYear());
  const yj=S.jobs.filter(j=>j.paid!==false&&jobYear(j)===yr),total=rmTotal(yj.map(j=>j.fee)),unpaid=rmTotal(yj.filter(j=>!/bayaran/i.test(j.status||'')).map(j=>j.fee));
  const smp=S.items.filter(it=>it.sample),smpVal=rmTotal(smp.map(it=>it.sample.price));
  const pick=all.filter(o=>seg==='all'||o.kind===seg).filter(o=>hit('pr',o.name));
  const live=pick.filter(o=>!o.done).sort((a,b)=>String(a.date).localeCompare(String(b.date))),done=pick.filter(o=>o.done);
  const cnt=k=>all.filter(o=>!o.done&&(k==='all'||o.kind===k)).length,chip=(k,l,n)=>`<button type="button" class="cip${seg===k?' on':''}" data-act="prSeg" data-x="${k}" aria-pressed="${seg===k}">${l}${n===''?'':' · '+n}</button>`;
  return sheetNote()+`<div class="card glass jbtot"><span><b>${rmBig(total)}</b>Paid ${yr}${unpaid?' · '+rmBig(unpaid)+' not paid yet':''}</span><span><b>${rmBig(smpVal)}</b>Value of ${smp.length} sample${smp.length===1?'':'s'}</span></div>
   <div class="sgcips">${chip('all','All',cnt('all'))}${chip('paid','Paid',cnt('paid'))}${chip('sample','Sample',cnt('sample'))}${chip('collab','Collab',cnt('collab'))}${chip('sheet','Products in Sheet','')}</div>`+
  (seg==='sheet'?prodSheetView():(all.length>6?searchBox('pr','Search jobs'):'')+
  `<div class="list">${live.map(projCard).join('')||`<div class="empty">No ${seg==='all'?'':seg+' '}jobs running. Press New, then Send screenshot.</div>`}</div>
  ${doneFold(done,o=>`<span class="kchip ${o.kind==='paid'?'paid':o.kind==='collab'?'col':'smp'}">${o.kind.toUpperCase()}</span>`,projCard)}`)}
const doneFold=(done,tag,card,more)=>done.length?`<details class="col card glass pubgrp" style="margin-top:16px"${ui.prDone?' open':''} data-prdone="1"><summary><div class="rowh" style="align-items:center"><div><p class="eyebrow" style="margin:0">Done</p><h3>${done.length} job${done.length>1?'s':''}</h3></div><span class="ic chev">${IC.chev}</span></div></summary>
    <div class="list" style="margin-top:12px">${done.map(o=>`<details class="col pubrow"><summary><div class="rowh" style="align-items:center">${tag(o)}<strong style="flex:1;min-width:0;margin-left:6px">${esc(o.name)}</strong><span class="ic chev">${IC.chev}</span></div></summary><div style="margin-top:10px">${card(o)}</div></details>`).join('')}${more||''}</div></details>`:'';
/* sub tab Creatives dibuang 14 Dis 2026 (Mira): creative tanpa footage = tab Ideas, ada footage = Videos. Langkah kad creative (pjCtx c / n) masih diguna kad lain. */
const CSTEPS=['Idea','Shoot','Edit','To Post','Published'];
function jobsAfter(){const d=document.querySelector('details[data-prdone]');if(d)d.addEventListener('toggle',()=>{ui.prDone=d.open});const g=document.querySelector('details[data-pubgrp]');if(g)g.addEventListener('toggle',()=>{ui.pubOpen=g.open})}
A.prSeg=el=>{ui.prSeg=el.dataset.x;render(true)};
A.jobNextStep=el=>{const j=get('jobs',el.dataset.id);const st=JOB_STATUS[Math.min(jobStep(j)+1,JOB_STATUS.length-1)];const o=save('jobs',Object.assign({},j,{status:st}));toast('Status: '+(JST_EN[st]||st));jobToSheet(o).catch(()=>{})};
/* Tick tugasan: semua ditick = kad pindah ke Dah siap (sample ditanda siap) */
A.tTick=el=>{const [k,i]=el.dataset.x.split('|');const id=el.dataset.id;
  if(k==='j'){const j=get('jobs',id);const t=lines(j.deliverables)[+i];const d=(j.taskDone||[]).slice();const at=d.indexOf(t);at>=0?d.splice(at,1):d.push(t);const o=save('jobs',Object.assign({},j,{taskDone:d}));
    if(allTicked({kind:'paid',j:o}))toast('All tasks done. Moved to Done');return}
  const it=get('items',id);const s=it.sample;const t=lines(s.tasks)[+i];const d=(s.taskDone||[]).slice();const at=d.indexOf(t);at>=0?d.splice(at,1):d.push(t);
  const all=lines(s.tasks).every(x=>d.includes(x));save('items',Object.assign({},it,{sample:Object.assign({},s,{taskDone:d,done:all?true:(s.doneByTask?false:s.done),doneByTask:all||undefined})}));
  if(all)toast('All tasks done. Moved to Done')};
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
    if(it&&it.stage==='toshoot'&&!sgParked(it)){pjJump('to-shoot',{pre:()=>sgOpenCard(it.id),sel:'#'+CSS.escape('tsc-'+it.id),name,it,miss:'No note yet. Press Nota in the project card'});return}
    toast('Tiada nota untuk projek ni');return}
  if(what==='shoot'){if(!it){toast(x.job?'This job has no video card yet':'Dah lepas Shoot');return}
    if(it.stage==='ideas'||sgParked(it)){pjJump('ideas',{pre:()=>{ui.idV=false;ui.sgOpen=it.id},sel:'[data-sg="'+CSS.escape(it.id)+'"]',name,it});return}
    if(it.stage==='toshoot'){pjJump('to-shoot',{pre:()=>sgOpenCard(it.id),sel:'#'+CSS.escape('tsc-'+it.id),name,it});return}
    if(it.stage==='shot'){pjJump('to-edit',{pre:()=>{ui.teSeg=''},name,it,miss:'Kad Dah shoot tak jumpa'});return}
    toast('Already shot. The card has left this step');return}
  if(what==='edit'){pjJump('to-edit',{pre:()=>{ui.teSeg='';edSegFor(it)},name,it,miss:'Tiada kad dalam tab Edit. Mungkin video dah final'});return}
  if(what==='post'){pjJump('ready',{sel:g?'#'+CSS.escape('rg-'+g.tab+'-'+g.start):null,name:g?g.name:name,it,miss:'Belum ada dalam To Publish'});return}
  if(what==='pub'){const key=nrm(g?g.name:name);if(!publishedEntries(sheetView()).some(e=>e.key===key)){toast('Belum ada dalam Published');return}
    pjJump('published',{pre:()=>{ui.pubTab=x.cre?'creative':'job';ui.pubF='';ui.q.pub='';ui.openPub=key},sel:'[data-pub="'+CSS.escape(key)+'"]',miss:'Kad Published tak jumpa'})}};
