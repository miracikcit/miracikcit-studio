/* ---------- TRIAL REELS (29 Nov 2026, Mira) ----------
   IG sahaja. Trial Reel = IG tunjuk pada BUKAN follower sahaja. Peraturan "opening / ending mesti berbeza" TAK terpakai di sini.
   Mac mini (mac-mini/trial.py) buat versi setiap final dalam 00. SIAP POST: Trial A zoom 1.05x, Trial B1 / B2 / B3 hook baru
   (2 s pertama kabur + teks hook), Trial C (peluang kedua, hanya bila A + B1 + B2 + B3 semua bawah separuh biasa).
   Doc `trials/<id>` = worker sahaja tulis (termasuk hasil post IG `ig[k]`). App tulis `trialmeta/<id>`:
   {acc, p:{<langkah>:{posted, at, views, shared, date, hold, skip}}}.
   Jadual (0 token, dikira dalam app): video lama (old) mula 30 Nov, video baru = final + 7 hari; setiap langkah seterusnya +7 hari;
   Trial C = sebaik perlu. Feed again: menang trial = final + 60 hari, kalah semua = + 120, lain = + 90.
   Had trial setiap akaun sehari ikut trauto/settings.cap (lalai 3: 10am, 2pm, 9pm) atau masa sendiri settings.times[acc].

   30 Nov 2026 (Trial Reels Auto, Mira lulus lakaran https://claude.ai/artifact/WvtM2qUX7L5Qmj8c6GVajz, "Setuju semua"):
   app tulis `trauto/plan` (7 hari ke depan, caption siap, sebab disekat) dan `trauto/settings` / `trauto/hooks`;
   Mac mini (mac-mini/igpost.py) post ikut plan, tarik stats 24j / 3 hari / 7 hari, soalan komen (`trauto/qs`) dan laporan
   mingguan (`trauto/learn`). Stats untuk BELAJAR sahaja, bukan ads / boost. Hard sell / belum tanda Soft TAK auto-post ke
   IG @miracikcit (Imbang Dua Akaun).

   3 Dis 2026 (Mira lulus lakaran v3, URL sama): Meta tak bagi verify, jadi SATU cara sahaja = satu ketik dari phone.
   - Butang "Post ke IG": Studio ambil fail trial (Drive, sekeping-sekeping `studioChunk`, disimpan dalam Cache `trial-vid`),
     tekan = caption disalin + helaian kongsi iPhone dengan video. Balik ke Studio: "Dah post?" ✓ Dah / Belum.
     ✓ = `trialmeta.p[k].posted` (Mac mini buang fail Mac + Drive, `trial.sweep_posted`).
   - Aliran lama DIBUANG: butang 🎥 Drive, Copy IG, tick "IG trial", kotak taip views, tick Shared, cip lama.
     Kotak Trial Reels Auto disorok selagi tiada akaun disambung (kod igpost.py kekal).
   - Views dibaca setiap Ahad oleh tugasan berjadual Claude (Claude in Chrome) -> `trauto/views` {items:{"id|k":{views,likes,at,link}}}
     (skrip `mac-mini/trviews.py`). Tiada kotak taip.
   - B2 / B3 hanya video berpotensi: Trial A atau B1 >= separuh biasa (`trPot`). Kedua-duanya lemah = terus Trial C, lepas tu berhenti.
   - Peringatan: kad Trial Reels di Home dengan bulat merah (`trHomeCard`). TIADA notifikasi luar / nombor ikon (Mira, 3 Dis). */
const TR_START='2026-11-30',TR_TIMES=['10:00','14:00','21:00'];
const TR_BASE={miracikcit:3000,miracikcitjuga:150};
const TR_KEYS=['zoom','hook','hookb','hookc','hookx'];
const TR_LBL={zoom:'Trial A · Zoom 1.05x',hook:'Trial B1 · New hook',hookb:'Trial B2 · Hook 2',hookc:'Trial B3 · Hook 3',hookx:'Trial C · Second chance',feed90:'Feed again'};
const TR_TAG={zoom:'Trial A · Zoom',hook:'Trial B1 · Hook',hookb:'Trial B2 · Hook',hookc:'Trial B3 · Hook',hookx:'Trial C · 2nd chance',feed90:'Feed again'};
const trMeta=id=>get('trialmeta',id)||{id,p:{}};
const trStep=(id,k)=>(trMeta(id).p||{})[k]||{};
function trSave(id,k,patch){const m=JSON.parse(JSON.stringify(trMeta(id)));m.p=m.p||{};m.p[k]=Object.assign({},m.p[k]||{},patch);save('trialmeta',m)}
const trSet=()=>get('trauto','settings')||{id:'settings'};
const trStat=()=>get('trauto','status')||{};
function trSetSave(patch){save('trauto',Object.assign({},trSet(),patch,{id:'settings'}));trPlanC.t=0}
function trTimes(acc){const s=trSet();const t=(s.times||{})[acc];if(Array.isArray(t)&&t.length)return t.slice().sort();const c=+s.cap||3;
  return c>=5?['09:00','12:00','15:00','18:00','21:00']:c===4?['10:00','13:00','17:00','21:00']:TR_TIMES}
const trIg=(t,k)=>((t&&t.ig)||{})[k]||{};
const trHookTxt=(t,k)=>k==='hook'?t.hook2||'':(t.hooks||{})[k]||'';
const trPosted=(t,k)=>!!(trStep(t.id,k).posted||trIg(t,k).st==='posted');
const trD3=(t,k)=>(trIg(t,k).stats||{}).d3||null;
const trVw=(id,k)=>((get('trauto','views')||{}).items||{})[id+'|'+k]||null;
const trViews=(t,k)=>{const d=trD3(t,k);if(d&&d.views!=null)return +d.views;const w=trVw(t.id,k);return w&&w.views!=null?+w.views:+trStep(t.id,k).views||0};
const trKnown=(t,k)=>!!(trD3(t,k)||trVw(t.id,k)||+trStep(t.id,k).views);
/* 3 Dis: video berpotensi? 'yes' = Trial A atau B1 >= separuh biasa (buat B2 / B3); 'no' = dua-dua dah ada views dan dua-dua lemah
   (terus Trial C, lepas tu berhenti); '' = belum tahu (tunggu bacaan Ahad). */
function trPot(t){const b=(TR_BASE[trAcc(t)]||3000)/2;if(['zoom','hook'].some(k=>trKnown(t,k)&&trViews(t,k)>=b))return 'yes';
  return ['zoom','hook'].every(k=>trPosted(t,k)&&trKnown(t,k))?'no':''}
const trHas=(t,k)=>trPosted(t,k)||!!trStep(t.id,k).date;
const trKeys=t=>{const p=trPot(t);return TR_KEYS.filter(k=>k==='zoom'||k==='hook'||(k==='hookx'?(t.needC||p==='no'||trHas(t,k)):(p==='yes'||trHas(t,k))))};
/* 4 Dis 2026 (Mira: kad Genting keluar video Eufloria dengan caption Genting versi bajet): fail bernombor (Genting_2) dah keluar
   dari To Post = tiada hook untuk padan, matchFile jatuh ke kad Sheet pertama "GENTING ...". Sekarang:
   trialmeta.sheet = nama kad Sheet yang dipin (Mira pilih / Claude set), dibaca DULU. Tiada pin + padanan tak pasti (trSibs) = tiada
   tajuk / caption Sheet; kad minta Mira pilih kad Sheet sebelum Post. Jangan teka caption. */
function trSibs(t,gs){const nm=t.src.replace(/\.(mp4|mov|m4v)$/i,'').split(/[_-]+/);const t1=nrm(nm[0]);if(!t1||t1.length<4||!/^\d+$/.test(nm[1]||''))return null;
  const f=(((S.sync||{}).topost||{}).files||[]).find(x=>x.name===t.src);if(f&&f.hook)return null;
  const c=gs.filter(g=>nrm(g.name).includes(t1));if(c.length<2)return null;
  const g=matchFile(t.src,gs);if(g&&(nrm(g.name).startsWith(t1+nm[1])||g.rows.some(r=>String(r.vid)===nm[1])))return null;return c}
function trRow(t){const gs=parseSheet()||[];if(!gs.length)return {g:null,r:null};const pin=trMeta(t.id).sheet;
  let g=pin?gs.find(x=>x.name===pin):null;if(!g&&!pin&&trSibs(t,gs))return {g:null,r:null};if(!g)g=matchFile(t.src,gs);if(!g)return {g:null,r:null};
  const vm=t.src.match(/_(\d+)(?:_|\.)/);const r=g.rows.find(x=>x.vid&&vm&&String(x.vid)===vm[1])||g.rows[0]||null;return {g,r}}
/* video AI (nama fail ...AI_1.mp4) TAK PERNAH ke @miracikcit: trial IG @miracikcitjuga (4 Dis 2026, Mira) */
/* 8 Dis 2026 (Mira): laluan trial ikut jenis video. Hard sell (PRODUCTS) + Video AI = IG @miracikcitjuga, creative (NON PRODUCT) = IG @miracikcit. Tiada baris Sheet = pilihan lama (trialmeta.acc / akaun jadual) */
function trAcc(t){if(/AI(?:[_-]\d+)?\.(mp4|mov|m4v)$/.test(t.src||''))return 'miracikcitjuga';const {g,r}=trRow(t);const tab=(r&&r.tab)||(g&&g.tab);if(tab)return tab==='NON'?'miracikcit':'miracikcitjuga';const m=trMeta(t.id);if(m.acc)return m.acc;return 'miracikcit'}
/* keputusan video: 'win' = mana-mana trial >= biasa selepas 3 hari, 'lose' = semua trial yang dah ada stats kalah, '' = belum tahu */
function trVerdict(t){const acc=trAcc(t),b=TR_BASE[acc]||3000;let any=0,win=0;TR_KEYS.forEach(k=>{if(!trPosted(t,k))return;const v=trViews(t,k);if(!v)return;any++;if(v>=b)win=1});
  return win?'win':any>=4||trPot(t)==='no'?'lose':''}
/* 7 Dis 2026 (Mira): butang Start / Stop posting trial dalam Bank Trial. Berhenti = tiada trial dijadual (yang dah post kekal nampak);
   Start = jadual dikira semula dari hari ni. Posting sahaja, TAK hidupkan production (trauto/prod). */
const trOff=()=>!!trSet().postOff;
/* fail dibuang tanpa dipost (gaya lama / Skip) = tak dijadual */
const trGone=(t,k)=>!!((t.steps||{})[k]||{}).purged&&!trPosted(t,k);
/* Pelan semua langkah: [{t, k, acc, date, time, posted, skip}] */
let trPlanC={t:0,v:null};
function trPlan(){if(Date.now()-trPlanC.t<3000&&trPlanC.v)return trPlanC.v;const today=ymd(new Date());const occ={},out=[];
  const ts=S.trials.filter(t=>t.steps).slice().sort((a,b)=>(b.made||0)-(a.made||0));
  /* had 3 trial SEHARI untuk semua akaun (5 Dis 2026, Mira); hari terlepas = dijadual ke hari kosong seterusnya */
  const CAP=3;const take=(acc,from)=>{const T=trTimes(acc);let d=from<today?today:from;for(let i=0;i<400;i++){const n=occ[d]||0;if(n<CAP){occ[d]=n+1;return {date:d,time:T[Math.min(n,T.length-1)]}}d=addDays(d,1)}return {date:d,time:T[0]}};
  const fix=(acc,d)=>{const T=trTimes(acc);const n=occ[d]||0;occ[d]=n+1;return T[Math.min(n,T.length-1)]};
  const made=t=>ymd(new Date(t.made||Date.now()));
  const keys=trKeys;
  /* langkah yang dah posted / dilangkau / tarikh dipin duduk dulu */
  ts.forEach(t=>keys(t).forEach(k=>{const s=trStep(t.id,k);const g=trIg(t,k);const acc=trAcc(t);
    if(trPosted(t,k)){const d=ymd(new Date(g.st==='posted'?g.at:s.at||Date.now()));out.push({t,k,acc,date:d,time:fix(acc,d),posted:1})}
    else if(s.skip||trGone(t,k)){}
    else if(s.date){out.push(Object.assign({t,k,acc},take(acc,s.date)))}}));
  /* Skip = buang terus (5 Dis 2026, Mira): tak dijadual, tak keluar di mana-mana */
  const has=(t,k)=>trStep(t.id,k).skip||trGone(t,k)||out.find(o=>o.t===t&&o.k===k);
  const prev={hook:'zoom',hookb:'hook',hookc:'hookb'};
  ['zoom','hook','hookb','hookc'].forEach(k=>ts.forEach(t=>{if(has(t,k)||!keys(t).includes(k))return;const acc=trAcc(t);
    const p=prev[k]&&out.find(o=>o.t===t&&o.k===prev[k]);const e=k==='zoom'?(t.old?TR_START:addDays(made(t),7)):addDays(p?p.date:TR_START,7);out.push(Object.assign({t,k,acc},take(acc,e)))}));
  ts.forEach(t=>{if(!keys(t).includes('hookx')||has(t,'hookx'))return;const acc=trAcc(t);const last=out.filter(o=>o.t===t&&o.posted&&o.k!=='feed90').map(o=>o.date).sort().pop()||today;out.push(Object.assign({t,k:'hookx',acc},take(acc,addDays(last,1))))});
  ts.forEach(t=>{const s=trStep(t.id,'feed90');const acc=trAcc(t);const vd=trVerdict(t);const gap=vd==='win'?60:vd==='lose'?120:90;
    const d=s.posted?ymd(new Date(s.at||Date.now())):s.date||addDays(made(t),gap);out.push({t,k:'feed90',acc,date:s.posted?d:(d<today?today:d),time:'',posted:s.posted?1:0})});
  const v=trOff()?out.filter(o=>o.posted||o.k==='feed90'):out;
  v.sort((a,b)=>(a.date+(a.time||'99')).localeCompare(b.date+(b.time||'99')));trPlanC={t:Date.now(),v};setTimeout(trPush,0);return v}
const trTitle=t=>{const {r}=trRow(t);const h=r&&noEmoji(String(r.caption||'').split('\n')[0]).trim();return t.hook0||h||t.title||t.src};
const trTitle2=t=>noEmoji(trTitle(t));
/* caption IG untuk satu langkah: caption Sheet, baris pertama = hook baru (langkah hook) */
function trCapText(t,k){const {g,r}=trRow(t);let cap=r?capVariants(r.caption,g&&g.shopee).ig:trTitle(t);const h=trHookTxt(t,k);
  if(k!=='zoom'&&h){const ls=cap.split('\n');ls[0]=h;cap=ls.join('\n')}return cap}
/* sebab langkah ni TAK boleh auto-post ('' = boleh) */
function trBlock(o){const t=o.t,k=o.k;const s=trStep(t.id,k);if(s.hold)return 'Held';if(trIg(t,k).st==='manual')return 'You post this one';
  const {r}=trRow(t);if(!r)return 'No caption in Sheet';
  return ''}
/* tulis trauto/plan untuk Mac mini: langkah trial 7 hari ke depan yang belum posted */
let trPushT=0;
function trPush(){if(typeof mode==='undefined'||mode!=='live'||!trPlanC.v||Date.now()-trPushT<15000)return;trPushT=Date.now();
  const today=ymd(new Date()),end=addDays(today,6);
  const items=trPlanC.v.filter(o=>o.k!=='feed90'&&!o.posted&&!o.skip&&o.date>=today&&o.date<=end)
    .map(o=>({id:o.t.id,k:o.k,acc:o.acc,date:o.date,time:o.time,cap:trCapText(o.t,o.k),block:trBlock(o)}));
  /* needC: video yang A + B1 dua-dua lemah; Mac mini tulis hook Trial C dan render (trial.py baca senarai ni) */
  const needC=[...new Set(S.trials.filter(t=>t.steps&&!t.needC&&trPot(t)==='no').map(t=>t.id))].sort();
  const cur=get('trauto','plan')||{};if(JSON.stringify(cur.items||[])===JSON.stringify(items)&&JSON.stringify(cur.needC||[])===JSON.stringify(needC))return;
  save('trauto',{id:'plan',at:Date.now(),items,needC},true)}
/* status auto satu langkah: {c, x} untuk pil, null = mod manual */
function trAuto(o){const t=o.t,k=o.k;if(k==='feed90')return null;const g=trIg(t,k),st=trStat(),set=trSet();
  if(g.st==='posted')return {c:'ok',x:'Posted by Mac'};if(trStep(t.id,k).posted)return null;
  if(g.st==='posting')return {c:'warn',x:'Posting to IG',spin:1};
  if(g.st==='error')return {c:'bad',x:'Failed: '+String(g.err||'').slice(0,90),err:1};
  /* 3 Dis: Mac tak pasti post dah terbit (jawapan IG terputus). Semak IG dulu sebelum Try again. */
  if(g.st==='check')return {c:'warn',x:'Check IG first, it may already be posted',err:1};
  if(trStep(t.id,k).skip)return {c:'muted',x:'Skipped'};
  const conn=(st.conn||{})[o.acc];if(!set.on||!conn||!conn.ok)return null;
  const b=trBlock(o);if(b)return {c:b==='Held'?'warn':'muted',x:b};
  if(set.paused)return {c:'warn',x:'Paused'};if((st.stop||{})[o.acc])return {c:'bad',x:'Stopped for @'+o.acc};
  return {c:'tr',x:'Auto '+(o.time?timeLbl(o.time):'')}}
const trTag=k=>`<span class="trtag${k==='feed90'?' f':''}">${TR_TAG[k]}</span>`;
function trBest(t){let best='zoom',bv=-1;TR_KEYS.forEach(k=>{const v=trViews(t,k);if(v>bv&&t.steps&&t.steps[k]&&t.steps[k].drive){bv=v;best=k}});return best}
/* fail satu langkah (Feed again = versi trial dengan views paling tinggi) */
const trFile=(t,k)=>(t.steps||{})[k==='feed90'?trBest(t):k]||{};
/* pil status fail yang belum sedia; '' = fail sedia di Drive */
function trVid(t,k){const s=trFile(t,k);
  if(s.purged)return `<span class="pill tpnf">${k==='feed90'?'Trial deleted · use the original video':'Posted · file deleted'}</span>`;
  if(s.st==='ready'&&s.drive)return '';
  const [txt,c]=s.st==='render'?['Making video','warn']:s.st==='upload'?['Upload '+(s.pct||0)+'%','warn']:s.st==='error'?['Failed on Mac','bad']:trPaused()?['Production berhenti','bad']:['Waiting for Mac','muted'];
  return `<span class="pill tpnf" style="--pc:var(--${c})">${c==='bad'?'':'<i class="spin"></i>'}${txt}</span>`}
const trAllDone=t=>trKeys(t).every(k=>trPosted(t,k)||trStep(t.id,k).skip)&&trStep(t.id,'feed90').posted;
/* ---------- Post ke IG (3 Dis 2026): video dari Drive ke phone, kemudian helaian kongsi iPhone ----------
   TRV[id|k] = {busy, pct, err, file}. Fail diambil satu demi satu bila senarai dipapar (app dibuka), disimpan dalam Cache `trial-vid`
   supaya buka semula tak muat turun lagi. navigator.share mesti dipanggil terus dalam ketikan, sebab tu fail disiapkan DULU. */
const TRV={};let trvRun=0;
const trPhone=()=>navigator.maxTouchPoints>1&&typeof navigator.canShare==='function'&&typeof File==='function';
const trLive=()=>typeof mode!=='undefined'&&mode==='live'&&!!window.studioChunk;
function trAskGet(){try{const a=JSON.parse(localStorage.getItem('trAsk')||'null');return a&&Date.now()-a.at<6*36e5?a.key:''}catch(e){return ''}}
function trAskSet(key){try{if(key)localStorage.setItem('trAsk',JSON.stringify({key,at:Date.now()}));else localStorage.removeItem('trAsk')}catch(e){}}
/* langkah yang perlu dipost hari ni (termasuk yang terlepas: pelan dah pindahkan ke hari ni), tak kira fail dah sedia atau belum */
function trDue(){if(!S.trials.length)return [];const today=ymd(new Date());
  return trPlan().filter(o=>o.k!=='feed90'&&o.date<=today&&!o.posted&&!o.skip&&!trFile(o.t,o.k).purged&&trIg(o.t,o.k).st!=='posting')}
/* 6 Dis (Mira): tracker + loader % — bar isi butang, pusing, MB diambil / jumlah */
const mb=n=>(n/1e6).toFixed(n<1e7?1:0);
const ldShort=q=>'<i class="spin"></i>'+(q.total?(q.pct||0)+'%':'…');
function ldTxt(q){return '<i class="spin"></i>'+(q.total?'Ambil '+(q.pct||0)+'% · '+mb(q.got||0)+'/'+mb(q.total)+' MB':'Menyambung ke Drive…')}
function ldPaint(sel,key,q){document.querySelectorAll('['+sel+']').forEach(b=>{if(b.getAttribute(sel)===key){b.classList.add('ldbar');b.style.setProperty('--p',(q.pct||0)+'%');b.innerHTML=b.dataset.sh?ldShort(q):ldTxt(q)}})}
function trvPaint(key){ldPaint('data-trvp',key,TRV[key]||{})}
const trvOf=(key,s)=>{const q=TRV[key];if(q&&q.drive&&q.drive!==s.drive&&!q.busy){delete TRV[key];return {}}return q||{}};
/* 7 Dis 2026 (Mira: "kena tunggu giliran, lepas tu lupa"): SATU giliran keping untuk semua video (kad posting, YouTube, trial).
   Diukur: 59 MB = 28 s (10 MB x 4) lawan 12 s (5 MB x 12). Keutamaan pr: 0 = Mira tekan, 1 = hari ni / lewat, 2 = trial, 3 = esok. Nombor kecil jalan dulu. */
/* CKTOP: video yang ditekan dapat 8 laluan tambahan, jadi tak tunggu keping video lain habis (Apps Script had 30 serentak) */
const CKQ=[],CKMAX=12,CKTOP=20,CKLEN=5000000;let ckRun=0;
function ckPump(){while(CKQ.length){let b=0;for(let i=1;i<CKQ.length;i++)if((CKQ[i].q.pr||0)<(CKQ[b].q.pr||0))b=i;if(ckRun>=(CKQ[b].q.pr?CKMAX:CKTOP))return;const j=CKQ.splice(b,1)[0];ckRun++;
  Promise.resolve().then(j.fn).then(j.ok,j.no).then(()=>{ckRun--;ckPump()})}}
const ckAdd=(q,fn)=>new Promise((ok,no)=>{CKQ.push({q,fn,ok,no});ckPump()});
const trvU=id=>'/trv/'+encodeURIComponent(id);
/* kunci cache: /trv/<id> = video penuh, /trv/<id>/<mula> = keping (video separuh siap). trvBase = bahagian /trv/<id> */
const trvBase=u=>new URL(u).pathname.split('/').slice(0,3).join('/');
/* video yang dah ada penuh dalam phone: terus sedia, tak beratur */
async function trvHit(key,s,ST,cn){const q=ST[key];if(q&&(q.file||q.busy))return !!q.file;if(!window.caches)return false;
  try{const r=await(await caches.open(cn)).match(trvU(s.drive));if(!r)return false;const b=await r.blob();if(!b.size||ST[key]&&ST[key].busy)return false;
    ST[key]={pct:100,drive:s.drive,file:new File([b],s.file||'trial.mp4',{type:'video/mp4'})};return true}catch(e){return false}}
/* 4 Dis: o = {st, cn, paint, pr} supaya kad posting To Publish (ready.js rpQueue) guna pengambil sama dengan simpanan + Cache sendiri.
   Setiap keping disimpan sebaik sampai: app ditutup / phone tidur di tengah jalan = sambung dari situ, bukan dari 0. */
async function trvGet(key,s,o){const ST=(o&&o.st)||TRV,cn=(o&&o.cn)||'trial-vid',paint=(o&&o.paint)||trvPaint,pr=o&&o.pr!=null?o.pr:2;
  if(ST===TRV)trvOf(key,s);if(ST[key]&&ST[key].busy){ST[key].pr=Math.min(ST[key].pr||0,pr);return}
  if(ST[key]&&ST[key].file||await trvHit(key,s,ST,cn))return;
  const q=ST[key]=ST[key]||{};const p0=Math.min(q.pr==null?9:q.pr,pr);if(q.busy||q.file){q.pr=p0;return}Object.assign(q,{busy:1,want:0,err:0,pct:0,got:0,total:0,drive:s.drive,pr:p0});paint(key);
  try{const c=window.caches?await caches.open(cn).catch(()=>null):null;const u=trvU(s.drive);
    const dec=j=>{const bin=atob(j.b64||'');const a=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);return a};
    const one=(st,len)=>ckAdd(q,async()=>{for(let n=0;;n++){try{return await studioChunk(s.drive,st,len)}catch(e){if(n>=2)throw e;await new Promise(r=>setTimeout(r,1500))}}});
    const wipe=async()=>{if(c)for(const rq of await c.keys())if(trvBase(rq.url)===u&&new URL(rq.url).pathname!==u)await c.delete(rq)};
    const run=async total=>{const offs=[];for(let st=0;st<total;st+=CKLEN)offs.push(st);const parts=[];let got=0,bad=0;q.total=total;
      const tick=()=>{q.got=got;q.pct=Math.min(99,Math.round(got/total*100));paint(key)};tick();
      await Promise.all(offs.map(async(st,i)=>{const want=Math.min(CKLEN,total-st),ku=u+'/'+st;
        const h=c&&await c.match(ku).catch(()=>null);if(h&&+h.headers.get('X-Total')===total){const b=await h.blob();if(b.size===want){parts[i]=b;got+=want;tick();return}}
        if(bad)return;const j=await one(st,CKLEN);if(+j.total!==total){bad=+j.total||-1;return}
        const a=dec(j);if(a.length!==want)throw new Error('short');parts[i]=a;
        if(c)try{await c.put(ku,new Response(a,{headers:{'Content-Type':'video/mp4','X-Total':String(total)}}));const r=await c.match(ku);const b=r&&await r.blob();if(b&&b.size===want)parts[i]=b}catch(e){}
        got+=want;tick()}));
      return bad?{bad}:{parts}};
    /* saiz dari Mac mini = semua keping terus jalan; tiada saiz (trial) = tanya dulu dengan 2 bait */
    let total=+s.size||+(await one(0,2)).total||0;if(!total)throw new Error('empty');
    let x=await run(total);if(x.bad>0){await wipe();x=await run(total=x.bad)}if(!x.parts)throw new Error('size');
    const blob=new Blob(x.parts,{type:'video/mp4'});if(blob.size!==total)throw new Error('short');
    let full=null;if(c){try{await c.put(u,new Response(blob,{headers:{'Content-Type':'video/mp4'}}));const r=await c.match(u);full=r&&await r.blob();if(full&&full.size!==total)full=null}catch(e){full=null}}
    q.file=new File([full||blob],s.file||'trial.mp4',{type:'video/mp4'});q.pct=100;if(full)await wipe().catch(()=>{})}
  catch(e){q.err=1}
  q.busy=0}
/* lukis semula hanya bila tab To Publish terbuka dan tiada medan sedang ditaip (jangan ganggu skrin lain) */
function trvShow(){const a=document.activeElement;if(location.hash.replace('#','')!=='ready'||a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))return;render(true)}
/* 3 Dis: IG @miracikcit = Soft sahaja (Imbang Dua Akaun). Belum ditanda Soft = tiada butang Post, kena tanda Soft / pindah akaun / Skip dulu. */
const trStop=o=>/Soft/.test(trBlock(o));
/* ambil fail semua trial hari ni, satu demi satu; buang simpanan fail yang dah tak perlu */
const trDueAll=()=>{const today=ymd(new Date());return trDue().concat(trPlan().filter(o=>o.k==='feed90'&&o.date<=today&&!o.posted&&!o.skip))};
async function trvQueue(){if(trvRun||!trPhone()||!trLive())return;trvRun=1;
  try{for(let n=0;n<12;n++){const o=trDueAll().find(x=>{const s=trFile(x.t,x.k);const q=trvOf(x.t.id+'|'+x.k,s);return s.st==='ready'&&s.drive&&!q.file&&!q.err&&!q.busy&&!trStop(x)});if(!o)break;
      await trvGet(o.t.id+'|'+o.k,trFile(o.t,o.k));trvShow()}
    const live=new Set(trDueAll().map(o=>o.t.id+'|'+o.k));Object.keys(TRV).forEach(k=>{if(!live.has(k)&&!TRV[k].busy)delete TRV[k]});
    if(window.caches){const keep=new Set(trDueAll().map(o=>'/trv/'+encodeURIComponent(trFile(o.t,o.k).drive||'')));const c=await caches.open('trial-vid');
      for(const rq of await c.keys()){if(!keep.has(trvBase(rq.url)))await c.delete(rq)}}}
  catch(e){}trvRun=0}
/* butang utama satu langkah yang perlu dipost: status fail / ambil video % / Post ke IG / soalan "Dah post?" */
function trPostBtn(o){const t=o.t,k=o.k,key=t.id+'|'+k;const id=esc(key);const s=trFile(t,k);const q=trvOf(key,s);
  const skip=`<button type="button" class="btn sm trsk" data-act="trSkip" data-id="${id}">Skip</button>`;
  if(trAskGet()===key)return `<div class="trask2"><b>Posted?</b><div class="btns"><button type="button" class="btn solid trb" data-act="trYes" data-id="${id}">✓ Dah</button><button type="button" class="btn" data-act="trNo" data-id="${id}">Not yet</button></div>
    <button type="button" class="btn sm" data-act="trCapAgain" data-id="${id}">Copy caption again</button></div>`;
  if(!trMeta(t.id).sheet){const sib=trSibs(t,parseSheet()||[]);if(sib)return `<div class="trpb"><span class="meta" style="color:var(--bad);flex:1 1 100%">Caption not sure. Which Sheet card is this video?</span>${sib.map(g=>`<button type="button" class="btn sm" data-act="trPin" data-id="${id}" data-g="${esc(g.name)}">${esc(g.name)}</button>`).join('')}${skip}</div>`}
  if(trStop(o))return `<div class="trpb"><span class="meta" style="color:var(--bad);flex:1 1 100%">Not marked Soft, so it cannot go to IG @miracikcit. Mark it Soft in its posting card, or move it to @miracikcitjuga.</span><button type="button" class="btn sm" data-act="trMove" data-id="${id}">✎ Move account</button>${skip}</div>`;
  const st=trVid(t,k);if(st)return `<div class="trpb">${st}${skip}</div>`;
  if(!trPhone())return `<div class="trpb"><span class="pill tpnf">Post from Studio on your iPhone</span><button type="button" class="btn sm" data-act="trYes" data-id="${id}">✓ Posted</button><button type="button" class="btn sm trcap" data-act="trCapAgain" data-id="${id}">Copy caption</button>${skip}</div>`;
  if(!trLive())return `<div class="trpb"><span class="pill tpnf">Needs Studio connection</span></div>`;
  if(q.file)return `<div class="trpb"><button type="button" class="btn solid trb trpost" data-act="trIg" data-id="${id}">Post to IG</button><button type="button" class="btn sm trcap" data-act="trCapAgain" data-id="${id}">Copy caption</button><button type="button" class="btn sm" data-act="trYes" data-id="${id}">✓ Posted</button>${skip}</div>`;
  if(q.err)return `<div class="trpb"><button type="button" class="btn trpost" data-act="trGet" data-id="${id}">Video failed · Try again</button>${skip}</div>`;
  return `<div class="trpb"><button type="button" class="btn trpost${q.busy?' ldbar':''}" data-act="trNow" data-trvp="${id}"${q.busy?` style="--p:${q.pct||0}%"`:''}>${q.busy?ldTxt(q):'<i class="spin"></i>Get first'}</button><button type="button" class="btn sm trcap" data-act="trCapAgain" data-id="${id}">Copy caption</button>${skip}</div>`}
/* Senarai "Trial hari ni" (atas kad Trial): satu kad kecil setiap trial, satu butang */
function trToday(){const L=trDue();const today=ymd(new Date());const done=trPlan().filter(o=>o.k!=='feed90'&&o.posted&&o.date===today).length;
  if(!L.length)return done?`<p class="tpday" id="trtoday" style="margin-top:14px">Trial IG today</p><div class="empty">All ${done} trial${done>1?'s':''} posted today ✓</div>`:'';
  if(trPhone()&&trLive())setTimeout(trvQueue,0);
  return `<p class="tpday" id="trtoday" style="margin-top:14px">Trial IG today <span class="trdot">${L.length}</span></p><div class="list trtd">${L.map(o=>{
    return `<div class="card glass tpc tr" id="trt-${esc(o.t.id)}-${o.k}"><div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">${trTag(o.k)}${tpWho(o.acc)}${o.time?`<span class="meta">schedule ${timeLbl(o.time)}</span>`:''}</div>
      <h3 style="font-size:14px;margin:6px 0 2px">${esc(trTitle2(o.t))}</h3>${o.k!=='zoom'&&trHookTxt(o.t,o.k)?`<div class="meta">Hook: ${esc(trHookTxt(o.t,o.k))}</div>`:''}
      ${trPostBtn(o)}</div>`}).join('')}</div>`}
/* Jadual: sel dalam hari (dipanggil dari tpSched) */
function trDayItems(date){return S.trials.length?trPlan().filter(o=>o.date===date&&!o.skip):[]}
function trDay(L){if(!L.length)return '';const times=[...new Set(L.map(o=>o.time||''))].sort((a,b)=>(a||'99').localeCompare(b||'99'));
  return `<p class="pp-sec">Trial reels · IG only</p><div class="tpslots">${times.map(t=>{const m=t?(String(timeLbl(t)).match(/^(.*?)(am|pm)$/)||[0,timeLbl(t),'']):[0,'Any',''];
    return `<div class="tpslot"><span class="tptm">${m[1]}<small>${m[2].toUpperCase()}</small></span>${SCHED_ACC.map(a=>{const os=L.filter(o=>(o.time||'')===t&&o.acc===a);if(!os.length)return '<div></div>';
      return os.map(o=>{const done=trPosted(o.t,o.k)||o.k==='feed90'&&trStep(o.t.id,o.k).posted;const au=trAuto(o);
        const tick=au&&!done?`<span class="pill trau ${au.c}">${au.spin?'<i class="spin"></i>':''}${esc(au.x)}</span>`:`<span class="pill trau ${done?'ok':'tr'}">${done?'Posted':o.k==='feed90'?'IG feed':'IG trial'}</span>`;
        return `<div class="tpcell glass tr${done?' all':''}">${tpWho(a)}${done?`<span class="tpok" aria-label="Posted">✓</span>`:`<button type="button" class="tpjump" data-act="tpJump" data-id="trv-${esc(o.t.id)}-${o.k}" aria-label="Jump to trial card">↓</button>`}${trTag(o.k)}<span class="tphook">${esc(trTitle2(o.t))}</span><div class="tptk">${tick}</div></div>`}).join('')}).join('')}</div>`}).join('')}</div>`}
/* stats yang Mac mini tarik: hari ke-3 kalau ada, kalau tak 24 jam */
function trStatsHtml(t,k,base){const st=trIg(t,k).stats||{};const d=st.d7||st.d3||st.d1;if(!d)return '';const lbl=st.d7?'Day 7':st.d3?'Day 3':'24 hours';
  const v=+d.views||0;const win=st.d3&&(+st.d3.views||0)>=base;
  return `<div class="trst"><div><b>${v.toLocaleString()}</b>views</div><div><b>${d.pct!=null?d.pct+'%':'·'}</b>watched</div><div><b>${(+d.saved||0).toLocaleString()}</b>saves</div><div><b>${(+d.shares||0).toLocaleString()}</b>shares</div></div>
    <div class="trview"><span class="tpgl">${lbl}</span>${st.d3?(win?`<span class="pill" style="--pc:var(--ok)">Winner · ${(+st.d3.views).toLocaleString()}</span>`:`<span class="pill">Below normal ${base.toLocaleString()}</span>`):''}${trIg(t,k).link?`<a class="pill tpnf" href="${esc(trIg(t,k).link)}" target="_blank" rel="noopener">Open in IG</a>`:''}</div>`}
/* Baris satu langkah dalam kad Trial (gaya baris .vid kad posting) */
function trRowHtml(o){const {t,k,acc}=o;const s=trStep(t.id,k);const id=t.id+'|'+k;const base=TR_BASE[acc]||3000;const v=trViews(t,k);const today=ymd(new Date());
  const posted=k==='feed90'?!!s.posted:trPosted(t,k);const au=trAuto(o);const g=trIg(t,k);
  const late=!posted&&!o.skip&&dayDiff(today,o.date)<=0&&!au;
  const when=`<button type="button" class="pill tpwhen${late?' late':''}" data-act="trMove" data-id="${esc(id)}">${esc(tpDayLbl(o.date))}${o.time?' · '+timeLbl(o.time):''} ✎</button>`;
  const ht=trHookTxt(t,k);
  const ttl=k==='zoom'?'Same video, zoomed 1.05x':k==='feed90'?'Normal post (not a trial). Video = the version with more views'
    :`${k==='hookx'?'Second chance, winner-style hook':'New hook'}: <b>${esc(ht||(trPaused()?'belum ditulis':'writing…'))}</b> ${posted?'':`<button type="button" class="pill tpnf" data-act="trHook" data-id="${esc(id)}">Change ✎</button>`}`;
  const autoRow=au&&!posted?`<div class="trview"><span class="pill trau ${au.c}">${au.spin?'<i class="spin"></i>':''}${esc(au.x)}</span>${au.err
      ?`<button type="button" class="btn sm" data-act="igTrialRetry" data-id="${esc(id)}">Try again</button><button type="button" class="btn sm" data-act="trMine" data-id="${esc(id)}">Post myself</button>`
      :g.st==='posting'?'':`<button type="button" class="btn sm" data-act="trHold" data-id="${esc(id)}">${s.hold?'Resume':'Hold'}</button><button type="button" class="btn sm" data-act="trSkip" data-id="${esc(id)}">${s.skip?'Undo skip':'Skip'}</button>`}</div>`
    :o.skip?`<div class="trview"><span class="pill">Skipped</span><button type="button" class="btn sm" data-act="trSkip" data-id="${esc(id)}">Undo skip</button></div>`:'';
  const auto=g.st==='posted';
  const stats=auto?trStatsHtml(t,k,base):'';
  /* views: Mac mini (auto) atau bacaan Ahad (trauto/views). Tiada kotak taip. */
  const w=trVw(t.id,k);
  const res=posted&&k!=='feed90'&&!auto?`<div class="trview">${v?`<span class="pill" style="--pc:var(--${v>=base?'ok':'muted'})">${v>=base?'Winner · ':v>=base/2?'Has potential · ':'Below normal · '}${v.toLocaleString()} views</span>${w&&w.at?`<span class="meta">read ${esc(tpDayLbl(ymd(new Date(w.at))))}</span>`:''}${w&&w.link?`<a class="pill tpnf" href="${esc(w.link)}" target="_blank" rel="noopener">Open in IG</a>`:''}`
      :`<span class="meta">Views are read on Sunday</span>`}<button type="button" class="pill tpnf" data-act="trUndo" data-id="${esc(id)}">Not posted? Undo</button></div>`:'';
  const due=!posted&&!o.skip&&!(au&&!posted)&&o.date<=today;
  if(due&&k==='feed90'&&trPhone()&&trLive())setTimeout(trvQueue,0);
  const manual=due?(k==='feed90'?trPostBtn(o):`<div class="trview"><button type="button" class="pill tpnf" data-act="trGo">↑ In today's list</button></div>`)
    :!posted&&!o.skip&&!(au&&!posted)?`<div class="trview"><button type="button" class="btn sm" data-act="trSkip" data-id="${esc(id)}">Skip</button></div>`:'';
  return `<div class="vid${posted&&(k==='feed90'||v&&v<base/2||auto)||o.skip?' trdone':''}" id="trv-${esc(t.id)}-${k}">
    <div class="rowh" style="align-items:center;gap:6px"><div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0">${when}${trTag(k)}<i class="tpbr"></i>${tpWho(acc)}</div><div class="tptop">${posted?'':trVid(t,k)}</div></div>
    <div class="tptitle">${ttl}</div>${autoRow}${stats}${manual}${res}${auto&&v>=base?`<div class="trview"><span class="meta">IG shares it to your followers if it performs</span></div>`:''}</div>`}
/* ---------- kotak Trial Reels Auto (atas kad Trial) ---------- */
function trAutoBox(){const set=trSet(),st=trStat();const conn=st.conn||{};const any=SCHED_ACC.some(a=>(conn[a]||{}).ok);
  const accs=SCHED_ACC.map(a=>{const c=conn[a]||{};const stop=(st.stop||{})[a];
    return `<div class="trac"><span>${tpWho(a)}</span>${c.ok?`<span class="pill" style="--pc:var(--ok)">Connected${c.exp?' · key until '+esc(tpDayLbl(ymd(new Date(c.exp)))):''}</span>`:c.err?`<span class="pill" style="--pc:var(--bad)">Key problem</span>`:'<span class="pill">Not connected</span>'}
      ${stop?`<span class="pill" style="--pc:var(--bad)">Stopped</span><button type="button" class="btn sm" data-act="trUnstop" data-id="${a}">Try again</button>`:''}</div>${stop?`<p class="meta" style="margin:2px 0 6px">${esc(stop)}</p>`:''}`}).join('');
  /* 3 Dis: Meta belum disambung = kotak Auto disorok terus (tiada UI mengelirukan). Laporan + soalan komen kekal. */
  if(!any)return trLearnBox()+trQsBox();
  const on=!!set.on,cap=trTimes('miracikcit').length,grad=set.grad||'auto';
  const ask=on&&set.onAt&&Date.now()-set.onAt>14*864e5&&(+set.cap||3)<5&&!set.capAsked;
  return `<div class="card glass tpc tr trauto"><div class="rowh"><h3 style="font-size:14px">Trial Reels Auto</h3>${tok(0)}</div>${accs}
    <div class="trrow"><span class="tpgl">Auto post</span><div class="btns"><button type="button" class="btn sm${on?' solid trb':''}" data-act="trAutoOn" data-x="1">On</button><button type="button" class="btn sm${on?'':' solid trb'}" data-act="trAutoOn" data-x="0">Off</button>${on?`<button type="button" class="btn sm${set.paused?' solid trb':''}" data-act="trPause">${set.paused?'Resume all':'Pause all'}</button>`:''}</div></div>
    <div class="trrow"><span class="tpgl">Per day</span><div class="btns">${[3,4,5].map(n=>`<button type="button" class="btn sm${cap===n&&!(set.times||{}).miracikcit?' solid trb':''}" data-act="trCapSet" data-x="${n}">${n}</button>`).join('')}<button type="button" class="btn sm${(set.times||{}).miracikcit?' solid trb':''}" data-act="trTimesEd">Own times</button></div></div>
    <div class="trrow"><span class="tpgl">Winner</span><div class="btns"><button type="button" class="btn sm${grad==='auto'?' solid trb':''}" data-act="trGrad" data-x="auto">IG shares it</button><button type="button" class="btn sm${grad==='manual'?' solid trb':''}" data-act="trGrad" data-x="manual">I share myself</button></div></div>
    ${ask?`<div class="trask"><span>2 weeks of auto trials done. Go up to 5 a day?</span><button type="button" class="btn sm solid trb" data-act="trCapSet" data-x="5">Yes, 5</button><button type="button" class="btn sm" data-act="trCapNo">Not now</button></div>`:''}
    ${on?'':'<p class="meta">Off: you post trials yourself like before. Studio still pulls stats for trials the Mac posted.</p>'}</div>${trLearnBox()}${trQsBox()}`}
/* laporan mingguan "Apa yang menang" (ditulis Mac mini Ahad malam) */
function trLearnBox(){const L=get('trauto','learn');const set=trSet();const H=get('trauto','hooks')||{};const slot=trSlotTip();
  const fresh=L&&L.status==='baru'&&!(set.learnSkip||[]).includes(L.week)&&!(H.ok||[]).some(x=>x.week===L.week);
  if(!fresh&&!slot)return '';
  return `<div class="card glass tpc tr trlearn"><div class="rowh"><h3 style="font-size:14px">What won${fresh?' · week '+esc(String(L.week).split('-W')[1]||''):''}</h3>${tok(fresh?6000:0,'laporan mingguan','Sonnet')}</div>
    ${fresh?`<ul class="insol">${(L.points||[]).map(p=>`<li>${esc(p)}</li>`).join('')}</ul>
    ${(L.hooks||[]).length?`<p class="tpgl">Winning hooks</p><div class="trhk">${L.hooks.map(h=>`<span>${esc(h)}</span>`).join('')}</div>`:''}
    ${(L.avoid||[]).length?`<p class="tpgl" style="margin-top:8px">Avoid</p><ul class="insol">${L.avoid.map(p=>`<li>${esc(p)}</li>`).join('')}</ul>`:''}
    <div class="btns" style="justify-content:flex-end;margin-top:8px"><button type="button" class="btn sm" data-act="trLearnNo">✕ Ignore</button><button type="button" class="btn sm solid trb" data-act="trLearnOk">✓ Use for hooks &amp; scripts</button></div>`:''}
    ${slot?`<div class="trask"><span>${slot}</span><button type="button" class="btn sm" data-act="trTimesEd">Change times</button></div>`:''}</div>`}
/* masa post paling kuat / lemah (0 token): perlukan 3 minggu data, 6 trial dengan stats hari ke-3 setiap akaun */
function trSlotTip(){const by={},first={};S.trials.forEach(t=>Object.values(t.ig||{}).forEach(g=>{const d=(g.stats||{}).d3;if(!d||!g.at||!g.acc)return;
    first[g.acc]=Math.min(first[g.acc]||Infinity,g.at);const h=new Date(g.at).getHours();const k=g.acc+'|'+String(h).padStart(2,'0')+':00';(by[k]=by[k]||[]).push(+d.views||0)}));
  const out=[];SCHED_ACC.forEach(a=>{if(!first[a]||Date.now()-first[a]<21*864e5)return;const rows=Object.entries(by).filter(([k,v])=>k.startsWith(a+'|')&&v.length>=2)
      .map(([k,v])=>({h:k.split('|')[1],avg:v.reduce((x,y)=>x+y,0)/v.length,n:v.length}));if(rows.length<3||rows.reduce((x,r)=>x+r.n,0)<6)return;
    rows.sort((x,y)=>y.avg-x.avg);const b=rows[0],w=rows[rows.length-1];if(b.avg<w.avg*1.3)return;
    out.push(`@${a}: ${timeLbl(b.h)} is strongest (${Math.round(b.avg).toLocaleString()} views avg), ${timeLbl(w.h)} weakest (${Math.round(w.avg).toLocaleString()}).`)});
  return out.map(esc).join(' ')}
/* soalan dari komen trial (orang bukan follower) */
function trQsBox(){const Q=(get('trauto','qs')||{}).items||[];const set=trSet();const done=set.qsDone||[];const L=Q.filter(q=>!done.includes(q.at+'')).slice(-6).reverse();if(!L.length)return '';
  return `<div class="card glass tpc tr"><div class="rowh"><h3 style="font-size:14px">Questions from trial comments</h3>${tok(0)}</div>
    ${L.map(q=>`<div class="trq"><p>${esc(q.t)}</p><span class="meta">${esc(q.src||'')}</span><div class="btns"><button type="button" class="btn sm" data-act="trQsDel" data-id="${q.at}">✕</button><button type="button" class="btn sm solid trb" data-act="trQsIdea" data-id="${q.at}">Make idea</button></div></div>`).join('')}</div>`}
/* ---------- Bank Trial (7 Dis 2026, Mira: "list berapa video dalam bank untuk trial reels dan jenis dia") ----------
   Bank = fail trial yang dah siap dan BELUM post. Dibaca dari trials/<id>.steps (Mac mini), 0 token. look:'baru' = pembukaan tajam (tanpa kabur).
   Siap di Mac tapi gagal naik Drive = dikira berasingan (belum boleh post dari phone). Skip = tak dikira. trauto/prod.paused = production berhenti. */
const TRB=[['zoom','Trial A · Zoom','Video sama, zum 1.05x'],['new','Trial B · Gaya baru','Pembukaan tajam, hook baru'],['old','Trial B · Gaya lama','2 saat pertama kabur'],['hookx','Trial C','Peluang kedua']];
const TRB_S={zoom:'A',hook:'B1',hookb:'B2',hookc:'B3',hookx:'C'};
let trbOpen=false,trbF='';
const trPaused=()=>!!(get('trauto','prod')||{}).paused;
function trBank(){const out=[];S.trials.forEach(t=>TR_KEYS.forEach(k=>{const s=(t.steps||{})[k];if(!s||!s.file||s.purged||trPosted(t,k)||trStep(t.id,k).skip)return;
    const ok=s.st==='ready'&&!!s.drive;if(!ok&&s.st!=='error')return;out.push({t,k,ok,ty:k==='zoom'||k==='hookx'?k:s.look==='baru'?'new':'old'})}));return out}
function trBankBox(){const B=trBank(),ok=B.filter(o=>o.ok),bad=B.length-ok.length;const L=trbF==='bad'?B.filter(o=>!o.ok):trbF?ok.filter(o=>o.ty===trbF):B;
  const sk=S.trials.reduce((n,t)=>n+TR_KEYS.filter(k=>{const s=(t.steps||{})[k];return s&&s.file&&!s.purged&&!trPosted(t,k)&&trStep(t.id,k).skip}).length,0);
  const by=new Map();L.forEach(o=>{if(!by.has(o.t))by.set(o.t,[]);by.get(o.t).push(o)});
  const rows=[...by].sort((a,b)=>String(a[0].title||a[0].src).localeCompare(String(b[0].title||b[0].src),undefined,{numeric:true}));
  const ty=(f,n,x,d)=>`<button type="button" class="trbt" aria-pressed="${trbF===f}" data-act="trBankF" data-x="${f}"><b>${n}</b><span>${x}<small>${d}</small></span></button>`;
  return `<div class="card glass tpc tr" id="trbank"><div class="rowh"><div><h3 style="font-size:14px">Bank Trial · ${ok.length} ready to post</h3><div class="meta">From ${new Set(ok.map(o=>o.t)).size} original videos. Not posted yet only.${sk?' '+sk+' more you skipped, not counted.':''}</div></div>${trPaused()?'<span class="pill" style="--pc:var(--warn)">Production stopped</span>':''}</div>
    <div class="trbg">${TRB.map(([f,x,d])=>{const n=ok.filter(o=>o.ty===f).length;return n||f==='zoom'||f==='new'?ty(f,n,x,d):''}).join('')}${bad?ty('bad',bad,'Not on Drive yet','On the Mac, cannot post yet'):''}</div>
    <div class="trpb" style="margin:0 0 12px"><button type="button" class="btn trpost${trOff()?' solid trb':''}" data-act="trPostSw">${trOff()?'▶ Start posting trial':'❚❚ Stop posting trial'}</button><span class="meta" style="flex:1 1 100%">${trOff()?'Posting is stopped. Press Start: the schedule restarts from today.':'Posting is on, up to 3 trials a day.'}</span></div>
    <button type="button" class="btn sm" data-act="trBankT" aria-expanded="${trbOpen}">${trbOpen?'Close list':'View list'}</button>
    ${trbOpen?`<div class="trbl">${rows.map(([t,os])=>`<div class="trbr"><span>${esc(t.title||t.src)}${os.filter(o=>o.k!=='zoom'&&trHookTxt(o.t,o.k)).map(o=>`<small>${TRB_S[o.k]}: ${esc(trHookTxt(o.t,o.k))}</small>`).join('')}</span><span class="trbk">${os.map(o=>`<i class="${o.ok?o.ty:'bad'}">${TRB_S[o.k]}${!o.ok?' · Mac':o.ty==='new'?' · baru':o.ty==='old'?' · lama':''}</i>`).join('')}</span></div>`).join('')||'<div class="empty">No videos of this type.</div>'}</div>`:''}
    <p class="meta" style="margin-top:10px">Kept on Mac mini: CLAUDE EDITS › 00. SIAP POST › TRIAL REELS. Phone copy: Google Drive › TO POST FINAL › TRIAL REELS. Both are removed once marked Posted.</p></div>`}
A.trPostSw=()=>{const off=!trOff();trSetSave({postOff:off});trPushT=0;toast(off?'Trial posting stopped':'Trial posting is on again');render(true)};
A.trBankT=()=>{trbOpen=!trbOpen;if(!trbOpen)trbF='';render(true)};
A.trBankF=el=>{const f=el.dataset.x;trbF=trbF===f?'':f;trbOpen=true;render(true)};
/* Kad Trial di bawah Posting cards: satu kad setiap video (macam kad produk), video yang ada langkah 7 hari ni atau perlu semak views */
function trCards(noToday){if(!S.trials.length)return '';const today=ymd(new Date()),end=addDays(today,6);const P=trPlan();
  const err=o=>!o.posted&&trIg(o.t,o.k).st==='error';
  const fresh=o=>o.posted&&o.k!=='feed90'&&o.date>=addDays(today,-8);
  const ids=[...new Set(P.filter(o=>!o.posted&&!o.skip&&o.date<=end||err(o)||fresh(o)).map(o=>o.t.id))];
  const later=P.filter(o=>!o.posted&&!o.skip&&o.date>end&&o.k!=='feed90').length;
  const firstOf=id=>P.filter(o=>o.t.id===id&&!o.posted).map(o=>o.date+(o.time||'99'))[0]||'9';
  ids.sort((a,b)=>{const na=P.some(o=>o.t.id===a&&err(o)),nb=P.some(o=>o.t.id===b&&err(o));return na!==nb?(na?-1:1):firstOf(a).localeCompare(firstOf(b))});
  const VW=get('trauto','views')||{};const vErr=VW.err&&VW.err.at>(VW.okAt||0)?`<p class="meta" style="margin:0 4px 8px;color:var(--bad)">Views were not read (${esc(tpDayLbl(ymd(new Date(VW.err.at))))}): ${esc(VW.err.msg||'')}. Claude tries again next run.</p>`
    :VW.okAt?`<p class="meta" style="margin:0 4px 8px">Views last read ${esc(tpDayLbl(ymd(new Date(VW.okAt))))}${(VW.acc||[]).length?' · @'+VW.acc.map(esc).join(', @'):''}. Next read: Sunday night.</p>`:'';
  return `${noToday?'':trToday()}<p class="tpday" style="margin-top:14px">Bank Trial</p>${trBankBox()}<p class="tpday" id="trbox" style="margin-top:14px">Trial cards · IG only</p>${vErr}${trAutoBox()}<div class="list">${ids.map(id=>{const t=S.trials.find(x=>x.id===id);const rows=P.filter(o=>o.t===t);const bad=rows.some(err);const pot=trPot(t);
    return `<div class="card glass tpc tr" id="trg-${esc(id)}"><div class="rowh"><div><h3 style="font-size:14px">${bad?'<span class="pill" style="--pc:var(--bad);margin-right:6px">Post failed</span>':''}${esc(trTitle2(t))}</h3><div class="meta">Trial reels · ${esc(t.title||t.src)}${pot==='yes'?' · has potential: B2 + B3':pot==='no'?' · weak: Trial C, then stop':''}</div></div>
      ${trAllDone(t)?`<button class="btn sm" data-act="trClear" data-id="${esc(id)}">Clear files</button>`:''}</div>${rows.map(trRowHtml).join('')}</div>`}).join('')||'<div class="empty">No trial reels this week.</div>'}</div>${later?`<p class="meta" style="margin:6px 4px 0">${later} more trial reels after this week.</p>`:''}`}
/* Cip: tab To Publish (atas) dan kad Home */
function trHomeChip(){if(!S.trials.length)return '';const set=trSet();const st=trStat();
  const auto=set.on&&SCHED_ACC.some(a=>((st.conn||{})[a]||{}).ok);if(!auto)return '';
  const bad=S.trials.some(t=>TR_KEYS.some(k=>trIg(t,k).st==='error'&&!trPosted(t,k)&&!trStep(t.id,k).skip))||Object.keys(st.stop||{}).length;
  return (bad?`<button type="button" class="tpchip w" data-act="trGo">Trial post failed</button>`:'')
    +`<button type="button" class="tpchip trchip" data-act="trPause">${set.paused?'▶ Resume trials':'❚❚ Pause trials'}</button>`}
/* Kad Trial Reels di Home (3 Dis 2026, Mira): bulat merah bernombor = trial hari ni yang belum post. Hilang bila semua dah post. */
function trHomeCard(){if(!S.trials.length)return '';let n=0,done=0,nx=null;
  try{n=trDue().length;const today=ymd(new Date());const P=trPlan().filter(o=>o.k!=='feed90'&&!o.skip);done=P.filter(o=>o.posted&&o.date===today).length;nx=P.find(o=>!o.posted&&o.date>today)||null}catch(e){}
  /* 3 Dis malam (Mira: "pastikan ada di home"): kad SENTIASA ada di Home. Bulat merah hanya bila ada yang belum post. */
  if(trOff())return `<button type="button" class="card glass trhome ok" data-act="trGo"><span class="trtag">Trial Reels</span><strong>Posting berhenti</strong><em>${trBank().filter(o=>o.ok).length} dalam bank · tekan untuk Start semula</em></button>`;
  if(n)return `<button type="button" class="card glass trhome" data-act="trGo"><span class="trdot big" aria-hidden="true">${n}</span><span class="trtag">Trial Reels</span><strong>${n} belum post hari ni</strong><em>Tekan untuk senarai hari ni</em></button>`;
  return `<button type="button" class="card glass trhome ok" data-act="trGo"><span class="trtag">Trial Reels</span><strong>${done?'Semua '+done+' trial hari ni dah post ✓':'Tiada trial hari ni'}</strong><em>${nx?'Seterusnya: '+esc(tpDayLbl(nx.date)):'Tekan untuk tengok kad trial'}</em></button>`}
A.trGo=()=>{const f=()=>{const c=document.getElementById(trOff()?'trbank':'trtoday')||document.getElementById('trbox');if(c)c.scrollIntoView({behavior:'smooth',block:'start'})};
  if(location.hash.replace('#','')==='ready')f();else{go('ready');setTimeout(f,450)}};
/* Post ke IG: salin caption + buka helaian kongsi DALAM ketikan yang sama (tiada await sebelum share) */
A.trIg=async el=>{const key=el.dataset.id;const [id,k]=key.split('|');const t=S.trials.find(x=>x.id===id);const q=t&&trvOf(key,trFile(t,k));if(!t||!q||!q.file){render(true);return}
  const d={files:[q.file]};if(!navigator.canShare(d)){toast('This phone cannot share the video. Update iOS');return}
  let copied=true;const cp=navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(trCapText(t,k)).catch(()=>{copied=false}):(copied=false,Promise.resolve());
  const sh=navigator.share(d);trAskSet(key);
  try{await sh;await cp;toast(copied?'Caption copied. In IG: Paste, turn on Trial, Schedule':'Tap Copy caption again, then paste in IG')}
  catch(e){await cp;if(e&&e.name==='AbortError'){trAskSet('');toast('Cancelled')}else{trAskSet('');toast('Could not open the share sheet. Try again')}}
  render(true)};
/* tekan video yang menunggu = ambil SEKARANG, mendahului semua yang lain */
A.trNow=async el=>{const key=el.dataset.id||el.dataset.trvp;const [id,k]=key.split('|');const t=S.trials.find(x=>x.id===id);if(!t)return;const p=trvGet(key,trFile(t,k),{pr:0});trvPaint(key);await p;trvShow()};
A.trGet=el=>{const key=el.dataset.id;delete TRV[key];render(true);trvQueue()};
A.trYes=el=>{const [id,k]=el.dataset.id.split('|');const t=S.trials.find(x=>x.id===id);
  /* acc + baris pertama caption disimpan supaya bacaan views Ahad boleh padankan reel dalam IG */
  trSave(id,k,Object.assign({posted:true,at:Date.now()},t?{acc:trAcc(t),cap:String(trCapText(t,k)).split('\n')[0].slice(0,90)}:{}));trPlanC.t=0;trAskSet('');delete TRV[el.dataset.id];toast(k==='feed90'?'Marked posted to feed':'Posted ✓ Views are read on Sunday')};
A.trNo=()=>{trAskSet('');render(true)};
A.trUndo=el=>{const [id,k]=el.dataset.id.split('|');const t=S.trials.find(x=>x.id===id);const gone=t&&trFile(t,k).purged;
  confirmBox(gone?'Mark this trial as NOT posted? Its video file was already deleted, so the Mac mini cannot give it back.':'Mark this trial as NOT posted?',()=>{trSave(id,k,{posted:false,at:null});trPlanC.t=0;toast('Marked not posted')},'Yes, not posted')};
A.trPin=el=>{const [id]=el.dataset.id.split('|');const m=JSON.parse(JSON.stringify(trMeta(id)));m.sheet=el.dataset.g;save('trialmeta',m);trPlanC.t=0;toast('Caption set: '+el.dataset.g);render(true)};
A.trCapAgain=el=>{const [id,k]=el.dataset.id.split('|');const t=S.trials.find(x=>x.id===id);if(t)copyText(trCapText(t,k),'IG caption copied')};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&trAskGet())render(true)});
A.trHook=el=>{if(trPaused()){toast('Production trial sedang berhenti');return}const [id,k0]=el.dataset.id.split('|');const k=k0||'hook';const t=S.trials.find(x=>x.id===id);if(!t)return;
  modal(`<h2>New hook · ${esc(TR_LBL[k]||'')}</h2><p class="meta">Shows on the first 2 seconds. Mac mini makes the video again.</p><input class="inp" id="trHookIn" maxlength="70" value="${esc(trHookTxt(t,k))}"><div class="btns" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-act="closeModal">Cancel</button><button class="btn solid trb" data-act="trHookGo" data-id="${esc(id+'|'+k)}">Make video</button></div>`)};
A.trHookGo=async el=>{const h=($('#trHookIn')||{}).value||'';if(!h.trim()){toast('Write the hook first');return}closeModal();const [id,k]=el.dataset.id.split('|');
  if(!window.studioJob){toast('Needs Studio connection');return}toast('Sent to Mac mini');try{await studioJob('trial_hook',{id,k,hook:h.trim()},60000)}catch(e){toast('Mac mini did not answer')}};
A.trMove=el=>{const [id,k]=el.dataset.id.split('|');const t=S.trials.find(x=>x.id===id);if(!t)return;const o=trPlan().find(x=>x.t===t&&x.k===k)||{};const acc=trAcc(t);
  modal(`<h2>${esc(TR_LBL[k])}</h2><p class="meta">${esc(trTitle(t))}</p><label class="meta" for="trDay">Day</label><input class="inp" id="trDay" type="date" value="${esc(o.date||'')}">
   <p class="meta" style="margin:12px 0 6px">Account (applies to all steps of this video)</p><div class="btns">${SCHED_ACC.map(a=>`<button class="btn sm${a===acc?' solid trb':''}" data-act="trAccSet" data-id="${esc(id)}" data-x="${a}">@${a}</button>`).join('')}</div>
   <div class="btns" style="justify-content:flex-end;margin-top:14px"><button class="btn" data-act="trDayClear" data-id="${esc(el.dataset.id)}">Let app choose</button><button class="btn solid trb" data-act="trDaySet" data-id="${esc(el.dataset.id)}">Save</button></div>`)};
A.trDaySet=el=>{const [id,k]=el.dataset.id.split('|');const d=($('#trDay')||{}).value;if(d)trSave(id,k,{date:d});trPlanC.t=0;closeModal();toast('Day saved')};
A.trDayClear=el=>{const [id,k]=el.dataset.id.split('|');trSave(id,k,{date:null});trPlanC.t=0;closeModal()};
A.trAccSet=el=>{const m=JSON.parse(JSON.stringify(trMeta(el.dataset.id)));m.acc=el.dataset.x;save('trialmeta',m);trPlanC.t=0;closeModal();toast('Account set to @'+el.dataset.x)};
A.trClear=el=>confirmBox('Clear the trial files for this video? Mac files go to Trash, Drive files to Drive bin.',async()=>{if(!window.studioJob)return;toast('Clearing');try{await studioJob('trial_clear',{id:el.dataset.id},60000);toast('Trial files cleared')}catch(e){toast('Mac mini did not answer')}},'Yes, clear');
/* Trial Reels Auto: butang */
A.trHold=el=>{const [id,k]=el.dataset.id.split('|');const h=!trStep(id,k).hold;trSave(id,k,{hold:h});trPlanC.t=0;trPushT=0;toast(h?'Held. Mac will not post this one':'Back on auto')};
A.trSkip=el=>{const [id,k]=el.dataset.id.split('|');const sk=!trStep(id,k).skip;if(trAskGet()===el.dataset.id)trAskSet('');trSave(id,k,{skip:sk,hold:false});trPlanC.t=0;trPushT=0;toast(sk?'Dibuang dari jadual trial':'Masuk balik jadual')};
/* 3 Dis: tindakan Trial sendiri. */
A.igTrialRetry=async el=>{const [id,k]=el.dataset.id.split('|');if(!window.studioJob){toast('Needs Studio connection');return}toast('Trying again on Mac mini');try{await studioJob('ig_retry',{id,k},60000);toast('Mac will try in the next few minutes')}catch(e){toast('Mac mini did not answer')}};
A.trMine=async el=>{const [id,k]=el.dataset.id.split('|');if(!window.studioJob){toast('Needs Studio connection');return}try{await studioJob('ig_manual',{id,k},60000);trPlanC.t=0;toast('It is in today\'s list now: tap Post ke IG')}catch(e){toast('Mac mini did not answer')}};
A.trUnstop=async el=>{if(!window.studioJob){toast('Needs Studio connection');return}try{await studioJob('ig_retry',{acc:el.dataset.id},60000);toast('@'+el.dataset.id+' back on auto')}catch(e){toast('Mac mini did not answer')}};
A.trAutoOn=el=>{const on=el.dataset.x==='1';const s=trSet();trSetSave(on?{on:true,paused:false,onAt:s.onAt||Date.now()}:{on:false});trPushT=0;toast(on?'Auto post on. Mac posts trials at their times':'Auto post off. You post trials yourself')};
A.trPause=()=>{const p=!trSet().paused;trSetSave({paused:p});toast(p?'All trial posting paused':'Trial posting resumed')};
A.trCapSet=el=>{const n=+el.dataset.x;const s=trSet();const t=Object.assign({},s.times||{});SCHED_ACC.forEach(a=>delete t[a]);trSetSave({cap:n,times:t,capAsked:true});toast(n+' trials a day per account')};
A.trCapNo=()=>{trSetSave({capAsked:true})};
A.trGrad=el=>{trSetSave({grad:el.dataset.x});toast(el.dataset.x==='auto'?'IG shares winners to your followers by itself':'You share winners yourself in IG')};
A.trTimesEd=()=>{modal(`<h2>Trial post times</h2><p class="meta">One box per post. Leave empty to remove. Applies to new plans.</p>${SCHED_ACC.map(a=>`<p class="tpgl" style="margin:12px 0 6px">@${a}</p><div class="btns">${[0,1,2,3,4].map(i=>`<input class="inp trtm" type="time" id="trtm-${a}-${i}" value="${esc(trTimes(a)[i]||'')}">`).join('')}</div>`).join('')}
  <div class="btns" style="justify-content:flex-end;margin-top:14px"><button class="btn" data-act="trTimesReset">Use default</button><button class="btn solid trb" data-act="trTimesSave">Save</button></div>`)};
A.trTimesSave=()=>{const t={};SCHED_ACC.forEach(a=>{const v=[0,1,2,3,4].map(i=>($('#trtm-'+a+'-'+i)||{}).value).filter(Boolean);if(v.length)t[a]=[...new Set(v)].sort()});trSetSave({times:t});closeModal();toast('Times saved')};
A.trTimesReset=()=>{trSetSave({times:{}});closeModal();toast('Default times')};
A.trLearnOk=()=>{const L=get('trauto','learn');if(!L)return;const H=get('trauto','hooks')||{id:'hooks'};const ok=(H.ok||[]).filter(x=>x.week!==L.week);ok.push({week:L.week,points:L.points||[],hooks:L.hooks||[],avoid:L.avoid||[],at:Date.now()});
  save('trauto',{id:'hooks',ok:ok.slice(-8)});toast('Saved. New hooks and scripts will follow this')};
A.trLearnNo=()=>{const L=get('trauto','learn');if(!L)return;const s=trSet();trSetSave({learnSkip:[...(s.learnSkip||[]),L.week].slice(-20)});toast('Ignored')};
A.trQsDel=el=>{const s=trSet();trSetSave({qsDone:[...(s.qsDone||[]),el.dataset.id].slice(-200)})};
A.trQsIdea=el=>{const q=((get('trauto','qs')||{}).items||[]).find(x=>String(x.at)===el.dataset.id);if(!q)return;
  save('items',{title:q.t.slice(0,80),stage:'ideas',stageAt:{ideas:Date.now()},src:{type:'text',text:'Soalan dari komen Trial Reel ('+(q.src||'')+'):\n'+q.t,asset:'',name:''}},true);
  const s=trSet();trSetSave({qsDone:[...(s.qsDone||[]),el.dataset.id].slice(-200)});toast('Added to Ideas')};
