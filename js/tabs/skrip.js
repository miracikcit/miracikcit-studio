/* ---------- Skrip dua muka + Shot list (29 Nov 2026, Imbang Dua Akaun fasa 2) ----------
   29 Nov: set 4 Hard Sell + 2 Cerita (label Cerita 1/2, HS1-HS4, kind cerita|hs|faceless|vo), shot list tetap Cerita dulu (V4, V1, V2, V3, C1-C8, G1-G5, K1-K3), bagLabel; mod VO = point VO.
   Worker `run_skrip` tulis products/<id>.skrip {at, step, mode, bagLabel, scripts[6]{label, kind, acc, gaya, ttOnly, points, title, angle, hook{say,text}, beats[{t,shot,do,say,text}], cta, caption}, shots[{id,shot,how,for[]}], prep[]}.
   Dibuat sendiri selepas nota; butang Buat skrip untuk produk yang dah ada nota. Tick shot disimpan dalam items/<id>.shotDone [id shot]. */
const skOf=it=>{const p=it&&it.productId&&get('products',it.productId);return p&&p.skrip&&(p.skrip.scripts||[]).length?p.skrip:null};
/* 29 Nov: skrip = kerja Mac mini dengan % sebenar (jobGo, kunci 'sk:<item>', sama dengan butang HARD SELL / SOFT VO). Nota masih dibuat = tunjuk % nota. */
function skripBtn(it){const nk='nota:'+it.id,k='sk:'+it.id;
  if(!it.productId||!get('products',it.productId))return jbOf(nk)?`<button class="btn sm st-run" disabled><i class="spin"></i>Skrip lepas nota</button>`:'';
  const sk=skOf(it),run=ui.skUp&&ui.skUp[it.id];
  if(jbOf(k))return jbBtn(k,'Skrip')+(typeof isJob==='function'&&isJob(it)?'':jbWait(k));   /* kad kerja: status penuh dalam kotak HARD SELL / SOFT VO */
  if(run)return `<button class="btn sm st-run" disabled><i class="spin"></i>${esc(run)}</button>`;
  if(!sk)return `<button class="btn sm" data-act="skMake" data-id="${it.id}">Write script</button>${tok(it.mode==='vo'?TOK.nota:TOK.skrip,it.mode==='vo'?'Claude tulis point VO dan shot list dari nota':'Jawab 2 soalan dulu, lepas tu Claude tulis 6 skrip dari cerita kau',it.mode==='vo'?'Opus L':'Opus M')}${jbFail(k,'Skrip gagal','skMake',it.id)}`;
  const n=(sk.shots||[]).length,d=(it.shotDone||[]).filter(x=>(sk.shots||[]).some(s=>s.id===x)).length;
  return `<button class="btn sm${d&&d>=n?' st-done':''}" data-act="skOpen" data-id="${it.id}">${d&&d>=n?IC.check:''}Skrip · ${d}/${n} shot</button>`}
/* 11 Dis 2026 (Shoot gabung Fasa 2, Mira setuju 9 kelemahan skrip Boya): skrip v3 bermula dari KISAH MIRA. Sebelum tulis, 2 soalan pendek
   (guna untuk apa, apa yang best) -> dihantar dalam job skrip sebagai kisah {guna, best} -> worker simpan products/<id>.kisah. Mod VO terus tulis. */
A.skMake=el=>{const it=get('items',el.dataset.id);if(!it||!window.studioCall||jbOf('sk:'+it.id))return;if(it.mode==='vo'){skGo(it,null);return}
  const p=skP(it)||{},k=p.kisah||{},rs=!!(p.rasa&&p.rasa.text);
  modal(`<div class="rowh"><h2>Your story first</h2><button class="btn icon sm" data-act="closeModal" aria-label="Close">${IC.x}</button></div>
   <p class="meta">Skrip ditulis dari cerita kau sendiri, bukan andaian. Jawab pendek macam bersembang. Boleh tekan mic pada papan kekunci untuk cakap.</p>
   <label class="sklab">What do you use it for?<small>Kau guna benda ni untuk apa, bila, kat mana?</small><textarea id="skKG" rows="3" placeholder="cth: rakam VO video jualan dan vlog anak, kadang sambil jalan kat luar">${esc(k.guna||'')}</textarea></label>
   <label class="sklab">What's the best part?<small>Apa yang buat kau rasa "eh, best"?</small><textarea id="skKB" rows="3" placeholder="cth: cucuk kat phone terus jalan, kecik sampai tak nampak dalam video">${esc(k.best||'')}</textarea></label>
   ${rs?'<p class="meta">Voice Memo "Cuba dulu" kau pun akan diguna.</p>':''}
   <div class="btns" style="margin-top:12px"><button class="btn pri" data-act="skKGo" data-id="${it.id}">Write script</button>${tok(TOK.skrip,'Claude tulis 6 skrip dari cerita kau, semak sendiri, baiki ayat yang salah','Opus M')}</div>`,'#7A4E2D')};
A.skKGo=el=>{const it=get('items',el.dataset.id);if(!it)return;const g=($('#skKG')||{}).value||'',b=($('#skKB')||{}).value||'',p=skP(it);
  if((!g.trim()||!b.trim())&&!(p&&p.rasa&&p.rasa.text)){toast('Jawab dua-dua soalan dulu');return}
  closeModal();skGo(it,{guna:g.trim(),best:b.trim()})};
async function skGo(it,kisah){if(!it||jbOf('sk:'+it.id))return;ui.skUp=ui.skUp||{};ui.skUp[it.id]='Hantar…';render(true);
  try{await jobGo('sk:'+it.id,'skrip',Object.assign({product:it.productId,item:it.id,mode:it.mode==='vo'?'vo':'hs'},kisah?{kisah}:{}),{lab:'Claude tulis skrip 6 video'})}
  catch(e){ui.jbErr=ui.jbErr||{};ui.jbErr['sk:'+it.id]={m:'Tak dapat hantar ke Mac mini: '+String((e&&(e.message||e.code))||'semak internet').slice(0,80)}}
  finally{delete ui.skUp[it.id];render(true)}}
JB_DONE.skrip=(key,r)=>{if(r&&r.product)save('products',r.product);if(ui.skItem&&$('#skBody'))setTimeout(()=>skRefresh(ui.skItem),50);toast(r&&r.mode==='vo'?'Point VO siap, masuk senarai VO':'Skrip siap: '+((r&&r.n)||6)+' video')};
const SK_ACC=s=>`<span class="tpwho ${s.acc==='miracikcitjuga'?'j':'m'}">@${esc(s.acc)}</span><span class="sellb on${s.gaya==='hard'?' h':''} skg">${s.kind==='faceless'?'Hard Sell · faceless':s.kind==='hs'?(s.ttOnly?'Hard Sell · TikTok sahaja':'Hard Sell'):s.kind==='cerita'?'Cerita · soft':s.kind==='vo'?'Soft VO':(s.gaya==='hard'?(s.ttOnly?'Hard · TikTok sahaja':'Hard'):'Soft')}</span>`;
/* 29 Nov (Mira: "sebut hook rezeki? takkan aku nak sebut rezeki je. Aku tengok terus tahu nak buat apa, cakap apa, highlight ayat tu"):
   setiap shot dalam Shot list tunjuk AYAT SEBENAR dari skrip, disorot kuning. V1 / V2 = ayat hook HS1 / HS2. V3 = satu take: ayat badan HS1 + ayat
   tambahan HS2 / HS3 (termasuk ayat hook HS3), satu CTA, kemudian ulang hook A (loop). V4 = Cerita 1 + 2 (ayat buka, point cakap bebas, ayat tutup).
   C8 = semua ayat HS4 + ulang hook HS4. Close-up / gambar / K = tiada cakap, tunjuk ayat masa shot tu dipakai. */
const skC=t=>noEmoji(String(t||'')).trim();
const skFree=t=>/^\(?\s*bebas/i.test(skC(t));
const skNoLoop=t=>skC(t).replace(/\s*[^.!?]*(\.\.\.|…)\s*$/,'').trim();
const skKey=t=>skC(t).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function skSay(sk,id,how){const by=l=>sk.scripts.find(x=>x.label===l)||null,hk=s=>skC(((s||{}).hook||{}).say),ht=s=>skC(((s||{}).hook||{}).text);
  const q=t=>`<mark>${esc(t)}</mark>`,box=(lab,body)=>`<div class="sksay"><i>${lab}</i>${body}</div>`,ol=L=>`<ol>${L.map(x=>`<li>${q(x.t)}${x.l?`<small>${esc(x.l)}</small>`:''}</li>`).join('')}</ol>`;
  const take=(labs,skip,hookOf)=>{const L=[],C=[],seen=new Set(),add=(arr,t,l)=>{t=skNoLoop(t);const k=skKey(t);if(!t||skFree(t)||seen.has(k))return;seen.add(k);arr.push({t,l})};
    labs.map(by).filter(Boolean).forEach(s=>(s.beats||[]).forEach((b,i)=>{const sh=String(b.shot||'').toUpperCase();if(!b.say||skip.test(sh))return;
      const cta=i===(s.beats||[]).length-1||/beg kuning|tekan/i.test(b.say);if(cta){if(!C.length)add(C,b.say,s.label)}else add(L,b.say,labs.length>1?s.label:'')}));
    return {L,C,loop:hk(by(hookOf))}};
  if(id==='V1'||id==='V2'){const s=by(id==='V1'?'HS1':'HS2');if(!s||!hk(s))return '';return box('Cakap (2-3 saat, produk dalam frame)',`<p>${q(hk(s))}</p>`)+(ht(s)?`<em class="skts">Teks atas skrin: ${esc(ht(s))}</em>`:'')}
  if(id==='V3'){const t=take(['HS1','HS2','HS3'],/^(V1|V2|V4|C8)$/,'HS1');if(!t.L.length)return '';
    return box('Cakap dalam SATU take, ikut susunan',ol(t.L.concat(t.C.map(x=>({t:x.t,l:'CTA'})))))+(t.loop?box('Hujung: ulang hook A (untuk loop)',`<p>${q(t.loop)}</p>`):'')}
  if(id==='C8'){const t=take(['HS4'],/^(V1|V2|V3|V4)$/,'HS4');const s=by('HS4');if(!s)return '';const L=[{t:hk(s),l:'hook'}].concat(t.L.filter(x=>skKey(x.t)!==skKey(hk(s))),t.C.map(x=>({t:x.t,l:'CTA'})));
    return box('Tangan sahaja · cakap sambil buat',ol(L))+(t.loop?box('Hujung: ulang hook',`<p>${q(t.loop)}</p>`):'')}
  if(id==='V4'){return ['Cerita 1','Cerita 2','Cerita 3'].map(by).filter(Boolean).map(s=>{const end=(s.beats||[]).slice(-1)[0];const close=skNoLoop((end&&!skFree(end.say)&&end.say)||s.cta);
    return box(esc(s.label)+' · cakap bebas, ayat sendiri',`${hk(s)?`<b>Buka dengan</b><p>${q(hk(s))}</p>`:''}${(s.points||[]).length?`<b>Cerita ikut point</b><ul>${s.points.map(x=>`<li>${esc(skC(x))}</li>`).join('')}</ul>`:''}${close?`<b>Tutup dengan</b><p>${q(close)}</p>`:''}`)}).join('')}
  if(id==='K3'&&sk.bagLabel)return box('Ayat promo',`<p>${q(skC(sk.bagLabel))}</p>`);
  const use=[];sk.scripts.forEach(s=>(s.beats||[]).forEach(b=>{if(String(b.shot||'').toUpperCase()===id&&b.say&&!skFree(b.say)&&use.length<1)use.push({t:skNoLoop(b.say),l:s.label})}));
  const none=/^[CGKX]/.test(id)&&!/sebut|cakap/i.test(how||'')?'Tiada cakap'+(id[0]==='G'?' · gambar':id[0]==='K'?' · screenshot':''):'';
  const used=use.length?`dipakai masa “${esc(use[0].t)}” (${esc(use[0].l)})`:'';
  return none||used?`<em class="skuse">${[none,used].filter(Boolean).join(' · ')}</em>`:''}
/* 30 Nov (skrip v2, "Shoot cara Mira" Fasa A; Mira: point tak relatable, satu take campur 3 video tak bersambung, faceless lebih senang VO):
   sk.v===2 = kad ikut setup (Depan kamera / Tangan sahaja senyap / Gambar), satu take satu video, susunan bebas, tick tak wajib,
   VO faceless dirakam asing (tab VO), Kamus istilah. Skrip lama (tanpa v) kekal guna paparan lama di bawah. */
const skBy=(sk,l)=>sk.scripts.find(x=>x.label===l)||null;
/* 30 Nov "Shoot cara Mira" Fasa B: (1) Cuba dulu: rakam / upload Voice Memo 4 soalan -> job rasa (0 token) -> products/<id>.rasa, skrip seterusnya guna ayat Mira.
   (2) Semak setiap ayat: ✓ faham / ? tak faham (tunjuk Kamus) / ✕ buang, disimpan products/<id>.skrip.semak {"HS1|0": y|q|x}; Tulis lebih mudah = job skfix (Sonnet L).
   Kunci ayat: HS = 0 hook, 1.. lines; faceless = indeks vo; Cerita = 0 buka, 1 tutup (sama dengan worker run_skfix).
   (3) Mod baca: ayat besar penuh skrin, tekan untuk ayat seterusnya, skrin tak tidur. */
const SK_Q=['Siapa patut guna benda ni?','Dulu susah apa sebelum ada benda ni?','Masa cuba, apa yang buat kau rasa "eh, best"?','Ada yang tak best, atau orang kena tahu?'];
const skP=it=>it&&it.productId&&get('products',it.productId);
const RS={rec:false,mr:null,ch:[],t0:0,iv:0,id:''};
function skCuba(it){const p=skP(it);if(!p)return '';const k='rasa:'+p.id,j=jbOf(k),r=p.rasa,sk=p.skrip||{};
  const q=`<ol class="skq">${SK_Q.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`;
  if(j)return `<div class="skcuba"><b>Cuba dulu</b>${jbBtn(k,'Mac mini dengar Voice Memo')}${jbWait(k)}</div>`;
  if(RS.rec&&RS.id===it.id)return `<div class="skcuba on"><b>Sedang rakam · <span id="rsClock">0:00</span></b>${q}<button class="btn sm bad" data-act="rsStop" data-id="${it.id}">■ Stop dan hantar</button></div>`;
  const up=`<button type="button" class="btn sm" data-act="rsUp" data-id="${it.id}">${IC.up||''}Upload rakaman</button>`;
  if(r&&r.text){const sj=jbOf('sk:'+it.id);
    return `<details class="skcuba done"${sk.cuba?'':' open'}><summary><b>Cuba dulu</b> · Voice Memo ${Math.round(r.dur||0)} s ${sk.cuba?'<span class="skchip">script uses your words</span>':'<span class="skchip w">not used in script yet</span>'}</summary>
      <p class="skrasa">“${esc(String(r.text).slice(0,420))}${String(r.text).length>420?'…':''}”</p>
      <div class="btns">${sj?jbBtn('sk:'+it.id,'Skrip'):`<button class="btn sm pri" data-act="skMake" data-id="${it.id}">Write script from my words</button>${tok(TOK.skrip,'Claude tulis semula 6 skrip guna cerita + Voice Memo kau','Opus M')}`}<button class="btn sm" data-act="rsRec" data-id="${it.id}">${IC.mic||''}Rakam semula</button>${up}</div></details>`}
  const ks=p.kisah&&(p.kisah.guna||p.kisah.best);   /* 11 Dis: dah jawab 2 soalan kisah = Cuba dulu dilipat (pilihan tambahan) */
  return `${ks?`<details class="skcuba"><summary><b>Your story</b> · ${esc(String(p.kisah.guna||p.kisah.best).slice(0,70))}… <span class="skchip w">Voice Memo optional</span></summary>`:`<div class="skcuba"><b>Cuba dulu <span class="skchip w">pilihan</span></b>`}<span class="meta">Guna produk dulu, lepas tu rakam jawab 4 soalan ni macam bersembang. Skrip akan ditulis semula guna ayat kau.</span>${q}
    <div class="btns"><button class="btn sm pri" data-act="rsRec" data-id="${it.id}">${IC.mic||''}Rakam Voice Memo</button>${up}${tok(0,'Mac mini transkrip sendiri')}</div>${jbFail(k,'Voice Memo gagal','rsRec',it.id)}${ks?'</details>':'</div>'}`}
async function rsSend(it,file){const p=skP(it);if(!p||!ASSETS){toast('Upload tak tersedia');return}toast('Hantar rakaman…');
  let r;try{r=await ASSETS.upload(file)}catch(e){toast('Upload gagal, cuba lagi');return}
  try{await jobGo('rasa:'+p.id,'rasa',{product:p.id,item:it.id,asset:r.id},{lab:'Mac mini dengar Voice Memo'})}catch(e){ui.jbErr=ui.jbErr||{};ui.jbErr['rasa:'+p.id]={m:'Tak dapat hantar: '+String((e&&e.message)||'').slice(0,80)}}
  skRefresh(it.id)}
A.rsRec=async el=>{const it=get('items',el.dataset.id);if(!it)return;if(!navigator.mediaDevices||!window.MediaRecorder){toast('Phone ni tak boleh rakam di sini. Guna Upload rakaman');return}
  let st;try{st=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){toast('Benarkan mikrofon untuk Studio');return}
  const mime=['audio/mp4','audio/webm;codecs=opus','audio/webm'].find(m=>MediaRecorder.isTypeSupported(m))||'';
  RS.ch=[];RS.mr=new MediaRecorder(st,mime?{mimeType:mime}:{});RS.mr.ondataavailable=e=>{if(e.data&&e.data.size)RS.ch.push(e.data)};
  RS.mr.onstop=()=>{st.getTracks().forEach(t=>t.stop());clearInterval(RS.iv);RS.rec=false;if(typeof wakeOff==='function')wakeOff();
    const ty=RS.mr.mimeType||'audio/mp4',f=new File([new Blob(RS.ch,{type:ty})],'cuba-'+it.id+'-'+Date.now()+(ty.includes('webm')?'.webm':'.m4a'),{type:ty});rsSend(it,f)};
  RS.mr.start();RS.rec=true;RS.id=it.id;RS.t0=Date.now();if(typeof wakeOn==='function')wakeOn();skRefresh(it.id);
  RS.iv=setInterval(()=>{const c=$('#rsClock');if(!c){if(!$('#skBody')&&RS.mr&&RS.rec)RS.mr.stop();return}const t=Math.floor((Date.now()-RS.t0)/1000);c.textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0')},500)};
A.rsStop=()=>{if(RS.mr&&RS.rec)RS.mr.stop()};
A.rsUp=el=>{const it=get('items',el.dataset.id);if(it)pickFile('audio/*,video/*',f=>rsSend(it,f))};
JB_DONE.rasa=(key,r)=>{if(r&&r.product)save('products',r.product);toast('Voice Memo siap ditranskrip ('+((r&&r.n)||0)+' perkataan). Tekan Tulis skrip dari ayat aku');if(ui.skItem)skRefresh(ui.skItem)};
JB_DONE.skfix=(key,r)=>{if(r&&r.product)save('products',r.product);toast('Ayat dah ditulis semula');if(ui.skItem)skRefresh(ui.skItem)};
/* semak */
const skMk=(sk,lab,i)=>((sk.semak||{})[lab+'|'+i])||'';
function skKm(sk,t){const L=String(t||'').toLowerCase();return (sk.kamus||[]).filter(k=>{const toks=String(k.t||'').toLowerCase().split(/[\/,()]+/).map(x=>x.trim()).filter(x=>x.length>=2);
  const say=((String(k.m||'').match(/sebut:\s*([^.]+)/i)||[])[1]||'').toLowerCase().trim();return toks.some(x=>L.includes(x))||(say&&L.includes(say))})}
function skLine(it,sk,lab,i,t){const m=skMk(sk,lab,i),b=(v,c,a)=>`<button type="button" class="${v===m?'on '+v:''}" data-act="skMark" data-id="${it.id}" data-x="${esc(lab+'|'+i)}" data-m="${v}" aria-label="${a}">${c}</button>`;
  const km=m==='q'?skKm(sk,t):[];
  return `<li class="skln${m?' m'+m:''}"><span><mark>${esc(skC(t))}</mark></span><span class="skck">${b('y','✓','Faham')}${b('q','?','Tak faham')}${b('x','✕','Buang')}</span>${m==='q'?`<div class="skkm">${km.length?km.map(k=>`<b>${esc(skC(k.t))}</b> = ${esc(skC(k.m))}`).join('<br>'):'Tak jumpa dalam Kamus. Tekan Tulis lebih mudah.'}</div>`:''}</li>`}
function skFixBtn(it,sk,lab){const p=skP(it);if(!p)return '';const k='skfix:'+p.id+':'+lab;if(jbOf(k))return jbBtn(k,'Tulis semula')+jbWait(k);
  const n=Object.entries(sk.semak||{}).filter(([kk,v])=>kk.split('|')[0]===lab&&(v==='q'||v==='x')).length;
  return n?`<div class="btns"><button class="btn sm pri" data-act="skFix" data-id="${it.id}" data-x="${esc(lab)}">Tulis lebih mudah (${n} ayat)</button>${tok(TOK.skfix,'Claude tulis semula ayat bertanda ? / ✕ sahaja','Sonnet L')}</div>${jbFail(k,'Tulis semula gagal','skFix',it.id,lab)}`:''}
A.skMark=el=>{const it=get('items',el.dataset.id),p=skP(it);if(!p||!p.skrip)return;const sk=Object.assign({},p.skrip),sm=Object.assign({},sk.semak||{}),k=el.dataset.x;
  if(sm[k]===el.dataset.m)delete sm[k];else sm[k]=el.dataset.m;sk.semak=sm;save('products',Object.assign({},p,{skrip:sk}));skRefresh(it.id)};
A.skFix=async el=>{const it=get('items',el.dataset.id),p=skP(it),lab=el.dataset.x;if(!p)return;
  try{await jobGo('skfix:'+p.id+':'+lab,'skfix',{product:p.id,label:lab},{lab:'Claude tulis semula ayat '+lab})}catch(e){ui.jbErr=ui.jbErr||{};ui.jbErr['skfix:'+p.id+':'+lab]={m:'Tak dapat hantar: '+String((e&&e.message)||'').slice(0,80)}}
  skRefresh(it.id)};
/* Mod baca */
const RD={on:false,L:[],i:0,t:''};
function skReadLines(sk,lab){const sc=skBy(sk,lab);if(!sc)return [];const h=skC((sc.hook||{}).say);
  if(sc.kind==='hs')return [h].concat((sc.lines||[]).map(skC),[h?'(ulang) '+h:'']).filter(Boolean);
  if((sc.lines||[]).length)return [h].concat(sc.lines.map(skC)).filter(Boolean);
  if(sc.kind==='faceless')return (sc.vo||[]).map(skC);
  return [h].concat((sc.points||[]).map(x=>'? '+skC(x)),[skC(sc.cta)]).filter(Boolean)}
A.skRead=el=>{const it=get('items',el.dataset.id),sk=skOf(it);if(!sk)return;RD.L=skReadLines(sk,el.dataset.x);RD.i=0;RD.t=el.dataset.x;if(!RD.L.length)return;RD.on=true;if(typeof wakeOn==='function')wakeOn();rdDraw()};
function rdDraw(){let o=$('#skRead');if(!RD.on){if(o)o.remove();return}if(!o){o=document.createElement('div');o.id='skRead';o.className='skread';o.setAttribute('role','dialog');o.setAttribute('aria-label','Mod baca');document.body.appendChild(o)}
  o.innerHTML=`<div class="skrd-top"><span>${esc(RD.t)} · ${RD.i+1}/${RD.L.length}</span><button type="button" data-act="skReadX" aria-label="Tutup">✕</button></div>
   <div class="skrd-body" data-act="skReadN">${RD.L.map((x,i)=>`<p class="${i===RD.i?'on':i<RD.i?'past':''}">${esc(x)}</p>`).join('')}</div>
   <div class="skrd-bot"><button type="button" data-act="skReadP">‹ Sebelum</button><button type="button" data-act="skReadN">Seterusnya ›</button></div>`;
  const on=o.querySelector('p.on');if(on)on.scrollIntoView({block:'center',behavior:'smooth'})}
A.skReadN=()=>{if(RD.i<RD.L.length-1){RD.i++;rdDraw()}else A.skReadX()};
A.skReadP=()=>{if(RD.i>0){RD.i--;rdDraw()}};
A.skReadX=()=>{RD.on=false;if(typeof wakeOff==='function')wakeOff();rdDraw()};

function skV2Say(sk,sh,it){const q=t=>`<mark>${esc(skC(t))}</mark>`,box=(lab,body)=>`<div class="sksay"><i>${lab}</i>${body}</div>`;
  const sc=skBy(sk,String(sh.shot||'').replace(/^Take\s+/,'')),hk=sc&&skC((sc.hook||{}).say),ht=sc&&skC((sc.hook||{}).text);
  if(sh.grp==='cam'&&sc&&(sc.kind==='hs'||sc.kind==='cerita'&&(sc.lines||[]).length)){const L=[hk].concat(sc.lines||[]).filter(Boolean),hs=sc.kind==='hs';
    return (sc.for?`<em class="skuse">Untuk: ${esc(skC(sc.for))}</em>`:'')+box('Cakap dalam satu take, ikut susunan',it?`<ol class="sksem">${L.map((x,i)=>skLine(it,sk,sc.label,i,x)).join('')}</ol>`:`<ol>${L.map(x=>`<li>${q(x)}</li>`).join('')}</ol>`)+skCek(sk,sc.label)+(it?skFixBtn(it,sk,sc.label)+skRdBtn(it,sc.label):'')+
      (hk&&hs?box('Hujung: ulang ayat pertama (untuk loop)',`<p>${q(hk)}</p>`):'')+(ht?`<em class="skts">Teks atas skrin: ${esc(ht)}</em>`:'')}
  if(sh.grp==='cam'&&sc&&sc.kind==='cerita')return box('Cakap bebas, ayat sendiri',`${hk?`<b>Buka dengan</b>${it?`<ol class="sksem nonum">${skLine(it,sk,sc.label,0,hk)}</ol>`:`<p>${q(hk)}</p>`}`:''}${(sc.points||[]).length?`<b>Jawab soalan ni ikut cara kau</b><ul>${sc.points.map(x=>`<li>${esc(skC(x))}</li>`).join('')}</ul>`:''}${sc.cta?`<b>Tutup dengan</b>${it?`<ol class="sksem nonum">${skLine(it,sk,sc.label,1,sc.cta)}</ol>`:`<p>${q(sc.cta)}</p>`}`:''}`)+(it?skFixBtn(it,sk,sc.label)+skRdBtn(it,sc.label):'');
  return ''}
/* 11 Dis: baki semakan automatik (worker _skrip_semak) untuk satu video; tanda ✕ pada ayat tu lalu Tulis lebih mudah */
function skCek(sk,lab){const L=(sk.cek||[]).filter(f=>f.lab===lab);if(sk.v!==3||!L.length)return '';const sc=skBy(sk,lab)||{},h0=sc.kind!=='faceless'&&!skC((sc.hook||{}).say);   /* hook kosong tak dipapar, nombor ayat beralih */
  return `<div class="skcek"><b>Auto check</b>${L.map(f=>`<span>${f.i<0?'Whole video':h0&&f.i===0?'First line (empty)':'Line '+(f.i+(h0?0:1))}: ${esc(f.why)}</span>`).join('')}<small>Tekan ✕ pada ayat tu, lepas tu Tulis lebih mudah.</small></div>`}
const skRdBtn=(it,lab)=>`<button type="button" class="btn sm skrdb" data-act="skRead" data-id="${it.id}" data-x="${esc(lab)}">Mod baca${tok(0,'Ayat besar penuh skrin')}</button>`;
function skV2Vo(sk,it){const f=sk.scripts.find(x=>x.kind==='faceless');if(!f||!(f.vo||[]).length)return '';
  const act=(f.actions||[]).map(id=>(sk.shots.find(s=>s.id===id)||{}).shot).filter(Boolean);
  return `<div class="skshot"><div class="sksp"><b>${esc(f.label)} · ${esc(skC(f.title||'VO faceless'))}</b><em><i class="skdo">Buat</i>Masa shoot tangan sahaja, tanpa cakap. VO 45–60 s dirakam asing bila-bila masa. Kad ada dalam senarai VO, rakam atau upload Voice Memo di situ.</em>
    ${f.for?`<em class="skuse">Untuk: ${esc(skC(f.for))}</em>`:''}<div class="sksay"><i>Baca ayat ni masa rakam VO</i>${it?`<ol class="sksem">${f.vo.map((x,i)=>skLine(it,sk,f.label,i,x)).join('')}</ol>${skFixBtn(it,sk,f.label)}${skRdBtn(it,f.label)}`:`<ol>${f.vo.map(x=>`<li><mark>${esc(skC(x))}</mark></li>`).join('')}</ol>`}${skCek(sk,f.label)}</div>${act.length?`<em class="skuse">Aksi tangan dipakai: ${esc(act.join(' · '))}</em>`:''}</div></div>`}
function skV2Body(it,sk,seg,tab){const done=new Set(it.shotDone||[]);
  const card=sh=>{const vs=(sh.for||[]).map(Number).filter(Boolean);
    return `<div class="skshot${done.has(sh.id)?' on':''}"><input type="checkbox" data-act="skTick" data-id="${it.id}" data-x="${esc(sh.id)}"${done.has(sh.id)?' checked':''} aria-label="Dah rakam ${esc(sh.shot||sh.id)}">
      <div class="sksp"><b>${esc(noEmoji(sh.shot||sh.id))}</b>${sh.how?`<em><i class="skdo">Buat</i>${esc(skC(sh.how))}</em>`:''}${skV2Say(sk,sh,it)}${sh.grp==='cam'?`<i class="skfor">${vs.map(v=>{const x=sk.scripts[v-1]||{};return `${esc(x.label||'')} <u class="${x.gaya==='hard'?'h':'s'}">${x.gaya==='hard'?'hard':'soft'}</u>`}).join(' ')}</i>`:''}</div></div>`};
  const grp=(g,t)=>{const L=sk.shots.filter(x=>x.grp===g);return L.length?`<h4 class="skgrp">${t} · ${L.length}</h4><div class="skshots">${L.map(card).join('')}</div>`:''};
  if(tab==='shots'){const n=sk.shots.length,d=sk.shots.filter(x=>done.has(x.id)).length,vo=skV2Vo(sk,it);const sv=Object.values(sk.semak||{}),sy=sv.filter(x=>x==='y').length,sq=sv.filter(x=>x!=='y').length;
    return seg+skCuba(it)+`<p class="meta skn"><span class="skchip">Susunan bebas · tick tak wajib</span> ${d}/${n} dah rakam${sv.length?` · semak ${sy} ✓${sq?`, ${sq} perlu tulis semula`:''}`:' · tekan ✓ ? ✕ pada setiap ayat'}${sk.v===3?((sk.cek||[]).length?` · <b class="skbad">Auto check: ${sk.cek.length} to fix</b>`:' · <span class="skok">Auto check passed</span>'):''}</p>`+
      ((sk.kamus||[]).length?`<details class="skkam"><summary>Kamus produk · ${sk.kamus.length} istilah</summary><dl>${sk.kamus.map(k=>`<dt>${esc(skC(k.t))}</dt><dd>${esc(skC(k.m))}</dd>`).join('')}</dl></details>`:'')+
      grp('cam','Depan kamera')+grp('hand','Tangan sahaja · senyap')+(vo?`<h4 class="skgrp">VO faceless · rakam asing</h4><div class="skshots">${vo}</div>`:'')+grp('foto','Gambar')+
      (sk.bagLabel?`<p class="meta">Ayat promo: <b>${esc(noEmoji(sk.bagLabel))}</b></p>`:'')+((sk.prep||[]).length?`<h4>Persediaan</h4><ul>${sk.prep.map(x=>`<li>${esc(noEmoji(x))}</li>`).join('')}</ul>`:'')}
  const s=sk.scripts[+tab];if(!s)return seg;
  const sh=sk.shots.find(x=>x.grp==='cam'&&x.shot==='Take '+s.label);
  return seg+`<div class="skhd">${SK_ACC(s)}</div><h3 class="skt">${esc(noEmoji(s.title||''))}</h3>${s.angle?`<p class="meta">${esc(noEmoji(s.angle))}</p>`:''}`+
    (s.kind==='faceless'?skV2Vo(sk,it):sh?skV2Say(sk,sh,it):'')+(s.caption?`<p class="meta">Caption: ${esc(noEmoji(s.caption))}</p>`:'')}
function skV2Copy(it,sk){const L=[it.title||'','','SUSUNAN BEBAS'];const C=t=>skC(t);
  [['cam','DEPAN KAMERA'],['hand','TANGAN SAHAJA (SENYAP)'],['foto','GAMBAR']].forEach(([g,t])=>{L.push('',t);sk.shots.filter(x=>x.grp===g).forEach(x=>{L.push('[ ] '+x.shot+(x.how?': '+C(x.how):''));
    const sc=g==='cam'&&skBy(sk,x.shot.replace(/^Take\s+/,''));if(!sc)return;
    if(sc.kind==='hs'||(sc.lines||[]).length){[(sc.hook||{}).say].concat(sc.lines||[]).filter(Boolean).forEach((y,i)=>L.push('   '+(i+1)+'. '+C(y)));if(sc.kind==='hs')L.push('   Hujung: ulang ayat 1')}
    else{L.push('   Buka: '+C((sc.hook||{}).say));(sc.points||[]).forEach(y=>L.push('   ? '+C(y)));L.push('   Tutup: '+C(sc.cta))}})});
  const f=sk.scripts.find(x=>x.kind==='faceless');if(f&&(f.vo||[]).length){L.push('','VO FACELESS (rakam asing)');f.vo.forEach((y,i)=>L.push('   '+(i+1)+'. '+C(y)))}
  if((sk.kamus||[]).length){L.push('','KAMUS');sk.kamus.forEach(k=>L.push(C(k.t)+' = '+C(k.m)))}
  return L.join('\n')}
function skBody(it){const sk=skOf(it);if(!sk)return '<p class="meta">Belum ada skrip.</p>';const tab=ui.skTab==null?'shots':ui.skTab;const done=new Set(it.shotDone||[]);
  const seg=`<div class="skseg" role="tablist">${[['shots','Shot list']].concat(sk.scripts.map((s,i)=>[String(i),s.label||'V'+(i+1)])).map(([k,l])=>{const s=sk.scripts[+k];
    return `<button type="button" role="tab" class="${tab===k?'on':''}${s?(s.gaya==='hard'?' h':' s'):''}" data-act="skTab" data-id="${it.id}" data-x="${k}" aria-selected="${tab===k}">${l}</button>`}).join('')}</div>`;
  if(sk.v>=2)return skV2Body(it,sk,seg,tab);
  if(tab==='shots'){const n=sk.shots.length,d=sk.shots.filter(s=>done.has(s.id)).length;
    return seg+`<p class="meta skn">${d}/${n} shot dah dirakam · satu sesi untuk ${sk.scripts.length} video${sk.mode==='hs'?' · Cerita dulu, baru Hard Sell':''}</p>${sk.bagLabel?`<p class="meta">Ayat promo: <b>${esc(noEmoji(sk.bagLabel))}</b></p>`:''}
      <div class="skshots">${sk.shots.map(s=>{const vs=(s.for||[]).map(Number).filter(Boolean);const tags=[...new Set(vs.map(v=>(sk.scripts[v-1]||{}).gaya))];
        const how=skC(s.how).replace(/,?\s*sebut (hook|skrip)[^,.;]*/ig,'').trim();
        return `<div class="skshot${done.has(s.id)?' on':''}"><input type="checkbox" data-act="skTick" data-id="${it.id}" data-x="${esc(s.id)}"${done.has(s.id)?' checked':''} aria-label="Dah rakam ${esc(s.id)}">
        <div class="sksp"><b>${esc(s.id)} · ${esc(noEmoji(s.shot||''))}</b>${how?`<em><i class="skdo">Buat</i>${esc(how)}</em>`:''}${skSay(sk,String(s.id).toUpperCase(),how)}<i class="skfor">${vs.map(v=>esc((sk.scripts[v-1]||{}).label||'V'+v)).join(' ')}${tags.map(g=>g?` <u class="${g==='hard'?'h':'s'}">${g==='hard'?'hard':'soft'}</u>`:'').join('')}</i></div></div>`}).join('')}</div>
      ${(sk.prep||[]).length?`<h4>Persediaan</h4><ul>${sk.prep.map(x=>`<li>${esc(noEmoji(x))}</li>`).join('')}</ul>`:''}`}
  const s=sk.scripts[+tab];if(!s)return seg;
  return seg+`<div class="skhd">${SK_ACC(s)}</div><h3 class="skt">${esc(noEmoji(s.title||''))}</h3>${s.angle?`<p class="meta">${esc(noEmoji(s.angle))}</p>`:''}
    <div class="skhook"><span>Hook</span><b>${esc(noEmoji((s.hook||{}).say||''))}</b>${(s.hook||{}).text?`<em>Teks: ${esc(noEmoji(s.hook.text))}</em>`:''}</div>${(s.points||[]).length?`<div class="skhook"><span>Point</span><b>${s.points.map(x=>esc(noEmoji(x))).join(' · ')}</b></div>`:''}
    <div class="skbeats">${(s.beats||[]).map(b=>`<div class="skb"><span class="skbt">${esc(b.t||'')}<i>${esc(b.shot||'')}</i></span><div>${esc(noEmoji(b.do||''))}${b.say?`<p>“${esc(noEmoji(b.say))}”</p>`:''}${b.text?`<em>Teks: ${esc(noEmoji(b.text))}</em>`:''}</div></div>`).join('')}</div>
    <div class="skhook"><span>CTA</span><b>${esc(noEmoji(s.cta||''))}</b></div>${s.caption?`<p class="meta">Caption: ${esc(noEmoji(s.caption))}</p>`:''}`}
A.skOpen=el=>{ui.skTab=ui.skTab||'shots';ui.skItem=el.dataset.id;skModal()};
function skModal(){const it=get('items',ui.skItem);if(!it)return;skAuto(it.id);
  modal(`<div class="rowh"><h2>${esc(it.title||'Skrip')}</h2><button class="btn icon sm" data-act="closeModal" aria-label="Tutup">${IC.x}</button></div><div id="skBody">${skBody(it)}</div>
   <div class="btns" style="margin-top:16px"><button class="btn sm" data-act="skCopy" data-id="${it.id}">${IC.copy}Copy</button><button class="btn sm" data-act="skRedo" data-id="${it.id}">${IC.edit}Rewrite script</button>${tok(TOK.skrip||TOK.nota,'Jawab 2 soalan, Claude tulis semula skrip 6 video + shot list','Opus M')}</div>`,'#7A4E2D')}
const skRefresh=id=>{const b=$('#skBody'),it=get('items',id);if(b&&it)b.innerHTML=skBody(it)};
/* 30 Nov: modal skrip kemaskini sendiri (% kerja rasa / skrip / skfix) selagi modal terbuka */
function skAuto(id){clearInterval(ui.skIv);ui.skIv=setInterval(()=>{if(!$('#skBody')){clearInterval(ui.skIv);return}if(RS.rec)return;const it=get('items',id),p=skP(it);
  if(p&&(jbOf('rasa:'+p.id)||jbOf('sk:'+id)||Object.keys(jbAll()).some(k=>k.indexOf('skfix:'+p.id+':')===0)))skRefresh(id)},3000)}
A.skTab=el=>{ui.skTab=el.dataset.x;skRefresh(el.dataset.id)};
A.skTick=el=>{const it=get('items',el.dataset.id);if(!it)return;const s=new Set(it.shotDone||[]);el.checked?s.add(el.dataset.x):s.delete(el.dataset.x);
  save('items',Object.assign({},it,{shotDone:[...s]}));skRefresh(it.id)};
A.skRedo=el=>{closeModal();A.skMake(el)};
A.skCopy=el=>{const it=get('items',el.dataset.id),sk=skOf(it);if(!sk)return;if(sk.v>=2){copyText(noEmoji(skV2Copy(it,sk)));return}const L=[it.title||'','','SHOT LIST'];
  sk.shots.forEach(s=>L.push(`[ ] ${s.id} ${s.shot}: ${s.how} (${(s.for||[]).map(v=>(sk.scripts[v-1]||{}).label||'V'+v).join(', ')})`));
  sk.scripts.forEach((s,i)=>{L.push('',`${s.label||'V'+(i+1)} @${s.acc} ${s.gaya==='hard'?(s.ttOnly?'HARD (TikTok sahaja)':'HARD'):'SOFT'}: ${s.title}`,`Hook: ${(s.hook||{}).say||''}${(s.hook||{}).text?' | Teks: '+s.hook.text:''}`);
    (s.beats||[]).forEach(b=>L.push(`${b.t} [${b.shot}] ${b.do}${b.say?' | "'+b.say+'"':''}${b.text?' | Teks: '+b.text:''}`));L.push('CTA: '+(s.cta||''))});
  copyText(noEmoji(L.join('\n')))};
