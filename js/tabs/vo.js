/* ---------- VO (rakam VO terus dari phone) ----------
   Senarai video perlu VO = folder 02 SOFT SELL VO + 03 VLOG & RUMAH (sync/toedit) + doc vo/<id> status perlu (Claude tambah masa storyboard; HS4 tangan sahaja ditambah Mac mini sebaik skrip siap, 7 Dis 2026).
   Point penting (bukan skrip), Jangan sebut, sasaran saat. Rakam: butang "Ulang ayat tadi" tanda ayat sebelumnya untuk dibuang.
   Mac mini (job vo_take) transkrip + tanda ayat berulang (semua disimpan, 3 Dis 2026). Mira tick ayat, pilih gap,
   HANTAR (job vo_save): potong, buang senyap hujung, bersihkan bunyi, VO.wav ke folder projek (29 Nov: tiada pindah folder; shot list B-roll auto). */
const VO_ST={perlu:['Perlu VO','var(--warn)'],proses:['Mac mini sedang dengar…','var(--c)'],semak:['Semak ayat','#5A8FB5'],simpan:['Sedang simpan…','var(--c)'],siap:['Siap','#4E9B63'],error:['Ralat','var(--bad)']};
const voId=sub=>'vo-'+String(sub).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60);
const voRec={mr:null,chunks:[],t0:0,marks:[],timer:null,blob:null,url:''};
/* Auto (29 Nov): folder 02 SOFT SELL VO + 03 VLOG & RUMAH, VO dulu baru edit. Mira boleh Buang dari senarai (status buang) atau Tambah video lain. */
const voAuto=name=>/^0[23]\./.test(name)||/vlog|soft sell vo/i.test(name);
function voAll(){
  const out=[],seen=new Set();
  ((S.sync.toedit||{}).stages||[]).filter(s=>voAuto(s.name)).forEach(st=>st.items.forEach(it=>{const id=voId(it.name);if(seen.has(id))return;const d=get('vo',id);seen.add(id);
    out.push(Object.assign({id,folder:st.name,sub:it.name,status:'perlu',points:[]},d||{},{_new:!d}))}));
  S.vo.forEach(d=>{if(!seen.has(d.id))out.push(d)});return out}
function voList(){const wk=Date.now()-3*864e5;
  return voAll().filter(d=>d.status!=='buang'&&(d.status!=='siap'||(d.done||0)>wk)).sort((a,b)=>(a.status==='siap')-(b.status==='siap')||(b.updated||0)-(a.updated||0))}
const voHidden=()=>voAll().filter(d=>d.status==='buang');
const voPending=()=>voList().filter(d=>d.status!=='siap');
function voEnsure(d){if(!d._new)return get('vo',d.id);const o=Object.assign({},d);delete o._new;return save('vo',o,true)}
/* 5 Dis 2026 (Mira: "VO dalam folder tapi kad tak tahu"): fail audio yang Mira letak terus dalam folder projek (worker: sync/toedit item.aud) */
const voFolderAud=d=>((typeof folderInfo==='function'&&folderInfo((d.folder||'')+'/'+(d.sub||'')))||{}).aud||[];
/* 13 Dis 2026: rakaman BARU ditulis dalam d.vnew[fail] dan Mac mini yang beri nombor VO, jadi dua peranti merakam serentak tak bertindih. voV = VO siap + yang masih dihantar */
const voV=d=>{const V=(d&&d.vos)||[],A=new Set(V.map(v=>v.asset));return V.concat(Object.entries((d&&d.vnew)||{}).filter(([a,x])=>x&&!A.has(a)).map(([a,x])=>({n:x.n,asset:a,at:x.at,status:x.err?'error':'proses',err:x.err||'',vn:1})))};
const voNext=d=>voV(d).reduce((m,v)=>Math.max(m,v.n),0)+1;
const voPill=d=>{const [l,c]=(d.status||'perlu')==='perlu'&&!(d.vos||[]).length&&voFolderAud(d).length?['VO dalam folder','#3F7FB8']:VO_ST[d.status]||VO_ST.perlu;return `<span class="pill" style="--pc:${c}">${l}</span>`};
const voKeptDur=d=>((d.take||{}).segs||[]).filter(x=>x.keep).reduce((a,x)=>a+(x.e-x.s),0);
/* 17 Dis 2026 (Mira: "list compact, klip keluar, takut tersalah upload VO"): satu baris + jalur gambar klip projek (sprite footset, 0 token), sticker Record VO / Upload VO sama macam Projects.
   Shot list B-roll pindah ke dalam kad (voDetail). Jalur sama keluar dalam pop up Upload VO (A.sgVoUp). */
const voClips=d=>fsOf((d.folder||'')+'/'+(d.sub||''));
const voName=d=>d.kind==='faceless'&&d.title?d.title:d.sub||d.title||d.id;
function voStrip(d,at,mx){const f=voClips(d),sp=(f&&f.sprite)||{},c=sp.cols||8,r=sp.rows||1,F=(f&&f.files)||[];if(!F.length||!sp.id)return '';
  const P=mx&&F.length>mx?Array.from({length:mx},(_,k)=>Math.round(k*(F.length-1)/(mx-1))):F.map((_,i)=>i);   /* mx = awal, tengah, hujung sahaja */
  return `<div class="vocl"${at||''}>${P.map((i,k)=>{const x=F[i];return `<span style="background-image:url(${ptImg(sp.id,c*120)});background-size:${c*100}% ${r*100}%;background-position:${c>1?(i%c)/(c-1)*100:0}% ${r>1?Math.floor(i/c)/(r-1)*100:0}%">${mx?(k===mx-1&&F.length>mx?`<i>+${F.length-mx}</i>`:''):x.img?'':`<i>${fsDur(x.dur)}</i>`}</span>`}).join('')}</div>`}
function voRow(d){const id=esc(d.id),f=voClips(d),n=((f&&f.files)||[]).length,done=d.status==='siap',x=vsDoc(d.id),busy=!!VS.up[d.id]||vsAirWait(x)||vsBusy(x)||vsHold(x),st=done?'':sgVoSt(d),sh=(d.shots||[]).filter(s=>!(s.have||[]).length).length;
  const cat=/^01/.test(d.folder||'')?'hard':/^02/.test(d.folder||'')?'soft':'creative',pl=(k,w)=>k+' '+w+(k>1?'s':'');
  const s=[done?'<em class="ok">✓ VO done</em>':d.status==='error'||d.status==='proses'||d.status==='semak'||d.status==='simpan'?voPill(d):voFolderAud(d).length&&!(d.vos||[]).length?'<em>VO in folder</em>':'',
    done?'':n?pl(n,'clip'):'No clips yet',(d.vos||[]).length?d.vos.length+' VO · '+voTot(d)+' s':d.target?'±'+d.target+' s':'',sh?pl(sh,'shot')+' to film':''].filter(Boolean).join(' · ');
  return `<div class="sgr vor" style="--kc:${SG_CAT[cat][1]}"><div class="sgs">${voStrip(d,` data-act="voOpen" data-id="${id}"`,3)}<button type="button" class="sgtx" data-act="voOpen" data-id="${id}"><b>${esc(voName(d))}</b><small>${s}</small></button>${done?'':sgIc('vo','Record VO','voOpen',d.id)+(busy?'':`<button class="go gic gup" data-act="sgVoUp" data-id="${esc((d.folder||'')+'/'+(d.sub||''))}" data-x="${cat}" aria-label="Upload VO" title="Upload VO"><img src="img/nav/t-upload-vo.webp" alt="" width="64" height="64"></button>`)}</div>${st?`<div class="sgair">${st}</div>`:''}</div>`}
V.vo=()=>{const d=ui.voOpen&&voList().find(x=>x.id===ui.voOpen);if(d)return voDetail(d);const list=voList(),n=voPending().length;
  const hid=voHidden();
  return head(n?n+' video perlu VO':'Rakam atau upload VO dari phone',`<button class="btn sm" data-act="vsKamus" aria-label="Kamus ejaan">📖 Kamus</button><button class="btn sm" data-act="voAdd">${IC.plus}Tambah</button>`)+(list.length?`<div class="sgl vol">${list.map(voRow).join('')}</div>`:`<div class="empty">Tiada video perlu VO. Projek 02. SOFT SELL VO, 03. VLOG & RUMAH dan Hard Sell tangan sahaja masuk sini sendiri.</div>`)+`    ${hid.length?`<details style="margin-top:14px"><summary class="meta">Dibuang dari senarai (${hid.length})</summary><div class="list" style="margin-top:8px">${hid.map(d=>`<div class="rowh" style="align-items:center;padding:6px 4px"><span>${esc(d.sub||d.id)} <small class="meta">${esc((d.folder||'').replace(/^\d+\.\s*/,''))}</small></span><button class="btn sm" data-act="voUnhide" data-id="${esc(d.id)}">Pulihkan</button></div>`).join('')}</div></details>`:''}`};
/* 11 Dis 2026 (Mira, lakaran 4 L): kad VO projek yang masih dalam tab Video tak boleh hilang senyap. Tanya dulu; "No VO for this project" = tanda novo (langkah VO projek tu hilang sekali). */
A.voHide=el=>{const d=voAll().find(x=>x.id===el.dataset.id);if(!d)return;
  const live=!el.dataset.go&&typeof teRowsAll==='function'&&teRowsAll().some(r=>voId(r.name)===d.id);
  if(live){modal(`<h2>Discard VO card?</h2><p class="meta" style="margin:0 0 4px"><b>${esc(d.sub||d.title||'This project')}</b> is still in the Video tab and may need this VO.</p><div class="btns" style="justify-content:flex-end;margin-top:14px"><button class="btn" data-act="closeModal">Keep VO</button><button class="btn solid tab" data-act="voHide" data-id="${esc(d.id)}" data-go="1">No VO for this project</button></div>`);return}
  const o=voEnsure(d);save('vo',Object.assign({},o,{status:'buang',prev:o.status==='buang'?'perlu':o.status},el.dataset.go?{novo:1}:{}));if(el.dataset.go&&typeof closeModal==='function')closeModal();toast('Removed from the VO list')};
A.voUnhide=el=>{const d=get('vo',el.dataset.id);if(d)save('vo',Object.assign({},d,{status:d.prev&&d.prev!=='buang'?d.prev:'perlu',novo:0}))};
A.voAdd=()=>{const have=new Set(voList().map(d=>d.id));
  const opts=((S.sync.toedit||{}).stages||[]).map(st=>({st:st.name,items:st.items.filter(it=>!have.has(voId(it.name)))})).filter(g=>g.items.length);
  modal(`<h2>Tambah video perlu VO</h2>${opts.length?`<div class="list" style="max-height:60vh;overflow:auto">${opts.map(g=>`<p class="eyebrow" style="margin:10px 0 4px">${esc(g.st)}</p>${g.items.map(it=>`<button class="btn" style="justify-content:flex-start;width:100%;margin-bottom:6px" data-act="voAddPick" data-id="${esc(g.st)}" data-x="${esc(it.name)}">${esc(it.name)}</button>`).join('')}`).join('')}</div>`:'<p class="meta">Semua folder edit dah ada dalam senarai.</p>'}
  <div class="btns" style="justify-content:flex-end;margin-top:10px"><button class="btn" data-act="closeModal">Tutup</button></div>`,TAB.vo.c)};
A.voAddPick=el=>{const id=voId(el.dataset.x),cur=get('vo',id);save('vo',Object.assign({id,folder:el.dataset.id,sub:el.dataset.x,points:[]},cur||{},{status:'perlu'}));closeModal();toast('Ditambah ke senarai VO')};
function voReview(d){const segs=d.take.segs||[],gap=d.gap||'tiada';let lastG=-1;
  const rows=segs.map((x,i)=>{const grp=x.n>1&&x.g!==lastG;lastG=x.g;const end=x.n>1&&(i+1>=segs.length||segs[i+1].g!==x.g);
    return `${grp?`<div style="border:1px solid var(--line);border-radius:12px;padding:6px 8px;margin:8px 0"><p class="eyebrow" style="margin:2px 4px">Ulang ×${x.n}</p>`:''}
    <div class="rowh" style="align-items:center;gap:8px;padding:6px 4px"><button class="chip${x.keep?' on':''}" data-act="voTog" data-id="${esc(d.id)}" data-x="${i}" aria-pressed="${x.keep}" style="min-width:44px">${x.keep?'✓':'✗'}</button>
    <span style="flex:1;min-width:0;overflow-wrap:anywhere;${x.keep?'':'text-decoration:line-through;opacity:.5'}">${esc(x.t)}${x.why?` <small class="meta">(${x.why==='tanda'?'kau tanda':x.why==='emm'?'emm?':'mungkin ulang'})</small>`:''}</span>
    <button class="btn sm" data-act="voPlay" data-id="${esc(d.id)}" data-x="${i}" aria-label="Dengar">▶</button></div>${end?'</div>':''}`}).join('');
  return `<div class="card glass"><div class="rowh"><h3 style="margin:0">Semak ayat</h3><span class="meta">${d.take.dur||0} s → ±${voKeptDur(d).toFixed(1)} s</span></div>
    <p class="meta">Tekan ✓ / ✗ untuk simpan atau buang. Hujung depan dan belakang dipotong sendiri.</p>${rows}
    <p class="eyebrow" style="margin-top:12px">Gap antara ayat</p><div class="seg">${[['tiada','Tiada'],['sikit','Sikit'],['asli','Asli']].map(([k,l])=>`<button type="button" class="${gap===k?'on':''}" data-act="voGap" data-id="${esc(d.id)}" data-x="${k}">${l}</button>`).join('')}</div>
    <div class="btns" style="margin-top:14px"><button class="btn" data-act="voPlayAll" data-id="${esc(d.id)}">▶ Dengar semua</button><button class="btn solid tab" data-act="voSave" data-id="${esc(d.id)}">${IC.check}HANTAR</button></div></div>`}
/* home: kad VO perlu dirakam (ganti peringatan harian) */
function voAlert(){const l=voPending();if(!l.length)return '';
  return hpCard('vo',l.length,'VO','to record',l.slice(0,4).map(d=>hpRow('🎙',d.kind==='faceless'&&d.title?d.title:d.sub||d.id,d.target?d.target+' seconds':'',hmEn(voPill(d)),{'data-act':'voOpenHome','data-id':d.id})).join('')+(l.length>4?`<p class="meta" style="margin:6px 0 0">+${l.length-4} more</p>`:''),'Open VO','bad')}
A.voOpenHome=el=>{ui.voOpen=el.dataset.id;go('vo')};
A.voOpen=el=>{ui.voOpen=el.dataset.id;render(true);window.scrollTo(0,0)};
A.voBack=()=>{if(voRec.mr||VR.on){toast('Tekan FINAL atau Batal dulu');return}ui.voOpen=null;render(true)};
A.voEditPts=el=>{const d=voList().find(x=>x.id===el.dataset.id);if(!d)return;
  modal(`<h2>Point penting</h2><p class="meta">Satu point satu baris. Ayat kau cakap sendiri.</p><textarea class="inp" id="voP" rows="7">${esc((d.points||[]).join('\n'))}</textarea>
  <label class="f"><span>Jangan sebut (asing dengan koma)</span><input class="inp" id="voB" value="${esc((d.banned||[]).join(', '))}"></label>
  <label class="f"><span>Sasaran (saat)</span><input class="inp" id="voT" type="number" inputmode="numeric" value="${esc(d.target||'')}"></label>
  <div class="btns" style="justify-content:flex-end"><button class="btn" data-act="closeModal">Batal</button><button class="btn solid tab" data-act="voPtsSave" data-id="${esc(d.id)}">Simpan</button></div>`,TAB.vo.c)};
A.voPtsSave=el=>{const d=voList().find(x=>x.id===el.dataset.id);const o=voEnsure(d);
  save('vo',Object.assign({},o,{points:$('#voP').value.split('\n').map(s=>s.trim()).filter(Boolean),banned:$('#voB').value.split(',').map(s=>s.trim()).filter(Boolean),target:+$('#voT').value||null}));closeModal()};
A.voTog=el=>{const d=get('vo',el.dataset.id);const segs=d.take.segs.slice(),i=+el.dataset.x;segs[i]=Object.assign({},segs[i],{keep:!segs[i].keep});save('vo',Object.assign({},d,{take:Object.assign({},d.take,{segs})}))};
A.voGap=el=>{const d=get('vo',el.dataset.id);save('vo',Object.assign({},d,{gap:el.dataset.x}))};
let voAud=null,voQ=[];
function voPlaySegs(d,list){if(!voAud){voAud=new Audio();voAud.addEventListener('timeupdate',()=>{const c=voQ[0];if(c&&voAud.currentTime>=c.e){voQ.shift();if(voQ.length){voAud.currentTime=voQ[0].s}else voAud.pause()}})}
  const src=(ui.voLocal||{})[d.id]||blobUrl(d.take.asset);if(!src){toast('Rakaman tiada');return}if(voAud.dataset.src!==src){voAud.src=src;voAud.dataset.src=src}
  voQ=list.map(x=>({s:Math.max(0,x.s-0.05),e:x.e+0.1}));if(!voQ.length)return;voAud.currentTime=voQ[0].s;voAud.play().catch(()=>toast('Tak dapat main audio'))}
A.voPlay=el=>{const d=get('vo',el.dataset.id);voPlaySegs(d,[d.take.segs[+el.dataset.x]])};
A.voPlayAll=el=>{const d=get('vo',el.dataset.id);voPlaySegs(d,d.take.segs.filter(x=>x.keep))};
A.voSave=async el=>{const d=get('vo',el.dataset.id);const keep=d.take.segs.map((x,i)=>x.keep?i:-1).filter(i=>i>=0);if(!keep.length){toast('Pilih sekurang-kurangnya satu ayat');return}
  save('vo',Object.assign({},d,{status:'simpan',err:''}));
  try{const r=await studioJob('vo_save',{id:d.id,keep,gap:d.gap||'tiada'},10*60000);toast('VO siap disimpan')}catch(e){toast('Simpan gagal: '+String((e&&e.message)||'').slice(0,80))}};

/* ---------- VO v3 (2026-11-23, Mira) ----------
   Satu kad = banyak VO; setiap VO jadi satu video utama yang Claude edit; ayat pertama VO = tajuk.
   Perakam: RECORD masuk mod rakam, STOP berhenti tapi kekal dalam mod, PLAY + slider untuk dengar semula,
   CUT belah di slider, DELETE buang bahagian di slider, FINAL baru keluar mod, simpan WAV (job vo_final). */
const VR={on:false,id:'',n:0,stream:null,mr:null,ctx:null,pcm:new Float32Array(0),sr:48000,cuts:[],pos:0,rec:false,t0:0,src:null,play:false,raf:0,busy:false,tick:0};
const vrDur=()=>VR.pcm.length/VR.sr;
const vrFmt=t=>{t=Math.max(0,t||0);return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')+'.'+Math.floor(t*10%10)};
function vrSegs(){const d=vrDur(),b=[0,...VR.cuts.filter(c=>c>0.05&&c<d-0.05).sort((a,b)=>a-b),d];return b.slice(1).map((e,i)=>({s:b[i],e}))}
function voDetail(d){
  if(VR.on&&VR.id===d.id)return vrView(d);
  const back=`<button class="btn sm" data-act="voBack">${IC.back}Senarai</button>`;
  const pts=(d.points||[]).filter(Boolean),ban=(d.banned||[]).filter(Boolean),vos=voV(d).slice().sort((a,b)=>a.n-b.n);
  const top=`<div class="card glass"><div class="rowh" style="align-items:center"><div><h2 style="margin:0">${esc(d.kind==='faceless'&&d.title?d.title:d.sub||d.id)}</h2><div class="meta">${esc(d.folder||'')}${d.target?' · sasaran ±'+d.target+' s':''}</div></div>${voPill(d)}</div>
    ${pts.length?`<ol style="margin:12px 0 0;padding-left:22px;font-size:17px;line-height:1.5">${pts.map(p=>`<li>${esc(p)}</li>`).join('')}</ol>`:`<p class="meta" style="margin:10px 0 0">Point belum ada. Tekan Edit point kalau perlu.</p>`}
    ${ban.length?`<p style="margin:10px 0 0;color:var(--bad)">Jangan sebut: ${ban.map(esc).join(', ')}</p>`:''}
    <div class="btns vobt" style="margin-top:10px"><button class="btn sm" data-act="voEditPts" data-id="${esc(d.id)}">${IC.edit}Edit point</button>${d.status==='siap'?'':`<button class="btn sm" data-act="voHide" data-id="${esc(d.id)}">${IC.x}Remove from list</button>`}</div></div>`;
  const list=`<p class="eyebrow" style="margin-top:16px">VO dalam kad ni · ${vos.length}${vos.length?' · '+voTot(d)+' s'+(d.target?' / sasaran '+d.target+' s setiap video':''):''} <span class="meta" style="text-transform:none;letter-spacing:0">(setiap VO = satu video, ayat pertama = tajuk)</span></p>
    <div class="clist">${vos.map(v=>`<div class="crow glass"><div class="crt"><b>VO ${v.n}${v.title?': '+esc(v.title):''}</b><small>${v.status==='proses'?'<i class="spin"></i> Mac mini sedang bersihkan & simpan…':v.status==='error'?'Ralat: '+esc(v.err||''):esc((v.dur?v.dur+' s · ':'')+String(v.file||'').split('/').pop())}</small></div>
      <div class="crb">${v.asset&&v.status!=='proses'?`<button class="btn sm" data-act="voPlayV" data-x="${esc(v.asset)}" aria-label="Dengar">▶</button>`:''}${v.status==='siap'&&(+v.dur||0)>VS_MAX&&!vsBusy(vsDoc(d.id))?`<button class="btn sm" data-act="vsFromV" data-id="${esc(d.id)}" data-x="${v.n}" aria-label="Pecah VO ni">✂ Pecah</button>`:''}<button class="btn sm" data-act="vrOpen" data-id="${esc(d.id)}" data-x="${v.n}"${v.vn?' disabled':''} aria-label="Rakam semula">${IC.mic}</button><button class="btn icon sm bad" data-act="voDelV" data-id="${esc(d.id)}" data-x="${v.n}"${v.vn?` data-a="${esc(v.asset)}"`:''} aria-label="Buang">${IC.trash}</button></div></div>`).join('')||'<div class="empty">Belum ada VO.</div>'}</div>
    <div class="vsgo"><button class="btn solid rose" data-act="vrOpen" data-id="${esc(d.id)}" data-x="${voNext(d)}">${IC.mic}Rakam VO ${voNext(d)}</button><button class="btn solid tab" data-act="vsUpOpen" data-id="${esc(d.id)}" ${VS.up[d.id]||vsAirWait(vsDoc(d.id))?'disabled':''}>${IC.up}Upload Voice Memo</button><button class="btn solid tab" data-act="vsAirOpen" data-id="${esc(d.id)}" ${VS.up[d.id]||vsAirWait(vsDoc(d.id))?'disabled':''}>${IC.next}AirDrop ke Mac mini</button></div>
    <p class="meta" style="text-align:center;margin:-8px 0 14px">Di rumah: AirDrop ke Mac mini (paling laju). Di luar: Voice Memos › ⋯ › Share › Save to Files, kemudian Upload</p>`;
  const legacy=d.status==='semak'&&d.take?voReview(d):'';
  const cl=voClips(d),clips=cl&&(cl.files||[]).length?`<div class="card glass"><p class="eyebrow" style="margin:0 0 8px">Clips in this project · ${cl.files.length} · ${fsDur(cl.dur)}</p>${voStrip(d)}</div>`:'';
  return head(d.folder||'VO',back)+top+clips+voShots(d)+voFolderBox(d)+vsBlock(d)+list+legacy}
function voFolderBox(d){const A0=voFolderAud(d),x=vsDoc(d.id);if(!A0.length||(d.vos||[]).length||VS.up[d.id]||vsBusy(x)||vsAirWait(x)||(x&&x.status==='semak'))return '';
  return `<div class="card glass vsbox"><h3 style="margin:0 0 4px">VO dalam folder</h3><p class="meta" style="margin:0 0 8px">Mac mini jumpa ${A0.length>1?A0.length+' fail audio':'fail audio'} dalam folder ${esc(d.sub||'')}. Tekan Bersihkan: Mac mini buang emm dan ayat berulang, pecah kalau lebih 2 minit. Fail asal kekal dalam folder.</p>
    <div class="clist">${A0.map(f=>`<div class="crow glass"><div class="crt" style="min-width:0"><b style="overflow-wrap:anywhere">${esc(f)}</b></div><div class="crb"><button class="btn sm solid tab" data-act="vsFolderGo" data-id="${esc(d.id)}" data-x="${esc(f)}">Bersihkan & pecah</button></div></div>`).join('')}</div></div>`}
/* 11 Dis 2026 (Shoot gabung Fasa 3, lakaran 4 skrin 6): butang besar ikut keadaan: Record -> Pause (masa rakam) -> Continue (slider di hujung,
   sambung di hujung) / Record over (slider di tengah: rakaman dari slider sampai garis potong seterusnya, atau hujung, DIGANTI rakaman baru).
   Tekan / seret gelombang = lompat. Start again = kosongkan. Record all (Shoot › VO) = semua VO belum siap berturut-turut, FINAL jadi Save · next. */
const vrSegEnd=p=>{const d=vrDur();return Math.min(d,...VR.cuts.filter(c=>c>p+0.01),d)};
const vrAtEnd=()=>VR.pos>=vrDur()-0.05;
function vrRecLab(){return VR.rec?['❚❚','Pause']:!vrDur()?['●','Record']:vrAtEnd()?['●','Continue']:['●','Record over']}
function vrRecSync(){const b=$('#vrRecB');if(b){const [i,l]=vrRecLab(),x=`<b>${i}</b>${l}`;if(b.innerHTML!==x)b.innerHTML=x;b.classList.toggle('ov',!VR.rec&&!!vrDur()&&!vrAtEnd())}
  const h=$('#vrHelp'),t=vrHelp();if(h&&h.innerHTML!==t)h.innerHTML=t}
function vrHelp(){const d=vrDur();if(VR.rec)return (VR.ov?'Merakam ganti bahagian tu. Tekan Pause bila siap.':'Merakam. Tekan Pause bila nak berhenti sekejap.')+' Tunggu sesaat lepas tekan, baru cakap.';
  if(!d)return 'Tekan RECORD dan mula cakap. Ayat pertama jadi tajuk video.';
  if(!vrAtEnd()){const e=vrSegEnd(VR.pos);return `<b>Record over</b> ganti ${vrFmt(VR.pos)} sampai ${e>=d-0.05?'hujung':vrFmt(e)} dengan rakaman baru.${e>=d-0.05&&VR.cuts.length?' Tekan CUT dulu kalau nak simpan bahagian selepas tu.':''}`}
  return 'Continue = sambung di hujung. Seret slider atau tekan gelombang ke bahagian salah untuk Record over. CUT + DELETE buang bahagian.'}
function vrView(d){const dur=vrDur(),q=VR.q||[],qi=q.indexOf(VR.id),[ri,rl]=vrRecLab();
  return head('Mod rakam',`<span class="pill" style="--pc:var(--bad)">● VO ${VR.n}</span>`)+`<div class="card glass vrbox">
   <p class="meta" style="margin:0 0 6px">${q.length>1&&qi>=0?`<b>Video ${qi+1} of ${q.length}</b> · `:''}${esc(d.sub||d.id)}</p>${vrPrompt(d)}
   <div class="vrclock" id="vrClock">${VR.rec?'● '+vrFmt((Date.now()-VR.t0)/1000):vrFmt(VR.pos)+' / '+vrFmt(dur)}</div>
   <canvas id="vrWave" class="vrwave" width="680" height="110"></canvas>
   <input type="range" id="vrPos" class="vrpos" min="0" max="${Math.max(0.1,dur).toFixed(2)}" step="0.05" value="${Math.min(VR.pos,dur).toFixed(2)}" ${VR.rec||!dur?'disabled':''}>
   <p class="meta" id="vrHelp" style="margin:4px 0 10px">${vrHelp()}</p>
   <div class="vrbtns">
    <button class="vrb rec${VR.rec?' on':''}${!VR.rec&&dur&&!vrAtEnd()?' ov':''}" id="vrRecB" data-act="vrRec" ${VR.busy?'disabled':''}><b>${ri}</b>${rl}</button>
    <button class="vrb" data-act="vrStop" ${VR.rec||VR.play?'':'disabled'}><b>■</b>Stop</button>
    <button class="vrb" data-act="vrPlay" ${VR.rec||!dur?'disabled':''}><b>${VR.play?'❚❚':'▶'}</b>${VR.play?'Pause':'Play'}</button>
    <button class="vrb" data-act="vrCut" ${VR.rec||!dur?'disabled':''}><b>✂</b>Cut</button>
    <button class="vrb bad" data-act="vrDel" ${VR.rec||!dur?'disabled':''}><b>🗑</b>Delete</button>
    <button class="vrb fin" data-act="vrFinal" ${VR.rec||!dur||VR.busy?'disabled':''}><b>✓</b>${qi>=0&&qi<q.length-1?'Save · next':'FINAL'}</button>
   </div>
   <div class="btns" style="justify-content:center;margin-top:10px"><button class="btn sm" data-act="vrRestart" ${VR.rec||!dur||VR.busy?'disabled':''}>Start again</button>${q.length>1&&qi>=0?`<button class="btn sm" data-act="vrSkip" ${VR.rec||VR.busy?'disabled':''}>${qi<q.length-1?'Skip this video':'Skip and finish'}</button>`:''}<button class="btn sm" data-act="vrQuit" ${VR.busy?'disabled':''}>Batal (buang rakaman ni)</button></div></div>`}
function vrSeek(t){VR.pos=Math.max(0,Math.min(vrDur(),t));if(VR.play)vrPlayFrom(VR.pos);const r=$('#vrPos');if(r)r.value=VR.pos;vrDraw();vrClock();vrRecSync()}
AFTER.vo=()=>{if(VR.on){vrDraw();const r=$('#vrPos');if(r)r.oninput=()=>vrSeek(+r.value);
  const cv=$('#vrWave');if(cv){let dn=false;const at=e=>{const b=cv.getBoundingClientRect();return (e.clientX-b.left)/b.width*vrDur()};
    cv.onpointerdown=e=>{if(VR.rec||!vrDur())return;dn=true;try{cv.setPointerCapture(e.pointerId)}catch(_){}vrSeek(at(e))};
    cv.onpointermove=e=>{if(dn)vrSeek(at(e))};cv.onpointerup=cv.onpointercancel=()=>{dn=false}}}};
function vrClock(){const c=$('#vrClock');if(c)c.textContent=VR.rec?'● '+vrFmt((Date.now()-VR.t0)/1000):vrFmt(VR.pos)+' / '+vrFmt(vrDur())}
function vrDraw(){const cv=$('#vrWave');if(!cv)return;const g=cv.getContext('2d'),W=cv.width,H=cv.height,d=vrDur(),n=VR.pcm.length;g.clearRect(0,0,W,H);
  if(n){const step=Math.max(1,Math.floor(n/W));const segs=vrSegs(),cur=segs.find(x=>VR.pos>=x.s&&VR.pos<=x.e);
    if(cur&&segs.length>1){g.fillStyle='rgba(181,84,107,.12)';g.fillRect(cur.s/d*W,0,(cur.e-cur.s)/d*W,H)}
    g.fillStyle='#b5546b';for(let x=0;x<W;x++){let m=0;const o=x*step;for(let k=0;k<step;k+=4){const v=Math.abs(VR.pcm[o+k]||0);if(v>m)m=v}const h=Math.max(1,m*H*.95);g.fillRect(x,(H-h)/2,1,h)}
    g.fillStyle='#1d1b1a';VR.cuts.forEach(c=>g.fillRect(c/d*W-1,0,2,H));g.fillStyle='#2b7a4b';g.fillRect(Math.min(W-2,VR.pos/d*W),0,2,H)}
  else{g.fillStyle='rgba(0,0,0,.08)';g.fillRect(0,H/2-1,W,2)}}
async function vrEnsure(){if(!VR.ctx){const AC=window.AudioContext||window.webkitAudioContext;VR.ctx=new AC();}if(VR.ctx.state==='suspended')await VR.ctx.resume();
  if(!VR.stream)VR.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:true}})}
A.vrOpen=async el=>{if(!navigator.mediaDevices||!window.MediaRecorder){toast('Phone ni tak boleh rakam di sini');return}
  try{await vrEnsure()}catch(e){toast('Benarkan mikrofon untuk Studio');return}
  const d=voList().find(x=>x.id===el.dataset.id);if(d)voEnsure(d);
  wakeOn();Object.assign(VR,{q:null,ov:null,pt:0,on:true,id:el.dataset.id,n:+el.dataset.x||1,re:!!d&&(d.vos||[]).some(v=>v.n===+el.dataset.x),pcm:new Float32Array(0),sr:VR.ctx.sampleRate,cuts:[],pos:0,rec:false,play:false,busy:false});render(true);window.scrollTo(0,0)};
A.vrRec=()=>{if(VR.rec){A.vrStop();return}if(!VR.on||!VR.stream||VR.busy)return;vrStopPlay();const ov=vrDur()&&!vrAtEnd()?{s:+VR.pos.toFixed(3),e:vrSegEnd(VR.pos)}:null;VR.ov=ov;const mime=['audio/mp4','audio/webm;codecs=opus','audio/webm'].find(m=>MediaRecorder.isTypeSupported(m))||'';
  const ch=[];const mr=new MediaRecorder(VR.stream,mime?{mimeType:mime}:{});VR.mr=mr;
  mr.ondataavailable=e=>{if(e.data&&e.data.size)ch.push(e.data)};
  mr.onstop=async()=>{VR.busy=true;render(true);try{const ab=await new Blob(ch,{type:mr.mimeType||'audio/mp4'}).arrayBuffer();const buf=await new Promise((res,rej)=>VR.ctx.decodeAudioData(ab,res,rej));
      const L=buf.getChannelData(0),R=buf.numberOfChannels>1?buf.getChannelData(1):null,add=new Float32Array(L.length);for(let i=0;i<L.length;i++)add[i]=R?(L[i]+R[i])/2:L[i];
      if(ov){const sr=VR.sr,a=Math.round(ov.s*sr),b=Math.min(VR.pcm.length,Math.round(ov.e*sr)),out=new Float32Array(a+add.length+VR.pcm.length-b);   /* Record over: ganti [s, e] */
        out.set(VR.pcm.subarray(0,a));out.set(add,a);out.set(VR.pcm.subarray(b),a+add.length);const ad=add.length/sr,dl=ad-(ov.e-ov.s),rest=b<VR.pcm.length;
        VR.cuts=VR.cuts.filter(c=>c<ov.s-0.01).concat(VR.cuts.filter(c=>c>ov.e+0.01).map(c=>c+dl));if(ov.s>0.05)VR.cuts.push(ov.s);if(rest)VR.cuts.push(ov.s+ad);
        VR.pcm=out;VR.pos=ov.s+ad;if(navigator.vibrate)navigator.vibrate([20,40,20])}
      else{const out=new Float32Array(VR.pcm.length+add.length);out.set(VR.pcm);out.set(add,VR.pcm.length);if(VR.pcm.length)VR.cuts.push(vrDur());VR.pcm=out;VR.sr=buf.sampleRate;VR.pos=vrDur()}}
    catch(e){toast('Rakaman tak dapat dibaca. Cuba rakam lagi')}VR.busy=false;VR.ov=null;render(true)};
  mr.start();VR.rec=true;VR.t0=Date.now();clearInterval(VR.tick);VR.tick=setInterval(vrClock,200);if(navigator.vibrate)navigator.vibrate(30);render(true)};
A.vrStop=()=>{if(VR.rec&&VR.mr){VR.rec=false;clearInterval(VR.tick);VR.mr.stop();return}if(VR.play){vrStopPlay();render(true)}};
function vrStopPlay(){if(VR.src){try{VR.src.onended=null;VR.src.stop()}catch(e){}VR.src=null}VR.play=false;cancelAnimationFrame(VR.raf)}
function vrPlayFrom(t){vrStopPlay();const d=vrDur();if(t>=d-0.05)t=0;const b=VR.ctx.createBuffer(1,VR.pcm.length,VR.sr);b.copyToChannel(VR.pcm,0);
  const s=VR.ctx.createBufferSource();s.buffer=b;s.connect(VR.ctx.destination);const t0=VR.ctx.currentTime-t;s.start(0,t);VR.src=s;VR.play=true;
  s.onended=()=>{if(VR.src===s){VR.play=false;VR.src=null;render(true)}};
  const loop=()=>{if(!VR.play)return;VR.pos=Math.min(d,VR.ctx.currentTime-t0);const r=$('#vrPos');if(r)r.value=VR.pos;vrDraw();vrClock();vrRecSync();VR.raf=requestAnimationFrame(loop)};loop()}
A.vrPlay=async()=>{if(VR.play){vrStopPlay();render(true);return}await vrEnsure();vrPlayFrom(VR.pos);render(true)};
A.vrCut=()=>{const p=+VR.pos.toFixed(2);if(p<0.05||p>vrDur()-0.05){toast('Gerakkan slider ke tempat nak belah');return}if(VR.cuts.some(c=>Math.abs(c-p)<0.1))return;VR.cuts.push(p);if(navigator.vibrate)navigator.vibrate(20);render(true)};
A.vrDel=()=>{const segs=vrSegs(),k=segs.findIndex(x=>VR.pos>=x.s&&VR.pos<=x.e);if(k<0)return;const x=segs[k];
  const go=()=>{vrStopPlay();const a=Math.round(x.s*VR.sr),b=Math.round(x.e*VR.sr),len=b-a;const out=new Float32Array(VR.pcm.length-len);out.set(VR.pcm.subarray(0,a));out.set(VR.pcm.subarray(b),a);
    VR.pcm=out;const dl=x.e-x.s;VR.cuts=VR.cuts.filter(c=>c<x.s-0.01||c>x.e+0.01).map(c=>c>x.e?c-dl:c);VR.pos=Math.min(x.s,vrDur());render(true);toast('Bahagian dibuang')};
  if(segs.length===1)confirmBox('Buang semua rakaman ni?',go,'Ya, buang');else go()};
A.vrRestart=()=>confirmBox('Buang semua rakaman video ni dan mula semula?',()=>{vrStopPlay();Object.assign(VR,{pcm:new Float32Array(0),cuts:[],pos:0,pt:0});render(true)},'Yes, start again');
function vrNext(){const q=VR.q||[],i=q.indexOf(VR.id),nx=q[i+1];if(!nx)return false;const d=get('vo',nx)||voList().find(x=>x.id===nx);if(!d)return false;voEnsure(d);
  vrStopPlay();Object.assign(VR,{id:nx,re:false,n:voNext(d),pcm:new Float32Array(0),cuts:[],pos:0,pt:0,rec:false,play:false,busy:false,ov:null});
  ui.voOpen=nx;render(true);window.scrollTo(0,0);return true}
A.vrSkip=()=>{if(VR.busy)return;const go=()=>{if(!vrNext()){vrClose();render(true);toast('Record all selesai')}};vrDur()?confirmBox('Langkau video ni? Rakaman yang belum disimpan dibuang.',go,'Yes, skip'):go()};
A.vrAll=async()=>{if(!navigator.mediaDevices||!window.MediaRecorder){toast('Phone ni tak boleh rakam di sini');return}const L=voPending();if(!L.length){toast('Tiada VO menunggu');return}
  try{await vrEnsure()}catch(e){toast('Benarkan mikrofon untuk Studio');return}
  const d=L[0];voEnsure(d);wakeOn();ui.voOpen=d.id;
  Object.assign(VR,{q:L.map(x=>x.id),pt:0,on:true,id:d.id,re:false,n:voNext(d),pcm:new Float32Array(0),sr:VR.ctx.sampleRate,cuts:[],pos:0,rec:false,play:false,busy:false,ov:null});render(true);window.scrollTo(0,0)};
A.vrQuit=()=>confirmBox('Keluar dan buang rakaman yang belum FINAL?',()=>{vrClose();render(true)},'Ya, keluar');
function vrClose(){wakeOff();vrStopPlay();clearInterval(VR.tick);if(VR.mr&&VR.rec){try{VR.mr.stop()}catch(e){}}if(VR.stream){VR.stream.getTracks().forEach(t=>t.stop());VR.stream=null}Object.assign(VR,{on:false,rec:false,pcm:new Float32Array(0),cuts:[],q:null,ov:null})}
function vrWav(){const src=VR.pcm,sr0=VR.sr,sr=24000,n=Math.floor(src.length*sr/sr0),buf=new ArrayBuffer(44+n*2),v=new DataView(buf);
  const w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);
  for(let i=0;i<n;i++){const x=src[Math.min(src.length-1,Math.floor(i*sr0/sr))];v.setInt16(44+i*2,Math.max(-1,Math.min(1,x))*0x7fff,true)}return new Blob([buf],{type:'audio/wav'})}
A.vrFinal=async()=>{if(!ASSETS){toast('Upload tak tersedia');return}if(!vrDur())return;vrStopPlay();VR.busy=true;render(true);
  const id=VR.id,n=VR.n,re=!!VR.re,f=new File([vrWav()],id+'-vo'+n+'-'+Date.now()+'.wav',{type:'audio/wav'});toast('Sedang simpan VO '+n);
  let r;try{r=await ASSETS.upload(f)}catch(e){VR.busy=false;render(true);toast('Upload gagal. Rakaman masih ada, tekan FINAL sekali lagi');return}
  if(VR.on&&VR.id===id&&VR.n===n&&!vrNext())vrClose();   /* sesi dah bertukar masa upload = jangan tutup sesi baru */
  const d=get('vo',id)||{id};
  if(re)save('vo',Object.assign({},d,{vos:(d.vos||[]).filter(v=>v.n!==n).concat([{n,asset:r.id,status:'proses',at:Date.now()}]).sort((a,b)=>a.n-b.n)}));
  else save('vo',Object.assign({},d,{vnew:Object.assign({},d.vnew,{[r.id]:{n,at:Date.now()}})}));render(true);
  try{const o=await studioJob('vo_final',{id,asset:r.id,n,re:re?1:0},15*60000);toast('VO '+((o&&o.n)||n)+' disimpan')}
  catch(e){const m=String((e&&e.message)||'').slice(0,80),c=get('vo',id);if(!re&&c&&c.vnew&&c.vnew[r.id]&&!(e&&e.code==='timeout'))save('vo',Object.assign({},c,{vnew:Object.assign({},c.vnew,{[r.id]:{n,at:Date.now(),err:m||'cuba rakam semula'}})}));toast('Mac mini tak dapat simpan: '+m)}};
A.voPlayV=el=>{if(!voAud)voAud=new Audio();voQ=[];voAud.src=blobUrl(el.dataset.x);voAud.play().catch(()=>toast('Tak dapat main audio'))};
A.voDelV=el=>{const id=el.dataset.id,n=+el.dataset.x,as=el.dataset.a;if(as){confirmBox('Buang rakaman VO '+n+' ni?',()=>{const d=get('vo',id),w=Object.assign({},d.vnew);delete w[as];save('vo',Object.assign({},d,{vnew:w}));studioCall('file_delete',{id:as}).catch(()=>{})},'Ya, buang');return}confirmBox('Buang VO '+n+'? Fail masuk Trash Mac.',async()=>{const d=get('vo',id);save('vo',Object.assign({},d,{vos:(d.vos||[]).filter(v=>v.n!==n)}));try{await studioJob('vo_del',{id,n},3*60000)}catch(e){}},'Ya, buang')};

/* Penambahbaikan 23 Nov: teleprompter (point besar, satu-satu), jumlah panjang VO, skrin tak tidur masa rakam / upload */
const voTot=d=>Math.round((d.vos||[]).filter(v=>v.status==='siap').reduce((a,v)=>a+(+v.dur||0),0));
function vrPrompt(d){const P=(d.points||[]).filter(Boolean);if(!P.length)return '';const k=Math.min(VR.pt||0,P.length-1);
  return `<div class="vrtp"><button class="vrtpb" data-act="vrPt" data-x="-1" ${k?'':'disabled'} aria-label="Point sebelum">‹</button><div><small>Point ${k+1}/${P.length}</small><p>${esc(P[k])}</p></div><button class="vrtpb" data-act="vrPt" data-x="1" ${k<P.length-1?'':'disabled'} aria-label="Point seterusnya">›</button></div>`}
A.vrPt=el=>{VR.pt=Math.max(0,(VR.pt||0)+(+el.dataset.x));const box=document.querySelector('.vrtp');const d=get('vo',VR.id);if(box&&d){box.outerHTML=vrPrompt(d)}};
let WL=null;
async function wakeOn(){try{if(navigator.wakeLock&&!WL){WL=await navigator.wakeLock.request('screen');WL.addEventListener('release',()=>{WL=null})}}catch(e){}}
function wakeOff(){try{if(WL)WL.release()}catch(e){}WL=null}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&(VR.on||Object.keys(ui.fuUp||{}).length))wakeOn()});

/* ---------- Shot list B-roll ikut ayat VO (29 Nov 2026, Fasa 3) ----------
   Worker voshots.py: auto selepas VO siap (vo_final / vo_cut), atau butang ni (job vo_shots, Sonnet ~8k token).
   vo/<id>.shots [{n, ayat, shot, how, have[kunci library]}], shotsSt proses|siap|error, shotsMsg, shotsT0. */
const VOSH_EST=60;
function voShots(d){const run=(ui.vshRun&&ui.vshRun[d.id])||(d.shotsSt==='proses'&&d.shotsT0&&Date.now()-d.shotsT0<10*60000?{t0:d.shotsT0}:null);
  if(run){const pct=Math.min(95,Math.round((Date.now()-run.t0)/1000/VOSH_EST*100));return `<div class="kalload"><b><i class="spin"></i>Shot list B-roll ikut ayat VO · ${pct}%</b><div class="kalbar"><span style="width:${pct}%"></span></div><small>Claude padankan ayat dengan B-ROLL LIBRARY (anggaran ikut masa)</small></div>`}
  const err=(ui.vshErr&&ui.vshErr[d.id])||(d.shotsSt==='error'?d.shotsMsg||'Gagal':'');
  const btn=lab=>`<button class="btn sm" data-act="voShotsMake" data-id="${esc(d.id)}">${lab}</button>${tok(8000,'Claude Sonnet padankan ayat VO dengan library','Sonnet')}`;
  if(err)return `<div class="kalwarn"><b>Shot list B-roll gagal</b><span>${esc(String(err).slice(0,160))}</span><div class="btns" style="gap:6px">${btn('Cuba lagi')}</div></div>`;
  const sh=d.shots||[];
  if(sh.length){const have=sh.filter(s=>(s.have||[]).length).length;return `<details class="vosh"><summary>Shot B-roll · ${sh.length} shot · ${have} dah ada (shoot ni atau bank) · ${sh.length-have} perlu shoot</summary><ol>${sh.map(s=>`<li class="${(s.have||[]).length?'ok':''}"><small>“${esc(s.ayat||'')}”</small><b>${esc(s.shot||'')}</b>${(s.have||[]).length?`<em>✓ ${(s.have||[]).length} klip dah ada</em>`:`<em>Perlu shoot: ${esc(s.how||'')}</em>`}</li>`).join('')}</ol><div class="btns" style="gap:6px;margin-top:6px">${btn('Buat semula')}</div></details>`}
  const hasTxt=(d.vos||[]).some(v=>v.text)||(d.points||[]).length;
  return hasTxt?`<div class="btns" style="gap:6px;margin-top:8px">${btn('Buat shot list B-roll')}</div>`:''}
A.voShotsMake=async el=>{const id=el.dataset.id;if(!id||!window.studioJob)return;ui.vshRun=ui.vshRun||{};ui.vshErr=ui.vshErr||{};delete ui.vshErr[id];ui.vshRun[id]={t0:Date.now()};
  const tick=setInterval(()=>{if(!ui.vshRun[id])return clearInterval(tick);render(true)},3000);render(true);
  try{const r=await studioJob('vo_shots',{id},10*60000);toast('Shot list B-roll siap: '+((r&&r.n)||'')+' shot')}catch(e){ui.vshErr[id]=String((e&&(e.message||e.code))||'cuba lagi').slice(0,160)}
  finally{delete ui.vshRun[id];clearInterval(tick);render(true)}};
