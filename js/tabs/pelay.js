/* Photo Editor Fasa A (29 Nov 2026, Mira lulus lakaran https://claude.ai/artifact/PyN2wT8c8AAF88nkdZt3Nk, "Fasa A dulu"):
   layout carousel setiap slide. Slide = gambar dalam ui.th.imgs (jadi draf, Download, saiz platform, To Publish terus jalan).
   Data dalam im.deco.L {k, lines:[{t,f,sz,x,y,al,c}], cells:[{m,z,px,py,src}], sh, shh, bg, ink, blank}. Tiada L / k kosong = doodle lama.
   Koordinat semua pecahan (0..1) lebar / tinggi slide, saiz tulisan dalam px pada lebar 1080, supaya sama di pratonton, 4:5, 3:4 dan 9:16.
   Interaksi atas #plCv: ketik tulisan = pilih + seret (garis pink bila tepat di tengah), dua ketik tulisan = taip terus,
   dua ketik gambar = crop (Tunjuk penuh / Isi frame / Siap, seret alih, cubit besar). Kelas CSS berawalan pl-. */
const PL_LAY={free:'Photo',cover:'Cover',step:'Steps',pair:'Compare',grid:'Grid',text:'Text',cta:'CTA'};
const PL_F={s:['Serif',"400 SZpx 'Instrument Serif',Georgia,serif"],h:['Tangan',"700 SZpx Caveat,'Bradley Hand',cursive"],n:['Sans',"500 SZpx 'Helvetica Neue',Helvetica,Arial,sans-serif"]};
/* Gaya aku (Fasa B): fon setiap peranan (s tajuk, h tulisan tangan, n tulisan kecil), latar, warna tulisan, tag akaun. settings/main.plGaya */
const PL_FAM={'Instrument Serif':"400 SZpx 'Instrument Serif',Georgia,serif",'Fraunces':"italic 600 SZpx Fraunces,Georgia,serif",'Caveat':"700 SZpx Caveat,'Bradley Hand',cursive",'Patrick Hand':"400 SZpx 'Patrick Hand',cursive",'Gochi Hand':"400 SZpx 'Gochi Hand',cursive",'Chewy':"400 SZpx Chewy,cursive",'Fredoka':"700 SZpx Fredoka,sans-serif",'Jost':"500 SZpx Jost,sans-serif",'Helvetica Neue':"500 SZpx 'Helvetica Neue',Helvetica,Arial,sans-serif"};
const PL_GDEF={s:'Instrument Serif',h:'Caveat',n:'Helvetica Neue',bg:'#f1ede6',ink:'#1d1b22',tag:'@miracikcit'};
const PL_SLOT={s:'Title',h:'Hand',n:'Small'};
const plGaya=()=>Object.assign({},PL_GDEF,(S.settings&&S.settings.plGaya)||{});
const plFS=f=>{const G=plGaya();return PL_FAM[G[f]]||(G.fam||{})[G[f]]||(typeof rakCv==='function'&&rakCv(G[f]))||(PL_F[f]||PL_F.n)[1]};   /* G.fam = fon dari Set Gaya (30 Nov, gsets.js) */
const PL_INK=['#ffffff','#1d1b22','#f6e7a8','#ff8fb1','#c9a98c'];
const PL_BG=['#f1ede6','#ffffff','#1d1b22','#e9dfd3','#dfe6dc','#f4d9de'];
/* peranan tulisan setiap layout: [font, saiz, x, y, jajar, contoh] (contoh hanya nampak samar dalam pratonton, tak masuk gambar) */
const PL_ROLE={
  free:[],
  cover:[['h',70,.5,.70,'c','tajuk kecil'],['s',124,.5,.79,'c','Tajuk *besar*'],['n',30,.5,.915,'c','TAG KECIL →']],
  step:[['s',130,.08,.12,'l','SILAP 1'],['n',34,.08,.195,'l','AYAT PENDEK'],['s',54,.5,.885,'c','Satu ayat *penting*.']],
  pair:[['s',110,.08,.12,'l','BANDING'],['h',56,.285,.245,'c','biasa'],['h',56,.715,.245,'c','lebih bagus'],['n',34,.5,.81,'c','Kenapa satu lagi lebih bagus.'],['s',54,.5,.9,'c','Satu ayat *penting*.']],
  grid:[['h',90,.5,.1,'c','tajuk'],['s',54,.5,.92,'c','Satu ayat *penting*.']],
  text:[['h',90,.08,.1,'l','tajuk'],['n',40,.08,.17,'l','Ayat penerangan pendek.'],['s',54,.5,.91,'c','Satu ayat *penting*.']],
  cta:[['s',130,.5,.42,'c','Nak *tahu lagi?*'],['h',84,.5,.55,'c','komen KATA'],['n',32,.5,.9,'c','SAVE UNTUK NANTI →']]};
/* tulisan yang belum dialih (tiada l.m) disusun bertindan supaya tak bertindih bila ayat panjang jadi dua baris */
const PL_STACK={cover:{up:1,at:.955,ids:[2,1,0]},cta:{up:0,at:.36,ids:[0,1]},step:{up:0,at:.06,ids:[0,1]},text:{up:0,at:.06,ids:[0,1]},pair:{up:0,at:.06,ids:[0]},grid:{up:0,at:.05,ids:[0]}};
const PL_CELL={free:[[0,0,1,1]],cover:[[0,0,1,1]],step:[[.08,.25,.84,.55]],pair:[[.08,.29,.41,.46],[.51,.29,.41,.46]],grid:[[.08,.18,.41,.32],[.51,.18,.41,.32],[.08,.52,.41,.32],[.51,.52,.41,.32]],text:[[.08,.25,.84,.56]],cta:[[0,0,1,1]]};
const plOn=im=>!!(im&&im.deco&&im.deco.L&&im.deco.L.k);
const plL=()=>{const t=thUi(),im=t.imgs[t.sel];return plOn(im)?im.deco.L:null};
const plRatio=im=>{const r=im.ratio&&im.ratio!=='asal'?im.ratio:'4:5';const [a,b]=r.split(':').map(Number);return a/b};
/* layout yang ada gambar penuh di belakang (tulisan putih + bayang) */
const plFull=L=>L.k==='cover'||(L.k==='free'&&!L.blank)||(L.k==='cta'&&!L.blank);
const plCells=L=>(L.k==='cta'||L.k==='text'||L.k==='free')&&L.blank?[]:PL_CELL[L.k]||[];

/* ---------- fon + gambar tambahan ---------- */
let plFontsP=null;
function plFonts(){if(!plFontsP){const fam=plGaya().fam||{};Object.entries(fam).forEach(([f,c])=>{if(typeof gsFont==='function')gsFont(f,+((c.match(/\b(\d{3})\b/)||[0,400])[1]),/^italic/.test(c))});plFontsP=document.fonts&&document.fonts.load?Promise.all(Object.values(PL_FAM).concat(Object.values(fam),typeof rakPhotoCv==='function'?rakPhotoCv([plGaya().s,plGaya().h,plGaya().n]):[]).flatMap(f=>/^italic/.test(f)?[f]:[f,'italic '+f]).map(f=>document.fonts.load(f.replace('SZ','24'),'Aa')).map(p=>p.catch(()=>{}))).then(()=>true):Promise.resolve(true)}return plFontsP}
function plImg(im,i){const L=im.deco.L,c=L&&L.cells[i];if(!c||!c.src)return null;im._ci=im._ci||{};let m=im._ci[i];
  if(!m||m._s!==c.src){m=new Image();m._s=c.src;m.onload=()=>{if($('#plCv'))plPaint()};m.src=c.src;im._ci[i]=m}return m.complete&&m.naturalWidth?m:null}
/* Fasa 3 (11 Dis 2026): benda bebas L.els [{src, x, y (tengah, pecahan), w (pecahan lebar slide), a (tinggi / lebar), r (darjah)}] = sticker Kit / gambar. Dilukis atas gambar, bawah tulisan. */
function pcElImg(im,e){if(!e||!e.src)return null;im._ei=im._ei||{};let m=im._ei[e.src];if(!m){m=new Image();m.onload=()=>{if($('#plCv'))plPaint()};m.src=e.src;im._ei[e.src]=m}return m.complete&&m.naturalWidth?m:null}
function plReady(im){if(!plOn(im))return Promise.resolve();const L=im.deco.L;
  return Promise.all((L.els||[]).map(e=>{pcElImg(im,e);const m=im._ei&&im._ei[e.src];return !m||m.complete?null:new Promise(r=>{m.addEventListener('load',r,{once:true});m.addEventListener('error',r,{once:true})})}).concat(L.cells.map((c,i)=>{if(!c||!c.src)return null;plImg(im,i);const m=im._ci[i];return m.complete?null:new Promise(r=>{m.addEventListener('load',r,{once:true});m.addEventListener('error',r,{once:true})})})))}
/* tunggu fon + gambar slide sebelum mana-mana thCompose (Download, To Publish, draf) tanpa ubah setiap pemanggil */
const plTdFonts=tdFonts;tdFonts=function(){return Promise.all([plTdFonts(),plFonts()].concat(ui.th?ui.th.imgs.map(plReady):[])).then(()=>true)};

/* ---------- lukis ---------- */
function plSegs(t){const out=[];String(t).split(/(\*[^*]+\*)/).forEach(p=>{if(!p)return;const it=/^\*[^*]+\*$/.test(p);out.push({t:it?p.slice(1,-1):p,it})});return out}
function plFont(l,u,it){const f=plFS(l.f).replace('SZ',Math.round(l.sz*u));return (it&&l.f!=='h'&&!/^italic/.test(f)?'italic ':'')+f}
/* bahagi ayat ikut lebar maks; setiap baris = senarai segmen {t,it,w} */
function plWrap(x,l,u,maxW){const words=[];plSegs(l.t).forEach(s=>s.t.split(/(\s+)/).forEach(w=>{if(w)words.push({t:w,it:s.it})}));
  const rows=[[]];let w=0;for(const wd of words){x.font=plFont(l,u,wd.it);const ww=x.measureText(wd.t).width;
    if(w+ww>maxW&&rows[rows.length-1].length&&!/^\s+$/.test(wd.t)){rows.push([]);w=0}if(!rows[rows.length-1].length&&/^\s+$/.test(wd.t))continue;rows[rows.length-1].push({t:wd.t,it:wd.it,w:ww});w+=ww}
  return rows.map(r=>({segs:r,w:r.reduce((a,s)=>a+s.w,0)}))}
function plCell(x,src,rect,c,L,filt){const iw=src.naturalWidth||src.width,ih=src.naturalHeight||src.height;if(!iw||!ih)return;
  const full=c.m==='full',z=Math.max(.3,c.z||1),s=(full?Math.min(rect.w/iw,rect.h/ih):Math.max(rect.w/iw,rect.h/ih))*z,dw=iw*s,dh=ih*s;
  const ex=Math.abs(dw-rect.w)/2||rect.w*.25,ey=Math.abs(dh-rect.h)/2||rect.h*.25;
  const dx=rect.x+(rect.w-dw)/2+(c.px||0)*ex,dy=rect.y+(rect.h-dh)/2+(c.py||0)*ey;
  x.save();x.beginPath();if(x.roundRect&&rect.r)x.roundRect(rect.x,rect.y,rect.w,rect.h,rect.r);else x.rect(rect.x,rect.y,rect.w,rect.h);x.clip();
  if(full){x.fillStyle=L.bg||'#f1ede6';x.fillRect(rect.x,rect.y,rect.w,rect.h)}
  x.filter=filt||'none';x.drawImage(src,dx,dy,dw,dh);x.filter='none';x.restore()}
/* opt: {prev: pratonton (contoh samar + petak kosong), skip: indeks tulisan yang sedang ditaip}. Pulangkan kotak dalam pecahan. */
function plDraw(cv,im,opt){opt=opt||{};const L=im.deco.L,x=cv.getContext('2d'),W=cv.width,H=cv.height,u=W/1080,out={lines:[],cells:[],els:[]};
  if(!opt.ov){x.fillStyle=L.bg||'#f1ede6';x.fillRect(0,0,W,H)}   /* opt.ov (12 Dis): lapisan sahaja atas latar telus, untuk Story klip (Mac mini cantum ke video) */
  const filt=thFilter(im.e);
  plCells(L).forEach((f,i)=>{const r={x:f[0]*W,y:f[1]*H,w:f[2]*W,h:f[3]*H,r:plFull(L)?0:10*u};out.cells.push({x:f[0],y:f[1],w:f[2],h:f[3]});
    const c=L.cells[i]||(L.cells[i]={m:'fill',z:1,px:0,py:0});if(opt.ov)return;const src=i===0&&!L.blank?(im.el.naturalWidth?im.el:null):plImg(im,i);
    if(src)plCell(x,src,r,c,L,filt);
    else if(opt.prev){x.save();x.fillStyle='rgba(0,0,0,.05)';x.strokeStyle='rgba(0,0,0,.25)';x.setLineDash([8*u,6*u]);x.lineWidth=2*u;x.fillRect(r.x,r.y,r.w,r.h);x.strokeRect(r.x,r.y,r.w,r.h);
      x.setLineDash([]);x.fillStyle='rgba(0,0,0,.4)';x.font=`600 ${Math.round(34*u)}px 'Helvetica Neue',Helvetica,Arial,sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText('+ gambar',r.x+r.w/2,r.y+r.h/2);x.restore()}});
  if(plFull(L)&&(L.sh||0)>0){const y0=H*(1-(L.shh??55)/100),g=x.createLinearGradient(0,y0,0,H);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,`rgba(0,0,0,${(L.sh/100*.9).toFixed(3)})`);x.fillStyle=g;x.fillRect(0,y0,W,H-y0)}
  (L.els||[]).forEach(e=>{const bw=e.w*W,bh=bw*(e.a||1);out.els.push({x:e.x-e.w/2,y:e.y-bh/H/2,w:e.w,h:bh/H,r:e.r||0});const m=pcElImg(im,e);if(!m)return;x.save();x.translate(e.x*W,e.y*H);x.rotate((e.r||0)*Math.PI/180);x.drawImage(m,-bw/2,-bh/2,bw,bh);x.restore()});
  const light=plFull(L),lay=L.lines.map((l,i)=>{const ph=!String(l.t||'').trim();if(i===opt.skip&&!opt.prev)return null;if(ph&&!opt.prev)return null;
    const ln=ph?Object.assign({},l,{t:l.ph||'tulisan'}):l,rows=plWrap(x,ln,u,W*.86),lh=ln.sz*u*(ln.f==='h'?1:1.04);return {ln,rows,lh,bh:rows.length*lh,y:l.y*H}});
  const st=PL_STACK[L.k];if(st){let cur=st.at*H;const gap=14*u;st.ids.forEach(i=>{const o=lay[i],l=L.lines[i];if(!o||!l||l.m)return;
    if(st.up){o.y=cur-o.bh/2;cur-=o.bh+gap}else{o.y=cur+o.bh/2;cur+=o.bh+gap}})}
  L.lines.forEach((l,i)=>{const ph=!String(l.t||'').trim();if(i===opt.skip){out.lines.push(null);return}
    if(ph&&!opt.prev){out.lines.push(null);return}
    const o=lay[i];if(!o){out.lines.push(null);return}const {ln,rows,lh,bh}=o,bw=Math.max(...rows.map(r=>r.w),ln.sz*u*.6);
    const cx=ln.al==='l'?ln.x*W+bw/2:ln.x*W,top=o.y-bh/2;
    x.save();if(ln.r){const my=top+bh/2;x.translate(cx,my);x.rotate(ln.r*Math.PI/180);x.translate(-cx,-my)}x.textBaseline='middle';x.globalAlpha=ph?.38:1;x.fillStyle=ln.c||(light?'#ffffff':(L.ink||'#1d1b22'));
    if(light){x.shadowColor='rgba(0,0,0,.35)';x.shadowBlur=10*u;x.shadowOffsetY=2*u}
    const HK=ln.hl&&!ph?(plGaya().hk||'block'):'',HC=plGaya().hc||'#ff8fb1';   /* Fasa 5 B (11 Dis): highlight perkataan akhir ikut set bintang */
    rows.forEach((r,k)=>{let px=ln.al==='l'?ln.x*W:cx-r.w/2;const py=top+lh*(k+.5),hw=HK&&k===rows.length-1,hs=hw?r.segs.map(q=>!!String(q.t).trim()).lastIndexOf(true):-1;r.segs.forEach((s,si)=>{x.font=plFont(ln,u,s.it);x.textAlign='left';
      if(hw&&si===hs){const t=s.t.replace(/\s+$/,''),j=t.lastIndexOf(' ')+1,a=t.slice(0,j),w=t.slice(j);if(a){x.fillText(a,px,py);px+=x.measureText(a).width}plHlWord(x,w,px,py,ln.sz*u,HK,HC);px+=x.measureText(w).width;return}
      x.fillText(s.t,px,py);px+=s.w})});
    x.restore();out.lines.push({x:(cx-bw/2)/W,y:top/H,w:bw/W,h:bh/H,r:ln.r||0})});
  const tg=plGaya().tag;if(tg){x.save();x.font=plFont({f:'n',sz:24},u);x.textAlign='right';x.textBaseline='bottom';x.globalAlpha=.75;x.fillStyle=light?'#ffffff':(L.ink||'#1d1b22');x.fillText(tg,W-40*u,H-26*u);x.restore()}
  return out}
function plCompose(im,max,ratio){let r=ratio||im.ratio;if(!r||r==='asal')r='4:5';const [a,b]=r.split(':').map(Number),long=Math.min(max||2160,2160);
  const cv=document.createElement('canvas');if(a<=b){cv.height=long;cv.width=Math.round(long*a/b)}else{cv.width=long;cv.height=Math.round(long*b/a)}plDraw(cv,im,{});return cv}

/* ---------- pratonton ---------- */
async function plPaint(){await plFonts();const cv=$('#plCv'),t=thUi(),im=t.imgs[t.sel];if(!cv||!plOn(im))return;const k=plRatio(im),W=720,H=Math.round(W/k);
  if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}im._pl=plDraw(cv,im,{prev:true,skip:t.plEdit});plOv();
  clearTimeout(im._tht);im._tht=setTimeout(()=>{try{const c=document.createElement('canvas');c.width=96;c.height=Math.round(96/k);c.getContext('2d').drawImage(cv,0,0,c.width,c.height);im._th=c.toDataURL('image/jpeg',.7);
    document.querySelectorAll(`[data-plth="${im.id}"]`).forEach(n=>n.src=im._th)}catch(e){}},400)}
function plOv(){const ov=$('#plOv'),t=thUi(),im=t.imgs[t.sel];if(!ov||!im||!im._pl)return;const s=ov.querySelector('.pl-sel'),hd=ov.querySelector('.pc-hd'),el=t.pcSel!=null&&im._pl.els[t.pcSel],b=el||(t.plSel!=null&&im._pl.lines[t.plSel]),on=!!b&&t.plEdit==null&&t.plCrop==null;
  if(s){if(on){const px=el?0:1,py=el?0:.6;s.hidden=false;Object.assign(s.style,{left:(b.x*100-px)+'%',top:(b.y*100-py)+'%',width:(b.w*100+2*px)+'%',height:(b.h*100+2*py)+'%',transform:b.r?'rotate('+b.r+'deg)':''})}else s.hidden=true}
  if(hd){if(on){const k=plRatio(im),a=(b.r||0)*Math.PI/180,ox=b.w/2,oy=b.h/2/k,cx=b.x+b.w/2,cy=(b.y+b.h/2)/k,hx=cx+ox*Math.cos(a)-oy*Math.sin(a),hy=(cy+ox*Math.sin(a)+oy*Math.cos(a))*k;
      hd.hidden=false;hd.style.left='clamp(16px,'+(hx*100).toFixed(2)+'%,calc(100% - 16px))';hd.style.top='clamp(16px,'+(hy*100).toFixed(2)+'%,calc(100% - 16px))'}else hd.hidden=true}
  const cs=ov.querySelector('.pl-csel'),c=t.plCrop!=null&&im._pl.cells[t.plCrop];if(cs){if(c){cs.hidden=false;Object.assign(cs.style,{left:c.x*100+'%',top:c.y*100+'%',width:c.w*100+'%',height:c.h*100+'%'})}else cs.hidden=true}}

/* ---------- ubah + undo ---------- */
function plSnap(){const t=thUi(),im=t.imgs[t.sel];if(!plOn(im))return;(t.plU=t.plU||[]).push({id:im.id,L:JSON.stringify(im.deco.L)});if(t.plU.length>40)t.plU.shift();t.plR=[]}
/* snapshot seluruh carousel (✦ buat / ubah): susunan slide + L setiap slide */
function plSnapAll(){const t=thUi();return {all:1,imgs:t.imgs.slice(),Ls:t.imgs.map(x=>JSON.stringify(x.deco.L||null)),sel:t.sel}}
function plSwap(from,to){const t=thUi(),s=(t[from]||[]).pop();if(!s)return toast(from==='plU'?'Tiada lagi untuk undo':'Tiada lagi untuk redo');
  if(s.all){(t[to]=t[to]||[]).push(plSnapAll());t.imgs=s.imgs;s.imgs.forEach((x,i)=>{x.deco.L=JSON.parse(s.Ls[i])});t.sel=Math.max(0,Math.min(s.sel,t.imgs.length-1));t.step=t.imgs.length?2:1;t.plSel=null;t.plCrop=null;t.plMsg=null;thDirty();render(true);if(typeof plThumbs==='function')plThumbs(t);return}const im=t.imgs.find(x=>x.id===s.id);if(!im)return;
  (t[to]=t[to]||[]).push({id:im.id,L:JSON.stringify(im.deco.L||null)});im.deco.L=JSON.parse(s.L);t.sel=t.imgs.indexOf(im);t.plSel=null;t.plCrop=null;thDirty();render(true)}
A.plUndo=()=>plSwap('plU','plR');A.plRedo=()=>plSwap('plR','plU');
function plDef(k,im,tx){const old=im.deco.L,G=plGaya(),texts=tx?tx.map(String):old&&old.lines?old.lines.map(l=>l.t||''):String(thDecoText(im)||'').split('\n').map(s=>s.trim()).filter(Boolean).slice(0,6);
  const R=PL_ROLE[k],lines=R.map((r,i)=>({t:texts[i]||'',f:r[0],sz:r[1],x:r[2],y:r[3],al:r[4],ph:r[5]}));
  for(let i=R.length;i<texts.length;i++)if(texts[i])lines.push({t:texts[i],f:'n',sz:38,x:.5,y:Math.min(.95,.3+.07*(i-R.length)),al:'c',ph:'tulisan'});
  return {k,lines,cells:old&&old.cells?old.cells:[{m:'fill',z:1,px:0,py:0}],sh:old?old.sh??80:(k==='free'?0:80),shh:old?old.shh??55:55,bg:old&&old.bg||G.bg,ink:old&&old.ink||G.ink,blank:old&&old.blank?1:0,els:old&&old.els?old.els:[]}}
A.plLay=el=>{const t=thUi(),im=t.imgs[t.sel];if(!im)return;const k=el.dataset.x;plSnap();
  if(!k){if(im.deco.L)im.deco.L.k=''}else{im.deco.L=plDef(k,im);if(!im.ratio||im.ratio==='asal')im.ratio='4:5'}
  t.plSel=null;t.pcSel=null;t.plCrop=null;t.plEdit=null;thDirty();render(true)};
const plLine=()=>{const t=thUi(),L=plL();return L&&t.plSel!=null?L.lines[t.plSel]:null};
A.plFont=el=>{const l=plLine();if(!l)return;plSnap();l.f=el.dataset.x;thDirty();render(true)};
A.plSz=el=>{const l=plLine();if(!l)return;plSnap();l.sz=Math.max(16,Math.min(260,Math.round(l.sz*(el.dataset.x==='+'?1.12:1/1.12))));thDirty();plPaint()};
A.plInk=el=>{const l=plLine();if(!l)return;plSnap();l.c=el.dataset.x||'';thDirty();render(true)};
A.plDelL=()=>{const t=thUi(),L=plL();if(!L||t.plSel==null)return;plSnap();L.lines.splice(t.plSel,1);t.plSel=null;thDirty();render(true)};
A.plAddL=()=>{const t=thUi(),L=plL();if(!L)return;plSnap();L.lines.push({t:'',f:'n',sz:44,x:.5,y:.5,al:'c',ph:'tulisan baru'});t.plSel=L.lines.length-1;thDirty();render(true)};
A.plBg=el=>{const L=plL();if(!L)return;plSnap();L.bg=el.dataset.x;L.ink=/^#(1d|2|3)/i.test(el.dataset.x)?'#ffffff':'#1d1b22';thDirty();render(true)};
A.plDesel=()=>{const t=thUi();t.plSel=null;render(true)};
/* crop */
A.plCropM=el=>{const t=thUi(),L=plL();if(!L||t.plCrop==null)return;plSnap();const c=L.cells[t.plCrop];c.m=el.dataset.x;c.z=1;c.px=0;c.py=0;thDirty();render(true)};
A.plCropDone=()=>{const t=thUi();t.plCrop=null;render(true)};
A.plCellPick=()=>{const t=thUi(),i=t.plCrop??t.plPick;if(i==null)return;plPickCell(i)};
function plPickCell(i){const t=thUi(),im=t.imgs[t.sel];pickFile('image/*',f=>{const url=URL.createObjectURL(f),m=new Image();m.onload=()=>{const k=Math.min(1,1440/Math.max(m.naturalWidth,m.naturalHeight)),c=document.createElement('canvas');
    c.width=Math.round(m.naturalWidth*k);c.height=Math.round(m.naturalHeight*k);c.getContext('2d').drawImage(m,0,0,c.width,c.height);URL.revokeObjectURL(url);
    if(!plOn(im))return;plSnap();const L=im.deco.L;L.cells[i]=Object.assign({m:'fill',z:1,px:0,py:0},L.cells[i]||{},{src:c.toDataURL('image/jpeg',.88),z:1,px:0,py:0});if(i===0)L.blank=0;thDirty();render(true)};m.src=url},false)}
/* slide: tambah slide teks, alih kiri / kanan */
A.plAddText=()=>{const t=thUi();if(t.imgs.length>=10)return toast('Maksimum 10 slide');const c=document.createElement('canvas');c.width=1080;c.height=1350;const x=c.getContext('2d');x.fillStyle=plGaya().bg;x.fillRect(0,0,1080,1350);
  c.toBlob(b=>{thAddImgs([new File([b],'slide-teks.png',{type:'image/png'})]);const im=t.imgs[t.imgs.length-1];if(!im)return;im.pre='asli';im.e=Object.assign({},TH_PRE.asli);im.ratio='4:5';im.deco.t='';
    im.deco.L=plDef('text',im);im.deco.L.blank=1;t.sel=t.imgs.length-1;t.step=2;thDirty();render(true)},'image/png')};
function plReorder(t,i,j){if(i===j||i<0||j<0||j>=t.imgs.length)return;const u=t.plU=t.plU||[];u.push(plSnapAll());if(u.length>40)u.shift();t.plR=[];t.imgs.splice(j,0,t.imgs.splice(i,1)[0]);t.sel=j;t.lasso=false;t.plSel=null;t.plCrop=null;t.plEdit=null;thDirty();render(true)}
A.plMove=el=>{const t=thUi();plReorder(t,t.sel,t.sel+(+el.dataset.x))};

let plRailDrag=null,plRailClick=false;
function plRailDown(e){if(plRailDrag&&e.pointerType==='touch'&&!e.isPrimary){plRailEnd();return}if(!e.isPrimary||e.button!==0)return;plRailClick=false;const btn=e.target.closest('.pe-rail .thth[data-act="thSel"]');if(!btn||!ui.th||ui.th.imgs.length<2)return;const t=ui.th,i=+btn.dataset.x,d=plRailDrag={btn,rail:btn.parentElement,t,im:t.imgs[i],i,j:i,id:e.pointerId,x:e.clientX,y:e.clientY};d.timer=setTimeout(()=>{if(plRailDrag!==d||!btn.isConnected)return;const r=btn.getBoundingClientRect();d.ghost=btn.cloneNode(true);d.ghost.removeAttribute('data-act');d.ghost.setAttribute('aria-hidden','true');d.ghost.tabIndex=-1;d.ghost.classList.add('pl-lift');d.ghost.style.cssText='width:'+r.width+'px;height:'+r.height+'px';document.body.append(d.ghost);window.plHold=true;btn.setPointerCapture(d.id);d.rail.classList.add('pl-dragging');btn.classList.add('pl-drag-src');plRailFrame(d)},450)}
function plRailFrame(d){if(!d.btn.isConnected){plRailEnd();return}d.ghost.style.left=d.x+'px';d.ghost.style.top=d.y+'px';const r=d.rail.getBoundingClientRect();if(d.x<r.left+24)d.rail.scrollLeft-=6;else if(d.x>r.right-24)d.rail.scrollLeft+=6;plRailFrameTarget(d,d.x);d.rail.querySelectorAll('[data-act="thSel"]').forEach(b=>b.classList.toggle('pl-drop',d.i!==d.j&&+b.dataset.x===d.j));d.frame=requestAnimationFrame(()=>plRailFrame(d))}
function plRailMove(e){const d=plRailDrag;if(!d||d.id!==e.pointerId)return;if(!d.ghost&&Math.hypot(e.clientX-d.x,e.clientY-d.y)>8){plRailEnd();return}if(d.ghost){d.x=e.clientX;d.y=e.clientY;if(e.cancelable)e.preventDefault()}}
function plRailEnd(e){const d=plRailDrag;if(!d||(e&&e.pointerId!==d.id))return;plRailDrag=null;clearTimeout(d.timer);if(!d.ghost)return;plRailClick=true;window.plHold=false;cancelAnimationFrame(d.frame);d.ghost.remove();d.rail.classList.remove('pl-dragging');d.btn.classList.remove('pl-drag-src');d.rail.querySelector('.pl-drop')?.classList.remove('pl-drop');if(d.btn.hasPointerCapture(d.id))d.btn.releasePointerCapture(d.id);if(e?.type==='pointerup'&&ui.th===d.t&&d.t.imgs[d.i]===d.im){plRailFrameTarget(d,e.clientX);if(d.i!==d.j){plReorder(d.t,d.i,d.j);return}}if(renderPending)render(true)}
function plRailFrameTarget(d,x){let dist=Infinity;d.rail.querySelectorAll('[data-act="thSel"]').forEach(b=>{const r=b.getBoundingClientRect(),dx=Math.abs(x-r.left-r.width/2);if(dx<dist){dist=dx;d.j=+b.dataset.x}})}
document.addEventListener('pointerdown',plRailDown);
document.addEventListener('pointermove',plRailMove,{passive:false});
['pointerup','pointercancel','lostpointercapture'].forEach(k=>document.addEventListener(k,plRailEnd));
document.addEventListener('touchmove',e=>{if(plRailDrag?.ghost&&e.cancelable)e.preventDefault()},{capture:true,passive:false});
document.addEventListener('contextmenu',e=>{if(plRailDrag&&e.target.closest('.pe-rail'))e.preventDefault()});
document.addEventListener('dragstart',e=>{if(plRailDrag&&e.target.closest('.pe-rail'))e.preventDefault()});
document.addEventListener('click',e=>{if(plRailClick&&e.detail){plRailClick=false;e.preventDefault();e.stopImmediatePropagation()}},true);


/* ---------- skrin Edit (mod layout) ---------- */
function plChips(im){const k=plOn(im)?im.deco.L.k:'';return `<div class="pl-chips" role="group" aria-label="Layout slide"><button type="button" class="pl-chip ${!k?'on':''}" data-act="plLay" data-x="">Doodle</button>${Object.entries(PL_LAY).map(([x,l])=>`<button type="button" class="pl-chip ${k===x?'on':''}" data-act="plLay" data-x="${x}">${l}</button>`).join('')}</div>`}
const plThumb=x=>`<img ${x._th?`data-plth="${x.id}" src="${x._th}"`:`data-plth="${x.id}" src="${x.url}" style="filter:${thFilter(x.e)}"`} alt="">`;
function plEdit(t,im){const L=im.deco.L,k=plRatio(im),n=t.imgs.length,l=t.plSel!=null?L.lines[t.plSel]:null,crop=t.plCrop!=null?L.cells[t.plCrop]:null;
  if(l==null)t.plSel=null;plReady(im).then(()=>plPaint());requestAnimationFrame(plPaint);
  const sl=(f,lab,v,min,max)=>`<label class="thsl"><span>${lab}<b id="plV_${f}">${v}%</b></span><input type="range" min="${min}" max="${max}" step="1" value="${v}" data-pls="${f}"></label>`;
  const tools=crop?`<div class="pl-tools">${sl('z','Besar',Math.round((crop.z||1)*100),30,400)}</div><div class="pl-tools"><button class="btn sm" data-act="plCellPick">${IC.up}Tukar gambar</button><span class="meta">Seret untuk alih, cubit untuk besar / kecil.</span></div>`
    :l?`<div class="pl-tools">${Object.keys(PL_F).map(x=>`<button type="button" class="pl-chip ${l.f===x?'on':''}" data-act="plFont" data-x="${x}" style="font:${plFS(x).replace('SZ','15')}">${PL_SLOT[x]}</button>`).join('')}<button class="btn sm" data-act="plSz" data-x="-" aria-label="Kecilkan">A−</button><button class="btn sm" data-act="plSz" data-x="+" aria-label="Besarkan">A+</button></div>
      <div class="pl-tools">${PL_INK.map(c=>`<button type="button" class="pl-sw ${(l.c||'')===c?'on':''}" style="background:${c}" data-act="plInk" data-x="${c}" aria-label="Warna ${c}"></button>`).join('')}<button class="btn sm" data-act="plInk" data-x="">Auto</button><button class="btn icon sm bad" data-act="plDelL" aria-label="Buang tulisan ni">${IC.trash}</button><button class="btn sm" data-act="plDesel">Siap</button></div>`
    :`<div class="pl-tools">${plFull(L)?sl('sh','Bayang',L.sh??80,0,100)+sl('shh','Tinggi bayang',L.shh??55,10,100):`<span class="num">Latar</span>${PL_BG.map(c=>`<button type="button" class="pl-sw ${L.bg===c?'on':''}" style="background:${c}" data-act="plBg" data-x="${c}" aria-label="Latar ${c}"></button>`).join('')}`}</div><div class="pl-tools"><button class="btn sm" data-act="plAddL">${IC.plus}Tulisan</button><span class="meta">Ketik tulisan untuk pilih, dua ketik untuk taip, dua ketik gambar untuk crop.</span></div>`;
  return `<div class="card big glass pe-ed pl-ed">
    <div class="rowh" style="align-items:center"><span class="num">Slide ${t.sel+1} / ${n} · ${PL_LAY[L.k]}</span><span class="pl-ur"><button class="btn sm" data-act="plUndo">Undo</button><button class="btn sm" data-act="plRedo">Redo</button></span></div>
    <div class="pl-stage" style="aspect-ratio:${k};width:min(100%,calc(46vh*${k.toFixed(4)}))"><canvas id="plCv"></canvas><div id="plOv"><i class="pl-gv" hidden></i><i class="pl-gh" hidden></i><i class="pl-sel" hidden></i><i class="pl-csel" hidden></i></div>
      ${crop?`<div class="pl-crop"><button type="button" class="${crop.m==='full'?'on':''}" data-act="plCropM" data-x="full">Tunjuk penuh</button><button type="button" class="${crop.m!=='full'?'on':''}" data-act="plCropM" data-x="fill">Isi frame</button><button type="button" class="k" data-act="plCropDone">Siap</button></div>`:''}
      <button class="btn icon sm bad pe-del" data-act="thDelImg" aria-label="Buang slide ni">${IC.trash}</button></div>
    <div class="thrail pe-rail pl-rail">${t.imgs.map((x,i)=>`<button class="thth ${i===t.sel?'on':''}" data-act="thSel" data-x="${i}" aria-label="Slide ${i+1}">${plThumb(x)}</button>`).join('')}${n<10?`<button class="thth add" data-act="plAddText" aria-label="Tambah slide teks">${IC.plus}</button>`:''}${n>1?`<button class="btn sm" data-act="plMove" data-x="-1" aria-label="Alih slide ke kiri"${t.sel?'':' disabled'}>‹</button><button class="btn sm" data-act="plMove" data-x="1" aria-label="Alih slide ke kanan"${t.sel<n-1?'':' disabled'}>›</button>`:''}</div>
    ${plFixBox(t)}
    ${plChips(im)}
    ${tools}
    <textarea class="inp pe-tx" id="plTx" data-plt="1" rows="1" placeholder="Satu baris = satu tulisan atas slide">${esc(L.lines.map(x=>x.t||'').join('\n'))}</textarea>
    <details class="pe-more"${t.more?' open':''}><summary>Lain-lain</summary>
      <div class="rowh" style="align-items:center;margin:8px 0 2px"><span class="num">Laras gambar</span><button class="btn sm" data-act="peE0">Asal</button></div>
      ${['b','Cerah',-40,40,'c','Kontras',-40,40,'s','Warna',-60,60,'w','Hangat / sejuk',-40,40].reduce((a,v,i,arr)=>i%4?a:a+`<label class="thsl"><span>${arr[i+1]}<b data-v="${v}">${im.e[v]>0?'+':''}${im.e[v]}</b></span><input type="range" min="${arr[i+2]}" max="${arr[i+3]}" step="1" value="${im.e[v]}" data-thsl="${v}"></label>`,'')}
      <span class="num" style="display:block;margin:12px 0 6px">Saiz asas</span>
      <div class="btns" style="gap:6px">${['4:5','3:4','1:1','9:16'].map(r=>`<button class="btn sm ${(im.ratio==='asal'?'4:5':im.ratio)===r?'solid tab':''}" data-act="thRatio" data-x="${r}">${r}</button>`).join('')}</div>
      ${plGayaHtml()}
    </details>
    <div class="pe-act"><button class="btn" data-act="peDl" data-x="">${peDlLab('edit')}</button><button class="btn solid tab" data-act="peStep" data-x="3">Seterusnya</button></div></div>`}

/* slider + kotak tulisan */
document.addEventListener('input',e=>{const el=e.target;if(!el.dataset)return;const t=ui.th;if(!t)return;const im=t.imgs[t.sel];if(!plOn(im))return;const L=im.deco.L;
  if(el.dataset.pls){const f=el.dataset.pls,v=+el.value;if(!t._pls){plSnap();t._pls=1}if(f==='z'){if(t.plCrop!=null)L.cells[t.plCrop].z=v/100}else L[f]=v;const b=$('#plV_'+f);if(b)b.textContent=v+'%';thDirty();plPaint();return}
  if(el.dataset.thsl){plPaint();return}
  if(el.dataset.plt){const rows=el.value.split('\n');if(!t._plt){plSnap();t._plt=1}
    rows.forEach((s,i)=>{if(L.lines[i])L.lines[i].t=s;else L.lines.push({t:s,f:'n',sz:38,x:.5,y:Math.min(.95,(L.lines.length?L.lines[L.lines.length-1].y:.4)+.07),al:'c',ph:'tulisan'})});
    for(let i=rows.length;i<L.lines.length;i++)L.lines[i].t='';peGrow(el);thDirty();plPaint()}});
document.addEventListener('change',e=>{const t=ui.th;if(t){t._pls=0;t._plt=0}});

/* ---------- jari atas slide ---------- */
const PL_SNAP=.018;
function plFrac(e,cv){const r=cv.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height}}
const plIn=(p,b,pad)=>b&&p.x>b.x-pad&&p.x<b.x+b.w+pad&&p.y>b.y-pad&&p.y<b.y+b.h+pad;
/* kotak yang dipusing: titik sentuh dipusing balik ke rangka kotak dulu */
function plInR(im,p,b,pad){if(!b)return false;if(!b.r)return plIn(p,b,pad);const k=plRatio(im),cx=b.x+b.w/2,cy=b.y+b.h/2,a=-b.r*Math.PI/180,dx=p.x-cx,dy=(p.y-cy)/k;return plIn({x:cx+dx*Math.cos(a)-dy*Math.sin(a),y:cy+(dx*Math.sin(a)+dy*Math.cos(a))*k},b,pad)}
function plHitL(im,p){const B=im._pl&&im._pl.lines||[];for(let i=B.length-1;i>=0;i--)if(plInR(im,p,B[i],.015))return i;return -1}
function plHitC(im,p){const B=im._pl&&im._pl.cells||[];for(let i=B.length-1;i>=0;i--)if(plIn(p,B[i],0))return i;return -1}
function plGuide(v,h,drag){const ov=$('#plOv');if(!ov)return;ov.querySelector('.pl-gv').hidden=!v;ov.querySelector('.pl-gh').hidden=!h;const sf=ov.querySelector('.pc-safe');if(sf)sf.hidden=!drag}
function pcHitE(im,p){const B=im._pl&&im._pl.els||[];for(let i=B.length-1;i>=0;i--)if(plInR(im,p,B[i],.01))return i;return -1}
function plDown(e){const cv=e.target;if(!cv||cv.id!=='plCv')return;const t=thUi(),im=t.imgs[t.sel];if(!plOn(im)||!im._pl)return;e.preventDefault();
  const P=ui.plP||(ui.plP={ptr:new Map()});P.ptr.set(e.pointerId,plFrac(e,cv));try{cv.setPointerCapture(e.pointerId)}catch(_){}
  const p=plFrac(e,cv),L=im.deco.L,now=Date.now(),dbl=P.lt&&now-P.lt<320&&Math.hypot(p.x-P.lp.x,p.y-P.lp.y)<.05;P.lt=dbl?0:now;P.lp=p;P.cv=cv;P.im=im;P.moved=false;
  if(t.plEdit!=null)plEditEnd();
  if(P.ptr.size===2&&t.pcSel!=null&&t.plCrop==null&&(L.els||[])[t.pcSel]){const [a,b]=[...P.ptr.values()],k=plRatio(im),el=L.els[t.pcSel];if(P.mode!=='el')plSnap();P.mode='elpinch';P.ei=t.pcSel;P.d0=Math.hypot(a.x-b.x,(a.y-b.y)/k)||.01;P.a0=Math.atan2((b.y-a.y)/k,b.x-a.x);P.w0=el.w;P.r0=el.r||0;return}
  if(P.ptr.size===2&&t.plCrop!=null){const [a,b]=[...P.ptr.values()];P.mode='pinch';P.d0=Math.hypot(a.x-b.x,a.y-b.y);P.z0=L.cells[t.plCrop].z||1;return}
  if(t.plCrop!=null){const c=L.cells[t.plCrop];plSnap();P.mode='pan';P.p0=p;P.c0={px:c.px||0,py:c.py||0};return}
  const li=plHitL(im,p);
  if(li>=0){if(dbl){P.mode='edit';P.li=li;return}const l=L.lines[li],b=im._pl.lines[li];plSnap();if(l.al==='l'){l.x=b.x+b.w/2;l.al='c'}l.y=b.y+b.h/2;l.m=1;
    t.plSel=li;t.pcSel=null;P.mode='line';P.li=li;P.off={x:p.x-l.x,y:p.y-(b.y+b.h/2)};plOv();P.sel=1;return}
  const ei=pcHitE(im,p);
  if(ei>=0){const el=L.els[ei];plSnap();t.pcSel=ei;t.plSel=null;P.mode='el';P.ei=ei;P.off={x:p.x-el.x,y:p.y-el.y};plOv();return}
  const ci=plHitC(im,p);
  if(ci>=0){const empty=!(ci===0&&!L.blank)&&!(L.cells[ci]&&L.cells[ci].src);if(empty){P.mode='pick';P.ci=ci;return}if(dbl){P.mode='crop';P.ci=ci;return}}
  P.mode='none';if(t.plSel!=null||t.pcSel!=null){t.plSel=null;t.pcSel=null;P.redraw=1}}
function plMove(e){const P=ui.plP;if(!P||!P.ptr.has(e.pointerId))return;const t=thUi(),im=P.im,L=im&&im.deco.L;if(!L)return;const p=plFrac(e,P.cv);P.ptr.set(e.pointerId,p);if(e.cancelable)e.preventDefault();
  if(P.mode==='pinch'&&P.ptr.size>=2){const [a,b]=[...P.ptr.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);L.cells[t.plCrop].z=Math.max(.3,Math.min(4,P.z0*d/(P.d0||1)));P.moved=true}
  else if(P.mode==='pan'){const c=L.cells[t.plCrop],b=im._pl.cells[t.plCrop];if(!b)return;c.px=Math.max(-1.5,Math.min(1.5,P.c0.px+(p.x-P.p0.x)/b.w*2));c.py=Math.max(-1.5,Math.min(1.5,P.c0.py+(p.y-P.p0.y)/b.h*2));P.moved=true}
  else if(P.mode==='line'){const l=L.lines[P.li];let x=p.x-P.off.x,y=p.y-P.off.y;if(Math.hypot(x-l.x,y-l.y)<.004&&!P.moved)return;
    const sv=Math.abs(x-.5)<PL_SNAP,sh=Math.abs(y-.5)<PL_SNAP;if(sv)x=.5;if(sh)y=.5;l.x=Math.max(0,Math.min(1,x));l.y=Math.max(0,Math.min(1,y));plGuide(sv,sh,1);P.moved=true}
  else if(P.mode==='el'){const el=(L.els||[])[P.ei];if(!el)return;let x=p.x-P.off.x,y=p.y-P.off.y;if(Math.hypot(x-el.x,y-el.y)<.004&&!P.moved)return;
    const sv=Math.abs(x-.5)<PL_SNAP,sh=Math.abs(y-.5)<PL_SNAP;if(sv)x=.5;if(sh)y=.5;el.x=Math.max(0,Math.min(1,x));el.y=Math.max(0,Math.min(1,y));plGuide(sv,sh,1);P.moved=true}
  else if(P.mode==='elpinch'&&P.ptr.size>=2){const el=(L.els||[])[P.ei];if(!el)return;const [a,b]=[...P.ptr.values()],k=plRatio(im),d=Math.hypot(a.x-b.x,(a.y-b.y)/k),ang=Math.atan2((b.y-a.y)/k,b.x-a.x);
    el.w=Math.max(.05,Math.min(1.6,P.w0*d/P.d0));let r=P.r0+(ang-P.a0)*180/Math.PI;r=((r+540)%360)-180;el.r=Math.abs(r)<4?0:Math.round(r);P.moved=true}
  else return;
  if(!P.raf)P.raf=requestAnimationFrame(()=>{P.raf=0;plPaint()})}
function plUp(e){const P=ui.plP;if(!P||!P.ptr.has(e.pointerId))return;P.ptr.delete(e.pointerId);if(P.ptr.size)return;const t=thUi();plGuide(false,false,0);
  const m=P.mode;P.mode='';
  if(m==='edit')return plEditStart(P.li);
  if(m==='crop'){t.plCrop=P.ci;t.plSel=null;render(true);return}
  if(m==='pick'){plPickCell(P.ci);return}
  if(m==='line'||m==='el'||m==='elpinch'){if(P.moved)thDirty();else if(t.plU&&t.plU.length)t.plU.pop();render(true);return}
  if(m==='pan'||m==='pinch'){if(P.moved)thDirty();else if(m==='pan'&&t.plU&&t.plU.length)t.plU.pop();const z=$('#plV_z'),ip=document.querySelector('[data-pls="z"]'),c=P.im.deco.L.cells[t.plCrop];if(c&&ip){ip.value=Math.round(c.z*100);if(z)z.textContent=ip.value+'%'}return}
  if(P.redraw){P.redraw=0;render(true)}}
document.addEventListener('pointerdown',plDown,{passive:false});document.addEventListener('pointermove',plMove,{passive:false});
document.addEventListener('pointerup',plUp);document.addEventListener('pointercancel',plUp);

/* taip terus atas slide: kotak input di tempat tulisan tu, tulisan asal disorok semasa taip */
function plEditStart(i){const t=thUi(),im=t.imgs[t.sel],ov=$('#plOv'),cv=$('#plCv');if(!plOn(im)||!ov||!cv||!im._pl.lines[i])return;const l=im.deco.L.lines[i],b=im._pl.lines[i];
  t.plSel=i;t.plEdit=i;plSnap();plPaint();const W=cv.getBoundingClientRect().width,inp=document.createElement('input');inp.className='pl-in';inp.value=l.t||'';inp.setAttribute('enterkeyhint','done');inp.setAttribute('aria-label','Tulisan');
  Object.assign(inp.style,{left:'4%',width:'92%',top:(b.y*100)+'%',height:Math.max(b.h*100,6)+'%',font:plFont(l,W/1080,false),color:l.c||(plFull(im.deco.L)?'#fff':(im.deco.L.ink||'#1d1b22'))});
  inp.addEventListener('input',()=>{l.t=inp.value;thDirty();const tx=$('#plTx');if(tx)tx.value=im.deco.L.lines.map(x=>x.t||'').join('\n')});
  inp.addEventListener('keydown',ev=>{if(ev.key==='Enter'){ev.preventDefault();inp.blur()}});inp.addEventListener('blur',()=>plEditEnd());
  ov.appendChild(inp);inp.focus();try{inp.setSelectionRange(inp.value.length,inp.value.length)}catch(_){}}
function plEditEnd(){const t=thUi();if(t.plEdit==null)return;t.plEdit=null;document.querySelectorAll('.pl-in').forEach(n=>n.remove());render(true)}

/* ---- Fasa 5 B (11 Dis 2026): 4 jenis highlight sama dengan Gaya › Set (block / line / big / colour), warna utama set ---- */
const plLum=c=>{const m=String(c||'').replace('#','');const h=m.length===3?m.split('').map(q=>q+q).join(''):m.slice(0,6);const v=[0,2,4].map(i=>parseInt(h.substr(i,2),16)/255);return isNaN(v[0])?1:.2126*v[0]+.7152*v[1]+.0722*v[2]};
function plHlWord(x,w,px,py,h,k,c){if(!w)return;const ww=x.measureText(w).width;x.save();
  if(k==='block'){const p=h*.14;x.shadowColor='transparent';x.fillStyle=c;x.beginPath();if(x.roundRect)x.roundRect(px-p,py-h*.56,ww+2*p,h*1.12,h*.2);else x.rect(px-p,py-h*.56,ww+2*p,h*1.12);x.fill();x.fillStyle=plLum(c)>.6?'#1d1b22':'#ffffff';x.fillText(w,px,py)}
  else if(k==='line'){x.fillText(w,px,py);x.shadowColor='transparent';x.strokeStyle=c;x.lineWidth=Math.max(3,h*.09);x.lineCap='round';const y=py+h*.44;x.beginPath();x.moveTo(px,y);x.quadraticCurveTo(px+ww*.3,y+h*.12,px+ww*.55,y);x.quadraticCurveTo(px+ww*.8,y-h*.1,px+ww,y+h*.04);x.stroke()}
  else if(k==='big'){x.fillStyle=c;x.translate(px,py);x.scale(1.2,1.2);x.fillText(w,0,0)}
  else{x.fillStyle=c;x.fillText(w,px,py)}
  x.restore()}
