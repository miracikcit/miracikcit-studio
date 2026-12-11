/* ---------- SET GAYA (30 Nov 2026; Fasa 5 B 11 Dis 2026, lakaran https://claude.ai/artifact/TGSvti5eRrgtuq71AWjuMe) ----------
   Segmen Set tab Gaya. 8 set bina dalam (GSETS enjin Editor, src/editor.js) + set sendiri koleksi `gsets` (status aktif; Editor baca gsFromDoc).
   SATU skrin Set (gsEdit): Font · Colour · Highlight · Motion, pratonton atas frame video terakhir (Drive thumbnail fail final terbaru).
   Medan baru doc: one (1 = satu font semua), col {t, k} (k = warna utama), hlk block|line|big|colour, mo {tr cut|fade|slide|zoom, cap word|line|off},
   pal (warna diambil dari gambar, 0 token). Set bina dalam diubah = SALINAN (base). Set dari screenshot, Tukar font satu-satu, Selaraskan font
   dan set lalai ikut folder DIBUANG (Fasa 5 D); lalai ikut jenis video = kad gaya (rujukan, settings/main.gcDef). */
const GS_BUILT=[
 ['halus','Halus + Tebal',[['Poppins',300,0,'#fff',.47],['Poppins',800,0,'#fff',.68],['Poppins',300,0,'#fff',.43]]],
 ['krim','Tangan + Krim',[['Patrick Hand SC',400,0,'#fff',.32],['Fredoka',700,0,'#fff',.75],['Caveat',700,0,'#fff',.31]]],
 ['pastel','Italic + Pastel',[['Instrument Serif',400,1,'#fff',.5],['Poppins',800,0,'#f6a8d8',.65],['Poppins',800,0,'#f7e27c',.58]]],
 ['tinggi','Huruf Tinggi',[['Anton',400,0,'#d9a72f',.75,'upper'],['Libre Caslon Text',400,0,'#fff6e4',.33],['Anton',400,0,'#fff',.75,'upper']]],
 ['butter','Butter + Italic',[['Poppins',800,0,'#fbf3a6',.8],['Instrument Serif',400,1,'#fbf3a6',.8],['Poppins',500,0,'#fff',.26]]],
 ['campur','Pastel Campur',[['Fredoka',700,0,'#a9c6ff',.8],['Fredoka',700,0,'#f7e27c',.8],['Fredoka',700,0,'#f6a8d8',.8]]],
 ['sign','Sans + Tandatangan',[['Poppins',800,0,'#fff',.7],['Mrs Saint Delafield',400,0,'#fff',1.05],['Libre Caslon Text',400,0,'#fff',.42]]],
 ['lilac','Lilac 3D',[['Poppins',800,0,'#e3b5f2',.68],['Poppins',800,0,'#e3b5f2',.68],['Poppins',800,0,'#fff',.8,'upper']]]];
const GS_TXT=['perah mop','tak payah','baldi pun'];
const gsLoaded=new Set();
function gsFont(f,w,i){if(!f)return;const k=f+'|'+w+'|'+(i?1:0);if(gsLoaded.has(k))return;gsLoaded.add(k);
  const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family='+encodeURIComponent(f).replace(/%20/g,'+')+':ital,wght@'+(i?1:0)+','+(w||400)+'&display=swap';document.head.appendChild(l)}
const gsSafe=f=>String(f||'Poppins').replace(/[^A-Za-z0-9 ]/g,'');
/* satu baris pratonton: [fon, tebal, italic, warna, saiz (em, 1 = 20% lebar kad), huruf] */
function gsPrev(lines,txt){return `<div class="gsprev"><div>${lines.map((L,k)=>{if(!L)return '';gsFont(L[0],L[1],L[2]);
  return `<span style="font-family:'${gsSafe(L[0])}',sans-serif;font-weight:${+L[1]||400};font-style:${L[2]?'italic':'normal'};color:${/^#[0-9a-f]{3,8}$/i.test(L[3])?L[3]:'#fff'};font-size:${(+L[4]||.5).toFixed(2)}em;text-transform:${{upper:'uppercase',lower:'lowercase',title:'capitalize'}[L[5]]||'none'}">${esc((txt&&txt[k])||GS_TXT[k])}</span>`}).join('')}</div></div>`}
/* baris set sendiri: saiz ikut templat Hx enjin (a, c = 8.6cqw, b = 20cqw) x peratus set */
const gsOrd=d=>Array.isArray(d.ord)&&d.ord.length===3&&['a','b','c'].every(k=>d.ord.includes(k))?d.ord:['a','b','c'];
const gsDocLines=d=>gsOrd(d).map(r=>{const L=d[r];if(!L||!L.f)return null;return [L.f,L.w,L.i,L.c,(r==='b'?1:.43)*(+L.size||100)/100,L.u]});
const gsUser=()=>S.gsets.filter(g=>g.status==='aktif'&&g.b&&g.b.f).sort((a,b)=>(b.updated||0)-(a.updated||0));
const gsName=id=>{if(!id)return 'Belum pilih';const b=GS_BUILT.find(x=>x[0]===id);if(b)return b[1];const u=S.gsets.find(g=>'u-'+g.id===id);return u?(u.name||'Set saya'):'Belum pilih'};
function gsView(){const st=gsStarId(),all=gsAll(),me=all.find(x=>x[0]===st),rest=all.filter(x=>x!==me);   /* 11 Dis (Mira pening): bintang sahaja kad besar, set lain petak kecil */
  return `${me?`<p class="eyebrow" style="margin:0 0 8px">★ My default</p>${gsRoleCard(me[0],me[1],me[2],me[3],me[4])}`:`<div class="card glass gspickst"><b>Pick your ★ default</b><span class="meta">Tap a set below, then ★ Make default. It is used for video titles and photo posts.</span></div>`}
   <p class="eyebrow" style="margin:16px 0 8px">${me?'Other sets':'All sets'} · ${rest.length}</p>
   <div class="gsmini">${rest.map(x=>`<button type="button" class="gsmi" data-act="gsMini" data-id="${esc(x[0])}">${x[2]}<b>${esc(x[1].name||'Set saya')}</b>${x[3]?'<small>mine</small>':''}</button>`).join('')}</div>
   <div class="btns" style="margin-top:16px"><button type="button" class="btn sm" data-act="gsEdit" data-id="new">${IC.plus}New set</button></div>`}
const gsAll=()=>gsUser().map(g=>['u-'+g.id,g,gsPrev(gsDocLines(g),gsOrd(g).map(r=>g.txt&&g.txt[r])),1,gsDocLines(g)]).concat(GS_BUILT.map(b=>[b[0],gsBuiltDoc(b),gsPrev(b[2]),0,b[2]]));
A.gsMini=el=>{const x=gsAll().find(y=>y[0]===el.dataset.id);if(x)modal(`<div class="gsmodal">${gsRoleCard(x[0],x[1],x[2],x[3],x[4])}</div><div class="btns" style="justify-content:space-between;margin-top:10px">${x[3]?`<button class="btn bad" data-act="gsDrop" data-id="${esc(x[0].slice(2))}">Delete set</button>`:'<span></span>'}<button class="btn solid tab" data-act="closeModal">Done</button></div>`)};
/* 4 Dis 2026 (Fasa 2): grid rujukan + Jadikan Set pindah ke segmen Rujukan: tekan gambar > Jadikan Set (tetingkap inOpen, inspiration.js) */
A.gsDrop=el=>{const id=el.dataset.id;confirmBox('Buang set ni?',()=>{closeModal();del('gsets',id);toast('Set dibuang')})};
const gsF=x=>x&&x.f?{f:x.f,w:+x.w||400,i:x.i?1:0}:null;
function gsBuiltDoc(b){const L=(x,k)=>({f:x[0],w:x[1],i:x[2]?1:0,c:x[3],u:x[5]||'',al:'',size:Math.max(40,Math.min(220,Math.round(x[4]/(k==='b'?1:.43)*100/10)*10))}),p=GS_PL[b[0]];
  return {name:b[1],base:b[0],a:L(b[2][0],'a'),b:L(b[2][1],'b'),c:L(b[2][2],'c'),cap:{f:p[2][0],w:p[2][1],z:1}}}
/* font setiap peranan: t = [besar, kecil...], h = sama kecuali hl, c = caption */
function gsRoles(d){const tb=gsF(d.b),sm=[gsF(d.a),gsF(d.c)].filter(Boolean),ts=sm.length?sm:[tb],h=d.hl||{},own=!!(gsF(h.b)||gsF(h.s));
  const uniq=l=>l.filter((x,i)=>x&&l.findIndex(y=>y&&y.f===x.f&&y.w===x.w&&y.i===x.i)===i);
  return {t:uniq([tb].concat(ts)),h:own?uniq([gsF(h.b)||tb].concat(gsF(h.s)?[gsF(h.s)]:ts)):null,c:gsF(d.cap)||gsF(d.a)||tb}}
function gsFams(d){const r=gsRoles(d);return [...new Set(r.t.concat(r.h||[],[r.c]).filter(Boolean).map(x=>x.f))]}
const gsFontHtml=l=>l.filter(Boolean).map(x=>{gsFont(x.f,x.w,x.i);return `<span style="font-family:'${gsSafe(x.f)}',sans-serif;font-weight:${x.w};font-style:${x.i?'italic':'normal'}">${esc(typeof rkShow==='function'?rkShow(x.f):x.f)}</span>`}).join(' + ');
function gsRoleCard(id,d,prev,user,lines){const st=gsStarId()===id,fams=gsFams(d),k=gsHk(d),c=gsMain(d),m=gsMo(d),row=(lab,html)=>`<div class="gsrl"><i>${lab}</i><em>${html}</em></div>`;
  return `<div class="card glass gsrole${st?' star':''}"><div class="gsrh"><button type="button" class="gsrp" data-act="gsEdit" data-id="${esc(id)}" aria-label="Edit set ${esc(d.name||'Set saya')}">${prev}</button>
     <div><b>${esc(d.name||'Set saya')}</b>${st?'<span class="gsbadge star">★ Default</span>':''}${user?'<small>my set</small>':''}</div></div>
    ${row('Font',fams.length===1?gsFontHtml([gsF(d.b)]):`<span class="gssame">${fams.length} fonts</span>`)}${row('Colour',`<span class="gsdot" style="background:${esc(c)}"></span>`)}${row('Highlight',`<span class="gshl">${gsHlHtml('word',k,c)}</span>`)}${row('Motion',esc((GS_TR.find(x=>x[0]===m.tr)||GS_TR[0])[1]+' · '+(GS_CAP.find(x=>x[0]===m.cap)||GS_CAP[0])[1]))}
    ${gsFour(id,prev,lines)}<div class="btns gsbt"><button type="button" class="btn sm solid tab" data-act="gsEdit" data-id="${esc(id)}">Edit set</button>${st?'':`<button type="button" class="btn sm gsmk" data-act="gsStar" data-id="${esc(id)}">★ Make default</button>`}</div></div>`}
/* doc set yang boleh diubah untuk id kad. Set bina dalam = salinan baru (disimpan hanya bila Mira betul-betul pilih font) */
function gsEditable(id){if(id.indexOf('u-')===0){const g=get('gsets',id.slice(2));return g?JSON.parse(JSON.stringify(g)):null}
  const b=GS_BUILT.find(x=>x[0]===id);if(!b)return null;const d=gsBuiltDoc(b);
  return Object.assign(d,{name:(b[1]+' (aku)').slice(0,40),status:'aktif',pct:100,from:'salin',base:b[0],tf:{},capStyle:'bigkey',fxf:d.b.f,key:{f:d.b.f,w:d.b.w,i:d.b.i},col:{t:d.a.c,k:d.b.c},_new:1})}
function gsPut(d){const nw=!!d._new;delete d._new;const g=save('gsets',d,nw);return g&&g.id?g.id:d.id}
const gsRak=k=>(typeof rkAll==='function'?rkAll():[]).filter(Q=>Q.v&&(k==='th'?rkOn(Q,'t')&&rkOn(Q,'h'):rkOn(Q,k))&&!(k==='c'&&Q.i));   /* th = Tajuk dan Highlight sekali */
const gsIs=(x,Q)=>!!x&&x.f===Q.f&&(+x.w||400)===(+Q.w||400)&&!x.i===!Q.i;
/* ---- Photo Editor: Gaya aku ikut Set Gaya (peai.js plGayaHtml). s = tajuk (baris besar), h = baris kecil / tangan, n = caption ---- */
const GS_PL={halus:[['Poppins',800,0],['Poppins',300,0],['Poppins',500,0]],krim:[['Fredoka',700,0],['Patrick Hand SC',400,0],['Patrick Hand SC',400,0]],pastel:[['Poppins',800,0],['Instrument Serif',400,1],['Instrument Serif',400,0]],
 tinggi:[['Anton',400,0],['Libre Caslon Text',400,0],['Josefin Sans',300,0]],butter:[['Poppins',800,0],['Instrument Serif',400,1],['Poppins',500,0]],campur:[['Fredoka',700,0],['Fredoka',700,0],['Fredoka',700,0]],
 sign:[['Poppins',800,0],['Mrs Saint Delafield',400,0],['Libre Caslon Text',400,0]],lilac:[['Poppins',800,0],['Caveat',500,0],['Caveat',500,0]]};
const gsPhOk=p=>!!p&&Array.isArray(p.f)&&p.f.length===3&&p.f.every(L=>Array.isArray(L)&&L[0]);
function gsPlSets(){return gsUser().map(g=>{const sm=g.a||g.c||g.b,cp=g.cap||sm,ph=gsPhOk(g.ph)?g.ph:null;return {id:'u-'+g.id,n:g.name||'Set saya',f:ph?ph.f:[[g.b.f,g.b.w,g.b.i],[sm.f,sm.w,sm.i],[cp.f,cp.w,0]],bg:ph&&ph.bg,ink:ph&&ph.ink,hk:gsHk(g),hc:gsMain(g)}}).concat(GS_BUILT.map(b=>({id:b[0],n:b[1],f:GS_PL[b[0]],hk:GS_HKB[b[0]]||'big',hc:GS_BK[b[0]]})))}
function gsPlApply(id,quiet){const s=gsPlSets().find(x=>x.id===id);if(!s)return;const css=L=>(L[2]?'italic ':'')+(+L[1]||400)+" SZpx '"+gsSafe(L[0])+"',sans-serif",fam={};
  s.f.forEach(L=>{gsFont(L[0],L[1],L[2]);fam[gsSafe(L[0])]=css(L)});
  /* satu keluarga satu gaya: tajuk menang kalau keluarga sama dipakai dua peranan */
  fam[gsSafe(s.f[2][0])]=css(s.f[2]);fam[gsSafe(s.f[1][0])]=css(s.f[1]);fam[gsSafe(s.f[0][0])]=css(s.f[0]);
  const C=c=>/^#[0-9a-f]{3,8}$/i.test(c||'')?c:'';
  plSetSettings({plGaya:Object.assign({},plGaya(),{s:gsSafe(s.f[0][0]),h:gsSafe(s.f[1][0]),n:gsSafe(s.f[2][0]),gs:s.id,fam,hk:s.hk||'block',hc:C(s.hc)||'#ff8fb1'},C(s.bg)?{bg:s.bg}:{},C(s.ink)?{ink:s.ink}:{})});plFontsP=null;plFonts().then(()=>{if(typeof plPaint==='function')plPaint()});
  try{const t=ui.th;if(t&&(C(s.bg)||C(s.ink))){t.imgs.forEach(x=>{const L=x.deco&&x.deco.L;if(L&&L.blank&&C(s.bg))L.bg=s.bg;if(L&&C(s.ink)&&!plFull(L))L.ink=s.ink});thDirty()}}catch(e){}   /* slide yang sedang dibuka ikut warna set, sama macam plGayaSet */
  if(quiet)return;if(document.querySelector('#modal .pl-gaya'))A.plGaya();else render(true);toast('Carousel guna set "'+s.n+'"')}
A.plGSet=el=>gsPlApply(el.dataset.x);
/* ---- Cover reel ikut Set Gaya (editor.js edCoverModal; Mac mini design_kits.slide_set). def = baris a / b / c + cap untuk PIL ---- */
function gsCoverSets(){const L=(x,size)=>({f:x[0],w:x[1],i:x[2]?1:0,c:x[3],u:x[5]||'',size});
  return gsUser().map(g=>({id:'u-'+g.id,n:g.name||'Set saya',lines:gsDocLines(g),def:{a:g.a,b:g.b,c:g.c,cap:g.cap}}))
    .concat(GS_BUILT.map(b=>({id:b[0],n:b[1],lines:b[2],def:{a:L(b[2][0],Math.round(b[2][0][4]/.43*100)),b:L(b[2][1],Math.round(b[2][1][4]*100)),c:L(b[2][2],Math.round(b[2][2][4]/.43*100)),cap:{f:GS_PL[b[0]][2][0],w:GS_PL[b[0]][2][1],i:0}}})))}
/* ---- Gaya Mira Fasa 1 (11 Dis 2026, Mira lulus lakaran https://claude.ai/artifact/7KZ7Agcs68dg7j8C29vYbm) ----
   SATU set bintang = lalai semua tempat: settings/main.gsStar ('krim' | 'u-<id>').
   - Editor: video baru pakai set folder (gsFold) dulu, kalau tiada = set bintang (ed-boot.js ED_GSDEF); cip "Back to my style" bila lari.
   - Photo: bintang ditukar = Gaya aku ikut sekali (gsPlApply). plGaya.gs !== bintang = "Off style" (peai.js plGayaHtml).
   - Bahagian gambar set = doc.ph {f:[[tajuk],[tangan],[kecil]] (f, w, i), bg, ink}; tiada ph = diterbit dari font set (gsPlSets).
     "Save to my style" dalam Gaya aku tulis ph ke set bintang (set bina dalam = salinan dulu, bintang pindah ke salinan).
   - Cover reel: kit lalai = set bintang (editor.js A.edCover). Draf pertama auto: mac-mini/sbhs.py gs_default(). */
const gsStarId=()=>{const s=(S.settings&&S.settings.gsStar)||'';return s&&(GS_BUILT.some(b=>b[0]===s)||gsUser().some(g=>'u-'+g.id===s))?s:''};
const gsSetOk=()=>{if(DB&&S.settings===null){toast('Settings not loaded yet. Try again in a moment');return false}return true};
A.gsStar=el=>{const id=el.dataset.id;if(!gsSetOk()||!gsPlSets().some(x=>x.id===id))return;plSetSettings({gsStar:id});gsPlApply(id,1);if(document.querySelector('#modal .gsmodal'))closeModal();render(true);toast('★ "'+gsName(id)+'" is now your default for video and photo')};
/* empat pratonton pada kad set: tajuk video, cover (baris tajuk set), slide gambar dan story (font gambar set) */
function gsFour(id,prev,lines){const P=(gsPlSets().find(x=>x.id===id)||{}).f;if(!P||!lines)return '';const G=plGaya(),u=gsUser().find(g=>'u-'+g.id===id),ph=u&&gsPhOk(u.ph)?u.ph:{};
  const pl=(ink,z)=>[[P[1][0],P[1][1],P[1][2],ink,.34*z],[P[0][0],P[0][1],P[0][2],ink,.62*z],[P[2][0],P[2][1],P[2][2],ink,.26*z]],bg=/^#[0-9a-f]{3,8}$/i.test(ph.bg||'')?ph.bg:G.bg,ink=/^#[0-9a-f]{3,8}$/i.test(ph.ink||'')?ph.ink:G.ink;
  const f=(c,h,l,st)=>`<figure class="${c}"${st||''}>${h}<figcaption>${l}</figcaption></figure>`;
  return `<div class="gs4">${f('t916',prev,'Video title')}${f('t916',gsPrev(lines,['mop paling','senang','aku pernah guna']),'Cover')}${f('t34 sl',gsPrev(pl(ink,1),['sebab 1','perah','tangan tak basah']),'Photo slide',` style="--bgc:${esc(bg)}"`)}${f('t916',gsPrev(pl('#ffffff',1),['baru sampai','mop baru','jom try']),'Story')}</div>`}
/* Gaya aku (Photo) lari dari set bintang? */
const gsPlOff=()=>{const st=gsStarId();return !!st&&plGaya().gs!==st};
A.plGSave=()=>{const st=gsStarId();if(!st||!gsSetOk())return;const G=plGaya(),L=k=>{const c=String(plFS(k)||'');return [gsSafe(G[k]),+((c.match(/\b(\d{3})\b/)||[0,400])[1]),/^italic/.test(c)?1:0]};
  const d=gsEditable(st);if(!d)return;const copy=!!d._new;d.ph={f:[L('s'),L('h'),L('n')],bg:G.bg,ink:G.ink};const nid=gsPut(d);
  const sid=copy?'u-'+nid:st;plSetSettings(Object.assign({plGaya:Object.assign({},G,{gs:sid})},copy?{gsStar:sid}:{}));
  if(document.querySelector('#modal .pl-gaya'))A.plGaya();else render(true);toast(copy?'Saved as "'+d.name+'" (your copy). It is now ★ Default':'Saved to ★ "'+(d.name||'Set saya')+'"')};
/* font set bintang ditukar di Studio = Gaya aku (Photo) ikut sekali, selagi Photo memang sedang ikut bintang */
function gsStarSync(d){try{const st=gsStarId();if(st&&d&&st==='u-'+d.id&&plGaya().gs===st)gsPlApply(st,1)}catch(e){}}
/* ---- Fasa 5 B (11 Dis 2026): SATU skrin Set. Font · Colour · Highlight · Motion. Motion = Style Board (Editor baca mo; Photo abaikan) ---- */
const GS_HK=[['block','Block','Colour box'],['line','Line','Hand underline'],['big','Big','Bigger word'],['colour','Colour','Colour only']];
const GS_TR=[['cut','Cut'],['fade','Fade'],['slide','Slide'],['zoom','Zoom']];
const GS_CAP=[['word','Word by word'],['line','Line']];   /* Editor tiada mod caption off (p111), jadi tiada pilihan Off */
const GS_SW=['#ffd447','#fbf1c7','#f6a8d8','#ff8fb1','#a9c6ff','#b9d18f','#e8a06b','#e3b5f2','#ffffff','#1d1b22'];
const GS_HKB={campur:'colour',lilac:'colour'};   /* set bina dalam: capStyle biasa = warna sahaja, lain = kata besar */
const GS_BK={halus:'#ffd447',krim:'#fbf1c7',pastel:'#f6a8d8',tinggi:'#d9a72f',butter:'#fbf3a6',campur:'#a9c6ff',sign:'#ffd447',lilac:'#e3b5f2'};
const gsHex=c=>/^#[0-9a-f]{6}$/i.test(c||'')?c:'';
const gsHk=d=>(d&&GS_HK.some(h=>h[0]===d.hlk)&&d.hlk)||(d&&d.base&&GS_HKB[d.base])||(d&&d.capStyle==='biasa'?'colour':'big');
const gsMain=d=>(d&&d.col&&gsHex(d.col.k)&&(d.ck||d.col.k.toLowerCase()!=='#ffffff')?d.col.k:'')||(d&&d.base&&GS_BK[d.base])||(d&&d.col&&gsHex(d.col.k))||'#ffd447';
const gsMo=d=>{const m=Object.assign({tr:'cut',cap:'word'},(d&&d.mo)||{});if(!GS_CAP.some(x=>x[0]===m.cap))m.cap='word';return m};
const gsLum=c=>{const h=(gsHex(c)||'#ffffff').slice(1);return [0,2,4].map(i=>parseInt(h.substr(i,2),16)/255).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0)};
function gsHlHtml(w,k,c){const W=esc(w);
  if(k==='block')return `<span style="background:${c};color:${gsLum(c)>.6?'#1d1b22':'#fff'};padding:0 .22em;border-radius:.2em">${W}</span>`;
  if(k==='line')return `<span style="text-decoration:underline wavy ${c};text-decoration-thickness:.09em;text-underline-offset:.22em">${W}</span>`;
  if(k==='big')return `<span style="font-size:1.35em;color:${c}">${W}</span>`;
  return `<span style="color:${c}">${W}</span>`}
/* frame video terakhir = gambar Drive fail final paling baru (sheetView) */
function gsFrame(){try{const sv=sheetView();let b=null;[...((sv&&sv.gf)||new Map()).values()].flat().forEach(f=>{if(f&&f.drive&&(!b||(+f.mtime||0)>(+b.mtime||0)))b=f});return b?b.drive:''}catch(e){return ''}}
function gsEPrev(d){const F=gsF(d.b)||{f:'Poppins',w:800,i:0},C=gsF(d.cap)||F,k=gsHk(d),c=gsMain(d),m=gsMo(d),fr=gsFrame();gsFont(F.f,F.w,F.i);gsFont(C.f,C.w,0);
  return `<div class="gse-pv"${fr?` style="background-image:url('https://drive.google.com/thumbnail?id=${encodeURIComponent(fr)}&sz=w720')"`:''}><span class="gse-lab">${fr?'Frame from your last video':'Sample'}</span>
    <div class="gse-ti tr-${m.tr}" style="font-family:'${gsSafe(F.f)}',sans-serif;font-weight:${F.w};font-style:${F.i?'italic':'normal'};color:${esc(gsHex(d.b&&d.b.c)||'#ffffff')}">Bilik ni ${gsHlHtml('cantik',k,c)} gila</div>
    ${m.cap==='off'?'':`<span class="gse-cap" style="font-family:'${gsSafe(C.f)}',sans-serif;font-weight:${C.w}">${m.cap==='line'?'satu baris penuh sekali keluar':'satu · satu · perkataan'}</span>`}</div>`}
function gsEHtml(){const u=ui.gsE,d=u.d,seg=u.seg||'font';let body='';
  if(seg==='font'){const L=gsRak('th'),cur=gsF(d.b),fams=gsFams(d);
    body=`<p class="gse-l">From Rak Font · one font for title, highlight and caption</p>${fams.length>1?`<p class="meta">This set has ${fams.length} fonts now. Tap one to use it everywhere.</p>`:''}
      ${L.length?`<div class="gse-chips">${L.map(Q=>{if(typeof rkLoad==='function')rkLoad(Q);gsFont(Q.f,Q.w,Q.i);return `<button type="button" class="chip${fams.length===1&&gsIs(cur,Q)?' on':''}" data-act="gsEFont" data-f="${esc(Q.f)}" data-w="${+Q.w||400}" data-i="${Q.i?1:0}" style="font-family:'${gsSafe(Q.f)}',sans-serif;font-weight:${+Q.w||400};font-style:${Q.i?'italic':'normal'}">${esc(typeof rkShow==='function'?rkShow(Q.f):Q.f)}</button>`}).join('')}</div>`:'<p class="meta">Font list not loaded yet. Close and open Studio again.</p>'}`}
  else if(seg==='colour'){const c=gsMain(d).toLowerCase(),pal=[...new Set((d.pal||[]).concat(GS_SW).map(x=>String(x).toLowerCase()))].filter(gsHex);
    body=`<p class="gse-l">Main colour · highlight and keywords</p><div class="gse-sw">${pal.map(x=>`<button type="button" class="gse-s${x===c?' on':''}" style="background:${esc(x)}" data-act="gsECol" data-c="${esc(x)}" aria-label="Colour ${esc(x)}"></button>`).join('')}</div>
      <label class="btn sm gse-pick">${IC.plus}Take colours from a photo<input type="file" accept="image/*" id="gseImg" hidden></label>${(d.pal||[]).length?'<p class="meta">Colours from your photo come first.</p>':''}`}
  else if(seg==='hl'){const k=gsHk(d),c=gsMain(d);
    body=`<p class="gse-l">Highlight look · tap, see it above</p><div class="gse-hl">${GS_HK.map(h=>`<button type="button" class="gse-h${h[0]===k?' on':''}" data-act="gsEHl" data-x="${h[0]}"><span class="gse-hs">${gsHlHtml('word',h[0],c)}</span><small>${h[2]}</small></button>`).join('')}</div>`}
  else{const m=gsMo(d),ch=(L,key)=>`<div class="gse-chips">${L.map(x=>`<button type="button" class="chip${m[key]===x[0]?' on':''}" data-act="gsEMo" data-k="${key}" data-x="${x[0]}">${x[1]}</button>`).join('')}</div>`;
    body=`<p class="gse-l">Transition</p>${ch(GS_TR,'tr')}<p class="gse-l">Caption</p>${ch(GS_CAP,'cap')}<p class="meta">Videos use all of this. Photo posts use the colour and highlight only.</p>`}
  return `<div class="gse"><div class="gse-top"><button type="button" class="btn sm" data-act="closeModal">Cancel</button><input class="inp" id="gseName" value="${esc(d.name||'')}" placeholder="Set name" aria-label="Set name"><button type="button" class="btn sm solid tab" data-act="gsESave">Save</button></div>
    ${gsEPrev(d)}<div class="seg gse-seg">${[['font','Font'],['colour','Colour'],['hl','Highlight'],['motion','Motion']].map(x=>`<button type="button" class="${x[0]===seg?'on':''}" data-act="gsESeg" data-x="${x[0]}">${x[1]}</button>`).join('')}</div>
    <div class="gse-body">${body}</div>${u.copy?'<p class="meta gse-note">Built-in set: Save makes your own copy.</p>':''}</div>`}
const gsEKeep=()=>{const n=$('#gseName');if(n&&ui.gsE)ui.gsE.d.name=n.value};
const gsEDraw=()=>{gsEKeep();const m=$('#modal'),y=m?m.scrollTop:0;modal(gsEHtml());const n=$('#modal');if(n)n.scrollTop=y};
A.gsEdit=el=>{const id=el.dataset.id,st=gsStarId();let d,sid=id;
  if(id==='new'){d=gsEditable(st||'halus');if(!d)return;sid='';delete d.id;delete d.created;delete d.updated;d._new=1;d.name='My set';d.status='aktif';d.pct=100}
  else d=gsEditable(id);if(!d)return;
  ui.gsE={id:sid,d,seg:'font',copy:!!d._new&&id!=='new'};closeModal();setTimeout(gsEDraw,0)};
A.gsESeg=el=>{if(!ui.gsE)return;ui.gsE.seg=el.dataset.x;gsEDraw()};
A.gsEFont=el=>{const u=ui.gsE;if(!u)return;const d=u.d,F={f:el.dataset.f,w:+el.dataset.w||400,i:+el.dataset.i?1:0};
  ['a','b','c'].forEach(r=>{d[r]=Object.assign({},d[r]||d.b,F)});d.cap={f:F.f,w:F.w,z:+(d.cap&&d.cap.z)||1};d.key={f:F.f,w:F.w,i:F.i};d.fxf=F.f;delete d.hl;d.one=1;
  if(d.base){d.tf={a:F,b:F,c:F};d.capx=1}d.ph=Object.assign({},d.ph||{},{f:[[F.f,F.w,F.i],[F.f,F.w,F.i],[F.f,F.w,0]]});gsEDraw()};
A.gsECol=el=>{const u=ui.gsE;if(!u)return;u.d.col={t:(u.d.col&&gsHex(u.d.col.t))||'#ffffff',k:el.dataset.c};u.d.ck=1;gsEDraw()};
A.gsEHl=el=>{const u=ui.gsE;if(!u)return;u.d.hlk=el.dataset.x;gsEDraw()};
A.gsEMo=el=>{const u=ui.gsE;if(!u)return;u.d.mo=Object.assign(gsMo(u.d),{[el.dataset.k]:el.dataset.x});gsEDraw()};
/* Ambil warna dari gambar: piksel sahaja, tiada AI. 6 warna paling banyak yang berbeza */
function gsPickCols(file){return new Promise((ok,no)=>{const r=new FileReader();r.onerror=no;r.onload=()=>{const im=new Image();im.onerror=no;im.onload=()=>{const N=64,cv=document.createElement('canvas');cv.width=cv.height=N;const x=cv.getContext('2d');x.drawImage(im,0,0,N,N);
  const px=x.getImageData(0,0,N,N).data,B=new Map();for(let i=0;i<px.length;i+=4){if(px[i+3]<128)continue;const k=(px[i]>>4)+','+(px[i+1]>>4)+','+(px[i+2]>>4),o=B.get(k)||{n:0,r:0,g:0,b:0};o.n++;o.r+=px[i];o.g+=px[i+1];o.b+=px[i+2];B.set(k,o)}
  const L=[...B.values()].sort((a,b)=>b.n-a.n).map(o=>[o.r/o.n,o.g/o.n,o.b/o.n]),out=[];
  L.forEach(c=>{if(out.length<6&&out.every(q=>Math.hypot(q[0]-c[0],q[1]-c[1],q[2]-c[2])>60))out.push(c)});
  ok(out.map(c=>'#'+c.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('')))};im.src=r.result};r.readAsDataURL(file)})}
document.addEventListener('change',async e=>{if(!e.target||e.target.id!=='gseImg'||!ui.gsE)return;const f=e.target.files&&e.target.files[0];if(!f)return;
  const u0=ui.gsE;try{const c=await gsPickCols(f);if(ui.gsE!==u0||!$('#modal .gse'))return;if(!c.length)return toast('No colours found in that photo');u0.d.pal=c;u0.seg='colour';gsEDraw();toast(c.length+' colours taken from your photo')}catch(er){toast('Could not read that photo')}});
A.gsESave=()=>{const u=ui.gsE;if(!u||!gsSetOk())return;gsEKeep();const d=u.d,st=gsStarId(),wasStar=!!u.id&&u.id===st,nw=!!d._new;
  d.name=String(d.name||'').trim().slice(0,40)||'My set';d.status='aktif';d.pct=100;d.updated=Date.now();
  const sid='u-'+gsPut(d);if((wasStar&&nw)||!st)plSetSettings({gsStar:sid});
  ui.gsE=null;closeModal();setTimeout(()=>{if(gsStarId()===sid)gsPlApply(sid,1);render(true)},50);
  toast(!st?'Saved. "'+d.name+'" is now your ★ default':wasStar&&nw?'Saved as your copy. It is now ★ Default':'Saved "'+d.name+'"')};
