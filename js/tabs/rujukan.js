/* ---------- RUJUKAN (28 Nov 2026, Mira): Copy Style + Inspiration board digabung, satu pintu masuk ----------
   Dump: gambar (board, untuk templat Design), video / link (Resipi Style untuk Editor, aliran gaya.js sedia ada).
   Templat: templat Design yang dah ada + upload sticker PNG. "Minta jadi templat" (job tpl_req, kitreq) DIBUANG 3 Dis 2026 (Mira):
   gaya baru dari screenshot = segmen Set (Jadikan Set); templat gambar baru = Kit Design dalam Photo Editor.
   Resipi reel: paparan Copy Style sedia ada (gyView). */
const rjSeg=()=>{const s=ui.inSeg||'set';return s==='board'?'dump':s};   /* 30 Nov: tab Gaya, segmen pertama Set (gsets.js) */
function rjSegs(){const s=rjSeg();const b=(k,l)=>`<button type="button" class="${s===k?'on':''}" data-act="inSeg" data-x="${k}">${l}</button>`;
  return `<div class="seg crseg" style="margin:0 0 14px">${b('font','Font')}${b('set','Set')}${b('dump','Rujukan')}${b('templat','Templat')}${b('rasa','Rasa Mira')}${b('resipi','Resipi reel')}</div>`}
V.inspiration=()=>{const s=rjSeg();
  if(s==='resipi')return `<div class="head"><div><p class="eyebrow">Semua yang kau suka</p><h1>Gaya</h1></div></div>`+rjSegs()+gyView().replace('<h1>Copy Style</h1>','<h1>Resipi reel</h1>');
  return head('Semua yang kau suka')+rjSegs()+(s==='font'&&typeof rakView==='function'?rakView():s==='set'||s==='font'?gsView():s==='templat'?rjTemplat():s==='rasa'?rjRasa():rjDump())};

function rjDump(){const imgs=S.inspo.slice().sort((a,b)=>(b.created||0)-(a.created||0));
  const reels=S.gaya.slice().sort((a,b)=>(b.created||0)-(a.created||0)).slice(0,3);
  return `<div class="card glass rjdump"><b>Dump di sini</b><p class="meta">Tak perlu label. Gambar jadi rujukan rasa kau, video jadi Resipi reel.</p>
    <div class="rjbtns"><button class="btn solid tab" data-act="rjImg">${IC.up}Gambar</button><button class="btn" data-act="rjVid">${IC.up}Video</button><button class="btn" data-act="rjLink">${IC.ext}Paste link</button></div></div>
   <div class="rowh" style="margin:16px 0 8px;align-items:baseline"><p class="eyebrow" style="margin:0">Gambar rujukan · ${imgs.length}</p></div>
   ${imgs.length?`<div class="rjgrid">${imgs.map(i=>`<button type="button" class="rjcell" data-act="inOpen" data-id="${esc(i.id)}" aria-label="${esc(i.title||'Rujukan')}">${i.asset?`<img src="${blobUrl(esc(i.asset))}" alt="" loading="lazy">`:'<span>Nota</span>'}${i.group?`<em>${esc(i.group)}</em>`:i.asset&&!i.tagged?`<em style="background:#F6E7C4">Sedang dibaca</em>`:''}</button>`).join('')}</div>${imgs.some(i=>i.asset&&!i.tagged)?`<div class="btns" style="margin-top:8px"><button class="btn sm" data-act="rjTag">Susun yang belum dilabel</button>${tok(TOK.reftag,'setiap gambar, Claude baca')}</div>`:''}`:`<div class="empty">Belum ada gambar. Dump screenshot design yang kau suka.</div>`}
   <div class="rowh" style="margin:18px 0 8px;align-items:baseline"><p class="eyebrow" style="margin:0">Reel terbaru · ${S.gaya.length}</p><button class="btn sm" data-act="inSeg" data-x="resipi">Lihat semua</button></div>
   ${reels.length?reels.map(g=>`<div class="card glass" style="padding:10px 14px;margin-bottom:8px"><b style="font-weight:500">${esc(g.name||g.title||csMeta(g)||'Reel')}</b><span class="meta" style="display:block">${esc(g.status==='scan'?'Sedang dibaca Mac mini':g.status==='error'?'Gagal':'Resipi siap')}</span></div>`).join(''):`<p class="meta">Belum ada reel.</p>`}`}
const rjTagReq=items=>studioCall('job_add',{type:'ref_tag',input:{items,kits:crKits().map(k=>k.id),
  groups:[...new Set(S.inspo.map(i=>i.group).filter(Boolean))].slice(0,30)}});
A.rjImg=()=>{if(!ASSETS){toast('Upload tak tersedia di sini');return}pickFile('image/*',async files=>{const items=[];toast('Sedang upload '+files.length+' gambar');
  for(const f of files.slice(0,24)){if(f.size>20*1048576)continue;try{const sm=await crShrink(f);const r=await ASSETS.upload(sm);const d=save('inspo',{asset:r.id,title:'',note:'',tag:'',url:''},true);items.push({id:d.id,asset:r.id})}catch(e){}}
  render(true);if(!items.length)return;
  try{for(let i=0;i<items.length;i+=12)await rjTagReq(items.slice(i,i+12));toast(items.length+' gambar masuk. Mac mini sedang susun')}catch(e){toast(items.length+' gambar masuk. Label nanti bila Mac mini online')}},true)};
A.rjTag=async()=>{const items=S.inspo.filter(i=>i.asset&&!i.tagged).slice(0,12).map(i=>({id:i.id,asset:i.asset}));if(!items.length)return;
  try{await rjTagReq(items);toast('Mac mini sedang susun '+items.length+' gambar')}catch(e){toast('Tak dapat hantar ke Mac mini')}};
A.rjVid=()=>{ui.inSeg='resipi';render(true);setTimeout(()=>A.gyUpload({dataset:{}}),50)};
A.rjLink=()=>{ui.inSeg='resipi';render(true);setTimeout(()=>A.gyPaste(),50)};

function rjTemplat(){
  return `<p class="meta" style="margin:0 0 12px">Nak gaya teks baru dari screenshot: segmen <b>Set</b> › Jadikan Set.</p><p class="eyebrow">Templat yang dah ada</p><div class="crkits" style="margin-bottom:16px">${crKits().map(k=>`<a class="crkit" href="#design">${crMini(k.id)}<span>${esc(k.name)}</span></a>`).join('')}</div>
   <div class="card glass" style="margin-top:12px"><b style="font-weight:500">Sticker PNG kau</b>
     <p class="meta" style="margin:4px 0 10px">${(S.sync.stickers||{}).n?S.sync.stickers.n+' sticker dalam Mac mini. ':''}Upload sticker PNG berlatar lutsinar (reben, bunga, beruang). Templat Comel guna sticker kau dulu, kemudian baru yang dilukis.</p>
     <button class="btn sm" data-act="rjStk"${ui.rjStk?' disabled':''}>${ui.rjStk?'<i class="spin"></i>'+esc(ui.rjStk):IC.up+'Upload PNG'}</button> ${tok(0)}</div>
`}
A.rjStk=()=>{if(!ASSETS)return;pickFile('image/png',async fs=>{const ids=[];try{for(let i=0;i<fs.length&&i<30;i++){ui.rjStk='Upload '+(i+1)+'/'+fs.length;render(true);ids.push((await ASSETS.upload(fs[i])).id)}
  ui.rjStk='Hantar';render(true);await studioCall('job_add',{type:'stk_save',input:{files:ids}});toast(ids.length+' sticker dihantar ke Mac mini')}catch(e){toast('Tak dapat upload sticker')}finally{ui.rjStk='';render(true)}},true)};
A.rjFonts=()=>confirmBox('Buka sesi Claude Code di Mac mini untuk pasang font kit dalam enjin render video?',async()=>{closeModal();try{await studioCall('job_add',{type:'kit_fonts',input:{}});toast('Mac mini akan buka sesi Claude. Ikut dalam app Claude (Remote Control)')}catch(e){toast('Tak dapat hantar ke Mac mini')}},'Ya, buka sesi');
function rjRasa(){const r=S.sync.rasa||{};const n=S.inspo.filter(i=>i.tagged).length;
  if(!r.summary)return `<div class="empty">Belum ada. Dump beberapa gambar rujukan, Mac mini baca dan tulis rasa kau di sini.</div>`;
  return `<div class="card glass"><p style="margin:0;font-size:15px">${esc(r.summary)}</p><p class="meta" style="margin:6px 0 0">Dari ${n} rujukan · kemas kini ${fmtD(r.at)}</p></div>
   ${(r.elements||[]).length?`<div class="card glass" style="margin-top:10px"><p class="eyebrow">Yang selalu ada</p><ol style="margin:0;padding-left:20px">${r.elements.map(x=>`<li style="margin-bottom:4px">${esc(x)}</li>`).join('')}</ol></div>`:''}
   ${(r.palette||[]).length?`<div class="card glass" style="margin-top:10px"><p class="eyebrow">Palet</p><div style="display:flex;gap:8px;flex-wrap:wrap">${r.palette.filter(c=>/^#[0-9a-f]{3,8}$/i.test(c)).map(c=>`<span title="${esc(c)}" style="width:40px;height:40px;border-radius:10px;background:${esc(c)};border:1px solid rgba(0,0,0,.1)"></span>`).join('')}</div></div>`:''}
   ${(r.fonts||[]).length?`<div class="card glass" style="margin-top:10px"><p class="eyebrow">Font</p><p style="margin:0">${r.fonts.map(esc).join(' · ')}</p></div>`:''}`}
