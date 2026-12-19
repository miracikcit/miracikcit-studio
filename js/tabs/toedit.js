/* ---------- TO EDIT ----------
   Kad folder edit sync sendiri dari Mac mini. EDIT NOW: Mac mini buka sesi Claude Code baru (Opus 5.5, medium)
   dalam folder utama dengan /edit-reel <no>/<projek> dan Remote Control hidup, jadi boleh dikawal dari phone.
   Status (Sesi dibuka > Storyboard > Draf) dibaca dari tracker Editor. Kad hilang bila video final masuk 00. SIAP POST. */
const edFor=(key,name)=>S.editor.filter(e=>(e.folder===key||(!e.folder&&pMatch(e.name,name)))&&(e.chat||e.url||e.status||e.final)).sort((a,b)=>(b.updated||0)-(a.updated||0))[0]||null;
const edAllDone=e=>!!e&&(/dibuang/i.test(e.status||'')||(!!e.final&&/siap/i.test(e.status||'')&&edParts(e).every(p=>p.final))||(edParts(e).length>1&&edParts(e).length>=(+e.videos||0)&&edParts(e).every(p=>p.final)));   /* 11 Dis: semua bahagian final (ikut app Editor) = kad hilang walaupun status tracker lapuk */
const edTone=st=>/siap|jalan/i.test(st||'')?'var(--ok)':/perlu/i.test(st||'')?'var(--bad)':/sesi/i.test(st||'')?'var(--c)':'var(--warn)';
/* Deadline: ikut tarikh akhir post sample kalau ada, kalau tiada 2 minggu dari folder masuk */
const smpFor=name=>S.items.find(it=>it.sample&&!sampleDone(it)&&itMatch(it,name))||null;
function edDeadline(name,start){const it=smpFor(name);if(!it)return {d:deadline(start,14),t:'Edit dalam 2 minggu'};
  const left=daysTo(it.sample.postBy);const tot=Math.max(1,-daysTo(smpStart(it))+left);const pct=Math.max(4,Math.min(100,Math.round((tot-left)/tot*100)));
  return {d:{left,pct,color:left>7?'var(--ok)':left>=3?'var(--warn)':'var(--bad)',label:left>0?left+' hari lagi':left===0?'Hari terakhir':'Lewat '+(-left)+' hari'},t:'Akhir post sample '+dmy(it.sample.postBy)}}
function teRowsAll(){const m=rmScope();return m.teRows||(m.teRows=teRowsAll0())}
function teRowsAll0(){const folders=toEditFolders();
  const {own,loose}=edSplit(folders);   /* 3 Dis: kad + folder = satu kad */
  return folders.map(x=>{const it=own.get(x.key),alt=it&&nrm(it.title)!==nrm(x.name);return {kind:'f',key:x.key,stage:x.stage,no:fno(x.stage),name:x.name,title:alt?it.title:'',sub:[x.stage.replace(/^\d+\.\s*/,''),(x.clips||0)+' klip'+(x.images?' + '+x.images+' gambar':''),alt?'folder '+x.name:''].filter(Boolean).join(' · '),start:x.mtime}})
   .concat(loose.map(it=>({kind:'i',key:it.id,pid:it.productId,stage:it.folder||'',no:fno(it.folder),name:it.title,sub:[(it.folder||'Belum pilih folder').replace(/^\d+\.\s*/,''),it.account,'folder belum ada footage'].filter(Boolean).join(' · '),start:(it.stageAt&&it.stageAt.toedit)||it.created})))
   .filter(r=>(!isPublishedName(r.name)||!!nvOf(r)||(r.kind==='f'&&(multiKey(r.key)||tePwOpen(r.key).length)))&&!HELPER_DIR.test(r.name))   /* 27 Nov: folder Kongsi batch tak jadi kad sendiri */.filter((sh=>r=>!(r.kind==='f'&&sh.has(r.key)))(sbtShares()))   /* 26 Nov (Mira): projek banyak video (GENTING 7 video) kekal walaupun satu video (versi bajet) dah published */.concat(redoRows()).map(r=>Object.assign(r,edDeadline(r.name,r.start),{ed:edFor(r.key,r.name)})).filter(r=>!edAllDone(r.ed)||osAct(r)||(r.kind==='f'&&tePwOpen(r.key).length>0)||(r.kind==='f'&&nvLive(r.key)))   /* 9 Dis (Mira): kad hilang sebaik semua video final / dibuang, tak tunggu post */.sort((a,b)=>(a.d?a.d.left:99)-(b.d?b.d.left:99))}
/* D: nombor merah menu VIDEO = jumlah Your turn semua segmen (dikira sekali seminit / bila data berubah) */
function teMeN(){try{const m=rmScope();if(m.teMe==null)m.teMe=teRowsAll().filter(r=>teTurn(r,r.ed).k==='me').length;return m.teMe}catch(x){return 0}}
V['to-edit']=()=>{const te=S.sync.toedit;let rows=teRowsAll();
  const off=macOff();const cnt={};rows.forEach(r=>{r.seg=edSegOf(r);cnt[r.seg]=(cnt[r.seg]||0)+1});const seg=edSegGet(cnt),all=rows.length,segL=ED_SEGS.find(x=>x[0]===seg)[1];rows=rows.filter(r=>r.seg===seg);
  if(ui.teSeg==='best')return head('Best clips after final')+teSegs()+ftBestView();
  return head(te?'Folders synced '+fmtD(te.syncedAt):'Not synced yet',`<button type="button" class="mnvb" data-act="nvOpen" aria-label="Make new video"><img src="img/ted/make-new.webp" alt="" width="41" height="48"></button>`)+teSegs()+mkfCards()+bfCards()+airHome()+fsHome()+shotList()+edSegBar(seg,cnt)+teView(rows,segL,te,off)};
/* 11 Dis 2026 (Mira: "serabut, tak ada indicator betul"; lakaran 1 artifact Jyu11yGk5KPY7i4AQh94ZM, perkara 1-8): kad besar diganti baris lipat gaya To Post
   (tyr / tpm), dikumpul ikut giliran: Your turn · Claude working · Not started. Tarikh akhir = nombor di kiri, petak langkah FT · SB · DR · FN,
   guna Claude = bulat warna sahaja (teDots tukar tok() / pvLv dalam tab ni), One Shoot = 5 langkah + bar petak ikut jenis video, Mac mini = titik kecil. */
/* 11 Dis 2026 malam (lakaran 2 FoDGfP8kAr25JAvGrDWGMe, Mira A-E). A: tulisan tab ni English (teEn tukar teks semasa lukis; fungsi asal dikongsi tab lain, tak diubah),
   pil status jadi tulisan biasa, butang kecil lebih padat, VO belum ada = butang merah Record VO terus ke kad VO. B: langkah Enhance = bulatan teflow.
   C: petak langkah boleh ditekan (teSq), petak giliran Mira besar sikit. D: teMeN pada menu VIDEO. E: satu baris terbuka sahaja. */
const TE_EN={'Tapis footage':'Filter footage','Buka app Editor':'Open Editor app','Buka sesi baru':'New session','Buka chat Claude':'Open Claude chat','Chat lama':'Old chat','▶ Sambung kerja':'▶ Continue','Buka storyboard':'Open storyboard','Cuba lagi storyboard':'Try storyboard again','Menghantar':'Sending','Storyboard auto':'Auto storyboard','Sedang buka sesi':'Opening session','Buka':'Open','Batal':'Cancel','Cuba lagi':'Try again','Simpan':'Save','Tutup':'Close','Belum ada':'Not yet','Belum mula':'Not started','Siap':'Done','Siap ✓':'Done ✓','Semak pecahan':'Check split','Mac mini dengar':'Mac mini listening','Dalam folder':'In folder','Dalam giliran Mac mini':'In Mac mini queue','Tak perlu':'Not needed','Masukkan ke projek':'Add to project','Semua dah sampai':'All arrived','Beritahu Mac mini':'Telling the Mac mini','Folder dikemas kini':'Folder updated','Mac mini belum terima. Jangan AirDrop dulu':'Mac mini has not answered. Do not AirDrop yet','Perlu skrip HARD SELL dalam kad Shoot':'Needs a HARD SELL script in the Shoot card','Mac mini tak jawab':'Mac mini is not answering','Sesi sedang dibuka':'Session is opening','VO dah ada':'VO ready','VO dalam folder, belum dibersihkan':'VO in folder, not cleaned yet','Perlu rakam VO':'VO needed','Salah kad? Pindah':'Wrong card? Move',
 'Retouch muka dalam CapCut dan warna, sebelum storyboard.':'Face retouch in CapCut and colour, before the storyboard.','Retouch dan warna dah masuk footage. Fail asal disimpan dalam folder projek, RAW ASAL.':'Retouch and colour are in the footage. Originals are kept in the project folder, RAW ASAL.',
 'Take salah dah dibuang. Boleh adjust warna, tapi jangan potong apa-apa. Siap export, Mac mini sambung sendiri.':'Bad takes are removed. You can adjust colour, but do not cut anything. After export the Mac mini continues by itself.',
 'Video dah siap. Bila-bila masa senang, tutup CapCut (Cmd + Q); tutup sekejap pun cukup. Semua projek yang menunggu masuk sekali dengan retouch dan warna awak, dan kad ni jadi Ready to export.':'The video is ready. When you are free, close CapCut (Cmd + Q); a short close is enough. All waiting projects load with your retouch and colour, and this card becomes Ready to export.',
 'Sesi tunggu di Terminal Mac mini (persediaan kali pertama). Tekan Enter di Terminal, kemudian jawab Yes untuk Trust folder.':'The session is waiting in Terminal on the Mac mini (first-time setup). Press Enter in Terminal, then answer Yes to Trust folder.','Claude dalam Terminal Mac mini perlu log masuk.':'Claude in Terminal on the Mac mini needs to log in.'};
const TE_ENR=[[/Diterima · (\d+) fail/,'Received · $1 files'],[/(\d+) video baru masuk/,'$1 new videos'],[/(\d+) video dalam folder/,'$1 videos in folder'],[/Mac mini pindah ke folder/,'Mac mini moving to folder'],[/Mac mini sedia · /,'Mac mini ready · '],[/(\d+) dah masuk/,'$1 arrived'],[/hantar AirDrop sekarang/,'AirDrop now'],[/baki (\d+) min/,'$1 min left'],[/Upload footage gagal/,'Footage upload failed'],
 [/Masukkan (\d+) footage ke /,'Adding $1 footage to '],[/footage baru/,'new footage'],[/^ untuk /,' for '],[/tak jadi: /,'did not work: '],[/Storyboard tak siap: /,'Storyboard did not finish: '],[/Mac mini senyap lebih 20 minit/,'Mac mini silent for over 20 minutes'],
 [/Buka CapCut di Mac mini, pilih projek/,'Open CapCut on the Mac mini, choose project'],[/^Tekan /,'Press '],[/\. Kekalkan nama, 1080p dan 30fps\./,'. Keep the name, 1080p and 30fps.'],[/^Matikan /,'Turn off '],[/, kemudian tekan Export\./,', then press Export.'],[/Retouch skipped\. Footage asal tak diubah\. /,'Retouch skipped. Original footage not changed. '],
 [/Sesi tunggu di Terminal Mac mini: pilih Yes untuk Trust folder (.*?)\. Sekali sahaja untuk folder ni\./,'The session is waiting in Terminal on the Mac mini: choose Yes to Trust folder $1. Only once for this folder.']];
/* status dari tracker / baris kecil bawah nama */
const TE_SUB=[[/Sesi dibuka/i,'Session open'],[/Draf dalam Editor/i,'Draft in Editor'],[/\bDraf\b/i,'Draft'],[/\bSiap\b/i,'Done'],[/\bLulus\b/i,'Approved'],[/\bSemak\b/i,'Check'],[/Belum mula/i,'Not started'],[/Persediaan/i,'Setup'],[/Perlu log masuk/i,'Needs log in'],[/\bPerlu\b/i,'Needs'],[/Tiada link/i,'No link'],[/Belum pilih folder/,'No folder yet'],[/folder belum ada footage/,'no footage yet'],[/(\d+) klip/,'$1 clips'],[/(\d+) gambar/,'$1 photos'],[/Edit dalam 2 minggu/,'Edit within 2 weeks'],[/Akhir post sample/,'Sample post deadline']];
const teRx=(s,L)=>L.reduce((o,[a,b])=>o.replace(a,b),String(s==null?'':s));
function teEn(s){const k=String(s||'').trim();if(!k)return s;return Object.prototype.hasOwnProperty.call(TE_EN,k)?String(s).replace(k,TE_EN[k]):teRx(s,TE_ENR)}
const TE_G=[['me','Your turn'],['run','Claude working'],['new','Not started']],TE_K={hs:'h',cre:'c',pov:'p',ai:'ai'};
const teOsParts=(d,r,e)=>(d.parts||[]).map(p=>Object.assign({p},osPart(d,p,r,e)));
function teTurn(r,e){const id=sbIdOf(r.key),me=t=>({k:'me',t}),run=t=>({k:'run',t}),st=String((e&&e.status)||'');
  if(ui.edErr&&ui.edErr[r.key])return me('Did not work');
  if(osAct(r)){const d=get('oneshoot',id);
    if(d.st==='scan'||d.st==='style')return run('One Shoot · Claude watching footage'+(d.st==='scan'?' '+(+d.pct||0)+'%':''));
    if(d.st==='ask')return me('One Shoot · answer Claude');
    if(d.st==='wait')return typeof ftState==='function'&&ftState(r.key).need?me('Filter footage · Lulus · Start'):run('One Shoot · starts after Filter');   /* 19 Dis petang: tunggu Mira tapis */   /* 19 Dis: kad pakej dihantar sebelum Filter siap */
    const R=teOsParts(d,r,e),lab='One Shoot · '+R.filter(x=>x.done).length+' of '+R.length+' done';
    return R.some(x=>!x.done&&!x.spin&&x.btn)?me(lab):run(lab)}
  if(r.kind==='f'&&/^01\./.test(r.stage||'')&&typeof enOf==='function'){const d=enOf(r.key),s=(d&&d.st)||'';
    if(jbOf('en:'+id))return run('Enhance · sending');
    if(s==='prep'||s==='merge')return run('Enhance · '+Math.round(+d.pct||0)+'%');
    if(s==='close')return me('Close CapCut on the Mac mini');if(s==='export')return me('Export in CapCut');if(s==='error')return me('Enhance did not work')}
  if((ui.edNow&&ui.edNow[r.key])||esScan(r.key))return run('Opening session');
  const n=e&&edMulti(e)?' · '+edFinN(e)+'/'+edTot(e)+' final':'';
  if(e&&teF1(r,e))return me('Filter footage first');
  if(e){const Pn=edParts(e).filter(p=>!p.final);if(Pn.length&&Pn.every(edShort)){const dd=Math.max(...Pn.map(p=>edShortD(p,e)));return me('Shoot needed'+(dd>=3?' · stuck '+dd+' days':'')+n)}}
  if(e){if(edDead(e)){const nd=teDraftN(e,r);return me((nd?nd+' draft'+(nd>1?'s':'')+' to check':'Session closed · continue')+n)}
    if(/perlu|tiada link|persediaan|trust|log masuk/i.test(st))return me(st);
    if(edInEditor(e))return me('Check draft in Editor'+n);
    if(/storyboard|lulus/i.test(st)||edParts(e).some(p=>!p.final&&/storyboard|lulus/i.test(p.status||'')))return me('Check storyboard'+n)}
  const nv=typeof nvTurn==='function'?nvTurn(r,e):null;if(nv)return nv;
  const s0=get('sb',id),s=s0&&!s0.hidden?s0:null;
  if(s&&!e){if(s.status==='proses'&&Date.now()-(s.updated||0)<20*60000)return run('Making storyboard '+Math.round(s.pct||0)+'%');
    if(s.status==='sedia')return me('Check storyboard');if(s.status==='proses'||s.status==='error')return me('Storyboard did not finish')}
  if(e)return run((st||'Session open')+n);
  return {k:'new',t:teF1(r,e)?'Filter footage first':''}}
/* 19 Dis 2026 malam (Mira: "suruh check storyboard, tapi bila tekan minta VO... kalau VO, teruslah bawa tab VO"):
   SATU pengiraan langkah seterusnya untuk projek yang tunggu Mira. Pulang {bt,sub,act,d}: bt = nama kerja, act + d = TERUS buka kerja tu
   (kad VO, draf / storyboard / Filter dalam Editor, tab POV...). Langkah lebih awal menang: shoot · filter · VO · draf · storyboard · lain.
   Home (hmTrRows / h3Data) guna ini; jangan teka label dari ayat status lagi (hmBt lama). */
function teNext(r,e,tu){tu=tu||teTurn(r,e);if(!tu||tu.k!=='me')return null;const t=String(teEn(tu.t||'')||''),id=sbIdOf(r.key),nm=r.title||r.name,row={act:'hmTrGo',d:{id:r.key}},ed=u=>({act:'edGo',d:{u,n:nm}});
  const mk=(bt,sub,to)=>Object.assign({bt,sub},to||row),fin=(/ · \d+\/\d+ final/.exec(t)||[''])[0];
  if(/did not (work|finish)/i.test(t))return mk('Open',t);
  if(/shoot needed/i.test(t))return mk('Shoot',t);
  if(/filter footage/i.test(t)){let f=null;try{f=ftState(r.key)}catch(x){}return mk('Filter','Footage not filtered yet',ed(EDAPP+'&ft='+((f&&f.id)||id)))}
  if(/capcut|enhance/i.test(t))return mk('CapCut · Mac',t);
  if(/answer claude/i.test(t))return mk('Answer','Claude has a question');
  /* VO projek ni belum siap (bukan VO faceless HS4, itu baris sendiri) */
  let vd=null,vs=null;try{vd=voPending().find(d=>d.kind!=='faceless'&&(d.folder||'')+'/'+(d.sub||'')===r.key)||null;vs=vd?voState(r):null}catch(x){}
  const vl=String((vs&&vs.lab)||''),voRun=/Mac mini/.test(vl),toVo=vd?{act:'hmTrVo',d:{id:vd.id}}:{act:'voGo',d:{id:voId(r.name),x:r.stage||'',n:r.name}};
  const vo=()=>/Semak/.test(vl)?mk('Check VO','VO split ready to check',toVo):mk('Record VO',/folder/i.test(vl)?'VO is in the folder':'VO not recorded',toVo);
  if(osAct(r)){const d=get('oneshoot',id)||{},R=teOsParts(d,r,e).filter(x=>!x.done&&!x.spin&&x.btn),lab=x=>(OS_T[x.p.t]||[''])[0],f=re=>R.find(x=>re.test(x.st||''));let x;
    if((x=f(/waiting for your voice/i))&&!voRun)return vo();
    if(x=f(/draft ready/i)){const ep=edParts(e).find(y=>y.id===x.p.k);return mk('Check draft','Draft ready · '+lab(x)+' video',ep&&ep.url?ed(ep.url):row)}
    if(x=f(/ready to check|idea to approve/i))return mk(/idea/i.test(x.st)?'Approve':'Check',lab(x)+' · '+String(x.st).toLowerCase(),{act:'go',d:{id:'pov'}});
    if(x=f(/ready to approve/i))return mk('Approve','Stories ready to approve',{act:'stEditP',d:{id,x:d.key||r.key||''}});
    if(x=f(/clips ready|session opened/i))return mk('Open','YouTube · '+String(x.st).toLowerCase(),{act:'go',d:{id:'youtube'}});
    if(x=R.find(y=>!/waiting for your voice/i.test(y.st||'')))return mk('Start',lab(x)+' · '+String(x.st||'ready to start').toLowerCase());
    return mk('Open',t)}
  if(vd&&!voRun)return vo();
  if(e&&/\bVO\b/.test(String(e.status||''))&&!/storyboard|draf/i.test(String(e.status||'')))return vo();
  const U=e?[e.url].concat(edParts(e).filter(p=>!p.final).map(p=>p.url)).filter(u=>isEdUrl(u)&&!edPwFin(u)):[],uv=U.find(u=>/[?&]v=/.test(u)),us=U.find(u=>/[?&]sb=/.test(u));
  if(/draft/i.test(t))return uv?mk('Check draft','Draft ready'+fin,ed(uv)):us?mk('Check storyboard','Storyboard ready'+fin,ed(us)):mk('Check draft',t);
  if(/storyboard/i.test(t)){const s0=get('sb',id),s=s0&&!s0.hidden&&s0.status==='sedia'?s0:null,u=us||(s?EDAPP+'&sb='+s.id:'');return mk('Check storyboard','Storyboard ready'+fin,u?ed(u):row)}
  if(/session closed/i.test(t))return mk('Continue','Paused, waiting for next step');
  return mk('Open',t)}
/* 11 Dis malam (lakaran 3 ACrEVs1nwQ3UTtuXYTkYAk, Mira "buat ikut cadangan kau"): F draf menunggu di atas + video siap dilipat + Claude jadi butang kecil;
   G di iPhone (app Home Screen) butang besar ke Editor diganti satu baris arahan (iOS tak benarkan buka app lain); H Filter dilangkau = petak garis putus;
   I jalur langkah penuh (teFlowAll) untuk semua projek yang bukan One Shoot / Enhance. */
const TE_FL={FT:'Filter',VO:'VO',SB:'Storyboard',DR:'Draft',FN:'Final',OS:'One Shoot'};
function teStepL(r,e){const st=String((e&&e.status)||'');
  const useFt=r.kind==='f'&&typeof ftState==='function'&&(BR_VO.test(r.stage||'')||FT_ON(r.stage,r.name));
  const fin=!!e&&(edMulti(e)?edFinN(e)>=edTot(e):!!(e.final||/siap/i.test(st))),dr=fin||/render/i.test(st),sb=dr||edInEditor(e)||/draf|semak/i.test(st);
  const stt=teStarted(r,e),ft=useFt?(stt||ftState(r.key).ok):r.kind==='f'||(r.kind==='r'&&r.clips>0),vo=voStepOn(r)&&typeof voState==='function'?voState(r):null;
  const skip=useFt&&stt&&!ftState(r.key).ok;const L=[['FT',ft,skip]].concat(vo?[['VO',vo.ok||fin]]:[],!e&&typeof osOn==='function'&&osOn(r)?[['OS',false],['FN',false]]:[['SB',sb],['DR',dr],['FN',fin]]);
  return {L,vo}}
/* 12 Dis 2026 (Mira): jalur langkah = sticker boleh tekan; langkah sekarang ambil fungsi butang besar (butang besar dibuang) */
function teFlowStk(r,e,big){const o=teStepL(r,e),L=o.L,cur=L.findIndex(x=>!x[1]);let bt='',ba='';
  let dot='';if(big){const B=big.trim(),m=/^<(button|a)\b([^>]*)>/.exec(B);if(m){bt=m[1];ba=m[2].replace(/\s*class="[^"]*"/,'').replace(/\s*style="[^"]*"/,'');const end=B.indexOf('</'+bt+'>');dot=end>0?B.slice(end+bt.length+3):''}}
  return `<div class="tefs">${L.map((x,i)=>{const c=x[2]?'sk':x[1]?'d':i===cur?'n':'',nm=x[0]==='FT'&&!FT_ON(r.stage,r.name)?'Footage':TE_FL[x[0]],img=`<img src="img/ted/sq-${x[0].toLowerCase()}.webp" alt="" height="56">`;
    if(i===cur&&bt)return `<${bt} class="tfs ${c}"${ba} aria-label="${esc(nm)}" aria-current="step"${bt==='button'&&!/type=/.test(ba)?' type="button"':''}>${img}${dot?`<span class="tfdot">${dot}</span>`:''}</${bt}>`;
    const a=teSq(x[0],r,e,o.vo);return a?`<button type="button" class="tfs ${c}" ${a} aria-label="Open ${esc(nm)}"${i===cur?' aria-current="step"':''}>${img}</button>`:`<span class="tfs ${c}"${i===cur?' aria-current="step"':''}><img src="img/ted/sq-${x[0].toLowerCase()}.webp" alt="${esc(nm)}${x[2]?' skipped':x[1]?' done':''}" height="56"></span>`}).join('')}</div>`}
function teFlowAll(r,e){const o=teStepL(r,e),L=o.L,cur=L.findIndex(x=>!x[1]);
  return `<div class="teflow">${L.map((x,i)=>`<div class="${x[2]?'sk':x[1]?'d':i===cur?'n':''}"${i===cur?' aria-current="step"':''}><b>${x[2]?'–':x[1]?'✓':i+1}</b>${x[0]==='FT'&&!FT_ON(r.stage,r.name)?'Footage':TE_FL[x[0]]}</div>`).join('')}</div>`}
function teSteps(r,e){const id=sbIdOf(r.key);
  if(osAct(r)){const R=teOsParts(get('oneshoot',id),r,e);if(R.length)return `<span class="tebar">${R.map(x=>`<i class="${x.done?'d':''}" style="--t:${OS_T[x.p.t][1]}"></i>`).join('')}</span>`}
  const o=teStepL(r,e),L=o.L,vo=o.vo;
  const cur=L.findIndex(x=>!x[1]),me=r.tu&&r.tu.k==='me';return `<span class="tpm-pd st${me?' me':''}">${L.map((x,i)=>{const c=x[2]?'sk':x[1]?'d':i===cur?'n':'',a=teSq(x[0],r,e,vo),g=teSqImg(x[0]);return a?`<button type="button" class="${c}" ${a} aria-label="Open ${TE_SQ[x[0]]}">${g}</button>`:`<i class="${c}"${x[2]?' title="Skipped"':''}>${teSqImg(x[0],x[0]+(x[2]?' skipped':''))}</i>`}).join('')}</span>`}
/* 12 Dis 2026 (Mira): petak langkah, pil giliran dan butang baris video = sticker doodle bertulis (img/ted/), saiz kekal kecil supaya kad compact */
const teSqImg=(k,al)=>`<img src="img/ted/sq-${k.toLowerCase()}.webp" alt="${al||''}" height="30">`;
const TE_RS={Done:'done',Draft:'draft',Storyboard:'storyboard',Approved:'approved',Check:'check'};
function teStk(h){return String(h).replace(/<span class="tevp ([^"]*)" title="([^"]*)">([\s\S]*?)<\/span><span class="ac">([\s\S]*)<\/span><\/div>$/,(m,cls,st,inn,ac)=>{
  const re=/<(button|a)([^>]*class="btn[^"]*"[^>]*)>\s*(Open draft|Open storyboard|Open Editor|Filter footage|Open|Chat)\s*<\/\1>/;
  if(/class="spin"/.test(inn))return m;const k=TE_RS[st]||'open';
  if(re.test(ac)){const ac2=ac.replace(re,(m2,t,at,lab)=>{const kk=lab==='Open draft'?'draft':lab==='Open storyboard'?'storyboard':k;return `<${t}${at.replace(/class="btn[^"]*"/,'class="testk"')} aria-label="${lab} · ${st}"><img src="img/ted/row-${kk}.webp" alt="" height="40"></${t}>`});
    return `<span class="tevp ${cls} sr" title="${st}">${inn}</span><span class="ac">${ac2}</span></div>`}
  if(st==='Done'&&!/<(button|a)\b/.test(ac))return `<span class="tevp ${cls} sr">${inn}</span><span class="ac"><img class="testk" src="img/ted/row-done.webp" alt="Done" height="40"></span></div>`;
  return m})}
const TE_SQ={FT:'Filter footage',VO:'VO',SB:'storyboard',DR:'draft in Editor',OS:'One Shoot',FN:'final'};
function teSq(k,r,e,vo){const id=sbIdOf(r.key);
  if(k==='FT')return !teStarted(r,e)&&r.kind==='f'&&FT_ON(r.stage,r.name)?`data-act="edGo" data-u="${esc(EDAPP+'&ft='+id)}"`:'';
  if(k==='VO')return vo?`data-act="voGo" data-id="${esc(vo.id)}" data-x="${esc(r.stage||'')}" data-n="${esc(r.name)}"`:'';
  if(k==='OS'&&typeof nvAllBtn==='function'&&nvAllBtn(r))return /disabled/.test(nvAllBtn(r))?'':`data-act="nvAll" data-id="${esc(id)}"`;
  if(k==='OS')return typeof ftState!=='function'||ftState(r.key).ok?`data-act="osOpen" ${osAt(r)}`:'';
  if(k==='SB'){const d0=get('sb',id),d=d0&&!d0.hidden?d0:null;if(d&&d.status==='sedia')return `data-act="edGo" data-u="${esc(EDAPP+'&sb='+d.id)}"`;
    const p=e&&[e].concat(edParts(e)).find(x=>isUrl(x.url)&&!isEdUrl(x.url));if(p)return `data-act="teUrl" data-u="${esc(p.url)}"`;
    return e&&isUrl(e.chat)&&!edDead(e)&&!edInEditor(e)?`data-act="teUrl" data-u="${esc(e.chat)}"`:''}
  if(k==='DR'){if(!edInEditor(e))return '';const p=[e].concat(edParts(e)).find(x=>isEdUrl(x.url));return `data-act="edGo"${p?` data-u="${esc(p.url)}"`:''}`}
  return ''}
A.teUrl=el=>{if(isUrl(el.dataset.u))window.open(el.dataset.u,'_blank','noopener')};
/* E: buka satu baris, yang lain tutup sendiri */
document.addEventListener('toggle',ev=>{const d=ev.target;if(!d||!d.classList||!d.classList.contains('ter')||!d.open)return;
  document.querySelectorAll('#main details.ter[open]').forEach(o=>{if(o!==d){o.open=false;if(o.dataset.td)(ui.tdO=ui.tdO||{})[o.dataset.td]=false}})},true);
/* One Shoot: lima langkah sentiasa nampak (Filter · Pick · Answer · Making · Check) */
function teOsFlow(r,e){if(typeof osOn!=='function'||!osOn(r)||(e&&!osAct(r)))return '';const d=get('oneshoot',sbIdOf(r.key)),ft=typeof ftState!=='function'||ftState(r.key).ok;let c;
  /* 19 Dis 2026 (Mira setuju): langkah Answer dibuang, Claude terus buat lepas tengok footage */
  if(!d||!d.st||d.closed)c=ft?1:0;else if(d.st==='wait')c=ft?2:0;else if(d.st==='scan'||d.st==='style'||d.st==='ask')c=2;
  else{const R=teOsParts(d,r,e);c=R.length&&R.every(x=>x.done)?4:!R.some(x=>x.spin)&&R.some(x=>!x.done&&/draft|check|approve/i.test(x.st||''))?3:2}
  return `<div class="teflow">${['Filter','Pick','Making','Check'].map((l,i)=>`<div class="${i<c?'d':i===c?'n':''}"${i===c?' aria-current="step"':''}><b>${i<c?'✓':i+1}</b>${l}</div>`).join('')}</div>`}
/* guna Claude = bulat warna sahaja: kosong tanpa Claude, hijau Low, kuning Medium, merah High */
const TE_LV={no:'No Claude',lo:'Low',md:'Medium',hi:'High'};
const teDot=(l,x)=>`<i class="tkd ${l}${x||''}" role="img" aria-label="Claude use: ${TE_LV[l]}" title="Claude use: ${TE_LV[l]}"></i>`;
function teDots(h){const t=document.createElement('template');t.innerHTML=h;
  t.content.querySelectorAll('.tokn,.pvlv').forEach(x=>{const c=x.classList,s=x.getAttribute('style')||'';
    const l=c.contains('pvlv')?(c.contains('high')?'hi':c.contains('medium')?'md':c.contains('none')?'no':'lo'):c.contains('free')?'no':/--bad/.test(s)?'hi':/--warn/.test(s)?'md':'lo';
    x.insertAdjacentHTML('afterend',teDot(l));x.remove()});
  t.content.querySelectorAll('ol.ensteps').forEach(o=>{o.outerHTML=`<div class="teflow ten">${[...o.children].map((li,i)=>{const d=li.classList.contains('ok'),n=li.classList.contains('on');return `<div class="${d?'d':n?'n':''}"${n?' aria-current="step"':''}><b>${d?'✓':i+1}</b>${esc(li.textContent)}</div>`}).join('')}</div>`});
  const w=document.createTreeWalker(t.content,4);let n;while((n=w.nextNode())){const v=teEn(n.nodeValue);if(v!==n.nodeValue)n.nodeValue=v}
  t.content.querySelectorAll('[title],[aria-label]').forEach(x=>['title','aria-label'].forEach(a=>{const v=x.getAttribute(a);if(v){const z=teEn(v);if(z!==v)x.setAttribute(a,z)}}));
  return t.innerHTML}
/* 11 Dis 2026 petang (Mira: "kenapa semua design lain-lain, bagi sama"): isi baris yang dibuka = SATU susunan untuk semua projek:
   langkah One Shoot → satu butang besar + bulat → senarai video satu gaya (tev: petak warna · nama · pil status · butang kecil) → kotak khas (Enhance / One Shoot tengah jalan)
   → butang kecil sama saiz + ⋯ → lipatan Footage. Senarai lama edparts / osrows tak dipakai dalam tab ni (video tak lagi muncul dua kali). */
const TE_ST=[[/^siap|^done/i,'Done'],[/draf dalam editor|^draf|^draft/i,'Draft'],[/storyboard/i,'Storyboard'],[/lulus/i,'Approved'],[/semak|check/i,'Check'],[/belum mula/i,'Not started']];
const teStL=s=>{const m=TE_ST.find(x=>x[0].test(s||''));return m?m[1]:teRx(s,TE_SUB)};
function teAct(e,r,p){if(p.final)return '';
  if(edShort(p))return `<button type="button" class="btn sm" data-act="teDropP" data-id="${esc(r.key)}" data-p="${esc(p.id)}">Close without it</button>`;
  if(isEdUrl(p.url))return `<button type="button" class="btn sm" data-act="edGo" data-u="${esc(p.url)}">Open</button>`;
  if(isUrl(p.url))return `<a class="btn sm" href="${esc(p.url)}" target="_blank" rel="noopener">Open</a>`;
  if(isUrl(e.chat)&&!edDead(e))return `<a class="btn sm" href="${esc(e.chat)}" target="_blank" rel="noopener">Chat</a>`;
  return /b-?roll/i.test(p.status||'')?`<button type="button" class="btn sm" data-act="esOpen" data-id="${esc(r.key)}" data-x="${esc(r.stage)}" data-n="${esc(r.name)}"${macOff()||(ui.edNow&&ui.edNow[r.key])?' disabled':''}>Continue</button>`:''}
/* 11 Dis 2026 malam (Mira): nama setiap video pecahan projek = "VID <n> <projek> Batch <b>" (tahu video ke berapa dan batch berapa). Nama lama (hook / jenis) jadi baris kecil. */
function teVidNm(r,n){const full=String(r.title||r.name||''),m=/\bBatch\s*(\d+)/i.exec(full),b=r.kind==='f'&&typeof sbtInfo==='function'?sbtInfo(r.key):null,bn=m?+m[1]:b&&b.total>1?b.n:0;
  return 'VID '+n+' '+full.replace(/\s*\bBatch\s*\d+/i,'').trim().split(/\s+/).slice(0,2).join(' ')+(bn?' Batch '+bn:'')}   /* nama projek = dua perkataan pertama folder, supaya Batch tak terpotong */
/* 12 Dis 2026 (Mira: "nama video creative ikut jenis, VID tu hard sell dan soft sell"): video creative (One Shoot, folder 03 / 04 / 05) = "<Jenis> [n] <projek>",
   contoh "Vlog Day 1", "POV 2 Day 1". VID <n> kekal untuk 01. HARD SELL, 02. SOFT SELL VO dan 06. AI. n ditulis hanya bila jenis sama lebih dari satu. */
const teCre=r=>/^0[345]\./.test(r.stage||'');
const TE_JN=[[/\bpov\b/i,'POV'],[/\bvo\b|voice/i,'VO'],[/youtube\s*long|\blong\b/i,'YouTube'],[/shorts?\b/i,'Shorts'],[/youtube|\byt\b/i,'YouTube'],[/stor(y|ies)/i,'Story'],[/vlog/i,'Vlog'],[/masak|resepi|recipe/i,'Masak']];
const teJn=s=>{s=String(s||'').replace(/(tanpa|no|without)\s+vo\b/ig,'');const m=TE_JN.find(x=>x[0].test(s));return m?m[1]:'Video'};
const teJnNm=(r,L,i)=>{const t=L[i],k=L.filter(x=>x===t).length,n=L.slice(0,i+1).filter(x=>x===t).length;return teVidNm(r,0).replace(/^VID 0 /,t+(k>1?' '+n:'')+' ')};
/* 11 Dis 2026 malam (Mira, lakaran TXHWturnyb4bXWBZAjGYVY): butang ke Editor = label jelas + nama video (data-n) untuk pop up besar A.edGo */
const teGoLab=u=>/[?&;]ft=/.test(u)?'Filter footage':/[?&;]sb=/.test(u)?'Open storyboard':/[?&;]v=/.test(u)?'Open draft':'Open Editor';
const teGoFix=(h,nm)=>String(h).replace(/<button([^>]*data-act="edGo"[^>]*)>([\s\S]*?)<\/button>/g,(m,at)=>{const u=((at.match(/data-u="([^"]*)"/)||[])[1]||'').replace(/&amp;/g,'&');return `<button${at.replace(/ data-n="[^"]*"/,'')} data-n="${esc(nm)}">${teGoLab(u)}</button>`});
const teV=(...a)=>teStk(teV0(...a));
const teV0=(col,name,cls,st,btn,spin,sub)=>/data-act="edGo"/.test(btn||'')?`<div class="tev go"><i class="sq" style="--t:${col}"></i><span class="nm">${esc(name)}${sub?`<small>${esc(sub)}</small>`:''}</span><span class="tevp ${cls}" title="${esc(st)}">${esc(st)}</span><span class="ac">${teGoFix(String(btn).replace(/<svg[\s\S]*?<\/svg>/g,''),sub||name).replace(/class="btn[^"]*"/,'class="btn teop"')}</span></div>`:`<div class="tev"><i class="sq" style="--t:${col}"></i><span class="nm">${esc(name)}${sub?`<small>${esc(sub)}</small>`:''}</span><span class="tevp ${cls}" title="${esc(st)}">${spin?'<i class="spin"></i>':''}${esc(st)}</span><span class="ac">${String(btn||'').replace(/ solid( tab)?/g,'').replace(/<svg[\s\S]*?<\/svg>/g,'')}</span></div>`;
function teVids(r,e,osRun){
  if(osRun){const R=teOsParts(get('oneshoot',sbIdOf(r.key)),r,e),L=R.map(x=>({long:'YouTube',short:'Shorts',story:'Story'})[x.p.t]||OS_T[x.p.t][0]);return R.map((x,i)=>Object.assign(x,{i})).map(x=>teV(OS_T[x.p.t][1],teJnNm(r,L,x.i),x.done?'ok':x.spin?'run':x.btn?'me':'idle',x.done?'Done':x.st||'',x.done?'':x.btn,x.spin&&!x.done,x.p.name)).join('')}
  const P=e?edParts(e):[],JL=P.map(p=>teJn(p.name||p.id)),row=p=>{const a=teAct(e,r,p),sb=/storyboard|lulus/i.test(p.status||'');
    return teV('var(--kc,#B9AAA0)',teCre(r)?teJnNm(r,JL,P.indexOf(p)):teVidNm(r,P.indexOf(p)+1),p.final?'ok':edShort(p)||a&&(sb||isEdUrl(p.url))?'me':p.status?'run':'idle',p.final?'Done':edShort(p)?'Shoot needed':teStL(p.status||'Belum mula'),a,0,edShort(p)?(p.name||p.id||'')+' · '+String(p.status).replace(/^footage kurang:\s*/i,'Need: '):p.name||p.id||'')};
  const X=tePwExtra(r,e),dup=p=>!isUrl(p.url)&&X.some(x=>{const w=String(p.name||'').split(/\s+/)[0];return w.length>1&&new RegExp('(^|\\s)'+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(\\s|$)','i').test(String(x.title||''))});
  const todo=P.filter(p=>!p.final&&!dup(p)),done=P.filter(p=>p.final),nd=teDraftN(e,r),xt=X.map((p,i)=>{const t=String(p.title||p.id).replace(/^Edit\s+/i,''),m=/(?:HS|VID|V|P|Part)\s*(\d+)\s*$/i.exec(t);return teV('var(--kc,#B9AAA0)',teCre(r)?teVidNm(r,0).replace(/^VID 0 /,teJn(t)+' '):teVidNm(r,m?+m[1]:P.length+i+1),'me','Draft',`<button type="button" class="btn sm" data-act="edGo" data-u="${esc(EDAPP+'&v='+encodeURIComponent(p.id))}">Open</button>`,0,t)}).join('');
  return (nd?`<p class="tevh">${nd} draft${nd>1?'s':''} wait${nd>1?'':'s'} for you</p>`:'')+todo.map(row).join('')+xt+(done.length?(todo.length?`<details class="tedone"><summary>${done.length} Done</summary>${done.map(row).join('')}</details>`:done.map(row).join('')):'')}
const teDraftN=(e,r)=>(e?edParts(e).filter(p=>!p.final&&isEdUrl(p.url)).length:0)+tePwExtra(r,e).length;
/* satu butang besar = langkah seterusnya (butang solid pertama, kalau tiada = butang pertama yang boleh ditekan); lain = kecil sama saiz */
function teSplit(h,nobig){const t=document.createElement('template');t.innerHTML=edOneBig(h);
  const p=nobig?null:[...t.content.querySelectorAll('.btn.edgd')].find(b=>!b.disabled)||t.content.querySelector('.btn.edbig')||[...t.content.querySelectorAll('.btn:not(.icon)')].find(b=>!b.disabled);let big='';
  if(p){const n=p.nextElementSibling,dot=n&&(n.classList.contains('tokn')||n.classList.contains('pvlv'))?n:null;
    p.classList.remove('sm','edsm','edbig');p.classList.add('solid','tab');big=p.outerHTML.replace(/\d · /,'')+(dot?dot.outerHTML:teDot('no'));p.remove();if(dot)dot.remove()}
  t.content.querySelectorAll('.btn').forEach(b=>{b.classList.remove('solid','tab','edbig');b.classList.add('edsm')});
  return {big,small:t.innerHTML}}
function teRow(r,off){const e=r.ed,busy=ui.edNow&&ui.edNow[r.key],tu=r.tu,sid=sbIdOf(r.key),id='te-'+sid,d=r.d,act=osAct(r),stt=teStarted(r,e),f1=teF1(r,e),os=typeof osOn==='function'&&osOn(r);
  const dl=!d?'<span class="tyt tedl">–</span>':`<span class="tyt tedl${d.left<=3?' red':d.left<=7?' amb':''}" title="${esc(teRx(r.t||'',TE_SUB))}">${Math.abs(d.left)}<small>${d.left<0?'late':d.left===0?'today':d.left===1?'day':'days'}</small></span>`;
  const b=r.kind==='f'?sbtInfo(r.key):null;
  const sub=[r.kind==='r'?'New video #'+r.round:'',b?'Batch '+b.n+'/'+b.total:'',(r.nx&&r.nx.sub)||tu.t||String(r.sub||'').split(' · ').slice(1).join(' · ').replace(/^\d+ klip/,m=>(r.kind==='f'&&fsCnt(fsOf(r.key)))||m)].filter(Boolean).map(x=>teRx(x,TE_SUB)).join(' · ');
  const vo=voStepOn(r)&&typeof voState==='function'?voState(r):null,od=os?get('oneshoot',sid):null,osRun=act&&od.st==='run',jk='os:'+sid;
  /* 11 Dis malam (Mira): Filter footage = langkah pertama. Belum siap = butang edit berkunci (kelabu). Dah ada sesi (Filter dilangkau sebab chat terus) = butang Filter kelabu. Filter = 0 token. */
  const lockB=h=>String(h).replace(/<button class="btn sm([^"]*)"(?![^>]*disabled)/g,(m,c)=>`<button class="btn sm${c.replace(/ solid| tab/g,'')}" disabled aria-disabled="true" title="${stt?'Not needed, edit already started':'Filter footage first'}"`);
  let raw,box='',en=typeof enRows==='function'?enRows(r,e):'';
  if(osRun)raw=`<button class="btn sm" data-act="osOpen" data-add="1" ${osAt(r)}>+ Add video</button>${osLv('Low')}`+(jbOf(jk)?jbBtn(jk,'Opening session')+jbWait(jk):'');
  else if(act){raw='';box=osRows(r,e)}
  else if(os&&!e){const lock=typeof ftState==='function'&&!ftState(r.key).ok,pk=typeof nvAllBtn==='function'?nvAllBtn(r):'';   /* 19 Dis: projek pakej = butang besar That's all · Start (newvid.js) */
    raw=pk?pk+ftBtn(r):(lock?ftBtn(r,1)+`<button class="btn sm" disabled aria-disabled="true">One Shoot</button>`+lockB(edBtns(r,e,busy,off)):`<button class="btn sm solid tab" data-act="osOpen" ${osAt(r)}>One Shoot</button>`+edBtns(r,e,busy,off)+ftBtn(r))}
  else raw=f1?ftBtn(r,1)+lockB(edBtns(r,e,busy,off)):edBtns(r,e,busy,off)+sbBtn(r)+(stt?lockB(ftBtn(r)):ftBtn(r));
  if(/data-act="enOpen"/.test(en)){raw=`<button class="btn sm solid tab" data-act="enOpen" ${enAt(r)}${off2()?' disabled':''}>Enhance</button>`+raw.replace(/ solid tab/g,'');en=''}
  if(os&&!box){const er=jbErr(jk);if(er)box=`<div class="kalwarn jbf"><b>Did not work</b><span>${esc(er.m)}</span></div>`}
  const dd=!!e&&edDead(e)&&teDraftN(e,r)>0;if(dd)raw=raw.replace('▶ Sambung kerja','▶ Ask Claude to continue');
  /* jalur langkah kata VO = langkah sekarang: Record VO jadi butang besar */
  const voBig=!!vo&&!vo.ok&&!vo.cur&&!(os&&!e)&&!act&&!dd&&!f1&&(o=>{const c=o.L.find(x=>!x[1]);return !!c&&c[0]==='VO'})(teStepL(r,e));if(voBig)raw=raw.replace(/ solid tab/g,'');
  const sp=teSplit((voBig?`<button class="btn sm solid tab" data-act="voGo" data-id="${esc(vo.id)}" data-x="${esc(r.stage||'')}" data-n="${esc(r.name)}">${IC.mic}Record VO</button>`:'')+raw+(vo&&!vo.ok&&!voBig?`<button class="btn sm${vo.cur?'':' tevo'}" data-act="voGo" data-id="${esc(vo.id)}" data-x="${esc(r.stage||'')}" data-n="${esc(r.name)}">${vo.cur?'VO · '+esc(teEn(vo.lab)):IC.mic+'Record VO'}</button>`:''),osRun||dd),vids=teVids(r,e,osRun),nvD0=nvOf(r),air=r.kind==='f'?airRowStatus(r):nvD0?fuStat0({id:nvD0.item}):'';
  const more=`<details class="temore"><summary aria-label="More actions" title="More">⋯</summary><div class="btns">${osRun?`<button class="btn sm" data-act="osClose" data-id="${esc(r.key)}">Close One Shoot</button>`:''}${r.kind==='f'?`<button class="btn sm" data-act="airMore" data-x="${esc(r.stage)}" data-n="${esc(r.name)}">${IC.up}Add footage</button>`:''}<button class="btn sm bad" data-act="${r.kind==='f'?'fHide':r.kind==='r'?'redoDel':'delItem'}" data-id="${esc(r.kind==='r'?r.rid:r.key)}">${IC.trash}Remove</button></div></details>`;
  /* 11 Dis malam (Mira): kotak kuning tenote DIBUANG; butang Editor kekal butang (pop up besar A.edGo tunjuk ikon + tab). Draf yang dah ada butang Open draft dalam senarai video = tiada butang besar pendua. */
  if(sp.big&&/data-act="edGo"/.test(sp.big)){const bu=(sp.big.match(/data-u="([^"]*)"/)||[])[1];if(bu&&/[?&;](?:amp;)?v=/.test(bu)&&vids.includes('data-u="'+bu+'"'))sp.big='';else sp.big=teGoFix(sp.big.replace(/<svg[\s\S]*?<\/svg>/g,''),r.title||r.name).replace(/<button class="btn sm"/,'<button class="btn solid tab"')}
  if(/data-act="edGo"/.test(sp.small))sp.small=teGoFix(sp.small.replace(/(<button[^>]*data-act="edGo"[^>]*>)<svg[\s\S]*?<\/svg>/g,'$1'),r.title||r.name);
  /* 12 Dis 2026 (Mira): butang Filter footage di baris bawah = sticker FILTER kecil */
  sp.small=sp.small.replace(/<button([^>]*data-u="[^"]*[?&;](?:amp;)?ft=[^"]*"[^>]*)>[\s\S]*?<\/button>/,(m,at)=>`<button${at.replace(/\s*class="[^"]*"/,' class="testf"')} aria-label="Filter footage"><img src="img/ted/sq-ft.webp" alt="" height="34"></button>`);
  const osf=teOsFlow(r,e),noF=/ensteps|data-act="enOpen"/.test(en)||osRun||act,hasCur=teStepL(r,e).L.some(x=>!x[1]),flow=osf||(noF?'':teFlowStk(r,e,hasCur?sp.big:''));if(!osf&&!noF&&hasCur)sp.big='';
  const body=fsStrip(r)+flow+(sp.big?`<div class="tebig">${sp.big}</div>`:'')+(vids?`<div class="tevs">${vids}</div>`:'')+box+en+nvBox(r,e)
    +`<div class="btns tem tesm">${sp.small}${voMic(r)}${more}</div>`+(air?`<details class="tefold"${/class="spin"|baki \d|min left/.test(air)?' open':''}><summary>Footage</summary>${air}</details>`:'')+edErrBox(r)+(e&&edDead(e)?'':edNote(r,e))+tipRep(e);
  return `<details class="tyr tpm ter k-${TE_K[r.seg]||'c'}" data-td="${esc(id)}"${(ui.tdO||{})[id]?' open':''}><summary>${dl}<span class="tym"><b>${esc(r.title||r.name)}</b><span>${esc(sub)}</span>${typeof teMacX==='function'?teMacX(r):''}</span><span class="tpm-r"><span class="tytx ${tu.k==='me'?'me':tu.k==='run'?'run':'any'}">${tu.k==='me'?'Your turn':tu.k==='run'?'Working':'Start'}</span>${teSteps(r,e)}</span></summary><div class="tebd">${teDots(body)}</div></details>`}
function teView(rows,segL,te,off){rows.forEach(r=>{r.tu=teTurn(r,r.ed);r.nx=null;if(r.tu.k==='me')try{r.nx=teNext(r,r.ed,r.tu)}catch(x){}});const q=S.sync.macq,bz=!off&&q&&q.busy&&Date.now()-(q.at||0)<20*60000;
  const mac=`<p class="temac ${off?'off':bz?'busy':'on'}"><i></i>${off?'Mac mini off':bz?'Mac mini busy · '+esc(macqL(q.busy))+(q.left?' · '+q.left+' more':''):'Mac mini on'}</p>`;
  const warn=off?`<div class="banner glass">Mac mini has not answered since ${esc(off)}. EDIT NOW needs the Mac mini on and the Claude app open.</div>`:'';
  if(!rows.length)return mac+warn+`<div class="empty">${te?'No '+segL+' video waiting for edit.':'Not synced yet. Press Sync folder on Home.'}</div>`;
  const mis=teMis().map(m=>`<div class="temis"><span>${esc(m.t)}</span><button type="button" class="btn sm" data-act="teFix" data-k="${m.k}" data-id="${esc(m.key)}">Fix</button></div>`).join('');
  return mis+`<div class="tesum">${TE_G.map(([k,l])=>`<span class="${k}"><b>${rows.filter(r=>r.tu.k===k).length}</b>${l}</span>`).join('')}</div>${mac}${warn}`
    +TE_G.map(([k,l])=>{const L=rows.filter(r=>r.tu.k===k);return L.length?`<section class="tpdg"><p class="tpday">${l} · ${L.length}</p><div class="tpmbox">${L.map(r=>teRow(r,off)).join('')}</div></section>`:''}).join('')
    +`<p class="teleg">${['no','lo','md','hi'].map(l=>`<span>${teDot(l)}${TE_LV[l]}</span>`).join('')}</p>`}
/* 9 Dis 2026 (Mira: "serabut sangat"): kad dipecah empat segmen (POV ditambah petang 9 Dis) ikut folder utama. Hard Sell = 01; Creative = 02, 03, 04, 05; AI = 06.
   (Trial / YouTube TIDAK di sini, Mira 9 Dis.) Kad tanpa folder: ada produk = Hard Sell, lain = Creative.
   Segmen diingat (localStorage edSeg); segmen kosong yang tak dipilih sendiri = buka segmen pertama yang ada kad. */
const ED_SEGS=[['hs','Hard Sell'],['cre','Creative'],['pov','POV'],['ai','AI']];   /* 9 Dis: POV (folder "POV ...") segmen sendiri */
const edSegOf=r=>{const n=fno(r.stage);return n==='01'?'hs':n==='06'?'ai':/^POV /i.test(r.name||'')?'pov':n?'cre':r.pid?'hs':'cre'};
/* One Shoot dah jalan = kad ikut kotak One Shoot sahaja (tiada EDIT NOW / Tapis / tracker Edit-Draf-Final yang bercanggah) */
const osAct=r=>typeof osOn==='function'&&osOn(r)&&(d=>!!(d&&d.st&&!d.closed))(get('oneshoot',sbIdOf(r.key)));
function edSegGet(cnt){let s=ui.edSeg;if(!s)try{s=localStorage.getItem('edSeg')}catch(e){}if(!ED_SEGS.some(x=>x[0]===s))s='';
  if(!s||(!cnt[s]&&!ui.edSegPick)){const f=ED_SEGS.find(x=>cnt[x[0]]);s=f?f[0]:s||'hs'}ui.edSeg=s;return s}
const edSegBar=(seg,cnt)=>`<div class="seg edseg" style="margin:0 0 14px">${ED_SEGS.map(([k,l])=>`<button type="button" class="${seg===k?'on':''}" data-act="edSeg" data-x="${k}" aria-pressed="${seg===k}">${l}${cnt[k]?' · '+cnt[k]:''}</button>`).join('')}</div>`;
A.edSeg=el=>{ui.edSeg=el.dataset.x;ui.edSegPick=1;try{localStorage.setItem('edSeg',ui.edSeg)}catch(e){}render(true);window.scrollTo(0,0)};
/* 9 Dis (Mira lulus cadangan 4): satu butang besar sahaja = langkah seterusnya (butang solid pertama, baris sendiri);
   butang lain jadi butang kecil ber-ikon. Tiada butang solid = semua kecil (langkah utama ada di atas, cth 1 · Tapis footage). */
const ED_SIC=[[/tapis/i,'footage'],[/chat/i,'threads'],[/sesi|sambung|edit now|one video/i,'toedit'],[/storyboard/i,'edit']];
function edOneBig(h){const t=document.createElement('template');t.innerHTML=h;const B=[...t.content.querySelectorAll('.btn')];
  const p=B.find(b=>b.classList.contains('solid')&&!b.disabled);
  B.forEach(b=>{if(b===p){b.classList.add('edbig');return}if(b.classList.contains('icon'))return;b.classList.remove('solid','tab');b.classList.add('edsm');
    const m=ED_SIC.find(x=>x[0].test(b.textContent||''));if(m&&!b.querySelector('svg,.spin'))b.insertAdjacentHTML('afterbegin',IC[m[1]])});
  return t.innerHTML}
/* lompat ke kad (Projects): buka segmen kad tu dulu */
function edSegFor(it){if(!it)return;ui.edSeg=edSegOf({stage:String(it.folder||'').split('/')[0],pid:it.productId});ui.edSegPick=1}
/* 29 Nov (Fasa 4): aliran baru di SEBELAH EDIT NOW untuk 01. HARD SELL. "Storyboard auto" = job sb_hs (Mac mini dengar take, padan label shot list,
   Claude Sonnet susun 4 video Hard Sell ikut templat, tanpa sesi Terminal). Storyboard dibuka + dilulus dalam APP EDITOR (#sb/<id>), bukan dalam Studio.
   Video Cerita kekal guna EDIT NOW. Doc sb/<id> = id tracker editor/ed-f-... (ditulis worker mac-mini/sbhs.py). */
const sbIdOf=key=>'ed-f-'+String(key||'').toLowerCase().replace(/[^a-z0-9]+/g,'').slice(0,40);
const sbItem=r=>(S.items||[]).find(it=>it.productId&&(it.id===r.key||it.folder===r.key||nrm(it.title)===nrm(r.name)))||null;
function sbBtn(r){if(!/^01\./.test(r.stage||'')||r.kind==='r'||(typeof enLive==='function'&&enLive(r.key)))return '';const d0=get('sb',sbIdOf(r.key)),d=d0&&d0.hidden?null:d0,it=sbItem(r),sk=it&&typeof skOf==='function'?skOf(it):null,run=ui.sbRun&&ui.sbRun[r.key];
  if(d&&d.status==='proses'&&Date.now()-(d.updated||0)<20*60000)return `<span class="pill" style="--pc:var(--warn)"><i class="spin"></i>Storyboard ${Math.round(d.pct||0)}%</span>`;
  if(d&&d.status==='sedia'){const hs=(d.vids||[]).filter(v=>v.kind==='hs'||v.kind==='faceless'),ok=hs.filter(v=>v.st==='sedia').length;
    return `<button class="btn sm solid tab" data-act="edGo" data-u="${esc(EDAPP+'&sb='+d.id)}">${IC.ext}Storyboard${ok?' '+ok+'/'+hs.length:''}</button>`}
  const bad=d&&(d.status==='error'||d.status==='proses');
  if(!sk||sk.mode==='vo')return `<button class="btn sm" disabled title="Perlu skrip HARD SELL dalam kad Shoot">Storyboard auto</button>`;
  return `<button class="btn sm" data-act="sbGo" data-id="${esc(r.key)}" data-x="${esc(r.stage)}" data-n="${esc(r.name)}"${run||off2()?' disabled':''}>${run?'<i class="spin"></i>Menghantar':bad?'Cuba lagi storyboard':'Storyboard auto'}</button>${tok(TOK.sbhs,'Mac mini dengar take, Claude susun 4 video Hard Sell',TOKM.sbhs)}${bad?`<div class="banner" style="--pc:var(--bad);width:100%;margin:6px 0 0;color:var(--bad)">Storyboard tak siap: ${esc(d.status==='proses'?'Mac mini senyap lebih 20 minit':d.msg||'gagal')}</div>`:''}`}
/* 1 Dis 2026: folder VO (02. / 03.) dan 05. CREATIVE (7 Dis) = footage ditapis ikut bahagian dalam app Editor › tab Footage (ed-ft.js, worker ftapis.py) */
/* 5 Dis 2026 (Mira: "Tapis footage patut ada reminder tekan dulu sebelum EDIT NOW"): footage belum siap ditapis = Tapis footage jadi
   butang utama di DEPAN (langkah 1), EDIT NOW di belakang (langkah 2). Dah siap ditapis = EDIT NOW utama, Tapis footage butang kecil. */
const ftBtn=(r,first)=>r.kind==='f'&&FT_ON(r.stage,r.name)?`<button class="btn sm${first?' solid tab':''}" data-act="edGo" data-u="${esc(EDAPP+'&ft='+sbIdOf(r.key))}">${IC.ext}${first?'1 · ':''}Tapis footage</button>`:'';
const ftFirst=(r,e)=>!e&&r.kind==='f'&&FT_ON(r.stage,r.name)&&typeof ftState==='function'&&!ftState(r.key).ok&&!(!ftState(r.key).has&&brsFor(r.key).length);
const off2=()=>typeof macOff==='function'&&!!macOff();
/* 1 Dis 2026 (Mira: storyboard bag sampah yang dah lulus diganti storyboard lain): Storyboard auto TANYA dulu bila projek dah ada storyboard dengan Claude. */
const sbHas=key=>{const e=S.editor.find(x=>x.id===sbIdOf(key));return e&&!e.final&&isUrl(e.url)&&!isEdUrl(e.url)&&(/storyboard|lulus/i.test(e.status||'')||edParts(e).some(p=>!p.final&&/storyboard|lulus/i.test(p.status||'')))?e:null};
A.sbGo=async el=>{const has=sbHas(el.dataset.id);if(has&&!el.dataset.ok){confirmBox('Projek ni dah ada storyboard ('+(edParts(has).length||has.videos||1)+' video) yang kau buat dengan Claude. Ganti dengan storyboard auto yang baru?',()=>{el.dataset.ok='1';A.sbGo(el)},'Ya, ganti');return}
  const key=el.dataset.id,it=sbItem({key,name:el.dataset.n});ui.sbRun=Object.assign({},ui.sbRun,{[key]:1});render();
  try{await studioJob('sb_hs',{key,stage:el.dataset.x,name:el.dataset.n,item:it?it.id:'',product:it?it.productId:''},3*60000);toast('Mac mini buat storyboard. Buka app Editor bila siap')}
  catch(x){toast('Tak dapat hantar ke Mac mini: '+String((x&&(x.message||x.code))||'semak Mac mini hidup').slice(0,70))}
  finally{const b=Object.assign({},ui.sbRun);delete b[key];ui.sbRun=b;render()}};
/* Butang kad: belum mula = EDIT NOW; dah tekan = link terus ke chat Claude (Remote Control) atau status */
function edBtns(r,e,busy,off){if(r.kind==='r'&&!r.clips)return rawBackBtn(String(r.key).replace(/#r\d+$/,''));
  /* 23 Nov: EDIT NOW tak lagi tunggu semua B-roll disemak; Claude guna klip Final yang dah ada */
  /* 27 Nov (Mira: "aku tak dapat access kerja pending"): link chat menuju sesi Claude dalam Terminal Mac mini. Bila sesi tu tutup (restart,
     Terminal ditutup), link mati dan dulu tiada butang buka sesi baru. Mac mini kini lapor sesi yang hidup (sync/sessions.ids, airdrop.py);
     sesi mati = butang "Sambung kerja" jadi utama, chat lama jadi butang kecil. Tak pasti (tiada laporan) + sesi lebih 24 jam = butang sesi baru juga ada. */
  const dead=edDead(e),old=!!(e&&isUrl(e.chat)&&!edAlive(e)&&Date.now()-(e.sessionAt||e.updated||0)>864e5);
  /* 5 Dis (Mira: "EDIT NOW tak berfungsi"): dulu butang dimatikan senyap bila Mac mini lambat lapor (>5 min), tekan = tiada apa-apa. Kini tekan = tanya dulu. */
  const f1=ftFirst(r,e);   /* 9 Dis (Mira): kad 03 / 05 (ada One Shoot) = butang EDIT NOW berlabel "One Video Only"; nama EDIT NOW kekal di tempat lain */
  const osW=!e&&typeof osOn==='function'&&osOn(r);   /* kad One Shoot: butang utama = One Shoot, One Video Only kecil */
  const now=`<button class="btn sm${(e&&!dead)||f1||osW?'':' solid tab'} edgo${dead?' edgd':''}" data-act="esOpen" data-id="${esc(r.key)}" data-x="${esc(r.stage)}" data-n="${esc(r.name)}"${r.round?` data-r="${r.round}"`:''}${busy||!r.stage||esScan(r.key)?' disabled':''}>${esScan(r.key)?'<i class="spin"></i>Analysing '+Math.round(esScan(r.key).pct||0)+'%':busy?'<i class="spin"></i>'+esc(busy):e?(dead?'▶ Sambung kerja':'Buka sesi baru'):(f1||osW?'':'▶ ')+(typeof osOn==='function'&&osOn(r)?'One Video Only':'EDIT NOW')}</button>${tok(TOK.edit,'satu sesi edit Claude, ikut panjang video',TOKM.edit)}`;
  if(!e)return now;const st=e.status||'';const stuck=/perlu|tiada link/i.test(st);
  const chat=isUrl(e.chat)?`<a class="btn sm${dead?'':' solid tab'}" href="${esc(e.chat)}" target="_blank" rel="noopener">${IC.ext}${dead?'Chat lama':'Buka chat Claude'}</a>`:'';
  /* 1 Dis 2026 (Mira: "flow edit bersepah, tak ada butang chat, dah lulus storyboard tapi tak boleh render draf"). Satu butang utama ikut langkah:
     draf dah dalam app Editor = "Buka app Editor" (edGo; JANGAN href terus ke editor/), storyboard menunggu = "Storyboard" (hanya bila status masih Storyboard:
     dulu link artifact storyboard lama kekal berlabel "Editor" selepas draf siap). Tiada link chat = butang sesi baru keluar selepas 3 minit (dulu 15). */
  const inEd=edInEditor(e),sbWait=/storyboard|lulus/i.test(st)||edParts(e).some(p=>!p.final&&/storyboard|lulus/i.test(p.status||''));
  const page=inEd?`<button class="btn sm${sbWait?'':' solid tab'}" data-act="edGo"${isEdUrl(e.url)?` data-u="${esc(e.url)}"`:''}>${IC.ext}Buka app Editor</button>`
    :isUrl(e.url)&&sbWait?`<a class="btn sm solid tab" href="${esc(e.url)}" target="_blank" rel="noopener">${IC.ext}Storyboard</a>`:'';
  const young=Date.now()-(e.sessionAt||e.updated||0)<3*60000;
  const wait=!chat&&!stuck&&young?`<span class="pill" style="--pc:var(--c)"><i class="spin"></i>Sedang buka sesi</span>`:'';
  const chatBtn=chat&&page&&!dead?chat.replace(' solid tab',''):chat;
  return page+(dead?now+chatBtn:chatBtn)+wait+(!dead&&(r.kind==='r'||stuck||old||(!chat&&!young))?now:'')}
const isEdUrl=u=>isUrl(u)&&/\/editor\/\?/.test(String(u));
const edInEditor=e=>!!e&&((isEdUrl(e.url)&&!edPwFin(e.url))||edParts(e).some(p=>!p.final&&isEdUrl(p.url)));
/* edit dah betul-betul bermula (ada storyboard / draf / bahagian)? Belum = Filter footage masih langkah pertama walaupun sesi dah dibuka */
/* 11 Dis 2026 malam (lakaran 4 NdWw5Qn891WGmPTj2SrV3z, Mira "ikut semua cadangan kau"). M: draf app Editor (edpwa) dalam folder projek yang tiada dalam `parts` tracker
   tetap masuk senarai video (Tjean HS1), dan projek yang masih ada draf terbuka tak boleh hilang dari tab ni (DDPAI Batch 2).
   K: teMis = baris merah bila rekod projek tak sama dengan app Editor / kad VO, dengan butang Fix (dikira masa lukis, 0 token). */
const tePwOpen=key=>(Array.isArray(S.edpwa)?S.edpwa:[]).filter(p=>p&&p.id&&!p.hidden&&p.final!=='siap'&&p.status!=='error'&&String(p.dir||'').includes('CLAUDE EDITS/'+key+'/'));
const tePwExtra=(r,e)=>r&&r.kind==='f'?tePwOpen(r.key).filter(p=>![e&&e.url].concat(edParts(e).map(x=>x.url)).some(u=>new RegExp('[?&]v='+p.id.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(&|#|$)').test(String(u||'')))):[];
function teMis(){const L=[];teRowsAll().forEach(r=>{const e=r.ed,nm=r.title||r.name;if(!e||r.kind!=='f')return;
  if(/siap/i.test(e.status||'')&&tePwOpen(r.key).length)L.push({k:'st',key:r.key,t:nm+': marked Done here, still a draft in the Editor app.'});
  const v=get('vo',voId(r.name));if(/perlu vo/i.test(e.status||'')&&v&&v.status==='buang'&&!v.novo)L.push({k:'vo',key:r.key,t:nm+': needs a VO, but its VO card was discarded.'})});return L}
A.teFix=el=>{const r=teRowsAll().find(x=>x.key===el.dataset.id);if(!r||!r.ed)return;
  if(el.dataset.k==='st'){save('editor',Object.assign({},r.ed,{status:'Draf',final:''}));toast('Fixed: back to Draft')}
  else{const v=get('vo',voId(r.name));if(v)save('vo',Object.assign({},v,{status:'perlu'}));toast('Fixed: VO card is back')}};
/* 19 Dis 2026 (Mira, Magicbox HS4 tersekat 4 hari): video yang kurang footage / VO = "Shoot needed", bukan DRAFT; butang Close without it; tersekat >= 3 hari = merah */
const edShort=p=>!!p&&!p.final&&/footage kurang|perlu shoot|tiada footage|tiada take|belum shoot/i.test(p.status||'');
const edShortD=(p,e)=>Math.floor((Date.now()-(+p.shortAt||+(e&&e.updated)||Date.now()))/864e5);
A.teDropP=el=>{const r=teRowsAll().find(x=>x.key===el.dataset.id);if(!r||!r.ed)return;const pid=el.dataset.p,P=edParts(r.ed),p=P.find(x=>x.id===pid);if(!p)return;
  confirmBox('Close '+(p.name||'this video')+' without making it? The other videos stay as they are.',()=>{const L=P.filter(x=>x.id!==pid),all=L.length&&L.every(x=>x.final);
    save('editor',Object.assign({},r.ed,{parts:L,videos:L.length,status:all?'Siap':r.ed.status,nota:((r.ed.nota||'')+' '+new Date().toISOString().slice(0,10)+': Mira tutup '+(p.name||pid)+' (kurang footage).').trim()}));toast(all?'Closed. Project is done':'Video removed')},'Yes, close it')};
/* Mira 11 Dis: Filter footage SENTIASA langkah pertama selagi edit belum bermula (tiada pengecualian B-roll lama) */
const teF1=(r,e)=>r.kind==='f'&&FT_ON(r.stage,r.name)&&typeof ftState==='function'&&!teStarted(r,e)&&!ftState(r.key).ok;
const teStarted=(r,e)=>!!e&&(edParts(e).length>0||edInEditor(e)||/storyboard|lulus|draf|render|siap/i.test(e.status||''));
/* Satu ayat: apa Mira perlu buat seterusnya untuk kad ni */
function edNext(r,e){if(!e||edDead(e))return '';const st=e.status||'';if(/perlu|tiada link/i.test(st))return '';const P=edParts(e).filter(p=>!p.final);
  const sb=/storyboard|lulus/i.test(st)||P.some(p=>/storyboard|lulus/i.test(p.status||'')),dr=edInEditor(e),noChat=!isUrl(e.chat),young=Date.now()-(e.sessionAt||e.updated||0)<3*60000;
  const t=sb&&!dr?(noChat?'Storyboard tunggu kau. Dah okay? Tekan Buka sesi baru dan beritahu Claude "lulus, buat draf".':'Semak storyboard. Okay atau nak ubah, beritahu dalam chat Claude.')
    :dr?'Draf dah ada dalam app Editor. Semak dan edit di situ, kemudian tekan DONE › Siap untuk render final.'
    :noChat&&!young?'Sesi ni tiada link chat. Tekan Buka sesi baru untuk sambung dengan Claude.':'';
  return t?`<p class="meta tenext" style="margin:8px 0 0"><b>Seterusnya:</b> ${t}</p>`:''}
const edAlive=e=>{const s=S.sync.sessions;return !!(e&&s&&Array.isArray(s.ids)&&s.ids.includes(e.id))};
const edDead=e=>{const s=S.sync.sessions;return !!(e&&isUrl(e.chat)&&s&&Array.isArray(s.ids)&&!s.ids.includes(e.id)&&Date.now()-(e.sessionAt||e.updated||0)>3*60000&&!macOff())};
/* Bahagian projek banyak video: mana dah ada final, mana masih storyboard / draf (26 Nov, Mira) */
function edPartsList(e,r){const P=e?edParts(e):[];if(!P.length)return '';const tone=p=>p.final?'var(--ok)':/storyboard|lulus/i.test(p.status||'')?'var(--bad)':'var(--warn)';
  /* 27 Nov: nama penuh (dulu terpotong "Awana r…"), dan setiap baris yang belum siap ada butang: storyboard / draf (p.url), B-roll, atau chat sesi. */
  const act=p=>{if(p.final)return '';const sb=/storyboard|lulus/i.test(p.status||'');
    if(isEdUrl(p.url))return `<button type="button" class="btn sm edpgo" data-act="edGo" data-u="${esc(p.url)}">${IC.ext}Buka</button>`;
    if(isUrl(p.url))return `<a class="btn sm${sb?' solid tab':''} edpgo" href="${esc(p.url)}" target="_blank" rel="noopener">${IC.ext}${sb?'Buka storyboard':'Buka'}</a>`;
    if(isUrl(e.chat)&&!edDead(e))return `<a class="btn sm edpgo" href="${esc(e.chat)}" target="_blank" rel="noopener">${IC.ext}Chat</a>`;
    /* 3 Dis 2026: Picker dibuang. Bahagian tunggu B-roll tanpa pautan / sesi = Claude padan ikut ayat dalam sesi baru */
    return /b-?roll/i.test(p.status||'')&&r?`<button type="button" class="btn sm solid tab edpgo" data-act="esOpen" data-id="${esc(r.key)}" data-x="${esc(r.stage)}" data-n="${esc(r.name)}"${macOff()?' disabled title="Mac mini tak jawab"':ui.edNow&&ui.edNow[r.key]?' disabled title="Sesi sedang dibuka"':''}>▶ Sambung kerja</button>`:''};
  return `<div class="edparts">${P.map(p=>`<div class="edpart${p.final?'':' todo'}"><span class="ccn">${esc(p.name||p.id||'Video')}</span><span class="edpst"><span class="pill" style="--pc:${tone(p)}">${esc(p.final?'Siap':p.status||'Belum mula')}</span>${act(p)}</span></div>`).join('')}</div>`}
function edNote(r,e){if(!e)return '';const st=e.status||'';
  if(edDead(e))return `<p class="meta" style="margin:8px 0 0;color:var(--bad)">Sesi Claude projek ni dah tertutup di Mac mini. Tekan Sambung kerja untuk buka sesi baru. Kerja yang dah siap kekal.</p>`;
  if(/persediaan/i.test(st))return `<p class="meta" style="margin:8px 0 0;color:var(--bad)">Sesi tunggu di Terminal Mac mini (persediaan kali pertama). Tekan Enter di Terminal, kemudian jawab Yes untuk Trust folder.</p>`;
  if(/trust/i.test(st))return `<p class="meta" style="margin:8px 0 0;color:var(--bad)">Sesi tunggu di Terminal Mac mini: pilih Yes untuk Trust folder ${esc(r.stage)}. Sekali sahaja untuk folder ni.</p>`;
  if(/log masuk/i.test(st))return `<p class="meta" style="margin:8px 0 0;color:var(--bad)">Claude dalam Terminal Mac mini perlu log masuk.</p>`;
  return ''}
/* Mac mini dianggap offline kalau tiada ping lebih 5 minit (sel P1 tab Transcribe, diisi oleh worker setiap minit) */
function macOff(){const t=Date.parse(((typeof trRaw!=='undefined'&&trRaw&&trRaw[0])||[])[15]||'');if(!t)return '';return Date.now()-t>5*60000?fmtD(t)+' '+new Date(t).toTimeString().slice(0,5):''}
A.copy=el=>copyText(el.dataset.x);
A.fHide=el=>{const k=el.dataset.id;confirmBox('Buang "'+k.split('/').pop()+'" dari To Edit?',()=>{nvClose(k);markToEdit(k,'hidden');toast('Dibuang')},'Ya, buang')};
/* 14 Dis 2026: butang ADD lama (nama + folder) diganti borang Make New Video, newvid.js */
/* Shoot terus ke folder edit: Mac mini buat folder <folder edit>/<produk>, kemudian imbas semula */
/* 13 Dis 2026: folder yang belum disahkan siap disimpan dalam phone dan dihantar semula bila Studio dibuka (paling banyak 4 kali, 7 hari) */
const mkfAll=()=>{try{return JSON.parse(localStorage.getItem('mkfWait')||'{}')||{}}catch(e){return {}}};
const mkfPut=(k,v)=>{const m=mkfAll();if(v)m[k]=v;else delete m[k];try{localStorage.setItem('mkfWait',JSON.stringify(m))}catch(e){}};
function mkEditFolder(stage,name,re){if(!window.studioCall||!stage||!name)return;const k=stage+'/'+name;if(!re)mkfPut(k,{stage,name,at:Date.now(),n:0});
  return jobGo('mkf:'+k,'mkfolder',{stage,name},{est:20,lab:'Mac mini buat folder'}).catch(()=>{const w=mkfAll()[k];if(w){w.err='Studio could not send it';mkfPut(k,w)}toast('Folder belum dibuat. Studio hantar semula bila dibuka');render(true)})}
JB_DONE.mkfolder=(key,r)=>{const k=key.slice(4),w=mkfAll()[k];mkfPut(k);toast('Folder dibuat: '+k.split('/')[0].replace(/^\d+\.\s*/,'')+' / '+((r&&r.name)||(w&&w.name)||k.split('/').pop())+'. Masukkan footage')};
JB_FAIL.mkfolder=(key,m)=>{const k=key.slice(4),w=mkfAll()[k];if(!w)return;w.n=(w.n||0)+1;w.err=m.slice(0,120);const re=w.n<4;mkfPut(k,w);toast('Folder '+w.name+' belum dibuat: '+m.slice(0,60)+(re?'. Studio cuba lagi bila dibuka':''))};
function mkfResume(){Object.entries(mkfAll()).forEach(([k,w])=>{if(Date.now()-(w.at||0)>7*864e5)mkfPut(k);else if((w.n||0)<4&&!jbOf('mkf:'+k))mkEditFolder(w.stage,w.name,1)})}

/* 2026-11-23 (Mira): video yang dah published (semua baris Sheet dah settled) terus keluar dari senarai edit */
const HELPER_DIR=/^(videos|build|editor|page|render|renders|draft|tmp)$|-(edit|build|draft)$/i;   /* folder kerja Claude, bukan projek */
function isPublishedName(name){const k=nrm(name);if(k.length<4)return false;const sv=sheetView();return publishedEntries(sv).some(e=>{const n=nrm(e.name);return e.vids>=e.total&&(pMatch(e.name,name)||(k.length>=5&&(n.includes(k)||k.includes(n)&&n.length>=5)))})}
/* 5 Dis 2026 (Mira): tanda Mac mini sibuk. Worker tulis sync/macq {busy, left, types, at} bila ada giliran / kerja panjang (worker.py _macq). */
const MACQ_L={edit_now:'Buka sesi edit',os_start:'One Shoot',os_go:'One Shoot',os_style:'Gaya baru',ft_save:'Simpan tapis',ft_scan:'Tapis footage',ft_sens:'Semak footage sensitif',vo_memo:'Dengar VO',vo_take:'Dengar VO',vo_save:'Simpan VO',sb_hs:'Storyboard',sb_redo:'Storyboard',gaya_scan:'Analisis video',yt_long:'Video YouTube',yt_thumb:'Thumbnail YouTube',anim_go:'Animasi',mkfolder:'Buat folder',scan:'Imbas folder'};
const macqL=t=>MACQ_L[t]||String(t||'').replace(/_/g,' ');
function macqBox(){const q=S.sync.macq;if(!q||!q.busy||Date.now()-(q.at||0)>20*60000)return '';
  const by=Object.entries(q.types||{}).map(([t,n])=>n+' '+macqL(t).toLowerCase()).join(', ');
  return `<div class="banner glass macq"><i class="spin"></i><span><b>Mac mini sibuk: ${esc(macqL(q.busy))}</b>${q.left?` · ${q.left} kerja lagi dalam giliran${by?' ('+esc(by)+')':''}`:''}. Simpan tapis sentiasa di belakang; EDIT NOW didahulukan.</span></div>`}
/* 2026-11-23 (Mira): butang mic. Merah = folder perlu VO tapi belum ada, hijau = VO dah ada. Tekan = terus ke kad VO. */
/* 5 Dis (Mira: "VO dalam folder tapi kad tak tahu"): fail audio dalam folder projek (sync/toedit aud) = mic biru "VO dalam folder, belum dibersihkan". */
/* 5 Dis 2026 (Mira lulus): folder VO (02. / 03.) = langkah VO dalam tracker kad (Footage · VO · Edit · Draf · Final); mic atas kad hanya untuk kad lain. */
const voStepOn=r=>r.kind==='f'&&BR_VO.test(r.stage||'');
function voState(r){const id=voId(r.name),d=get('vo',id);if(d&&d.status==='buang')return null;
  const has=!!d&&(((d.vos||[]).some(v=>v.status==='siap'))||d.status==='siap'),x=typeof vsDoc==='function'?vsDoc(id):null;
  const run=!has&&!!x&&(vsBusy(x)||x.status==='semak'||vsAirWait(x)),raw=!has&&((folderInfo(r.key)||{}).aud||[]).length>0;
  return {id,ok:has,cur:!has&&(run||raw),lab:has?'Siap ✓':run?(x.status==='semak'?'Semak pecahan':'Mac mini dengar'):raw?'Dalam folder':'Belum ada'}}
function voMic(r){if(voStepOn(r))return '';const id=voId(r.name),d=get('vo',id),need=voAuto(r.stage||'')||(d&&d.status!=='buang'),has=d&&(((d.vos||[]).some(v=>v.status==='siap'))||d.status==='siap');
  const raw=!has&&r.kind==='f'&&voAuto(r.stage||'')&&((folderInfo(r.key)||{}).aud||[]).length>0;
  if(!need&&!has&&!raw)return '';return `<button class="micb ${has?'ok':raw?'raw':'need'}" data-act="voGo" data-id="${esc(id)}" data-x="${esc(r.stage||'')}" data-n="${esc(r.name)}" aria-label="${has?'VO dah ada':raw?'VO dalam folder, belum dibersihkan':'Perlu rakam VO'}">${IC.mic.replace('<svg ','<svg style="width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8" ')}</button>`}
A.voGo=el=>{const id=el.dataset.id;if(!get('vo',id))save('vo',{id,folder:el.dataset.x,sub:el.dataset.n,status:'perlu',points:[]},true);ui.voOpen=id;location.hash='#vo'};

/* 2026-11-25 (Mira): START EDIT dari Published = kad "Video baru #N" di sini (koleksi redo {title, folder, n, pubKey}).
   EDIT NOW sama macam kad lain; tracker pusingan = editor/ed-f-<folder>-r<n> (folder "<kunci>#r<n>"). Kad hilang bila final baru masuk 00. */
function redoStyles(folder){return S.editor.filter(t=>t.folder&&(t.folder===folder||t.folder.startsWith(folder+'#r'))&&(t.jenis||/^(Tiru|Resipi)/.test(t.style||''))).map(t=>t.jenis||String(t.style).replace(/^(Tiru|Resipi):\s*/,''))}
function redoRows(){return S.redo.filter(x=>!redoDone(x)).map(x=>{const [st,...rest]=String(x.folder||'').split('/'),nm=rest.join('/');const fi=folderInfo(x.folder);const used=redoStyles(x.folder);
  return {kind:'r',rid:x.id,key:x.folder+'#r'+x.n,round:x.n,stage:st,no:fno(st),name:nm,title:x.title,clips:fi?(fi.clips||0)+(fi.images||0):0,
    sub:[st.replace(/^\d+\.\s*/,'')+' › '+nm,fi?(fi.clips||0)+' klip'+(fi.images?' + '+fi.images+' gambar':''):'folder tak dijumpai',used.length?'dah dibuat: '+used.join(', '):''].filter(Boolean).join(' · '),start:x.at||x.created}})}
A.redoDel=el=>{const x=get('redo',el.dataset.id);if(!x)return;confirmBox('Buang kad "'+(x.title||'')+' · video baru #'+x.n+'"? Footage tak disentuh.',()=>{del('redo',x.id);toast('Dibuang')},'Ya, buang')};

/* 2026-11-25 (Mira): cara Claude belajar ikut tips. Sesi edit tulis doc tipsrep/<id tracker> {items[{id,tip,pakai,cara,ans}]}
   (gaya.py report). Mira jawab Kena / Tak kena; kiraan disimpan pada tip (used, hit, miss) dan tahap berubah sendiri:
   tak kena 2 kali = turun ke Cuba, kena 3 kali = naik ke Wajib (kalau belum cukup 7). */
function tipFind(id){for(const g of S.gaya){const T=g.tips||[];for(let i=0;i<T.length;i++)if(T[i].id===id||g.id+':'+i===id)return {g,i,t:T[i]}}return null}
function tipRep(e){if(!e)return '';const d=get('tipsrep',e.id);if(!d||!(d.items||[]).length)return '';const open=d.items.map((x,i)=>({x,i})).filter(o=>!o.x.ans);
  if(!open.length)return `<p class="meta tpr0">Laporan tips: semua ${d.items.length} dah dijawab.</p>`;
  return `<div class="tprep"><p class="eyebrow">Laporan tips · ${open.length} belum dijawab</p>${open.map(({x,i})=>{const f=tipFind(x.id);const txt=x.tip||(f&&f.t.t)||'';
    return `<div class="tpri"><p><b>${x.pakai?'✓ Dipakai':'✕ Tak dipakai'}:</b> ${esc(txt)}${x.cara?`<span>${esc(x.cara)}</span>`:''}</p><div class="btns">${x.pakai?`<button class="btn sm st-done" data-act="tipAns" data-id="${esc(e.id)}" data-x="${i}" data-k="kena">Kena</button><button class="btn sm" data-act="tipAns" data-id="${esc(e.id)}" data-x="${i}" data-k="tak">Tak kena</button>`:`<button class="btn sm" data-act="tipAns" data-id="${esc(e.id)}" data-x="${i}" data-k="ok">Okay</button><button class="btn sm" data-act="tipAns" data-id="${esc(e.id)}" data-x="${i}" data-k="patut">Patut pakai</button>`}</div></div>`}).join('')}<p class="meta">${tok(0)} Jawapan kau ubah tahap tip (Wajib / Cuba) sendiri.</p></div>`}
A.tipAns=el=>{const d=get('tipsrep',el.dataset.id);if(!d)return;const i=+el.dataset.x,k=el.dataset.k,x=d.items[i];if(!x)return;
  save('tipsrep',Object.assign({},d,{items:d.items.map((y,j)=>j===i?Object.assign({},y,{ans:k}):y)}));
  const f=tipFind(x.id);if(!f||k==='ok')return;const t=Object.assign({},f.t);const fo=f.g.fold==='*'?'':f.g.fold;const room=()=>csTipRefs(fo).filter(r=>r.t.lvl!=='cuba').length<CS_MAXW;
  if(k==='kena'){t.used=(t.used||0)+1;t.hit=(t.hit||0)+1;if(t.lvl==='cuba'&&t.hit>=3&&room()){t.lvl='wajib';toast('Tip naik ke Wajib')}}
  else if(k==='tak'){t.used=(t.used||0)+1;t.miss=(t.miss||0)+1;if(t.lvl!=='cuba'&&t.miss>=2){t.lvl='cuba';toast('Tip turun ke Cuba')}}
  else if(k==='patut'){if(t.lvl==='cuba'&&room()){t.lvl='wajib';toast('Tip dinaikkan ke Wajib')}}
  save('gaya',Object.assign({},f.g,{tips:f.g.tips.map((y,j)=>j===f.i?t:y)}))};
