/* ---------- RUJUKAN (28 Nov 2026, Mira): Copy Style + Inspiration board digabung, satu pintu masuk ----------
   Dump: gambar (board, untuk templat Design), video / link (Resipi Style untuk Editor, aliran gaya.js sedia ada).
   Templat: templat Design yang dah ada + upload sticker PNG. "Minta jadi templat" (job tpl_req, kitreq) DIBUANG 3 Dis 2026 (Mira):
   gaya baru dari screenshot = segmen Set (Jadikan Set); templat gambar baru = Kit Design dalam Photo Editor.
   Resipi reel: paparan Copy Style sedia ada (gyView). */
/* 4 Dis 2026 (Fasa 2 susun semula Gaya, lakaran https://claude.ai/artifact/1jsPfZRTwiTv9tvrYxJdiM): TIGA segmen sahaja: Font (rak.js), Set (gsets.js), Rujukan.
   Rasa Mira = kad dalam Rujukan; Resipi reel (gyView) = paparan dalam Rujukan dengan butang balik; Templat (Kit + sticker PNG) pindah ke Kit Design (design.js).
   Segmen lama 'rasa' / 'board' -> Rujukan, 'templat' -> Set. Segmen Templat BARU (templat tajuk / highlight) datang dalam Fasa 3. */
const rjSeg=()=>{const s=ui.inSeg||'set';return s==='board'||s==='rasa'||s==='resipi'?'dump':s==='templat'?'set':s};
function rjSegs(){const s=rjSeg();const b=(k,l)=>`<button type="button" class="${s===k||(k==='dump'&&s==='resipi')?'on':''}" data-act="inSeg" data-x="${k}">${l}</button>`;
  return `<div class="seg crseg" style="margin:0 0 14px">${b('font','Font')}${b('set','Set')}${b('dump','Rujukan')}</div>`}
V.inspiration=()=>{const s=rjSeg();   /* Fasa 5 D (11 Dis): Resipi reel dibuang, 'resipi' = Rujukan */
  return head('Semua yang kau suka')+rjSegs()+(s==='font'&&typeof rakView==='function'?rakView():s==='set'||s==='font'?gsView():rjDump()+rjStickerCard())};

function rjDump(){const imgs=S.inspo.slice().sort((a,b)=>(b.created||0)-(a.created||0));
  return `${gcView()}
   <div class="rowh" style="margin:22px 0 8px;align-items:baseline"><p class="eyebrow" style="margin:0">Photos I like · ${imgs.length}</p><button class="btn sm" data-act="rjImg">${IC.up}Add photo</button></div>
   ${imgs.length?`<div class="rjgrid">${imgs.map(i=>`<button type="button" class="rjcell" data-act="inOpen" data-id="${esc(i.id)}" aria-label="${esc(i.title||'Rujukan')}">${i.asset?`<img src="${blobUrl(esc(i.asset))}" alt="" loading="lazy">`:'<span>Nota</span>'}${i.group?`<em>${esc(i.group)}</em>`:i.asset&&!i.tagged?`<em style="background:#F6E7C4">Sedang dibaca</em>`:''}</button>`).join('')}</div>${imgs.some(i=>i.asset&&!i.tagged)?`<div class="btns" style="margin-top:8px"><button class="btn sm" data-act="rjTag">Susun yang belum dilabel</button>${tok(TOK.reftag,'setiap gambar, Claude baca')}</div>`:''}`:`<p class="meta">No photos yet. Claude reads these when you say "refer inspiration board aku".</p>`}`}
/* ---- Fasa 5 C (11 Dis 2026, lakaran TGSvti5eRrgtuq71AWjuMe): KAD GAYA VIDEO. Koleksi `gcard`, satu doc satu kad:
   {name, src, o (Opening), r (Rentak), t (Teks), s (Set: '' / '*' = set bintang, 'halus', 'u-<id>'), e (Ending), status aktif|queued|run|semak|error, file, pct, err}.
   Paling banyak 6 kad aktif. Lalai ikut jenis video: settings/main.gcDef {hs, cr, pov, ai} (ganti set lalai ikut folder).
   Director baca: gcard.py lalai "<folder>" (edit-reel PERATURAN-EDIT.md); Editor ED_GSDEF + sbhs.gs_default ambil set kad.
   Ajar gaya dari video = job gc_teach (mac-mini/gcard.py, Claude Medium SEKALI), hasil status semak, Mira Approve / betulkan baris (0 token). */
const GC_T=[['hs','Hard Sell'],['cr','Creative'],['pov','POV'],['ai','AI']];
const GC_R=[['o','Opening'],['r','Rentak'],['t','Teks'],['s','Set'],['e','Ending']];
const GC_MAX=6;
const gcList=()=>(S.gcard||[]).slice().sort((a,b)=>(a.created||0)-(b.created||0));
const gcOn=()=>gcList().filter(c=>c.status==='aktif');
const gcDef=()=>(S.settings&&S.settings.gcDef)||{};
const gcSetN=s=>!s||s==='*'?'★ '+(gsStarId()?gsName(gsStarId()):'My default set'):gsName(s);
const gcStale=c=>{const age=Date.now()-(+c.updated||+c.created||0);return (c.status==='queued'&&age>15*60e3)||(c.status==='run'&&age>50*60e3)};   /* Mac mini belum ambil / sesi tersangkut (worker restart) */
const gcLine=(c,k)=>k==='s'?gcSetN(c.s):(c[k]||'—');
function gcView(){const on=gcOn(),wait=gcList().filter(c=>c.status!=='aktif'),D=gcDef();
  return `<p class="eyebrow" style="margin:0 0 8px">Default per video type · the Director follows this</p>
   <div class="card glass gcdef">${GC_T.map(t=>{const c=on.find(x=>x.id===D[t[0]]);return `<button type="button" class="gcdr" data-act="gcDefPick" data-x="${t[0]}"><i>${t[1]}</i><b>${c?esc(c.name||'Card'):'<span class="meta">Not set</span>'}</b><span aria-hidden="true">›</span></button>`}).join('')}</div>
   <p class="eyebrow" style="margin:18px 0 8px">My style cards · ${on.length}/${GC_MAX}</p>
   ${wait.map(c=>{const busy=c.status==='queued'||c.status==='run';return `<div class="card glass gcrow wait"><div><b>${esc(c.name||c.file||'New card')}</b><span class="meta">${busy?`<i class="spin"></i>Claude is watching the video · ${+c.pct||0}%`:c.status==='semak'?'Ready for you to check':'Failed: '+esc(c.err||'unknown')}</span></div>
      ${c.status==='semak'?`<button type="button" class="btn sm solid tab" data-act="gcOpen" data-id="${esc(c.id)}">Check</button>`:busy&&!gcStale(c)?'':`<button type="button" class="btn sm" data-act="gcRetry" data-id="${esc(c.id)}">Try again</button><button type="button" class="btn sm icon" data-act="gcDel" data-id="${esc(c.id)}" aria-label="Delete">${IC.trash}</button>`}</div>`}).join('')}
   ${on.map(c=>{const ty=GC_T.filter(t=>D[t[0]]===c.id).map(t=>t[1]);return `<button type="button" class="card glass gcrow" data-act="gcOpen" data-id="${esc(c.id)}"><div><b>${esc(c.name||'Card')}</b><span class="meta">${esc(c.src||'')}${ty.length?' · default for '+esc(ty.join(', ')):''}</span></div><span aria-hidden="true">›</span></button>`}).join('')||(wait.length?'':'<p class="meta">No style cards yet.</p>')}
   <div class="btns" style="margin-top:10px;align-items:center"><button type="button" class="btn solid tab" data-act="gcTeach"${on.length>=GC_MAX?' disabled':''}>✦ Teach a style from a video</button>${typeof pvLv==='function'?pvLv('Medium','once per video'):''}</div>
   ${on.length>=GC_MAX?'<p class="meta">6 cards is the limit. Delete one to teach a new style.</p>':''}`}
function gcCardHtml(c,ed){const D=gcDef(),semak=c.status==='semak';
  return `<div class="gcm"><h2>${esc(c.name||'Style card')}</h2><p class="meta" style="margin:-4px 0 10px">${esc(c.src||'')}${semak?' · Claude suggestion, check it':''}</p>
   <div class="gckv">${GC_R.map(r=>ed===r[0]?`<span>${r[1]}</span><div>${r[0]==='s'?`<div class="gse-chips">${[['*','★ My default set']].concat(gsAll().map(x=>[x[0],x[1].name||'Set'])).map(x=>`<button type="button" class="chip${(c.s||'*')===x[0]?' on':''}" data-act="gcSetS" data-id="${esc(c.id)}" data-x="${esc(x[0])}">${esc(x[1])}</button>`).join('')}</div>`
      :`<textarea class="inp" id="gcEd" rows="2">${esc(c[r[0]]||'')}</textarea><div class="btns" style="margin-top:6px"><button type="button" class="btn sm" data-act="gcRow" data-id="${esc(c.id)}">Cancel</button><button type="button" class="btn sm solid tab" data-act="gcRowOk" data-id="${esc(c.id)}" data-x="${r[0]}">Save line</button></div>`}</div>`
     :`<span>${r[1]}</span><button type="button" class="gcln" data-act="gcRow" data-id="${esc(c.id)}" data-x="${r[0]}">${esc(gcLine(c,r[0]))}</button>`).join('')}</div>
   <p class="meta" style="margin:6px 0 0">Tap a line to fix it.</p>
   ${semak?'':`<p class="eyebrow" style="margin:14px 0 6px">Use for video type</p><div class="gse-chips">${GC_T.map(t=>`<button type="button" class="chip${D[t[0]]===c.id?' on':''}" data-act="gcDefSet" data-id="${esc(c.id)}" data-x="${t[0]}">${t[1]}</button>`).join('')}</div>`}
   <div class="btns" style="justify-content:space-between;margin-top:16px"><button type="button" class="btn bad" data-act="gcDel" data-id="${esc(c.id)}">${semak?'Discard':'Delete card'}</button>${semak?`<button type="button" class="btn solid tab" data-act="gcOk" data-id="${esc(c.id)}">Approve · save card</button>`:'<button type="button" class="btn solid tab" data-act="closeModal">Done</button>'}</div></div>`}
const gcDraw=(id,ed)=>{const c=get('gcard',id);if(!c)return closeModal();const m=$('#modal'),y=m?m.scrollTop:0;modal(gcCardHtml(c,ed));if(m)m.scrollTop=y;const t=$('#gcEd');if(t)t.focus()};
A.gcOpen=el=>gcDraw(el.dataset.id);
A.gcRow=el=>gcDraw(el.dataset.id,el.dataset.x||'');
A.gcRowOk=el=>{const c=get('gcard',el.dataset.id),t=$('#gcEd');if(!c||!t)return;save('gcard',Object.assign({},c,{[el.dataset.x]:t.value.trim().slice(0,200)}));gcDraw(c.id)};
A.gcSetS=el=>{const c=get('gcard',el.dataset.id);if(!c)return;save('gcard',Object.assign({},c,{s:el.dataset.x}));gcDraw(c.id)};
const gcDefSave=m=>{if(typeof gsSetOk==='function'&&!gsSetOk())return false;plSetSettings({gcDef:m});return true};
A.gcDefSet=el=>{const m=Object.assign({},gcDef()),k=el.dataset.x,id=el.dataset.id;if(m[k]===id)delete m[k];else m[k]=id;if(gcDefSave(m)){gcDraw(id);render(true)}};
A.gcDefPick=el=>{const k=el.dataset.x,on=gcOn(),cur=gcDef()[k],t=GC_T.find(x=>x[0]===k);
  modal(`<h2>Default for ${esc(t?t[1]:k)}</h2><p class="meta" style="margin:0 0 10px">The Director follows this card for new ${esc(t?t[1]:'')} videos.</p>${on.length?on.map(c=>`<button type="button" class="card glass gcrow${cur===c.id?' on':''}" data-act="gcDefTo" data-x="${k}" data-id="${esc(c.id)}"><div><b>${esc(c.name||'Card')}</b><span class="meta">${esc(c.o||'')}</span></div>${cur===c.id?'✓':''}</button>`).join(''):'<p class="meta">No style cards yet.</p>'}
   <div class="btns" style="justify-content:space-between;margin-top:12px">${cur?`<button type="button" class="btn" data-act="gcDefTo" data-x="${k}" data-id="">No default</button>`:'<span></span>'}<button type="button" class="btn solid tab" data-act="closeModal">Done</button></div>`)};
A.gcDefTo=el=>{const m=Object.assign({},gcDef());if(el.dataset.id)m[el.dataset.x]=el.dataset.id;else delete m[el.dataset.x];if(gcDefSave(m)){closeModal();render(true);toast('Default saved')}};
A.gcOk=el=>{const c=get('gcard',el.dataset.id);if(!c)return;if(gcOn().length>=GC_MAX)return toast('6 cards is the limit. Delete one first');save('gcard',Object.assign({},c,{status:'aktif',err:''}));gcDraw(c.id);render(true);toast('Card saved')};
A.gcDel=el=>{const c=get('gcard',el.dataset.id);if(!c)return;confirmBox(c.status==='aktif'?'Delete this style card?':'Discard this suggestion?',()=>{const m=Object.assign({},gcDef());let ch=false;Object.keys(m).forEach(k=>{if(m[k]===c.id){delete m[k];ch=true}});if(ch)gcDefSave(m);del('gcard',c.id);closeModal();render(true);toast('Deleted')})};
/* Ajar gaya: pilih SATU video final (fail Drive terbaru dari sheetView), Mac mini buka sesi Claude Medium sekali */
function gcVids(){try{const sv=sheetView();return [...((sv&&sv.gf)||new Map()).values()].flat().filter(f=>f&&f.name&&/\.mp4$/i.test(f.name)).sort((a,b)=>(+b.mtime||0)-(+a.mtime||0)).slice(0,15)}catch(e){return []}}
A.gcTeach=()=>{if(gcOn().length>=GC_MAX)return toast('6 cards is the limit. Delete one first');const L=gcVids();
  modal(`<h2>Teach a style</h2><p class="meta" style="margin:0 0 10px">Pick ONE final video you like. Claude watches it once and suggests a 5-line card. You approve or fix it.</p>${typeof pvLv==='function'?pvLv('Medium','once'):''}
   <div class="gcvids">${L.length?L.map(f=>`<button type="button" class="card glass gcrow" data-act="gcTeachGo" data-f="${esc(f.name)}">${f.drive?bk4Img(f.drive):''}<div><b>${esc(f.name.replace(/\.mp4$/i,''))}</b><span class="meta">${fmtD(f.mtime)}</span></div></button>`).join(''):'<p class="meta">No final videos found.</p>'}</div>
   <div class="btns" style="justify-content:flex-end;margin-top:10px"><button type="button" class="btn" data-act="closeModal">Cancel</button></div>`)};
A.gcTeachGo=async el=>{const file=el.dataset.f,title=file.replace(/\.mp4$/i,'').replace(/_\d+$/,'');closeModal();let c=null;
  try{c=save('gcard',{name:title,src:'Diajar dari: '+title,file,status:'queued',pct:0,o:'',r:'',t:'',s:'*',e:''},true);await gcSaved(c.id);await studioCall('job_add',{type:'gc_teach',input:{id:c.id,file,title}});render(true);toast('Sent to Mac mini. The card appears here to check')}
  catch(e){if(c)save('gcard',Object.assign({},c,{status:'error',err:'Did not reach the Mac mini'}));toast('Could not send to Mac mini')}};
const rjTagReq=items=>studioCall('job_add',{type:'ref_tag',input:{items,kits:crKits().map(k=>k.id),
  groups:[...new Set(S.inspo.map(i=>i.group).filter(Boolean))].slice(0,30)}});
A.rjImg=()=>{if(!ASSETS){toast('Upload tak tersedia di sini');return}pickFile('image/*',async files=>{const items=[];toast('Sedang upload '+files.length+' gambar');
  for(const f of files.slice(0,24)){if(f.size>20*1048576)continue;try{const sm=await crShrink(f);const r=await ASSETS.upload(sm);const d=save('inspo',{asset:r.id,title:'',note:'',tag:'',url:''},true);items.push({id:d.id,asset:r.id})}catch(e){}}
  render(true);if(!items.length)return;
  try{for(let i=0;i<items.length;i+=12)await rjTagReq(items.slice(i,i+12));toast(items.length+' gambar masuk. Mac mini sedang susun')}catch(e){toast(items.length+' gambar masuk. Label nanti bila Mac mini online')}},true)};
A.rjTag=async()=>{const items=S.inspo.filter(i=>i.asset&&!i.tagged).slice(0,12).map(i=>({id:i.id,asset:i.asset}));if(!items.length)return;
  try{await rjTagReq(items);toast('Mac mini sedang susun '+items.length+' gambar')}catch(e){toast('Tak dapat hantar ke Mac mini')}};

/* Sticker PNG untuk templat Comel: dipapar bawah Gaya › Rujukan (14 Dis 2026; dulu skrin Design) */
function rjStickerCard(){return `<div class="card glass" style="margin-top:14px"><b style="font-weight:500">Sticker PNG kau</b>
     <p class="meta" style="margin:4px 0 10px">${(S.sync.stickers||{}).n?S.sync.stickers.n+' sticker dalam Mac mini. ':''}PNG berlatar lutsinar (reben, bunga, beruang) untuk templat Comel.</p>
     <button class="btn sm" data-act="rjStk"${ui.rjStk?' disabled':''}>${ui.rjStk?'<i class="spin"></i>'+esc(ui.rjStk):IC.up+'Upload PNG'}</button> ${tok(0)}</div>`}
A.rjStk=()=>{if(!ASSETS)return;pickFile('image/png',async fs=>{const ids=[];try{for(let i=0;i<fs.length&&i<30;i++){ui.rjStk='Upload '+(i+1)+'/'+fs.length;render(true);ids.push((await ASSETS.upload(fs[i])).id)}
  ui.rjStk='Hantar';render(true);await studioCall('job_add',{type:'stk_save',input:{files:ids}});toast(ids.length+' sticker dihantar ke Mac mini')}catch(e){toast('Tak dapat upload sticker')}finally{ui.rjStk='';render(true)}},true)};
A.rjFonts=()=>confirmBox('Buka sesi Claude Code di Mac mini untuk pasang font kit dalam enjin render video?',async()=>{closeModal();try{await studioCall('job_add',{type:'kit_fonts',input:{}});toast('Mac mini akan buka sesi Claude. Ikut dalam app Claude (Remote Control)')}catch(e){toast('Tak dapat hantar ke Mac mini')}},'Ya, buka sesi');

A.gcRetry=async el=>{const c=get('gcard',el.dataset.id);if(!c||!c.file)return;try{save('gcard',Object.assign({},c,{status:'queued',pct:0,err:''}));await gcSaved(c.id);await studioCall('job_add',{type:'gc_teach',input:{id:c.id,file:c.file,title:c.name||''}});render(true);toast('Sent to Mac mini again')}catch(e){toast('Could not send to Mac mini')}};
async function gcSaved(id){if(typeof DB==='undefined'||!DB)return;const dc=DB.collection('gcard').doc(id);if(!dc.pending)return;   /* sama osSaved: tunggu doc sampai Sheet dulu */
  for(let i=0;i<60&&dc.pending();i++)await new Promise(r=>setTimeout(r,500));if(dc.pending())throw new Error('not saved')}
