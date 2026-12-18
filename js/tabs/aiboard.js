/* ---------- PAGE VIDEO AI (18 Dis 2026, Mira "Bina", lakaran https://claude.ai/artifact/XdRam7RJN22AvomALypMtz) ----------
   SATU page ganti segmen Board · Storyboards · Image bank (papan 15 Dis, lakaran 56KDq5v7V2RZYWq3Bb3M8J):
   1 kotak merah Your turn ikut susunan, satu butang setiap satu · 2 setiap produk satu baris 7 langkah + gambar kecil · 3 kerja Mac mini malam ni.
   7 langkah: Images · Flow · Storyboard + senarai shoot · Shoot + VO · Hook · Draft · Final.
   Shoot (baru 18 Dis): selepas storyboard lulus, produk tunggu Mira sampai tekan "Shot done" (aibanksel.shot = ms). aiauto.py buka draf HANYA bila shot ada.
   Senarai shoot = guides/ai-shoot (gabungan semua produk, baca abShootList() dari page ni bila dibuka dalam Studio).
   Mac mini: `mac-mini/aiauto.py` (launchd 10 min, 0 token) tulis sync/aiboard {at, on, max, act, since, ev, done, draft}; max = 5 produk serentak (Mira 18 Dis).
   Mod B (produk dah tiada di rumah, aibank.mode 'B'): tiada shoot; scene produk = Nazarte (Mira 18 Dis), bajet belum diputuskan = kelabu.
   Warna: merah = Mira, kuning = Mac mini / Claude, hijau = siap, kelabu = tunggu / terhenti. Label English (Mira). */
const AB=()=>S.sync.aiboard||{};
const abAct=id=>(AB().act||[]).includes(id);
const abDays=id=>{const t=((AB().since||{})[id]||[])[1];return t?Math.max(0,Math.floor((Date.now()-t)/864e5)):0};
const AB_SEG=['Images','Flow','Storyboard','Shoot','Hook','Draft','Final'];
const abDayLbl=n=>n<1?'today':n===1?'1 day':n+' days';
const abTc=t=>t&&t===t.toUpperCase()?t.toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase()).replace(/(\d)Cm\b/g,'$1cm'):t;   /* nama Bank HURUF BESAR = Huruf Awal */
const abName=d=>{const e=get('aied',d.id);return abTc((e&&e.short)||(e&&e.name)||d.name||d.id)};
const abShots=id=>{const e=get('aied',id)||{};return (e.vids||[]).length&&(e.vo5||[]).length?Array(8+(e.khas||[]).length).fill(0):[]};   /* 18 Dis petang: template 8 shot + khas (bukan senarai ikut scene) */
/* gambar kecil produk: gambar AI Bank (Mira + produk), kalau tiada = gambar storyboard */
function abThumbs(d){const e=get('aied',d.id)||{},I=((d.imgs||[]).length?d.imgs:e.imgs||[]).filter(im=>im&&im.id),sel=bkSel(d.id).img||{};
  const ok=I.filter(im=>sel[im.k]==='ok'),P=(ok.length?ok:I).slice(0,3);
  return P.length?`<span class="abth">${P.map(im=>`<img src="https://lh3.googleusercontent.com/d/${esc(String(im.id).split('~')[0])}=w160" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.visibility='hidden'">`).join('')}</span>`:''}
/* Flow percuma ≈ 1–2 produk semalam, 10 malam; giliran ikut ord */
function abFlowQ(){return bkBoardList().filter(o=>(o.imgs||[]).length&&bkOk(o).length>=bkNeed(o)&&((o.tr||{}).flow||{}).st!=='siap').sort((a,b)=>(a.ord||0)-(b.ord||0))}
function abFlowEta(d){const k=Math.max(0,abFlowQ().findIndex(o=>o.id===d.id)),now=nowMY(),late=now.getHours()>=22,n=Math.floor(k/2);const x=new Date(now);x.setDate(x.getDate()+n+(late?1:0));
  return {k:k+1,eta:n||late?TP_DOW[x.getDay()]+' 10 pm':'tonight 10 pm'}}
/* 7 langkah satu produk: [kod, label]. Kod: ok / you / run / stuck / wait / off */
function abSteps(d){const t=d.tr||{},sel=bkSel(d.id),e=get('aied',d.id),old=bkStage(d),st=[old[0],old[1]];
  const sbOk=old[2][0]==='ok',emp=!sbOk&&e&&!(e.vids||[]).length&&(t.sb||{}).st==='tunggu';
  st.push(emp?['stuck','Storyboard empty']:old[2][1]==='Storyboard not started'?['off','Storyboard not started']:old[2]);
  const shot=sel.shot,modeB=d.mode==='B';
  st.push(shot?['ok','Shot done']:!sbOk?['off','Shoot']:modeB?['wait','No product: Nazarte']:['you','Shoot + VO']);
  const m=t.muse||{};
  st.push(!sbOk?['off','Hook']:m.st==='siap'?['ok','Hook done']:m.err||m.st==='gagal'?['stuck','MuseTalk failed']:['run',`MuseTalk ${m.n||0}/${m.of||'?'}`]);
  const r=t.draf||{},busy=sel.drafreq&&Date.now()-sel.drafreq<6*3600e3;
  if(!shot){st.push(['off','Draft'],['off','Final']);return st}
  st.push(r.st==='tunggu'||r.st==='lulus'?['ok','Draft made']:m.st!=='siap'?['off','Draft']:busy||r.st==='buat'?['run','Claude is making the draft']:['run','Draft starts by itself']);
  st.push(r.st==='lulus'?['ok','Final']:r.st==='tunggu'?['you','Check draft']:['off','Final']);
  return st}
/* keadaan satu produk: langkah sekarang + siapa ditunggu + ayat + hari */
function abInfo(d){const s=abSteps(d),on=tpStreamOn('ai'),act=abAct(d.id),t=d.tr||{},sel=bkSel(d.id),days=abDays(d.id);
  const yi=s.findIndex(x=>x[0]==='you'),fi=s.findIndex(x=>x[0]!=='ok'),i=yi>=0?yi:fi;
  if(fi<0)return {d,s,i:-1,who:'ok',txt:'Final ✓',days,act};
  const c=s[i][0];let who=c==='you'?'you':c==='run'?'mac':c==='stuck'?'stuck':'wait',txt=s[i][1],why='',fix='',sub='';
  if(i===0){if(c==='you')txt=`Waiting for you: tick ${bkNeed(d)} images`;else if(c==='run')txt='Codex is making new images'}
  else if(i===1){const f=t.flow||{},q=abFlowEta(d);
    if(!on){who='stuck';txt='Flow stopped: Auto is OFF';why='Turn Auto on. Flow runs at 10 pm.'}
    else if(f.st==='jalan'){txt=`Mac mini: Flow ${f.n||0}/${f.of||bkNeed(d)} clips`}
    else txt=`Flow queue no. ${q.k} · ${q.eta}`}
  else if(i===2){const b=t.sb||{};
    if(c==='stuck'&&s[2][1]==='Storyboard empty'){txt='Old voice is not clear';why='Record a new VO for it (tell Claude), or drop this product.';fix='drop'}
    else if(c==='you')txt='Waiting for you: approve storyboard + shoot list';
    else if(b.st==='gagal'){txt='Storyboard failed';why='Tap Make storyboard to try again.';fix='sb'}
    else if(b.st==='buat'||sel.sbreq){who='mac';txt='Claude is writing the storyboard + shoot list'}
    else if(!act){who='wait';txt=`Storyboard opens when a slot is free (${AB().max||5} at a time)`}
    else if(!on){who='stuck';txt='Storyboard waits: Auto is OFF';why='Turn Auto on. Claude writes it by itself.'}
    else{who='mac';txt='Storyboard starts by itself in a few minutes'}}
  else if(i===3){if(c==='wait'){txt='Not at home: product scenes by Nazarte (budget not decided)'}
    else{const n=abShots(d.id).length;txt=`Waiting for you: shoot ${n?n+' shots':'the shots'} + VO`;const h=s[4];if(h[0]==='run')sub='Hook: '+h[1]+' · tonight 12–5 am'}}
  else if(i===4){if(c==='stuck'){why='It failed 3 times. Tell Claude "check MuseTalk".'}else if(!on){who='stuck';txt='MuseTalk stopped: Auto is OFF';why='Turn Auto on. MuseTalk runs 12–5 am.'}else txt=s[4][1]+' · tonight 12–5 am'}
  else if(i===5){if(!on){who='stuck';txt='Draft waits: Auto is OFF';why='Turn Auto on. The draft starts by itself.'}
    else if(sel.drafreq&&(((AB().draft||{})[d.id])||0)>=2&&!(Date.now()-sel.drafreq<6*3600e3)){who='stuck';txt='The draft session did not finish';why='Tried twice. Tap Start draft or tell Claude.';fix='draft'}
    else if(s[5][1]==='Draft starts by itself')txt='Draft starts by itself (7 am–9 pm)'}
  else if(i===6)txt='Waiting for you: check the draft in Editor';
  const late=(who==='mac'||who==='stuck')&&days>=2&&i!==1;
  if(late&&!why)why=i===4?'MuseTalk did not finish in 2 nights.':i===5?'The draft session did not finish.':'This step has not moved.';
  return {d,s,i,who:late&&who==='mac'?'stuck':who,txt,sub,days,act,late,why,fix}}
function abAll(){return bkBoardList().map(abInfo)}
function abTurn(A0){return (A0||abAll()).filter(o=>o.who==='you'||o.fix==='drop')}
function abStuck(A0){return (A0||abAll()).filter(o=>o.late&&o.who!=='you'&&o.fix!=='drop')}
/* senarai shoot gabungan untuk guides/ai-shoot (page tu panggil parent.abShootList()) */
/* 18 Dis petang (Mira): template 8 shot sama semua produk; produk = storyboard / shoot (bukan Mod B), khas = aied.khas */
function abShootList(){try{return abAll().filter(o=>(o.i===2||o.i===3)&&o.d.mode!=='B'&&abShots(o.d.id).length).sort((a,b)=>(b.i===3)-(a.i===3)||b.i-a.i).map(o=>{const e=get('aied',o.d.id)||{};
  return {id:o.d.id,name:abName(o.d),folder:e.foot||abName(o.d).toUpperCase(),khas:e.khas||[],vo:e.vo5||[]}})}catch(e){return null}}
const abOpenB=(o,lab,k,cls)=>`<button type="button" class="abbt ${cls||''}" data-act="abOpen" data-id="${esc(o.d.id)}" data-k="${k}">${esc(lab)}</button>`;
/* butang satu baris Your turn */
function abBtn(o){if(o.fix==='drop')return `<button type="button" class="abbt" data-act="bkDropP" data-id="${esc(o.d.id)}">Drop</button>`;
  if(o.who==='you'){if(o.i===6)return `<button type="button" class="abbt go" data-act="edGo">Check in Editor</button>`;if(o.i===3)return abOpenB(o,'Shoot list',3,'go');return abOpenB(o,o.i===2?'See storyboard':'Pick images',o.i,'go')}
  if(o.fix==='sb')return `<button type="button" class="abbt go" data-act="bkSb" data-id="${esc(o.d.id)}">Make storyboard</button>`;
  if(o.fix==='draft')return jbOf('aidraft:'+o.d.id)?jbBtn('aidraft:'+o.d.id,'Opening session'):`<button type="button" class="abbt go" data-act="bk4Draft" data-id="${esc(o.d.id)}">Start draft</button>`;
  if(/Auto is OFF/.test(o.txt))return `<button type="button" class="abbt go" data-act="tpStreamSw" data-id="ai">Turn Auto on</button>`;
  return abOpenB(o,'Open',o.i,'')}
/* Your turn ikut susunan: 1 shoot (semua produk sekali jalan) · 2 lulus storyboard · 3 suara tak jelas · 4 semak draf · 5 tick gambar */
function abTurnItems(L){const T=abTurn(L),out=[],by=(f)=>T.filter(f);
  const sh=by(o=>o.who==='you'&&o.i===3);
  if(sh.length){const n=sh.reduce((a,o)=>a+abShots(o.d.id).length,0);
    out.push({t:`Shoot ${sh.length} product${sh.length>1?'s':''} in one go`,s:`${n} hand shots + VO · ${sh.map(o=>abName(o.d)).join(', ')}`,b:`<button type="button" class="abbt go" data-act="abShoot">Open shoot list</button>`})}
  by(o=>o.who==='you'&&o.i===2).forEach(o=>out.push({t:'Approve storyboard · '+abName(o.d),s:`${((get('aied',o.d.id)||{}).vids||[]).length} AI video${((get('aied',o.d.id)||{}).vids||[]).length===1?'':'s'} + ${abShots(o.d.id).length} shots + VO script · waiting ${abDayLbl(o.days)}`,b:abBtn(o)}));
  by(o=>o.fix==='drop').forEach(o=>out.push({t:abName(o.d)+': old voice is not clear',s:'Record a new VO for it (tell Claude), or drop it',b:abBtn(o)}));
  by(o=>o.who==='you'&&o.i===6).forEach(o=>out.push({t:'Check draft · '+abName(o.d),s:'In the Editor app · waiting '+abDayLbl(o.days),b:abBtn(o)}));
  const im=by(o=>o.who==='you'&&o.i===0);
  if(im.length)out.push({t:`Pick images · ${im.length} product${im.length>1?'s':''}`,s:im.map(o=>abName(o.d)).join(', '),b:`<button type="button" class="abbt go" data-act="abBank">Pick images</button>`});
  return out}
/* satu baris produk: gambar, nama + siapa, bar 7 langkah, ayat status + hari, butang kecil */
const AB_WHO={you:'Mira',mac:'Mac mini',stuck:'Stuck',wait:'Waiting',ok:'Done'};
function abRow(o){const cur=o.i,id=esc(o.d.id),seg=o.s.map((x,k)=>`<button type="button" class="abs ${x[0]==='run'?'mac':x[0]}" data-act="abOpen" data-id="${id}" data-k="${k}" aria-label="${AB_SEG[k]}: ${esc(x[1])}"></button>`).join('');
  const sb=get('aied',o.d.id),sel=bkSel(o.d.id);
  const mini=[(o.d.imgs||[]).length?`<button type="button" class="abmn" data-act="abOpen" data-id="${id}" data-k="0">Images</button>`:'',
    sb&&(sb.vids||[]).length?`<button type="button" class="abmn" data-act="abOpen" data-id="${id}" data-k="2">Storyboard</button>`:'',
    abShots(o.d.id).length&&cur>=2&&cur<=3?`<button type="button" class="abmn" data-act="abOpen" data-id="${id}" data-k="3">Shoot list</button>`:'',
    cur===3&&o.who==='you'?`<button type="button" class="abmn go" data-act="abShot" data-id="${id}">Shot done ✓</button>`:'',
    sel.shot&&cur>=0&&cur<=5?`<button type="button" class="abmn" data-act="abUnshot" data-id="${id}">Undo shot</button>`:''].join('');
  return `<div class="abrow ${o.late?'late':''}" id="ab-${id}"><div class="abtop">${abThumbs(o.d)}<span class="abnm"><b>${esc(abName(o.d))}</b><span class="abwho w-${o.who}">${AB_WHO[o.who]||''}${cur>=0?' · '+esc(AB_SEG[cur]):''}</span></span></div>
   <div class="abbar">${seg}</div><div class="ablab">${AB_SEG.map(x=>`<span>${x}</span>`).join('')}</div>
   <div class="abst"><span class="w-${o.who}">${esc(o.txt)}</span>${cur>=0&&o.who!=='wait'?`<em class="${o.late?'late':o.who}">${abDayLbl(o.days)}</em>`:''}</div>
   ${o.sub?`<p class="absub">${esc(o.sub)}</p>`:''}${o.late&&o.why?`<p class="abwhy">${esc(o.why)}</p>`:''}${mini?`<div class="abmns">${mini}</div>`:''}</div>`}
/* "Since yesterday": peristiwa aiauto (ev) semalam + hari ni */
function abNews(){const ev=AB().ev||{},td=ymd(nowMY()),yd=addDays(td,-1),E=[].concat(ev[yd]||[],ev[td]||[]),n=k=>E.filter(x=>x[1]===k&&x[2]!==k).length;
  const out=[];if(n('flow'))out.push(`Flow done ${n('flow')}`);if(n('sb'))out.push(`storyboard written ${n('sb')}`);if(n('muse'))out.push(`MuseTalk done ${n('muse')}`);if(n('draft'))out.push(`draft made ${n('draft')}`);if(n('check'))out.push(`final ${n('check')}`);
  return out.length?'Since yesterday: '+out.join(' · '):''}
/* kerja Mac mini malam ni: Flow 10 pm (giliran) + MuseTalk 12–5 am (hook belum siap) + draf 7 am–9 pm */
function abNight(L,on){const fq=abFlowQ().length,hk=L.filter(o=>o.s[4][0]==='run').reduce((a,o)=>{const m=(o.d.tr||{}).muse||{};return a+Math.max(0,(+m.of||((get('aied',o.d.id)||{}).vids||[]).length||0)-(m.n||0))},0),dr=L.filter(o=>o.i===5&&o.who==='mac').length;
  if(!on)return `<div class="abnight off"><div><b>Paused</b>Auto is OFF: nothing runs tonight</div></div>`;
  return `<div class="abnight"><div><b>10 pm</b>Flow · ${fq?`${fq} product${fq>1?'s':''} in queue (±2 a night, free credits)`:'queue empty'}</div><div><b>12 am</b>MuseTalk · ${hk?hk+' hook'+(hk>1?'s':''):'nothing waiting'}</div>${dr?`<div><b>7 am</b>Draft · ${dr} product${dr>1?'s':''} (after your shoot)</div>`:''}</div>`}
function abBoard(){if(S.sync.aiboard===undefined){const t0=ui.abLd0||(ui.abLd0=Date.now()),p=Math.min(95,(Date.now()-t0)/250);clearTimeout(ui.abLdT);ui.abLdT=setTimeout(()=>{if(ui.view==='aied'&&S.sync.aiboard===undefined)render(true)},800);
    return `<div class="abload"><p>${ldr('Loading Video AI',p)}</p><div class="abldb"><i style="width:${p}%"></i></div></div>`}
  const L=abAll(),X=abStuck(L),TI=abTurnItems(L),on=tpStreamOn('ai'),hb=get('aibank','_hb'),dead=!hb||Date.now()-(hb.at||0)>30*60e3,ab=AB(),old=!ab.at||Date.now()-ab.at>3*3600e3;
  const live=L.filter(o=>o.i>=0),rk=o=>({you:0,stuck:1,mac:2,wait:3})[o.who]??4;live.sort((a,b)=>(b.i>=2)-(a.i>=2)||rk(a)-rk(b)||b.i-a.i);
  const top=live.filter(o=>o.i>=2||o.who==='you'||o.late),rest=live.filter(o=>!top.includes(o)),more=ui.abMore;
  const sw=`<button type="button" class="absw ${on?'on':''}" data-act="tpStreamSw" data-id="ai" aria-pressed="${on}"><i></i>Auto: ${on?'ON':'OFF · turn on'}</button>`;
  const warn=(dead?`<p class="abwarn">Mac mini watcher stopped: Flow and MuseTalk cannot run. Tell Claude "turn on the AI watcher".</p>`:'')+(old&&!dead?`<p class="abwarn">Mac mini has not updated this page for a while. Times below may be old.</p>`:'');
  const nw=abNews();
  const turn=`<div id="ab-top" class="abturn${TI.length+X.length?'':' ok'}"><h3>${TI.length?'Your turn · in order':'Nothing is waiting for you'}</h3>
    ${TI.map((x,k)=>`<div class="abti"><span class="abn">${k+1}</span><div><b>${esc(x.t)}</b><small>${esc(x.s)}</small></div>${x.b}</div>`).join('')}
    ${X.length?`<p class="abx">Stuck more than 2 days · ${X.length}</p>${X.map(o=>`<div class="abti stuck"><div><b>${esc(abName(o.d))}</b><small>${esc(o.txt)} · ${abDayLbl(o.days)}. ${esc(o.why||'')}</small></div>${abBtn(o)}</div>`).join('')}`:''}</div>`;
  return `<div class="abhd"><span>${nw?esc(nw):'Old videos become AI videos'}</span>${sw}</div>${warn}${turn}
   <p class="abg">Products · ${live.length}<small>${ab.max||5} storyboards open at a time · Flow runs for every product with approved images</small></p>
   ${top.map(abRow).join('')}${rest.length?(more?rest.map(abRow).join('')+`<button type="button" class="abmore" data-act="abMore">Show less</button>`:`<button type="button" class="abmore" data-act="abMore">+ ${rest.length} more products in the Flow queue</button>`):''}
   <p class="abg">Mac mini tonight</p>${abNight(L,on)}
   ${(ab.done||[]).length?`<p class="abg">Done · ${(ab.done||[]).length}</p>${(ab.done||[]).map(x=>`<div class="abrow done"><b>${esc(x.n)} · ${x.v} video${x.v===1?'':'s'}</b><em class="ok">Final ${x.at?esc(new Date(x.at).toLocaleDateString('en-GB',{day:'numeric',month:'short'})):''}</em></div>`).join('')}`:''}
   <p class="ablg"><span><i class="you"></i>You</span><span><i class="mac"></i>Mac mini / Claude</span><span><i class="ok"></i>Done</span><span><i class="stuck"></i>Stuck / waiting</span></p>`}
A.abMore=()=>{ui.abMore=!ui.abMore;render(true)};
A.abShoot=el=>{ui.gdFrom='aied';ui.gdOpen='ai-shoot';ui.gdHash=el&&el.dataset&&el.dataset.id||'';go('guides');window.scrollTo(0,0)};
A.abBank=()=>{const u=aiUi();u.tab='bank';u.bk='';u.open='';if(ui.view!=='aied')go('aied');else render(true);window.scrollTo(0,0)};
A.abShot=el=>{const id=el.dataset.id,n=abShots(id).length;confirmBox(`Shoot done for ${abName(get('aibank',id)||{id})}? ${n?n+' shots + VO. ':''}Put the clips in Desktop › FOOTAGE first. The draft starts by itself after this.`,()=>{const s=bkSel(id);s.shot=Date.now();s.at=Date.now();save('aibanksel',s);toast('Shoot marked done')},'Yes, shoot done')};
A.abUnshot=el=>{const s=bkSel(el.dataset.id);delete s.shot;s.at=Date.now();save('aibanksel',s);toast('Shoot set back to not done')};
/* buka produk ikut langkah: 0–1 gambar (Image bank), 2 + 4 storyboard, 3 senarai shoot, 5–6 Editor */
A.abOpen=el=>{const id=el.dataset.id,k=+el.dataset.k,u=aiUi(),b=get('aibank',id)||{};
  if(k>=5){const r=(b.tr||{}).draf||{};if(r.st==='tunggu'||r.st==='lulus')return A.edGo(el);toast('No draft yet: it starts after the shoot');return}
  if(k===3&&abShots(id).length){el.dataset.id=id;return A.abShoot(el)}
  const e=get('aied',id);
  if(k>=2&&e&&(e.vids||[]).length){u.tab='';u.bk='';u.open=id;u.v='V1';u.lapuk=false}
  else if(k>=2&&e){toast('This storyboard is empty: the old video has no clear speech');return}
  else if((b.imgs||[]).length){u.tab='bank';u.open='';u.bk=id}else{toast('Nothing to open yet for this step');return}
  if(ui.view!=='aied')go('aied');else render(true);window.scrollTo(0,0)};
/* lepas Approve storyboard terus buka storyboard seterusnya yang menunggu */
function abNextSb(skip){const L=abAll().filter(o=>o.who==='you'&&o.i===2&&o.d.id!==skip&&get('aied',o.d.id));L.sort((a,b)=>(b.act-a.act)||(b.days-a.days));return L[0]}
/* Home / widget / Maskot: satu item setiap giliran Mira + satu setiap tersangkut. todo.js gabung jadi SATU baris "Video AI · n" */
function abTodo(){const L=abAll(),TI=abTurnItems(L),X=abStuck(L),out=[],pre=()=>{const u=aiUi();u.tab='';u.open='';u.bk=''};
  TI.forEach(x=>out.push({k:'ai',title:x.t,sub:x.s,late:false,go:'aied',ids:['ab-top'],pre}));
  X.forEach(o=>out.push({k:'ai',title:'Stuck '+abDayLbl(o.days)+' · '+abName(o.d),sub:o.txt+'. '+(o.why||''),late:true,go:'aied',ids:['ab-'+o.d.id],pre}));
  return out}
const abYouN=()=>{try{const L=abAll();return abTurnItems(L).length+abStuck(L).length}catch(e){return 0}};
