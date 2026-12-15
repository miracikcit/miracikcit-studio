/* ---------- To Publish: Overview · Schedule · Approval · Bank · To Post (10 Dis 2026, Mira "Yes build" lakaran 2 https://claude.ai/artifact/NF1E1M8Z42mVE3xRHmDtYK) ----------
   Id segmen kekal (plan / today / bank / cards) supaya lompatan lama (Home, To Do) masih jalan; label English baru.
   Overview = grid 14 hari (tarikh = Schedule hari tu, petak = kad posting video tu) + bar scheduled / not scheduled / posted + papan posts by platform.
   Schedule = 7 hari di atas, senarai post hari yang ditekan (To schedule / Scheduled), "To schedule only". Stories / YouTube / Trial hanya hari ni.
   Approval = semua yang tunggu OK Mira, paling lama di atas. Bank = stok setiap aliran + suis ON / OFF (doc tpbank/on; Trial = Start / Stop posting, Stories = auto).
   To Post = kad posting + carian + cip akaun / jenis. 0 token.
   10 Dis (lakaran 4): 4 segmen Overview · Schedule · Bank · To Post; Approval masuk Bank (angka merah = giliran Mira). */
const TP_SEGS=[['plan','Overview'],['today','Schedule'],['bank','Bank'],['cards','To Post']];   /* 10 Dis lakaran 4: Approval digabung ke Bank */
const tpSegGet=()=>ui.tpSeg==='approval'?'bank':TP_SEGS.some(s=>s[0]===ui.tpSeg)?ui.tpSeg:'plan';
A.tpSeg=el=>{const k=el.dataset.id;ui.tpSeg=k;ui.tpBank='';if(k==='cards')ui.tpCardDay='';if(k==='today')ui.tpDay='';render(true);window.scrollTo(0,0)};
A.tpBankGo=el=>{ui.tpSeg='bank';ui.tpBank=el.dataset.id||'';render(true);window.scrollTo(0,0)};
/* akaun = gambar profil + nama (coklat = miracikcit, maroon = miracikcitjuga) */
/* 15 Dis: SATU tempat gambar profil akaun (butang kad, cip, pop up). Gambar Bonda = icons/acc-b.jpg bila Mira hantar (tukar ACC_PIC.bondamiracikcit) */
const ACC_PIC={miracikcit:'m',miracikcitjuga:'j',bondamiracikcit:'b',abgwah:'w'},ACC_CL={miracikcit:'#7E5C48',miracikcitjuga:'#6B1F2B',bondamiracikcit:'#B98A2E',abgwah:'#4E6B47'};
const accAv=a=>ACC_PIC[a]?`<img class="rpav" src="icons/acc-${ACC_PIC[a]}.jpg" alt="" width="20" height="20" style="--ac:${ACC_CL[a]||'#999'}">`:`<i class="tpacb rpav" aria-hidden="true" style="background:${ACC_CL[a]||'#8A6A52'}">${esc(String(a||'?').replace(/^bonda/,'B')[0].toUpperCase())}</i>`;
const accK=a=>ACC_PIC[a]||'m';/* 15 Dis: satu peta akaun → huruf gambar (m / j / b / w) */
const tpAcc=(a,big)=>{const k=a?accK(a):'m';return `<span class="tpac ${k}${big?' big':''}"><img src="icons/acc-${k}.jpg" alt="" width="18" height="18">${esc(a||'no account')}</span>`};
const tpIsPov=(r,f)=>isPovRow(r)||!!(f&&(S.pov||[]).some(d=>d.final&&d.final===f.name));
const tpKind=(r,f)=>isAiRow(r)?['ai','VIDEO AI']:r.tab==='NON'?(tpIsPov(r,f)?['p','POV']:['c','CREATIVE']):['h','HARD SELL'];
const tpTag=k=>`<i class="tptg ${k[0]}">${k[1]}</i>`;
const tpHook=r=>noEmoji(String(r.caption||'').split('\n')[0]).trim()||String((r.group||{}).name||'');
const tpPostedAll=r=>{const L=rowRoute(r).filter(p=>!p.none);return L.length>0&&L.every(p=>r.posted[p.i])};
function tpSegBar(n){return `<div class="tpseg five" role="tablist">${TP_SEGS.map(([k,l])=>`<button type="button" role="tab" aria-selected="${tpSegGet()===k}" data-act="tpSeg" data-id="${k}">${l}${n[k]?`<span class="tpsn${n[k+'Red']?' red':''}">${n[k]}</span>`:''}</button>`).join('')}</div>`}
/* buka segmen yang ada kad `id` (Do Now, lompat dari Home / jadual). Pulang true kalau segmen ditukar */
function tpSegFor(id){id=String(id||'');
  const seg=/^(tpboard|tp14)/.test(id)?'plan':/^(trbox|trg-|trv-|trbank|trwon|trlearn|stc-)/.test(id)?'bank':/^(tpd-|pp-|trt-|trtoday|yttoday|sttoday|st-)/.test(id)?'today':/^(ap-|bk-|bka-)/.test(id)?'bank':/^rg-/.test(id)?'cards':/^rv-/.test(id)?(tpTodayHas(id)?'today':'cards'):'';
  if(!seg)return false;const bank=seg==='bank'?(/^stc-/.test(id)?'st':'tr'):'';let ch=tpSegGet()!==seg||(ui.tpBank||'')!==bank;ui.tpSeg=seg;ui.tpBank=bank;
  if(seg==='cards'&&(ui.tpAT||ui.tpPF||ui.tpQ||ui.tpCardDay)){ui.tpAT='';ui.tpPF='';ui.tpFO=0;ui.tpQ='';ui.tpCardDay='';ch=true}   /* 11 Dis: lompat ke kad = buang tapisan To Post supaya kad tu ada */
  if(seg==='today'){ui.tpDay=/^tpd-/.test(id)?id.slice(4):'';(ui.tdO=ui.tdO||{})[id]=true}return ch}
/* 13 Dis 2026: pergi ke Post dan buka segmen + hari yang ada kotak `id`, kemudian tatal (kad Home Trial / YouTube) */
function tpGoSeg(id){tpSegFor(id);const f=n=>{const c=document.getElementById(id);if(c){c.scrollIntoView({behavior:'smooth',block:'start'});return}if(n<20)setTimeout(()=>f(n+1),250)};
  if(location.hash.replace('#','')==='ready')render(true);else go('ready');setTimeout(()=>f(0),300)}
function tpTodayHas(id){try{const G=parseSheet()||[],plan=schedPlan(G),td=ymd(nowMY());return G.some(g=>g.rows.some(r=>'rv-'+r.tab+'-'+r.row===id&&(plan.get(schKey(r))||{}).date===td))}catch(e){return false}}

/* ---------- Suis aliran (Bank). OFF = Claude berhenti buat video baru aliran tu + slot kosongnya tak merah; video siap kekal boleh dipost (Mira 10 Dis).
   Trial guna Start / Stop posting sedia ada, Stories guna auto Stories sedia ada (jangan buat dua). Lain: doc tpbank/on {pv,yt,ai,hs,cr: false = OFF},
   dibaca juga oleh Mac mini (pov.py, flowbot.py, musenight.py, ytmeta.py). */
const TP_STR={pv:['POV','#B8862A'],yt:['YouTube','#B53A32'],st:['Stories','#CF7636'],ai:['Video AI','#4E8C94'],hs:['Hard sell','#9A4F5D'],cr:['Creative','#5E8A66'],tr:['Trial','#5B45C4']};
const tpStrTag=k=>`<i class="bktg" style="--c:${TP_STR[k][1]}">${TP_STR[k][0]}</i>`;
const tpOnDoc=()=>(S.tpbank||[]).find(x=>x.id==='on')||{id:'on'};
function tpStreamOn(k){if(k==='tr')return typeof trOff==='function'?!trOff():true;if(k==='st')return typeof stAuto==='function'?stAuto():true;return tpOnDoc()[k]!==false}
const tpSlotOff=k=>!tpStreamOn(k==='C'?'cr':k==='A'?'ai':'hs');
A.tpStreamSw=el=>{const k=el.dataset.id;if(k==='tr'){A.trPostSw();return}if(k==='st'){A.stAutoT();return}
  const on=!tpStreamOn(k),go=()=>{save('tpbank',Object.assign({},tpOnDoc(),{id:'on',[k]:on}));toast(TP_STR[k][0]+(on?' is ON again':' is OFF: no new videos, finished ones can still be posted'))};
  if(on)go();else confirmBox('Switch '+TP_STR[k][0]+' OFF? Claude stops making new videos for it and its empty slots stop showing red. Videos already finished stay and can still be posted.',go,'Switch OFF')};

/* ---------- SCHEDULE: senarai post satu hari ---------- */
function tpDayData(G,plan,d){const slots=schedSlots(d),sv=sheetView();const out={};
  SCHED_ACCV().forEach(a=>{out[a]={rows:[],done:0,total:0}});
  G.forEach(g=>g.rows.forEach(r=>{const v=plan.get(schKey(r));if(!v||v.date!==d||v.status==='Excluded'||v.free||!out[v.acc])return;const fin=v.status==='Posted'||tpDone(r);
    out[v.acc].rows.push({r,v,g,fin,pa:v.status==='Posted'||tpPostedAll(r),f:sv?rowFile(r,sv):null})}));
  SCHED_ACCV().forEach(a=>{const o=out[a];const used=new Set(o.rows.map(x=>x.v.time));
    slots.filter(s=>s.a===a&&!used.has(s.t)).forEach(s=>o.rows.push({empty:1,v:{time:s.t},k:s.k}));
    o.rows.sort((x,y)=>String(x.v.time||'').localeCompare(String(y.v.time||'')));o.total=o.rows.filter(x=>!x.empty||!tpSlotOff(x.k)).length;o.done=o.rows.filter(x=>x.fin).length});
  return out}
const tpTodayData=(G,plan)=>tpDayData(G,plan,ymd(nowMY()));
const tpTm=t=>{const m=String(timeLbl(t)).match(/^(.*?)(am|pm)$/)||[0,timeLbl(t)||'–',''];return `<span class="tyt">${m[1]}<small>${m[2].toUpperCase()}</small></span>`};
const tpSchSel=()=>{const t=ymd(nowMY());return ui.tpDay&&ui.tpDay>=t&&ui.tpDay<=addDays(t,75)?ui.tpDay:t}   /* 13 Dis: Photo posts boleh dijadual sampai 70 hari; dulu kad lebih 13 hari balik ke hari ini */;
A.tpTodo=el=>{ui.tpTodo=el.dataset.id==='1';render(true)};
function tpSchedule(sv,plan,G,vid){const td=ymd(nowMY()),d=tpSchSel(),off=dayDiff(td,d)>=7?7:0,D=tpDayData(G,plan,d),todo=!!ui.tpTodo;ui.tdO=ui.tdO||{};
  const left=SCHED_ACCV().reduce((n,a)=>n+D[a].rows.filter(o=>!o.empty&&!o.fin).length,0);
  const row=o=>{if(o.empty){if(todo)return '';const of=tpSlotOff(o.k);return `<div class="tyr emp${of?' off':''}">${tpTm(o.v.time)}<span class="tym"><b>${of?'Free slot':'Empty slot'}</b><span>${of?(o.k==='C'?'Creative':'Hard sell')+' is OFF in Bank':'needs '+(o.k==='C'?'a creative':'a hard sell')+' video'}</span></span></div>`}
    if(todo&&o.fin)return '';const r=o.r,id='rv-'+r.tab+'-'+r.row,k=tpKind(r,o.f);
    const sm=`${tpTm(o.v.time)}<span class="tym"><b>${esc(o.g.name)}${r.vid?' · VID '+esc(r.vid):''}</b><span>${tpTag(k)}${esc(tpHook(r))}</span></span><span class="tyst ${o.fin?'ok':'todo'}">${o.pa?'✓ Posted':o.fin?'✓ Scheduled':'To schedule'}</span>`;
    const open=!!ui.tdO[id];
    return `<details class="tyr k-${k[0]}${o.fin?' fin':''}" data-td="${id}"${open?' open':''}><summary>${sm}</summary>${o.fin&&o.pa?`<p class="tynote">All platforms posted. Press Settled when you are done with this video.</p>`:''}${vid(o)}</details>`};
  const box=a=>{const o=D[a],L=o.rows.filter(x=>!x.empty&&!x.fin).length,h=o.rows.map(row).join('');return `<div class="tybox ${a==='miracikcitjuga'?'j':a===BONDA?'b':'m'}"><div class="tygh">${tpAcc(a,1)}<span class="tyw">${a==='miracikcitjuga'?'hard sell · Video AI':a===BONDA?'kids · parenting · cooking':'hard sell · creative · POV'}</span><span class="tyn${L?'':' ok'}">${L?L+' left':'Done ✓'}</span></div>${h||`<div class="tyr emp done"><span class="tym"><b>${o.rows.length?'Nothing left to schedule here':'No slots on this day'}</b></span></div>`}</div>`};
  const isT=d===td,ph=typeof ppPlanC==='function'?ppPlanC():[],phD=ph.filter(o=>o.date===d);
  const phH=phD.length&&typeof ppCard==='function'?`<div class="tybox pp"><div class="tygh"><span class="tpac pph">Photo posts</span><span class="tyw">carousel / photo</span><span class="tyn">${phD.length}</span></div><div class="pp-list typp">${phD.map(ppCard).join('')}</div></div>`:'';
  const ext=isT?(typeof stTodayBox==='function'?stTodayBox():'')+(typeof ytToday==='function'?ytToday(sv):'')+(typeof trToday==='function'?trToday():''):'';
  return `<div class="tpcal glass"><div class="tpgrid">${tpCal(plan,G,'tpDay',d,off)}</div></div>
   <div class="tyday"><b>${esc(tpDayLbl(d))}</b><span class="${left?'':'ok'}">${left?left+' to schedule':'All scheduled ✓'}</span></div>
   <div class="tptog"><button type="button" class="tpf" data-act="tpTodo" data-id="0" aria-pressed="${!todo}">All</button><button type="button" class="tpf" data-act="tpTodo" data-id="1" aria-pressed="${todo}">To schedule only</button></div>
   ${box('miracikcit')}${box('miracikcitjuga')}${bdOn()?box(BONDA):''}${ext}${phH}${typeof ppWait==='function'?ppWait(ph):''}`}
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&d.dataset.td)(ui.tdO=ui.tdO||{})[d.dataset.td]=d.open},true);

/* ---------- OVERVIEW: 14 hari, satu petak setiap slot ---------- */
/* 15 Dis 2026 (Mira, tangkapan skrin Overview: "masukkan semua account, swipe ke kanan untuk tengok profile lain"):
   lajur tarikh tetap di kiri, petak akaun dalam halaman yang di-swipe (scroll-snap). Halaman 1 = miracikcit + miracikcitjuga (macam dulu),
   halaman 2 = Bonda (lorong 8am / 12pm) + abgwah (TikTok Video AI, salinan petak A miracikcitjuga, TAK dikira dua kali) + YouTube. */
const P14_PG=[['miracikcit','miracikcitjuga'],[BONDA,'abgwah'],['tr:miracikcit','tr:miracikcitjuga']];   /* 15 Dis (Mira "kenapa tak nampak shorts dan trial"): halaman 3 = Trial Reels IG setiap akaun (trPlan, tak dikira dalam slots filled) */   /* 15 Dis (Mira): YouTube = saluran miracikcit, petak Y digabung hujung lajur miracikcit */
const p14Ac=a=>a.startsWith('tr:')?`<span class="tpac ${accK(a.slice(3))}"><img src="icons/acc-${accK(a.slice(3))}.jpg" alt="" width="18" height="18">${esc(a.slice(3)==='miracikcit'?'miracikcit':'juga')} trial</span>`:a==='yt'?`<span class="tpac yth">YouTube</span>`:`<span class="tpac ${accK(a)}"><img src="icons/acc-${accK(a)}.jpg" alt="" width="18" height="18">${esc(a===BONDA?'bonda':a)}</span>`;
const p14Fc=P=>`<span class="p14fc">${P.filter(a=>a!=='yt').map(a=>`<img src="icons/acc-${accK(a.replace(/^tr:/,''))}.jpg" alt="">`).join('')}</span>`;
function tpPlan14(plan,G){const td=ymd(nowMY()),sv=sheetView(),W=schedWarn(plan,G);const by={};
  G.forEach(g=>g.rows.forEach(r=>{const v=plan.get(schKey(r));if(!v||!v.date||v.status==='Excluded')return;(by[v.date+'|'+v.acc]=by[v.date+'|'+v.acc]||[]).push({r,v})}));
  const yt={};(S.ytplan||[]).forEach(y=>{if(y.skip||!y.date)return;(yt[y.date]=yt[y.date]||[]).push(y.done?2:typeof ytOk==='function'&&ytOk(y)?1:0)});
  const trD={};if(typeof trPlan==='function'&&(S.trials||[]).length)trPlan().forEach(o=>{if(o.skip||!o.date)return;(trD[o.date+'|'+o.acc]=trD[o.date+'|'+o.acc]||[]).push(o)});
  const ytOn=tpStreamOn('yt');let fill=0,tot=0;const c={s:0,n:0,f:0};
  const days=Array.from({length:14},(_,i)=>addDays(td,i));
  const acc=(d,a)=>{if(a==='yt')return yt[d]?yt[d].map(x=>`<i class="k14 y${x===2?' fin':x?' sch':''}" title="YouTube Short${x===2?', posted':x?', approved':', waiting for your OK'}">${x===2?'✓':'Y'}</i>`).join(''):`<i class="k14 e${ytOn?'':' off'}" title="No Short this day"></i>`;
    if(a.startsWith('tr:')){const L=(trD[d+'|'+a.slice(3)]||[]).sort((x,y)=>String(x.time||'').localeCompare(String(y.time||'')));return L.length?L.map(o=>{const pd=typeof trPosted==='function'&&trPosted(o.t,o.k);return `<i class="k14 t${pd?' fin':''}" title="Trial ${timeLbl(o.time||'')}${pd?', posted':''}">${pd?'✓':'T'}</i>`}).join(''):'<i class="k14 x"></i>'}
    const ai=a==='abgwah',ja=ai?'miracikcitjuga':a,cnt=!ai,sl=schedSlots(d);
    const L=(by[d+'|'+ja]||[]).filter(q=>!ai||isAiRow(q.r)),S0=sl.filter(s=>s.a===ja&&(!ai||s.k==='A'));
    /* Codex 15 Dis: padan slot dulu, video yang masanya tiada slot (cth Bonda masa lama 2 petang) tetap dapat petak sendiri */
    const P=S0.map(s=>{const o=L.find(q=>q.v.time===s.t);if(o)L.splice(L.indexOf(o),1);return {s,o}}).concat(L.map(o=>({o})));
    while(P.length<(SCHED_ACC.includes(a)?4:2))P.push({});
    return P.map(({s,o})=>{
      if(!s&&!o)return a===BONDA&&!S0.length?'<i class="k14 e off" title="No Bonda video this day"></i>':'<i class="k14 x"></i>';
      if(!o){if(tpSlotOff(s.k))return `<i class="k14 e off" title="Free ${timeLbl(s.t)} (OFF)"></i>`;if(cnt)tot++;return `<i class="k14 e" title="Empty ${timeLbl(s.t)}"></i>`}
      const k=tpKind(o.r,sv?rowFile(o.r,sv):null),pa=o.v.status==='Posted'||tpPostedAll(o.r),sc=!pa&&tpDone(o.r);if(cnt){tot++;fill++;c[pa?'f':sc?'s':'n']++}
      if(pa&&isSettled(o.r))return `<i class="k14 ${k[0]} fin" title="${esc(k[1]+' · '+o.r.group.name)}, posted">✓</i>`;
      return `<button type="button" class="k14 ${k[0]}${pa?' fin':sc?' sch':''}" data-act="tpSq" data-id="rv-${o.r.tab}-${o.r.row}" aria-label="${esc(k[1]+' · '+o.r.group.name+(pa?', posted':sc?', scheduled':', not scheduled yet'))}">${pa?'✓':({h:'H',c:'C',p:'P',ai:'A'})[k[0]]}</button>`}).join('')};
  const pg=[1,2].includes(ui.p14pg)?ui.p14pg:0;
  const pages=P14_PG.map((P,i)=>`<div class="p14pg n${P.length}" data-pg="${i}">${P.map(a=>`<div class="p14col${a==='yt'?' yt':''}"><span class="p14h">${p14Ac(a)}</span>${days.map((d,j)=>`<span class="p14g${j===0?' today':''}">${acc(d,a)}${a==='miracikcit'?'<b class="p14yd"></b>'+acc(d,'yt'):''}</span>`).join('')}</div>`).join('')}</div>`).join('');
  const dcol=days.map((d,i)=>{const x=new Date(d+'T00:00:00');return `<span class="p14dr${i===0?' today':''}"><button type="button" class="p14d" data-act="tp14Go" data-id="${d}" aria-label="Schedule for ${esc(tpDayLbl(d))}"><small>${TP_DOW[x.getDay()]}</small><b>${x.getDate()}</b></button></span>`}).join('');
  const dl=d=>d?esc(tpDayLbl(d).replace(/^.*· /,'')):'today';
  return `<div class="tysum four"><div class="${fill>=tot?'ok':''}"><b>${fill}/${tot}</b>slots filled</div><div class="${W.hsUntil?'':'bad'}"><b>${W.hsUntil?dl(W.hsUntil):'short'}</b>hard sell until</div><div class="${W.creUntil?'':'bad'}"><b>${W.creUntil?dl(W.creUntil):'short'}</b>creative until</div><div class="${tot-fill?'bad':'ok'}"><b>${tot-fill}</b>empty slots</div></div>
   <div class="p14bar glass"><div class="p14prog"><i class="ps" style="flex:${c.s}"></i><i class="pn" style="flex:${c.n}"></i><i class="pf" style="flex:${c.f}"></i></div><div class="p14pl"><span><b class="ps">${c.s}</b> scheduled</span><span><b>${c.n}</b> not scheduled yet</span><span><b class="pf">${c.f}</b> posted</span></div></div>
   <div class="p14 glass" id="tp14"><div class="p14nav"><button type="button" class="p14pb" data-act="p14Pg" data-id="0" aria-pressed="${pg===0}">${p14Fc(P14_PG[0])}miracikcit · juga</button><button type="button" class="p14pb" data-act="p14Pg" data-id="1" aria-pressed="${pg===1}">${p14Fc(P14_PG[1])}bonda · abgwah</button><button type="button" class="p14pb tr" data-act="p14Pg" data-id="2" aria-pressed="${pg===2}">Trial</button><span class="p14sw" aria-hidden="true">swipe ›</span></div>
    <div class="p14w"><div class="p14dc"><span class="p14h"></span>${dcol}</div><div class="p14sc" id="p14sc">${pages}</div></div></div>
   <div class="p14leg"><span><i class="k14 h sch">H</i>Scheduled</span><span><i class="k14 h">H</i>Not scheduled yet</span><span><i class="k14 h fin">✓</i>Posted</span><span><i class="k14 e"></i>Empty slot</span></div>
   <div class="p14leg"><span><i class="k14 h sch"></i>Hard sell</span><span><i class="k14 c sch"></i>Creative</span><span><i class="k14 p sch"></i>POV</span><span><i class="k14 ai sch"></i>Video AI</span><span><i class="k14 y sch"></i>YouTube</span><span><i class="k14 t sch"></i>Trial</span></div>`}
/* halaman akaun: tekan pil = lompat, swipe = pil menyala ikut halaman; halaman diingat (ui.p14pg) bila skrin dilukis semula */
const p14Mark=i=>document.querySelectorAll('#tp14 .p14pb').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.id===i)));
let p14Lock=0;   /* Codex 15 Dis: masa skrol dari tekan pil, abaikan acara skrol supaya pil tak berkelip */
A.p14Pg=el=>{const i=+el.dataset.id,sc=$('#p14sc');ui.p14pg=i;p14Mark(i);p14Lock=Date.now()+700;if(sc)sc.scrollTo({left:i*sc.clientWidth,behavior:'smooth'})};
document.addEventListener('scroll',e=>{const sc=e.target;if(!sc||sc.id!=='p14sc'||Date.now()<p14Lock)return;const i=Math.round(sc.scrollLeft/Math.max(1,sc.clientWidth));if(i!==ui.p14pg){ui.p14pg=i;p14Mark(i)}},true);
{const prev=AFTER.ready;AFTER.ready=()=>{prev&&prev();const sc=$('#p14sc');if(sc&&ui.p14pg)sc.scrollLeft=ui.p14pg*sc.clientWidth}}
/* tekan tarikh = Schedule hari tu; tekan petak = kad posting video tu dalam To Post */
A.tp14Go=el=>{ui.tpSeg='today';ui.tpDay=el.dataset.id;render(true);window.scrollTo(0,0)};
A.tpSq=el=>{const id=el.dataset.id;ui.tpSeg='cards';ui.tpCardDay='';ui.tpQ='';ui.tpPF='';ui.tpAT='';ui.tpFO=0;render(true);
  setTimeout(()=>{const c=document.getElementById(id);if(c){let d=c.parentElement;while(d){if(d.tagName==='DETAILS')d.open=true;d=d.parentElement}tpFlash(c)}else toast('Posting card not found')},60)};
A.tpCardDay=el=>{ui.tpCardDay=el.dataset.id||'';render(true);window.scrollTo(0,0)};
/* video yang ada post pada hari d: tarikh utama (TikTok / akaun asal) atau IG + FB di @miracikcitjuga (schedX) */
function tpRowOnDay(r,d,plan,X){const v=plan.get(schKey(r));if(!v||v.status==='Excluded')return '';if(v.date===d)return v.time||'00:00';const x=X.get(schKey(r));return x&&x.date===d?(x.time||'00:00'):''}
function tpCardDayBar(d,n){const td=ymd(nowMY()),pv=addDays(d,-1),nx=addDays(d,1);
  return `<div class="tpcdb"><button type="button" class="btn sm" data-act="tpCardDay" data-id="${pv}"${pv<td?' disabled':''} aria-label="Previous day">‹</button><div class="tpcdt"><b>${esc(tpDayLbl(d))}</b><span>${n} video${n===1?'':'s'} to post</span></div><button type="button" class="btn sm" data-act="tpCardDay" data-id="${nx}"${nx>addDays(td,13)?' disabled':''} aria-label="Next day">›</button></div><button type="button" class="tpcdall" data-act="tpCardDay" data-id="">Show all cards</button>`}

/* ---------- Giliran Mira (kira untuk angka merah tab Bank). Approval dah digabung ke dalam Bank (lakaran 4, Mira lulus 10 Dis) ---------- */
function tpApList(){const L=[],now=Date.now();const add=(k,oid,dt,name,meta,since,btns)=>L.push({k,oid,dt,name,meta,since:+since||now,btns});
  const op=x=>[['Open','tpApOpen',x]];
  try{(S.ytplan||[]).filter(ytWaitOk).forEach(y=>add('yt',y.id,y.fix?'Check Short again':'Approve Short',ytName(y.id),'English Short'+(y.date?' · for '+ytDay(y.date):''),y.created,op('yt|'+y.id)))}catch(e){}
  try{if(typeof bkBoardList==='function')bkBoardList().forEach(d=>{const s=bkStage(d),i=s.findIndex(x=>x[0]!=='ok');if(i<0||s[i][0]!=='you')return;const t=d.tr||{};
    const dt=i===0?'Pick images':i===2?'Approve storyboard':i===4?'Check draft':'Check';const m=i===0?'Mark the images Flow should use':i===2?'Flow and MuseTalk carry on after your OK':'Draft is ready to watch';
    add('ai',d.id,dt,d.name||d.id,'Video AI · '+m,(i===2&&t.sb&&t.sb.at)||(i===4&&t.draf&&t.draf.at)||d.updated||d.created,op('ai|'+d.id))})}catch(e){}
  try{pvBy('semak').forEach(d=>add('pv',d.id,'Check video',d.t||d.f,'POV · approved = goes to Schedule',d.readyAt||d.updated,op('pv|'+d.id)));
    pvBy('idea').forEach(d=>add('pv',d.id,'Approve idea',d.t||d.f,'POV idea · Claude makes it after your OK',d.created,[['Approve','pvOk',d.id],['No','pvDel',d.id]]))}catch(e){}
  try{stBy('semak').forEach(d=>add('st',d.id,'Approve Stories',stTitle(d),'Stories · approved sets go into the daily slot',d.readyAt||d.updated,op('st|'+d.id)))}catch(e){}
  try{const Lr=get('trauto','learn'),set=trSet(),H=get('trauto','hooks')||{};
    if(Lr&&Lr.status==='baru'&&!(set.learnSkip||[]).includes(Lr.week)&&!(H.ok||[]).some(x=>x.week===Lr.week))add('tr','learn','Read report','What won this week','Trial Reels · pick which hooks to keep',Lr.at||Lr.updated||Lr.created,op('tr|learn'))}catch(e){}
  return L.sort((a,b)=>a.since-b.since)}
/* lompat ke kad aliran dalam Bank (dulu segmen Approval) */
A.tpApGo=el=>{ui.tpSeg='bank';ui.tpBank='';render(true);const k=el.dataset.id||'';setTimeout(()=>{const c=document.getElementById(k?'bk-'+k:'bk4top');c&&tpFlash(c)},80)};
/* buka paparan penuh aliran di item tu. Video AI: storyboard tunggu = aiDetail (ada Approve, pilih hook, ejaan); lain = bkDetail (gambar).
   10 Dis: dulu 'ai' sentiasa buka bkDetail (tiada Approve), 4 storyboard tersangkut sejak 5 Dis. */
A.tpApOpen=el=>{const x=el.dataset.id,i=x.indexOf('|'),k=x.slice(0,i),id=x.slice(i+1);ui.tpSeg='bank';ui.tpBank=k;let tg='';
  if(k==='ai'){const u=aiUi(),d=(typeof bkBoardList==='function'?bkBoardList():[]).find(o=>o.id===id),s=d?bkStage(d):[];
    if(get('aied',id)&&(!d||!s[2]||s[2][0]!=='off')){u.tab='';u.bk='';u.open=id;u.v='V1';u.lapuk=false}else{u.tab='bank';u.open='';u.bk=id}}
  else tg=k==='yt'?'ys-'+id:k==='pv'?'pv-'+id:k==='st'?'stc-'+id:k==='tr'?'trlearn':'';
  render(true);window.scrollTo(0,0);if(tg)setTimeout(()=>{const c=document.getElementById(tg);if(c){let p=c.parentElement;while(p){if(p.tagName==='DETAILS')p.open=true;p=p.parentElement}tpFlash(c)}},80)};

/* ---------- BANK: data setiap aliran ---------- */
const bkUntil=d=>d?tpDayLbl(d).replace(/^.*· /,''):'–';
/* hari terakhir berturut-turut (dari hari ni) yang ada stok */
function bkCover(dates){const s=new Set(dates);let d=ymd(nowMY()),last='';for(let i=0;i<60;i++){if(!s.has(d))break;last=d;d=addDays(d,1)}return last}
/* flow: [label, n, peranan] peranan 1 = giliran Mira (merah), 2 = tersangkut (berjalur), 3 = Mac mini / Claude (kuning), 4 = siap (hijau) */
function bankYT(){const P=S.ytplan||[],td=ymd(nowMY());const chk=P.filter(ytWaitOk),fix=P.filter(y=>!y.done&&!y.skip&&!ytOk(y)&&y.fix),sch=P.filter(y=>!y.done&&!y.skip&&ytOk(y)&&y.date),late=sch.filter(y=>y.date<td);
  const wk=addDays(td,-7),posted=P.filter(y=>y.done&&ymd(new Date(y.doneAt||0))>=wk).length;
  const LC=typeof ytlCards==='function'?ytlCards():[];const ls=k=>LC.filter(c=>(c.d&&c.d.st)===k).length,l0=LC.filter(c=>!(c.d&&c.d.st)).length;
  const cover=bkCover(sch.map(y=>y.date).concat(P.filter(y=>y.done&&ymd(new Date(y.doneAt||0))===td).map(()=>td)));
  const why=!sch.length?(chk.length?`Nothing approved yet. ${chk.length} Short${chk.length===1?'':'s'} waiting for your OK.`:'No Shorts in the pipeline.'):!cover||dayDiff(td,cover)<2?`Approved Shorts cover until ${bkUntil(cover)||'today'} only.`:`${sch.length} approved Shorts scheduled.`;
  return {id:'yt',name:'YouTube',why,ap:chk.length,bank:sch.length,until:cover,
    flow:[['Shorts',[['To check',chk.length,1],['Being fixed',fix.length,3],['Scheduled',sch.length,4],['Late',late.length,2],['Posted 7d',posted,4]]],
          ['Long video',[['Not started',l0],['Claude clips',ls('build'),3],['Your CapCut',ls('clips'),1],['Claude reads',ls('learn'),3],['Ready to post',ls('export'),1],['Posted',ls('posted'),4]]]]}}
function bankAI(sv,plan,G){const P=typeof bkBoardList==='function'?bkBoardList():[];const cnt=[0,0,0,0,0],you=[0,0,0,0,0],stk=[0,0,0,0,0];let fin=0;
  P.forEach(d=>{const s=bkStage(d),i=s.findIndex(x=>x[0]!=='ok');if(i<0){fin++;return}cnt[i]++;if(s[i][0]==='you')you[i]++;if(s[i][0]==='stuck')stk[i]++});
  const rows=[];G.forEach(g=>g.rows.forEach(r=>{if(!isAiRow(r)||isSettled(r))return;const v=plan.get(schKey(r))||{};if(v.status==='Posted'||tpDone(r))return;rows.push(v)}));
  const dates=rows.map(v=>v.date).filter(Boolean),last=dates.sort().pop()||'';
  const hb=get('aibank','_hb'),dead=!hb||Date.now()-(hb.at||0)>30*60e3;const ap=you.reduce((a,b)=>a+b,0),st=stk.reduce((a,b)=>a+b,0);
  const why=!P.length&&!rows.length?'No Video AI products yet.':dead?'The AI watcher on Mac mini is not running (Flow and MuseTalk will not run). Tell Claude "hidupkan pemerhati AI".':st?`${st} product${st===1?' is':'s are'} stuck: nothing starts the next step by itself. Press the button under it.`:ap?`${ap} product${ap===1?'':'s'} wait for you.`:'Flow and MuseTalk run every night.';
  const role=i=>you[i]?1:stk[i]?2:3;
  return {id:'ai',name:'Video AI',why,ap,bank:rows.length,until:last,
    flow:[['Products · '+P.length,[['Images',cnt[0],role(0)],['Flow',cnt[1],role(1)],['Storyboard',cnt[2],role(2)],['MuseTalk',cnt[3],role(3)],['Draft',cnt[4],role(4)],['Final',fin,4]]]]}}
function bankTR(){const B=trBank(),ok=B.filter(o=>o.ok),bad=B.length-ok.length,td=ymd(nowMY()),end=addDays(td,6);const P=trPlan().filter(o=>o.k!=='feed90');
  const up=P.filter(o=>!o.posted&&!o.skip),wk=up.filter(o=>o.date<=end),blocked=wk.filter(o=>/Held|No caption/.test(trBlock(o))),fail=up.filter(o=>trIg(o.t,o.k).st==='error');
  const w7=addDays(td,-7),posted=P.filter(o=>o.posted&&o.date>=w7).length;
  const last=up.map(o=>o.date).sort().pop()||'';const L=get('trauto','learn'),set=trSet(),H=get('trauto','hooks')||{};
  const learn=L&&L.status==='baru'&&!(set.learnSkip||[]).includes(L.week)&&!(H.ok||[]).some(x=>x.week===L.week)?1:0;
  const why=(trOff()?'Trial posting is stopped. Files stay in the bank.':!ok.length?'No trial files ready to post.':ok.length<6?`Only ${ok.length} trial files ready.`:'Up to 3 trials a day.')+(bad?` ${bad} file${bad>1?'s':''} not on Drive yet.`:'');
  return {id:'tr',name:'Trial',why,ap:learn+blocked.length+fail.length,bank:ok.length,until:last,
    flow:[['Trial Reels',[['Ready',ok.length,4],['Not on Drive',bad,2],['This week',wk.length,3],['Blocked',blocked.length,2],['Failed',fail.length,2],['Posted 7d',posted,4]]]]}}
function bankPV(sv,plan){const n=s=>pvBy(s).length;const dates=[];let ready=0;
  if(sv)sv.ready.forEach(r=>{const f=rowFile(r,sv);if(!tpIsPov(r,f)||tpDone(r))return;ready++;const v=plan.get(schKey(r))||{};if(v.date)dates.push(v.date)});
  const ap=n('semak')+n('idea'),run=n('buat');const last=dates.sort().pop()||'';
  const why=run?'Claude is making '+run+' now.':ap?`Nothing is being made. ${n('semak')} to check, ${n('idea')} idea${n('idea')===1?'':'s'} to approve.`:ready?'One clip a week. Posts to miracikcit only.':'No POV ideas. Press Suggest new ideas.';
  return {id:'pv',name:'POV',why,ap,bank:ready,until:last,
    flow:[['One clip a week',[['Ideas',n('idea'),1],['Queue',n('giliran'),3],['Claude makes',run,3],['You check',n('semak'),1],['In bank',ready,4]]]]}}
/* Hard sell / Creative: stok = baris Sheet belum post + belum Settled; tahan sampai = hsUntil / creUntil (schedWarn) */
function bankKind(kind,sv,plan,G,W){const id=kind==='h'?'hs':'cr',nm=kind==='h'?'hard sell':'creative';const rows=[];
  G.forEach(g=>g.rows.forEach(r=>{if(isSettled(r))return;const f=sv?rowFile(r,sv):null;if(tpKind(r,f)[0]!==kind)return;const v=plan.get(schKey(r))||{};if(v.status==='Posted'||v.status==='Excluded'||tpPostedAll(r))return;rows.push(r)}));
  const sch=rows.filter(tpDone).length,up=S.items.filter(it=>kind==='h'?isJob(it):!isJob(it)),shoot=up.filter(it=>it.stage==='toshoot').length,edit=up.filter(it=>it.stage==='shot'||it.stage==='toedit').length;
  const emp=W.days.reduce((a,d)=>a+d.empty.filter(s=>s.k===(kind==='h'?'J':'C')).length,0);
  const why=emp?`${emp} empty ${nm} slot${emp>1?'s':''} in the next 14 days. ${shoot+edit?`${shoot} to shoot, ${edit} to edit.`:`Plan more ${nm} videos in Shoot.`}`:'Every slot is filled for 14 days.';
  return {id,name:kind==='h'?'Hard sell':'Creative',ap:0,bank:rows.length,until:kind==='h'?W.hsUntil:W.creUntil,why,flow:[['Videos',[['To shoot',shoot,1],['To edit',edit,3],['Ready',rows.length-sch,4],['Scheduled',sch,4]]]]}}
function bankAll(sv,plan,G){const safe=f=>{try{return f()}catch(e){return null}};const W=schedWarn(plan,G);
  return [safe(()=>bankKind('h',sv,plan,G,W)),safe(()=>bankKind('c',sv,plan,G,W)),safe(()=>bankPV(sv,plan)),safe(()=>bankYT()),safe(()=>bankST(sv)),safe(()=>bankAI(sv,plan,G)),safe(()=>bankTR())].filter(Boolean)}
const noHead=h=>String(h).replace(/^\s*<div class="head">[\s\S]*?<\/div><\/div>/,'');
/* hari stok: dari hari ni sampai `until` (termasuk); tiada = 0 */
const bkDays=b=>{const td=ymd(nowMY());return b.until&&b.until>=td?dayDiff(td,b.until)+1:0};
const bkLv=n=>n<2?'bad':n<4?'low':'good';
A.tpKindGo=el=>{ui.tpSeg='cards';ui.tpCardDay='';ui.tpQ='';ui.tpAT='';ui.tpPF=el.dataset.id;render(true);window.scrollTo(0,0)};

/* ---------- BANK (lakaran 4, Mira lulus 10 Dis 2026 https://claude.ai/artifact/CTpAuPYJGZerHpiPpcThqq) ----------
   Carta "Days of stock left" di atas (nama = butang ke kad; OFF = bar berjalur, stok tetap nampak). Satu kad satu aliran, satu warna:
   aliran kerja (merah = giliran Mira, kuning = Mac mini / Claude, hijau = siap, berjalur = tersangkut), item giliran Mira dengan butang
   di tempat (Approve / Edit myself 0 token / Ask Claude to fix guna token / Discard tiada ganti), isi bank bergambar + tarikh slot. */
const BK4_ORD=['hs','cr','pv','yt','st','ai','tr'];
const bk4Dv=id=>'https://drive.google.com/file/d/'+encodeURIComponent(id)+'/view';
const bk4Img=id=>`<img src="https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w240" alt="" loading="lazy" onerror="this.remove()">`;
function bk4Day(d){const td=ymd(nowMY());if(!d)return '';if(d===td)return 'Today';if(d===addDays(td,1))return 'Tomorrow';const x=new Date(d+'T00:00:00');return TP_DOW[x.getDay()]+' '+x.getDate()}
A.bk4Go=el=>{const c=document.getElementById('bk-'+el.dataset.id);if(c)c.scrollIntoView({behavior:'smooth',block:'start'})};
A.bk4Ed=el=>{const k=el.dataset.id;ui.bk4Ed=ui.bk4Ed===k?'':k;render(true)};
A.bk4PvDel=el=>{const d=get('pov',el.dataset.id);if(!d||d.st!=='semak')return;confirmBox('Discard this POV video? No new one is made in its place.',()=>{save('pov',Object.assign({},d,{st:'buang',delAt:Date.now()}));toast('Discarded')},'Discard')};
/* Start draft Video AI (Mira tekan, guna token): sesi Claude di Mac mini (job edit_now, folder 06. AI/AI <nama>). drafreq = status "Claude session is making the draft" */
A.bk4Draft=el=>{const id=el.dataset.id,e=get('aied',id);if(!e){toast('No storyboard found for this product');return}
  const name=('AI '+String(e.name||id)).replace(/[\\/:*?"<>|]+/g,' ').replace(/\s+/g,' ').trim().slice(0,60);
  confirmBox(`Start the draft for ${e.name}? A Claude session opens on the Mac mini and makes the draft (uses tokens). The draft appears in the Editor app.`,()=>{
    const s=bkSel(id);s.drafreq=Date.now();s.at=Date.now();save('aibanksel',s);
    const nota=`DRAF VIDEO AI (Mod AI, ikut 06. AI/CLAUDE.md), Mira tekan Start draft dalam Studio. Storyboard lulus: studio.py get aied/${id} + aisel/${id} (hook pilihan, ayat dibuang, ejaan fix). MuseTalk siap dalam folder muse/. Buat draf semua video, hantar ke Editor. Bila draf siap: studio.py get aibank/${id}, tambah tr.draf={"st":"tunggu","at":<ms>}, put.`;
    jobGo('aidraft:'+id,'edit_now',{stage:'06. AI',name,key:'06. AI/'+name,nota,cid:uid()},{est:40,lab:'Open Claude session'}).then(()=>toast('Sent to the Mac mini')).catch(x=>{const c=bkSel(id);c.drafreq=0;save('aibanksel',c);toast('Could not send: '+String(x&&x.message||x).slice(0,80))})},'Start draft')};
JB_FAIL.edit_now=(key,m)=>{if(!key.startsWith('aidraft:'))return;const c=bkSel(key.slice(8));c.drafreq=0;save('aibanksel',c);toast('Could not start the draft: '+m.slice(0,80))};
const bk4B=o=>`<button type="button" class="bk4b ${o.c||''}" data-act="${o.a}" data-id="${esc(o.id)}"${o.dis?' disabled':''}>${esc(o.l)}<small>${o.t===0?'<span class="t0">0 token</span>':o.t===1?'<span class="t1">uses tokens</span>':esc(o.s||'')}</small></button>`;
const bk4It=(name,sub,th,btns,extra,id)=>`<div class="bk4it"${id?` id="${esc(id)}"`:''}><div class="bk4in">${th||''}<div><b>${esc(name)}</b>${sub?`<small>${sub}</small>`:''}</div></div>${extra||''}${btns&&btns.length?`<div class="bk4bs">${btns.map(bk4B).join('')}</div>`:''}</div>`;
const bk4Th=(drive,url)=>drive?`<a class="bk4ith" href="${esc(url||bk4Dv(drive))}" target="_blank" rel="noopener" aria-label="Play">${bk4Img(drive)}<i>▶</i></a>`:'';
const bk4Wait=t=>{const w=Math.floor((Date.now()-(+t||Date.now()))/864e5);return w>=1?`<em class="${w>=3?'old':''}">waiting ${w} day${w>1?'s':''}</em>`:''};
/* item giliran Mira setiap aliran */
function bk4Turn(id,sv){const L=[];
  if(id==='pv'){const e=ui.pvE||{};
    pvBy('semak').forEach(d=>{const jk='pov:'+d.id;
      L.push(bk4It(d.t||d.f,'Video to check '+bk4Wait(d.readyAt||d.updated),bk4Th(d.drive),jbOf(jk)||e.fix===d.id?[]:[{l:'Approve',s:'goes to Schedule',c:'go',a:'pvPass',id:d.id},{l:'Ask Claude to fix',t:1,a:'pvFix',id:d.id},{l:'Discard',s:'no replacement',c:'no',a:'bk4PvDel',id:d.id}],
        jbOf(jk)?`<div class="btns">${jbBtn(jk,'Sending')}</div>`:e.fix===d.id?pvEd(d,'What should be fixed?',(ui.pvN||{})[d.id]||'','Example: change the second clip, move the text down','pvSend','Send to Claude',pvLv('Medium','Claude fixes and renders again')):'','pv-'+d.id))});
    pvBy('idea').sort((a,b)=>(a.created||0)-(b.created||0)).forEach(d=>L.push(bk4It(d.t||d.f,'Idea · footage '+esc(d.f||'')+' '+bk4Wait(d.created),'',e.id===d.id?[]:[{l:'Approve',s:'joins the queue',c:'go',a:'pvOk',id:d.id},{l:'Edit myself',t:0,a:'pvE',id:d.id},{l:'Discard',s:'no replacement',c:'no',a:'pvDel',id:d.id}],
      e.id===d.id?pvEd(d,'Line on the video',d.t||'','','pvSave','Save'):'','pv-'+d.id)));
    (S.pov||[]).filter(d=>d.quick&&d.st==='pilih').forEach(d=>L.push(bk4It(d.f,'Quick POV · pick a line (0 token), Claude makes it today','',[],`<div class="bk4sw">${(d.opts||[]).map((t,i)=>`<button type="button" class="bk4opt" data-act="pvqPick" data-id="${esc(d.id)}" data-i="${i}">${esc(t)}</button>`).join('')}</div>`,'pv-'+d.id)))}
  if(id==='yt'){const files=ytFiles(sv);(S.ytplan||[]).filter(ytWaitOk).forEach(y=>{const f=ytPick(y,files),k='yt|'+y.id,ed=ui.bk4Ed===k,can=!!(f&&f.drive&&ytReady(y));
    L.push(bk4It(ytName(y.id),esc(String(y.title||'').trim()||'No title yet')+(y.date?' · '+esc(bk4Day(y.date)):'')+' '+bk4Wait(y.created),bk4Th(f&&f.drive),
      [{l:'Approve',s:can?'goes to Schedule':!(f&&f.drive)?'video not on Drive yet':'title not ready',c:'go',a:'ytApprove',id:y.id,dis:!can},{l:ed?'Close':'Edit myself',t:0,a:'bk4Ed',id:k},{l:'Ask Claude to fix',t:1,a:'ytFix',id:y.id},{l:'Discard',s:'no replacement',c:'no',a:'ytSkip',id:y.id}],
      ed?`<div class="bk4ed">${ytMetaEd('short',y)}</div>`:'','ys-'+y.id))})}
  if(id==='st')stBy('semak').sort((a,b)=>(a.readyAt||0)-(b.readyAt||0)).forEach(d=>{const jk='story:'+d.id,fx=(ui.stFix||'')===d.id;
    L.push(bk4It(stTitle(d),stKind(d)+' · '+(d.items||[]).length+' item'+((d.items||[]).length===1?'':'s')+' '+bk4Wait(d.readyAt||d.updated),'',jbOf(jk)||fx?[]:[{l:'Approve',s:'goes to the daily slot',c:'go',a:'stOk',id:d.id},{l:'Ask Claude to fix',t:1,a:'stFix',id:d.id},{l:'Discard',s:'no replacement',c:'no',a:'stDel',id:d.id}],
      stThumbs(d)+stLines(d)+(jbOf(jk)?`<div class="btns">${jbBtn(jk,'Opening session')}</div>`:fx?`<label class="meta" for="stta">What should change?</label><textarea class="inp" id="stta" placeholder="Example: photo 2 use another scene, line 1 is too salesy"></textarea><div class="btns" style="margin-top:8px"><button class="btn solid" data-act="stFixSend" data-id="${esc(d.id)}">Send to Claude</button><button class="btn" data-act="stFixX">Cancel</button></div>`:''),'stc-'+d.id))});
  if(id==='ai')bkBoardList().map(d=>[d,bkStage(d)]).sort((a,b)=>{const r=x=>{const i=x[1].findIndex(y=>y[0]!=='ok');return i<0?9:x[1][i][0]==='you'?0:1};return r(a)-r(b)}).forEach(([d])=>{const s=bkStage(d),i=s.findIndex(x=>x[0]!=='ok');if(i<0)return;const c=s[i][0],x=s[i][1];if(c!=='you'&&c!=='stuck')return;const jk='aidraft:'+d.id;let B=[];
    if(i===2&&c==='you')B=[{l:'See storyboard',s:'approve or edit there',c:'go',a:'tpApOpen',id:'ai|'+d.id},{l:'Approve',s:'MuseTalk next',a:'aiOk',id:d.id},{l:'Discard',s:'no AI video',c:'no',a:'bkDropP',id:d.id}];/* 10 Dis (Mira "mana nak tengok storyboard"): butang besar = buka storyboard */
    else if(i===2)B=[{l:'Make storyboard',t:1,c:'go',a:'bkSb',id:d.id},{l:'Discard',s:'no AI video',c:'no',a:'bkDropP',id:d.id}];
    else if(i===4&&c==='you')B=[{l:'Check in Editor',s:'opens the Editor app',c:'go',a:'edGo',id:d.id}];
    else if(i===4)B=jbOf(jk)?[]:[{l:'Start draft',t:1,c:'go',a:'bk4Draft',id:d.id}];
    else B=[{l:'Open',s:'see images',a:'tpApOpen',id:'ai|'+d.id},{l:'Discard',s:'no AI video',c:'no',a:'bkDropP',id:d.id}];
    L.push(bk4It(d.name||d.id,`<span class="bk4st ${c}">${esc(x)}</span>`+(c==='you'?' '+bk4Wait(i===2?((d.tr||{}).sb||{}).at:((d.tr||{}).draf||{}).at):''),'',B,jbOf(jk)?`<div class="btns">${jbBtn(jk,'Opening session')}</div>`:'','bka-'+d.id))});
  if(id==='tr'){try{const Lr=get('trauto','learn'),set=trSet(),H=get('trauto','hooks')||{};if(Lr&&Lr.status==='baru'&&!(set.learnSkip||[]).includes(Lr.week)&&!(H.ok||[]).some(x=>x.week===Lr.week))L.push(bk4It('What won this week','Pick which hooks to keep','',[{l:'Open report',s:'',c:'go',a:'tpApOpen',id:'tr|learn'}]))}catch(e){}}
  return L}
/* isi bank: video siap belum post, bergambar + tarikh slot (tekan = main di Drive) */
function bk4Shelf(id,sv,plan,G){const out=[];
  if(id==='hs'||id==='cr'||id==='pv'||id==='ai'){const k={hs:'h',cr:'c',pv:'p',ai:'ai'}[id];
    G.forEach(g=>g.rows.forEach(r=>{if(isSettled(r))return;const f=sv?rowFile(r,sv):null;if(tpKind(r,f)[0]!==k)return;const v=plan.get(schKey(r))||{};if(v.status==='Posted'||v.status==='Excluded'||tpPostedAll(r))return;
      out.push({name:g.name+(r.vid&&g.rows.length>1?' '+r.vid:''),drive:f&&f.drive,date:v.date||''})}))}
  else if(id==='yt'){const files=ytFiles(sv);(S.ytplan||[]).filter(y=>!y.done&&!y.skip&&ytOk(y)).forEach(y=>{const f=ytPick(y,files);out.push({name:ytName(y.id),drive:f&&f.drive,date:y.date||''})})}
  else if(id==='st')stPlan().filter(o=>!o.done).forEach(o=>{const it=(o.d.items||[]).find(x=>x.drive)||{};out.push({name:stTitle(o.d),drive:it.drive,date:o.date})});
  else if(id==='tr')trBank().filter(o=>o.ok).forEach(o=>{const s=(o.t.steps||{})[o.k]||{};out.push({name:trTitle2(o.t),drive:s.drive,date:'',tag:(TR_TAG[o.k]||'').replace('Trial ','')})});
  return out.sort((a,b)=>(a.date||'9').localeCompare(b.date||'9'))}
function bk4ShelfH(L){if(!L.length)return '<p class="bk4none">Empty. Nothing finished is waiting to post.</p>';const M=24;
  return `<div class="bk4sh">${L.slice(0,M).map(o=>`<a class="bk4th"${o.drive?` href="${esc(bk4Dv(o.drive))}" target="_blank" rel="noopener"`:''}><i>${o.drive?bk4Img(o.drive):''}</i><span>${esc(o.name)}</span><em class="${o.date?'g':''}">${o.date?esc(bk4Day(o.date)):esc(o.tag||'no slot')}</em></a>`).join('')}${L.length>M?`<span class="bk4more">+${L.length-M} more</span>`:''}</div>`}
const bk4Flow=L=>`<div class="bk4fl">${L.map(([l,n,m])=>`<span class="${!n?'z':m===1?'you':m===2?'stuck':m===3?'wait':m===4?'ok':''}"><b>${n}</b>${esc(l)}</span>`).join('')}</div>`;
/* papan Video AI: setiap produk IMG · FLOW · STORY · MUSE · DRAFT; produk yang baru dalam giliran Flow digabung satu baris */
/* 10 Dis (Mira "jadikan butang kecil tu butang terus tengok storyboard"): petak papan Video AI boleh ditekan.
   STORY / MUSE / DRAFT = buka storyboard (aiDetail); IMG / FLOW = gambar (bkDetail); DRAFT siap = Editor. */
A.bk4Sq=el=>{const id=el.dataset.id,k=+el.dataset.k,u=aiUi(),d=bkBoardList().find(o=>o.id===id),r=((d&&d.tr)||{}).draf||{};
  if(k===4&&r.st==='tunggu')return A.edGo(el);
  if(k>=2){if(!get('aied',id)){toast('No storyboard yet for this product');return}ui.tpSeg='bank';ui.tpBank='ai';u.tab='';u.bk='';u.open=id;u.v='V1';u.lapuk=false}
  else{ui.tpSeg='bank';ui.tpBank='ai';u.tab='bank';u.open='';u.bk=id}
  render(true);window.scrollTo(0,0)};
function bk4Board(){const L=bkBoardList().map(d=>{const s=bkStage(d),i=s.findIndex(x=>x[0]!=='ok');return {d,s,i}});
  const q=L.filter(o=>o.i===1&&!((o.d.tr||{}).flow||{}).st),R=L.filter(o=>!q.includes(o));const rk=o=>o.i<0?9:({you:0,stuck:1,run:2,off:3})[o.s[o.i][0]]??4;R.sort((a,b)=>rk(a)-rk(b)||a.i-b.i);
  const row=o=>{const c=o.i<0?'ok':o.s[o.i][0],t=o.i<0?'Final ✓':o.s[o.i][1];return `<div class="bk4br"><b>${esc(o.d.name||o.d.id)}<small class="${c}">${esc(t)}</small></b>${o.s.map((x,k)=>`<button type="button" class="d ${x[0]}" data-act="bk4Sq" data-id="${esc(o.d.id)}" data-k="${k}" aria-label="${['Images','Flow','Storyboard','MuseTalk','Draft'][k]}">${k===2&&get('aied',o.d.id)?'<span>SEE</span>':''}</button>`).join('')}</div>`};
  return `<div class="bk4bd"><div class="bk4br h"><span></span><span>IMG</span><span>FLOW</span><span>STORY</span><span>MUSE</span><span>DRAFT</span></div>${R.map(row).join('')}
   ${q.length?`<div class="bk4br"><b>+ ${q.length} products<small class="run">images picked · in Flow queue${tpStreamOn('ai')?'':' · paused'}</small></b><i class="d ok"></i><i class="d run"></i><i class="d off"></i><i class="d off"></i><i class="d off"></i></div>`:''}</div>`}
/* angka merah tab Bank = semua item giliran Mira (termasuk Video AI tersangkut yang perlu Mira tekan) */
function tpTurnN(sv){let n=0;BK4_ORD.forEach(k=>{try{n+=bk4Turn(k,sv).length}catch(e){}});return n}
function tpBank(sv,plan,G){const B=bankAll(sv,plan,G),cur=B.find(b=>b.id===ui.tpBank);
  if(cur){let body='';try{body=cur.id==='yt'?ytShortsView()+`<p class="tpday" style="margin-top:14px">Long videos</p>`+ytLongView():cur.id==='ai'?noHead(V.aied()):cur.id==='tr'?trBankV()+trAutoBox()+trWonBox():cur.id==='st'?stBankView(sv):noHead(V.pov())}catch(e){body='<div class="empty">Could not open this view.</div>'}
    return `<button type="button" class="bkback" data-act="tpBankGo" data-id="">‹ Bank</button><div class="bk4hd" style="--c:${TP_STR[cur.id][1]}">${esc(TP_STR[cur.id][0])}${cur.id==='ai'&&aiUi().open&&get('aied',aiUi().open)?'<small>'+esc(get('aied',aiUi().open).name)+'</small>':''}</div><div class="bkbody">${body}</div>`}
  const T={};BK4_ORD.forEach(k=>T[k]=[]);B.forEach(b=>{try{T[b.id]=bk4Turn(b.id,sv)}catch(e){T[b.id]=[]}});
  const X=BK4_ORD.map(id=>B.find(b=>b.id===id)).filter(Boolean).map(b=>{const on=tpStreamOn(b.id),n=bkDays(b);return Object.assign({},b,{on,n,lv:bkLv(n),w:T[b.id].length})});
  const tot=X.reduce((a,b)=>a+b.w,0);
  const chart=`<div class="bk4ch glass" id="bk4top"><p class="eyebrow">Days of stock left · tap a name</p>${X.map(b=>`<div class="bk4r" style="--c:${TP_STR[b.id][1]}"><button type="button" class="bk4tag" data-act="bk4Go" data-id="${b.id}">${esc(TP_STR[b.id][0])}${b.w?`<i>${b.w}</i>`:''}</button><span class="bk4bar${b.on?'':' p'}"><i style="width:${b.n?Math.max(5,Math.min(100,b.n/14*100)):0}%"></i></span><b class="${b.lv}">${b.n} day${b.n===1?'':'s'}${b.on?'':'<small>PAUSED</small>'}</b></div>`).join('')}</div>`;
  const leg=`<div class="bk4lg"><span><i class="you"></i>Your turn</span><span><i class="wait"></i>Mac mini / Claude</span><span><i class="ok"></i>Done</span><span><i class="stuck"></i>Stuck</span></div>`;
  const card=b=>{const sh=bk4Shelf(b.id,sv,plan,G),t=T[b.id],x=b.id==='hs'||b.id==='cr';
    const sw=`<button type="button" class="bksw" role="switch" aria-checked="${b.on}" data-act="tpStreamSw" data-id="${b.id}" aria-label="${esc(TP_STR[b.id][0])} on or off">${b.on?'ON':'PAUSED'}<i></i></button>`;
    return `<section class="bk4c${b.on?'':' off'}" id="bk-${b.id}" style="--c:${TP_STR[b.id][1]}"><div class="bk4h"><b>${esc(TP_STR[b.id][0])}</b>${t.length?`<span class="bk4you">${t.length} your turn</span>`:''}${sw}</div>
     ${b.id==='ai'?`<p class="bk4l">Where every product is</p>${bk4Board()}`:`<p class="bk4l">Workflow</p>${bk4Flow(b.flow[0][1])}`}
     ${t.length?`<p class="bk4l you">Your turn · ${t.length}</p>${t.join('')}`:''}
     <p class="bk4l">In bank · ${sh.length} ready to post${b.n?` · enough until ${esc(bkUntil(b.until))}`:''}</p>${bk4ShelfH(sh)}
     <p class="bkwhy">${esc(b.on?b.why:'Paused: nothing new is made. Finished videos can still be posted.'+(b.id==='ai'&&/stuck/.test(b.why)?' '+b.why:''))}</p>
     <div class="bkbt">${x?`<button type="button" class="btn sm" data-act="tpKindGo" data-id="${b.id==='hs'?'h':'c'}">Cards ›</button>`:`<button type="button" class="btn sm" data-act="tpBankGo" data-id="${b.id}">Full view ›</button>`}</div></section>`};
  return `<div class="bk4big${tot?'':' ok'}"><span>${tot?'Your turn':'Nothing is waiting for you'}</span><b>${tot}</b></div>${chart}${leg}${X.map(card).join('')}`}

/* ---------- What won: bergambar (pemenang, bar views, A lawan B) ---------- */
function trWonBox(){if(!S.trials.length)return '';const td=ymd(nowMY()),from=addDays(td,-21);const L=[];
  trPlan().forEach(o=>{if(o.k==='feed90'||!o.posted||o.date<from||!trKnown(o.t,o.k))return;L.push({o,v:trViews(o.t,o.k),a:o.k==='zoom'})});
  const learn='';
  if(L.length<2)return `<p class="tpday" id="trwon" style="margin-top:14px">What won</p><div class="card glass tpc tr"><p class="meta" style="margin:0">Not enough views yet. Views are read every Sunday night; the chart appears after at least 2 posted trials have views.</p></div>${learn}`;
  L.sort((x,y)=>y.v-x.v);const avg=Math.round(L.reduce((a,x)=>a+x.v,0)/L.length),max=Math.max(1,L[0].v),w=L[0];
  const av=f=>{const X=L.filter(f);return X.length?Math.round(X.reduce((a,x)=>a+x.v,0)/X.length):null};const A0=av(x=>x.a),B0=av(x=>!x.a);
  const nf=n=>Number(n).toLocaleString('en');const bar=(t,s,v,c)=>`<div class="wbar ${c||''}"><span>${esc(t)}${s?`<small>${esc(s)}</small>`:''}</span><b>${nf(v)}</b><i style="width:${Math.max(2,Math.round(v/max*100))}%"></i></div>`;
  const tl=x=>trTitle2(x.o.t),sb=x=>(TR_TAG[x.o.k]||'').replace('Trial ','')+' · @'+x.o.acc;
  return `<p class="tpday" id="trwon" style="margin-top:14px">What won · last 3 weeks · ${L.length} trials with views</p>
   <div class="card glass tpc tr wonc"><div class="wonh"><small>🏆 Winner</small><b>${esc(tl(w))}</b><span>${nf(w.v)} views · ${avg?(w.v/avg).toFixed(1):'–'}× the average · ${esc(sb(w))}</span></div>
    <div class="wbars">${L.slice(0,5).map((x,i)=>bar(tl(x),sb(x),x.v,i?'':'win')).join('')}${bar('Average of '+L.length+' trials','',avg,'avg')}</div>
    <div class="wduo"><div><b>${A0==null?'–':nf(A0)}</b>A · Zoom, average</div><div><b>${B0==null?'–':nf(B0)}</b>B / C · new hook, average</div></div>
    <p class="bkwhy">${A0!=null&&B0!=null?(A0>B0?'Zoom versions are doing better than new-hook versions.':B0>A0?'New-hook versions are doing better than Zoom versions.':'Zoom and new-hook versions are level.'):'Only one type has views so far.'} Lowest: ${esc(tl(L[L.length-1]))} (${nf(L[L.length-1].v)}).</p></div>${learn}`}

/* ---------- 11 Dis 2026 (Mira lulus lakaran 5, artifact 9xtJYWVsBPpFqYQv99JNeL): To Post baru ----------
   All = SEMUA kad sebagai baris kecil (gaya baris Schedule, tekan = versi posting tpVid), disusun ikut hari.
   Jalur kiri = jenis video, gambar bulat = akaun, pil = status, petak TT / IG / FB / SV hijau bila dah ditanda.
   Tab miracikcit / miracikcitjuga = grid IG (3 lajur, 3:4, terbaru di atas) + baris akaun tu.
   Grid: tekan lama lalu lepas = pergi ke kad; tekan lama lalu seret = tukar giliran (slot masa kekal, video bergilir, status jadi Tetap, schMany).
   Berkunci (tak boleh seret): dah ada tick / Scheduled / Posted, Photo posts. IG hard sell slot @miracikcit yang tumpang slot @miracikcitjuga (schedX) BOLEH diseret: IG + FB sahaja pindah (xd / xt + xpin), TikTok kekal di slot @miracikcit.
   Trial TAK masuk grid (Mira). Schedule (tpSchedule) TAK diubah. */
const TPM_K=[['h','Hard sell'],['c','Creative'],['p','POV'],['ai','Video AI']];
const tpAT=()=>ui.tpAT==='m'||ui.tpAT==='j'||(ui.tpAT==='b'&&bdOn())?ui.tpAT:'';
const tpATn=a=>a==='j'?'miracikcitjuga':a==='b'?BONDA:'miracikcit';
A.tpAT=el=>{ui.tpAT=el.dataset.id||'';ui.tpGridAll=0;render(true)};
A.tpFO=()=>{ui.tpFO=!ui.tpFO;if(!ui.tpFO)ui.tpPF='';render(true)};
A.tpGridAll=()=>{ui.tpGridAll=!ui.tpGridAll;render(true)};
function tpMini(o,vid,first){const r=o.r,v=o.v,g=o.g,id='rv-'+r.tab+'-'+r.row,k=tpKind(r,o.f),j=v.acc==='miracikcitjuga',exc=v.status==='Excluded';
  const L=rowRoute(r).filter(p=>!p.none&&p.pl!=='sv'),pa=v.status==='Posted'||tpPostedAll(r),fin=pa||tpDone(r);   /* 15 Dis: Shopee dalam kotak Shopee Video, tak dikira */
  let st=exc?['any','Anytime']:pa?['ok','✓ Posted']:fin?['sch','Scheduled']:v.wait?['any','Waits']:['todo','To schedule'];
  /* 15 Dis 2026 (Lakaran 2 no. 4): baris dalam Finish these = kiraan platform, Settled terus dari baris, Undo 1 minit */
  let sub=esc(tpHook(r)),stH='';
  if(o.fx){const nOn=L.filter(p=>tpOn(r,p.i)).length,lf=L.filter(p=>!tpOn(r,p.i)).map(p=>p.x?p.l+' juga':p.pl==='sv'?'Shopee':p.l);
    sub=L.filter(p=>tpOn(r,p.i)).map(p=>esc(TP_SH[p.pl])+' ✓').join(' ')+(lf.length?' · left: '+esc(lf.join(', ')):' · all done');
    stH=justSettled(r)?`<span class="tyst ok">✓ Settled</span>`:!isSettled(r)&&!lf.length?`<button type="button" class="tyst fxset" data-act="settle" data-id="${esc(rmKey(r))}">Settled</button>`:'';
    if(!stH)st=['sch',nOn+' of '+L.length]}
  const lk=g.shopee?'':g.tab==='PRODUCTS'?(first?`<div class="btns tpm-lk"><input class="inp" id="rs-${g.start}" data-lk="${g.start}|s" placeholder="Paste Shopee link here" inputmode="url"><button class="btn solid shopee" data-act="lkSave" data-id="${g.start}">Save</button></div>`:`<div class="btns tpm-lk">${lkBtn('','p|'+g.start)}</div>`):`<div class="btns tpm-lk">${lkBtn('','n|'+rmKey(r))}</div>`;
  const all=first&&o.gk&&o.gk.length>1?`<div class="btns tpm-lk tpm-all">${chk(o.gk.every(x=>(get('readymeta',x)||{}).settled),'settleG',o.gk.join(','),'Settled · all '+o.gk.length+' videos of '+esc(g.name))}</div>`:'';
  return `<details class="tyr tpm tpc k-${k[0]}${fin?' fin':''}"${first?` id="rg-${g.tab}-${g.start}"`:''} data-td="${id}" data-q="${esc((g.name+' '+tpHook(r)).toLowerCase())}"${(ui.tdO||{})[id]?' open':''}><summary>${o.t||v.time?tpTm(o.t||v.time):'<span class="tyt">–</span>'}<span class="tym"><b>${v.acc?`<img class="tpm-a ${accK(v.acc)}" src="icons/acc-${accK(v.acc)}.jpg" alt="${esc(v.acc)}" width="16" height="16">`:''}${esc(g.name)}${r.vid?' · VID '+esc(r.vid):''}</b><span>${tpTag(k)}${sub}</span></span><span class="tpm-r">${stH||`<span class="tyst ${st[0]}">${st[1]}</span>`}<span class="tpm-pd">${L.map(p=>`<i class="${tpOn(r,p.i)?'d':''}" style="--ac:${ACC_CL[p.a]||'#DDD2C8'}" title="${esc(p.a||'')}">${TP_SH[p.pl]}</i>`).join('')}</span></span></summary>${fin&&pa?`<p class="tynote">All platforms posted. Press Settled when you are done with this video.</p>`:''}${vid(o)}${lk}${all}</details>`}
function tpMiniList(O,vid,day){const seen=new Set(),by=new Map(),key=o=>o.d+'|'+(o.t||o.v.time||'')+'|'+(o.v.acc||'');
  O.forEach(o=>{o.d=day||(o.v.status==='Excluded'?'~x':o.v.date||'~')});
  O.slice().sort((a,b)=>key(a).localeCompare(key(b))).forEach(o=>{if(!by.has(o.d))by.set(o.d,[]);by.get(o.d).push(o)});
  return [...by].map(([d,L])=>`<section class="tpdg">${day?'':`<p class="tpday">${d==='~x'?'Post anytime · not counted':d==='~'?(L.every(o=>o.v.wait)?'Waits for the main video':'No slot yet'):esc(tpDayLbl(d))} · ${L.length}</p>`}<div class="tpmbox">${L.map(o=>{const f1=!seen.has(o.g);seen.add(o.g);return tpMini(o,vid,f1)}).join('')}</div></section>`).join('')}
/* boleh diseret dalam grid IG akaun `acc`? */
const tpgMov=(r,v,acc,td)=>!!(v&&v.acc===acc&&v.date&&v.time&&v.date>=td&&/^(auto|tetap|)$/i.test(v.status||'')&&!postStarted(r)&&!schedXNeed(r,v));
/* IG / FB hard sell slot @miracikcit yang tumpang slot @miracikcitjuga: boleh diseret selagi belum ada tick dan belum dibekukan oleh tick */
/* Fasa 4 (11 Dis 2026, Mira): Photo post dalam grid boleh diseret dan bertukar tempat dengan video; slot masa ikut tempat baru. Unit yang ada tick Scheduled = berkunci. */
const ppgKey=p=>'pp:'+p.p.id+'|'+p.i;
const ppgMov=(p,td)=>!!(p&&p.date&&p.date>=td&&p.st!=='done'&&!(p.u.rows||[]).some(r=>r.ok));
const tpPSave=L=>{const by={};L.forEach(o=>{(by[o.id]=by[o.id]||[]).push(o)});Object.keys(by).forEach(id=>{const p=get('photos',id);if(!p)return;const units=(p.units||[]).map(u=>Object.assign({},u));by[id].forEach(o=>{if(units[o.i])Object.assign(units[o.i],{date:o.date,time:o.time,acc:o.acc,fixed:o.fixed,gp:o.gp?1:0})});ppSave(Object.assign({},p,{units}))})};
const tpgMovX=(r,v,x,td)=>!!(x&&x.date&&x.time&&!x.fix&&x.date>=td&&/^(auto|tetap|)$/i.test(v.status||'')&&!postStarted(r));
function tpGrid(a,O,X){const acc=tpATn(a),td=ymd(nowMY()),T=[];
  const pv=(r,d,t)=>{const p=ui.tpPrev&&ui.tpPrev.get(schKey(r));return p?{d:p[0],t:p[1]}:{d,t}};   /* giliran baru ditunjuk terus sementara Sheet ditulis */
  O.forEach(o=>{const r=o.r,v=o.v;if(v.status==='Excluded')return;
    if(schedXNeed(r,v)){const x=X.get(schKey(r));if(a==='j'&&x&&x.date)T.push(Object.assign({o,x:1,mov:tpgMovX(r,v,x,td)},pv(r,x.date,x.time||'')));return}
    if(v.acc===acc&&v.date)T.push(Object.assign({o,mov:tpgMov(r,v,acc,td)},pv(r,v.date,v.time||'')))});
  (typeof ppPlanC==='function'?ppPlanC():[]).forEach(p=>{if(p.date&&p.acc===acc&&(p.u.rows||[]).some(x=>x.p==='ig')){const q=ui.tpPrev&&ui.tpPrev.get(ppgKey(p));T.push({pp:p,d:q?q[0]:p.date,t:q?q[1]:(p.time||''),mov:ppgMov(p,td)})}});
  T.sort((x,y)=>(y.d+y.t).localeCompare(x.d+x.t));
  const nMov=T.filter(x=>x.mov).length,cut=!ui.tpGridAll&&T.length>12,show=cut?T.slice(0,12):T;
  const when=x=>esc(bk4Day(x.d)+(x.t?' · '+timeLbl(x.t):''));
  const tile=x=>{if(x.pp){const p=x.pp.p;return `<button type="button" class="igt k-ph${x.mov?'':' lock'}" data-k="${esc(ppgKey(x.pp))}" data-id="pp-${esc(p.id)}-${x.pp.i}" data-pp="${esc(x.d)}"${x.mov?' data-mov="1"':''} aria-label="Photo post ${esc(p.title||'')}, ${when(x)}${x.mov?'':', locked'}">${p.th?`<img src="${p.th}" alt="" draggable="false">`:''}<b>${esc(p.title||'Photo post')}</b><i class="igk"></i><span class="igd">${x.mov?'':'🔒 '}${when(x)}</span></button>`}
    const r=x.o.r,k=x.o.k,nm=x.o.g.name+(r.vid?' · '+r.vid:''),f=x.o.f;
    return `<button type="button" class="igt k-${k}${x.mov?'':' lock'}" data-k="${esc(schKey(r))}" data-id="rv-${r.tab}-${r.row}"${x.mov?' data-mov="1"':''} aria-label="${esc(nm)}, ${when(x)}${x.mov?'':', locked'}">${f&&f.drive?bk4Img(f.drive).replace('<img ','<img draggable="false" '):''}<b>${esc(nm)}</b><i class="igk"></i><span class="igd">${x.mov?'':'🔒 '}${when(x)}</span></button>`};
  const undo=ui.tpUndo&&ui.tpUndo.a===a&&Date.now()-ui.tpUndo.at<6e5&&!schedBusy;
  return `<div class="igbox ${a}" id="tpig"><div class="ighd">${tpAcc(acc,1)}<span class="tyw">IG grid</span><span class="tyn">${nMov} can move</span></div>
   ${schedBusy?`<div class="igbusy">${ldr((schedProg&&schedProg.txt)||'Updating schedule',schedProg&&schedProg.pct)}</div>`:''}
   ${T.length?`<div class="iggrid">${show.map(tile).join('')}</div>`:`<p class="meta" style="padding:10px">Nothing going to IG @${acc} yet.</p>`}
   <div class="igft"><span>Hold a tile, then let go = open its card. Hold and drag = change the order. 🔒 = already scheduled or fixed.</span><span class="igbt">${undo?`<button type="button" class="btn sm" data-act="tpUndo">Undo last move</button>`:''}${T.length>12?`<button type="button" class="btn sm" data-act="tpGridAll">${cut?'Show all '+T.length:'Show less'}</button>`:''}</span></div></div>`}
/* semua bahagian To Post untuk V.ready (ready.js): chips, grid, list, kiraan */
function tpPostView(sv,plan,X,groups,day,vid){const at=day?'':tpAT(),pf=day?'':(TPM_K.some(x=>x[0]===ui.tpPF)?ui.tpPF:'');
  const O=groups.flatMap(x=>x.rows.map(({r})=>{const v=plan.get(schKey(r))||{},f=rowFile(r,sv);return {r,g:x.g,v,f,k:tpKind(r,f)[0],gk:x.rows.map(y=>rmKey(y.r)),t:day?tpRowOnDay(r,day,plan,X):''}}));
  const nA=a=>O.filter(o=>o.v.acc===tpATn(a)).length;
  const L=day?O.filter(o=>o.t):O.filter(o=>(!at||o.v.acc===tpATn(at))&&(!pf||o.k===pf));
  const fo=ui.tpFO||pf;
  /* 15 Dis 2026 (Mira): Bonda sebaris dengan pill lain, tiada ruang kosong. 4 akaun = pill dua tingkat (nama atas, bilangan bawah), semua pill isi baris */
  const chips=`<div class="tpchips2 tpat${bdOn()?' w4':''}">${[['','All',O.length],['m','miracikcit',nA('m')],['j','miracikcitjuga',nA('j')]].concat(bdOn()?[['b','Bonda',nA('b')]]:[]).map(([k,l,n])=>`<button type="button" class="tpf${k?' '+k:''}" data-act="tpAT" data-id="${k}" aria-pressed="${at===k}" aria-label="${l}, ${n} videos">${k?`<img src="icons/acc-${k}.jpg" alt="" width="18" height="18">`:''}<span class="tpfn"><b>${l}</b><small>${n}</small></span></button>`).join('')}<button type="button" class="tpf tpfo" data-act="tpFO" aria-pressed="${!!fo}" aria-label="Filter by video type">${fo?'✕':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 5h16l-6 8v6l-4-2v-4z"/></svg>'}</button></div>`
    +(fo?`<div class="tpchips2">${TPM_K.map(([k,l])=>`<button type="button" class="tpf fk k-${k}" data-act="tpPF" data-id="${pf===k?'':k}" aria-pressed="${pf===k}">${l}</button>`).join('')}</div>`:'');
  /* 11 Dis 2026 (Mira): New videos = video siap render dari Editor dalam 2 hari lepas, baris sama gaya kad; lepas 2 hari hilang sendiri */
  /* 15 Dis 2026 (Mira, Lakaran 2 no. 4): Finish these = kad dah ada tick tapi belum Settled (+ baru Settled 1 minit). Di atas sekali, semua akaun, sampai Mira tekan Settled */
  const FN=day?[]:O.filter(o=>rowStarted(o.r)||justSettled(o.r)).sort((x,y)=>(x.v.date||'9').localeCompare(y.v.date||'9')),fnS=new Set(FN.map(o=>o.r));
  const fin=FN.length?`<section class="tpdg tpfin" id="tpfin"><p class="tpday">Finish these · ${FN.filter(o=>!justSettled(o.r)).length}</p><p class="tpfinn">Dah mula post tapi belum Settled. Post platform yang tinggal, kemudian tekan Settled.</p><div class="tpmbox">${FN.map(o=>tpMini(Object.assign({},o,{fx:1}),vid,0)).join('')}</div></section>`:'';
  const NW=day?[]:O.filter(o=>!fnS.has(o.r)&&o.f&&o.f.mtime&&Date.now()-o.f.mtime<2*864e5&&o.v.status!=='Excluded').sort((x,y)=>y.f.mtime-x.f.mtime);
  const fresh=NW.length?`<section class="tpdg tpnew2"><p class="tpday">New videos · ${NW.length}</p><div class="tpmbox">${NW.map(o=>tpMini(o,vid,0)).join('')}</div></section>`:'';
  const L2=day?L:L.filter(o=>!fnS.has(o.r));
  const list=L2.length?tpMiniList(L2,vid,day):`<div class="empty">${day?'No posting cards on this day.':at||pf?'No cards here. Press All.':'All videos settled.'}</div>`;
  return {chips,fresh,fin,grid:at&&at!=='b'?tpGrid(at,O,X):'',list,n:L2.length,all:O.length}}
/* seret selesai: a ke tempat b. Slot masa kekal, video yang boleh gerak bergilir.
   Baris akaun sendiri = tarikh Sheet berubah (TikTok + IG + FB ikut, status Tetap). Baris X (hard sell slot @miracikcit) = IG + FB sahaja, simpan readymeta xd / xt + xpin. */
const tpXSave=L=>L.forEach(o=>{const rm=get('readymeta',o.id)||{id:o.id};save('readymeta',Object.assign({},rm,{xd:o.xd,xt:o.xt,xpin:o.xpin}))});
async function tpGridMove(a,b){const at=tpAT();if(!at)return;const acc=tpATn(at),td=ymd(nowMY()),G=parseSheet()||[],plan=schedPlan(G),X=schedX(G,plan),L=[];
  G.forEach(g=>g.rows.forEach(r=>{const v=plan.get(schKey(r));if(!v||isSettled(r))return;
    if(schedXNeed(r,v)){const x=X.get(schKey(r));if(at==='j'&&tpgMovX(r,v,x,td)){const rm=get('readymeta',rmKey(r))||{};L.push({k:schKey(r),x:1,id:rmKey(r),d:x.date,t:x.time,pv:{xd:rm.xd||'',xt:rm.xt||'',xpin:rm.xpin||0}})}return}
    if(tpgMov(r,v,acc,td))L.push({k:schKey(r),d:v.date,t:v.time,st:/^tetap$/i.test(v.status)?'Tetap':'Auto'})}));
  (typeof ppPlanC==='function'?ppPlanC():[]).forEach(p=>{if(p.acc===acc&&(p.u.rows||[]).some(x=>x.p==='ig')&&ppgMov(p,td))L.push({k:ppgKey(p),pp:1,id:p.p.id,i:p.i,d:p.date,t:p.time||'',pv:{date:p.u.date||'',time:p.u.time||'',acc:p.u.acc||'',fixed:!!p.u.fixed,gp:p.u.gp?1:0}})});
  L.sort((x,y)=>(x.d+x.t).localeCompare(y.d+y.t));const slots=L.map(o=>[o.d,o.t]);
  const i=L.findIndex(o=>o.k===a),j=L.findIndex(o=>o.k===b);if(i<0||j<0||i===j)return;
  const m=L.splice(i,1)[0];L.splice(j,0,m);
  const ch=L.map((o,n)=>Object.assign({nd:slots[n][0],nt:slots[n][1]},o)).filter(o=>o.nd!==o.d||o.nt!==o.t);if(!ch.length)return;
  ui.tpPrev=new Map(ch.map(o=>[o.k,[o.nd,o.nt]]));try{
  const xs=ch.filter(o=>o.x),ps=ch.filter(o=>o.pp),ms=ch.filter(o=>!o.x&&!o.pp).map(o=>({k:o.k,date:o.nd,time:o.nt,status:'Tetap',old:{date:o.d,time:o.t,status:o.st}}));
  const msg='Schedule updated · '+ch.length+' post'+(ch.length>1?'s':'')+' moved';
  let pinned=0;const pin=()=>{pinned=1;tpXSave(xs.map(o=>({id:o.id,xd:o.nd,xt:o.nt,xpin:1})));tpPSave(ps.map(o=>({id:o.id,i:o.i,date:o.nd,time:o.nt,acc,fixed:true,gp:1})));dataBump()};
  if(!ms.length)pin();
  else if(!(await schMany(ms,msg,pin))){if(pinned){tpXSave(xs.map(o=>Object.assign({id:o.id},o.pv)));tpPSave(ps.map(o=>Object.assign({id:o.id,i:o.i},o.pv)));dataBump()}ui.tpPrev=null;render(true);return}
  ui.tpUndo={a:at,at:Date.now(),ps:ps.map(o=>Object.assign({id:o.id,i:o.i},o.pv)),xs:xs.map(o=>Object.assign({id:o.id},o.pv)),L:ms.map(o=>({k:o.k,date:o.old.date,time:o.old.time,status:o.old.status,old:{date:o.date,time:o.time}}))};
  ui.tpPrev=null;if(!ms.length)toast(msg);render(true)}finally{if(ui.tpPrev){ui.tpPrev=null;render(true)}}}
A.tpUndo=async()=>{const u=ui.tpUndo;if(!u)return;const ids=new Set((u.xs||[]).map(o=>o.id)),ks=new Set(u.L.map(o=>o.k));
  if((parseSheet()||[]).some(g=>g.rows.some(r=>(ids.has(rmKey(r))||ks.has(schKey(r)))&&postStarted(r)))){ui.tpUndo=null;toast('Cannot undo: one of these videos is already scheduled');render(true);return}
  const uOf=o=>((get('photos',o.id)||{}).units||[])[o.i];
  if((u.ps||[]).some(o=>{const x=uOf(o);return !x||(x.rows||[]).some(r=>r.ok)})){ui.tpUndo=null;toast('Cannot undo: one of these photo posts is already scheduled');render(true);return}
  const now=(u.xs||[]).map(o=>{const rm=get('readymeta',o.id)||{};return {id:o.id,xd:rm.xd||'',xt:rm.xt||'',xpin:rm.xpin||0}}),nowP=(u.ps||[]).map(o=>{const x=uOf(o)||{};return {id:o.id,i:o.i,date:x.date||'',time:x.time||'',acc:x.acc||'',fixed:!!x.fixed,gp:x.gp?1:0}});
  let put=0;const back=()=>{put=1;tpXSave(u.xs||[]);tpPSave(u.ps||[]);dataBump()};
  if(!u.L.length)back();
  else if(!(await schMany(u.L,'Order restored',back))){if(put){tpXSave(now);tpPSave(nowP);dataBump()}render(true);return}
  ui.tpUndo=null;if(!u.L.length)toast('Order restored');render(true)};
function tpGridJump(el){const id=el.dataset.id;
  if(el.dataset.pp){ui.tpSeg='today';ui.tpDay=el.dataset.pp;render(true);window.scrollTo(0,0);setTimeout(()=>tpFlash(document.getElementById(id)),80);return}
  let c=document.getElementById(id);
  if(!c||c.closest('[hidden]')){ui.tpPF='';ui.tpFO=0;ui.tpQ='';render(true);c=document.getElementById(id)}
  if(!c){ui.tpAT='';render(true);c=document.getElementById(id)}
  if(!c){toast('Posting card not found');return}
  const d=c.closest('details');if(d)d.open=true;setTimeout(()=>tpFlash(d||c),40)}
/* tekan lama pada petak grid: lepas = pergi ke kad, seret = alih. Sentuh biasa (gerak sebelum 0.38 s) = skrol macam biasa.
   11 Dis petang (Mira: sangkut masa alih): petak lain beralih terus masa seret (transform sahaja, slot & label masa kekal di tempat),
   hantu ikut jari guna transform + rAF, skrol sendiri dekat tepi skrin, dan pembersihan kukuh (jari kedua, petak dilukis semula, app ke belakang) supaya tak tersangkut. */
(function(){let D=null;
  const reset=d=>{if(d.grid)d.grid.classList.remove('drag');(d.M||[]).forEach((el,n)=>{el.style.transform='';const s=el.querySelector('.igd');if(s)s.textContent=d.lab[n]})};
  const place=()=>{const d=D,ord=d.M.map((_,n)=>n);ord.splice(d.from,1);ord.splice(d.to,0,d.from);
    ord.forEach((m,n)=>{const el=d.M[m],dx=d.R[n].x-d.R[m].x,dy=d.R[n].y-d.R[m].y;
      el.style.transform=(dx||dy?`translate3d(${dx}px,${dy}px,0)`:'')+(el===d.t?' scale(.93)':'');
      const s=el.querySelector('.igd');if(s&&s.textContent!==d.lab[n])s.textContent=d.lab[n]})};
  const end=cancel=>{if(!D)return;const d=D;D=null;clearTimeout(d.tm);cancelAnimationFrame(d.raf);window.plHold=false;
    if(d.g)d.g.remove();d.t.classList.remove('lift');
    const live=d.t.isConnected,drop=!cancel&&live&&d.moved&&d.to!==d.from;
    if(drop)tpGridMove(d.t.dataset.k,d.M[d.to].dataset.k);
    if(d.t.isConnected)reset(d);
    if(typeof renderPending!=='undefined'&&renderPending)setTimeout(()=>{if(renderPending)render()},0);
    if(!cancel&&live&&d.lift&&!d.moved)tpGridJump(d.t)};
  const tick=()=>{if(!D)return;if(!D.t.isConnected){end(1);return}
    if(D.g){const x=D.px,y=D.py,H=innerHeight;
      D.g.style.transform=`translate3d(${x}px,${y}px,0) translate(-50%,-60%) rotate(-3deg) scale(1.05)`;
      const sp=y<110?-Math.min(14,(110-y)/6):y>H-150?Math.min(14,(y-(H-150))/6):0;if(sp)window.scrollBy(0,sp);
      const gr=D.grid.getBoundingClientRect(),rx=x-gr.left-D.ox,ry=y-gr.top-D.oy;
      const n=D.R.findIndex(r=>rx>=r.x-2&&rx<=r.x+r.w+2&&ry>=r.y-2&&ry<=r.y+r.h+2);
      if(n>=0&&n!==D.to){D.to=n;place()}}
    D.raf=requestAnimationFrame(tick)};
  document.addEventListener('pointerdown',e=>{if(D)end(1);const t=e.target.closest&&e.target.closest('.igt');if(!t||e.button>0||e.isPrimary===false)return;
    D={t,x:e.clientX,y:e.clientY,px:e.clientX,py:e.clientY,lift:0,moved:0,g:null,from:-1,to:-1};
    D.tm=setTimeout(()=>{if(!D)return;if(!D.t.isConnected){end(1);return}D.lift=1;window.plHold=true;t.classList.add('lift');D.raf=requestAnimationFrame(tick)},380)});
  document.addEventListener('pointermove',e=>{if(!D||e.isPrimary===false)return;const far=Math.hypot(e.clientX-D.x,e.clientY-D.y);
    if(!D.lift){if(far>9){clearTimeout(D.tm);D=null}return}
    D.px=e.clientX;D.py=e.clientY;
    if(far>7&&!D.moved){if(!D.t.dataset.mov){if(!D.warn){D.warn=1;toast(schedBusy?'Schedule is updating':'This one is locked')}return}
      if(schedBusy){if(!D.warn){D.warn=1;toast('Schedule is updating')}return}
      const grid=D.t.closest('.iggrid');if(!grid)return;
      D.grid=grid;D.M=[...grid.querySelectorAll('.igt[data-mov]')];D.from=D.to=D.M.indexOf(D.t);
      const inG=D.t.offsetParent===grid;D.ox=0;D.oy=0;
      D.R=D.M.map(el=>({x:el.offsetLeft-(inG?0:grid.offsetLeft),y:el.offsetTop-(inG?0:grid.offsetTop),w:el.offsetWidth,h:el.offsetHeight}));
      D.lab=D.M.map(el=>(el.querySelector('.igd')||{}).textContent||'');
      D.g=D.t.cloneNode(true);D.g.className=D.t.className.replace('lift','')+' igghost';D.g.style.width=D.t.offsetWidth+'px';
      D.g.style.transform=`translate3d(${D.px}px,${D.py}px,0) translate(-50%,-60%) rotate(-3deg) scale(1.05)`;document.body.appendChild(D.g);
      grid.classList.add('drag');D.moved=1}});
  document.addEventListener('pointerup',e=>{if(e.isPrimary!==false)end(0)});document.addEventListener('pointercancel',()=>end(1));
  document.addEventListener('touchend',e=>{if(D&&D.lift&&!e.touches.length)setTimeout(()=>end(0),60)});
  document.addEventListener('touchcancel',()=>setTimeout(()=>end(1),60));
  window.addEventListener('blur',()=>end(1));document.addEventListener('visibilitychange',()=>{if(document.hidden)end(1)});
  document.addEventListener('touchmove',e=>{if(D&&D.lift)e.preventDefault()},{passive:false});
  document.addEventListener('contextmenu',e=>{if(e.target.closest&&e.target.closest('.igt'))e.preventDefault()})})();
