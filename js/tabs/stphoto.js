/* ---------- STORY DALAM PHOTO EDITOR (12 Dis 2026; Mira lulus lakaran https://claude.ai/artifact/4R1j3P4S4DFNu72AMBbqRR, A–F + Y) ----------
   Mira: "untuk approve stories biar di photo editor sebab kalau aku tak puas hati dengan apa kau tulis aku boleh tukar balik."
   - Set auto Mac mini (stories.py auto, 0 token): item.blank = gambar KOSONG di Drive, item.line = ayat cadangan (hard sell sahaja; creative tanpa ayat).
   - A.stEdit: gambar kosong dibuka dalam editor gelap (pedark.js) 9:16, ayat = lapisan tulisan biasa (boleh taip semula / alih / buang). t.stId = mod Story:
     DONE jadi APPROVE, tiada draf phone (peSave langkau t.stId).
   - A.stApprove: setiap slide dilukis 1080×1920 + watermark → Drive TO POST FINAL/STORIES → item.drive (gambar siap), item.L (lapisan, untuk buka semula),
     st = ok. Hard sell tanpa link produk = minta link dulu (D). Fail siap terus sedia dalam phone untuk Share (STV).
   - Make Story from a project (Y): job story_auto {key, manual} = Mac mini pilih gambar dari footage yang masih ada. Hanya bila Mira tekan.
   - Kad Home merah "N Story to approve" (F). */
const stWmDraw=cv=>{if(PE_WM.naturalWidth){const s=cv.width/1080;cv.getContext('2d').drawImage(PE_WM,283*s,1180*s,514*s,514*s)}return cv};   /* tulisan watermark duduk atas kawasan butang reply IG (bawah 340 px) */
/* 13 Dis 2026: lapisan besar (sticker) disimpan sebagai fail Drive it.Lf. Dulu sticker dibuang dari rekod, jadi buka semula = sticker hilang */
async function stLayer(it){if(it.L){try{return JSON.parse(it.L)}catch(e){return null}}if(!it.Lf)return null;
  let a=new Uint8Array(0),tot=1;while(a.length<tot){const r=await studioChunk(it.Lf,a.length,8000000),s=atob(r.b64),b=new Uint8Array(a.length+s.length);b.set(a);for(let i=0;i<s.length;i++)b[a.length+i]=s.charCodeAt(i);if(!s.length)throw new Error('layers');a=b;tot=r.total}
  return JSON.parse(new TextDecoder().decode(a))}
async function stKeepL(L,name,up){const js=JSON.stringify(L||{});if(js.length<=9000)return {L:js};return {Lf:await up(new File([js],name+'_layers.json',{type:'application/json'}))}}
A.stEdit=async el=>{const d=get('stories',el.dataset.id);if(!d||(ui.stEdBusy&&!ui.stEdBusy.err))return;
  const its=(d.items||[]).filter(it=>(it.type==='photo'||it.type==='clip')&&(it.blank||it.drive));if(!its.length){toast('This set has nothing to edit');return}
  const t0=thUi();t0.seg='draft';t0.pe2=0;if(typeof pp2Sig==='function')t0.lst=pp2Sig(t0);ui.stEdBusy={id:d.id,n:its.length,pct:3};if(ui.view!=='threads')go('threads');render(true);window.scrollTo(0,0);
  const fs=[],Ls=[];
  try{for(let i=0;i<its.length;i++){const it=its[i];let b=null;Ls[i]=await stLayer(it);
      try{const r=await fetch('https://lh3.googleusercontent.com/d/'+encodeURIComponent(it.blank||it.drive)+'=w1080',{referrerPolicy:'no-referrer'});if(r.ok)b=await r.blob();if(b&&!/^image\//.test(b.type))b=null}catch(e){if(it.type!=='clip')throw e}
      if(!b&&it.type==='clip')b=await stPoster(it);   /* klip: gambar pratonton Drive; tiada = latar gelap bertanda klip */
      if(!b)throw new Error('photo');
      fs.push(new File([b],'S'+(i+1)+'.jpg',{type:'image/jpeg'}));ui.stEdBusy.pct=Math.round((i+1)/its.length*95);render(true)}}
  catch(e){ui.stEdBusy={id:d.id,n:its.length,err:1};render(true);return}
  await peSave();const t=peClear();t.pe2=1;t.seg='buat';t.stId=d.id;thAddImgs(fs);
  t.imgs.forEach((im,i)=>{const it=its[i];im.stK=it.k;if(it.type==='clip'){im.stClip=1;im.stDur=it.dur||0;im.file=null}else{im.stBlank=it.blank||'';im.stAlt=(it.alt||[]).slice()}   /* 18 Dis: Change photo */im.ratio='9:16';im.pre='asli';im.e=Object.assign({},TH_PRE.asli);im.deco.t='';
    let L=Ls[i];
    if(!L){L=plDef('free',im,[]);L.lines=it.line&&it.blank?[{t:it.line,f:'s',sz:84,x:.5,y:it.pos==='mid'?.5:it.pos==='low'?.68:.2,al:'c',m:1,c:'#ffffff'}]:[];if(it.line&&it.blank)L.sh=Math.max(L.sh||0,35)}
    L.els=L.els||[];im.deco.L=L});
  t.sel=0;t.step=2;t.plSel=null;t.pcSel=null;t.pdTool='text';ui.stEdBusy=null;render(true);window.scrollTo(0,0)};
A.stEdX=()=>{ui.stEdBusy=null;render(true)};
A.stOvRetry=el=>{const d=get('stories',el.dataset.id);if(!d)return;save('stories',Object.assign({},d,{ovBusy:Date.now(),ovErr:''}));stOvGo(d.id);render(true)};
/* 12 Dis: klip Story. Gambar pratonton = thumbnail Drive; gagal = latar gelap bertanda. Approve = PNG lapisan + watermark → job story_ov (Mac mini ffmpeg, 0 token) */
async function stPoster(it){try{const r=await fetch('https://drive.google.com/thumbnail?id='+encodeURIComponent(it.blank||it.drive)+'&sz=w1080',{referrerPolicy:'no-referrer'});if(r.ok){const b=await r.blob();if(/^image\//.test(b.type))return b}}catch(e){}
  const cv=document.createElement('canvas');cv.width=1080;cv.height=1920;const x=cv.getContext('2d'),g=x.createLinearGradient(0,0,0,1920);g.addColorStop(0,'#4a3f39');g.addColorStop(1,'#1d1815');x.fillStyle=g;x.fillRect(0,0,1080,1920);
  x.fillStyle='rgba(255,255,255,.75)';x.font="600 64px 'Helvetica Neue',Helvetica,Arial,sans-serif";x.textAlign='center';x.fillText('▶ Clip'+(it.dur?' · '+Math.round(it.dur)+' s':''),540,980);return new Promise(z=>cv.toBlob(z,'image/jpeg',.85))}
function stOvGo(id){jobGo('story:ov:'+id,'story_ov',{id},{est:60,lab:'Mac mini is putting the text on the clip'}).then(()=>{toast('Mac mini is putting your text on the clip (about a minute)');render(true)})
  .catch(e=>{const d=get('stories',id);if(d&&d.ovBusy)save('stories',Object.assign({},d,{ovBusy:0}));toast('Mac mini could not finish the clip: '+String(e&&e.message||e).slice(0,80)+'. Open it and approve again');render(true)})}
JB_FAIL.story_ov=(key,m)=>{const d=get('stories',key.slice(9));if(d&&d.ovBusy)save('stories',Object.assign({},d,{ovBusy:0,ovErr:d.ovErr||m.slice(0,160)}))};
JB_DONE.story_auto=key=>{stfPut(key.slice(11));toast('Story ready in Drafts. Open it to change and approve')};
JB_FAIL.story_auto=(key,m)=>{stfPut(key.slice(11),{m:m.slice(0,140),at:Date.now()});toast('Mac mini could not make the Story: '+m.slice(0,90))};
A.stEdDiscard=()=>{const t=thUi(),d=get('stories',t.stId);if(!d||t.stBusy)return;confirmBox('Discard this Story set? Mac mini will not make a new one by itself.',()=>{save('stories',Object.assign({},d,{st:'buang',delAt:Date.now()}));const n=peClear();n.seg='draft';n.pe2=0;if(typeof pp2Sig==='function')n.lst=pp2Sig(n);render(true);window.scrollTo(0,0)},'Yes, discard')};
A.stApprove=async()=>{const t=thUi(),d=get('stories',t.stId);if(!d||t.stBusy)return;
  if(!t.imgs.length){toast('Keep at least one slide');return}
  if(d.kind==='hardsell'&&!d.link){A.stLink({dataset:{id:d.id,x:'ap'}});return}
  if(!(ASSETS&&mode==='live')){toast('Approve needs the live Studio (not the test server)');return}
  if(t.plEdit!=null){t.plEdit=null;document.querySelectorAll('.pl-in').forEach(n=>n.remove())}t.plSel=null;t.pcSel=null;t.plCrop=null;
  t.stBusy=1;const set=p=>{const b=document.querySelector('.pd-done');if(b){b.disabled=true;b.innerHTML='<i class="spin"></i>'+p+'%'}};set(2);
  let clips=0;
  try{await tdFonts();await peWmReady();const old=new Map((d.items||[]).map(it=>[String(it.k),it])),items=[],gone=(d.old||[]).slice(),stamp=Date.now().toString(36),cache=[],up=async f=>{const id=String((await ASSETS.upload(f,'TO POST FINAL/STORIES')).id||'').split('~')[0];if(!id)throw new Error('upload');return id};
    for(let i=0;i<t.imgs.length;i++){const im=t.imgs[i],o=old.get(String(im.stK))||{},k=String(i+1);await plReady(im);
      if(im.stClip){const cv=document.createElement('canvas');cv.width=1080;cv.height=1920;plDraw(cv,im,{ov:true});stWmDraw(cv);
        const pb=await new Promise(z=>cv.toBlob(z,'image/png'));if(!pb)throw new Error('png');
        const ov=String((await ASSETS.upload(new File([pb],d.id+'_'+k+'_'+stamp+'_text.png',{type:'image/png'}))).id||'').split('~')[0];if(!ov)throw new Error('upload');
        const L=im.deco.L||{},txt=(L.lines||[]).map(l=>String(l.t||'').trim()).filter(Boolean).join(' · ');const it=Object.assign({},o,{k,type:'clip',blank:o.blank||o.drive,ov,line:txt});delete it.L;delete it.Lf;Object.assign(it,await stKeepL(L,d.id+'_'+k+'_'+stamp,up));items.push(it);clips++;set(Math.round((i+1)/t.imgs.length*94));continue}
      const b=await new Promise(z=>stWmDraw(thCompose(im,1920,'9:16')).toBlob(z,'image/jpeg',.9));if(!b)throw new Error('jpeg');
      const name=d.id+'_'+k+'_'+stamp+'.jpg',f=new File([b],name,{type:'image/jpeg'}),id=await up(f);
      const blank=im.stBlank||o.blank||o.drive||(im.file?await up(new File([im.file],d.id+'_'+k+'_'+stamp+'_blank.'+(/png/.test(im.file.type)?'png':'jpg'),{type:im.file.type||'image/jpeg'})):'');   /* slide yang Mira tambah sendiri: gambar asasnya jadi blank supaya set kekal boleh diedit */
      if(o.drive&&o.drive!==blank)gone.push(o.drive);
      const L=im.deco.L||{},txt=(L.lines||[]).map(l=>String(l.t||'').trim()).filter(Boolean).join(' · ');items.push(Object.assign({k,type:'photo',name,drive:id,size:b.size,blank,line:txt,pos:o.pos||'top'},im.stAlt&&im.stAlt.length?{alt:im.stAlt.slice()}:{},await stKeepL(L,d.id+'_'+k+'_'+stamp,up)));
      cache.push([d.id+'|'+k,f,id]);set(Math.round((i+1)/t.imgs.length*94))}
    (d.items||[]).forEach(it=>{if(it.Lf)gone.push(it.Lf);const kb=it.blank||it.drive;if(!items.some(x=>x.blank&&x.blank===kb)){if(it.blank)gone.push(it.blank);if(it.drive&&it.drive!==it.blank)gone.push(it.drive)}});   /* slide yang Mira buang */
    const keepA=new Set(items.flatMap(x=>x.alt||[]).concat(items.map(x=>x.blank)));for(let j=gone.length-1;j>=0;j--)if(keepA.has(gone[j]))gone.splice(j,1);   /* 18 Dis: gambar ganti kekal sampai sweep (set posted) */
    const cur=get('stories',d.id)||d;if(cur.st==='buang')throw new Error('this set was discarded');
    (cur.items||[]).forEach(it=>delete STV[d.id+'|'+it.k]);cache.forEach(c=>{STV[c[0]]={file:c[1],pct:100,drv:c[2]}});save('stories',Object.assign({},cur,{items,st:'ok',okAt:cur.st==='ok'&&cur.okAt?cur.okAt:Date.now(),old:[...new Set(gone)],p:cur.p||{},ovBusy:clips?Date.now():0,ovErr:''}));
    if(clips)stOvGo(d.id);
    const n=peClear();n.seg='ready';n.pe2=0;ui.pp2K='st';if(typeof pp2Sig==='function')n.lst=pp2Sig(n);render(true);window.scrollTo(0,0);
    const o=stPlan().find(x=>x.d.id===d.id);toast('Approved'+(o&&o.date?' · '+(o.date===ymd(nowMY())?'post it today':'planned for '+tpDayLbl(o.date)):'')+' · '+stAccOf(d));
    const nx=d.os&&stNextEd(d.os);if(nx&&nx.st==='semak')setTimeout(()=>A.stEdit({dataset:{id:nx.id}}),700)}   /* 18 Dis: set seterusnya projek sama (cth klip lepas gambar) terus dibuka */
  catch(e){t.stBusy=0;render(true);toast('Could not save the Story: '+String(e&&e.message||e).slice(0,70)+'. Try Approve again')}};

/* editor gelap dalam mod Story: DONE jadi APPROVE, jalur nama set + Discard */
const stV0=V.threads;
V.threads=()=>{let h=stV0();const t=thUi(),B=ui.stEdBusy;
  if(B&&typeof phupBarH==='function'){const bar=B.err?phupBarH('Could not open the Story photos from Drive','',`<button type="button" class="airx" data-act="stEdit" data-id="${esc(B.id)}">Try again</button> · <button type="button" class="airx" data-act="stEdX">Close</button>`,'var(--bad)'):phupBarH(`Opening ${B.n} Story photo${B.n===1?'':'s'} in the editor`,Math.max(3,B.pct)+'%');
    h=h.includes('<div class="pp2new">')?h.replace('<div class="pp2new">',bar+'<div class="pp2new">'):bar+h}
  if(t.stId&&h.includes('data-act="pdDone"')){const d=get('stories',t.stId)||{};
    h=h.replace('<button type="button" class="pd-done" data-act="pdDone">DONE</button>','<button type="button" class="pd-done pd-ap" data-act="stApprove">APPROVE</button>')
      .replace('<div class="pd-strip">',`<div class="pd-stb"><span><b>Story</b> · ${esc(stTitle(d))} · ${esc(stAccOf(d))}${d.kind==='hardsell'?(d.link?' · link ✓':' · no link yet'):''}${(t.imgs[t.sel]||{}).stClip?` · <b>▶ clip${t.imgs[t.sel].stDur?' '+Math.round(t.imgs[t.sel].stDur)+' s':''}</b>: text and stickers go on the video when you approve`:''}</span>${((t.imgs[t.sel]||{}).stAlt||[]).length?'<button type="button" class="stchg" data-act="stChg">Change photo</button>':''}<button type="button" data-act="stEdDiscard">Discard</button></div><div class="pd-strip">`)}
  else if(!t.stId&&h.includes('<div class="pp2new">'))
    h=h.replace(/(<div class="pp2new">[\s\S]*?<\/div>)/,(m)=>m+`<button type="button" class="stmk" data-act="stMakeAsk">${IC.plus}Make Story from a project<small>Mac mini picks the photos · no Claude</small></button>`+stfCards());
  return h};

/* Y: Make Story from a project (0 token). Senarai = projek dalam tab Video (01 hard sell → miracikcitjuga, lain → miracikcit) */
function stProjList(){const seen=new Set(),out=[];(S.editor||[]).forEach(e=>{const f=String(e&&e.folder||'');if(!e||e.hidden||/dibuang/i.test(e.status||'')||!/^0[1345]\. /.test(f)||f.split('/').length!==2||/^(TRIAL|ZZ|Moom)/i.test(f.split('/')[1])||seen.has(f))return;seen.add(f);
    out.push({key:f,name:f.split('/')[1],hs:/^01\. /.test(f),has:stAll().some(d=>d.key===f&&['buat','semak','ok'].includes(d.st))})});
  return out.sort((a,b)=>(b.hs-a.hs)||a.name.localeCompare(b.name))}
A.stMakeAsk=()=>{const L=stProjList();
  modal(`<h2>Make Story from a project</h2><p class="meta">Mac mini picks 3 sharp photos from the footage that is still in the project folder. No Claude. You change and approve them in the editor.</p>
    <div class="stpl2">${L.map(x=>`<button type="button" class="pd-row" data-act="stMakeGo" data-x="${esc(x.key)}"${x.has?' disabled':''}><span>${esc(x.name)}<small>${x.hs?'Hard sell · miracikcitjuga':'Creative · miracikcit · no text'}${x.has?' · already has a Story waiting':''}</small></span>${IC.next}</button>`).join('')||'<p class="meta">No project found in the Video tab.</p>'}</div>
    <div class="btns" style="margin-top:12px"><button class="btn" data-act="closeModal">Close</button></div>`)};
A.stMakeGo=el=>{const key=el.dataset.x;if(typeof A.closeModal==='function')A.closeModal();
  jobGo('story:auto:'+key,'story_auto',{key,manual:1},{est:70,lab:'Mac mini is picking photos'}).then(()=>toast('Mac mini is picking photos (about a minute)')).catch(e=>{const m=String(e&&e.message||e).slice(0,140);stfPut(key,{m,at:Date.now()});toast('Mac mini could not make it: '+m.slice(0,90));render(true)})};

/* ---------- 18 Dis 2026 (Mira lulus lakaran CpJhL7pDUp3Q5tqo9LAc9n): Edit Stories dari kad projek + Change photo ----------
   - A.stEditP (butang Edit Stories, baris Stories One Shoot): buka set projek tu SAHAJA terus dalam Photo Editor mod Story (yang tunggu approve dulu, gambar dulu).
     Projek tanpa set = job story_auto manual (Mac mini, 0 token) untuk gambar (+ klip kalau One Shoot minta klip), editor dibuka sendiri bila set sampai.
   - Change photo: setiap gambar ada 2-3 gambar ganti (item.alt, dibuat stories.py auto). Tukar = ambil dari Drive, lapisan tulisan / sticker kekal. 0 token.
   - Approve / Discard kekal; Discard tak buat set ganti. */
function stNextEd(os){return stAll().filter(x=>x.os===os&&stEditable(x)).sort((a,b)=>((b.st==='semak')-(a.st==='semak'))||(((a.sort||'gambar')==='klip')-((b.sort||'gambar')==='klip'))||((a.created||0)-(b.created||0)))[0]||null}
A.stEditP=el=>{const os=el.dataset.id,key=el.dataset.x,d=get('oneshoot',os)||{},nx=stNextEd(os);if(nx){A.stEdit({dataset:{id:nx.id}});return}
  if(stAll().some(x=>x.os===os&&x.st==='buat')||ui.stAfter){toast('Mac mini is still making the Stories');return}
  if(!key){toast('Project folder not found');return}
  const pk=d.pick||{},J=[];if(pk.photo||!pk.clip)J.push(['story:auto:'+key,'gambar']);if(pk.clip)J.push(['story:autk:'+key,'klip']);   /* 'autk' sama panjang dengan 'auto' (JB_DONE slice 11) */
  const a=ui.stAfter={os,t:Date.now()};render(true);
  Promise.all(J.map(([k,sort])=>jobGo(k,'story_auto',{key,kind:'creative',sort,os,manual:1},{est:70,lab:'Mac mini is picking'}))).then(()=>toast('Mac mini is making the Stories (about a minute). The editor opens by itself'))
    .catch(e=>{if(ui.stAfter===a)ui.stAfter=null;toast('Mac mini could not make it: '+String(e&&e.message||e).slice(0,90));render(true)})};
const stJD0=JB_DONE.story_auto;JB_DONE.story_auto=(key,r)=>{stJD0(key,r);const a=ui.stAfter;if(!a)return;let n=0;
  const tick=()=>{if(ui.stAfter!==a)return;const x=stNextEd(a.os);if(x){ui.stAfter=null;A.stEdit({dataset:{id:x.id}});return}if(++n<30)setTimeout(tick,1500);else{ui.stAfter=null;render(true)}};tick()};
const stJF0=JB_FAIL.story_auto;JB_FAIL.story_auto=(key,m)=>{stJF0(key,m);if(ui.stAfter&&!jbOf('story:auto:'+key.slice(11))&&!jbOf('story:autk:'+key.slice(11)))ui.stAfter=null;render(true)};
const stImgU=id=>'https://lh3.googleusercontent.com/d/'+encodeURIComponent(id);
A.stChg=()=>{const t=thUi(),im=t.imgs[t.sel];if(!im||!(im.stAlt||[]).length)return;
  modal(`<h2>Change photo</h2><p class="meta">Pilih gambar lain dari momen yang sama. Tulisan dan sticker kekal.</p>
    <div class="stchgg">${[im.stBlank].concat(im.stAlt).filter(Boolean).map((id,i)=>`<button type="button" data-act="stChgGo" data-x="${esc(id)}"${i?'':' class="on" disabled'}><img src="${esc(stImgU(id))}=w300" alt="" loading="lazy" referrerpolicy="no-referrer"><span>${i?'Use this':'Now'}</span></button>`).join('')}</div>
    <div class="btns" style="margin-top:12px"><button class="btn" data-act="closeModal">Cancel</button></div>`)};
A.stChgGo=async el=>{const t=thUi(),im=t.imgs[t.sel],id=el.dataset.x;if(!im||!id||id===im.stBlank)return;if(typeof A.closeModal==='function')A.closeModal();toast('Changing photo…');
  try{const r=await fetch(stImgU(id)+'=w1080',{referrerPolicy:'no-referrer'}),b=r.ok?await r.blob():null;if(!b||!/^image\//.test(b.type))throw new Error('photo');
    const cur=thUi().imgs.find(x=>x===im);if(!cur)return;
    cur.stAlt=cur.stAlt.filter(x=>x!==id).concat(cur.stBlank?[cur.stBlank]:[]);cur.stBlank=id;
    const f=new File([b],(cur.name||'S')+'.jpg',{type:'image/jpeg'}),url=URL.createObjectURL(f),old=cur.url,img=new Image();
    cur.file=f;cur.url=url;cur.F={};img.onload=()=>{cur.el=img;try{URL.revokeObjectURL(old)}catch(e){}render(true)};img.src=url;toast('Photo changed')}
  catch(e){toast('Could not get that photo from Drive. Try again')}};
