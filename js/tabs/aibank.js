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
/* 5 Dis 2026 (Mira): 3 gambar ✓ = masuk Flow (3 yang pertama). ✕ sampai tinggal < 3 ✓ = Claude jana baru sendiri ikut nota.
   Claude / runner tulis d.tr dalam aibank/<id>: {regen:{st,at,n}, flow:{st:'giliran'|'jalan'|'siap', n, at}, sb:{st:'tunggu'|'lulus'}, muse:{st,n,of}, draf:{st}} */
const bkOk=d=>{const s=bkSel(d.id);return d.imgs.filter(im=>(s.img||{})[im.k]==='ok')};
/* 6 Dis 2026 (Mira): Flow guna 2 gambar ✓ (Mod B = 3), d.need ditulis bulk.py */
const bkNeed=d=>d.need||3;
const bkFlow3=d=>bkOk(d).slice(0,bkNeed(d)).map(im=>im.k);
const bkMarked=d=>{const s=bkSel(d.id);return d.imgs.every(im=>(s.img||{})[im.k])};
/* 10 Dis 2026 (lakaran 4, Mira lulus): status JUJUR. 'run' = betul-betul ada kerja jalan / dalam giliran Mac mini; 'stuck' = tiada apa
   mulakan langkah ni sendiri (dulu tertulis "Claude is making" walaupun tiada kerja). Produk tanpa imgs (cth Ecowin Seashell, dibuat sebelum Bank)
   = gambar + Flow dikira siap. Draf: Start draft (bk4Draft) tulis aibanksel.drafreq; sesi Claude tulis tr.draf.st 'tunggu' bila siap. */
function bkStage(d){const t=d.tr||{},noImg=!d.imgs,ok=noImg?99:bkOk(d).length,on=typeof tpStreamOn!=='function'||tpStreamOn('ai'),sel=bkSel(d.id);
  const st=[];
  const nd=bkNeed(d);st.push(noImg||ok>=nd?['ok',noImg?'Images':nd+' ✓']:(t.regen&&t.regen.st==='jalan')?['run','Claude is generating new images']:bkMarked(d)?['stuck','Not enough ✓ images']:['you',`Mark images (${ok}/${nd} ✓)`]);
  const f=t.flow||{};st.push(noImg?['ok','Flow done']:ok<nd?['off','Flow']:f.st==='siap'?['ok','Flow done']:f.st==='jalan'?['run',`Flow ${f.n||0}/${f.of||nd}`+(on?'':' · paused')]:['run',on?'Flow queue · 10 pm':'Flow queue · paused']);
  const fDone=noImg||f.st==='siap',b=t.sb||{};
  st.push(!fDone&&!b.st?['off','Storyboard']:b.st==='lulus'||(get('aisel',d.id)||{}).status==='lulus'?['ok','Storyboard approved']:b.st==='tunggu'?['you','Approve storyboard']:b.st==='gagal'?['stuck','Storyboard failed · press again']:b.st==='buat'?['run','Mac mini is making the storyboard']:sel.sbreq?['run','Storyboard queued on Mac mini']:['stuck','Storyboard not started']);
  const sbOk=st[2][0]==='ok',m=t.muse||{};
  st.push(!sbOk?['off','MuseTalk']:m.st==='siap'?['ok','MuseTalk done']:m.err?['stuck','MuseTalk failed']:['run',`MuseTalk ${m.n||0}/${m.of||'?'}`+(on?' · tonight':' · paused')]);
  const r=t.draf||{};
  st.push(m.st!=='siap'?['off','Draft']:r.st==='lulus'?['ok','Final']:r.st==='tunggu'?['you','Check draft']:r.st==='buat'||(sel.drafreq&&Date.now()-sel.drafreq<6*3600e3)?['run','Claude session is making the draft']:['stuck','Draft not started']);
  return st}
/* senarai papan Video AI: produk Bank + projek lama tanpa gambar (aibank tanpa imgs tapi ada aied), tak termasuk yang dibuang */
function bkBoardList(){const L=bkList().slice(),have=new Set(L.map(d=>d.id));
  (S.aibank||[]).forEach(d=>{if(!d||!d.id||d.id[0]==='_'||have.has(d.id)||d.imgs&&d.imgs.length||bkDrop(d.id))return;const e=get('aied',d.id);if(!e)return;L.unshift(Object.assign({},d,{name:d.name||e.name}))});
  return L}
const BK_ST=['Images','Flow','Storyboard','MuseTalk','Draft'];
A.bkNote=el=>{const s=bkSel(el.dataset.id);const v=el.value.slice(0,600);if(v===(s.note||''))return;s.note=v;s.at=Date.now();save('aibanksel',s);toast('Note saved')};
document.addEventListener('change',e=>{const t=e.target;if(t&&t.classList&&t.classList.contains('bk-note'))A.bkNote(t)});
function bkTracker(){const L=bkList();if(!L.length)return '<div class="empty">No products yet.</div>';
  const now=L.map(d=>[d,bkStage(d)]);const cur=x=>{const i=x[1].findIndex(s=>s[0]!=='ok');return i<0?9:i};
  now.sort((a,b)=>cur(a)-cur(b)||(a[0].ord||0)-(b[0].ord||0));
  const you=now.filter(x=>x[1].some(s=>s[0]==='you')).length;
  return `<p class="bk-prog"><b>${you}</b> produk tunggu kau · ${L.length} produk</p><div class="bk-tr">${now.map(([d,st])=>{const i=st.findIndex(s=>s[0]!=='ok'),c=i<0?['ok','Ready']:st[i];
   return `<div class="card glass bk-trr"><button type="button" class="bk-tro" data-act="bkOpen" data-id="${esc(d.id)}"><span class="bk-trn"><b>${esc(d.name)}</b><small class="bk-trs ${c[0]}">${esc(c[1])}</small></span>
    <span class="bk-dots" aria-label="${esc(st.map((s,j)=>BK_ST[j]+': '+s[1]).join(', '))}">${st.map((s,j)=>`<i class="${s[0]}" title="${BK_ST[j]}"></i>`).join('')}</span></button><button type="button" class="btn sm bk-trx" data-act="bkDropP" data-id="${esc(d.id)}" aria-label="Remove this product">${IC.x}</button></div>`}).join('')}</div>
   <p class="meta bk-leg"><i class="ok"></i> siap <i class="run"></i> Claude buat <i class="you"></i> tunggu kau <i class="stuck"></i> tersangkut <i class="off"></i> belum</p>`}
function bkCounts(){let left=0,prod=0,done=0;bkList().forEach(d=>{const n=d.imgs.length-bkDone(d);left+=n;prod++;if(!n)done++});return {left,prod,done}}

A.bkTab=el=>{const u=aiUi();u.tab=el.dataset.x;u.bk='';render(true);window.scrollTo(0,0)};
A.bkOpen=el=>{aiUi().bk=el.dataset.id;render(true);window.scrollTo(0,0)};
A.bkBack=()=>{aiUi().bk='';render(true)};
A.bkImg=el=>{const s=bkSel(el.dataset.id);s.img=s.img||{};const k=el.dataset.k,v=el.dataset.v;s.img[k]=s.img[k]===v?'':v;s.at=Date.now();save('aibanksel',s)};
A.bkDropP=el=>{const id=el.dataset.id,d=get('aibank',id);if(!d)return;confirmBox(`Buang ${d.name}? Tiada video AI untuk produk ni. Boleh Pulih balik dalam senarai Dibuang.`,()=>{const s=bkSel(id);s.drop=1;s.at=Date.now();save('aibanksel',s);aiUi().bk='';render(true);toast('Product removed')},'Yes, remove')};
A.bkUndrop=el=>{const s=bkSel(el.dataset.id);s.drop=0;s.at=Date.now();save('aibanksel',s);toast('Product restored')};
A.bkDropT=()=>{const u=aiUi();u.bkd=!u.bkd;render(true)};
/* Butang storyboard (Mira 5 Dis 2026): Mac mini buat sendiri (aisb.py, Opus ~25k token), bukan sesi Claude. bulk.py watch baca sbreq. */
A.bkSb=el=>{const s=bkSel(el.dataset.id);s.sbreq=Date.now();s.at=Date.now();save('aibanksel',s);toast('Mac mini started the storyboard (~2 minutes)')};
const bkPrompt=(d,im)=>/hold|pegang/.test(im.cap||'')||d.mode!=='B'||im.k==='3'?'Malay woman in hijab holding the product in a Malaysian home, small natural movement, warm closed-mouth smile, mouth relaxed, slow gentle camera push-in, product fully visible and centred, natural daylight, no text':'Slow cinematic camera move around the product, soft natural light, product fully visible and centred, no people, no text';
A.bkCopy=el=>{const d=get('aibank',el.dataset.id),im=d&&d.imgs.find(x=>x.k===el.dataset.k);if(!im)return;const t=bkPrompt(d,im);(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast('Prompt copied')).catch(()=>prompt('Copy this prompt:',t))};
A.bkAll=el=>{const d=get('aibank',el.dataset.id);if(!d)return;const s=bkSel(d.id);s.img=s.img||{};d.imgs.forEach(im=>{if(!s.img[im.k])s.img[im.k]='ok'});s.at=Date.now();save('aibanksel',s);toast('All images marked ✓')};
A.bkNext=el=>{const L=bkList(),i=L.findIndex(d=>d.id===el.dataset.id);const nx=L.slice(i+1).concat(L.slice(0,i+1)).find(d=>bkDone(d)<d.imgs.length);
  if(!nx){toast('All products are marked');aiUi().bk='';render(true);return}aiUi().bk=nx.id;render(true);window.scrollTo(0,0)};

const bkSeg=tab=>`<div class="seg bk-seg" role="tablist">${[['','Projects'],['track','Tracker'],['bank','Image bank']].map(([x,l])=>`<button type="button" role="tab" aria-selected="${(tab||'')===x}" class="${(tab||'')===x?'on':''}" data-act="bkTab" data-x="${x}">${l}</button>`).join('')}</div>`;

function bkView(){const u=aiUi();const d=u.bk&&get('aibank',u.bk);if(d)return bkDetail(d);
  if(u.tab==='track')return head('Old videos become AI videos')+bkSeg('track')+bkQueue()+bkTracker();
  const L=bkList(),c=bkCounts();
  return head('Old videos become AI videos')+bkSeg('bank')+
  `<p class="meta ai-intro">Sementara: gambar AI dari Codex untuk produk pilihan kau. Tengok video asal, kemudian ✓ atau ✕ setiap gambar. Nak tukar sesuatu? Beritahu Claude dalam chat.</p>`+
  (L.length?`<p class="bk-prog"><b>${c.done}</b> / ${c.prod} produk siap ditanda${c.left?` · ${c.left} gambar lagi`:''}</p><div class="ai-list">${L.map(bkCard).join('')}</div>`
   :`<div class="empty">Codex is making images. Products appear here when ready.</div>`)+bkDroppedSec()}
function bkDroppedSec(){const D=bkAllL().filter(d=>bkDrop(d.id));if(!D.length)return '';const u=aiUi();
  return `<section class="ai-sec"><button type="button" class="ai-h ai-tg" data-act="bkDropT" aria-expanded="${!!u.bkd}">Dibuang (${D.length}) <span>${u.bkd?'Tutup':'Lihat'}</span></button>
   ${u.bkd?D.map(d=>`<div class="ai-ln"><span class="ai-tx">${esc(d.name)}</span><button type="button" class="btn sm" data-act="bkUndrop" data-id="${esc(d.id)}">Restore</button></div>`).join(''):''}</section>`}

function bkCard(d){const n=d.imgs.length,dn=bkDone(d),s=bkSel(d.id),x=d.imgs.filter(im=>(s.img||{})[im.k]==='x').length;
  return `<button type="button" class="card glass ai-card" style="--c:${AI_C}" data-act="bkOpen" data-id="${esc(d.id)}">
   <span class="ai-th">${d.imgs.slice(0,3).map(im=>`<img src="${esc(blobUrl(im.id))}" alt="" loading="lazy">`).join('')}</span>
   <span class="ai-ct"><b>${esc(d.name)}</b><small>gambar ${dn}/${n}${x?` · ${x} ✕`:''}</small>
   <span class="pill" style="--pc:${dn===n?'var(--ok)':'var(--warn)'}">${dn===n?'Ready':'Waiting for you'}</span></span></button>`}

function bkDetail(d){const s=bkSel(d.id),dn=bkDone(d),n=d.imgs.length,f3=bkFlow3(d);
  return `<div class="head"><div><p class="eyebrow"><button type="button" class="ai-bk" data-act="bkBack">‹ Bank gambar</button></p><h1>${esc(d.name)}</h1></div>
   <div class="btns"><span class="pill" style="--pc:${dn===n?'var(--ok)':'var(--warn)'}">${dn}/${n}</span></div></div>
  <section class="ai-sec"><h3 class="ai-h">Original video</h3>
   ${d.video?`<video class="bk-vid" data-src="${esc(d.video)}" src="${esc(blobUrl(d.video))}" controls playsinline preload="metadata"></video>
   <p class="meta">${esc(d.src||'')} · <a href="${esc(studioFileView(d.video))}" target="_blank" rel="noopener">Not playing? Open in Drive</a></p>`:'<p class="meta">No original video.</p>'}</section>
  <div class="bk-dots big">${bkStage(d).map((s,j)=>`<span class="${s[0]}"><i></i>${esc(s[1])}</span>`).join('')}</div>
  <section class="ai-sec"><h3 class="ai-h">AI images</h3><p class="meta">Semak baju dan tudung sama macam video, muka kau, produk betul, latar sesuai. ✓ masuk Flow, ✕ tak guna.</p>
   <div class="ai-imgs bk-imgs">${d.imgs.map(im=>{const st=(s.img||{})[im.k]||'';
     return `<figure class="ai-im ${st==='ok'||st==='x'?st:''}"><img src="${esc(blobUrl(im.id))}" alt="Gambar AI ${esc(im.k)}" loading="lazy"><figcaption><b>${esc(im.k)}</b>${f3.includes(im.k)?' <span class="bk-fl">Flow</span>':''}</figcaption>
      <span class="ai-yn"><button type="button" class="btn sm${st==='x'?' solid bad':''}" data-act="bkImg" data-id="${esc(d.id)}" data-k="${esc(im.k)}" data-v="x" aria-label="Tolak gambar ${esc(im.k)}">${IC.x}</button><button type="button" class="btn sm${st==='ok'?' solid':''}" style="--bc:${AI_C}" data-act="bkImg" data-id="${esc(d.id)}" data-k="${esc(im.k)}" data-v="ok" aria-label="Lulus gambar ${esc(im.k)}">✓</button></span></figure>`}).join('')}</div></section>
  ${f3.length>=bkNeed(d)?`<section class="ai-sec"><h3 class="ai-h">Flow</h3><p class="meta">Mac mini jalankan sendiri setiap pagi. Nak buat sendiri: buka projek Flow "AI ${esc(d.name)}" (akaun miracikcitglobal), simpan gambar, salin prompt, jana (Veo 3.1 Lite, 9:16, x1). Mac mini ambil klip dari projek tu sendiri.</p>
   ${f3.map(k=>{const im=d.imgs.find(x=>x.k===k);return `<div class="ai-ln"><img src="${esc(blobUrl(im.id))}" alt="" style="width:40px;height:70px;object-fit:cover;border-radius:6px"><span class="ai-tx"><b>Gambar ${esc(k)}</b><small>${esc(bkPrompt(d,im).slice(0,70))}…</small></span>
    <a class="btn sm" href="${esc(studioFileView(im.id))}" target="_blank" rel="noopener">Images</a><button type="button" class="btn sm" data-act="bkCopy" data-id="${esc(d.id)}" data-k="${esc(k)}">Copy prompt</button></div>`}).join('')}</section>
  <section class="ai-sec"><h3 class="ai-h">Storyboard</h3>${(d.tr&&d.tr.sb&&d.tr.sb.st==='tunggu')?`<p class="meta">Storyboard is ready. Open the Projects tab to approve.</p>`:(s.sbreq&&!(d.tr&&d.tr.sb&&d.tr.sb.st==='gagal'&&d.tr.sb.req===s.sbreq))?`<p class="meta">Mac mini is making the storyboard…</p>`:`${s.sbreq?'<p class="meta" style="color:var(--bad)">The storyboard failed. Tap again to retry.</p>':''}<p class="meta">Mac mini buat storyboard sendiri (Opus, lebih kurang 25k token). Biasanya selepas klip Flow siap.</p><button type="button" class="btn solid" style="--bc:${AI_C}" data-act="bkSb" data-id="${esc(d.id)}">Buat storyboard ${tok(25000,'Storyboard','Opus')}</button>`}</section>`:''}
  <section class="ai-sec"><h3 class="ai-h">Note for new images</h3><p class="meta">Kalau kau ✕ sampai tak cukup ✓, Claude jana gambar baru sendiri ikut nota ni. Flow jalan bila ada ${bkNeed(d)} ✓.</p>
   <textarea class="inp bk-note" rows="3" data-id="${esc(d.id)}" placeholder="E.g. face is not the same, tudung should be brown, want a kampung kitchen">${esc(s.note||'')}</textarea></section>
  <div class="ai-foot bk-foot"><button type="button" class="btn bad" data-act="bkDropP" data-id="${esc(d.id)}">${IC.x} Tak nak video AI produk ni</button>${dn<n?`<button type="button" class="btn" data-act="bkAll" data-id="${esc(d.id)}">Unmarked ones: all ✓</button>`:''}<button type="button" class="btn solid" style="--bc:${AI_C}" data-act="bkNext" data-id="${esc(d.id)}">Next product ›</button></div>`}

/* Codex 5 Dis: undi ✓/✕ dan sync render semula #main; kekalkan elemen <video> yang sama supaya video tak bermula semula */
let bkVidEl=null;
{const prev=AFTER.aied;AFTER.aied=()=>{prev&&prev();const n=document.querySelector('.bk-vid');
  if(!n){bkVidEl=null;return}
  if(bkVidEl&&bkVidEl!==n&&bkVidEl.dataset.src===n.dataset.src){n.replaceWith(bkVidEl)}else bkVidEl=n}}

/* Gaya tracker (5 Dis 2026): dalam JS sebab app.css sedang diubah sesi lain; pindah ke app.css bila senang */
{const st=document.createElement('style');st.textContent=`
.bk-tr{display:flex;flex-direction:column;gap:8px}
.bk-trr{display:flex;align-items:center;gap:8px;padding:8px 10px}.bk-tro{flex:1;min-width:0;display:flex;align-items:center;gap:10px;text-align:left;background:none;border:0;color:inherit;font:inherit;padding:2px}.bk-trx{flex:none}
.bk-trn{flex:1;min-width:0;display:flex;flex-direction:column}.bk-trn b{font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bk-trs{font-size:12px;opacity:.85}.bk-trs.you{color:#d1495b;font-weight:600}.bk-trs.run{color:#5E7F6E}.bk-trs.ok{color:var(--ok)}
.bk-dots{display:flex;gap:5px;flex:none}.bk-dots i,.bk-leg i{width:10px;height:10px;border-radius:50%;display:inline-block;background:rgba(127,127,127,.25)}
.bk-dots i.ok,.bk-leg i.ok{background:var(--ok)}.bk-dots i.run,.bk-leg i.run{background:#5E7F6E;box-shadow:0 0 0 2px rgba(94,127,110,.25)}
.bk-dots i.you,.bk-leg i.you{background:#d1495b}.bk-dots i.stuck,.bk-leg i.stuck{background:repeating-linear-gradient(135deg,#d1495b 0 2px,#fff 2px 4px);box-shadow:0 0 0 1px #d1495b}.bk-leg{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:10px}.bk-leg i{margin-left:8px}
.bk-dots.big{flex-wrap:wrap;gap:6px;margin:0 0 12px}.bk-dots.big span{display:flex;align-items:center;gap:5px;font-size:12px;padding:4px 9px;border-radius:999px;background:rgba(127,127,127,.12)}
.bk-dots.big span i{width:8px;height:8px;border-radius:50%;background:rgba(127,127,127,.4)}.bk-dots.big .ok i{background:var(--ok)}.bk-dots.big .run i{background:#5E7F6E}.bk-dots.big .you i{background:#d1495b}.bk-dots.big .you{font-weight:600}.bk-dots.big .stuck i{background:repeating-linear-gradient(135deg,#d1495b 0 2px,#fff 2px 4px);box-shadow:0 0 0 1px #d1495b}.bk-dots.big .stuck{font-weight:600;color:#9A322E}
.bk-fl{font-size:10px;padding:1px 6px;border-radius:999px;background:#5E7F6E;color:#fff;vertical-align:middle}
.bk-note{width:100%}`;document.head.appendChild(st)}
/* To Do Home (5 Dis 2026, Mira): "jangan bagi aku bazir satu hari tanpa Flow atau Muse". Kerja Mira untuk Video AI hari ni.
   Pemerhati Mac mini (bulk.py watch) tulis aibank/_hb {at} setiap 10 min; lebih 30 min = mati. */
function aiTodo(){const L=[],add=(title,sub,pre,late)=>L.push({k:'ai',title,sub,late:!!late,go:'aied',ids:['bk-top'],pre});
  const hb=get('aibank','_hb');if(!hb||Date.now()-(hb.at||0)>30*60e3)add('Video AI watcher stopped','Beritahu Claude "hidupkan pemerhati AI": Flow & MuseTalk tak jalan',()=>{aiUi().tab='track'},true);
  const P=bkList();if(!P.length)return L;
  const sbOk=d=>(get('aisel',d.id)||{}).status==='lulus'||((d.tr||{}).sb||{}).st==='lulus';
  P.forEach(d=>{const f=(d.tr||{}).flow||{};if(f.st==='gagal')add('Flow gagal · '+d.name,(f.err||'').slice(0,80)+' · beritahu Claude',()=>{const u=aiUi();u.tab='track'},true)});
  const q=P.filter(d=>bkOk(d).length>=bkNeed(d)&&((d.tr||{}).flow||{}).st!=='siap');
  if(!q.length)add('Mark ✓ images for one product (2 ✓)','Flow at 10 pm has no work',()=>{const u=aiUi();u.tab='bank';u.bk=''});
  const wait=P.filter(d=>((d.tr||{}).sb||{}).st==='tunggu'&&!sbOk(d));
  wait.forEach(d=>add('Approve storyboard · '+d.name,'MuseTalk runs tonight after approval',()=>{const u=aiUi();u.tab='';u.open=d.id}));
  const need=P.filter(d=>((d.tr||{}).flow||{}).st==='siap'&&!((d.tr||{}).sb||{}).st&&!bkSel(d.id).sbreq);
  need.forEach(d=>add('Press Make storyboard · '+d.name,'Flow clips are ready',()=>{const u=aiUi();u.tab='bank';u.bk=d.id}));
  const muse=P.filter(d=>sbOk(d)&&((d.tr||{}).muse||{}).st!=='siap');
  if(!muse.length&&!wait.length&&!need.length)add('MuseTalk has no work tonight','Approve one product storyboard',()=>{const u=aiUi();u.tab='track'});
  return L}

/* Giliran harian (6 Dis 2026, Mira): "nak Flow dan MuseTalk jalan setiap hari". Berapa produk menunggu setiap mesin. */
function bkQueue(){const P=bkList(),T=d=>d.tr||{};
  const sbOk=d=>(get('aisel',d.id)||{}).status==='lulus'||(T(d).sb||{}).st==='lulus';
  const fq=P.filter(d=>bkOk(d).length>=bkNeed(d)&&(T(d).flow||{}).st!=='siap');
  const sbq=P.filter(d=>(T(d).flow||{}).st==='siap'&&!sbOk(d));
  const mq=P.filter(d=>sbOk(d)&&(T(d).muse||{}).st!=='siap');
  const md=P.filter(d=>(T(d).muse||{}).st==='siap');
  const days=Math.ceil(fq.reduce((n,d)=>n+bkNeed(d)-Math.min(bkNeed(d),(T(d).flow||{}).n||0),0)/5);
  const box=(n,l,sub,cls)=>`<div class="bk-q ${cls}"><b>${n}</b><span><strong>${l}</strong><small>${sub}</small></span></div>`;
  return `<div class="card glass bk-qs">
    ${box(fq.length,'Flow queue',fq.length?`10 malam · cukup ~${days} hari`:'KOSONG: tanda gambar ✓',fq.length?'ok':'bad')}
    ${box(sbq.length,'Waiting for storyboard',sbq.length?'tekan Buat storyboard / luluskan':'tiada',sbq.length?'you':'ok')}
    ${box(mq.length,'MuseTalk queue',mq.length?'12 malam ni':'KOSONG: luluskan storyboard',mq.length?'ok':'bad')}
    ${box(md.length,'MuseTalk done',md.length?'sedia untuk draf':'belum ada','ok')}</div>`}
(function(){const st=document.createElement('style');st.textContent=`.bk-qs{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:10px;margin-bottom:12px}
.bk-q{display:flex;gap:10px;align-items:center;padding:8px 10px;border-radius:12px;background:rgba(255,255,255,.05)}
.bk-q b{font-size:26px;line-height:1;min-width:30px;text-align:center}.bk-q span{display:flex;flex-direction:column}.bk-q strong{font-size:13px}.bk-q small{font-size:11px;opacity:.75}
.bk-q.bad{background:rgba(220,60,60,.18)}.bk-q.bad b{color:#ff7a7a}.bk-q.you{background:rgba(240,170,40,.16)}.bk-q.you b{color:#f2b33d}.bk-q.ok b{color:#7fd1a0}`;document.head.appendChild(st)})();
