/* ---------- YOUTUBE (5 Dis 2026, Mira lulus lakaran https://claude.ai/artifact/GqrYwu6wxZJoFP9qt3Lt37) ----------
   Tab dalam Lagi. Dua segmen:
   - Shorts: jadual penuh koleksi `ytplan` (id = nama final dalam 00. SIAP POST). English (ytplan.en) dipakai kecuali `ms` (Back to Malay).
     Video tanpa salinan English = "Malay only" (Post in Malay / Skip = `skip`). Posting harian = kotak merah YOUTUBE TODAY dalam To Publish (ytToday).
     LULUS DULU (5 Dis 2026, Mira: "Before scheduling any shorts I need to see the videos first for approval"): Short hanya masuk jadual / YOUTUBE TODAY
     selepas Mira tengok dan tekan ✓ Approve (`ok`, `okAt`). ✎ Needs fix = nota untuk Claude (`fix`, `fixAt`). Tukar English / Malay = lulus semula.
   - Long videos: satu kad setiap projek Creative (03 / 04 / 05, BUKAN Hard Sell / Soft Sell), koleksi `ytlong` (id yt-<kunci folder>).
     st: (tiada) → build (sesi Claude bina klip) → clips (Mira dalam CapCut) → learn (sesi Claude baca export) → export (tajuk / description / tags) → posted.
     Butang Build / I'm done in CapCut = job `yt_long` (worker run_yt_long, Terminal Mac mini + Remote Control, macam EDIT NOW). */
const YT_LONG_DIR=/^0[345]\./;   /* 03 VLOG & RUMAH, 04 MASAK, 05 CREATIVE */
const ytName=id=>String(id||'').replace(/\.(mp4|mov)$/i,'').replace(/_FINAL$/i,'').replace(/[_-]+/g,' ');
const ytEn=y=>!!(y&&y.en&&y.en.drive&&!y.ms);
const ytDay=d=>{if(!d)return '';const x=new Date(d+'T00:00');return ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][x.getDay()]+' '+x.getDate()+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][x.getMonth()]};
const ytTime=t=>{const [h,m]=String(t||'20:00').split(':').map(Number);return ((h%12)||12)+':'+String(m||0).padStart(2,'0')+(h<12?' am':' pm')};
function ytFiles(sv){return new Map(sv?[...(sv.gf||new Map()).values()].flat().concat(sv.unmatched||[]).map(f=>[f.name,f]):[])}
/* fail yang betul-betul dipost: English kalau ada (dan bukan Back to Malay), kalau tak final Melayu dari 00. SIAP POST */
const ytPick=(y,files)=>ytEn(y)?{name:y.en.file,drive:y.en.drive}:(files.get(y.id)||null);
/* tajuk YouTube: ytplan.title; kosong = baris pertama caption Reel (macam dulu, ytCap) ; tiada baris Sheet = nama fail */
function ytT(y){if(String(y&&y.title||'').trim())return ytTitle(y);const sv=sheetView();const r=sv&&sv.ready.find(r=>{const f=rowFile(r,sv);return f&&f.name===y.id});return r&&String(r.caption||'').trim()?ytCap(r):ytTitle(y)}
A.ytCopy=el=>{const y=get('ytplan',el.dataset.id);if(y)copyText(ytT(y),'Title copied')};
/* lulus terikat pada fail yang Mira tengok (okFile): salinan English baru / tukar bahasa = perlu lulus semula (semakan Codex) */
const ytCur=y=>ytEn(y)?y.en.file:y.id;
const ytOk=y=>!!(y&&y.ok&&y.okFile===ytCur(y));
const ytWaitOk=y=>!y.done&&!y.skip&&!ytOk(y)&&!y.fix;
const ytDriveUrl=f=>'https://drive.google.com/file/d/'+encodeURIComponent(f.drive)+'/view';

V.youtube=()=>{const seg=ui.ytSeg==='long'?'long':'shorts';
  const n=(S.ytplan||[]).filter(y=>!y.done&&!y.skip).length;
  return head('YouTube')+`<div class="seg ytseg" role="tablist">${[['long','Long videos'],['shorts','Shorts'+(n?' · '+n:'')]].map(([k,l])=>`<button type="button" role="tab" class="${seg===k?'on':''}" aria-selected="${seg===k}" data-act="ytSeg" data-id="${k}">${l}</button>`).join('')}</div>`
    +(seg==='long'?ytLongView():ytShortsView())};
A.ytSeg=el=>{ui.ytSeg=el.dataset.id;render()};

/* ---- Shorts ---- */
function ytShortsView(){const sv=sheetView();const files=ytFiles(sv);
  const all=(S.ytplan||[]).slice().sort((a,b)=>((a.date||'')+(a.time||'')).localeCompare((b.date||'')+(b.time||'')));
  const wait=all.filter(ytWaitOk),fix=all.filter(y=>!y.done&&!y.skip&&!ytOk(y)&&y.fix),up=all.filter(y=>!y.done&&!y.skip&&ytOk(y)),done=all.filter(y=>y.done).reverse(),skip=all.filter(y=>y.skip&&!y.done);
  if(!all.length)return `<div class="empty">No Shorts planned yet. Every Creative VO final gets an English Short.</div>`;
  const card=y=>{const x=esc(y.id);const f=ytPick(y,files);
    const lang=ytEn(y)?'<span class="ytl en">EN captions ✓</span>':y.en&&y.en.drive?'<span class="ytl ms">Malay (switched back)</span>':'<span class="ytl ms">Malay only</span>';
    const when=y.date?esc(ytDay(y.date)+' · '+ytTime(y.time)):'No date';
    const watch=f&&f.drive?`<a class="btn sm" href="${esc(ytDriveUrl(f))}" target="_blank" rel="noopener">Watch</a>`:`<button class="btn sm" disabled>Video not in Drive</button>`;
    const sw=y.en&&y.en.drive&&!y.done?`<button class="btn sm" data-act="ytLang" data-id="${x}">${y.ms?'Use English':'Back to Malay'}</button>`:'';
    const sk=!y.en&&!y.done?`<button class="btn sm" data-act="ytSkip" data-id="${x}">${y.skip?'Undo skip':'Skip'}</button>`:'';
    const st=y.done?`<button class="btn sm ytok" data-act="ytUndo" data-id="${x}">✓ Posted</button>`:'';
    const live=!y.done&&!y.skip;
    const apv=live&&!ytOk(y)?`<button class="btn solid ytapv" data-act="ytApprove" data-id="${x}"${f&&f.drive?'':' disabled'}>✓ Approve</button><button class="btn sm" data-act="ytFix" data-id="${x}">✎ Needs fix</button>`
      :live&&ytOk(y)?`<button class="btn sm ytok" data-act="ytUnapprove" data-id="${x}">✓ Approved</button>`:'';
    const fixn=live&&y.fix?`<div class="ytfix"><b>Needs fix:</b> ${esc(y.fix)}</div>`:'';
    return `<div class="card glass ytc${y.done?' done':''}${y.skip?' skip':''}"><div class="rowh"><div style="min-width:0"><h3 style="font-size:14px;overflow-wrap:anywhere">${esc(ytName(y.id))}</h3>
      <div class="meta">${when} · ${lang}</div></div></div>
      ${y.done||y.skip?`<div class="yttl">${esc(String(y.title||'').trim()||'No title')}</div>`:`<input class="inp" data-yt="${x}" value="${esc(y.title||'')}" placeholder="YouTube title (type here)" maxlength="91">`}
      ${fixn}<div class="btns ytbtns">${watch}${apv}${sw}${sk}${st}</div></div>`};
  return (wait.length?`<p class="tpday ytwh" id="ytwait" style="margin-top:14px">Check first · ${wait.length}</p><p class="meta" style="margin:0 4px 8px">Watch each Short. Only approved Shorts go into the schedule and YouTube today.</p><div class="list">${wait.map(card).join('')}</div>`:'')
    +(fix.length?`<p class="tpday" style="margin-top:18px">Needs fix · ${fix.length}</p><p class="meta" style="margin:0 4px 8px">Tell Claude "semak fix YouTube" and it fixes these from your notes.</p><div class="list">${fix.map(card).join('')}</div>`:'')
    +`<p class="tpday" style="margin-top:18px">Schedule · ${up.length}</p><div class="list">${up.map(card).join('')||'<div class="empty">'+(wait.length?'Nothing approved yet.':'Nothing waiting.')+'</div>'}</div>`
    +(skip.length?`<p class="tpday" style="margin-top:18px">Skipped · ${skip.length}</p><div class="list">${skip.map(card).join('')}</div>`:'')
    +(done.length?`<details class="ytold"${ui.ytOld?' open':''}><summary data-act="ytOld">Posted · ${done.length}</summary><div class="list">${done.slice(0,30).map(card).join('')}</div></details>`:'')}
A.ytOld=()=>{ui.ytOld=!ui.ytOld;render()};
A.ytLang=el=>{const y=get('ytplan',el.dataset.id);if(!y)return;const go=()=>save('ytplan',Object.assign({},y,{ms:!y.ms,ok:false,okAt:0}));
  if(ytOk(y))confirmBox('Switch video? You will need to check and approve the '+(y.ms?'English':'Malay')+' version again.',go,'Yes, switch');else go()};
A.ytApprove=el=>{const y=get('ytplan',el.dataset.id);if(!y)return;save('ytplan',Object.assign({},y,{ok:true,okAt:Date.now(),okFile:ytCur(y),fix:'',fixAt:0}));toast('Approved. It goes into the schedule'+(y.date?' for '+ytDay(y.date):''))};
A.ytUnapprove=el=>{const y=get('ytplan',el.dataset.id);if(y)confirmBox('Take back the approval? It leaves the schedule until you approve it again.',()=>save('ytplan',Object.assign({},y,{ok:false,okAt:0})),'Yes, take back')};
A.ytFix=el=>{const y=get('ytplan',el.dataset.id);if(!y)return;const t=prompt('What needs fixing in '+ytName(y.id)+'? (caption, title, cut...)',y.fix||'');if(t===null)return;
  save('ytplan',Object.assign({},y,{fix:t.trim(),fixAt:t.trim()?Date.now():0,ok:false,okAt:0}))};
A.ytSkip=el=>{const y=get('ytplan',el.dataset.id);if(!y)return;if(y.skip){save('ytplan',Object.assign({},y,{skip:false}));return}
  confirmBox('Skip this Short? It will not show in To Publish.',()=>{save('ytplan',Object.assign({},y,{skip:true}));ytSettleOf(y)},'Yes, skip')};

/* ---- Kotak merah YOUTUBE TODAY dalam To Publish: Shorts bertarikh hari ni / lewat yang belum post (+ yang dipost hari ni) ---- */
function ytDue(all){const today=ymd(new Date());return (S.ytplan||[]).filter(y=>!y.skip&&(all||ytOk(y)||y.done)&&y.date&&y.date<=today&&(!y.done||ymd(new Date(y.doneAt||0))===today))
  .sort((a,b)=>((a.date||'')+(a.time||'')).localeCompare((b.date||'')+(b.time||'')))}
/* Shorts belum lulus yang jatuh dalam 2 hari (atau lewat): peringatan dalam kotak hari ni + To Do */
function ytNeedOk(){const lim=addDays(ymd(new Date()),2);return (S.ytplan||[]).filter(y=>!y.done&&!y.skip&&!ytOk(y)&&y.date&&y.date<=lim)}   /* termasuk Needs fix (semakan Codex) */
function ytToday(sv){const L=ytDue(),W=ytNeedOk();if(!L.length&&!W.length)return '';const files=ytFiles(sv);const left=L.filter(y=>!y.done).length;const today=ymd(new Date());
  return `<div class="ytbox" id="yttoday"><p class="ytbh">YouTube today${left?` <span class="ytdot">${left}</span>`:L.length?' ✓':''}</p>${W.length?`<button type="button" class="ytneed" data-act="ytCheck">${W.length} Short${W.length>1?'s':''} need${W.length>1?'':'s'} your OK before posting · Check</button>`:''}${L.map(y=>{const x=esc(y.id);const f=ytPick(y,files);
    const late=y.date<today?`<span class="ytlate">from ${esc(ytDay(y.date))}</span>`:'';
    const ask=!y.done&&ytAskGet()===y.id?`<div class="rpask" role="group" aria-label="Posted on YouTube?"><b>Posted on YouTube?</b><button type="button" class="rps y" data-act="ytYes" data-id="${x}">✓ Yes</button><button type="button" class="rps" data-act="ytNo">Not yet</button></div>`:'';
    const main=y.done?`<button type="button" class="rpb yt on" data-act="ytUndo" data-id="${x}">✓ Posted on YouTube</button>`:ask+ytMainBtn(y,f);
    return `<div class="ytrow"><div class="ythd"><b>${esc(ytName(y.id))}</b><span>Short · ${esc(ytTime(y.time))}${ytEn(y)?' · English':' · Malay'}</span>${late}</div>
      <button type="button" class="yttap" data-act="ytCopy" data-id="${x}" title="Copy title">${esc(ytT(y))}</button>
      <div class="rpg ytg">${main}${y.done?'':`<button type="button" class="rps" data-act="ytYes" data-id="${x}">✓ Dah post</button>`}</div></div>`}).join('')}</div>`}
/* butang Post: phone = ambil video (sekeping-sekeping, macam kad posting) lalu helaian kongsi + tajuk dicopy; komputer = buka Drive + copy tajuk */
function ytMainBtn(y,f){const x=esc(y.id);
  if(!f||!f.drive)return `<button type="button" class="rpb wait" disabled>Video not in Drive</button>`;
  if(!rpPhone())return `<a class="rpb yt" href="${esc(ytDriveUrl(f))}" target="_blank" rel="noopener" data-ytd="${x}">Post ke YouTube</a>`;
  if(!rpLive())return `<button type="button" class="rpb wait" disabled>Perlu sambungan Studio</button>`;
  const key='rv|'+f.drive,q=RPV[key]||{};
  if(q.file)return `<button type="button" class="rpb yt" data-act="ytPost" data-id="${x}" data-k="${esc(key)}">Post ke YouTube</button>`;
  if(q.busy)return `<button type="button" class="rpb wait" disabled data-rvp="${esc(key)}">Ambil video ${q.pct||0}%</button>`;
  if(q.err)return `<button type="button" class="rpb wait" data-act="rpGet" data-k="${esc(key)}" data-d="${esc(f.drive)}" data-n="${esc(f.name)}">Video gagal · Cuba lagi</button>`;
  rpWant(key,f);setTimeout(rpQueue,0);return `<button type="button" class="rpb wait" disabled data-rvp="${esc(key)}">Video menunggu giliran</button>`}
function ytAskGet(){try{const a=JSON.parse(localStorage.getItem('ytAsk')||'null');return a&&Date.now()-a.at<6*36e5?a.id:''}catch(e){return ''}}
function ytAskSet(id){try{id?localStorage.setItem('ytAsk',JSON.stringify({id,at:Date.now()})):localStorage.removeItem('ytAsk')}catch(e){}}
/* tekan = salin tajuk + helaian kongsi DALAM ketikan yang sama (tiada await sebelum share) */
A.ytPost=async el=>{const y=get('ytplan',el.dataset.id),q=RPV[el.dataset.k];if(!y||!q||!q.file){render(true);return}
  const d={files:[q.file]};if(!navigator.canShare||!navigator.canShare(d)){toast('Phone ni tak boleh kongsi video. Update iOS');return}
  let copied=true;const cp=navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(ytT(y)).catch(()=>{copied=false}):(copied=false,Promise.resolve());
  const sh=navigator.share(d);ytAskSet(y.id);
  try{await sh;await cp;toast(copied?'Title copied. In YouTube: paste, then Schedule '+ytTime(y.time):'Tap the title to copy it')}
  catch(e){await cp;ytAskSet('');toast(e&&e.name==='AbortError'?'Dibatalkan':'Tak dapat buka helaian kongsi. Cuba lagi')}
  render(true)};
/* ke tab YouTube › Shorts, bahagian Check first */
A.ytCheck=()=>{ui.ytSeg='shorts';const f=n=>{const c=document.getElementById('ytwait');if(c){c.scrollIntoView({block:'start'});return}if(n<8)setTimeout(()=>f(n+1),250)};if(location.hash.replace('#','')==='youtube'){render();f(0)}else{go('youtube');setTimeout(()=>f(0),450)}};
A.ytNo=()=>{ytAskSet('');render(true)};
/* ✓ Dah post (kotak hari ni / tab): tanda ytplan.done, kemudian Settled auto kalau platform lain kad tu dah siap (ytSettle, jadual.js) */
A.ytYes=el=>{const y=get('ytplan',el.dataset.id);if(!y)return;ytAskSet('');save('ytplan',Object.assign({},y,{done:true,doneAt:Date.now()}));ytSettleOf(y)};
function ytSettleOf(y){const sv=sheetView();const r=sv&&sv.ready.find(r=>{const f=rowFile(r,sv);return f&&f.name===y.id});if(r&&typeof ytSettle==='function')ytSettle(r)}

/* ---- Long videos ---- */
const YTL_STEPS=['Clips','CapCut','Export','Posted'];
const ytlStep=st=>({build:0,clips:1,learn:2,export:3,posted:4})[st]??-1;
function ytlKey(folder){return 'yt-'+String(folder||'').toLowerCase().replace(/[^a-z0-9]+/g,'').slice(0,40)}
function ytlCards(){const m=new Map();
  (S.editor||[]).filter(e=>!e.hidden&&YT_LONG_DIR.test(String(e.folder||''))&&!/#r\d+$/.test(String(e.folder||''))).forEach(e=>{const k=ytlKey(e.folder);m.set(k,{id:k,name:e.name,folder:e.folder,ed:e})});
  (S.ytlong||[]).forEach(d=>{const c=m.get(d.id)||{id:d.id,name:d.name,folder:d.folder};c.d=d;m.set(d.id,c)});
  const rank=c=>{const s=ytlStep(c.d&&c.d.st);return s>=0&&s<4?0:s<0?1:2};
  return [...m.values()].sort((a,b)=>rank(a)-rank(b)||((b.d||b.ed||{}).updated||0)-((a.d||a.ed||{}).updated||0))}
function ytLongView(){const L=ytlCards();
  if(!L.length)return `<div class="empty">No Creative projects yet (folders 03, 04, 05).</div>`;
  return `<div class="list" style="margin-top:12px">${L.map(ytlCard).join('')}</div>`}
function ytlCard(c){const d=c.d||{},st=d.st||'',s=ytlStep(st),x=esc(c.id),jk='ytl:'+c.id;
  const no=String(c.folder||'').slice(0,2);
  const meta=st==='posted'?'Posted '+ytDay(ymd(new Date(d.postedAt||d.updated||Date.now()))):st==='clips'||st==='learn'||st==='export'?(d.clips?d.clips+' clips':'Clips ready')+(d.dir?' · Desktop › '+String(d.dir).split('/').pop():'')
    :st==='build'?'Claude is building clips':c.ed?[c.ed.videos?c.ed.videos+' Reels':'',c.ed.status||''].filter(Boolean).join(' · '):'';
  const track=`<div class="yttrack">${YTL_STEPS.map((l,i)=>`<span class="${i<s||s===4?'ok':i===s?'now':''}">${l}</span>`).join('')}</div>`;
  const chat=d.chat?`<a class="btn sm" href="${esc(d.chat)}" target="_blank" rel="noopener">Open Claude chat</a>`:'';
  const busy=(st==='build'||st==='learn')?`<div class="meta ytst">${esc(d.status||'Sesi dibuka')}${d.status&&/^Perlu/.test(d.status)?' (Mac mini)':''}</div>`:'';
  let main='';
  if(jbOf(jk))main=jbBtn(jk,'Opening session')+jbWait(jk);
  else if(!st)main=`<button class="btn solid" data-act="ytlGo" data-id="${x}" data-m="build">Build YouTube version</button>${tok(60000,'Claude picks shots, renders numbered clips and builds the CapCut project','Opus')}`;
  else if(st==='build')main=chat+`<button class="btn sm" data-act="ytlSet" data-id="${x}" data-st="clips">Clips are ready</button><button class="btn sm" data-act="ytlGo" data-id="${x}" data-m="build" data-r="1">Open session again</button>`;
  else if(st==='clips')main=`<button class="btn solid" data-act="ytlGo" data-id="${x}" data-m="learn">I'm done in CapCut</button>${tok(20000,'Claude reads your export, notes what you changed, writes title, description, chapters and tags','Opus')}`;
  else if(st==='learn')main=chat+`<button class="btn sm" data-act="ytlGo" data-id="${x}" data-m="learn" data-r="1">Open session again</button>`;
  else if(st==='export')main=`<button class="btn sm" data-act="ytlCopy" data-id="${x}" data-f="title">Copy title</button><button class="btn sm" data-act="ytlCopy" data-id="${x}" data-f="desc">Copy description + chapters</button>${d.tags?`<button class="btn sm" data-act="ytlCopy" data-id="${x}" data-f="tags">Copy tags</button>`:''}<button class="btn solid ytpost" data-act="ytlSet" data-id="${x}" data-st="posted">✓ Posted</button>`;
  else if(st==='posted')main=`${d.title?`<button class="btn sm" data-act="ytlCopy" data-id="${x}" data-f="title">Copy title</button>`:''}${d.desc?`<button class="btn sm" data-act="ytlCopy" data-id="${x}" data-f="desc">Copy description</button>`:''}<button class="btn sm" data-act="ytlSet" data-id="${x}" data-st="export">Not posted</button>`;
  return `<div class="card glass ytc ytl${st==='posted'?' done':''}" id="ytl-${x}"><div class="rowh"><div style="min-width:0"><h3 style="font-size:14px">${esc(d.title&&st==='posted'?d.title:c.name||c.id)}</h3>
    <div class="meta">${no?esc(no)+' · ':''}${esc(meta)}</div></div></div>${st==='posted'?'':track}${st==='export'&&d.title?`<div class="yttl">${esc(d.title)}</div>`:''}${busy}
    ${jbFail(jk,'Session did not open','ytlGo',c.id,st==='clips'||st==='learn'?'learn':'build')}<div class="btns ytbtns">${main}</div></div>`}
JB_DONE.yt_long=()=>toast('Claude session opened on the Mac mini. Open the Claude app on your phone to follow it');
A.ytlGo=el=>{const c=ytlCards().find(c=>c.id===el.dataset.id);if(!c||!c.folder)return;const mode=el.dataset.m||el.dataset.x||'build';
  const go=()=>jobGo('ytl:'+c.id,'yt_long',{mode,folder:String(c.folder).replace(/#r\d+$/,''),name:c.name},{est:40,lab:'Opening Claude session on the Mac mini'}).catch(e=>toast('Tak dapat hantar: '+String(e&&e.message||e).slice(0,80)));
  if(el.dataset.r){go();return}
  confirmBox(mode==='build'?'Build the YouTube version of '+c.name+'? A Claude session opens on the Mac mini (Opus, uses tokens).':'Tell Claude you are done in CapCut? A Claude session opens to read your export (Opus, uses tokens).',go,mode==='build'?'Yes, build':'Yes, done')};
A.ytlSet=el=>{const c=ytlCards().find(c=>c.id===el.dataset.id);if(!c)return;const st=el.dataset.st;
  const d=Object.assign({id:c.id,name:c.name,folder:c.folder,created:Date.now()},c.d||{},{st},st==='posted'?{postedAt:Date.now()}:{});
  const run=()=>save('ytlong',d);
  if(st==='export'&&c.d&&c.d.st==='posted')confirmBox('Mark this long video as NOT posted?',run,'Yes, not posted');else run()};
A.ytlCopy=el=>{const c=ytlCards().find(c=>c.id===el.dataset.id);const d=c&&c.d;if(!d)return;const f=el.dataset.f;const t=String(d[f]||'').trim();
  if(!t){toast('Nothing to copy yet');return}copyText(f==='title'?t.slice(0,100):t,f==='title'?'Title copied':f==='tags'?'Tags copied':'Description copied')};

/* Kad YouTube di Home (5 Dis 2026, Mira: "Put the youtube Dashboard here"), atas kad Trial Reels. Bulat merah = perlu tindakan
   (Short belum lulus dalam 2 hari + Short lulus yang perlu dipost hari ni). Tekan = tab YouTube (atau To Publish bila hanya ada posting). */
function ytHomeCard(){const P=S.ytplan||[];if(!P.length&&!(S.ytlong||[]).length)return '';
  const need=ytNeedOk(),due=ytDue().filter(y=>!y.done),chk=P.filter(ytWaitOk).length,fx=P.filter(y=>!y.done&&!y.skip&&!ytOk(y)&&y.fix).length,sch=P.filter(y=>!y.done&&!y.skip&&ytOk(y)&&y.date).length;
  const lv=(S.ytlong||[]).filter(d=>d.st&&d.st!=='posted');const n=need.length+due.length;
  const today=ymd(new Date());const nx=P.filter(y=>!y.done&&!y.skip&&ytOk(y)&&y.date>today).sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')))[0];
  const head=n?[due.length?due.length+' Short to post today':'',need.length?need.length+' Short'+(need.length>1?'s':'')+' to check':''].filter(Boolean).join(' · '):chk||fx?[chk?chk+' Short'+(chk>1?'s':'')+' waiting for your OK':'',fx?fx+' need'+(fx>1?'':'s')+' fixing':''].filter(Boolean).join(' · '):'All clear';
  const lvTxt=lv.length?lv.map(d=>esc(d.name)+': '+({build:'Claude building clips',clips:'finish in CapCut',learn:'Claude reading export',export:'ready to post'})[d.st]).join(' · '):'';
  return `<button type="button" class="card glass ythome${n?'':' ok'}" data-act="ytHome" data-x="${!need.length&&due.length?'ready':'youtube'}">${n?`<span class="ytdot big" aria-hidden="true">${n}</span>`:''}<span class="yttag">YouTube</span><strong>${head}</strong>
    <span class="ythst"><span><b>${chk}</b>to check</span>${fx?`<span><b>${fx}</b>to fix</span>`:''}<span><b>${sch}</b>scheduled</span><span><b>${lv.length}</b>long video${lv.length===1?'':'s'}</span></span>
    <em>${nx?'Next Short: '+esc(ytDay(nx.date))+' · '+esc(ytName(nx.id)):lvTxt||'Tap to open YouTube'}</em>${nx&&lvTxt?`<em>${lvTxt}</em>`:''}</button>`}
A.ytHome=el=>{if(el.dataset.x==='ready'){go('ready');setTimeout(()=>{const c=document.getElementById('yttoday');c&&c.scrollIntoView({block:'center'})},500);return}const P=S.ytplan||[];ui.ytSeg=ytNeedOk().length||P.some(ytWaitOk)||P.some(y=>!y.done&&!y.skip&&y.fix)||!(S.ytlong||[]).some(d=>d.st&&d.st!=='posted')?'shorts':'long';go('youtube')};
