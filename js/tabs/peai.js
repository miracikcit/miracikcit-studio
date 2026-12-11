/* Photo Editor Fasa B + C (29 Nov 2026, Mira "Buat fasa B dan C", lakaran https://claude.ai/artifact/PyN2wT8c8AAF88nkdZt3Nk).
   B · langkah Gambar: ✦ satu ayat -> Claude susun slide (layout, tulisan, gambar mana) dalam suara Mira. Gaya aku = settings/main.plGaya (pelay.js).
   C · langkah Edit: ✦ minta ubah dalam ayat -> Claude balas senarai ops kecil, slide berubah depan mata. Undo / Redo atas = satu langkah untuk semua.
   Jalan melalui SAMPLE.json (job 'ai' Mac mini, teks sahaja): Claude TAK tengok gambar, cuma nama fail + bentuk. Lukis tetap dalam phone (0 token).
   settings/main.plLast = 6 cover / CTA terakhir supaya pembukaan dan penutup carousel sentiasa lain. Kelas CSS pl-ai / pl-ask / pl-done. */
const plPct=()=>Math.min(95,Math.round((Date.now()-(thUi().plGt0||Date.now()))/450));
function plSetSettings(patch){S.settings=Object.assign({},S.settings||{},patch);saveDoc('settings/main',S.settings)}
const plSid=(t,im)=>'s'+(t.imgs.indexOf(im)+1);

/* ---------- mic (dictation) untuk dua kotak ✦ ---------- */
A.plMic=async el=>{const t=thUi(),f=el.dataset.x;if(!DICT)return;if(t.plRec){const was=t.plRec;t.plRec='';DICT.stop().catch(()=>{});render(true);if(was===f)return}
  if(!ui.plDict){ui.plDict=true;DICT.onFinal(({text})=>{const u=ui.th;if(!u||!u.plRec)return;const k=u.plRec==='fix'?'plFixQ':'plAsk';u[k]=(u[k]?u[k].replace(/\s+$/,'')+' ':'')+text;const n=$(u.plRec==='fix'?'#plFix':'#plAsk');if(n)n.value=u[k]});
    DICT.onState(({state})=>{if(state==='idle'&&ui.th&&ui.th.plRec){ui.th.plRec='';render(true)}})}
  try{t.plRec=f;render(true);await DICT.start({language:'ms'});toast('Cakaplah. Tekan mic lagi bila siap')}catch(e){t.plRec='';render(true);toast('Benarkan mic dalam Settings')}};
const plMicBtn=(t,f)=>DICT?`<button type="button" class="pl-mic ${t.plRec===f?'on':''}" data-act="plMic" data-x="${f}" aria-label="${t.plRec===f?'Berhenti rakam':'Cakap'}">${t.plRec===f?'■':'🎙'}</button>`:'';
document.addEventListener('input',e=>{const el=e.target,t=ui.th;if(!t||!el.dataset)return;if(el.dataset.pla)t.plAsk=el.value;if(el.dataset.plf)t.plFixQ=el.value});

/* ---------- Gaya aku ---------- */
function plGayaHtml(){const G=plGaya();const sel=k=>`<label class="pl-gf"><span>${PL_SLOT[k]}</span><select class="inp" data-plg="${k}" style="font:${plFS(k).replace('SZ','17')}">${(n=>typeof rakPhotoNames==='function'?rakPhotoNames(n,G[k]):n)(Object.keys(PL_FAM).concat(Object.keys(G.fam||{}).filter(f=>!PL_FAM[f]))).map(f=>`<option value="${esc(f)}" ${G[k]===f?'selected':''}>${esc(typeof rkShow==='function'?rkShow(f):f)}</option>`).join('')}</select></label>`;
  return `<div class="pl-gaya"><span class="num" style="display:block;margin:14px 0 6px">My style · all carousels</span>${typeof gsStarId==='function'&&gsStarId()?(gsPlOff()?`<div class="pl-off"><span><i></i>Off style</span><button type="button" class="btn sm solid tab" data-act="plGSet" data-x="${esc(gsStarId())}">Back to my style</button><button type="button" class="btn sm" data-act="plGSave">Save to my style</button></div>`:`<div class="pl-off ok"><span>★ ${esc(gsName(gsStarId()))}</span></div>`):''}${typeof gsPlSets==='function'?`<div class="pl-tools" style="flex-wrap:wrap"><span class="meta">Style set</span>${gsPlSets().map(s=>`<button type="button" class="btn sm${G.gs===s.id?' solid tab':''}" data-act="plGSet" data-x="${esc(s.id)}">${esc(s.n)}</button>`).join('')}</div>`:''}${sel('s')}${sel('h')}${sel('n')}
    <div class="pl-tools"><span class="meta">Background</span>${PL_BG.map(c=>`<button type="button" class="pl-sw ${G.bg===c?'on':''}" style="background:${c}" data-act="plGS" data-k="bg" data-x="${c}" aria-label="Background ${c}"></button>`).join('')}</div>
    <div class="pl-tools"><span class="meta">Text</span>${['#1d1b22','#ffffff','#5b3a2e','#2f4a3a','#c2185b'].map(c=>`<button type="button" class="pl-sw ${G.ink===c?'on':''}" style="background:${c}" data-act="plGS" data-k="ink" data-x="${c}" aria-label="Text ${c}"></button>`).join('')}</div>
    <label class="pl-gf"><span>Corner tag</span><input class="inp" data-plg="tag" value="${esc(G.tag)}" placeholder="empty = no tag"></label></div>`}
A.plGaya=()=>modal(`<h2>My style</h2><p class="meta">These fonts, colours and tag are used on every carousel, including the ones ✦ makes.</p>${plGayaHtml()}<div class="btns" style="justify-content:flex-end;margin-top:12px"><button class="btn solid tab" data-act="closeModal">Done</button></div>`,TAB.threads.c);
function plGayaSet(k,v){const G=Object.assign({},plGaya(),{[k]:v});if(k!=='tag')G.gs='';   /* 11 Dis: warna pun dikira lari dari set (Off style), supaya Save to my style boleh simpan warna */plSetSettings({plGaya:G});plFontsP=null;plFonts().then(()=>plPaint());
  if(k==='bg'||k==='ink'){const t=ui.th;if(t)t.imgs.forEach(x=>{const L=x.deco.L;if(L&&L.blank&&k==='bg')L.bg=v;if(L&&k==='ink'&&!plFull(L))L.ink=v});thDirty()}
  if(document.querySelector('#modal .pl-gaya'))A.plGaya();else render(true)}
A.plGS=el=>plGayaSet(el.dataset.k,el.dataset.x);
document.addEventListener('change',e=>{const el=e.target;if(el&&el.dataset&&el.dataset.plg)plGayaSet(el.dataset.plg,el.value.trim())});

/* ---------- gambar untuk slide ---------- */
function plLoadIm(file,name,src){return new Promise(res=>{const url=URL.createObjectURL(file),el=new Image();
  const im={id:uid(),name:name||'slide',file,url,el,ratio:'4:5',pre:src?src.pre:'asli',e:Object.assign({},src?src.e:TH_PRE.asli),deco:{style:'',col:null,seed:1,pos:{},txt:true,t:'',font:''},F:{}};
  el.onload=()=>res(im);el.onerror=()=>res(im);el.src=url})}
const plClone=p=>plLoadIm(p.file,p.name,p);
function plBlank(){return new Promise(res=>{const c=document.createElement('canvas');c.width=1080;c.height=1350;const x=c.getContext('2d');x.fillStyle=plGaya().bg;x.fillRect(0,0,1080,1350);
  c.toBlob(b=>plLoadIm(new File([b],'slide-teks.png',{type:'image/png'}),'slide-teks').then(res),'image/png')})}
/* gambar ke-2..4 dalam Banding / Grid = dataURL kecil dalam cells[i].src */
function plSrc(p){if(p._plsrc)return p._plsrc;const m=p.el;if(!m||!m.naturalWidth)return '';const k=Math.min(1,1440/Math.max(m.naturalWidth,m.naturalHeight)),c=document.createElement('canvas');
  c.width=Math.round(m.naturalWidth*k);c.height=Math.round(m.naturalHeight*k);c.getContext('2d').drawImage(m,0,0,c.width,c.height);return p._plsrc=c.toDataURL('image/jpeg',.88)}
const plShape=p=>{const w=p.el&&p.el.naturalWidth,h=p.el&&p.el.naturalHeight;if(!w||!h)return 'tak pasti';const r=w/h;return r>1.15?'melintang':r<.87?'tegak':'segi empat'};
/* kolam gambar asal Mira: kekal walaupun ✦ ditekan lagi (slide klon kongsi fail yang sama) */
function plPool(t){const real=t.imgs.filter(x=>!(x.deco.L&&x.deco.L.blank)&&x.name!=='slide-teks');
  if(t.plPool&&real.every(x=>t.plPool.some(p=>p.file===x.file)))return t.plPool;
  const seen=new Set(),out=[];real.forEach(x=>{if(!seen.has(x.file)){seen.add(x.file);out.push(x)}});return t.plPool=out}

/* gambar kecil rel untuk semua slide (biasanya hanya slide yang dibuka dapat gambar kecil) */
async function plThumbs(t){await plFonts();for(const im of t.imgs.slice()){if(!plOn(im))continue;
  if(!im.el.naturalWidth)await new Promise(r=>{im.el.addEventListener('load',r,{once:true});im.el.addEventListener('error',r,{once:true});setTimeout(r,3000)});await plReady(im);
  try{const k=plRatio(im),c=document.createElement('canvas');c.width=96;c.height=Math.round(96/k);plDraw(c,im,{prev:true});im._th=c.toDataURL('image/jpeg',.7);document.querySelectorAll(`[data-plth="${im.id}"]`).forEach(n=>{n.src=im._th;n.style.filter=''})}catch(e){}}}
/* ---------- Fasa B: kotak ✦ dalam langkah Gambar ---------- */
function plMakeBox(t){const n=plPool(t).length,busy=t.plBusy==='make',N=t.plN||'auto';
  return `<div class="card glass pl-ai"><div class="rowh" style="align-items:center"><span class="num">✦ Carousel dari satu ayat</span><button class="btn sm" data-act="pdStyle">${typeof gsPlOff==='function'&&gsPlOff()?'<i class="pl-dot" aria-label="Off style"></i>':''}My style</button></div>
    <div class="pl-ask"><textarea class="inp" id="plAsk" data-pla="1" rows="2" placeholder="cth: carousel 3 silap beli tilam, tunjuk buruk dan bagus setiap satu">${esc(t.plAsk||'')}</textarea>${plMicBtn(t,'make')}</div>
    <div class="pl-tools"><span class="meta">Slide</span>${[5,7,10,'auto'].map(v=>`<button type="button" class="pl-chip ${String(N)===String(v)?'on':''}" data-act="plN" data-x="${v}">${v==='auto'?'Claude pilih':v}</button>`).join('')}</div>
    <p class="meta" style="margin:6px 0 0">${n?`${n} gambar akan disusun. Claude tak tengok gambar (cuma nama fail dan bentuk), jadi tukar sendiri dalam Edit kalau tak kena.`:'Tiada gambar: semua slide tulisan. Upload gambar di bawah dulu kalau nak gambar.'}</p>
    <div class="btns" style="margin-top:10px"><button class="btn ${String(t.plAsk||'').trim()?'solid tab':''}" data-act="plMake"${t.plBusy?' disabled':''}>${busy?`<i class="spin"></i>Sedang susun <b id="plGenP">${plPct()}</b>%`:'✦ Buat carousel'}</button>${tok(TOK.plcar,'susun slide + tulisan')}</div></div>`}
A.plN=el=>{thUi().plN=el.dataset.x;render(true)};

const PL_SPEC=`LAYOUT (setiap slide pilih satu; "t" = senarai tulisan ikut susunan ni; *dua bintang* = italic untuk 1-2 perkataan):
- cover: gambar penuh + bayang gelap bawah. t = [kicker tulisan tangan 1-3 perkataan, tajuk 3-7 perkataan, tag kecil HURUF BESAR 2-5 perkataan diakhiri →]. g = [1 gambar].
- step: satu point. t = [tajuk besar 1-3 perkataan (cth "SILAP 1"), sub HURUF BESAR 2-6 perkataan, satu ayat penting di bawah gambar]. g = [1 gambar].
- pair: banding dua. t = [tajuk 1-3 perkataan, label kiri tulisan tangan 1-3 perkataan, label kanan 1-3 perkataan, satu ayat kenapa, satu ayat penting]. g = [gambar kiri, gambar kanan].
- grid: beberapa gambar. t = [tajuk tulisan tangan 1-4 perkataan, satu ayat penting]. g = [2 hingga 4 gambar].
- text: slide tulisan sahaja, latar warna. t = [tajuk tulisan tangan 1-4 perkataan, penerangan 1-3 ayat pendek, satu ayat penting]. g = [].
- cta: penutup. t = [ayat besar 2-5 perkataan, arahan tulisan tangan (cth "komen TILAM"), tag kecil HURUF BESAR]. g = [1 gambar] atau [] untuk latar warna.`;
function plMakePrompt(t,pool){const st=thStyle(),last=(S.settings&&S.settings.plLast)||[],N=t.plN||'auto';
  return `Kau susun carousel gambar (IG / FB / Threads, 4:5) untuk Mira (@miracikcit), content creator Malaysia (lifestyle, produk, rumah, keluarga).
${VOICE_MIRA}${st.summary?'GAYA MIRA (dipelajari):\n'+st.summary+'\n':''}
PERMINTAAN MIRA: ${t.plAsk.trim()}
${t.prod?'Produk: '+t.prod+'\n':''}${t.points&&t.points.trim()?'Point Mira:\n'+t.points.trim()+'\n':''}
GAMBAR MIRA (${pool.length}; kau tak nampak gambar, cuma nama fail dan bentuk):
${pool.length?pool.map((p,i)=>`[${i}] "${p.name}" ${plShape(p)}${thDecoText(p)?' · tulisan lama: '+String(thDecoText(p)).replace(/\n/g,' / ').slice(0,80):''}`).join('\n'):'(tiada gambar: guna text dan cta tanpa gambar sahaja)'}
${PL_SPEC}
PERATURAN:
- Slide pertama cover${pool.length?'':' (tiada gambar: cover jadi slide tulisan besar, jadi tajuk mesti kuat)'}, slide terakhir cta. ${N==='auto'?'Jumlah slide 5 hingga 8, ikut isi.':'Jumlah slide tepat '+N+'.'} Maksimum 10.
- ${pool.length?'Setiap gambar [0..'+(pool.length-1)+'] mesti dipakai sekurang-kurangnya sekali; nombor dalam g mesti dari senarai. Boleh guna gambar sama dua kali (cth cover dan pair).':'g sentiasa [].'}
- Tulisan pendek, jelas atas skrin phone, ikut SUARA MIRA. Tiada hashtag, tiada emoji dalam slide. Jangan reka fakta, harga atau nama yang tiada dalam permintaan.
- Hook cover mesti buat orang berhenti scroll.${last.length?' Cover dan CTA MESTI lain dari carousel sebelum ni:\n'+last.map(x=>'  cover "'+x.c+'" · cta "'+x.e+'"').join('\n'):''}
- points: 2 hingga 5 baris isi carousel dalam ayat Mira, untuk tulis caption kemudian.
Balas JSON sahaja: {"slides":[{"k":"cover","g":[0],"t":["..","..",".."]}],"points":".."}`}
async function plBuild(slides,pool){const out=[],used=new Set();
  for(const s of slides.slice(0,10)){let k=PL_LAY[s&&s.k]?s.k:'text';const g=(Array.isArray(s.g)?s.g:[]).map(Number).filter(i=>Number.isInteger(i)&&pool[i]);const tx=(Array.isArray(s.t)?s.t:[]).map(String).slice(0,6);
    let tx2=tx;if(k==='cover'&&!g.length){k='cta';tx2=[tx[1]||'',tx[0]||'',tx[2]||''].concat(tx.slice(3))}   /* cover tanpa gambar = slide tulisan besar */
    const blank=k==='text'||!g.length;const im=blank?await plBlank():await plClone(pool[g[0]]);
    im.deco.L=plDef(k,im,tx2);im.deco.L.blank=blank?1:0;im.deco.L.bg=plGaya().bg;
    if(!blank){used.add(g[0]);(PL_CELL[k]||[]).forEach((c,i)=>{if(i&&g[i]!=null){im.deco.L.cells[i]={m:'fill',z:1,px:0,py:0,src:plSrc(pool[g[i]])};used.add(g[i])}})}
    out.push(im)}
  /* gambar yang Claude tak guna: slide Langkah kosong sebelum slide terakhir */
  for(let i=0;i<pool.length&&out.length<10;i++)if(!used.has(i)){const im=await plClone(pool[i]);im.deco.L=plDef('step',im,[]);out.splice(Math.max(1,out.length-1),0,im)}
  return out}
A.plMake=async()=>{const t=thUi();if(t.plBusy)return;const q=String(t.plAsk||'').trim();if(!q){toast('Tulis satu ayat dulu');const n=$('#plAsk');if(n)n.focus();return}
  if(!SAMPLE){toast('✦ tak tersedia sekarang');return}if(t.plRec){t.plRec='';DICT&&DICT.stop().catch(()=>{})}
  const pool=plPool(t);await Promise.all(pool.map(p=>p.el.naturalWidth?0:new Promise(r=>{p.el.addEventListener('load',r,{once:true});p.el.addEventListener('error',r,{once:true})})));
  t.plBusy='make';t.plGt0=Date.now();render(true);const iv=setInterval(()=>document.querySelectorAll('#plGenP').forEach(n=>{n.textContent=plPct()}),500);
  try{const j=await SAMPLE.json(plMakePrompt(t,pool));const sl=j&&Array.isArray(j.slides)?j.slides.filter(Boolean):[];if(!sl.length)throw new Error('kosong');
    const imgs=await plBuild(sl,pool);if(!imgs.length)throw new Error('kosong');
    (t.plU=t.plU||[]).push(plSnapAll());t.plR=[];t.imgs=imgs;t.sel=0;t.step=2;t.plSel=null;t.plCrop=null;t.plEdit=null;
    t.plMsg={b:'Siap',m:imgs.length+' slide. Tukar gambar: ketik petak / dua ketik gambar › Tukar gambar.'};
    if(j.points&&!String(t.points||'').trim())t.points=String(j.points).trim();
    const L0=imgs[0].deco.L,Le=imgs[imgs.length-1].deco.L,tl=L=>L.lines.map(l=>l.t).filter(Boolean).join(' / ').slice(0,90);
    plSetSettings({plLast:[{c:tl(L0),e:tl(Le),at:Date.now()}].concat((S.settings&&S.settings.plLast)||[]).slice(0,6)});
    thDirty();peSaveSoon();toast('Carousel siap · '+imgs.length+' slide');window.scrollTo(0,0)}
  catch(e){if(!(e&&(e.code==='declined'||e.name==='AbortError')))toast(e&&e.code==='timeout'?'Mac mini lambat jawab. Cuba lagi sekejap':'Tak berjaya. Semak Mac mini hidup')}
  finally{clearInterval(iv);t.plBusy='';render(true);plThumbs(t)}};

/* ---------- Fasa C: ✦ minta ubah dalam Edit ---------- */
function plFixBox(t){const busy=t.plBusy==='fix',m=t.plMsg;
  return `<div class="pl-ask pl-fix"><textarea class="inp" id="plFix" data-plf="1" rows="1" placeholder="✦ minta ubah, cth: cover, besarkan tajuk guna tulisan tangan">${esc(t.plFixQ||'')}</textarea>${plMicBtn(t,'fix')}<button type="button" class="pl-go" data-act="plFix" aria-label="Hantar permintaan"${t.plBusy?' disabled':''}>${busy?`<i class="spin"></i>`:'↑'}</button></div>
    ${busy?`<p class="meta pl-wait"><i class="spin"></i>Sedang ubah <b id="plGenP">${plPct()}</b>%</p>`:m?`<div class="pl-done"><b>${esc(m.b)}</b><span>${esc(m.m)}</span><button type="button" class="btn sm" data-act="plUndo">Undo</button><button type="button" class="pe-x" data-act="plMsgX" aria-label="Tutup">${IC.x}</button></div>`:''}`}
A.plMsgX=()=>{thUi().plMsg=null;render(true)};
function plState(t){return t.imgs.map((im,i)=>{const L=plOn(im)?im.deco.L:null;if(!L)return {s:'s'+(i+1),k:'doodle (bukan layout, tak boleh diubah)'};
  return {s:'s'+(i+1),k:L.k,sh:plFull(L)?L.sh??80:undefined,shh:plFull(L)?L.shh??55:undefined,bg:plFull(L)?undefined:L.bg,
    lines:L.lines.map((l,j)=>({j,t:l.t||'',f:l.f,sz:l.sz,x:+(+l.x).toFixed(3),y:+(+l.y).toFixed(3),c:l.c||''})),
    cells:plCells(L).map((c,j)=>{const cc=L.cells[j]||{};return {j,m:cc.m||'fill',z:+(cc.z||1).toFixed(2),img:j===0&&!L.blank?im.name:cc.src?'gambar':'kosong'}})}})}
function plFixPrompt(t,q){return `Kau ubah carousel Mira (@miracikcit) dalam Photo Editor ikut permintaan dia. Ubah HANYA apa yang diminta.
${VOICE_MIRA}
SLIDE SEKARANG (s = id slide; x, y = pecahan 0-1 dari kiri / atas, titik tengah tulisan; sz = px pada lebar 1080; f: s tajuk serif, h tulisan tangan, n tulisan kecil; c "" = warna auto; sh / shh = kuat / tinggi bayang %; m full = tunjuk penuh, fill = isi frame; z = besar gambar):
${JSON.stringify(plState(t))}
Mira sedang tengok slide ${plSid(t,t.imgs[t.sel])}. Kalau dia tak sebut slide, maksudnya slide tu.
${PL_SPEC}
PERMINTAAN MIRA: ${q}
OPS yang dibenarkan (rujuk slide dengan "s" asal di atas, jangan kira semula):
{"op":"slide","s":"s1","k":"cover|step|pair|grid|text|cta","sh":0-100,"shh":10-100,"bg":"#hex"}  (medan pilihan; tukar k kekalkan tulisan)
{"op":"line","s":"s1","j":0,"t":"..","f":"s|h|n","sz":16-260,"x":0-1,"y":0-1,"c":"#hex atau \\"\\""}  (medan pilihan)
{"op":"addline","s":"s1","t":"..","f":"n","sz":44,"x":0.5,"y":0.5}
{"op":"delline","s":"s1","j":0}
{"op":"cell","s":"s1","j":0,"m":"full|fill","z":0.3-4}
{"op":"add","after":"s3","k":"text|cta","t":["..",".."]}  (slide tulisan baru tanpa gambar)
{"op":"del","s":"s2"}
{"op":"move","s":"s2","to":0}  (to = kedudukan akhir, 0 = paling depan)
Tulisan baru ikut SUARA MIRA, pendek. "besar" = naikkan sz lebih kurang 25-40%. Tengah = x 0.5.
msg: apa yang diubah, maksimum 8 perkataan (cth "Cover · saiz + font").
Balas JSON sahaja: {"ops":[..],"msg":".."}`}
const plNum=(v,a,b)=>{v=+v;return isFinite(v)?Math.max(a,Math.min(b,v)):null};
const plHex=v=>/^#[0-9a-f]{3,8}$/i.test(String(v||''))?String(v):null;
async function plApply(t,ops){const by={};t.imgs.forEach((im,i)=>{by['s'+(i+1)]=im});let n=0;const G=k=>by[k]&&plOn(by[k])?by[k].deco.L:null;
  for(const o of ops){if(!o||typeof o!=='object')continue;const L=G(o.s);
    if(o.op==='slide'&&L){const im=by[o.s];if(PL_LAY[o.k]&&o.k!==L.k){const b=L.blank;im.deco.L=plDef(o.k,im);im.deco.L.blank=b?1:0}const M=im.deco.L;
      const sh=plNum(o.sh,0,100),shh=plNum(o.shh,10,100);if(sh!=null)M.sh=sh;if(shh!=null)M.shh=shh;if(plHex(o.bg))M.bg=o.bg;n++}
    else if(o.op==='line'&&L&&L.lines[o.j]){const l=L.lines[o.j];if(o.t!=null)l.t=String(o.t);if(PL_F[o.f])l.f=o.f;const sz=plNum(o.sz,16,260);if(sz!=null)l.sz=Math.round(sz);
      const x=plNum(o.x,0,1),y=plNum(o.y,0,1);if(x!=null||y!=null){if(x!=null){l.x=x;l.al='c'}if(y!=null)l.y=y;l.m=1}if(o.c!=null)l.c=plHex(o.c)||'';n++}
    else if(o.op==='addline'&&L){L.lines.push({t:String(o.t||''),f:PL_F[o.f]?o.f:'n',sz:Math.round(plNum(o.sz,16,260)||44),x:plNum(o.x,0,1)??.5,y:plNum(o.y,0,1)??.5,al:'c',m:1,ph:'tulisan'});n++}
    else if(o.op==='delline'&&L&&L.lines[o.j]){L.lines[o.j].t='';L.lines[o.j].del=1;n++}
    else if(o.op==='cell'&&L&&plCells(L)[o.j]){const c=L.cells[o.j]||(L.cells[o.j]={m:'fill',z:1,px:0,py:0});if(o.m==='full'||o.m==='fill'){c.m=o.m;c.px=0;c.py=0}const z=plNum(o.z,.3,4);if(z!=null)c.z=z;n++}
    else if(o.op==='add'&&t.imgs.length<10){const k=o.k==='cta'?'cta':'text',im=await plBlank();im.deco.L=plDef(k,im,(Array.isArray(o.t)?o.t:[]).map(String));im.deco.L.blank=1;
      const a=by[o.after],at=a?t.imgs.indexOf(a)+1:t.imgs.length;t.imgs.splice(at,0,im);n++}
    else if(o.op==='del'&&by[o.s]&&t.imgs.length>1){const i=t.imgs.indexOf(by[o.s]);if(i>=0){t.imgs.splice(i,1);n++}}
    else if(o.op==='move'&&by[o.s]){const i=t.imgs.indexOf(by[o.s]);if(i<0)continue;const [im]=t.imgs.splice(i,1);t.imgs.splice(Math.max(0,Math.min(t.imgs.length,Math.round(+o.to||0))),0,im);n++}}
  /* buang baris yang ditanda (selepas semua op, supaya nombor j kekal ikut keadaan asal) */
  t.imgs.forEach(im=>{const L=plOn(im)&&im.deco.L;if(L)L.lines=L.lines.filter(l=>!l.del)});
  return n}
A.plFix=async()=>{const t=thUi();if(t.plBusy)return;const q=String(t.plFixQ||'').trim();if(!q){toast('Tulis apa nak ubah');const n=$('#plFix');if(n)n.focus();return}
  if(!SAMPLE){toast('✦ tak tersedia sekarang');return}if(t.plRec){t.plRec='';DICT&&DICT.stop().catch(()=>{})}if(t.plEdit!=null)plEditEnd();
  const cur=t.imgs[t.sel];t.plBusy='fix';t.plGt0=Date.now();t.plMsg=null;render(true);const iv=setInterval(()=>document.querySelectorAll('#plGenP').forEach(n=>{n.textContent=plPct()}),500);
  try{const j=await SAMPLE.json(plFixPrompt(t,q));const ops=j&&Array.isArray(j.ops)?j.ops:[];const snap=plSnapAll();const n=await plApply(t,ops);
    if(!n){t.plMsg={b:'Tiada ubah',m:'Claude tak faham. Cuba tulis lain, sebut slide berapa.'};return}
    (t.plU=t.plU||[]).push(snap);if(t.plU.length>40)t.plU.shift();t.plR=[];
    t.sel=Math.max(0,t.imgs.indexOf(cur)>=0?t.imgs.indexOf(cur):Math.min(t.sel,t.imgs.length-1));t.plSel=null;t.plCrop=null;
    t.plMsg={b:'Siap',m:String(j.msg||'Dah ubah').slice(0,60)};t.plFixQ='';thDirty();peSaveSoon()}
  catch(e){if(!(e&&(e.code==='declined'||e.name==='AbortError')))toast(e&&e.code==='timeout'?'Mac mini lambat jawab. Cuba lagi sekejap':'Tak berjaya. Semak Mac mini hidup')}
  finally{clearInterval(iv);t.plBusy='';render(true);plThumbs(t)}};
document.addEventListener('keydown',e=>{const el=e.target;if(el&&el.id==='plFix'&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();A.plFix()}});
