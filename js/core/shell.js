/* ---------- shell ---------- */
function go(v){if(v==='links'){ui.sgTab='jobs';v='to-shoot';if(location.hash==='#to-shoot'){route();return}}location.hash=v}
const EDAPP='https://miracikcit.github.io/miracikcit-studio/editor/?app=1';   /* 27 Nov, Mira: butang Editor bawa ke APP EDITOR sendiri (luar Studio), bukan tab Studio */
/* 27 Nov malam (Mira, WAJIB, "JANGAN BAGI ULANG"): SEMUA butang Editor dalam Studio guna data-act="edGo", JANGAN href terus ke editor/.
   Punca dulu terbuka DALAM Studio: manifest Studio scope "./" termasuk editor/, jadi di iPhone link ke editor/ dari app Studio
   kekal dalam Studio (target _blank diabaikan). iOS tak benarkan satu app Home Screen buka app Home Screen lain. Jadi dalam app
   Studio (standalone): helaian "tekan ikon Editor di Home Screen" + Copy link. Dalam browser biasa: tab baru. */
const edStandalone=()=>!!(navigator.standalone||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches));

function route(){let h=location.hash.slice(1);if(h==='gaya'||h==='resipi')h='inspiration';if(h==='lab')h='media-kit';if(h==='inspire')h='inspiration';if(h==='b-roll'||h==='broll'){h='pertama';ui.ptSeg='footage'}   /* 18 Dis 2026: #footage = skrin Footage › Best clips (footlib.js) */if(h==='links'||h==='jobs'||h==='products'){ui.sgTab='jobs';try{localStorage.setItem('ms:sgTab','jobs')}catch(e){}h='to-shoot';history.replaceState(null,'','#to-shoot')}if(h==='shot')h='to-edit';if(h==='design')h='threads';if(h==='editor'||h==='lagi')h='home';   /* 12 Dis 2026: tab Editor Studio dibuang */ui.view=TAB[h]?h:'home';render(true);window.scrollTo(0,0)}
window.addEventListener('hashchange',route);
function render(force){dataBump();
  if(!force&&window.plHold){renderPending=true;return}   /* 3 Dis: Photo Editor sedang seret slide, sync tunggu jari lepas */
  const ae=document.activeElement;
  if(!force&&ae&&ae.closest&&ae.closest('#main')&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)&&ae.type!=='checkbox'){renderPending=true;return}
  renderPending=false;const t=TAB[ui.view];
  const nv=NAVM.includes(ui.view)?ui.view:'';document.body.classList.toggle('v-home',ui.view==='home');   /* 19 Dis 2026: rupa Latte + espresso, satu tab satu masa (app.css blok LATTE) */
  document.body.classList.toggle('wide',WIDE.includes(ui.view)&&(ui.view!=='ready'||(typeof tpSegGet==='function'&&tpSegGet()==='plan')));   /* tab luar menu = tiada butang menu menyala */
  $('#nav').innerHTML=NAVM.map(k=>TAB[k]).map(v=>`<a href="${v.k==='editor'?EDAPP:'#'+v.k}"${v.k==='editor'?' data-act="edGo"':''} class="${nv===v.k?'on':''}${NAV.includes(v.k)?'':' mx'}" style="--c:${v.c}"${nv===v.k?' aria-current="page"':''}><s class="navs">${IC[NAVSV[v.k]]||v.ic}</s><span>${NAVL[v.k]||navLabel(v.l)}</span>${v.k==='to-edit'&&typeof teMeN==='function'&&teMeN()?`<b class="navb" aria-label="${teMeN()} waiting for you">${teMeN()}</b>`:''}</a>`).join('');
  const on=$('#nav a.on');if(on&&force)on.scrollIntoView({inline:'center',block:'nearest'});
  const d=new Date();$('#today').textContent=TP_DOW[d.getDay()]+', '+d.getDate()+' '+TP_MON[d.getMonth()];
  const m=$('#main');m.style.setProperty('--c',t.c);
  /* 6 Dis 2026: satu render = Sheet / jadual dikira SEKALI (dulu schedPlan 8x, sheetView 1000x+ setiap render; iPhone beku) */
  window.__rm={};try{m.innerHTML=banner()+V[ui.view]();AFTER[ui.view]&&AFTER[ui.view]()}finally{window.__rm=null}
  typeof todoSyncSoon==='function'&&todoSyncSoon();typeof cvSyncSoon==='function'&&cvSyncSoon()}
/* 9 Dis 2026 (Mira: Studio "sangkut-sangkut dan stuck"): data yang masuk dari sync / Sheet dulu panggil render() terus, setiap doc satu kali
   (17 kali / 30 s tanpa disentuh, seluruh skrin dilukis semula = skrol tersekat, ketik hilang). Kini renderSoon(): banyak kemaskini = SATU render,
   dan tunggu jari lepas / skrol berhenti dulu. Tindakan Mira sendiri (render(true), save) kekal terus. */
let rsT=0,touchOn=false,scrollAt=0;
function renderSoon(){dataBump();if(rsT)return;rsT=setTimeout(function f(){if(touchOn||Date.now()-scrollAt<500){rsT=setTimeout(f,350);return}rsT=0;render()},150)}
addEventListener('touchstart',()=>{touchOn=true},{passive:true,capture:true});
addEventListener('touchend',()=>{touchOn=false},{passive:true,capture:true});addEventListener('touchcancel',()=>{touchOn=false},{passive:true,capture:true});
addEventListener('scroll',()=>{scrollAt=Date.now()},{passive:true});
function banner(){
  if(mode==='local')return `<div class="banner glass">Saved on this device only for now. Check your internet so it can sync.</div>`;
  if(mode==='slow')return `<div class="banner glass">Still connecting. The latest changes may not show yet.</div>`;
  if(mode==='error')return `<div class="banner glass">Could not reach your saved data. Changes now may not be saved.</div>`;
  return ''}
$('#main').addEventListener('focusout',()=>{if(renderPending)setTimeout(()=>{const ae=document.activeElement;if(renderPending&&!(ae&&ae.closest&&ae.closest('#main')&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)))render()},250)});
const head=(sub,right)=>{const t=TAB[ui.view];return `<div class="head"><div><p class="eyebrow">${esc(sub||'')}</p><h1>${t.l}</h1></div><div class="btns">${right||''}</div></div>`};
const searchBox=(k,ph)=>`<div class="search">${IC.search}<input class="inp" id="q-${k}" data-q="${k}" value="${esc(ui.q[k]||'')}" placeholder="${esc(ph)}" autocomplete="off"></div>`;
const hit=(k,...s)=>{const q=(ui.q[k]||'').trim().toLowerCase();return !q||s.join(' ').toLowerCase().includes(q)};
const V={},AFTER={},A={};
const WIDE=['footage','ready','to-edit'];   /* 18 Dis 2026: page lebar di Mac (body.wide, app.css blok MAC); page lain kekal 860 px */
/* butang Editor (lihat nota EDAPP di atas). Mesti selepas `const A` */
/* 11 Dis 2026 malam (Mira, lakaran TXHWturnyb4bXWBZAjGYVY): pop up besar = logo Editor + 3 langkah (ikon Home Screen, tab yang menyala ikut link, nama video). Tab: ?v= Video Draft, ?sb= Storyboard, ?ft= Footage. */
const ED_TABS=[['draft','Video Draft'],['storyboard','Storyboard'],['footage','Footage']];
A.edGo=el=>{const u=(el&&el.dataset.u)||EDAPP;if(!edStandalone()){window.open(u,'_blank','noopener');return}
  const k=/[?&;]ft=/.test(u)?'footage':/[?&;]sb=/.test(u)?'storyboard':/[?&;]v=/.test(u)?'draft':'',L=ED_TABS.find(t=>t[0]===k),nm=(el&&el.dataset.n)||'';
  modal(`<div class="edpop"><img class="edpl" src="img/edapp/logo.webp" alt="Editor"><h2>Go to the Editor app</h2><p class="meta">iPhone doesn't let Studio open another app.</p>
    <ol class="edps"><li><span>On your Home Screen, tap</span><img class="edpi" src="img/edapp/logo.webp" alt="Editor icon"></li>
    ${L?`<li><span>Tap <b>${L[1]}</b></span><span class="edpt">${ED_TABS.map(t=>`<img src="img/edst/tab-${t[0]}.webp" alt="${t[1]}"${t[0]===k?' class="on"':''}>`).join('')}</span></li>`:''}
    ${nm?`<li><span>Find</span><b class="edpn">${esc(nm)}</b></li>`:''}</ol>
    <div class="btns" style="justify-content:space-between;margin-top:14px"><button class="btn" data-act="edCopy">${IC.copy}Copy link</button><button class="btn solid tab" data-act="closeModal">Okay</button></div></div>`,'#8B3A4A')};
A.edCopy=()=>copyText(EDAPP,'Link app Editor dicopy');

/* 2 Dis 2026 (Mira: "aku perlukan button untuk naik semula ke atas"): butang bulat ↑ di kanan bawah, atas menu, keluar bila skrol jauh */
(function(){const b=document.createElement('button');b.type='button';b.className='gback';b.setAttribute('aria-label','Back');b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  b.addEventListener('click',()=>{if(ui.view==='ready'&&ui.tpSeg==='bank'&&ui.tpBank){ui.tpBank='';render(true);scrollTo(0,0);return}if(ui.view==='ready'&&ui.tpSeg&&ui.tpSeg!=='plan'){ui.tpSeg='plan';render(true);scrollTo(0,0);return}if(history.length>1&&location.hash)history.back();else go('home')});
  const t=()=>{b.hidden=!ui.view||ui.view==='home'||document.body.classList.contains('edapp')};setInterval(t,500);
  /* 11 Dis 2026 (Mira, lakaran 5): butang Back duduk DALAM menu terapung bawah, kiri Home (dulu terapung bawah header) */
  const go2=()=>{const n=document.querySelector('.nav');n?n.insertBefore(b,n.firstChild):document.body.appendChild(b);t()};document.body?go2():addEventListener('DOMContentLoaded',go2)})();
(function(){const b=document.createElement('button');b.type='button';b.className='totop';b.setAttribute('aria-label','Naik ke atas');b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  b.addEventListener('click',()=>scrollTo({top:0,behavior:'smooth'}));const t=()=>b.classList.toggle('on',scrollY>innerHeight*0.6);addEventListener('scroll',t,{passive:true});
  const go=()=>{document.body.appendChild(b);t()};document.body?go():addEventListener('DOMContentLoaded',go)})();
