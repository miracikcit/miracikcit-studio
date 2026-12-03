/* ---------- TRIAL REELS (29 Nov 2026, Mira) ----------
   IG sahaja. Trial Reel = IG tunjuk pada BUKAN follower sahaja. Peraturan "opening / ending mesti berbeza" TAK terpakai di sini.
   Mac mini (mac-mini/trial.py) buat versi setiap final dalam 00. SIAP POST: Trial A zoom 1.05x, Trial B1 / B2 / B3 hook baru
   (2 s pertama kabur + teks hook), Trial C (peluang kedua, hanya bila A + B1 + B2 + B3 semua bawah separuh biasa).
   Doc `trials/<id>` = worker sahaja tulis (termasuk hasil post IG `ig[k]`). App tulis `trialmeta/<id>`:
   {acc, p:{<langkah>:{posted, at, views, shared, date, hold, skip}}}.
   Jadual (0 token, dikira dalam app): video lama (old) mula 30 Nov, video baru = final + 7 hari; setiap langkah seterusnya +7 hari;
   Trial C = sebaik perlu. Feed again: menang trial = final + 60 hari, kalah semua = + 120, lain = + 90.
   Had trial setiap akaun sehari ikut trauto/settings.cap (lalai 3: 10am, 2pm, 9pm) atau masa sendiri settings.times[acc].

   30 Nov 2026 (Trial Reels Auto, Mira lulus lakaran https://claude.ai/artifact/WvtM2qUX7L5Qmj8c6GVajz, "Setuju semua"):
   app tulis `trauto/plan` (7 hari ke depan, caption siap, sebab disekat) dan `trauto/settings` / `trauto/hooks`;
   Mac mini (mac-mini/igpost.py) post ikut plan, tarik stats 24j / 3 hari / 7 hari, soalan komen (`trauto/qs`) dan laporan
   mingguan (`trauto/learn`). Stats untuk BELAJAR sahaja, bukan ads / boost. Hard sell / belum tanda Soft TAK auto-post ke
   IG @miracikcit (Imbang Dua Akaun). */
const TR_START='2026-11-30',TR_TIMES=['10:00','14:00','21:00'];
const TR_BASE={miracikcit:3000,miracikcitjuga:150};
const TR_KEYS=['zoom','hook','hookb','hookc','hookx'];
const TR_LBL={zoom:'Trial A · Zoom 1.05x',hook:'Trial B1 · New hook',hookb:'Trial B2 · Hook 2',hookc:'Trial B3 · Hook 3',hookx:'Trial C · Second chance',feed90:'Feed again'};
const TR_TAG={zoom:'Trial A · Zoom',hook:'Trial B1 · Hook',hookb:'Trial B2 · Hook',hookc:'Trial B3 · Hook',hookx:'Trial C · 2nd chance',feed90:'Feed again'};
const trMeta=id=>get('trialmeta',id)||{id,p:{}};
const trStep=(id,k)=>(trMeta(id).p||{})[k]||{};
function trSave(id,k,patch){const m=JSON.parse(JSON.stringify(trMeta(id)));m.p=m.p||{};m.p[k]=Object.assign({},m.p[k]||{},patch);save('trialmeta',m)}
const trSet=()=>get('trauto','settings')||{id:'settings'};
const trStat=()=>get('trauto','status')||{};
function trSetSave(patch){save('trauto',Object.assign({},trSet(),patch,{id:'settings'}));trPlanC.t=0}
function trTimes(acc){const s=trSet();const t=(s.times||{})[acc];if(Array.isArray(t)&&t.length)return t.slice().sort();const c=+s.cap||3;
  return c>=5?['09:00','12:00','15:00','18:00','21:00']:c===4?['10:00','13:00','17:00','21:00']:TR_TIMES}
const trIg=(t,k)=>((t&&t.ig)||{})[k]||{};
const trHookTxt=(t,k)=>k==='hook'?t.hook2||'':(t.hooks||{})[k]||'';
const trPosted=(t,k)=>!!(trStep(t.id,k).posted||trIg(t,k).st==='posted');
const trD3=(t,k)=>(trIg(t,k).stats||{}).d3||null;
const trViews=(t,k)=>{const d=trD3(t,k);return d&&d.views!=null?+d.views:+trStep(t.id,k).views||0};
function trRow(t){const gs=parseSheet()||[];const g=gs.length?matchFile(t.src,gs):null;if(!g)return {g:null,r:null};
  const vm=t.src.match(/_(\d+)(?:_|\.)/);const r=g.rows.find(x=>x.vid&&vm&&String(x.vid)===vm[1])||g.rows[0]||null;return {g,r}}
function trAcc(t){const m=trMeta(t.id);if(m.acc)return m.acc;const {g}=trRow(t);const a=g&&g.rows.map(r=>r.sch&&r.sch.acc).find(Boolean);return SCHED_ACC.includes(a)?a:'miracikcit'}
/* keputusan video: 'win' = mana-mana trial >= biasa selepas 3 hari, 'lose' = semua trial yang dah ada stats kalah, '' = belum tahu */
function trVerdict(t){const acc=trAcc(t),b=TR_BASE[acc]||3000;let any=0,win=0;TR_KEYS.forEach(k=>{if(!trPosted(t,k))return;const v=trViews(t,k);if(!v)return;any++;if(v>=b)win=1});
  return win?'win':any>=4?'lose':''}
/* Pelan semua langkah: [{t, k, acc, date, time, posted, skip}] */
let trPlanC={t:0,v:null};
function trPlan(){if(Date.now()-trPlanC.t<3000&&trPlanC.v)return trPlanC.v;const today=ymd(new Date());const occ={},out=[];
  const ts=S.trials.filter(t=>t.steps).slice().sort((a,b)=>(b.made||0)-(a.made||0));
  const take=(acc,from)=>{const T=trTimes(acc);let d=from<today?today:from;for(let i=0;i<400;i++){const n=occ[acc+'|'+d]||0;if(n<T.length){occ[acc+'|'+d]=n+1;return {date:d,time:T[n]}}d=addDays(d,1)}return {date:d,time:T[0]}};
  const fix=(acc,d)=>{const T=trTimes(acc);const n=occ[acc+'|'+d]||0;occ[acc+'|'+d]=n+1;return T[Math.min(n,T.length-1)]};
  const made=t=>ymd(new Date(t.made||Date.now()));
  const keys=t=>TR_KEYS.filter(k=>k!=='hookx'||t.needC);
  /* langkah yang dah posted / dilangkau / tarikh dipin duduk dulu */
  ts.forEach(t=>keys(t).forEach(k=>{const s=trStep(t.id,k);const g=trIg(t,k);const acc=trAcc(t);
    if(trPosted(t,k)){const d=ymd(new Date(g.st==='posted'?g.at:s.at||Date.now()));out.push({t,k,acc,date:d,time:fix(acc,d),posted:1})}
    else if(s.skip){out.push({t,k,acc,date:s.date||today,time:'',skip:1})}
    else if(s.date){const d=s.date<today?today:s.date;out.push({t,k,acc,date:d,time:fix(acc,d)})}}));
  const has=(t,k)=>out.find(o=>o.t===t&&o.k===k);
  const prev={hook:'zoom',hookb:'hook',hookc:'hookb'};
  ['zoom','hook','hookb','hookc'].forEach(k=>ts.forEach(t=>{if(has(t,k))return;const acc=trAcc(t);
    const p=prev[k]&&has(t,prev[k]);const e=k==='zoom'?(t.old?TR_START:addDays(made(t),7)):addDays(p?p.date:TR_START,7);out.push(Object.assign({t,k,acc},take(acc,e)))}));
  ts.forEach(t=>{if(!t.needC||has(t,'hookx'))return;const acc=trAcc(t);out.push(Object.assign({t,k:'hookx',acc},take(acc,addDays(today,1))))});
  ts.forEach(t=>{const s=trStep(t.id,'feed90');const acc=trAcc(t);const vd=trVerdict(t);const gap=vd==='win'?60:vd==='lose'?120:90;
    const d=s.posted?ymd(new Date(s.at||Date.now())):s.date||addDays(made(t),gap);out.push({t,k:'feed90',acc,date:s.posted?d:(d<today?today:d),time:'',posted:s.posted?1:0})});
  out.sort((a,b)=>(a.date+(a.time||'99')).localeCompare(b.date+(b.time||'99')));trPlanC={t:Date.now(),v:out};setTimeout(trPush,0);return out}
const trTitle=t=>{const {r}=trRow(t);const h=r&&noEmoji(String(r.caption||'').split('\n')[0]).trim();return t.hook0||h||t.title||t.src};
const trTitle2=t=>noEmoji(trTitle(t));
/* caption IG untuk satu langkah: caption Sheet, baris pertama = hook baru (langkah hook) */
function trCapText(t,k){const {g,r}=trRow(t);let cap=r?capVariants(r.caption,g&&g.shopee).ig:trTitle(t);const h=trHookTxt(t,k);
  if(k!=='zoom'&&h){const ls=cap.split('\n');ls[0]=h;cap=ls.join('\n')}return cap}
/* sebab langkah ni TAK boleh auto-post ('' = boleh) */
function trBlock(o){const t=o.t,k=o.k;const s=trStep(t.id,k);if(s.hold)return 'Held';if(trIg(t,k).st==='manual')return 'You post this one';
  const {r}=trRow(t);if(!r)return 'No caption in Sheet';
  if(o.acc==='miracikcit'&&r.tab!=='NON'&&typeof sellOf==='function'&&sellOf(r,'miracikcit')!=='soft')return 'Not Soft: mark Soft, or ✎ move to @miracikcitjuga';
  return ''}
/* tulis trauto/plan untuk Mac mini: langkah trial 7 hari ke depan yang belum posted */
let trPushT=0;
function trPush(){if(typeof mode==='undefined'||mode!=='live'||!trPlanC.v||Date.now()-trPushT<15000)return;trPushT=Date.now();
  const today=ymd(new Date()),end=addDays(today,6);
  const items=trPlanC.v.filter(o=>o.k!=='feed90'&&!o.posted&&!o.skip&&o.date>=today&&o.date<=end)
    .map(o=>({id:o.t.id,k:o.k,acc:o.acc,date:o.date,time:o.time,cap:trCapText(o.t,o.k),block:trBlock(o)}));
  const cur=get('trauto','plan')||{};if(JSON.stringify(cur.items||[])===JSON.stringify(items))return;
  save('trauto',{id:'plan',at:Date.now(),items},true)}
/* status auto satu langkah: {c, x} untuk pil, null = mod manual */
function trAuto(o){const t=o.t,k=o.k;if(k==='feed90')return null;const g=trIg(t,k),st=trStat(),set=trSet();
  if(g.st==='posted')return {c:'ok',x:'Posted by Mac'};if(trStep(t.id,k).posted)return null;
  if(g.st==='posting')return {c:'warn',x:'Posting to IG',spin:1};
  if(g.st==='error')return {c:'bad',x:'Failed: '+String(g.err||'').slice(0,90),err:1};
  /* 3 Dis: Mac tak pasti post dah terbit (jawapan IG terputus). Semak IG dulu sebelum Try again. */
  if(g.st==='check')return {c:'warn',x:'Check IG first, it may already be posted',err:1};
  if(trStep(t.id,k).skip)return {c:'muted',x:'Skipped'};
  const conn=(st.conn||{})[o.acc];if(!set.on||!conn||!conn.ok)return null;
  const b=trBlock(o);if(b)return {c:b==='Held'?'warn':'muted',x:b};
  if(set.paused)return {c:'warn',x:'Paused'};if((st.stop||{})[o.acc])return {c:'bad',x:'Stopped for @'+o.acc};
  return {c:'tr',x:'Auto '+(o.time?timeLbl(o.time):'')}}
const trTag=k=>`<span class="trtag${k==='feed90'?' f':''}">${TR_TAG[k]}</span>`;
function trBest(t){let best='zoom',bv=-1;TR_KEYS.forEach(k=>{const v=trViews(t,k);if(v>bv&&t.steps&&t.steps[k]&&t.steps[k].drive){bv=v;best=k}});return best}
const trDrv=id=>'https://drive.google.com/file/d/'+encodeURIComponent(id)+'/view';
/* butang video bulat 🎥 macam kad posting; belum siap = pil status */
function trVid(t,k){const s=(t.steps||{})[k==='feed90'?trBest(t):k]||{};
  if(s.purged)return `<span class="pill tpnf">${k==='feed90'?'Trial deleted · use the original video':'Posted · file deleted'}</span>`;
  if(s.st==='ready'&&s.drive)return `<a class="tpvb" href="${esc(trDrv(s.drive))}" target="_blank" rel="noopener" aria-label="Download video">🎥</a>`;
  const [txt,c]=s.st==='render'?['Making video','warn']:s.st==='upload'?['Upload '+(s.pct||0)+'%','warn']:s.st==='error'?['Failed on Mac','bad']:['Waiting for Mac','muted'];
  return `<span class="pill tpnf" style="--pc:var(--${c})">${c==='bad'?'':'<i class="spin"></i>'}${txt}</span>`}
const trAllDone=t=>TR_KEYS.filter(k=>k!=='hookx'||t.needC).every(k=>trPosted(t,k)||trStep(t.id,k).skip)&&trStep(t.id,'feed90').posted;
/* Jadual: sel dalam hari (dipanggil dari tpSched) */
function trDayItems(date){return S.trials.length?trPlan().filter(o=>o.date===date&&!o.skip):[]}
function trDay(L){if(!L.length)return '';const times=[...new Set(L.map(o=>o.time||''))].sort((a,b)=>(a||'99').localeCompare(b||'99'));
  return `<p class="pp-sec">Trial reels · IG only</p><div class="tpslots">${times.map(t=>{const m=t?(String(timeLbl(t)).match(/^(.*?)(am|pm)$/)||[0,timeLbl(t),'']):[0,'Any',''];
    return `<div class="tpslot"><span class="tptm">${m[1]}<small>${m[2].toUpperCase()}</small></span>${SCHED_ACC.map(a=>{const os=L.filter(o=>(o.time||'')===t&&o.acc===a);if(!os.length)return '<div></div>';
      return os.map(o=>{const done=trPosted(o.t,o.k)||o.k==='feed90'&&trStep(o.t.id,o.k).posted;const au=trAuto(o);
        const tick=au&&!done?`<span class="pill trau ${au.c}">${au.spin?'<i class="spin"></i>':''}${esc(au.x)}</span>`:`<button type="button" class="trp" data-act="trPost" data-id="${esc(o.t.id+'|'+o.k)}" aria-pressed="${!!done}">${o.k==='feed90'?'IG feed':'IG trial'}</button>`;
        return `<div class="tpcell glass tr${done?' all':''}">${tpWho(a)}${done?`<span class="tpok" aria-label="Posted">✓</span>`:`<button type="button" class="tpjump" data-act="tpJump" data-id="trv-${esc(o.t.id)}-${o.k}" aria-label="Jump to trial card">↓</button>`}${trTag(o.k)}<span class="tphook">${esc(trTitle2(o.t))}</span><div class="tptk">${tick}</div></div>`}).join('')}).join('')}</div>`}).join('')}</div>`}
/* stats yang Mac mini tarik: hari ke-3 kalau ada, kalau tak 24 jam */
function trStatsHtml(t,k,base){const st=trIg(t,k).stats||{};const d=st.d7||st.d3||st.d1;if(!d)return '';const lbl=st.d7?'Day 7':st.d3?'Day 3':'24 hours';
  const v=+d.views||0;const win=st.d3&&(+st.d3.views||0)>=base;
  return `<div class="trst"><div><b>${v.toLocaleString()}</b>views</div><div><b>${d.pct!=null?d.pct+'%':'·'}</b>watched</div><div><b>${(+d.saved||0).toLocaleString()}</b>saves</div><div><b>${(+d.shares||0).toLocaleString()}</b>shares</div></div>
    <div class="trview"><span class="tpgl">${lbl}</span>${st.d3?(win?`<span class="pill" style="--pc:var(--ok)">Winner · ${(+st.d3.views).toLocaleString()}</span>`:`<span class="pill">Below normal ${base.toLocaleString()}</span>`):''}${trIg(t,k).link?`<a class="pill tpnf" href="${esc(trIg(t,k).link)}" target="_blank" rel="noopener">Open in IG</a>`:''}</div>`}
/* Baris satu langkah dalam kad Trial (gaya baris .vid kad posting) */
function trRowHtml(o){const {t,k,acc}=o;const s=trStep(t.id,k);const id=t.id+'|'+k;const base=TR_BASE[acc]||3000;const v=trViews(t,k);const today=ymd(new Date());
  const posted=k==='feed90'?!!s.posted:trPosted(t,k);const au=trAuto(o);const g=trIg(t,k);
  const late=!posted&&!o.skip&&dayDiff(today,o.date)<=0&&!au;
  const when=`<button type="button" class="pill tpwhen${late?' late':''}" data-act="trMove" data-id="${esc(id)}">${esc(tpDayLbl(o.date))}${o.time?' · '+timeLbl(o.time):''} ✎</button>`;
  const ht=trHookTxt(t,k);
  const ttl=k==='zoom'?'Same video, zoomed 1.05x':k==='feed90'?'Normal post (not a trial). Video = the version with more views'
    :`${k==='hookx'?'Second chance, winner-style hook':'New hook'}: <b>${esc(ht||'writing…')}</b> ${posted?'':`<button type="button" class="pill tpnf" data-act="trHook" data-id="${esc(id)}">Change ✎</button>`}`;
  const autoRow=au&&!posted?`<div class="trview"><span class="pill trau ${au.c}">${au.spin?'<i class="spin"></i>':''}${esc(au.x)}</span>${au.err
      ?`<button type="button" class="btn sm" data-act="igTrialRetry" data-id="${esc(id)}">Try again</button><button type="button" class="btn sm" data-act="trMine" data-id="${esc(id)}">Post myself</button>`
      :g.st==='posting'?'':`<button type="button" class="btn sm" data-act="trHold" data-id="${esc(id)}">${s.hold?'Resume':'Hold'}</button><button type="button" class="btn sm" data-act="trSkip" data-id="${esc(id)}">${s.skip?'Undo skip':'Skip'}</button>`}</div>`
    :o.skip?`<div class="trview"><span class="pill">Skipped</span><button type="button" class="btn sm" data-act="trSkip" data-id="${esc(id)}">Undo skip</button></div>`:'';
  const auto=g.st==='posted';
  const stats=auto?trStatsHtml(t,k,base):'';
  const shareTxt=auto&&(trSet().grad||'auto')==='auto'?`<span class="meta">IG shares it to your followers if it performs</span>`:chk(s.shared,'trShare',id,'Shared to profile');
  const res=posted&&v?(v>=base?`<span class="pill" style="--pc:var(--ok)">Winner · ${v.toLocaleString()}</span>`:`<span class="pill">Below normal · ${v.toLocaleString()}</span>`):'';
  const views=posted&&k!=='feed90'&&!auto?`<div class="trview"><span class="tpgl">Views</span><input class="inp" id="trv-in-${esc(id)}" type="number" inputmode="numeric" min="0" value="${v||''}" placeholder="day 3 · normal ${base.toLocaleString()}" data-trv="${esc(id)}" aria-label="Views after 3 days">${res}${v>=base?shareTxt:''}</div>`
    :auto&&v>=base?`<div class="trview">${shareTxt}</div>`:'';
  const manual=!auto&&!(au&&!posted)&&!o.skip;
  return `<div class="vid${posted&&(k==='feed90'||v&&(v<base||s.shared||auto))||o.skip?' trdone':''}" id="trv-${esc(t.id)}-${k}">
    <div class="rowh" style="align-items:center;gap:6px"><div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0">${when}${trTag(k)}<i class="tpbr"></i>${tpWho(acc)}</div><div class="tptop">${trVid(t,k)}</div></div>
    <div class="tptitle">${ttl}</div>${autoRow}${stats}
    ${manual?`<div class="tpcg"><span class="tpgl">Copy</span><div class="tpacts"><button class="ig" data-act="trCap" data-id="${esc(id)}">${IC.copy}IG</button><span></span><span></span><span></span></div>
    <span class="tpgl">Posted</span><div class="tptk"><button type="button" class="trp" data-act="trPost" data-id="${esc(id)}" aria-pressed="${!!posted}">${k==='feed90'?'IG feed':'IG trial'}</button><span></span><span></span><span></span></div></div>`:''}${views}</div>`}
/* ---------- kotak Trial Reels Auto (atas kad Trial) ---------- */
function trAutoBox(){const set=trSet(),st=trStat();const conn=st.conn||{};const any=SCHED_ACC.some(a=>(conn[a]||{}).ok);
  const accs=SCHED_ACC.map(a=>{const c=conn[a]||{};const stop=(st.stop||{})[a];
    return `<div class="trac"><span>${tpWho(a)}</span>${c.ok?`<span class="pill" style="--pc:var(--ok)">Connected${c.exp?' · key until '+esc(tpDayLbl(ymd(new Date(c.exp)))):''}</span>`:c.err?`<span class="pill" style="--pc:var(--bad)">Key problem</span>`:'<span class="pill">Not connected</span>'}
      ${stop?`<span class="pill" style="--pc:var(--bad)">Stopped</span><button type="button" class="btn sm" data-act="trUnstop" data-id="${a}">Try again</button>`:''}</div>${stop?`<p class="meta" style="margin:2px 0 6px">${esc(stop)}</p>`:''}`}).join('');
  if(!any)return `<div class="card glass tpc tr trauto"><div class="rowh"><h3 style="font-size:14px">Trial Reels Auto</h3>${tok(0)}</div>${accs}<p class="meta">Not connected to Instagram yet. Claude sets this up with you once, then the Mac mini posts trials by itself.</p></div>`;
  const on=!!set.on,cap=trTimes('miracikcit').length,grad=set.grad||'auto';
  const ask=on&&set.onAt&&Date.now()-set.onAt>14*864e5&&(+set.cap||3)<5&&!set.capAsked;
  return `<div class="card glass tpc tr trauto"><div class="rowh"><h3 style="font-size:14px">Trial Reels Auto</h3>${tok(0)}</div>${accs}
    <div class="trrow"><span class="tpgl">Auto post</span><div class="btns"><button type="button" class="btn sm${on?' solid trb':''}" data-act="trAutoOn" data-x="1">On</button><button type="button" class="btn sm${on?'':' solid trb'}" data-act="trAutoOn" data-x="0">Off</button>${on?`<button type="button" class="btn sm${set.paused?' solid trb':''}" data-act="trPause">${set.paused?'Resume all':'Pause all'}</button>`:''}</div></div>
    <div class="trrow"><span class="tpgl">Per day</span><div class="btns">${[3,4,5].map(n=>`<button type="button" class="btn sm${cap===n&&!(set.times||{}).miracikcit?' solid trb':''}" data-act="trCapSet" data-x="${n}">${n}</button>`).join('')}<button type="button" class="btn sm${(set.times||{}).miracikcit?' solid trb':''}" data-act="trTimesEd">Own times</button></div></div>
    <div class="trrow"><span class="tpgl">Winner</span><div class="btns"><button type="button" class="btn sm${grad==='auto'?' solid trb':''}" data-act="trGrad" data-x="auto">IG shares it</button><button type="button" class="btn sm${grad==='manual'?' solid trb':''}" data-act="trGrad" data-x="manual">I share myself</button></div></div>
    ${ask?`<div class="trask"><span>2 weeks of auto trials done. Go up to 5 a day?</span><button type="button" class="btn sm solid trb" data-act="trCapSet" data-x="5">Yes, 5</button><button type="button" class="btn sm" data-act="trCapNo">Not now</button></div>`:''}
    ${on?'':'<p class="meta">Off: you post trials yourself like before. Studio still pulls stats for trials the Mac posted.</p>'}</div>${trLearnBox()}${trQsBox()}`}
/* laporan mingguan "Apa yang menang" (ditulis Mac mini Ahad malam) */
function trLearnBox(){const L=get('trauto','learn');const set=trSet();const H=get('trauto','hooks')||{};const slot=trSlotTip();
  const fresh=L&&L.status==='baru'&&!(set.learnSkip||[]).includes(L.week)&&!(H.ok||[]).some(x=>x.week===L.week);
  if(!fresh&&!slot)return '';
  return `<div class="card glass tpc tr trlearn"><div class="rowh"><h3 style="font-size:14px">What won${fresh?' · week '+esc(String(L.week).split('-W')[1]||''):''}</h3>${tok(fresh?6000:0,'laporan mingguan','Sonnet')}</div>
    ${fresh?`<ul class="insol">${(L.points||[]).map(p=>`<li>${esc(p)}</li>`).join('')}</ul>
    ${(L.hooks||[]).length?`<p class="tpgl">Winning hooks</p><div class="trhk">${L.hooks.map(h=>`<span>${esc(h)}</span>`).join('')}</div>`:''}
    ${(L.avoid||[]).length?`<p class="tpgl" style="margin-top:8px">Avoid</p><ul class="insol">${L.avoid.map(p=>`<li>${esc(p)}</li>`).join('')}</ul>`:''}
    <div class="btns" style="justify-content:flex-end;margin-top:8px"><button type="button" class="btn sm" data-act="trLearnNo">✕ Ignore</button><button type="button" class="btn sm solid trb" data-act="trLearnOk">✓ Use for hooks &amp; scripts</button></div>`:''}
    ${slot?`<div class="trask"><span>${slot}</span><button type="button" class="btn sm" data-act="trTimesEd">Change times</button></div>`:''}</div>`}
/* masa post paling kuat / lemah (0 token): perlukan 3 minggu data, 6 trial dengan stats hari ke-3 setiap akaun */
function trSlotTip(){const by={},first={};S.trials.forEach(t=>Object.values(t.ig||{}).forEach(g=>{const d=(g.stats||{}).d3;if(!d||!g.at||!g.acc)return;
    first[g.acc]=Math.min(first[g.acc]||Infinity,g.at);const h=new Date(g.at).getHours();const k=g.acc+'|'+String(h).padStart(2,'0')+':00';(by[k]=by[k]||[]).push(+d.views||0)}));
  const out=[];SCHED_ACC.forEach(a=>{if(!first[a]||Date.now()-first[a]<21*864e5)return;const rows=Object.entries(by).filter(([k,v])=>k.startsWith(a+'|')&&v.length>=2)
      .map(([k,v])=>({h:k.split('|')[1],avg:v.reduce((x,y)=>x+y,0)/v.length,n:v.length}));if(rows.length<3||rows.reduce((x,r)=>x+r.n,0)<6)return;
    rows.sort((x,y)=>y.avg-x.avg);const b=rows[0],w=rows[rows.length-1];if(b.avg<w.avg*1.3)return;
    out.push(`@${a}: ${timeLbl(b.h)} is strongest (${Math.round(b.avg).toLocaleString()} views avg), ${timeLbl(w.h)} weakest (${Math.round(w.avg).toLocaleString()}).`)});
  return out.map(esc).join(' ')}
/* soalan dari komen trial (orang bukan follower) */
function trQsBox(){const Q=(get('trauto','qs')||{}).items||[];const set=trSet();const done=set.qsDone||[];const L=Q.filter(q=>!done.includes(q.at+'')).slice(-6).reverse();if(!L.length)return '';
  return `<div class="card glass tpc tr"><div class="rowh"><h3 style="font-size:14px">Questions from trial comments</h3>${tok(0)}</div>
    ${L.map(q=>`<div class="trq"><p>${esc(q.t)}</p><span class="meta">${esc(q.src||'')}</span><div class="btns"><button type="button" class="btn sm" data-act="trQsDel" data-id="${q.at}">✕</button><button type="button" class="btn sm solid trb" data-act="trQsIdea" data-id="${q.at}">Make idea</button></div></div>`).join('')}</div>`}
/* Kad Trial di bawah Posting cards: satu kad setiap video (macam kad produk), video yang ada langkah 7 hari ni atau perlu semak views */
function trCards(){if(!S.trials.length)return '';const today=ymd(new Date()),end=addDays(today,6);const P=trPlan();
  const need=o=>{if(!o.posted||o.k==='feed90'||trIg(o.t,o.k).st==='posted')return false;const s=trStep(o.t.id,o.k);const v=+s.views||0;return !v&&Date.now()-(s.at||0)>=3*864e5||v>=(TR_BASE[o.acc]||3000)&&!s.shared};
  const err=o=>!o.posted&&trIg(o.t,o.k).st==='error';
  const fresh=o=>o.posted&&trIg(o.t,o.k).st==='posted'&&o.date>=addDays(today,-8);
  const ids=[...new Set(P.filter(o=>!o.posted&&!o.skip&&o.date<=end||o.posted&&o.date===today||need(o)||err(o)||fresh(o)).map(o=>o.t.id))];
  const later=P.filter(o=>!o.posted&&!o.skip&&o.date>end&&o.k!=='feed90').length;
  const firstOf=id=>P.filter(o=>o.t.id===id&&!o.posted).map(o=>o.date+(o.time||'99'))[0]||'0';
  const urg=id=>P.some(o=>o.t.id===id&&(need(o)||err(o)));
  ids.sort((a,b)=>{const na=urg(a),nb=urg(b);return na!==nb?(na?-1:1):firstOf(a).localeCompare(firstOf(b))});
  return `<p class="tpday" id="trbox" style="margin-top:14px">Trial cards · IG only</p>${trAutoBox()}<div class="list">${ids.map(id=>{const t=S.trials.find(x=>x.id===id);const rows=P.filter(o=>o.t===t);const chk3=rows.some(need),bad=rows.some(err);
    return `<div class="card glass tpc tr" id="trg-${esc(id)}"><div class="rowh"><div><h3 style="font-size:14px">${bad?'<span class="pill" style="--pc:var(--bad);margin-right:6px">Post failed</span>':chk3?'<span class="pill" style="--pc:var(--warn);margin-right:6px">Check views</span>':''}${esc(trTitle2(t))}</h3><div class="meta">Trial reels · ${esc(t.title||t.src)}</div></div>
      ${trAllDone(t)?`<button class="btn sm" data-act="trClear" data-id="${esc(id)}">Clear files</button>`:''}</div>${rows.map(trRowHtml).join('')}</div>`}).join('')||'<div class="empty">No trial reels this week.</div>'}</div>${later?`<p class="meta" style="margin:6px 4px 0">${later} more trial reels after this week.</p>`:''}`}
/* Cip: tab To Publish (atas) dan kad Home */
function trHomeChip(){if(!S.trials.length)return '';const today=ymd(new Date());const set=trSet();const st=trStat();
  const n=trPlan().filter(o=>o.date===today&&o.k!=='feed90'&&!o.posted&&!o.skip).length;
  const bad=S.trials.some(t=>TR_KEYS.some(k=>trIg(t,k).st==='error'&&!trPosted(t,k)&&!trStep(t.id,k).skip))||Object.keys(st.stop||{}).length;
  const auto=set.on&&SCHED_ACC.some(a=>((st.conn||{})[a]||{}).ok);
  return (n?`<button type="button" class="tpchip trchip" data-act="trGo"><b>${n}</b> trial reel${n>1?'s':''} today${auto&&!set.paused?' · auto':''}</button>`:'')
    +(bad?`<button type="button" class="tpchip w" data-act="trGo">Trial post failed</button>`:'')
    +(auto?`<button type="button" class="tpchip trchip" data-act="trPause">${set.paused?'▶ Resume trials':'❚❚ Pause trials'}</button>`:'')}
A.trGo=()=>{go('ready');setTimeout(()=>{const c=document.getElementById('trbox');if(c)c.scrollIntoView({behavior:'smooth',block:'start'})},450)};
A.trPost=el=>{const [id,k]=el.dataset.id.split('|');const s=trStep(id,k);trSave(id,k,s.posted?{posted:false,at:null}:{posted:true,at:Date.now()});trPlanC.t=0;toast(s.posted?'Unticked':k==='feed90'?'Marked posted to feed':'Marked posted as trial. Check views in 3 days')};
A.trShare=el=>{const [id,k]=el.dataset.id.split('|');trSave(id,k,{shared:!trStep(id,k).shared})};
document.addEventListener('change',e=>{const el=e.target;if(!el||!el.dataset||!el.dataset.trv)return;const [id,k]=el.dataset.trv.split('|');trSave(id,k,{views:+el.value||0})});
A.trCap=el=>{const [id,k]=el.dataset.id.split('|');const t=S.trials.find(x=>x.id===id);if(!t)return;const {r}=trRow(t);copyText(trCapText(t,k),r?'IG caption copied':'No caption in Sheet, copied the hook only')};
A.trHook=el=>{const [id,k0]=el.dataset.id.split('|');const k=k0||'hook';const t=S.trials.find(x=>x.id===id);if(!t)return;
  modal(`<h2>New hook · ${esc(TR_LBL[k]||'')}</h2><p class="meta">Shows on the first 2 seconds. Mac mini makes the video again.</p><input class="inp" id="trHookIn" maxlength="70" value="${esc(trHookTxt(t,k))}"><div class="btns" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-act="closeModal">Cancel</button><button class="btn solid trb" data-act="trHookGo" data-id="${esc(id+'|'+k)}">Make video</button></div>`)};
A.trHookGo=async el=>{const h=($('#trHookIn')||{}).value||'';if(!h.trim()){toast('Write the hook first');return}closeModal();const [id,k]=el.dataset.id.split('|');
  if(!window.studioJob){toast('Needs Studio connection');return}toast('Sent to Mac mini');try{await studioJob('trial_hook',{id,k,hook:h.trim()},60000)}catch(e){toast('Mac mini did not answer')}};
A.trMove=el=>{const [id,k]=el.dataset.id.split('|');const t=S.trials.find(x=>x.id===id);if(!t)return;const o=trPlan().find(x=>x.t===t&&x.k===k)||{};const acc=trAcc(t);
  modal(`<h2>${esc(TR_LBL[k])}</h2><p class="meta">${esc(trTitle(t))}</p><label class="meta" for="trDay">Day</label><input class="inp" id="trDay" type="date" value="${esc(o.date||'')}">
   <p class="meta" style="margin:12px 0 6px">Account (applies to all steps of this video)</p><div class="btns">${SCHED_ACC.map(a=>`<button class="btn sm${a===acc?' solid trb':''}" data-act="trAccSet" data-id="${esc(id)}" data-x="${a}">@${a}</button>`).join('')}</div>
   <div class="btns" style="justify-content:flex-end;margin-top:14px"><button class="btn" data-act="trDayClear" data-id="${esc(el.dataset.id)}">Let app choose</button><button class="btn solid trb" data-act="trDaySet" data-id="${esc(el.dataset.id)}">Save</button></div>`)};
A.trDaySet=el=>{const [id,k]=el.dataset.id.split('|');const d=($('#trDay')||{}).value;if(d)trSave(id,k,{date:d});trPlanC.t=0;closeModal();toast('Day saved')};
A.trDayClear=el=>{const [id,k]=el.dataset.id.split('|');trSave(id,k,{date:null});trPlanC.t=0;closeModal()};
A.trAccSet=el=>{const m=JSON.parse(JSON.stringify(trMeta(el.dataset.id)));m.acc=el.dataset.x;save('trialmeta',m);trPlanC.t=0;closeModal();toast('Account set to @'+el.dataset.x)};
A.trClear=el=>confirmBox('Clear the trial files for this video? Mac files go to Trash, Drive files to Drive bin.',async()=>{if(!window.studioJob)return;toast('Clearing');try{await studioJob('trial_clear',{id:el.dataset.id},60000);toast('Trial files cleared')}catch(e){toast('Mac mini did not answer')}},'Yes, clear');
/* Trial Reels Auto: butang */
A.trHold=el=>{const [id,k]=el.dataset.id.split('|');const h=!trStep(id,k).hold;trSave(id,k,{hold:h});trPlanC.t=0;trPushT=0;toast(h?'Held. Mac will not post this one':'Back on auto')};
A.trSkip=el=>{const [id,k]=el.dataset.id.split('|');const sk=!trStep(id,k).skip;trSave(id,k,{skip:sk,hold:false});trPlanC.t=0;trPushT=0;toast(sk?'Skipped':'Back in the plan')};
/* 3 Dis: tindakan Trial sendiri. */
A.igTrialRetry=async el=>{const [id,k]=el.dataset.id.split('|');if(!window.studioJob){toast('Needs Studio connection');return}toast('Trying again on Mac mini');try{await studioJob('ig_retry',{id,k},60000);toast('Mac will try in the next few minutes')}catch(e){toast('Mac mini did not answer')}};
A.trMine=async el=>{const [id,k]=el.dataset.id.split('|');if(!window.studioJob){toast('Needs Studio connection');return}try{await studioJob('ig_manual',{id,k},60000);trPlanC.t=0;toast('Copy the caption and post it in IG, then tick IG trial')}catch(e){toast('Mac mini did not answer')}};
A.trUnstop=async el=>{if(!window.studioJob){toast('Needs Studio connection');return}try{await studioJob('ig_retry',{acc:el.dataset.id},60000);toast('@'+el.dataset.id+' back on auto')}catch(e){toast('Mac mini did not answer')}};
A.trAutoOn=el=>{const on=el.dataset.x==='1';const s=trSet();trSetSave(on?{on:true,paused:false,onAt:s.onAt||Date.now()}:{on:false});trPushT=0;toast(on?'Auto post on. Mac posts trials at their times':'Auto post off. You post trials yourself')};
A.trPause=()=>{const p=!trSet().paused;trSetSave({paused:p});toast(p?'All trial posting paused':'Trial posting resumed')};
A.trCapSet=el=>{const n=+el.dataset.x;const s=trSet();const t=Object.assign({},s.times||{});SCHED_ACC.forEach(a=>delete t[a]);trSetSave({cap:n,times:t,capAsked:true});toast(n+' trials a day per account')};
A.trCapNo=()=>{trSetSave({capAsked:true})};
A.trGrad=el=>{trSetSave({grad:el.dataset.x});toast(el.dataset.x==='auto'?'IG shares winners to your followers by itself':'You share winners yourself in IG')};
A.trTimesEd=()=>{modal(`<h2>Trial post times</h2><p class="meta">One box per post. Leave empty to remove. Applies to new plans.</p>${SCHED_ACC.map(a=>`<p class="tpgl" style="margin:12px 0 6px">@${a}</p><div class="btns">${[0,1,2,3,4].map(i=>`<input class="inp trtm" type="time" id="trtm-${a}-${i}" value="${esc(trTimes(a)[i]||'')}">`).join('')}</div>`).join('')}
  <div class="btns" style="justify-content:flex-end;margin-top:14px"><button class="btn" data-act="trTimesReset">Use default</button><button class="btn solid trb" data-act="trTimesSave">Save</button></div>`)};
A.trTimesSave=()=>{const t={};SCHED_ACC.forEach(a=>{const v=[0,1,2,3,4].map(i=>($('#trtm-'+a+'-'+i)||{}).value).filter(Boolean);if(v.length)t[a]=[...new Set(v)].sort()});trSetSave({times:t});closeModal();toast('Times saved')};
A.trTimesReset=()=>{trSetSave({times:{}});closeModal();toast('Default times')};
A.trLearnOk=()=>{const L=get('trauto','learn');if(!L)return;const H=get('trauto','hooks')||{id:'hooks'};const ok=(H.ok||[]).filter(x=>x.week!==L.week);ok.push({week:L.week,points:L.points||[],hooks:L.hooks||[],avoid:L.avoid||[],at:Date.now()});
  save('trauto',{id:'hooks',ok:ok.slice(-8)});toast('Saved. New hooks and scripts will follow this')};
A.trLearnNo=()=>{const L=get('trauto','learn');if(!L)return;const s=trSet();trSetSave({learnSkip:[...(s.learnSkip||[]),L.week].slice(-20)});toast('Ignored')};
A.trQsDel=el=>{const s=trSet();trSetSave({qsDone:[...(s.qsDone||[]),el.dataset.id].slice(-200)})};
A.trQsIdea=el=>{const q=((get('trauto','qs')||{}).items||[]).find(x=>String(x.at)===el.dataset.id);if(!q)return;
  save('items',{title:q.t.slice(0,80),stage:'ideas',stageAt:{ideas:Date.now()},src:{type:'text',text:'Soalan dari komen Trial Reel ('+(q.src||'')+'):\n'+q.t,asset:'',name:''}},true);
  const s=trSet();trSetSave({qsDone:[...(s.qsDone||[]),el.dataset.id].slice(-200)});toast('Added to Ideas')};
