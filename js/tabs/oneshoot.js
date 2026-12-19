/* ---------- ONE SHOOT (8 Dis 2026, Mira lulus lakaran v3 https://claude.ai/artifact/YPacNn5SFiEsmTiaFZHJvy) ----------
   Satu footage jadi banyak video. Duduk DALAM kad projek tab Edit (toedit.js panggil osRows), folder 03. VLOG & RUMAH dan 05. CREATIVE.
   Koleksi `oneshoot`, id = sbIdOf(key). st: scan (Claude tengok footage sekali) → ask (Mira jawab semua sekali) → run (baris status) | style (Copy New Style).
   Job (mac-mini/oneshoot.py): os_start, os_go {ks, model}, os_style. Semua buka sesi Claude di Terminal Mac mini.
   Baris status dikira DI SINI dari data sedia ada: tracker editor (parts id = k, url, final), kad pov (os, osk), set stories (os), ytlong.
   Keputusan Mira: label English + description Melayu; penanda Low / Medium / High (pvLv, bukan angka); satu warna setiap jenis video (OS_T);
   Send All pilih Opus Medium / Opus High; tiada gaya Hotel; VO yang masuk kemudian tunjuk kos tambahan.
   19 Dis 2026 (Mira setuju cadangan henti, pelan aliran v5 https://claude.ai/artifact/7v72gNxXzoeuVX2bdixzmV): skrin Answer Claude DIBUANG untuk
   sesi baru (doc auto=1): Claude guna ayat POV + momen sendiri dan `note` Mira, terus buat video (oneshoot.py auto_go). Skrin Answer kekal untuk
   doc lama st 'ask' sahaja. st 'wait' = kad pakej dihantar sebelum Filter siap; Mac mini mula sendiri bila Filter siap (ftapis → kick_wait).
   Kad pakej (chat lain bina skrin): panggil osQueue({key,stage,name,pick,note}). */
const OS_T={vlog:['Vlog','#3F7FB8'],pov:['POV','#D0608F'],vo:['VO','#7A68B3'],long:['YouTube Long','#1F6F6B'],short:['YouTube Shorts','#5FB3A8'],story:['Stories','#E39A62']};
const OS_COL=[['asal','Original','Tiada perubahan warna.'],['cerah','Cerah Bersih','Untuk dalam rumah, lampu malam dan momen tenang.'],['hidup','Warna Hidup','Untuk luar rumah, siang, main dan makanan.']];
const OS_MAX={pov:5,clip:4,photo:4};   /* Stories: satu set paling banyak 4 item (stories.py) */
const osOn=r=>r.kind==='f'&&/^0[35]\./.test(r.stage||'')&&!/^POV /i.test(r.name||'')&&!HELPER_DIR.test(r.name||'')&&!(typeof nvReel==='function'&&nvReel(nvOf(r)));   /* 14 Dis: projek Make New Video = satu reel, tiada One Shoot */
const osTy=(t,l)=>`<span class="pill osty" style="--t:${OS_T[t][1]}">${esc(l||OS_T[t][0])}</span>`;
const osLv=(l,n)=>typeof pvLv==='function'?pvLv(l,n||''):'';
const osNo=()=>`<span class="pvlv none"><i></i><i></i><i></i>Tanpa Claude</span>`;
const osDef=()=>({vlog:1,sty:'voa',pov:3,vo:1,vom:'later',long:0,short:0,clip:3,photo:3,col:'cerah'});
const osAt=r=>`data-id="${esc(r.key)}" data-x="${esc(r.stage)}" data-n="${esc(r.name)}"`;
const osErr=m=>toast('Could not send: '+String((m&&m.message)||m||'').slice(0,80));
/* Mac mini baca rekod dari Sheet: tunggu tulisan sampai dulu (macam Tapis), baru masukkan job. Gagal hantar = bahagian tak kekal 'sedang dibuat'. */
async function osSaved(id){if(typeof DB==='undefined'||!DB)return;const dc=DB.collection('oneshoot').doc(id);if(!dc.pending)return;
  for(let i=0;i<60&&dc.pending();i++)await new Promise(r=>setTimeout(r,500));if(dc.pending())throw new Error('Belum sampai ke Sheet. Semak internet, cuba lagi')}
const osUnq=(id,ks)=>{const d=get('oneshoot',id);if(d&&ks&&ks.length)save('oneshoot',Object.assign({},d,{parts:(d.parts||[]).map(p=>ks.includes(p.k)&&p.ph==='q'?Object.assign({},p,{ph:''}):p)}))};
const osJob=(id,jk,type,inp,ks)=>osSaved(id).then(()=>jobGo(jk,type,inp,{est:40,lab:'Opening Claude session',x:ks})).catch(e=>{osUnq(id,ks);osErr(e)});
/* Kad projek kekal dalam tab Edit selagi One Shoot belum habis (toEditFolders panggil ini), walaupun video pertama dah final */
function osLive(key){const d=get('oneshoot',sbIdOf(key));if(!d||!d.st||d.closed)return false;if(d.st!=='run')return true;
  const st=key.split('/')[0],r={kind:'f',key,stage:st,name:key.slice(st.length+1)},e=typeof edFor==='function'?edFor(key,r.name):null;
  return (d.parts||[]).some(p=>!osPart(d,p,r,e).done)}
/* Senarai video dari pilihan. cur = parts sedia ada (+ Add Video): POV sambung nombor, jenis lain tak diulang */
function osMk(p,cur){const C=cur||[],has=k=>C.some(x=>x.k===k),P=[],n0=C.filter(x=>x.t==='pov').length;
  if(p.vlog&&!has('vlog'))P.push({k:'vlog',t:'vlog',name:'Vlog'});
  for(let i=1;i<=(p.pov||0);i++)P.push({k:'pov'+(n0+i),t:'pov',name:'POV '+(n0+i)});
  if(p.vo&&!has('vo'))P.push({k:'vo',t:'vo',name:'VO',later:p.vom==='later'?1:0});
  if(p.long&&!has('long'))P.push({k:'long',t:'long',name:'YouTube Long'});
  if(p.short&&!has('short'))P.push({k:'short',t:'short',name:'YouTube Shorts'});
  if(((p.clip||0)+(p.photo||0))&&!has('story'))P.push({k:'story',t:'story',name:'Stories',clip:p.clip||0,photo:p.photo||0});
  return P}
const osNow=p=>p.t==='vlog'||p.t==='pov'||(p.t==='vo'&&!p.later);   /* dibuat terus masa Send All */

/* ---- baris status dalam kad projek ---- */
function osPart(d,p,r,e){const x=osPart0(d,p,r,e),er=jbErr('os:'+d.id+':'+p.k);if(er&&!x.done)x.ds='Did not work: '+er.m;return x}
function osPart0(d,p,r,e){const id=d.id,ep=edParts(e).find(x=>x.id===p.k)||null,jk='os:'+id+':'+p.k,run=jbOf(jk)||jbOf('os:'+id);
  const busy=(st)=>({st:st||p.st||'Claude is making it',tone:'var(--c)',spin:1,btn:d.chat?`<a class="btn sm" href="${esc(d.chat)}" target="_blank" rel="noopener">${IC.ext}Chat</a>`:''});
  const go=(lab,lv,ds)=>({st:'Ready to start',tone:'var(--warn)',ds,btn:run?jbBtn(jbOf(jk)?jk:'os:'+id,'Opening'):`<button class="btn sm solid" data-act="osGo" data-id="${esc(r.key)}" data-k="${esc(p.k)}"${off2()?' disabled':''}>${lab}</button>${lv?osLv(lv):''}`});
  const fin=k=>{const x=edParts(e).find(y=>y.id===k);return !!(x&&x.final)};
  if(p.t==='pov'){const c=(S.pov||[]).find(x=>x.os===id&&x.osk===p.k),b=l=>`<button class="btn sm solid" data-act="go" data-id="pov">${l}</button>`;
    if(c&&c.st==='siap')return {done:1};
    if(c&&c.st==='semak')return {st:'Ready to check',tone:'var(--warn)',ds:'Tengok final dalam tab POV, lulus atau baiki.',btn:b('Check')};
    if(c&&c.st==='idea')return {st:'Idea to approve',tone:'var(--warn)',ds:'Lulus atau ubah ayat dalam tab POV.',btn:b('Open POV')};
    if(c&&c.st==='giliran')return {st:'Approved, in the queue',tone:'var(--c)',ds:'Tekan Make now dalam tab POV, atau tunggu gilirannya.',btn:b('Open POV')};
    return p.ph==='q'?busy(c&&c.status):go('Make',  'Medium','Belum dihantar ke Claude.')}
  if(p.t==='vlog'||p.t==='vo'){
    if(ep&&ep.final)return {done:1};
    if(ep&&isEdUrl(ep.url))return {st:'Draft ready',tone:'var(--warn)',ds:'Semak dan ubah draf dalam app Editor.',btn:`<button class="btn sm solid" data-act="edGo" data-u="${esc(ep.url)}">${IC.ext}Open Editor</button>`};
    if(p.ph==='q')return busy(ep&&ep.status);
    if(p.t==='vo'){const v=typeof voState==='function'?voState(r):null;
      if(v&&v.ok)return go('Make VO video','Medium','VO dah ada. Kos tambahan: Claude buka sesi baru untuk video VO.');
      return {st:'Waiting for your voice',tone:'var(--warn)',ds:'Cakap bebas, tiada skrip. Kos tambahan bila VO masuk.',btn:`<button class="btn sm solid" data-act="voGo" data-id="${esc(voId(r.name))}" data-x="${esc(r.stage)}" data-n="${esc(r.name)}">Record</button>${osLv('Medium')}`}}
    return go('Make','High','Belum dihantar ke Claude.')}
  if(p.t==='long'){const y=(S.ytlong||[]).find(x=>x.folder===d.key);
    if(y&&y.st==='export')return {done:1};
    if(p.ph==='q'||y)return {st:y&&y.st==='clips'?'Clips ready for CapCut':'Session opened',tone:'var(--c)',ds:'Sambung dalam tab YouTube.',btn:`<button class="btn sm solid" data-act="go" data-id="youtube">Open YouTube</button>`};
    return {st:'Ready to start',tone:'var(--warn)',ds:'Chat baru, guna nota footage yang sama.',btn:jbOf(jk)?jbBtn(jk,'Opening'):`<button class="btn sm solid" data-act="osLong" data-id="${esc(r.key)}"${off2()?' disabled':''}>Start</button>${osLv('High')}`}}
  if(p.t==='short'){if(p.ph==='done')return {done:1};if(p.ph==='q')return busy();
    return fin('vo')?go('Make Shorts','Low','Versi tulisan English dari video VO yang dah final.'):{st:'After the VO video is final',tone:'var(--muted)',ds:'Shorts dibuat dari video VO yang dah final.'}}
  if(p.t==='story'){const L=(S.stories||[]).filter(x=>x.os===id);
    if(L.length>=(p.clip?1:0)+(p.photo?1:0)&&L.every(x=>/^(ok|posted|buang)$/.test(x.st||'')))return {done:1};   /* 18 Dis: Discard = tiada ganti, baris selesai */
    const eb=`<button class="btn sm solid" data-act="stEditP" data-id="${esc(id)}" data-x="${esc(d.key||r.key||'')}">Edit Stories</button>`;   /* 18 Dis: satu butang, buka Photo Editor terus (stphoto.js) */
    if(ui.stAfter&&ui.stAfter.os===id)return busy('Mac mini is making Stories · the editor opens by itself');
    if(L.some(x=>x.st==='semak'))return {st:'Ready to approve',tone:'var(--warn)',ds:'Buka terus dalam Photo Editor: ubah ayat, sticker atau gambar, kemudian APPROVE.',btn:eb};
    /* 18 Dis 2026 (Mira lulus lakaran CpJhL7pDUp3Q5tqo9LAc9n): Stories dibuat SEKALI masa Start (sesi tengok footage pilih momen + ayat, Mac mini buat set). Tiada butang Make Stories. */
    if(L.some(x=>x.st==='buat')||d.stRun||p.ph==='q')return busy('Mac mini is making Stories');
    if(d.stErr)return {st:'Stories not made',tone:'var(--bad)',ds:String(d.stErr)+' · Edit Stories = Mac mini cuba pilih sendiri (0 token).',btn:eb};
    if(d.st==='scan')return {st:'Made after Claude watches the footage',tone:'var(--muted)',ds:'Tiada kos tambahan. Gambar dapat satu ayat, boleh ubah dalam Photo Editor.'};
    return {st:'No Stories yet',tone:'var(--muted)',ds:'Edit Stories: Mac mini pilih gambar dari footage (0 token), kemudian editor dibuka.',btn:eb}}
  return {st:p.st||''}}
function osRows(r,e){if(!osOn(r))return '';const d=get('oneshoot',sbIdOf(r.key)),jk='os:'+sbIdOf(r.key),er=jbErr(jk);
  const err=er?`<div class="kalwarn jbf"><b>Did not work</b><span>${esc(er.m)}</span></div>`:'';
  const chat=d&&d.chat?`<a class="btn sm" href="${esc(d.chat)}" target="_blank" rel="noopener">${IC.ext}Open Claude chat</a>`:'';
  if((!d||!d.st||d.closed)&&(e||(typeof nvPkIdle==='function'&&typeof nvOf==='function'&&(nvOf(r)||{}).pkg&&nvPkIdle(nvOf(r)))))return err;   /* 9 Dis: projek dah guna EDIT NOW = tiada butang One Shoot (satu kad satu cara) */
  if(!d||!d.st||d.closed){const lock=typeof ftState==='function'&&!ftState(r.key).ok;   /* 9 Dis (Mira: "kenapa TAPIS tak disuruh dulu"): One Shoot berkunci sampai Tapis siap */
    return `<div class="osbox"><div class="btns">${lock?`<button class="btn osoff" disabled aria-disabled="true">2 · One Shoot</button>`:`<button class="btn solid tab" data-act="osOpen" ${osAt(r)}>2 · One Shoot</button>`}</div><p class="meta">${lock?'Buka selepas langkah 1 Tapis footage siap.':'Satu footage, banyak video. Claude tengok footage sekali sahaja.'}</p>${err}</div>`}
  if(d.st==='scan'||d.st==='style'){const old=Date.now()-(d.sessionAt||d.updated||0)>45*60000,sty=d.st==='style';
    return `<div class="osbox"><p class="eyebrow">One Shoot</p><div class="meta">${sty?'Claude belajar gaya baru "'+esc(d.sname||'')+'", kemudian buat video pertama':'Claude sedang tengok footage'} · ${esc(d.status||'Sesi dibuka')}${sty?'':' · '+(+d.pct||0)+'%'}</div>${sty?'':`<div class="pvbar"><i style="width:${Math.max(2,Math.min(100,+d.pct||0))}%"></i></div>`}
      ${old&&!sty?'<p class="pvq">No news for over 45 minutes. Open the chat, or start again.</p>':''}<div class="btns pvb">${jbOf(jk)?jbBtn(jk,'Opening session')+jbWait(jk):chat}${sty||old?`<button class="btn sm" data-act="osOpen" ${osAt(r)}>${sty?'Continue One Shoot':'Start again'}</button>`:''}</div>${err}</div>`}
  if(d.st==='wait'){const f=typeof ftState==='function'?ftState(r.key):{ok:1},ok=f.ok;
    if(f.need)return `<div class="osbox"><p class="eyebrow">One Shoot</p><p class="pvq">Filter is done. Remove the footage you don't want, then press Lulus · Start. Claude starts after that.</p>
      <div class="btns pvb"><button class="btn sm solid tab" data-act="edGo" data-u="${esc(EDAPP+'&ft='+f.id)}" data-n="${esc(r.name)}">Filter footage</button><button class="btn sm" data-act="osClose" data-id="${esc(r.key)}">Cancel</button></div>${err}</div>`;
    return `<div class="osbox"><p class="eyebrow">One Shoot</p><p class="pvq">${ok?'Filter is done. The Mac mini opens the session soon.':'Waiting for Filter. Then remove the footage you don\'t want and press Lulus · Start.'}</p>
      <div class="btns pvb">${jbOf(jk)?jbBtn(jk,'Opening session')+jbWait(jk):ok?`<button class="btn sm" data-act="osWaitGo" data-id="${esc(r.key)}"${off2()?' disabled':''}>Start now</button>`:''}<button class="btn sm" data-act="osClose" data-id="${esc(r.key)}">Cancel</button></div>${err}</div>`}
  if(d.st==='ask')return `<div class="osbox"><p class="eyebrow">One Shoot</p><div class="btns"><button class="btn solid tab" data-act="osAsk" ${osAt(r)}>Answer Claude</button>${chat}</div><p class="meta">Claude dah tengok footage. Jawab semua soalan sekali, kemudian Send All.</p>${err}</div>`;
  const P=d.parts||[],R=P.map(p=>Object.assign({p},osPart(d,p,r,e))),n=R.filter(x=>x.done).length;
  return `<div class="osbox"><p class="eyebrow">One Shoot · ${n} of ${P.length} done</p><div class="pvbar"><i style="width:${P.length?Math.round(n/P.length*100):0}%"></i></div>
    <div class="osrows">${R.map(x=>`<div class="osrow" style="--t:${OS_T[x.p.t][1]}"><span class="nm">${osTy(x.p.t,x.p.name)}<span class="pill" style="--pc:${x.done?'var(--ok)':x.tone||'var(--muted)'}">${x.spin&&!x.done?'<i class="spin"></i>':''}${esc(x.done?'Done':x.st||'')}</span></span>${x.done?'':`<span class="ac"><span class="meta">${esc(x.ds||(x.p.line||''))}</span><span class="btns">${x.btn||''}</span></span>`}</div>`).join('')}</div>
    <div class="btns pvb"><button class="btn sm" data-act="osOpen" data-add="1" ${osAt(r)}>+ Add Video</button>${osLv('Low')}${n<P.length?`<button class="btn sm" data-act="osClose" data-id="${esc(r.key)}">Close</button>`:''}${jbOf(jk)?jbBtn(jk,'Opening session')+jbWait(jk):''}</div><p class="meta">Tambah POV atau video lain kemudian. Claude guna nota footage yang sama, tak tengok footage semula.</p>${err}</div>`}

/* ---- skrin Pilih (modal) ---- */
function osShow(html){const m=$('#modal'),y=m.scrollTop;modal(html,TAB['to-edit']?TAB['to-edit'].c:undefined);m.scrollTop=y}
const osTog=(t,on,k,body,act)=>`<button type="button" class="osopt" style="--t:${t?OS_T[t][1]:'var(--c)'}" data-act="${act||'osTog'}" data-k="${k}" aria-pressed="${!!on}"><i class="tk"></i><span>${body}</span></button>`;
const osHd=(l,r)=>`<span class="hd">${l}${r||''}</span>`;
const osNum=(t,k,n,body)=>`<div class="osopt${n?' on':''}" style="--t:${OS_T[t][1]}"><span>${body}</span><span class="osnum"><button type="button" data-act="osNum" data-k="${k}" data-x="-1" aria-label="Less"${n?'':' disabled'}>−</button><b>${n}</b><button type="button" data-act="osNum" data-k="${k}" data-x="1" aria-label="More"${n>=OS_MAX[k]?' disabled':''}>+</button></span></div>`;
/* 19 Dis 2026 (Mira: "kenapa masih style lama"): helaian One Shoot projek lama = rupa kad pakej (.nvtk / .nvcu dari newvid.js), pilihan sama macam dulu */
const osCu=l=>typeof nvCu==='function'?nvCu(l):'';
const osTk=(act,k,on,l,s,lv,x,dis)=>`<div class="nvtk${on?' on':''}${dis?' dis':''}"><button type="button" data-act="${act}" data-k="${k}" aria-pressed="${!!on}"${dis?' disabled':''}><i></i><span><b>${l}</b>${s?`<small>${s}</small>`:''}</span></button>${x||''}${lv?osCu(lv):''}</div>`;
const osStp=(k,n,l)=>n?`<span class="nvnum"><button type="button" data-act="osNum" data-k="${k}" data-x="-1" aria-label="Fewer ${l}"${n>1?'':' disabled'}>−</button><b>${n}</b><button type="button" data-act="osNum" data-k="${k}" data-x="1" aria-label="More ${l}"${n>=OS_MAX[k]?' disabled':''}>+</button></span>`:'';
const osPkLv=P=>P.some(x=>x.t==='vlog'||x.t==='vo'||x.t==='long')?'High':P.some(x=>x.t==='pov')?'Medium':P.length?'Low':'None';
function osPick(){const o=ui.os;if(!o)return;const nt=$('#osNt');if(nt)o.note=nt.value;const p=o.p,d=get('oneshoot',o.id),cur=d?(o.add?d.parts||[]:(d.parts||[]).filter(x=>x.sty)):[],has=k=>cur.some(x=>x.k===k),P=osMk(p,cur),n=P.length,m=t=>`<span class="meta">${t}</span>`,R=[];
  const sty=p.vlog&&!has('vlog')?`<div class="nvch sm nvvo"><button type="button" data-act="osSty" data-k="voa" aria-pressed="${p.sty==='voa'}">Vlog Original Audio</button>${/^new:/.test(p.sty||'')?`<button type="button" data-act="osSty" data-k="${esc(p.sty)}" aria-pressed="true">${esc(p.sty.slice(4))}</button>`:''}<button type="button" data-act="osStyle">+ Copy New Style</button></div>`:'';
  const vom=p.vo&&!has('vo')?`<div class="nvch sm nvvo"><button type="button" data-act="osVom" data-k="now" aria-pressed="${p.vom==='now'}">I have my VO now</button><button type="button" data-act="osVom" data-k="later" aria-pressed="${p.vom!=='now'}">Record later</button></div>`:'';
  if(!has('vlog'))R.push(osTk('osTog','vlog',p.vlog,'Vlog','One full story video','High')+sty);
  R.push(osTk('osTog','pov',p.pov,'POV'+(p.pov?' × '+p.pov:''),o.add?'Claude suggests new lines':'Different short videos','Medium',osStp('pov',p.pov||0,'POV')));
  if(!has('vo'))R.push(osTk('osTog','vo',p.vo,'VO video','You talk freely, no script','High')+vom);
  if(!has('long'))R.push(osTk('osTog','long',p.long,'YouTube Long','You finish it in CapCut','High'));
  if(!has('short')){const v=p.vo||has('vo');R.push(osTk('osTog','short',v&&p.short,'Shorts in English',v?'From the VO video, after it is final':'Tick VO video first','Low','',!v))}
  if(!has('story'))R.push(osTk('osTog','clip',p.clip,'Story clips'+(p.clip?' × '+p.clip:''),'10 to 15 seconds, no text','Low',osStp('clip',p.clip||0,'story clips')),
    osTk('osTog','photo',p.photo,'Story photos'+(p.photo?' × '+p.photo:''),'One line each, to approve','Low',osStp('photo',p.photo||0,'story photos')));
  osShow(`<h2>${o.add?'+ Add Video':'One Shoot'}</h2><p class="meta" style="margin:-6px 0 12px">${esc(o.name)}</p>
    <p class="fulab">${o.add?'Add':'Package'} · tick what you want made</p><div class="nvpk">${R.join('')}</div>
    ${o.add?'':`<p class="osh">Colour</p><div class="oscol">${OS_COL.map(c=>`<button type="button" data-act="osCol" data-k="${c[0]}" aria-pressed="${p.col===c[0]}"><img src="img/os-${c[0]}.jpg" alt="" loading="lazy">${c[1]}</button>`).join('')}</div>
    ${m((OS_COL.find(c=>c[0]===p.col)||OS_COL[1])[2])}`}
    ${o.add?'':`<p class="osh"><label for="osNt">Direction for Claude</label></p><textarea class="inp osta" id="osNt" rows="2" placeholder="Contoh: review jujur untuk family. Bilik dulu, lepas tu kolam.">${esc(o.note||'')}</textarea>`}
    <div class="nvnx nvtot" style="margin-top:14px"><div><b>Claude use</b>${osCu(n?(o.add?'Low':osPkLv(P)):'None')}</div><div><span>${off2()?'The Mac mini is not answering. One Shoot needs it on.':!n?'Tick at least one.':o.add?'Claude uses the same footage notes, no second watch.':'Claude watches the footage once, then makes every video. You check every draft at the end.'}</span></div></div>
    <div class="btns osgo"><button class="btn" data-act="closeModal">Cancel</button><button class="btn solid tab" data-act="${o.add?'osAdd':'osStart'}"${n&&!off2()?'':' disabled'}>${o.add?'Add':'Start'}</button></div>`)}
A.osOpen=el=>{const key=el.dataset.id,id=sbIdOf(key),d=get('oneshoot',id),add=!!el.dataset.add;
  if(d&&d.closed&&!add)save('oneshoot',Object.assign({},d,{st:'',closed:0,parts:[]}),true);
  ui.os={id,key,stage:el.dataset.x,name:el.dataset.n,add,note:(d&&!add&&d.note)||'',p:add?{vlog:0,sty:'voa',pov:0,vo:0,vom:'later',long:0,short:0,clip:0,photo:0}:Object.assign(osDef(),d&&d.pick||{})};osPick()};
A.osTog=el=>{const p=ui.os.p,k=el.dataset.k;p[k]=p[k]?0:(k==='pov'&&!ui.os.add?3:k==='clip'||k==='photo'?3:1);if(!p.vo&&!((get('oneshoot',ui.os.id)||{}).parts||[]).some(x=>x.k==='vo'))p.short=0;osPick()};
A.osSty=el=>{ui.os.p.sty=el.dataset.k;osPick()};
A.osVom=el=>{ui.os.p.vom=el.dataset.k;osPick()};
A.osCol=el=>{ui.os.p.col=el.dataset.k;osPick()};
A.osNum=el=>{const p=ui.os.p,k=el.dataset.k;p[k]=Math.max(1,Math.min(OS_MAX[k],(p[k]||0)+(+el.dataset.x)));osPick()};
const osEd=o=>((typeof edFor==='function'&&edFor(o.key,o.name))||{}).id||'';
A.osStart=()=>{const o=ui.os,old=(o&&get('oneshoot',o.id))||{};if(!o||!osMk(o.p,(old.parts||[]).filter(p=>p.sty)).length)return;
  const nt=$('#osNt');if(nt)o.note=nt.value;closeModal();osQueue({key:o.key,stage:o.stage,name:o.name,pick:o.p,note:o.note})};
/* 19 Dis 2026: satu pintu mula One Shoot (skrin Pick sekarang + kad pakej nanti). Filter belum siap = st 'wait', Mac mini mula sendiri bila Filter siap.
   pick = medan osDef (vlog, sty, pov, vo, vom, long, short, clip, photo, col); note = arahan Mira (max 800 aksara). Pulang 'scan' | 'wait'. */
function osQueue(o){const id=sbIdOf(o.key),old=get('oneshoot',id)||{},ok=!o.hold&&(typeof ftState!=='function'||ftState(o.key).ok),pick=Object.assign(osDef(),o.pick||{});
  save('oneshoot',Object.assign({},old,{id,key:o.key,stage:o.stage,name:o.name,pick,note:String(o.note||'').trim().slice(0,800),ed:osEd(o),st:ok?'scan':'wait',closed:0,pct:1,status:ok?'Menunggu Mac mini':'Menunggu Filter',q:null,parts:(old.parts||[]).filter(p=>p.sty),chat:'',sessionAt:Date.now()}));
  if(ok)osJob(id,'os:'+id,'os_start',{id});else toast('Next: Editor › Filter, press Lulus · Start');return ok?'scan':'wait'}
A.osWaitGo=el=>{const id=sbIdOf(el.dataset.id),d=get('oneshoot',id);if(!d)return;save('oneshoot',Object.assign({},d,{st:'scan',pct:1,status:'Menunggu Mac mini',sessionAt:Date.now()}));osJob(id,'os:'+id,'os_start',{id})};
A.osAdd=()=>{const o=ui.os,d=o&&get('oneshoot',o.id);if(!d)return;const add=osMk(o.p,d.parts||[]);if(!add.length)return;
  const now=add.filter(p=>p.t==='pov'||p.t==='vlog'||(p.t==='vo'&&!p.later)).map(p=>(p.ph='q',p.k));
  save('oneshoot',Object.assign({},d,{parts:(d.parts||[]).concat(add),st:'run'}));closeModal();
  if(now.length)osJob(o.id,'os:'+o.id,'os_go',{id:o.id,ks:now,model:d.model||'m',add:1},now);else toast('Added')};
JB_FAIL.os_go=(key,m,j)=>{osUnq(key.split(':')[1],j.x);osErr(m)};
JB_FAIL.yt_long=(key,m)=>{if(key.startsWith('os:')){osUnq(key.split(':')[1],['long']);osErr(m)}};
JB_DONE.os_start=JB_DONE.os_style=()=>toast('Claude session opened on the Mac mini');
JB_DONE.os_go=(key,r)=>{if(r&&r.bad){osUnq(key.split(':')[1],['story']);toast('Stories not made: '+String(r.bad).slice(0,90));return}toast(r&&(r.ks||[]).join()==='story'?'Stories ready to check':'Claude session opened on the Mac mini')};

/* ---- Copy New Style: upload clip atau screenshot, terus buka chat Claude dengan footage projek ---- */
async function osUp(f,onp){const s=await studioCall('ustart',{origin:location.origin,name:f.name,mime:f.type||'application/octet-stream',size:f.size});let fid=null,pos=0,tries=0;
  const b64=b=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]||'');r.onerror=rej;r.readAsDataURL(b)});
  while(pos<f.size&&!fid){try{const CH=(s.direct?32:8)*1048576,r=s.direct?await fuPut(s.url,f.slice(pos,pos+CH),pos,f.size,l=>onp((pos+l)/f.size)):await studioCall('uchunk',{url:s.url,start:pos,total:f.size,b64:await b64(f.slice(pos,pos+CH))});
      if(r.id)fid=r.id;else pos=r.next;tries=0;onp((fid?f.size:pos)/f.size)}
    catch(e){if(++tries>3)throw e;await new Promise(r=>setTimeout(r,2000*tries))}}
  if(!fid)throw new Error('Drive tak bagi id fail');return fid}
function osStyleView(){const o=ui.os,s=o.s=o.s||{name:'',files:[],up:null};const inp=$('#osSn');if(inp)s.name=inp.value;
  osShow(`<h2>Copy New Style</h2><p class="meta" style="margin:-6px 0 12px">Bagi contoh gaya. Chat Claude terus buka di Terminal Mac mini, guna footage ${esc(o.name)}.</p>
    <p class="osh">Reference</p><div class="btns"><button type="button" class="btn" data-act="osRef" data-k="clip"${s.up?' disabled':''}>Upload clip</button><button type="button" class="btn" data-act="osRef" data-k="shots"${s.up?' disabled':''}>Upload screenshots</button></div>
    <p class="meta" style="margin-top:6px">Satu video contoh, atau pilih semua screenshot gaya tu dari folder.</p>
    ${s.up?`<div class="meta"><i class="spin"></i> Uploading ${esc(s.up.name)} · ${s.up.pct}%</div>`:''}${s.files.length?`<div class="osfiles">${s.files.map(f=>`<span class="pill">${esc(f.name)}</span>`).join('')}</div>`:''}
    <label class="f" style="margin-top:14px"><span>Style name</span><input class="inp" id="osSn" value="${esc(s.name)}" placeholder="Contoh: Vlog Dapur Petang"></label>
    <p class="meta">Gaya ni masuk senarai hanya selepas Mira lulus video pertama.</p>
    <div class="osft"><div class="frow"><span class="meta">Kali pertama sahaja</span>${osLv('High')}</div><div class="btns"><button class="btn" data-act="osBack">Back</button><button class="btn solid tab" data-act="osStyleGo"${s.files.length&&!s.up&&!off2()?'':' disabled'}>Open Claude Chat</button></div>
    <span class="meta">Buka chat di Terminal Mac mini, boleh sambung dari phone.</span></div>`)}
A.osStyle=()=>osStyleView();
A.osBack=()=>osPick();
A.osRef=el=>{const shots=el.dataset.k==='shots';pickFile(shots?'image/*':'video/*',async F=>{const s=ui.os.s,L=shots?F:[F];
  if(L.some(f=>f.size>500*1048576)){toast('File is over 500 MB. Trim it first');return}
  if(typeof wakeOn==='function')wakeOn();
  try{for(const f of L.slice(0,20)){s.up={name:f.name,pct:0};osStyleView();const id=await osUp(f,v=>{const n=Math.min(100,Math.round(v*100));if(s.up&&s.up.pct!==n){s.up.pct=n;if(ui.os&&ui.os.s===s&&!$('#scrim').hidden)osStyleView()}});s.files.push({id,name:f.name,kind:shots?'img':'vid'})}}
  catch(e){toast('Upload failed: '+String((e&&e.message)||e).slice(0,70))}
  s.up=null;if(ui.os&&ui.os.s===s&&!$('#scrim').hidden)osStyleView()},shots)};
A.osStyleGo=()=>{const o=ui.os,s=o.s,nm=($('#osSn').value||'').trim().slice(0,40);if(!nm){toast('Give the style a name first');return}
  const old=get('oneshoot',o.id)||{};o.p.vlog=1;o.p.sty='new:'+nm;
  save('oneshoot',Object.assign({},old,{id:o.id,key:o.key,stage:o.stage,name:o.name,pick:o.p,ed:osEd(o),st:'style',sname:nm,refs:s.files,parts:(old.parts||[]).filter(p=>p.k!=='vlog').concat([{k:'vlog',t:'vlog',name:'Vlog',ph:'q',sty:1}]),status:'Menunggu Mac mini',chat:'',sessionAt:Date.now()}));
  closeModal();osJob(o.id,'os:'+o.id,'os_style',{id:o.id})};

/* ---- skrin Jawab sekali + Send All ---- */
function osKeep(){const a=ui.osA;if(!a)return;a.povs=a.povs.map((t,i)=>{const x=$('#osp'+i);return x?x.value:t});const n=$('#osNote');if(n)a.note=n.value}
function osAskView(){const a=ui.osA,d=get('oneshoot',a.id);if(!d)return;const P=osMk(Object.assign({},d.pick,{pov:a.povs.length}),(d.parts||[]).filter(x=>x.sty)),now=P.filter(osNow).length,later=P.some(p=>p.t==='vo'&&p.later),hi=a.model==='h',q=d.q||{};
  osShow(`<h2>Your Answers</h2><p class="meta" style="margin:-6px 0 12px">${esc(d.name)} · Claude dah tengok footage.</p>
    ${q.warn?`<div class="kalwarn"><b>Footage</b><span>${esc(q.warn)}</span></div>`:''}
    ${a.povs.length?`<p class="osh">${osTy('pov')} ${a.povs.length} ${a.povs.length>1?'lines':'line'}</p><p class="meta" style="margin:0 0 7px">Ubah ayat terus di sini. Setiap satu guna klip lain.</p>${a.povs.map((t,i)=>`<textarea class="inp osta" id="osp${i}" rows="2" aria-label="POV ${i+1}">${esc(t)}</textarea>`).join('')}`:''}
    ${d.pick.vlog&&(q.must||[]).length?`<p class="osh">${osTy('vlog')} Must be in the vlog</p>${q.must.map((t,i)=>osTog('vlog',a.must[i],i,esc(t),'osMust')).join('')}`:''}
    <p class="osh"><label for="osNote">Anything to change?</label></p><textarea class="inp osta" id="osNote" rows="2" placeholder="Semua nota dalam satu tempat">${esc(a.note)}</textarea>
    <p class="osh">Model</p><div class="osmd"><button type="button" data-act="osMdl" data-k="m" aria-pressed="${!hi}"><b>Opus Medium</b><span class="meta">Biasa. Cukup untuk kebanyakan video.</span></button><button type="button" data-act="osMdl" data-k="h" aria-pressed="${hi}"><b>Opus High</b><span class="meta">Fikir lebih lama. Guna Claude lebih banyak.</span></button></div>
    <div class="osft"><div class="frow"><span class="meta">${now} ${now===1?'video':'videos'} now, ${hi?'Opus High':'Opus Medium'}</span>${osLv(hi||now>2?'High':'Medium')}</div>
    <div class="btns"><button class="btn" data-act="closeModal">Cancel</button><button class="btn solid tab" data-act="osSend"${off2()?' disabled':''}>Send All</button></div>
    <span class="meta">${later?'VO masuk kemudian: kos tambahan, Medium, bila Mira hantar suara.':'Claude terus buat semua video yang dipilih.'}</span></div>`)}
A.osAsk=el=>{const id=sbIdOf(el.dataset.id),d=get('oneshoot',id);if(!d)return;const q=d.q||{};
  if(!ui.osA||ui.osA.id!==id)ui.osA={id,povs:(q.povs||[]).slice(0,d.pick.pov||0).map(String),must:(q.must||[]).map(()=>1),note:d.note||'',model:d.model||'m'};osAskView()};
A.osMust=el=>{osKeep();const a=ui.osA,i=+el.dataset.k;a.must[i]=a.must[i]?0:1;osAskView()};
A.osMdl=el=>{osKeep();ui.osA.model=el.dataset.k;osAskView()};
A.osSend=()=>{osKeep();const a=ui.osA,d=get('oneshoot',a.id);if(!d)return;if(a.povs.some(t=>!String(t).trim())){toast('A POV line is empty. Write it first');return}
  const keep=(d.parts||[]).filter(p=>p.sty),pick=Object.assign({},d.pick,{pov:a.povs.length});   /* Claude boleh hantar kurang ayat bila footage tak cukup */
  const add=osMk(pick,keep).map(p=>{if(osNow(p))p.ph='q';if(p.t==='pov')p.line=String(a.povs[+p.k.slice(3)-1]||'').trim();return p}),parts=keep.concat(add);
  const ks=add.filter(p=>p.ph==='q').map(p=>p.k);
  save('oneshoot',Object.assign({},d,{pick,ans:{povs:a.povs.map(t=>String(t).trim()),must:((d.q||{}).must||[]).filter((t,i)=>a.must[i]),note:String(a.note||'').trim().slice(0,800)},model:a.model,parts,st:'run',status:'Menunggu Mac mini',chat:'',sessionAt:Date.now()}));
  ui.osA=null;closeModal();if(ks.length)osJob(a.id,'os:'+a.id,'os_go',{id:a.id,ks,model:a.model},ks);else toast('Saved. Nothing to make right now')};
/* satu baris, satu butang: hantar bahagian tu ke Claude (VO yang masuk kemudian, Shorts, Stories) */
A.osGo=el=>{const id=sbIdOf(el.dataset.id),d=get('oneshoot',id),k=el.dataset.k;if(!d)return;
  save('oneshoot',Object.assign({},d,{parts:(d.parts||[]).map(p=>p.k===k?Object.assign({},p,{ph:'q',later:0}):p)}));
  osJob(id,'os:'+id+':'+k,'os_go',{id,ks:[k],model:d.model||'m',add:1},[k])};
A.osLong=el=>{const id=sbIdOf(el.dataset.id),d=get('oneshoot',id);if(!d)return;
  jobGo('os:'+id+':long','yt_long',{mode:'build',folder:d.key,name:d.name},{est:40,lab:'Opening Claude session'}).then(()=>save('oneshoot',Object.assign({},get('oneshoot',id),{parts:(get('oneshoot',id).parts||[]).map(p=>p.k==='long'?Object.assign({},p,{ph:'q'}):p)}))).catch(osErr)};
A.osClose=el=>{const d=get('oneshoot',sbIdOf(el.dataset.id));if(!d)return;confirmBox('Tutup One Shoot projek ni? Video yang dah siap kekal. Baris yang belum dibuat tak akan dibuat.',()=>{save('oneshoot',Object.assign({},d,{closed:Date.now()}));toast('One Shoot closed')},'Yes, close')};
