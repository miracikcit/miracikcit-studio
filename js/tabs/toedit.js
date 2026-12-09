/* ---------- TO EDIT ----------
   Kad folder edit sync sendiri dari Mac mini. EDIT NOW: Mac mini buka sesi Claude Code baru (Opus 5.5, medium)
   dalam folder utama dengan /edit-reel <no>/<projek> dan Remote Control hidup, jadi boleh dikawal dari phone.
   Status (Sesi dibuka > Storyboard > Draf) dibaca dari tracker Editor. Kad hilang bila video final masuk 00. SIAP POST. */
const edFor=(key,name)=>S.editor.filter(e=>(e.folder===key||(!e.folder&&pMatch(e.name,name)))&&(e.chat||e.url||e.status||e.final)).sort((a,b)=>(b.updated||0)-(a.updated||0))[0]||null;
const edAllDone=e=>!!e&&(/dibuang/i.test(e.status||'')||(!!e.final&&/siap/i.test(e.status||'')&&edParts(e).every(p=>p.final)));
const edTone=st=>/siap|jalan/i.test(st||'')?'var(--ok)':/perlu/i.test(st||'')?'var(--bad)':/sesi/i.test(st||'')?'var(--c)':'var(--warn)';
/* Deadline: ikut tarikh akhir post sample kalau ada, kalau tiada 2 minggu dari folder masuk */
const smpFor=name=>S.items.find(it=>it.sample&&!sampleDone(it)&&itMatch(it,name))||null;
function edDeadline(name,start){const it=smpFor(name);if(!it)return {d:deadline(start,14),t:'Edit dalam 2 minggu'};
  const left=daysTo(it.sample.postBy);const tot=Math.max(1,-daysTo(smpStart(it))+left);const pct=Math.max(4,Math.min(100,Math.round((tot-left)/tot*100)));
  return {d:{left,pct,color:left>7?'var(--ok)':left>=3?'var(--warn)':'var(--bad)',label:left>0?left+' hari lagi':left===0?'Hari terakhir':'Lewat '+(-left)+' hari'},t:'Akhir post sample '+dmy(it.sample.postBy)}}
V['to-edit']=()=>{const te=S.sync.toedit;const folders=toEditFolders();
  const {own,loose}=edSplit(folders);   /* 3 Dis: kad + folder = satu kad */
  let rows=folders.map(x=>{const it=own.get(x.key),alt=it&&nrm(it.title)!==nrm(x.name);return {kind:'f',key:x.key,stage:x.stage,no:fno(x.stage),name:x.name,title:alt?it.title:'',sub:[x.stage.replace(/^\d+\.\s*/,''),(x.clips||0)+' klip'+(x.images?' + '+x.images+' gambar':''),alt?'folder '+x.name:''].filter(Boolean).join(' · '),start:x.mtime}})
   .concat(loose.map(it=>({kind:'i',key:it.id,pid:it.productId,stage:it.folder||'',no:fno(it.folder),name:it.title,sub:[(it.folder||'Belum pilih folder').replace(/^\d+\.\s*/,''),it.account,'folder belum ada footage'].filter(Boolean).join(' · '),start:(it.stageAt&&it.stageAt.toedit)||it.created})))
   .filter(r=>(!isPublishedName(r.name)||(r.kind==='f'&&multiKey(r.key)))&&!HELPER_DIR.test(r.name))   /* 27 Nov: folder Kongsi batch tak jadi kad sendiri */.filter((sh=>r=>!(r.kind==='f'&&sh.has(r.key)))(sbtShares()))   /* 26 Nov (Mira): projek banyak video (GENTING 7 video) kekal walaupun satu video (versi bajet) dah published */.concat(redoRows()).map(r=>Object.assign(r,edDeadline(r.name,r.start),{ed:edFor(r.key,r.name)})).filter(r=>!edAllDone(r.ed))   /* 9 Dis (Mira): kad hilang sebaik semua video final / dibuang, tak tunggu post */.sort((a,b)=>(a.d?a.d.left:99)-(b.d?b.d.left:99));
  const off=macOff();const cnt={};rows.forEach(r=>{r.seg=edSegOf(r);cnt[r.seg]=(cnt[r.seg]||0)+1});const seg=edSegGet(cnt),all=rows.length,segL=ED_SEGS.find(x=>x[0]===seg)[1];rows=rows.filter(r=>r.seg===seg);
  if(ui.teSeg==='best')return head('Klip terbaik lepas final')+teSegs()+ftBestView();
  return head(te?'Folder sync '+fmtD(te.syncedAt):'Belum sync',`<button class="btn sm" data-act="addEdit">${IC.plus}Tambah</button>`)+teSegs()+airHome()+shotList()+
  edSegBar(seg,cnt)+`<p class="eyebrow" style="margin:4px 0 10px">${segL} · ${rows.length} daripada ${all}</p>${off?`<div class="banner glass">Mac mini tak jawab sejak ${esc(off)}. EDIT NOW perlukan Mac mini hidup dan app Claude dibuka.</div>`:macqBox()}<div class="list">${rows.map(r=>{const e=r.ed;const busy=ui.edNow&&ui.edNow[r.key];
    return `<div class="card glass"><div class="rowh">${fnoBadge(r.no)}<div style="flex:1;min-width:0">${r.kind==='r'?`<span class="pill rdp">Video baru #${r.round}</span>`:''}<h3>${esc(r.title||r.name)}</h3>${(b=>b?`<span class="pill sbt-ep" style="--pc:var(--c)">Batch ${b.n}/${b.total}${b.others.length||b.share?' · footage kongsi':''}</span>`:'')(r.kind==='f'?sbtInfo(r.key):null)}<div class="meta">${esc(r.sub)}${r.start?' · masuk '+fmtD(r.start):''}</div></div>${e?`<span class="pill" style="--pc:${edMulti(e)?(edFinN(e)>=edTot(e)?'var(--ok)':'var(--warn)'):edTone(e.status)}">${esc(edMulti(e)?edFinN(e)+'/'+edTot(e)+' siap':e.status||'Draf')}</span>`:''}${voMic(r)}</div>
    ${trk(r.d,r.t)}
    ${osAct(r)?'':brSteps(r,e)}
    ${edPartsList(e,r)}${ftFirst(r,e)&&osOn(r)?`<div class="btns" style="margin-top:12px">${ftBtn(r,1)}</div>`:''}${typeof osRows==='function'?osRows(r,e):''}${typeof enRows==='function'?enRows(r,e):''}
    <div class="btns tem" style="margin-top:12px">${edOneBig((osAct(r)?'':ftFirst(r,e)?(osOn(r)?'':ftBtn(r,1))+edBtns(r,e,busy,off):edBtns(r,e,busy,off)+sbBtn(r)+ftBtn(r))+(r.kind==='f'?`<button class="btn icon sm" data-act="airMore" data-x="${esc(r.stage)}" data-n="${esc(r.name)}" aria-label="Tambah footage dengan AirDrop" title="Tambah footage dengan AirDrop">${IC.up}</button>`:'')+`<button class="btn icon sm bad" data-act="${r.kind==='f'?'fHide':r.kind==='r'?'redoDel':'delItem'}" data-id="${esc(r.kind==='r'?r.rid:r.key)}" aria-label="Buang">${IC.trash}</button>`)}</div>
    ${r.kind==='f'?airRowStatus(r):''}${ftFirst(r,e)?`<p class="meta ftfirst">Langkah 1: Tapis footage dulu (buang bahagian yang tak patut masuk video). Lepas tu baru ${osOn(r)?'One Shoot':'EDIT NOW'}.</p>`:''}${edErrBox(r)}${edNote(r,e)}${edNext(r,e)}${tipRep(e)}</div>`}).join('')||`<div class="empty">${te?'Tiada video '+segL+' tunggu edit.':'Belum sync. Tekan Sync folder di Home.'}</div>`}</div>`};
/* 9 Dis 2026 (Mira: "serabut sangat"): kad dipecah empat segmen (POV ditambah petang 9 Dis) ikut folder utama. Hard Sell = 01; Creative = 02, 03, 04, 05; AI = 06.
   (Trial / YouTube TIDAK di sini, Mira 9 Dis.) Kad tanpa folder: ada produk = Hard Sell, lain = Creative.
   Segmen diingat (localStorage edSeg); segmen kosong yang tak dipilih sendiri = buka segmen pertama yang ada kad. */
const ED_SEGS=[['hs','Hard Sell'],['cre','Creative'],['pov','POV'],['ai','AI']];   /* 9 Dis: POV (folder "POV ...") segmen sendiri */
const edSegOf=r=>{const n=fno(r.stage);return n==='01'?'hs':n==='06'?'ai':/^POV /i.test(r.name||'')?'pov':n?'cre':r.pid?'hs':'cre'};
/* One Shoot dah jalan = kad ikut kotak One Shoot sahaja (tiada EDIT NOW / Tapis / tracker Edit-Draf-Final yang bercanggah) */
const osAct=r=>typeof osOn==='function'&&osOn(r)&&(d=>!!(d&&d.st&&!d.closed))(get('oneshoot',sbIdOf(r.key)));
function edSegGet(cnt){let s=ui.edSeg;if(!s)try{s=localStorage.getItem('edSeg')}catch(e){}if(!ED_SEGS.some(x=>x[0]===s))s='';
  if(!s||(!cnt[s]&&!ui.edSegPick)){const f=ED_SEGS.find(x=>cnt[x[0]]);s=f?f[0]:s||'hs'}ui.edSeg=s;return s}
const edSegBar=(seg,cnt)=>`<div class="seg edseg" style="margin:0 0 14px">${ED_SEGS.map(([k,l])=>`<button type="button" class="${seg===k?'on':''}" data-act="edSeg" data-x="${k}" aria-pressed="${seg===k}">${l}${cnt[k]?' · '+cnt[k]:''}</button>`).join('')}</div>`;
A.edSeg=el=>{ui.edSeg=el.dataset.x;ui.edSegPick=1;try{localStorage.setItem('edSeg',ui.edSeg)}catch(e){}render(true);window.scrollTo(0,0)};
/* 9 Dis (Mira lulus cadangan 4): satu butang besar sahaja = langkah seterusnya (butang solid pertama, baris sendiri);
   butang lain jadi butang kecil ber-ikon. Tiada butang solid = semua kecil (langkah utama ada di atas, cth 1 · Tapis footage). */
const ED_SIC=[[/tapis/i,'footage'],[/chat/i,'threads'],[/sesi|sambung|edit now|one video/i,'toedit'],[/storyboard/i,'edit']];
function edOneBig(h){const t=document.createElement('template');t.innerHTML=h;const B=[...t.content.querySelectorAll('.btn')];
  const p=B.find(b=>b.classList.contains('solid')&&!b.disabled);
  B.forEach(b=>{if(b===p){b.classList.add('edbig');return}if(b.classList.contains('icon'))return;b.classList.remove('solid','tab');b.classList.add('edsm');
    const m=ED_SIC.find(x=>x[0].test(b.textContent||''));if(m&&!b.querySelector('svg,.spin'))b.insertAdjacentHTML('afterbegin',IC[m[1]])});
  return t.innerHTML}
/* lompat ke kad (Projects): buka segmen kad tu dulu */
function edSegFor(it){if(!it)return;ui.edSeg=edSegOf({stage:String(it.folder||'').split('/')[0],pid:it.productId});ui.edSegPick=1}
/* 29 Nov (Fasa 4): aliran baru di SEBELAH EDIT NOW untuk 01. HARD SELL. "Storyboard auto" = job sb_hs (Mac mini dengar take, padan label shot list,
   Claude Sonnet susun 4 video Hard Sell ikut templat, tanpa sesi Terminal). Storyboard dibuka + dilulus dalam APP EDITOR (#sb/<id>), bukan dalam Studio.
   Video Cerita kekal guna EDIT NOW. Doc sb/<id> = id tracker editor/ed-f-... (ditulis worker mac-mini/sbhs.py). */
const sbIdOf=key=>'ed-f-'+String(key||'').toLowerCase().replace(/[^a-z0-9]+/g,'').slice(0,40);
const sbItem=r=>(S.items||[]).find(it=>it.productId&&(it.id===r.key||it.folder===r.key||nrm(it.title)===nrm(r.name)))||null;
function sbBtn(r){if(!/^01\./.test(r.stage||'')||r.kind==='r'||(typeof enLive==='function'&&enLive(r.key)))return '';const d0=get('sb',sbIdOf(r.key)),d=d0&&d0.hidden?null:d0,it=sbItem(r),sk=it&&typeof skOf==='function'?skOf(it):null,run=ui.sbRun&&ui.sbRun[r.key];
  if(d&&d.status==='proses'&&Date.now()-(d.updated||0)<20*60000)return `<span class="pill" style="--pc:var(--warn)"><i class="spin"></i>Storyboard ${Math.round(d.pct||0)}%</span>`;
  if(d&&d.status==='sedia'){const hs=(d.vids||[]).filter(v=>v.kind==='hs'||v.kind==='faceless'),ok=hs.filter(v=>v.st==='sedia').length;
    return `<button class="btn sm solid tab" data-act="edGo" data-u="${esc(EDAPP+'&sb='+d.id)}">${IC.ext}Storyboard${ok?' '+ok+'/'+hs.length:''}</button>`}
  const bad=d&&(d.status==='error'||d.status==='proses');
  if(!sk||sk.mode==='vo')return `<button class="btn sm" disabled title="Perlu skrip HARD SELL dalam kad Shoot">Storyboard auto</button>`;
  return `<button class="btn sm" data-act="sbGo" data-id="${esc(r.key)}" data-x="${esc(r.stage)}" data-n="${esc(r.name)}"${run||off2()?' disabled':''}>${run?'<i class="spin"></i>Menghantar':bad?'Cuba lagi storyboard':'Storyboard auto'}</button>${tok(TOK.sbhs,'Mac mini dengar take, Claude susun 4 video Hard Sell',TOKM.sbhs)}${bad?`<div class="banner" style="--pc:var(--bad);width:100%;margin:6px 0 0;color:var(--bad)">Storyboard tak siap: ${esc(d.status==='proses'?'Mac mini senyap lebih 20 minit':d.msg||'gagal')}</div>`:''}`}
/* 1 Dis 2026: folder VO (02. / 03.) dan 05. CREATIVE (7 Dis) = footage ditapis ikut bahagian dalam app Editor › tab Footage (ed-ft.js, worker ftapis.py) */
/* 5 Dis 2026 (Mira: "Tapis footage patut ada reminder tekan dulu sebelum EDIT NOW"): footage belum siap ditapis = Tapis footage jadi
   butang utama di DEPAN (langkah 1), EDIT NOW di belakang (langkah 2). Dah siap ditapis = EDIT NOW utama, Tapis footage butang kecil. */
const ftBtn=(r,first)=>r.kind==='f'&&FT_ON(r.stage,r.name)?`<button class="btn sm${first?' solid tab':''}" data-act="edGo" data-u="${esc(EDAPP+'&ft='+sbIdOf(r.key))}">${IC.ext}${first?'1 · ':''}Tapis footage</button>`:'';
const ftFirst=(r,e)=>!e&&r.kind==='f'&&FT_ON(r.stage,r.name)&&typeof ftState==='function'&&!ftState(r.key).ok&&!(!ftState(r.key).has&&brsFor(r.key).length);
const off2=()=>typeof macOff==='function'&&!!macOff();
/* 1 Dis 2026 (Mira: storyboard bag sampah yang dah lulus diganti storyboard lain): Storyboard auto TANYA dulu bila projek dah ada storyboard dengan Claude. */
const sbHas=key=>{const e=S.editor.find(x=>x.id===sbIdOf(key));return e&&!e.final&&isUrl(e.url)&&!isEdUrl(e.url)&&(/storyboard|lulus/i.test(e.status||'')||edParts(e).some(p=>!p.final&&/storyboard|lulus/i.test(p.status||'')))?e:null};
A.sbGo=async el=>{const has=sbHas(el.dataset.id);if(has&&!el.dataset.ok){confirmBox('Projek ni dah ada storyboard ('+(edParts(has).length||has.videos||1)+' video) yang kau buat dengan Claude. Ganti dengan storyboard auto yang baru?',()=>{el.dataset.ok='1';A.sbGo(el)},'Ya, ganti');return}
  const key=el.dataset.id,it=sbItem({key,name:el.dataset.n});ui.sbRun=Object.assign({},ui.sbRun,{[key]:1});render();
  try{await studioJob('sb_hs',{key,stage:el.dataset.x,name:el.dataset.n,item:it?it.id:'',product:it?it.productId:''},3*60000);toast('Mac mini buat storyboard. Buka app Editor bila siap')}
  catch(x){toast('Tak dapat hantar ke Mac mini: '+String((x&&(x.message||x.code))||'semak Mac mini hidup').slice(0,70))}
  finally{const b=Object.assign({},ui.sbRun);delete b[key];ui.sbRun=b;render()}};
/* Butang kad: belum mula = EDIT NOW; dah tekan = link terus ke chat Claude (Remote Control) atau status */
function edBtns(r,e,busy,off){if(r.kind==='r'&&!r.clips)return rawBackBtn(String(r.key).replace(/#r\d+$/,''));
  /* 23 Nov: EDIT NOW tak lagi tunggu semua B-roll disemak; Claude guna klip Final yang dah ada */
  /* 27 Nov (Mira: "aku tak dapat access kerja pending"): link chat menuju sesi Claude dalam Terminal Mac mini. Bila sesi tu tutup (restart,
     Terminal ditutup), link mati dan dulu tiada butang buka sesi baru. Mac mini kini lapor sesi yang hidup (sync/sessions.ids, airdrop.py);
     sesi mati = butang "Sambung kerja" jadi utama, chat lama jadi butang kecil. Tak pasti (tiada laporan) + sesi lebih 24 jam = butang sesi baru juga ada. */
  const dead=edDead(e),old=!!(e&&isUrl(e.chat)&&!edAlive(e)&&Date.now()-(e.sessionAt||e.updated||0)>864e5);
  /* 5 Dis (Mira: "EDIT NOW tak berfungsi"): dulu butang dimatikan senyap bila Mac mini lambat lapor (>5 min), tekan = tiada apa-apa. Kini tekan = tanya dulu. */
  const f1=ftFirst(r,e);   /* 9 Dis (Mira): kad 03 / 05 (ada One Shoot) = butang EDIT NOW berlabel "One Video Only"; nama EDIT NOW kekal di tempat lain */
  const osW=!e&&typeof osOn==='function'&&osOn(r);   /* kad One Shoot: butang utama = One Shoot, One Video Only kecil */
  const now=`<button class="btn sm${(e&&!dead)||f1||osW?'':' solid tab'} edgo${dead?' edgd':''}" data-act="esOpen" data-id="${esc(r.key)}" data-x="${esc(r.stage)}" data-n="${esc(r.name)}"${r.round?` data-r="${r.round}"`:''}${busy||!r.stage||esScan(r.key)?' disabled':''}>${esScan(r.key)?'<i class="spin"></i>Analysing '+Math.round(esScan(r.key).pct||0)+'%':busy?'<i class="spin"></i>'+esc(busy):e?(dead?'▶ Sambung kerja':'Buka sesi baru'):(f1||osW?'':'▶ ')+(typeof osOn==='function'&&osOn(r)?'One Video Only':'EDIT NOW')}</button>${tok(TOK.edit,'satu sesi edit Claude, ikut panjang video',TOKM.edit)}`;
  if(!e)return now;const st=e.status||'';const stuck=/perlu|tiada link/i.test(st);
  const chat=isUrl(e.chat)?`<a class="btn sm${dead?'':' solid tab'}" href="${esc(e.chat)}" target="_blank" rel="noopener">${IC.ext}${dead?'Chat lama':'Buka chat Claude'}</a>`:'';
  /* 1 Dis 2026 (Mira: "flow edit bersepah, tak ada butang chat, dah lulus storyboard tapi tak boleh render draf"). Satu butang utama ikut langkah:
     draf dah dalam app Editor = "Buka app Editor" (edGo; JANGAN href terus ke editor/), storyboard menunggu = "Storyboard" (hanya bila status masih Storyboard:
     dulu link artifact storyboard lama kekal berlabel "Editor" selepas draf siap). Tiada link chat = butang sesi baru keluar selepas 3 minit (dulu 15). */
  const inEd=edInEditor(e),sbWait=/storyboard|lulus/i.test(st)||edParts(e).some(p=>!p.final&&/storyboard|lulus/i.test(p.status||''));
  const page=inEd?`<button class="btn sm${sbWait?'':' solid tab'}" data-act="edGo"${isEdUrl(e.url)?` data-u="${esc(e.url)}"`:''}>${IC.ext}Buka app Editor</button>`
    :isUrl(e.url)&&sbWait?`<a class="btn sm solid tab" href="${esc(e.url)}" target="_blank" rel="noopener">${IC.ext}Storyboard</a>`:'';
  const young=Date.now()-(e.sessionAt||e.updated||0)<3*60000;
  const wait=!chat&&!stuck&&young?`<span class="pill" style="--pc:var(--c)"><i class="spin"></i>Sedang buka sesi</span>`:'';
  const chatBtn=chat&&page&&!dead?chat.replace(' solid tab',''):chat;
  return page+(dead?now+chatBtn:chatBtn)+wait+(!dead&&(r.kind==='r'||stuck||old||(!chat&&!young))?now:'')}
const isEdUrl=u=>isUrl(u)&&/\/editor\/\?/.test(String(u));
const edInEditor=e=>!!e&&(isEdUrl(e.url)||edParts(e).some(p=>!p.final&&isEdUrl(p.url)));
/* Satu ayat: apa Mira perlu buat seterusnya untuk kad ni */
function edNext(r,e){if(!e||edDead(e))return '';const st=e.status||'';if(/perlu|tiada link/i.test(st))return '';const P=edParts(e).filter(p=>!p.final);
  const sb=/storyboard|lulus/i.test(st)||P.some(p=>/storyboard|lulus/i.test(p.status||'')),dr=edInEditor(e),noChat=!isUrl(e.chat),young=Date.now()-(e.sessionAt||e.updated||0)<3*60000;
  const t=sb&&!dr?(noChat?'Storyboard tunggu kau. Dah okay? Tekan Buka sesi baru dan beritahu Claude "lulus, buat draf".':'Semak storyboard. Okay atau nak ubah, beritahu dalam chat Claude.')
    :dr?'Draf dah ada dalam app Editor. Semak dan edit di situ, kemudian tekan DONE › Siap untuk render final.'
    :noChat&&!young?'Sesi ni tiada link chat. Tekan Buka sesi baru untuk sambung dengan Claude.':'';
  return t?`<p class="meta tenext" style="margin:8px 0 0"><b>Seterusnya:</b> ${t}</p>`:''}
const edAlive=e=>{const s=S.sync.sessions;return !!(e&&s&&Array.isArray(s.ids)&&s.ids.includes(e.id))};
const edDead=e=>{const s=S.sync.sessions;return !!(e&&isUrl(e.chat)&&s&&Array.isArray(s.ids)&&!s.ids.includes(e.id)&&Date.now()-(e.sessionAt||e.updated||0)>3*60000&&!macOff())};
/* Bahagian projek banyak video: mana dah ada final, mana masih storyboard / draf (26 Nov, Mira) */
function edPartsList(e,r){const P=e?edParts(e):[];if(!P.length)return '';const tone=p=>p.final?'var(--ok)':/storyboard|lulus/i.test(p.status||'')?'var(--bad)':'var(--warn)';
  /* 27 Nov: nama penuh (dulu terpotong "Awana r…"), dan setiap baris yang belum siap ada butang: storyboard / draf (p.url), B-roll, atau chat sesi. */
  const act=p=>{if(p.final)return '';const sb=/storyboard|lulus/i.test(p.status||'');
    if(isEdUrl(p.url))return `<button type="button" class="btn sm edpgo" data-act="edGo" data-u="${esc(p.url)}">${IC.ext}Buka</button>`;
    if(isUrl(p.url))return `<a class="btn sm${sb?' solid tab':''} edpgo" href="${esc(p.url)}" target="_blank" rel="noopener">${IC.ext}${sb?'Buka storyboard':'Buka'}</a>`;
    if(isUrl(e.chat)&&!edDead(e))return `<a class="btn sm edpgo" href="${esc(e.chat)}" target="_blank" rel="noopener">${IC.ext}Chat</a>`;
    /* 3 Dis 2026: Picker dibuang. Bahagian tunggu B-roll tanpa pautan / sesi = Claude padan ikut ayat dalam sesi baru */
    return /b-?roll/i.test(p.status||'')&&r?`<button type="button" class="btn sm solid tab edpgo" data-act="esOpen" data-id="${esc(r.key)}" data-x="${esc(r.stage)}" data-n="${esc(r.name)}"${macOff()?' disabled title="Mac mini tak jawab"':ui.edNow&&ui.edNow[r.key]?' disabled title="Sesi sedang dibuka"':''}>▶ Sambung kerja</button>`:''};
  return `<div class="edparts">${P.map(p=>`<div class="edpart${p.final?'':' todo'}"><span class="ccn">${esc(p.name||p.id||'Video')}</span><span class="edpst"><span class="pill" style="--pc:${tone(p)}">${esc(p.final?'Siap':p.status||'Belum mula')}</span>${act(p)}</span></div>`).join('')}</div>`}
function edNote(r,e){if(!e)return '';const st=e.status||'';
  if(edDead(e))return `<p class="meta" style="margin:8px 0 0;color:var(--bad)">Sesi Claude projek ni dah tertutup di Mac mini. Tekan Sambung kerja untuk buka sesi baru. Kerja yang dah siap kekal.</p>`;
  if(/persediaan/i.test(st))return `<p class="meta" style="margin:8px 0 0;color:var(--bad)">Sesi tunggu di Terminal Mac mini (persediaan kali pertama). Tekan Enter di Terminal, kemudian jawab Yes untuk Trust folder.</p>`;
  if(/trust/i.test(st))return `<p class="meta" style="margin:8px 0 0;color:var(--bad)">Sesi tunggu di Terminal Mac mini: pilih Yes untuk Trust folder ${esc(r.stage)}. Sekali sahaja untuk folder ni.</p>`;
  if(/log masuk/i.test(st))return `<p class="meta" style="margin:8px 0 0;color:var(--bad)">Claude dalam Terminal Mac mini perlu log masuk.</p>`;
  return ''}
/* Mac mini dianggap offline kalau tiada ping lebih 5 minit (sel P1 tab Transcribe, diisi oleh worker setiap minit) */
function macOff(){const t=Date.parse(((typeof trRaw!=='undefined'&&trRaw&&trRaw[0])||[])[15]||'');if(!t)return '';return Date.now()-t>5*60000?fmtD(t)+' '+new Date(t).toTimeString().slice(0,5):''}
A.copy=el=>copyText(el.dataset.x);
A.fHide=el=>{const k=el.dataset.id;confirmBox('Buang "'+k.split('/').pop()+'" dari To Edit?',()=>{markToEdit(k,'hidden');toast('Dibuang')},'Ya, buang')};
A.addEdit=()=>modal(`<h2>Tambah video untuk edit</h2><label class="f"><span>Nama video</span><input class="inp" id="aeT"></label><label class="f"><span>Folder</span><select class="inp" id="aeF">${FOLDERS.map(f=>`<option>${esc(f)}</option>`).join('')}</select></label><p class="meta">Mac mini buat folder ni dalam folder edit. Masukkan footage ke situ, kemudian tekan EDIT NOW.</p><div class="btns" style="justify-content:flex-end"><button class="btn" data-act="closeModal">Batal</button><button class="btn solid tab" data-act="addEditSave">Simpan</button></div>`);
A.addEditSave=()=>{const t=$('#aeT').value.trim();if(!t){toast('Isi nama video');return}const f=$('#aeF').value;save('items',{title:t,stage:'toedit',folder:f,stageAt:{toedit:Date.now()}});closeModal();mkEditFolder(f,t)};
/* Shoot terus ke folder edit: Mac mini buat folder <folder edit>/<produk>, kemudian imbas semula */
function mkEditFolder(stage,name){if(!window.studioJob)return;studioJob('mkfolder',{stage,name},2*60000).then(r=>toast('Folder dibuat: '+stage.replace(/^\d+\.\s*/,'')+' / '+r.name+'. Masukkan footage')).catch(()=>{})}

/* 2026-11-23 (Mira): video yang dah published (semua baris Sheet dah settled) terus keluar dari senarai edit */
const HELPER_DIR=/^(videos|build|editor|page|render|renders|draft|tmp)$|-(edit|build|draft)$/i;   /* folder kerja Claude, bukan projek */
function isPublishedName(name){const k=nrm(name);if(k.length<4)return false;const sv=sheetView();return publishedEntries(sv).some(e=>{const n=nrm(e.name);return e.vids>=e.total&&(pMatch(e.name,name)||(k.length>=5&&(n.includes(k)||k.includes(n)&&n.length>=5)))})}
/* 5 Dis 2026 (Mira): tanda Mac mini sibuk. Worker tulis sync/macq {busy, left, types, at} bila ada giliran / kerja panjang (worker.py _macq). */
const MACQ_L={edit_now:'Buka sesi edit',os_start:'One Shoot',os_go:'One Shoot',os_style:'Gaya baru',ft_save:'Simpan tapis',ft_scan:'Tapis footage',ft_sens:'Semak footage sensitif',vo_memo:'Dengar VO',vo_take:'Dengar VO',vo_save:'Simpan VO',sb_hs:'Storyboard',sb_redo:'Storyboard',gaya_scan:'Analisis video',yt_long:'Video YouTube',yt_thumb:'Thumbnail YouTube',anim_go:'Animasi',mkfolder:'Buat folder',scan:'Imbas folder'};
const macqL=t=>MACQ_L[t]||String(t||'').replace(/_/g,' ');
function macqBox(){const q=S.sync.macq;if(!q||!q.busy||Date.now()-(q.at||0)>20*60000)return '';
  const by=Object.entries(q.types||{}).map(([t,n])=>n+' '+macqL(t).toLowerCase()).join(', ');
  return `<div class="banner glass macq"><i class="spin"></i><span><b>Mac mini sibuk: ${esc(macqL(q.busy))}</b>${q.left?` · ${q.left} kerja lagi dalam giliran${by?' ('+esc(by)+')':''}`:''}. Simpan tapis sentiasa di belakang; EDIT NOW didahulukan.</span></div>`}
/* 2026-11-23 (Mira): butang mic. Merah = folder perlu VO tapi belum ada, hijau = VO dah ada. Tekan = terus ke kad VO. */
/* 5 Dis (Mira: "VO dalam folder tapi kad tak tahu"): fail audio dalam folder projek (sync/toedit aud) = mic biru "VO dalam folder, belum dibersihkan". */
/* 5 Dis 2026 (Mira lulus): folder VO (02. / 03.) = langkah VO dalam tracker kad (Footage · VO · Edit · Draf · Final); mic atas kad hanya untuk kad lain. */
const voStepOn=r=>r.kind==='f'&&BR_VO.test(r.stage||'');
function voState(r){const id=voId(r.name),d=get('vo',id);if(d&&d.status==='buang')return null;
  const has=!!d&&(((d.vos||[]).some(v=>v.status==='siap'))||d.status==='siap'),x=typeof vsDoc==='function'?vsDoc(id):null;
  const run=!has&&!!x&&(vsBusy(x)||x.status==='semak'||vsAirWait(x)),raw=!has&&((folderInfo(r.key)||{}).aud||[]).length>0;
  return {id,ok:has,cur:!has&&(run||raw),lab:has?'Siap ✓':run?(x.status==='semak'?'Semak pecahan':'Mac mini dengar'):raw?'Dalam folder':'Belum ada'}}
function voMic(r){if(voStepOn(r))return '';const id=voId(r.name),d=get('vo',id),need=voAuto(r.stage||'')||(d&&d.status!=='buang'),has=d&&(((d.vos||[]).some(v=>v.status==='siap'))||d.status==='siap');
  const raw=!has&&r.kind==='f'&&voAuto(r.stage||'')&&((folderInfo(r.key)||{}).aud||[]).length>0;
  if(!need&&!has&&!raw)return '';return `<button class="micb ${has?'ok':raw?'raw':'need'}" data-act="voGo" data-id="${esc(id)}" data-x="${esc(r.stage||'')}" data-n="${esc(r.name)}" aria-label="${has?'VO dah ada':raw?'VO dalam folder, belum dibersihkan':'Perlu rakam VO'}">${IC.mic.replace('<svg ','<svg style="width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8" ')}</button>`}
A.voGo=el=>{const id=el.dataset.id;if(!get('vo',id))save('vo',{id,folder:el.dataset.x,sub:el.dataset.n,status:'perlu',points:[]},true);ui.voOpen=id;location.hash='#vo'};

/* 2026-11-25 (Mira): START EDIT dari Published = kad "Video baru #N" di sini (koleksi redo {title, folder, n, pubKey}).
   EDIT NOW sama macam kad lain; tracker pusingan = editor/ed-f-<folder>-r<n> (folder "<kunci>#r<n>"). Kad hilang bila final baru masuk 00. */
function redoStyles(folder){return S.editor.filter(t=>t.folder&&(t.folder===folder||t.folder.startsWith(folder+'#r'))&&(t.jenis||/^(Tiru|Resipi)/.test(t.style||''))).map(t=>t.jenis||String(t.style).replace(/^(Tiru|Resipi):\s*/,''))}
function redoRows(){return S.redo.filter(x=>!redoDone(x)).map(x=>{const [st,...rest]=String(x.folder||'').split('/'),nm=rest.join('/');const fi=folderInfo(x.folder);const used=redoStyles(x.folder);
  return {kind:'r',rid:x.id,key:x.folder+'#r'+x.n,round:x.n,stage:st,no:fno(st),name:nm,title:x.title,clips:fi?(fi.clips||0)+(fi.images||0):0,
    sub:[st.replace(/^\d+\.\s*/,'')+' › '+nm,fi?(fi.clips||0)+' klip'+(fi.images?' + '+fi.images+' gambar':''):'folder tak dijumpai',used.length?'dah dibuat: '+used.join(', '):''].filter(Boolean).join(' · '),start:x.at||x.created}})}
A.redoDel=el=>{const x=get('redo',el.dataset.id);if(!x)return;confirmBox('Buang kad "'+(x.title||'')+' · video baru #'+x.n+'"? Footage tak disentuh.',()=>{del('redo',x.id);toast('Dibuang')},'Ya, buang')};

/* 2026-11-25 (Mira): cara Claude belajar ikut tips. Sesi edit tulis doc tipsrep/<id tracker> {items[{id,tip,pakai,cara,ans}]}
   (gaya.py report). Mira jawab Kena / Tak kena; kiraan disimpan pada tip (used, hit, miss) dan tahap berubah sendiri:
   tak kena 2 kali = turun ke Cuba, kena 3 kali = naik ke Wajib (kalau belum cukup 7). */
function tipFind(id){for(const g of S.gaya){const T=g.tips||[];for(let i=0;i<T.length;i++)if(T[i].id===id||g.id+':'+i===id)return {g,i,t:T[i]}}return null}
function tipRep(e){if(!e)return '';const d=get('tipsrep',e.id);if(!d||!(d.items||[]).length)return '';const open=d.items.map((x,i)=>({x,i})).filter(o=>!o.x.ans);
  if(!open.length)return `<p class="meta tpr0">Laporan tips: semua ${d.items.length} dah dijawab.</p>`;
  return `<div class="tprep"><p class="eyebrow">Laporan tips · ${open.length} belum dijawab</p>${open.map(({x,i})=>{const f=tipFind(x.id);const txt=x.tip||(f&&f.t.t)||'';
    return `<div class="tpri"><p><b>${x.pakai?'✓ Dipakai':'✕ Tak dipakai'}:</b> ${esc(txt)}${x.cara?`<span>${esc(x.cara)}</span>`:''}</p><div class="btns">${x.pakai?`<button class="btn sm st-done" data-act="tipAns" data-id="${esc(e.id)}" data-x="${i}" data-k="kena">Kena</button><button class="btn sm" data-act="tipAns" data-id="${esc(e.id)}" data-x="${i}" data-k="tak">Tak kena</button>`:`<button class="btn sm" data-act="tipAns" data-id="${esc(e.id)}" data-x="${i}" data-k="ok">Okay</button><button class="btn sm" data-act="tipAns" data-id="${esc(e.id)}" data-x="${i}" data-k="patut">Patut pakai</button>`}</div></div>`}).join('')}<p class="meta">${tok(0)} Jawapan kau ubah tahap tip (Wajib / Cuba) sendiri.</p></div>`}
A.tipAns=el=>{const d=get('tipsrep',el.dataset.id);if(!d)return;const i=+el.dataset.x,k=el.dataset.k,x=d.items[i];if(!x)return;
  save('tipsrep',Object.assign({},d,{items:d.items.map((y,j)=>j===i?Object.assign({},y,{ans:k}):y)}));
  const f=tipFind(x.id);if(!f||k==='ok')return;const t=Object.assign({},f.t);const fo=f.g.fold==='*'?'':f.g.fold;const room=()=>csTipRefs(fo).filter(r=>r.t.lvl!=='cuba').length<CS_MAXW;
  if(k==='kena'){t.used=(t.used||0)+1;t.hit=(t.hit||0)+1;if(t.lvl==='cuba'&&t.hit>=3&&room()){t.lvl='wajib';toast('Tip naik ke Wajib')}}
  else if(k==='tak'){t.used=(t.used||0)+1;t.miss=(t.miss||0)+1;if(t.lvl!=='cuba'&&t.miss>=2){t.lvl='cuba';toast('Tip turun ke Cuba')}}
  else if(k==='patut'){if(t.lvl==='cuba'&&room()){t.lvl='wajib';toast('Tip dinaikkan ke Wajib')}}
  save('gaya',Object.assign({},f.g,{tips:f.g.tips.map((y,j)=>j===f.i?t:y)}))};
