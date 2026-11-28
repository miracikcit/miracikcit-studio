/* ---------- TRIAL REELS (29 Nov 2026, Mira) ----------
   IG sahaja. Trial Reel = IG tunjuk pada BUKAN follower sahaja. Peraturan "opening / ending mesti berbeza" TAK terpakai di sini.
   Mac mini (mac-mini/trial.py) buat dua versi setiap final dalam 00. TO POST FINAL: Trial A zoom 1.05x, Trial B hook baru
   (2 s pertama kabur + teks hook). Doc `trials/<id>` = worker sahaja tulis. App tulis `trialmeta/<id>`:
   {acc, p:{zoom|hook|feed90:{posted, at, views, shared, date}}}.
   Jadual (0 token, dikira dalam app): video lama (old) mula 30 Nov, video baru = final + 7 hari; Trial B = 7 hari lepas Trial A;
   Feed again = final + 90 hari. Had 3 trial setiap akaun sehari (10am, 2pm, 9pm). Langkah terlepas = pindah ke hari kosong seterusnya.
   Semak views 3 hari lepas post: lebih dari biasa (miracikcit 3,000 / juga 150) = Winner, share ke profile. */
const TR_START='2026-11-30',TR_TIMES=['10:00','14:00','21:00'],TR_CAP=3;
const TR_BASE={miracikcit:3000,miracikcitjuga:150};
const TR_LBL={zoom:'Trial A · Zoom 1.05x',hook:'Trial B · New hook',feed90:'Feed again'};
const trMeta=id=>get('trialmeta',id)||{id,p:{}};
const trStep=(id,k)=>(trMeta(id).p||{})[k]||{};
function trSave(id,k,patch){const m=JSON.parse(JSON.stringify(trMeta(id)));m.p=m.p||{};m.p[k]=Object.assign({},m.p[k]||{},patch);save('trialmeta',m)}
function trRow(t){const gs=parseSheet()||[];const g=gs.length?matchFile(t.src,gs):null;if(!g)return {g:null,r:null};
  const vm=t.src.match(/_(\d+)(?:_|\.)/);const r=g.rows.find(x=>x.vid&&vm&&String(x.vid)===vm[1])||g.rows[0]||null;return {g,r}}
function trAcc(t){const m=trMeta(t.id);if(m.acc)return m.acc;const {g}=trRow(t);const a=g&&g.rows.map(r=>r.sch&&r.sch.acc).find(Boolean);return SCHED_ACC.includes(a)?a:'miracikcit'}
/* Pelan semua langkah: [{t, k, acc, date, time, posted}] */
let trPlanC={t:0,v:null};
function trPlan(){if(Date.now()-trPlanC.t<3000&&trPlanC.v)return trPlanC.v;const today=ymd(new Date());const occ={},out=[];
  const ts=S.trials.filter(t=>t.steps).slice().sort((a,b)=>(b.made||0)-(a.made||0));
  const take=(acc,from)=>{let d=from<today?today:from;for(let i=0;i<400;i++){const n=occ[acc+'|'+d]||0;if(n<TR_CAP){occ[acc+'|'+d]=n+1;return {date:d,time:TR_TIMES[n]}}d=addDays(d,1)}return {date:d,time:TR_TIMES[0]}};
  const fix=(acc,d)=>{const n=occ[acc+'|'+d]||0;occ[acc+'|'+d]=n+1;return TR_TIMES[Math.min(n,2)]};
  const made=t=>ymd(new Date(t.made||Date.now()));
  /* langkah yang dah posted / tarikh dipin duduk dulu */
  ts.forEach(t=>['zoom','hook'].forEach(k=>{const s=trStep(t.id,k);const acc=trAcc(t);if(s.posted){const d=ymd(new Date(s.at||Date.now()));out.push({t,k,acc,date:d,time:fix(acc,d),posted:1})}else if(s.date){out.push({t,k,acc,date:s.date<today?today:s.date,time:fix(acc,s.date<today?today:s.date)})}}));
  const has=(t,k)=>out.find(o=>o.t===t&&o.k===k);
  ts.forEach(t=>{if(has(t,'zoom'))return;const acc=trAcc(t);const e=t.old?TR_START:addDays(made(t),7);out.push(Object.assign({t,k:'zoom',acc},take(acc,e)))});
  ts.forEach(t=>{if(has(t,'hook'))return;const acc=trAcc(t);const z=has(t,'zoom');out.push(Object.assign({t,k:'hook',acc},take(acc,addDays(z?z.date:TR_START,7))))});
  ts.forEach(t=>{const s=trStep(t.id,'feed90');const acc=trAcc(t);const d=s.posted?ymd(new Date(s.at||Date.now())):s.date||addDays(made(t),90);out.push({t,k:'feed90',acc,date:s.posted?d:(d<today?today:d),time:'',posted:s.posted?1:0})});
  out.sort((a,b)=>(a.date+(a.time||'99')).localeCompare(b.date+(b.time||'99')));trPlanC={t:Date.now(),v:out};return out}
const trTitle=t=>{const {r}=trRow(t);const h=r&&noEmoji(String(r.caption||'').split('\n')[0]).trim();return t.hook0||h||t.title||t.src};
function trFileBtn(t,k){if(k==='feed90'){const best=trBest(t);const s=best&&t.steps[best];return s&&s.drive?`<a class="btn sm solid trb" href="https://drive.google.com/file/d/${encodeURIComponent(s.drive)}/view" target="_blank" rel="noopener">${IC.dl}Download ${best==='zoom'?'Trial A':'Trial B'}</a>`:''}
  const s=(t.steps||{})[k]||{};
  if(s.st==='ready'&&s.drive)return `<a class="btn sm solid trb" href="https://drive.google.com/file/d/${encodeURIComponent(s.drive)}/view" target="_blank" rel="noopener">${IC.dl}Download</a>`;
  if(s.st==='render')return `<span class="pill" style="--pc:var(--warn)"><i class="spin"></i>Making video</span>`;
  if(s.st==='upload')return `<span class="pill" style="--pc:var(--warn)"><i class="spin"></i>Upload ${s.pct||0}%</span>`;
  if(s.st==='error')return `<span class="pill" style="--pc:var(--bad)">Failed on Mac mini</span>`;
  if(s.st==='ready')return `<span class="pill">On Mac only</span>`;
  return `<span class="pill" style="--pc:var(--muted)"><i class="spin"></i>Waiting for Mac mini</span>`}
function trBest(t){const a=+trStep(t.id,'zoom').views||0,b=+trStep(t.id,'hook').views||0;if(!a&&!b)return t.steps&&t.steps.hook&&t.steps.hook.drive?'hook':'zoom';return b>a?'hook':'zoom'}
function trCard(o){const {t,k,acc}=o;const s=trStep(t.id,k);const id=t.id+'|'+k;const base=TR_BASE[acc]||3000;const v=+s.views||0;
  const age=s.posted?Math.floor((Date.now()-(s.at||0))/864e5):0;
  if(k==='feed90')return `<div class="trc feed${s.posted?' done':''}"><div class="trtop"><span class="trbadge f">FEED AGAIN</span><span class="trstep">Not a trial · normal post</span>${tpWho(acc)}</div>
    <div class="trname">${esc(trTitle(t))}</div><div class="meta">90 days after the first post. Use the version with more views.</div>
    <div class="btns">${trFileBtn(t,k)}${trCapBtn(t,k)}${chk(s.posted,'trPost',id,'Posted to feed')}</div>${s.posted&&trAllDone(t)?`<button class="btn sm" data-act="trClear" data-id="${esc(t.id)}">${IC.trash||''}Clear trial files</button>`:''}</div>`;
  const res=s.posted&&v?(v>=base?`<span class="trres win">Winner · ${v.toLocaleString()} views</span>`:`<span class="trres flop">Below normal · ${v.toLocaleString()} views</span>`):'';
  return `<div class="trc${s.posted&&v&&(v<base||s.shared)?' done':''}" id="tr-${esc(t.id)}-${k}"><div class="trtop"><span class="trbadge">TRIAL</span><span class="trstep">${TR_LBL[k]}</span>${tpWho(acc)}<button class="trmv" data-act="trMove" data-id="${esc(id)}" aria-label="Change day or account">${IC.edit||'⋯'}</button></div>
    <div class="trname">${esc(trTitle(t))}</div>
    ${k==='hook'?`<div class="trhook"><span>New hook</span><b>${esc(t.hook2||'Writing hook…')}</b><button class="btn sm" data-act="trHook" data-id="${esc(t.id)}">Change</button></div>`:''}
    <div class="btns">${trFileBtn(t,k)}${trCapBtn(t,k)}${chk(s.posted,'trPost',id,'Posted as trial')}</div>
    ${s.posted?`<div class="trview"><label for="trv-${esc(id)}">${age>=3?'Views after 3 days':'Views (check on day 3)'}</label><input class="inp" id="trv-${esc(id)}" type="number" inputmode="numeric" min="0" value="${v||''}" placeholder="normal: ${base.toLocaleString()}" data-trv="${esc(id)}">${res}</div>
      ${v>=base?chk(s.shared,'trShare',id,'Shared to profile'):''}`:''}</div>`}
function trCapBtn(t,k){return `<button class="ig trcap" data-act="trCap" data-id="${esc(t.id+'|'+k)}">${IC.copy}IG caption</button>`}
const trAllDone=t=>['zoom','hook','feed90'].every(k=>trStep(t.id,k).posted);
/* Kotak dalam To Publish, di bawah jadual Reels */
function trialBox(){if(!S.trials.length)return '';const today=ymd(new Date()),end=addDays(today,6);const P=trPlan();
  const wk=P.filter(o=>!o.posted&&o.date<=end||o.posted&&o.date===today);const later=P.filter(o=>!o.posted&&o.date>end&&o.k!=='feed90').length;
  /* Posted 3+ hari tanpa views, atau Winner belum share ke profile: kekal di atas sampai selesai */
  const ck=P.filter(o=>{if(!o.posted||o.k==='feed90'||o.date===today)return false;const s=trStep(o.t.id,o.k);const v=+s.views||0;
    return !v&&Date.now()-(s.at||0)>=3*864e5||v>=(TR_BASE[o.acc]||3000)&&!s.shared});
  const days=[...new Set(wk.map(o=>o.date))].sort();const nT=wk.filter(o=>o.date===today&&o.k!=='feed90'&&!o.posted).length;
  const wins=S.trialmeta.reduce((n,m)=>n+['zoom','hook'].filter(k=>{const s=(m.p||{})[k]||{};const t=S.trials.find(x=>x.id===m.id);return t&&s.views&&+s.views>=(TR_BASE[trAcc(t)]||3000)}).length,0);
  return `<div class="trbox" id="trbox"><div class="trhd"><span class="trbadge big">TRIAL REELS</span><span class="trsub"><b>IG only.</b> Turn on <b>Trial</b> before you tap Share. Only non-followers see it.</span></div>
   <div class="trstats"><span><b>${nT}</b> today</span><span><b>${later}</b> after this week</span><span><b>${wins}</b> winners</span></div>
   ${ck.length?`<p class="tpday">Check views · ${ck.length}</p>${ck.map(o=>`<div class="trrow"><span class="trtm">Day 3</span>${trCard(o)}</div>`).join('')}`:''}
   ${days.map(d=>`<p class="tpday">${esc(tpDayLbl(d))}</p>${wk.filter(o=>o.date===d).map(o=>`<div class="trrow"><span class="trtm">${o.time?timeLbl(o.time):'Any slot'}</span>${trCard(o)}</div>`).join('')}`).join('')||'<p class="meta">No trial reels this week.</p>'}</div>`}
/* Kad Home: cip bilangan trial hari ni */
function trHomeChip(){if(!S.trials.length)return '';const today=ymd(new Date());const n=trPlan().filter(o=>o.date===today&&o.k!=='feed90'&&!o.posted).length;return n?`<button type="button" class="tpchip trchip" data-act="trGo"><b>${n}</b> trial reel${n>1?'s':''} today</button>`:''}
A.trGo=()=>{go('ready');setTimeout(()=>{const c=document.getElementById('trbox');if(c)c.scrollIntoView({behavior:'smooth',block:'start'})},450)};
A.trPost=el=>{const [id,k]=el.dataset.id.split('|');const s=trStep(id,k);trSave(id,k,s.posted?{posted:false,at:null}:{posted:true,at:Date.now()});trPlanC.t=0;toast(s.posted?'Unticked':k==='feed90'?'Marked posted to feed':'Marked posted as trial. Check views in 3 days')};
A.trShare=el=>{const [id,k]=el.dataset.id.split('|');trSave(id,k,{shared:!trStep(id,k).shared})};
document.addEventListener('change',e=>{const el=e.target;if(!el||!el.dataset||!el.dataset.trv)return;const [id,k]=el.dataset.trv.split('|');trSave(id,k,{views:+el.value||0})});
A.trCap=el=>{const [id,k]=el.dataset.id.split('|');const t=S.trials.find(x=>x.id===id);if(!t)return;const {g,r}=trRow(t);
  let cap=r?capVariants(r.caption,g&&g.shopee).ig:trTitle(t);
  if(k==='hook'&&t.hook2){const ls=cap.split('\n');ls[0]=t.hook2;cap=ls.join('\n')}
  copyText(cap,r?'IG caption copied':'No caption in Sheet, copied the hook only')};
A.trHook=el=>{const t=S.trials.find(x=>x.id===el.dataset.id);if(!t)return;
  modal(`<h2>New hook for Trial B</h2><p class="meta">Shows on the first 2 seconds. Mac mini makes the video again.</p><input class="inp" id="trHookIn" maxlength="70" value="${esc(t.hook2||'')}"><div class="btns" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-act="closeModal">Cancel</button><button class="btn solid trb" data-act="trHookGo" data-id="${esc(t.id)}">Make video</button></div>`)};
A.trHookGo=async el=>{const h=($('#trHookIn')||{}).value||'';if(!h.trim()){toast('Write the hook first');return}closeModal();
  if(!window.studioJob){toast('Needs Studio connection');return}toast('Sent to Mac mini');try{await studioJob('trial_hook',{id:el.dataset.id,hook:h.trim()},60000)}catch(e){toast('Mac mini did not answer')}};
A.trMove=el=>{const [id,k]=el.dataset.id.split('|');const t=S.trials.find(x=>x.id===id);if(!t)return;const o=trPlan().find(x=>x.t===t&&x.k===k)||{};const acc=trAcc(t);
  modal(`<h2>${esc(TR_LBL[k])}</h2><p class="meta">${esc(trTitle(t))}</p><label class="meta" for="trDay">Day</label><input class="inp" id="trDay" type="date" value="${esc(o.date||'')}">
   <p class="meta" style="margin:12px 0 6px">Account (applies to all steps of this video)</p><div class="btns">${SCHED_ACC.map(a=>`<button class="btn sm${a===acc?' solid trb':''}" data-act="trAccSet" data-id="${esc(id)}" data-x="${a}">@${a}</button>`).join('')}</div>
   <div class="btns" style="justify-content:flex-end;margin-top:14px"><button class="btn" data-act="trDayClear" data-id="${esc(el.dataset.id)}">Let app choose</button><button class="btn solid trb" data-act="trDaySet" data-id="${esc(el.dataset.id)}">Save</button></div>`)};
A.trDaySet=el=>{const [id,k]=el.dataset.id.split('|');const d=($('#trDay')||{}).value;if(d)trSave(id,k,{date:d});trPlanC.t=0;closeModal();toast('Day saved')};
A.trDayClear=el=>{const [id,k]=el.dataset.id.split('|');trSave(id,k,{date:null});trPlanC.t=0;closeModal()};
A.trAccSet=el=>{const m=JSON.parse(JSON.stringify(trMeta(el.dataset.id)));m.acc=el.dataset.x;save('trialmeta',m);trPlanC.t=0;closeModal();toast('Account set to @'+el.dataset.x)};
A.trClear=el=>confirmBox('Clear the trial files for this video? Mac files go to Trash, Drive files to Drive bin.',async()=>{if(!window.studioJob)return;toast('Clearing');try{await studioJob('trial_clear',{id:el.dataset.id},60000);toast('Trial files cleared')}catch(e){toast('Mac mini did not answer')}},'Yes, clear');
