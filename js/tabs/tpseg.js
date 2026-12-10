/* ---------- To Publish: Today · Bank · Plan · Cards (8 Dis 2026, Mira lulus lakaran https://claude.ai/artifact/F8DB1ojBprzaXere7wPwLF v7) ----------
   Satu skrol panjang dipecah empat segmen (ui.tpSeg). Semua label English (keputusan Mira 8 Dis).
   Today = SEMUA yang kena post hari ni dalam satu senarai kotak gaya sama (10 Dis): miracikcit 4, miracikcitjuga 4, Stories, YouTube 1, Trial IG, gambar.
   Bank  = dashboard setiap aliran (YouTube, Video AI, Trial, POV): berapa tunggu Mira, berapa di setiap langkah, stok tahan sampai bila, status + sebab. Tekan = tab aliran tu.
   Plan  = 14 hari ke depan (satu petak setiap slot), kalendar 7 hari + papan kira, Production plan, jadual slot.
   Cards = kad posting. 0 token. */
/* 9 Dis 2026 (Mira): Plan paling depan dan dibuka dulu */
const TP_SEGS=[['plan','Plan'],['today','Today'],['bank','Bank'],['cards','Cards']];
const tpSegGet=()=>TP_SEGS.some(s=>s[0]===ui.tpSeg)?ui.tpSeg:'plan';
A.tpSeg=el=>{ui.tpSeg=el.dataset.id;ui.tpBank='';if(el.dataset.id==='cards')ui.tpCardDay='';render(true);window.scrollTo(0,0)};
A.tpBankGo=el=>{ui.tpSeg='bank';ui.tpBank=el.dataset.id||'';render(true);window.scrollTo(0,0)};
/* akaun = gambar profil + nama (coklat = miracikcit, maroon = miracikcitjuga) */
const tpAcc=(a,big)=>{const j=a==='miracikcitjuga';return `<span class="tpac ${j?'j':'m'}${big?' big':''}"><img src="icons/acc-${j?'j':'m'}.jpg" alt="" width="18" height="18">${esc(a||'no account')}</span>`};
const tpIsPov=(r,f)=>isPovRow(r)||!!(f&&(S.pov||[]).some(d=>d.final&&d.final===f.name));
const tpKind=(r,f)=>isAiRow(r)?['ai','VIDEO AI']:r.tab==='NON'?(tpIsPov(r,f)?['p','POV']:['c','CREATIVE']):['h','HARD SELL'];
const tpTag=k=>`<i class="tptg ${k[0]}">${k[1]}</i>`;
const tpHook=r=>noEmoji(String(r.caption||'').split('\n')[0]).trim()||String((r.group||{}).name||'');
function tpSegBar(n){return `<div class="tpseg" role="tablist">${TP_SEGS.map(([k,l])=>`<button type="button" role="tab" aria-selected="${tpSegGet()===k}" data-act="tpSeg" data-id="${k}">${l}${n[k]?`<span class="tpsn${n[k+'Ok']?' ok':''}">${n[k]}</span>`:''}</button>`).join('')}</div>`}
/* buka segmen yang ada kad `id` (Do Now, lompat dari Home / jadual). Pulang true kalau segmen ditukar */
function tpSegFor(id){id=String(id||'');
  const seg=/^(tpd-|pp-|tpboard|tp14)/.test(id)?'plan':/^(trbox|trg-|trv-|trbank|trwon|stc-)/.test(id)?'bank':/^(trt-|trtoday|yttoday|sttoday|st-)/.test(id)?'today':/^rg-/.test(id)?'cards':/^rv-/.test(id)?(tpTodayHas(id)?'today':'cards'):'';
  if(!seg)return false;const bank=seg==='bank'?(/^stc-/.test(id)?'st':'tr'):'';const ch=tpSegGet()!==seg||(ui.tpBank||'')!==bank;ui.tpSeg=seg;ui.tpBank=bank;if(seg==='today')(ui.tdO=ui.tdO||{})[id]=true;return ch}
function tpTodayHas(id){try{const G=parseSheet()||[],plan=schedPlan(G),td=ymd(new Date());return G.some(g=>g.rows.some(r=>'rv-'+r.tab+'-'+r.row===id&&(plan.get(schKey(r))||{}).date===td))}catch(e){return false}}

/* ---------- TODAY ---------- */
function tpTodayData(G,plan){const td=ymd(new Date()),slots=schedSlots(td),sv=sheetView();const out={};
  SCHED_ACC.forEach(a=>{out[a]={rows:[],done:0,total:0}});
  G.forEach(g=>g.rows.forEach(r=>{const v=plan.get(schKey(r));if(!v||v.date!==td||v.status==='Excluded'||!out[v.acc])return;const fin=v.status==='Posted'||tpDone(r);
    out[v.acc].rows.push({r,v,g,fin,f:sv?rowFile(r,sv):null})}));
  SCHED_ACC.forEach(a=>{const o=out[a];const used=new Set(o.rows.map(x=>x.v.time));
    slots.filter(s=>s.a===a&&!used.has(s.t)).forEach(s=>o.rows.push({empty:1,v:{time:s.t},k:s.k}));
    o.rows.sort((x,y)=>String(x.v.time||'').localeCompare(String(y.v.time||'')));o.total=o.rows.length;o.done=o.rows.filter(x=>x.fin).length});
  return out}
const tpTm=t=>{const m=String(timeLbl(t)).match(/^(.*?)(am|pm)$/)||[0,timeLbl(t)||'–',''];return `<span class="tyt">${m[1]}<small>${m[2].toUpperCase()}</small></span>`};
/* 10 Dis 2026 (Mira: "kumpul semua kad dalam tempat yang sama"): semua yang kena post hari ni dalam SATU senarai kotak gaya sama:
   miracikcit, miracikcitjuga, Stories, YouTube (1 sehari), Trial IG (sentiasa ada), Photo posts. Tiada lagi tajuk "Extras". */
function tpToday(sv,plan,G,vid){const D=tpTodayData(G,plan),td=ymd(new Date());ui.tdO=ui.tdO||{};
  const yn=typeof ytTodayN==='function'?ytTodayN():{d:0,t:0},TL=typeof trTodayL==='function'?trTodayL():{due:[],fin:[]};
  const ph=typeof ppPlanC==='function'?ppPlanC().filter(o=>o.date===td):[];
  const xd=yn.d+TL.fin.length,xt=yn.t+TL.due.length+TL.fin.length;const SL=stToday(),sd=SL.filter(o=>o.done).length,stn=Math.max(1,SL.length);
  const cell=(d,t,l)=>`<div class="${t&&d>=t?'ok':''}"><b>${d}/${t}</b>${l}</div>`;
  const row=o=>{if(o.empty)return `<div class="tyr emp">${tpTm(o.v.time)}<span class="tym"><b>Empty slot</b><span>needs ${o.k==='C'?'a creative':'a hard sell'} video</span></span></div>`;
    const r=o.r,id='rv-'+r.tab+'-'+r.row,k=tpKind(r,o.f),st=isSettled(r);
    const sm=`${tpTm(o.v.time)}<span class="tym"><b>${esc(tpHook(r))}</b><span>${tpTag(k)}${esc(o.g.name)}${r.vid?' · VID '+esc(r.vid):''}</span></span>${o.fin?`<span class="tyok" aria-label="Posted">✓</span>`:`<span class="hpdots">${rowRoute(r).filter(p=>!p.none).map(p=>`<u class="${tpOn(r,p.i)?'on':''}" style="--pc:var(--${TP_COL[p.pl]})"></u>`).join('')}</span>`}`;
    if(o.fin&&st)return `<div class="tyr fin">${sm}</div>`;
    const open=ui.tdO[id]!=null?ui.tdO[id]:!o.fin;
    return `<details class="tyr${o.fin?' fin':''}" data-td="${id}"${open?' open':''}><summary>${sm}</summary>${o.fin?`<p class="tynote">All platforms posted. Press Settled when you are done with this video.</p>`:''}${vid(o)}</details>`};
  const box=a=>{const o=D[a],left=o.total-o.done;return `<div class="tybox ${a==='miracikcitjuga'?'j':'m'}"><div class="tygh">${tpAcc(a,1)}<span class="tyw">${a==='miracikcitjuga'?'hard sell · Video AI':'hard sell · creative · POV'}</span><span class="tyn${left?'':' ok'}">${left?left+' left':'Done ✓'}</span></div>${o.rows.map(row).join('')||'<div class="tyr emp"><span class="tym"><b>No slots today</b></span></div>'}</div>`};
  const ytH=typeof ytToday==='function'?ytToday(sv):'',trH=typeof trToday==='function'?trToday():'';
  const phH=ph.length&&typeof ppCard==='function'?`<div class="tybox pp"><div class="tygh"><span class="tpac pph">Photo posts</span><span class="tyw">carousel / photo</span><span class="tyn">${ph.length}</span></div><div class="pp-list typp">${ph.map(ppCard).join('')}</div></div>`:'';
  return `<div class="tysum four">${cell(D.miracikcit.done,D.miracikcit.total,'miracikcit')}${cell(D.miracikcitjuga.done,D.miracikcitjuga.total,'miracikcitjuga')}${cell(sd,stn,'Stories')}${cell(xd,xt,'YouTube + Trial')}</div>
   ${box('miracikcit')}${box('miracikcitjuga')}${stTodayBox()}${ytH}${trH}${phH}`}
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&d.dataset.td)(ui.tdO=ui.tdO||{})[d.dataset.td]=d.open},true);

/* ---------- PLAN: 14 hari, satu petak setiap slot ---------- */
function tpPlan14(plan,G){const td=ymd(new Date()),sv=sheetView(),W=schedWarn(plan,G);const by={};
  G.forEach(g=>g.rows.forEach(r=>{const v=plan.get(schKey(r));if(!v||!v.date||v.status==='Excluded')return;(by[v.date+'|'+v.acc]=by[v.date+'|'+v.acc]||[]).push({r,v})}));
  const yt={};(S.ytplan||[]).forEach(y=>{if(!y.skip&&y.date&&(y.done||(typeof ytOk==='function'&&ytOk(y))))yt[y.date]=y.done?2:1});
  let fill=0,tot=0;
  const rows=Array.from({length:14},(_,i)=>{const d=addDays(td,i),x=new Date(d+'T00:00:00'),sl=schedSlots(d);
    const acc=a=>{const L=(by[d+'|'+a]||[]).slice(),S0=sl.filter(s=>s.a===a);const n=Math.max(4,S0.length,L.length);
      return Array.from({length:n},(_,j)=>{const s=S0[j];let o=s?L.find(q=>q.v.time===s.t):null;if(o)L.splice(L.indexOf(o),1);else if(!s&&L.length)o=L.shift();
        if(!s&&!o)return '<i class="k14 x"></i>';tot++;if(!o)return `<i class="k14 e" title="Empty ${timeLbl(s.t)}"></i>`;fill++;
        const k=tpKind(o.r,sv?rowFile(o.r,sv):null),fin=o.v.status==='Posted'||tpDone(o.r);return `<i class="k14 ${k[0]}${fin?' fin':''}" title="${esc(k[1]+' · '+o.r.group.name)}">${fin?'✓':({h:'H',c:'C',p:'P',ai:'A'})[k[0]]}</i>`}).join('')};
    return `<div class="p14r${i===0?' today':''}"><button type="button" class="p14d" data-act="tp14Go" data-id="${d}" aria-label="Posting cards for ${esc(tpDayLbl(d))}"><small>${TP_DOW[x.getDay()]}</small><b>${x.getDate()}</b></button><span class="p14g">${acc('miracikcit')}</span><span class="p14g">${acc('miracikcitjuga')}</span><i class="k14 ${yt[d]?'y'+(yt[d]===2?' fin':''):'e'}">${yt[d]===2?'✓':yt[d]?'Y':''}</i></div>`}).join('');
  const dl=d=>d?esc(tpDayLbl(d).replace(/^.*· /,'')):'today';
  return `<div class="tysum four"><div class="${fill>=tot?'ok':''}"><b>${fill}/${tot}</b>next 14 days</div><div class="${W.hsUntil?'':'bad'}"><b>${W.hsUntil?dl(W.hsUntil):'short'}</b>hard sell until</div><div class="${W.creUntil?'':'bad'}"><b>${W.creUntil?dl(W.creUntil):'short'}</b>creative until</div><div class="${tot-fill?'bad':'ok'}"><b>${tot-fill}</b>empty slots</div></div>
   <div class="p14 glass" id="tp14"><div class="p14r hd"><span></span><span class="p14g">${tpAcc('miracikcit')}</span><span class="p14g">${tpAcc('miracikcitjuga')}</span><span class="p14y">YT</span></div>${rows}</div>
   <div class="p14leg"><span><i class="k14 h"></i>Hard sell</span><span><i class="k14 c"></i>Creative</span><span><i class="k14 p"></i>POV</span><span><i class="k14 ai"></i>Video AI</span><span><i class="k14 y"></i>YouTube</span><span><i class="k14 e"></i>Empty</span><span><i class="k14 h fin">✓</i>Posted</span></div>`}
/* 9 Dis 2026 (Mira): tekan tarikh = terus ke Cards, hanya kad posting hari tu */
A.tp14Go=el=>{ui.tpSeg='cards';ui.tpCardDay=el.dataset.id;render(true);window.scrollTo(0,0)};
A.tpCardDay=el=>{ui.tpCardDay=el.dataset.id||'';render(true);window.scrollTo(0,0)};
/* video yang ada post pada hari d: tarikh utama (TikTok / akaun asal) atau IG + FB di @miracikcitjuga (schedX) */
function tpRowOnDay(r,d,plan,X){const v=plan.get(schKey(r));if(!v||v.status==='Excluded')return '';if(v.date===d)return v.time||'00:00';const x=X.get(schKey(r));return x&&x.date===d?(x.time||'00:00'):''}
function tpCardDayBar(d,n){const td=ymd(new Date()),pv=addDays(d,-1),nx=addDays(d,1);
  return `<div class="tpcdb"><button type="button" class="btn sm" data-act="tpCardDay" data-id="${pv}"${pv<td?' disabled':''} aria-label="Previous day">‹</button><div class="tpcdt"><b>${esc(tpDayLbl(d))}</b><span>${n} video${n===1?'':'s'} to post</span></div><button type="button" class="btn sm" data-act="tpCardDay" data-id="${nx}"${nx>addDays(td,13)?' disabled':''} aria-label="Next day">›</button></div><button type="button" class="tpcdall" data-act="tpCardDay" data-id="">Show all cards</button>`}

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
function bankAll(sv,plan,G){const safe=f=>{try{return f()}catch(e){return null}};
  return [safe(()=>bankST(sv)),safe(()=>bankYT()),safe(()=>bankAI(sv,plan,G)),safe(()=>bankTR()),safe(()=>bankPV(sv,plan))].filter(Boolean)}
const bkFlow=fl=>fl.map(([t,L])=>`<div class="bkfl"><span class="bkft">${esc(t)}</span><div class="bkfs">${L.map(([l,n,m])=>`<span class="${n&&m===1?'you':n&&m===2?'bad':n?'':'z'}"><b>${n}</b>${esc(l)}</span>`).join('<i>›</i>')}</div></div>`).join('');
function bkTile(b,open){return `<${open?'div':'button type="button" data-act="tpBankGo" data-id="'+b.id+'"'} class="bkt glass ${b.st}" id="bk-${b.id}"><div class="bkh"><h3>${esc(b.name)}</h3><span class="bkst ${b.st}">${BK_STL[b.st]}</span></div>
   <div class="bk3"><div class="${b.ap?'hot':''}"><b>${b.ap}</b>To approve</div><div><b>${b.bank}</b>In bank</div><div><b>${esc(b.until?bkUntil(b.until):'–')}</b>Lasts until</div></div>
   ${bkFlow(b.flow)}<p class="bkwhy">${esc(b.why)}</p>${(b.you||[]).length?`<p class="bkyou">You: ${esc(b.you.join(' · '))}</p>`:''}${open?'':`<span class="bkgo">Open ${esc(b.name)} ›</span>`}</${open?'div':'button'}>`}
const noHead=h=>String(h).replace(/^\s*<div class="head">[\s\S]*?<\/div><\/div>/,'');
function tpBank(sv,plan,G){const B=bankAll(sv,plan,G),cur=B.find(b=>b.id===ui.tpBank);
  if(cur){let body='';try{body=cur.id==='yt'?ytShortsView()+`<p class="tpday" style="margin-top:14px">Long videos</p>`+ytLongView():cur.id==='ai'?noHead(V.aied()):cur.id==='tr'?trSwLine()+trNext7()+trAutoBox()+trWonBox():cur.id==='st'?stBankView(sv):noHead(V.pov())}catch(e){body='<div class="empty">Could not open this view.</div>'}
    return `<button type="button" class="bkback" data-act="tpBankGo" data-id="">‹ Bank</button>${bkTile(cur,1)}<div class="bkbody">${body}</div>`}
  const ap=B.reduce((a,b)=>a+b.ap,0);
  return `<div class="bkbig${ap?'':' ok'}"><span>Waiting for your approval</span><b>${ap}</b></div>${B.map(b=>bkTile(b)).join('')}`}
const tpBankAp=(sv,plan,G)=>{try{return bankAll(sv,plan,G).reduce((a,b)=>a+b.ap,0)}catch(e){return 0}};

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
