/* ---------- Kalendar shoot mingguan (29 Nov 2026, Mira lulus lakaran v3 https://claude.ai/artifact/TygWQ5FZjFXHYAXg5L8rdE) ----------
   Mira cuma letak hari shoot setiap kad (items.shootDate, biasanya Sabtu / Ahad). Tarikh lain dikira sendiri:
   Hard Sell: storyboard siap S+2, lulus S+3, semak draf S+4, final + mula post S+5. Sample: shoot paling lewat = post - 5 hari.
   Soft VO (items.mode = 'vo'): rakam VO S-2, shoot B-roll S, semak draf S+2 (tiada storyboard), final S+3. Sample: post - 4 hari.
   Hari tak boleh shoot: settings/main.shootOff [YYYY-MM-DD]. Google Calendar dikemas kini oleh schedCal (jadual.js). Semua 0 token. */
const KAL_STEPS={hs:[[0,'shoot','Shoot'],[2,'sb','Storyboard siap'],[3,'lulus','Lulus storyboard'],[4,'draf','Semak draf'],[5,'post','Final, mula post']],
  vo:[[-2,'vo','Rakam VO'],[0,'shoot','Shoot B-roll'],[2,'draf','Semak draf'],[3,'post','Final, mula post']]};
const KAL_LEAD={hs:5,vo:4},KAL_MIN={hs:35,vo:15,cre:20};
const KAL_HARI=['Ahad','Isnin','Selasa','Rabu','Khamis','Jumaat','Sabtu'];
const kalMode=it=>it.mode==='vo'?'vo':'hs';
const kalVo=it=>(S.vo||[]).find(x=>x.sub===it.title||x.id===voId(it.title||''));
const kalVoTxt=it=>{const v=kalVo(it),n=v&&(v.shots||[]).length;if(!n)return 'B-roll ikut VO';const h=v.shots.filter(s=>(s.have||[]).length).length;return n+' shot ikut VO ('+h+' dah ada)'};
const kalItems=()=>S.items.filter(it=>['toshoot','shot','toedit'].includes(it.stage)&&(isJob(it)||it.shootDate));
const kalOff=()=>new Set((S.settings&&S.settings.shootOff)||[]);
const kalLatest=it=>it.sample&&it.sample.postBy&&!sampleDone(it)?addDays(it.sample.postBy,-KAL_LEAD[kalMode(it)]):'';
function kalPlan(it,s){s=s||it.shootDate;if(!s)return [];const m=isJob(it)?kalMode(it):'cre';
  if(m==='cre')return [{d:s,k:'shoot',t:'Shoot',it}];
  const voDone=m==='vo'&&(()=>{const v=(S.vo||[]).find(x=>x.sub===it.title||x.id===voId(it.title||''));return v&&v.status==='siap'})();
  return KAL_STEPS[m].filter(([,k])=>!(k==='vo'&&voDone)).map(([n,k,t])=>({d:addDays(s,n),k,t,it}))}
const kalWeek0=()=>{const t=new Date();t.setHours(0,0,0,0);const dw=(t.getDay()+6)%7;t.setDate(t.getDate()-dw+7*(ui.kalW||0));return ymd(t)};
const kalLbl=d=>{const t=new Date(d+'T00:00:00');return KAL_HARI[t.getDay()]+' '+t.getDate()};
const kalTag=it=>isJob(it)?(it.mode==='vo'?'<span class="kaltag vo">VO</span>':it.mode==='hs'?'<span class="kaltag hs">HS</span>':'<span class="kaltag">HS / VO?</span>'):'<span class="kaltag">Creative</span>';
function kalRow(e){const it=e.it,shoot=e.k==='shoot',late=shoot&&kalLatest(it)&&e.d>kalLatest(it);
  return `<button type="button" class="kalev ${shoot?'shoot':''} ${late?'late':''}" data-act="kalPick" data-id="${esc(it.id)}"><span><b>${shoot?(isJob(it)&&kalMode(it)==='vo'?'SHOOT B-roll':'SHOOT')+' · ':''}${esc(shoot?(it.title||''):e.t+': '+(it.title||''))}</b>
    <small>${shoot?(isJob(it)?(kalMode(it)==='vo'?kalVoTxt(it)+' · ± '+KAL_MIN.vo+' min':'Cerita dulu, baru Hard Sell · ± '+KAL_MIN.hs+' min'):'± '+KAL_MIN.cre+' min'):'auto ikut hari shoot'}${late?' · lewat untuk sample':''}</small></span>
    <span class="kalr">${it.sample&&!sampleDone(it)&&shoot?`<span class="kaltag smp">Post ${dmy(it.sample.postBy)}</span>`:''}${shoot?kalTag(it):''}</span></button>`}
V.kalendar=()=>{const w0=kalWeek0(),days=[...Array(7)].map((_,i)=>addDays(w0,i)),today=ymd(new Date()),off=kalOff();
  const ev=kalItems().flatMap(it=>kalPlan(it));
  const none=kalItems().filter(it=>it.stage==='toshoot'&&!it.shootDate&&isJob(it)).sort((a,b)=>(kalLatest(a)||'9').localeCompare(kalLatest(b)||'9'));
  const nav=`<div class="btns" style="gap:6px"><button class="btn icon sm" data-act="kalWk" data-x="-1" aria-label="Minggu lepas">‹</button><button class="btn sm" data-act="kalWk" data-x="0">${dmy(days[0])} – ${dmy(days[6])}</button><button class="btn icon sm" data-act="kalWk" data-x="1" aria-label="Minggu depan">›</button></div>`;
  const tray=none.length?`<p class="eyebrow kalh">Belum ada hari shoot · ${none.length}</p>${none.map(it=>{const lt=kalLatest(it);return `<button type="button" class="kalev none" data-act="kalPick" data-id="${esc(it.id)}"><span><b>${esc(it.title||'')}</b><small>${it.sample?'sample · post '+dmy(it.sample.postBy):'paid / produk'}${lt?' · shoot paling lewat '+kalLbl(lt):''}</small></span><span class="kalr">${kalTag(it)}</span></button>`}).join('')}`:'';
  const body=days.map(d=>{const wk=[0,6].includes(new Date(d+'T00:00:00').getDay()),list=ev.filter(e=>e.d===d).sort((a,b)=>(b.k==='shoot')-(a.k==='shoot'));
    const sm=list.filter(e=>e.k==='shoot').reduce((n,e)=>n+(isJob(e.it)?KAL_MIN[kalMode(e.it)]:KAL_MIN.cre),0);
    return `<div class="kalday${d===today?' today':''}${wk?' wk':''}"><div class="kaldh"><b>${kalLbl(d)}</b>${wk?`<button type="button" class="kaloff ${off.has(d)?'x':''}" data-act="kalOffT" data-x="${d}">${off.has(d)?'Tak shoot ✕':'Boleh shoot ✓'}</button>`:''}${sm?`<span class="meta">± ${sm} min</span>`:''}</div>${list.map(kalRow).join('')||(wk&&!off.has(d)?'<p class="meta kalempty">Kosong. Tekan kad di atas untuk pilih hari ni.</p>':'')}</div>`}).join('');
  return head('Kalendar shoot',nav)+`<p class="meta" style="margin:-4px 0 12px">Letak hari shoot sahaja; tarikh lain ubah sendiri. ${tok(0)}</p>${tray}<div class="kalweek">${body}</div>`};
A.kalWk=el=>{const x=+el.dataset.x;ui.kalW=x?(ui.kalW||0)+x:0;render(true)};
A.kalOffT=el=>{const d=el.dataset.x,s=kalOff();s.has(d)?s.delete(d):s.add(d);const today=ymd(new Date());saveSettings({shootOff:[...s].filter(x=>x>=addDays(today,-7)).sort()});render(true)};
/* Pilih hari shoot: hujung minggu yang boleh (3 minggu ke depan) + tarikh lain; jadual auto dan amaran sample dikira semula */
function kalOpts(){const off=kalOff(),out=[],t=new Date();t.setHours(0,0,0,0);for(let i=0;i<28&&out.length<6;i++){const d=new Date(t);d.setDate(t.getDate()+i);if([0,6].includes(d.getDay())&&!off.has(ymd(d)))out.push(ymd(d))}return out}
function kalSheet(id){const it=get('items',id);if(!it)return;const sel=ui.kalSel||it.shootDate||'',lt=kalLatest(it),late=sel&&lt&&sel>lt;
  const opts=kalOpts();if(it.shootDate&&!opts.includes(it.shootDate))opts.unshift(it.shootDate);
  const plan=sel?kalPlan(it,sel).filter(e=>e.k!=='shoot'):[];
  modal(`<div class="rowh"><h2>Hari shoot</h2><button class="btn icon sm" data-act="closeModal" aria-label="Tutup">${IC.x}</button></div><p class="meta">${esc(it.title||'')} ${kalTag(it)}</p>
    ${isJob(it)?`<p class="meta" style="margin-top:6px">Jual macam mana?</p><div class="kalmode">${modeBtns(it,1)}</div>`:''}
    <div class="kalopts">${opts.map(d=>`<button type="button" class="btn sm${d===sel?' solid tab':''}" data-act="kalSel" data-id="${esc(id)}" data-x="${d}">${kalLbl(d)}</button>`).join('')}</div>
    <label class="f" style="margin-top:8px"><span>Hari lain</span><input type="date" class="inp" id="kalD" value="${esc(sel)}" data-id="${esc(id)}"></label>
    ${late?`<div class="kalwarn"><b>Lewat untuk sample</b><span>Post ${dmy(it.sample.postBy)} perlukan shoot paling lewat ${kalLbl(lt)} (${KAL_LEAD[kalMode(it)]} hari untuk edit + post). Pilih hari lebih awal atau minta seller tangguh.</span></div>`:''}
    ${plan.length?`<div class="kalprev"><b>Jadual auto bila shoot ${kalLbl(sel)}</b>${plan.map(e=>`<span>${kalLbl(e.d)} · ${esc(e.t)}</span>`).join('')}</div>`:''}
    <div class="btns" style="justify-content:space-between;margin-top:14px">${it.shootDate?`<button class="btn sm" data-act="kalClear" data-id="${esc(id)}">Buang hari shoot</button>`:'<span></span>'}<button class="btn solid tab" data-act="kalSave" data-id="${esc(id)}"${sel?'':' disabled'}>Simpan hari shoot ${tok(0)}</button></div>`,TAB.kalendar.c)}
A.kalPick=el=>{ui.kalSel='';ui.kalItem=el.dataset.id;kalSheet(el.dataset.id)};
A.kalSel=el=>{ui.kalSel=el.dataset.x;kalSheet(el.dataset.id)};
document.addEventListener('change',e=>{const el=e.target;if(el&&el.id==='kalD'&&el.value){ui.kalSel=el.value;kalSheet(el.dataset.id)}});
A.kalSave=el=>{const it=get('items',el.dataset.id),d=ui.kalSel||($('#kalD')||{}).value;if(!it||!d)return;save('items',Object.assign({},it,{shootDate:d}));ui.kalSel='';closeModal();toast('Hari shoot '+kalLbl(d)+' disimpan, jadual dikira semula');try{schCalAt=0}catch(e){}};
A.kalClear=el=>{const it=get('items',el.dataset.id);if(!it)return;save('items',Object.assign({},it,{shootDate:''}));ui.kalSel='';closeModal();toast('Hari shoot dibuang')};

/* ---------- Butang HARD SELL / SOFT VO (kad Shoot + helaian hari shoot) ----------
   items.mode = 'hs' | 'vo'. Pilih = Claude tulis skrip ikut mod (HS: 4 Hard Sell + 2 Cerita; VO: point VO ke senarai VO).
   Loader dengan peratus anggaran (ikut masa biasa ~2 min) + amaran gagal dengan Cuba lagi. */
const SK_EST={hs:90,vo:60};   /* saat biasa Mac mini tulis skrip (29 Nov: 70-90 s) */
function modeBtns(it,inSheet){if(!isJob(it))return '';const m=it.mode||'',has=!!(it.productId&&get('products',it.productId)),j=jbOf('sk:'+it.id)||jbOf('nota:'+it.id),je=jbErr('sk:'+it.id),err=(je&&je.m)||(ui.skErr&&ui.skErr[it.id]);
  /* 29 Nov: % sebenar dari giliran Mac mini (jobGo): Menunggu giliran, kemudian % sejak Mac mini mula. Nota masih dibuat = tunjuk % nota (skrip dibuat terus lepas nota). */
  if(j){const pct=jbPct(j),nota=j.type==='nota';return `<div class="kalload"><b><i class="spin"></i>${nota?'Tulis nota + skrip':j.est<=SK_EST.vo?'Tulis point VO':'Tulis skrip 6 video'} · ${pct}%</b><div class="kalbar"><span style="width:${pct}%"></span></div><small>${esc(jbTxt(j))}</small></div>`}
  const b=(k,lab,sub,t,md)=>`<button type="button" class="kalmb${m===k?' on':''}" data-act="modeSet" data-id="${esc(it.id)}" data-x="${k}"${inSheet?' data-s="1"':''}><b>${lab}</b><small>${sub}</small>${tok(has?t:0,has?(k==='hs'?'Jawab 2 soalan dulu, Claude tulis skrip dari cerita kau':'Claude tulis skrip ikut mod'):'Pilih mod sahaja; skrip dibuat bila nota siap',md||'Opus L')}</button>`;
  return (err?`<div class="kalwarn"><b>Skrip gagal</b><span>${esc(err)}</span><button class="btn sm" data-act="modeSet" data-id="${esc(it.id)}" data-x="${esc(m||'hs')}" data-r="1">Cuba lagi</button></div>`:'')
    +`<div class="kalmbs">${b('hs','HARD SELL','4 HS + 2 Cerita · 01',TOK.skrip,'Opus M')}${b('vo','SOFT VO','Point VO · 02',15000)}</div>`}
A.modeSet=async el=>{const it=get('items',el.dataset.id),k=el.dataset.x;if(!it||!['hs','vo'].includes(k))return;const sk=skOf(it);
  if(sk&&(sk.mode||'hs')===k&&!el.dataset.r){if(el.dataset.s)kalSheet(it.id);toast(k==='vo'?'Dah mod Soft VO':'Dah mod Hard Sell');return}
  save('items',Object.assign({},it,{mode:k}));ui.skErr=ui.skErr||{};delete ui.skErr[it.id];
  if(!it.productId||!get('products',it.productId)||!window.studioJob){toast(k==='vo'?'Mod Soft VO. Skrip dibuat bila nota siap':'Mod Hard Sell. Bila nota siap, tekan Write script dan jawab 2 soalan');el.dataset.s?kalSheet(it.id):render(true);return}
  if(jbOf('sk:'+it.id))return;
  /* 11 Dis (skrip v3): Hard Sell bermula dari kisah Mira; belum jawab 2 soalan (dan tiada Voice Memo) = buka borang Your story first */
  const pr=get('products',it.productId);if(k==='hs'&&!(pr.kisah&&(pr.kisah.guna||pr.kisah.best))&&!(pr.rasa&&pr.rasa.text)){A.skMake({dataset:{id:it.id}});return}
  const tick=setInterval(()=>{if(!jbOf('sk:'+it.id))return clearInterval(tick);if(el.dataset.s&&ui.kalItem===it.id&&$('#modal .kalmode'))$('#modal .kalmode').innerHTML=modeBtns(get('items',it.id),1)},3000);
  try{await jobGo('sk:'+it.id,'skrip',{product:it.productId,item:it.id,mode:k},{est:k==='vo'?SK_EST.vo:SK_EST.hs,lab:k==='vo'?'Claude tulis point VO':'Claude tulis 4 Hard Sell + 2 Cerita'})}
  catch(e){ui.skErr[it.id]='Tak dapat hantar ke Mac mini: '+String((e&&(e.message||e.code))||'semak internet').slice(0,100);clearInterval(tick)}
  el.dataset.s?kalSheet(it.id):render(true)};
