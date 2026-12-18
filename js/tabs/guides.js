/* ---------- Shoot Guides (9 Dis 2026, Mira: "panduan shoot simpan dalam Studio, create satu tab untuk rujukan macam ni") ----------
   Panduan shoot yang Claude buat dari video rujukan (apa nak rakam, sudut, cara, contoh gambar). Satu panduan = satu page statik
   dalam app/guides/<id>/index.html (+ ex/*.jpg), dibuka penuh skrin dalam Studio (iframe, butang Back). Tick dalam page disimpan
   dalam phone (localStorage page tu). Tambah panduan baru: salin page ke guides/<id>/, tambah satu baris dalam GUIDES, deploy.
   Masuk: Lagi › Alat › Shoot Guides, dan butang Guides dalam Shoot › Creative. */
const GUIDES=[
  {id:'ai-shoot',t:'Video AI · shoot template',d:'The same 8 hand shots for every Video AI product, with angle pictures. No cooking: AI does that. Plus extra shots and the VO script per product.',n:8,cover:'guides/ai-shoot/ex/t1.jpg',from:'Video AI · 18 Dec 2026',tone:'#b3263a'},
  {id:'hotel',t:'Hotel & holiday',d:'35 shots in 7 parts: hook, wow, sunset, arrival, room, details, night. Angle, how to film, when.',n:35,cover:'guides/hotel/ex/02.jpg',from:'Villa reel · 9 Dec 2026',tone:'#2F7D32'}
];
const gdDone=g=>{try{const o=JSON.parse(localStorage.getItem('shoot'+g.id+'-v1')||'{}');return Object.values(o).filter(Boolean).length}catch(e){return 0}};
V.guides=()=>{const o=ui.gdOpen&&GUIDES.find(g=>g.id===ui.gdOpen);
  if(o)return `<div class="gdview"><div class="gdbar"><button type="button" class="btn sm" data-act="gdBack">‹ Back</button><b>${esc(o.t)}</b></div><iframe class="gdframe" src="guides/${esc(o.id)}/index.html${ui.gdHash?'#'+esc(ui.gdHash):''}" title="${esc(o.t)}"></iframe></div>`;
  return head('What to film on a trip')+`<p class="meta" style="margin:-6px 0 14px">Open a guide before you go. Tick each shot on location. "Trip baru" at the bottom clears the ticks.</p>
   <div class="gdlist">${GUIDES.map(g=>{const k=gdDone(g);return `<button type="button" class="card glass gdcard" style="--c:${g.tone}" data-act="gdOpen" data-id="${esc(g.id)}"><img src="${esc(g.cover)}" alt="" loading="lazy"><span class="gdtx"><span class="gdtag">${g.n} shots</span><b>${esc(g.t)}</b><span class="meta">${esc(g.d)}</span><em>${k?k+' / '+g.n+' ticked':'From '+esc(g.from)}</em></span></button>`}).join('')}</div>`};
A.gdOpen=el=>{ui.gdOpen=el.dataset.id;ui.gdHash='';ui.gdFrom='';if(ui.view!=='guides')location.hash='guides';render(true);window.scrollTo(0,0)};
A.gdBack=()=>{ui.gdOpen=null;ui.gdHash='';if(ui.gdFrom){const f=ui.gdFrom;ui.gdFrom='';go(f);window.scrollTo(0,0);return}render(true);window.scrollTo(0,0)};   /* 18 Dis: dibuka dari Video AI = balik ke situ */
A.gdShoot=()=>{ui.gdOpen=null;location.hash='guides'};
