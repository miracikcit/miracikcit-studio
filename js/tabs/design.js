/* ---------- DESIGN (enjin cover reel + templat kit; skrin Design lama DIBUANG 14 Dis 2026, Mira) ----------
   Yang tinggal: crSend (job `design`, dipakai Change cover dalam editor.js), crKits / crMini (templat), crShrink (kecilkan gambar; kit.js, rujukan.js),
   dan "Dari Design" dalam Photo Editor (peDesign: design lama yang dah siap).
   Doc `design/<id>`: {title, photos:[{id,name,star}], opts, seed, status queued|run|done|error, pct, out:{slides|photos, thumb}} */
const CR_KITS0=[{id:'doodle',name:'Tajuk doodle'},{id:'comel',name:'Sticker comel'},{id:'majalah',name:'Majalah seamless'}];
const CR_DEF={format:'carousel',kit:'doodle',title:'',subtitle:'',texts:'',slides:5,aspect:'4:5',vibe:'rawak',cutout:'rawak',decor:1,enhance:'natural',strength:100,order:false};
const crImg=id=>studioFileUrl(id);
const crSorted=()=>S.design.filter(c=>!c.gone).sort((a,b)=>(b.created||0)-(a.created||0));
const crKits=()=>{const k=S.sync&&S.sync.kits&&S.sync.kits.kits;return Array.isArray(k)&&k.length?k:CR_KITS0};
const crFavs=()=>((S.sync&&S.sync.kitfav&&S.sync.kitfav.ids)||[]).filter(id=>crKits().some(k=>k.id===id));

/* lakaran kecil setiap templat (CSS, tiada gambar sebenar) */
function crMini(id){const ph=(st)=>`<i class="crmph" style="${st}"></i>`;
  if(id==='doodle')return `<span class="crmini" style="background:#2E332F">${ph('inset:0;opacity:.55')}<b style="font-family:Caveat,cursive;color:#fff;top:8%">TAJUK</b><i class="crmp" style="left:34%;top:38%;width:32%;height:52%;outline:3px solid #fff"></i><em style="right:14%;top:36%">✦</em></span>`;
  if(id==='comel')return `<span class="crmini" style="background:#CBBBA9"><b style="color:#F2A0B6;-webkit-text-stroke:1px #fff;top:8%">Tajuk</b><i class="crmp" style="left:34%;top:34%;width:32%;height:56%;outline:3px solid #fff;box-shadow:0 0 0 7px #CBBBA9,0 0 0 9px rgba(255,255,255,.9)"></i><em style="left:12%;top:40%;color:#F2B6C3">♥</em><em style="right:12%;top:62%;color:#fff">✿</em></span>`;
  if(id==='majalah')return `<span class="crmini" style="background:linear-gradient(90deg,#E9E2D6 50%,#2B2725 50%)"><b style="font-family:'Fraunces',serif;color:#1F1C1A;left:8%;top:10%;text-align:left">Minggu<br><i>ni</i></b><i class="crmph" style="left:10%;top:48%;width:34%;height:40%;border:3px solid #fff"></i><i class="crmph" style="left:58%;top:22%;width:32%;height:44%;border:3px solid #fff"></i></span>`;
  if(id==='kolaj')return `<span class="crmini" style="background:#F4EFE8"><i class="crmph" style="left:12%;top:14%;width:40%;height:46%;border:4px solid #fff;transform:rotate(-5deg)"></i><i class="crmph" style="left:44%;top:40%;width:42%;height:46%;border:4px solid #fff;transform:rotate(4deg)"></i></span>`;
  if(id==='rawak')return `<span class="crmini" style="background:#FBF1F3;border:2px dashed var(--c)"><b style="color:var(--c);top:38%">?</b></span>`;
  return `<span class="crmini" style="background:#EEE7DF"><b style="color:#5F544D;top:40%;font-size:11px">${esc(id)}</b></span>`}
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
/* Posting Gambar > 1 Gambar > Dari Design */
A.peDesign=()=>{const L=crSorted().filter(c=>c.status==='done'&&c.out&&(c.out.slides||c.out.photos||[]).length);
  modal(`<h2>Gambar dari Design</h2>${L.length?`<div class="cargrid">${L.map(c=>`<button type="button" class="carth" data-act="peDesignGo" data-id="${esc(c.id)}" aria-label="${esc(c.title||'Design')}"><img src="${esc(crImg(c.out.thumb||(c.out.slides||c.out.photos)[0]))}" alt="" loading="lazy"></button>`).join('')}</div><p class="meta" style="margin:8px 0 0">Ketik satu design. Semua slide masuk sekali.</p>`:`<p class="meta">No finished design yet.</p>`}
    <div class="btns" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-act="closeModal">Tutup</button></div>`,TAB.threads.c)};
A.peDesignGo=el=>crSendPost(get('design',el.dataset.id),el);
