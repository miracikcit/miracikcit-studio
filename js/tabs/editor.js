/* ---------- EDITOR ----------
   12 Dis 2026 (Mira: "Buang je semua, dah tak pakai"): tab Editor Studio DIBUANG (senarai projek, Tambah / Edit / Padam manual, Link app Editor,
   "Dalam app Editor", Siap render, Cara edit setiap folder). #editor = Home (shell.js route). Kotak Editor di Home buka app Editor (edGo).
   Yang tinggal dalam fail ni: kad Home Editor, edPublished, dan COVER REEL AUTO di bawah. */
/* Kad Home 'Edit sendiri' (2026-11-22): pilih folder footage, Mac mini sediakan editor tanpa Claude (job ed_new, 0 token). Design ikut kad Home rbox. */
/* 13 Dis 2026: video yang masih dibuka dalam app Editor, syarat SAMA dengan senarai app Editor (ed-list.js items): belum final, tak disorok, ralat < 2 hari. Kotak Editor Home guna ini juga (dulu guna tracker lama, keluar projek yang dah siap / dibuang). */
const edOpenL=()=>(S.edpwa||[]).filter(e=>e.final!=='siap'&&!e.hidden&&(e.status!=='error'||Date.now()-(e.updated||0)<2*864e5)).sort((a,b)=>(b.updated||0)-(a.updated||0));
const edOpenN=e=>{const w=String(e.title||e.id).replace(/^Edit\s+/i,'').trim().split(/\s+/);return (w.length>3?w.slice(0,2).concat(w[w.length-1]):w).join(' ')};
const edOpenS=e=>{const d=e.draft||{};return e.status==='proses'?[Math.round(e.pct||0)+'%','var(--warn)']:e.status==='error'?['Ralat','var(--bad)']:d.status==='proses'?['Render','var(--warn)']:d.id?['Draf','var(--ok)']:['Edit','var(--c)']};
function edSelfHome(){
  /* 26 Nov (Mira): dulu kad "Edit sendiri". Sekarang senarai SEMUA video dalam app Editor (belum final / published), pautan terus ke
     app Editor (editor/?app=1), bukan tab Editor Studio. */
  const L=edOpenL();
  const row=e=>{const d=e.draft||{};const [pill,col]=e.status==='proses'?['Disediakan '+Math.round(e.pct||0)+'%','var(--warn)']:e.status==='error'?['Ralat','var(--bad)']:d.status==='proses'?['Render draf','var(--warn)']:d.id?['Draf sedia','var(--ok)']:['Sedia edit','var(--c)'];
    const ok=e.status!=='proses'&&e.status!=='error';
    return hpRow(agoFmt(e.updated||e.created||Date.now()),e.title||e.id,e.status==='error'?String(e.msg||'').slice(0,60):e.src==='sendiri'?'Edit sendiri':'Dari Claude',hpPill(pill,col),ok?{href:EDAPP+'&v='+encodeURIComponent(e.id),'data-act':'edGo','data-u':EDAPP+'&v='+encodeURIComponent(e.id)}:null)};
  return hpCard('editor',L.length,'Editor','video sedang diedit · tekan untuk buka',L.slice(0,5).map(row).join('')+(L.length>5?`<p class="meta" style="margin:6px 0 0">+${L.length-5} lagi</p>`:'')||'<p class="meta" style="margin:4px 0 0">Tiada video dalam Editor.</p>','')
    .replace(/<\/div>$/,`<a class="ccmore hpmore" href="${EDAPP}" data-act="edGo" style="text-decoration:none">Semua video dan New Video ${IC.next}</a></div>`)}

/* 2026-11-23 (Mira): projek yang semua videonya dah published (Sheet settled) tak keluar lagi dalam tab Editor */
function edPublished(e){if((e.parts||[]).some(p=>!/siap/i.test(p.status||'')))return false;const nm=[e.name,String(e.folder||'').split('/')[1],String(e.folder||'').split('/').pop()].filter(x=>x&&nrm(x).length>=4);return nm.some(n=>isPublishedName(n))}

/* ---------- COVER REEL AUTO (12 Dis 2026, Mira lulus lakaran 8HpeSaju82G4zGFYU98G1P) ----------
   Mac mini buat cover sendiri setiap kali video di-render final (mac-mini/edcover.py dalam final_pwa.py, 0 token; POV dilangkau):
   gambar = ★ Cover frame dari app Editor (doc edcov/<vid>) atau pilihan Mac mini, tajuk = ayat hook, templat = Set Gaya video / set bintang.
   Doc design/cv-<nama fail final> {cv:1, final:<nama fail>, photos:[4 calon {id,name,star}], opts, out:{slides:[id]}}.
   Kad video dalam Post (ready.js tpVid) panggil cvBlock(f): gambar kecil + Save cover + Change. Change = pilih calon lain / templat / tajuk
   (job design biasa, 0 token). Tajuk: "kecil / BESAR / kecil" (garis condong = baris baru, untuk templat Set Gaya). */
const cvDoc=name=>name?(S.design||[]).find(d=>d.cv&&d.final===name&&!d.gone)||null:null;
const cvRaw=id=>encodeURIComponent(String(id||'').split('~')[0]);
const cvSlide=c=>((c.out||{}).slides||[])[0]||'';
function cvBlock(f){const c=f&&cvDoc(f.name);if(!c)return '';const id=esc(c.id);
  const stuck=(c.status==='queued'||c.status==='run')&&Date.now()-Math.max(+c.updated||0,+c.asked||0)>15*60000;   /* 13 Dis: senyap 15 minit = Mac mini direstart masa buat cover */
  if(!stuck&&(c.status==='queued'||c.status==='run')){const p=Math.max(3,c.pct||0);
    return `<div class="tpcv"><div class="stbar tpcvb"><div class="stt"><span><i class="spin"></i> Making cover</span><span>${c.pct||0}%</span></div><div class="stg"><i style="width:${p}%"></i></div></div></div>`}
  if(stuck||c.status==='error'||!cvSlide(c))return `<div class="tpcv"><span class="meta tpcve">Cover could not be made</span><button type="button" class="btn sm" data-act="cvChange" data-id="${id}">Try again</button></div>`;
  return `<div class="tpcv"><button type="button" class="tpcvi" data-act="cvView" data-id="${id}" aria-label="View cover"><img src="https://lh3.googleusercontent.com/d/${cvRaw(cvSlide(c))}=w240" alt="Cover" loading="lazy" referrerpolicy="no-referrer"></button>
    <span class="tpcvt">Cover${c.pin?' · your ★ frame':''}</span><button type="button" class="btn sm tpcvs" data-act="cvSave" data-id="${id}">Save cover</button><button type="button" class="btn sm" data-act="cvChange" data-id="${id}">Change</button></div>`}
A.cvView=el=>{const c=get('design',el.dataset.id);if(!c||!cvSlide(c))return;
  modal(`<img src="https://lh3.googleusercontent.com/d/${cvRaw(cvSlide(c))}=w1080" alt="Cover" referrerpolicy="no-referrer" style="display:block;width:100%;max-width:340px;margin:0 auto 12px;border-radius:14px">
   <div class="btns" style="justify-content:flex-end"><button class="btn" data-act="closeModal">Close</button><button class="btn" data-act="cvChange" data-id="${esc(c.id)}">Change</button><button class="btn solid tab" data-act="cvSave" data-id="${esc(c.id)}">Save cover</button></div>`,TAB.ready.c)};
/* simpan ke Photos (phone: helaian kongsi > Save Image; komputer: buka gambar), sama macam thumbnail YouTube */
A.cvSave=async el=>{const c=get('design',el.dataset.id);if(!c||!cvSlide(c))return;const u='https://lh3.googleusercontent.com/d/'+cvRaw(cvSlide(c))+'=s0';
  if(!(typeof rpPhone==='function'&&rpPhone())){window.open(u,'_blank','noopener');return}
  const t=el.innerHTML;
  try{el.disabled=true;el.innerHTML='<i class="spin"></i>Getting';const r=await fetch(u,{referrerPolicy:'no-referrer'});if(!r.ok)throw new Error('http');const b=await r.blob();
    await navigator.share({files:[new File([b],'cover.jpg',{type:'image/jpeg'})]});toast('Pick "Save Image", then choose it as the reel cover')}
  catch(e){if(!(e&&e.name==='AbortError'))toast('Could not get the cover. Try again')}finally{el.disabled=false;el.innerHTML=t}};
const cvKitOf=o=>o&&o.kit==='set'?'set:'+(o.gsetId||((typeof gsCoverSets==='function'?gsCoverSets():[]).find(g=>g.n===o.gsetName)||{}).id||''):(o&&o.kit)||'majalah';
A.cvChange=el=>{const c=get('design',el.dataset.id);if(!c)return;if(!(c.photos||[]).length){toast('This cover has no saved frames. Render the video again to get a new cover');return}
  const o=c.opts||{};ui.cv={id:c.id,kit:cvKitOf(o),title:o.title||'',sub:o.subtitle||'',star:Math.max(0,c.photos.findIndex(p=>p.star))};cvModal()};
function cvKeep(){const u=ui.cv;u.title=($('#cvT')||{}).value??u.title;u.sub=($('#cvS')||{}).value??u.sub}
function cvModal(){const u=ui.cv,c=get('design',u.id);if(!c)return;
  modal(`<h2>Change cover</h2><p class="meta" style="margin-top:-6px">Pick a frame, a template and the title. Mac mini makes it again. ${tok(0)}</p>
   <div class="f"><span>Frame</span><div class="cvfr">${c.photos.map((p,i)=>`<button type="button" class="cvf${u.star===i?' on':''}" data-act="cvStar" data-i="${i}" aria-label="Frame ${i+1}" aria-pressed="${u.star===i}"><img src="https://lh3.googleusercontent.com/d/${cvRaw(p.id)}=w240" alt="" loading="lazy" referrerpolicy="no-referrer"></button>`).join('')}</div></div>
   <div class="f"><span>Template</span><div class="crkits">${(typeof gsCoverSets==='function'?gsCoverSets():[]).map(g=>`<button class="crkit${u.kit==='set:'+g.id?' on':''}" data-act="cvKit" data-id="set:${esc(g.id)}">${gsPrev(g.lines)}<span>${esc(g.n)}</span></button>`).join('')}${crKits().map(k=>`<button class="crkit${u.kit===k.id?' on':''}" data-act="cvKit" data-id="${esc(k.id)}">${crMini(k.id)}<span>${esc(k.name)}</span></button>`).join('')}</div></div>
   <label class="f"><span>Title</span><input class="inp" id="cvT" value="${esc(u.title)}" placeholder="Empty = no text"></label><p class="meta" style="margin:-6px 0 10px">Use / for a new line: small / BIG / small.</p>
   <label class="f"><span>Subtitle</span><input class="inp" id="cvS" value="${esc(u.sub)}" placeholder="Example: part 1"></label>
   <div class="btns" style="justify-content:flex-end"><button class="btn" data-act="closeModal">Cancel</button><button class="btn solid tab" data-act="cvGo"${u.busy?' disabled':''}>${u.busy?'<i class="spin"></i>Sending':'Make cover'}</button></div>`,TAB.ready.c)}
A.cvStar=el=>{cvKeep();ui.cv.star=+el.dataset.i;cvModal()};
A.cvKit=el=>{cvKeep();ui.cv.kit=el.dataset.id;cvModal()};
A.cvGo=async()=>{const u=ui.cv,c=get('design',u.id);if(!c||u.busy)return;cvKeep();u.busy=true;cvModal();
  const gs=String(u.kit).startsWith('set:')&&typeof gsCoverSets==='function'?gsCoverSets().find(g=>'set:'+g.id===u.kit):null;
  const opts=Object.assign({},c.opts||{},{format:'cover',kit:gs?'set':(String(u.kit).startsWith('set:')?'majalah':u.kit),title:u.title.trim(),subtitle:u.sub.trim(),slides:1,aspect:'9:16'});
  delete opts.gsetName;delete opts.gsetId;if(gs){opts.gsetName=gs.n;opts.gsetId=gs.id}
  const n=save('design',Object.assign({},c,{photos:c.photos.map((p,i)=>Object.assign({},p,{star:i===u.star})),opts,pin:u.star===0?c.pin:0,seed:Math.floor(Math.random()*1e9),lock:[],status:'queued',pct:0,msg:'Waiting for Mac mini',err:'',asked:Date.now()}),true);
  try{await crSend(n);closeModal();render(true);toast('Sent. The new cover will show on this card')}
  catch(e){save('design',Object.assign({},n,{status:'error',err:'Could not reach Mac mini'}),true);toast('Could not reach Mac mini. Try again')}finally{u.busy=false}};
/* templat cover di Mac mini: Studio tulis senarai Set Gaya untuk cover + set bintang ke sync/gscover (Mac mini tak tahu set bina dalam) */
let CV_SYNC_T=0;
function cvSyncSoon(){clearTimeout(CV_SYNC_T);CV_SYNC_T=setTimeout(()=>{try{if(typeof DB==='undefined'||!DB||!S.settings||typeof gsCoverSets!=='function')return;
  const sets={};gsCoverSets().forEach(g=>{sets[g.id]={n:g.n,def:g.def}});const star=gsStarId(),cur=(S.sync||{}).gscover||{};
  const sd=o=>Array.isArray(o)?o.map(sd):o&&typeof o==='object'?Object.keys(o).sort().reduce((r,k)=>{if(o[k]!==''&&o[k]!=null)r[k]=sd(o[k]);return r},{}):o;   /* susunan kunci / medan kosong tak dikira beza */
  const sig=JSON.stringify(sd({star,sets}));if(JSON.stringify(sd({star:cur.star||'',sets:cur.sets||{}}))===sig)return;
  let last={};try{last=JSON.parse(localStorage.getItem('ms:gscover')||'{}')}catch(e){}
  if(last.sig===sig&&Date.now()-(last.at||0)<36e5)return;   /* sama dengan yang baru dihantar: jangan ulang tulis (paling kerap sejam sekali) */
  saveDoc('sync/gscover',{star,sets,at:Date.now()});localStorage.setItem('ms:gscover',JSON.stringify({sig,at:Date.now()}))}catch(e){}},5000)}
