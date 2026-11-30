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
  if(!sk)return `<button class="btn sm" data-act="skMake" data-id="${it.id}">Buat skrip</button>${tok(TOK.nota,'Claude tulis 4 Hard Sell + 2 Cerita (atau point VO) dan shot list dari nota')}${jbFail(k,'Skrip gagal','skMake',it.id)}`;
  const n=(sk.shots||[]).length,d=(it.shotDone||[]).filter(x=>(sk.shots||[]).some(s=>s.id===x)).length;
  return `<button class="btn sm${d&&d>=n?' st-done':''}" data-act="skOpen" data-id="${it.id}">${d&&d>=n?IC.check:''}Skrip · ${d}/${n} shot</button>`}
A.skMake=async el=>{const it=get('items',el.dataset.id);if(!it||!window.studioCall||jbOf('sk:'+it.id))return;ui.skUp=ui.skUp||{};ui.skUp[it.id]='Hantar…';render(true);
  try{await jobGo('sk:'+it.id,'skrip',{product:it.productId,item:it.id},{lab:'Claude tulis skrip 6 video'})}
  catch(e){ui.jbErr=ui.jbErr||{};ui.jbErr['sk:'+it.id]={m:'Tak dapat hantar ke Mac mini: '+String((e&&(e.message||e.code))||'semak internet').slice(0,80)}}
  finally{delete ui.skUp[it.id];render(true)}};
JB_DONE.skrip=(key,r)=>{if(r&&r.product)save('products',r.product);toast(r&&r.mode==='vo'?'Point VO siap, masuk senarai VO':'Skrip siap: '+((r&&r.n)||6)+' video')};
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
  if(id==='K3'&&sk.bagLabel)return box('Tulis dalam label beg kuning',`<p>${q(skC(sk.bagLabel))}</p>`);
  const use=[];sk.scripts.forEach(s=>(s.beats||[]).forEach(b=>{if(String(b.shot||'').toUpperCase()===id&&b.say&&!skFree(b.say)&&use.length<1)use.push({t:skNoLoop(b.say),l:s.label})}));
  const none=/^[CGKX]/.test(id)&&!/sebut|cakap/i.test(how||'')?'Tiada cakap'+(id[0]==='G'?' · gambar':id[0]==='K'?' · screenshot':''):'';
  const used=use.length?`dipakai masa “${esc(use[0].t)}” (${esc(use[0].l)})`:'';
  return none||used?`<em class="skuse">${[none,used].filter(Boolean).join(' · ')}</em>`:''}
/* 30 Nov (skrip v2, "Shoot cara Mira" Fasa A; Mira: point tak relatable, satu take campur 3 video tak bersambung, faceless lebih senang VO):
   sk.v===2 = kad ikut setup (Depan kamera / Tangan sahaja senyap / Gambar), satu take satu video, susunan bebas, tick tak wajib,
   VO faceless dirakam asing (tab VO), Kamus istilah. Skrip lama (tanpa v) kekal guna paparan lama di bawah. */
const skBy=(sk,l)=>sk.scripts.find(x=>x.label===l)||null;
function skV2Say(sk,sh){const q=t=>`<mark>${esc(skC(t))}</mark>`,box=(lab,body)=>`<div class="sksay"><i>${lab}</i>${body}</div>`;
  const sc=skBy(sk,String(sh.shot||'').replace(/^Take\s+/,'')),hk=sc&&skC((sc.hook||{}).say),ht=sc&&skC((sc.hook||{}).text);
  if(sh.grp==='cam'&&sc&&sc.kind==='hs'){const L=[hk].concat(sc.lines||[]).filter(Boolean);
    return (sc.for?`<em class="skuse">Untuk: ${esc(skC(sc.for))}</em>`:'')+box('Cakap dalam satu take, ikut susunan',`<ol>${L.map(x=>`<li>${q(x)}</li>`).join('')}</ol>`)+
      (hk?box('Hujung: ulang ayat pertama (untuk loop)',`<p>${q(hk)}</p>`):'')+(ht?`<em class="skts">Teks atas skrin: ${esc(ht)}</em>`:'')}
  if(sh.grp==='cam'&&sc&&sc.kind==='cerita')return box('Cakap bebas, ayat sendiri',`${hk?`<b>Buka dengan</b><p>${q(hk)}</p>`:''}${(sc.points||[]).length?`<b>Jawab soalan ni ikut cara kau</b><ul>${sc.points.map(x=>`<li>${esc(skC(x))}</li>`).join('')}</ul>`:''}${sc.cta?`<b>Tutup dengan</b><p>${q(sc.cta)}</p>`:''}`);
  return ''}
function skV2Vo(sk){const f=sk.scripts.find(x=>x.kind==='faceless');if(!f||!(f.vo||[]).length)return '';
  const act=(f.actions||[]).map(id=>(sk.shots.find(s=>s.id===id)||{}).shot).filter(Boolean);
  return `<div class="skshot"><div class="sksp"><b>${esc(f.label)} · ${esc(skC(f.title||'VO faceless'))}</b><em><i class="skdo">Buat</i>Masa shoot tangan sahaja, tanpa cakap. VO dirakam asing guna Voice Memo bila-bila masa, kemudian upload dalam tab VO.</em>
    ${f.for?`<em class="skuse">Untuk: ${esc(skC(f.for))}</em>`:''}<div class="sksay"><i>Baca ayat ni masa rakam VO</i><ol>${f.vo.map(x=>`<li><mark>${esc(skC(x))}</mark></li>`).join('')}</ol></div>${act.length?`<em class="skuse">Aksi tangan dipakai: ${esc(act.join(' · '))}</em>`:''}</div></div>`}
function skV2Body(it,sk,seg,tab){const done=new Set(it.shotDone||[]);
  const card=sh=>{const vs=(sh.for||[]).map(Number).filter(Boolean);
    return `<div class="skshot${done.has(sh.id)?' on':''}"><input type="checkbox" data-act="skTick" data-id="${it.id}" data-x="${esc(sh.id)}"${done.has(sh.id)?' checked':''} aria-label="Dah rakam ${esc(sh.shot||sh.id)}">
      <div class="sksp"><b>${esc(noEmoji(sh.shot||sh.id))}</b>${sh.how?`<em><i class="skdo">Buat</i>${esc(skC(sh.how))}</em>`:''}${skV2Say(sk,sh)}${sh.grp==='cam'?`<i class="skfor">${vs.map(v=>{const x=sk.scripts[v-1]||{};return `${esc(x.label||'')} <u class="${x.gaya==='hard'?'h':'s'}">${x.gaya==='hard'?'hard':'soft'}</u>`}).join(' ')}</i>`:''}</div></div>`};
  const grp=(g,t)=>{const L=sk.shots.filter(x=>x.grp===g);return L.length?`<h4 class="skgrp">${t} · ${L.length}</h4><div class="skshots">${L.map(card).join('')}</div>`:''};
  if(tab==='shots'){const n=sk.shots.length,d=sk.shots.filter(x=>done.has(x.id)).length,vo=skV2Vo(sk);
    return seg+`<p class="meta skn"><span class="skchip">Susunan bebas · tick tak wajib</span> ${d}/${n} dah rakam</p>`+
      ((sk.kamus||[]).length?`<details class="skkam"><summary>Kamus produk · ${sk.kamus.length} istilah</summary><dl>${sk.kamus.map(k=>`<dt>${esc(skC(k.t))}</dt><dd>${esc(skC(k.m))}</dd>`).join('')}</dl></details>`:'')+
      grp('cam','Depan kamera')+grp('hand','Tangan sahaja · senyap')+(vo?`<h4 class="skgrp">VO faceless · rakam asing</h4><div class="skshots">${vo}</div>`:'')+grp('foto','Gambar')+
      (sk.bagLabel?`<p class="meta">Label beg kuning: <b>${esc(noEmoji(sk.bagLabel))}</b></p>`:'')+((sk.prep||[]).length?`<h4>Persediaan</h4><ul>${sk.prep.map(x=>`<li>${esc(noEmoji(x))}</li>`).join('')}</ul>`:'')}
  const s=sk.scripts[+tab];if(!s)return seg;
  const sh=sk.shots.find(x=>x.grp==='cam'&&x.shot==='Take '+s.label);
  return seg+`<div class="skhd">${SK_ACC(s)}</div><h3 class="skt">${esc(noEmoji(s.title||''))}</h3>${s.angle?`<p class="meta">${esc(noEmoji(s.angle))}</p>`:''}`+
    (s.kind==='faceless'?skV2Vo(sk):sh?skV2Say(sk,sh):'')+(s.caption?`<p class="meta">Caption: ${esc(noEmoji(s.caption))}</p>`:'')}
function skV2Copy(it,sk){const L=[it.title||'','','SUSUNAN BEBAS'];const C=t=>skC(t);
  [['cam','DEPAN KAMERA'],['hand','TANGAN SAHAJA (SENYAP)'],['foto','GAMBAR']].forEach(([g,t])=>{L.push('',t);sk.shots.filter(x=>x.grp===g).forEach(x=>{L.push('[ ] '+x.shot+(x.how?': '+C(x.how):''));
    const sc=g==='cam'&&skBy(sk,x.shot.replace(/^Take\s+/,''));if(!sc)return;
    if(sc.kind==='hs'){[(sc.hook||{}).say].concat(sc.lines||[]).filter(Boolean).forEach((y,i)=>L.push('   '+(i+1)+'. '+C(y)));L.push('   Hujung: ulang ayat 1')}
    else{L.push('   Buka: '+C((sc.hook||{}).say));(sc.points||[]).forEach(y=>L.push('   ? '+C(y)));L.push('   Tutup: '+C(sc.cta))}})});
  const f=sk.scripts.find(x=>x.kind==='faceless');if(f&&(f.vo||[]).length){L.push('','VO FACELESS (rakam asing)');f.vo.forEach((y,i)=>L.push('   '+(i+1)+'. '+C(y)))}
  if((sk.kamus||[]).length){L.push('','KAMUS');sk.kamus.forEach(k=>L.push(C(k.t)+' = '+C(k.m)))}
  return L.join('\n')}
function skBody(it){const sk=skOf(it);if(!sk)return '<p class="meta">Belum ada skrip.</p>';const tab=ui.skTab==null?'shots':ui.skTab;const done=new Set(it.shotDone||[]);
  const seg=`<div class="skseg" role="tablist">${[['shots','Shot list']].concat(sk.scripts.map((s,i)=>[String(i),s.label||'V'+(i+1)])).map(([k,l])=>{const s=sk.scripts[+k];
    return `<button type="button" role="tab" class="${tab===k?'on':''}${s?(s.gaya==='hard'?' h':' s'):''}" data-act="skTab" data-id="${it.id}" data-x="${k}" aria-selected="${tab===k}">${l}</button>`}).join('')}</div>`;
  if(sk.v===2)return skV2Body(it,sk,seg,tab);
  if(tab==='shots'){const n=sk.shots.length,d=sk.shots.filter(s=>done.has(s.id)).length;
    return seg+`<p class="meta skn">${d}/${n} shot dah dirakam · satu sesi untuk ${sk.scripts.length} video${sk.mode==='hs'?' · Cerita dulu, baru Hard Sell':''}</p>${sk.bagLabel?`<p class="meta">Label beg kuning: <b>${esc(noEmoji(sk.bagLabel))}</b></p>`:''}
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
function skModal(){const it=get('items',ui.skItem);if(!it)return;
  modal(`<div class="rowh"><h2>${esc(it.title||'Skrip')}</h2><button class="btn icon sm" data-act="closeModal" aria-label="Tutup">${IC.x}</button></div><div id="skBody">${skBody(it)}</div>
   <div class="btns" style="margin-top:16px"><button class="btn sm" data-act="skCopy" data-id="${it.id}">${IC.copy}Copy</button><button class="btn sm" data-act="skRedo" data-id="${it.id}">${IC.edit}Buat semula</button>${tok(TOK.skrip||TOK.nota,'Claude tulis semula skrip 6 video + shot list','Opus L')}</div>`,'#7A4E2D')}
const skRefresh=id=>{const b=$('#skBody'),it=get('items',id);if(b&&it)b.innerHTML=skBody(it)};
A.skTab=el=>{ui.skTab=el.dataset.x;skRefresh(el.dataset.id)};
A.skTick=el=>{const it=get('items',el.dataset.id);if(!it)return;const s=new Set(it.shotDone||[]);el.checked?s.add(el.dataset.x):s.delete(el.dataset.x);
  save('items',Object.assign({},it,{shotDone:[...s]}));skRefresh(it.id)};
A.skRedo=el=>{closeModal();A.skMake(el)};
A.skCopy=el=>{const it=get('items',el.dataset.id),sk=skOf(it);if(!sk)return;if(sk.v===2){copyText(noEmoji(skV2Copy(it,sk)));return}const L=[it.title||'','','SHOT LIST'];
  sk.shots.forEach(s=>L.push(`[ ] ${s.id} ${s.shot}: ${s.how} (${(s.for||[]).map(v=>(sk.scripts[v-1]||{}).label||'V'+v).join(', ')})`));
  sk.scripts.forEach((s,i)=>{L.push('',`${s.label||'V'+(i+1)} @${s.acc} ${s.gaya==='hard'?(s.ttOnly?'HARD (TikTok sahaja)':'HARD'):'SOFT'}: ${s.title}`,`Hook: ${(s.hook||{}).say||''}${(s.hook||{}).text?' | Teks: '+s.hook.text:''}`);
    (s.beats||[]).forEach(b=>L.push(`${b.t} [${b.shot}] ${b.do}${b.say?' | "'+b.say+'"':''}${b.text?' | Teks: '+b.text:''}`));L.push('CTA: '+(s.cta||''))});
  copyText(noEmoji(L.join('\n')))};
