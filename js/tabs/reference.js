/* ---------- REFERENCE = LIBRARY (12 Dis 2026, Mira: "tak nak kad... simpan file document... macam library") ----------
   Senarai dokumen yang Claude buat; tekan = dokumen penuh dibuka dalam Studio, rupa asal. Baca sahaja.
   Koleksi `library` {t, d, k jenis, date, url, fid}; tambah: python3 ~/MiracikcitTranscribe/library.py add (fail HTML lengkap di Drive, tak dikongsi).
   Dokumen disimpan dalam cache phone selepas dibuka sekali. Dibuka dalam iframe sandbox: skrip dokumen tak boleh capai data / kod Studio. */
const lbAll=()=>(S.library||[]).filter(d=>d&&d.t&&d.fid).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||(b.created||0)-(a.created||0));
const lbDate=s=>tsDay(s)+(s?' '+s.slice(0,4):'');
const lbRow=d=>`<li><button type="button" data-act="lbOpen" data-id="${esc(d.id)}"><span class="lbic">${IC.mediakit}</span><span class="lbtx"><b>${esc(d.t)}</b>${d.d?`<span>${esc(d.d)}</span>`:''}<em>${esc([d.k,lbDate(d.date)].filter(Boolean).join(' · '))}</em></span><span class="lbgo">${IC.next}</span></button></li>`;
V.reference=()=>{const all=lbAll(),L=all.filter(d=>hit('reference',d.t,d.d,d.k,d.date));
  return head('Documents Claude made for you')+(all.length>4?searchBox('reference','Search documents'):'')
   +(L.length?`<ul class="lblist">${L.map(lbRow).join('')}</ul>`:`<div class="empty">${all.length?'No document matches this search.':mode==='loading'?'Opening your library.':'No documents yet. Ask Claude to save a document to the Library.'}</div>`)};

/* Dalam iframe sandbox (srcdoc) history.replaceState boleh gagal dan "#x" merujuk page Studio; betulkan supaya tab dalam dokumen jalan */
const LB_SHIM=`<script>(()=>{const r=history.replaceState.bind(history),p=history.pushState.bind(history);history.replaceState=(...a)=>{try{r(...a)}catch(e){}};history.pushState=(...a)=>{try{p(...a)}catch(e){}};
addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]');if(!a)return;const h=a.getAttribute('href');if(h[0]==='#'){e.preventDefault();location.hash=h;const t=document.getElementById(h.slice(1));if(t)t.scrollIntoView()}else{a.target='_blank';a.rel='noopener'}},true);
addEventListener('DOMContentLoaded',()=>{let d=0;const k=()=>{if(!d){d=1;parent.postMessage('lb-ready','*')}};requestAnimationFrame(()=>requestAnimationFrame(k));setTimeout(k,700)})})()<\/script>`;
/* nama cache mesti bermula 'ed-': sw.js buang cache lain setiap versi baru Studio */
async function lbLoad(d,pct){const key='/library/'+encodeURIComponent(d.fid);
  try{const r=await (await caches.open('ed-library')).match(key);if(r)return await r.text()}catch(e){}
  const parts=[];let start=0,total=1;
  while(start<total){const j=await studioCall('ed_chunk',{id:d.fid,start,len:1500000});total=j.total||0;const bin=atob(j.b64||'');if(!bin.length)break;
    const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);parts.push(u);start+=u.length;pct(Math.round(start/total*100))}
  if(!total||start<total)throw new Error('incomplete');
  const b=new Blob(parts,{type:'text/html;charset=utf-8'});try{await (await caches.open('ed-library')).put(key,new Response(b))}catch(e){}
  return await b.text()}
/* Paparan di luar #main supaya sync / render tak memuat semula dokumen yang sedang dibaca */
function lbClose(){const v=$('#lbview');if(v)v.remove();document.body.style.overflow=''}
A.lbOpen=async el=>{const d=lbAll().find(x=>x.id===el.dataset.id);if(!d)return;lbClose();
  const v=document.createElement('div');v.id='lbview';v.className='gdview';v.setAttribute('role','dialog');v.setAttribute('aria-modal','true');v.setAttribute('aria-label',d.t);
  v.innerHTML=`<div class="gdbar"><button type="button" class="btn sm" data-act="lbClose">‹ Back</button><b>${esc(d.t)}</b></div><div class="lbload" role="status">Opening document</div>`;
  document.body.appendChild(v);document.body.style.overflow='hidden';v.querySelector('button').focus();const box=v.querySelector('.lbload');
  try{const h=await lbLoad(d,p=>{box.textContent='Opening document '+p+'%'});if(!v.isConnected)return;
    const f=document.createElement('iframe');f.className='gdframe';f.title=d.t;f.setAttribute('sandbox','allow-scripts allow-popups allow-popups-to-escape-sandbox');
    /* font luar tak boleh tahan paparan: tulisan keluar dulu */
    const n=h.replace(/<link\b(?=[^>]*\brel=["']?stylesheet)(?=[^>]*\bhref=["']?https:)/gi,m=>m+` media="print" onload="this.media='all'"`);
    f.srcdoc=/<head[^>]*>/i.test(n)?n.replace(/<head[^>]*>/i,m=>m+LB_SHIM):LB_SHIM+n;
    /* box kekal di atas sampai dokumen kata isinya dah dilukis (LB_SHIM 'lb-ready'); dokumen pertama ambil ~1 s untuk mula */
    box.classList.add('over');const show=()=>{box.remove();removeEventListener('message',on)},on=e=>{if(e.source===f.contentWindow&&e.data==='lb-ready')show()};
    addEventListener('message',on);setTimeout(show,4000);v.appendChild(f)}
  catch(e){if(v.isConnected)box.innerHTML=`<p>The document could not be opened. Check your internet and try again.</p><button type="button" class="btn sm" data-act="lbOpen" data-id="${esc(d.id)}">Try again</button>`}};
A.lbClose=lbClose;
window.addEventListener('hashchange',lbClose);
document.addEventListener('keydown',e=>{if(e.key==='Escape')lbClose()});
