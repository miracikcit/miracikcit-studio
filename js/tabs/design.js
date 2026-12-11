/* ---------- DESIGN (dulu Carousel; 28 Nov 2026, Mira) ----------
   Edit gambar sahaja (0 token). Upload gambar > pilih format (Carousel / Single / Cover reel / Warna) > pilih templat
   (Kit Gaya: doodle, comel, majalah, atau Kolaj rawak) > tulisan pilihan > Generate. Mac mini buat (job `design`).
   Kunci slide + Shuffle, versi lama, Hantar ke Posting Gambar. Templat baru datang dari Rujukan ("Minta jadi templat").
   Doc `design/<id>`: {title, photos:[{id,name,star}], opts, seed, lock:[], status queued|run|done|error, pct, msg, err,
   out:{slides|photos, preview, thumb, folder, recipe, warnings}, old:[versi sebelum ni]} */
const CR_VIBES=[['rawak','Rawak'],['scrapbook','Scrapbook'],['minimal','Minimal'],['film','Film'],['majalah','Majalah']];
const CR_CUTS=[['rawak','Rawak'],['longgar','Longgar'],['ketat','Ketat'],['campur','Campur']];
const CR_COLS=[['natural','Natural'],['vivid','Vivid'],['warm','Warm'],['misty','Misty'],['film','Film'],['pastel','Pastel'],['off','Asal']];
const CR_FMT=[['carousel','Carousel'],['single','Single'],['cover','Cover reel'],['enhance','Warna']];
const CR_KITS0=[{id:'doodle',name:'Tajuk doodle'},{id:'comel',name:'Sticker comel'},{id:'majalah',name:'Majalah seamless'}];
const CR_DEF={format:'carousel',kit:'doodle',title:'',subtitle:'',texts:'',slides:5,aspect:'4:5',vibe:'rawak',cutout:'rawak',decor:1,enhance:'natural',strength:100,order:false};
const crUi=()=>ui.cr||(ui.cr={open:'',form:null,busy:''});
const crImg=id=>studioFileUrl(id);
const crSorted=()=>S.design.filter(c=>!c.gone).sort((a,b)=>(b.created||0)-(a.created||0));
const crAutoSlides=n=>Math.max(3,Math.min(10,Math.round(n/1.5)||3));
const crKits=()=>{const k=S.sync&&S.sync.kits&&S.sync.kits.kits;return Array.isArray(k)&&k.length?k:CR_KITS0};
const crFavs=()=>((S.sync&&S.sync.kitfav&&S.sync.kitfav.ids)||[]).filter(id=>crKits().some(k=>k.id===id));
A.crFav=el=>{const id=el.dataset.id;const f=crFavs();const k=f.indexOf(id);if(k>=0)f.splice(k,1);else f.push(id);
  S.sync.kitfav={ids:f,at:Date.now()};saveDoc('sync/kitfav',S.sync.kitfav);render(true)};
const crKitName=id=>id==='set'?'Set Gaya':id==='kolaj'?'Kolaj rawak':id==='rawak'?'Rawak':((crKits().find(k=>k.id===id)||{}).name||id||'Kolaj rawak');
const crFmtName=o=>o&&o.mode==='enhance'||o&&o.format==='enhance'?'Warna':o&&o.format==='cover'?'Cover reel':o&&o.format==='single'?'Single':((o&&o.slides)||5)+' slide';

V.design=()=>{const u=crUi();
  if(u.form)return crFormView();
  const c=u.open&&get('design',u.open);if(c)return crDetail(c);
  const L=crSorted();
  return head('Kit Design · 0 token',`<button class="btn sm" data-act="go" data-id="threads">← Posting Gambar</button><button class="btn solid tab" data-act="crNew">${IC.plus}Buat baru</button>`)+
   `<div class="card glass crsteps" style="margin-bottom:14px"><div><b>1</b>Pilih gambar</div><div><b>2</b>Pilih templat</div><div><b>3</b>Generate</div></div>`+
   (L.length?`<div class="crlist">${L.map(crCard).join('')}</div>`:`<div class="empty">Belum ada design. Tekan Buat baru, pilih gambar kau.</div>`)+(typeof rjStickerCard==='function'?rjStickerCard():'')};

function crCard(c){const o=c.out||{};const th=o.thumb||(o.photos||[])[0]||'';const op=c.opts||{};
  const st=c.status==='done'?'':c.status==='error'?`<span class="pill" style="--pc:var(--bad)">Gagal</span>`:`<span class="pill" style="--pc:var(--warn)">${c.status==='run'?(c.pct||0)+'%':'Giliran'}</span>`;
  return `<button class="crcard glass" data-act="crOpen" data-id="${esc(c.id)}">${th?`<img src="${esc(crImg(th))}" alt="" loading="lazy">`:`<span class="crph">${IC.design}</span>`}
   <span class="crct"><b>${esc(c.title||'Tanpa tajuk')}</b><span class="meta">${esc(crFmtName(op))}${op.format==='enhance'||op.mode==='enhance'?'':' · '+esc(crKitName(op.kit||'kolaj'))} · ${esc(fmtShort(c.created))}</span>${st}</span></button>`}
const fmtShort=t=>{const d=new Date(t||Date.now());return d.getDate()+' '+BULAN[d.getMonth()].slice(0,3)};

/* ---------- borang ---------- */
A.crNew=()=>{const u=crUi();u.form={files:[],title:'',opts:Object.assign({},CR_DEF),id:''};u.open='';render(true)};
A.crCancel=()=>{const u=crUi();(u.form&&u.form.files||[]).forEach(f=>f.url&&f.file&&URL.revokeObjectURL(f.url));u.form=null;render(true)};
A.crPick=()=>{const f=crUi().form;pickFile('image/*',fs=>{fs.filter(x=>/^image\//.test(x.type)||/\.(jpe?g|png|heic|webp)$/i.test(x.name)).slice(0,30-f.files.length)
  .forEach(x=>f.files.push({file:x,url:URL.createObjectURL(x),name:x.name,star:false}));if(!f.touched)f.opts.slides=crAutoSlides(f.files.length);render(true)},true)};
A.crStar=el=>{const f=crUi().form,i=+el.dataset.i;f.files.forEach((x,k)=>x.star=k===i?!x.star:false);render(true)};
A.crRm=el=>{const f=crUi().form,i=+el.dataset.i;const x=f.files.splice(i,1)[0];if(x&&x.url&&x.file)URL.revokeObjectURL(x.url);render(true)};
A.crMv=el=>{const f=crUi().form,i=+el.dataset.i,j=i+(+el.dataset.d);if(j<0||j>=f.files.length)return;[f.files[i],f.files[j]]=[f.files[j],f.files[i]];render(true)};
A.crOpt=el=>{const f=crUi().form;crKeep();let v=el.dataset.v;if(/^\d+$/.test(v))v=+v;if(v==='true'||v==='false')v=v==='true';f.opts[el.dataset.k]=v;
  if(el.dataset.k==='slides')f.touched=true;if(el.dataset.k==='format'&&v!=='carousel'&&f.opts.kit==='kolaj')f.opts.kit='doodle';render(true)};
/* simpan teks yang sedang ditaip sebelum render semula */
function crKeep(){const f=crUi().form;if(!f)return;const g=id=>{const e=$('#'+id);return e?e.value:null};
  [['crTitle','title',1],['crT1','title'],['crT2','subtitle'],['crT3','texts']].forEach(([id,k,top])=>{const v=g(id);if(v!=null){if(top)f.title=v;else f.opts[k]=v}})}
function crSeg(k,list,val){return `<div class="seg crseg">${list.map(([v,l])=>`<button class="${String(val)===String(v)?'on':''}" data-act="crOpt" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div>`}
function crChips(k,list,val){return `<div class="chips">${list.map(([v,l])=>`<button class="chip ${val===v?'on':''}" data-act="crOpt" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div>`}
/* lakaran kecil setiap templat (CSS, tiada gambar sebenar) */
function crMini(id){const ph=(st)=>`<i class="crmph" style="${st}"></i>`;
  if(id==='doodle')return `<span class="crmini" style="background:#2E332F">${ph('inset:0;opacity:.55')}<b style="font-family:Caveat,cursive;color:#fff;top:8%">TAJUK</b><i class="crmp" style="left:34%;top:38%;width:32%;height:52%;outline:3px solid #fff"></i><em style="right:14%;top:36%">✦</em></span>`;
  if(id==='comel')return `<span class="crmini" style="background:#CBBBA9"><b style="color:#F2A0B6;-webkit-text-stroke:1px #fff;top:8%">Tajuk</b><i class="crmp" style="left:34%;top:34%;width:32%;height:56%;outline:3px solid #fff;box-shadow:0 0 0 7px #CBBBA9,0 0 0 9px rgba(255,255,255,.9)"></i><em style="left:12%;top:40%;color:#F2B6C3">♥</em><em style="right:12%;top:62%;color:#fff">✿</em></span>`;
  if(id==='majalah')return `<span class="crmini" style="background:linear-gradient(90deg,#E9E2D6 50%,#2B2725 50%)"><b style="font-family:'Fraunces',serif;color:#1F1C1A;left:8%;top:10%;text-align:left">Minggu<br><i>ni</i></b><i class="crmph" style="left:10%;top:48%;width:34%;height:40%;border:3px solid #fff"></i><i class="crmph" style="left:58%;top:22%;width:32%;height:44%;border:3px solid #fff"></i></span>`;
  if(id==='kolaj')return `<span class="crmini" style="background:#F4EFE8"><i class="crmph" style="left:12%;top:14%;width:40%;height:46%;border:4px solid #fff;transform:rotate(-5deg)"></i><i class="crmph" style="left:44%;top:40%;width:42%;height:46%;border:4px solid #fff;transform:rotate(4deg)"></i></span>`;
  if(id==='rawak')return `<span class="crmini" style="background:#FBF1F3;border:2px dashed var(--c)"><b style="color:var(--c);top:38%">?</b></span>`;
  return `<span class="crmini" style="background:#EEE7DF"><b style="color:#5F544D;top:40%;font-size:11px">${esc(id)}</b></span>`}
function crFormView(){const u=crUi(),f=u.form,o=f.opts,enh=o.format==='enhance',car=o.format==='carousel';
  const thumbs=f.files.map((x,i)=>`<div class="crth${x.star?' star':''}"><img src="${esc(x.url||crImg(x.id))}" alt="">
     <button class="crstar" data-act="crStar" data-i="${i}" aria-label="Slide pertama">${x.star?'★':'☆'}</button>
     <button class="crx" data-act="crRm" data-i="${i}" aria-label="Buang">${IC.x}</button>
     ${o.order?`<span class="crmv"><button data-act="crMv" data-i="${i}" data-d="-1" aria-label="Ke kiri">‹</button><button data-act="crMv" data-i="${i}" data-d="1" aria-label="Ke kanan">›</button></span>`:''}</div>`).join('');
  const kits=crKits().map(k=>[k.id,k.name]).concat(car?[['kolaj','Kolaj rawak']]:[]).concat([['rawak','Rawak']]);
  const slides=[3,4,5,6,7,8,9,10];
  return head(f.id?'Tukar setting':'Design baru',`<button class="btn" data-act="crCancel">${IC.back}Batal</button>`)+
   `<div class="card glass">
    ${f.id?`<p class="meta" style="margin:0 0 10px">Gambar sama, setting baru. Tekan Generate untuk versi baru.</p>`:
    `<button class="jdrop" type="button" data-act="crPick"${u.busy?' disabled':''}>${IC.up}<span><b>${f.files.length?f.files.length+' gambar dipilih':'1 · Pilih gambar'}</b><span class="meta" style="display:block">Sampai 30 gambar. Gambar asal dari phone supaya tajam.</span></span></button>`}
    ${f.files.length?`<p class="meta" style="margin:0 0 6px">Tekan ☆ untuk gambar utama (slide pertama / cover). Kosong: Mac mini pilih sendiri.</p><div class="crthumbs">${thumbs}</div>`:''}
    <div class="f" style="margin-top:14px"><span>Format</span>${crSeg('format',CR_FMT,o.format)}</div>
    ${enh?`<p class="meta" style="margin:-4px 0 12px">Warna sahaja: semua gambar keluar saiz penuh dengan warna baru, tiada templat.</p>`:`
    <div class="f"><span>2 · Templat</span><div class="crkits">${kits.map(([id,n])=>{const real=crKits().some(k=>k.id===id),fav=crFavs().includes(id);return `<div class="crkitw"><button class="crkit${o.kit===id?' on':''}" data-act="crOpt" data-k="kit" data-v="${esc(id)}">${crMini(id)}<span>${esc(id==='rawak'&&crFavs().length?'Rawak dari ★':n)}</span></button>${real?`<button class="crfav${fav?' on':''}" data-act="crFav" data-id="${esc(id)}" aria-label="Kegemaran ${esc(n)}" aria-pressed="${fav}">${fav?'★':'☆'}</button>`:''}</div>`}).join('')}</div></div>
    ${car?`<div class="row2"><div class="f"><span>Jumlah slide</span><select class="inp" id="crSlides">${slides.map(v=>`<option ${o.slides==v?'selected':''}>${v}</option>`).join('')}</select></div>
      <div class="f"><span>Saiz</span>${crSeg('aspect',[['4:5','4:5'],['1:1','1:1']],o.aspect)}</div></div>`:o.format==='single'?`<div class="f"><span>Saiz</span>${crSeg('aspect',[['4:5','4:5'],['1:1','1:1']],o.aspect)}</div>`:
      `<p class="meta" style="margin:-4px 0 12px">Cover reel 9:16. Tajuk dan muka diletak dalam kawasan tengah 4:5 supaya cantik di grid profile.</p>`}
    ${o.kit==='kolaj'?'':`<details class="crtxt"${o.title||o.subtitle||o.texts?' open':''}><summary>Tulisan (pilihan)</summary>
      <label class="f"><span>Tajuk</span><input class="inp" id="crT1" value="${esc(o.title||'')}" placeholder="Kosong = tiada tulisan"></label>
      <label class="f"><span>Subtajuk</span><input class="inp" id="crT2" value="${esc(o.subtitle||'')}" placeholder="Contoh: sejuk gila"></label>
      ${car?`<label class="f"><span>Teks setiap slide (satu baris satu slide, mula slide 2)</span><textarea class="inp" id="crT3" rows="3" placeholder="Pagi berkabus...">${esc(o.texts||'')}</textarea></label>`:''}
      <p class="meta" style="margin:-4px 0 4px">Majalah: tulis *perkataan* untuk jadikan italik.</p></details>`}
    ${o.kit==='kolaj'?`<details class="crtxt"><summary>Lanjutan kolaj</summary>
      <div class="f"><span>Gaya</span>${crChips('vibe',CR_VIBES,o.vibe)}</div>
      <div class="f"><span>Cutout</span>${crChips('cutout',CR_CUTS,o.cutout)}</div>
      <div class="row2"><div class="f"><span>Hiasan</span>${crSeg('decor',[[0,'Off'],[1,'Sikit'],[2,'Banyak']],o.decor)}</div>
      <div class="f"><span>Susunan</span>${crSeg('order',[[false,'Rawak'],[true,'Ikut aku']],o.order)}</div></div></details>`:''}`}
    <div class="f" style="margin-top:12px"><span>Warna</span>${crChips('enhance',CR_COLS,o.enhance)}</div>
    ${o.enhance==='off'?'':`<label class="f"><span>Kekuatan warna: <b id="crStrV">${o.strength}%</b></span><input type="range" id="crStr" min="20" max="150" step="10" value="${o.strength}" style="width:100%"></label>`}
    <label class="f"><span>Nama (untuk folder Drive)</span><input class="inp" id="crTitle" value="${esc(f.title)}" placeholder="Contoh: Genting Nov 2026"></label>
    <div class="btns" style="justify-content:flex-end"><button class="btn solid tab" data-act="crGo"${u.busy||!f.files.length?' disabled':''}>${u.busy?'<i class="spin"></i>'+esc(u.busy):enh?'Tukar warna':'3 · Generate'}</button>${tok(0)}</div>
   </div>`}
AFTER.design=()=>{const s=$('#crStr');if(s)s.oninput=()=>{const f=crUi().form;if(f){f.opts.strength=+s.value;$('#crStrV').textContent=s.value+'%'}};
  const sl=$('#crSlides');if(sl)sl.onchange=()=>{const f=crUi().form;if(f){f.opts.slides=+sl.value;f.touched=true}};
  ['crTitle','crT1','crT2','crT3'].forEach(id=>{const e=$('#'+id);if(e)e.oninput=crKeep})};

/* Kecilkan gambar dalam phone (maks 2560 px) supaya upload laju; orientasi ikut gambar */
async function crShrink(file){const MAX=2560;
  try{const url=URL.createObjectURL(file);const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=url});
    const w=img.naturalWidth,h=img.naturalHeight,s=Math.min(1,MAX/Math.max(w,h));
    if(s===1&&/jpe?g/i.test(file.type)&&file.size<6e6){URL.revokeObjectURL(url);return file}
    const c=document.createElement('canvas');c.width=Math.round(w*s);c.height=Math.round(h*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);
    const b=await new Promise(r=>c.toBlob(r,'image/jpeg',0.92));
    return new File([b],file.name.replace(/\.\w+$/,'')+'.jpg',{type:'image/jpeg'})}catch(e){return file}}

/* Resipi carousel terakhir (elak susunan berulang) */
function crAvoid(cur){const seqs=[];const add=o=>{const r=o&&o.recipe;if(r&&r.slides)seqs.push(r.slides.map(s=>s.tpl))};
  if(cur){add(cur.out);(cur.old||[]).forEach(add)}
  crSorted().filter(c=>!cur||c.id!==cur.id).slice(0,8).forEach(c=>add(c.out));return seqs.slice(0,10)}
function crOptsOut(o){o=Object.assign({},CR_DEF,o);const strength=(+o.strength||100)/100;
  if(o.format==='enhance'||o.mode==='enhance')return {mode:'enhance',enhance:o.enhance,strength};
  let kit=o.kit;if(kit==='rawak'){const ks=crFavs().length?crFavs():crKits().map(k=>k.id);kit=ks[Math.floor(Math.random()*ks.length)]}
  const texts=String(o.texts||'').split('\n').map(x=>x.trim());
  return {mode:'carousel',format:o.format||'carousel',kit:kit==='kolaj'?'':kit,title:o.title||'',subtitle:o.subtitle||'',texts:[''].concat(texts),
    slides:o.format==='carousel'?+o.slides||5:1,aspect:o.format==='cover'?'9:16':o.aspect,enhance:o.enhance,strength,vibe:o.vibe,cutout:o.cutout,decor:o.decor,order:o.order}}
async function crSend(c,extra){
  if(c.cv||(c.opts||{}).kit==='set'&&!c.ed){   /* 12 Dis 2026: cover auto (editor.js) + mana-mana design kit Set Gaya: def set dihantar sekali (Mac mini tak simpan set) */
    const o=c.opts||{},gs=o.kit==='set'&&typeof gsCoverSets==='function'?gsCoverSets().find(g=>g.id===o.gsetId)||gsCoverSets().find(g=>g.n===o.gsetName):null;
    const opts=crOptsOut(Object.assign({},o,o.kit==='set'&&!gs?{kit:'majalah'}:{}));if(gs)opts.gset=gs.def;
    await studioCall('job_add',{type:'design',input:Object.assign({id:c.id,title:c.title,photos:c.photos,opts,seed:c.seed},extra||{})});return}
  if(c.ed){await studioCall('job_add',{type:'ed_cover',input:{id:c.id,ed:c.ed,title:c.title,opts:crOptsOut(c.opts),seed:c.seed}});return}
  const input=Object.assign({id:c.id,title:c.title,photos:c.photos,opts:crOptsOut(c.opts),seed:c.seed,avoid:crAvoid(c)},extra||{});
  await studioCall('job_add',{type:'design',input})}

A.crGo=async()=>{const u=crUi(),f=u.form;if(!f||!f.files.length)return;crKeep();
  if(!ASSETS){toast('Upload tak tersedia di sini');return}
  try{
    const photos=[];
    for(let i=0;i<f.files.length;i++){const x=f.files[i];
      if(x.id){photos.push({id:x.id,name:x.name,star:x.star});continue}
      u.busy='Upload '+(i+1)+'/'+f.files.length;render(true);
      const sm=await crShrink(x.file);if(sm.size>20*1048576){toast(x.name+' terlalu besar, dilangkau');continue}
      const r=await ASSETS.upload(sm);x.id=r.id;photos.push({id:r.id,name:x.name,star:x.star})}
    if(!photos.length)throw new Error('tiada gambar');
    u.busy='Hantar ke Mac mini';render(true);
    const old=f.id&&get('design',f.id);
    const c=save('design',Object.assign({},old||{},{id:f.id||undefined,title:f.title.trim()||String(f.opts.title||'').replace(/\*/g,'')||('Design '+fmtShort(Date.now())),photos,opts:Object.assign({},f.opts),
      seed:Math.floor(Math.random()*1e9),lock:[],status:'queued',pct:0,msg:'Menunggu Mac mini',err:'',asked:Date.now()}),true);
    await crSend(c);
    f.files.forEach(x=>x.url&&x.file&&URL.revokeObjectURL(x.url));u.form=null;u.busy='';u.open=c.id;render(true);toast('Dihantar. Mac mini sedang buat')}
  catch(e){u.busy='';render(true);toast('Tak berjaya: '+String((e&&(e.message||e.code))||'semak internet').slice(0,80))}};

/* ---------- butiran ---------- */
A.crOpen=el=>{const u=crUi();u.open=el.dataset.id;u.form=null;render(true);window.scrollTo(0,0)};
A.crBack=()=>{crUi().open='';render(true)};
function crDetail(c){const o=c.out||{},enh=(c.opts||{}).mode==='enhance'||(c.opts||{}).format==='enhance',lock=c.lock||[];
  const running=c.status==='queued'||c.status==='run';
  const wait=c.status==='queued'&&Date.now()-(c.asked||c.updated||0)>3*60000;
  let body='';
  if(running)body+=`<div class="card glass"><div class="stbar"><div class="stt"><span>${esc(c.msg||'Menunggu Mac mini')}</span><span>${c.pct||0}%</span></div><div class="stg"><i style="width:${Math.max(3,c.pct||0)}%"></i></div></div>
    ${wait?`<p class="meta" style="margin:8px 0 0;color:var(--warn)">Mac mini belum ambil. Pastikan Mac mini hidup dan carousel_setup.sh dah dijalankan.</p>`:'<p class="meta" style="margin:8px 0 0">Biasanya 1 hingga 3 minit. Boleh tutup app, hasil akan ada di sini.</p>'}</div>`;
  if(c.status==='error')body+=`<div class="card glass"><p class="meta" style="color:var(--bad);margin:0 0 10px">${esc(c.err||'Gagal')}</p><button class="btn solid tab" data-act="crRetry">Cuba lagi</button></div>`;
  if(enh&&o.photos&&o.photos.length)body+=`<div class="crgrid">${o.photos.map(id=>`<a href="${esc(crImg(id))}" target="_blank" rel="noopener"><img src="${esc(crImg(id))}" alt="" loading="lazy"></a>`).join('')}</div>
    <p class="meta">Tekan gambar untuk buka saiz penuh, kemudian tekan lama untuk simpan.</p>`;
  if(!enh&&o.slides&&o.slides.length){
    body+=`<div class="crswipe">${o.slides.map((id,i)=>`<div class="crslide"><img src="${esc(crImg(id))}" alt="Slide ${i+1}" loading="lazy">
       <span class="crno">${i+1}/${o.slides.length}</span>
       <button class="crlock${lock.includes(i)?' on':''}" data-act="crLock" data-i="${i}" aria-label="Kunci slide ${i+1}">${lock.includes(i)?'Dikunci':'Kunci'}</button>
       <a class="crsave" href="${esc(crImg(id))}" target="_blank" rel="noopener" aria-label="Buka slide ${i+1}">${IC.dl}</a></div>`).join('')}</div>
     <p class="meta" style="margin:6px 0 12px">Swipe untuk tengok. Kunci slide yang dah cantik, kemudian Shuffle: yang lain sahaja bertukar.</p>
     ${o.preview?`<p class="eyebrow">Sambungan (segi tiga = garis potong)</p><a href="${esc(crImg(o.preview))}" target="_blank" rel="noopener"><img class="crstrip" src="${esc(crImg(o.preview))}" alt="Preview sambungan" loading="lazy"></a>`:''}`}
  if(o.warnings&&o.warnings.length)body+=`<ul class="meta crwarn">${o.warnings.map(w=>`<li>${esc(w)}</li>`).join('')}</ul>`;
  const acts=`<div class="btns" style="margin:14px 0">${!running?`<button class="btn solid tab" data-act="crShuffle">${enh?'Enhance semula':'Shuffle'}${lock.length?' ('+lock.length+' dikunci)':''}</button><button class="btn" data-act="crEdit">Tukar setting</button>`:''}
    ${o.folder?`<a class="btn" href="https://drive.google.com/drive/folders/${esc(o.folder)}" target="_blank" rel="noopener">${IC.ext}Drive</a>`:''}<button class="btn bad" data-act="crDel">${IC.trash}Padam</button></div>
    ${!running&&((o.slides||[]).length||(o.photos||[]).length)?`<button class="btn solid crpost" data-act="crToPost">Hantar ke Posting Gambar →</button>`:''}`;
  const old=(c.old||[]).filter(x=>x&&(x.thumb||(x.photos||[])[0]));
  const oldRow=old.length?`<p class="eyebrow" style="margin-top:8px">Versi sebelum ni (tekan untuk guna semula)</p><div class="crold">${old.map((x,i)=>`<button data-act="crUseOld" data-i="${i}"><img src="${esc(crImg(x.thumb||x.photos[0]))}" alt="Versi ${i+2}" loading="lazy"></button>`).join('')}</div>`:'';
  const op=c.opts||{};const desc=enh?'Warna '+op.enhance:`${crFmtName(op)} · ${crKitName(op.kit||'kolaj')} · warna ${op.enhance}`;
  return `<div class="head"><div><p class="eyebrow">${esc(desc)}</p><h1>${esc(c.title||'Carousel')}</h1></div><div class="btns"><button class="btn" data-act="crBack">${IC.back}Senarai</button></div></div>`+body+acts+oldRow}

A.crLock=el=>{const c=get('design',crUi().open);if(!c)return;const i=+el.dataset.i;const L=(c.lock||[]).slice();const k=L.indexOf(i);if(k>=0)L.splice(k,1);else L.push(i);save('design',Object.assign({},c,{lock:L.sort((a,b)=>a-b)}))};
A.crShuffle=async()=>{const c=get('design',crUi().open);if(!c)return;
  const lock=(c.lock||[]).filter(i=>c.out&&c.out.slides&&i<c.out.slides.length);
  const n=save('design',Object.assign({},c,{seed:Math.floor(Math.random()*1e9),status:'queued',pct:0,msg:'Menunggu Mac mini',err:'',asked:Date.now()}));
  try{await crSend(n,lock.length?{lock,recipe:(c.out||{}).recipe||{}}:{});toast(lock.length?'Shuffle, '+lock.length+' slide dikunci':'Shuffle dihantar')}
  catch(e){save('design',Object.assign({},n,{status:'error',err:'Tak dapat hantar ke Mac mini. Semak internet'}));}};
A.crRetry=A.crShuffle;
A.crEdit=()=>{const c=get('design',crUi().open);if(!c)return;
  if(c.cv){A.cvChange({dataset:{id:c.id}});return}
  if(c.ed){toast('Old cover: it cannot be changed. New covers are made when a video is rendered');return}
  crUi().form={id:c.id,title:c.title||'',files:(c.photos||[]).map(p=>Object.assign({},p)),opts:Object.assign({},CR_DEF,c.opts||{}),touched:true};render(true)};
A.crUseOld=el=>{const c=get('design',crUi().open);if(!c)return;const i=+el.dataset.i;const old=(c.old||[]).slice();const pick=old.splice(i,1)[0];if(!pick)return;
  if(c.out)old.unshift(c.out);save('design',Object.assign({},c,{out:pick,old,lock:[]}));toast('Versi lama digunakan')};
A.crDel=()=>{const c=get('design',crUi().open);if(!c)return;confirmBox('Padam design ni? Gambar dan slide dalam Drive dibuang juga',()=>{
  const ids=[];(c.photos||[]).forEach(p=>ids.push(p.id));[c.out].concat(c.old||[]).forEach(o=>{if(!o)return;(o.slides||[]).concat(o.photos||[],[o.preview,o.thumb]).forEach(x=>x&&ids.push(x))});
  if(ASSETS)ids.forEach(id=>ASSETS.delete(id).catch(()=>{}));del('design',c.id);crUi().open='';closeModal();toast('Dipadam')})};

/* Gambar siap terus ke Posting Gambar (tab threads) untuk tulis ayat */
/* Hantar hasil Design ke Posting Gambar (tab threads, Photo Editor main): gambar dah siap diedit, jadi warna Asli dan terus ke langkah 3 Posting. */
async function crSendPost(c,btn){if(!c||!c.out)return;const ids=(c.out.slides||c.out.photos||[]).slice(0,10);const t=thUi();
  const room=10-t.imgs.length;if(room<=0){toast('Posting Gambar dah ada 10 gambar');return}const fs=[];
  try{for(let i=0;i<Math.min(room,ids.length);i++){if(btn)btn.innerHTML=`<i class="spin"></i>${Math.round(i/ids.length*100)}%`;
      const r=await fetch('https://lh3.googleusercontent.com/d/'+String(ids[i]).split('~')[0]+'=w2160',{referrerPolicy:'no-referrer'});if(!r.ok)throw new Error('http');
      fs.push(new File([await r.blob()],(String(c.title||'design').replace(/[^\w-]+/g,'-'))+'-'+(i+1)+'.jpg',{type:'image/jpeg'}))}}
  catch(e){if(btn)btn.textContent='Hantar ke Posting Gambar →';toast('Tak dapat ambil gambar dari Drive');return}
  const n0=t.imgs.length;thAddImgs(fs);t.imgs.slice(n0).forEach(im=>{im.pre='asli';im.e=Object.assign({},TH_PRE.asli)});t.step=3;t.from=c.title||'Design';
  if(typeof peSaveSoon==='function')peSaveSoon();closeModal();go('threads');toast(fs.length+' gambar masuk Posting Gambar')}
A.crToPost=el=>crSendPost(get('design',crUi().open),el);
/* Posting Gambar > 1 Gambar > Dari Design */
A.peDesign=()=>{const L=crSorted().filter(c=>c.status==='done'&&c.out&&(c.out.slides||c.out.photos||[]).length);
  modal(`<h2>Gambar dari Design</h2>${L.length?`<div class="cargrid">${L.map(c=>`<button type="button" class="carth" data-act="peDesignGo" data-id="${esc(c.id)}" aria-label="${esc(c.title||'Design')}"><img src="${esc(crImg(c.out.thumb||(c.out.slides||c.out.photos)[0]))}" alt="" loading="lazy"></button>`).join('')}</div><p class="meta" style="margin:8px 0 0">Ketik satu design. Semua slide masuk sekali.</p>`:`<p class="meta">Belum ada design siap. Buat dulu dalam tab <a href="#design">Design</a>.</p>`}
    <div class="btns" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-act="closeModal">Tutup</button></div>`,TAB.threads.c)};
A.peDesignGo=el=>crSendPost(get('design',el.dataset.id),el);
