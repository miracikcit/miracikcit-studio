/* ---------- MAKE NEW VIDEO (14 Dis 2026, Mira lulus lakaran https://claude.ai/artifact/UC5FZyRJWdj9bBanzEdHua) ----------
   Sticker di kepala tab Video (ganti butang ADD) → satu borang: tajuk, Reel / Stories / Photo post (boleh lebih satu), jenis reel, Direction, footage.
   Keputusan Mira: sticker 3 tapi kecil; lepas Filter siap Claude terus mula storyboard sendiri (draf tetap tunggu okay); AirDrop dulu, Upload from iPhone pilihan kedua
   (hanya dalam borang ni; kad Shoot kekal AirDrop + pilih folder).
   Data: newvid/<id> (APP sahaja, id = sbIdOf(key)) {key, stage, name, title, out[], type, dir, prod, pid, vo, voId, item, closed}
         nvst/<id> (Mac mini sahaja, mac-mini/newvid.py) {st wait|go|open|error|off, why, msg, story}
   POV = kad Quick POV sedia ada (pov.js). Footage = footin + fuStat0 sedia ada. Job: nv_go (0 token; sesi Claude dibuka Mac mini lepas Filter / Enhance). */
const NV_MAX=1500;
const NV_OUT=[['reel','Reel','<rect x="9" y="3" width="20" height="32" rx="4" fill="#F2C9C4"/><path d="M16 14v10l8-5z" fill="#fff"/>'],['story','Stories','<circle cx="19" cy="19" r="15" stroke-dasharray="19 5"/><circle cx="19" cy="19" r="9" fill="#F2C9C4"/>'],['photo','Photo post','<rect x="10" y="4" width="24" height="24" rx="3" fill="#fff"/><rect x="4" y="10" width="24" height="24" rx="3" fill="#F2C9C4"/><path d="M6 31l8-9 5 5 3-3 5 6"/>']];
const NV_TYPE=[['hs','Hard Sell'],['cre','Creative'],['soft','Soft Sell'],['pov','POV']];
/* 19 Dis 2026 (pelan aliran v5 https://claude.ai/artifact/7v72gNxXzoeuVX2bdixzmV, langkah 2 "choose the package"): Creative + Soft Sell = kad pakej.
   Mira tick apa nak dibuat (aras guna Claude setiap tick), Send = projek dibuat + osQueue (oneshoot.js): Filter jalan sendiri, lepas tu Claude terus buat.
   Projek pakej: newvid {pkg:1, pick, out: [] | ['photo']}, TIDAK didaftar di Mac mini (tiada nv_go, tiada sesi satu reel). Hard Sell + POV = borang lama.
   Photo post di sini masih "Mira susun sendiri" sampai page Templates dibina. */
const NV_PK={cre:{vlog:1,pov:1,vo:0,vom:'later',long:0,short:0,story:1,photo:0},soft:{vlog:0,pov:0,vo:1,vom:'later',long:0,short:0,story:1,photo:0}};
const nvPkOn=u=>u.type==='cre'||u.type==='soft';
const nvPkPick=u=>{const k=u.pk||{};return {vlog:k.vlog?1:0,sty:'voa',pov:Math.max(0,Math.min(5,+k.pov||0)),vo:k.vo?1:0,vom:k.vom==='now'?'now':'later',long:k.long?1:0,short:k.vo&&k.short?1:0,clip:k.story?3:0,photo:k.story?3:0,col:'cerah'}};
const nvPkN=u=>typeof osMk==='function'?osMk(nvPkPick(u),[]).length:0;
const NV_CU={None:'no',Low:'lo',Medium:'me',High:'hi'};
const nvCu=l=>`<em class="nvcu ${NV_CU[l]||'no'}">${l}</em>`;
const nvPkLv=u=>{const k=u.pk||{};return k.vlog||k.vo||k.long?'High':k.pov?'Medium':k.story||k.short?'Low':'None'};
const nvTk=(k,on,l,s,lv,x,dis)=>`<div class="nvtk${on?' on':''}${dis?' dis':''}"><button type="button" data-act="nvPk" data-k="${k}" aria-pressed="${!!on}"${dis?' disabled':''}><i></i><span><b>${l}</b>${s?`<small>${s}</small>`:''}</span></button>${x||''}${nvCu(lv)}</div>`;
function nvPkBody(u){const k=u.pk||{},soft=u.type==='soft';
  const num=k.pov?`<span class="nvnum"><button type="button" data-act="nvPkN" data-x="-1" aria-label="Fewer POV"${k.pov>1?'':' disabled'}>−</button><b>${k.pov}</b><button type="button" data-act="nvPkN" data-x="1" aria-label="More POV"${k.pov>=5?' disabled':''}>+</button></span>`:'';
  const vom=k.vo?`<div class="nvch sm nvvo"><button type="button" data-act="nvVom" data-k="now" aria-pressed="${k.vom==='now'}">I have my VO now</button><button type="button" data-act="nvVom" data-k="later" aria-pressed="${k.vom!=='now'}">Record later</button></div>`:'';
  const R=[];
  if(!soft)R.push(nvTk('vlog',k.vlog,'Vlog','One full story video','High'),nvTk('pov',k.pov,'POV'+(k.pov?' × '+k.pov:''),'Different short videos','Medium',num));
  R.push(nvTk('vo',k.vo,'VO video',soft?'Your voice over B-roll':'You talk freely, no script','High')+vom);
  if(!soft)R.push(nvTk('long',k.long,'YouTube Long','You finish it in CapCut','High'));
  R.push(nvTk('short',k.vo&&k.short,'Shorts in English',k.vo?'From the VO video, after it is final':'Tick VO video first','Low','',!k.vo));
  R.push(nvTk('story',k.story,'Stories','Photos and short clips, to approve','Low'));
  R.push(nvTk('photo',k.photo,'Photo post','You arrange it in the Photo tab','None'));
  return `<p class="fulab">Package · tick what you want made</p><div class="nvpk">${R.join('')}</div>`}
/* butang English, ayat yang masuk arahan Melayu (dibaca Claude) */
const NV_CHIP=[['Original sound','Guna suara asal.'],['With VO','Ada VO.'],['Calm','Tenang.'],['Fast','Laju.'],['Before / after','Tunjuk before / after.']];
const NV_FOOT=[['air','AirDrop to Mac mini','At home. Fastest for big clips','Create and open Photos'],['up','Upload from iPhone','Anywhere. Keep the app open','Create and choose clips'],['mac','Already on the Mac mini','Pick the folder','Create'],['later','Add later','Save the idea now','Save for later']];
const nvLv=(l,n)=>pvLv(l,n).replace('Guna Claude','Uses Claude');
const nvNew=()=>({title:'',out:['reel'],type:'cre',prod:'',dir:'',foot:'air',src:'',pk:Object.assign({},NV_PK.cre)});
const nvDraft=()=>{try{const d=JSON.parse(localStorage.getItem('nvDraft')||'null');return d?Object.assign(nvNew(),d):nvNew()}catch(e){return nvNew()}};
/* 14 Dis 2026: pintu kedua dan ketiga ke borang yang sama: sticker New dalam Projects (nvOpen) dan Add footage pada idea (nvFromIdea).
   u.idea = id kad idea: kad tu yang dipakai, draf borang biasa tak disentuh. */
function nvFromIdea(it){ui.nv=Object.assign(nvNew(),{title:String(it.title||'').slice(0,60),dir:it.ins?'':String(it.details||'').trim().slice(0,NV_MAX),idea:it.id});modal(nvBody(),TAB['to-edit'].c)}
const nvDraftSave=()=>{if(ui.nv&&ui.nv.idea)return;try{if(ui.nv)localStorage.setItem('nvDraft',JSON.stringify(ui.nv));else localStorage.removeItem('nvDraft')}catch(e){}};
const nvStage=t=>fuMains().find(n=>n.startsWith(t==='hs'?'01.':'05.'))||(t==='hs'?'01. HARD SELL':'05. CREATIVE');
const nvName=t=>fuSafe(String(t||'').trim()||'-').replace(/^[. ]+|[. ]+$/g,'').slice(0,50).trim();
const nvTyOf=u=>nvPkOn(u)||u.out.includes('reel')?u.type:'cre';
/* folder sedia ada: hanya yang belum pernah diedit (edit kedua = START EDIT dalam Published) */
const nvFree=()=>fuFolders().filter(o=>/^0[1-5]\./.test(o.v)&&!get('newvid',sbIdOf(o.v))&&!HELPER_DIR.test(o.v.split('/').pop())&&!S.editor.some(e=>e.id===sbIdOf(o.v)||e.folder===o.v)&&!(d=>d&&d.st&&!d.closed)(get('oneshoot',sbIdOf(o.v)))&&(i=>i&&(i.clips||0)>0)(folderInfo(o.v)));

/* ---- borang ---- */
function nvBody(){const u=ui.nv,pkg=nvPkOn(u),pn=pkg?nvPkN(u):0,reel=!pkg&&u.out.includes('reel'),ty=nvTyOf(u),f=NV_FOOT.find(x=>x[0]===u.foot),only=pkg?!!(u.pk.photo&&!pn):u.out.join()==='photo';
  const L=[];if(reel)L.push(['Reel',ty==='pov'?'Claude suggests 3 lines, you pick':ty==='hs'?'Enhance first, then storyboard':'Storyboard first, then draft']);if(u.out.includes('story'))L.push(['Stories','Photo & Stories, to approve']);if(u.out.includes('photo'))L.push(['Photo post','You arrange it in the Photo tab']);
  const free=u.foot==='mac'?nvFree().filter(o=>!pkg||/^0[35]\./.test(o.v)):[];
  return `<div class="nvf"><div class="nvh"><h2>Make new video</h2><button type="button" class="btn sm" data-act="closeModal" aria-label="Close">${IC.x||'✕'}</button></div>
    ${only?'<p class="meta">You arrange the photos yourself in the Photo tab, then press Upload pictures there.</p>':''}<div${only?' hidden':''}><label class="f"><span>Title</span><input class="inp" data-nv="title" maxlength="60" value="${esc(u.title)}" placeholder="Example: Kemas Dapur Sebelum Raya"></label>
    </div><p class="fulab">Kind of video</p><div class="nvch nvkind">${NV_TYPE.map(([k,l])=>`<button type="button" data-act="nvType" data-k="${k}" aria-pressed="${u.type===k}">${l}</button>`).join('')}</div>
    ${pkg?nvPkBody(u):`<p class="fulab" style="margin-top:14px">What to make · pick one or more</p>
    <div class="nvout">${NV_OUT.map(([k,l,s])=>`<button type="button" data-act="nvOut" data-k="${k}" aria-pressed="${u.out.includes(k)}"><svg viewBox="0 0 38 38" aria-hidden="true">${s}</svg>${l}</button>`).join('')}</div>`}
    ${reel&&ty==='hs'?`<label class="f" style="margin-top:12px"><span>Product</span><input class="inp" data-nv="prod" list="nvProds" maxlength="80" value="${esc(u.prod)}" placeholder="Example: Tjean Blender"></label><datalist id="nvProds">${[...new Set((S.products||[]).map(p=>p.name).filter(Boolean))].map(n=>`<option value="${esc(n)}">`).join('')}</datalist>`:''}
    <div${only?' hidden':''}><label class="f" style="margin-top:12px"><span>Direction</span><textarea class="inp" data-nv="dir" rows="4" maxlength="${NV_MAX}" placeholder="Example: start with the messiest part, show the result for 1 second, then the process">${esc(u.dir)}</textarea></label>
    <div class="nvch sm">${NV_CHIP.filter(c=>!pkg||c!==NV_CHIP[1]).map(([l,t])=>[l,t,NV_CHIP.findIndex(c=>c[1]===t)]).map(([l,t,i])=>`<button type="button" data-act="nvChip" data-k="${i}" aria-pressed="${u.dir.includes(t)}">${u.dir.includes(t)?'✓':'+'} ${l}</button>`).join('')}</div>
    <p class="fulab" style="margin-top:14px">Footage</p>
    <div class="nvft">${NV_FOOT.map(([k,l,s])=>`<button type="button" data-act="nvFoot" data-k="${k}" aria-pressed="${u.foot===k}"><b>${l}</b><small>${s}</small></button>`).join('')}</div>
    ${u.foot==='mac'?(free.length?`<label class="f" style="margin-top:10px"><span>Folder</span><select class="inp" data-nv="src"><option value="">Pick a folder</option>${free.map(o=>`<option value="${esc(o.v)}"${u.src===o.v?' selected':''}>${esc(o.l)}</option>`).join('')}</select></label>`:'<p class="meta" style="margin-top:10px">No folder with footage that has not been edited yet.</p>'):`<p class="meta nvto">Saves to ${esc(nvStage(ty))}</p>`}
    </div>${pkg?`<div class="nvnx nvtot"><div><b>Claude use</b>${nvCu(pn?nvPkLv(u):'None')}</div><div><span>${pn?'Claude starts by itself after Filter. You check every draft at the end.':u.pk.photo?'Only a photo post: you arrange it in the Photo tab.':'Tick at least one.'}</span></div></div>`:`<div class="nvnx">${(L.length?L:[['Nothing picked yet','Pick Reel, Stories or Photo post']]).map(r=>`<div><b>${r[0]}</b><span>${r[1]}</span></div>`).join('')}${reel?`<div><span>${ty==='pov'?nvLv('Low','Claude watches the footage, only after you press Send'):nvLv('Medium','Claude makes the storyboard after the first step is done')}</span></div>`:''}</div>`}
    <button type="button" class="btn solid nvgo" data-act="nvGo"${(pkg?pn||u.pk.photo:L.length)?'':' disabled'}>${only?'Open Photo tab':f[3]}</button></div>`}
const nvShow=()=>{const m=$('#modal'),y=m.scrollTop;modal(nvBody(),TAB['to-edit'].c);m.scrollTop=y};
A.nvOpen=()=>{ui.nv=nvDraft();modal(nvBody(),TAB['to-edit'].c)};
const nvInp=e=>{const k=e.target&&e.target.dataset&&e.target.dataset.nv;if(!k||!ui.nv)return;ui.nv[k]=e.target.value;nvDraftSave()};
document.addEventListener('input',nvInp);document.addEventListener('change',nvInp);
const nvUp=f=>{if(!ui.nv)ui.nv=nvDraft();f(ui.nv);nvDraftSave();nvShow()};
A.nvOut=el=>nvUp(u=>{const k=el.dataset.k;u.out=u.out.includes(k)?u.out.filter(x=>x!==k):NV_OUT.map(x=>x[0]).filter(x=>x===k||u.out.includes(x))});
A.nvType=el=>nvUp(u=>{const k=el.dataset.k;if(k!==u.type&&NV_PK[k])u.pk=Object.assign({},NV_PK[k]);u.type=k;if(!nvPkOn(u)&&!u.out.length)u.out=['reel']});
A.nvPk=el=>nvUp(u=>{const p=u.pk=u.pk||Object.assign({},NV_PK.cre),k=el.dataset.k;p[k]=p[k]?0:1;if(!p.vo)p.short=0});
A.nvPkN=el=>nvUp(u=>{u.pk.pov=Math.max(1,Math.min(5,(+u.pk.pov||1)+(+el.dataset.x)))});
A.nvVom=el=>nvUp(u=>{u.pk.vom=el.dataset.k});
A.nvFoot=el=>nvUp(u=>{u.foot=el.dataset.k});
A.nvChip=el=>nvUp(u=>{const t=NV_CHIP[+el.dataset.k][1];u.dir=(u.dir.includes(t)?u.dir.replace(t,'').replace(/ {2,}/g,' ').trim():(u.dir.trim()+' '+t).trim()).slice(0,NV_MAX)});

/* ---- hantar ---- */
const nvErr=e=>String((e&&(e.message||e.code))||e||'check internet').slice(0,80);
function nvReg(d){return jobGo('nv:'+d.id,'nv_go',{id:d.id,retry:1,doc:{key:d.key,stage:d.stage,name:d.name,title:d.title,out:d.out,type:d.type,dir:d.dir,prod:d.prod,pid:d.pid,vo:d.vo,voId:d.voId,item:d.item}},{est:15,lab:'Saving on the Mac mini'}).catch(e=>{ui.jbErr=Object.assign({},ui.jbErr,{['nv:'+d.id]:{m:'Could not reach the Mac mini: '+nvErr(e),type:'nv_go'}});render(true)})}
async function nvAir(item,stage,name){const busy=airBusy(item);if(busy){toast('Another card is still waiting for AirDrop. Finish or cancel it, then press AirDrop in this card');return false}
  const now=Date.now();await studioCall('job_add',{type:'air_wait',input:{item,stage,name,t0:now}});
  save('footin',Object.assign({},get('footin',item)||{id:item},{status:'tunggu',done:0,until:now+30*60000,at:now,air:true,ack:0,folder:stage+'/'+name}));
  toast('Wait for "Mac mini ready" on the card, then AirDrop');if(/iPhone|iPad|iPod/.test(navigator.userAgent))setTimeout(()=>{location.href='photos-redirect://'},700);return true}
A.nvGo=el=>{const u=ui.nv;if(!u)return;const pkg=nvPkOn(u),pn=pkg?nvPkN(u):0;if(pkg&&!u.pk)u.pk=Object.assign({},NV_PK[u.type]);if(pkg?(u.pk.photo&&!pn):u.out.join()==='photo'){closeModal();go('threads');return}const title=u.title.trim();if(!title){toast('Write a title first');return}if(pkg?!pn:!u.out.length){toast(pkg?'Tick at least one':'Pick Reel, Stories or Photo post');return}
  const ty=nvTyOf(u),reel=!pkg&&u.out.includes('reel'),pov=reel&&ty==='pov',prod=reel&&ty==='hs'?u.prod.trim():'';if(reel&&ty==='hs'&&!prod){toast('Write the product name');return}
  if(u.foot==='mac'&&!u.src){toast('Pick a folder first');return}
  if(pkg&&u.foot==='mac'&&!/^0[35]\./.test(u.src)){toast('Pick a folder in 05. CREATIVE');return}
  if(u.foot==='air'){const b=airBusy('');if(b){toast('Another card is still waiting for AirDrop. Finish it first, or pick Add later');return}}
  let stage=nvStage(ty),name=nvName(title);if(nrm(name).length<3){toast('Title is too short');return}
  if(!pov&&/^pov\b/i.test(name)){toast('Title starts with POV: pick POV as the reel type, or change the title');return}if(HELPER_DIR.test(name)){toast('That name is used by the system. Change the title');return}
  if(pov)name=('POV '+name).slice(0,60).trim();
  if(u.foot==='mac'){stage=u.src.split('/')[0];name=u.src.split('/').slice(1).join('/')}
  const key=stage+'/'+name,id=sbIdOf(key),same=k=>String(k||'').toLowerCase()===key.toLowerCase();
  if(u.foot!=='mac'&&(get('newvid',id)||get('editor',id)||get('ftap',id)||fuFolders().some(o=>same(o.v)||sbIdOf(o.v)===id)||S.items.some(x=>x.id!==u.idea&&same(x.folder)))){toast('There is already a project with this name. Change the title');return}
  const dir=u.dir.trim().slice(0,NV_MAX),vo=pkg?!!(u.pk.vo&&u.pk.vom!=='now'):reel&&!pov&&dir.includes(NV_CHIP[1][1]),pr=prod?S.products.find(p=>nrm(p.name)===nrm(prod)):null,now=Date.now();
  let item='';
  if(pov){item='pov-q'+(nrm(title).replace(/[^a-z0-9]+/g,'').slice(0,20)||'cepat')+'-'+now.toString(16).slice(-6);
    save('pov',{id:item,f:name.replace(/^POV /i,''),t:'',song:'',note:dir.slice(0,800),src:u.foot==='mac'?key:'',quick:1,st:'footage',created:now},true);
    const im=u.idea&&get('items',u.idea);if(im)save('items',Object.assign({},im,{pov:item,povK:key}),true)}   /* idea keluar dari Ideas bila klip POV sampai (sgPov) */
  else{const im=u.idea?get('items',u.idea):null,old=(u.foot==='mac'?S.items.find(x=>x.folder===key):null)||im;   /* folder yang dah ada kad = guna kad tu */
    const it=save('items',Object.assign({kind:ty==='hs'?'job':'creative',cat:ty==='hs'?'hard':ty==='soft'?'soft':'creative'},old||{},{title:old&&old!==im?old.title:title,stage:'toedit',folder:key,stageAt:Object.assign({},old&&old.stageAt,{toedit:now})},old===im&&im&&ty==='hs'?{kind:'job',cat:'hard'}:{},vo?{vo:true}:{}),true);item=it.id;if(im&&old!==im)save('items',Object.assign({},im,{stage:'ideas',into:it.id}),true);   /* folder dah ada kad sendiri: idea digabung ke kad tu (hilang dari Ideas, keluar semula kalau kad tu dibuang) */
    if(vo)tsVoSync(it,false)}
  const pick=pkg?nvPkPick(u):null;
  const d=save('newvid',Object.assign({id,key,stage,name,title,out:pkg?(u.pk.photo?['photo']:[]):u.out.slice(),type:ty,dir,prod,pid:pr?pr.id:'',vo:vo?1:0,voId:vo?voId(name):'',item,foot:u.foot,created:now},pkg?{pkg:1,pick}:{}),true);
  if(u.foot==='mac'&&(S.sync.toeditmarks||{}).hidden&&S.sync.toeditmarks.hidden[key]){const m=Object.assign({},S.sync.toeditmarks,{hidden:Object.assign({},S.sync.toeditmarks.hidden)});delete m.hidden[key];S.sync.toeditmarks=m;saveDoc('sync/toeditmarks',m)}
  const foot=u.foot;ui.nv=null;if(!u.idea)nvDraftSave();closeModal();
  ui.edSeg=pov?'pov':edSegOf({stage,name});ui.edSegPick=1;ui.tdO=Object.assign({},ui.tdO,{['te-'+id]:1,['te-'+sbIdOf(item)]:1});render(true);
  /* POV sahaja = kad Quick POV yang jaga semuanya; yang lain didaftar di Mac mini */
  /* kad pakej (19 Dis, Mira: footage masuk beberapa kali): TIADA apa dimulakan di sini. Claude tunggu butang That's all · Start pada kad (A.nvAll) */
  if(pkg);else if(!pov||u.out.length>1)nvReg(pov?Object.assign({},d,{out:d.out.filter(x=>x!=='reel')}):d);
  if(foot==='up')nvPick(item,stage,name);
  else if(foot==='air')nvAir(item,stage,name).then(()=>render(true)).catch(e=>toast('Mac mini did not answer: '+nvErr(e)+'. Press AirDrop in the card'));
  else toast(pkg?'Saved. Add footage, then press Start on the card':foot==='later'?'Saved. Add footage from the card any time':pov?'Saved. Press Send on the card':'Saved');
  if(pov)go('pov');else if(ui.view!=='to-edit')go('to-edit')};   /* dibuka dari Projects / Ideas: kad dan status footage ada di tab Video */

/* ---- upload dari iPhone: phone → Drive (osUp, sambung bila putus) → Mac mini (job foot_in). Senarai yang dah naik disimpan dalam phone:
        app tertutup di tengah jalan = yang dah naik tetap dihantar bila Studio dibuka semula. ---- */
const nvQ=()=>{try{return JSON.parse(localStorage.getItem('nvUp')||'{}')||{}}catch(e){return {}}};
const nvQput=(k,v)=>{const m=nvQ();if(v)m[k]=Object.assign(v,{at:Date.now()});else delete m[k];try{localStorage.setItem('nvUp',JSON.stringify(m))}catch(e){}};
function nvPick(item,stage,name){pickFile('video/*,image/*',F=>nvUpload(item,stage,name,F),true)}
async function nvUpload(item,stage,name,F){if((ui.fuUp||{})[item]){toast('Upload is already running');return}
  const big=F.filter(f=>f.size>2*1073741824),L=F.filter(f=>f.size&&f.size<=2*1073741824);if(big.length)toast(big.length+' clip'+(big.length>1?'s are':' is')+' over 2 GB. Use AirDrop for '+(big.length>1?'those':'that one'));if(!L.length)return;
  const tot=L.reduce((a,f)=>a+f.size,0),w={stage,name,n:L.length,files:[]},set=o=>{ui.fuUp=Object.assign({},ui.fuUp,{[item]:o})};let sent=0,bad='',drawn=0;
  if(typeof wakeOn==='function')wakeOn();nvQput(item,w);
  for(let i=0;i<L.length;i++){const f=L[i],nm=f.name||('clip-'+(i+1)+'.mov');set({i:i+1,n:L.length,name:nm,pct:Math.round(sent/tot*100)});render();
    try{const id=await osUp(f,v=>{const p=Math.min(99,Math.round((sent+f.size*Math.min(1,v))/tot*100)),t=Date.now();if(t-drawn>1500){drawn=t;nvQput(item,w);set({i:i+1,n:L.length,name:nm,pct:p});if($('#scrim').hidden)render()}});w.files.push({id,name:nm})}
    catch(e){bad=nvErr(e)}
    sent+=f.size;nvQput(item,w)}
  const m=Object.assign({},ui.fuUp);delete m[item];ui.fuUp=m;
  if(w.files.length<L.length)toast((L.length-w.files.length)+' of '+L.length+' clips did not upload: '+bad+'. Add them again from the card');
  await nvSend(item);render(true)}
async function nvSend(item){const w=nvQ()[item];if(!w)return;if(!w.files.length){nvQput(item);return}
  try{await studioCall('job_add',{type:'foot_in',input:{item,stage:w.stage,name:w.name,files:w.files}});nvQput(item);save('footin',{id:item,status:'proses',done:0,n:w.files.length,at:Date.now(),folder:w.stage+'/'+w.name},true);toast(w.files.length+' clips uploaded. The Mac mini is saving them')}
  catch(e){toast('Clips are in Drive, but the Mac mini was not told. Studio tries again by itself')}}
setInterval(()=>{if(mode!=='live')return;Object.entries(nvQ()).forEach(([k,w])=>{if((ui.fuUp||{})[k]||Date.now()-(w.at||0)<4*60000)return;nvQput(k,w);if(!w.files.length){nvQput(k);toast('An upload for "'+w.name+'" was interrupted. Add the clips again');return}
  if(w.files.length<w.n)toast(w.files.length+' of '+w.n+' clips for "'+w.name+'" arrived. Add the rest from the card');nvSend(k)})},30000);

/* ---- kad dalam tab Video ---- */
const nvOf=r=>{if(!r)return null;const d=r.kind==='f'?get('newvid',sbIdOf(r.key)):r.kind==='i'?(S.newvid||[]).find(x=>x.item===r.key):null;return d&&!d.closed?d:null};
const nvReel=d=>!!d&&d.out.includes('reel')&&d.type!=='pov';
const nvFi=d=>get('footin',d.item);
/* kad kekal dalam tab Video sampai semua video final, walaupun nama dia serupa video lama yang dah post */
const nvPkIdle=d=>{const o=get('oneshoot',d.id);return !o||!o.st||(o.st==='wait'&&!!o.closed)};   /* belum tekan Start (atau Cancel masa menunggu Filter) */
const nvPkWait=d=>{const o=get('oneshoot',d.id);return nvPkIdle(d)||(o.st==='wait'&&!o.closed)};   /* kad pakej: selepas One Shoot mula, osLive yang jaga kad */
const nvLive=key=>{const d=get('newvid',sbIdOf(key));if(!d||d.closed||d.key!==key)return false;if(d.pkg)return nvPkWait(d);return !nvReel(d)||!edAllDone(get('editor',d.id))};
const nvHas=d=>{const i=folderInfo(d.key),f=nvFi(d);return ((i&&i.clips)||0)>0||!!(f&&((+f.done||0)>0||(+f.have||0)>0))};
/* giliran siapa, sebelum sesi Claude ada */
function nvTurn(r,e){const d=nvOf(r);if(!d||e)return null;const me=t=>({k:'me',t}),run=t=>({k:'run',t}),s=get('nvst',d.id)||{},u=(ui.fuUp||{})[d.item],f=nvFi(d);
  if(u)return run('Uploading '+u.pct+'%');if(f&&f.status==='proses'&&Date.now()-(f.at||0)<3*36e5)return run('Saving clips '+(f.n?Math.round((f.done||0)/f.n*100):0)+'%');
  if(f&&f.status==='tunggu'&&Date.now()<(f.until||0))return me(f.ack?'AirDrop now':'Waiting for the Mac mini');
  if(jbErr('nv:'+d.id)||s.st==='error')return me('Did not work');if(!nvHas(d))return me('Add footage');
  if(d.pkg){const fs=typeof ftState==='function'?ftState(d.key):{};if(fs.need&&nvPkWait(d))return me('Filter footage · Lulus · Start');   /* 19 Dis petang: Lulus · Start dalam Editor terus mula */
    if(nvPkIdle(d))return me('All footage in? Press Start');const o=get('oneshoot',d.id);return o&&o.st==='wait'?run('Filter, then Claude starts'):null}
  if(s.st==='go')return run('Opening session');if(!nvReel(d))return s.st==='open'?{k:'me',t:'Check and close'}:teF1(r,e)?me('Filter footage first'):null;
  if(s.st==='open')return run('Opening session');
  if(/^01\./.test(d.stage))return null;
  const t=ftState(r.key);if(t.ok&&s.why!=='vo')return run('Starting soon');if(t.cur&&!t.rag)return run('Filter '+Math.round((get('ftap',d.id)||{}).pct||0)+'%');if(s.why==='vo')return me('Record VO');return me('Filter footage first')}
function nvBox(r,e){const d=nvOf(r);if(!d)return '';const x=esc(d.id),jk='nv:'+d.id,s=get('nvst',d.id)||{},er=jbErr(jk),reel=nvReel(d),hs=/^01\./.test(d.stage),off=off2()?' disabled':'';
  const f=nvFi(d),busy=(ui.fuUp||{})[d.item]||(f&&(f.status==='proses'||(f.status==='tunggu'&&Date.now()<(f.until||0)))),L=[];
  if((busy||(f&&f.status==='error'))&&r.kind==='f')L.push(fuStat0({id:d.item,folder:d.key}));
  if(!e&&!busy&&!nvHas(d))L.push(`<p><b>Add footage</b></p><div class="btns"><button type="button" class="btn sm solid tab" data-act="nvAir" data-id="${x}"${off}>AirDrop</button><button type="button" class="btn sm" data-act="nvUpGo" data-id="${x}">Upload from iPhone</button></div>`);
  else if(!e&&!busy&&!(d.pkg&&nvPkIdle(d))&&s.st!=='go'&&s.st!=='open'&&(d.foot==='up'||(f&&f.status==='error')))L.push(`<div class="btns"><button type="button" class="btn sm" data-act="nvUpGo" data-id="${x}">Add clips from iPhone</button></div>`);
  if(jbOf(jk))L.push(`<div class="btns">${jbBtn(jk,'Saving')}</div>${jbWait(jk)}`);
  else if(d.pkg){const P=typeof osMk==='function'?osMk(Object.assign({},d.pick),[]):[],o=get('oneshoot',d.id),idle=nvPkIdle(d);
    if(P.length&&nvPkWait(d)){L.push(`<div class="nvdir"><span><b>Package</b>${esc(P.map(p=>p.name).join(' · '))}${!idle?'<br>Claude starts after you press Lulus · Start in Filter':''}</span></div>`);
      if(idle&&!e&&nvHas(d)){const n=(folderInfo(d.key)||{}).clips||0,ft=typeof ftState==='function'?ftState(d.key):{ok:1},pc=Math.round((get('ftap',d.id)||{}).pct||0);
        L.push(`<div class="nvall"><p><b>${n?n+' clip'+(n>1?'s':'')+' in':'Footage is in'}</b><span>${busy?'More clips are arriving':ft.ok?'Filter approved':ft.need?'Filter done · check it':ft.cur?'Filter '+pc+'%':'Filter runs by itself'}</span></p>
          <div class="btns"><button type="button" class="btn sm" data-act="nvAir" data-id="${x}"${busy?' disabled':off}>+ AirDrop more</button><button type="button" class="btn sm" data-act="nvUpGo" data-id="${x}"${busy?' disabled':''}>+ Upload more</button></div>
          <p class="meta">${busy?'Start opens when the clips finish arriving.':'Add footage as many times as you like. Claude waits until you press Lulus · Start in Filter.'}</p>${ft.need&&!busy?`<div class="btns"><button type="button" class="btn sm solid tab" data-act="edGo" data-u="${esc(EDAPP+'&ft='+ft.id)}" data-n="${esc(d.name)}">Filter footage</button></div>`:''}</div>`)}}}
  else if(!e&&(er||s.st==='error'||(!s.st&&Date.now()-(d.created||0)>3*60000)))L.push(`<div class="kalwarn jbf"><b>${s.st==='error'?'Storyboard did not start':'The Mac mini has not saved this project yet'}</b><span>${esc((s.st==='error'&&s.msg)||(er&&er.m)||'')}</span><button type="button" class="btn sm" data-act="nvRe" data-id="${x}"${off}>Try again</button></div>`);
  else if(!e&&reel){const why=s.why==='vo'?'Record the VO. After that, ':hs?'After Enhance, or Skip retouch, ':'After you approve Filter, ';
    L.push(s.st==='go'||s.st==='open'?'<p><i class="spin"></i> Claude session is opening</p>':`<p>${why}Claude starts the storyboard by itself.</p>${nvLv('Medium','One storyboard session. The draft still waits for your okay')}`)}
  if(d.dir||!e)L.push(`<div class="nvdir"><span><b>Your direction</b>${esc(d.dir||'No direction yet')}</span>${e||s.st==='go'||s.st==='open'?'':`<button type="button" class="btn sm" data-act="nvEd" data-id="${x}">Edit</button>`}</div>`);
  if(d.out.includes('story')){const t=(S.stories||[]).filter(z=>z.key===d.key&&z.st!=='buang').sort((a,b)=>(b.created||0)-(a.created||0))[0],q=s.story||{};
    L.push(`<div class="nvdir"><span><b>Stories</b>${t?(t.st==='semak'?'Ready to approve':t.st==='buat'?'<i class="spin"></i> Mac mini is picking photos '+Math.round(+t.pct||5)+'%':'Approved'):q.st==='error'?'Not made. '+esc(q.msg||''):q.st==='run'?'<i class="spin"></i> Mac mini is picking photos 5%':q.st==='ok'?'Done':hs?'After Enhance or Skip retouch':d.type==='pov'?'After the clips arrive':'After Filter'}</span>${t&&t.st==='semak'?`<button type="button" class="btn sm" data-act="stEdit" data-id="${esc(t.id)}">Open</button>`:q.st==='error'&&!t?`<button type="button" class="btn sm" data-act="nvSt" data-id="${x}"${off}>Try again</button>`:''}</div>`)}
  if(d.out.includes('photo'))L.push(`<div class="nvdir"><span><b>Photo post</b>You arrange it in the Photo tab</span><button type="button" class="btn sm" data-act="nvPh">Open</button></div>`);
  if(!reel&&s.st==='open')L.push(`<div class="btns"><button type="button" class="btn sm" data-act="nvDone" data-id="${x}">Done, hide this card</button></div>`);
  return L.length?`<div class="nvbx">${L.join('')}</div>`:''}
const nvD=el=>get('newvid',el.dataset.id);
/* butang besar baris projek pakej yang belum mula (toedit.js panggil): '' = bukan projek pakej / dah mula / tiada footage */
function nvAllBtn(r){const d=nvOf(r);if(!d||!d.pkg||!nvPkIdle(d)||!nvHas(d))return '';const f=nvFi(d),busy=(ui.fuUp||{})[d.item]||(f&&(f.status==='proses'||(f.status==='tunggu'&&Date.now()<(f.until||0))));
  const fs=typeof ftState==='function'?ftState(d.key):{};if(fs.need&&!busy)return `<button class="btn sm solid tab" data-act="edGo" data-u="${esc(EDAPP+'&ft='+fs.id)}" data-n="${esc(d.name)}">Filter footage</button>`;   /* 19 Dis petang: Start = Lulus · Start dalam Filter */
  return `<button class="btn sm solid tab" data-act="nvAll" data-id="${esc(d.id)}"${busy||off2()?' disabled aria-disabled="true"':''}>That's all · Start</button>`}
/* That's all · Start: baru One Shoot dimulakan. Klip baru sampai (< 3 minit) atau belum ditapis = tunggu Filter dulu (st wait, Mac mini mula sendiri) */
A.nvAll=el=>{const d=nvD(el);if(!d||!d.pkg||!nvPkIdle(d))return;const n=(folderInfo(d.key)||{}).clips||0;
  confirmBox('Start now'+(n?' with '+n+' clip'+(n>1?'s':''):'')+'? Footage added after this is not in these videos.',()=>{const f=nvFi(d),ft=get('ftap',d.id)||{},hold=!!(+ft.nNew>0||(f&&Date.now()-Math.max(+f.at||0,+f.updated||0)<3*60000));
    osQueue({key:d.key,stage:d.stage,name:d.name,pick:d.pick,note:String(d.dir||'').slice(0,800),hold});render(true)},'Yes, start')};
A.nvAir=async el=>{const d=nvD(el);if(!d)return;el.disabled=true;el.innerHTML='<i class="spin"></i>Telling the Mac mini';try{await nvAir(d.item,d.stage,d.name)}catch(e){toast('Mac mini did not answer: '+nvErr(e))}render(true)};
A.nvUpGo=el=>{const d=nvD(el);if(d)nvPick(d.item,d.stage,d.name)};
A.nvUpPov=el=>{const p=get('pov',el.dataset.id);if(p)nvPick(p.id,pvqStage(),('POV '+fuSafe(p.f)).slice(0,60).trim())};
A.nvRe=el=>{const d=nvD(el);if(d)nvReg(d.type==='pov'?Object.assign({},d,{out:d.out.filter(x=>x!=='reel')}):d)};
A.nvSt=el=>{const d=nvD(el);if(d)jobGo('nv:'+d.id,'nv_go',{id:d.id,story:1},{est:15,lab:'Telling the Mac mini'}).catch(e=>toast('Could not send: '+nvErr(e)))};
A.nvPh=()=>go('threads');
A.nvEd=el=>{const d=nvD(el);if(d)modal(`<h2>Direction</h2><p class="meta" style="margin:-6px 0 10px">${esc(d.title)}</p><textarea class="inp" id="nvEdT" rows="7" maxlength="${NV_MAX}" aria-label="Direction">${esc(d.dir||'')}</textarea><div class="btns" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-act="closeModal">Cancel</button><button class="btn solid tab" data-act="nvEdSave" data-id="${esc(d.id)}">Save</button></div>`,TAB['to-edit'].c)};
A.nvEdSave=el=>{const d=nvD(el),t=$('#nvEdT');if(!d||!t)return;save('newvid',Object.assign({},d,{dir:t.value.trim().slice(0,NV_MAX)}));
  if(d.pkg){const o=get('oneshoot',d.id);if(o&&o.st==='wait')save('oneshoot',Object.assign({},o,{note:t.value.trim().slice(0,800)}))}closeModal();toast('Direction saved')};
/* kad dibuang / selesai: Mac mini berhenti menunggu, jadi tiada sesi Claude dibuka untuk projek yang Mira dah buang */
function nvClose(key){const d=get('newvid',sbIdOf(key))||(S.newvid||[]).find(x=>x.item===key);if(!d||d.closed)return;save('newvid',Object.assign({},d,{closed:Date.now()}),true);
  studioCall('job_add',{type:'nv_go',input:{id:d.id,off:1}}).catch(()=>{})}
A.nvDone=el=>{const d=nvD(el);if(!d)return;nvClose(d.key);markToEdit(d.key,'hidden');toast('Card hidden')};
