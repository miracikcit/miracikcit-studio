/* 11 Dis 2026 (Mira pilih Doodle): butang tepi baris Shoot = logo tab doodle img/nav/*.webp, tulisan jadi aria-label */
const sgIc=(k,l,act,id)=>`<button class="go gic" data-act="${act}" data-id="${esc(String(id))}" aria-label="${l}" title="${l}"><img src="img/nav/t-${k}.webp" alt="" width="64" height="64"></button>`;
/* ---------- SHOOT GABUNG (Fasa 1, 11 Dis 2026, Mira lulus lakaran 4 artifact XCCT13h9uA7qn28UfFbdBc) ----------
   Tab SHOOT menu bawah = Ideas · Projects · VO · AI (Mira 11 Dis: "AI bagi tab sendiri").
   Projects = SEMUA video sedang berjalan (kad Shoot, folder tab Edit, video siap dalam To Publish) dalam baris padat gaya To Post,
   label kategori Hard sell / Soft sell / Creative (Soft sell = label sahaja, fail kekal 05. CREATIVE), butang sebut kerja sebenar.
   Tekan baris kad Shoot = kad lama penuh (jobCard / creCard) terbuka dalam baris, jadi tiada fungsi lama hilang.
   New job WAJIB harga: Paid (jobs + Sheet JOBS), Sponsored product (sample + harga Sheet PRODUCTS) atau Both.
   0 token kecuali butang yang tunjuk tok().
   ---------- SETIAP TAB SATU TUJUAN (14 Dis 2026, Mira lulus lakaran 3 artifact 1yiezBwPsPue5D7TmxRB3B) ----------
   Ideas = terfikir, belum shoot. Projects (dulu Shoot) = ada footage ATAU ada deadline. Video = edit. Post = posting.
   Peraturan: creative tanpa footage dan tanpa deadline duduk di Ideas, TAK masuk Projects (sgParked). Job tanpa footage kekal dalam Projects.
   ⭐ pada idea = stage 'toshoot' (masuk TO SHOOT sahaja); tiada ⭐ = stage 'ideas'. Footage masuk = keluar dari Ideas sendiri (dikira, tiada pindah data).
   Sub tab Videos · VO · AI · Jobs (Jobs = projects.js jobsView, ganti tab `links`). Satu pintu masuk = sticker New (sgNew). */
const SG_CAT={hard:['Hard sell','#C0504D'],soft:['Soft sell','#8A78B0'],creative:['Creative','#5A8FB8']};
const sgCat=it=>it&&SG_CAT[it.cat]?it.cat:it&&isJob(it)?'hard':'creative';
const sgTag=c=>`<span class="sgty" style="--kc:${SG_CAT[c][1]}">${SG_CAT[c][0]}</span>`;
const sgTabGet=()=>{if(!ui.sgTab){try{ui.sgTab=localStorage.getItem('ms:sgTab')||'proj'}catch(e){ui.sgTab='proj'}}if(!['proj','vo','ai','jobs'].includes(ui.sgTab))ui.sgTab='proj';return ui.sgTab};
A.sgTab=el=>{ui.sgTab=el.dataset.id;ui.voOpen=null;try{localStorage.setItem('ms:sgTab',ui.sgTab)}catch(e){}render(true);scrollTo(0,0)};
/* 13 Dis 2026: SATU laluan buka kad Shoot dari tab lain (Home To Do, Projects, Insight): pilih Projects, buang tapisan jenis, buka baris kad tu */
function sgOpenCard(id){ui.sgTab='proj';ui.sgCF='all';ui.voOpen=null;if(id)ui.sgOpen=id;try{localStorage.setItem('ms:sgTab','proj')}catch(e){}}
A.sgCatF=el=>{ui.sgCF=el.dataset.id;render(true)};
/* buka kad di tempat dia duduk sekarang: idea (belum ada footage) = tab Ideas, lain = Projects */
A.sgAt=el=>{const id=el.dataset.id,it=get('items',id);if(it&&sgParked(it)){ui.idV=false;ui.sgOpen=id;go('ideas')}else{sgOpenCard(id);go('to-shoot')}};
/* Ada footage? Folder berisi, AirDrop / upload sedang jalan, atau projek dah mula edit. Folder kosong (AirDrop dibatalkan) = belum. */
function sgFoot(it,fo){const d=get('footin',it.id),k=String(it.folder||'').includes('/')?it.folder:'';if((ui.fuUp||{})[it.id])return true;
  if(d&&((d.status==='tunggu'&&Date.now()<(d.until||0))||(d.status==='proses'&&Date.now()-(d.at||0)<3*36e5)||(d.status==='sedia'&&(d.done||d.have)&&Date.now()-(d.at||0)<DAY)))return true;
  if(!S.sync.toedit)return !!k;
  if(sbtOn(it)&&sbtList(it).some(b=>footCountF(b.folder)>0)||footCount(it)>0||(fo&&((fo.clips||0)+(fo.images||0))>0))return true;
  return !!(k&&edFor(k,k.split('/').pop()))}
const sgHasJob=it=>isJob(it)||!!it.sample||!!it.jobId||sgCat(it)==='hard';
/* borang Make new video dibuka dari idea / tanpa kad tapi klip belum sampai */
function sgWait(it){const d=(S.newvid||[]).find(x=>x.item===it.id&&!x.closed);return !!(d&&!get('editor',d.id)&&!nvHas(d))}
/* 19 Dis (Mira): projek baru (borang Make new video) SENTIASA di Projects, walaupun klip belum sampai */
function sgParked(it,fo){if(!it||sgHasJob(it))return false;if(it.stage==='ideas')return true;if(it.stage!=='toshoot')return false;if((S.newvid||[]).some(x=>x.item===it.id&&!x.closed))return false;
  if(fo===undefined){try{fo=edFolderOf(it)}catch(e){fo=null}}return !sgFoot(it,fo)}
const sgVoHas=it=>it&&it.vo&&tsVoHas(get('vo',voId(tsVoRef(it).sub))||(it.voRef&&get('vo',it.voRef)));
/* VO folder yang belum siap (senarai VO): kunci "<utama>/<projek>" */
function sgVoKeys(){const m=new Map();try{voPending().forEach(d=>{if(d.folder&&d.sub)m.set(d.folder+'/'+d.sub,d)})}catch(e){}return m}
function sgMoney(it){const j=it.jobId&&get('jobs',it.jobId),out=[];if(j&&j.fee)out.push('Paid RM '+rm2(j.fee));else if(it.paid&&it.paid!==true)out.push('Paid RM '+it.paid);else if(j&&j.paid===false)out.push('Collab · no pay');if(it.sample&&it.sample.price)out.push('Product RM '+it.sample.price);return out.join(' · ')}
/* Semua baris Projects (pk = idea: tunjuk di Ideas, bukan di sini; wk = senarai TO SHOOT). k: s = kad Shoot (boleh buka), e = folder tab Edit, r = siap (To Publish), j = paid job tanpa kad */
function sgRows(){const m=rmScope();return m.sgR||(m.sgR=sgRows0())}
/* 14 Dis (Mira): butang Add footage terus pada baris yang dah ada footage / dalam Video (dulu hanya Video › ⋯ › Add footage). Folder ada = AirDrop terus ke folder tu (airMore); kad tanpa folder = borang fuOpen.
   Final siap = tiada butang. Keadaan AirDrop keluar di bawah baris yang sama (sgAir). */
const sgUp=k=>{const [st,...n]=k.split('/');return `<button class="go gic gup" data-act="airMore" data-x="${esc(st)}" data-n="${esc(n.join('/'))}" aria-label="Add footage" title="Add footage"><img src="img/nav/t-upload.webp" alt="" width="54" height="54"></button>`};
const sgUpIt=it=>sgIc('upload','Add footage','fuOpen',it.id).replace('go gic','go gic gup');
function sgAir(r){const k=r.fk||'',[st,...n]=k.split('/'),id=r.it?r.it.id:k?airRowId(st,n.join('/')):'';if(!id)return '';const d=get('footin',k?airRowId(st,n.join('/')):id)||get('footin',id),age=d?Date.now()-(d.at||0):0;
  const on=(ui.fuUp||{})[id]||d&&((d.status==='tunggu'&&Date.now()<(d.until||0))||(d.status==='proses'&&age<3*36e5)||((d.status==='sedia'||d.status==='error')&&age<15*6e4));
  const h=(on?fuStat0({id:d?d.id:id,folder:''}):'')+(k?edExtraBar(k):'');return h?`<div class="sgair">${h}</div>`:''}
/* 14 Dis (Mira): projek yang perlukan VO (dalam senarai VO, atau Soft sell) = sticker UPLOAD VO terus pada baris. Satu memo panjang cukup: AirDrop / fail dari iPhone / VO dalam folder -> aliran vosplit sedia ada (Mac mini pecahkan).
   Soft sell belum ada kad VO = kad dibuat bila Mira pilih cara hantar, bukan bila tekan sticker. Dibuang / siap = tiada sticker. */
function sgVoD(k,c){if(!k)return null;const [st,...n]=k.split('/'),sub=n.join('/');let L=[];try{L=voAll()}catch(e){}
  const d=L.find(v=>v.folder===st&&v.sub===sub);if(d)return d.status==='buang'||d.status==='siap'?null:d;
  if(c!=='soft')return null;const id=voId(sub);return get('vo',id)?null:{id,folder:st,sub,status:'perlu',points:[],_new:1}}
function sgVoSt(d){const x=vsDoc(d.id),up=VS.up[d.id],id=esc(d.id),bar=(t,p,r)=>`<div class="stbar" style="--c:var(--warn)"><div class="stt"><span><i class="spin"></i> ${t}</span><span>${r||Math.round(p)+'%'}</span></div><div class="stg"><i style="width:${Math.max(3,p)}%"></i></div></div>`;
  if(up)return bar('Uploading VO '+up.i+'/'+up.n,up.pct||0);if(!x)return '';
  if(vsHold(x))return `<p class="sgok">VO saved, not read yet</p>${vsHoldBody(x)}`;   /* 17 Dis: Done baru Mac mini dengar */
  if(vsAirWait(x)){const age=Date.now()-(x.at||0),no=`<button type="button" class="airx" data-act="vsAirCancel" data-id="${id}">Cancel</button>`;
    if(!x.ack&&age>40000)return `<p class="meta" style="color:var(--bad);margin:0">Mac mini has not answered. Do not AirDrop yet. <button type="button" class="airx" data-act="vsAirNew" data-id="${id}">Try again</button> · ${no}</p>`;
    const l=Math.max(1,Math.ceil((x.until-Date.now())/6e4));return x.ack?bar('Mac mini ready · AirDrop the VO now',l/30*100,l+' min · '+no):bar('Telling Mac mini',Math.min(95,age/400))}
  if(vsBusy(x))return bar(x.status==='cadang'?'Claude is splitting the VO':x.status==='potong'?'Cutting the VO':x.q?'Next in line':'Mac mini is listening to the VO',+x.pct||1,x.q?'waiting':'');
  if(x.status==='error')return `<p class="meta" style="color:var(--bad);margin:0">VO did not work: ${esc(String(x.err||'').slice(0,90))}</p>`;
  if(x.status==='semak')return `<button class="btn sm solid tab" data-act="sgVoD" data-id="${id}">Check VO</button>`;return ''}
function sgVoRow(r){const c=r.c==='soft'||r.it&&r.it.vo?'soft':r.c,d=sgVoD(r.fk,c);if(!d)return '';const x=vsDoc(d.id),busy=!!VS.up[d.id]||vsAirWait(x)||vsBusy(x)||vsHold(x),st=sgVoSt(d);
  return {st,bt:busy?'':`<button class="go gic gup" data-act="sgVoUp" data-id="${esc(r.fk)}" data-x="${c}" aria-label="Upload VO" title="Upload VO"><img src="img/nav/t-upload-vo.webp" alt="" width="64" height="64"></button>`}}
function sgBox(r){const a=r.k==='r'||r.k==='j'?'':sgAir(r),v=r.k==='s'||r.k==='e'?sgVoRow(r):'';if(!v)return a;
  const body=(a?a.replace(/^<div class="sgair">|<\/div>$/g,''):'')+(v.st?`<div class="sgvs">${v.st}</div>`:'');
  /* 15 Dis (Mira): butang Upload VO pindah ke baris butang atas (satu baris); kotak bawah tinggal status sahaja */
  return body?`<div class="sgair sgvo"><div class="sgvl">${body}</div></div>`:''}
A.sgVoUp=el=>{const k=el.dataset.id,d=sgVoD(k,el.dataset.x);if(!d)return;const at=`data-id="${esc(k)}" data-x="${esc(el.dataset.x)}"`,au=voFolderAud(d);
  const o=(m,ic,t,s)=>`<button type="button" class="fuo" data-act="sgVoGo" ${at} data-m="${m}"><i>${ic}</i><span><b>${t}</b><small>${s}</small></span></button>`;
  modal(`<h2>Upload VO</h2><p class="meta">${esc(d.sub)} · one long recording for all videos. The Mac mini splits it.</p>${voStrip(d)}<div class="fuos">${o('air',IC.next,'AirDrop to Mac mini','From Voice Memos. Fastest at home.')}${o('up',IC.up,'Choose a file on this iPhone','Save the memo to Files first.')}${au.length===1?o('dir',IC.footage,'Use the VO in the folder',esc(au[0])):''}</div>
    <p class="meta">Over 2 minutes, Claude suggests the split (uses tokens). Under 2 minutes uses none.</p><div class="btns" style="justify-content:flex-end"><button class="btn" data-act="closeModal">Close</button></div>`)};
A.sgVoGo=el=>{const d=sgVoD(el.dataset.id,el.dataset.x);if(!d)return;voEnsure(d);const t={dataset:{id:d.id}},m=el.dataset.m;
  if(m==='air')A.vsAirOpen(t);else if(m==='up')A.vsUpOpen(t);else{closeModal();A.vsFolderGo({dataset:{id:d.id,x:voFolderAud(d)[0]}})}};
/* baru = folder projek dibuat (born, worker.py) -> kad dibuat -> folder berubah */
const sgT=(it,x)=>(x&&x.born)||(it&&+it.created)||(x&&x.mtime)||0;
function sgRows0(){const out=[],seen=new Set(),vk=sgVoKeys(),sf=new Set();let F=[];try{F=toEditFolders()}catch(e){}
  byStage('toshoot').concat(byStage('shot')).forEach(it=>{seen.add(it.id);let fo=null;try{fo=edFolderOf(it,F)}catch(e){}const fk=fo?fo.key:String(it.folder||'').includes('/')?it.folder:'';if(fk)sf.add(fk);const vp=it.vo&&!sgVoHas(it)||vk.has(fk);const c=sgCat(it),jb=it.jobId&&get('jobs',it.jobId),pb=it.sample&&it.sample.postBy?'post by '+dmy(it.sample.postBy):jb&&jb.postDate?'post by '+dmy(jb.postDate):it.shootDate?'shoot '+dmy(it.shootDate):'';
    const fc=sbtOn(it)?sbtList(it).every(b=>footCountF(b.folder)>0):footCount(it)>0;let st,btn;
    if(it.media==='gambar'){st='Photo post idea';btn=`${sgIc('photo-post','Make photo post','insPhoto',it.id)}`}
    else if(fc&&vp){st='Footage in · waiting for VO';btn=vk.has(fk)?`${sgIc('vo','Record VO','sgVoD',vk.get(fk).id)}`:`${sgIc('vo','Record VO','sgVo',it.id)}`}
    else if(fc){st='Footage in · ready to edit';btn=`${sgIc('start-edit','Start edit','tsToEdit',it.id)}`}
    /* 19 Dis (Mira): Upload footage hanya bila belum ada footage; tambah klip dari kad tab Video */
    if(!(fc&&it.media!=='gambar')){st='No footage yet';btn=sgIc('upload','Upload footage','fuOpen',it.id)}
    out.push({k:'s',id:it.id,it,c,n:it.title||'Untitled',st:[st,pb,sgMoney(it)].filter(Boolean).join(' · '),btn,fk,t:sgT(it,fo),pk:sgParked(it,fo),wk:!fc&&it.media!=='gambar'&&!it.hasFoot})});
  try{const {own,loose}=edSplit(F),sh=sbtShares(),rdy=byStage('ready');
    F.filter(x=>!sf.has(x.key)&&!rdy.some(r=>nrm(r.title)===nrm(x.name)||itMatch(r,x.name))&&fno(x.stage)!=='06'&&!HELPER_DIR.test(x.name)&&(!isPublishedName(x.name)||multiKey(x.key))&&!sh.has(x.key)).forEach(x=>{const it=own.get(x.key);if(it)seen.add(it.id);
      const c=it?sgCat(it):fno(x.stage)==='01'?'hard':'creative',e=edFor(x.key,x.name),vo=vk.get(x.key);
      const st=vo?'Waiting for VO':e?(e.final?'Final ready':e.status||'Editing'):'Footage in · ready to edit';
      out.push({k:'e',id:x.key,it,c,n:(it&&it.title)||x.name,st:[st,(x.clips||0)+' clips'].join(' · '),pk:!!it&&sgParked(it),wk:!!it&&sgStarred(it)&&sgParked(it),fk:x.key,t:sgT(it,x),btn:(e||(x.clips||0)+(x.images||0)?'':sgUp(x.key))+(vo?`${sgIc('vo','Record VO','sgVoD',vo.id)}`:`${e?sgIc(!e.final&&/draf|semak|render/i.test(e.status||'')?'draft':'open-video','Open in Video tab','sgEdit',x.key):sgIc('start-edit','Start edit','sgEdit',x.key)}`)})});
    loose.forEach(it=>{if(seen.has(it.id))return;seen.add(it.id);out.push({k:'e',id:it.id,it,c:sgCat(it),n:it.title||'Untitled',st:sgWait(it)?'New · no footage yet':'In Video tab · no footage in folder',pk:sgParked(it),wk:sgStarred(it)&&sgParked(it),t:sgT(it),btn:sgUpIt(it)+sgIc('open-video','Open in Video tab','sgEdit','')})})}catch(e){}
  byStage('ready').forEach(it=>{if(seen.has(it.id)||isPublishedName(it.title))return;out.push({k:'r',id:it.id,it,c:sgCat(it),n:it.title||'Untitled',st:['Video ready',sgMoney(it)].filter(Boolean).join(' · '),t:sgT(it),btn:`${sgIc('post','Open in Post tab','go','ready')}`})});
  S.jobs.filter(j=>!jobDone(j)&&!S.items.some(it=>it.jobId===j.id)).forEach(j=>out.push({k:'j',id:j.id,c:'hard',n:j.brand||j.no||'Job',st:[j.paid===false?'Collab · no pay':'Paid job · RM '+(rm2(j.fee)||'0'),j.postDate?'post by '+dmy(j.postDate):''].filter(Boolean).join(' · '),btn:`<button class="go" data-act="sgJobCard" data-id="${esc(j.id)}">Make shoot card</button>`,t:+j.created||+j.at||0}));
  return out.sort((a,b)=>(b.t||0)-(a.t||0))}   /* 14 Dis (Mira): yang baru paling atas */
/* idea yang pernah dibintang sebelum borang dibuka */
function sgStarred(it){const a=it.stageAt||{};return it.stage==='toshoot'||!!(a.toshoot&&!(a.ideas>a.toshoot))}
function sgRow(r){const col=SG_CAT[r.c][1];
  const vb=r.k==='s'||r.k==='e'?(sgVoRow(r).bt||''):'';
  const sum=`<span class="sgtx"><b>${esc(r.n)}</b><small>${sgTag(r.c)}${esc(r.st)}</small></span>${r.btn}${vb}${r.k==='s'?`<span class="ic chev sgch">${IC.chev}</span>`:''}`;
  if(r.k!=='s')return `<div class="sgr" style="--kc:${col}"><div class="sgs">${sum}</div>${sgBox(r)}</div>`;
  const it=r.it,open=ui.sgOpen===r.id;
  const cats=Object.keys(SG_CAT).map(k=>`<button type="button" class="${r.c===k?'on':''}" data-act="sgSetCat" data-id="${it.id}" data-x="${k}">${SG_CAT[k][0]}</button>`).join('');
  return `<details class="sgr" style="--kc:${col}" data-sg="${esc(r.id)}"${open?' open':''}><summary class="sgs">${sum}</summary>${open?`<div class="sgo"><div class="seg sgcat">${cats}</div>${isJob(it)?jobCard(it):creCard(it)}</div>`:''}</details>${open?'':sgBox(r).replace('"sgair','"sgair out').replace('">','" style="--kc:'+col+'">')}`}
A.sgSetCat=el=>{const it=get('items',el.dataset.id);if(!it)return;const c=el.dataset.x;save('items',Object.assign({},it,{cat:c,kind:c==='hard'?'job':it.sample||it.jobId?'job':'creative'}));toast(SG_CAT[c][0])};
A.sgEdit=el=>{const k=el.dataset.id;if(k){ui.edSeg=fno(k)==='01'?'hs':/\/POV /i.test(k)?'pov':'cre';ui.edSegPick=1}go('to-edit')};
A.sgVo=el=>{const it=get('items',el.dataset.id);if(!it)return;tsVoSync(it,true);ui.voOpen=voId(tsVoRef(it).sub);ui.sgTab='vo';render(true);scrollTo(0,0)};
A.sgVoD=el=>{ui.voOpen=el.dataset.id;ui.sgTab='vo';render(true);scrollTo(0,0)};
A.sgJobCard=el=>{const j=get('jobs',el.dataset.id);if(!j)return;const o=save('items',{id:'c'+Date.now().toString(36),title:j.brand||j.no||'Job',brand:j.brand||'',stage:'toshoot',stageAt:{toshoot:Date.now()},kind:'job',cat:'hard',jobId:j.id,paid:j.paid===false?false:+String(j.fee||'').replace(/[^0-9.]/g,'')||true,created:Date.now(),src:{type:'text',text:''}});ui.sgOpen=o.id;render(true);toast('Shoot card made')};
function sgProjects(R){const cf=ui.sgCF||'all',n=k=>R.filter(r=>r.c===k).length;
  const L=R.filter(r=>cf==='all'||r.c===cf);
  const chip=(k,l)=>`<button type="button" class="cip${cf===k?' on':''}" data-act="sgCatF" data-id="${k}">${l}</button>`;
  const nI=sgIdeaL().length;
  const nH=vsHoldAll().length;
  return airHome()+(nH>1?`<button type="button" class="btn solid tab sgdone" data-act="vsDoneAll">Done, read all ${nH} VO</button>`:'')+`<div class="sgcips">${chip('all','All · '+R.length)}${chip('hard','Hard sell · '+n('hard'))}${chip('soft','Soft sell · '+n('soft'))}${chip('creative','Creative · '+n('creative'))}</div>
   ${nI?`<button type="button" class="sgpark" data-act="insGoCre"><img src="img/nav/i-idea.webp" alt="" width="26" height="26"><span><b>${nI} idea${nI>1?'s':''}</b> parked, not shot yet</span>${IC.next}</button>`:''}
   <div class="sgl">${L.map(sgRow).join('')||`<div class="empty">No ${cf==='all'?'':SG_CAT[cf][0].toLowerCase()+' '}projects. Press New to add one.</div>`}</div>
   <p class="meta sgnote">A row with an arrow opens the full card. The rest are in the Video or Post tab.</p>`}
AFTER['to-shoot']=()=>{if(ui.sgTab==='vo'&&AFTER.vo)AFTER.vo();if(ui.sgTab==='jobs')jobsAfter();
document.querySelectorAll('details[data-sg]').forEach(d=>d.addEventListener('toggle',()=>{if(d.open){if(ui.sgOpen!==d.dataset.sg){ui.sgOpen=d.dataset.sg;render(true)}}else if(ui.sgOpen===d.dataset.sg)ui.sgOpen=null}))};
AFTER.ideas=()=>AFTER['to-shoot']();

/* ---------- Ideas (14 Dis 2026, lakaran D3): satu senarai, ⭐ = TO SHOOT, Add footage = borang Make new video ---------- */
/* idea yang dah jadi klip POV: keluar dari Ideas bila klipnya sampai. Pelan POV dibuang = idea biasa semula */
function sgPov(it){const p=it.pov&&get('pov',it.pov);if(!p||p.st==='buang')return '';const i=folderInfo(it.povK),f=get('footin',p.id);return p.st!=='footage'||((i&&i.clips)||0)>0||(f&&(+f.done||0)>0)?'done':'wait'}
function sgIdeaL(){const m=rmScope();if(m.sgI)return m.sgI;const L=byStage('ideas').filter(it=>sgCat(it)!=='hard'&&!(it.into&&get('items',it.into))).concat(sgRows().filter(r=>r.pk).map(r=>r.it)).map(it=>{const p=sgPov(it);return p==='done'?null:{it,star:it.stage==='toshoot',wait:p==='wait'?'pov':it.stage==='toedit'?'vid':''}}).filter(Boolean);
  const rk=x=>x.it.ins?(x.it.ins.rank||98):0,at=x=>x.it.created||0;return m.sgI=L.sort((a,b)=>(b.star-a.star)||(!!b.wait-!!a.wait)||rk(a)-rk(b)||at(b)-at(a))}
function sgIdeas(){const L=sgIdeaL(),nS=L.filter(x=>x.star).length;
  const row=({it,star,wait})=>{const k=sgCat(it),open=ui.sgOpen===it.id,ad=it.created,gb=it.media==='gambar',tx=noEmoji((it.ins&&it.ins.why)||it.details||(it.src&&it.src.text)||'').replace(/\s+/g,' ').trim();
    const sub=wait?'Waiting for footage':[it.shootDate&&star?'shoot '+dmy(it.shootDate):'',tx.slice(0,90)||(ad?'written '+dmy(ymd(new Date(ad))):'')].filter(Boolean).join(' · ');
    const st=wait||gb?'':`<button type="button" class="sgstar${star?' on':''}" data-act="sgStar" data-id="${it.id}" aria-pressed="${star}" aria-label="${star?'Remove from':'Add to'} To shoot"><img src="img/nav/i-star.webp" alt="" width="30" height="30"></button>`;
    const bt=gb?`<button class="go g" data-act="insPhoto" data-id="${it.id}">Photo post</button>`:`<button class="go g" data-act="sgIdF" data-id="${it.id}">Add footage</button>`;
    return `<details class="sgr sgid" id="idr-${esc(it.id)}" style="--kc:${k==='creative'?'#B08A2E':SG_CAT[k][1]}" data-sg="${esc(it.id)}"${open?' open':''}><summary class="sgs">${st}<span class="sgtx"><b>${esc(it.title||'Untitled')}</b><small>${k==='creative'?'':sgTag(k)}${esc(sub)}</small></span>${bt}<span class="ic chev sgch">${IC.chev}</span></summary>${open?`<div class="sgo">${creCard(it,1)}</div>`:''}</details>`};
  return `${nS?`<p class="sgk">⭐ In To shoot · ${nS}</p>`:''}<div class="sgl">${L.filter(x=>x.star).map(row).join('')}</div>
   ${nS?`<p class="sgk">Ideas · ${L.length-nS}</p>`:''}<div class="sgl">${L.filter(x=>!x.star).map(row).join('')||'<div class="empty">No ideas yet. Press + Idea.</div>'}</div>
   <p class="meta sgnote">Star = in the To shoot list. Footage in = it moves to Projects and Video. <button type="button" class="linkb" data-act="cpPelan">Creative Plans ›</button></p>`.replace('<div class="sgl"></div>','')}
A.sgIdNew=()=>{modal(`<div class="rowh"><h2>Just an idea</h2><button class="btn icon sm" data-act="closeModal" aria-label="Close">${IC.x}</button></div>
   <label class="f"><span>Title</span><input class="inp" id="sgI" maxlength="120" placeholder="Example: Kemas porch sebelum raya" autocomplete="off" enterkeyhint="done"></label>
   <div class="btns" style="justify-content:space-between;align-items:center"><button class="btn sm" data-act="sgIdV">${IC.mic}Voice memo / PDF</button><button class="btn solid tab" data-act="sgISave">Save to Ideas</button></div>`,TAB.ideas.c);
  const i=$('#sgI');if(i){i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();A.sgISave()}};i.focus()}};
A.sgIdV=()=>{closeModal();ui.idV=true;if(ui.draft)ui.draft.type='voice';if(ui.view==='ideas'){render(true);scrollTo(0,0)}else go('ideas')};
A.sgISave=()=>{const i=$('#sgI'),t=((i&&i.value)||'').trim();if(!t){toast('Type an idea first');i&&i.focus();return}const now=Date.now();
  save('items',{id:'c'+now.toString(36),title:t,stage:'ideas',kind:'creative',cat:'creative',created:now,stageAt:{ideas:now},src:{type:'text',text:''}});
  closeModal();render(true);toast('Saved to Ideas')};
/* ⭐ on / off: stage toshoot ↔ ideas, tiada apa lain berubah */
A.sgStar=el=>{const it=get('items',el.dataset.id);if(!it)return;const on=it.stage!=='toshoot',st=on?'toshoot':'ideas';
  save('items',Object.assign({},it,{stage:st,stageAt:Object.assign({},it.stageAt,{[st]:Date.now()})}));render(true);toast(on?'Added to To shoot':'Removed from To shoot')};
/* Add footage: borang Make new video, tajuk terisi. Borang dah dihantar = terus ke kad dalam tab Video / POV */
A.sgIdF=el=>{const it=get('items',el.dataset.id);if(!it)return;
  if(sgPov(it)==='wait'){go('pov');return}
  if(it.stage==='toedit'){const d=(S.newvid||[]).find(x=>x.item===it.id);if(d){ui.edSeg=edSegOf({stage:d.stage,name:d.name});ui.edSegPick=1;ui.tdO=Object.assign({},ui.tdO,{['te-'+d.id]:1,['te-'+sbIdOf(it.id)]:1})}go('to-edit');return}
  nvFromIdea(it)};

/* ---------- VO + AI: guna paparan sedia ada ---------- */
function sgVoView(){const h=V.vo();if(ui.voOpen)return h;
  const m=h.match(/^<div class="head"><div>[\s\S]*?<\/h1><\/div><div class="btns">([\s\S]*?)<\/div><\/div>/);
  const n=typeof voPending==='function'?voPending().length:0,all=n?`<button class="btn solid rose sgall" data-act="vrAll">${IC.mic}Record all · ${n} video${n>1?'s':''}</button>`:'';   /* Fasa 3: rakam semua berturut-turut */
  return m?all+`<div class="btns sgvob">${m[1].replace('📖 Kamus','📖 Dictionary').replace('Tambah</button>','Add</button>')}</div>`+h.slice(m[0].length):all+h}

/* ---------- THIS WEEKEND (Shoot gabung Fasa 4, 11 Dis 2026, lakaran 4 skrin 7) ----------
   Mira shoot sehari seminggu, hujung minggu. Tiada pilih tarikh: semua kad Shoot yang belum ada footage (baris Projects `wk`) terkumpul sendiri;
   tak sempat = kekal minggu depan. Sabtu / Ahad = settings/main.shootDay ('sat' | 'sun', plSetSettings) untuk label sahaja.
   Shot: dari skrip produk (skrip.shots) + shot taip sendiri items/<id>.wk [{id,t}]; tick = items/<id>.shotDone (sama dengan kad skrip). 0 token. */
function wkDays(){const t=new Date();t.setHours(0,0,0,0);const d=t.getDay(),sat=new Date(t);sat.setDate(t.getDate()+(d===0?-1:(6-d)));const sun=new Date(sat);sun.setDate(sat.getDate()+1);return {sat,sun,today:t}}
const wkDay=()=>((S.settings||{}).shootDay==='sun'?'sun':'sat');
function wkShots(it){const sk=typeof skOf==='function'?skOf(it):null;
  const a=sk?(sk.shots||[]).map(x=>({id:String(x.id),t:noEmoji(x.shot||x.id),g:x.grp==='cam'?'camera':x.grp==='hand'?'hands':x.grp==='foto'?'photo':'',sk:1})):[];
  return a.concat((it.wk||[]).map(x=>({id:String(x.id),t:x.t,g:'',own:1})))}
function sgWeekend(R){const W=R.filter(r=>r.wk);if(!W.length)return '';const {sat,sun,today}=wkDays(),dy=wkDay(),day=dy==='sun'?sun:sat,isT=+day===+today;
  const lab=d=>['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getDay()]+' '+d.getDate();
  const grp=r=>{const it=r.it,L=wkShots(it),done=new Set(it.shotDone||[]),n=L.filter(x=>done.has(x.id)).length;
    const op=ui.wkO&&it.id in ui.wkO?ui.wkO[it.id]:L.length>0;
    return `<details class="wkg" data-wkg="${esc(it.id)}"${op?' open':''}><summary class="kump wkh"><span>${esc(r.n)} ${sgTag(r.c)}</span><span><i class="wkc">${L.length?n+' / '+L.length:''}</i><button class="wkup" data-act="fuOpen" data-id="${it.id}" aria-label="Upload footage ${esc(r.n)}">${IC.up||'↑'}</button></span></summary>
      <div class="sgl wkl">${L.map(x=>wkRow(it.id,x,done.has(x.id))).join('')}
        ${!L.length&&it.details?`<p class="meta wkn">${esc(noEmoji(it.details).slice(0,160))}</p>`:''}
        <div class="wkadd"><input id="wkIn-${esc(it.id)}" value="${esc((ui.wkDraft||{})[it.id]||'')}" placeholder="${L.length?'Add a shot…':'No shot list yet · type a shot…'}" enterkeyhint="done" data-wk="${esc(it.id)}"><button type="button" class="go g" data-act="wkAdd" data-id="${it.id}">Add</button></div></div></details>`};
  return `<div class="wkbox wkpop"><div class="rowh wkph"><span><i class="eyebrow">Shoot day</i><b>This weekend${isT?' · today':''}</b><small class="wkn2">${W.length} project${W.length>1?'s':''}</small></span><button class="btn icon sm" data-act="closeModal" aria-label="Close">${IC.x}</button></div>
    <div class="cips wkday">${[['sat',sat],['sun',sun]].map(([k,d])=>`<button type="button" class="cip${dy===k?' on':''}" data-act="wkSet" data-id="${k}">${lab(d)}</button>`).join('')}</div>
    ${W.map(grp).join('')}
    <button class="btn solid tab wkgo" data-act="wkUp">${IC.up||''}Upload today's footage</button>
    <p class="meta">Tak sempat shoot = kekal minggu depan sendiri. Tick dan shot sendiri: 0 token.</p></div>`}
/* Shoot day = pop out (Mira 11 Dis): butang sticker camcorder (img/nav/t-to-shoot.webp, doodle Codex) sebelah Guides di kepala Shoot. */
function wkCamBtn(){const n=sgRows().filter(r=>r.wk).length;return `<button type="button" class="wkcam" data-act="wkPop" aria-label="Shoot day · ${n} project${n===1?'':'s'}"><img src="img/nav/t-to-shoot.webp" alt="" width="46" height="46">${n?`<i>${n}</i>`:''}</button>`}
function wkBind(){const m=$('#modal');if(!m)return;
  m.querySelectorAll('details[data-wkg]').forEach(d=>d.addEventListener('toggle',()=>{ui.wkO=ui.wkO||{};ui.wkO[d.dataset.wkg]=d.open}));
  m.querySelectorAll('input[data-wk]').forEach(i=>{i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();A.wkAdd({dataset:{id:i.dataset.wk}})}};i.oninput=()=>{ui.wkDraft=ui.wkDraft||{};ui.wkDraft[i.dataset.wk]=i.value}})}
A.wkPop=()=>{const h=sgWeekend(sgRows());modal(h||`<div class="rowh"><h2>Shoot day</h2><button class="btn icon sm" data-act="closeModal" aria-label="Close">${IC.x}</button></div><p class="meta">Tiada projek menunggu shoot minggu ni.</p>`,TAB['to-shoot'].c);wkBind()};
A.wkSet=el=>{const k=el.dataset.id==='sun'?'sun':'sat';if(typeof plSetSettings==='function')plSetSettings({shootDay:k});else{S.settings=Object.assign({},S.settings,{shootDay:k})}render(true);if($('#modal .wkpop'))A.wkPop()};
/* Tick / Add / ✕ simpan senyap dan ubah baris terus (tanpa lukis semula): papan kekunci iPhone kekal terbuka, tulisan yang belum Add tak hilang. */
function wkRow(id,x,on){return `<label class="wkt${on?' on':''}"><input type="checkbox" data-act="wkTick" data-id="${esc(id)}" data-x="${esc(x.id)}"${on?' checked':''}><span>${esc(x.t)}</span>${x.g?`<small>${x.g}</small>`:''}${x.own?`<button type="button" class="wkx" data-act="wkDel" data-id="${esc(id)}" data-x="${esc(x.id)}" aria-label="Remove shot">✕</button>`:''}</label>`}
function wkCount(it){const g=document.querySelector(`[data-wkg="${CSS.escape(it.id)}"] .wkc`);if(!g)return;const L=wkShots(it),d=new Set(it.shotDone||[]);g.textContent=L.length?L.filter(x=>d.has(x.id)).length+' / '+L.length:''}
A.wkTick=el=>{const it=get('items',el.dataset.id);if(!it)return;const s=new Set(it.shotDone||[]);el.checked?s.add(el.dataset.x):s.delete(el.dataset.x);
  const n=save('items',Object.assign({},it,{shotDone:[...s]}),true);const r=el.closest('.wkt');if(r)r.classList.toggle('on',el.checked);wkCount(n)};
A.wkAdd=el=>{const id=el.dataset.id,it=get('items',id),i=$('#wkIn-'+CSS.escape(id));if(!it||!i)return;const t=i.value.trim().slice(0,120);if(!t){toast('Type a shot first');return}
  const x={id:'w'+Date.now().toString(36),t},n=save('items',Object.assign({},it,{wk:(it.wk||[]).concat([x])}),true);
  const ad=i.closest('.wkadd');ad.insertAdjacentHTML('beforebegin',wkRow(id,Object.assign({own:1},x),false));const nt=ad.parentNode.querySelector('.wkn');if(nt)nt.remove();
  i.value='';i.placeholder='Add a shot…';if(ui.wkDraft)delete ui.wkDraft[id];i.focus();wkCount(n)};
A.wkDel=el=>{const it=get('items',el.dataset.id);if(!it)return;const x=el.dataset.x;const n=save('items',Object.assign({},it,{wk:(it.wk||[]).filter(w=>w.id!==x),shotDone:(it.shotDone||[]).filter(d=>d!==x)}),true);
  const r=el.closest('.wkt');if(r)r.remove();wkCount(n)};
A.wkUp=()=>{const W=sgRows().filter(r=>r.wk);if(W.length===1){A.fuOpen&&A.fuOpen({dataset:{id:W[0].id}});return}
  modal(`<div class="rowh"><h2>Upload today's footage</h2><button class="btn icon sm" data-act="closeModal" aria-label="Close">${IC.x}</button></div><p class="meta">Pick the project you shot today.</p>
   <div class="sgl">${W.map(r=>`<div class="sgr"><div class="sgs"><span class="sgtx"><b>${esc(r.n)}</b><small>${sgTag(r.c)}</small></span><button class="go" data-act="fuOpen" data-id="${r.id}">Upload</button></div></div>`).join('')}</div>`)};

/* ---------- New (sticker, 14 Dis 2026, lakaran D2): satu pintu masuk, tiga pilihan ---------- */
A.sgNew=()=>{const o=(act,img,t,d,to,x)=>`<button type="button" class="sgnew" data-act="${act}"><img src="${img}" alt="" width="52" height="52"><span><b>${t}</b><small>${d}</small><u>→ ${to}</u></span>${x||''}</button>`;
  modal(`<div class="rowh"><h2>New</h2><button class="btn icon sm" data-act="closeModal" aria-label="Close">${IC.x}</button></div>
   ${o('jobAdd','img/nav/i-screenshot.webp','Send screenshot','Sample, paid or collab. The Mac mini reads it, you check it.','Projects + Jobs',tok(TOK.jobparse,'Claude reads the screenshot'))}
   ${o('nvOpen','img/ted/make-new.webp','I have footage','Already shot, no card yet.','Make new video form')}
   ${o('sgIdNew','img/nav/i-idea.webp','Just an idea','Write a title. Not shot yet.','Ideas only')}`,TAB['to-shoot'].c)};
/* Borang job: diisi sendiri atau dari screenshot (u.x = hasil baca Mac mini, disemak Mira). Harga wajib kecuali Collab. */
const SJ_INC=[['paid','Paid'],['product','Sample'],['both','Paid + sample'],['collab','Collab, no pay']];
const sjTxt=v=>Array.isArray(v)?v.join('\n'):String(v||'').trim();
A.sgJob=()=>{ui.sgJ={c:'hard',inc:'',plat:'shopee',f:{}};sgJobModal()};
function sgJobRead(x){const td=ymd(nowMY()),days=+x.daysAfterReceive||0,fee=rmNum(x.fee),inc=x.kind==='collab'?'collab':x.kind==='sample'?(+fee>0?'both':'product'):'paid';
  const D=toYmd(x.postDate)||toYmd(x.submitDate)||ymdAdd(td,x.kind==='sample'&&days?days:x.kind==='sample'?7:14);
  ui.sgJ={c:'hard',inc,plat:['shopee','tiktok','whatsapp'].includes(x.plat)?x.plat:'shopee',x,f:{sjT:String(x.product||x.brand||'').trim(),sjB:x.brand||'',sjF:fee,sjV:rmNum(x.price),sjD:D,sjK:inc==='product'?sjTxt(x.tasks)||sjTxt(x.deliverables):sjTxt(x.deliverables)||sjTxt(x.tasks),sjS:x.store||x.contact||''}};sgJobModal()}
function sjKeep(){const f=ui.sgJ.f;['sjT','sjB','sjF','sjV','sjD','sjK','sjS','sjA'].forEach(k=>{const e=$('#'+k);if(e)f[k]=e.value});return f}
function sgJobModal(){const u=ui.sgJ,f=u.f,x=u.x,ch=(act,v,cur,l)=>`<button type="button" class="cip${cur===v?' on':''}" data-act="${act}" data-id="${v}">${l}</button>`,v=k=>esc(f[k]||'');
  const pay=u.inc==='paid'||u.inc==='both',smp=u.inc==='product'||u.inc==='both',dt=x?[[x.draftDate,'Draft'],[x.submitDate,'Submission']].map(([d,l])=>toYmd(d)?l+' '+dmy(toYmd(d)):'').filter(Boolean).concat(+x.daysAfterReceive?['post within '+x.daysAfterReceive+' days after the parcel arrives']:[]).join(' · '):'';
  modal(`<h2>${x?'Check the job':'New job'}</h2>${x?`<p class="meta" style="margin-top:-4px">The Mac mini filled this in from your screenshot. Check the type, price and date, then Save.</p>`:''}
   <p class="sglb">Job type <b class="sgreq">· ${x?'guessed, change if wrong':'required'}</b></p><div class="sgcips">${SJ_INC.map(([k,l])=>ch('sjI',k,u.inc,l)).join('')}</div>
   <label class="f"><span>Product</span><input class="inp" id="sjT" value="${v('sjT')}" placeholder="Example: Tjean Blender"></label>
   <label class="f"><span>Brand</span><input class="inp" id="sjB" value="${v('sjB')}"></label>
   <div class="row2 sgmoney" style="grid-template-columns:1fr 1fr">${pay?`<label class="f"><span>Paid fee (RM)</span><input class="inp" id="sjF" inputmode="decimal" value="${v('sjF')}" placeholder="300"></label>`:''}${smp?`<label class="f"><span>Product value (RM)</span><input class="inp" id="sjV" inputmode="decimal" value="${v('sjV')}" placeholder="159"></label>`:''}</div>
   ${u.inc==='collab'?'<p class="meta">RM 0, no invoice.</p>':''}
   ${smp?`<p class="sglb">Product from</p><div class="sgcips">${['shopee','tiktok','whatsapp'].map(p=>ch('sjP',p,u.plat,smpPlat(p))).join('')}</div>`:''}
   <div class="row2" style="grid-template-columns:1fr 1fr"><label class="f"><span>Post by</span><input type="date" class="inp" id="sjD" value="${v('sjD')||ymdAdd(ymd(nowMY()),14)}"></label><label class="f"><span>Account</span>${accSel('id="sjA"',f.sjA||'').replace('Pilih akaun','Pick account')}</label></div>
   ${dt?`<p class="meta">${esc(dt)}</p>`:''}
   <label class="f"><span>Tasks (one per line)</span><textarea class="inp" id="sjK" rows="3">${v('sjK')}</textarea></label>
   <label class="f"><span>Shop / contact</span><input class="inp" id="sjS" value="${v('sjS')}"></label>
   <p class="sglb">Video type</p><div class="sgcips">${Object.keys(SG_CAT).map(k=>ch('sjC',k,u.c,SG_CAT[k][0])).join('')}</div>
   <div class="btns" style="justify-content:space-between;align-items:center">${tok(0)}<div class="btns"><button class="btn" data-act="closeModal">Cancel</button><button class="btn solid tab" data-act="sjSave">Save</button></div></div>`,TAB['to-shoot'].c)}
const sjSet=(k,v)=>{const m=$('#modal'),y=m?m.scrollTop:0;sjKeep();ui.sgJ[k]=v;sgJobModal();if(m)m.scrollTop=y};
A.sjC=el=>sjSet('c',el.dataset.id);
A.sjI=el=>sjSet('inc',el.dataset.id);
A.sjP=el=>sjSet('plat',el.dataset.id);
A.sjSave=async()=>{const u=ui.sgJ,x=u.x||{},f=sjKeep(),v=id=>String(f[id]||'').trim();const title=v('sjT');
  if(!u.inc){toast('Pick the job type first');return}if(!title){toast('Write the product name');return}
  const isP=u.inc==='paid'||u.inc==='both',isS=u.inc==='product'||u.inc==='both',isC=u.inc==='collab';
  const okRM=y=>/^\d+(\.\d{1,2})?$/.test(String(y).replace(/rm|,|\s/gi,''));if(isP&&v('sjF')&&!okRM(v('sjF'))||isS&&v('sjV')&&!okRM(v('sjV'))){toast('Price must be a number, for example 300 or 159.90');return}
  const fee=rmNum(v('sjF')),val=rmNum(v('sjV'));
  if(isP&&!(+fee>0)){toast('Write the paid fee (RM)');return}if(isS&&!(+val>0)){toast('Write the product value (RM)');return}
  const postBy=v('sjD')||ymdAdd(ymd(nowMY()),14),now=Date.now(),brand=v('sjB'),tasks=v('sjK');
  /* screenshot sample yang dah ada kad = kad tu dikemas kini, bukan kad kedua */
  const ex=isS&&u.x?S.items.find(i=>i.sample&&!sampleDone(i)&&(nrm(i.title)===nrm(title)||itMatch(i,title))):null;
  const it=Object.assign({},ex||{id:'c'+now.toString(36),title,stage:'toshoot',stageAt:{toshoot:now},noteAt:now,created:now,src:isS?'sample':{type:'text',text:''}},{kind:'job',cat:u.c,income:u.inc,brand:brand||(ex&&ex.brand)||'',account:v('sjA')||(ex&&ex.account)||''});
  if(isS)it.sample=Object.assign({start:ymd(nowMY()),done:false,received:false},ex?ex.sample:smpMark(),{plat:u.plat,price:val,tasks,afterRecv:+x.daysAfterReceive||(ex&&ex.sample.afterRecv)||0,store:v('sjS'),note:sjTxt(x.description)||(ex&&ex.sample.note)||''},ex&&ex.sample.received?{}:{postBy});
  let j=null;if(isP||isC){const sd=toYmd(x.submitDate),own=!!toYmd(x.postDate)||sd!==postBy;   /* Post by diisi dari tarikh submission = satu tarikh sahaja, bukan dua tugasan */
    j=save('jobs',{paid:!isC,status:'Baru',no:nextJobNo(!isC),brand:brand||title,fee:isC?'':fee,draftDate:toYmd(x.draftDate),postDate:own?postBy:'',submitDate:sd,deliverables:tasks,requirements:sjTxt(x.requirements),notes:[title,sjTxt(x.description)].filter(Boolean).join('\n'),contact:v('sjS'),clientName:x.clientName||'',item:it.id},true);it.jobId=j.id;it.paid=isC?false:+fee}
  const o=save('items',it);closeModal();sgOpenCard(o.id);if(ui.view==='to-shoot')render(true);else go('to-shoot');
  if(isS)try{smpPriceSheet(o)}catch(e){}
  if(j){try{await jobToSheet(j);toast('Saved in Videos and Jobs')}catch(e){toast('Saved in the app. The JOBS Sheet could not be updated')}}else toast('Saved in Videos and Jobs')};

V['to-shoot']=()=>{const t=sgTabGet(),R=sgRows().filter(r=>!r.pk),nP=R.length;let nV=0;try{nV=voPending().length}catch(e){}
  const seg=`<div class="seg sgseg">${[['proj','Videos',nP],['vo','VO',nV],['ai','AI',aiShootN()],['jobs','Jobs',projCount()]].map(([k,l,n])=>`<button type="button" class="${t===k?'on':''}" data-act="sgTab" data-id="${k}" aria-pressed="${t===k}">${l} · ${n}</button>`).join('')}</div>`;
  const right=(t==='proj'?wkCamBtn():'')+`<button class="btn icon sm" data-act="gdShoot" aria-label="Shoot guides">${IC.guides}</button><button type="button" class="wkcam" data-act="sgNew" aria-label="New project"><img src="img/nav/t-new.webp" alt="" width="56" height="56"></button>`;
  const body=t==='vo'?sgVoView():t==='jobs'?jobsView():t==='ai'?`<div class="btns sgvob"><button class="btn sm" data-act="go" data-id="aied">Open Video AI</button></div>`+aiShoot():sgProjects(R);
  if(t==='vo'&&typeof VR!=='undefined'&&VR.on)return body;   /* Fasa 3: mod rakam penuh skrin, tanpa kepala Shoot */
  return head('Has footage or a deadline',right)+seg+body};

/* Ideas = tab sendiri (Mira 11 Dis: keluar dari Shoot, ganti tab Ideas lama, Creative sahaja) */
const sgIdOld=V.ideas;   /* Voice memo / PDF lama (ideas.js), Mira 11 Dis: masukkan semula */
V.ideas=()=>ui.idV?`<div class="btns" style="margin:0 0 10px"><button class="btn sm" data-act="idV">‹ Back to ideas</button></div>`+sgIdOld():head('Thought of it, not shot yet',`<button class="btn sm solid tab" data-act="sgIdNew">${IC.plus}Idea</button>`)+sgIdeas();
A.idV=()=>{ui.idV=!ui.idV;if(ui.idV&&ui.draft)ui.draft.type='voice';render(true);scrollTo(0,0)};
