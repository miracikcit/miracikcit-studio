/* ---------- PAPAN VIDEO AI (15 Dis 2026, Mira lulus lakaran https://claude.ai/artifact/56KDq5v7V2RZYWq3Bb3M8J, A–G) ----------
   SATU papan ganti Tracker AI EDITOR + papan Bank (To Publish) + Projects › AI. Mira buat 3 benda: tick gambar, lulus storyboard, semak draf.
   Selebihnya Mac mini mulakan sendiri: `mac-mini/aiauto.py` (launchd 10 min, 0 token) tulis doc sync/aiboard
     {at, on, max, act:[id], since:{id:[langkah, ms]}, ev:{tarikh:[[id, dari, ke, ms]]}, done:[{n, v, at}], draft:{id: cubaan}}.
   act = had 3 produk serentak (D): Flow / storyboard auto / draf auto hanya untuk act; produk lain "waiting for a free slot".
   Warna: merah = Mira, kuning = Mac mini / Claude, hijau = siap, kelabu = terhenti / tunggu tempat. Label English (Mira).
   Amaran: langkah yang tak bergerak >= 2 hari (since) jadi merah + sebab (E). Notis: Home (aiTodo → todo.js), widget + Maskot (sync/todo). */
const AB=()=>S.sync.aiboard||{};
const abAct=id=>(AB().act||[]).includes(id);
const abDays=id=>{const t=((AB().since||{})[id]||[])[1];return t?Math.max(0,Math.floor((Date.now()-t)/864e5)):0};
const AB_SEG=['IMG','FLOW','STORY','MUSE','DRAFT'];
const abDayLbl=n=>n<1?'today':n===1?'1 day':n+' days';
/* G: anggaran. Flow percuma ≈ satu produk semalam, jalan 10 malam; produk act yang perlu Flow ikut giliran ord */
function abFlowEta(d){const L=bkBoardList().filter(o=>abAct(o.id)&&(o.imgs||[]).length&&((o.tr||{}).flow||{}).st!=='siap').sort((a,b)=>(a.ord||0)-(b.ord||0));
  const k=Math.max(0,L.findIndex(o=>o.id===d.id)),now=nowMY(),late=now.getHours()>=22;const x=new Date(now);x.setDate(x.getDate()+k+(late?1:0));
  return k||late?TP_DOW[x.getDay()]+' 10 pm':'tonight 10 pm'}
/* keadaan satu produk: langkah sekarang (bkStage) + siapa ditunggu + ayat + hari + sebab tersangkut */
function abInfo(d){const s=bkStage(d),i=s.findIndex(x=>x[0]!=='ok'),act=abAct(d.id),on=tpStreamOn('ai'),t=d.tr||{},sel=bkSel(d.id);let days=abDays(d.id);
  if(i<0)return {d,s,i,who:'ok',txt:'Final ✓',days,act};
  const c=s[i][0];let who=c==='you'?'you':c==='run'?'mac':c==='stuck'?'stuck':'off',txt=s[i][1],why='',eta='',fix='';
  if(i===0){txt=c==='you'?`Waiting for you: tick ${bkNeed(d)} images`:txt;if(!act&&c!=='you')who='wait'}
  else if(i===1){const f=t.flow||{};
    if(!act){who='wait';txt=f.st?'Flow paused: waiting for a free slot':'Not started'}
    else if(!on){who='stuck';txt='Flow stopped: Auto is OFF';why='Turn Auto on. Flow runs at 10 pm.'}
    else if(f.st==='jalan'){who='mac';txt=`Mac mini: Flow ${f.n||0}/${f.of||bkNeed(d)} clips`;why='Flow started but the clips did not come back. Free credits run out after about one product a night.'}
    else{who='mac';eta=abFlowEta(d);txt='Mac mini: Flow '+eta}}
  else if(i===2){const b=t.sb||{};
    const sbE=get('aied',d.id),emp=c==='you'&&sbE&&!(sbE.vids||[]).length;
    if(emp){who='stuck';txt='Storyboard is empty: the old video has no clear speech';why='Choose: record a new VO for it, or drop this product.'}
    else if(c==='you')txt='Waiting for you: approve the storyboard';
    else if(b.st==='gagal'){who='stuck';txt='Storyboard failed';why='Tap Make storyboard to try again.';fix='sb'}
    else if(b.st==='buat'||sel.sbreq){who='mac';txt='Claude is writing the storyboard'}
    else if(!act){who='wait';txt='Storyboard waits for a free slot'}
    else if(!on){who='stuck';txt='Storyboard waits: Auto is OFF';why='Turn Auto on. Claude writes it by itself.'}
    else{who='mac';txt='Storyboard starts by itself in a few minutes'}}
  else if(i===3){const m=t.muse||{};
    if(m.err||m.st==='gagal'){who='stuck';txt='MuseTalk failed';why='It failed 3 times. Tell Claude "check MuseTalk".'}
    else if(!on){who='stuck';txt='MuseTalk stopped: Auto is OFF';why='Turn Auto on. MuseTalk runs 12–5 am.'}
    else{who='mac';eta='tonight 12–5 am';txt=`Mac mini: MuseTalk ${m.n||0}/${m.of||'?'} · ${eta}`;if(!act)txt+=' (after the 3 open products)'}}
  else{const r=t.draf||{},busy=sel.drafreq&&Date.now()-sel.drafreq<6*3600e3,oth=!busy&&bkBoardList().find(o=>o.id!==d.id&&abAct(o.id)&&(bkSel(o.id).drafreq||0)>Date.now()-6*3600e3&&!((o.tr||{}).draf||{}).st);
    if(c==='you')txt='Waiting for you: check the draft in Editor';
    else if(busy){who='mac';txt='Claude is making the draft'}
    else if(act&&on&&oth){who='mac';txt='Draft starts after '+(oth.name||oth.id)+' (one at a time)'}
    else if(!act){who='wait';txt='Draft waits for a free slot'}
    else if(!on){who='stuck';txt='Draft waits: Auto is OFF';why='Turn Auto on. The draft starts by itself.'}
    else if(sel.drafreq&&(((AB().draft||{})[d.id])||0)>=2){who='stuck';txt='The draft session did not finish';why='Tried twice. Tap Start draft or tell Claude.';fix='draft'}
    else{who='mac';txt='Draft starts by itself (7 am–9 pm)'}
    void r}
  /* hari untuk langkah Mac mini dikira dari bila ia BOLEH jalan: suis Auto dihidupkan / draf diminta (15 Dis: dulu tarikh lama = semua merah) */
  if(who!=='you'){const od=tpOnDoc(),from=Math.max(((AB().since||{})[d.id]||[])[1]||0,od.ai!==false?(od.updated||0):0,i===4?(sel.drafreq||0):0,i===2?(sel.sbreq||0):0);if(from)days=Math.max(0,Math.floor((Date.now()-from)/864e5))}
  const empSb=i===2&&(()=>{const e=get('aied',d.id);return e&&!(e.vids||[]).length&&s[2][0]==='you'})();
  const late=empSb||days>=2&&(who==='you'||who==='mac'||who==='stuck')&&(act||who==='you');
  if(late&&!why)why=who==='you'?'It is your turn.':i===3?'MuseTalk did not finish in 2 nights.':i===4?'The draft session did not finish.':'This step has not moved.';
  if(late&&who==='mac')who='stuck';
  return {d,s,i,who,txt,days,act,late,why,eta,fix}}
function abAll(){return bkBoardList().map(abInfo)}
/* Giliran Mira: storyboard tunggu lulus (semua), gambar / draf (produk dibuka sahaja). Tersangkut = senarai merah sendiri */
function abTurn(A0){const L=A0||abAll();return L.filter(o=>o.who==='you'&&(o.act||o.i===2))}
function abStuck(A0){return (A0||abAll()).filter(o=>o.late&&o.who!=='you')}
const abOpenB=(o,lab,cls)=>`<button type="button" class="abbt ${cls||''}" data-act="abOpen" data-id="${esc(o.d.id)}" data-k="${o.i}">${esc(lab)}</button>`;
function abBtn(o){if(o.who==='you'){if(o.i===4)return `<button type="button" class="abbt go" data-act="edGo">Check in Editor</button>`;return abOpenB(o,o.i===2?'See storyboard':'Pick images','go')}
  if(o.fix==='sb')return `<button type="button" class="abbt go" data-act="bkSb" data-id="${esc(o.d.id)}">Make storyboard</button>`;
  if(o.fix==='draft')return jbOf('aidraft:'+o.d.id)?jbBtn('aidraft:'+o.d.id,'Opening session'):`<button type="button" class="abbt go" data-act="bk4Draft" data-id="${esc(o.d.id)}">Start draft</button>`;
  if(/Auto is OFF/.test(o.txt))return `<button type="button" class="abbt go" data-act="tpStreamSw" data-id="ai">Turn Auto on</button>`;
  return abOpenB(o,'Open','')}
/* satu baris produk: nama, bar 5 langkah (boleh tekan), ayat status + hari */
function abRow(o){const cur=o.i,seg=o.s.map((x,k)=>{const c=k<cur||cur<0?'ok':k===cur?o.who:'';return `<button type="button" class="abs ${c}" data-act="abOpen" data-id="${esc(o.d.id)}" data-k="${k}" aria-label="${AB_SEG[k]}"></button>`}).join('');
  return `<div class="abrow ${o.late?'late':''}" id="ab-${esc(o.d.id)}"><div class="abtop"><b>${esc(o.d.name||o.d.id)}</b>${o.act&&cur>=0?'<span class="abon">Open</span>':''}</div>
   <div class="abbar">${seg}</div><div class="ablab">${AB_SEG.map(x=>`<span>${x}</span>`).join('')}</div>
   <div class="abst"><span class="w-${o.who}">${esc(o.txt)}</span>${cur>=0&&o.who!=='wait'&&o.who!=='off'?`<em class="${o.late?'late':o.who}">${abDayLbl(o.days)}</em>`:''}</div>
   ${o.late&&o.why&&o.who!=='you'?`<p class="abwhy">${esc(o.why)}</p>`:''}</div>`}
/* "Last night": peristiwa aiauto (ev) semalam + hari ni */
function abNews(){const ev=AB().ev||{},td=ymd(nowMY()),yd=addDays(td,-1),E=[].concat(ev[yd]||[],ev[td]||[]),n=k=>E.filter(x=>x[1]===k&&x[2]!==k).length;
  const out=[];if(n('flow'))out.push(`Flow done ${n('flow')}`);if(n('sb'))out.push(`storyboard written ${n('sb')}`);if(n('muse'))out.push(`MuseTalk done ${n('muse')}`);if(n('draft'))out.push(`draft made ${n('draft')}`);if(n('check'))out.push(`final ${n('check')}`);
  return out.length?'Since yesterday: '+out.join(' · '):''}
function abBoard(){if(S.sync.aiboard===undefined){const t0=ui.abLd0||(ui.abLd0=Date.now()),p=Math.min(95,(Date.now()-t0)/250);clearTimeout(ui.abLdT);ui.abLdT=setTimeout(()=>{if(ui.view==='aied'&&S.sync.aiboard===undefined)render(true)},800);
    return `<div class="abload"><p>${ldr('Loading the Video AI board',p)}</p><div class="abldb"><i style="width:${p}%"></i></div></div>`}
  const L=abAll(),T=abTurn(L),X=abStuck(L),on=tpStreamOn('ai'),hb=get('aibank','_hb'),dead=!hb||Date.now()-(hb.at||0)>30*60e3,ab=AB(),old=!ab.at||Date.now()-ab.at>3*3600e3;
  const prog=L.filter(o=>o.i>=0&&(o.i>1||o.d.tr&&o.d.tr.flow||!(o.d.imgs||[]).length||o.act)),notS=L.filter(o=>o.i>=0&&!prog.includes(o));
  const rk=o=>(o.act?0:10)+({you:0,stuck:1,mac:2,wait:3,off:4})[o.who];prog.sort((a,b)=>rk(a)-rk(b)||b.i-a.i);
  const nAct=prog.filter(o=>o.act).length,more=ui.abMore;
  const grpT=(i,l)=>{const g=T.filter(o=>o.i===i);if(!g.length)return '';return `<div class="abti"><div><b>${l} · ${g.length}</b><small>${g.map(o=>esc(o.d.name||o.d.id)).join(', ')} · waiting ${abDayLbl(Math.max(...g.map(o=>o.days)))}</small></div>${abBtn(g.slice().sort((a,b)=>b.days-a.days)[0])}</div>`};
  const sw=`<button type="button" class="absw ${on?'on':''}" data-act="tpStreamSw" data-id="ai" aria-pressed="${on}"><i></i>Auto: ${on?'ON':'OFF · turn on'}</button>`;
  const warn=(dead?`<p class="abwarn">Mac mini watcher stopped: Flow and MuseTalk cannot run. Tell Claude "turn on the AI watcher".</p>`:'')+(old&&!dead?`<p class="abwarn">Mac mini has not updated this board for a while. Times below may be old.</p>`:'');
  const turn=`<div class="abturn${T.length+X.length?'':' ok'}"><h3>${T.length?'Your turn · '+T.length:'Nothing is waiting for you'}</h3>${grpT(4,'Check draft')}${grpT(2,'Approve storyboard')}${grpT(0,'Pick images')}
    ${X.length?`<p class="abx">Stuck more than 2 days · ${X.length}</p>${X.map(o=>`<div class="abti stuck"><div><b>${esc(o.d.name||o.d.id)}</b><small>${esc(o.txt)} · ${abDayLbl(o.days)}. ${esc(o.why||'')}</small></div>${abBtn(o)}</div>`).join('')}`:''}</div>`;
  const nw=abNews();
  const vis=more?prog:prog.filter(o=>o.act||o.who==='you'||o.late);
  return `<div class="abhd"><span>${nw?esc(nw):'Video AI work, one product at a time'}</span>${sw}</div>${warn}${turn}
   <p class="abg">In progress · ${prog.length}<small>${nAct} of ${ab.max||3} open at a time${notS.length?' · next opens when one is final':''}</small></p>
   ${vis.map(abRow).join('')}${prog.length>vis.length?`<button type="button" class="abmore" data-act="abMore">+ ${prog.length-vis.length} more waiting for a free slot</button>`:more&&prog.length>3?`<button type="button" class="abmore" data-act="abMore">Show less</button>`:''}
   <p class="abg">Not started · ${notS.length}</p>${notS.length?`<div class="abrow nos"><span>${notS.slice(0,6).map(o=>esc(o.d.name||o.d.id)).join(', ')}${notS.length>6?` +${notS.length-6} more`:''}</span><small>They open one by one when a product above is final. Flow free credits ≈ 1 product a night.</small></div>`:''}
   <p class="abg">Done · ${(ab.done||[]).length}</p>${(ab.done||[]).map(x=>`<div class="abrow done"><b>${esc(x.n)} · ${x.v} video${x.v===1?'':'s'}</b><em class="ok">Final ${x.at?esc(new Date(x.at).toLocaleDateString('en-GB',{day:'numeric',month:'short'})):''}</em></div>`).join('')}
   <p class="ablg"><span><i class="you"></i>You</span><span><i class="mac"></i>Mac mini / Claude</span><span><i class="ok"></i>Done</span><span><i class="stuck"></i>Stuck / waiting</span></p>`}
A.abMore=()=>{ui.abMore=!ui.abMore;render(true)};
/* buka produk: langkah 0–1 = gambar (Image bank), 2–4 = storyboard (aiDetail). Dari tab lain = pergi ke tab Video AI */
A.abOpen=el=>{const id=el.dataset.id,k=+el.dataset.k,u=aiUi();
  if(k===4&&((bkBoardList().find(o=>o.id===id)||{}).tr||{}).draf&&bkBoardList().find(o=>o.id===id).tr.draf.st==='tunggu')return A.edGo(el);
  const e=get('aied',id);if(k===2&&e&&!(e.vids||[]).length){toast('This storyboard is empty: the old video has no clear speech');return}
  if(k>=2&&e&&(e.vids||[]).length){u.tab='';u.bk='';u.open=id;u.v='V1';u.lapuk=false}else if(get('aibank',id)&&(get('aibank',id).imgs||[]).length){u.tab='bank';u.open='';u.bk=id}else{toast('Nothing to open yet for this step');return}
  if(ui.view!=='aied')go('aied');else render(true);window.scrollTo(0,0)};
/* F: lepas Approve storyboard terus buka storyboard seterusnya yang menunggu (produk dibuka dulu) */
function abNextSb(skip){const L=abAll().filter(o=>o.who==='you'&&o.i===2&&o.d.id!==skip&&get('aied',o.d.id));L.sort((a,b)=>(b.act-a.act)||(b.days-a.days));return L[0]}
/* Home / widget / Maskot (E): satu item setiap giliran Mira + satu setiap tersangkut. todo.js gabung jadi satu baris merah */
function abTodo(){const L=abAll(),T=abTurn(L),X=abStuck(L),nw=abNews(),out=[];
  const lbl=o=>o.i===2?'Approve storyboard':o.i===4?'Check draft':'Pick images';
  T.forEach((o,k)=>out.push({k:'ai',title:lbl(o)+' · '+(o.d.name||o.d.id),sub:(k===0&&nw?nw+' · ':'')+'waiting '+abDayLbl(o.days),late:o.late,go:'aied',ids:['ab-'+o.d.id],pre:()=>{const u=aiUi();u.tab='';u.open='';u.bk=''}}));
  X.forEach(o=>out.push({k:'ai',title:'Stuck '+abDayLbl(o.days)+' · '+(o.d.name||o.d.id),sub:o.txt+'. '+(o.why||''),late:true,go:'aied',ids:['ab-'+o.d.id],pre:()=>{const u=aiUi();u.tab='';u.open='';u.bk=''}}));
  return out}
const abYouN=()=>{try{const L=abAll();return abTurn(L).length+abStuck(L).length}catch(e){return 0}};
