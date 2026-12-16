/* ---------- ADD BAG (16 Dis 2026, Mira: "cadangkan cara yang sesuai lepas tu boleh bina"; lakaran v2 X7Xe8k88umfdGk8YR7QRop) ----------
   Beg produk IG hanya boleh ditambah dari phone SELEPAS video naik (⋯ › Edit › Add products). Senarai ni = video IG yang dah naik + ada link Shopee
   + belum ditick. Satu baris kompak: gambar akaun, nama + masa, Link (copy Shopee), ikon IG (buka post terus), bulatan tick.
   Video "dah naik" = link IG dalam LINK SUBMISSION (Mac mini postlinks.py isi sendiri) ATAU tick IG + masa IG dah lepas.
   Video baru sahaja: IG pada / selepas BAG_FROM. Tick = readymeta.bag (tarikh); tekan sekali lagi = undo. Tiada link post = buka page Reels akaun. 0 token. */
const BAG_FROM='2026-12-16';
function bagList(){const G=parseSheet();if(!G)return [];const M=rmScope();if(M&&M.bag)return M.bag;
  const plan=schedPlan(G),X=schedX(G,plan),n=nowMY(),td=ymd(n),nt=pad(n.getHours())+':'+pad(n.getMinutes()),L=[];
  G.forEach(g=>{if(!isUrl(g.shopee))return;g.rows.forEach(r=>{const v=plan.get(schKey(r))||{};if(v.status==='Excluded')return;
    const ig=(plRoute(r,v,X)||[]).find(p=>p.pl==='ig');if(!ig)return;
    const link=String(subParse(r.sub).IG||'').trim(),tk=r.sched[1]||r.posted[1];
    const d=ig.was||ig.d||v.date||'',t=ig.t||v.time||'';
    if(!isUrl(link)&&!(tk&&d&&(d<td||(d===td&&(!t||t<=nt)))))return;   /* belum naik */
    if(!d||d<BAG_FROM)return;                                                   /* video lama: link diisi dalam Published sahaja */
    const rm=get('readymeta',rmKey(r))||{};
    L.push({r,g,k:rmKey(r),acc:ig.a||v.acc||'miracikcit',d,t,link:isUrl(link)?link:'',done:!!rm.bag})})});
  L.sort((a,b)=>(a.d+a.t).localeCompare(b.d+b.t));if(M)M.bag=L;return L}
const bagLeft=()=>bagList().filter(o=>!o.done);
function bagWhen(d,t){const td=ymd(nowMY());return (d===td?'Today':d===addDays(td,-1)?'Yesterday':tpDayLbl(d).replace(/^.*· /,''))+(t?' · '+timeLbl(t):'')}
function bagRow(o){const ig=o.link||'https://www.instagram.com/'+encodeURIComponent(o.acc)+'/reels/';
  return `<div class="bagr${o.done?' d':''}" id="bag-${esc(o.k)}">${accAv(o.acc)}<span class="bagn"><b>${o.r.vid?'VID '+esc(o.r.vid)+' ':''}${esc(o.g.name)}</b><small${o.link?'':' class="l"'}>${esc(bagWhen(o.d,o.t))}${o.link?'':' · opens Reels'}</small></span>`
    +`<button type="button" class="bagb sh" data-act="bagCopy" data-id="${esc(o.k)}" aria-label="Copy Shopee link for ${esc(o.g.name)}">Link</button>`
    +`<a class="bagb ig" href="${esc(ig)}" target="_blank" rel="noopener" aria-label="${o.link?'Open this post on Instagram':'Open @'+esc(o.acc)+' Reels on Instagram'}"><img src="img/pl/ig.webp" alt="" width="22" height="22"></a>`
    +`<button type="button" class="bagt" data-act="bagTick" data-id="${esc(o.k)}" aria-pressed="${o.done}" aria-label="${o.done?'Bag added. Tap to undo':'Mark bag added'}"><i>${o.done?'✓':''}</i></button></div>`}
/* kotak To Post: yang belum dulu (paling lama atas); yang baru ditick hari ni kekal sampai esok supaya Undo senang */
function bagBox(){if(ui.tpCardDay)return '';const td=ymd(nowMY()),L=bagList().filter(o=>!o.done||(get('readymeta',o.k)||{}).bag===td),n=L.filter(o=>!o.done).length;if(!L.length)return '';
  return `<section class="bagbox" id="addbag" aria-label="Add bag on Instagram"><div class="baghd"><img src="img/pl/ig.webp" alt="" width="22" height="22">Add bag<span class="bagct${n?'':' z'}">${n||'✓'}</span></div>${L.map(bagRow).join('')}</section>`}
A.bagCopy=el=>{const o=bagList().find(x=>x.k===el.dataset.id);if(o)copyText(o.g.shopee,'Shopee link copied')};
A.bagTick=el=>{const k=el.dataset.id,rm=get('readymeta',k)||{id:k},on=!rm.bag;save('readymeta',Object.assign({},rm,{id:k,bag:on?ymd(nowMY()):false}));dataBump();render();toast(on?'Bag added ✓':'Undone')};
