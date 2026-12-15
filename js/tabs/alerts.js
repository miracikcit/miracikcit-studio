/* ---------- AMARAN (13 Dis 2026, Mira lulus lakaran https://claude.ai/artifact/4ocp8daJ9MyM2xTeKkcBVi "Okay buat semua") ----------
   1. pgHome: baris merah Home = jumpaan penjaga malam (mac-mini/penjaga.py → sync/penjaga, 11:30 malam, 0 token). Tiada jumpaan = tiada baris.
      Yang Mira dah betulkan hilang terus (pgStill), tak tunggu malam esok.
   2. stoHome: kotak kuning bila simpanan Studio dalam phone ≥ 70%. Clear old copies = salinan edit video lama sahaja (studioFree, runtime.js).
   3. Kad Try again: folder baru (mkfCards), Story dari projek (stfCards), klip terbaik (bfCards, sync/bestfail dari footage.py). */
const alLoad=(key,lab)=>{const j=jbOf(key);if(!j)return '';const p=jbPct(j);return `<div class="alload"><i class="spin"></i><div class="albar"><i style="width:${p}%"></i></div><b>${p}%</b></div><span class="meta">${esc(!j.rs?(j.q>1?'Waiting for Mac mini, number '+j.q+' in line':'Waiting for Mac mini'):lab)}</span>`};
const alCard=(t,key,lab,msg,btns)=>`<div class="alcard"><strong>${esc(t)}</strong>${jbOf(key)?alLoad(key,lab):`<span class="alerr">${esc(msg)}</span><div class="btns">${btns}</div>`}</div>`;
const alBtn=(act,id,lab,solid)=>`<button type="button" class="btn sm${solid?' solid tab':''}" data-act="${act}" data-id="${esc(id)}">${lab}</button>`;

/* 1. baris merah */
const PG_T={miss:n=>n>1?n+' missed cards did not move':'Missed card did not move',jadual:n=>(n>2?n:'Two')+' videos, same time',pov:n=>(n>2?n:'Two')+' POV in one day',kad:()=>'Two videos share one card',gantung:()=>'Work has not finished',had:()=>'A record is almost full',kod:()=>'Mac mini code is not saved',rosak:()=>'Night check did not finish'};
const PG_TAB={edpwa:'to-edit',sb:'to-edit',vo:'vo',vosplit:'vo',design:'ready',stories:'threads',pov:'pov',gaya:'inspiration',carousel:'threads',ftap:'to-edit',items:'links'};
const pgDay=d=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(d||'');return m?(+m[3])+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+m[2]-1]:''};
/* masih benar sekarang? baris Sheet: sekurang-kurangnya dua masih pada tarikh (dan masa + akaun) yang sama dan belum post. Rekod: belum berubah sejak disemak */
function pgStill(o,at){
  if(o.rows&&o.rows.length){const live=o.rows.filter(([tab,row])=>{const t=SH[tab],r=((sheetRaw[tab]||[])[row-1]);if(!t||!sheetRaw[tab])return true;if(!r)return false;if(o.k==='kad')return true;
      const s=schOf(r,t.sc);if(/^(posted|excluded)$/i.test(s.status))return false;return s.date===o.d&&(o.k!=='jadual'||(s.time.slice(0,5)===o.h&&s.acc===o.a))});return live.length>1}
  if(o.p){const i=o.p.indexOf('/'),c=o.p.slice(0,i),L=S[c];if(!Array.isArray(L)||!L.length)return true;const d=L.find(x=>x.id===o.p.slice(i+1));return !!d&&!((d.updated||0)>at)}
  return true}
function pgList(){const P=S.sync.penjaga;if(!P||!P.n||Date.now()-(P.at||0)>2*864e5)return [];return (P.items||[]).filter(o=>o&&PG_T[o.k]&&pgStill(o,P.at||0))}
/* 15 Dis 2026 (Mira, lakaran missed no. 5): penjaga dalam phone, setiap kali Home dilukis. Kad belum mula post (TikTok / IG / FB) yang jadual masih letak
   pada masa yang dah lepas = langgar peraturan missed (planBad, sched.js). Satu baris setiap kad, nama kad + tarikh lama. Patut sentiasa kosong */
function pgMiss(){const G=parseSheet();if(!G)return [];return planBad(G,schedPlan(G)).map(({r,v})=>({k:'miss',n:1,go:'rv-'+r.tab+'-'+r.row,t:r.group.name+(r.vid?' · VID '+r.vid:'')+' · still on '+pgDay(v.date)+' '+timeLbl(v.time)}))}
const pgSub=o=>o.k==='miss'?o.t:o.k==='jadual'?[pgDay(o.d)+' '+timeLbl(o.h),(o.v||[]).join(' and ')].join(', '):o.k==='pov'?pgDay(o.d)+', '+(o.v||[]).join(' and '):/^(kod|rosak)$/.test(o.k)?'Tell Claude: '+(o.t||''):o.t||'';
function pgHome(){let L=[];try{L=pgMiss()}catch(e){}try{L=L.concat(pgList())}catch(e){}if(!L.length)return '';const op=ui.pgOpenNow=ui.pgOpen==null?L.some(o=>o.k==='miss'):!!ui.pgOpen;   /* kad missed tak bergerak = senarai terbuka sendiri, nama kad terus nampak */
  return `<div class="pgw"><button type="button" class="pgred" data-act="pgTog" aria-expanded="${op}" aria-controls="pgl"><i aria-hidden="true"></i><span>${L.length===1?'1 thing needs':L.length+' things need'} a look</span>${IC.next}</button>
   ${op?`<ul class="pgl" id="pgl">${L.map(o=>{const r=(o.rows||[])[0],go=o.go||(r?'rv-'+r[0]+'-'+r[1]:o.p&&PG_TAB[o.p.split('/')[0]]?o.p:'');return `<li><span>${esc(PG_T[o.k](o.n||2))}<small>${esc(pgSub(o))}</small></span>${go?alBtn('pgGo',go,'Open'):''}</li>`}).join('')}</ul>`:''}</div>`}
A.pgTog=()=>{ui.pgOpen=!ui.pgOpenNow;render(true)};
A.pgGo=el=>{const id=el.dataset.id;if(id.startsWith('rv-'))return A.tpGo(el);const i=id.indexOf('/'),c=id.slice(0,i);if(c==='edpwa'&&get('edpwa',id.slice(i+1)))return A.edGo({dataset:{u:EDAPP.replace('?app=1','?v=')+encodeURIComponent(id.slice(i+1)),n:(get('edpwa',id.slice(i+1))||{}).title||''}});go(PG_TAB[c]||'home')};

/* 2. simpanan phone */
let STO={t:0,s:null};
function stoNow(re){if(re||Date.now()-STO.t>60000)STO={t:Date.now(),s:window.studioStorage?studioStorage():null};return STO.s}
const stoLs=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k)||'';localStorage.setItem(k,v)}catch(e){}return ''};
function stoHome(){const s=stoNow(),u=ui.sto;if(!s||(!u&&(s.pct<70||stoLs('stoLater')>=ymd(nowMY()))))return '';
  const txt=!u?'Your work is safe. Clear old copies so Studio keeps opening without internet.':u.ok?'Done. Old copies cleared, nothing lost.':'No more old copies to clear. Your work is safe. Tell Claude so the records can be made smaller.';
  return `<div class="stoy" role="status"><b><span>${u&&u.ok?'Phone storage':'Phone storage almost full'}</span><span>${s.pct}%</span></b><div class="albar"><i style="width:${Math.min(100,s.pct)}%"></i></div><p>${txt}</p><div class="btns">${u?'':alBtn('stoClear','','Clear old copies',1)}${alBtn('stoLater',u&&!u.ok?'7':'1',u?'Close':'Later')}</div></div>`}
A.stoClear=()=>{if(!window.studioFree)return;studioFree();const s=stoNow(1);ui.sto={ok:s.pct<70};render(true)};
A.stoLater=el=>{const u=ui.sto;ui.sto=null;if(!u||!u.ok)stoLs('stoLater',addDays(ymd(nowMY()),(+el.dataset.id||1)-1));render(true)};

/* 3a. folder baru yang belum dibuat Mac mini (senarai mkfWait, toedit.js) */
function mkfCards(){return Object.entries(mkfAll()).filter(([k,w])=>w.err||jbOf('mkf:'+k)).map(([k,w])=>alCard('New folder: '+w.name,'mkf:'+k,'Mac mini is making the folder','Folder not made yet. '+(w.err||''),alBtn('mkfRe',k,'Try again',1)+alBtn('mkfX',k,'Remove'))).join('')}
A.mkfRe=el=>{const k=el.dataset.id,w=mkfAll()[k];if(!w||jbOf('mkf:'+k))return;w.n=0;mkfPut(k,w);mkEditFolder(w.stage,w.name,1)};
A.mkfX=el=>{mkfPut(el.dataset.id);render(true)};
/* 3b. Story dari projek yang gagal: kekal dalam phone sampai berjaya atau dibuang (7 hari) */
const stfAll=()=>{try{return JSON.parse(localStorage.getItem('stFail')||'{}')||{}}catch(e){return {}}};
const stfPut=(k,v)=>{const m=stfAll();if(v)m[k]=v;else delete m[k];try{localStorage.setItem('stFail',JSON.stringify(m))}catch(e){}};
function stfCards(){const F=stfAll(),K=new Set(Object.keys(F).filter(k=>Date.now()-(F[k].at||0)<7*864e5));Object.keys(jbAll()).forEach(x=>{if(x.startsWith('story:auto:'))K.add(x.slice(11))});
  return [...K].map(k=>alCard('Story from a project: '+k.split('/').pop(),'story:auto:'+k,'Mac mini is picking photos','Stories not made. '+((F[k]||{}).m||''),alBtn('stfRe',k,'Try again',1)+alBtn('stfX',k,'Remove'))).join('')}
A.stfRe=el=>A.stMakeGo({dataset:{x:el.dataset.id}});
A.stfX=el=>{stfPut(el.dataset.id);render(true)};
/* 3c. klip terbaik yang gagal naik ke Studio. Mac mini cuba sendiri 4 kali dulu; Try again = job ft_best */
function bfCards(){return (((S.sync.bestfail||{}).items)||[]).map(o=>alCard('Best clips: '+String(o.name||'').replace(/_/g,' '),'ftbest:'+o.name,'Mac mini is sending the pictures',o.msg||'Pictures did not upload',alBtn('bfRe',o.name,'Try again',1))).join('')}
A.bfRe=el=>{const n=el.dataset.id;if(jbOf('ftbest:'+n))return;jobGo('ftbest:'+n,'ft_best',{name:n},{est:60}).catch(()=>toast('Could not reach Studio. Try again'))};
JB_DONE.ft_best=()=>toast('Best clips ready to check');
JB_FAIL.ft_best=(key,m)=>toast('Best clips not sent: '+m.slice(0,80));
