/* ---------- derived data ---------- */
const byStage=s=>S.items.filter(x=>x.stage===s).sort((a,b)=>(b.stageAt&&b.stageAt[s]||b.created||0)-(a.stageAt&&a.stageAt[s]||a.created||0));
function moveItem(it,stage,extra){const o=Object.assign({},it,extra||{},{stage});o.stageAt=Object.assign({},it.stageAt,{[stage]:Date.now()});save('items',o);toast('Dipindah ke '+TAB[STAGE_TAB[stage]].l)}
function toEditFolders(){const mk=S.sync.toeditmarks||{};const gone=k=>Math.max(((mk.done||{})[k]||0)+3*DAY,(mk.hidden||{})[k]||0);const out=[];
  (((S.sync.toedit||{}).stages)||[]).forEach(st=>(st.items||[]).forEach(it=>{const key=st.name+'/'+it.name;if((typeof osLive==='function'&&osLive(key))||(typeof nvLive==='function'&&nvLive(key)&&!((mk.hidden||{})[key]))||(typeof tePwOpen==='function'&&tePwOpen(key).length)){out.push(Object.assign({stage:st.name,key},it));return}   /* 11 Dis: projek yang masih ada draf terbuka dalam app Editor tak boleh hilang */const af=edAllFin(key);if(af&&(it.mtime||0)<=(af.updated||0)+DAY)return;if(!multiKey(key)&&(gone(key)>=(it.mtime||0)||folderRendered(it,key)||edFinal(key)))return;out.push(Object.assign({stage:st.name,key},it))}));return out}
/* 3 Dis 2026 (Mira: "kad boya jadi duplicate. Pastikan footage upload dalam kad yang betul"): footage disalin terus ke folder
   Finder "01. HARD SELL/BOYA" untuk kad "BOYAMIC 2 AI-Powered ..." (jenama BOYA). Dulu kad = folder hanya bila nama TEPAT sama,
   jadi keluar dua kad. Kini kad milik folder bila: (1) kad dipaut (it.folder = "<utama>/<nama>"), (2) nama sama, atau
   (3) edGuess: SATU sahaja folder dalam folder utama kad yang sepadan nama / jenama (edNameMatch), belum dipaut kad lain,
   dan tiada kad aktif lain yang sepadan folder tu. Lebih dari satu calon = tak teka (kad kekal, Mira paut sendiri). */
/* Padanan nama kad ↔ folder untuk tab Edit SAHAJA (itMatch umum kekal untuk Sheet). Tambahan 3 Dis 2026 (folder Finder 29 Nov):
   (a) nama folder tanpa jarak ada dalam tajuk kad ("HairDryer" ↔ "Love Best High Speed Hair Dryer"),
   (b) beza satu huruf dengan satu perkataan tajuk ("Magicbox" ↔ "myFirst Insta magiBox"). (a) dan (b): nama folder ≥ 6 huruf. */
function ed1(a,b){if(a===b)return true;const m=a.length,n=b.length;if(Math.abs(m-n)>1)return false;let i=0,j=0,d=0;
  while(i<m&&j<n){if(a[i]===b[j]){i++;j++;continue}if(++d>1)return false;if(m>n)i++;else if(n>m)j++;else{i++;j++}}return d+(m-i)+(n-j)<=1}
const edDg=x=>String(x||'').match(/\d+/g)||[];   /* nombor model mesti sama: "AirPods2" BUKAN "AirPods3", "iPhone1" BUKAN "iPhone15" */
function edNameMatch(it,name){if(itMatch(it,name))return true;const fn=nrm(name);if(fn.length<6)return false;
  const fd=edDg(name),td=edDg(it.title);if(!fd.every(d=>td.includes(d)))return false;
  if(nrm(it.title).includes(fn)||nrm((it.brand||'')+' '+it.title).includes(fn))return true;
  return String(it.title||'').toLowerCase().split(/[^a-z0-9]+/).some(w=>w.length>=6&&edDg(w).join()===fd.join()&&ed1(w,fn))}
/* Folder yang dah dituntut kad LAIN (semua tahap, termasuk folder batch + Kongsi) */
function edClaimed(it){const c=new Set();S.items.forEach(x=>{if(it&&x.id===it.id)return;if(String(x.folder||'').includes('/'))c.add(x.folder);(x.batches||[]).forEach(b=>b&&b.folder&&c.add(b.folder));if(x.shareF)c.add(x.shareF)});return c}
function edGuess(it,folders){const f=String((it&&it.folder)||'');if(!it||f.includes('/')||typeof itMatch!=='function')return null;
  if(typeof sbtOn==='function'&&sbtOn(it))return null;
  const claimed=edClaimed(it);   /* folder kad lain tak boleh diteka untuk kad ni */
  const act=S.items.filter(x=>x.stage==='toshoot'||x.stage==='shot'||x.stage==='toedit'||x.id===it.id),exact=new Set(act.map(x=>nrm(x.title)));
  const c=(folders||toEditFolders()).filter(o=>(!f||o.stage===f)&&nrm(o.name).length>=4&&!(typeof HELPER_DIR!=='undefined'&&HELPER_DIR.test(o.name))&&!claimed.has(o.key)&&!exact.has(nrm(o.name))&&edNameMatch(it,o.name));if(c.length!==1)return null;
  return act.some(x=>x.id!==it.id&&!String(x.folder||'').includes('/')&&(!x.folder||x.folder===c[0].stage)&&edNameMatch(x,c[0].name))?null:c[0]}
/* Kad dipaut = folder tu sahaja (tiada teka lain). Kad belum dipaut: nama sama dalam folder utama kad, atau edGuess. */
function edFolderOf(it,folders){if(!it)return null;folders=folders||toEditFolders();const f=String(it.folder||'');
  if(f.includes('/'))return folders.find(o=>o.key===f)||null;
  const cl=edClaimed(it);return folders.find(o=>(!f||o.stage===f)&&!cl.has(o.key)&&nrm(o.name)===nrm(it.title))||edGuess(it,folders)}
/* Tab Edit + kiraan Home: satu kad sahaja jadi pemilik setiap folder. Kad kedua yang tunjuk folder sama kekal kad sendiri (tak hilang). */
function edSplit(folders){folders=folders||toEditFolders();const own=new Map(),loose=[];
  byStage('toedit').forEach(it=>{const x=edFolderOf(it,folders);if(x&&!own.has(x.key))own.set(x.key,it);else loose.push(it)});return {own,loose}}
/* Simpan pautan yang pasti (edGuess) ke kad, supaya Shoot / Edit / EDIT NOW guna folder yang sama. Hanya folder yang dah ada footage.
   Sekali setiap kad setiap sesi. Tak jalan masa data tengah ditarik (freshData). */
const alSeen={};
function autoLinkFolders(){if(mode!=='live'||!freshData()||!S.sync.toedit)return;const F=toEditFolders();
  S.items.filter(it=>(it.stage==='toshoot'||it.stage==='toedit')&&!String(it.folder||'').includes('/')&&!alSeen[it.id]).forEach(it=>{const x=edGuess(it,F);if(!x||!((x.clips||0)+(x.images||0)))return;alSeen[it.id]=1;
    const nu=save('items',Object.assign({},it,{folder:x.key}));if(it.vo&&typeof tsVoSync==='function')tsVoSync(nu,true);toast('Kad "'+String(it.title||'').slice(0,32)+'" dipaut ke folder '+x.name)})}
/* Folder edit dianggap siap bila video final dengan nama produk tu muncul dalam 00. SIAP POST selepas folder diubah */
/* 13 Dis 2026: padan ikut NAMA PENUH folder dulu. Projek dalam app Editor tahu foldernya sendiri (dir) dan nama fail finalnya (finRes), jadi fail folder lain
   tak boleh tutup folder ni. Folder "… Batch 2" tak lagi dianggap siap sebab final Batch 1 (Boya_1) masih dalam 00. SIAP POST. Tekaan nama tinggal untuk fail tanpa projek (POV, edit sesi). */
const pwFolder=e=>{const a=(String(e.dir||'').split('/CLAUDE EDITS/')[1]||'').split('/');return a.length>1&&a[1]!=='videos'?a[0]+'/'+a[1]:''};
function finOwner(){const m=rmScope();if(m.finOwn)return m.finOwn;const M=new Map();(S.edpwa||[]).forEach(e=>{const k=pwFolder(e);if(k)(e.finRes||[]).forEach(r=>{if(r&&r.ok&&r.name)M.set(r.name,k)})});return m.finOwn=M}
function folderRendered(f,key){const files=((S.sync.topost||{}).files)||[];const fn=nrm(f.name);if(fn.length<4)return false;
  const own=finOwner(),bt=/batch\s*(\d+)/i.exec(f.name||''),t0=(f.mtime||0)-14*DAY;
  if(files.some(x=>own.get(x.name)===key&&(x.mtime||0)>=t0))return true;
  return files.some(x=>{if(own.has(x.name))return false;if(bt&&!nrm(x.name).startsWith(fn)&&!nrm(x.name).includes('batch'+bt[1]))return false;const t=nrm(String(x.name||'').split(/[_-]+/)[0]);return t.length>=4&&(fn.startsWith(t)||t.startsWith(fn))&&(x.mtime||0)>=t0})}
function markToEdit(key,kind){const m=Object.assign({done:{},hidden:{}},S.sync.toeditmarks||{});m[kind]=Object.assign({},m[kind],{[key]:Date.now()});S.sync.toeditmarks=m;render();saveDoc('sync/toeditmarks',m)}
function publishedEntries(sv){const map=new Map();
  if(sv)sv.groups.forEach(g=>{const n=g.rows.filter(isSettled).length;if(!n)return;const k=nrm(g.name);const e=map.get(k)||{key:k,name:g.name,vids:0,total:0,groups:[],tab:g.tab};e.vids+=n;e.total+=g.rows.length;e.groups.push(g);map.set(k,e)});
  byStage('published').filter(it=>!it.sheetMatched).forEach(it=>{const k=nrm(it.title);const e=map.get(k)||{key:k,name:it.title,vids:0,total:0,groups:[],tab:'APP',item:it};e.vids+=1;e.total+=1;if(!e.item)e.item=it;map.set(k,e)});
  S.published.forEach(p=>{const k=nrm(p.title||p.name);const e=map.get(k)||{key:k,name:p.title||p.name,vids:0,total:0,groups:[],tab:'FAIL',legacy:p};e.vids+=1;e.total+=1;map.set(k,e)});
  return [...map.values()]}
const fno=name=>{const m=String(name||'').match(/^(\d+)/);return m?m[1]:''};
const fnoBadge=n=>`<div class="fno" style="--fc:${FCOL[n]||'#8C8179'}">${esc(n||'·')}</div>`;


/* Sesi EDIT NOW tanda Siap / final dalam tracker Editor: folder edit tu dah render, keluar dari tab Edit */
/* Projek banyak video (tracker ada `videos` > 1): kekal dalam senarai sampai SEMUA video dah published dalam Sheet (2026-11-21, Mira) */
/* 26 Nov (Mira): GENTING ada 7 video tapi tracker tulis "Siap" lepas video pertama, storyboard Awana P1/P2 terlepas.
   Sekarang setiap video projek didaftar dalam `parts` [{id,name,file,url,status,final}] oleh sesi Claude; worker isi `final`
   setiap bahagian bila fail muncul dalam 00. SIAP POST. Projek dikira siap hanya bila SEMUA bahagian ada final. */
/* 11 Dis 2026 malam (Mira: "kenapa apa dalam Edit tak sama dalam Editor"): tracker `parts` ditulis sesi Claude dan TAK dikemas kini bila final dirender dari app Editor
   (GENTING: 3 'Draf' padahal dah final). Sumber benar = edpwa: bahagian yang link Editornya (?v=<id>) dah final 'siap' dikira final di SEMUA tab. */
const edPwFin=u=>{const m=/\/editor\/\?(?:[^#]*&)?v=([^&#]+)/.exec(String(u||''));if(!m)return false;let id=m[1];try{id=decodeURIComponent(id)}catch(x){}const d=(Array.isArray(S.edpwa)?S.edpwa:[]).find(x=>x&&x.id===id);return !!d&&d.final==='siap'};
const edParts=e=>(e&&Array.isArray(e.parts)?e.parts:[]).filter(p=>p&&typeof p==='object').map(p=>!p.final&&edPwFin(p.url)?Object.assign({},p,{final:'siap',status:'Siap'}):p);
const edTot=e=>Math.max(+e.videos||0,edParts(e).length);
const edFinN=e=>edParts(e).length?edParts(e).filter(p=>p.final).length:(e.finals||[]).length;
const edMulti=e=>edTot(e)>1;
function edPub(e){const sv=sheetView();if(!sv)return 0;const n=nrm(e.name||'');if(n.length<3)return 0;let c=0;sv.groups.forEach(g=>{if(nrm(g.name).startsWith(n))g.rows.forEach(r=>{if(isSettled(r)||r.posted.some(Boolean))c++})});return c}
function edDone(e){return edMulti(e)?(edParts(e).length||e.finals?edFinN(e)>=edTot(e):true)&&edPub(e)>=edTot(e):!!(e.final||/siap/i.test(e.status||''))}
/* 1 Dis 2026 (Mira: "yang dah siap render, kenapa tak keluar dari tab edit?"): projek banyak video keluar dari tab Edit sebaik SEMUA video ada final
   (dulu tunggu semua published). Footage baru masuk folder selepas tu (mtime lebih sehari selepas final) = kad keluar semula. */
const edAllFin=key=>S.editor.find(e=>e.folder===key&&edMulti(e)&&edTot(e)>0&&edFinN(e)>=edTot(e))||null;
const multiKey=key=>S.editor.some(e=>e.folder===key&&edMulti(e)&&!edDone(e));
function edFinal(key){return S.editor.some(e=>e.folder===key&&edDone(e))}
/* Video yang baru masuk 00. SIAP POST (3 hari), untuk jalur "Baru siap render" */
function freshFinals(){const files=((S.sync.topost||{}).files)||[];return files.filter(f=>(f.mtime||0)>Date.now()-1*DAY).sort((a,b)=>b.mtime-a.mtime)}
