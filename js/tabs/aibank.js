/* ---------- AI EDITOR › Bank Gambar (SEMENTARA, 5 Dis 2026, Mira) ----------
   Codex jana 4 gambar AI untuk setiap produk pilihan (video lama). Mira tengok video asal dan ✓ / ✕ setiap gambar
   tanpa lalu chat; pembetulan baru beritahu Claude dalam chat. Buang fail ni (+ segmen dalam aied.js, COLS, index.html,
   CSS .bk-*) bila semua produk dah ditanda dan masuk projek AI EDITOR biasa.
   Data: `aibank/<id>` ditulis Claude (`CODEX GAMBAR/AI FOOTAGE BANK/_bulk/bulk.py seed`):
     {name, scene, src, dur, ord, video:'<drive>~v', imgs:[{k:'1'..'4', id:'<drive>~i', file}]}
   Pilihan Mira: `aibanksel/<id>` {img:{'1':'ok'|'x'}, at}. 0 token. */
/* Buang produk (5 Dis 2026, Mira): aibanksel.drop=1 = tak nak buat video AI produk ni; disorok dari senarai + kiraan, boleh Pulih. */
const bkAllL=()=>(S.aibank||[]).filter(d=>d&&d.imgs&&d.imgs.length);
const bkDrop=id=>!!(get('aibanksel',id)||{}).drop;
const bkList=()=>bkAllL().filter(d=>!bkDrop(d.id)).sort((a,b)=>(a.ord||0)-(b.ord||0));
const bkSel=id=>get('aibanksel',id)||{id,img:{}};
const bkDone=d=>{const s=bkSel(d.id);return d.imgs.filter(im=>(s.img||{})[im.k]).length};
function bkCounts(){let left=0,prod=0,done=0;bkList().forEach(d=>{const n=d.imgs.length-bkDone(d);left+=n;prod++;if(!n)done++});return {left,prod,done}}

A.bkTab=el=>{const u=aiUi();u.tab=el.dataset.x;u.bk='';render(true);window.scrollTo(0,0)};
A.bkOpen=el=>{aiUi().bk=el.dataset.id;render(true);window.scrollTo(0,0)};
A.bkBack=()=>{aiUi().bk='';render(true)};
A.bkImg=el=>{const s=bkSel(el.dataset.id);s.img=s.img||{};const k=el.dataset.k,v=el.dataset.v;s.img[k]=s.img[k]===v?'':v;s.at=Date.now();save('aibanksel',s)};
A.bkDropP=el=>{const id=el.dataset.id,d=get('aibank',id);if(!d)return;confirmBox(`Buang ${d.name}? Tiada video AI untuk produk ni. Boleh Pulih balik dalam senarai Dibuang.`,()=>{const s=bkSel(id);s.drop=1;s.at=Date.now();save('aibanksel',s);aiUi().bk='';render(true);toast('Produk dibuang')},'Ya, buang')};
A.bkUndrop=el=>{const s=bkSel(el.dataset.id);s.drop=0;s.at=Date.now();save('aibanksel',s);toast('Produk dipulihkan')};
A.bkDropT=()=>{const u=aiUi();u.bkd=!u.bkd;render(true)};
A.bkAll=el=>{const d=get('aibank',el.dataset.id);if(!d)return;const s=bkSel(d.id);s.img=s.img||{};d.imgs.forEach(im=>{if(!s.img[im.k])s.img[im.k]='ok'});s.at=Date.now();save('aibanksel',s);toast('Semua gambar ditanda ✓')};
A.bkNext=el=>{const L=bkList(),i=L.findIndex(d=>d.id===el.dataset.id);const nx=L.slice(i+1).concat(L.slice(0,i+1)).find(d=>bkDone(d)<d.imgs.length);
  if(!nx){toast('Semua produk dah ditanda');aiUi().bk='';render(true);return}aiUi().bk=nx.id;render(true);window.scrollTo(0,0)};

const bkSeg=tab=>`<div class="seg bk-seg" role="tablist"><button type="button" role="tab" aria-selected="${tab!=='bank'}" class="${tab!=='bank'?'on':''}" data-act="bkTab" data-x="">Projek</button><button type="button" role="tab" aria-selected="${tab==='bank'}" class="${tab==='bank'?'on':''}" data-act="bkTab" data-x="bank">Bank gambar</button></div>`;

function bkView(){const u=aiUi();const d=u.bk&&get('aibank',u.bk);if(d)return bkDetail(d);
  const L=bkList(),c=bkCounts();
  return head('Video lama jadi video AI')+bkSeg('bank')+
  `<p class="meta ai-intro">Sementara: gambar AI dari Codex untuk produk pilihan kau. Tengok video asal, kemudian ✓ atau ✕ setiap gambar. Nak tukar sesuatu? Beritahu Claude dalam chat.</p>`+
  (L.length?`<p class="bk-prog"><b>${c.done}</b> / ${c.prod} produk siap ditanda${c.left?` · ${c.left} gambar lagi`:''}</p><div class="ai-list">${L.map(bkCard).join('')}</div>`
   :`<div class="empty">Codex sedang buat gambar. Produk muncul di sini bila siap.</div>`)+bkDroppedSec()}
function bkDroppedSec(){const D=bkAllL().filter(d=>bkDrop(d.id));if(!D.length)return '';const u=aiUi();
  return `<section class="ai-sec"><button type="button" class="ai-h ai-tg" data-act="bkDropT" aria-expanded="${!!u.bkd}">Dibuang (${D.length}) <span>${u.bkd?'Tutup':'Lihat'}</span></button>
   ${u.bkd?D.map(d=>`<div class="ai-ln"><span class="ai-tx">${esc(d.name)}</span><button type="button" class="btn sm" data-act="bkUndrop" data-id="${esc(d.id)}">Pulih</button></div>`).join(''):''}</section>`}

function bkCard(d){const n=d.imgs.length,dn=bkDone(d),s=bkSel(d.id),x=d.imgs.filter(im=>(s.img||{})[im.k]==='x').length;
  return `<button type="button" class="card glass ai-card" style="--c:${AI_C}" data-act="bkOpen" data-id="${esc(d.id)}">
   <span class="ai-th">${d.imgs.slice(0,3).map(im=>`<img src="${esc(blobUrl(im.id))}" alt="" loading="lazy">`).join('')}</span>
   <span class="ai-ct"><b>${esc(d.name)}</b><small>gambar ${dn}/${n}${x?` · ${x} ✕`:''}</small>
   <span class="pill" style="--pc:${dn===n?'var(--ok)':'var(--warn)'}">${dn===n?'Siap':'Tunggu kau'}</span></span></button>`}

function bkDetail(d){const s=bkSel(d.id),dn=bkDone(d),n=d.imgs.length;
  return `<div class="head"><div><p class="eyebrow"><button type="button" class="ai-bk" data-act="bkBack">‹ Bank gambar</button></p><h1>${esc(d.name)}</h1></div>
   <div class="btns"><span class="pill" style="--pc:${dn===n?'var(--ok)':'var(--warn)'}">${dn}/${n}</span></div></div>
  <section class="ai-sec"><h3 class="ai-h">Video asal</h3>
   ${d.video?`<video class="bk-vid" data-src="${esc(d.video)}" src="${esc(blobUrl(d.video))}" controls playsinline preload="metadata"></video>
   <p class="meta">${esc(d.src||'')} · <a href="${esc(studioFileView(d.video))}" target="_blank" rel="noopener">Tak main? Buka di Drive</a></p>`:'<p class="meta">Video asal tiada.</p>'}</section>
  <section class="ai-sec"><h3 class="ai-h">Gambar AI</h3><p class="meta">Semak baju dan tudung sama macam video, muka kau, produk betul, latar sesuai. ✓ masuk Flow, ✕ tak guna.</p>
   <div class="ai-imgs bk-imgs">${d.imgs.map(im=>{const st=(s.img||{})[im.k]||'';
     return `<figure class="ai-im ${st==='ok'||st==='x'?st:''}"><img src="${esc(blobUrl(im.id))}" alt="Gambar AI ${esc(im.k)}" loading="lazy"><figcaption><b>${esc(im.k)}</b></figcaption>
      <span class="ai-yn"><button type="button" class="btn sm${st==='x'?' solid bad':''}" data-act="bkImg" data-id="${esc(d.id)}" data-k="${esc(im.k)}" data-v="x" aria-label="Tolak gambar ${esc(im.k)}">${IC.x}</button><button type="button" class="btn sm${st==='ok'?' solid':''}" style="--bc:${AI_C}" data-act="bkImg" data-id="${esc(d.id)}" data-k="${esc(im.k)}" data-v="ok" aria-label="Lulus gambar ${esc(im.k)}">✓</button></span></figure>`}).join('')}</div></section>
  <div class="ai-foot bk-foot"><button type="button" class="btn bad" data-act="bkDropP" data-id="${esc(d.id)}">${IC.x} Tak nak video AI produk ni</button>${dn<n?`<button type="button" class="btn" data-act="bkAll" data-id="${esc(d.id)}">Yang belum ditanda: semua ✓</button>`:''}<button type="button" class="btn solid" style="--bc:${AI_C}" data-act="bkNext" data-id="${esc(d.id)}">Produk seterusnya ›</button></div>`}

/* Codex 5 Dis: undi ✓/✕ dan sync render semula #main; kekalkan elemen <video> yang sama supaya video tak bermula semula */
let bkVidEl=null;
{const prev=AFTER.aied;AFTER.aied=()=>{prev&&prev();const n=document.querySelector('.bk-vid');
  if(!n){bkVidEl=null;return}
  if(bkVidEl&&bkVidEl!==n&&bkVidEl.dataset.src===n.dataset.src){n.replaceWith(bkVidEl)}else bkVidEl=n}}
