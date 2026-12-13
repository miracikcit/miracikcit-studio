/* ---------- PHOTO POST: kanvas (Fasa 3, 11 Dis 2026; Mira lulus lakaran 1 https://claude.ai/artifact/QUHmVS8DhMADggmmbeXjyA, "Bina Fasa 3") ----------
   Skrin Edit carousel = satu slide besar, slide kecil berderet, enam alat di bawah (Text · Photo · Kit · Layout · Colour · Resize) dengan laci.
   Enjin lukis kekal pelay.js (plDraw / plCompose), jadi draf, Download, tiga saiz platform dan Hantar ke To Publish jalan macam biasa.
   Baru di sini:
   - Benda bebas `L.els` (sticker Kit / gambar): seret, cubit dua jari atau tarik pemegang bulat = saiz + pusing, To front, padam. Tulisan pun ada pemegang (saiz + pusing, `l.r`).
   - Setiap gambar baru terus masuk layout `free` (gambar penuh) supaya semua slide dibuka di kanvas. Doodle lama kekal: Layout › Doodle (`deco.noCv`).
   - Saiz 3:4 / 4:5 / 9:16 di atas slide tukar SEMUA slide sekali (pratonton; masa hantar setiap platform tetap dapat saiz sendiri).
   - Kit: Muka Mira (`kit/muka/*.webp`, 18), emoji doodle (`emoji/*.png`), bahan Kit Mira yang Mira Keep (Drive, disalin jadi data dalam slide).
   - Templat: `gsets/phtpl` {status:'tpl', list:[{id,n,th,k,bg,ink,sh,shh,lines,els}]} (paling banyak 10; tulisan jadi contoh samar, font ikut peranan Gaya aku / set bintang,
     gambar dalam slide TAK disimpan, sticker dari app sahaja disimpan). Dikongsi semua device melalui koleksi gsets; bukan set gaya (status 'tpl').
   0 token. Kelas CSS berawalan pc-. */
const PC_TOOLS=[['text','Text','<path d="M5 6V4h14v2M12 4v16M9 20h6"/>'],['photo','Photo','<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 8"/>'],
  ['kit','Kit','<circle cx="12" cy="12" r="8"/><circle cx="9.5" cy="10" r=".8"/><circle cx="14.5" cy="10" r=".8"/><path d="M9 14.5c1.6 1.6 4.4 1.6 6 0"/>'],['layout','Layout','<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 10h18M10 10v11"/>'],
  ['colour','Colour','<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 000 16z" fill="currentColor"/>'],['resize','Resize','<path d="M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6"/>']];
const PC_RATIO=[['3:4','Threads'],['4:5','IG · FB'],['9:16','TikTok']];
const PC_MUKA=['e-senyum','e-gelak','e-teruja','e-terkejut','e-kenyit-mata','e-malu','e-fikir','e-keliru','e-letih','e-sedih','e-marah','e-jeling-geram','p-lambai','p-tunjuk','p-pegang-phone','p-tangan-pinggang','p-angkat-kotak','p-jengket-capai'];
const PC_EMOJI=['hati','dua-hati','hati-berkilau','kilauan','api','tick-hijau','tick-kotak-hijau','ibu-jari','ok','tepuk-tangan','lambai','angkat-tangan','tunjuk-bawah','tunjuk-kanan','finger-heart','tangan-hati','terima-kasih','senyum','senyum-hati','senyum-lega','sengih-besar','sengih-malu','kenyit-mata','mata-bintang','suka-mata-hati','gelak-air-mata','gelak-tutup-mulut','terharu','cium'];
const PC_ADD={s:[110,'Big title'],h:[70,'hand note'],n:[36,'SMALL LABEL']};
const pcIm=()=>{const t=thUi();return t.imgs[t.sel]};
const pcTplDoc=()=>get('gsets','phtpl')||{id:'phtpl',status:'tpl',name:'Photo templates',list:[]};
const pcTpls=()=>(pcTplDoc().list||[]).filter(x=>x&&x.id&&x.k&&PL_LAY[x.k]);

/* setiap gambar tanpa layout dan tanpa doodle = layout free, supaya terus dibuka di kanvas */
const pcPeEdit0=peEdit;
peEdit=function(){const t=thUi(),im=t.imgs[t.sel];
  if(im&&!plOn(im)&&!im.deco.style&&!im.deco.noCv){im.deco.L=plDef('free',im,[]);if(!im.ratio||im.ratio==='asal')im.ratio='4:5'}
  return pcPeEdit0()};
const pcLay0=A.plLay;
A.plLay=el=>{const im=pcIm();if(im)im.deco.noCv=el.dataset.x?0:1;thUi().pcSel=null;pcLay0(el)};
A.plDesel=()=>{const t=thUi();t.plSel=null;t.pcSel=null;render(true)};

/* ---------- skrin ---------- */
function pcDrawer(t,im,L,tool){
  if(tool==='text')return `<div class="pc-dg">${Object.entries(PC_ADD).map(([f,a])=>`<button type="button" class="pc-di" data-act="pcAddT" data-x="${f}"><b style="font:${plFS(f).replace('SZ',f==='n'?'13':'20')}">${f==='s'?'Big title':f==='h'?'Hand note':'SMALL LABEL'}</b><small>＋ ${PL_SLOT[f]}</small></button>`).join('')}</div>
    <textarea class="inp pe-tx" id="plTx" data-plt="1" rows="1" placeholder="One line = one text on the slide">${esc(L.lines.map(x=>x.t||'').join('\n'))}</textarea>
    <p class="meta pc-hint">Tap a text to select it, double tap to type. Use *stars* for italic.</p>`;
  if(tool==='photo')return `<div class="btns pc-btns"><button type="button" class="btn sm" data-act="thPick">${IC.plus}Photo slides</button>${t.imgs.length<10?`<button type="button" class="btn sm" data-act="plAddText">${IC.plus}Text slide</button>`:''}<button type="button" class="btn sm" data-act="pcElPick">${IC.plus}Photo on top</button>${typeof peCarList==='function'&&peCarList().length?`<button type="button" class="btn sm" data-act="peCar">From video</button>`:''}</div>
    <div class="rowh" style="align-items:center;margin:10px 0 2px"><span class="num">Adjust this photo</span><button class="btn sm" data-act="peE0">Reset</button></div>
    ${['b','Bright',-40,40,'c','Contrast',-40,40,'s','Colour',-60,60,'w','Warm / cool',-40,40].reduce((a,v,i,arr)=>i%4?a:a+`<label class="thsl"><span>${arr[i+1]}<b data-v="${v}">${im.e[v]>0?'+':''}${im.e[v]}</b></span><input type="range" min="${arr[i+2]}" max="${arr[i+3]}" step="1" value="${im.e[v]}" data-thsl="${v}"></label>`,'')}
    <p class="meta pc-hint">Double tap a photo in the slide to crop it.</p>`;
  if(tool==='kit'){const k=t.pcKit||'muka',kept=typeof ktItems==='function'?ktItems('ok'):[];
    const tab=(x,l,n)=>`<button type="button" class="pl-chip ${k===x?'on':''}" data-act="pcKit" data-x="${x}">${l} · ${n}</button>`;
    const cell=(src,lab,kit)=>`<button type="button" class="pc-ki" data-act="pcElAdd" data-src="${esc(src)}"${kit?' data-kit="1"':''} aria-label="Add ${esc(lab)}"><img src="${esc(src)}" alt="" loading="lazy"></button>`;
    return `<div class="pl-chips">${tab('muka','Muka Mira',PC_MUKA.length)}${tab('emoji','Emoji doodle',PC_EMOJI.length)}${tab('kit','Kit Mira',kept.length)}</div>
      <div class="pc-kg">${k==='muka'?PC_MUKA.map(n=>cell('kit/muka/'+n+'.webp',n.slice(2))).join(''):k==='emoji'?PC_EMOJI.map(n=>cell('emoji/'+n+'.png',n)).join(''):kept.length?kept.map(o=>cell(blobUrl(o.i.id),'material',1)).join(''):'<p class="meta" style="grid-column:1/-1;margin:6px 0">No kept materials yet. Make some in More › Kit Mira, then tap Keep.</p>'}</div>
      <p class="meta pc-hint">Tap one to put it on the slide, then drag it into place.</p>`}
  if(tool==='layout'){const T=pcTpls();
    return plChips(im)+`<div class="rowh" style="align-items:center;margin:12px 0 6px"><span class="num">My templates · ${T.length}</span><button type="button" class="btn sm" data-act="pcTplSave">Save this slide</button></div>
      ${T.length?`<div class="pc-tg">${T.map(x=>`<span class="pc-tp"><button type="button" data-act="pcTplUse" data-id="${esc(x.id)}">${x.th?`<img src="${esc(x.th)}" alt="">`:'<i></i>'}<b>${esc(x.n||'Template')}</b></button><button type="button" class="pc-tx" data-act="pcTplDel" data-id="${esc(x.id)}" aria-label="Delete template ${esc(x.n||'')}">×</button></span>`).join('')}</div>`:'<p class="meta" style="margin:0">Save a slide you like. Its fonts, colours and text places come back here, on every device.</p>'}`}
  if(tool==='colour'){const sl=(f,lab,v,min,max)=>`<label class="thsl"><span>${lab}<b id="plV_${f}">${v}%</b></span><input type="range" min="${min}" max="${max}" step="1" value="${v}" data-pls="${f}"></label>`;
    return `<div class="pl-tools" style="margin-top:0">${plFull(L)?sl('sh','Shadow',L.sh??80,0,100)+sl('shh','Shadow height',L.shh??55,10,100):`<span class="num">Background</span>${PL_BG.map(c=>`<button type="button" class="pl-sw ${L.bg===c?'on':''}" style="background:${c}" data-act="plBg" data-x="${c}" aria-label="Background ${c}"></button>`).join('')}`}</div>${plGayaHtml()}`}
  return `<p class="meta" style="margin:0 0 10px">One design, three sizes. The buttons above the slide change every slide together. When you send it, each platform still gets its own size.</p>
    <div class="btns pc-btns"><button class="btn sm" data-act="peDl" data-x="">${peDlLab('edit')}</button></div>`}
function pcEdit(t,im){const L=im.deco.L,k=plRatio(im),n=t.imgs.length,cur=im.ratio&&im.ratio!=='asal'?im.ratio:'4:5';L.els=L.els||[];
  if(t.plSel!=null&&!L.lines[t.plSel])t.plSel=null;if(t.pcSel!=null&&!L.els[t.pcSel])t.pcSel=null;
  const l=t.plSel!=null?L.lines[t.plSel]:null,el=t.pcSel!=null?L.els[t.pcSel]:null,crop=t.plCrop!=null?L.cells[t.plCrop]:null,tool=t.pcTool||'text';
  plReady(im).then(()=>plPaint());requestAnimationFrame(plPaint);
  const ctx=crop?`<div class="pl-tools"><label class="thsl"><span>Size<b id="plV_z">${Math.round((crop.z||1)*100)}%</b></span><input type="range" min="30" max="400" step="1" value="${Math.round((crop.z||1)*100)}" data-pls="z"></label></div><div class="pl-tools"><button class="btn sm" data-act="plCellPick">${IC.up}Change photo</button><span class="meta">Drag to move, pinch to zoom.</span></div>`
    :l?`<div class="pl-tools">${Object.keys(PL_F).map(x=>`<button type="button" class="pl-chip ${l.f===x?'on':''}" data-act="plFont" data-x="${x}" style="font:${plFS(x).replace('SZ','15')}">${x==='s'?'Title':x==='h'?'Hand':'Small'}</button>`).join('')}<button class="btn sm" data-act="plSz" data-x="-" aria-label="Smaller">A−</button><button class="btn sm" data-act="plSz" data-x="+" aria-label="Bigger">A+</button></div>
      <div class="pl-tools">${PL_INK.map(c=>`<button type="button" class="pl-sw ${(l.c||'')===c?'on':''}" style="background:${c}" data-act="plInk" data-x="${c}" aria-label="Colour ${c}"></button>`).join('')}<button class="btn sm" data-act="plInk" data-x="">Auto</button>${l.r?`<button class="btn sm" data-act="pcStraight">Straighten</button>`:''}<button class="btn icon sm bad" data-act="plDelL" aria-label="Delete this text">${IC.trash}</button><button class="btn sm" data-act="plDesel">Done</button></div>`
    :el?`<div class="pl-tools"><button class="btn sm" data-act="pcElSz" data-x="-" aria-label="Smaller">−</button><button class="btn sm" data-act="pcElSz" data-x="+" aria-label="Bigger">＋</button>${el.r?`<button class="btn sm" data-act="pcStraight">Straighten</button>`:''}<button class="btn sm" data-act="pcElFront">To front</button><button class="btn icon sm bad" data-act="pcElDel" aria-label="Delete this item">${IC.trash}</button><button class="btn sm" data-act="plDesel">Done</button></div>`:'';
  return `<div class="card big glass pe-ed pl-ed pc">
    <div class="pc-bar"><button class="btn sm" data-act="plUndo">Undo</button><button class="btn sm" data-act="plRedo">Redo</button><span class="pc-ttl">Slide ${t.sel+1} / ${n}</span><button class="btn sm" data-act="pcTplSave">Save template</button></div>
    <div class="pc-rs" role="group" aria-label="Size for all slides">${PC_RATIO.map(r=>`<button type="button" class="${cur===r[0]?'on':''}" data-act="pcRatio" data-x="${r[0]}">${r[0]} · ${r[1]}</button>`).join('')}</div>
    <div class="pl-stage" style="aspect-ratio:${k};width:min(100%,calc(46vh*${k.toFixed(4)}))"><canvas id="plCv"></canvas><div id="plOv"><i class="pc-safe" hidden></i><i class="pl-gv" hidden></i><i class="pl-gh" hidden></i><i class="pl-sel" hidden></i><i class="pl-csel" hidden></i><b class="pc-hd" hidden aria-hidden="true"></b></div>
      ${crop?`<div class="pl-crop"><button type="button" class="${crop.m==='full'?'on':''}" data-act="plCropM" data-x="full">Show all</button><button type="button" class="${crop.m!=='full'?'on':''}" data-act="plCropM" data-x="fill">Fill frame</button><button type="button" class="k" data-act="plCropDone">Done</button></div>`:''}
      <button class="btn icon sm bad pe-del" data-act="thDelImg" aria-label="Delete this slide">${IC.trash}</button></div>
    <div class="thrail pe-rail pl-rail">${t.imgs.map((x,i)=>`<button class="thth ${i===t.sel?'on':''}" data-act="thSel" data-x="${i}" aria-label="Slide ${i+1}">${plThumb(x)}</button>`).join('')}${n<10?`<button class="thth add" data-act="plAddText" aria-label="Add a text slide">${IC.plus}</button>`:''}${n>1?`<button class="btn sm" data-act="plMove" data-x="-1" aria-label="Move slide left"${t.sel?'':' disabled'}>‹</button><button class="btn sm" data-act="plMove" data-x="1" aria-label="Move slide right"${t.sel<n-1?'':' disabled'}>›</button>`:''}</div>
    ${plFixBox(t)}
    ${ctx}
    <div class="pc-tools" role="tablist" aria-label="Tools">${PC_TOOLS.map(x=>`<button type="button" role="tab" aria-selected="${tool===x[0]}" class="${tool===x[0]?'on':''}" data-act="pcTool" data-x="${x[0]}"><svg viewBox="0 0 24 24" aria-hidden="true">${x[2]}</svg>${x[1]}</button>`).join('')}</div>
    <div class="pc-drawer">${pcDrawer(t,im,L,tool)}</div>
    <div class="pe-act"><button class="btn" data-act="peDl" data-x="">${peDlLab('edit')}</button><button class="btn solid tab" data-act="peStep" data-x="3">Next: captions</button></div></div>`}
const plEdit=pcEdit;   /* 13 Dis: versi lama dalam pelay.js dibuang */

/* ---------- alat ---------- */
A.pcTool=el=>{const t=thUi();t.pcTool=el.dataset.x;render(true)};
A.pcKit=el=>{thUi().pcKit=el.dataset.x;render(true)};
A.pcRatio=el=>{const t=thUi(),r=el.dataset.x;if(!PC_RATIO.some(x=>x[0]===r))return;t.imgs.forEach(x=>{x.ratio=r;x.F={}});t.plCrop=null;thDirty();render(true);toast((t.imgs.length>1?'All '+t.imgs.length+' slides are':'Slide is')+' now '+r)};
A.pcAddT=el=>{const t=thUi(),L=plL(),f=el.dataset.x,a=PC_ADD[f];if(!L||!a)return;plSnap();L.lines.push({t:'',f,sz:a[0],x:.5,y:.5,al:'c',m:1,ph:a[1]});const i=L.lines.length-1;t.plSel=i;t.pcSel=null;thDirty();render(true);
  setTimeout(()=>{const im=pcIm();if(ui.view==='threads'&&im&&im._pl&&im._pl.lines[i]&&thUi().plSel===i)plEditStart(i)},260)};
A.pcStraight=()=>{const t=thUi(),L=plL();if(!L)return;const o=t.pcSel!=null?L.els[t.pcSel]:t.plSel!=null?L.lines[t.plSel]:null;if(!o)return;plSnap();o.r=0;thDirty();render(true)};
/* benda bebas */
function pcElPush(src,a,im0){const t=thUi(),L=plL();if(!L)return;if(im0&&pcIm()!==im0)return toast('Slide changed while the picture was loading. Tap it again');L.els=L.els||[];if(L.els.length>=12)return toast('12 items is the most for one slide');if(t.plEdit!=null){t.plEdit=null;document.querySelectorAll('.pl-in').forEach(n=>n.remove())}plSnap();
  L.els.push({src,x:.5,y:.5,w:a>1.2?.26:.32,a:Math.max(.2,Math.min(5,a||1)),r:0});t.pcSel=L.els.length-1;t.plSel=null;t.plCrop=null;thDirty();render(true)}
const pcLoad=src=>new Promise((res,rej)=>{const m=new Image();m.onload=()=>res(m);m.onerror=rej;m.src=src});
/* gambar luar (Drive / fail phone) dikecilkan dan disimpan DALAM slide sebagai data, supaya draf dan eksport tak bergantung pada pautan */
function pcData(m,max,png){const k=Math.min(1,max/Math.max(m.naturalWidth,m.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(m.naturalWidth*k));c.height=Math.max(1,Math.round(m.naturalHeight*k));c.getContext('2d').drawImage(m,0,0,c.width,c.height);return c.toDataURL(png?'image/png':'image/jpeg',.86)}
A.pcElAdd=async el=>{const src=el.dataset.src,im0=pcIm();if(!src||el.dataset.busy)return;el.dataset.busy='1';
  try{if(el.dataset.kit){const b=await (await fetch(src)).blob(),u=URL.createObjectURL(b);try{const m=await pcLoad(u);pcElPush(pcData(m,560,true),m.naturalHeight/m.naturalWidth,im0)}finally{URL.revokeObjectURL(u)}}
    else{const m=await pcLoad(src);pcElPush(src,m.naturalHeight/m.naturalWidth,im0)}}
  catch(e){toast('Could not load that picture. Check the internet and try again')}finally{delete el.dataset.busy}};
A.pcElPick=()=>{const im0=pcIm();pickFile('image/*',async f=>{const u=URL.createObjectURL(f);try{const m=await pcLoad(u);pcElPush(pcData(m,900,/png|webp/i.test(f.type)),m.naturalHeight/m.naturalWidth,im0)}catch(e){toast('Could not open that photo')}finally{URL.revokeObjectURL(u)}},false)};
A.pcElDel=()=>{const t=thUi(),L=plL();if(!L||t.pcSel==null||!L.els[t.pcSel])return;plSnap();L.els.splice(t.pcSel,1);t.pcSel=null;thDirty();render(true)};
A.pcElFront=()=>{const t=thUi(),L=plL();if(!L||t.pcSel==null||!L.els[t.pcSel])return;plSnap();L.els.push(L.els.splice(t.pcSel,1)[0]);t.pcSel=L.els.length-1;thDirty();render(true)};
A.pcElSz=el=>{const t=thUi(),L=plL(),o=L&&t.pcSel!=null&&L.els[t.pcSel];if(!o)return;plSnap();o.w=Math.max(.05,Math.min(1.6,o.w*(el.dataset.x==='+'?1.12:1/1.12)));thDirty();plPaint()};

/* pemegang bulat: jarak dari tengah = saiz, sudut = pusing (lurus semula bila hampir 0) */
let pcH=null;
document.addEventListener('pointerdown',e=>{const hd=e.target&&e.target.closest&&e.target.closest('.pc-hd');if(!hd||!ui.th)return;const t=thUi(),im=t.imgs[t.sel],cv=$('#plCv');if(!plOn(im)||!cv||!im._pl)return;
  const L=im.deco.L,isEl=t.pcSel!=null,o=isEl?(L.els||[])[t.pcSel]:L.lines[t.plSel],b=isEl?im._pl.els[t.pcSel]:im._pl.lines[t.plSel];if(!o||!b)return;e.preventDefault();e.stopPropagation();
  const k=plRatio(im),c={x:b.x+b.w/2,y:b.y+b.h/2},p=plFrac(e,cv),vx=p.x-c.x,vy=(p.y-c.y)/k;plSnap();window.plHold=true;
  pcH={id:e.pointerId,hd,o,isEl,c,k,cv,d0:Math.hypot(vx,vy)||.01,a0:Math.atan2(vy,vx),s0:isEl?o.w:o.sz,r0:o.r||0,moved:0,raf:0};try{hd.setPointerCapture(e.pointerId)}catch(_){}},{passive:false});
document.addEventListener('pointermove',e=>{const h=pcH;if(!h||e.pointerId!==h.id)return;if(e.cancelable)e.preventDefault();const p=plFrac(e,h.cv),vx=p.x-h.c.x,vy=(p.y-h.c.y)/h.k,z=Math.hypot(vx,vy)/h.d0;
  if(h.isEl)h.o.w=Math.max(.05,Math.min(1.6,h.s0*z));else h.o.sz=Math.max(16,Math.min(260,Math.round(h.s0*z)));
  let r=h.r0+(Math.atan2(vy,vx)-h.a0)*180/Math.PI;r=((r+540)%360)-180;h.o.r=Math.abs(r)<4?0:Math.round(r);h.moved=1;if(!h.raf)h.raf=requestAnimationFrame(()=>{h.raf=0;plPaint()})},{passive:false});
function pcHEnd(e){const h=pcH;if(!h||(e&&e.pointerId!==h.id))return;pcH=null;window.plHold=false;cancelAnimationFrame(h.raf);const t=thUi();if(h.moved)thDirty();else if(t.plU&&t.plU.length)t.plU.pop();render(true)}
['pointerup','pointercancel'].forEach(k=>document.addEventListener(k,pcHEnd));
document.addEventListener('touchmove',e=>{if(pcH&&e.cancelable)e.preventDefault()},{capture:true,passive:false});

/* ---------- templat ---------- */
const pcSrcOk=s=>/^(kit\/muka\/[a-z-]+\.webp|emoji\/[a-z-]+\.png)$/.test(String(s||''));
function pcTplPut(list){const d=Object.assign({},pcTplDoc(),{status:'tpl',list});if(JSON.stringify(d).length>40000)return false;save('gsets',d,true);return true}   /* satu doc = satu sel Sheet (had ~49,000 aksara) */
A.pcTplSave=()=>{const t=thUi(),im=pcIm(),L=plL();if(!L||!im)return;if(typeof DB!=='undefined'&&DB&&S.settings===null)return toast('Still loading. Try again in a moment');
  const list=pcTpls(),num=v=>+(+v).toFixed(4);if(list.length>=10)return toast('10 templates is the most. Delete one in Layout first');
  let th='';try{th=plCompose(im,96).toDataURL('image/jpeg',.5)}catch(e){}   /* dilukis semula kecil (bukan salin #plCv, yang mungkin belum siap dilukis) */
  const base=PL_LAY[L.k]||'Template',n=base+' '+(list.filter(x=>String(x.n||'').indexOf(base+' ')===0).length+1);
  list.unshift({id:'t'+uid(),n,th,k:L.k,bg:L.bg||'',ink:L.ink||'',sh:L.sh??80,shh:L.shh??55,
    lines:L.lines.filter(l=>String(l.t||'').trim()||l.ph).slice(0,10).map(l=>({f:l.f,sz:Math.round(l.sz),x:num(l.x),y:num(l.y),al:l.al||'c',c:l.c||'',r:l.r||0,m:l.m?1:0,ph:String(l.t||l.ph||'text').replace(/\*/g,'').slice(0,40)})),
    els:(L.els||[]).filter(e=>pcSrcOk(e.src)).slice(0,12).map(e=>({src:e.src,x:num(e.x),y:num(e.y),w:num(e.w),a:num(e.a||1),r:e.r||0}))});
  if(!pcTplPut(list))return toast('Templates are full. Delete one in Layout first');t.pcTool='layout';render(true);toast('Saved as "'+n+'". Find it in Saved')};
function pcTplApply(id){const T=pcTpls().find(x=>x.id===id),t=thUi(),im=pcIm();if(!T||!im)return false;const old=im.deco.L||{},G=plGaya();plSnap();
  im.deco.L={k:T.k,lines:(T.lines||[]).map((l,i)=>({t:(old.lines&&old.lines[i]&&old.lines[i].t)||'',f:PL_F[l.f]?l.f:'n',sz:+l.sz||40,x:+l.x||.5,y:+l.y||.5,al:l.al==='l'?'l':'c',c:l.c||'',r:+l.r||0,m:l.m?1:0,ph:l.ph||'text'})),
    cells:old.cells&&old.cells.length?old.cells:[{m:'fill',z:1,px:0,py:0}],sh:T.sh??80,shh:T.shh??55,bg:T.bg||old.bg||G.bg,ink:T.ink||old.ink||G.ink,blank:old.blank?1:0,els:(T.els||[]).filter(e=>pcSrcOk(e.src)).map(e=>Object.assign({},e))};
  im.deco.noCv=0;if(!im.ratio||im.ratio==='asal')im.ratio='4:5';t.plSel=null;t.pcSel=null;t.plCrop=null;t.plEdit=null;thDirty();return true}
A.pcTplUse=el=>{if(pcTplApply(el.dataset.id)){render(true);toast('Template applied. Double tap a text to type')}};
A.pcTplDel=el=>{const id=el.dataset.id,T=pcTpls().find(x=>x.id===id);if(!T)return;confirmBox('Delete template "'+(T.n||'Template')+'"? Slides already made with it stay as they are.',()=>{closeModal();pcTplPut(pcTpls().filter(x=>x.id!==id));render(true);toast('Template deleted')},'Yes, delete')};
/* senarai Photo post: mula post baru dari templat (satu slide teks kosong + templat) atau dari video */
A.pcTplNew=()=>{const T=pcTpls();if(!T.length)return;modal(`<h2>My templates</h2><p class="meta" style="margin:0 0 10px">Starts a new post with one slide in that style. Add your photos after.</p><div class="pc-tg">${T.map(x=>`<span class="pc-tp"><button type="button" data-act="pcTplGo" data-id="${esc(x.id)}">${x.th?`<img src="${esc(x.th)}" alt="">`:'<i></i>'}<b>${esc(x.n||'Template')}</b></button></span>`).join('')}</div><div class="btns" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-act="closeModal">Close</button></div>`,TAB.threads.c)};
A.pcTplGo=async el=>{const id=el.dataset.id;closeModal();await A.pp2New();const t=thUi();A.plAddText();let n=0;const iv=setInterval(()=>{if(ui.th!==t||++n>60){clearInterval(iv);return}if(t.imgs.length&&plOn(t.imgs[0])){clearInterval(iv);if(pcTplApply(id)){t.plU=[];render(true)}}},50)};
A.pcCarNew=async()=>{await A.pp2New();A.peCar()};
