/* ---------- FOOTAGE (14 Dis 2026, Mira lulus Lakaran 2: satu folder terbuka sampai EDIT NOW + gambar kecil SETIAP video) ----------
   Mac mini (mac-mini/footset.py) tulis  footset/<sbIdOf(key)> {key,name,n:{iPhone,Kamera,DJI,Lain},dur,gap[],undo,tutup,enh,files[{f,dur,src,img}],sprite{id,cols,rows}}
                                 dan    sync/footset {cam{st,n,pct}, wait[{gid,name,sug,opt[{key,name,tutup,batch,to}],gap[],files[],sprite}]}
   Arahan dari phone = job fs_cmd (0 token), sama bentuk dengan widget desktop. App TIDAK menulis dua doc tu. */
const FS_SRC={iPhone:'iPhone',Kamera:'camera',DJI:'DJI',Lain:'other'},FS_L={iPhone:'iP',Kamera:'C',DJI:'D'};
const fsDur=s=>{s=Math.round(s||0);return s>=3600?Math.floor(s/3600)+'h '+Math.round(s%3600/60)+'m':Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const fsOf=key=>{const d=get('footset',sbIdOf(key));return d&&d.key===key?d:null};
const fsCnt=d=>Object.entries((d&&d.n)||{}).map(([k,v])=>(FS_SRC[k]||k)+' '+v).join(', ');
/* Semua klip ditunjuk, tiada yang disorok. Nombor kamera yang terlangkau = petak putus-putus di tempatnya. */
function fsGrid(o,d,key){const sp=d.sprite||{},c=sp.cols||8,r=sp.rows||1,pk=ui.fsPk||{},A=(d.files||[]).map((f,i)=>Object.assign({i},f));
  if(!d.tutup)(d.gap||[]).forEach(n=>{const i=A.findIndex(f=>/^C\d{4}/i.test(f.f)&&f.f.slice(0,5).toUpperCase()>n);A.splice(i<0?A.length:i,0,{gap:n})});
  return `<div class="fsg">${A.map(f=>f.gap?`<span class="fsv gap">${esc(f.gap)}<br>missing</span>`:`<button type="button" class="fsv${pk.o===o&&pk.f===f.f?' on':''}" data-act="fsPick" data-id="${esc(o)}" data-x="${esc(f.f)}" aria-label="${esc(f.f)}"${sp.id?` style="background-image:url(${ptImg(sp.id,c*120)});background-size:${c*100}% ${r*100}%;background-position:${c>1?(f.i%c)/(c-1)*100:0}% ${r>1?Math.floor(f.i/c)/(r-1)*100:0}%"`:''}>${FS_L[f.src]?`<u>${FS_L[f.src]}</u>`:''}${f.img?'':`<i>${fsDur(f.dur)}</i>`}</button>${pk.o===o&&pk.f===f.f?fsOne(f,d,key):''}`).join('')}</div>`}
/* keluar terus di bawah klip yang ditekan (grid dense isi semula ruang barisnya) */
function fsOne(f,d,key){return `<div class="fs1"><span>${esc(f.f)}${f.img?'':' · '+fsDur(f.dur)}</span>${key&&!d.tutup&&!f.img?`<button class="btn sm" data-act="fsOut" data-id="${esc(key)}" data-x="${esc(f.f)}">Not this project</button>`:''}</div>`}
const fsGap=d=>(d.gap||[]).length&&!d.tutup?`<p class="fsw">Missing camera clips: ${esc(d.gap.join(', '))}</p>`:'';
function fsJob(k){return jbOf(k)?`<div class="fsr">${jbBtn(k,'Moving')}${jbWait(k)}</div>`:jbErr(k)?`<div class="kalwarn jbf"><b>Did not work</b><span>${esc(jbErr(k).m)}</span></div>`:''}
/* Dalam baris projek tab Video: terbuka selagi edit belum bermula */
function fsStrip(r){const d=r.kind==='f'?fsOf(r.key):null;if(!d||!(d.files||[]).length)return '';const k='fs:'+r.key;
  const b=fsGap(d)+fsGrid(r.key,d,r.key)+fsJob(k)+(d.undo&&!d.tutup&&!jbOf(k)?`<div class="fsr"><button class="btn sm" data-act="fsUndo" data-id="${esc(r.key)}" data-x="${esc(d.undo)}">Undo last match</button></div>`:'')
    +(d.enh&&!d.tutup?`<p class="fsw">${d.enh} new clip${d.enh>1?'s':''} not enhanced yet</p><div class="fsr">${jbOf('en:'+sbIdOf(r.key))?jbBtn('en:'+sbIdOf(r.key),'Enhance'):`<button class="btn sm" data-act="fsEnh" data-id="${esc(r.key)}">Enhance new clips</button>`}</div>`:'');
  return `<details class="fsd"${d.tutup?'':' open'}><summary><b>Clips</b> ${esc(fsCnt(d))} · ${fsDur(d.dur)}</summary>${b}</details>`}
/* Atas tab Video: kamera sedang disalin + klip dalam FOOTAGE yang belum ada projek */
function fsHome(){const s=S.sync.footset;if(!s)return '';const c=s.cam||{};
  const cam=c.st==='salin'&&Date.now()-(s.at||0)<30*60000?`<div class="card big glass fsb"><p class="eyebrow" style="margin:0">Camera</p><h3><i class="spin"></i> Copying ${c.n} clip${c.n>1?'s':''} · ${c.pct}%</h3><div class="fsp"><i style="width:${Math.max(3,c.pct)}%"></i></div></div>`
    :c.st==='penuh'?`<div class="card big glass fsb"><p class="fsw">Mac mini is almost full. Camera clips are not copied yet.</p></div>`:c.st==='putus'?`<div class="card big glass fsb"><p class="fsw">Camera was unplugged before all clips were copied. Plug it in again to continue.</p></div>`:'';
  return cam+(s.wait||[]).map(g=>{const k='fsw:'+g.gid,nm=g.sug||(/^(Kamera \d|Keluar dari)/.test(g.name)?'':g.name),O=g.opt||[],id=esc(g.gid),n=(g.files||[]).length;
    const b=O.map((x,i)=>x.tutup?`<button class="btn sm${i?'':' solid tab'}" data-act="fsPut" data-id="${id}" data-x="${esc(x.to)}" data-n="${esc(x.batch)}">New ${esc(O.length>1?x.batch:(x.batch.match(/Batch \d+$/)||['batch'])[0])}</button><button class="btn sm" data-act="fsJoin" data-id="${id}" data-x="${esc(x.key)}" data-ok="1">Add to ${esc(x.name)}</button>`:`<button class="btn sm${i?'':' solid tab'}" data-act="fsJoin" data-id="${id}" data-x="${esc(x.key)}">Add to ${esc(x.name)}</button>`).join('')
      +(nm&&!O.length?`<button class="btn sm solid tab" data-act="fsPut" data-id="${id}" data-x="01. HARD SELL" data-n="${esc(nm)}">Hard sell</button><button class="btn sm solid tab" data-act="fsPut" data-id="${id}" data-x="05. CREATIVE" data-c="soft" data-n="${esc(nm)}">Soft sell</button><button class="btn sm solid tab" data-act="fsPut" data-id="${id}" data-x="05. CREATIVE" data-n="${esc(nm)}">Creative</button>`:'')
      +`<button class="btn sm" data-act="fsName" data-id="${id}" data-n="${esc(nm)}">${nm?'Change name':'Give a name'}</button><button class="btn sm" data-act="fsOther" data-id="${id}">Other project</button>`;
    return `<div class="card big glass fsb"><p class="eyebrow" style="margin:0">Footage · which project?</p><h3>${esc(nm||g.name||'Clips without a folder')}</h3><p class="meta">${n} clip${n>1?'s':''} · ${fsDur((g.files||[]).reduce((a,f)=>a+(f.dur||0),0))}${O.length===1&&O[0].tutup?' · '+esc(O[0].name)+(O[0].tutup==='siap'?' is already done':' is already being edited'):''}</p>${fsGap(g)}${fsGrid(g.gid,g)}${jbOf(k)?fsJob(k):fsJob(k)+`<div class="btns fsr">${b}</div>`}</div>`}).join('')}
const fsGo=(k,input)=>{ui.fsPk=null;jobGo(k,'fs_cmd',input,{est:15,lab:'Mac mini is moving the clips'}).catch(e=>toast('Could not send: '+String((e&&(e.message||e.code))||'check internet').slice(0,70)))};
A.fsPick=el=>{const p=ui.fsPk||{},o=el.dataset.id,f=el.dataset.x;ui.fsPk=p.o===o&&p.f===f?null:{o,f};render()};
A.fsOut=el=>fsGo('fs:'+el.dataset.id,{op:'out',key:el.dataset.id,f:el.dataset.x});
A.fsUndo=el=>fsGo('fs:'+el.dataset.id,{op:'undo',id:el.dataset.x});
/* 14 Dis (Mira): Soft sell = folder 05. CREATIVE + kad berlabel soft (cat), dibuat selepas klip betul-betul masuk. Disimpan dalam phone supaya app ditutup pun label tak hilang */
const fsSoft=(k,v)=>{let m={};try{m=JSON.parse(localStorage.getItem('fsSoft')||'{}')||{}}catch(e){}const was=m[k];if(v)m[k]=1;else delete m[k];try{localStorage.setItem('fsSoft',JSON.stringify(m))}catch(e){}return was};
JB_FAIL.fs_cmd=k=>{fsSoft(k,0)};
JB_DONE.fs_cmd=(k,o)=>{if(!fsSoft(k,0)||!o||!o.key)return;const it=(S.items||[]).find(x=>x.folder===o.key),now=Date.now();
  save('items',it?Object.assign({},it,{cat:'soft'}):{id:'c'+now.toString(36),title:o.key.split('/').slice(1).join('/'),kind:'creative',cat:'soft',stage:'toedit',folder:o.key,created:now,stageAt:{toedit:now},src:{type:'text',text:''}});render()};
A.fsPut=el=>{fsSoft('fsw:'+el.dataset.id,el.dataset.c==='soft');fsGo('fsw:'+el.dataset.id,{op:'put',gid:el.dataset.id,stage:el.dataset.x,name:el.dataset.n})};
A.fsJoin=el=>{closeModal();fsGo('fsw:'+el.dataset.id,{op:'join',gid:el.dataset.id,key:el.dataset.x,ok:el.dataset.ok?1:0})};
A.fsName=el=>{modal(`<h2>Project name</h2><input id="fsN" class="inp" value="${esc(el.dataset.n||'')}" placeholder="Keyword, e.g. Ninja Crispi" maxlength="50"><p class="meta">If a project with this name exists, the clips go there.</p><div class="btns" style="justify-content:flex-end"><button class="btn" data-act="closeModal">Cancel</button><button class="btn solid tab" data-act="fsNameGo" data-id="${esc(el.dataset.id)}">Save</button></div>`,TAB['to-edit'].c)};
A.fsNameGo=el=>{const n=($('#fsN').value||'').trim();if(!n){toast('Type a name first');return}closeModal();fsGo('fsw:'+el.dataset.id,{op:'name',gid:el.dataset.id,name:n})};
A.fsOther=el=>{const L=teRowsAll().filter(r=>r.kind==='f'&&!(fsOf(r.key)||{}).tutup&&!teStarted(r,r.ed));
  modal(`<h2>Which project?</h2><div class="fuos">${L.map(r=>`<button type="button" class="fuo" data-act="fsJoin" data-id="${esc(el.dataset.id)}" data-x="${esc(r.key)}"><i>${IC.footage}</i><span><b>${esc(r.name)}</b><small>${esc(r.stage.replace(/^\d+\.\s*/,''))}</small></span></button>`).join('')||'<p class="meta">No open project. Use Hard sell or Creative to make a new one.</p>'}</div><div class="btns" style="justify-content:flex-end"><button class="btn" data-act="closeModal">Close</button></div>`,TAB['to-edit'].c)};
A.fsEnh=el=>{const key=el.dataset.id,x=get('enhance',sbIdOf(key))||{};enJob(key,'enh_go',{col:x.col||'asal',product:x.product||''})};   /* klip baru sahaja: enhance.py langkau yang dah ada dalam RAW ASAL */
