/* ---------- Kit Mira (9 Dis 2026, Mira) ----------
   Masukkan 1–5 gambar contoh → Mac mini suruh Codex lukis 4 bahan baru → Mira Keep / Discard / Make more. 0 token Claude.
   `kit/<id>` = set (app cipta, kemudian Mac mini yang tulis); `kitsel/<id>-<k>` = pilihan Mira untuk SATU bahan {v:'ok'|'x'|'',t:ms} (app sahaja tulis; satu doc satu bahan supaya phone dan Mac tak saling timpa).
   Enjin: mac-mini/kit.py (job kit_go). Keep = salinan dalam CODEX GAMBAR/KIT MIRA; Discard boleh Restore 24 jam, lepas tu ke Trash. */
const ktAll=()=>(S.kit||[]).slice().sort((a,b)=>(b.created||0)-(a.created||0));
const ktV=(id,k)=>(get('kitsel',id+'-'+k)||{}).v||'';
const ktItems=v=>ktAll().flatMap(d=>(d.items||[]).filter(i=>!i.gone&&ktV(d.id,i.k)===v).map(i=>({d,i})));
const ktBusy=d=>d.st==='queued'||d.st==='run';
const ktU=()=>ui.kt||(ui.kt={seg:'new',files:[],note:''});
const ktPic=(d,i)=>`<img src="${esc(blobUrl(i.id))}" alt="Material ${esc(i.k)}" loading="lazy">`;
const ktB=(a,l,d,i,c)=>`<button type="button" class="btn sm ${c||''}" data-act="${a}" data-id="${esc(d.id)}" data-k="${esc(i.k)}">${l}</button>`;

function ktForm(){const u=ktU(),n=u.files.length;
  return `<section class="card glass ktform"><h3>New materials</h3><p class="meta">Masukkan 1 hingga 5 gambar contoh. Codex lukis 4 bahan baru ikut gaya tu, kosong tanpa tulisan.</p>
  ${n?`<div class="ktrefs">${u.files.map((f,i)=>`<span><img src="${esc(f.url||blobUrl(f.id))}" alt="Example ${i+1}"><button type="button" data-act="ktRm" data-i="${i}" aria-label="Remove example ${i+1}"${u.busy?' disabled':''}>${IC.x}</button></span>`).join('')}</div>`:''}
  ${n<5?`<button type="button" class="btn" data-act="ktAdd"${u.busy?' disabled':''}>${n?'Add more photos':'Add example photos'}</button>`:''}
  <label class="meta" for="ktnote">Note (optional)</label><textarea class="inp" id="ktnote" maxlength="400" placeholder="Contoh: warna lebih lembut, nak bentuk tag">${esc(u.note)}</textarea>
  <button type="button" class="btn solid" data-act="ktGo"${!n||u.busy?' disabled':''}>${u.busy?`<i class="spin"></i>${esc(u.busy)}`:'Generate 4 materials'}</button>
  <p class="meta">Guna kuota ChatGPT, 0 token Claude. Boleh tutup app, Mac mini sambung buat.</p></section>`}

function ktSet(d){const b=ktBusy(d),open=(d.items||[]).filter(i=>!i.gone&&!ktV(d.id,i.k));
  if(!b&&d.st!=='error'&&!open.length)return '';
  const p=Math.max(1,Math.min(99,+d.pct||1));
  return `<section class="card glass ktset">${(d.refs||[]).length?`<p class="meta">Your examples</p><div class="ktrefs sm">${d.refs.map(r=>`<span><img src="${esc(blobUrl(r))}" alt="Example" loading="lazy"></span>`).join('')}</div>`:''}
  ${d.note?`<p class="ktn">${esc(d.note)}</p>`:''}
  ${b?`<div class="ktbar" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100" aria-label="Progress"><i style="width:${p}%"></i></div><p class="meta"><b>${p}%</b> ${esc(d.msg||'Menunggu Mac mini')}</p>`:''}
  ${d.st==='error'?`<div class="kalwarn"><b>Not finished</b><span>${esc(d.err||'Gagal')}</span><button type="button" class="btn sm" data-act="ktRetry" data-id="${esc(d.id)}">Try again</button><button type="button" class="btn sm" data-act="ktDel" data-id="${esc(d.id)}">Remove</button></div>`:''}
  ${open.length?`${d.warn?`<p class="meta">${esc(d.warn)}</p>`:''}<div class="ktgrid">${open.map(i=>`<figure>${ktPic(d,i)}<figcaption>${ktB('ktKeep','Keep',d,i,'solid')}${ktB('ktDrop','Discard',d,i)}${ktB('ktMore','Make more',d,i)}</figcaption></figure>`).join('')}</div>`:''}</section>`}

V.kit=()=>{const u=ktU(),K=ktItems('ok'),X=ktItems('x'),W=ktItems('');
  const seg=`<div class="seg" role="tablist">${[['new','Choose',W.length],['keep','Kept',K.length],['x','Discarded',X.length]].map(([k,l,n])=>`<button type="button" role="tab" aria-selected="${u.seg===k}" class="${u.seg===k?'on':''}" data-act="ktSeg" data-x="${k}">${l}${n?' '+n:''}</button>`).join('')}</div>`;
  const grid=(L,f)=>`<div class="ktgrid">${L.map(({d,i})=>`<figure>${ktPic(d,i)}<figcaption>${f(d,i)}</figcaption></figure>`).join('')}</div>`;
  let b;
  if(u.seg==='keep')b=K.length?grid(K,(d,i)=>ktB('ktMore','Make more',d,i)+ktB('ktUndo','Undo',d,i)):'<div class="empty">Belum ada. Tekan Keep pada bahan yang kau suka.</div>';
  else if(u.seg==='x')b=X.length?'<p class="meta">Boleh Restore dalam 24 jam. Lepas tu masuk Trash.</p>'+grid(X,(d,i)=>ktB('ktUndo','Restore',d,i)):'<div class="empty">Tiada yang dibuang.</div>';
  else b=ktForm()+(ktAll().map(ktSet).join('')||'<div class="empty">Tiada bahan menunggu pilihan.</div>');
  return head('Your own paper materials')+seg+b};

const ktMark=(el,v,msg)=>{const id=el.dataset.id+'-'+el.dataset.k;save('kitsel',Object.assign({},get('kitsel',id),{id,v,t:Date.now()}));toast(msg)};
A.ktKeep=el=>ktMark(el,'ok','Kept');
A.ktDrop=el=>ktMark(el,'x','Discarded. You can restore it for 24 hours');
A.ktUndo=el=>ktMark(el,'','Back in Choose');
A.ktSeg=el=>{ktU().seg=el.dataset.x;render(true)};
A.ktAdd=()=>pickFile('image/*',fs=>{const u=ktU(),room=5-u.files.length;if(fs.length>room)toast('5 photos at most');
  fs.slice(0,room).forEach(f=>u.files.push({file:f,url:URL.createObjectURL(f)}));render(true)},true);
A.ktRm=el=>{const x=ktU().files.splice(+el.dataset.i,1)[0];if(x&&x.url)URL.revokeObjectURL(x.url);render(true)};
A.ktMore=el=>{const u=ktU(),d=get('kit',el.dataset.id),i=d&&(d.items||[]).find(x=>x.k===el.dataset.k);if(!i||u.busy)return;
  if(!u.files.some(f=>f.id===i.id)){if(u.files.length>=5){toast('5 photos at most');return}u.files.push({id:i.id})}
  u.seg='new';render(true);window.scrollTo(0,0);toast('Added as an example. Add a note, then Generate')};
document.addEventListener('input',e=>{if(e.target&&e.target.id==='ktnote')ktU().note=e.target.value});
async function ktSend(d){try{await studioCall('job_add',{type:'kit_go',input:{id:d.id,refs:d.refs,note:d.note||''}})}
  catch(e){save('kit',Object.assign({},get('kit',d.id)||d,{st:'error',err:'Tak dapat hantar ke Mac mini. Cuba lagi.'}));return false}return true}
/* Job bawa refs + note sekali: kalau doc belum sampai Sheet, Mac mini cipta sendiri */
async function ktPut(d){save('kit',d);await (chains['kit/'+d.id]||Promise.resolve())}
A.ktGo=async()=>{const u=ktU();if(u.busy||!u.files.length)return;if(!ASSETS){toast('Upload is not available here');return}
  const L=u.files.slice(),note=u.note.trim();
  try{for(let i=0;i<L.length;i++){if(L[i].id)continue;u.busy=`Uploading ${i+1}/${L.length}`;render(true);
      const sm=await crShrink(L[i].file);if(sm.size>20*1048576)throw new Error('big');L[i].id=(await ASSETS.upload(sm,'KIT MIRA/CONTOH')).id}
    u.busy='Sending';render(true);
    const d={id:uid(),refs:L.map(f=>f.id),note,st:'queued',pct:1,msg:'Menunggu Mac mini',items:[]};await ktPut(d);
    if(await ktSend(d)){L.forEach(f=>f.url&&URL.revokeObjectURL(f.url));u.files=[];u.note='';toast('Sent. You can close the app')}}
  catch(e){toast(e&&e.message==='big'?'One photo is too big':'Upload failed. Your photos are still here, try again')}
  u.busy='';render(true)};
A.ktRetry=async el=>{const d=get('kit',el.dataset.id);if(!d||ktBusy(d))return;const n=Object.assign({},d,{st:'queued',pct:1,msg:'Menunggu Mac mini',err:''});await ktPut(n);if(await ktSend(n))toast('Sent again')};
A.ktDel=el=>{const id=el.dataset.id;confirmBox('Remove this unfinished set?',()=>del('kit',id),'Yes, remove')};
