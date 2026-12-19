/* ---------- AI EDITOR (4 Dis 2026, Mira) ----------
   Video Hard Sell dari VIDEO LAMA: suara asal Mira + klip muka AI (gambar ChatGPT → Flow → MuseTalk) + B-roll baru.
   Tab ni untuk RANCANG dan PILIH sahaja (kerja edit tetap dalam app Editor):
   1) Gambar AI: ✓ masuk giliran Flow, ✕ jana semula.  2) Setiap video: pilih hook (3 pilihan), tanda ayat nak buang.
   3) Ayat lapuk (auto ditanda Claude: "terbaru", promosi, CTA lama): boleh pulihkan.  4) Luluskan → Claude terus buat draf.
   Data: doc `aied/<id>` ditulis Claude (`~/MiracikcitTranscribe/aied_seed.py <folder projek>`):
     {name, src, dur, audio:'<drive>~a', imgs:[{k,id,cap,note}], lines:[{s,e,t,off?}], vids:[{k,name,hooks:[i],body:[i],end:[i],vis:{i:teks}}], status}
   Pilihan Mira: doc `aisel/<id>` {img:{A1:'ok'|'x'}, hook:{V1:i}, cut:{V1:[i]}, pulih:[i], fix:{i:teks betul}, note, status:'lulus'|'', at}. 0 token. */
const AI_C='#5E7F6E';
const aiUi=()=>ui.ai||(ui.ai={open:'',v:'V1',lapuk:false});
const aiList=()=>(S.aied||[]).filter(d=>d&&(d.lines||[]).length&&(d.vids||[]).length).sort((a,b)=>(b.updated||0)-(a.updated||0));
const aiSel=id=>{const s=get('aisel',id);return s?s:{id,img:{},hook:{},cut:{},pulih:[],note:'',status:''}};
const aiSave=s=>{s.img=s.img||{};s.hook=s.hook||{};s.cut=s.cut||{};s.pulih=s.pulih||[];save('aisel',s)};
const aiHookOf=(d,s,v)=>{const h=(s.hook||{})[v.k];return v.hooks.includes(h)?h:v.hooks[0]};
const aiFmt=x=>Math.floor(x/60)+':'+String(Math.floor(x%60)).padStart(2,'0');
const aiImgDone=(d,s)=>(d.imgs||[]).filter(im=>(s.img||{})[im.k]).length;
const aiDupHook=(d,s)=>{const seen={};for(const v of d.vids){const h=aiHookOf(d,s,v);if(seen[h])return [seen[h],v.k];seen[h]=v.k}return null};
function aiCounts(){let img=0,lulus=0,sb=0;aiList().forEach(d=>{const s=aiSel(d.id);img+=(d.imgs||[]).length-aiImgDone(d,s)+aiFlowLeft(d,s);if(s.status==='lulus')lulus++;else sb++});return {img,sb,lulus,n:aiList().length}}

/* Audio: satu pemain, main satu ayat (s..e) lalu berhenti.
   19 Dis 2026 (Mira: "semuanya tak ada suara"): Drive tolak (403) <audio> terus dari link uc?export=download, jadi
   suara kini dalam Drive EDITOR PWA/_ai (aied_seed.py) dan diambil melalui Apps Script ed_chunk (cara sama tab VO),
   disimpan dalam phone (cache 'ai-aud'). iPhone: play() pertama dipanggil TERUS dalam tekanan jari (senyap) supaya
   pemain dibuka kuncinya, kemudian suara sebenar main bila fail siap dimuat. Loader % + spinner atas butang ▶. */
let aiAud=null,aiStop=0,aiPend=null,aiPct=null;const aiUrl={},aiLoad={};
const AI_SIL='data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYzLjE2LjEwMAAAAAAAAAAAAAAA//NwxAAAAAAAAAAAAEluZm8AAAAPAAAACAAAA/oAR0dHR0dHR0dHR0dHYmJiYmJiYmJiYmJifHx8fHx8fHx8fHx8fJaWlpaWlpaWlpaWlrGxsbGxsbGxsbGxsbHLy8vLy8vLy8vLy8vl5eXl5eXl5eXl5eXl////////////////AAAAAExhdmM2My4yNAAAAAAAAAAAAAAAAALy1AAAAAAAAAP6VEov8QAAAAAAAAAAAAAAAAD/80DEAAAAA0gAAAAATEFNRTQuMVVVVVVVVVVVVVVVVUxBTUU0LjFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQsRbAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUU0LjFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQMSkAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTQuMVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NCxKMAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTQuMVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NAxKQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FNC4xVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80LEowAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FNC4xVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80DEpAAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQsSjAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==';
async function aiAudio(id){if(aiUrl[id])return aiUrl[id];if(aiLoad[id])return aiLoad[id];
  aiLoad[id]=(async()=>{const key='/aiaud/'+encodeURIComponent(id);let blob=null;
    try{const c=await caches.open('ai-aud');const r=await c.match(key);if(r)blob=await r.blob()}catch(e){}
    if(!blob){const fid=String(id).split('~')[0],parts=[];let start=0,total=1;aiPct=0;aiPaint();
      while(start<total){const j=await studioCall('ed_chunk',{id:fid,start,len:6000000});total=j.total||0;const bin=atob(j.b64||'');if(!bin.length)break;
        const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);parts.push(u);start+=u.length;aiPct=Math.round(start/Math.max(1,total)*100);aiPaint()}
      blob=new Blob(parts,{type:'audio/mpeg'});try{const c=await caches.open('ai-aud');await c.put(key,new Response(blob))}catch(e){}}
    return aiUrl[id]=URL.createObjectURL(blob)})();
  try{return await aiLoad[id]}finally{delete aiLoad[id];aiPct=null;aiPaint()}}
/* loader: butang ▶ yang ditekan berpusing + bar % */
function aiPaint(){document.querySelectorAll('.ai-play.on').forEach(b=>{b.classList.toggle('ld',aiPct!==null);b.style.setProperty('--p',(aiPct||0)+'%');b.dataset.pct=aiPct===null?'':aiPct+'%'})}
const aiStart=p=>{aiStop=p.e;try{aiAud.currentTime=p.s}catch(x){}aiAud.muted=false;aiAud.play().catch(()=>{toast('Could not play audio. Tap ▶ again.');aiMark('')})};
A.aiPlay=async el=>{const d=get('aied',el.dataset.id);if(!d||!d.audio){toast('No audio');return}
  if(!aiAud){aiAud=new Audio();aiAud.preload='auto';aiAud.playsInline=true;aiAud.addEventListener('timeupdate',()=>{if(aiStop&&aiAud.currentTime>=aiStop){aiAud.pause();aiStop=0;aiMark('')}})}
  const p={s:+el.dataset.s,e:+el.dataset.e,id:d.audio};aiPend=p;aiStop=0;aiMark(el.dataset.s);
  if(aiUrl[d.audio]){if(aiAud.src!==aiUrl[d.audio])aiAud.src=aiUrl[d.audio];aiStart(p);return}
  try{aiAud.muted=true;aiAud.src=AI_SIL;aiAud.play().catch(()=>{})}catch(x){}   /* buka kunci iPhone dalam tekanan jari */
  let url;try{url=await aiAudio(d.audio)}catch(e){if(aiPend===p){toast('Voice could not load. Check internet, then tap ▶ again.');aiMark('')}return}
  if(aiPend!==p)return;aiAud.pause();aiAud.src=url;
  const go=()=>{if(aiPend===p)aiStart(p)};if(aiAud.readyState>0)go();else aiAud.addEventListener('loadedmetadata',go,{once:true})};
/* muat suara di belakang sebaik storyboard dibuka, supaya ▶ terus main */
const aiPre=d=>{if(d&&d.audio&&!aiUrl[d.audio]&&!aiLoad[d.audio])aiAudio(d.audio).catch(()=>{})};
/* Codex 4 Dis: audio berhenti bila Mira keluar dari tab (menu bawah / Home) */
window.addEventListener('hashchange',()=>{if(aiAud&&location.hash!=='#aied'){aiAud.pause();aiStop=0;aiPend=null}});
function aiMark(s){document.querySelectorAll('.ai-play.on').forEach(b=>{b.classList.remove('on','ld');b.dataset.pct=''});if(s)document.querySelectorAll(`.ai-play[data-s="${s}"]`).forEach(b=>b.classList.add('on'))}
const aiPlayBtn=(d,l,lab)=>`<button type="button" class="ai-play" data-act="aiPlay" data-id="${d.id}" data-s="${l.s}" data-e="${l.e}" aria-label="${esc(lab||'Dengar ayat')}">${IC.play||'▶'}</button>`;

/* Edit ejaan (4 Dis 2026, Mira): tekan teks ayat → kotak edit → Simpan. Disimpan dalam aisel.fix {i: teks}; teks asal kekal dalam aied. */
const aiTxt=(s,l,i)=>((s.fix||{})[i])||l.t;
const aiTxtHtml=(d,s,l,i,ok)=>{const u=aiUi();if(u.ed===i&&!ok)return `<span class="ai-edw"><textarea id="ai-ed-${i}" class="inp ai-edt" rows="3" maxlength="400" aria-label="Fix the spelling of this line">${esc(aiTxt(s,l,i))}</textarea><span class="btns"><button type="button" class="btn sm" data-act="aiEdX">Cancel</button><button type="button" class="btn sm solid" style="--bc:${AI_C}" data-act="aiEdOk" data-id="${d.id}" data-i="${i}">Save</button></span></span>`;
  const f=(s.fix||{})[i];return `<button type="button" class="ai-edb" data-act="aiEd" data-i="${i}" ${ok?'disabled':''} aria-label="Edit spelling">${esc(aiTxt(s,l,i))}${f?'<em>edited</em>':''}</button>`};
A.aiEd=el=>{const u=aiUi();u.ed=+el.dataset.i;render(true);const t=document.getElementById('ai-ed-'+u.ed);if(t){t.focus();t.setSelectionRange(t.value.length,t.value.length)}};
A.aiEdX=()=>{aiUi().ed=null;render(true)};
A.aiEdOk=el=>{const d=get('aied',el.dataset.id);const i=+el.dataset.i;const t=document.getElementById('ai-ed-'+i);if(!d||!t)return;const s=aiSel(d.id);if(s.status==='lulus')return;
  const v=t.value.replace(/\s+/g,' ').trim().slice(0,400);s.fix=s.fix||{};if(!v||v===d.lines[i].t)delete s.fix[i];else s.fix[i]=v;aiUi().ed=null;aiSave(s);toast('Spelling saved')};

/* Tindakan pilihan */
A.aiOpen=el=>{const u=aiUi();u.open=el.dataset.id||'';u.v='V1';u.lapuk=false;render(true);window.scrollTo(0,0)};
A.aiBack=()=>{aiUi().open='';if(aiAud)aiAud.pause();render(true)};
A.aiV=el=>{aiUi().v=el.dataset.v;render(true)};
A.aiLapuk=()=>{const u=aiUi();u.lapuk=!u.lapuk;render(true)};
A.aiImg=el=>{const s=aiSel(el.dataset.id);if(s.status==='lulus')return;s.img=s.img||{};const k=el.dataset.k,v=el.dataset.v;s.img[k]=s.img[k]===v?'':v;aiSave(s)};
A.aiHook=el=>{const s=aiSel(el.dataset.id);if(s.status==='lulus')return;s.hook=s.hook||{};s.hook[el.dataset.v]=+el.dataset.i;aiSave(s)};
A.aiCut=el=>{const s=aiSel(el.dataset.id);if(s.status==='lulus')return;s.cut=s.cut||{};const v=el.dataset.v,i=+el.dataset.i,L=s.cut[v]||(s.cut[v]=[]);const k=L.indexOf(i);if(k>=0)L.splice(k,1);else L.push(i);aiSave(s)};
A.aiPulih=el=>{const s=aiSel(el.dataset.id);if(s.status==='lulus')return;s.pulih=s.pulih||[];const i=+el.dataset.i,k=s.pulih.indexOf(i);if(k>=0)s.pulih.splice(k,1);else s.pulih.push(i);aiSave(s)};
A.aiNote=el=>{const s=aiSel(el.dataset.id);if(s.status==='lulus')return;const v=el.value.slice(0,1000);if(v===(s.note||''))return;s.note=v;aiSave(s)};
document.addEventListener('change',e=>{const t=e.target;if(t&&t.classList&&t.classList.contains('ai-note'))A.aiNote(t)});
A.aiOk=el=>{const d=get('aied',el.dataset.id);if(!d)return;const s=aiSel(d.id);const dup=aiDupHook(d,s);
  if(dup){toast(`${dup[0]} dan ${dup[1]} guna hook sama. Tukar satu dulu.`);return}
  const left=(d.imgs||[]).length-aiImgDone(d,s);
  const go=()=>{const cur=aiSel(d.id);if(aiDupHook(d,cur)){toast('Hooks overlap. Check again.');return}cur.status='lulus';cur.at=Date.now();aiSave(cur);
    /* F (15 Dis, Mira): terus buka storyboard seterusnya yang menunggu */
    const nx=typeof abNextSb==='function'&&abNextSb(d.id),u=aiUi();if(nx){u.open=nx.d.id;u.v='V1';u.lapuk=false;u.ed=null;toast('Approved. Next storyboard: '+(nx.d.name||nx.d.id));setTimeout(()=>{render(true);window.scrollTo(0,0)},60)}
    else{u.open='';toast('Approved. No more storyboards waiting.');setTimeout(()=>{render(true);window.scrollTo(0,0)},60)}};   /* Codex 4 Dis: baca pilihan terkini, bukan salinan masa dialog dibuka */
  if(left)confirmBox(`${left} gambar belum ditanda ✓ / ✕. Luluskan juga? Gambar yang tak ditanda dikira ✓.`,go,'Yes, approve');else go()};
/* 19 Dis 2026 (Mira): Drop terus dari storyboard = sama dengan ✕ senarai gambar (aibanksel.drop=1; Mac mini aiauto langkau, boleh Restore dalam Image bank › Dibuang) */
A.aiDropP=el=>{const id=el.dataset.id,d=get('aied',id);if(!d)return;const nm=(get('aibank',id)||{}).name||d.name||id;
  confirmBox(`Drop ${nm}? Claude stops all AI video work for this product. You can restore it later in Image bank › Dibuang.`,()=>{
    const s=(typeof bkSel==='function'?bkSel(id):null)||get('aibanksel',id)||{id};s.id=id;s.drop=1;s.at=Date.now();save('aibanksel',s);
    if(aiAud)aiAud.pause();const u=aiUi();u.open='';u.bk='';render(true);window.scrollTo(0,0);toast('Dropped. '+nm)},'Yes, drop')};
A.aiReopen=el=>{const s=aiSel(el.dataset.id);s.status='';s.at=Date.now();aiSave(s)};

/* Klip Flow (5 Dis 2026, Mira): Claude tulis d.flow [{k,v,img,ayat,desc,prompt}]; Mira ✓/✕ dalam aisel.flow {k:'ok'|'x'}.
   Bebas dari Luluskan (boleh tanda walaupun storyboard belum lulus). Claude jalankan klip ✓ dalam Flow (kredit percuma sahaja). */
const aiFlowLeft=(d,s)=>(d.flow||[]).filter(f=>!((s.flow||{})[f.k])).length;
A.aiFlow=el=>{const s=aiSel(el.dataset.id);s.flow=s.flow||{};const k=el.dataset.k,v=el.dataset.v;s.flow[k]=s.flow[k]===v?'':v;aiSave(s)};
function aiFlowSec(d,s){const F=d.flow||[];if(!F.length)return '';const im=k=>(d.imgs||[]).find(x=>x.k===k);
  return `<section class="ai-sec"><h3 class="ai-h">1b · Klip Flow (${F.length})</h3><p class="meta">✓ = Claude jalankan dalam Flow (8 s setiap klip, kredit percuma). ✕ = tak payah. Suara tetap suara asal kau.</p>
   ${F.map(f=>{const st=(s.flow||{})[f.k]||'',g=im(f.img);
    return `<div class="card glass ai-fl ${st}" style="--c:${AI_C};display:flex;gap:10px;align-items:flex-start;margin:8px 0;padding:10px">
     ${g?`<img src="${blobUrl(g.id)}" alt="" loading="lazy" style="width:64px;height:114px;object-fit:cover;border-radius:8px;flex:none">`:''}
     <span style="flex:1;min-width:0"><b>${esc(f.k)}${f.v?' · '+esc(f.v):''}</b> <small class="meta">gambar ${esc(f.img||'')}</small>
      <span style="display:block;margin:4px 0"><em>"${esc(f.ayat||'')}"</em></span>
      <span style="display:block">${esc(f.desc||'')}</span>
      ${f.prompt?`<details><summary class="meta">Prompt</summary><small>${esc(f.prompt)}</small></details>`:''}</span>
     <span class="ai-yn" style="display:flex;flex-direction:column;gap:6px"><button type="button" class="btn sm${st==='ok'?' solid':''}" style="--bc:${AI_C}" data-act="aiFlow" data-id="${d.id}" data-k="${f.k}" data-v="ok" aria-label="Lulus klip ${esc(f.k)}">✓</button><button type="button" class="btn sm${st==='x'?' solid bad':''}" data-act="aiFlow" data-id="${d.id}" data-k="${f.k}" data-v="x" aria-label="Tolak klip ${esc(f.k)}">${IC.x}</button></span></div>`}).join('')}</section>`}

/* 18 Dis 2026 (Mira): storyboard + senarai shoot + skrip VO VID 5 satu page. Claude tulis aied.shots [[kod, shot, ayat, video]], aied.vo5 [[ayat, kod]], vids[].q (soalan penutup) */
/* 18 Dis petang (Mira): shoot = template 8 shot (T1–T8) sama semua produk + khas K (aied.khas); tiada senarai ikut scene */
function aiShotSec(d,v){if(d.mode==='B'||!(d.vids||[]).length)return '';const K=d.khas||[],n=v&&v.k?'VID '+v.k.slice(1):'';
  return `<section class="ai-sec"><h3 class="ai-h">Shoot · same 8-shot template${K.length?' + '+K.length+' extra':''}</h3><p class="meta">Hands only, one table, no cooking. Claude places the shots (T1–T8) in the edit.</p>
   ${v&&v.q?`<p class="ai-q">Closing question ${esc(n)}: <b>${esc(v.q)}</b></p>`:''}
   ${K.length?`<div class="ai-shl">${K.map(x=>`<div class="ai-sh on"><b>${esc(x[0])}</b><span>${esc(x[1])}<small>${esc(x[2]||'')}</small></span></div>`).join('')}</div>`:''}
   ${(d.vo5||[]).length?`<details class="ai-vo5"><summary>VO script for VID 5 (hands only) · ${d.vo5.length} lines</summary><ol>${d.vo5.map(x=>`<li>${esc(x[0])}</li>`).join('')}</ol></details>`:''}
   <button type="button" class="btn sm" data-act="abShoot" data-id="${esc(d.id)}">Open the shoot template</button></section>`}
V.aied=()=>{const u=aiUi();if(u.tab==='track')u.tab='';if(u.tab==='bank'&&typeof bkView==='function')return bkView();const d=u.open&&get('aied',u.open);if(d&&(d.lines||[]).length&&(d.vids||[]).length)return aiDetail(d);   /* rekod separuh siap (tiada video) belum boleh dibuka */
  if(u.tab!=='sb'&&typeof abBoard==='function')return head('Video AI')+abBoard();   /* 18 Dis: SATU page Video AI (aiboard.js), segmen Board · Storyboards · Image bank dibuang */
  const L=aiList();
  return head('Old videos become AI videos')+(typeof bkSeg==='function'?bkSeg('sb'):'')+`<p class="meta ai-intro">Pilih gambar AI, hook dan ayat untuk setiap produk. Kerja edit tetap dalam app Editor.</p>`+
  (L.length?`<div class="ai-list">${L.map(aiCard).join('')}</div>`:`<div class="empty">No products yet. Claude will add the first one here.</div>`)};

function aiCard(d){const s=aiSel(d.id),n=(d.imgs||[]).length,dn=aiImgDone(d,s),ok=s.status==='lulus';
  return `<button type="button" class="card glass ai-card" style="--c:${AI_C}" data-act="aiOpen" data-id="${d.id}">
   <span class="ai-th">${(d.imgs||[]).slice(0,3).map(im=>`<img src="${blobUrl(im.id)}" alt="" loading="lazy">`).join('')}</span>
   <span class="ai-ct"><b>${esc(d.name)}</b><small>${d.vids.length} video · gambar ${dn}/${n}</small>
   <span class="pill" style="--pc:${ok?'var(--ok)':'var(--warn)'}">${ok?'Approve':'Waiting for you'}</span></span></button>`}

function aiDetail(d){const u=aiUi(),s=aiSel(d.id),ok=s.status==='lulus',L=d.lines;setTimeout(()=>aiPre(d),300);
  const v=d.vids.find(x=>x.k===u.v)||d.vids[0];const hk=aiHookOf(d,s,v),cut=(s.cut||{})[v.k]||[];
  const dur=ix=>ix.reduce((a,i)=>a+(L[i].e-L[i].s),0);
  const body=v.body.filter(i=>i!==hk),keep=[hk].concat(body.filter(i=>!cut.includes(i)),v.end.filter(i=>!cut.includes(i)));
  const dup=aiDupHook(d,s);
  const row=(i,isEnd)=>{const l=L[i],x=cut.includes(i),vis=(v.vis||{})[i];
    return `<div class="ai-ln${x?' cut':''}">${aiPlayBtn(d,l)}<span class="ai-tx"><time>${aiFmt(l.s)}</time>${aiTxtHtml(d,s,l,i,ok||x)}${vis?`<small>${esc(vis)}</small>`:''}</span>
     <button type="button" class="ai-x" data-act="aiCut" data-id="${d.id}" data-v="${v.k}" data-i="${i}" ${ok?'disabled':''} aria-label="${x?'Pulihkan ayat':'Buang ayat'}">${x?'↺':IC.x}</button></div>`};
  const off=L.map((l,i)=>[l,i]).filter(([l])=>l.off);
  return `<div class="head"><div><p class="eyebrow"><button type="button" class="ai-bk" data-act="aiBack">‹ Video AI</button></p><h1>${esc(d.name)}</h1></div>
   <div class="btns"><span class="pill" style="--pc:${ok?'var(--ok)':'var(--warn)'}">${ok?'Approve':'Waiting for you'}</span><button type="button" class="btn sm bad ai-drop" data-act="aiDropP" data-id="${esc(d.id)}" aria-label="Drop this product, no AI video">${IC.x} Drop</button></div></div>
  <p class="meta">Suara dari rakaman raw: ${esc(d.src||'')}</p>

  <section class="ai-sec"><h3 class="ai-h">1 · AI images</h3><p class="meta">✓ goes to the Flow queue. ✕ Claude regenerates with another background.</p>
   <div class="ai-imgs">${(d.imgs||[]).map(im=>{const st=(s.img||{})[im.k]||'';
     return `<figure class="ai-im ${st}"><img src="${blobUrl(im.id)}" alt="Gambar AI ${esc(im.k)}" loading="lazy"><figcaption><b>${esc(im.k)}</b> ${esc(im.cap||'')}${im.note?`<small>${esc(im.note)}</small>`:''}</figcaption>
      <span class="ai-yn"><button type="button" class="btn sm${st==='x'?' solid bad':''}" data-act="aiImg" data-id="${d.id}" data-k="${im.k}" data-v="x" ${ok?'disabled':''} aria-label="Tolak ${esc(im.k)}">${IC.x}</button><button type="button" class="btn sm${st==='ok'?' solid':''}" style="--bc:${AI_C}" data-act="aiImg" data-id="${d.id}" data-k="${im.k}" data-v="ok" ${ok?'disabled':''} aria-label="Lulus ${esc(im.k)}">✓</button></span></figure>`}).join('')}</div></section>

  ${aiFlowSec(d,s)}

  ${aiShotSec(d,v)}

  <section class="ai-sec"><h3 class="ai-h">2 · Video</h3>
   <div class="ai-vs" role="tablist">${d.vids.map(x=>`<button type="button" role="tab" aria-selected="${x.k===v.k}" class="ai-vt${x.k===v.k?' on':''}" data-act="aiV" data-v="${x.k}">${esc(x.k)}</button>`).join('')}</div>
   <div class="card glass ai-v" style="--c:${AI_C}">
    <div class="rowh"><b class="ai-vn">${esc(v.k)} · ${esc(v.name)}</b><span class="meta">~${Math.round(dur(keep))} s</span></div>
    <p class="ai-sub">Pick a hook</p>
    ${v.hooks.map(i=>{const l=L[i],on=i===hk;return `<div class="ai-hk${on?' on':''}">${aiPlayBtn(d,l,'Play hook')}<button type="button" class="ai-hb" data-act="aiHook" data-id="${d.id}" data-v="${v.k}" data-i="${i}" ${ok?'disabled':''} aria-pressed="${on}"><span class="ai-rd"></span>${esc(aiTxt(s,l,i))}${(s.fix||{})[i]?'<em class="ai-dt">edited</em>':''}</button>${on&&!ok?`<button type="button" class="ai-x" data-act="aiEd" data-i="${i}" aria-label="Edit hook spelling">✎</button>`:''}</div>${on&&u.ed===i&&!ok?`<div class="ai-hked">${aiTxtHtml(d,s,l,i,ok)}</div>`:''}`}).join('')}
    ${dup&&dup.includes(v.k)?`<p class="ai-warn">${esc(dup[0])} dan ${esc(dup[1])} guna hook yang sama.</p>`:''}
    <p class="ai-sub">Body · tap a line to fix spelling, ✕ to remove</p>
    ${body.map(i=>row(i)).join('')}
    <p class="ai-sub">Ending</p>
    ${v.end.map(i=>row(i,1)).join('')}
   </div></section>

  <section class="ai-sec"><button type="button" class="ai-h ai-tg" data-act="aiLapuk" aria-expanded="${u.lapuk}">3 · Ayat lapuk dibuang (${off.length}) <span>${u.lapuk?'Tutup':'Lihat'}</span></button>
   ${u.lapuk?`<p class="meta">Claude buang ayat "terbaru", promosi dan CTA lama. Tekan Pulih kalau kau nak ayat tu masuk semula; Claude letak dalam video yang sesuai masa buat draf.</p>
   ${off.map(([l,i])=>{const p=(s.pulih||[]).includes(i);return `<div class="ai-ln off${p?' back':''}">${aiPlayBtn(d,l)}<span class="ai-tx"><time>${aiFmt(l.s)}</time>${aiTxtHtml(d,s,l,i,ok)}<small>${esc(l.off)}</small></span>
    <button type="button" class="btn sm${p?' solid':''}" style="--bc:${AI_C}" data-act="aiPulih" data-id="${d.id}" data-i="${i}" ${ok?'disabled':''}>${p?'Dipulih':'Restore'}</button></div>`}).join('')}`:''}</section>

  <section class="ai-sec"><h3 class="ai-h">Note for Claude</h3>
   <textarea id="ai-note-${d.id}" class="inp ai-note" rows="3" data-id="${d.id}" placeholder="E.g. V2 is too long, A3 change background to a kampung kitchen" ${ok?'disabled':''}>${esc(s.note||'')}</textarea></section>

  <div class="ai-foot">${ok?`<p class="meta">Diluluskan ${s.at?new Date(s.at).toLocaleString('ms-MY',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}):''}. Claude sambung buat draf dalam app Editor.</p><button type="button" class="btn" data-act="aiReopen" data-id="${d.id}">Reopen</button>`
   :`<button type="button" class="btn solid" style="--bc:${AI_C}" data-act="aiOk" data-id="${d.id}"${dup?' disabled':''}>Approve</button>`}</div>`}
