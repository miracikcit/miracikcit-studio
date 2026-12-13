/* ---------- KAD KALENDAR POSTING DI HOME (14 Dis 2026, Mira: lakaran 6XGfgjL7dFbQc9WhvFT6oa, K1 "dua-dua") ----------
   Sebulan, satu akaun satu masa (cip miracikcit / miracikcitjuga), dua paparan (suis IG grid | Month, diingat dalam phone):
   - IG grid = macam profil IG nanti: 3 lajur, terbaru di atas, peraturan sama dengan tpGrid (tpseg.js): hard sell slot @miracikcit masuk grid
     @miracikcitjuga (schedX). Slot kosong = putus-putus merah, dah post = pudar. Tertutup = 9 slot akan datang + 3 yang dah post.
   - Month = SEMUA posting akaun tu (termasuk yang TikTok sahaja), 4 petak warna sehari. Tekan hari = senarai hari tu.
   Tekan petak = kad posting (Post), atau Published kalau dah Settled. Baca sahaja; tukar giliran kekal dalam Post › akaun. 0 token. */
const HC_K={h:'Hard sell',c:'Creative',p:'POV',ai:'Video AI',ph:'Photo'};
const hcLs=(k,d)=>{try{return localStorage.getItem('ms:'+k)||d}catch(e){return d}},hcSet=(k,v)=>{try{localStorage.setItem('ms:'+k,v)}catch(e){}};
const hcA=()=>ui.hcA||(ui.hcA=hcLs('hcA','m')==='j'?'j':'m'),hcV=()=>ui.hcV||(ui.hcV=hcLs('hcV','g')==='m'?'m':'g');
const hcDay=d=>+d.slice(8)+' '+TP_MON[+d.slice(5,7)-1];
/* semua posting + slot kosong akaun `a` dalam bulan `pre` (YYYY-MM-). ig = masuk grid IG akaun ni */
function hcData(a,pre){const acc=tpATn(a),now=nowMY(),td=ymd(now),nt=pad(now.getHours())+':'+pad(now.getMinutes()),L=[],used=new Set();
  const add=o=>{o.past=o.d<td||(o.d===td&&(o.t||'')<=nt);L.push(o)};
  const groups=parseSheet();if(!groups)return null;const plan=schedPlan(groups),X=schedX(groups,plan),sv=sheetView();
  groups.forEach(g=>g.rows.forEach(r=>{const v=plan.get(schKey(r));if(!v||v.status==='Excluded')return;const need=schedXNeed(r,v);let d='',t='',ig=true;
    if(v.acc===acc&&v.date){d=v.date;t=v.time||'';ig=!need}else if(a==='j'&&need){const x=X.get(schKey(r));if(x&&x.date){d=x.date;t=x.time||''}}
    if(!d)return;used.add(d+'|'+t);if(!d.startsWith(pre))return;
    const f=rowFile(r,sv),o={d,t,k:tpKind(r,f)[0],nm:r.group.name+(r.vid?' · '+r.vid:''),id:'rv-'+r.tab+'-'+r.row,f,ig,set:isSettled(r)};add(o);
    o.po=v.status==='Posted'||tpPostedAll(r)||(o.past&&tpDone(r))}));
  (typeof ppPlanC==='function'?ppPlanC():[]).forEach(p=>{if(!p.date||p.acc!==acc)return;used.add(p.date+'|'+(p.time||''));if(!p.date.startsWith(pre))return;
    const o={d:p.date,t:p.time||'',k:'ph',nm:p.p.title||'Photo post',id:'pp-'+p.p.id+'-'+p.i,th:p.p.th,ig:(p.u.rows||[]).some(x=>x.p==='ig')};add(o);o.po=o.past&&ppDone(p.u)});
  const days=new Date(+pre.slice(0,4),+pre.slice(5,7),0).getDate();
  for(let i=1;i<=days;i++){const d=pre+pad(i);if(d<td)continue;schedSlots(d).forEach(s=>{if(s.a!==acc||used.has(d+'|'+s.t)||(d===td&&s.t<=nt)||tpSlotOff(s.k))return;L.push({d,t:s.t,em:1,ig:a==='j'||s.k==='C'})})}
  return L}
function hcTile(o){const w=esc(hcDay(o.d));
  if(o.em)return `<button type="button" class="hct em" data-act="tpGoDay" data-id="${o.d}" aria-label="Empty slot, ${w} ${timeLbl(o.t)}"><span class="hcd">${w}</span><b>Empty</b><span class="hcs">${timeLbl(o.t)}</span></button>`;
  const cv=o.f&&cvDoc(o.f.name),src=o.th||(cv&&cvSlide(cv)?'https://lh3.googleusercontent.com/d/'+cvRaw(cvSlide(cv))+'=w240':o.f&&o.f.drive?'https://drive.google.com/thumbnail?id='+encodeURIComponent(o.f.drive)+'&sz=w240':'');
  return `<button type="button" class="hct k-${o.k}${o.po?' po':''}" data-act="hcGo" data-id="${esc(o.id)}" data-x="${o.set?1:''}" aria-label="${esc(o.nm)}, ${w} ${timeLbl(o.t)}${o.po?', posted':''}">${src?`<img src="${esc(src)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`:''}<span class="hcd">${w}</span><b>${esc(o.nm)}</b><span class="hcs">${o.po?'Posted':timeLbl(o.t)||'No time'}</span></button>`}
function hcGrid(L){const T=L.filter(o=>o.ig).sort((x,y)=>(y.d+y.t).localeCompare(x.d+x.t)),cut=!ui.hcAll&&T.length>12;let s=0;
  if(cut){const i=T.findIndex(o=>o.past);s=Math.max(0,Math.min(T.length-12,(i<0?T.length:i)-9));s-=s%3}
  return T.length?`<div class="hcgrid">${(cut?T.slice(s,s+12):T).map(hcTile).join('')}</div>${T.length>12?`<button type="button" class="ccmore hpmore" data-act="hcAll">${cut?'Show whole month · '+T.length:'Show less'} ${IC.chev}</button>`:''}`:'<p class="meta" style="margin:10px 0 0">Nothing on this IG this month yet.</p>'}
function hcMonth(L,a,c,pre){const acc=tpATn(a),td=ymd(nowMY()),days=new Date(c.y,c.m+1,0).getDate(),off=(new Date(c.y,c.m,1).getDay()+6)%7,by={};
  const ev=calEvents.filter(e=>e.date.startsWith(pre)&&!/Ref: (post|shoot|edit|vo|sb|smp|job)-/.test(e.note||'')&&(!e.account||e.account===acc)),sel=ui.calDay&&ui.calDay.startsWith(pre)?ui.calDay:'';
  L.slice().sort((x,y)=>(x.d+x.t).localeCompare(y.d+y.t)).forEach(o=>(by[o.d]=by[o.d]||[]).push(o));
  let h=['M','T','W','T','F','S','S'].map(d=>`<span class="dow">${d}</span>`).join('')+'<span></span>'.repeat(off);
  for(let i=1;i<=days;i++){const d=pre+pad(i),D=by[d]||[],n=D.filter(o=>!o.em).length,e=D.length-n;
    h+=`<button type="button" class="hcc${d===td?' today':''}${d===sel?' sel':''}${d<td?' past':''}" data-act="calDay" data-id="${d}" aria-expanded="${d===sel}" aria-label="${hcDay(d)}, ${n} post${n===1?'':'s'}${e?', '+e+' empty':''}"><b>${i}</b><i>${D.slice(0,6).map(o=>`<u class="${o.em?'em':'k-'+o.k}"></u>`).join('')}</i></button>`}
  const row=o=>o.em?hpRow(timeLbl(o.t),'Empty slot','Tap to open the schedule',hpPill('Empty','var(--bad)'),{'data-act':'tpGoDay','data-id':o.d})
    :hpRow(timeLbl(o.t)||'All day',o.nm,HC_K[o.k],o.po?hpPill('✓ Posted','#3F7D4E'):`<u class="hpdot k-${o.k}"></u>`,{'data-act':'hcGo','data-id':o.id,'data-x':o.set?'1':''});
  const D=sel?by[sel]||[]:[],E=sel?ev.filter(e=>e.date===sel):[];
  return `<div class="hccal">${h}</div>${sel?`<div class="hpday"><p class="eyebrow" style="margin:12px 0 5px">${TP_DOW[new Date(sel+'T00:00:00').getDay()]}, ${hcDay(sel)} · ${D.filter(o=>!o.em).length} posts</p>
    ${D.map(row).join('')}${E.map(e=>hpRow(e.time?timeLbl(e.time):'All day',e.title,'Google Calendar','',{'data-act':'evEdit','data-id':e.id})).join('')}${D.length||E.length?'':'<p class="meta" style="margin:4px 0 0">No posts this day.</p>'}
    <button type="button" class="ccmore hpmore" data-act="evAdd" data-id="${sel}">${IC.plus} Add to this day</button></div>`:''}`}
function calHTML(){const c=ui.cal||(ui.cal={y:nowMY().getFullYear(),m:nowMY().getMonth()}),pre=c.y+'-'+pad(c.m+1)+'-',a=hcA(),v=hcV();const L=hcData(a,pre);if(!L)return '';
  const V0=v==='g'?L.filter(o=>o.ig):L,po=V0.filter(o=>o.po).length,em=V0.filter(o=>o.em).length,ks=Object.keys(HC_K).filter(k=>V0.some(o=>o.k===k));
  return `<p class="hsec">Posting · ${TP_MONL[c.m]}</p><div class="card glass hpc hcard ${a}">
   <div class="hcchips">${['m','j'].map(k=>`<button type="button" class="tpf ${k}" data-act="hcAcc" data-id="${k}" aria-pressed="${a===k}"><img src="icons/acc-${k}.jpg" alt="" width="18" height="18">${tpATn(k)}</button>`).join('')}</div>
   <div class="hcmon"><button type="button" class="btn icon sm" data-act="calNav" data-x="-1" aria-label="Previous month">${IC.back}</button><b>${TP_MON[c.m]} ${c.y}</b><button type="button" class="btn icon sm" data-act="calNav" data-x="1" aria-label="Next month">${IC.next}</button>
    <span class="seg hcseg" role="group" aria-label="View">${[['g','IG grid'],['m','Month']].map(([k,l])=>`<button type="button" class="${v===k?'on':''}" data-act="hcView" data-id="${k}" aria-pressed="${v===k}">${l}</button>`).join('')}</span></div>
   <div class="hcsum"><span><b>${V0.length-po-em}</b> scheduled</span><span><b>${po}</b> posted</span>${em?`<span class="bad"><b>${em}</b> empty</span>`:''}</div>
   ${calState==='err'&&v==='m'?'<p class="meta" style="color:var(--bad);margin:0 0 6px">Google Calendar could not be read. Posts from the Sheet still show.</p>':''}
   ${v==='g'?hcGrid(L):hcMonth(L,a,c,pre)}
   <div class="hpcl">${ks.map(k=>`<span><u class="hpdot k-${k}"></u>${HC_K[k]}</span>`).join('')}${em?'<span><u class="hpdot em"></u>Empty</span>':''}</div></div>`}
const TP_MONL=['January','February','March','April','May','June','July','August','September','October','November','December'];
A.hcAcc=el=>{ui.hcA=el.dataset.id;ui.hcAll=0;hcSet('hcA',ui.hcA);render(true)};
A.hcView=el=>{ui.hcV=el.dataset.id;hcSet('hcV',ui.hcV);render(true)};
A.hcAll=()=>{ui.hcAll=!ui.hcAll;render(true)};
A.hcGo=el=>{if(el.dataset.x){go('published');return}A.tpGo(el)};
A.calDay=el=>{ui.calDay=ui.calDay===el.dataset.id?null:el.dataset.id;render(true);const d=document.querySelector('.hpday');if(d)d.scrollIntoView({block:'nearest',behavior:'smooth'})};
A.calNav=el=>{const c=ui.cal,d=new Date(c.y,c.m+(+el.dataset.x),1);ui.cal={y:d.getFullYear(),m:d.getMonth()};ui.hcAll=0;render(true)};
