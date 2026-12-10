/* ---------- To Publish: Overview · Schedule · Approval · Bank · To Post (10 Dis 2026, Mira "Yes build" lakaran 2 https://claude.ai/artifact/NF1E1M8Z42mVE3xRHmDtYK) ----------
   Id segmen kekal (plan / today / bank / cards) supaya lompatan lama (Home, To Do) masih jalan; label English baru.
   Overview = grid 14 hari (tarikh = Schedule hari tu, petak = kad posting video tu) + bar scheduled / not scheduled / posted + papan posts by platform.
   Schedule = 7 hari di atas, senarai post hari yang ditekan (To schedule / Scheduled), "To schedule only". Stories / YouTube / Trial hanya hari ni.
   Approval = semua yang tunggu OK Mira, paling lama di atas. Bank = stok setiap aliran + suis ON / OFF (doc tpbank/on; Trial = Start / Stop posting, Stories = auto).
   To Post = kad posting + carian + cip akaun / jenis. 0 token. */
const TP_SEGS=[['plan','Overview'],['today','Schedule'],['approval','Approval'],['bank','Bank'],['cards','To Post']];
const tpSegGet=()=>TP_SEGS.some(s=>s[0]===ui.tpSeg)?ui.tpSeg:'plan';
A.tpSeg=el=>{const k=el.dataset.id;ui.tpSeg=k;ui.tpBank='';if(k==='cards')ui.tpCardDay='';if(k==='approval')ui.tpApF='';if(k==='today')ui.tpDay='';render(true);window.scrollTo(0,0)};
A.tpBankGo=el=>{ui.tpSeg='bank';ui.tpBank=el.dataset.id||'';render(true);window.scrollTo(0,0)};
/* akaun = gambar profil + nama (coklat = miracikcit, maroon = miracikcitjuga) */
const tpAcc=(a,big)=>{const j=a==='miracikcitjuga';return `<span class="tpac ${j?'j':'m'}${big?' big':''}"><img src="icons/acc-${j?'j':'m'}.jpg" alt="" width="18" height="18">${esc(a||'no account')}</span>`};
const tpIsPov=(r,f)=>isPovRow(r)||!!(f&&(S.pov||[]).some(d=>d.final&&d.final===f.name));
const tpKind=(r,f)=>isAiRow(r)?['ai','VIDEO AI']:r.tab==='NON'?(tpIsPov(r,f)?['p','POV']:['c','CREATIVE']):['h','HARD SELL'];
const tpTag=k=>`<i class="tptg ${k[0]}">${k[1]}</i>`;
const tpHook=r=>noEmoji(String(r.caption||'').split('\n')[0]).trim()||String((r.group||{}).name||'');
const tpPostedAll=r=>{const L=rowRoute(r).filter(p=>!p.none);return L.length>0&&L.every(p=>r.posted[p.i])};
function tpSegBar(n){return `<div class="tpseg five" role="tablist">${TP_SEGS.map(([k,l])=>`<button type="button" role="tab" aria-selected="${tpSegGet()===k}" data-act="tpSeg" data-id="${k}">${l}${n[k]?`<span class="tpsn${n[k+'Red']?' red':''}">${n[k]}</span>`:''}</button>`).join('')}</div>`}
/* buka segmen yang ada kad `id` (Do Now, lompat dari Home / jadual). Pulang true kalau segmen ditukar */
function tpSegFor(id){id=String(id||'');
  const seg=/^(tpboard|tp14)/.test(id)?'plan':/^(trbox|trg-|trv-|trbank|trwon|trlearn|stc-)/.test(id)?'bank':/^(tpd-|pp-|trt-|trtoday|yttoday|sttoday|st-)/.test(id)?'today':/^ap-/.test(id)?'approval':/^rg-/.test(id)?'cards':/^rv-/.test(id)?(tpTodayHas(id)?'today':'cards'):'';
  if(!seg)return false;const bank=seg==='bank'?(/^stc-/.test(id)?'st':'tr'):'';const ch=tpSegGet()!==seg||(ui.tpBank||'')!==bank;ui.tpSeg=seg;ui.tpBank=bank;
  if(seg==='today'){ui.tpDay=/^tpd-/.test(id)?id.slice(4):'';(ui.tdO=ui.tdO||{})[id]=true}return ch}
function tpTodayHas(id){try{const G=parseSheet()||[],plan=schedPlan(G),td=ymd(new Date());return G.some(g=>g.rows.some(r=>'rv-'+r.tab+'-'+r.row===id&&(plan.get(schKey(r))||{}).date===td))}catch(e){return false}}

/* ---------- Suis aliran (Bank). OFF = Claude berhenti buat video baru aliran tu + slot kosongnya tak merah; video siap kekal boleh dipost (Mira 10 Dis).
   Trial guna Start / Stop posting sedia ada, Stories guna auto Stories sedia ada (jangan buat dua). Lain: doc tpbank/on {pv,yt,ai,hs,cr: false = OFF},
   dibaca juga oleh Mac mini (pov.py, flowbot.py, musenight.py, ytmeta.py). */
const TP_STR={pv:['POV','#B8862A'],yt:['YouTube','#B53A32'],st:['Stories','#CF7636'],ai:['Video AI','#4E8C94'],hs:['Hard sell','#9A4F5D'],cr:['Creative','#5E8A66'],tr:['Trial','#5B45C4']};
const tpStrTag=k=>`<i class="bktg" style="--c:${TP_STR[k][1]}">${TP_STR[k][0]}</i>`;
const tpOnDoc=()=>(S.tpbank||[]).find(x=>x.id==='on')||{id:'on'};
function tpStreamOn(k){if(k==='tr')return typeof trOff==='function'?!trOff():true;if(k==='st')return typeof stAuto==='function'?stAuto():true;return tpOnDoc()[k]!==false}
const tpSlotOff=k=>!tpStreamOn(k==='C'?'cr':'hs');
A.tpStreamSw=el=>{const k=el.dataset.id;if(k==='tr'){A.trPostSw();return}if(k==='st'){A.stAutoT();return}
  const on=!tpStreamOn(k),go=()=>{save('tpbank',Object.assign({},tpOnDoc(),{id:'on',[k]:on}));toast(TP_STR[k][0]+(on?' is ON again':' is OFF: no new videos, finished ones can still be posted'))};
  if(on)go();else confirmBox('Switch '+TP_STR[k][0]+' OFF? Claude stops making new videos for it and its empty slots stop showing red. Videos already finished stay and can still be posted.',go,'Switch OFF')};

/* ---------- SCHEDULE: senarai post satu hari ---------- */
function tpDayData(G,plan,d){const slots=schedSlots(d),sv=sheetView();const out={};
  SCHED_ACC.forEach(a=>{out[a]={rows:[],done:0,total:0}});
  G.forEach(g=>g.rows.forEach(r=>{const v=plan.get(schKey(r));if(!v||v.date!==d||v.status==='Excluded'||!out[v.acc])return;const fin=v.status==='Posted'||tpDone(r);
    out[v.acc].rows.push({r,v,g,fin,pa:v.status==='Posted'||tpPostedAll(r),f:sv?rowFile(r,sv):null})}));
  SCHED_ACC.forEach(a=>{const o=out[a];const used=new Set(o.rows.map(x=>x.v.time));
    slots.filter(s=>s.a===a&&!used.has(s.t)).forEach(s=>o.rows.push({empty:1,v:{time:s.t},k:s.k}));
    o.rows.sort((x,y)=>String(x.v.time||'').localeCompare(String(y.v.time||'')));o.total=o.rows.filter(x=>!x.empty||!tpSlotOff(x.k)).length;o.done=o.rows.filter(x=>x.fin).length});
  return out}
const tpTodayData=(G,plan)=>tpDayData(G,plan,ymd(new Date()));
const tpTm=t=>{const m=String(timeLbl(t)).match(/^(.*?)(am|pm)$/)||[0,timeLbl(t)||'–',''];return `<span class="tyt">${m[1]}<small>${m[2].toUpperCase()}</small></span>`};
const tpSchSel=()=>{const t=ymd(new Date());return ui.tpDay&&ui.tpDay>=t&&ui.tpDay<=addDays(t,13)?ui.tpDay:t};
A.tpTodo=el=>{ui.tpTodo=el.dataset.id==='1';render(true)};
function tpSchedule(sv,plan,G,vid){const td=ymd(new Date()),d=tpSchSel(),off=dayDiff(td,d)>=7?7:0,D=tpDayData(G,plan,d),todo=!!ui.tpTodo;ui.tdO=ui.tdO||{};
  const left=SCHED_ACC.reduce((n,a)=>n+D[a].rows.filter(o=>!o.empty&&!o.fin).length,0);
  const row=o=>{if(o.empty){if(todo)return '';const of=tpSlotOff(o.k);return `<div class="tyr emp${of?' off':''}">${tpTm(o.v.time)}<span class="tym"><b>${of?'Free slot':'Empty slot'}</b><span>${of?(o.k==='C'?'Creative':'Hard sell')+' is OFF in Bank':'needs '+(o.k==='C'?'a creative':'a hard sell')+' video'}</span></span></div>`}
    if(todo&&o.fin)return '';const r=o.r,id='rv-'+r.tab+'-'+r.row,k=tpKind(r,o.f);
    const sm=`${tpTm(o.v.time)}<span class="tym"><b>${esc(o.g.name)}${r.vid?' · VID '+esc(r.vid):''}</b><span>${tpTag(k)}${esc(tpHook(r))}</span></span><span class="tyst ${o.fin?'ok':'todo'}">${o.pa?'✓ Posted':o.fin?'✓ Scheduled':'To schedule'}</span>`;
    const open=!!ui.tdO[id];
    return `<details class="tyr k-${k[0]}${o.fin?' fin':''}" data-td="${id}"${open?' open':''}><summary>${sm}</summary>${o.fin&&o.pa?`<p class="tynote">All platforms posted. Press Settled when you are done with this video.</p>`:''}${vid(o)}</details>`};
  const box=a=>{const o=D[a],L=o.rows.filter(x=>!x.empty&&!x.fin).length,h=o.rows.map(row).join('');return `<div class="tybox ${a==='miracikcitjuga'?'j':'m'}"><div class="tygh">${tpAcc(a,1)}<span class="tyw">${a==='miracikcitjuga'?'hard sell · Video AI':'hard sell · creative · POV'}</span><span class="tyn${L?'':' ok'}">${L?L+' left':'Done ✓'}</span></div>${h||`<div class="tyr emp done"><span class="tym"><b>${o.rows.length?'Nothing left to schedule here':'No slots on this day'}</b></span></div>`}</div>`};
  const isT=d===td,ph=typeof ppPlanC==='function'?ppPlanC():[],phD=ph.filter(o=>o.date===d);
  const phH=phD.length&&typeof ppCard==='function'?`<div class="tybox pp"><div class="tygh"><span class="tpac pph">Photo posts</span><span class="tyw">carousel / photo</span><span class="tyn">${phD.length}</span></div><div class="pp-list typp">${phD.map(ppCard).join('')}</div></div>`:'';
  const ext=isT?(typeof stTodayBox==='function'?stTodayBox():'')+(typeof ytToday==='function'?ytToday(sv):'')+(typeof trToday==='function'?trToday():''):'';
  return `<div class="tpcal glass"><div class="tpgrid">${tpCal(plan,G,'tpDay',d,off)}</div></div>
   <div class="tyday"><b>${esc(tpDayLbl(d))}</b><span class="${left?'':'ok'}">${left?left+' to schedule':'All scheduled ✓'}</span></div>
   <div class="tptog"><button type="button" class="tpf" data-act="tpTodo" data-id="0" aria-pressed="${!todo}">All</button><button type="button" class="tpf" data-act="tpTodo" data-id="1" aria-pressed="${todo}">To schedule only</button></div>
   ${box('miracikcit')}${box('miracikcitjuga')}${ext}${phH}${typeof ppWait==='function'?ppWait(ph):''}`}
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&d.dataset.td)(ui.tdO=ui.tdO||{})[d.dataset.td]=d.open},true);

/* ---------- OVERVIEW: 14 hari, satu petak setiap slot ---------- */
function tpPlan14(plan,G){const td=ymd(new Date()),sv=sheetView(),W=schedWarn(plan,G);const by={};
  G.forEach(g=>g.rows.forEach(r=>{const v=plan.get(schKey(r));if(!v||!v.date||v.status==='Excluded')return;(by[v.date+'|'+v.acc]=by[v.date+'|'+v.acc]||[]).push({r,v})}));
  const yt={};(S.ytplan||[]).forEach(y=>{if(!y.skip&&y.date&&(y.done||(typeof ytOk==='function'&&ytOk(y))))yt[y.date]=y.done?2:1});
  const ytOn=tpStreamOn('yt');let fill=0,tot=0;const c={s:0,n:0,f:0};
  const rows=Array.from({length:14},(_,i)=>{const d=addDays(td,i),x=new Date(d+'T00:00:00'),sl=schedSlots(d);
    const acc=a=>{const L=(by[d+'|'+a]||[]).slice(),S0=sl.filter(s=>s.a===a);const n=Math.max(4,S0.length,L.length);
      return Array.from({length:n},(_,j)=>{const s=S0[j];let o=s?L.find(q=>q.v.time===s.t):null;if(o)L.splice(L.indexOf(o),1);else if(!s&&L.length)o=L.shift();
        if(!s&&!o)return '<i class="k14 x"></i>';
        if(!o){if(tpSlotOff(s.k))return `<i class="k14 e off" title="Free ${timeLbl(s.t)} (OFF)"></i>`;tot++;return `<i class="k14 e" title="Empty ${timeLbl(s.t)}"></i>`}
        tot++;fill++;const k=tpKind(o.r,sv?rowFile(o.r,sv):null),pa=o.v.status==='Posted'||tpPostedAll(o.r),sc=!pa&&tpDone(o.r);c[pa?'f':sc?'s':'n']++;
        if(pa&&isSettled(o.r))return `<i class="k14 ${k[0]} fin" title="${esc(k[1]+' · '+o.r.group.name)}, posted">✓</i>`;
        return `<button type="button" class="k14 ${k[0]}${pa?' fin':sc?' sch':''}" data-act="tpSq" data-id="rv-${o.r.tab}-${o.r.row}" aria-label="${esc(k[1]+' · '+o.r.group.name+(pa?', posted':sc?', scheduled':', not scheduled yet'))}">${pa?'✓':({h:'H',c:'C',p:'P',ai:'A'})[k[0]]}</button>`}).join('')};
    const yc=yt[d]?`<i class="k14 y${yt[d]===2?' fin':' sch'}">${yt[d]===2?'✓':'Y'}</i>`:`<i class="k14 e${ytOn?'':' off'}"></i>`;
    return `<div class="p14r${i===0?' today':''}"><button type="button" class="p14d" data-act="tp14Go" data-id="${d}" aria-label="Schedule for ${esc(tpDayLbl(d))}"><small>${TP_DOW[x.getDay()]}</small><b>${x.getDate()}</b></button><span class="p14g">${acc('miracikcit')}</span><span class="p14g">${acc('miracikcitjuga')}</span>${yc}</div>`}).join('');
  const dl=d=>d?esc(tpDayLbl(d).replace(/^.*· /,'')):'today',T=Math.max(1,c.s+c.n+c.f);
  return `<div class="tysum four"><div class="${fill>=tot?'ok':''}"><b>${fill}/${tot}</b>slots filled</div><div class="${W.hsUntil?'':'bad'}"><b>${W.hsUntil?dl(W.hsUntil):'short'}</b>hard sell until</div><div class="${W.creUntil?'':'bad'}"><b>${W.creUntil?dl(W.creUntil):'short'}</b>creative until</div><div class="${tot-fill?'bad':'ok'}"><b>${tot-fill}</b>empty slots</div></div>
   <div class="p14bar glass"><div class="p14prog"><i class="ps" style="flex:${c.s}"></i><i class="pn" style="flex:${c.n}"></i><i class="pf" style="flex:${c.f}"></i></div><div class="p14pl"><span><b class="ps">${c.s}</b> scheduled</span><span><b>${c.n}</b> not scheduled yet</span><span><b class="pf">${c.f}</b> posted</span></div></div>
   <div class="p14 glass" id="tp14"><div class="p14r hd"><span></span><span class="p14g">${tpAcc('miracikcit')}</span><span class="p14g">${tpAcc('miracikcitjuga')}</span><span class="p14y">YT</span></div>${rows}</div>
   <div class="p14leg"><span><i class="k14 h sch">H</i>Scheduled</span><span><i class="k14 h">H</i>Not scheduled yet</span><span><i class="k14 h fin">✓</i>Posted</span><span><i class="k14 e"></i>Empty slot</span></div>
   <div class="p14leg"><span><i class="k14 h sch"></i>Hard sell</span><span><i class="k14 c sch"></i>Creative</span><span><i class="k14 p sch"></i>POV</span><span><i class="k14 ai sch"></i>Video AI</span><span><i class="k14 y sch"></i>YouTube</span></div>`}
/* tekan tarikh = Schedule hari tu; tekan petak = kad posting video tu dalam To Post */
A.tp14Go=el=>{ui.tpSeg='today';ui.tpDay=el.dataset.id;render(true);window.scrollTo(0,0)};
A.tpSq=el=>{const id=el.dataset.id;ui.tpSeg='cards';ui.tpCardDay='';ui.tpQ='';ui.tpPF='';render(true);
  setTimeout(()=>{const c=document.getElementById(id);if(c){let d=c.parentElement;while(d){if(d.tagName==='DETAILS')d.open=true;d=d.parentElement}tpFlash(c)}else toast('Posting card not found')},60)};
A.tpCardDay=el=>{ui.tpCardDay=el.dataset.id||'';render(true);window.scrollTo(0,0)};
/* video yang ada post pada hari d: tarikh utama (TikTok / akaun asal) atau IG + FB di @miracikcitjuga (schedX) */
function tpRowOnDay(r,d,plan,X){const v=plan.get(schKey(r));if(!v||v.status==='Excluded')return '';if(v.date===d)return v.time||'00:00';const x=X.get(schKey(r));return x&&x.date===d?(x.time||'00:00'):''}
function tpCardDayBar(d,n){const td=ymd(new Date()),pv=addDays(d,-1),nx=addDays(d,1);
  return `<div class="tpcdb"><button type="button" class="btn sm" data-act="tpCardDay" data-id="${pv}"${pv<td?' disabled':''} aria-label="Previous day">‹</button><div class="tpcdt"><b>${esc(tpDayLbl(d))}</b><span>${n} video${n===1?'':'s'} to post</span></div><button type="button" class="btn sm" data-act="tpCardDay" data-id="${nx}"${nx>addDays(td,13)?' disabled':''} aria-label="Next day">›</button></div><button type="button" class="tpcdall" data-act="tpCardDay" data-id="">Show all cards</button>`}

/* ---------- APPROVAL: semua yang tunggu OK Mira dalam satu senarai, paling lama di atas ---------- */
function tpApList(){const L=[],now=Date.now();const add=(k,oid,dt,name,meta,since,btns)=>L.push({k,oid,dt,name,meta,since:+since||now,btns});
  const op=x=>[['Open','tpApOpen',x]];
  try{(S.ytplan||[]).filter(ytWaitOk).forEach(y=>add('yt',y.id,y.fix?'Check Short again':'Approve Short',ytName(y.id),'English Short'+(y.date?' · for '+ytDay(y.date):''),y.created,op('yt|'+y.id)))}catch(e){}
  try{if(typeof bkList==='function')bkList().forEach(d=>{const s=bkStage(d),i=s.findIndex(x=>x[0]!=='ok');if(i<0||s[i][0]!=='you')return;const t=d.tr||{};
    const dt=i===0?'Pick images':i===2?'Approve storyboard':i===4?'Check draft':'Check';const m=i===0?'Mark the images Flow should use':i===2?'Flow and MuseTalk carry on after your OK':'Draft is ready to watch';
    add('ai',d.id,dt,d.name||d.id,'Video AI · '+m,(i===2&&t.sb&&t.sb.at)||(i===4&&t.draf&&t.draf.at)||d.updated||d.created,op('ai|'+d.id))})}catch(e){}
  try{pvBy('semak').forEach(d=>add('pv',d.id,'Check video',d.t||d.f,'POV · approved = goes to Schedule',d.readyAt||d.updated,op('pv|'+d.id)));
    pvBy('idea').forEach(d=>add('pv',d.id,'Approve idea',d.t||d.f,'POV idea · Claude makes it after your OK',d.created,[['Approve','pvOk',d.id],['No','pvDel',d.id]]))}catch(e){}
  try{stBy('semak').forEach(d=>add('st',d.id,'Approve Stories',stTitle(d),'Stories · approved sets go into the daily slot',d.readyAt||d.updated,op('st|'+d.id)))}catch(e){}
  try{const Lr=get('trauto','learn'),set=trSet(),H=get('trauto','hooks')||{};
    if(Lr&&Lr.status==='baru'&&!(set.learnSkip||[]).includes(Lr.week)&&!(H.ok||[]).some(x=>x.week===Lr.week))add('tr','learn','Read report','What won this week','Trial Reels · pick which hooks to keep',Lr.at||Lr.updated||Lr.created,op('tr|learn'))}catch(e){}
  return L.sort((a,b)=>a.since-b.since)}
const TP_APK={yt:'YouTube',ai:'Video AI',pv:'POV',st:'Stories',tr:'Trial'};
A.tpApF=el=>{ui.tpApF=el.dataset.id||'';render(true)};
A.tpApGo=el=>{ui.tpSeg='approval';ui.tpApF=el.dataset.id||'';render(true);window.scrollTo(0,0)};
A.tpApOpen=el=>{const x=el.dataset.id,i=x.indexOf('|'),k=x.slice(0,i),id=x.slice(i+1);ui.tpSeg='bank';ui.tpBank=k;let tg='';
  if(k==='ai'){const u=aiUi();u.tab='bank';u.bk=id}else tg=k==='yt'?'ys-'+id:k==='pv'?'pv-'+id:k==='st'?'stc-'+id:k==='tr'?'trlearn':'';
  render(true);window.scrollTo(0,0);if(tg)setTimeout(()=>{const c=document.getElementById(tg);if(c){let p=c.parentElement;while(p){if(p.tagName==='DETAILS')p.open=true;p=p.parentElement}tpFlash(c)}},80)};
A.tpBack=()=>{ui.tpSeg='plan';ui.tpApF='';render(true);window.scrollTo(0,0)};
(function(){const b=document.createElement('button');b.type='button';b.className='tpback tpbackf';b.setAttribute('aria-label','Back to Overview');b.textContent='‹ Back';b.addEventListener('click',()=>A.tpBack());
  const t=()=>{const r=document.querySelector('#main .tpchips2 .tpback:not(.tpbackf)');b.classList.toggle('on',!!r&&r.getBoundingClientRect().top<110)};addEventListener('scroll',t,{passive:true});setInterval(t,800);
  const go=()=>{document.body.appendChild(b);t()};document.body?go():addEventListener('DOMContentLoaded',go)})();
function tpApproval(){const L=tpApList(),f=ui.tpApF&&TP_APK[ui.tpApF]?ui.tpApF:'',now=Date.now();
  const chips=[['','All']].concat(Object.entries(TP_APK)).map(([k,l])=>{const n=L.filter(o=>!k||o.k===k).length;return k&&!n?'':`<button type="button" class="tpf" data-act="tpApF" data-id="${k}" aria-pressed="${f===k}">${l} ${n}</button>`}).join('');
  const it=o=>{const w=Math.floor((now-o.since)/864e5);
    return `<div class="tpap" id="ap-${o.k}-${esc(o.oid)}" style="--c:${TP_STR[o.k][1]}"><div class="tpaph">${tpStrTag(o.k)}<b>${esc(o.dt)}</b><span class="tpapw${w>=3?' old':''}">${w?'waiting '+w+(w>1?' days':' day'):'new today'}</span></div>
     <div class="tpapb"><div><span class="tpapn">${esc(o.name)}</span><span class="tpapm">${esc(o.meta)}</span></div><div class="tpapbt">${o.btns.map(([l,a,id],j)=>`<button type="button" class="btn sm${j?'':' go'}" data-act="${a}" data-id="${esc(id)}">${l}</button>`).join('')}</div></div></div>`};
  const V=L.filter(o=>!f||o.k===f);
  return `<div class="bkbig${L.length?'':' ok'}"><span>Waiting for your approval</span><b>${L.length}</b></div><div class="tpchips2"><button type="button" class="tpback" data-act="tpBack" aria-label="Back to Overview">‹ Back</button>${L.length?chips:''}</div>
   ${V.map(it).join('')||`<div class="empty">${L.length?'Nothing waiting here. Press All.':'Nothing is waiting for you.'}</div>`}`}

/* ---------- BANK: dashboard setiap aliran ---------- */
const BK_STL={run:'● Running',low:'▲ Low',stop:'■ Stopped',emp:'○ Empty',you:'▲ Waiting for you'};
const bkUntil=d=>d?tpDayLbl(d).replace(/^.*· /,''):'–';
/* hari terakhir berturut-turut (dari hari ni) yang ada stok */
function bkCover(dates){const s=new Set(dates);let d=ymd(new Date()),last='';for(let i=0;i<60;i++){if(!s.has(d))break;last=d;d=addDays(d,1)}return last}
function bankYT(){const P=S.ytplan||[],td=ymd(new Date());const chk=P.filter(ytWaitOk),fix=P.filter(y=>!y.done&&!y.skip&&!ytOk(y)&&y.fix),sch=P.filter(y=>!y.done&&!y.skip&&ytOk(y)&&y.date),late=sch.filter(y=>y.date<td);
  const wk=addDays(td,-7),posted=P.filter(y=>y.done&&ymd(new Date(y.doneAt||0))>=wk).length;
  const LC=typeof ytlCards==='function'?ytlCards():[];const ls=k=>LC.filter(c=>(c.d&&c.d.st)===k).length,l0=LC.filter(c=>!(c.d&&c.d.st)).length;
  const cover=bkCover(sch.map(y=>y.date).concat(P.filter(y=>y.done&&ymd(new Date(y.doneAt||0))===td).map(()=>td)));
  const st=!sch.length?(chk.length||fix.length?'stop':'emp'):!cover||dayDiff(td,cover)<2?'low':'run';
  const why=st==='stop'?`Stopped: nothing approved. ${chk.length} Short${chk.length===1?'':'s'} waiting for your OK.`:st==='emp'?'No Shorts in the pipeline.':st==='low'?`Approved Shorts cover until ${bkUntil(cover)||'today'} only.`:`${sch.length} approved Shorts scheduled.`;
  return {id:'yt',name:'YouTube',st,why,ap:chk.length,bank:sch.length,until:cover,
    flow:[['Shorts',[['To check',chk.length,1],['Being fixed',fix.length],['Scheduled',sch.length],['Late',late.length,late.length?2:0],['Posted 7d',posted]]],
          ['Long video',[['Not started',l0],['Claude clips',ls('build')],['Your CapCut',ls('clips'),1],['Claude reads',ls('learn')],['Ready to post',ls('export'),1],['Posted',ls('posted')]]]]}}
function bankAI(sv,plan,G){const P=typeof bkList==='function'?bkList():[],td=ymd(new Date());const cnt=[0,0,0,0,0],you=[0,0,0,0,0];let fin=0;
  P.forEach(d=>{const s=bkStage(d),i=s.findIndex(x=>x[0]!=='ok');if(i<0){fin++;return}cnt[i]++;if(s[i][0]==='you')you[i]++});
  const c=typeof aiCounts==='function'?aiCounts():{sb:0,img:0,lulus:0,n:0};
  const rows=[];G.forEach(g=>g.rows.forEach(r=>{if(!isAiRow(r)||isSettled(r))return;const v=plan.get(schKey(r))||{};if(v.status==='Posted'||tpDone(r))return;rows.push(v)}));
  const dates=rows.map(v=>v.date).filter(Boolean),cover=bkCover(dates),last=dates.sort().pop()||'';
  const hb=get('aibank','_hb'),dead=!hb||Date.now()-(hb.at||0)>30*60e3;const ap=you.reduce((a,b)=>a+b,0);
  const st=!P.length&&!rows.length?'emp':dead?'stop':ap&&!cnt.some((n,i)=>n-you[i]>0)?'you':rows.length<2?'low':'run';
  const why=st==='emp'?'No Video AI products yet.':dead?'Stopped: the AI watcher on Mac mini is not running (Flow and MuseTalk will not run). Tell Claude "hidupkan pemerhati AI".':st==='you'?`Nothing is running: ${ap} product${ap===1?'':'s'} wait for you.`:st==='low'?`Only ${rows.length} finished video${rows.length===1?'':'s'} in the bank.`:'Flow and MuseTalk run every night.';
  return {id:'ai',name:'Video AI',st,why,ap,bank:rows.length,until:last,
    flow:[['Products · '+P.length,[['Pick images',cnt[0],you[0]?1:0],['Flow clips',cnt[1]],['Storyboard',cnt[2],you[2]?1:0],['MuseTalk',cnt[3]],['Draft',cnt[4],you[4]?1:0],['Final',fin]]],
          ['To post · miracikcitjuga',[['Ready',rows.length],['Scheduled',dates.length],['No slot',rows.length-dates.length,rows.length-dates.length?2:0]]]],
    you:[you[0]?you[0]+' to pick images':'',you[2]?you[2]+' storyboard'+(you[2]>1?'s':'')+' to approve':'',you[4]?you[4]+' draft'+(you[4]>1?'s':'')+' to check':''].filter(Boolean)}}
function bankTR(){const B=trBank(),ok=B.filter(o=>o.ok),bad=B.length-ok.length,td=ymd(new Date()),end=addDays(td,6);const P=trPlan().filter(o=>o.k!=='feed90');
  const up=P.filter(o=>!o.posted&&!o.skip),wk=up.filter(o=>o.date<=end),blocked=wk.filter(o=>/Held|No caption/.test(trBlock(o))),fail=up.filter(o=>trIg(o.t,o.k).st==='error');
  const w7=addDays(td,-7),posted=P.filter(o=>o.posted&&o.date>=w7).length;const noView=P.filter(o=>o.posted&&o.date>=addDays(td,-14)&&!trKnown(o.t,o.k)).length;
  const sk=S.trials.reduce((n,t)=>n+TR_KEYS.filter(k=>{const s=(t.steps||{})[k];return s&&s.file&&!s.purged&&!trPosted(t,k)&&trStep(t.id,k).skip}).length,0);
  const last=up.map(o=>o.date).sort().pop()||'';const L=get('trauto','learn'),set=trSet(),H=get('trauto','hooks')||{};
  const learn=L&&L.status==='baru'&&!(set.learnSkip||[]).includes(L.week)&&!(H.ok||[]).some(x=>x.week===L.week)?1:0;
  const st=trOff()?'stop':!ok.length?'emp':ok.length<6?'low':'run';
  const why=trOff()?'Stopped: trial posting is switched off. Press Start posting trial.':!ok.length?'No trial files ready to post.':ok.length<6?`Only ${ok.length} trial files ready.`:'Up to 3 trials a day.';
  const n=f=>ok.filter(o=>o.ty===f).length;
  return {id:'tr',name:'Trial Reels',st,why:why+(bad?` Missing: ${bad} file${bad>1?'s':''} not on Drive yet.`:''),ap:learn+blocked.length+fail.length,bank:ok.length,until:last,
    flow:[['Bank · ready to post',[['A · Zoom',n('zoom')],['B · new style',n('new')],['B · old style',n('old')],['C · 2nd chance',n('hookx')],['Not on Drive',bad,bad?2:0],['Skipped',sk]]],
          ['Posting',[['This week',wk.length],['Blocked',blocked.length,blocked.length?2:0],['Failed',fail.length,fail.length?2:0],['Posted 7d',posted],['No views yet',noView]]]],
    you:[learn?'What won report to review':'',blocked.length?blocked.length+' blocked':'',fail.length?fail.length+' failed':''].filter(Boolean)}}
function bankPV(sv,plan){const n=s=>pvBy(s).length;const fin=pvBy('siap');let ready=0;const dates=[];
  if(sv)sv.ready.forEach(r=>{const f=rowFile(r,sv);if(!tpIsPov(r,f)||tpDone(r))return;ready++;const v=plan.get(schKey(r))||{};if(v.date)dates.push(v.date)});
  const ap=n('semak')+n('idea'),run=n('buat')+n('giliran');const st=!ready?(run?'low':ap?'you':'emp'):'run';const last=dates.sort().pop()||'';
  const why=!ready?(run?'Nothing ready to post yet. Claude is making '+run+'.':ap?`Nothing is being made: ${n('semak')} video${n('semak')===1?'':'s'} to check, ${n('idea')} idea${n('idea')===1?'':'s'} to approve.`:'No POV ideas. Press Suggest new ideas.'):'One clip a week. Posts to miracikcit only.';
  return {id:'pv',name:'POV',st,why,ap,bank:ready,until:last,
    flow:[['One clip a week',[['Ideas',n('idea'),1],['Queued',n('giliran')],['Claude making',n('buat')],['To check',n('semak'),1],['Approved',fin.length],['Ready to post',ready]]]],
    you:[n('semak')?n('semak')+' video'+(n('semak')>1?'s':'')+' to check':'',n('idea')?n('idea')+' idea'+(n('idea')>1?'s':'')+' to approve':''].filter(Boolean)}}
/* Hard sell / Creative (10 Dis): stok = baris Sheet belum post + belum Settled; tahan sampai = hsUntil / creUntil (schedWarn) */
function bankKind(kind,sv,plan,G,W){const id=kind==='h'?'hs':'cr',nm=kind==='h'?'hard sell':'creative';const rows=[];
  G.forEach(g=>g.rows.forEach(r=>{if(isSettled(r))return;const f=sv?rowFile(r,sv):null;if(tpKind(r,f)[0]!==kind)return;const v=plan.get(schKey(r))||{};if(v.status==='Posted'||v.status==='Excluded'||tpPostedAll(r))return;rows.push(r)}));
  const sch=rows.filter(tpDone).length,up=S.items.filter(it=>kind==='h'?isJob(it):!isJob(it)),shoot=up.filter(it=>it.stage==='toshoot').length,edit=up.filter(it=>it.stage==='shot'||it.stage==='toedit').length;
  const emp=W.days.reduce((a,d)=>a+d.empty.filter(s=>s.k===(kind==='h'?'J':'C')).length,0);
  const why=emp?`${emp} empty ${nm} slot${emp>1?'s':''} in the next 14 days. ${shoot+edit?`${shoot} to shoot, ${edit} to edit.`:`Plan more ${nm} videos in Shoot.`}`:'Every slot is filled for 14 days. Nothing to do.';
  return {id,name:kind==='h'?'Hard sell':'Creative',ap:0,bank:rows.length,until:kind==='h'?W.hsUntil:W.creUntil,why,you:[],flow:[['Videos',[['To shoot',shoot],['To edit',edit],['Ready',rows.length-sch],['Scheduled',sch]]]]}}
function bankAll(sv,plan,G){const safe=f=>{try{return f()}catch(e){return null}};const W=schedWarn(plan,G);
  return [safe(()=>bankPV(sv,plan)),safe(()=>bankYT()),safe(()=>bankST(sv)),safe(()=>bankAI(sv,plan,G)),safe(()=>bankKind('h',sv,plan,G,W)),safe(()=>bankKind('c',sv,plan,G,W)),safe(()=>bankTR())].filter(Boolean)}
const bkFlow=fl=>fl.map(([t,L])=>`<div class="bkfl"><span class="bkft">${esc(t)}</span><div class="bkfs">${L.map(([l,n,m])=>`<span class="${n&&m===1?'you':n&&m===2?'bad':n?'':'z'}"><b>${n}</b>${esc(l)}</span>`).join('<i>›</i>')}</div></div>`).join('');
function bkTile(b,open){return `<div class="bkt glass ${b.st}" id="bk-${b.id}"><div class="bkh"><h3>${esc(b.name)}</h3><span class="bkst ${b.st}">${BK_STL[b.st]||''}</span></div>
   <div class="bk3"><div class="${b.ap?'hot':''}"><b>${b.ap}</b>To approve</div><div><b>${b.bank}</b>In bank</div><div><b>${esc(b.until?bkUntil(b.until):'–')}</b>Lasts until</div></div>
   ${bkFlow(b.flow)}<p class="bkwhy">${esc(b.why)}</p>${(b.you||[]).length?`<p class="bkyou">You: ${esc(b.you.join(' · '))}</p>`:''}</div>`}
const noHead=h=>String(h).replace(/^\s*<div class="head">[\s\S]*?<\/div><\/div>/,'');
/* hari stok: dari hari ni sampai `until` (termasuk); tiada = 0 */
const bkDays=b=>{const td=ymd(new Date());return b.until&&b.until>=td?dayDiff(td,b.until)+1:0};
const bkLv=n=>n<2?'bad':n<4?'low':'good';
A.tpStepT=el=>{const o=ui.tpStep=ui.tpStep||{};o[el.dataset.id]=!o[el.dataset.id];render(true)};
A.tpKindGo=el=>{ui.tpSeg='cards';ui.tpCardDay='';ui.tpQ='';ui.tpPF=el.dataset.id;render(true);window.scrollTo(0,0)};
function tpBank(sv,plan,G){const B=bankAll(sv,plan,G),cur=B.find(b=>b.id===ui.tpBank);
  if(cur){let body='';try{body=cur.id==='yt'?ytShortsView()+`<p class="tpday" style="margin-top:14px">Long videos</p>`+ytLongView():cur.id==='ai'?noHead(V.aied()):cur.id==='tr'?trSwLine()+trNext7()+trAutoBox()+trWonBox():cur.id==='st'?stBankView(sv):noHead(V.pov())}catch(e){body='<div class="empty">Could not open this view.</div>'}
    return `<button type="button" class="bkback" data-act="tpBankGo" data-id="">‹ Bank</button>${bkTile(cur,1)}<div class="bkbody">${body}</div>`}
  const AP={};tpApList().forEach(o=>AP[o.k]=(AP[o.k]||0)+1);const td=ymd(new Date()),step=ui.tpStep||{};
  const X=B.map(b=>{const on=tpStreamOn(b.id),n=bkDays(b);return Object.assign({},b,{on,n,lv:on?bkLv(n):'off',w:AP[b.id]||0})}).sort((a,b)=>(a.on===b.on?0:a.on?-1:1)||a.n-b.n);
  const say=b=>!b.on?'Switched off':b.id==='tr'&&!b.bank?'No trial files ready':!b.n?(b.bank?b.bank+' ready, none in a slot yet':'Nothing ready to post'):b.n===1?'Runs out today':'Enough until '+bkUntil(b.until);
  const glance=`<div class="bkgl glass"><p class="eyebrow">Days of stock left</p>${X.map(b=>`<div class="bkglr">${tpStrTag(b.id)}<span class="bkgtr"><i style="width:${b.on?Math.max(b.n?4:0,Math.min(100,b.n/14*100)):0}%;background:${b.on?TP_STR[b.id][1]:'#B9AFA8'}"></i></span><b class="${b.lv}">${b.on?b.n+(b.n===1?' day':' days'):'OFF'}</b></div>`).join('')}</div>`;
  const card=b=>{const c=TP_STR[b.id][1],open=!!step[b.id];
    const nx=!b.on?'Nothing new is made. Finished videos can still be posted. Switch ON to start again.':b.w?(b.you&&b.you.length?b.you.join(' · ')+'.':b.w+' waiting in Approval.')+' Press the red box.':b.why;
    return `<div class="bkc glass${b.on?'':' isoff'}" id="bk-${b.id}"><div class="bkch"><span class="bkcn">${tpStrTag(b.id)}<span class="bkpl ${b.lv}">${({bad:'Empty',low:'Low',good:'Good',off:'Off'})[b.lv]}</span></span>
      <button type="button" class="bksw" role="switch" aria-checked="${b.on}" data-act="tpStreamSw" data-id="${b.id}" aria-label="${esc(TP_STR[b.id][0])} on or off">${b.on?'ON':'OFF'}<i></i></button></div>
     <div class="bksay ${b.lv}">${esc(say(b))}</div>
     <div class="bkcov">${Array.from({length:7},(_,i)=>{const d=addDays(td,i);return `<i class="${!b.on?'off':i<b.n?'':'no'}">${TP_DOW[new Date(d+'T00:00:00').getDay()]}</i>`}).join('')}</div>
     <div class="bknb"><div><b>${b.bank}</b>ready to post</div><div><b>${b.on?b.n:'–'}</b>days left</div>${b.w?`<button type="button" class="hot" data-act="tpApGo" data-id="${b.id}"><b>${b.w}</b>waiting for you</button>`:'<div><b>0</b>waiting for you</div>'}</div>
     <div class="bknx ${b.on?(b.w?'bad':b.lv):'off'}"><u>NEXT</u><span>${esc(nx)}</span></div>
     <div class="bkbt"><button type="button" class="bkstb" style="--c:${c}" data-act="tpStepT" data-id="${b.id}" aria-expanded="${open}">${open?'Hide steps':'See steps'}</button>${b.id==='hs'||b.id==='cr'?`<button type="button" class="btn sm" data-act="tpKindGo" data-id="${b.id==='hs'?'h':'c'}">Cards ›</button>`:`<button type="button" class="btn sm" data-act="tpBankGo" data-id="${b.id}">Open ${esc(b.name)} ›</button>`}</div>
     ${open?`<div class="bksteps">${bkFlow(b.flow)}</div>`:''}</div>`};
  return `<p class="tpday" style="padding-top:0">Stock of finished videos · worst first</p>${glance}${X.map(card).join('')}`}

/* ---------- What won: bergambar (pemenang, bar views, A lawan B) ---------- */
function trWonBox(){if(!S.trials.length)return '';const td=ymd(new Date()),from=addDays(td,-21);const L=[];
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
