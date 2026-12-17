/* ---------- Tab VO: Upload Voice Memo + Pecahan VO (29 Nov 2026, Mira) ----------
   Setiap kad VO: Rakam (perakam VR), Upload Voice Memo (boleh pilih beberapa memo, disambung ikut urutan) ATAU AirDrop ke Mac mini (5 Dis).
   Memo terus ke Drive (ustart + fuPut, sama macam footage) -> job vo_memo (Mac mini: transkrip ayat, tanda emm / ulang,
   0 token) -> VO bersih > 2 minit = Claude cadang pecahan (job vo_plan, satu-satunya langkah guna token).
   Skrin Pecahan: ayat berwarna ikut video, tekan ayat = masuk / keluar video, susun ↑↓, betulkan ejaan (caption sahaja),
   cadangan ejaan Claude, bar panjang 40 s - 2 min, amaran ayat pertama / terakhir sama dan Jangan Sebut, Bank ayat.
   LULUS = job vo_cut: VO-NN setiap video dalam <projek>/VO + PECAHAN.json, kamus ejaan belajar dari pembetulan.
   Doc vosplit/<id kad VO> (format: mac-mini/vo_split.py), kamus vosplit/_kamus. */
const VS_COL=['#2A9D8F','#E07A3F','#3D7FC4','#4E9B63','#C95A7C','#C9A227','#8A6A4F','#5F7A8A'];
const VS_MIN=40,VS_MAX=120,VS_GAP=0.12;
const VS={files:null,fid:'',up:{},url:{},load:{},aud:null,q:[],raf:0,cur:-1};
const vsDoc=id=>get('vosplit',id);
const vsBusy=x=>!!x&&['dengar','cadang','potong'].includes(x.status);
const vsOpenS=x=>!!x&&(vsBusy(x)||x.status==='semak'||(x.status==='error'));
const vsT=t=>{t=Math.max(0,t||0);return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')};
const vsTxt=(x,i)=>{const f=(x.fx||{})[i];return f!=null?f:((x.S||[])[i]||[])[2]||''};
const vsLen=(x,ids)=>{const S=x.S||[];ids=(ids||[]).filter(i=>S[i]);return ids.reduce((a,i)=>a+S[i][1]-S[i][0],0)+VS_GAP*Math.max(0,ids.length-1)};
const vsCol=k=>VS_COL[(k-1)%VS_COL.length];
const vsOkLen=n=>n>=VS_MIN-0.5&&n<=VS_MAX+0.5;
function vsSave(x,ch){return save('vosplit',Object.assign({},x,ch))}
function vsBanned(d,t){const b=(d&&d.banned||[]).filter(Boolean);const lo=String(t||'').toLowerCase();return b.find(w=>lo.includes(String(w).toLowerCase()))}

/* ---------- blok dalam kad VO ---------- */
function vsBlock(d){const x=vsDoc(d.id),up=VS.up[d.id];
  if(up)return `<div class="card glass vsbox"><h3 style="margin:0 0 6px">Upload Voice Memo</h3><p class="meta" style="margin:0 0 8px">Memo ${up.i}/${up.n} · ${esc(up.name)}</p>${vsBar(up.pct)}<p class="meta" style="margin:8px 0 0">Jangan tutup Studio sampai siap.</p></div>`;
  if(!x)return '';
  if(vsAirWait(x)){const late=!x.ack&&Date.now()-(x.at||0)>40000;
    return `<div class="card glass vsbox"><div class="rowh" style="align-items:center"><h3 style="margin:0">${late?'Mac mini belum terima':x.ack?'Mac mini sedia · AirDrop memo sekarang':'Beritahu Mac mini'}</h3>${x.ack||late?'':'<i class="spin"></i>'}</div>
    <p class="meta" style="margin:6px 0 8px">${late?'<span style="color:var(--bad)">Jangan AirDrop dulu. Tekan Cuba lagi.</span>':x.msg?esc(x.msg):'Voice Memos › pilih memo › ⋯ › Share › AirDrop › Mac mini. Mac mini terus dengar bila fail sampai.'}</p>
    <div class="btns">${late?`<button class="btn sm solid tab" data-act="vsAirNew" data-id="${esc(d.id)}">Cuba lagi</button>`:''}<button class="btn sm" data-act="vsAirCancel" data-id="${esc(d.id)}">Batal</button></div></div>`}
  if(vsHold(x))return `<div class="card glass vsbox"><h3 style="margin:0 0 6px">VO disimpan, belum didengar</h3>${vsHoldBody(x)}</div>`;
  if(vsBusy(x))return `<div class="card glass vsbox"><div class="rowh" style="align-items:center"><h3 style="margin:0">${x.status==='cadang'?'Claude sedang cadang pecahan':x.status==='potong'?'Sedang potong VO':x.q?'Menunggu giliran Mac mini':'Mac mini sedang dengar memo'}</h3><i class="spin"></i></div>
    <p class="meta" style="margin:6px 0 8px">${esc(x.msg||'')}${x.dur?' · memo '+vsT(x.dur):''}</p>${vsBar(x.pct||1)}<p class="meta" style="margin:8px 0 0">Boleh tutup Studio. Notifikasi masuk bila siap.</p></div>`;
  if(x.status==='error')return `<div class="card glass vsbox"><h3 style="margin:0">Memo tak dapat diproses</h3><p style="color:var(--bad);margin:6px 0">${esc(x.err||'Ralat')}</p>
    <div class="btns"><button class="btn sm" data-act="vsUpOpen" data-id="${esc(d.id)}">${IC.up}Upload semula</button><button class="btn sm" data-act="vsCancel" data-id="${esc(d.id)}">Tutup</button></div></div>`;
  if(x.status==='semak')return vsView(d,x);
  if(x.status==='siap'&&(x.bank||[]).length)return vsBankBox(x);
  return ''}
const vsBar=p=>`<div class="vsbar"><i style="width:${Math.max(2,Math.min(100,p||0))}%"></i></div><p class="meta" style="margin:4px 0 0;text-align:right">${Math.round(p||0)}%</p>`;

function vsView(d,x){const S=x.S||[],V=x.V||[],fk=+((ui.vsV||{})[d.id]||0),F=V.find(v=>v.k===fk);
  const inV={};V.forEach(v=>v.ids.forEach(i=>{(inV[i]=inV[i]||[]).push(v.k)}));
  const hooks=new Set(x.hooks||[]);
  /* amaran */
  const warn=[],first={},last={};
  V.forEach(v=>{const n=vsLen(x,v.ids);if(!v.ids.length)warn.push(`V${v.k} kosong`);else{if(!vsOkLen(n))warn.push(`V${v.k} ${Math.round(n)} s (mesti 40 s hingga 2 min)`);
    const a=v.ids[0],b=v.ids[v.ids.length-1];if(first[a])warn.push(`V${first[a]} dan V${v.k} mula dengan ayat sama`);if(last[b])warn.push(`V${last[b]} dan V${v.k} tamat dengan ayat sama`);first[a]=v.k;last[b]=v.k;
    const bw=v.ids.map(i=>vsBanned(d,vsTxt(x,i))).find(Boolean);if(bw)warn.push(`V${v.k} ada perkataan Jangan sebut: ${bw}`)}});
  const vids=V.map(v=>{const n=vsLen(x,v.ids),ok=v.ids.length&&vsOkLen(n);
    return `<button class="vsv${fk===v.k?' on':''}" style="--vc:${vsCol(v.k)}" data-act="vsFocus" data-id="${esc(d.id)}" data-x="${v.k}"><b>V${v.k}</b><span>${esc(v.title||'')}</span><em class="${ok?'ok':'bad'}">${Math.round(n)} s</em><i class="vsl"><i style="width:${Math.min(100,n/VS_MAX*100)}%"></i></i></button>`}).join('');
  /* panel video dipilih */
  let fp='';
  if(F){const n=vsLen(x,F.ids);
    fp=`<div class="vsfoc" style="--vc:${vsCol(F.k)}"><div class="rowh" style="align-items:center;gap:8px"><input class="inp" style="flex:1" value="${esc(F.title||'')}" data-vst="${esc(d.id)}" data-x="${F.k}" aria-label="Tajuk video"><button class="btn sm" data-act="vsPlayV" data-id="${esc(d.id)}" data-x="${F.k}">▶ Dengar</button></div>
      <p class="meta" style="margin:6px 0">${esc(F.why||'')} <b style="color:${vsOkLen(n)?'#4E9B63':'var(--bad)'}">${Math.round(n)} s</b> · tekan ayat di bawah untuk masuk / keluar V${F.k}</p>
      <ol class="vsord">${F.ids.map((i,j)=>{const seam=j&&i!==F.ids[j-1]+1;return `${seam?`<li class="seam">🧵 jahitan: sambung dari ${vsT(S[i]&&S[i][0])}</li>`:''}<li><span>${esc(vsTxt(x,i))}</span><button class="btn icon sm" data-act="vsMove" data-id="${esc(d.id)}" data-x="${F.k}" data-i="${j}" data-d="-1" ${j?'':'disabled'} aria-label="Naik">↑</button><button class="btn icon sm" data-act="vsMove" data-id="${esc(d.id)}" data-x="${F.k}" data-i="${j}" data-d="1" ${j<F.ids.length-1?'':'disabled'} aria-label="Turun">↓</button><button class="btn icon sm" data-act="vsRm" data-id="${esc(d.id)}" data-x="${F.k}" data-i="${j}" aria-label="Keluarkan">${IC.x}</button></li>`}).join('')||'<li class="meta">Belum ada ayat. Tekan ayat di bawah.</li>'}</ol>
      <div class="btns" style="margin-top:6px"><button class="btn sm" data-act="vsFocus" data-id="${esc(d.id)}" data-x="0">Selesai</button><button class="btn sm bad" data-act="vsDelV" data-id="${esc(d.id)}" data-x="${F.k}">${IC.trash}Buang video ni</button></div></div>`}
  /* cadangan ejaan Claude, dikumpul ikut perkataan */
  const sg={};(x.sug||[]).forEach(s=>{const k=s.from+'→'+s.to;(sg[k]=sg[k]||{from:s.from,to:s.to,n:0}).n++});
  const sug=Object.values(sg);
  const sugBox=sug.length?`<div class="vssug"><p class="eyebrow" style="margin:0 0 6px">Claude rasa ejaan ni salah dengar</p>${sug.map(s=>`<div class="vssr"><span><s>${esc(s.from)}</s> → <b>${esc(s.to)}</b>${s.n>1?' <small class="meta">('+s.n+' tempat)</small>':''}</span><button class="btn sm solid tab" data-act="vsSug" data-id="${esc(d.id)}" data-f="${esc(s.from)}" data-t="${esc(s.to)}">Guna</button><button class="btn sm" data-act="vsSugX" data-id="${esc(d.id)}" data-f="${esc(s.from)}" data-t="${esc(s.to)}">Abai</button></div>`).join('')}
    ${sug.length>1?`<div class="btns" style="margin-top:6px"><button class="btn sm" data-act="vsSugAll" data-id="${esc(d.id)}">Guna semua</button></div>`:''}</div>`:'';
  /* semua ayat */
  const rows=S.map((s,i)=>{const ks=inV[i]||[],cut=s[3]&&!ks.length,ban=vsBanned(d,vsTxt(x,i)),on=F&&ks.includes(F.k),fx=(x.fx||{})[i]!=null;
    const ed=ui.vsEd&&ui.vsEd.id===d.id&&ui.vsEd.i===i;
    /* 15 Dis 2026 (Mira): butang di KIRI supaya ayat lebih lebar; Betulkan ejaan = kotak terus dalam baris, bukan pop out */
    if(ed)return `<div class="vsr ed" id="vsr-${i}"><div class="vsrb"><button class="btn icon sm solid tab" data-act="vsEditSave" data-id="${esc(d.id)}" data-i="${i}" aria-label="Simpan">${IC.check}</button><button class="btn icon sm" data-act="vsEditX" aria-label="Batal">${IC.x}</button></div>
      <div class="vsre"><small class="meta">${vsT(s[0])} · betulkan tulisan (suara tak berubah)</small><textarea class="inp" id="vsE" rows="3" autocapitalize="off" autocorrect="off" spellcheck="false">${esc(ui.vsEd.t!=null?ui.vsEd.t:vsTxt(x,i))}</textarea>${fx?`<small class="meta">Asal: ${esc(s[2]||'')}</small>`:''}</div></div>`;
    return `<div class="vsr${cut?' cut':''}${on?' on':''}${ban?' ban':''}" id="vsr-${i}" style="${F?'--vc:'+vsCol(F.k):''}"><div class="vsrb"><button class="btn icon sm" data-act="vsEdit" data-id="${esc(d.id)}" data-i="${i}" aria-label="Betulkan ejaan">${IC.edit}</button><button class="btn icon sm" data-act="vsPlay1" data-id="${esc(d.id)}" data-i="${i}" aria-label="Dengar ayat">▶</button></div><button class="vsrt" data-act="vsTap" data-id="${esc(d.id)}" data-i="${i}">
      <span class="vstm"><small>${vsT(s[0])}${hooks.has(i)?' ⭐':''}</small><span class="vsd">${ks.map(k=>`<i style="background:${vsCol(k)}" title="V${k}"></i>`).join('')}</span></span>
      <span class="vstx">${esc(vsTxt(x,i))}${fx?' <small class="meta">✎</small>':''}${cut?` <small class="meta">(${s[3]==='emm'?'emm':'ulang'})</small>`:''}${ban?` <small style="color:var(--bad)">jangan sebut: ${esc(ban)}</small>`:''}</span></button></div>`}).join('');
  const bank=S.map((s,i)=>i).filter(i=>!S[i][3]&&!inV[i]);
  const u=x.usage||{};
  return `<div class="card glass vsbox"><div class="rowh" style="align-items:center"><h3 style="margin:0">Pecahan VO</h3><span class="meta">memo ${vsT(x.dur)} → ${V.length} video</span></div>
    ${x.err?`<p style="color:var(--bad);margin:6px 0">${esc(x.err)}</p><button class="btn sm solid tab" data-act="vsReplanGo" data-id="${esc(d.id)}">↻ Cuba lagi (Claude)</button>`:''}
    ${u.in?`<p class="meta" style="margin:4px 0 0">Claude guna ±${Math.round((u.in+u.out)/1000)}k token (kebanyakannya cache)</p>`:''}
    <div class="vsvids">${vids}<button class="vsv add" data-act="vsAddV" data-id="${esc(d.id)}">${IC.plus}<span>Video</span></button></div>
    ${warn.length?`<div class="vswarn">${warn.map(w=>`<p>⚠ ${esc(w)}</p>`).join('')}</div>`:''}
    ${fp}${sugBox}
    <p class="eyebrow" style="margin:14px 0 6px">Semua ayat · ${S.length}${F?` · tekan = masuk / keluar <b style="color:${vsCol(F.k)}">V${F.k}</b>`:' · tekan ayat untuk pilih video'}</p>
    <div class="vsrows">${rows}</div>
    ${(()=>{const tot=S.filter(s=>!s[3]).length,used=tot-bank.length,pc=tot?Math.round(used/tot*100):100;   /* 1 Dis 2026 (Mira: "semua yang aku cakap masuk dalam video, jangan potong terus VO aku") */
      return `<div class="vsuse ${bank.length?'bad':'ok'}" role="status"><b>${pc}%</b><span>ayat dipakai · ${used} daripada ${tot}${bank.length?` · <b>${bank.length} ayat belum masuk mana-mana video</b>`:' · tiada ayat tertinggal'}</span><i style="width:${pc}%"></i></div>`})()}
    ${bank.length?`<details open style="margin-top:10px"><summary class="meta" style="color:var(--bad)">${bank.length} ayat belum masuk video. Pilih satu video di atas, kemudian tekan ayat tu dalam senarai untuk masukkan.</summary><div class="vsbank">${bank.map(i=>`<p>${esc(vsTxt(x,i))}</p>`).join('')}</div></details>`:''}
    <div class="btns" style="margin-top:14px;flex-wrap:wrap"><button class="btn sm" data-act="vsCancel" data-id="${esc(d.id)}">Batal</button><button class="btn sm" data-act="vsReplan" data-id="${esc(d.id)}">Cadang semula (Claude)</button>${tok(18000,'Claude cadang pecahan VO (kebanyakannya cache)')}
      <button class="btn solid tab" style="margin-left:auto${bank.length?';opacity:.5':''}" data-act="vsOk" data-id="${esc(d.id)}"${bank.length?' aria-disabled="true"':''}>${IC.check}LULUS · potong ${V.filter(v=>v.ids.length).length} video</button></div></div>`}
function vsBankBox(x){return `<details class="card glass vsbox"><summary><b>Bank ayat</b> <span class="meta">· ${x.bank.length} ayat dari memo yang tak masuk video${(x.made||[]).length?' · VO '+x.made.join(', ')+' dari memo terakhir':''}</span></summary>
  <div class="vsbank">${x.bank.map(b=>`<p>${esc(b.t)}</p>`).join('')}</div><div class="btns"><button class="btn sm" data-act="vsBankCopy" data-id="${esc(x.id)}">Copy semua</button></div></details>`}

/* ---------- tindakan pecahan ---------- */
const vsX=el=>vsDoc(el.dataset.id);
A.vsFocus=el=>{ui.vsV=Object.assign({},ui.vsV,{[el.dataset.id]:+el.dataset.x});render(true)};
A.vsTap=el=>{const x=vsX(el),i=+el.dataset.i,fk=+((ui.vsV||{})[x.id]||0);
  if(fk){const V=(x.V||[]).map(v=>{if(v.k!==fk)return v;const has=v.ids.includes(i);return Object.assign({},v,{ids:has?v.ids.filter(j=>j!==i):vsInsert(v.ids,i)})});vsSave(x,{V});return}
  /* 15 Dis 2026 (Mira): tekan ayat = terus kotak edit dalam baris, TIADA pop out */
  return A.vsEdit(el);
  const V=x.V||[],ks=V.filter(v=>v.ids.includes(i)).map(v=>v.k);
  modal(`<h2>Ayat ${vsT(x.S[i][0])}</h2><p style="font-size:17px;line-height:1.45">${esc(vsTxt(x,i))}</p>
    <div class="btns" style="margin:8px 0 12px"><button class="btn sm" data-act="vsPlay1" data-id="${esc(x.id)}" data-i="${i}">▶ Dengar</button><button class="btn sm" data-act="vsEdit" data-id="${esc(x.id)}" data-i="${i}">${IC.edit}Betulkan ejaan</button></div>
    <p class="eyebrow">Masuk video (boleh lebih dari satu)</p><div class="chips">${V.map(v=>`<button class="chip${ks.includes(v.k)?' on':''}" style="--c:${vsCol(v.k)}" data-act="vsTog" data-id="${esc(x.id)}" data-i="${i}" data-x="${v.k}">V${v.k} ${esc((v.title||'').slice(0,22))}</button>`).join('')}</div>
    <div class="btns" style="justify-content:flex-end;margin-top:14px"><button class="btn" data-act="closeModal">Tutup</button></div>`)};
/* ayat baru masuk ikut urutan asal kalau video tu memang berurutan, kalau tak di hujung */
function vsInsert(ids,i){const sorted=ids.every((v,k)=>!k||v>ids[k-1]);if(!sorted)return ids.concat([i]);const a=ids.slice();let k=a.findIndex(v=>v>i);if(k<0)k=a.length;a.splice(k,0,i);return a}
A.vsTog=el=>{const x=vsX(el),i=+el.dataset.i,k=+el.dataset.x;const V=(x.V||[]).map(v=>v.k!==k?v:Object.assign({},v,{ids:v.ids.includes(i)?v.ids.filter(j=>j!==i):vsInsert(v.ids,i)}));vsSave(x,{V});closeModal();A.vsTap({dataset:{id:x.id,i}})};
A.vsMove=el=>{const x=vsX(el),k=+el.dataset.x,j=+el.dataset.i,dd=+el.dataset.d;const V=(x.V||[]).map(v=>{if(v.k!==k)return v;const a=v.ids.slice(),t=j+dd;if(t<0||t>=a.length)return v;[a[j],a[t]]=[a[t],a[j]];return Object.assign({},v,{ids:a})});vsSave(x,{V})};
A.vsRm=el=>{const x=vsX(el),k=+el.dataset.x,j=+el.dataset.i;vsSave(x,{V:(x.V||[]).map(v=>v.k!==k?v:Object.assign({},v,{ids:v.ids.filter((_,n)=>n!==j)}))})};
A.vsAddV=el=>{const x=vsX(el),k=(x.V||[]).reduce((m,v)=>Math.max(m,v.k),0)+1;vsSave(x,{V:(x.V||[]).concat([{k,title:'Video '+k,ids:[],why:''}])});ui.vsV=Object.assign({},ui.vsV,{[x.id]:k});render(true)};
A.vsDelV=el=>{const x=vsX(el),k=+el.dataset.x;confirmBox('Buang V'+k+' dari pecahan? Ayat kekal dalam senarai.',()=>{vsSave(x,{V:(x.V||[]).filter(v=>v.k!==k)});ui.vsV=Object.assign({},ui.vsV,{[x.id]:0});closeModal()},'Ya, buang')};
A.vsEdit=el=>{const x=vsX(el),i=+el.dataset.i;closeModal();ui.vsEd={id:x.id,i,t:null};render(true);
  const t=$('#vsE');if(t){t.focus({preventScroll:true});const n=t.value.length;t.setSelectionRange(n,n);vsGrow(t);t.closest('.vsr').scrollIntoView({block:'center',behavior:'smooth'})}};
function vsGrow(t){t.style.height='auto';t.style.height=t.scrollHeight+2+'px'}
document.addEventListener('input',e=>{if(e.target.id==='vsE'&&ui.vsEd){ui.vsEd.t=e.target.value;vsGrow(e.target)}});
A.vsEditX=()=>{ui.vsEd=null;render(true)};
A.vsEditSave=el=>{const x=vsX(el),i=+el.dataset.i,e=$('#vsE'),t=(e?e.value:(ui.vsEd&&ui.vsEd.t)||'').replace(/\s+/g,' ').trim(),fx=Object.assign({},x.fx);ui.vsEd=null;if(!t||t===x.S[i][2])delete fx[i];else fx[i]=t;vsSave(x,{fx});render(true)};
function vsApplySug(x,list){const fx=Object.assign({},x.fx);let n=0;
  list.forEach(s=>{const re=new RegExp('(^|[^\\p{L}\\p{N}])'+s.from.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![\\p{L}\\p{N}])','giu');
    (x.S||[]).forEach((_,i)=>{const t=fx[i]!=null?fx[i]:x.S[i][2];const r=t.replace(re,(m,p)=>p+s.to);if(r!==t){fx[i]=r;n++}})});
  const key=s=>s.from+'→'+s.to,gone=new Set(list.map(key));vsSave(x,{fx,sug:(x.sug||[]).filter(s=>!gone.has(key(s)))});return n}
A.vsSug=el=>{const n=vsApplySug(vsX(el),[{from:el.dataset.f,to:el.dataset.t}]);toast(n?'Dibetulkan di '+n+' ayat':'Perkataan tu dah tiada')};
A.vsSugX=el=>{const x=vsX(el);vsSave(x,{sug:(x.sug||[]).filter(s=>!(s.from===el.dataset.f&&s.to===el.dataset.t))})};
A.vsSugAll=el=>{const x=vsX(el),seen={},l=[];(x.sug||[]).forEach(s=>{const k=s.from+'→'+s.to;if(!seen[k]){seen[k]=1;l.push(s)}});const n=vsApplySug(x,l);toast('Dibetulkan di '+n+' ayat')};
A.vsReplan=el=>{const x=vsX(el);
  modal(`<h2>Cadang semula?</h2><p class="meta">Claude baca semua ayat sekali lagi dan susun pecahan baru. Pecahan sekarang diganti. Guna usage Claude dalam Mac mini (±15–20k token, kebanyakannya cache).</p>
    <label class="f"><span>Nota untuk Claude (pilihan)</span><input class="inp" id="vsN" placeholder="cth: buat 3 video, satu khas pasal harga"></label>
    <div class="btns" style="justify-content:flex-end"><button class="btn" data-act="closeModal">Batal</button><button class="btn solid tab" data-act="vsReplanGo" data-id="${esc(x.id)}">Cadang semula ${tok(18000)}</button></div>`)};
A.vsReplanGo=async el=>{const x=vsX(el),note=($('#vsN')||{}).value||'';closeModal();vsSave(x,{status:'cadang',pct:90,msg:'Claude sedang cadang pecahan',err:''});
  try{await studioCall('job_add',{type:'vo_plan',input:{id:x.id,note}})}catch(e){vsSave(vsDoc(x.id),{status:'semak',err:'Tak dapat hantar ke Mac mini'})}};
A.vsCancel=el=>{const x=vsX(el);if(!x)return;const go=async()=>{closeModal();vsSave(x,{status:(x.bank||[]).length?'siap':'batal'});try{await studioCall('job_add',{type:'vo_sdel',input:{id:x.id}})}catch(e){}};
  if(x.status==='error')go();else confirmBox('Batal pecahan ni? Memo yang diupload dibuang dari Mac mini.',go,'Ya, batal')};
A.vsOk=el=>{const x=vsX(el),d=voAll().find(v=>v.id===x.id)||{};const V=(x.V||[]).filter(v=>v.ids.length);
  if(!V.length){toast('Belum ada video. Tekan + Video');return}
  {const SS=x.S||[],inn=new Set(V.flatMap(v=>v.ids)),miss=SS.map((q,i)=>i).filter(i=>!SS[i][3]&&!inn.has(i));if(miss.length){toast(miss.length+' ayat belum masuk mana-mana video. Semua ayat VO mesti dipakai');return}}
  const bad=V.find(v=>!vsOkLen(vsLen(x,v.ids)));if(bad){toast(`V${bad.k} ${Math.round(vsLen(x,bad.ids))} s. Setiap video mesti 40 s hingga 2 min`);return}
  const f=new Set(),l=new Set();for(const v of V){const a=v.ids[0],b=v.ids[v.ids.length-1];if(f.has(a)||l.has(b)){toast(`V${v.k}: ayat pertama / terakhir sama dengan video lain. Opening dan ending mesti berbeza`);return}f.add(a);l.add(b)}
  const go=async()=>{closeModal();vsStop();vsSave(x,{V,status:'potong',pct:1,msg:'Sedang potong VO',err:''});
    try{await studioCall('job_add',{type:'vo_cut',input:{id:x.id}})}catch(e){vsSave(vsDoc(x.id),{status:'semak',err:'Tak dapat hantar ke Mac mini. Cuba lagi'})}};
  const bw=V.map(v=>v.ids.map(i=>vsBanned(d,vsTxt(x,i))).find(Boolean)).find(Boolean);
  confirmBox(`${bw?'Ada perkataan Jangan sebut ('+bw+'). ':''}Potong ${V.length} video VO (${V.map(v=>Math.round(vsLen(x,v.ids))+' s').join(', ')})?`,go,'Ya, LULUS')};
A.vsBankCopy=el=>{const x=vsDoc(el.dataset.id);const t=(x.bank||[]).map(b=>b.t).join('\n');(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast('Bank ayat disalin')).catch(()=>toast('Tak dapat salin'))};
/* tajuk video: simpan bila keluar dari kotak */
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||!t.dataset.vst)return;const x=vsDoc(t.dataset.vst),k=+t.dataset.x;if(x)vsSave(x,{V:(x.V||[]).map(v=>v.k!==k?v:Object.assign({},v,{title:t.value.trim().slice(0,70)}))})});

/* ---------- dengar ayat (audio pratonton kecil dari Drive EDITOR PWA/_vo, disimpan dalam phone) ---------- */
async function vsAudio(x){const id=x.prev;if(!id)throw new Error('tiada audio');if(VS.url[id])return VS.url[id];
  if(VS.load[id])return VS.load[id];
  VS.load[id]=(async()=>{const key='/vsprev/'+encodeURIComponent(id);let blob=null;
    try{const c=await caches.open('vo-prev');const r=await c.match(key);if(r)blob=await r.blob()}catch(e){}
    if(!blob){const fid=String(id).split('~')[0],parts=[];let start=0,total=1;
      while(start<total){const j=await studioCall('ed_chunk',{id:fid,start,len:6000000});total=j.total||0;const bin=atob(j.b64||'');if(!bin.length)break;
        const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);parts.push(u);start+=u.length;toast('Muat audio '+Math.round(start/Math.max(1,total)*100)+'%')}
      blob=new Blob(parts,{type:'audio/mpeg'});try{const c=await caches.open('vo-prev');await c.put(key,new Response(blob))}catch(e){}}
    return VS.url[id]=URL.createObjectURL(blob)})();
  try{return await VS.load[id]}finally{delete VS.load[id]}}
function vsStop(){if(VS.aud)VS.aud.pause();cancelAnimationFrame(VS.raf);VS.q=[];vsMark(-1)}
function vsMark(i){if(VS.cur>=0){const o=document.getElementById('vsr-'+VS.cur);if(o)o.classList.remove('play')}VS.cur=i;if(i>=0){const n=document.getElementById('vsr-'+i);if(n)n.classList.add('play')}}
async function vsPlayIds(x,ids){vsStop();if(!ids.length)return;let src;try{src=await vsAudio(x)}catch(e){toast('Audio tak dapat dimuat');return}
  if(!VS.aud)VS.aud=new Audio();if(VS.aud.src!==src)VS.aud.src=src;
  VS.q=ids.map(i=>({i,s:Math.max(0,x.S[i][0]-0.05),e:x.S[i][1]+0.08}));
  const next=()=>{const c=VS.q[0];if(!c){vsStop();return}vsMark(c.i);VS.aud.currentTime=c.s};next();
  VS.aud.play().catch(()=>toast('Tak dapat main audio'));
  const loop=()=>{const c=VS.q[0];if(!c)return;if(VS.aud.currentTime>=c.e){VS.q.shift();if(!VS.q.length){vsStop();return}
      const n=VS.q[0];if(Math.abs(n.s-c.e)>0.15){VS.aud.pause();VS.aud.currentTime=n.s;setTimeout(()=>VS.aud.play().catch(()=>{}),VS_GAP*1000)}vsMark(n.i)}
    VS.raf=requestAnimationFrame(loop)};VS.raf=requestAnimationFrame(loop)}
A.vsPlay1=el=>{const x=vsX(el);if(VS.cur===+el.dataset.i&&VS.aud&&!VS.aud.paused){vsStop();return}vsPlayIds(x,[+el.dataset.i])};
A.vsPlayV=el=>{const x=vsX(el),v=(x.V||[]).find(v=>v.k===+el.dataset.x);if(VS.q.length){vsStop();return}if(v)vsPlayIds(x,v.ids)};

/* ---------- Upload Voice Memo ---------- */
function vsPick(cb){const inp=document.createElement('input');inp.type='file';inp.multiple=true;inp.accept='audio/*,.m4a,.mp3,.wav,.aac,.caf,.qta';
  inp.onchange=()=>{const fs=[...inp.files];if(fs.length)cb(fs)};inp.click()}
const vsDurOf=f=>new Promise(res=>{const a=new Audio(),u=URL.createObjectURL(f);let done=false;const end=v=>{if(done)return;done=true;URL.revokeObjectURL(u);res(v)};
  a.preload='metadata';a.onloadedmetadata=()=>end(isFinite(a.duration)?a.duration:0);a.onerror=()=>end(0);setTimeout(()=>end(0),6000);a.src=u});
A.vsUpOpen=el=>{const id=el.dataset.id,d=voAll().find(v=>v.id===id);if(!d)return;const x=vsDoc(id);
  const go=()=>vsPick(async fs=>{fs.sort((a,b)=>(a.lastModified||0)-(b.lastModified||0));closeModal();toast('Baca panjang memo…');
    const durs=await Promise.all(fs.map(vsDurOf));VS.files=fs.map((f,i)=>({f,dur:durs[i]}));VS.fid=id;vsUpModal()});
  if(x&&(x.status==='semak'||vsBusy(x)))confirmBox('Pecahan yang belum LULUS akan diganti dengan memo baru. Teruskan?',go,'Ya, upload baru');else go()};
function vsUpModal(){const L=VS.files||[],tot=L.reduce((a,x)=>a+x.dur,0);
  modal(`<h2>Upload Voice Memo</h2><p class="meta">${L.length>1?'Memo disambung ikut susunan ni. ':''}Mac mini dengar, buang emm dan ayat yang diulang. VO lebih 2 minit dipecah jadi beberapa video.</p>
    <div class="clist">${L.map((x,i)=>`<div class="crow glass"><div class="crt"><b>${i+1}. ${esc(x.f.name)}</b><small>${x.dur?vsT(x.dur):'?'} · ${(x.f.size/1048576).toFixed(1)} MB</small></div>
      <div class="crb">${L.length>1?`<button class="btn icon sm" data-act="vsUpMv" data-i="${i}" data-d="-1" ${i?'':'disabled'} aria-label="Naik">↑</button><button class="btn icon sm" data-act="vsUpMv" data-i="${i}" data-d="1" ${i<L.length-1?'':'disabled'} aria-label="Turun">↓</button>`:''}<button class="btn icon sm bad" data-act="vsUpRm" data-i="${i}" aria-label="Buang">${IC.x}</button></div></div>`).join('')}</div>
    <p style="margin:10px 0 0"><b>Jumlah ${vsT(tot)}</b>${tot>VS_MAX?` <span class="meta">· lebih 2 minit, Claude akan cadang pecahan</span>`:tot&&tot<VS_MIN?' <span style="color:var(--bad)">· bawah 40 saat</span>':''}</p>
    <div class="btns" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-act="closeModal">Batal</button><button class="btn solid tab" data-act="vsUpGo" ${L.length?'':'disabled'}>${IC.up}Upload</button></div>`)}
A.vsUpMv=el=>{const L=VS.files,i=+el.dataset.i,t=i+(+el.dataset.d);[L[i],L[t]]=[L[t],L[i]];vsUpModal()};
A.vsUpRm=el=>{VS.files.splice(+el.dataset.i,1);vsUpModal()};
const vsFail=(id,e)=>save('vosplit',Object.assign({},vsDoc(id)||{id},{status:'error',pct:0,msg:'',err:'Tak dapat hantar ke Mac mini: '+String((e&&(e.message||e.code))||'semak internet').slice(0,90)}));   /* 13 Dis: kad tak lagi sangkut pada 2% */
A.vsUpGo=async()=>{const id=VS.fid,L=(VS.files||[]).slice();if(!L.length)return;closeModal();VS.files=null;
  const d=voAll().find(v=>v.id===id);if(d)voEnsure(d);
  const up=[];let put=0;wakeOn();
  try{for(let k=0;k<L.length;k++){const f=L[k].f;VS.up[id]={i:k+1,n:L.length,name:f.name,pct:0};render();
      const s=await studioCall('ustart',{origin:location.origin,name:'VOMEMO-'+id+'-'+(k+1)+'-'+f.name,mime:f.type||'audio/mp4',size:f.size});
      if(!s.direct)throw new Error('Drive tak benarkan upload terus');
      const CH=16*1048576;let pos=0,fid=null,tries=0;
      const pct=b=>{const v=Math.min(100,Math.round((k+b/f.size)/L.length*100));if(v!==VS.up[id].pct){VS.up[id].pct=v;render()}};
      while(pos<f.size&&!fid){try{const r=await fuPut(s.url,f.slice(pos,pos+CH),pos,f.size,l=>pct(pos+l));if(r.id)fid=r.id;else pos=r.next;tries=0}
        catch(e){if(++tries>3)throw e;await new Promise(r=>setTimeout(r,2000*tries));try{const q=await fuPut(s.url,null,0,f.size);if(q.id)fid=q.id;else if(q.next!=null)pos=q.next}catch(_){}}}
      if(!fid)throw new Error('Drive tak bagi id fail');up.push({id:fid,name:f.name})}
    /* 17 Dis (Mira): simpan dulu, Mac mini dengar hanya bila Done */
    const cur=vsDoc(id),old=vsHold(cur)?cur:{},add=up.map((u,i)=>({id:u.id,name:u.name,dur:Math.round((L[i].dur||0)*10)/10}));
    save('vosplit',Object.assign({id,bank:(cur&&cur.bank)||[]},old,{status:'kumpul',hold:(old.hold||[]).concat(add.map((a,i)=>({k:'u'+Date.now()+i,name:a.name,dur:a.dur}))),air:old.air||0,err:'',msg:'',S:[],V:[]}));put=1;
    await studioCall('job_add',{type:'air_wait',input:{vo:id,add}});toast('VO saved. Press Done when all VO is in')}
  catch(e){if(put)vsFail(id,e);toast('Upload tak jadi: '+String((e&&e.message)||'semak internet').slice(0,80));up.forEach(u=>studioCall('dtrash',{id:u.id}).catch(()=>{}))}
  finally{delete VS.up[id];if(!Object.keys(VS.up).length&&!VR.on)wakeOff();render()}};
/* ---------- AirDrop Voice Memo ke Mac mini (5 Dis 2026, Mira: "upload vo tak ada option air drop ke mac mini") ----------
   Butang AirDrop dalam kad VO -> doc vosplit status 'airwait' {until, ack, at} + job air_wait {vo:id, t0, take?} -> Mac mini
   (mac-mini/airdrop.py _vo_tick) tunggu 30 minit fail audio AirDrop (m4a / mp3 / wav / aac / caf), terus vo_memo yang sama macam
   Upload (tiada Drive). Memo AirDrop yang sampai tanpa kad VO menunggu = sync/airvo {files:[{name,size,at}]} -> pilihan "Guna". */
const vsAirPend=()=>((S.sync.airvo||{}).files)||[];
const vsAirWait=x=>!!x&&x.status==='airwait'&&Date.now()<(x.until||0);
const vsAgo=t=>{const m=Math.round((Date.now()-t)/6e4);return m<2?'baru tadi':m<60?m+' minit lepas':m<1440?Math.round(m/60)+' jam lepas':Math.round(m/1440)+' hari lepas'};
A.vsAirOpen=el=>{const id=el.dataset.id,d=voAll().find(v=>v.id===id);if(!d)return;const x=vsDoc(id);
  const go=()=>{const L=vsAirPend();if(!L.length){vsAirGo(id,[]);return}
    modal(`<h2>AirDrop ke Mac mini</h2><p class="meta">Memo ni dah sampai di Mac mini. Tekan Guna, atau AirDrop memo baru.</p>
      <div class="clist">${L.map(f=>`<div class="crow glass"><div class="crt" style="min-width:0"><b style="overflow-wrap:anywhere">${esc(f.name)}</b><small>${((f.size||0)/1048576).toFixed(1)} MB · sampai ${vsAgo(f.at)}</small></div><div class="crb"><button class="btn sm solid tab" data-act="vsAirTake" data-id="${esc(id)}" data-x="${esc(f.name)}">Guna</button></div></div>`).join('')}</div>
      <div class="btns" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-act="closeModal">Batal</button><button class="btn solid tab" data-act="vsAirNew" data-id="${esc(id)}">${IC.next}AirDrop memo baru</button></div>`)};
  if(x&&(x.status==='semak'||vsBusy(x)))confirmBox('Pecahan yang belum LULUS akan diganti dengan memo baru. Teruskan?',go,'Ya, memo baru');else go()};
A.vsAirTake=el=>{const n=el.dataset.x;if(n)vsAirGo(el.dataset.id,[n])};
A.vsAirNew=el=>vsAirGo(el.dataset.id,[]);
async function vsAirGo(id,take,force){closeModal();const now=Date.now();
  /* 17 Dis (Mira): VO lain yang dah ada memo ditutup sendiri oleh Mac mini; yang belum terima apa-apa = tanya dulu */
  const o=!force&&S.vosplit.find(x=>x.id!==id&&vsAirWait(x));
  if(o){confirmBox('"'+vsNm(o.id)+'" is still waiting for AirDrop and nothing has arrived. Close it and AirDrop to "'+vsNm(id)+'"?',()=>vsAirGo(id,take,1),'Yes, switch');return}
  if(force)S.vosplit.filter(x=>x.id!==id&&vsAirWait(x)).forEach(x=>save('vosplit',Object.assign({},x,{status:'batal',msg:''})));
  const d=voAll().find(v=>v.id===id);if(d)voEnsure(d);
  const cur=vsDoc(id);
  save('vosplit',vsHold(cur)?Object.assign({},cur,{air:now+30*60000,at:now,ack:0}):Object.assign({id,bank:(cur&&cur.bank)||[]},{status:'airwait',until:now+30*60000,ack:0,at:now,msg:take.length?'Mac mini ambil memo yang dah sampai':'',err:'',S:[],V:[]}));
  if(take.length)S.sync.airvo={files:vsAirPend().filter(f=>!take.includes(f.name))};render();
  try{await studioCall('job_add',{type:'air_wait',input:{vo:id,t0:now,take,force:force?1:0}});
    toast(take.length?'Mac mini sedang ambil memo':'Tunggu "Mac mini sedia", kemudian AirDrop memo dari Voice Memos')}
  catch(e){save('vosplit',Object.assign({},vsDoc(id),{status:'error',err:'Mac mini tak jawab: '+String((e&&(e.message||e.code))||'semak internet').slice(0,70)}));toast('Mac mini tak jawab')}}
A.vsAirCancel=async el=>{const id=el.dataset.id,x=vsDoc(id);if(x)save('vosplit',Object.assign({},x,vsHold(x)&&(x.hold||[]).length?{air:0}:{status:'batal',msg:''}));render();
  try{await studioCall('job_add',{type:'air_wait',input:{vo:id,cancel:true}})}catch(e){}};
/* 5 Dis 2026: VO yang Mira letak terus dalam folder projek -> vo_memo {folder:{stage,name,file}} (vo_split.py: fail asal kekal, tiada Trash) */
A.vsFolderGo=async el=>{const id=el.dataset.id,f=el.dataset.x,d=voAll().find(v=>v.id===id);if(!d||!f)return;voEnsure(d);
  save('vosplit',Object.assign({id,bank:((vsDoc(id)||{}).bank)||[]},{status:'dengar',pct:2,msg:'Hantar ke Mac mini',err:'',S:[],V:[]}));
  toast('Hantar VO dalam folder ke Mac mini');
  try{await studioJob('vo_memo',{id,folder:{stage:d.folder,name:d.sub,file:f}},3*60000)}   /* Codex 5 Dis: tunggu jawapan, ralat fail (dah dialih) sampai ke kad */
  catch(e){if(e&&e.code==='timeout')return;save('vosplit',Object.assign({},vsDoc(id),{status:'error',err:'Mac mini tak dapat baca VO: '+String((e&&(e.message||e.code))||'semak internet').slice(0,90)}))}};
/* VO yang dah dirakam tapi lebih 2 minit: pecah juga (fail asal ke Trash lepas LULUS) */
A.vsFromV=el=>{const id=el.dataset.id,n=+el.dataset.x;confirmBox('Pecah VO '+n+' jadi beberapa video? Lepas LULUS, fail VO '+n+' asal masuk Trash Mac.',async()=>{closeModal();
  save('vosplit',Object.assign({id,bank:((vsDoc(id)||{}).bank)||[]},{status:'dengar',pct:2,msg:'Hantar ke Mac mini',err:'',S:[],V:[]}));
  try{await studioCall('job_add',{type:'vo_memo',input:{id,fromN:n}})}catch(e){vsFail(id,e);toast('Tak dapat hantar ke Mac mini')}},'Ya, pecah')};

/* ---------- VO disimpan dulu, dengar bila Done (17 Dis 2026, Mira: "Bila aku dah settle upload VO dan tekan done, baru mac mini dengar") ----------
   Doc vosplit status 'kumpul' {hold:[{k,name,dur}], air: AirDrop terbuka sampai (ms), 0 = tutup}; Mac mini (airdrop.py) satu-satunya penulis hold
   (Studio tulis sementara supaya skrin terus berubah). Done = job air_wait {vo,go} -> Mac mini dengar, beratur satu demi satu (status dengar + q).
   Close AirDrop = AirDrop bebas untuk projek / footage lain, memo kekal. Remove = memo ke Trash Mac. */
const vsHold=x=>!!x&&x.status==='kumpul';
const vsAirOn=x=>!!x&&(vsAirWait(x)||(vsHold(x)&&Date.now()<(x.air||0)));
const vsHoldAll=()=>S.vosplit.filter(x=>vsHold(x)&&(x.hold||[]).length);
const vsNm=id=>{let d=null;try{d=voAll().find(v=>v.id===id)}catch(e){}return String((d&&(d.sub||d.title))||id).slice(0,40)};
function vsHoldBody(x){const H=x.hold||[],id=esc(x.id),tot=H.reduce((a,h)=>a+(+h.dur||0),0),on=vsAirOn(x);
  return `<div class="vshl">${H.map((h,i)=>`<div class="vshr"><span class="vshn">${esc(h.name)}</span><span class="vsht">${h.dur?vsT(h.dur):''}</span>${H.length>1?`<button type="button" class="vshm" data-act="vsHMv" data-id="${id}" data-i="${i}" data-d="-1" ${i?'':'disabled'} aria-label="Move up">↑</button>`:''}<button type="button" class="airx" data-act="vsHRm" data-id="${id}" data-x="${esc(h.k)}">Remove</button></div>`).join('')}</div>
    <p class="meta" style="margin:6px 0 0">${H.length>1?'Total '+vsT(tot)+', joined in this order. ':''}${on?'AirDrop is still open for this project. ':''}${tot>VS_MAX?'Over 2 min: Claude suggests the split (uses tokens).':''}</p>
    <div class="btns vshb"><button class="btn sm solid tab" data-act="vsDone" data-id="${id}">Done</button>${on?`<button class="btn sm" data-act="vsAirCancel" data-id="${id}">Close AirDrop</button>`:''}<button class="btn sm" data-act="vsMore" data-id="${id}">Add VO</button></div>`}
A.vsMore=el=>{const id=esc(el.dataset.id),o=(a,ic,t,s)=>`<button type="button" class="fuo" data-act="${a}" data-id="${id}"><i>${ic}</i><span><b>${t}</b><small>${s}</small></span></button>`;
  modal(`<h2>Add another VO</h2><p class="meta">It joins the VO already saved. The Mac mini listens only after you press Done.</p><div class="fuos">${o('vsAirOpen',IC.next,'AirDrop to Mac mini','From Voice Memos.')}${o('vsUpOpen',IC.up,'Choose a file on this iPhone','Save the memo to Files first.')}</div><div class="btns" style="justify-content:flex-end"><button class="btn" data-act="closeModal">Close</button></div>`)};
A.vsDone=async el=>{const id=el.dataset.id,x=vsDoc(id);if(!vsHold(x)||!(x.hold||[]).length)return;
  save('vosplit',Object.assign({},x,{status:'dengar',pct:1,q:1,msg:'Hantar ke Mac mini',air:0}));render();
  try{await studioCall('job_add',{type:'air_wait',input:{vo:id,go:1}});if(!el.dataset.all)toast('Mac mini will listen now. You can close Studio')}
  catch(e){save('vosplit',x);render();toast('Mac mini did not answer')}};
A.vsDoneAll=async()=>{const L=vsHoldAll();for(const x of L)await A.vsDone({dataset:{id:x.id,all:1}});toast('Mac mini will listen to '+L.length+' VO, one by one')};
A.vsHRm=el=>{const id=el.dataset.id,k=el.dataset.x,x=vsDoc(id);if(!x)return;const h=(x.hold||[]).find(h=>h.k===k);
  confirmBox('Remove "'+((h&&h.name)||'memo')+'"? It goes to the Mac mini Trash.',async()=>{closeModal();const H=(x.hold||[]).filter(h=>h.k!==k);
    save('vosplit',Object.assign({},x,H.length||vsAirOn(x)?{hold:H}:{hold:H,status:'batal'}));render();
    try{await studioCall('job_add',{type:'air_wait',input:{vo:id,rm:k}})}catch(e){toast('Mac mini did not answer')}},'Remove')};
A.vsHMv=el=>{const id=el.dataset.id,x=vsDoc(id);if(!x)return;const H=(x.hold||[]).slice(),i=+el.dataset.i,t=i+(+el.dataset.d);if(!H[t])return;[H[i],H[t]]=[H[t],H[i]];
  save('vosplit',Object.assign({},x,{hold:H}));render();studioCall('job_add',{type:'air_wait',input:{vo:id,order:H.map(h=>h.k)}}).catch(()=>toast('Mac mini did not answer'))};

/* ---------- Kamus ejaan (vosplit/_kamus) ---------- */
A.vsKamus=()=>{const k=vsDoc('_kamus'),P=(k&&k.pairs)||[];
  modal(`<h2>Kamus ejaan</h2><p class="meta">Mac mini betulkan perkataan ni sendiri dalam setiap memo baru. Perkataan yang kau betulkan dalam Pecahan masuk sini sendiri.</p>
    <div class="clist" style="max-height:45vh;overflow:auto">${P.map((p,i)=>`<div class="crow glass"><div class="crt"><b><s style="opacity:.55;font-weight:400">${esc(p[0])}</s> → ${esc(p[1])}</b></div><div class="crb"><button class="btn icon sm bad" data-act="vsKDel" data-i="${i}" aria-label="Buang">${IC.x}</button></div></div>`).join('')||'<div class="empty">Kosong lagi.</div>'}</div>
    <div class="rowh" style="gap:6px;margin-top:10px"><input class="inp" id="vsKa" placeholder="salah" style="flex:1"><input class="inp" id="vsKb" placeholder="betul" style="flex:1"><button class="btn solid tab" data-act="vsKAdd">${IC.plus}</button></div>
    <div class="btns" style="justify-content:flex-end;margin-top:10px"><button class="btn" data-act="closeModal">Tutup</button></div>`)};
function vsKSave(P){save('vosplit',Object.assign({},vsDoc('_kamus')||{id:'_kamus'},{pairs:P}),true);A.vsKamus()}
A.vsKAdd=()=>{const a=$('#vsKa').value.trim(),b=$('#vsKb').value.trim();if(!a||!b){toast('Isi dua-dua kotak');return}const P=((vsDoc('_kamus')||{}).pairs||[]).filter(p=>p[0].toLowerCase()!==a.toLowerCase());P.push([a.toLowerCase(),b]);vsKSave(P)};
A.vsKDel=el=>{const P=((vsDoc('_kamus')||{}).pairs||[]).slice();P.splice(+el.dataset.i,1);vsKSave(P)};
