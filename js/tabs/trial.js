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
/* 29 Nov petang (Mira): rupa SAMA macam tab posting. Trial duduk dalam jadual setiap hari (macam Photo posts: rel masa + dua
   lajur akaun, sel tpcell) dan kad Trial di bawah Posting cards (kad tpc, baris .vid, grid Copy / Posted). Tag ungu pastel = TRIAL. */
const TR_TAG={zoom:'Trial A · Zoom',hook:'Trial B · New hook',feed90:'Feed again'};
const trTag=k=>`<span class="trtag${k==='feed90'?' f':''}">${TR_TAG[k]}</span>`;
function trBest(t){const a=+trStep(t.id,'zoom').views||0,b=+trStep(t.id,'hook').views||0;if(!a&&!b)return t.steps&&t.steps.hook&&t.steps.hook.drive?'hook':'zoom';return b>a?'hook':'zoom'}
const trDrv=id=>'https://drive.google.com/file/d/'+encodeURIComponent(id)+'/view';
/* butang video bulat 🎥 macam kad posting; belum siap = pil status */
function trVid(t,k){const s=(t.steps||{})[k==='feed90'?trBest(t):k]||{};
  if(s.st==='ready'&&s.drive)return `<a class="tpvb" href="${esc(trDrv(s.drive))}" target="_blank" rel="noopener" aria-label="Download video">🎥</a>`;
  const [txt,c]=s.st==='render'?['Making video','warn']:s.st==='upload'?['Upload '+(s.pct||0)+'%','warn']:s.st==='error'?['Failed on Mac','bad']:['Waiting for Mac','muted'];
  return `<span class="pill tpnf" style="--pc:var(--${c})">${c==='bad'?'':'<i class="spin"></i>'}${txt}</span>`}
const trAllDone=t=>['zoom','hook','feed90'].every(k=>trStep(t.id,k).posted);
const trTitle2=t=>noEmoji(trTitle(t));
/* Jadual: sel dalam hari (dipanggil dari tpSched) */
function trDayItems(date){return S.trials.length?trPlan().filter(o=>o.date===date):[]}
function trDay(L){if(!L.length)return '';const times=[...new Set(L.map(o=>o.time||''))].sort((a,b)=>(a||'99').localeCompare(b||'99'));
  return `<p class="pp-sec">Trial reels · IG only</p><div class="tpslots">${times.map(t=>{const m=t?(String(timeLbl(t)).match(/^(.*?)(am|pm)$/)||[0,timeLbl(t),'']):[0,'Any',''];
    return `<div class="tpslot"><span class="tptm">${m[1]}<small>${m[2].toUpperCase()}</small></span>${SCHED_ACC.map(a=>{const os=L.filter(o=>(o.time||'')===t&&o.acc===a);if(!os.length)return '<div></div>';
      return os.map(o=>{const s=trStep(o.t.id,o.k);return `<div class="tpcell glass tr${s.posted?' all':''}">${tpWho(a)}${s.posted?`<span class="tpok" aria-label="Posted">✓</span>`:`<button type="button" class="tpjump" data-act="tpJump" data-id="trv-${esc(o.t.id)}-${o.k}" aria-label="Jump to trial card">↓</button>`}${trTag(o.k)}<span class="tphook">${esc(trTitle2(o.t))}</span><div class="tptk"><button type="button" class="trp" data-act="trPost" data-id="${esc(o.t.id+'|'+o.k)}" aria-pressed="${!!s.posted}">${o.k==='feed90'?'IG feed':'IG trial'}</button></div></div>`}).join('')}).join('')}</div>`}).join('')}</div>`}
/* Baris satu langkah dalam kad Trial (gaya baris .vid kad posting) */
function trRowHtml(o){const {t,k,acc}=o;const s=trStep(t.id,k);const id=t.id+'|'+k;const base=TR_BASE[acc]||3000;const v=+s.views||0;const today=ymd(new Date());
  const late=!s.posted&&dayDiff(today,o.date)<=0;
  const when=`<button type="button" class="pill tpwhen${late?' late':''}" data-act="trMove" data-id="${esc(id)}">${esc(tpDayLbl(o.date))}${o.time?' · '+timeLbl(o.time):''} ✎</button>`;
  const ttl=k==='hook'?`New hook: <b>${esc(t.hook2||'writing…')}</b> <button type="button" class="pill tpnf" data-act="trHook" data-id="${esc(t.id)}">Change ✎</button>`:k==='zoom'?'Same video, zoomed 1.05x':'Normal post (not a trial). Video = the version with more views';
  const res=s.posted&&v?(v>=base?`<span class="pill" style="--pc:var(--ok)">Winner · ${v.toLocaleString()}</span>`:`<span class="pill">Below normal · ${v.toLocaleString()}</span>`):'';
  const views=s.posted&&k!=='feed90'?`<div class="trview"><span class="tpgl">Views</span><input class="inp" id="trv-in-${esc(id)}" type="number" inputmode="numeric" min="0" value="${v||''}" placeholder="day 3 · normal ${base.toLocaleString()}" data-trv="${esc(id)}" aria-label="Views after 3 days">${res}${v>=base?chk(s.shared,'trShare',id,'Shared to profile'):''}</div>`:'';
  return `<div class="vid${s.posted&&(k==='feed90'||v&&(v<base||s.shared))?' trdone':''}" id="trv-${esc(t.id)}-${k}">
    <div class="rowh" style="align-items:center;gap:6px"><div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0">${when}${trTag(k)}<i class="tpbr"></i>${tpWho(acc)}</div><div class="tptop">${trVid(t,k)}</div></div>
    <div class="tptitle">${ttl}</div>
    <div class="tpcg"><span class="tpgl">Copy</span><div class="tpacts"><button class="ig" data-act="trCap" data-id="${esc(id)}">${IC.copy}IG</button><span></span><span></span><span></span></div>
    <span class="tpgl">Posted</span><div class="tptk"><button type="button" class="trp" data-act="trPost" data-id="${esc(id)}" aria-pressed="${!!s.posted}">${k==='feed90'?'IG feed':'IG trial'}</button><span></span><span></span><span></span></div></div>${views}</div>`}
/* Kad Trial di bawah Posting cards: satu kad setiap video (macam kad produk), video yang ada langkah 7 hari ni atau perlu semak views */
function trCards(){if(!S.trials.length)return '';const today=ymd(new Date()),end=addDays(today,6);const P=trPlan();
  const need=o=>{if(!o.posted||o.k==='feed90')return false;const s=trStep(o.t.id,o.k);const v=+s.views||0;return !v&&Date.now()-(s.at||0)>=3*864e5||v>=(TR_BASE[o.acc]||3000)&&!s.shared};
  const ids=[...new Set(P.filter(o=>!o.posted&&o.date<=end||o.posted&&o.date===today||need(o)).map(o=>o.t.id))];
  const later=P.filter(o=>!o.posted&&o.date>end&&o.k!=='feed90').length;
  const firstOf=id=>P.filter(o=>o.t.id===id&&!o.posted).map(o=>o.date+(o.time||'99'))[0]||'0';
  ids.sort((a,b)=>{const na=P.some(o=>o.t.id===a&&need(o)),nb=P.some(o=>o.t.id===b&&need(o));return na!==nb?(na?-1:1):firstOf(a).localeCompare(firstOf(b))});
  return `<p class="tpday" id="trbox" style="margin-top:14px">Trial cards · IG only</p><div class="list">${ids.map(id=>{const t=S.trials.find(x=>x.id===id);const rows=P.filter(o=>o.t===t);const chk3=rows.some(need);
    return `<div class="card glass tpc tr" id="trg-${esc(id)}"><div class="rowh"><div><h3 style="font-size:14px">${chk3?'<span class="pill" style="--pc:var(--warn);margin-right:6px">Check views</span>':''}${esc(trTitle2(t))}</h3><div class="meta">Trial reels · ${esc(t.title||t.src)}</div></div>
      ${trAllDone(t)?`<button class="btn sm" data-act="trClear" data-id="${esc(id)}">Clear files</button>`:''}</div>${rows.map(trRowHtml).join('')}</div>`}).join('')||'<div class="empty">No trial reels this week.</div>'}</div>${later?`<p class="meta" style="margin:6px 4px 0">${later} more trial reels after this week.</p>`:''}`}
/* Cip: tab To Publish (atas) dan kad Home */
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
