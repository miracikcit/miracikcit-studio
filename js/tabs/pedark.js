/* ---------- PHOTO: SATU editor gambar gelap (Fasa 5 A, 11 Dis 2026; Mira lulus lakaran https://claude.ai/artifact/TGSvti5eRrgtuq71AWjuMe) ----------
   Mira (11 Dis): "Kanvas gambar ni bukan gantikan Photo Editor ke?" Editor 4 langkah lama (Photos · Edit · Captions · Post) DIBUANG dari skrin.
   - + New post = terus editor gelap dengan kertas kosong (tiada senarai pilihan). Rupa macam Editor video: rel ikon kiri + nama kecil
     (Paper · Text · Kit · Photo · Size · Saved), Undo / Redo / Back / DONE kanan, jalur slide, kotak pilihan besar di bawah yang bertukar
     jadi butang benda dipilih (tukar ayat, saiz, warna, ke depan, buang).
   - Blank = Paper; My template = Saved; From video = Photo › From video; One sentence = ✦ dalam Text (Low).
   - DONE (t.step 3 / 4) = skrin Send to: tick Threads / Instagram / Facebook / TikTok / Story, saiz ikut tempat, kemudian caption + Hantar ke To Publish (kod lama).
   - Enjin lukis, sentuhan dan templat kekal pelay.js + pecanvas.js (pcEdit tak dipakai lagi di skrin, fungsi alatnya dipakai). GAMBAR SAHAJA, tiada video.
   - Draf lama yang masih guna doodle lama (deco.style) = butang "Edit it here" (tukar ke kanvas). Kelas CSS pd-. 0 token kecuali ✦. */
const PD_TOOLS=[['paper','Paper','<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/>'],['text','Text','<path d="M5 6V4h14v2M12 4v16M9 20h6"/>'],
  ['kit','Kit','<circle cx="12" cy="12" r="8"/><circle cx="9.5" cy="10" r=".8"/><circle cx="14.5" cy="10" r=".8"/><path d="M9 14.5c1.6 1.6 4.4 1.6 6 0"/>'],
  ['photo','Photo','<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 8"/>'],
  ['size','Size','<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M3 8v8M21 8v8"/>'],
  ['saved','Saved','<path d="M12 3.5l2.5 5.3 5.8.7-4.3 4 1.1 5.8L12 16.4l-5.1 2.9 1.1-5.8-4.3-4 5.8-.7z"/>']];
const PD_PAPER=['#ffffff','#f1ede6','#e9dfd3','#f6e3a1','#f4d9de','#f3c9cf','#dfe6dc','#cfe3d4','#d5ddf0','#1d1b22'];
const PD_DEST=[['th','Threads','3:4'],['ig','Instagram','4:5'],['fb','Facebook','4:5'],['tt','TikTok','9:16'],['st','Story','9:16']];
const pdSvg=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const pdDark=c=>/^#(1|2|3)/i.test(c||'');
const pdRatioNow=t=>{const r=(t.imgs[0]||{}).ratio;return r&&r!=='asal'?r:'4:5'};

/* kertas kosong baru (sama macam plAddText, tapi dengan warna kertas dan saiz slide semasa) */
function pdAddPaper(bg){const t=thUi();if(t.imgs.length>=10)return toast('10 slides is the most');if(t._pdBusy)return;t._pdBusy=1;const r=pdRatioNow(t),c=document.createElement('canvas');c.width=1080;c.height=1350;const x=c.getContext('2d');x.fillStyle=bg||plGaya().bg;x.fillRect(0,0,1080,1350);
  c.toBlob(b=>{t._pdBusy=0;if(ui.th!==t)return;thAddImgs([new File([b],'paper.png',{type:'image/png'})]);const im=t.imgs[t.imgs.length-1];if(!im)return;im.pre='asli';im.e=Object.assign({},TH_PRE.asli);im.ratio=r;im.deco.t='';
    im.deco.L=plDef('text',im);im.deco.L.blank=1;im.deco.L.lines=[];if(bg){im.deco.L.bg=bg;im.deco.L.ink=pdDark(bg)?'#ffffff':'#1d1b22'}t.sel=t.imgs.length-1;t.step=2;t.plSel=null;t.pcSel=null;thDirty();render(true)},'image/png')}

/* ---------- kotak pilihan bawah ---------- */
function pdTool(t,im,L,tool){
  if(tool==='paper'){const cur=L&&L.blank?L.bg:'';
    return `<p class="pd-h">${L&&L.blank?'Paper colour for this slide':'Tap a paper to add a blank slide'}</p><div class="pd-g5">${PD_PAPER.map(c=>`<button type="button" class="pd-pp${cur===c?' on':''}" style="background:${c}" data-act="pdPaper" data-x="${c}" aria-label="Paper ${c}"></button>`).join('')}</div>
      <button type="button" class="pd-row" data-act="pdPaperNew"><span>New blank slide</span>${IC.plus}</button>`}
  if(tool==='text')return `<button type="button" class="pd-row ai${t.pdAi?' on':''}" data-act="pdAi"><span>✦ One sentence<small>Type one idea, Claude makes the slides</small></span><em class="pd-lv">Low</em></button>
    ${t.pdAi?`<div class="pd-sub">${plMakeBox(t)}${typeof plFixBox==='function'&&t.imgs.length>1?plFixBox(t):''}</div>`:''}
    ${Object.entries(PC_ADD).map(([f,a])=>`<button type="button" class="pd-row" data-act="pcAddT" data-x="${f}"><span style="font:${plFS(f).replace('SZ',f==='n'?'13':'21')}">${f==='s'?'Big title':f==='h'?'Hand note':'SMALL LABEL'}</span>${IC.plus}</button>`).join('')}
    <button type="button" class="pd-row" data-act="pdStyle"><span>My style<small>${typeof gsStarId==='function'&&gsStarId()?(gsPlOff()?'Off style · tap to go back to ★ ':'★ ')+esc(gsName(gsStarId())):'Pick a ★ set in Gaya › Set'}</small></span>${typeof gsPlOff==='function'&&gsPlOff()?'<i class="pl-dot" aria-label="Off style"></i>':''}</button>`;
  if(tool==='kit'){const k=t.pcKit||'muka',kept=typeof ktItems==='function'?ktItems('ok'):[];
    const tab=(x,l,n)=>`<button type="button" class="pd-chip${k===x?' on':''}" data-act="pcKit" data-x="${x}">${l} · ${n}</button>`;
    const cell=(src,lab,kit)=>`<button type="button" class="pd-ki" data-act="pcElAdd" data-src="${esc(src)}"${kit?' data-kit="1"':''} aria-label="Add ${esc(lab)}"><img src="${esc(src)}" alt="" loading="lazy"></button>`;
    return `<div class="pd-chips">${tab('muka','Muka Mira',PC_MUKA.length)}${tab('emoji','Emoji doodle',PC_EMOJI.length)}${tab('kit','Kit Mira',kept.length)}</div>
      <div class="pd-g4">${k==='muka'?PC_MUKA.map(n=>cell('kit/muka/'+n+'.webp',n.slice(2))).join(''):k==='emoji'?PC_EMOJI.map(n=>cell('emoji/'+n+'.png',n)).join(''):kept.length?kept.map(o=>cell(blobUrl(o.i.id),'material',1)).join(''):'<p class="pd-h" style="grid-column:1/-1">No kept materials yet. Make some in More › Kit Mira, then tap Keep.</p>'}</div>`}
  if(tool==='photo'){const vid=typeof peCarList==='function'&&peCarList().length,pt=vid&&t.pdPt==='vid'?'vid':'ph';
    const chips=vid?`<div class="pd-chips"><button type="button" class="pd-chip${pt==='ph'?' on':''}" data-act="pdPt" data-x="ph">Photos</button><button type="button" class="pd-chip${pt==='vid'?' on':''}" data-act="pdPt" data-x="vid">From video</button></div>`:'';
    if(pt==='vid')return chips+`<button type="button" class="pd-row" data-act="peCar"><span>Choose pictures from my videos<small>They come in as new slides</small></span>${IC.plus}</button>`;
    const ph=L&&!L.blank&&L.k!=='text';
    return chips+`<button type="button" class="pd-row" data-act="thPick"><span>Add photo slides<small>Up to 10 slides</small></span>${IC.plus}</button>
      <button type="button" class="pd-row" data-act="pcElPick"><span>Photo on top<small>A small photo you can drag on this slide</small></span>${IC.plus}</button>
      ${L?`<p class="pd-h">Layout</p>${plChips(im).replace(/<button[^>]*data-x=""[^>]*>Doodle<\/button>/,'').replace(/pl-chips/,'pd-chips pd-lay').replace(/pl-chip/g,'pd-chip')}`:''}
      ${ph?`<p class="pd-h">Adjust this photo <button type="button" class="pd-mini" data-act="peE0">Reset</button></p>${['b','Bright',-40,40,'c','Contrast',-40,40,'s','Colour',-60,60,'w','Warm / cool',-40,40].reduce((a,v,i,arr)=>i%4?a:a+`<label class="thsl pd-sl"><span>${arr[i+1]}<b data-v="${v}">${im.e[v]>0?'+':''}${im.e[v]}</b></span><input type="range" min="${arr[i+2]}" max="${arr[i+3]}" step="1" value="${im.e[v]}" data-thsl="${v}"></label>`,'')}
        ${plFull(L)?`<label class="thsl pd-sl"><span>Text shadow<b id="plV_sh">${L.sh??80}%</b></span><input type="range" min="0" max="100" step="1" value="${L.sh??80}" data-pls="sh"></label>`:''}<p class="pd-h">Double tap the photo to crop it.</p>`:''}`}
  if(tool==='size'){const cur=pdRatioNow(t);
    return `<div class="pd-sz">${[['3:4','Threads'],['4:5','IG · FB'],['9:16','TikTok · Story']].map(r=>`<button type="button" class="${cur===r[0]?'on':''}" data-act="pcRatio" data-x="${r[0]}"><i style="aspect-ratio:${r[0].replace(':','/')}"></i><b>${r[0]}</b><small>${r[1]}</small></button>`).join('')}</div>
      <p class="pd-h">Changes every slide. When you tap DONE, each place still gets its own size.</p>`}
  const T=pcTpls();   /* saved */
  return `<div class="pd-g4">${T.map(x=>`<span class="pd-tp"><button type="button" data-act="pcTplUse" data-id="${esc(x.id)}">${x.th?`<img src="${esc(x.th)}" alt="">`:'<i></i>'}<b>${esc(x.n||'Template')}</b></button><button type="button" class="pd-tx" data-act="pcTplDel" data-id="${esc(x.id)}" aria-label="Delete template ${esc(x.n||'')}">×</button></span>`).join('')}
    <button type="button" class="pd-tp pd-tadd" data-act="pcTplSave"><i>${IC.plus}</i><b>Save this slide</b></button></div>`}

/* benda dipilih = kotak bertukar jadi butang benda tu */
function pdSel(t,im,L){const l=t.plSel!=null?L.lines[t.plSel]:null,el=t.pcSel!=null?(L.els||[])[t.pcSel]:null,crop=t.plCrop!=null?L.cells[t.plCrop]:null;
  if(crop)return `<p class="pd-h">Photo in this slide</p><label class="thsl pd-sl"><span>Size<b id="plV_z">${Math.round((crop.z||1)*100)}%</b></span><input type="range" min="30" max="400" step="1" value="${Math.round((crop.z||1)*100)}" data-pls="z"></label>
    <div class="pd-acts"><button type="button" data-act="plCellPick">${IC.up}<small>Change</small></button><button type="button" class="ok" data-act="plCropDone">✓<small>Done</small></button></div>`;
  if(l)return `<input class="pd-in" id="pdTx" data-pdl="1" value="${esc(l.t||'')}" placeholder="Type here" enterkeyhint="done" aria-label="Text">
    <div class="pd-chips">${Object.keys(PL_F).map(x=>`<button type="button" class="pd-chip${l.f===x?' on':''}" data-act="plFont" data-x="${x}" style="font:${plFS(x).replace('SZ','15')}">${x==='s'?'Title':x==='h'?'Hand':'Small'}</button>`).join('')}</div>
    <div class="pd-sw">${PL_INK.map(c=>`<button type="button" class="${(l.c||'')===c?'on':''}" style="background:${c}" data-act="plInk" data-x="${c}" aria-label="Colour ${c}"></button>`).join('')}<button type="button" class="pd-auto${l.c?'':' on'}" data-act="plInk" data-x="">Auto</button></div>
    <div class="pd-acts"><button type="button" data-act="pdHl"${l.hl?' class="on"':''} aria-pressed="${!!l.hl}">✦<small>Highlight</small></button><button type="button" data-act="plSz" data-x="-" aria-label="Smaller">A−<small>Smaller</small></button><button type="button" data-act="plSz" data-x="+" aria-label="Bigger">A+<small>Bigger</small></button>${l.r?`<button type="button" data-act="pcStraight">⟲<small>Straight</small></button>`:''}<button type="button" class="bad" data-act="plDelL">${IC.trash}<small>Delete</small></button><button type="button" class="ok" data-act="plDesel">✓<small>Done</small></button></div>`;
  if(el)return `<p class="pd-h">Drag it on the slide. Pinch or pull the round dot to resize and turn.</p>
    <div class="pd-acts"><button type="button" data-act="pcElSz" data-x="-" aria-label="Smaller">−<small>Smaller</small></button><button type="button" data-act="pcElSz" data-x="+" aria-label="Bigger">＋<small>Bigger</small></button>${el.r?`<button type="button" data-act="pcStraight">⟲<small>Straight</small></button>`:''}<button type="button" data-act="pcElFront">⧉<small>To front</small></button><button type="button" class="bad" data-act="pcElDel">${IC.trash}<small>Delete</small></button><button type="button" class="ok" data-act="plDesel">✓<small>Done</small></button></div>`;
  return ''}

/* ---------- skrin editor ---------- */
function pdView(t){
  if(!t.imgs.length){if(t.pdNew){if(!t._pdMk){t._pdMk=1;setTimeout(()=>pdAddPaper(''),0)}return `<div class="pd"><div class="pd-wait"><i class="spin"></i></div></div>`}
    return `<div class="pd" role="dialog" aria-label="Photo editor"><div class="pd-top"><div></div><div class="pd-stage"><p class="pd-h">No slides. Add paper or photos below.</p></div><div class="pd-side"><span class="sp"></span><button type="button" class="pd-back" data-act="pp2Back">Back</button></div></div>
      <div class="pd-pick">${pdTool(t,null,null,'paper')}${pdTool(t,null,null,'photo')}</div></div>`}
  t._pdMk=0;t.pdNew=0;if(t.step<2)t.step=2;t.sel=Math.max(0,Math.min(t.sel,t.imgs.length-1));
  const im0=t.imgs[t.sel];if(im0&&!plOn(im0)&&!im0.deco.style&&!im0.deco.noCv){im0.deco.L=plDef('free',im0,[]);if(!im0.ratio||im0.ratio==='asal')im0.ratio=t.imgs.length>1?pdRatioNow(t):'4:5'}   /* gambar biasa (upload, From video) = terus kanvas, macam pecanvas */
  const im=t.imgs[t.sel],on=plOn(im),L=on?im.deco.L:null,n=t.imgs.length,tool=t.pdTool||'text';
  if(L){L.els=L.els||[];if(t.plSel!=null&&!L.lines[t.plSel])t.plSel=null;if(t.pcSel!=null&&!L.els[t.pcSel])t.pcSel=null}
  const k=on?plRatio(im):.8,crop=L&&t.plCrop!=null?L.cells[t.plCrop]:null,sel=L?pdSel(t,im,L):'';
  if(on){plReady(im).then(()=>plPaint());requestAnimationFrame(plPaint)}
  const stage=on?`<div class="pl-stage pd-cv" style="aspect-ratio:${k};width:min(100%,calc((var(--pdh) - 16px) * ${k.toFixed(4)}))"><canvas id="plCv"></canvas><div id="plOv"><i class="pc-safe" hidden></i><i class="pl-gv" hidden></i><i class="pl-gh" hidden></i><i class="pl-sel" hidden></i><i class="pl-csel" hidden></i><b class="pc-hd" hidden aria-hidden="true"></b></div>
      ${crop?`<div class="pl-crop"><button type="button" class="${crop.m==='full'?'on':''}" data-act="plCropM" data-x="full">Show all</button><button type="button" class="${crop.m!=='full'?'on':''}" data-act="plCropM" data-x="fill">Fill frame</button><button type="button" class="k" data-act="plCropDone">Done</button></div>`:''}</div>`
    :`<div class="pd-cv pd-old" style="aspect-ratio:${im.ratio&&im.ratio!=='asal'?im.ratio.replace(':','/'):'4/5'}">${plThumb(im)}</div>`;
  const pick=!on?`<p class="pd-h">This slide uses the old doodle style.</p><button type="button" class="pd-row" data-act="pdConv"><span>Edit it here<small>Keeps the photo, the old doodle is removed</small></span>${IC.next}</button>`
    :sel||pdTool(t,im,L,tool);
  return `<div class="pd" role="dialog" aria-label="Photo editor">
    <div class="pd-top">
      <div class="pd-rail" role="tablist" aria-label="Tools">${PD_TOOLS.map(x=>`<button type="button" role="tab" aria-selected="${tool===x[0]&&!sel}" class="${tool===x[0]&&!sel?'on':''}" data-act="pdTool" data-x="${x[0]}">${pdSvg(x[2])}<small>${x[1]}</small></button>`).join('')}</div>
      <div class="pd-stage" ${on?'':'data-act="pdNop"'}>${stage}</div>
      <div class="pd-side"><button type="button" data-act="plUndo" aria-label="Undo"${t.plU&&t.plU.length?'':' disabled'}>${pdSvg('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>')}</button><button type="button" data-act="plRedo" aria-label="Redo"${t.plR&&t.plR.length?'':' disabled'}>${pdSvg('<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 000 12h3"/>')}</button>
        <span class="sp"></span><button type="button" class="pd-back" data-act="pp2Back">Back</button><button type="button" class="pd-done" data-act="pdDone">DONE</button></div>
    </div>
    <div class="pd-strip">${t.imgs.map((x,i)=>`<button type="button" class="pd-th${i===t.sel?' on':''}" data-act="thSel" data-x="${i}" aria-label="Slide ${i+1}">${plThumb(x)}<b>${i+1}</b></button>`).join('')}${n<10?`<button type="button" class="pd-th add" data-act="pdPaperNew" aria-label="Add a blank slide">${IC.plus}</button>`:''}
      <span class="pd-sp"></span>${n>1?`<button type="button" class="pd-ic" data-act="plMove" data-x="-1" aria-label="Move slide left"${t.sel?'':' disabled'}>‹</button><button type="button" class="pd-ic" data-act="plMove" data-x="1" aria-label="Move slide right"${t.sel<n-1?'':' disabled'}>›</button>`:''}<button type="button" class="pd-ic bad" data-act="thDelImg" aria-label="Delete this slide">${IC.trash}</button></div>
    <div class="pd-pick">${pick}</div>
  </div>`}

/* ---------- DONE: Send to ---------- */
function pdDoneView(t){const on=k=>k==='st'?!!t.pdStory:t.plats.includes(k);
  const ticks=`<div class="card glass pd-dest">${PD_DEST.map(d=>`<button type="button" class="pd-dr${on(d[0])?' on':''}" data-act="pdDest" data-x="${d[0]}" aria-pressed="${on(d[0])}"><i>${on(d[0])?'✓':''}</i><b>${d[1]}</b><small>${d[2]}</small></button>`).join('')}</div>`;
  const sb=peStoryBox;let body='';peStoryBox=()=>'';
  try{body=(t.step>=4?pePost():pePosting()).replace('<span class="num">3 · Posting</span>','<span class="num">Caption</span>').replace('<span class="num">4 · Post</span>','<span class="num">Post</span>').replace(/<div class="btns" style="gap:6px;margin-top:8px">(?:<button[^>]*data-act="pePlat"[^>]*>[^<]*<\/button>)+<\/div>/,'')}finally{peStoryBox=sb}
  return head('Send to')+`<div class="pe-top"><button type="button" class="btn sm" data-act="pdBack">‹ Edit</button>${t.step>=4?`<button type="button" class="btn sm" data-act="peStep" data-x="3">Captions</button>`:''}</div>`+ticks+
    (t.pdStory?`<div style="margin:12px 0">${peStoryBox(t)}</div>`:'')+`<div class="pe" style="--c:${TAB.threads.c}">${body}</div>`}

/* ---------- tindakan ---------- */
A.pdTool=el=>{const t=thUi();t.pdTool=el.dataset.x;t.plSel=null;t.pcSel=null;t.plCrop=null;render(true)};
A.pdNop=()=>{};
A.pdPt=el=>{thUi().pdPt=el.dataset.x;render(true)};
A.pdAi=()=>{const t=thUi();t.pdAi=!t.pdAi;render(true);if(t.pdAi)setTimeout(()=>{const a=$('#plAsk');if(a)a.focus()},60)};
A.pdPaper=el=>{const c=el.dataset.x,L=plL();if(L&&L.blank){plSnap();L.bg=c;L.ink=pdDark(c)?'#ffffff':'#1d1b22';thDirty();render(true)}else pdAddPaper(c)};
A.pdPaperNew=()=>{const L=plL();pdAddPaper(L&&L.blank?L.bg:'')};
A.pdConv=()=>{const t=thUi(),im=t.imgs[t.sel];if(!im)return;im.deco.style='';im.deco.noCv=0;im.deco.L=plDef('free',im,[]);if(!im.ratio||im.ratio==='asal')im.ratio=pdRatioNow(t);thDirty();render(true)};
A.pdDone=()=>{const t=thUi();if(!t.imgs.length)return;if(t.plEdit!=null){t.plEdit=null;document.querySelectorAll('.pl-in').forEach(n=>n.remove())}t.plSel=null;t.pcSel=null;t.plCrop=null;t.step=3;peSaveSoon();render(true);window.scrollTo(0,0)};
A.pdBack=()=>{const t=thUi();t.step=2;peSaveSoon();render(true);window.scrollTo(0,0)};
A.pdDest=el=>{const t=thUi(),k=el.dataset.x;if(k==='st'){t.pdStory=!t.pdStory;if(!t.pdStory)peStoryClear(t);render(true);return}A.pePlat(el)};
/* tulisan baru: kotak taip di bawah terus dipilih (iOS buka papan kekunci hanya bila fokus dalam ketikan yang sama) */
const pdAddT0=A.pcAddT;
A.pcAddT=el=>{if(!document.querySelector('.pd'))return pdAddT0(el);const t=thUi(),L=plL(),f=el.dataset.x,a=PC_ADD[f];if(!L||!a)return;plSnap();
  L.lines.push({t:'',f,sz:a[0],x:.5,y:.5,al:'c',m:1,ph:a[1]});t.plSel=L.lines.length-1;t.pcSel=null;thDirty();render(true);const i=$('#pdTx');if(i)i.focus()};
const pdTplSave0=A.pcTplSave;
A.pcTplSave=()=>{pdTplSave0();if(document.querySelector('.pd')){thUi().pdTool='saved';render(true)}};
document.addEventListener('input',e=>{const el=e.target;if(!el||!el.dataset||!el.dataset.pdl)return;const t=ui.th,L=plL();if(!t||!L||t.plSel==null||!L.lines[t.plSel])return;
  if(!t._plt){plSnap();t._plt=1}L.lines[t.plSel].t=el.value;thDirty();plPaint()});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target&&e.target.id==='pdTx'){e.preventDefault();e.target.blur()}});

/* ---------- sambung ke tab ---------- */
const pdV0=V.threads;
V.threads=()=>{const t=thUi(),sg=pp2View(t);
  phupAuto(t,sg);
  if(sg!=='buat')return pdV0().replace(/<div class="pp2new">[\s\S]*?<\/div>/,()=>`<div class="pp2new"><button type="button" class="btn solid tab" data-act="pp2New">${IC.plus}New post</button><button type="button" class="btn solid tab" data-act="phupGo"${phupOn()?' disabled':''}>${IC.up}Upload pictures</button></div>${phupBar()}`);
  peDrLoad();return (t.step||1)>=3?pdDoneView(t):pdView(t)};
/* 11 Dis (Mira): Upload pictures = AirDrop ke Mac mini (air_wait {photo:1}, airdrop.py _ph_tick), Mac mini kecilkan + Drive "PHOTO DRAF/Upload",
   doc footin/phup {status tunggu|naik|sedia|tamat|batal|error|dibuka, ids, done, up, n, recv, until}. Bila sedia: phone ambil semua dari Drive
   (bar %), terus buka editor dengan SEMUA gambar (maks 10). Dibuka = status 'dibuka' supaya tak dibuka dua kali. */
const PHUP_S=15*60000;
const phupOn=()=>{const d=get('footin','phup');return d&&((d.status==='tunggu'&&Date.now()<(d.until||0))||(d.status==='naik'&&Date.now()-(d.at||0)<5*60000))};
A.phupGo=async el=>{if(phupOn()){toast('Still waiting for pictures. Tap Done or Cancel first');return}const old=el.innerHTML;el.disabled=true;el.innerHTML='<i class="spin"></i>Telling Mac mini';
  const now=Date.now();save('footin',{id:'phup',status:'tunggu',until:now+PHUP_S,at:now,t0:now,ack:0,done:0,ids:[]});ui.phupL=null;   /* simpan dulu: ack Mac mini tak tertimpa (Codex) */
  try{await studioCall('job_add',{type:'air_wait',input:{photo:1,t0:now}});render(true);
    if(/iPhone|iPad|iPod/.test(navigator.userAgent))setTimeout(()=>{location.href='photos-redirect://'},700);else toast('Wait for "Mac mini ready", then AirDrop the pictures')}
  catch(e){save('footin',{id:'phup',status:'batal',at:Date.now()});el.disabled=false;el.innerHTML=old;render(true);toast('Mac mini did not answer: '+String((e&&(e.message||e.code))||'check internet').slice(0,70))}};
A.phupStop=async()=>{const d=get('footin','phup')||{id:'phup'};
  try{await studioCall('job_add',{type:'air_wait',input:{photo:1,cancel:1}});if(!(d.ids||[]).length)save('footin',Object.assign({},d,{status:'batal',at:Date.now()}));render(true);toast((d.ids||[]).length?'Opening '+d.ids.length+' pictures soon':'AirDrop cancelled')}
  catch(e){toast('Mac mini did not answer')}};
A.phupHide=()=>{const d=get('footin','phup');if(d)save('footin',Object.assign({},d,{status:'batal',at:Date.now()}));render(true)};
const phupBarH=(txt,pc,btn,c)=>`<div class="stbar phup" style="--c:${c||'var(--warn)'};margin:0 0 12px"><div class="stt"><span>${c?'':'<i class="spin"></i> '}${txt}</span><span>${pc}${btn?' · '+btn:''}</span></div>${c?'':`<div class="stg"><i style="width:${parseInt(pc)||3}%"></i></div>`}</div>`;
function phupBar(){const d=get('footin','phup');if(!d)return '';const now=Date.now(),L=ui.phupL,n=(d.ids||[]).length,x=(a,l)=>`<button type="button" class="airx" data-act="${a}">${l}</button>`;
  if(L&&L.at===d.at)return L.err?phupBarH('Could not open the pictures from Drive','',x('phupRetry','Try again')+' · '+x('phupHide','Close'),'var(--bad)'):phupBarH(`Opening ${L.n} pictures in the editor`,Math.max(3,L.pct)+'%');
  if(d.status==='tunggu'&&now<(d.until||0)){const age=now-(d.at||0),left=Math.max(1,Math.ceil((d.until-now)/60000));
    if(!d.ack&&age>40000)return phupBarH('Mac mini did not answer. Do not AirDrop yet','',x('phupGoR','Try again')+' · '+x('phupStop','Cancel'),'var(--bad)');
    if(!d.ack)return `<div class="stbar phup" style="--c:var(--warn);margin:0 0 12px"><div class="stt"><span><i class="spin"></i> Telling Mac mini</span><span class="afr-pc" data-t0="${d.at||0}">${Math.min(95,Math.round(age/400))}%</span></div><div class="stg"><i style="width:${Math.min(95,Math.round(age/400))}%"></i></div></div>`;
    if(d.recv){const pc=Math.min(95,Math.round(n/(n+d.recv)*100));return phupBarH(`Receiving ${d.recv} pictures`,pc+'%')}
    return phupBarH(n?`${n} pictures in · AirDrop more or tap Done`:'Mac mini ready · AirDrop your pictures now',n?Math.min(95,30+n*6)+'%':'left '+left+' min',x('phupStop',n?'Done':'Cancel'))}
  if(d.status==='naik'&&now-(d.at||0)<5*60000){const pc=Math.round(((d.up||0)+.5)/Math.max(1,d.n||1)*100);return phupBarH(`Mac mini preparing picture ${Math.min((d.up||0)+1,d.n||1)} of ${d.n||1}`,Math.max(3,Math.min(97,pc))+'%')}
  if(d.status==='sedia'&&n)return phupBarH(`Opening ${Math.min(10,n)} pictures in the editor`,'3%');
  if(d.status==='error'&&now-(d.at||0)<864e5)return phupBarH('Upload pictures failed: '+esc(String(d.msg||'').slice(0,90)),'',x('phupHide','Close'),'var(--bad)');
  return ''}
A.phupGoR=el=>{const d=get('footin','phup');if(d)save('footin',Object.assign({},d,{status:'batal'}));A.phupGo(el)};
A.phupRetry=()=>{ui.phupL=null;ui.phupRun=null;render(true)};
function phupAuto(t,sg){const d=get('footin','phup');if(!d||d.status!=='sedia'||!(d.ids||[]).length||ui.phupRun===d.at)return;
  if(sg==='buat'&&!peEmpty(t))return;   /* editor ada kerja: tunggu Mira balik ke senarai */
  ui.phupRun=d.at;setTimeout(()=>phupLoad(d),0)}
async function phupLoad(d){const ids=(d.ids||[]).slice(0,10),fs=[];ui.phupL={at:d.at,n:ids.length,pct:3};render(true);
  try{for(let i=0;i<ids.length;i++){const r=await fetch('https://lh3.googleusercontent.com/d/'+String(ids[i]).split('~')[0]+'=w1440',{referrerPolicy:'no-referrer'});if(!r.ok)throw new Error('http '+r.status);
      fs.push(new File([await r.blob()],'P'+(i+1)+'.jpg',{type:'image/jpeg'}));ui.phupL.pct=Math.round((i+1)/ids.length*95);render(true)}}
  catch(e){ui.phupL.err=1;render(true);return}
  await peSave();const t=peClear();t.pe2=1;t.seg='buat';thAddImgs(fs);t.sel=0;
  save('footin',Object.assign({},d,{status:'dibuka',opened:Date.now()}));ui.phupL=null;render(true);window.scrollTo(0,0);
  toast(d.ids.length>10?`10 of ${d.ids.length} pictures opened (max 10 slides)`:ids.length+' pictures in the editor')}
const pdNew0=A.pp2New;
A.pp2New=async el=>{await pdNew0(el);const t=thUi();t.pdNew=1;render(true)};   /* + New post = kertas kosong terus */

/* Fasa 5 B: Highlight perkataan akhir tulisan (jenis + warna dari set bintang, Gaya › Set) */
A.pdHl=()=>{const l=plLine();if(!l)return;plSnap();l.hl=l.hl?0:1;if(l.hl&&!plGaya().hk)toast('Pick the highlight look in Gaya › Set');thDirty();render(true)};

/* Fasa 5 D (11 Dis): font satu-satu (Gaya aku) dibuang. My style = set bintang; lari = balik ke bintang; tiada bintang = buka Gaya › Set */
A.pdStyle=()=>{const st=typeof gsStarId==='function'?gsStarId():'';if(st&&gsPlOff()){gsPlApply(st,1);render(true);toast('Back to ★ '+gsName(st));return}ui.inSeg='set';go('inspiration')};
