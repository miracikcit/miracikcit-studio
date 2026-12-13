/* ---------- PERTAMA & GAMBAR (3 Dis 2026, Mira pilih A1 A2 B1 B2 B3 B4; ganti Footage Sorter) ----------
   Data: koleksi `pertama` (worker mac-mini/pertama.py + gambar.py, 0 token). Mira yang tekan setiap pindah / salin / buang.
   Segmen: Gambar iPhone (A1 muka keluarga + A2 grid bulanan), Peta (B3), Pulangkan PHOTOS (B1), Fail kembar (B2), WORK 2023 (B4). */
const ptDoc=id=>(S.pertama||[]).find(d=>d.id===id)||null;
const ptParts=(base,key)=>(S.pertama||[]).filter(d=>d.part&&d.id.startsWith(base+'-')).sort((a,b)=>a.part-b.part).flatMap(d=>d[key]||[]);
const ptGB=b=>{const g=(+b||0)/1073741824;return g>=1000?(g/1000).toFixed(2)+' TB':g>=10?Math.round(g)+' GB':g>=0.1?g.toFixed(1)+' GB':Math.max(1,Math.round(g*1024))+' MB'};
const ptImg=(id,w)=>'https://lh3.googleusercontent.com/d/'+encodeURIComponent(id)+'=w'+(w||1600);
const ptBusy=d=>d&&['scan','copy','move'].includes(d.status);
const ptProg=d=>ptBusy(d)?`<div style="margin:8px 0">${ldr(d.msg||'Sedang berjalan',d.pct)}</div>`:d&&d.status==='error'?`<p class="meta" style="color:var(--bad);margin:8px 0">${esc(d.msg||'Gagal')}</p>`:'';
const PT_SEGS=[['peta','Map'],['photos','Return PHOTOS'],['kembar','Duplicates'],['w23','WORK 2023']];
const PT_TAG={k:['Keluarga','#C46A86'],w:['Kerja','#5A7FA8'],b:['Buang','#9A8C7A'],s:['Biar','#B8ABA0']};

/* 14 Dis 2026 (Mira, kemas Home): Footage library + kad Storan masuk sini. 4 kumpulan; Footage dan Hard disk ada baris kedua. */
const PT_TOP=[['gambar','iPhone photos'],['footage','Footage'],['hd','Hard disk'],['storage','Storage']];
const ptSub=(L,seg,act)=>`<div class="seg ptsub">${L.map(([k,l])=>`<button type="button" class="${seg===k?'on':''}" data-act="${act}" data-x="${k}">${l}</button>`).join('')}</div>`;
V.pertama=()=>{const q=ui.ptSeg,hd=PT_SEGS.some(s=>s[0]===q),top=hd?'hd':PT_TOP.some(s=>s[0]===q)?q:'gambar',sub=hd?q:'peta';const map=ptDoc('map');
  const disk=map&&map.total?`<span class="pill" style="--pc:var(--ok)">PERTAMA ${Math.round(map.used/map.total*100)}% · ${ptGB(map.used)} / ${ptGB(map.total)}</span>`:'';
  return head('Photos, footage and hard disk',disk)+`<div class="seg pttop">${PT_TOP.map(([k,l])=>`<button type="button" class="${top===k?'on':''}" data-act="ptSeg" data-x="${k}">${l}</button>`).join('')}</div>`+
   (top==='gambar'?ptGambar():top==='footage'?ftLibView():top==='storage'?storeHome():ptSub(PT_SEGS,sub,'ptSeg')+(sub==='peta'?ptPeta():sub==='kembar'?ptKembar():ptPlan(sub)))};
A.ptSeg=el=>{ui.ptSeg=el.dataset.x;render(true)};
A.ptJob=async el=>{const type=el.dataset.j,inp=JSON.parse(el.dataset.inp||'{}'),key=type+(el.dataset.inp||'');if(!window.studioJob){toast('Perlu sambungan Studio');return}
  ui.ptRun=ui.ptRun||{};if(ui.ptRun[key])return;ui.ptRun[key]=1;render();
  try{const r=await studioJob(type,inp,5*60000);toast(r&&r.started===false?'Mac mini sedang buat kerja ni':el.dataset.ok||'Mac mini mula')}
  catch(e){toast(String((e&&(e.message||e.code))||'Mac mini tak jawab').slice(0,120))}finally{delete ui.ptRun[key];render()}};
const ptBtn=(label,type,inp,cls,ok)=>{const s=inp?JSON.stringify(inp):'';const run=ui.ptRun&&ui.ptRun[type+s];
  return `<button class="btn sm${cls?' '+cls:''}" data-act="ptJob" data-j="${type}"${s?` data-inp="${esc(s)}"`:''}${ok?` data-ok="${esc(ok)}"`:''}${run?' disabled':''}>${run?'<i class="spin"></i>':''}${esc(label)}</button>`};

/* ---------- A1 + A2: gambar iPhone ---------- */
function ptGambar(){const ppl=ptDoc('people'),set=ptDoc('gmset')||{},fam=new Set(set.family||[]),idx=ptDoc('gmindex');
  const months=((idx&&idx.months)||[]).map(r=>r[0]);const now=nowMY(),cur=ymd(now).slice(0,7),prev=new Date(now.getFullYear(),now.getMonth()-1,1);
  const pm=prev.getFullYear()+'-'+String(prev.getMonth()+1).padStart(2,'0');[cur,pm].forEach(m=>{if(!months.includes(m))months.push(m)});months.sort().reverse();
  const m=months.includes(ui.gmM)?ui.gmM:(months.find(x=>ptDoc('gm-'+x))||pm);
  const faces=ppl&&ppl.faces||[],cols=ppl&&ppl.cols||6,rows=Math.max(1,Math.ceil(faces.length/cols));
  const face=(f,i)=>`<button type="button" class="ptface${fam.has(f[0])?' on':''}" data-act="gmFam" data-u="${esc(f[0])}" title="${f[1]} gambar"><span style="background-image:url('${ptImg(ppl.sprite,1000)}');background-size:${cols*100}% ${rows*100}%;background-position:${cols>1?(i%cols)/(cols-1)*100:0}% ${rows>1?Math.floor(i/cols)/(rows-1)*100:0}%"></span><b>${fam.has(f[0])?'Keluarga':f[1]+' gambar'}</b></button>`;
  return `<div class="card glass" style="margin-bottom:14px"><div class="rowh"><div><h3>1. Siapa keluarga</h3><p class="meta" style="margin:2px 0 0">Ketik muka keluarga. Gambar yang ada muka ni ditanda Keluarga sendiri setiap bulan.</p></div>${tok(0)}</div>
    ${faces.length?`<div class="ptfaces">${faces.map(face).join('')}</div>`:`<p class="meta">Muka belum dibaca dari Photos.</p>`}
    <div class="btns" style="margin-top:10px">${ptBtn(faces.length?'Baca semula muka':'Baca muka dari Photos','gm_people',null,faces.length?'':'solid tab','Mac mini baca muka dari Photos')}${ui.gmFamDirty?ptBtn('Simpan keluarga','gm_fam',null,'solid tab','Tanda keluarga dikemas kini'):''}</div></div>`+
   `<div class="card glass"><div class="rowh"><div><h3>2. Semak bulan</h3><p class="meta" style="margin:2px 0 0">Ketik gambar untuk tukar tanda, kemudian Salin ke PERTAMA. Gambar dalam Photos tak dipadam.</p></div>${tok(0)}</div>
    <div class="seg" style="margin:10px 0;max-width:100%;overflow-x:auto">${months.slice(0,8).map(x=>`<button type="button" class="${x===m?'on':''}" data-act="gmMonth" data-x="${x}" style="white-space:nowrap">${ptMonthName(x)}</button>`).join('')}</div>
    ${ptMonth(m,fam)}</div>`}
const PT_BLN=['Jan','Feb','Mac','Apr','Mei','Jun','Jul','Ogo','Sep','Okt','Nov','Dis'];
const ptMonthName=m=>PT_BLN[+m.slice(5)-1]+' '+m.slice(0,4);
A.gmMonth=el=>{ui.gmM=el.dataset.x;render()};
A.gmFam=el=>{const d=Object.assign({id:'gmset',family:[]},ptDoc('gmset')||{});const s=new Set(d.family||[]),u=el.dataset.u;s.has(u)?s.delete(u):s.add(u);d.family=[...s];ui.gmFamDirty=1;save('pertama',d)};
function ptTagOf(it,t){return t[it[0]]||(it[2]?'k':'')}
function ptMonth(m,fam){const d=ptDoc('gm-'+m),tg=(ptDoc('gmtag-'+m)||{}).t||{};
  if(!d||!d.items)return (d?ptProg(d):'')+`<p class="meta">${ptMonthName(m)} belum dibina. Mac mini sediakan gambar kecil dari Photos (bulan lepas dibina sendiri setiap 1 hb).</p><div class="btns">${ptBtn('Bina '+ptMonthName(m),'gm_month',{m},'solid tab','Mac mini sediakan gambar kecil')}</div>`;
  const brush=PT_TAG[ui.gmBrush]?ui.gmBrush:'k',cnt={k:0,w:0,b:0,s:0,'':0};d.items.forEach(it=>cnt[ptTagOf(it,tg)]++);
  const cols=d.cols||10,per=100;
  const cell=it=>{const i=it[0],sp=Math.floor(i/per),j=i%per,inSp=Math.min(per,d.n-sp*per),rows=Math.ceil(inSp/cols),t=ptTagOf(it,tg);
    return `<button type="button" class="ptcell${t?' t'+t:''}" data-act="gmTag" data-i="${i}" data-m="${m}" style="background-image:url('${ptImg(d.sprites[sp],1500)}');background-size:${cols*100}% ${rows*100}%;background-position:${(j%cols)/(cols-1)*100}% ${rows>1?Math.floor(j/cols)/(rows-1)*100:0}%">${it[1]==='v'?'<i class="ptv">video</i>':''}${t?`<em style="--tc:${PT_TAG[t][1]}">${PT_TAG[t][0]}</em>`:''}</button>`};
  const cp=d.copied||{};
  return ptProg(d)+`<div class="ptbar"><span class="meta">${d.n} gambar &amp; video · Ketik untuk tanda:</span>${Object.entries(PT_TAG).map(([k,[l,c]])=>`<button type="button" class="ptbr${brush===k?' on':''}" style="--tc:${c}" data-act="gmBrush" data-x="${k}">${l} ${cnt[k]}</button>`).join('')}<span class="meta">Belum ditanda ${cnt['']}</span></div>
    <div class="ptgrid">${d.items.map(cell).join('')}</div>
    <div class="btns" style="margin-top:12px;align-items:center">${ptBtn('Salin '+(cnt.k+cnt.w)+' ke PERTAMA'+(cnt.b?' + '+cnt.b+' ke album Buang':''),'gm_copy',{m},'solid tab','Mac mini mula menyalin')}${tok(0)}
     ${cp.at?`<span class="meta">Dah disalin ${cp.n}${cp.auto?' (auto)':''} · ${new Date(cp.at).toLocaleDateString('ms-MY')}</span>`:''}</div>
    <p class="meta" style="margin-top:8px">Keluarga ke PICTURES/PICS ${m.slice(0,4)}/HARIAN ${m.slice(0,4)}/${m.slice(5)} ${PT_BLN[+m.slice(5)-1].toUpperCase()}. Kerja ke WORK ARCHIVE/WORK ${m.slice(0,4)}/GAMBAR iPHONE. Buang masuk album Photos "Buang (dari Studio)", Mira padam sendiri dalam Photos. Belum ditanda dan Biar tak disalin. Kalau Mira tak tekan Salin, bulan lepas disalin sendiri pada 7 hb (tanda sedia ada).</p>`}
A.gmBrush=el=>{ui.gmBrush=el.dataset.x;render()};
const gmSaveT={};   /* 13 Dis: satu pemasa SETIAP bulan. Dulu dikongsi, jadi tanda bulan lain membatalkan simpanan bulan sebelumnya */
A.gmTag=el=>{const m=el.dataset.m,i=el.dataset.i,d=ptDoc('gm-'+m);if(!d)return;const it=d.items.find(x=>String(x[0])===i);const doc=Object.assign({id:'gmtag-'+m,t:{}},ptDoc('gmtag-'+m)||{});doc.t=Object.assign({},doc.t);
  const brush=PT_TAG[ui.gmBrush]?ui.gmBrush:'k',cur=ptTagOf(it,doc.t),def=it&&it[2]?'k':'';
  if(cur===brush){if(def&&def!==brush)doc.t[i]='s';else delete doc.t[i];if(def===brush)doc.t[i]='s'}else{if(brush===def)delete doc.t[i];else doc.t[i]=brush}
  const k=S.pertama.findIndex(x=>x.id===doc.id);if(k>=0)S.pertama[k]=doc;else S.pertama.push(doc);render();clearTimeout(gmSaveT[m]);gmSaveT[m]=setTimeout(()=>save('pertama',doc,true),1200)};

/* ---------- B3: peta PERTAMA ---------- */
function ptPeta(){const d=ptDoc('map');if(!d||!d.rows)return (d?ptProg(d):'')+`<div class="card glass"><p>Peta belum ada. Mac mini imbas PERTAMA sendiri sejam sekali bila disambung.</p><div class="btns">${ptBtn('Imbas sekarang','pt_scan',null,'solid tab','Mac mini mula imbas PERTAMA')}</div></div>`;
  const q=String(ui.ptQ||'').trim().toLowerCase(),open=ui.ptOpen||(ui.ptOpen={}),top=Math.max(...d.rows.filter(r=>r[1]===1).map(r=>r[2]),1);
  const row=r=>{const [p,dp,b,n,ph,vd,y0,y1]=r,name=p.split('/').pop(),kids=d.rows.some(x=>x[1]===dp+1&&x[0].startsWith(p+'/'));
    return `<div class="ptrow" style="--d:${dp-1}"><button type="button" class="ptrh" ${kids?`data-act="ptOpen" data-p="${esc(p)}"`:''}><span class="ptnm">${kids?(open[p]?'▾ ':'▸ '):''}${esc(name)}</span><span class="ptgb">${ptGB(b)}</span></button>
      <div class="ptmeter"><i style="width:${Math.max(1,Math.round(b/top*100))}%"></i></div><span class="meta">${n} fail${ph?' · '+ph+' gambar':''}${vd?' · '+vd+' video':''}${y0&&y0<9999?' · '+(y0===y1?y0:y0+'–'+y1):''}</span></div>`};
  let list;if(q)list=d.rows.filter(r=>r[0].toLowerCase().includes(q)).slice(0,60);
  else{list=[];const walk=(pre,dp)=>d.rows.filter(r=>r[1]===dp&&(dp===1||r[0].startsWith(pre+'/'))).sort((a,b)=>b[2]-a[2]).forEach(r=>{list.push(r);if(open[r[0]])walk(r[0],dp+1)});walk('',1)}
  return ptProg(d)+`<div class="card glass"><div class="rowh"><div><h3>${ptGB(d.used)} dipakai daripada ${ptGB(d.total)}</h3><p class="meta" style="margin:2px 0 0">${d.files} fail · imbas ${new Date(d.scanned).toLocaleString('ms-MY')}</p></div>${ptBtn('Imbas sekarang','pt_scan',null,'','Mac mini mula imbas PERTAMA')}</div>
   <input class="inp" id="ptQ" data-ptq="1" value="${esc(ui.ptQ||'')}" placeholder="Cari folder, cth Maliq, Raya, 2024" autocomplete="off" style="margin:10px 0">
   <div class="ptlist">${list.map(row).join('')||'<p class="meta">Tiada folder sepadan.</p>'}</div></div>`}
A.ptOpen=el=>{const o=ui.ptOpen||(ui.ptOpen={}),p=el.dataset.p;o[p]=!o[p];render()};
document.addEventListener('input',e=>{if(e.target&&e.target.dataset&&e.target.dataset.ptq){ui.ptQ=e.target.value;clearTimeout(A._ptq);A._ptq=setTimeout(()=>{render();const el=$('#ptQ');if(el){el.focus();el.setSelectionRange(el.value.length,el.value.length)}},350)}});

/* ---------- B2: fail kembar ---------- */
function ptKembar(){const d=ptDoc('dups');
  const intro=`<p class="meta" style="margin:2px 0 0">Mac mini banding ISI setiap fail, bukan nama. Satu salinan setiap kumpulan sentiasa disimpan. Yang dibuang masuk Trash PERTAMA (boleh pulih).</p>`;
  if(!d||d.status!=='siap'&&!d.parts)return `<div class="card glass"><h3>Fail kembar</h3>${intro}${d?ptProg(d):''}<div class="btns" style="margin-top:10px">${ptBtn('Cari fail kembar','pt_dups',null,'solid tab','Mac mini mula cari (boleh ambil masa sejam)')}${tok(0)}</div></div>`;
  const G=ptParts('dups','groups'),keep=ui.ptKeep||(ui.ptKeep={}),skip=ui.ptSkip||(ui.ptSkip={}),lim=ui.ptLim||40;
  let tb=0,tn=0;G.forEach(g=>{if(skip[g[0]])return;tb+=g[1]*(g[2].length-1);tn+=g[2].length-1});
  const grp=g=>{const [id,sz,fs]=g,k=keep[id]||0,off=!!skip[id];
    return `<div class="ptdup${off?' off':''}"><div class="rowh"><b>${ptGB(sz)} × ${fs.length}</b><label class="meta"><input type="checkbox" data-act="ptSkip" data-g="${id}"${off?'':' checked'}> buang salinan</label></div>
     ${fs.map((p,i)=>`<label class="ptf${i===k?' keep':''}"><input type="radio" name="k${id}" data-act="ptKeep" data-g="${id}" data-i="${i}"${i===k?' checked':''}><span>${i===k?'<b>Simpan</b> ':off?'':'<s>Buang</s> '}${esc(p)}</span></label>`).join('')}</div>`};
  return `<div class="card glass"><div class="rowh"><div><h3>${d.groups} kumpulan · boleh jimat ${ptGB(d.save)}</h3>${intro}</div>${ptBtn('Cari semula','pt_dups',null,'','Mac mini mula cari')}</div>${ptProg(d)}
   <div class="ptdups">${G.slice(0,lim).map(grp).join('')}</div>${G.length>lim?`<button class="btn sm" data-act="ptMore">Tunjuk ${Math.min(40,G.length-lim)} lagi</button>`:''}
   <div class="btns" style="margin-top:12px;align-items:center"><button class="btn solid bad" data-act="ptTrash"${tn?'':' disabled'}>Buang ${tn} salinan (${ptGB(tb)}) ke Trash PERTAMA</button>${tok(0)}</div></div>`}
A.ptKeep=el=>{(ui.ptKeep||(ui.ptKeep={}))[el.dataset.g]=+el.dataset.i;render()};
A.ptSkip=el=>{const s=ui.ptSkip||(ui.ptSkip={});s[el.dataset.g]=!el.checked;render()};
A.ptMore=()=>{ui.ptLim=(ui.ptLim||40)+40;render()};
A.ptTrash=()=>{const G=ptParts('dups','groups'),keep=ui.ptKeep||{},skip=ui.ptSkip||{};const paths=[];
  G.forEach(([id,sz,fs])=>{if(skip[id])return;fs.forEach((p,i)=>{if(i!==(keep[id]||0))paths.push(p)})});if(!paths.length)return;
  confirmBox('Buang '+paths.length+' salinan ke Trash PERTAMA? Satu salinan setiap kumpulan disimpan. Boleh pulih dari Trash selagi Trash belum dikosongkan.',async()=>{
    try{toast('Mac mini sedang buang');const r=await studioJob('pt_trash',{paths},10*60000);toast((r&&r.trashed||0)+' salinan masuk Trash PERTAMA');ui.ptKeep={};ui.ptSkip={}}
    catch(e){toast(String((e&&(e.message||e.code))||'Mac mini tak jawab').slice(0,120))}render()},'Ya, buang')};

/* ---------- B1 + B4: pelan pindah ---------- */
function ptPlan(kind){const d=ptDoc('plan-'+kind),sel=ui.ptSel||(ui.ptSel={});
  const intro=kind==='photos'?'Gambar dalam folder PHOTOS (baki Footage Sorter) dipulangkan ke susunan Mira: peribadi ke PICTURES/PICS <tahun>/HARIAN <tahun>/<bulan>, kerja ke WORK ARCHIVE/WORK <tahun>/GAMBAR iPHONE/<bulan>. Folder PHOTOS hilang bila semua dah dipindah.'
    :'1,657 fail dalam WORK 2023 dikumpul ikut produk oleh Claude (tengok gambar kecil). Semak setiap kumpulan, tick yang betul, kemudian Pindah. Fail duduk dalam WORK 2023/<produk>.';
  if(!d||!d.groups)return `<div class="card glass"><h3>${kind==='photos'?'Pulangkan PHOTOS':'WORK 2023 ikut produk'}</h3><p class="meta">${esc(intro)}</p>${d?ptProg(d):''}
    ${kind==='photos'?`<div class="btns" style="margin-top:10px">${ptBtn('Buat pelan','pt_plan',{kind},'solid tab','Mac mini susun pelan')}${tok(0)}</div>`:`<p class="meta">Pelan sedang disediakan oleh Claude. Ia muncul di sini bila siap.</p>`}</div>`;
  const s=sel[kind]||(sel[kind]={}),pick=d.groups.filter(g=>!g.done&&s[g.id]),busy=ptBusy(d);
  const card=g=>`<div class="card glass ptplan${g.done?' done':''}"><div class="rowh"><label style="display:flex;gap:8px;align-items:flex-start">${g.done?'':`<input type="checkbox" data-act="ptPick" data-k="${kind}" data-g="${esc(g.id)}"${s[g.id]?' checked':''}>`}<span><b>${esc(g.name)}</b><span class="meta" style="display:block">${g.n} fail · ${ptGB(g.bytes)} → ${esc(g.dest)}</span>${g.note?`<span class="meta" style="display:block">${esc(g.note)}</span>`:''}</span></label>
     ${g.done?`<span class="pill" style="--pc:var(--ok)">Dah dipindah</span>`:''}</div>${g.sprite?`<img class="ptstrip" loading="lazy" referrerpolicy="no-referrer" src="${ptImg(g.sprite,1280)}" alt="">`:''}
     ${g.done?`<div class="btns">${ptBtn('Undo','pt_undo',{kind,ids:[g.id]},'','Dipulangkan ke tempat asal')}</div>`:''}</div>`;
  return `<p class="meta" style="margin:0 0 10px">${esc(intro)}</p>${ptProg(d)}<div class="ptplans">${d.groups.map(card).join('')}</div>
   <div class="btns ptsticky" style="align-items:center"><button class="btn sm" data-act="ptPickAll" data-k="${kind}">Tick semua</button><button class="btn solid tab" data-act="ptMove" data-k="${kind}"${pick.length&&!busy?'':' disabled'}>Pindah ${pick.length} kumpulan (${pick.reduce((a,g)=>a+g.n,0)} fail)</button>${tok(0)}</div>`}
A.ptPick=el=>{const s=(ui.ptSel||(ui.ptSel={}))[el.dataset.k]||(ui.ptSel[el.dataset.k]={});s[el.dataset.g]=el.checked;render()};
A.ptPickAll=el=>{const k=el.dataset.k,d=ptDoc('plan-'+k);if(!d)return;const s=(ui.ptSel||(ui.ptSel={}))[k]={};d.groups.forEach(g=>{if(!g.done)s[g.id]=true});render()};
A.ptMove=el=>{const k=el.dataset.k,d=ptDoc('plan-'+k),s=((ui.ptSel||{})[k])||{};const ids=d.groups.filter(g=>!g.done&&s[g.id]).map(g=>g.id);if(!ids.length)return;
  confirmBox('Pindah '+ids.length+' kumpulan ke folder baru dalam PERTAMA? Boleh Undo setiap kumpulan.',async()=>{try{await studioJob('pt_move',{kind:k,ids},5*60000);toast('Mac mini mula memindah');ui.ptSel[k]={}}catch(e){toast(String((e&&(e.message||e.code))||'Mac mini tak jawab').slice(0,120))}render()},'Ya, pindah')};
