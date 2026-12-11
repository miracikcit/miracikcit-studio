/* ---------- SHOOT GABUNG (Fasa 1, 11 Dis 2026, Mira lulus lakaran 4 artifact XCCT13h9uA7qn28UfFbdBc) ----------
   Tab SHOOT menu bawah = Ideas · Projects · VO · AI (Mira 11 Dis: "AI bagi tab sendiri").
   Projects = SEMUA video sedang berjalan (kad Shoot, folder tab Edit, video siap dalam To Publish) dalam baris padat gaya To Post,
   label kategori Hard sell / Soft sell / Creative (Soft sell = label sahaja, fail kekal 05. CREATIVE), butang sebut kerja sebenar.
   Tekan baris kad Shoot = kad lama penuh (jobCard / creCard) terbuka dalam baris, jadi tiada fungsi lama hilang.
   New job WAJIB harga: Paid (jobs + Sheet JOBS), Sponsored product (sample + harga Sheet PRODUCTS) atau Both.
   Tab lama (Projects, VO, Ideas) kekal dalam More sampai Mira lulus buang. 0 token kecuali butang yang tunjuk tok(). */
const SG_CAT={hard:['Hard sell','#C0504D'],soft:['Soft sell','#8A78B0'],creative:['Creative','#5A8FB8']};
const sgCat=it=>it&&SG_CAT[it.cat]?it.cat:it&&isJob(it)?'hard':'creative';
const sgTag=c=>`<span class="sgty" style="--kc:${SG_CAT[c][1]}">${SG_CAT[c][0]}</span>`;
const sgTabGet=()=>{if(!ui.sgTab){try{ui.sgTab=localStorage.getItem('ms:sgTab')||'proj'}catch(e){ui.sgTab='proj'}}if(!['ideas','proj','vo','ai'].includes(ui.sgTab))ui.sgTab='proj';return ui.sgTab};
A.sgTab=el=>{ui.sgTab=el.dataset.id;ui.voOpen=null;try{localStorage.setItem('ms:sgTab',ui.sgTab)}catch(e){}render(true);scrollTo(0,0)};
A.sgCatF=el=>{ui.sgCF=el.dataset.id;render(true)};
const sgVoHas=it=>it&&it.vo&&tsVoHas(get('vo',voId(tsVoRef(it).sub))||(it.voRef&&get('vo',it.voRef)));
/* VO folder yang belum siap (senarai VO): kunci "<utama>/<projek>" */
function sgVoKeys(){const m=new Map();try{voPending().forEach(d=>{if(d.folder&&d.sub)m.set(d.folder+'/'+d.sub,d)})}catch(e){}return m}
function sgMoney(it){const j=it.jobId&&get('jobs',it.jobId),out=[];if(j&&j.fee)out.push('Paid RM '+rm2(j.fee));else if(it.paid&&it.paid!==true)out.push('Paid RM '+it.paid);if(it.sample&&it.sample.price)out.push('Product RM '+it.sample.price);return out.join(' · ')}
/* Semua baris Projects. k: s = kad Shoot (boleh buka), e = folder tab Edit, r = siap (To Publish), j = paid job tanpa kad */
function sgRows(){const out=[],seen=new Set(),vk=sgVoKeys(),sf=new Set();let F=[];try{F=toEditFolders()}catch(e){}
  byStage('toshoot').concat(byStage('shot')).forEach(it=>{seen.add(it.id);let fo=null;try{fo=edFolderOf(it,F)}catch(e){}const fk=fo?fo.key:String(it.folder||'').includes('/')?it.folder:'';if(fk)sf.add(fk);const vp=it.vo&&!sgVoHas(it)||vk.has(fk);const c=sgCat(it),pb=it.sample&&it.sample.postBy?'post by '+dmy(it.sample.postBy):it.shootDate?'shoot '+dmy(it.shootDate):'';
    const fc=sbtOn(it)?sbtList(it).every(b=>footCountF(b.folder)>0):footCount(it)>0;let st,btn;
    if(it.media==='gambar'){st='Photo post idea';btn=`<button class="go" data-act="insPhoto" data-id="${it.id}">Make photo post</button>`}
    else if(fc&&vp){st='Footage in · waiting for VO';btn=vk.has(fk)?`<button class="go o" data-act="sgVoD" data-id="${esc(vk.get(fk).id)}">Record VO</button>`:`<button class="go o" data-act="sgVo" data-id="${it.id}">Record VO</button>`}
    else if(fc){st='Footage in · ready to edit';btn=`<button class="go" data-act="tsToEdit" data-id="${it.id}">Start edit</button>`}
    else{st='No footage yet';btn=`<button class="go" data-act="fuOpen" data-id="${it.id}">Upload footage</button>`}
    out.push({k:'s',id:it.id,it,c,n:it.title||'Untitled',st:[st,pb,sgMoney(it)].filter(Boolean).join(' · '),btn,o:fc&&vp?1:fc?2:3})});
  try{const {own,loose}=edSplit(F),sh=sbtShares(),rdy=byStage('ready');
    F.filter(x=>!sf.has(x.key)&&!rdy.some(r=>nrm(r.title)===nrm(x.name)||itMatch(r,x.name))&&fno(x.stage)!=='06'&&!HELPER_DIR.test(x.name)&&(!isPublishedName(x.name)||multiKey(x.key))&&!sh.has(x.key)).forEach(x=>{const it=own.get(x.key);if(it)seen.add(it.id);
      const c=it?sgCat(it):fno(x.stage)==='01'?'hard':'creative',e=edFor(x.key,x.name),vo=vk.get(x.key);
      const st=vo?'Waiting for VO':e?(e.final?'Final ready':e.status||'Editing'):'Footage in · ready to edit';
      out.push({k:'e',id:x.key,it,c,n:(it&&it.title)||x.name,st:[st,(x.clips||0)+' clips'].join(' · '),btn:vo?`<button class="go o" data-act="sgVoD" data-id="${esc(vo.id)}">Record VO</button>`:`<button class="go" data-act="sgEdit" data-id="${esc(x.key)}">${e?'Open in Video tab':'Start edit'}</button>`,o:vo?1:2})});
    loose.forEach(it=>{if(seen.has(it.id))return;seen.add(it.id);out.push({k:'e',id:it.id,it,c:sgCat(it),n:it.title||'Untitled',st:'In Video tab · no footage in folder',btn:`<button class="go" data-act="sgEdit" data-id="">Open in Video tab</button>`,o:2})})}catch(e){}
  byStage('ready').forEach(it=>{if(seen.has(it.id)||isPublishedName(it.title))return;out.push({k:'r',id:it.id,it,c:sgCat(it),n:it.title||'Untitled',st:['Video ready',sgMoney(it)].filter(Boolean).join(' · '),btn:`<button class="go m" data-act="go" data-id="ready">Open in Post tab</button>`,o:0})});
  S.jobs.filter(j=>j.paid!==false&&!jobDone(j)&&!S.items.some(it=>it.jobId===j.id)).forEach(j=>out.push({k:'j',id:j.id,c:'hard',n:j.brand||j.no||'Paid job',st:['Paid job','RM '+(rm2(j.fee)||'0'),j.postDate?'post by '+dmy(j.postDate):''].filter(Boolean).join(' · '),btn:`<button class="go" data-act="sgJobCard" data-id="${esc(j.id)}">Make shoot card</button>`,o:3}));
  return out.sort((a,b)=>a.o-b.o)}
function sgRow(r){const col=SG_CAT[r.c][1];
  const sum=`<span class="sgtx"><b>${esc(r.n)}</b><small>${sgTag(r.c)}${esc(r.st)}</small></span>${r.btn}${r.k==='s'?`<span class="ic chev sgch">${IC.chev}</span>`:''}`;
  if(r.k!=='s')return `<div class="sgr" style="--kc:${col}"><div class="sgs">${sum}</div></div>`;
  const it=r.it,open=ui.sgOpen===r.id;
  const cats=Object.keys(SG_CAT).map(k=>`<button type="button" class="${r.c===k?'on':''}" data-act="sgSetCat" data-id="${it.id}" data-x="${k}">${SG_CAT[k][0]}</button>`).join('');
  return `<details class="sgr" style="--kc:${col}" data-sg="${esc(r.id)}"${open?' open':''}><summary class="sgs">${sum}</summary>${open?`<div class="sgo"><div class="seg sgcat">${cats}</div>${isJob(it)?jobCard(it):creCard(it)}</div>`:''}</details>`}
A.sgSetCat=el=>{const it=get('items',el.dataset.id);if(!it)return;const c=el.dataset.x;save('items',Object.assign({},it,{cat:c,kind:c==='hard'?'job':it.sample||it.jobId?'job':'creative'}));toast(SG_CAT[c][0])};
A.sgEdit=el=>{const k=el.dataset.id;if(k){ui.edSeg=fno(k)==='01'?'hs':/\/POV /i.test(k)?'pov':'cre';ui.edSegPick=1}go('to-edit')};
A.sgVo=el=>{const it=get('items',el.dataset.id);if(!it)return;tsVoSync(it,true);ui.voOpen=voId(tsVoRef(it).sub);ui.sgTab='vo';render(true);scrollTo(0,0)};
A.sgVoD=el=>{ui.voOpen=el.dataset.id;ui.sgTab='vo';render(true);scrollTo(0,0)};
A.sgJobCard=el=>{const j=get('jobs',el.dataset.id);if(!j)return;const o=save('items',{id:'c'+Date.now().toString(36),title:j.brand||j.no||'Paid job',brand:j.brand||'',stage:'toshoot',stageAt:{toshoot:Date.now()},kind:'job',cat:'hard',jobId:j.id,paid:+String(j.fee||'').replace(/[^0-9.]/g,'')||true,created:Date.now(),src:{type:'text',text:''}});ui.sgOpen=o.id;render(true);toast('Shoot card made')};
function sgProjects(R){const cf=ui.sgCF||'all',n=k=>R.filter(r=>r.c===k).length;
  const L=R.filter(r=>cf==='all'||r.c===cf);
  const chip=(k,l)=>`<button type="button" class="cip${cf===k?' on':''}" data-act="sgCatF" data-id="${k}">${l}</button>`;
  return airHome()+`<div class="sgcips">${chip('all','All · '+R.length)}${chip('hard','Hard sell · '+n('hard'))}${chip('soft','Soft sell · '+n('soft'))}${chip('creative','Creative · '+n('creative'))}</div>
   <div class="sgl">${L.map(sgRow).join('')||`<div class="empty">Tiada projek${cf==='all'?'':' '+SG_CAT[cf][0]}. Tambah dari Ideas atau New job.</div>`}</div>
   <p class="meta sgnote">Baris ada anak panah = tekan untuk buka kad penuh. Lain = kerja dalam tab Video / Post.</p>`}
AFTER['to-shoot']=()=>{if(ui.sgTab==='vo'&&AFTER.vo)AFTER.vo();document.querySelectorAll('details[data-sg]').forEach(d=>d.addEventListener('toggle',()=>{if(d.open){if(ui.sgOpen!==d.dataset.sg){ui.sgOpen=d.dataset.sg;render(true)}}else if(ui.sgOpen===d.dataset.sg)ui.sgOpen=null}))};

/* ---------- Ideas: tambah cepat, dua kumpulan (belum / dah ada footage) ---------- */
function sgIdeas(){const c=ui.sgIC||'creative',hf=!!ui.sgIF,L=byStage('ideas');
  const rk=it=>it.ins?(it.ins.rank||98):999;const no=L.filter(it=>!it.hasFoot).sort((a,b)=>rk(a)-rk(b)),yes=L.filter(it=>it.hasFoot);
  const cats=Object.keys(SG_CAT).map(k=>`<button type="button" class="cip${c===k?' on':''}" data-act="sgIC" data-id="${k}">${SG_CAT[k][0]}</button>`).join('');
  const row=it=>{const k=sgCat(it),open=ui.sgOpen===it.id,ad=it.created||(it.stageAt&&it.stageAt.ideas);
    const sub=it.ins?(it.ins.why||'').slice(0,80):ad?'added '+dmy(ymd(new Date(ad))):'';
    return `<details class="sgr" style="--kc:${SG_CAT[k][1]}" data-sg="${esc(it.id)}"${open?' open':''}><summary class="sgs"><span class="sgtx"><b>${esc(it.title||'Untitled')}</b><small>${sgTag(k)}${esc(sub)}</small></span><button class="go g" data-act="sgMake" data-id="${it.id}">Make project</button><span class="ic chev sgch">${IC.chev}</span></summary>
      ${open?`<div class="sgo">${it.details||(it.src&&it.src.text)?`<p class="meta">${esc(noEmoji(it.details||it.src.text).slice(0,400))}</p>`:''}<div class="seg sgcat">${Object.keys(SG_CAT).map(x=>`<button type="button" class="${k===x?'on':''}" data-act="sgSetCat" data-id="${it.id}" data-x="${x}">${SG_CAT[x][0]}</button>`).join('')}</div>
        <div class="btns"><button class="btn sm" data-act="sgHasF" data-id="${it.id}">${it.hasFoot?'No footage yet':'I have footage'}</button>${it.media==='gambar'?`<button class="btn sm" data-act="insPhoto" data-id="${it.id}">${IC.threads}Photo post</button>`:''}<button class="btn sm" data-act="tsEdit" data-id="${it.id}">${IC.edit}Edit</button><button class="btn icon sm bad" data-act="delItem" data-id="${it.id}" aria-label="Delete">${IC.trash}</button></div></div>`:''}</details>`};
  return `<div class="card glass sgadd"><input class="inp" id="sgI" placeholder="Type an idea…" autocomplete="off" enterkeyhint="done"><div class="sgcips">${cats}<button type="button" class="cip${hf?' on':''}" data-act="sgIF">${hf?IC.check:''}I have footage</button><button class="btn sm solid tab sgsave" data-act="sgISave">Save</button></div>
     <p class="meta" style="margin:6px 0 0">Simpan idea = 0 token. <a href="#ideas">Voice memo / PDF ›</a> · <button type="button" class="linkb" data-act="cpPelan">Creative Plans ›</button></p></div>
   <p class="sgk">No footage yet · ${no.length}</p><div class="sgl">${no.map(row).join('')||'<div class="empty">Tiada.</div>'}</div>
   <p class="sgk">Have footage · ${yes.length}</p><div class="sgl">${yes.map(row).join('')||'<div class="empty">Tiada. Tick "I have footage" bila simpan idea.</div>'}</div>`}
A.sgIC=el=>{ui.sgIC=el.dataset.id;document.querySelectorAll('.sgadd .cip[data-act="sgIC"]').forEach(b=>b.classList.toggle('on',b.dataset.id===ui.sgIC))};
A.sgIF=el=>{ui.sgIF=!ui.sgIF;el.classList.toggle('on',ui.sgIF);el.innerHTML=(ui.sgIF?IC.check:'')+'I have footage'};
A.sgISave=()=>{const i=$('#sgI'),t=((i&&i.value)||'').trim();if(!t){toast('Type an idea first');i&&i.focus();return}const c=ui.sgIC||'creative',now=Date.now();
  save('items',{id:'c'+now.toString(36),title:t,stage:'ideas',kind:c==='hard'?'job':'creative',cat:c,hasFoot:!!ui.sgIF,created:now,stageAt:{ideas:now},src:{type:'text',text:''}});
  if(i)i.value='';ui.sgIF=false;render(true);toast('Idea saved')};
A.sgHasF=el=>{const it=get('items',el.dataset.id);if(it)save('items',Object.assign({},it,{hasFoot:!it.hasFoot}))};
A.sgMake=el=>{const it=get('items',el.dataset.id);if(!it)return;const c=sgCat(it);ui.sgTab='proj';try{localStorage.setItem('ms:sgTab','proj')}catch(e){}moveItem(it,'toshoot',{kind:c==='hard'?'job':it.kind||'creative',cat:c});ui.sgOpen=it.id};

/* ---------- VO + AI: guna paparan sedia ada ---------- */
function sgVoView(){const h=V.vo();if(ui.voOpen)return h;
  const m=h.match(/^<div class="head"><div>[\s\S]*?<\/h1><\/div><div class="btns">([\s\S]*?)<\/div><\/div>/);
  const n=typeof voPending==='function'?voPending().length:0,all=n?`<button class="btn solid rose sgall" data-act="vrAll">${IC.mic}Record all · ${n} video${n>1?'s':''}</button>`:'';   /* Fasa 3: rakam semua berturut-turut */
  return m?all+`<div class="btns sgvob">${m[1].replace('📖 Kamus','📖 Dictionary').replace('Tambah</button>','Add</button>')}</div>`+h.slice(m[0].length):all+h}

/* ---------- New job: harga wajib ---------- */
A.sgJob=()=>{ui.sgJ={c:'hard',inc:'',plat:'shopee'};sgJobModal()};
function sgJobModal(){const u=ui.sgJ,ch=(act,v,cur,l)=>`<button type="button" class="cip${cur===v?' on':''}" data-act="${act}" data-id="${v}">${l}</button>`;
  const keep=id=>esc((($('#'+id)||{}).value)||'');
  modal(`<h2>New job</h2>
   <button type="button" class="jdrop sgdrop" data-act="jobAdd">${IC.up}<span><b>Read a chat screenshot</b><span class="meta" style="display:block">Mac mini isi borang sendiri</span></span>${tok(TOK.jobparse)}</button>
   <label class="f"><span>Product</span><input class="inp" id="sjT" value="${keep('sjT')}" placeholder="cth Tjean blender"></label>
   <label class="f"><span>Brand</span><input class="inp" id="sjB" value="${keep('sjB')}"></label>
   <p class="sglb">Type</p><div class="sgcips">${Object.keys(SG_CAT).map(k=>ch('sjC',k,u.c,SG_CAT[k][0])).join('')}</div>
   <p class="sglb">Income <b class="sgreq">· required</b></p><div class="sgcips">${ch('sjI','paid',u.inc,'Paid')}${ch('sjI','product',u.inc,'Sponsored product')}${ch('sjI','both',u.inc,'Both')}</div>
   <div class="row2 sgmoney" style="grid-template-columns:1fr 1fr">${u.inc==='paid'||u.inc==='both'?`<label class="f"><span>Paid fee (RM)</span><input class="inp" id="sjF" inputmode="decimal" value="${keep('sjF')}" placeholder="300"></label>`:''}${u.inc==='product'||u.inc==='both'?`<label class="f"><span>Product value (RM)</span><input class="inp" id="sjV" inputmode="decimal" value="${keep('sjV')}" placeholder="159"></label>`:''}</div>
   ${u.inc==='product'||u.inc==='both'?`<p class="sglb">Product from</p><div class="sgcips">${['shopee','tiktok','whatsapp'].map(p=>ch('sjP',p,u.plat,smpPlat(p))).join('')}</div>`:''}
   <div class="row2" style="grid-template-columns:1fr 1fr"><label class="f"><span>Post by</span><input type="date" class="inp" id="sjD" value="${keep('sjD')||ymdAdd(ymd(new Date()),14)}"></label><label class="f"><span>Account</span>${accSel('id="sjA"',(($('#sjA')||{}).value)||'')}</label></div>
   <div class="btns" style="justify-content:space-between;align-items:center">${tok(0)}<div class="btns"><button class="btn" data-act="closeModal">Cancel</button><button class="btn solid tab" data-act="sjSave">Save job</button></div></div>`,TAB['to-shoot'].c)}
A.sjC=el=>{ui.sgJ.c=el.dataset.id;sgJobModal()};
A.sjI=el=>{ui.sgJ.inc=el.dataset.id;sgJobModal()};
A.sjP=el=>{ui.sgJ.plat=el.dataset.id;sgJobModal()};
A.sjSave=async el=>{const u=ui.sgJ,v=id=>((($('#'+id)||{}).value)||'').trim();const title=v('sjT');
  if(!title){toast('Isi nama produk');return}if(!u.inc){toast('Pilih income: Paid, Sponsored product atau Both');return}
  const okRM=x=>/^\d+(\.\d{1,2})?$/.test(String(x).replace(/rm|,|\s/gi,''));if(v('sjF')&&!okRM(v('sjF'))||v('sjV')&&!okRM(v('sjV'))){toast('Tulis harga nombor sahaja, cth 300 atau 159.90');return}
  const fee=rmNum(v('sjF')),val=rmNum(v('sjV'));const isP=u.inc!=='product',isS=u.inc!=='paid';
  if(isP&&!(+fee>0)){toast('Isi Paid fee (RM)');return}if(isS&&!(+val>0)){toast('Isi Product value (RM)');return}
  const postBy=v('sjD')||ymdAdd(ymd(new Date()),14),now=Date.now(),brand=v('sjB'),sv=sheetView();
  const it={id:'c'+now.toString(36),title,brand,stage:'toshoot',stageAt:{toshoot:now},noteAt:now,created:now,kind:'job',cat:u.c,account:v('sjA'),income:u.inc,src:isS?'sample':{type:'text',text:''}};
  if(isS)it.sample={plat:u.plat,postBy,start:ymd(new Date()),done:false,received:false,sheetRowAtAdd:sv?Math.max(0,...sv.groups.map(g=>g.start)):0,price:val};
  let j=null;if(isP){j=save('jobs',{paid:true,status:'Baru',no:nextJobNo(true),brand:brand||title,fee,postDate:postBy,deliverables:'',notes:'Dari Shoot › New job: '+title,item:it.id},true);it.jobId=j.id;it.paid=+fee}
  const o=save('items',it);closeModal();ui.sgTab='proj';ui.sgOpen=o.id;render(true);
  if(isS)try{smpPriceSheet(o)}catch(e){}
  if(j){try{await jobToSheet(j);toast('Job saved. Sheet JOBS dikemas kini')}catch(e){toast('Job saved dalam app. Sheet JOBS tak dapat dikemas kini')}}else toast('Job saved')};

V['to-shoot']=()=>{const t=sgTabGet(),nI=byStage('ideas').length,R=sgRows(),nP=R.length;let nV=0;try{nV=voPending().length}catch(e){}
  const seg=`<div class="seg sgseg">${[['ideas','Ideas',nI],['proj','Projects',nP],['vo','VO',nV],['ai','AI',aiShootN()]].map(([k,l,n])=>`<button type="button" class="${t===k?'on':''}" data-act="sgTab" data-id="${k}" aria-pressed="${t===k}">${l} · ${n}</button>`).join('')}</div>`;
  const right=`<button class="btn icon sm" data-act="gdShoot" aria-label="Shoot guides">${IC.guides}</button><button class="btn sm solid tab" data-act="sgJob">${IC.plus}New job</button>`;
  const body=t==='ideas'?sgIdeas():t==='vo'?sgVoView():t==='ai'?`<div class="btns sgvob"><button class="btn sm" data-act="go" data-id="aied">Open AI EDITOR</button></div>`+aiShoot():sgProjects(R);
  if(t==='vo'&&typeof VR!=='undefined'&&VR.on)return body;   /* Fasa 3: mod rakam penuh skrin, tanpa kepala Shoot */
  return head('All videos in progress',right)+seg+body};
