/* ---------- ENHANCE (9 Dis 2026, UJIAN, Mira yang putuskan jadi tetap atau tidak) ----------
   Retouch CapCut SEBELUM storyboard, dalam kad projek tab Edit, 01. HARD SELL sahaja (bukan creative).
   Koleksi `enhance`, id = sbIdOf(key). st (ditulis mac-mini/enhance.py, 0 token): prep → close (CapCut perlu ditutup) → export (Mira tekan Export) → merge → done | skip | error.
   Job: enh_go {key,col,product}, enh_skip, enh_retry. Tiada notifikasi luar: baris To Do di Home (enTodo, todo.js). */
const EN_COL=[['mira','Warna CapCut Mira','Warna yang awak set dalam CapCut kali lepas. Boleh ubah lagi sebelum Export.'],['asal','Original','Tiada warna. Adjust sendiri dalam CapCut.'],['segar','Terang Segar','Terang dan segar.'],['hangat','Cerah Hangat','Cerah, kulit lebih hangat.'],['cerah','Cerah Bersih','Cerah, putih lebih bersih.'],['gelap','Klip Gelap','Untuk footage yang terlalu gelap.']];
const EN_LIVE=/^(prep|close|export|merge)$/;
const enOf=key=>get('enhance',sbIdOf(key));
const enLive=key=>{const d=enOf(key);return !!(d&&EN_LIVE.test(d.st||''))||!!jbOf('en:'+sbIdOf(key))};
const enMin=s=>{s=Math.round(+s||0);return s<60?s+' s':Math.floor(s/60)+' min '+(s%60?s%60+' s':'')};
const enAt=r=>`data-id="${esc(r.key)}" data-x="${esc(r.stage)}" data-n="${esc(r.name)}"`;
/* Enhance hanya sebelum storyboard / edit bermula: tukar footage di bawah draf siap = warna bertindih */
const enCan=(r,e)=>{const s=get('sb',sbIdOf(r.key));return !e&&!(s&&!s.hidden&&/^(proses|sedia)$/.test(s.status||''))};
function enRows(r,e){if(r.kind!=='f'||!/^01\./.test(r.stage||''))return '';
  const id=sbIdOf(r.key),d=enOf(r.key),st=(d&&d.st)||'',jk='en:'+id,er=jbErr(jk),run=jbOf(jk);
  const err=er?`<div class="kalwarn jbf"><b>Did not work</b><span>${esc(er.m)}</span></div>`:'';
  const skip=`<button class="btn sm" data-act="enSkip" ${enAt(r)}${off2()?' disabled':''}>Skip retouch</button>`;
  const box=x=>`<div class="osbox enbox" id="en-${esc(id)}">${x}${err}</div>`;
  if(run)return box(`<p class="eyebrow">Enhance</p><div class="btns">${jbBtn(jk,'Sending')}</div>${jbWait(jk)}`);
  if(!st||st==='skip'){if(!enCan(r,e))return err?box(''):'';
    return box(`<div class="btns"><button class="btn solid tab" data-act="enOpen" ${enAt(r)}${off2()?' disabled':''}>Enhance</button></div><p class="meta">${st==='skip'?'Retouch skipped. Footage asal tak diubah. ':''}Retouch muka dalam CapCut dan warna, sebelum storyboard.</p>`)}
  const no=st==='prep'?0:st==='close'||st==='export'?1:st==='merge'?2:st==='error'?({prep:0,merge:2}[d.at]??1):3;
  const steps=`<ol class="ensteps">${['Prepare','Export','Put back'].map((t,i)=>`<li class="${i<no?'ok':i===no?'on':''}"${i===no?' aria-current="step"':''}>${t}</li>`).join('')}</ol>`;
  const bar=p=>`<div class="pvbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}"><i style="width:${Math.max(2,p)}%"></i></div>`;
  if(st==='done')return box(`<span class="pill" style="--pc:var(--ok)">Enhanced · ${esc(d.colName||'')}</span><p class="meta">Retouch dan warna dah masuk footage. Fail asal disimpan dalam folder projek, RAW ASAL.</p>`);
  if(st==='prep'||st==='merge'){const p=Math.max(1,Math.min(99,Math.round(+d.pct||0))),old=Date.now()-(d.updated||0)>15*60000;
    return box(`<p class="eyebrow">Enhance</p>${steps}<div class="meta enpc"><span>${esc(d.step||'Starting')}</span><b>${p}%</b></div>${bar(p)}${old?'<p class="pvq">No news from the Mac mini for over 15 minutes.</p>':''}<div class="btns pvb">${skip}</div>`)}
  if(st==='close')return box(`<p class="eyebrow">Enhance</p>${steps}<p class="enh">Close CapCut on the Mac mini</p><p class="meta">Video dah siap. Bila-bila masa senang, tutup CapCut (Cmd + Q); tutup sekejap pun cukup. Semua projek yang menunggu masuk sekali dengan retouch dan warna awak, dan kad ni jadi Ready to export.</p><div class="btns pvb">${skip}</div>`);
  if(st==='export')return box(`<p class="eyebrow">Enhance</p>${steps}<p class="enh">Ready to export</p>
    <ol class="enhow meta"><li>Buka CapCut di Mac mini, pilih projek <b>${esc(d.proj||'')}</b> (${enMin(d.sec)}).</li><li>Tekan <b>Export</b>. Kekalkan nama, 1080p dan 30fps.</li><li>Matikan <b>Sync exported videos to space</b>, kemudian tekan Export.</li></ol>
    <p class="meta">Take salah dah dibuang. Boleh adjust warna, tapi jangan potong apa-apa. Siap export, Mac mini sambung sendiri.</p><div class="btns pvb">${skip}</div>`);
  if(st==='error')return box(`<p class="eyebrow">Enhance</p>${steps}<div class="kalwarn"><b>Enhance did not work</b><span>${esc(d.msg||'')}</span><span>Footage asal tak terjejas. Boleh terus buat storyboard tanpa retouch.</span></div><div class="btns pvb"><button class="btn sm solid tab" data-act="enRetry" ${enAt(r)}${off2()?' disabled':''}>Try again</button>${skip}</div>`);
  return ''}
function enPick(){const o=ui.en;modal(`<h2>Enhance</h2><p class="meta" style="margin:-6px 0 12px">${esc(o.name)}</p><p class="osh">Colour</p>
  ${EN_COL.map(c=>`<button type="button" class="osopt" data-act="enCol" data-k="${c[0]}" aria-pressed="${o.col===c[0]}"><i class="tk"></i><span><span class="ccn">${c[1]}</span><span class="meta">${c[2]}</span></span></button>`).join('')}
  <p class="meta">Mac mini sediakan video, Mira tekan Export dalam CapCut, kemudian footage diganti sendiri. Klip tangan dapat warna sahaja.</p>
  <div class="btns" style="justify-content:flex-end"><button class="btn" data-act="closeModal">Cancel</button><button class="btn solid tab" data-act="enStart">Start</button></div>`,TAB['to-edit']?TAB['to-edit'].c:undefined)}
A.enOpen=el=>{ui.en={key:el.dataset.id,stage:el.dataset.x,name:el.dataset.n,col:(enOf(el.dataset.id)||{}).col||'mira'};enPick()};
A.enCol=el=>{ui.en.col=el.dataset.k;enPick()};
const enJob=(key,type,input)=>jobGo('en:'+sbIdOf(key),type,Object.assign({key},input||{}),{est:8,lab:'Sending'}).catch(x=>toast('Tak dapat hantar ke Mac mini: '+String((x&&x.message)||'semak Mac mini hidup').slice(0,70)));
A.enStart=()=>{const o=ui.en;if(!o)return;const it=sbItem({key:o.key,name:o.name});closeModal();enJob(o.key,'enh_go',{col:o.col,product:(it&&it.productId)||((typeof nvOf==='function'&&nvOf({kind:'f',key:o.key}))||{}).pid||''})};
A.enRetry=el=>enJob(el.dataset.id,'enh_retry');
A.enSkip=el=>{const k=el.dataset.id;confirmBox('Skip retouch untuk "'+el.dataset.n+'"? Footage asal dipakai tanpa retouch dan tanpa warna.',()=>enJob(k,'enh_skip'),'Skip retouch')};
/* Home › To Do: hanya bila Mira perlu buat sesuatu */
/* 9 Dis: banyak projek = satu baris setiap jenis (Export N projek sekali duduk; tutup CapCut sekali untuk semua). */
const enTodo=()=>{const L=(S.enhance||[]).filter(d=>/^(close|export|error)$/.test(d.st||'')),out=[];
  const ex=L.filter(d=>d.st==='export'),cl=L.filter(d=>d.st==='close');
  if(ex.length)out.push({k:'enh',title:ex.length>1?'Export '+ex.length+' projects in CapCut':'Export '+ex[0].proj+' in CapCut',sub:ex.map(d=>d.name).join(' · '),done:false,go:'to-edit',ids:ex.map(d=>'en-'+d.id)});
  if(cl.length)out.push({k:'enh',title:'Close CapCut'+(cl.length>1?' · '+cl.length+' projects ready':' · '+cl[0].name),sub:'Mac mini waiting, any time',done:false,go:'to-edit',ids:cl.map(d=>'en-'+d.id)});
  L.filter(d=>d.st==='error').forEach(d=>out.push({k:'enh',title:'Check Enhance · '+d.name,sub:'did not work',done:false,go:'to-edit',ids:['en-'+d.id]}));
  return out};
