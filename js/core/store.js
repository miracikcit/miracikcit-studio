/* ---------- persistence ---------- */
const chains={};
function queue(path,fn){chains[path]=(chains[path]||Promise.resolve()).then(fn).catch(err=>{
  if(err&&err.code==='quota_exceeded')toast('Storan penuh. Padam beberapa item');
  else if(err&&err.code==='unavailable')setTimeout(()=>queue(path,fn),900);
  else toast('Tak dapat simpan. Cuba lagi')})}
function localSave(){try{localStorage.setItem('miracikcit-studio-v2',JSON.stringify(S))}catch(e){}}
function localLoad(){try{const d=JSON.parse(localStorage.getItem('miracikcit-studio-v2')||'null');if(d)Object.assign(S,d)}catch(e){}}
/* 3 Dis 2026: kerja auto yang MENULIS kad (autoAdvance, autoSheet, autoLinkFolders) hanya jalan selepas tarikan pertama dari Sheet.
   Sebelum tu S datang dari cache phone (boleh lama berhari-hari) dan save() tulis seluruh doc, jadi perubahan dari peranti lain
   tertimpa (3 Dis: kad BOYAMIC 2 balik ke Shoot). Semasa tarikan berjalan pun tak tulis (doc masuk satu-satu).
   Selepas setiap tarikan yang bawa data baru (atau tarikan pertama yang berjaya), kerja auto dijalankan semula. */
const freshData=()=>!(window.Studio&&Studio.fresh)||Studio.fresh();
if(window.Studio&&Studio.afterPull)Studio.afterPull(()=>{if(mode!=='live')return;autoAdvance();autoLinkFolders()});
function save(col,obj,silent){
  dataBump();if(!obj.id)obj.id=uid();obj.updated=Date.now();if(!obj.created)obj.created=obj.updated;
  const arr=S[col];const i=arr.findIndex(x=>x.id===obj.id);if(i>=0)arr[i]=obj;else arr.push(obj);
  if(!silent)render();
  if(DB){const body=clean(obj);queue(col+'/'+obj.id,()=>DB.collection(col).doc(obj.id).set(body))}else localSave();
  return obj}
function del(col,id){dataBump();S[col]=S[col].filter(x=>x.id!==id);render();if(DB)queue(col+'/'+id,()=>DB.collection(col).doc(id).delete());else localSave()}
function saveDoc(path,body){dataBump();if(DB)queue(path,()=>DB.doc(path).set(clean(body)));else localSave()}
const get=(col,id)=>S[col].find(x=>x.id===id);
async function initStore(){
  const timer=setTimeout(()=>{if(mode==='loading'){mode='slow';render()}},10000);
  let db=null;try{db=await claude.use('db')}catch(e){}
  claude.use('assets').then(a=>{ASSETS=a;render()}).catch(()=>{});
  claude.use('sample').then(a=>{SAMPLE=a}).catch(()=>{});
  claude.use('dictation').then(a=>{DICT=a;render()}).catch(()=>{});
  if(!db){clearTimeout(timer);mode='local';localLoad();render();return}
  DB=db;let got=0;const done=()=>{if(++got>=COLS.length&&mode!=='live'){mode='live';clearTimeout(timer);setTimeout(()=>{jobsFromSheet();autoAdvance();autoLinkFolders();if(typeof jbResume==='function')jbResume()},800)}};
  COLS.forEach(col=>{let first=true;DB.collection(col).onSnapshot(snap=>{S[col]=snap.docs.map(d=>Object.assign({},d.data(),{id:d.id}));if(col==='brlib')S[col]=brMerge(S[col]);if(col==='broll')S[col]=S[col].filter(b=>BR_VO.test(String(b.key||b.project||'').split('/')[0]));if(first){first=false;done()}renderSoon()},()=>{clearTimeout(timer);mode='error';render()})});
  ['folders','topost','toedit','toeditmarks','storage','storan','finalsup','pubfoot','rawfoot','footinv','rawplan','rawhold','sorterrun','airdrop','airvo','macq','edextra','sessions','penjaga','bestfail','kits','rasa','stickers','kitfonts','kitfav','footset','svtags','aiboard','tengok'].forEach(k=>DB.doc('sync/'+k).onSnapshot(snap=>{S.sync[k]=snap.exists?snap.data():null;renderSoon();if(k==='topost')autoAdvance();if(k==='toedit'&&mode==='live')autoLinkFolders()},()=>{}));
  DB.doc('reference/editstyles').onSnapshot(snap=>{S.styles=snap.exists?snap.data():null;renderSoon()},()=>{});
  DB.doc('settings/main').onSnapshot(snap=>{S.settings=snap.exists?Object.assign({},snap.data()):null;renderSoon()},()=>{});
}


/* brlib: doc besar dipecah oleh worker (brlib/<tempat>--p2 ...); gabung balik ikut place */
function brMerge(a){const m={};a.filter(d=>!d.part).forEach(d=>m[d.place]=Object.assign({},d,{clips:(d.clips||[]).slice()}));
 a.filter(d=>d.part).sort((x,y)=>x.part-y.part).forEach(d=>{const t=m[d.place];if(t)t.clips=t.clips.concat(d.clips||[])});return Object.values(m)}
/* B-roll untuk folder VO: 02 SOFT SELL VO + 03 VLOG & RUMAH (29 Nov; dulu 29. VLOG BATCH sahaja). Folder 01 / 04 tak tunjuk B-roll */
const BR_VO=/^0[23]\.|VLOG|SOFT SELL VO/i;
/* 7 Dis 2026 (Mira: footage 05. CREATIVE ditapis juga): folder yang footagenya ditapis ikut bahagian. Folder "POV ..." = klip yang dah dipilih, tak ditapis. */
const FT_ON=(stage,name)=>/^0[235]\./.test(stage||'')&&!/^POV /i.test(name||'');
