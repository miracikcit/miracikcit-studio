/* ---------- PLAN › minggu bergambar (18 Dis 2026, Pusingan 1 "Studio di Mac + Footage"; mockup GEN4Ht9khdj8Z47MGBYyJy skrin 1) ----------
   Mac sahaja (>= 1024 px, CSS .pwk); phone kekal Overview 14 hari sedia ada. Satu baris setiap akaun, satu lajur setiap hari.
   Setiap video = cover (salinan Drive final) + masa + nama; slot kosong = garis putus. Tekan video = kad posting (A.tpSq).
   Data sama dengan tpPlan14 (schedPlan + schedSlots), 0 token. Tekan slot kosong = panel kanan "Ready to place here" (pwSide, 18 Dis sambungan):
   video akaun sama, jenis sama dengan lorong slot, belum mula post, slot sekarang lebih lewat atau tiada slot. Put here = schMany (status Tetap,
   laluan tulis sama dengan Change slot / grid IG), jadual lain disusun semula sendiri (autoSched). Undo = pulangkan tarikh + status lama.
   Seret cover = blok "seret cover" di bawah. */
const PW_KC={h:'#9A4F5D',c:'#4A7FB5',p:'#C2548A',ai:'#5E7F6E'};
function tpWeek(plan,G,sv){const td=ymd(nowMY()),off=Math.max(0,Math.min(7,+ui.pwOff||0)),d0=addDays(td,off);
  const days=Array.from({length:7},(_,i)=>addDays(d0,i));const by={};
  G.forEach(g=>g.rows.forEach(r=>{const v=plan.get(schKey(r));if(!v||!v.date||v.status==='Excluded'||v.date<d0||v.date>days[6])return;(by[v.date+'|'+v.acc]=by[v.date+'|'+v.acc]||[]).push({r,v,g})}));
  const accs=SCHED_ACCV().concat(['abgwah']);let empty=0;
  const sel=ui.pwSel||null;
  const tile=(o,s,a)=>{if(!o){if(tpSlotOff(s.k))return '';empty++;const on=sel&&sel.d===s.d&&sel.t===s.t&&sel.a===a;
      return `<button type="button" class="pwe${on?' on':''}" style="--ac:${ACC_CL[s.a]||'#999'}" data-act="pwSlot" data-d="${s.d}" data-t="${esc(s.t)}" data-a="${esc(a)}" data-k="${esc(s.k)}" aria-pressed="${!!on}" aria-label="Empty slot ${esc(timeLbl(s.t))}, show videos that can go here">＋ empty · ${esc(timeLbl(s.t))}</button>`}
    const r=o.r,f=sv?rowFile(r,sv):null,k=tpKind(r,f),pa=o.v.status==='Posted'||tpPostedAll(r),sc=!pa&&tpDone(r),nm=o.g.name+(r.vid?' · '+r.vid:'');
    const mv=!pa&&!postStarted(r)&&!isSettled(r)&&o.v.date>=td;   /* boleh diseret: belum tick mana-mana platform, belum Settled, bukan hari lepas */
    return `<button type="button" class="pwv${pa?' fin':''}${mv?' mv':''}" style="--kc:${PW_KC[k[0]]||'#999'}" data-act="tpSq" data-id="rv-${r.tab}-${r.row}"${mv?` draggable="true" data-mv="1" data-mk="${esc(schKey(r))}" data-nm="${esc(nm)}" data-d="${o.v.date}" data-t="${esc(o.v.time||'')}" data-a="${esc(a)}" data-lane="${s?esc(s.k):''}" data-kk="${k[0]}"`:''} aria-label="${esc(nm+', '+timeLbl(o.v.time)+(pa?', posted':sc?', scheduled':', not scheduled yet')+(mv?', drag to move':''))}">
      <span class="pwc">${f&&f.drive?bk4Img(f.drive).replace('<img ','<img draggable="false" '):''}</span><span class="pwn"><i>${esc(timeLbl(o.v.time))}</i><b>${esc(nm)}</b><small>${pa?'✓ posted':sc?'scheduled':'not scheduled'}</small></span></button>`};
  const cell=(d,a)=>{const ai=a==='abgwah',ja=ai?'miracikcitjuga':a,L=(by[d+'|'+ja]||[]).filter(q=>ai?isAiRow(q.r):!isAiRow(q.r));
    const S0=schedSlots(d).filter(s=>s.a===ja&&(ai?s.k==='A':s.k!=='A')).map(s=>Object.assign({d},s));
    const P=S0.map(s=>{const o=L.find(q=>q.v.time===s.t);if(o)L.splice(L.indexOf(o),1);return [o,s]}).concat(L.map(o=>[o,null]));
    P.sort((x,y)=>String((x[0]&&x[0].v.time)||(x[1]&&x[1].t)||'').localeCompare(String((y[0]&&y[0].v.time)||(y[1]&&y[1].t)||'')));
    const h=P.map(([o,s])=>tile(o,s,a)).join('');return `<div class="pwd${d===td?' td':''}">${h||'<span class="pwx"></span>'}</div>`};
  const rows=accs.map(a=>`<div class="pwa"><span class="tpac ${accK(a)}"><img src="icons/acc-${accK(a)}.jpg" alt="" width="30" height="30"></span><b>${esc(a===BONDA?'Bonda':a)}</b></div>${days.map(d=>cell(d,a)).join('')}`).join('');
  const hd=days.map(d=>{const x=new Date(d+'T00:00:00');return `<div class="pwh${d===td?' td':''}">${TP_DOW[x.getDay()]}<b>${x.getDate()}</b></div>`}).join('');
  const x0=new Date(d0+'T00:00:00'),x1=new Date(days[6]+'T00:00:00');
  const side=sel&&sel.d>=d0&&sel.d<=days[6]?pwSide(sel,G,plan,sv):'';
  return `<section class="pwk${side?' sel':''}"><div class="pwmain"><div class="pwtop"><h2>This week</h2><span class="pill${empty?' pwred':''}">${empty?empty+' empty slot'+(empty>1?'s':''):'Every slot filled'}</span><span style="flex:1"></span>
    ${pwUndoBtn()}<button type="button" class="btn sm" data-act="pwOff" data-x="-7"${off?'':' disabled'} aria-label="Previous week">‹</button><span class="pill">${x0.getDate()} ${TP_MON[x0.getMonth()]} – ${x1.getDate()} ${TP_MON[x1.getMonth()]}</span><button type="button" class="btn sm" data-act="pwOff" data-x="7"${off>=7?' disabled':''} aria-label="Next week">›</button></div>
   <div class="pwg"><div></div>${hd}${rows}</div>
   <div class="p14leg"><span><i class="pwk-d" style="--kc:${PW_KC.h}"></i>Hard sell</span><span><i class="pwk-d" style="--kc:${PW_KC.c}"></i>Creative</span><span><i class="pwk-d" style="--kc:${PW_KC.p}"></i>POV</span><span><i class="pwk-d" style="--kc:${PW_KC.ai}"></i>Video AI</span><span>Click a video = posting card · click an empty slot = videos that fit · drag a cover = move it (onto another video = swap)</span></div></div>${side}</section>`}
A.pwOff=el=>{ui.pwOff=Math.max(0,Math.min(7,(+ui.pwOff||0)+(+el.dataset.x||0)));ui.pwSel=null;render(true)};
/* lorong slot → jenis video yang boleh masuk: C creative, J hard sell (+ POV di @miracikcit), A Video AI */
function pwFits(r,f,s){const k=tpKind(r,f)[0];if(s.k==='A')return k==='ai';if(k==='ai')return false;
  if(s.k==='C')return k==='c'||k==='h';return k==='h'||(k==='p'&&s.a==='miracikcit')}   /* slot creative kosong boleh ambil jualan akaun sama (peraturan sched.js) */
function pwCands(sel,G,plan,sv){const ja=sel.a==='abgwah'?'miracikcitjuga':sel.a,s={k:sel.k,a:ja},L=[];
  G.forEach(g=>g.rows.forEach(r=>{const v=plan.get(schKey(r));if(!v||v.status==='Excluded'||v.acc!==ja)return;
    if(isSettled(r)||postStarted(r)||tpPostedAll(r))return;
    if(v.date&&(v.date+(v.time||''))<=(sel.d+sel.t))return;
    const f=sv?rowFile(r,sv):null;if(!pwFits(r,f,s))return;
    L.push({k:schKey(r),r,v,f,nm:g.name+(r.vid?' · '+r.vid:'')})}));
  const w=o=>s.k==='C'&&tpKind(o.r,o.f)[0]!=='c'?1:0;return L.sort((x,y)=>w(x)-w(y)||(x.v.date||'9999').localeCompare(y.v.date||'9999'))}
function pwSide(sel,G,plan,sv){const L=pwCands(sel,G,plan,sv),x=new Date(sel.d+'T00:00:00'),pk=L.find(o=>o.k===ui.pwPick)||null;
  const acc=sel.a===BONDA?'Bonda':sel.a;
  const tv=o=>`<button type="button" class="pwtv${pk&&pk.k===o.k?' on':''}" data-act="pwPick" data-k="${esc(o.k)}" aria-pressed="${!!(pk&&pk.k===o.k)}" aria-label="${esc(o.nm)}, now ${esc(o.v.date?bk4Day(o.v.date)+' '+timeLbl(o.v.time):'no slot')}">
    <span class="pwtc">${o.f&&o.f.drive?bk4Img(o.f.drive):''}</span><b>${esc(o.nm)}</b><small>${o.v.date?'now '+esc(bk4Day(o.v.date)+' · '+timeLbl(o.v.time)):'no slot yet'}</small></button>`;
  return `<aside class="pwside" aria-label="Ready to place here"><div class="pwsh"><span class="pwhand">${TP_DOW[x.getDay()]} ${x.getDate()} · ${esc(timeLbl(sel.t))} · ${esc(acc)}</span>
     <button type="button" class="btn sm" data-act="pwSlot" data-x="1" aria-label="Close">✕</button></div>
    <h3>Ready to place here</h3>
    ${schedBusy?ldr((schedProg&&schedProg.txt)||'Updating schedule',schedProg&&schedProg.pct):''}
    ${L.length?`<div class="pwtray">${L.slice(0,12).map(tv).join('')}</div>
      <button type="button" class="btn solid tab pwput" data-act="pwPut"${pk&&!schedBusy?'':' disabled'}>${pk?'Put '+esc(pk.nm)+' here':'Pick a video above'}</button>
      <p class="meta">Its old slot is filled again by the app. Videos already ticked on a platform are not shown.</p>`
     :`<p class="meta">No finished video waits for this slot. It fills by itself when the next ${sel.k==='C'?'creative':sel.k==='A'?'Video AI':'hard sell'} final is ready.</p>`}
    ${pwIg(sel,G,plan,sv,pk)}</aside>`}
/* grid IG akaun slot ni (mockup "IG grid after this week"): 9 post IG terbaru sampai hujung minggu dipapar, slot dipilih = petak putus
   (atau cover video yang dipilih). Hard sell slot @miracikcit pergi IG @miracikcitjuga (SCHED_XT), Bonda IG = @miracikcit: tiada petak slot. 0 token, baca sahaja. */
function pwIg(sel,G,plan,sv,pk){const ig=sel.a==='miracikcit'||sel.a===BONDA?'miracikcit':'miracikcitjuga',X=schedX(G,plan),T=[],td=ymd(nowMY()),end=addDays(td,(+ui.pwOff||0)+6);
  G.forEach(g=>g.rows.forEach(r=>{const v=plan.get(schKey(r));if(!v||v.status==='Excluded'||(pk&&schKey(r)===pk.k))return;let d=v.date,t=v.time||'',a=v.acc;
    if(schedXNeed(r,v)){const x=X.get(schKey(r));if(!x||!x.date)return;d=x.date;t=x.time||'';a='miracikcitjuga'}else if(v.acc===BONDA)a='miracikcit';
    if(a!==ig||!d||d>end||!rowRoute(r).some(p=>p.pl==='ig'&&!p.none))return;const f=sv?rowFile(r,sv):null;T.push({d,t,f,nm:g.name})}));
  const here=(sel.a==='miracikcit'&&sel.k==='C')||(sel.a!=='miracikcit'&&sel.a!==BONDA);
  if(here)T.push({d:sel.d,t:sel.t,here:1,f:pk&&pk.f,nm:pk?pk.nm:''});
  T.sort((x,y)=>(y.d+y.t).localeCompare(x.d+x.t));const L=T.slice(0,9);if(!L.length)return '';
  return `<h3 class="pwigh">IG grid · @${esc(ig)}</h3><div class="pwig">${L.map(x=>`<span class="${x.here?'hr':''}" title="${esc(x.nm+' · '+bk4Day(x.d))}">${x.f&&x.f.drive?bk4Img(x.f.drive):''}${x.here&&!x.f?'<b>＋ here</b>':''}</span>`).join('')}</div>
   ${here?'':`<p class="meta" style="font-size:11px">${sel.a===BONDA?'Bonda IG posts go to @miracikcit.':'Hard sell IG from this slot goes to @miracikcitjuga.'}</p>`}`}
A.pwSlot=el=>{if(el.dataset.x){ui.pwSel=null;ui.pwPick='';render(true);return}
  const s={d:el.dataset.d,t:el.dataset.t,a:el.dataset.a,k:el.dataset.k},o=ui.pwSel;
  ui.pwSel=o&&o.d===s.d&&o.t===s.t&&o.a===s.a?null:s;ui.pwPick='';render(true)};
A.pwPick=el=>{ui.pwPick=ui.pwPick===el.dataset.k?'':el.dataset.k;render(true)};
A.pwPut=async()=>{const sel=ui.pwSel;if(!sel||!ui.pwPick)return;const sv=sheetView(),G=sv.groups||parseSheet()||[],plan=schedPlan(G);
  const o=pwCands(sel,G,plan,sv).find(x=>x.k===ui.pwPick);if(!o){toast('This video cannot go here any more');ui.pwPick='';render(true);return}
  const old={date:o.v.date||'',time:o.v.time||'',status:o.v.status||''};
  const ok=await schMany([{k:o.k,date:sel.d,time:sel.t,status:'Tetap',old:{date:old.date,time:old.time}}],o.nm+' placed · '+timeLbl(sel.t));
  if(ok){ui.pwUndo={nm:o.nm,L:[{k:o.k,d:sel.d,t:sel.t,old}],at:Date.now()};ui.pwSel=null;ui.pwPick=''}render(true)};
/* Undo pindahan terakhir (Put here atau seret), 10 minit, di kepala grid */
function pwUndoBtn(){const u=ui.pwUndo;if(schedBusy)return `<span class="pill pwbusy">${esc((schedProg&&schedProg.txt)||'Updating schedule')}${schedProg&&schedProg.pct!=null?' · '+schedProg.pct+'%':''}</span>`;
  return u&&Date.now()-u.at<6e5?`<button type="button" class="btn sm pwun" data-act="pwUndo">↶ Undo ${esc(u.nm)}</button>`:''}
A.pwUndo=async()=>{const u=ui.pwUndo;if(!u)return;
  await schMany(u.L.map(o=>({k:o.k,date:o.old.date,time:o.old.time,status:o.old.status,old:{date:o.d,time:o.t}})),'Back to the old slot');
  ui.pwUndo=null;render(true)};
/* ---------- seret cover (18 Dis 2026, Mira "Sambung seret cover"; mockup skrin 1 "drag a cover in") ----------
   Mac sahaja (grid .pwk disorok di phone), tetikus / trackpad, HTML5 drag. Hanya cover .mv (belum tick platform, belum Settled, bukan hari lepas).
   Lepas atas slot kosong akaun sama + lorong sesuai = pindah. Lepas atas cover lain yang boleh dialih = TUKAR tempat (dua-dua lorong mesti sesuai).
   Tulis = schMany (status Tetap, sama dengan Put here), jadual lain disusun semula sendiri. Tiada tukar akaun. */
const pwJa=a=>a==='abgwah'?'miracikcitjuga':a;
function pwFitK(kk,lane,acc){if(!lane)return false;if(lane==='A')return kk==='ai';if(kk==='ai')return false;
  if(lane==='C')return kk==='c'||kk==='h';return kk==='h'||(kk==='p'&&acc==='miracikcit')}
function pwOkDrop(D,t){const x=t.dataset;if(!D||x.a!==D.a)return false;const acc=pwJa(D.a);
  if(t.classList.contains('pwe'))return pwFitK(D.kk,x.k,acc);
  if(x.mv!=='1'||x.mk===D.mk)return false;
  return !!D.lane&&pwFitK(D.kk,x.lane,acc)&&pwFitK(x.kk,D.lane,acc)}
async function pwDrop(D,x){if(schedBusy){toast('Schedule is updating');return}
  const plan=schedPlan(parseSheet()||[]),st=k=>((plan.get(k)||{}).status)||'';
  const L=[{k:D.mk,d:x.d,t:x.t,old:{date:D.d,time:D.t,status:st(D.mk)}}];
  if(x.mk)L.push({k:x.mk,d:D.d,t:D.t,old:{date:x.d,time:x.t,status:st(x.mk)}});
  const msg=x.mk?'Swapped: '+D.nm+' ⇄ '+x.nm:D.nm+' moved to '+bk4Day(x.d)+' · '+timeLbl(x.t);
  ui.pwSel=null;ui.pwPick='';
  if(await schMany(L.map(o=>({k:o.k,date:o.d,time:o.t,status:'Tetap',old:{date:o.old.date,time:o.old.time}})),msg))ui.pwUndo={nm:x.mk?'swap':D.nm,L,at:Date.now()};
  render(true)}
(function(){let D=null,over=null;
  const tg=e=>{const t=e.target.closest&&e.target.closest('.pwk .pwe,.pwk .pwv');return t&&pwOkDrop(D,t)?t:null};   /* semak terus, bukan kelas .can: lukis semula masa seret tak hilangkan lepasan */
  const clean=()=>{const was=!!D;D=null;window.plHold=false;if(was)setTimeout(()=>{if(typeof renderPending!=='undefined'&&renderPending)render()},0);if(over)over.classList.remove('over');over=null;document.querySelectorAll('.pwk.drag,.pwk .can,.pwk .dragging').forEach(el=>el.classList.remove('drag','can','dragging'))};
  document.addEventListener('dragstart',e=>{const el=e.target.closest&&e.target.closest('.pwk .pwv[draggable="true"]');if(!el)return;
    if(schedBusy){e.preventDefault();toast('Schedule is updating');return}
    D=Object.assign({},el.dataset);window.plHold=true;e.dataTransfer.effectAllowed='move';try{e.dataTransfer.setData('text/plain',D.nm||'')}catch(_){}
    const k=el.closest('.pwk');k.classList.add('drag');el.classList.add('dragging');
    k.querySelectorAll('.pwe,.pwv.mv').forEach(t=>{if(t!==el&&pwOkDrop(D,t))t.classList.add('can')})});
  document.addEventListener('dragover',e=>{if(!D)return;const t=tg(e);if(!t)return;e.preventDefault();e.dataTransfer.dropEffect='move';
    if(over!==t){if(over)over.classList.remove('over');over=t;t.classList.add('over')}});
  document.addEventListener('drop',e=>{if(!D)return;const t=tg(e);const d=D;
    if(!t){clean();return}e.preventDefault();const x=Object.assign({},t.dataset);clean();pwDrop(d,x)});
  document.addEventListener('dragend',clean);
})();
/* ---------- Tab Video versi lebar (18 Dis 2026, mockup skrin 3) ----------
   Mac sahaja (.temx disorok di phone): jalur 8 gambar klip projek (sprite footset, 0 token) + saiz folder di Mac (sync/footinv, tuil storan 3:
   tunjuk sahaja, tiada fail dipindah). Baris Video jadi 2 lajur di Mac (app.css). */
function teSize(key){const R=(S.sync.footinv||{}).rows||[];const x=R.find(o=>o.key===key);return x&&x.size?x.size:0}
function teMacX(r){if(r.kind!=='f')return '';const d=typeof fsOf==='function'?fsOf(r.key):null,sz=teSize(r.key);
  const sp=(d&&d.sprite)||{},F=(d&&d.files)||[],c=sp.cols||8,rw=sp.rows||1,mx=8;
  const P=F.length>mx?Array.from({length:mx},(_,k)=>Math.round(k*(F.length-1)/(mx-1))):F.map((_,i)=>i);
  const strip=sp.id&&F.length?P.map((i,k)=>`<i style="background-image:url(${ptImg(sp.id,c*120)});background-size:${c*100}% ${rw*100}%;background-position:${c>1?(i%c)/(c-1)*100:0}% ${rw>1?Math.floor(i/c)/(rw-1)*100:0}%">${k===mx-1&&F.length>mx?`<b>+${F.length-mx}</b>`:''}</i>`).join(''):'';
  return strip||sz?`<span class="temx">${strip?`<span class="tefs">${strip}</span>`:''}${sz?`<em class="tesz">${gb(sz)} on Mac</em>`:''}</span>`:''}
