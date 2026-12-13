/* ---------- SAMPLE (CONFIRMED PROJECTS): barang review dengan deadline ----------
   TikTok: tarikh akhir post = hari ni + "N days left".
   Shopee: tarikh dalam screenshot = mula; tarikh akhir post = tarikh tu + 14 hari.
   Scan screenshot terus masuk To Shoot. Selesai sendiri bila Published atau bila Posted ditanda dalam Sheet. */
const ymdAdd=(s,d)=>{const t=new Date(s+'T00:00:00');t.setDate(t.getDate()+d);return ymd(t)};
const daysTo=s=>Math.round((new Date(s+'T00:00:00')-new Date(ymd(nowMY())+'T00:00:00'))/DAY);
const dmy=s=>{const t=new Date(s+'T00:00:00');return t.getDate()+' '+BULAN[t.getMonth()]};
function sampleDone(it){const s=it.sample;if(!s)return true;if(s.done||it.stage==='published')return true;
  const R=smpRows(it);return !!R.length&&R.every(r=>r.posted.some(Boolean)||isSettled(r))}
/* 13 Dis 2026: baris Sheet milik satu kad = SEMUA kumpulan sepadan, PRODUCTS dan NON PRODUCT (DDPAI duduk di NON PRODUCT, dulu tak dikira).
   Kad sample: hanya baris yang masuk SELEPAS sample ditambah (sempadan = baris video TERAKHIR setiap tab masa tu, smpMark). Sample lama tiada sempadan NON: guna tarikh post. */
function smpMark(){const sv=sheetView(),mx=t=>sv?Math.max(0,...sv.groups.filter(g=>g.tab===t).flatMap(g=>[g.start].concat(g.rows.map(r=>r.row)))):0;return {sheetRowAtAdd:mx('PRODUCTS'),sheetRowAtAddN:mx('NON')}}
function smpRows(it){const sv=sheetView();if(!sv)return [];const s=it.sample,st=s&&smpStart(it);
  return sv.groups.filter(x=>itMatch(it,x.name)).flatMap(g=>g.rows).filter(r=>!s||(r.tab==='PRODUCTS'?r.row>(s.sheetRowAtAdd||0):s.sheetRowAtAddN!=null?r.row>s.sheetRowAtAddN:!!(r.sch&&r.sch.date)&&r.sch.date>=st))}
/* Countdown ke tarikh akhir post. Mula = tarikh dalam Shopee (deadline +14 hari) atau hari sample ditambah (TikTok).
   5 hari pertama hijau, 5 hari terakhir merah (SHOOT NOW), tengah kuning. */
const smpStart=it=>it.sample.start||it.sample.recvBy||ymd(new Date((it.stageAt&&it.stageAt.toshoot)||it.created||Date.now()));
function samplePlan(it){const s=it.sample;const left=daysTo(s.postBy);const gone=-daysTo(smpStart(it));const verb=it.stage==='toshoot'?'SHOOT':it.stage==='ready'?'POST':'EDIT';
  const col=left<=5?'#C2534F':gone<5?'#4E9B63':'#E3B23C';
  const label=left<0?'Lewat '+(-left)+' hari':left<=5?verb+' NOW':left+' days to '+verb;
  return {left,col,label,verb}}
const smpPlat=p=>p==='shopee'?'Shopee':p==='whatsapp'?'WhatsApp':'TikTok';
/* Lencana: nombor besar + label, tarikh akhir post di bawah (tekan untuk ubah) */
/* 4 Dis 2026 (Mira): deadline sample dikira SELESAI bila sekurang-kurangnya SATU video produk tu dah post (mana-mana platform) atau Settled.
   Video lain dalam batch ikut jadual biasa, tak masuk To Do / senarai lewat. sampleDone (semua video post) TAK diubah: penjadual dan simpan footage guna itu. */
function smpMet(it){const s=it.sample;if(!s)return true;if(s.done)return true;const sv=sheetView();if(!sv)return it.stage==='published';
  const rows=smpRows(it);
  if(rows.some(r=>r.posted.some(Boolean)||isSettled(r)))return true;
  /* stage 'published' (autoSheet pindah bila video muncul dalam Sheet, belum tentu post): selesai hanya kalau tiada baris Sheet untuk disemak */
  return it.stage==='published'&&!rows.length}
function smpBadge(it){if(smpMet(it))return `<div class="smpb" style="--pc:var(--ok)"><span class="pill smpp">✓ Deadline selesai</span><span class="smpd" style="cursor:default;text-decoration:none">Satu video dah post</span></div>`;const p=samplePlan(it);return `<div class="smpb" style="--pc:${p.col}"><span class="pill smpp"><b>${Math.max(p.left,0)}</b>${esc(p.label.replace(/^\d+ /,''))}</span><button class="smpd" data-act="smpEdit" data-id="${it.id}">Akhir post ${dmy(it.sample.postBy)}</button></div>`}
/* Baris gambar listing: thumbnail kecil + butang tambah (auto simpan ke R1. PRODUCT LISTING) */
function smpListing(it){const l=it.listing||{};const busy=ui.lsUp&&ui.lsUp[it.id];const lk=it.shopee||it.tiktok;const air=lsAirOn(it.id);
  if(l.due&&!air)setTimeout(()=>lsDue(it.id),0);
  const st=busy||air?' st-run':l.n?' st-done':'';
  return `<button class="btn sm${st}" data-act="lsAdd" data-id="${it.id}"${busy?' disabled':''}>${busy?'<i class="spin"></i>'+esc(busy):air?'<i class="spin"></i>AirDrop'+(air.done?' · '+air.done:''):(l.n?IC.check+l.n+' gambar':IC.up+'Gambar listing')}</button><button class="btn sm${lk?' st-done':''}" data-act="smpLink" data-id="${it.id}">${lk?IC.check+'Link':'+ Link'}</button>`}
/* Butang Nota berwarna: kelabu = belum, kuning = sedang buat, hijau = siap */
/* 29 Nov: nota = kerja Mac mini dengan % sebenar (jobGo, kunci 'nota:<item>'), Menunggu giliran bila beratur, kotak merah + Cuba lagi bila gagal */
function notaBtn(it,act){const k='nota:'+it.id,run=jbOf(k)||(ui.notaUp&&ui.notaUp[it.id]);const done=it.nota||it.productId;
  if(run)return (jbOf(k)?jbBtn(k,'Nota'):`<button class="btn sm st-run" disabled><i class="spin"></i>${esc(run)}</button>`)+(typeof isJob==='function'&&isJob(it)?'':jbWait(k));
  return `<button class="btn sm${done?' st-done':''}" data-act="${act||'nota'}" data-id="${it.id}">${done?IC.check+'Nota':'Nota'}</button>${done?'':tok(TOK.nota,'Claude baca gambar listing dan tulis nota, kemudian skrip')}${done?'':jbFail(k,'Nota gagal','smpNotaBtn',it.id)}`}
function sampleBlock(it){if(!it.sample||sampleDone(it))return '';
  return `<div class="rowh" style="align-items:center;margin-top:10px;border-top:1px solid var(--line);padding-top:10px"><span class="meta">Sample ${smpPlat(it.sample.plat)}</span>${smpBadge(it)}</div>`}
const activeSamples=()=>S.items.filter(it=>it.sample&&!sampleDone(it)).sort((a,b)=>a.sample.postBy.localeCompare(b.sample.postBy));
/* Kad Home: CONFIRMED PROJECTS, 4 paling dekat */
/* Tambah: screenshot terus masuk To Shoot (Mac mini baca teks, percuma) atau isi sendiri */
A.smpAdd=()=>{ui.smp={rows:[],busy:false};smpModal()};
function smpModal(){const m=ui.smp;const today=ymd(nowMY());
  modal(`<h2>Tambah sample</h2>
   <div class="btns" style="gap:8px"><button class="btn solid tab" data-act="smpShot"${m.busy?' disabled':''}>${IC.up}${m.busy?esc(m.busy):'Dari screenshot'}</button><button class="btn" data-act="smpRow">${IC.plus}Isi sendiri</button></div>
   <p class="meta" style="margin:8px 0 0">Screenshot senarai sample TikTok / Shopee (dibaca percuma), atau screenshot chat kedai / WhatsApp (Mac mini baca harga, tugasan dan deadline). Terus masuk To Shoot.</p>
   ${m.rows.length?`<div class="list" style="margin-top:14px">${m.rows.map((r,i)=>`<div class="card glass" style="padding:12px">
     <label class="f" style="margin:0 0 8px"><span>Nama produk</span><input class="inp" data-smp="${i}|name" value="${esc(r.name)}"></label>
     <div class="btns" style="gap:6px;margin-bottom:8px">${['tiktok','shopee'].map(p=>`<button class="btn sm ${r.plat===p?'solid tab':''}" data-act="smpPlat" data-x="${i}|${p}">${smpPlat(p)}</button>`).join('')}<button class="btn icon sm bad" data-act="smpRm" data-x="${i}" aria-label="Buang">${IC.trash}</button></div>
     <div class="row2" style="grid-template-columns:1fr 110px"><label class="f" style="margin:0"><span>${r.plat==='shopee'?'Tarikh dalam Shopee (+14 hari)':'Hari akhir post'}</span><input type="date" class="inp" data-smp="${i}|date" value="${esc(r.date||today)}"></label><label class="f" style="margin:0"><span>Harga RM</span><input class="inp" data-smp="${i}|price" value="${esc(r.price||'')}" placeholder="89" inputmode="decimal"></label></div></div>`).join('')}</div>
     <div class="btns" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-act="closeModal">Batal</button><button class="btn solid tab" data-act="smpSave">${IC.check}Tambah ${m.rows.length} sample</button></div>`:''}`,TAB['to-shoot'].c)}
document.addEventListener('input',e=>{const el=e.target;if(!el.dataset||!el.dataset.smp||!ui.smp)return;const [i,k]=el.dataset.smp.split('|');const r=ui.smp.rows[+i];if(r)r[k]=el.value});
A.smpRow=()=>{ui.smp.rows.push({name:'',plat:'tiktok',date:ymdAdd(ymd(nowMY()),7)});smpModal()};
A.smpRm=el=>{ui.smp.rows.splice(+el.dataset.x,1);smpModal()};
A.smpPlat=el=>{const [i,p]=el.dataset.x.split('|');const r=ui.smp.rows[+i];if(r&&r.plat!==p){r.plat=p}smpModal()};
A.smpShot=()=>{if(!ASSETS){toast('Upload tak tersedia di sini');return}
  pickFile('image/*',async files=>{const fs=files.slice(0,6);if(!fs.length)return;const found=[],ups=[];let k=0;
    for(const f of fs){k++;ui.smp.busy='Mac mini baca gambar '+k+'/'+fs.length+'...';smpModal();
      try{const up=await ASSETS.upload(f);ups.push(up.id);const out=await studioJob('ocr',{file:up.id},2*60000);found.push(...smpParse(out.lines||[]))}
      catch(e){toast('Tak dapat baca '+f.name+'. Semak Mac mini hidup')}}
    /* Bukan senarai sample (contoh chat kedai / WhatsApp): Claude dalam Mac mini baca sebagai chat */
    if(!found.length&&ups.length){ui.smp.busy='Bukan senarai sample, baca sebagai chat...';smpModal();
      try{const x=await chatRead(ups,'');ups.forEach(i=>ASSETS.delete(i).catch(()=>{}));ui.smp.busy=false;closeModal();chatApply(x);return}catch(e){toast('Tak dapat baca chat: '+String((e&&e.message)||'').slice(0,60))}}
    ups.forEach(i=>ASSETS.delete(i).catch(()=>{}));
    ui.smp.busy=false;
    const fresh=found.filter((r,i)=>!S.items.some(it=>it.sample&&nrm(it.title)===nrm(r.name))&&found.findIndex(x=>nrm(x.name)===nrm(r.name))===i);
    const dup=found.length-fresh.length;
    if(!fresh.length){smpModal();toast(found.length?'Semua sample dalam gambar dah ada dalam To Shoot':'Tiada sample dijumpa dalam gambar');return}
    smpAddRows(fresh);closeModal();sgOpenCard();go('to-shoot');toast(fresh.length+' sample masuk To Shoot'+(dup?' · '+dup+' dah ada':''))},true)};
/* Baca baris OCR: TikTok "N days left" + tajuk di kanan gambar; Shopee tarikh dd-mm-yyyy (mula) + tajuk di atasnya */
function smpParse(lines){const out=[];const today=ymd(nowMY());const L=lines.map(l=>({t:String(l.t||'').trim(),x:+l.x||0,y:+l.y||0})).filter(l=>l.t);
  const isTitle=l=>l.x>=0.22&&l.t.length>=12&&!/^(earn|rm\s?\d|rm0|needs content|get inspired|create|received|to receive|please confirm|managed by|\d+\s*days? left|×|x\s?\d)/i.test(l.t)&&!/days? left|fulfil+ment|quota|sample|refundable|official store|%|^to (receive|ship|publish|approve)/i.test(l.t);
  const clean=t=>t.replace(/\s*(\.{3}|…)\s*$/,'').replace(/^[\[【]([^\]】]+)[\]】]\s*/,'$1 ').replace(/\s*\|\s*$/,'').trim();
  L.forEach((l,i)=>{const m=l.t.match(/(\d+)\s*days?\s*left/i);if(!m)return;const t=L.slice(i+1).find(isTitle);if(t)out.push({name:clean(t.t),plat:'tiktok',date:ymdAdd(today,+m[1])})});
  let prevY=0;L.forEach((l,i)=>{const m=l.t.match(/(\d{2})[-\/.](\d{2})[-\/.](\d{4})/);if(!m)return;const date=`${m[3]}-${m[2]}-${m[1]}`;
    const t=L.filter(x=>x.y>prevY&&x.y<l.y).find(isTitle);prevY=l.y;if(t)out.push({name:clean(t.t),plat:'shopee',date})});
  return out}
function smpAddRows(rows){const mark=smpMark(),today=ymd(nowMY());
  rows.forEach(r=>{const postBy=r.plat==='shopee'?ymdAdd(r.date,14):r.date;
    save('items',{title:String(r.name).trim(),stage:'toshoot',stageAt:{toshoot:Date.now()},noteAt:Date.now(),src:'sample',
      sample:Object.assign({plat:r.plat,postBy,start:r.plat==='shopee'?r.date:today,done:false,price:rmNum(r.price)},mark)},true)})}
const rmNum=v=>{const n=parseFloat(String(v||'').replace(/[^0-9.]/g,''));return isNaN(n)?'':(n%1?n.toFixed(2):String(n))};
A.smpSave=()=>{const rows=ui.smp.rows.filter(r=>String(r.name).trim()&&r.date);if(!rows.length){toast('Isi nama dan tarikh dulu');return}
  smpAddRows(rows);closeModal();render();toast(rows.length+' sample ditambah ke To Shoot')};
A.smpEdit=el=>smpForm(get('items',el.dataset.id));
/* Borang penuh sample: semua butiran boleh diubah. it kosong = sample baru (cth bila Claude tak jumpa maklumat) */
function smpForm(it,pre,title){it=it||{};const s=Object.assign({plat:'shopee',postBy:ymdAdd(ymd(nowMY()),7)},it.sample||{},pre||{});const nm=(pre&&pre.title)||it.title||'';
  ui.smpF={id:it.id||'',plat:s.plat};
  modal(`<h2>${esc(title||(it.id?'Edit sample':'Sample baru'))}</h2>
   <label class="f"><span>Nama produk</span><input class="inp" id="sfT" value="${esc(nm)}" placeholder="cth BOYAMIC 2 Wireless Microphone"></label>
   <div class="row2" style="grid-template-columns:1fr 1fr"><label class="f"><span>Brand</span><input class="inp" id="sfB" value="${esc((pre&&pre.brand)||it.brand||'')}"></label><label class="f"><span>Harga RM</span><input class="inp" id="sfR" value="${esc(s.price||'')}" inputmode="decimal" placeholder="708.10"></label></div>
   <label class="f"><span>Dari mana</span><div class="seg" id="sfP">${['shopee','tiktok','whatsapp'].map(p=>`<button type="button" class="${s.plat===p?'on':''}" data-act="sfPlat" data-x="${p}">${smpPlat(p)}</button>`).join('')}</div></label>
   <div class="row2" style="grid-template-columns:1fr 1fr"><label class="f"><span>Akhir post</span><input type="date" class="inp" id="sfD" value="${esc(s.postBy||'')}"></label><label class="f"><span>Hari selepas terima (0 = tiada)</span><input class="inp" id="sfA" value="${esc(s.afterRecv||0)}" inputmode="numeric"></label></div>
   ${s.afterRecv&&!s.received&&it.id?`<button class="btn sm solid tab" style="margin-bottom:12px" data-act="smpRecv" data-id="${it.id}">${IC.check}Dah terima barang hari ni (akhir post +${s.afterRecv} hari)</button>`:s.received?`<p class="meta" style="margin:-4px 0 12px">Barang diterima ${esc(s.recvAt?dmy(s.recvAt):'')}</p>`:''}
   <label class="f"><span>Tugasan (satu baris satu)</span><textarea class="inp" id="sfK" rows="3" placeholder="Ulasan Shopee 5 bintang (5 gambar + 1 video)">${esc(s.tasks||'')}</textarea></label>
   <label class="f"><span>Kedai / contact</span><input class="inp" id="sfS" value="${esc(s.store||'')}"></label>
   <div class="row2" style="grid-template-columns:1fr 1fr"><label class="f"><span>Link Shopee</span><input class="inp" id="sfLs" value="${esc(it.shopee||'')}" inputmode="url"></label><label class="f"><span>Link TikTok</span><input class="inp" id="sfLt" value="${esc(it.tiktok||'')}" inputmode="url"></label></div>
   <div class="btns" style="justify-content:space-between">${it.id?`<button class="btn sm bad" data-act="sfDel" data-id="${it.id}">${IC.trash}Padam</button>`:'<span></span>'}<div class="btns"><button class="btn" data-act="closeModal">Batal</button><button class="btn solid tab" data-act="sfSave">Simpan</button></div></div>`,TAB['to-shoot'].c)}
A.sfPlat=el=>{ui.smpF.plat=el.dataset.x;document.querySelectorAll('#sfP button').forEach(b=>b.classList.toggle('on',b.dataset.x===el.dataset.x))};
A.sfDel=el=>{const it=get('items',el.dataset.id);confirmBox('Padam sample "'+(it.title||'')+'"?',()=>{del('items',it.id);toast('Dipadam')})};
A.sfSave=()=>{const f=ui.smpF;const v=id=>(($('#'+id)||{}).value||'').trim();const title=v('sfT');if(!title){toast('Isi nama produk');return}
  const postBy=v('sfD')||ymdAdd(ymd(nowMY()),7);const it=f.id?get('items',f.id):null;const sv=sheetView();
  const sample=Object.assign({start:ymd(nowMY()),done:false,received:false},it&&it.sample?it.sample:smpMark(),
    {plat:f.plat,postBy,price:rmNum(v('sfR')),afterRecv:parseInt(v('sfA'),10)||0,tasks:v('sfK'),store:v('sfS')});
  const sh=pickUrl(v('sfLs')),tt=pickUrl(v('sfLt'));
  const o=save('items',Object.assign({},it||{stage:'toshoot',stageAt:{toshoot:Date.now()},noteAt:Date.now(),src:'sample'},{title,brand:v('sfB'),shopee:sh,tiktok:tt,sample}));
  closeModal();toast(it?'Sample dikemas kini':'Sample masuk Shoot, Projects dan Non paid');smpPriceSheet(o);
  const g=sv&&sv.groups.find(x=>x.tab==='PRODUCTS'&&itMatch(o,x.name));if(g&&(sh||tt))itemLinksToSheet(o,g).catch(()=>{})};
/* Deadline dikira dari tarikh terima barang (contoh: 7 hari selepas terima) */
A.smpRecv=el=>{const it=get('items',el.dataset.id);const s=it.sample;const td=ymd(nowMY());closeModal();
  save('items',Object.assign({},it,{sample:Object.assign({},s,{received:true,recvAt:td,start:td,postBy:ymdAdd(td,s.afterRecv||7)})}));toast('Akhir post: '+dmy(ymdAdd(td,s.afterRecv||7)))};
/* Harga sample: simpan dalam kad, dan ke Sheet (JENIS = SAMPLE, HARGA) bila produk dah ada dalam Sheet */
function smpPriceSheet(it){const sv=sheetView();const g=sv&&it&&it.sample&&it.sample.price&&sv.groups.find(x=>x.tab==='PRODUCTS'&&itMatch(it,x.name)&&x.start>(it.sample.sheetRowAtAdd||0));
  if(g&&MCP)rowSave1('PRODUCTS',g.start,[[18,[g.kind||'SAMPLE',it.sample.price]]]).then(()=>toast('Harga disimpan dalam Sheet')).catch(()=>{})}
function smpPriceSave(id,v){const it=get('items',id);if(!it||!it.sample)return;const price=rmNum(v);if(price===(it.sample.price||''))return;
  save('items',Object.assign({},it,{sample:Object.assign({},it.sample,{price})}));toast('Harga disimpan');smpPriceSheet(get('items',id))}
/* Gambar listing: upload, Mac mini simpan ke R1. PRODUCT LISTING/<produk>, baca teks (percuma), kemudian nota auto.
   29 Nov 2026 (Mira: upload dari kad gagal): pilih Upload dari phone ATAU AirDrop ke Mac mini (airdrop.py, job air_wait {listing}).
   Upload kini kecilkan gambar dalam phone dulu (1600 px JPEG) supaya hantaran ke Apps Script kecil. */
A.lsAdd=el=>{const id=el.dataset.id;ui.lsM={id,mode:'air'};modal(lsBody(),TAB['to-shoot'].c)};
/* 29 Nov (Mira): "sebiji macam cara upload footage": pilihan sama gaya kad Footage, tekan terus buka Photos, bar % dalam kad */
function lsBody(){const u=ui.lsM,it=get('items',u.id);if(!it)return '';
  const opt=(m,ic,t,d)=>`<button type="button" class="fuo${u.mode===m?' on':''}" data-act="lsMode" data-id="${m}"><i>${ic}</i><span><b>${t}</b><small>${d}</small></span></button>`;
  return `<h2>Gambar listing</h2><p class="meta">${esc(it.title||'')}</p><div class="fuos">
    ${opt('air',IC.next,'AirDrop ke Mac mini','Paling laju. Di rumah, dekat Mac mini.')}
    ${opt('up',IC.up,'Upload dari iPhone','Di luar rumah. Perlu internet.')}</div>
    <div class="fubody">${u.mode==='air'?`<p class="meta">Masuk R1 / ${esc((it.listing&&it.listing.folder)||it.title)}. Nota dibuat sendiri lepas gambar sampai.</p>
      <div class="btns fub"><button class="btn solid tab" data-act="lsAir" data-id="${it.id}">${IC.up}Buka Photos dan AirDrop</button></div>`
     :`<div class="btns fub"><button class="btn solid tab" data-act="lsUpGo" data-id="${it.id}">${IC.up}Pilih gambar</button></div>`}</div>
    <div class="btns" style="justify-content:flex-end;margin-top:10px"><button class="btn" data-act="closeModal">Tutup</button></div>`}
A.lsMode=el=>{if(!ui.lsM)return;ui.lsM.mode=el.dataset.id;modal(lsBody(),TAB['to-shoot'].c)};
const lsAirOn=id=>{const d=get('footin',id+'-ls');return d&&d.status==='tunggu'&&(d.until||0)>Date.now()?d:null};
A.lsAir=async el=>{const id=el.dataset.id,it=get('items',id);if(!it)return;const old=el.innerHTML;el.disabled=true;el.innerHTML='<i class="spin"></i>Beritahu Mac mini';
  try{const now=Date.now();await studioCall('job_add',{type:'air_wait',input:{listing:1,item:id,name:it.title,folder:(it.listing&&it.listing.folder)||'',t0:now}});
    save('footin',{id:id+'-ls',status:'tunggu',until:now+15*60000,at:now,air:true,ack:0,done:0});closeModal();render();
    if(/iPhone|iPad|iPod/.test(navigator.userAgent))setTimeout(()=>{location.href='photos-redirect://'},700);else toast('Tunggu kad tunjuk "Mac mini sedia", kemudian AirDrop gambar')}
  catch(e){el.disabled=false;el.innerHTML=old;toast('Mac mini tak jawab: '+String((e&&(e.message||e.code))||'semak internet').slice(0,70))}};
/* Bar status dalam kad, sama macam footage: Beritahu Mac mini % > Mac mini sedia (baki minit) > Diterima */
function lsStat(it){const d=get('footin',it.id+'-ls');if(!d)return '';const now=Date.now();
  if(d.status==='tunggu'&&now<(d.until||0)){const left=Math.max(1,Math.ceil((d.until-now)/60000)),age=now-(d.at||0);
    if(!d.ack&&age>40000)return `<div class="stbar" style="--c:var(--bad)"><div class="stt"><span style="color:var(--bad)">Listing: Mac mini belum terima. Jangan AirDrop dulu</span><span><button type="button" class="airx" data-act="lsAirRetry" data-id="${it.id}">Cuba lagi</button> · <button type="button" class="airx" data-act="lsAirStop" data-id="${it.id}">Batal</button></span></div></div>`;
    if(!d.ack)return `<div class="stbar" style="--c:var(--warn)"><div class="stt"><span><i class="spin"></i> Listing: beritahu Mac mini</span><span class="afr-pc" data-t0="${d.at||0}">${Math.min(95,Math.round(age/400))}%</span></div><div class="stg"><i style="width:${Math.min(95,Math.round(age/400))}%"></i></div></div>`;
    const pc=d.recv?Math.min(95,Math.round((d.done||0)/((d.done||0)+d.recv)*100)):Math.max(3,Math.round(left/15*100));
    return `<div class="stbar" style="--c:var(--warn)"><div class="stt"><span><i class="spin"></i> ${d.recv?'Menerima '+d.recv+' gambar listing':'Mac mini sedia · '+(d.done?d.done+' gambar listing masuk':'AirDrop gambar listing sekarang')}</span><span>${d.recv?pc+'%':'baki '+left+' min'} · <button type="button" class="airx" data-act="lsAirStop" data-id="${it.id}">${d.done?'Semua dah sampai':'Batal'}</button></span></div><div class="stg"><i style="width:${pc}%"></i></div></div>`}
  if(d.status==='sedia'&&d.done&&now-(d.at||0)<864e5)return `<div class="stbar" style="--c:var(--ok)"><div class="stt"><span>${IC.check} Listing diterima · ${d.done} gambar</span><span>R1 / ${esc(d.folder||'')}</span></div></div>`;
  if(d.status==='error'&&now-(d.at||0)<864e5)return `<p class="meta" style="color:var(--bad);margin:6px 0 0">AirDrop listing gagal: ${esc(d.msg||'')}</p>`;
  return ''}
A.lsAirRetry=async el=>{const id=el.dataset.id,it=get('items',id),d=get('footin',id+'-ls')||{id:id+'-ls'};
  try{const now=Date.now();await studioCall('job_add',{type:'air_wait',input:{listing:1,item:id,name:it.title,folder:(it.listing&&it.listing.folder)||'',t0:now}});save('footin',Object.assign({},d,{status:'tunggu',at:now,until:now+15*60000,ack:0}));render();toast('Dihantar semula. Tunggu "Mac mini sedia"')}
  catch(e){toast('Mac mini tak jawab')}};
A.lsAirStop=async el=>{const id=el.dataset.id,d=get('footin',id+'-ls')||{id:id+'-ls'};
  try{await studioCall('job_add',{type:'air_wait',input:{listing:1,item:id,cancel:1}});save('footin',Object.assign({},d,{status:d.done?'sedia':'batal',at:Date.now()}));render();toast(d.done?'Diterima · '+d.done+' gambar':'AirDrop dibatalkan')}
  catch(e){toast('Mac mini tak jawab')}};
/* Mac mini tandakan listing.due bila gambar AirDrop masuk: buat nota sekali (kalau belum ada) */
function lsDue(id){ui.lsDueRun=ui.lsDueRun||{};if(ui.lsDueRun[id])return;const it=get('items',id);if(!it||!(it.listing&&it.listing.due))return;ui.lsDueRun[id]=1;
  const l=Object.assign({},it.listing);delete l.due;save('items',Object.assign({},it,{listing:l}));
  toast(l.n+' gambar listing dalam R1 / '+l.folder);if(!it.nota&&!it.productId)smpNota(get('items',id))}
function lsShrink(f){return new Promise(res=>{const u=URL.createObjectURL(f),im=new Image();
  im.onload=()=>{const k=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight));const c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);
    c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>res(b&&b.size<f.size?new File([b],(f.name||'listing').replace(/\.\w+$/,'')+'.jpg',{type:'image/jpeg'}):f),'image/jpeg',0.85)};
  im.onerror=()=>{URL.revokeObjectURL(u);res(f)};im.src=u})}
A.lsUpGo=el=>{closeModal();if(!ASSETS){toast('Upload tak tersedia di sini');return}const id=el.dataset.id;const it0=get('items',id);
  pickFile('image/*',async files=>{const fs=files.filter(f=>f.size<=40*1048576).slice(0,12);if(!fs.length){toast('Gambar terlalu besar');return}ui.lsUp=ui.lsUp||{};const ids=[];let step='upload';
    try{for(let i=0;i<fs.length;i++){ui.lsUp[id]='Upload '+(i+1)+'/'+fs.length;render(true);ids.push((await ASSETS.upload(await lsShrink(fs[i]))).id)}
      step='simpan';ui.lsUp[id]='Simpan ke R1...';render(true);const it=get('items',id)||it0;
      const out=await studioJob('listing_save',{item:id,name:it.title,folder:(it.listing&&it.listing.folder)||'',files:ids,shopee:it.shopee||'',tiktok:it.tiktok||''},5*60000);
      step='kemas kini';const cur=get('items',id)||it;const text=[((cur.listing||{}).text||''),out.text||''].join('\n').trim().slice(0,12000);
      save('items',Object.assign({},cur,{listing:{folder:out.folder,n:out.total,text}}));delete ui.lsUp[id];render(true);toast(out.saved+' gambar disimpan dalam R1 / '+out.folder);
      if(!cur.nota&&!cur.productId)smpNota(get('items',id))}
    catch(e){delete ui.lsUp[id];render(true);toast('Gagal masa '+step+': '+String((e&&(e.message||e.code))||'cuba lagi').slice(0,80))}
    finally{ids.forEach(x=>ASSETS.delete(x).catch(()=>{}))}},true)};
/* Nota: Claude Opus 5.5 (effort low) dalam Mac mini baca gambar listing terus, templat sama macam nota Bath Garden */
async function smpNota(it){if(!window.studioCall||!(it.listing&&it.listing.folder)||jbOf('nota:'+it.id))return;ui.notaUp=ui.notaUp||{};ui.notaUp[it.id]='Hantar…';render(true);
  try{await jobGo('nota:'+it.id,'nota',{item:it.id,folder:it.listing.folder,name:it.title,plat:it.sample?smpPlat(it.sample.plat):'',link:it.shopee||it.tiktok||''},{lab:'Claude tulis nota + skrip'})}
  catch(e){ui.jbErr=ui.jbErr||{};ui.jbErr['nota:'+it.id]={m:'Tak dapat hantar ke Mac mini: '+String((e&&(e.message||e.code))||'semak internet').slice(0,80)}}
  finally{delete ui.notaUp[it.id];render(true)}}
/* nota siap (walaupun app ditutup masa tunggu): worker dah simpan products/<id> dan pautkan item; app salin ke data sendiri */
JB_DONE.nota=(key,r)=>{const id=key.slice(5),it=get('items',id);if(r.product)save('products',r.product);
  if(it&&r.productId&&it.productId!==r.productId){const nx=Object.assign({},it,{productId:r.productId,noteAt:Date.now()});delete nx.nota;save('items',nx)}
  toast('Nota + skrip siap'+(it?' untuk '+it.title:''))};
A.smpNotaBtn=el=>{const it=get('items',el.dataset.id);if(!it)return;if(it.nota||it.productId){A.nota(el);return}if(!(it.listing&&it.listing.n)){toast('Tambah gambar listing dulu, nota dibuat sendiri');return}smpNota(it)};
/* Link produk (Shopee / TikTok): simpan dalam kad + link.txt dalam folder R1. Caption generator terus jumpa link ni. */
A.smpLink=el=>{const it=get('items',el.dataset.id);
  modal(`<h2>Link produk</h2><p class="meta">${esc(it.title)}</p>
   <label class="f"><span>Link Shopee</span><input class="inp" id="lkS" inputmode="url" placeholder="https://s.shopee.com.my/..." value="${esc(it.shopee||'')}"></label>
   <label class="f"><span>Link TikTok</span><input class="inp" id="lkT" inputmode="url" placeholder="https://vt.tiktok.com/..." value="${esc(it.tiktok||'')}"></label>
   <p class="meta">Boleh paste teks share penuh dari app, link diambil sendiri.</p>
   <div class="btns" style="justify-content:flex-end"><button class="btn" data-act="closeModal">Batal</button><button class="btn solid tab" data-act="smpLinkSave" data-id="${it.id}">Simpan</button></div>`,TAB['to-shoot'].c)};
const pickUrl=v=>{const m=String(v||'').match(/https?:\/\/\S+/);return m?m[0].replace(/[)\].,]+$/,''):''};
A.smpLinkSave=el=>{const it=get('items',el.dataset.id);let sh=pickUrl($('#lkS').value),tt=pickUrl($('#lkT').value);
  if(sh&&/tiktok/i.test(sh)&&!tt){tt=sh;sh=''}if(tt&&/shopee|shp\.ee/i.test(tt)&&!sh){sh=tt;tt=''}
  save('items',Object.assign({},it,{shopee:sh,tiktok:tt}));closeModal();toast(sh||tt?'Link disimpan':'Link dibuang');
  const sv=sheetView();const g=sv&&sv.groups.find(x=>x.tab==='PRODUCTS'&&itMatch(it,x.name));if(g&&(sh||tt))itemLinksToSheet(Object.assign({},it,{shopee:sh,tiktok:tt}),g).then(()=>toast('Link disimpan, Sheet dikemas kini')).catch(()=>{});
  if((sh||tt)&&it.listing&&it.listing.folder&&window.studioJob)studioJob('listing_save',{item:it.id,name:it.title,folder:it.listing.folder,files:[],shopee:sh,tiktok:tt},2*60000).catch(()=>{})};
/* CONFIRMED PROJECTS: sample + slider aliran (Nota > Shoot > Storyboard > Editor > To Post > Published), dipadan dengan Sheet */
function confirmedList(sv){const gs=sv?sv.groups.filter(g=>g.tab==='PRODUCTS'):[];
  return activeSamples().map(it=>{const g=gs.find(x=>itMatch(it,x.name))||null;const eds=S.editor.filter(e=>pMatch(e.name,it.title));return {it,g,step:prodDone([it],eds,g,sv)}})}
const tlMini=d=>`<div class="tl tl-mini">${PSTEPS.map((s,i)=>`<div class="s${i<=d?' d':i===d+1?' cur':''}"><i>${i<=d?IC.check:''}</i></div>`).join('')}</div>`;
