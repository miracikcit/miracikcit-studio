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
    const sw=y.en&&y.en.drive&&!y.done?`<button class="btn sm" data-act="ytLang" data-id="${x}">${y.ms?'Use English video':'Back to Malay video'}</button>`:'';
    const sk=!y.en&&!y.done?`<button class="btn sm" data-act="ytSkip" data-id="${x}">${y.skip?'Undo skip':'Skip'}</button>`:'';
    const st=y.done?`<button class="btn sm ytok" data-act="ytUndo" data-id="${x}">✓ Posted</button>`:'';
    const live=!y.done&&!y.skip;
    const apv=live&&!ytOk(y)?`<button class="btn solid ytapv" data-act="ytApprove" data-id="${x}"${f&&f.drive&&ytReady(y)?'':' disabled'}>✓ Approve all</button><button class="btn sm" data-act="ytFix" data-id="${x}">✎ Needs fix</button>`
      :live&&ytOk(y)?`<button class="btn sm ytok" data-act="ytUnapprove" data-id="${x}">✓ Approved</button>`:'';
    const notyet=live&&!ytOk(y)&&f&&f.drive&&!ytReady(y)?'<div class="meta ytone">Approve unlocks when the thumbnail, title and description are ready.</div>':'';
    const fixn=(live&&y.fix?`<div class="ytfix"><b>Needs fix:</b> ${esc(y.fix)}</div>`:'')+notyet;
    const top=`<div class="ytmtop">${ytThumbEl('short',y,f&&f.drive?ytDriveUrl(f):'')}<div style="min-width:0;flex:1"><h3 style="font-size:14px;overflow-wrap:anywhere">${esc(ytName(y.id))}</h3>
      <div class="meta">${when}<br>${lang}</div>${live?'':`<div class="yttl">${esc(String(y.title||'').trim()||'No title')}</div>`}</div></div>`;
    return `<div class="card glass ytc${y.done?' done':''}${y.skip?' skip':''}" id="ys-${x}">${top}${live?ytMetaEd('short',y):''}
      ${fixn}<div class="btns ytbtns">${apv}${sw}${sk}${st}</div>${live&&!ytOk(y)?'<div class="meta ytone">One ✓ approves the video, thumbnail, title and description</div>':''}</div>`};
  return ytStyleLine()+(wait.length?`<p class="tpday ytwh" id="ytwait" style="margin-top:14px">Check first · ${wait.length}</p><p class="meta" style="margin:0 4px 8px">Watch each Short. Only approved Shorts go into the schedule and YouTube today.</p><div class="list">${wait.map(card).join('')}</div>`:'')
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
  confirmBox('Skip this Short? It will not show in To Publish.',()=>{save('ytplan',Object.assign({},y,{skip:true}))},'Yes, skip')};

/* ---- Thumbnail + tajuk + description (5 Dis 2026, Mira lulus lakaran https://claude.ai/artifact/4vWmwqtz78D6hrQzoFigAA) ----
   Mac mini (ytmeta.py) sendiri: 6 frame terbaik (tm.frames), Claude Sonnet tulis title / desc / hook (ai = versi Claude), lukis thumbnail (thumb).
   Mira: pilih frame (fsel), ubah hook / title / desc, tukar EN / BM (lang). Suntingan Mira vs ai = bahan belajar gaya (settings.ytStyle). */
const ytImg=(id,w)=>id?`https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w${w||480}`:'';
const ytReady=d=>!!(String(d.title||'').trim()&&(d.thumb||(d.tm&&d.tm.err)));
const ytCol=k=>k==='long'?'ytlong':'ytplan';
const YTJ={};   /* kerja yt_thumb yang sedang jalan: key kind|id -> label */
function ytThumbEl(kind,d,url){const tm=d.tm||{};const img=d.thumb?ytImg(d.thumb,kind==='long'?720:420):tm.frames&&tm.frames.length?ytImg(tm.frames[d.fsel||0]):'';
  const busy=YTJ[kind+'|'+d.id];
  const inner=img?`<img src="${esc(img)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:`<span class="ytph">${tm.err?'No thumbnail':'Making thumbnail…'}</span>`;
  const play=url?'<span class="ytplay">▶</span>':'';
  const b=busy?`<span class="ytbusy"><i class="spin"></i></span>`:'';
  return url?`<a class="ytth ${kind}" href="${esc(url)}" target="_blank" rel="noopener" aria-label="Watch">${inner}${play}${b}</a>`:`<div class="ytth ${kind}">${inner}${b}</div>`}
function ytMetaEd(kind,d){const k=esc(kind+'|'+d.id),tm=d.tm||{},lang=d.lang||(kind==='long'||d.en?'en':'ms'),busy=YTJ[kind+'|'+d.id];
  const fr=tm.frames&&tm.frames.length?`<div class="ytfr${kind==='long'?' wide':''}">${tm.frames.map((f,i)=>`<button type="button" class="${i===(d.fsel||0)?'on':''}" data-act="ytFrame" data-k="${k}" data-i="${i}" aria-label="Frame ${i+1}"><img src="${esc(ytImg(f,200))}" alt="" loading="lazy" referrerpolicy="no-referrer"></button>`).join('')}</div>`
    :tm.err?`<div class="meta ytst">${esc(tm.err)}</div>`:`<div class="meta ytst">The Mac mini is picking the best frames (about 10 min)…</div>`;
  const wait=!d.ai?`<div class="meta ytst">Claude is writing the title and description…</div>`:'';
  return `<div class="ytmeta"><p class="ytlb">Thumbnail frame ${tok(0)}<button type="button" class="ytlnk" data-act="ytNewFr" data-k="${k}"${busy?' disabled':''}>New frames</button></p>${fr}
    <p class="ytlb">Thumbnail text</p><input class="inp" data-ytm="${k}|hook" value="${esc(d.hook||'')}" placeholder="2–4 big words" maxlength="40">
    <p class="ytlb">Title<span class="ytsw" role="group" aria-label="Language">${['en','ms'].map(l=>`<button type="button" class="${lang===l?'on':''}" data-act="ytLangTx" data-k="${k}" data-l="${l}"${busy?' disabled':''}>${l==='en'?'EN':'BM'}</button>`).join('')}</span></p>
    <input class="inp" data-ytm="${k}|title" value="${esc(d.title||'')}" placeholder="YouTube title" maxlength="${kind==='long'?100:91}">
    <p class="ytlb">Description</p><textarea class="inp" rows="4" data-ytm="${k}|desc" placeholder="Description">${esc(d.desc||'')}</textarea>
    ${wait}${busy?`<div class="meta ytst"><i class="spin"></i> ${esc(busy)}</div>`:''}<div class="meta ytone">${d.ai?'Written by Claude first. Your edits teach Claude how you write.':''} ${tok(2500,'Switching EN / BM rewrites title, description and thumbnail text (Sonnet)','Sonnet')}</div></div>`}
function ytDocOf(k){const [kind,...r]=String(k).split('|');const id=r.join('|');const d=kind==='long'?(S.ytlong||[]).find(x=>x.id===id):get('ytplan',id);return {kind,id,d}}
async function ytJob(kind,d,act,lab,extra){const key=kind+'|'+d.id;if(YTJ[key])return;if(!window.studioJob){toast('Needs Studio connection');return}
  YTJ[key]=lab;render(true);
  const over={};['fsel','hook','lang','title','desc'].forEach(k=>{if(d[k]!=null)over[k]=d[k]});
  try{await window.studioJob('yt_thumb',Object.assign({kind,id:d.id,act,over},extra||{}),8*60000);if(typeof pull==='function')await pull().catch(()=>{})}
  catch(e){toast('Mac mini: '+String(e&&e.message||e).slice(0,90))}
  finally{delete YTJ[key];render(true)}}
A.ytFrame=el=>{const {kind,d}=ytDocOf(el.dataset.k);if(!d)return;const i=+el.dataset.i;if((d.fsel||0)===i&&d.thumb)return;
  save(ytCol(kind),Object.assign({},d,{fsel:i,ok:kind==='long'?d.ok:false,okAt:kind==='long'?d.okAt:0}),true);ytJob(kind,Object.assign({},d,{fsel:i}),'draw','Drawing thumbnail')};
A.ytNewFr=el=>{const {kind,d}=ytDocOf(el.dataset.k);if(d)ytJob(kind,d,'frames','Picking new frames')};
A.ytLangTx=el=>{const {kind,d}=ytDocOf(el.dataset.k);const l=el.dataset.l;if(!d)return;
  const go=()=>{save(ytCol(kind),Object.assign({},d,{lang:l},kind!=='long'?{ok:false,okAt:0}:{}),true);ytJob(kind,Object.assign({},d,{lang:l}),'text',l==='en'?'Rewriting in English':'Rewriting in Malay',{keep:1})};
  confirmBox('Rewrite title, description and thumbnail text in '+(l==='en'?'English':'Malay')+'? Claude keeps your meaning (Sonnet, ~2.5k tokens).',go,'Yes, rewrite')};
document.addEventListener('change',e=>{const i=e.target.closest&&e.target.closest('[data-ytm]');if(!i)return;const p=i.dataset.ytm.split('|');const f=p.pop();const {kind,d}=ytDocOf(p.join('|'));if(!d)return;
  const v=f==='hook'?i.value.trim().toUpperCase():i.value.trim();if(String(d[f]||'')===v)return;
  const nd=Object.assign({},d,{[f]:v});if(kind!=='long'&&ytOk(d)){nd.ok=false;nd.okAt=0;toast('Changed after approval. Approve it again')}if(d.ai&&(f==='title'||f==='desc'))nd.edAt=Date.now();save(ytCol(kind),nd,true);
  if(f==='hook')ytJob(kind,nd,'draw','Drawing thumbnail');else ytAutoStudy()});
/* belajar gaya: setiap 5 suntingan baru (title / desc Mira ≠ versi Claude), Claude tulis nota "how Mira writes" (macam Threads thStyle) */
const ytStyle=()=>(S.settings&&S.settings.ytStyle)||{};
function ytEdited(){return [...(S.ytplan||[]),...(S.ytlong||[])].filter(d=>d.ai&&(String(d.title||'').trim()!==String(d.ai.title||'').trim()||String(d.desc||'').trim()!==String(d.ai.desc||'').trim()))}
let ytStudyBusy=false;
function ytAutoStudy(){const last=ytStyle().learnedAt||0;if(ytStudyBusy||ytEdited().filter(d=>(d.edAt||0)>last).length<5)return;ytStudy()}
async function ytStudy(){if(ytStudyBusy||!window.studioJob)return;const ed=ytEdited().sort((a,b)=>(b.edAt||0)-(a.edAt||0)).slice(0,15);if(ed.length<3)return;const st=ytStyle();ytStudyBusy=true;
  const prompt=`Analyse how Mira (@miracikcit, Malaysian home / family creator) rewrites YouTube titles and descriptions. Each example has Claude's DRAFT and MIRA'S FINAL.
${st.summary?'Previous notes (update, keep what is still true):\n'+st.summary+'\n'+(st.notes||[]).join('\n')+'\n':''}
${ed.map((d,i)=>`[${i+1}] (${d.lang||'en'})\nDRAFT title: ${d.ai.title}\nMIRA title: ${d.title}\nDRAFT desc: ${d.ai.desc}\nMIRA desc: ${d.desc}`).join('\n\n')}

Reply JSON only: {"summary":"2-3 sentences on her voice (length, tone, emoji, words she likes)","notes":["5-8 concrete rules a writer can follow, including what she always removes or changes from Claude's drafts"]}`;
  try{const o=await window.studioJob('ai',{prompt},6*60000);const j=o&&o.json;if(!j||!j.summary)throw new Error('empty');
    saveSettings({ytStyle:{summary:String(j.summary),notes:(j.notes||[]).map(String).slice(0,8),examples:ed.slice(0,4).map(d=>d.title+' | '+String(d.desc||'').split('\n')[0]),learnedAt:Date.now(),n:ed.length}});toast('Claude learned your YouTube writing style')}
  catch(e){}finally{ytStudyBusy=false}}
function ytStyleLine(){const st=ytStyle(),n=ytEdited().filter(d=>(d.edAt||0)>(st.learnedAt||0)).length;
  return `<p class="meta ytstyle">${st.learnedAt?'Claude follows your style (learned from '+st.n+' edits).':'Claude learns your style after 5 edits.'}${n?' '+n+'/5 new edits.':''}</p>`}
/* simpan thumbnail ke Photos (phone: helaian kongsi > Save Image; komputer: buka gambar) */
A.ytSaveTh=async el=>{const {d}=ytDocOf(el.dataset.k);if(!d||!d.thumb)return;const u='https://lh3.googleusercontent.com/d/'+d.thumb+'=w2000';
  if(!rpPhone()){window.open(u,'_blank','noopener');return}
  try{el.disabled=true;const r=await fetch(u,{referrerPolicy:'no-referrer'});if(!r.ok)throw new Error('http');const b=await r.blob();const f=new File([b],'thumbnail.jpg',{type:'image/jpeg'});
    await navigator.share({files:[f]});toast('Pick "Save Image", then choose it in YouTube')}catch(e){if(!(e&&e.name==='AbortError'))toast('Could not get the thumbnail')}finally{el.disabled=false}};
A.ytCopyDesc=el=>{const {d}=ytDocOf(el.dataset.k);if(d&&String(d.desc||'').trim())copyText(d.desc,'Description copied');else toast('No description yet')};

/* ---- YouTube dalam To Publish › Today (10 Dis 2026, Mira: "bukan 1 sehari ke? samakan rupa macam kad lain"):
   SATU Short sehari sahaja. Dah post satu hari ni (walaupun yang lewat) = itu Short hari ni; yang lain tunggu esok.
   Belum post = Short lulus paling awal yang dah sampai tarikh. Kotak gaya sama kotak akaun (tybox / tyr). ---- */
function ytDue(all){const today=ymd(new Date()),P=(S.ytplan||[]).filter(y=>!y.skip&&y.date);
  const dn=P.filter(y=>y.done&&ymd(new Date(y.doneAt||0))===today);if(dn.length)return dn;
  const nx=P.filter(y=>!y.done&&(all||ytOk(y))&&y.date<=today).sort((a,b)=>((a.date||'')+(a.time||'')).localeCompare((b.date||'')+(b.time||'')))[0];return nx?[nx]:[]}
/* Shorts belum lulus yang jatuh dalam 2 hari (atau lewat): peringatan dalam kotak hari ni + To Do */
function ytNeedOk(){const lim=addDays(ymd(new Date()),2);return (S.ytplan||[]).filter(y=>!y.done&&!y.skip&&!ytOk(y)&&y.date&&y.date<=lim)}   /* termasuk Needs fix (semakan Codex) */
function ytToday(sv){const L=ytDue(),W=ytNeedOk(),files=ytFiles(sv),today=ymd(new Date()),left=L.filter(y=>!y.done).length;ui.tdO=ui.tdO||{};
  const row=y=>{const x=esc(y.id),id='yt-'+y.id,f=ytPick(y,files);
    const ask=!y.done&&ytAskGet()===y.id?`<div class="rpask" role="group" aria-label="Posted on YouTube?"><b>Posted on YouTube?</b><button type="button" class="rps y" data-act="ytYes" data-id="${x}">✓ Yes</button><button type="button" class="rps" data-act="ytNo">Not yet</button></div>`:'';
    const main=y.done?`<button type="button" class="rpb yt on" data-act="ytUndo" data-id="${x}">✓ Posted on YouTube</button>`:ask+ytMainBtn(y,f);
    const sm=`${tpTm(y.time||'20:00')}<span class="tym"><b>${esc(ytName(y.id))}</b><span><i class="tptg ys">SHORT</i>${ytEn(y)?'English':'Malay'}${!y.done&&y.date<today?' · from '+esc(ytDay(y.date)):''}</span></span>${y.done?'<span class="tyok" aria-label="Posted">✓</span>':'<span class="hpdots"><u style="--pc:var(--yt)"></u></span>'}`;
    const open=ui.tdO[id]!=null?ui.tdO[id]:!y.done;
    return `<details class="tyr${y.done?' fin':''}" data-td="${esc(id)}"${open?' open':''}><summary>${sm}</summary><div class="ytc">${y.done?'':`<button type="button" class="yttap" data-act="ytCopy" data-id="${x}" title="Copy title">${esc(ytT(y))}</button><div class="ytxtra"><button type="button" class="btn sm" data-act="ytCopyDesc" data-k="short|${x}">Copy description</button>${y.thumb?`<button type="button" class="btn sm" data-act="ytSaveTh" data-k="short|${x}">Save thumbnail</button>`:''}</div>`}
      <div class="rpg ytg">${main}${y.done?'':`<button type="button" class="rps" data-act="ytYes" data-id="${x}">✓ Posted</button>`}</div></div></details>`};
  const none=`<div class="tyr emp">${tpTm('20:00')}<span class="tym"><b>No approved Short for today</b><span>${W.length?W.length+' Short'+(W.length>1?'s':'')+' waiting for your OK':'nothing scheduled'}</span></span>${W.length?'<button type="button" class="btn sm" data-act="ytCheck">Check</button>':''}</div>`;
  return `<div class="tybox yt" id="yttoday"><div class="tygh"><span class="tpac yth">YouTube</span><span class="tyw">Shorts · 1 every day</span><span class="tyn${left||!L.length?'':' ok'}">${L.length?(left?left+' left':'Done ✓'):'None'}</span></div>${L.map(row).join('')||none}</div>`}
const ytTodayN=()=>{const L=ytDue();return {d:L.filter(y=>y.done).length,t:L.length}};
/* butang Post: phone = ambil video (sekeping-sekeping, macam kad posting) lalu helaian kongsi + tajuk dicopy; komputer = buka Drive + copy tajuk */
function ytMainBtn(y,f){const x=esc(y.id);
  if(!f||!f.drive)return `<button type="button" class="rpb wait" disabled>Video not in Drive</button>`;
  if(!rpPhone())return `<a class="rpb yt" href="${esc(ytDriveUrl(f))}" target="_blank" rel="noopener" data-ytd="${x}">Post to YouTube</a>`;
  if(!rpLive())return `<button type="button" class="rpb wait" disabled>Perlu sambungan Studio</button>`;
  const key='rv|'+f.drive,q=RPV[key]||{};
  if(q.file)return `<button type="button" class="rpb yt" data-act="ytPost" data-id="${x}" data-k="${esc(key)}">Post to YouTube</button>`;
  if(q.busy||q.want)return `<button type="button" class="rpb wait ldbar" style="--p:${q.pct||0}%" disabled data-rvp="${esc(key)}">${ldTxt(q)}</button>`;
  if(q.err)return `<button type="button" class="rpb wait" data-act="rpGet" data-k="${esc(key)}" data-d="${esc(f.drive)}" data-n="${esc(f.name)}">Video gagal · Cuba lagi</button>`;
  rpWant(key,f);setTimeout(rpQueue,0);return rpWaitBtn(key,f)}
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
/* ✓ Dah post (kotak hari ni / tab): tanda ytplan.done sahaja (7 Dis: tiada auto-Settled) */
A.ytYes=el=>{const y=get('ytplan',el.dataset.id);if(!y)return;ytAskSet('');save('ytplan',Object.assign({},y,{done:true,doneAt:Date.now()}))};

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
  else if(st==='export')main=`<button class="btn sm" data-act="ytlCopy" data-id="${x}" data-f="title">Copy title</button><button class="btn sm" data-act="ytlCopy" data-id="${x}" data-f="desc">Copy description + chapters</button>${d.tags?`<button class="btn sm" data-act="ytlCopy" data-id="${x}" data-f="tags">Copy tags</button>`:''}${d.thumb?`<button class="btn sm" data-act="ytSaveTh" data-k="long|${x}">Save thumbnail</button>`:''}<button class="btn solid ytpost" data-act="ytlSet" data-id="${x}" data-st="posted">✓ Posted</button>`;
  else if(st==='posted')main=`${d.title?`<button class="btn sm" data-act="ytlCopy" data-id="${x}" data-f="title">Copy title</button>`:''}${d.desc?`<button class="btn sm" data-act="ytlCopy" data-id="${x}" data-f="desc">Copy description</button>`:''}<button class="btn sm" data-act="ytlSet" data-id="${x}" data-st="export">Not posted</button>`;
  return `<div class="card glass ytc ytl${st==='posted'?' done':''}" id="ytl-${x}"><div class="rowh"><div style="min-width:0"><h3 style="font-size:14px">${esc(d.title&&st==='posted'?d.title:c.name||c.id)}</h3>
    <div class="meta">${no?esc(no)+' · ':''}${esc(meta)}</div></div></div>${st==='posted'?'':track}${st==='export'?`<div class="ytmtop">${ytThumbEl('long',Object.assign({id:c.id},d),'')}</div>`+ytMetaEd('long',Object.assign({id:c.id},d)):''}${busy}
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
