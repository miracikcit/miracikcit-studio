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
function skBody(it){const sk=skOf(it);if(!sk)return '<p class="meta">Belum ada skrip.</p>';const tab=ui.skTab==null?'shots':ui.skTab;const done=new Set(it.shotDone||[]);
  const seg=`<div class="skseg" role="tablist">${[['shots','Shot list']].concat(sk.scripts.map((s,i)=>[String(i),s.label||'V'+(i+1)])).map(([k,l])=>{const s=sk.scripts[+k];
    return `<button type="button" role="tab" class="${tab===k?'on':''}${s?(s.gaya==='hard'?' h':' s'):''}" data-act="skTab" data-id="${it.id}" data-x="${k}" aria-selected="${tab===k}">${l}</button>`}).join('')}</div>`;
  if(tab==='shots'){const n=sk.shots.length,d=sk.shots.filter(s=>done.has(s.id)).length;
    return seg+`<p class="meta skn">${d}/${n} shot dah dirakam · satu sesi untuk ${sk.scripts.length} video${sk.mode==='hs'?' · Cerita dulu, baru Hard Sell':''}</p>${sk.bagLabel?`<p class="meta">Label beg kuning: <b>${esc(noEmoji(sk.bagLabel))}</b></p>`:''}
      <div class="skshots">${sk.shots.map(s=>{const vs=(s.for||[]).map(Number).filter(Boolean);const tags=[...new Set(vs.map(v=>(sk.scripts[v-1]||{}).gaya))];
        return `<label class="skshot${done.has(s.id)?' on':''}"><input type="checkbox" data-act="skTick" data-id="${it.id}" data-x="${esc(s.id)}"${done.has(s.id)?' checked':''}>
        <span><b>${esc(s.id)} · ${esc(noEmoji(s.shot||''))}</b><em>${esc(noEmoji(s.how||''))}</em><i class="skfor">${vs.map(v=>esc((sk.scripts[v-1]||{}).label||'V'+v)).join(' ')}${tags.map(g=>g?` <u class="${g==='hard'?'h':'s'}">${g==='hard'?'hard':'soft'}</u>`:'').join('')}</i></span></label>`}).join('')}</div>
      ${(sk.prep||[]).length?`<h4>Persediaan</h4><ul>${sk.prep.map(x=>`<li>${esc(noEmoji(x))}</li>`).join('')}</ul>`:''}`}
  const s=sk.scripts[+tab];if(!s)return seg;
  return seg+`<div class="skhd">${SK_ACC(s)}</div><h3 class="skt">${esc(noEmoji(s.title||''))}</h3>${s.angle?`<p class="meta">${esc(noEmoji(s.angle))}</p>`:''}
    <div class="skhook"><span>Hook</span><b>${esc(noEmoji((s.hook||{}).say||''))}</b>${(s.hook||{}).text?`<em>Teks: ${esc(noEmoji(s.hook.text))}</em>`:''}</div>${(s.points||[]).length?`<div class="skhook"><span>Point</span><b>${s.points.map(x=>esc(noEmoji(x))).join(' · ')}</b></div>`:''}
    <div class="skbeats">${(s.beats||[]).map(b=>`<div class="skb"><span class="skbt">${esc(b.t||'')}<i>${esc(b.shot||'')}</i></span><div>${esc(noEmoji(b.do||''))}${b.say?`<p>“${esc(noEmoji(b.say))}”</p>`:''}${b.text?`<em>Teks: ${esc(noEmoji(b.text))}</em>`:''}</div></div>`).join('')}</div>
    <div class="skhook"><span>CTA</span><b>${esc(noEmoji(s.cta||''))}</b></div>${s.caption?`<p class="meta">Caption: ${esc(noEmoji(s.caption))}</p>`:''}`}
A.skOpen=el=>{ui.skTab=ui.skTab||'shots';ui.skItem=el.dataset.id;skModal()};
function skModal(){const it=get('items',ui.skItem);if(!it)return;
  modal(`<div class="rowh"><h2>${esc(it.title||'Skrip')}</h2><button class="btn icon sm" data-act="closeModal" aria-label="Tutup">${IC.x}</button></div><div id="skBody">${skBody(it)}</div>
   <div class="btns" style="margin-top:16px"><button class="btn sm" data-act="skCopy" data-id="${it.id}">${IC.copy}Copy</button><button class="btn sm" data-act="skRedo" data-id="${it.id}">${IC.edit}Buat semula</button></div>`,'#7A4E2D')}
const skRefresh=id=>{const b=$('#skBody'),it=get('items',id);if(b&&it)b.innerHTML=skBody(it)};
A.skTab=el=>{ui.skTab=el.dataset.x;skRefresh(el.dataset.id)};
A.skTick=el=>{const it=get('items',el.dataset.id);if(!it)return;const s=new Set(it.shotDone||[]);el.checked?s.add(el.dataset.x):s.delete(el.dataset.x);
  save('items',Object.assign({},it,{shotDone:[...s]}));skRefresh(it.id)};
A.skRedo=el=>{closeModal();A.skMake(el)};
A.skCopy=el=>{const it=get('items',el.dataset.id),sk=skOf(it);if(!sk)return;const L=[it.title||'','','SHOT LIST'];
  sk.shots.forEach(s=>L.push(`[ ] ${s.id} ${s.shot}: ${s.how} (${(s.for||[]).map(v=>(sk.scripts[v-1]||{}).label||'V'+v).join(', ')})`));
  sk.scripts.forEach((s,i)=>{L.push('',`${s.label||'V'+(i+1)} @${s.acc} ${s.gaya==='hard'?(s.ttOnly?'HARD (TikTok sahaja)':'HARD'):'SOFT'}: ${s.title}`,`Hook: ${(s.hook||{}).say||''}${(s.hook||{}).text?' | Teks: '+s.hook.text:''}`);
    (s.beats||[]).forEach(b=>L.push(`${b.t} [${b.shot}] ${b.do}${b.say?' | "'+b.say+'"':''}${b.text?' | Teks: '+b.text:''}`));L.push('CTA: '+(s.cta||''))});
  copyText(noEmoji(L.join('\n')))};
