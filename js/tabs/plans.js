/* ---------- Creative Plans ---------- */
const CP_SEGS=[['pelan','Pelan'],['kalendar','Kalendar'],['grid','Grid IG']];
const cpToday=()=>ymd(new Date());
const cpFeaturedMonth=()=>pl2Featured()?.month||pl2Next();
const cpPic=(src,large=false)=>src?'<img class="cp-pic" src="'+esc(src)+'" alt="" referrerpolicy="no-referrer"'+(large?'':' loading="lazy"')+'>':'';

function cpSeg(){
  if(!ui.cpSeg){
    try{ui.cpSeg=localStorage.getItem('ms:cpSeg')}catch(e){}
    if(!CP_SEGS.some(([k])=>k===ui.cpSeg))ui.cpSeg='pelan';
  }
  return ui.cpSeg;
}
function cpSetSeg(seg){
  ui.cpSeg=seg;
  try{localStorage.setItem('ms:cpSeg',seg)}catch(e){}
}
function cpOpenPelan(month,key=''){
  A.pl2Month({dataset:{id:month}},false);
  cpSetSeg('pelan');
  ui.pl2Idea=key;
  if(ui.view==='plans'){render(true);window.scrollTo(0,0)}else go('plans');
}
A.cpPelan=el=>cpOpenPelan(el.dataset.month||cpFeaturedMonth(),el.dataset.key);
A.cpSeg=el=>{cpSetSeg(el.dataset.id);render(true)};

function cpReels(groups){
  if(!groups)return [];
  const plan=schedPlan(groups);
  return groups.flatMap(g=>g.rows.flatMap(r=>{
    const v=plan.get(schKey(r));
    if(!v?.date||/^excluded$/i.test(v.status))return [];
    return [{...v,r,type:'reel',title:g.name+(r.vid?' #'+r.vid:''),done:/^posted$/i.test(v.status)||isSettled(r)||r.posted[1]}];
  }));
}
function cpPhotos(){
  return ppPlanC().filter(o=>o.date&&o.st!=='wait').map(o=>({
    ...o,type:'gambar',kind:'Gambar',title:o.p.title||ppNo(o.p),done:o.st==='done'&&o.date<=cpToday(),
    ig:(o.u.rows||[]).find(r=>r.p==='ig')
  }));
}
function cpIdeas(reels,includeUnscheduled=false){
  const creativeNames=new Set(reels.filter(o=>o.r.tab==='NON').map(o=>nrm(o.r.group.name)));
  return S.insight.filter(d=>/^plan-\d{4}-\d{2}$/.test(d.id)).flatMap(doc=>{
    const month=doc.id.slice(5);
    return pl2Ideas(pl2Doc(month)).filter(i=>{
      if(i.st==='buang'||!i.date)return false;
      const it=get('items','pl-'+month+'-'+i.k)||get('items',i.item);
      return !(i.st==='ok'&&it&&(creativeNames.has(nrm(it.title))||(!includeUnscheduled&&['ready','published'].includes(it.stage))));
    }).map(i=>({type:'idea',kind:'Creative',month,key:i.k,date:i.date,acc:i.acc||'miracikcit',
      title:i.title,ig:(i.plat||[]).includes('ig'),status:i.st==='ok'?'Lulus':'Tunggu semak'}));
  });
}
const cpIG=(o,acc)=>o.acc===acc&&(o.type==='reel'?plOk(o.r,1,acc):o.ig);
const cpWhen=(a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||'');
const cpType=o=>o.type==='idea'?'Idea Creative':o.kind;
const cpTone=o=>o.type==='gambar'?'gambar':o.kind==='Jualan'?'jualan':'creative';

function cpHome(){
  const m=cpFeaturedMonth(),[n,,review]=pl2Counts(pl2Doc(m)),today=cpToday();
  const monday=addDays(today,-((pl2Day(today).getDay()+6)%7));
  const reels=cpReels(parseSheet());
  const occupied=new Set([...reels,...cpPhotos(),...cpIdeas(reels,true)].filter(o=>cpIG(o,'miracikcit')).map(o=>o.date));
  const empty=Array.from({length:7},(_,i)=>addDays(monday,i)).filter(d=>!occupied.has(d)).length;
  return `<button type="button" class="card glass cp-home" data-act="go" data-id="plans">
    <strong>CREATIVE PLANS${review?'<i class="cp-review" aria-hidden="true"></i>':''}</strong>
    <span>${pl2Name(m)} · ${n} idea · ${review} tunggu semak</span>
    <span>Grid @miracikcit: ${empty} hari kosong minggu ni</span>
  </button>`;
}

function cpCalendar(){
  const today=cpToday(),month=ui.cpMonth||today.slice(0,7),day=ui.cpDay||today;
  const groups=parseSheet(),reels=cpReels(groups),byDay=new Map();
  for(const o of [...reels,...cpPhotos(),...cpIdeas(reels)]){
    if(!o.date.startsWith(month+'-'))continue;
    if(!byDay.has(o.date))byDay.set(o.date,[]);
    byDay.get(o.date).push(o);
  }
  const first=month+'-01',offset=(pl2Day(first).getDay()+6)%7,days=dayDiff(first,pl2Shift(month,1)+'-01');
  const cells=Array.from({length:days},(_,i)=>{
    const date=addDays(first,i),items=byDay.get(date)||[];
    return `<button type="button" class="cp-day${date===today?' cp-today':''}" data-act="cpDay" data-id="${date}" aria-label="${pl2Date(date)} · ${items.length} posting" aria-pressed="${date===day}">${i+1}<span class="cp-dots" aria-hidden="true">${items.slice(0,3).map(o=>`<i class="cp-dot cp-${cpTone(o)}"></i>`).join('')}</span></button>`;
  }).join('');
  return `<section class="cp-calendar">
    <div class="cp-month"><button type="button" class="btn" data-act="cpMonth" data-id="${pl2Shift(month,-1)}" aria-label="Bulan lepas">‹</button><h2>${pl2Name(month)} ${month.slice(0,4)}</h2><button type="button" class="btn" data-act="cpMonth" data-id="${pl2Shift(month,1)}" aria-label="Bulan seterusnya">›</button></div>
    ${groups?'':'<p class="meta">Jadual Sheet belum dimuat.</p>'}
    <div class="cp-days">${[...PL2_DAY.slice(1),PL2_DAY[0]].map(d=>`<span class="cp-weekday">${d}</span>`).join('')}${'<span></span>'.repeat(offset)}${cells}</div>
    <div class="cp-legend"><span><i class="cp-dot cp-creative"></i> Creative</span><span><i class="cp-dot cp-jualan"></i> Jualan</span><span><i class="cp-dot cp-gambar"></i> Gambar</span></div>
    <h3>${pl2Date(day)}</h3>
    <div class="cp-agenda">${(byDay.get(day)||[]).sort(cpWhen).map(cpAgendaRow).join('')||'<p class="meta">Tiada posting.</p>'}</div>
  </section>`;
}
const cpIdeaAttrs=o=>`data-month="${esc(o.month)}" data-key="${esc(o.key)}"`;
function cpAgendaRow(o){
  const text=`<span>${cpType(o)}</span><b>${esc(o.title)}</b><small>${esc([o.acc?'@'+o.acc:'',timeLbl(o.time)].filter(Boolean).join(' · ')||'—')}</small>`;
  return `<div class="card glass cp-agenda-row">${o.type==='idea'?
    `<button type="button" class="cp-agenda-label" data-act="cpPelan" ${cpIdeaAttrs(o)}>${text}</button><button type="button" class="btn sm cp-date-btn" data-act="cpDate" data-date="${esc(o.date)}" ${cpIdeaAttrs(o)} ${pl2Locked(o.month)?'disabled':''}>Tukar tarikh</button>`:
    `<div class="cp-agenda-label">${text}</div>`}</div>`;
}
A.cpMonth=el=>{ui.cpMonth=el.dataset.id;const today=cpToday();ui.cpDay=today.startsWith(ui.cpMonth)?today:ui.cpMonth+'-01';render(true)};
A.cpDay=el=>{ui.cpDay=el.dataset.id;render(true)};
A.cpDate=el=>{
  const {month,key,date}=el.dataset;
  if(pl2Locked(month))return;
  modal(`<div class="cp-modal"><h2>Tukar tarikh</h2><label class="f"><span>Tarikh posting</span><input id="cp-date" type="date" class="inp" value="${esc(date)}"></label><div class="btns"><button type="button" class="btn" data-act="closeModal">Batal</button><button type="button" class="btn solid tab" data-act="cpDateSave" ${cpIdeaAttrs({month,key})}>Simpan</button></div></div>`);
};
A.cpDateSave=el=>{
  const date=$('#cp-date').value,{month,key}=el.dataset;
  if(!pl2SetDate(month,key,date))return;
  closeModal();
  ui.cpMonth=date.slice(0,7);ui.cpDay=date;render(true);
};

let cpThumbCache;
function cpThumbs(groups){
  const doc=get('iggrid','thumbs');
  if(!doc?.files)return new Map();
  const rows=JSON.stringify(groups.map(g=>[g.name,g.rows.map(r=>[r.metaKey,r.vid,schKey(r),isSettled(r)])]));
  if(cpThumbCache&&cpThumbCache.doc===doc&&cpThumbCache.rows===rows)return cpThumbCache.ids;
  const latest=new Map();
  for(const [name,file] of Object.entries(doc.files)){
    if(!file?.id)continue;
    const g=matchFile(name,groups),vid=fileVid(name);
    if(!g)continue;
    const r=g.tab==='NON'?g.rows[0]:g.rows.find(r=>vid&&Number(r.vid)===Number(vid));
    if(!r)continue;
    const k=schKey(r);
    if(!latest.has(k)||latest.get(k).at<file.at)latest.set(k,file);
  }
  const ids=new Map([...latest].map(([k,f])=>[k,f.id]));
  cpThumbCache={doc,rows,ids};
  return ids;
}

let cpTiles=[];
function cpGrid(){
  const acc=ui.cpAcc||'miracikcit',today=cpToday(),sv=sheetView(),reels=cpReels(sv?.groups);
  const thumbs=sv?cpThumbs(sv.groups):new Map();
  const all=[...reels,...cpPhotos(),...cpIdeas(reels,true)].filter(o=>cpIG(o,acc)).map(o=>{
    if(o.type==='reel')o.image=gyImg(thumbs.get(schKey(o.r))||(!o.done&&rowFile(o.r,sv)?.drive),400);
    if(o.type==='gambar'){
      const id=ppPhotoIds(o.p,'ig')[0];
      o.image=id?'https://lh3.googleusercontent.com/d/'+encodeURIComponent(String(id).split('~')[0])+'=w400':o.p.th;
    }
    return o;
  });
  const upcoming=all.filter(o=>!o.done&&o.date>=today),posted=all.filter(o=>o.done).sort((a,b)=>cpWhen(b,a));
  const occupied=new Set(all.map(o=>o.date));
  for(let i=0;i<14;i++){
    const date=addDays(today,i);
    if(!occupied.has(date))upcoming.push({type:'kosong',date,month:date.slice(0,7),title:'+ pilih'});
  }
  const limit=ui.cpLimit||30;
  cpTiles=[...upcoming.sort((a,b)=>cpWhen(b,a)),...posted.slice(0,limit)];
  return `<section class="cp-grid-view">
    <div class="cp-accounts">${SCHED_ACC.map(a=>`<button type="button" class="btn" style="--cp-account:${ACC_COL[a]}" data-act="cpAcc" data-id="${a}" aria-pressed="${a===acc}">@${a}</button>`).join('')}</div>
    ${sv?'':'<p class="meta">Jadual Sheet belum dimuat.</p>'}
    <div class="cp-grid">${cpTiles.map(cpTile).join('')}</div>
    ${posted.length>limit?'<button type="button" class="btn cp-more" data-act="cpMore">Tunjuk lagi</button>':''}
  </section>`;
}
function cpTile(o,i){
  const badge=o.done?'dah post':pl2Date(o.date);
  const label=shortName(o.r?.group.name||o.title,o.r?.vid);
  return `<button type="button" class="cp-tile cp-${o.type==='kosong'?'kosong':cpTone(o)}${o.done?' cp-posted':''}" data-act="cpTile" data-id="${i}" aria-label="${esc(o.title+' · '+badge)}">
    <span class="cp-tile-text">${esc(label)}</span>${cpPic(o.image)}<span class="cp-badge">${badge}</span></button>`;
}
A.cpAcc=el=>{ui.cpAcc=el.dataset.id;ui.cpLimit=30;render(true)};
A.cpMore=()=>{ui.cpLimit=(ui.cpLimit||30)+30;render(true)};
A.cpTile=el=>{
  const o=cpTiles[Number(el.dataset.id)];
  if(!o)return;
  if(o.type==='kosong'){cpOpenPelan(o.month);return}
  const caption=String(o.r?.caption||o.ig?.text||'');
  modal(`<div class="cp-modal"><h2>${esc(o.title)}</h2>${cpPic(o.image?.replace(/w400$/,'w1200'),true)}
    <p class="meta">${esc([cpType(o),o.acc?'@'+o.acc:'',pl2Date(o.date),timeLbl(o.time),o.done?'Dah post':o.status||(o.st==='fixed'?'Dijadual':'Akan datang')].filter(Boolean).join(' · '))}</p>
    ${caption?`<p class="cp-caption" id="cp-caption">${esc(caption)}</p><button type="button" class="btn sm" data-act="cpCopy">Salin</button>`:''}
    <div class="btns">${o.type==='reel'&&!o.done?`<button type="button" class="btn solid tab" data-act="cpReady" data-id="rv-${o.r.tab}-${o.r.row}">Buka di To Publish</button>`:o.type==='idea'?`<button type="button" class="btn solid tab" data-act="cpModalIdea" ${cpIdeaAttrs(o)}>Buka idea</button>`:''}
    <button type="button" class="btn" data-act="closeModal">Tutup</button></div></div>`);
};
document.addEventListener('error',e=>{if(e.target.classList?.contains('cp-pic'))e.target.hidden=true},true);
A.cpCopy=()=>copyText($('#cp-caption').textContent,'Caption disalin');
A.cpReady=el=>{closeModal();A.tpGo(el)};
A.cpModalIdea=el=>{closeModal();A.cpPelan(el)};

V.plans=()=>{
  const seg=cpSeg();
  ui.pl2Month=ui.pl2Month||cpFeaturedMonth();
  return head()+`<div class="cp-wrap"><div class="seg cp-seg">${CP_SEGS.map(([k,l])=>`<button type="button" class="${seg===k?'on':''}" aria-pressed="${seg===k}" data-act="cpSeg" data-id="${k}">${l}</button>`).join('')}</div>
    ${seg==='grid'?cpGrid():seg==='kalendar'?cpCalendar():ui.pl2Idea?pl2Detail():pl2View()}</div>`;
};
