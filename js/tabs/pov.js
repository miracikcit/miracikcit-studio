/* ---------- POV (7 Dis 2026, Mira lulus lakaran https://claude.ai/artifact/VPWeKwF1x3RJt5QQy7rms4; kad Home di bawah YouTube, bukan atas) ----------
   Klip POV mingguan: koleksi `pov`, st idea → giliran → buat → semak → siap | buang. TIADA Editor.
   Job: pov_go (sesi Claude, Opus M) dan pov_ok (final ke 00. SIAP POST + Sheet NON PRODUCT, 0 token). Enjin: mac-mini/pov.py; jadual mingguan = quick(). */
/* Mira 7 Dis: guna Low / Medium / High, bukan angka token atau kos */
const pvLv=(l,n)=>`<span class="pvlv ${l.toLowerCase()}" title="${n}"><i></i><i></i><i></i>Guna Claude: ${l}</span>`;
const pvBy=(...s)=>(S.pov||[]).filter(d=>s.includes(d.st));
const pvWait=()=>pvBy('semak').length+pvBy('idea').length;
const pvView=d=>'https://drive.google.com/file/d/'+encodeURIComponent(d.drive)+'/view';
const pvTh=d=>d.drive?`<a class="pvth" href="${esc(pvView(d))}" target="_blank" rel="noopener" aria-label="Tengok video ${esc(d.f)}"><img src="https://drive.google.com/thumbnail?id=${encodeURIComponent(d.drive)}&sz=w480" alt="" loading="lazy" onerror="this.remove()"><i>▶</i></a>`:'';
const pvSong=d=>`<input class="inp pvsong" data-pvsong="${esc(d.id)}" value="${esc(d.song||'')}" placeholder="Trending song link (if any)" aria-label="Song link">${/^https?:\/\//i.test(d.song||'')?`<a class="btn sm" href="${esc(d.song)}" target="_blank" rel="noopener">Open song</a>`:''}`;
const pvEd=(d,lab,val,ph,act,btn,t)=>`<label class="meta" for="pvta">${lab}</label><textarea class="inp" id="pvta" placeholder="${ph}">${esc(val)}</textarea><div class="btns pvb"><button class="btn solid" data-act="${act}" data-id="${esc(d.id)}">${btn}</button><button class="btn" data-act="pvX">Cancel</button>${t||''}</div>`;

function pvCard(d){if(d.quick&&(d.st==='footage'||d.st==='pilih'))return pvqCard(d);const x=esc(d.id),e=ui.pvE||{},jk='pov:'+d.id;let b='';
  const top=`<h3>${esc(d.t||d.f)}</h3><div class="meta">${d.quick?'<span class="pvqtag">Quick</span> ':''}Footage: ${esc(d.f)}</div>${pvSi(d)}`;
  const b1=(a,l,c)=>`<button class="btn ${c||''}" data-act="${a}" data-id="${x}">${l}</button>`;
  if(d.st==='idea')b=e.id===d.id?pvEd(d,'Line on the video',d.t,'','pvSave','Save'):top+(d.q?`<p class="pvq">${esc(d.q)}</p>`:'')+`<div class="btns pvb">${b1('pvOk','Approve','solid')}${b1('pvE','Edit')}${b1('pvDel','Discard')}</div>`;
  else if(d.st==='giliran')b=top+`<div class="meta">Waiting for its week</div>${pvSong(d)}<div class="btns pvb">${jbOf(jk)?jbBtn(jk,'Opening session')+jbWait(jk):b1('pvNow','Make now')+b1('pvBack','Take back')+pvLv('High','Claude picks clips and renders the final')}</div>`;
  else if(d.st==='buat'){const old=Date.now()-(d.updated||0)>45*60000;
    b=top+`<div class="meta">${d.note?'Claude baiki: '+esc(d.note)+' · ':''}${esc(d.status||'Claude sedang buat')} · ${+d.pct||0}%</div><div class="pvbar"><i style="width:${Math.max(2,Math.min(100,+d.pct||0))}%"></i></div>${old?'<p class="pvq">No news for over 45 minutes. Open the chat, or open the session again.</p>':''}<div class="btns pvb">${d.chat?`<a class="btn sm" href="${esc(d.chat)}" target="_blank" rel="noopener">Open Claude chat</a>`:''}${old&&!jbOf(jk)?b1('pvNow','Open session again'):jbBtn(jk,'Opening session')}</div>`}
  else if(d.st==='semak')b=`<div class="pvv">${pvTh(d)}<div>${top}${d.drive?`<a class="btn sm pvplay" href="${esc(pvView(d))}" target="_blank" rel="noopener">Watch video</a>`:''}</div></div>`
    +(e.fix===d.id?pvEd(d,'What should be fixed?',(ui.pvN||{})[d.id]||'','Example: change the second clip, move the text down','pvSend','Send to Claude',pvLv('Medium','Claude baiki dan render semula'))
      :`${pvSong(d)}<div class="btns pvb">${jbOf(jk)?jbBtn(jk,'Sending')+jbWait(jk):b1('pvPass','Approve, send to To Publish','solid')+b1('pvFix','Ask to fix')}</div>`);
  else if(d.st==='siap')b=top+(d.song?pvSong(d):'')+`<div class="meta">${esc(d.final||'')} · pilih lagu trending masa post</div>`;
  const er=jbErr(jk);
  return `<div class="card glass pvc" id="pv-${x}">${b}${er?`<div class="kalwarn jbf"><b>Did not work</b><span>${esc(er.m)}</span></div>`:''}</div>`}

/* ---------- POV Cepat (9 Dis 2026, Mira "Bina"; lakaran https://claude.ai/artifact/TdbyoKCqaRMiHbxy2QFvcg v2) ----------
   Tambahan kepada klip mingguan: footage AirDrop (cara biasa, job air_wait ke 05. CREATIVE/POV <nama>) atau folder sedia ada,
   ayat (kosong = Claude cadang 3, Mira pilih), link lagu trending (Claude potong ikut beat + cari link IG), nota.
   Send = sesi Claude HARI ITU (pov_go mode quick). Kotak teks tetap. st: footage → pilih (bila ayat kosong) → buat → semak → siap. */
const pvqFi=d=>get('footin',d.id);
const pvqReady=d=>{if(d.src)return true;const f=pvqFi(d);return !!(f&&f.status!=='tunggu'&&f.status!=='error'&&((+f.done||0)>0||(+f.have||0)>0))};
const pvqDoc=d=>({f:d.f,t:d.t||'',song:d.song||'',note:d.note||'',src:d.src||''});
const pvSi=d=>{const i=d.songInfo||{};if(!d.song&&!i.t)return '';
  return `<div class="pvsi">🎵 ${i.t?`<b>${esc(i.t)}</b>${i.a?' · '+esc(i.a):''}${i.bpm?' · '+esc(i.bpm)+' BPM':''}`:'Trending song'}${/^https?:\/\//i.test(d.song||'')?` · <a href="${esc(d.song)}" target="_blank" rel="noopener">Open song</a>`:''}${i.ig?` · <a href="${esc(i.ig)}" target="_blank" rel="noopener"><b>Same song on IG</b></a>`:''}</div>`};
function pvqCard(d){const x=esc(d.id),jk='pov:'+d.id,fi=pvqFi(d),ok=pvqReady(d),er=jbErr(jk);
  const b1=(a,l,c,dis)=>`<button class="btn ${c||''}" data-act="${a}" data-id="${x}"${dis?' disabled':''}>${l}</button>`;
  const head=`<h3>${d.t?esc(d.t):'<span class="meta">Claude will suggest 3 lines</span>'}</h3><div class="meta"><span class="pvqtag">Quick</span> ${esc(d.f)}${d.note?' · '+esc(d.note):''}</div>${pvSi(d)}`;
  let body;
  if(d.st==='pilih')body=`<p class="meta pvh">Pick one line. Claude makes the video today.</p><div class="pvqopts">${(d.opts||[]).map((t,i)=>`<button type="button" class="pvqopt" data-act="pvqPick" data-id="${x}" data-i="${i}">${esc(t)}</button>`).join('')}</div>
    <div class="btns pvb">${jbOf(jk)?jbBtn(jk,'Opening session')+jbWait(jk):b1('pvqAgain','Suggest again')+b1('pvqDel','Discard')}</div>`;
  else{const st=d.src?`<p class="meta" style="margin:6px 0 0">📁 ${esc(d.src.replace(/^(\d+)\.\s*/,'$1 · ').replace('/',' › '))}</p>`:(fi||(ui.fuUp||{})[d.id]?fuStat0({id:d.id,folder:(fi||{}).folder}):'<p class="meta" style="margin:6px 0 0">No footage yet. AirDrop to the Mac mini.</p>');
    body=st+`<div class="btns pvb">${jbOf(jk)?jbBtn(jk,'Opening session')+jbWait(jk):(d.src||(fi&&fi.status==='tunggu'&&Date.now()<(fi.until||0))?'':b1('pvqAir',(fi?'AirDrop more':'AirDrop footage'),ok?'':'solid')+((ui.fuUp||{})[d.id]||!(S.newvid||[]).some(n=>n.item===d.id)?'':b1('nvUpPov','Upload from iPhone')))+(ok?b1('pvqGo','Send to Claude · make today','solid'):'')+pvLv(d.t?'Medium':'Low',d.t?'Claude cuts and renders the final today':'Claude watches the footage and suggests 3 lines')+b1('pvqDel','Discard')}</div>`}
  return `<div class="card glass pvc pvq1" id="pv-${x}">${head}${body}${er?`<div class="kalwarn jbf"><b>Did not work</b><span>${esc(er.m)}</span></div>`:''}</div>`}
function pvqSec(){const L=(S.pov||[]).filter(d=>d.quick&&(d.st==='footage'||d.st==='pilih')).sort((a,b)=>(b.created||0)-(a.created||0));
  return `<div class="pvqhead"><div><p class="tpday pvg" style="margin-top:12px">Quick POV${L.length?' · '+L.length:''}</p><p class="meta pvh">Your footage, made today. The Monday clip carries on as usual.</p></div><button class="btn solid" data-act="pvqNew">＋ Quick POV</button></div>${L.length?`<div class="list">${L.map(pvqCard).join('')}</div>`:''}`}
const pvqStage=()=>(typeof fuMains==='function'?fuMains():FOLDERS).find(n=>/^05\./.test(n))||'05. CREATIVE';
function pvqBody(){const u=ui.pvq;
  const opt=(m,ic,t,dd)=>`<button type="button" class="fuo${u.mode===m?' on':''}" data-act="pvqMode" data-id="${m}"><i>${ic}</i><span><b>${t}</b><small>${dd}</small></span></button>`;
  return `<h2>Quick POV</h2><p class="meta">Made today. Text sits in your fixed box.</p>
    <label class="f"><span>Short name</span><input class="inp" id="pvqN" maxlength="40" placeholder="Example: Siram pokok" value="${esc(u.f||'')}"></label>
    <label class="f"><span>POV line (empty = Claude suggests 3, you pick)</span><textarea class="inp" id="pvqT" rows="3" placeholder="Your line, Claude won't change it">${esc(u.t||'')}</textarea></label>
    <label class="f"><span>Trending song link (TikTok or IG, optional)</span><input class="inp" id="pvqS" inputmode="url" placeholder="https://www.tiktok.com/..." value="${esc(u.song||'')}"></label>
    ${pvbChips()}
    <p class="meta" style="margin:-4px 0 8px">Claude cuts on the beat and finds the same song on IG for you. The song is not put in the video: add it in IG when you post.</p>
    <label class="f"><span>Note for Claude (optional)</span><input class="inp" id="pvqNo" maxlength="300" placeholder="Example: only the planting part" value="${esc(u.note||'')}"></label>
    <p class="fulab">Footage</p><div class="fuos">${opt('air',IC.next,'AirDrop to the Mac mini','Same as Shoot. Goes to 05. CREATIVE › POV + name.')}${opt('pick',IC.footage,'Folder already on the Mac mini','Pick a folder in CLAUDE EDITS. Sends to Claude straight away.')}</div>
    ${u.mode==='pick'?`<label class="f"><span>Folder</span>${fuSel('pvqF',u.sel||'',false,'')}</label>`:''}
    <div class="btns" style="justify-content:space-between;align-items:center;margin-top:10px"><button class="btn" data-act="closeModal">Cancel</button><button class="btn solid" data-act="pvqMake">${u.mode==='pick'?'Send to Claude':'Next: AirDrop'}</button></div>`}
const pvqKeep=()=>{const u=ui.pvq;if(!u)return;[['pvqN','f'],['pvqT','t'],['pvqS','song'],['pvqNo','note'],['pvqF','sel']].forEach(([i,k])=>{const e=$('#'+i);if(e)u[k]=e.value.trim()})};
A.pvqNew=()=>{ui.pvq={mode:'air'};modal(pvqBody(),TAB.pov?TAB.pov.c:undefined)};
A.pvqMode=el=>{pvqKeep();ui.pvq.mode=el.dataset.id;modal(pvqBody(),TAB.pov?TAB.pov.c:undefined)};
async function pvqAirGo(d,el){const busy=airBusy(d.id);if(busy){toast('Another card is still waiting for AirDrop. Wait until Received, or Cancel it first');return false}
  const stage=pvqStage(),name=('POV '+fuSafe(d.f)).slice(0,60),now=Date.now();
  await studioCall('job_add',{type:'air_wait',input:{item:d.id,stage,name,t0:now}});
  save('footin',Object.assign({},get('footin',d.id)||{id:d.id},{status:'tunggu',done:0,until:now+30*60000,at:now,air:true,ack:0,folder:stage+'/'+name}));
  if(/iPhone|iPad|iPod/.test(navigator.userAgent))setTimeout(()=>{location.href='photos-redirect://'},700);return true}
/* st buat ditulis dulu supaya tulisan phone yang lewat tak pulangkan kad ke Send; gagal = pulang ke keadaan asal */
const pvqSend=d=>{const back=d.st,n=save('pov',Object.assign({},d,{st:'buat',pct:1,status:d.t?'Opening Claude session':'Claude watches the footage, suggests 3 lines'}));
  return jobGo('pov:'+d.id,'pov_go',{id:d.id,mode:'quick',doc:pvqDoc(n),t:n.t||''},{est:40,lab:'Open Claude session',x:back}).catch(e=>{const c=get('pov',d.id);if(c&&c.st==='buat')save('pov',Object.assign({},c,{st:back}));toast('Could not send: '+String(e&&e.message||e).slice(0,80))})};
A.pvqMake=async el=>{pvqKeep();const u=ui.pvq;if(!u.f){toast('Write a short name first');return}
  if(u.song&&!/^https?:\/\//i.test(u.song)){toast('Song link must start with https://');return}
  if(u.mode==='pick'&&!u.sel){toast('Pick a folder first');return}
  const id='pov-q'+(nrm(u.f).replace(/[^a-z0-9]+/g,'').slice(0,20)||'cepat')+'-'+Date.now().toString(16).slice(-6);
  const d=save('pov',{id,f:u.f,t:u.t||'',song:u.song||'',note:u.note||'',src:u.mode==='pick'?u.sel:'',quick:1,st:'footage',created:Date.now()});
  el.disabled=true;el.innerHTML='<i class="spin"></i>Telling the Mac mini';
  try{if(u.mode==='pick'){closeModal();ui.pvq=null;await pvqSend(d);return}
    if(!await pvqAirGo(d,el)){el.disabled=false;el.innerHTML='Next: AirDrop';return}
    closeModal();ui.pvq=null;render();toast('Wait for "Mac mini ready", then AirDrop. Press Send when it says Received')}
  catch(e){el.disabled=false;el.innerHTML='Next: AirDrop';toast('Mac mini did not answer: '+String((e&&(e.message||e.code))||'check internet').slice(0,70))}};
A.pvqAir=async el=>{const d=get('pov',el.dataset.id);if(!d)return;el.disabled=true;el.innerHTML='<i class="spin"></i>Telling the Mac mini';
  try{await pvqAirGo(d,el);render()}catch(e){render();toast('Mac mini did not answer')}};
A.pvqGo=el=>{const d=get('pov',el.dataset.id);if(!d)return;if(!pvqReady(d)){toast('Footage has not arrived yet');return}pvqSend(d)};
A.pvqPick=el=>{const d=get('pov',el.dataset.id);if(!d)return;const t=(d.opts||[])[+el.dataset.i];if(!t)return;
  pvqSend(Object.assign({},d,{t}))};
A.pvqAgain=el=>{const d=get('pov',el.dataset.id);if(!d)return;pvqSend(Object.assign({},d,{t:'',opts:[]}))};
A.pvqDel=el=>{const d=get('pov',el.dataset.id);if(!d)return;confirmBox('Discard this quick POV? The footage stays in its folder.',()=>{save('pov',Object.assign({},d,{st:'buang'}));render()},'Discard')};

/* ---------- Trending songs (17 Dis 2026, Mira: senarai lagu Pencari Bunyi TikTok + link terus + idea shoot; setiap 2 minggu) ----------
   Doc bunyi/latest ditulis `CLAUDE WORK FOLDERS/PENCARI BUNYI/kira.py` (0 token) + idea shoot oleh Claude (medan idea).
   s:[{id,t,a,g lagu|klip|latar,k kreator 7 hari,v,cnt,n,d7,trend naik|biasa|sejuk|?,niche[],jenis[],pk,pcnt,idea}]. Lagu TAK dimuat turun. */
const pvbDoc=()=>(S.bunyi||[]).find(d=>d.id==='latest');
const pvbUrl=x=>'https://www.tiktok.com/music/x-'+encodeURIComponent(x.id);
const pvbTr={naik:['Rising','ok'],biasa:['Steady','idle'],sejuk:['Cooling','bad'],'?':['New','idle']};
const pvbG={lagu:'Song',klip:'Voice clip / cover',latar:'Background music'};
const pvbList=()=>{const d=pvbDoc();if(!d)return [];const f=ui.pvbF||'';
  return (d.s||[]).filter(x=>x.trend!=='sejuk'&&(!f||(x.niche||[]).includes(f)))};
function pvbCard(x){const tr=pvbTr[x.trend]||pvbTr['?'];let ch='';
  if(x.pk!=null){const df=x.k-x.pk;ch=df>0?`<span class="pvbup">▲ ${df} more creators</span>`:df<0?`<span class="pvbdn">▼ ${-df} fewer creators</span>`:'<span>same as last check</span>'}else ch='<span>new on the list</span>';
  return `<div class="card glass pvbc"><div class="pvbt"><b>${esc(x.t)}</b><span class="tspill ${tr[1]}">${tr[0]}</span></div>
  <p class="meta">${esc(x.a||'')} · ${pvbG[x.g]||''}</p>
  <p class="pvbk"><b>${x.k}</b> creators used it in 7 days</p>
  <p class="meta">${x.cnt!=null&&x.cnt!==''?esc(Number(x.cnt).toLocaleString('en'))+' videos in total · ':''}${x.n?x.d7+' of top '+x.n+' videos are from this week · ':''}${ch}</p>
  ${(x.jenis||[]).length||(x.niche||[]).length?`<p class="meta">Dipakai untuk: ${esc((x.jenis||[]).join(', ')||'campur')}${(x.niche||[]).map(n=>` <span class="pvbtag">${esc(n)}</span>`).join('')}</p>`:''}
  ${x.idea?`<p class="pvbi">🎬 ${esc(x.idea)}</p>`:''}
  <div class="btns pvbb"><a class="btn sm" href="${esc(pvbUrl(x))}" target="_blank" rel="noopener">Open in TikTok</a><button class="btn sm solid" data-act="pvbUse" data-id="${esc(x.id)}">Use for Quick POV</button></div></div>`}
function pvbSec(){const d=pvbDoc();if(!d)return '';const L=pvbList(),all=ui.pvbAll,nx=(t=>{t.setDate(t.getDate()+12);while(t.getDate()!==1&&t.getDate()!==15)t.setDate(t.getDate()+1);return t})(new Date(d.tarikh+'T00:00:00'));   /* tugasan pencari-bunyi-2-minggu: 1 & 15 hb, 8:33 malam, jalan bila data ≥ 12 hari */
  const chip=(k,l)=>`<button type="button" class="${(ui.pvbF||'')===k?'on':''}" data-act="pvbF" data-id="${k}">${l}</button>`;
  return `<p class="tpday pvg" id="pvg-bunyi">Trending songs · ${L.length}</p><p class="meta pvh">Lagu yang ramai kreator Malaysia guna minggu ni (bukan carta). Data ${esc(tsDay(d.tarikh))} · ${d.kreator} kreator · semak semula ${esc(tsDay(ymd(nx)))}</p>
  <div class="pvbf">${chip('','All')}${chip('Deco','Deco')}${chip('Masak','Masak')}${chip('Mak-mak','Mak-mak')}${chip('Affiliate','Affiliate')}</div>
  ${L.length?`<div class="list">${(all?L:L.slice(0,5)).map(pvbCard).join('')}</div>${L.length>5?`<div class="btns pvbb"><button class="btn sm" data-act="pvbAll">${all?'Show less':'Show all '+L.length}</button></div>`:''}`:'<div class="empty">No songs for this filter.</div>'}`}
A.pvbF=el=>{ui.pvbF=el.dataset.id;render(true)};
A.pvbAll=()=>{ui.pvbAll=!ui.pvbAll;render(true)};
A.pvbUse=el=>{const d=pvbDoc(),x=d&&(d.s||[]).find(y=>y.id===el.dataset.id);if(!x)return;ui.pvq={mode:'air',song:pvbUrl(x)};modal(pvqBody(),TAB.pov?TAB.pov.c:undefined)};
A.pvbPick=el=>{pvqKeep();ui.pvq.song=pvbUrl({id:el.dataset.id});modal(pvqBody(),TAB.pov?TAB.pov.c:undefined)};
const pvbChips=()=>{const L=pvbList().slice(0,5);if(!L.length)return '';
  return `<p class="meta" style="margin:-2px 0 6px">Or pick a trending song:</p><div class="pvbf pvbq">${L.map(x=>`<button type="button" class="${(ui.pvq&&ui.pvq.song)===pvbUrl(x)?'on':''}" data-act="pvbPick" data-id="${esc(x.id)}">${esc(x.t.length>28?x.t.slice(0,27)+'…':x.t)}</button>`).join('')}</div>`};
V.pov=()=>{const s=pvBy('semak'),i=pvBy('idea').sort((a,b)=>(a.created||0)-(b.created||0)),b=[...pvBy('buat'),...pvBy('giliran').sort((a,b)=>(a.ideaOk||0)-(b.ideaOk||0))],z=pvBy('siap').sort((a,b)=>(b.okAt||0)-(a.okAt||0)),del=pvBy('buang').filter(d=>!d.quick);
  const g=(k,t,h,L,none)=>`<p class="tpday pvg" id="pvg-${k}">${t} · ${L.length}</p><p class="meta pvh">${h}</p>${L.length?`<div class="list">${L.map(pvCard).join('')}</div>`:`<div class="empty">${none}</div>`}`;
  const nj='pov:idea';
  return head('One clip a week')+`<div class="pvst">${[['semak','To check',s],['idea','Ideas',i],['buat','Making',b],['siap','Ready',z]].map(([k,l,a])=>`<button type="button" class="${a.length&&(k==='semak'||k==='idea')?'on':''}" data-act="pvJump" data-id="${k}"><b>${a.length}</b>${l}</button>`).join('')}</div>`
    +pvqSec()
    +pvbSec()
    +g('semak','Check the final video','Waiting for you',s,'No videos waiting.')
    +g('idea','Ideas','Edit, approve or discard',i,'All ideas reviewed.')
    +`<div class="btns pvb">${jbOf(nj)?jbBtn(nj,'Opening session')+jbWait(nj):`<button class="btn sm" data-act="pvNew">Suggest new ideas</button>${pvLv('Low','Claude checks Insight and footage')}`}${jbErr(nj)?`<span class="pvq">${esc(jbErr(nj).m)}</span>`:''}</div>`
    +g('buat','Being made by Claude','Every Monday, one idea you approved',b,'Approve one idea to start.')
    +g('siap','Ready','In To Publish',z,'Nothing yet.')
    +(del.length?`<details class="pvdel"><summary>Idea dibuang · ${del.length}</summary>${del.map(d=>`<div class="pvdr"><span>${esc(d.t)}</span><button class="btn sm" data-act="pvBack" data-id="${esc(d.id)}">Restore</button></div>`).join('')}</details>`:'')};

const pvSet=(el,from,f,msg)=>{const d=get('pov',el.dataset.id);if(!d||!from.includes(d.st))return;save('pov',Object.assign({},d,f));if(msg)toast(msg)};
const pvFocus=()=>{render(true);const t=document.getElementById('pvta');t&&t.focus()};
const pvJob=(id,type,inp,lab)=>jobGo('pov:'+id,type,inp,{est:40,lab}).catch(e=>toast('Could not send: '+String(e&&e.message||e).slice(0,80)));
A.pvJump=el=>{const c=document.getElementById('pvg-'+el.dataset.id);c&&c.scrollIntoView({block:'start',behavior:'smooth'})};
A.pvE=el=>{ui.pvE={id:el.dataset.id};pvFocus()};
A.pvFix=el=>{ui.pvE={fix:el.dataset.id};pvFocus()};
A.pvX=()=>{ui.pvE=null;render(true)};
A.pvSave=el=>{const t=$('#pvta').value.trim();if(!t){toast('Line is empty. Write it first');return}ui.pvE=null;pvSet(el,['idea'],{t,q:''},'Line saved');render(true)};
A.pvOk=el=>pvSet(el,['idea'],{st:'giliran',ideaOk:Date.now()},'Idea approved, added to the queue');
A.pvDel=el=>pvSet(el,['idea'],{st:'buang'},'Idea discarded. You can restore it below');
A.pvBack=el=>pvSet(el,['giliran','buang'],{st:'idea'},'Back to Ideas');
A.pvNow=el=>{const d=get('pov',el.dataset.id);if(!d)return;confirmBox('Buat video "'+d.f+'" sekarang? Sesi Claude dibuka di Mac mini (guna token).',()=>pvJob(d.id,'pov_go',{id:d.id,mode:d.file?'fix':'build'},'Open Claude session'),'Yes, make it')};
A.pvSend=el=>{const n=$('#pvta').value.trim(),id=el.dataset.id;if(!n){toast('Write what should be fixed');return}ui.pvE=null;(ui.pvN=ui.pvN||{})[id]=n;   /* gagal hantar = nota kekal */
  pvJob(id,'pov_go',{id,mode:'fix',note:n},'Send to Claude')};
A.pvPass=el=>pvJob(el.dataset.id,'pov_ok',{id:el.dataset.id},'Copying to SIAP POST');
A.pvNew=()=>confirmBox('Minta Claude cadang idea POV baru? Ditambah sampai ada 3 idea (guna token).',()=>pvJob('idea','pov_go',{mode:'idea'},'Open Claude session'),'Yes, suggest');
JB_FAIL.pov_go=(key,m,j)=>{const c=get('pov',key.slice(4));if(j.x&&c&&c.st==='buat')save('pov',Object.assign({},c,{st:j.x}));toast('Could not open the Claude session: '+m.slice(0,80))};
JB_DONE.pov_go=k=>{if(ui.pvN)delete ui.pvN[k.slice(4)];toast('Claude session opened on the Mac mini')};
JB_DONE.pov_ok=()=>toast('Sent to To Publish. The video reaches Drive in a few minutes');
document.addEventListener('change',e=>{const i=e.target.closest&&e.target.closest('input[data-pvsong]');if(!i)return;const d=get('pov',i.dataset.pvsong);if(d&&(d.song||'')!==i.value.trim()){save('pov',Object.assign({},d,{song:i.value.trim()}),true);toast('Song link saved')}});

