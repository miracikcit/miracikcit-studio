/* ---------- HOME ---------- */
const GC='Google Calendar',MARK='#miracikcitstudio';
let calEvents=[],calState='off',calErr=null;
async function loadCal(){if(!MCP){calState='off';return}if(!calEvents.length)calState='loading';
  const d=new Date();const s=ymd(new Date(d.getFullYear(),d.getMonth()-1,1))+'T00:00:00',e=ymd(new Date(d.getFullYear(),d.getMonth()+4,1))+'T00:00:00';
  try{const r=await MCP.callTool(GC,'list_events',{fullText:'miracikcitstudio',startTime:s,endTime:e,pageSize:250,orderBy:'startTime'},{cache:false});
    calEvents=(((r.payload||{}).events)||[]).filter(ev=>ev.status!=='cancelled').map(ev=>{const st=ev.start||{};const dt=st.dateTime||'';const desc=String(ev.description||'').replace(/<br\s*\/?>/gi,'\n').replace(/<[^>]+>/g,'');const m=desc.match(/Akaun:\s*([^\n]+)/i);
      return {id:ev.id,title:ev.summary||'',date:String(dt||st.date||'').slice(0,10),time:dt?dt.slice(11,16):'',account:m?m[1].trim():'',note:desc.split('\n').filter(l=>!/^Akaun:/i.test(l)&&!l.includes(MARK)).join('\n').trim()}});
    calState='ok';calErr=null;setTimeout(autoCal,3000);setTimeout(()=>schedCal(),6000)}catch(err){calErr=err&&err.code;calState='err'}
  render()}
/* Deadline masuk Google Calendar sendiri: akhir post sample + tarikh draf / posting / submission paid job.
   Setiap event ada baris "Ref: <kunci>" supaya tak dibuat dua kali. Tarikh berubah: event dikemas kini. */
let calAutoBusy=false;
async function autoCal(){if(calAutoBusy||mode!=='live'||calState!=='ok'||!MCP)return;calAutoBusy=true;const td=ymd(nowMY());
  const want=[];activeSamples().forEach(it=>want.push({ref:'smp-'+it.id,date:it.sample.postBy,title:'Akhir post: '+it.title,acc:it.account||''}));
  S.jobs.filter(j=>!/bayaran/i.test(j.status||'')&&!(j.paid===false&&jobDone(j))).forEach(j=>[['draftDate','Draf'],['postDate','Posting'],['submitDate','Submission']].forEach(([k,l])=>{if(j[k])want.push({ref:'job-'+j.id+'-'+k,date:j[k],title:l+': '+(j.brand||j.no||'Job'),acc:''})}));
  let n=0;
  try{for(const w of want.filter(x=>x.date>=td)){if(n>=8)break;const ex=calEvents.find(e=>e.note.includes('Ref: '+w.ref));if(ex&&ex.date===w.date)continue;
      const nx=new Date(w.date+'T00:00:00');nx.setDate(nx.getDate()+1);
      const p={summary:w.title,description:[w.acc?'Akaun: '+w.acc:'','Ref: '+w.ref,MARK].filter(Boolean).join('\n'),allDay:true,startTime:w.date+'T00:00:00',endTime:ymd(nx)+'T00:00:00'};
      if(ex)await MCP.callTool(GC,'update_event',Object.assign({eventId:ex.id},p));else await MCP.callTool(GC,'create_event',p);n++}}
  catch(e){}finally{calAutoBusy=false}
  if(n){toast(n+' deadline'+(n>1?'s':'')+' added to Google Calendar');loadCal()}}
/* Kad kalendar posting: homecal.js */
function evForm(ev){modal(`<h2>${ev.id?'Edit post':'New post'}</h2><label class="f"><span>Title</span><input class="inp" id="evT" value="${esc(ev.title||'')}" placeholder="e.g. Tjean VID 1"></label>
  <div class="row2"><label class="f"><span>Date</span><input type="date" class="inp" id="evD" value="${esc(ev.date||'')}"></label><label class="f"><span>Time</span><input type="time" class="inp" id="evM" value="${esc(ev.time||'')}"></label></div>
  <label class="f"><span>Account</span>${accSel('id="evA"',ev.account||'','Pick an account')}</label><label class="f"><span>Note</span><textarea class="inp" id="evN" rows="2">${esc(ev.note||'')}</textarea></label>
  <div class="btns" style="justify-content:space-between">${ev.id?`<button class="btn sm bad" data-act="evDel" data-id="${esc(ev.id)}">${IC.trash}Delete</button>`:'<span></span>'}<div class="btns"><button class="btn" data-act="closeModal">Cancel</button><button class="btn solid tab" data-act="evSave" data-id="${esc(ev.id||'')}">Save</button></div></div>`,'#B0937B')}
A.evAdd=el=>evForm({date:el.dataset.id});
A.evEdit=el=>{const e=calEvents.find(x=>x.id===el.dataset.id);if(e)evForm(e)};
A.evSave=async el=>{const t=$('#evT').value.trim(),d=$('#evD').value,tm=$('#evM').value,a=$('#evA').value,n=$('#evN').value.trim();if(!t||!d){toast('Fill in the title and date');return}
  if(!MCP){toast('Google Calendar is not connected');return}
  const p={summary:t,description:[a?'Akaun: '+a:'',n,MARK].filter(Boolean).join('\n')};
  if(tm){const e=new Date(new Date(d+'T'+tm+':00').getTime()+30*6e4);p.startTime=d+'T'+tm+':00';p.endTime=ymd(e)+'T'+pad(e.getHours())+':'+pad(e.getMinutes())+':00'}
  else{const nx=new Date(d+'T00:00:00');nx.setDate(nx.getDate()+1);p.allDay=true;p.startTime=d+'T00:00:00';p.endTime=ymd(nx)+'T00:00:00'}
  const id=el.dataset.id;closeModal();toast('Saving to Google Calendar');
  try{if(id)await MCP.callTool(GC,'update_event',Object.assign({eventId:id},p));else await MCP.callTool(GC,'create_event',p);toast('Saved in Google Calendar');loadCal()}catch(e){toast('Could not save to Google Calendar')}};
A.evDel=el=>{const id=el.dataset.id;confirmBox('Delete this post from Google Calendar?',async()=>{try{await MCP.callTool(GC,'delete_event',{eventId:id});toast('Deleted');loadCal()}catch(e){toast('Could not delete')}},'Yes, delete')};

/* Ongoing projects (WORK SORTER): status dari Mac (koleksi workprojects). Gambar kekal dalam Mac; butang buka page sorter untuk edit. */
/* 26 Nov (Mira): kotak kecil "Sedang berjalan" supaya tak lupa apa yang tengah loading dalam Studio.
   Setiap baris: bulat kecil dengan % (tiada % = bulat berpusing). Tekan baris = buka tab tu. Kosong = kotak tak keluar. */
function busyList(){const L=[],now=Date.now();const add=(name,pct,go,sub)=>L.push({name,go,sub:sub||'',pct:pct==null||!isFinite(pct)?null:Math.max(0,Math.min(100,Math.round(pct)))});
  Object.entries(ui.fuUp||{}).forEach(([k,u])=>{const it=get('items',k);add('Upload footage · '+((it&&it.title)||u.name),u.pct,'to-shoot',u.n>1?u.i+'/'+u.n:'')});
  S.gaya.forEach(g=>{const u=(ui.gyUp||{})[g.id];
    if(g.status==='scan'&&(g.step!=='upload'||u))add('Copy Style · '+(g.name||g.srcName||'video'),u?u.pct:g.pct,'inspiration',u?'Upload':g.step==='analyse'?'Reading':'Download');
    (g.looks||[]).forEach(l=>{if(l.st==='bina')add('Look · '+(l.name||''),l.pct,'inspiration','Making sample')});
    if(g.fix&&g.fix.st==='proses'&&now-(g.fix.at||0)<10*60000)add('Copy Style · '+(g.name||''),null,'inspiration','Fixing')});
  (S.carousel||[]).forEach(c=>{if((c.status==='scan'||c.status==='make')&&now-(c.updated||0)<20*60000)add('Carousel · '+(c.title||''),c.pct,'published',c.status==='make'?'Arranging':'Collecting')});
  (S.edpwa||[]).forEach(d=>{if(d.finStatus==='proses'&&now-(d.updated||0)<30*60000)add('Render · '+String(d.title||'').replace(/^Edit\s+/,''),d.finPct,'ready','Render')});
  const fu=S.sync.finalsup||{};if(fu.name&&(fu.pct||0)<100&&now-(fu.at||0)<15*60000)add('Final to Drive · '+fu.name,fu.pct,'ready','Upload');
  if(typeof DLQ!=='undefined')Object.values(DLQ).forEach(q=>add('Downloading video',q.pct||0,'ready',''));
  Object.entries(ui.edNow||{}).forEach(([k,v])=>add('Edit · '+String(k).split('/').pop(),null,'to-edit',v));
  if(typeof schedBusy!=='undefined'&&schedBusy)add('Posting schedule',schedProg&&schedProg.pct,'ready','');
  return L}
const bRing=p=>`<span class="bring${p==null?' ind':''}" style="--p:${p||0}" aria-hidden="true"><i></i>${p==null?'':`<b>${p}</b>`}</span>`;
function busyHome(){const L=busyList();if(!L.length)return '';
  return `<div class="busy glass" role="status" aria-label="${L.length} jobs running"><p class="bh"><i class="spin"></i>Running now · ${L.length}</p>
   ${L.slice(0,5).map(x=>`<button type="button" class="bi" data-act="go" data-id="${esc(x.go)}">${bRing(x.pct)}<span class="bn">${esc(x.name)}</span>${x.sub?`<span class="bs">${esc(x.sub)}</span>`:''}</button>`).join('')}
   ${L.length>5?`<p class="bs" style="margin:4px 0 0">+${L.length-5} more</p>`:''}</div>`}
/* 11 Dis 2026 (Mira "kad sesat"): item app yang namanya dah ada dalam Sheet (cth Pasang Almari → PASANG ALMARI 2) tak ditunjuk lagi */
const arNm=x=>String(x||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const appReady=sv=>byStage('ready').filter(it=>!(it.auto&&sv&&(it.files||[]).some(f=>matchFile(f,sv.groups)))&&!(sv&&arNm(it.title)&&sv.groups.some(g=>arNm(g.name).startsWith(arNm(it.title)))));
/* ---------- HOME PETAK, TIADA MORE (14 Dis 2026, Mira: lakaran 6XGfgjL7dFbQc9WhvFT6oa; P1 P2 P3 P5 P6 K1 K2 K3) ----------
   Atas ke bawah (19 Dis): amaran merah · Tracker lipat + Post today (hmTop) · Work (petak) · 4 kumpulan alat lipat (hmTools) · Posting (homecal.js) ·
   Details (6 kad lama dilipat satu baris) · This week (stok, storan, insight).
   Kad kosong tak keluar. Home = English sahaja. Alat baru = tambah dalam HM_TOOLS, jangan buat More semula. */
/* label Melayu yang dikongsi dengan tab lain, ditukar di Home sahaja */
const HM_EN={'Draf':'Draft','Invois':'Invoice','Bayaran':'Payment','Siap':'Done','Perlu VO':'To record','VO dalam folder':'VO in folder','Mac mini sedang dengar…':'Mac mini listening…','Semak ayat':'Check lines','Sedang simpan…':'Saving…','Ralat':'Error'};
const hmEn=t=>{const s=String(t||'');if(HM_EN[s])return HM_EN[s];return s.replace(/>([^<>]+)</g,(m,x)=>HM_EN[x]?'>'+HM_EN[x]+'<':m)};
const hmLeft=n=>n===null?'·':n<0?(-n)+'d late':n===0?'Today':n+' day'+(n>1?'s':'');
const hmAgo=t=>{const m=Math.round((Date.now()-t)/6e4);return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+'h ago':Math.round(m/1440)+'d ago'};
const hmTry=(f,d)=>{try{return f()}catch(e){return d}};
const hmSvg=s=>String(s||'');
/* petak kerja: [tindakan, id, nombor, label, baris kecil, merah?, ikon] */
function hmWork(sv,L){const SH=byStage('toshoot').filter(it=>!hmTry(()=>sgParked(it),false)),soon=SH.filter(it=>{const d=(it.sample&&!smpMet(it)&&it.sample.postBy)||it.shootDate;return /^\d{4}-\d\d-\d\d$/.test(d||'')&&daysTo(d)<=7}).length;
  const tpc=hmTry(()=>new Set((sv&&sv.ready||[]).map(r=>r.group)).size,0),me=teMeN()+byStage('shot').length,ph=hmTry(()=>stBy('semak').length,0),post=L.filter(o=>!o.done&&o.go==='ready'&&/^(reel|trial|yt|photo|story)$/.test(o.k)).length;
  const P=projItems().filter(o=>!o.done),due=P.filter(o=>{if(o.kind==='sample'&&smpMet(o.it))return false;const d=o.kind==='sample'?(o.it.sample||{}).postBy:(jobNext(o.j)||{}).date;return d&&daysTo(d)<=3}).length;
  const vo=voPending().length,E=edOpenL(),dr=E.filter(e=>(e.draft||{}).id).length,nav=k=>IC[HM_IC[k]]||'';   /* 19 Dis: ikon garis (Latte), dulu sticker img/nav */
  const T=[['hpShoot','to-shoot',SH.length,'Projects',soon?soon+' this week':'',soon,nav('shoot')],['go','to-edit',me,'Video',me?'your turn':'',me,nav('video')],['go','threads',ph,'Photo',ph?'to approve':'',ph,nav('photo')],['hmToPost','',tpc,'To Post',tpc?'card'+(tpc>1?'s':''):'',0,nav('post')],
    ['go','links',P.length,'Jobs',due?due+' due':'',due,nav('jobs')],['go','vo',vo,'VO',vo?'to record':'',vo,nav('vo')],['edGo','',E.length,'Editor',dr?dr+' draft'+(dr>1?'s':''):'',0,nav('editor')],['go','published',publishedEntries(sv).length,'Published','',0,nav('published')]];
  return `<p class="hsec">Work</p><div class="hm4">${T.map(([a,id,n,l,sub,hot,ic])=>`<button type="button" class="hmt glass${hot?' me':''}${n?'':' z'}" data-act="${a}"${id?` data-id="${id}"`:''} style="--c:${(TAB[id]||TAB[a==='edGo'?'editor':'ready']).c}"><span class="hmi">${ic}</span><b>${n}</b><span class="l">${l}</span><i>${esc(sub)}</i></button>`).join('')}</div>`}
/* 19 Dis 2026 (Mira lulus "Latte + espresso", artifact 2Afq7ybfLcGV8XA1hxiTDR v3): ikon garis dalam bulatan + butang kaca bertulisan, TIADA sticker berkilat di Home.
   Fail sticker img/nav/h-*.webp, t-*.webp, s-*.webp TAK dibuang (tab lain / Mira belum putus). */
const HM_IC={shoot:'vcam',video:'clap',photo:'threads',post:'ready',jobs:'links',vo:'mic',editor:'toedit',published:'published','s-ideas':'ideas','s-tests':'tests','s-youtube':'youtube','s-pov':'pov','s-aied':'aied','s-tracker':'track',home:'home'};
const hmIco=k=>`<span class="hci" aria-hidden="true">${IC[HM_IC[k]||k]||IC.plus}</span>`;
/* butang dalam baris: aksen espresso = giliran Mira; Open / Continue = kaca biasa */
const hmPill=b=>b?`<em class="hpl${/^(Open|Continue)$/.test(b)?'':' a'}">${esc(b)}</em>`:'<i class="hgo" aria-hidden="true">›</i>';
/* Posting today (19 Dis, mockup Latte): satu petak setiap akaun = gambar profil + warna akaun (ACC_PIC / ACC_CL, WAJIB kekal) + "n of m posted" + bar. Dibaca dari tpDayData (Schedule hari ni); abgwah = video AI dalam lorong miracikcitjuga. Tekan = Schedule hari ni. */
function hmAcc(){const R=hmTry(()=>{const G=(sheetView()||{}).groups||parseSheet();if(!G)return null;const T=tpTodayData(G,schedPlan(G)),L=SCHED_ACCV().map(a=>[a,T[a].done,T[a].total]);
    const ai=(T.miracikcitjuga||{rows:[]}).rows.filter(o=>!o.empty&&isAiRow(o.r));L.push(['abgwah',ai.filter(o=>o.fin).length,ai.length]);return L},null);
  if(!R)return '';const nm=a=>a===BONDA?'Bonda':a;
  return `<p class="hsec">Posting today</p><div class="hacc c${R.length}">${R.map(([a,d,t])=>`<button type="button" class="hac" data-act="hmPost" style="--ac:${ACC_CL[a]||'#8C7868'};--p:${t?Math.round(d/t*100):0}%" aria-label="${esc(nm(a))}: ${d} of ${t} posted today"><img src="icons/acc-${accK(a)}.jpg" alt="" width="40" height="40"><b>${esc(nm(a))}</b><small>${t?d+' of '+t+' posted':'nothing today'}</small><u aria-hidden="true"></u></button>`).join('')}</div>`}
A.hmPost=()=>{ui.tpSeg='today';ui.tpDay='';go('ready');setTimeout(()=>scrollTo(0,0),60)};
A.hmToPost=()=>{ui.tpSeg='cards';ui.tpCardDay='';ui.tpBank='';go('ready');setTimeout(()=>scrollTo(0,0),60)};   /* 19 Dis: petak Work bawah = tab To Post */
/* ---------- HOME KEMAS (19 Dis 2026, Mira lulus lakaran 7v72gNxXzoeuVX2bdixzmV versi 5, bahagian 1) ----------
   Tracker = SATU butang lipat (tertutup; dibuka = satu baris setiap projek: gambar · nama · satu baris · satu butang; tiada petak langkah berwarna).
   Posting = satu baris. 17 petak alat = 4 kumpulan lipat, TIADA apa dibuang. Semua petak ada sticker img/nav/s-<id>.webp (Codex, gaya set-menu).
   todoList() + doc sync/todo (widget Maskot) TAK berubah. Baris Your turn yang bukan posting / projek duduk dalam Tracker bawah "Also waiting". 0 token. */
/* petak alat: [id, label, ikon, kiraan(), jenis]; jenis 1 = kiraan merah (tunggu Mira), 0 = kiraan biasa. Alat baru = tambah di sini. */
const HM_TOOLS=[
 ['Plan & shoot',[['ideas','Ideas','ideas',()=>sgIdeaL().length,0],['plans','Plans','plans',()=>pl2Counts(pl2Featured())[2],1],['kalendar','Shoot cal','kalendar',()=>kalItems().filter(it=>it.shootDate&&it.shootDate>=ymd(nowMY())).length,0],['guides','Guides','guides']]],
 ['Make',[['youtube','YouTube','youtube',()=>(S.ytplan||[]).filter(y=>!y.done&&!y.skip&&!ytOk(y)).length,1],['pov','POV','pov',()=>pvWait(),1],['aied','Video AI','aied',()=>typeof abYouN==='function'?abYouN():0,1],['caption','Caption','caption'],['transcribe','Transcribe','transcribe']]],
 ['Style',[['inspiration','Templates','inspiration'],['kit','Kit Mira','kit'],['reference','Reference','reference']]],
 ['Files & numbers',[['footage','Footage','footage'],['pertama','PERTAMA','pertama'],['insight','Insight','insight',()=>insAge(insDoc())>=28?'!':0,1],['media-kit','Media Kit','mediakit'],['tests','Tests','tests',()=>tsAll().filter(d=>tsDue(d)||d.st==='wait').length,1]]]];
/* 19 Dis 2026 (Mira): petak Home = sticker berkilat bertulisan (h-<id>.webp, Codex), tulisan dah dalam gambar */
const hmStk=k=>`<img src="img/nav/h-${k}.webp" alt="" width="72" height="72">`;
function hmTools(){return `<div class="hfds">${HM_TOOLS.map(([t,L],gi)=>{const k='g'+gi,on=!!(ui.hmO||{})[k],N=L.map(x=>x[3]?hmTry(x[3],0):0),red=L.reduce((a,x,i)=>a+(x[4]&&N[i]?(+N[i]||1):0),0);
  return `<section class="hfd glass${on?' on':''}"><button type="button" class="hfdh" data-act="hmFold" data-id="${k}" aria-expanded="${on}"><span class="tx"><b>${esc(t)}</b><small>${L.map(x=>x[1]).join(' · ')}</small></span>${red?`<u aria-label="${red} waiting for you">${red}</u>`:''}<i>${IC.chev}</i></button>
   ${on?`<div class="hm4 c${L.length}">${L.map(([id,l,ic,f,r],i)=>`<button type="button" class="hmt tool ln" data-act="go" data-id="${id}" style="--c:${TAB[id].c}">${hmIco(ic)}<span class="l">${l}</span>${N[i]?`<em class="${r?'r':''}" aria-label="${r?N[i]+' waiting for you':N[i]}">${N[i]}</em>`:''}</button>`).join('')}</div>`:''}</section>`}).join('')}</div>`}
/* gambar projek = klip tengah dari sprite footset (0 token); tiada = cover Codex */
function hmPic(key,fd,cv){const d=fd||(key&&typeof fsOf==='function'?fsOf(key):null),sp=(d&&d.sprite)||{},F=(d&&d.files)||[];if(!sp.id||!F.length)return `<i class="hpi cv" aria-hidden="true">${IC[HM_IC[cv]||cv]||IC.clap}</i>`;   /* 19 Dis: tiada klip = petak latte + ikon garis (dulu sticker) */
  const c=sp.cols||8,rw=sp.rows||1,i=Math.floor(F.length/2);
  return `<i class="hpi" aria-hidden="true" style="background-image:url(${ptImg(sp.id,c*120)});background-size:${c*100}% ${rw*100}%;background-position:${c>1?(i%c)/(c-1)*100:0}% ${rw>1?Math.floor(i/c)/(rw-1)*100:0}%"></i>`}
const hmBt=t=>/press start/i.test(t)?'Start':/draft/i.test(t)?'Check draft':/storyboard/i.test(t)?'Check storyboard':/capcut|export|enhance/i.test(t)?'CapCut · Mac':/answer/i.test(t)?'Answer Claude':/one shoot/i.test(t)?'One Shoot':/filter/i.test(t)?'Filter footage':/\bVO\b|record/i.test(t)?'Record VO':/continue|closed/i.test(t)?'Continue':'Open';
function hmTrRows(){const m=rmScope();if(m.hmTr)return m.hmTr;const me=[],run=[],idle=[],keys=new Set(),nms=new Set();
  hmTry(()=>teRowsAll().forEach(r=>{const tu=teTurn(r,r.ed),nm=r.title||r.name,t=String(teEn(tu.t||'')||''),o={nm,sub:t,key:r.key,act:'hmTrGo',id:r.key};keys.add(r.key);nms.add(nrm(nm));
    if(tu.k==='me'){const nx=hmTry(()=>teNext(r,r.ed,tu),null);if(nx){o.bt=nx.bt;o.sub=nx.sub||t;o.act=nx.act;o.d=nx.d}else o.bt=hmBt(t);me.push(o)}else if(tu.k==='run')run.push(o);else{o.sub=t||'Not started';o.bt='Start';o.q=1;idle.push(o)}}));
  hmTry(()=>voPending().forEach(d=>{const key=(d.folder||'')+'/'+(d.sub||'');if(me.some(o=>o.act==='hmTrVo'&&(o.d||{}).id===d.id)||(d.kind!=='faceless'&&me.some(o=>o.id===key)))return;const nm=voName(d);nms.add(nrm(nm));   /* 19 Dis malam: projek yang langkahnya VO dah ada baris sendiri (teNext); VO faceless = baris sendiri */
    me.push({nm,sub:voFolderAud(d).length?'VO is in the folder':'VO not recorded',key,fd:hmTry(()=>voClips(d),null),cv:'vo',act:'hmTrVo',id:d.id,bt:'Record VO'})}));
  hmTry(()=>byStage('toshoot').filter(it=>!sgParked(it)&&!footCount(it)&&!nms.has(nrm(it.title))).forEach(it=>idle.push({nm:it.title||'Untitled',sub:'No footage yet'+(it.shootDate?' · shoot '+hcDay(it.shootDate):''),key:'',act:'sgAt',id:it.id})));
  return m.hmTr={me,run,idle}}
/* 19 Dis 2026 (Mira): Tracker = gambar + status + butang sticker langkah seterusnya (Record VO, Check draft...) di kanan; tekan = terus ke situ */
const HM_STK={'Check draft':'t-draft','Check storyboard':'t-check-storyboard','One Shoot':'t-one-shoot','CapCut · Mac':'t-capcut-mac','Answer Claude':'t-answer-claude','Filter footage':'t-filter-footage','Record VO':'t-vo','Continue':'t-start-edit','Start':'t-start-edit','Open':'t-open-video','Shoot':'t-to-shoot'};   /* sticker bertulisan sahaja; yang belum ada = tulisan biasa sampai Codex lukis + Mira lulus */
const hmTrRow=o=>{const b=o.bt||(/no footage/i.test(o.sub||'')?'Shoot':'');
  return `<button type="button" class="htr" ${h3At(o.act,o.d||{id:o.id})}>${hmPic(o.key,o.fd,o.cv)}<span class="tx"><b>${esc(o.nm)}</b><small>${esc(String(o.sub||'').replace(/Session closed · continue/i,'Paused, waiting for next step'))}</small></span>${hmPill(b)}</button>`};
A.hmTrGo=el=>{const r=teRowsAll().find(x=>x.key===el.dataset.id);if(!r){go('to-edit');return}const id='te-'+sbIdOf(r.key);ui.edSeg=edSegOf(r);ui.edSegPick=1;ui.teSeg='';ui.tdO={[id]:true};
  const f=n=>{const c=document.getElementById(id);if(c){c.open=true;c.scrollIntoView({block:'center'});if(typeof tpFlash==='function')tpFlash(c);return}if(n<24)setTimeout(()=>f(n+1),250)};go('to-edit');setTimeout(()=>f(0),400)};
A.hmTrVo=el=>{ui.voOpen=el.dataset.id;go('vo')};
/* baris Your turn (todoRows) dibahagi: posting = baris Post today; selebihnya = Also waiting dalam Tracker; Enhance dah jadi baris projek */
const hmIsPost=(r,L)=>/^(todoGrp|tpGo|trGo)$/.test(r.act)||(r.act==='todoGo'&&/^(reel|trial|yt|photo|story)$/.test(((L[+r.d.id])||{}).k||''));
function hmTop(){let L=[];try{L=todoList()}catch(e){}todoSync(L);todoDeep(L);ui.todoL=L;const R=hmTry(()=>todoRows(L),[]),T=hmTrRows(),on=!!(ui.hmO||{}).trk;
  const oth=R.filter(r=>!hmIsPost(r,L)&&!(r.act==='todoGo'&&((L[+r.d.id])||{}).k==='enh')),pr=R.filter(r=>hmIsPost(r,L)),done=L.filter(o=>o.done);
  const n=T.me.length+oth.filter(r=>r.c==='r').length,pics=T.me.filter(o=>o.key).slice(0,3).map(o=>hmPic(o.key)).join('');
  const row=r=>`<button type="button" class="tnr" data-act="${r.act}"${Object.entries(r.d).filter(([k])=>k!=='one').map(([k,v])=>` data-${k}="${esc(v)}"`).join('')}><u class="${r.c}" aria-hidden="true"></u><span>${esc(r.t)}</span><em${/late/.test(r.r)?' class="late"':''}>${esc(r.r)}</em></button>`;
  const cut=(X,k,mx)=>{const all=!!(ui.hmO||{})[k]||X.length<=mx;return (all?X:X.slice(0,mx)).map(hmTrRow).join('')+(all?'':`<button type="button" class="htr more" data-act="hmFold" data-id="${k}">+${X.length-mx} more</button>`)};
  const body=()=>`<div class="hfdb">${T.me.map(hmTrRow).join('')}${cut(T.run,'trR',4)}${cut(T.idle,'trI',3)}${T.me.length+T.run.length+T.idle.length?'':'<p class="meta" style="margin:0;padding:8px 4px">No open projects.</p>'}
    ${oth.length?`<p class="tndn">Also waiting · ${oth.length}</p>${oth.map(row).join('')}`:''}${done.length?`<p class="tndn">Done today · ${done.length}</p>${done.map(o=>`<div class="tnr dn"><i aria-hidden="true">${IC.check}</i><span>${esc(tdEn(o.title))}</span></div>`).join('')}`:''}</div>`;
  /* Post today: kiraan post hari ni yang belum + masa seterusnya; baki baris posting (Finish, Shopee, bag, Missed) dikira "+n more" */
  const P=L.filter(o=>!o.done&&o.go==='ready'&&/^(reel|trial|yt|photo|story)$/.test(o.k)),now=pad(nowMY().getHours())+':'+pad(nowMY().getMinutes()),ts=P.map(o=>o.t).filter(Boolean).sort(),nx=ts.find(t=>t>=now)||ts[0],
    ex=pr.filter(r=>r.act!=='todoGo'&&!(r.act==='todoGrp'&&r.d.seg==='today')).length,late=pr.some(r=>/late|decide/.test(r.r));
  /* 19 Dis petang (Mira): Tracker + Post today TIADA bar melintang lagi; jadi butang sticker dalam baris TO DO · TO SHOOT (home3.js). Isi Tracker sama, dibuka di bawah baris. */
  const X={pr,trN:n,trBody:body,poN:P.length+ex,poHot:late,poSub:P.length?P.length+' left'+(nx?', next '+timeLbl(nx):''):'Nothing left today'};
  return hmTry(()=>hm3(L,oth,T,X),'')}
/* kad lama dilipat satu baris; isinya dilukis hanya bila dibuka */
function hmFold(k,num,title,body,c,hot){const on=!!(ui.hmO||{})[k];
  return `<section class="hmf glass${on?' on':''}" style="--c:${c}"><button type="button" class="hmfh" data-act="hmFold" data-id="${k}" aria-expanded="${on}"><b${hot?' class="r"':''}>${num}</b><span>${title}</span><i>${IC.chev}</i></button>${on?`<div class="hmfb">${body()}</div>`:''}</section>`}
A.hmFold=el=>{const o=ui.hmO||(ui.hmO={}),k=el.dataset.id;o[k]=!o[k];render(true)};
function hmDetails(sv){const G=parseSheet(),F=[];const add=(k,n,t,b,tab,hot)=>F.push(hmFold(k,n,t,b,TAB[tab].c,hot));
  if(sv&&G){const plan=schedPlan(G),n=sv.ready.filter(r=>(plan.get(schKey(r))||{}).status!=='Excluded'&&!tpDone(r)).length,em=schedWarn(plan,G).days.slice(0,7).reduce((a,d)=>a+d.empty.length,0);
    if(n)add('pub',n,'To Publish',homePub,'ready');add('sch',em,'Posting Schedule',schedHome,'ready',em)}
  const vo=voPending().length,P=projItems().filter(o=>!o.done),E=edOpenL().length,s=byStage('toshoot').length;
  if(vo)add('vo',vo,'VO',voAlert,'vo',1);
  if(P.length)add('proj',P.length,'Jobs',()=>hpCard('links',P.length,'Jobs','',P.sort((a,b)=>String(a.date).localeCompare(String(b.date))).slice(0,4).map(projHp).join('')+(P.length>4?`<p class="meta" style="margin:6px 0 0">+${P.length-4} more</p>`:''),'Open Jobs'),'links');
  if(E)add('ed',E,'Editor',edSelfHome,'editor');
  if(s)add('shoot',s,'To Shoot',shootHome,'to-shoot');
  return F.length?`<p class="hsec">Details</p><div class="hmfs">${F.join('')}</div>`:''}
/* This week: stok posting, storan, insight; baris = buka butiran penuh */
function hmWeek(){const R=[],add=(c,t,sub,act,d)=>R.push({c,t,sub,act,d:d||''});
  hmTry(()=>{const G=parseSheet();if(!G)return;const W=schedWarn(schedPlan(G),G),n=W.short.length;add(n?'r':W.fullUntil?'g':'y',n?n+' product'+(n>1?'s':'')+' short of videos':'Every product has enough videos',W.fullUntil?'full until '+hcDay(W.fullUntil):'not full yet','hmStock')});
  hmTry(()=>{const st=S.sync.storage||{},L=[['Mac mini',st.mac],['iCloud',st.icloud],['Google Drive',st.drive],['PERTAMA',st.disk]].filter(x=>x[1]&&x[1].total).map(([n,o])=>[n,Math.round(o.pct!=null?o.pct:o.used/o.total*100)]).sort((a,b)=>b[1]-a[1])[0];if(!L)return;
    const dc=((S.sync.storan||{}).besar||[]).filter(b=>b.st!=='siap').length;add(L[1]>85?'r':L[1]>70||dc?'y':'g',L[0]+' '+L[1]+'% full',dc?dc+' to decide':'storage','hmSto')});
  hmTry(()=>{const d=insDoc();if(!d)return;const a=insAge(d),H=d.headline||[],h=H.find(x=>/tiktok/i.test(x.l))||H[0];add(a>=28?'r':'g',h?h.v+' '+h.l.replace(/(\d+) hari/,'$1 days'):'Insight',a>=28?'update, '+a+' days old':'insight','go','insight')});
  if(!R.length)return '';const on=!!(ui.hmO||{}).week,w=R.some(r=>r.c==='r')?'r':R.some(r=>r.c==='y')?'y':'g';
  return `<section class="hmf wk glass${on?' on':''}" style="--c:#B0937B"><button type="button" class="hmfh" data-act="hmFold" data-id="week" aria-expanded="${on}"><u class="${w}" aria-hidden="true"></u><span>This week<small> · stock, storage, insight</small></span><i>${IC.chev}</i></button>${on?`<div class="hmfb">${R.map(r=>`<button type="button" class="tnr" data-act="${r.act}"${r.d?` data-id="${r.d}"`:''}><u class="${r.c}" aria-hidden="true"></u><span>${esc(r.t)}</span><em>${esc(r.sub)} ›</em></button>`).join('')}</div>`:''}</section>`}
A.hmStock=()=>{ui.tpSeg='plan';go('ready');setTimeout(()=>scrollTo(0,0),60)};
V.home=()=>{const sv=sheetView(),hr=nowMY().getHours(),turn=hmTop(),L=ui.todoL||[];
  /* 19 Dis 2026 (Latte): dua lajur di Mac (>= 1024 px): kiri = nombor + Work + Posting today (+ kalendar), kanan = Your turn + 4 kumpulan alat.
     Phone: .hmk display:contents + order = susunan sama macam dulu, Posting today selepas Work. Your turn (.hmyt) = isi kad To do, Mac sahaja. */
  const o=(n,h)=>h?`<div class="hmo" style="order:${n}">${h}</div>`:'',yt=rmScope().h3Todo||'';
  return `<div class="head"><div><p class="eyebrow">${hr<12?'Good morning':hr<18?'Good afternoon':'Good evening'}, Mira</p><h1>Home</h1></div></div>
  ${sheetNote()}${pgHome()}${stoHome()}${storeWarnHome()}
  ${typeof tgHome==='function'?tgHome():''}
  <div class="hmk"><div class="hmk1">${o(1,turn)}${o(2,airHome())}${o(3,busyHome())}${o(4,hmWork(sv,L))}${o(5,hmAcc())}${o(7,calHTML())}</div>
  <div class="hmk2">${yt?`<div class="hmo hmyt"><p class="hsec">Your turn</p>${yt}</div>`:''}${o(6,'<p class="hsec hmtl">Tools</p>'+hmTools())}${o(8,hmDetails(sv))}${o(9,hmWeek())}</div></div>`};
/* kiraan tab yang dibuka (phone ni sahaja) */
function tabUse(){try{return JSON.parse(localStorage.getItem('tabUse')||'{}')||{}}catch(e){return {}}}
/* nama pendek kad (plans.js) */
const shortName=(name,vid)=>{const w=String(name||'').trim().split(/\s+/);return vid?'Vid '+vid+' '+w[0]:w.slice(0,3).join(' ')};
/* Kad Home seragam (rupa Posting Schedule): bulatan nombor + tajuk huruf besar + baris .hprow + "Buka" di bawah */
function hpCard(k,num,title,sub,body,more,tone){return `<div class="card glass tp hpc" style="--c:${TAB[k]?TAB[k].c:'var(--rose)'}"><button type="button" class="hphd" data-act="${k==='to-shoot'?'hpShoot':'go'}" data-id="${k}"><b class="tpn hpn${num?(tone?' '+tone:''):' zero'}">${num}</b><span><strong>${esc(title)}</strong><em>${esc(sub)}</em></span></button>${body}${more?`<button type="button" class="ccmore hpmore" data-act="${k==='to-shoot'?'hpShoot':'go'}" data-id="${k}">${esc(more)} ${IC.next}</button>`:''}</div>`}
function hpRow(left,name,sub,right,attrs){return `<${attrs&&attrs.href?'a':'button type="button"'} class="hprow hpx" ${attrs?Object.entries(attrs).map(([k,v])=>`${k}="${esc(v)}"`).join(' '):''}><span class="tm">${left}</span><span class="nm"><b>${esc(name)}</b>${sub?`<i>${esc(sub)}</i>`:''}</span>${right||''}</${attrs&&attrs.href?'a':'button'}>`}
const hpPill=(t,c)=>`<span class="pill" style="--pc:${c}">${esc(t)}</span>`;
function projHp(o){const st=hmEn(JSTEPS[o.step+1]||'Done');if(o.kind==='sample'&&smpMet(o.it))return hpRow('✓',o.name,'Sample · deadline met',hpPill(st,'var(--ok)'),{'data-act':'go','data-id':'links'});const d=o.kind==='sample'?(o.it.sample||{}).postBy:(jobNext(o.j)||{}).date;const left=d?daysTo(d):null;const col=left===null?'var(--muted)':left>7?'var(--ok)':left>=3?'var(--warn)':'var(--bad)';
  return hpRow(hmLeft(left),o.name,o.kind==='sample'?'Sample':o.kind==='collab'?'Collab':'Paid job',hpPill(o.kind==='sample'?st:hmEn((jobNext(o.j)||{}).label||'Job'),col),{'data-act':'go','data-id':'links'})}
/* 27 Nov (Mira): tracker storan; sejak 14 Dis 2026 dalam PERTAMA › Storage (pertama.js): Mac mini, iCloud, Google Drive, PERTAMA. Data sync/storage (Mac mini, iCloud dari brctl sejak 3 Dis). 0 token. */
function storeHome(){const st=S.sync.storage||{},G=1073741824,d=st.disk||null;
  const sz=b=>{const g=b/G;return g>=1000?(g/1000).toFixed(2)+' TB':g>=10?Math.round(g)+' GB':g.toFixed(1)+' GB'};
  const rows=[['Mac mini',st.mac],['iCloud',st.icloud],['Google Drive',st.drive],['PERTAMA',d,d&&!d.mounted?'tak disambung':'']];
  const bar=([n,o,note])=>{if(!o||!o.total)return `<div class="hstor"><div class="hstt"><b>${n}</b><span>${note||'belum ada bacaan'}</span></div><div class="hstb"></div></div>`;
    const pct=Math.round(o.pct!=null?o.pct:o.used/o.total*100),col=pct>85?'var(--bad)':pct>70?'var(--warn)':'var(--ok)';
    return `<div class="hstor" style="--sc:${col}"><div class="hstt"><b>${n}${note?' · '+note:''}</b><span>${pct}% · ${sz(o.used)} / ${sz(o.total)}</span></div><div class="hstb"><i style="width:${Math.max(2,Math.min(100,pct))}%"></i></div></div>`};
  return `<div class="card glass hpc"><p class="eyebrow" style="margin:0">Storan</p>${rows.map(bar).join('')}${kemasHome()}</div>`}
/* 6 Dis 2026 (Mira, Storan Kemas Fasa 2): kemas malam Mac mini, Trash, perlu keputusan ✓ ✕, semakan PERTAMA sebulan sekali.
   Data sync/storan (~/MiracikcitTranscribe/storan_kemas.py, launchd 2 pagi + kerja `storan`). Kosongkan Trash HANYA bila Mira tekan (dengan pengesahan). 0 token. */
function kemasHome(){const k=S.sync.storan;if(!k||!k.total)return '';const G=1073741824;
  const sz=b=>{const g=(b||0)/G;return g>=10?Math.round(g)+' GB':g.toFixed(1)+' GB'};
  const tm=t=>{if(!t)return '';const d=new Date(t*1000),dd=Math.round((new Date(d.toDateString())-new Date(new Date().toDateString()))/864e5),H=['Ahad','Isnin','Selasa','Rabu','Khamis','Jumaat','Sabtu'];
    return (dd===0?'hari ni':dd===1?'esok':dd===-1?'semalam':H[d.getDay()]+' '+d.getDate()+'/'+(d.getMonth()+1))+' '+d.getHours()+':'+String(d.getMinutes()).padStart(2,'0')};
  const m=k.malam||{},t=k.trash||{},c=(k.pertama||{}).check||{};
  const mm=m.masa?`${+m.masa.slice(8,10)}/${+m.masa.slice(5,7)} ${m.masa.slice(11)}`:'';
  const trB=jbOf('stk-trash')?jbBtn('stk-trash','Kosongkan'):`<button class="btn sm" data-act="stTrash">Kosongkan</button>`;
  const row=b=>{const key='stk-'+b.id,run=jbOf(key),wait=b.st&&b.msg,col=b.st==='ralat'?'var(--bad)':'var(--muted)';
    return `<div class="stk-row"><div class="stk-t"><b>${esc(b.t)}</b> <span class="stk-sz">${sz(b.bytes)}</span><i style="color:${col}">${esc(wait?b.msg:b.nota)}</i></div>${run?jbBtn(key,b.act==='pertama'?'Pindah':'Buang'):
      `<button class="stk-yn ok" data-act="stPutus" data-id="${esc(b.id)}" data-x="ok" aria-label="Ya: ${esc(b.act==='pertama'?'pindah ke PERTAMA':'buang ke Trash')}"${b.st==='siap'?' disabled':''}>✓</button><button class="stk-yn no" data-act="stPutus" data-id="${esc(b.id)}" data-x="x" aria-label="Simpan, jangan tanya lagi">✕</button>`}</div>${jbFail(key,'Tak jadi','stPutus',b.id,stkPilih()[b.id]||'ok')}`};
  return `<div class="stk${k.low?' low':''}">
    ${k.low?`<div class="stk-red">Mac tinggal ${sz(k.free)} kosong. Tekan ✓ pada benda besar atau kosongkan Trash.</div>`:''}
    <div class="stk-hd"><b>Kemas Mac</b><span class="stk-chip">Auto</span>${jbOf('stk-ref')?jbBtn('stk-ref','Semak'):`<button class="stk-ref" data-act="stRef" aria-label="Semak sekarang">↻</button>`}</div>
    <p class="stk-l">${m.masa?`<b>${sz(m.bytes)}</b> ke Trash · ${m.n||0} fail sementara <span>· ${esc(mm)}</span>`:'Belum pernah jalan'}</p>
    <p class="stk-s">Kemas seterusnya: ${esc(tm(k.next))} · dibaca ${esc(tm(k.at))}</p>
    <div class="stk-row"><div class="stk-t"><b>Trash</b> <span class="stk-sz">${t.bytes==null?'–':sz(t.bytes)}</span><i>${t.kemas?sz(t.kemas)+' dari kemas auto, dipadam sendiri lepas 7 hari':t.bytes==null?'Saiz dibaca oleh widget Storan di Mac':'Kosongkan bila perlu ruang'}</i></div>${trB}</div>${jbFail('stk-trash','Trash tak dikosongkan','stTrash','x')}
    ${(k.besar||[]).length?`<p class="stk-sub">Perlu keputusan</p>${k.besar.map(row).join('')}`:''}
    ${c.at?`<p class="stk-pc" style="color:${c.ok?'var(--ok)':'var(--bad)'}">${c.ok?'PERTAMA sihat':'PERTAMA: '+esc(c.msg)} · semak ${esc(tm(c.at).replace(/ \d+:\d+$/,''))}</p>`:''}
  </div>`}
A.stRef=()=>jobGo('stk-ref','storan',{op:'refresh'},{est:40,lab:'Semak storan'}).catch(e=>toast('Tak dapat hantar: '+e.message));
/* Pilihan ✓ / ✕ disimpan dalam phone (bukan memori sahaja): app dimuat semula pun Cuba lagi hantar pilihan yang SAMA, bukan balik ke ✓ (6 Dis) */
function stkPilih(){try{return Object.assign({},JSON.parse(localStorage.getItem('stkK')||'{}'),ui.stkK)}catch(e){return ui.stkK||{}}}
A.stPutus=el=>{const id=el.dataset.id,x=el.dataset.x==='x'?'x':'ok';(ui.stkK=ui.stkK||{})[id]=x;const K=stkPilih();try{localStorage.setItem('stkK',JSON.stringify(K))}catch(e){}
  jobGo('stk-'+id,'storan',{op:'putus',id,k:x},{est:x==='x'?25:40,lab:'Storan'}).catch(e=>toast('Tak dapat hantar: '+e.message))};
A.stTrash=()=>confirmBox('Kosongkan Trash Mac mini (dan Trash PERTAMA kalau dicucuk)? Semua dalam Trash dipadam terus, tak boleh pulih.',()=>jobGo('stk-trash','storan',{op:'trash_empty'},{est:60,lab:'Kosongkan Trash'}).catch(e=>toast('Tak dapat hantar: '+e.message)),'Ya, kosongkan');
JB_DONE.storan=(key,out)=>{if(out&&out.msg)toast(out.msg)};

function storeWarnHome(){const st=S.sync.storage||{},G=1073741824;
  const L=[['PERTAMA',st.disk],['iCloud',st.icloud]].filter(x=>x[1]&&x[1].total&&x[1].used/x[1].total>.85);
  /* 4 Dis 2026 (Mira): amaran bila Mac mini tinggal bawah 30 GB, supaya tak tunggu penuh baru perasan */
  const m=st.mac,free=m&&m.total?m.total-m.used:null,R=S.sync.rawfoot||{},wait=Object.values(R.folders||{}).filter(f=>f.state==='wait').length;
  const mac=free!=null&&free<30*G?`<b>Mac mini has ${Math.max(0,Math.round(free/G))} GB left.</b> ${!R.mounted?'Plug in PERTAMA so finished projects can move out.':wait?wait+' project'+(wait>1?'s':'')+' waiting to move to PERTAMA.':'Finished projects move to PERTAMA by themselves; the Trash can be emptied.'}`:'';
  if(!L.length&&!mac)return '';
  return `<button type="button" class="banner glass hmwarn" data-act="hmSto">${mac}${mac&&L.length?'<br>':''}${L.map(x=>`<b>${esc(x[0])}</b> ${Math.round(x[1].used/x[1].total*100)}% full (${Math.round(x[1].used/G)} / ${Math.round(x[1].total/G)} GB)`).join(' · ')}${L.length?'. Free up some space.':''}</button>`}
A.hmSto=()=>{ui.ptSeg='storage';go('pertama')};
/* 6 Dis: tab Shoot terakhir = AI melekat, lompat dari Home / Sample / Idea jatuh ke tracker AI. Lompat ni buka Jobs / Creative. */
A.hpShoot=()=>{sgOpenCard();go('to-shoot')};
function shootHome(){const key=it=>it.sample?it.sample.postBy:String(it.shootDate||'9');const L=byStage('toshoot').sort((a,b)=>key(a).localeCompare(key(b)));
  const row=it=>{const d=it.sample?it.sample.postBy:it.shootDate,left=/^\d{4}-\d\d-\d\d$/.test(String(d||''))?daysTo(d):null;
    const col=left===null?'var(--muted)':left>7?'var(--ok)':left>=3?'var(--warn)':'var(--bad)';
    return hpRow(hmLeft(left),it.title||'Untitled',[isJob(it)?'Job':'Creative',footCount(it)?'has footage':''].filter(Boolean).join(' · '),hpPill(left===null?'No date':left<0?'Late':left<=2?'Soon':'Shoot',col),{'data-act':'sgAt','data-id':it.id})};
  return hpCard('to-shoot',L.length,'To Shoot','nearest date first',L.slice(0,5).map(row).join('')+(L.length>5?`<p class="meta" style="margin:6px 0 0">+${L.length-5} more</p>`:'')||'<p class="meta" style="margin:4px 0 0">Nothing waiting to be shot.</p>','Open Projects','bad')}
A.go=el=>{try{const u=tabUse(),k=el.dataset.id;u[k]=(u[k]||0)+1;localStorage.setItem('tabUse',JSON.stringify(u))}catch(e){}go(el.dataset.id)};
/* Folder di Mac mini diimbas sendiri oleh worker setiap 5 minit. Butang ni minta imbasan sekarang. */
/* item siap render: fail muncul dalam 00. SIAP POST -> pindah sendiri ke Ready */
function itemMatches(it,f){const t=String(f.name||'').replace(/\.\w+$/,'').split(/[_-]+/).map(nrm);const b=nrm(it.brand),ti=nrm(it.title);
  return (b.length>=3&&t[0]&&(t[0]===b||t[0].startsWith(b)||b.startsWith(t[0])))||(t[1]&&t[1].length>=5&&ti.includes(t[1].slice(0,8)))||(t[0]&&t[0].length>=5&&ti.includes(t[0]))}
function autoAdvance(){if(mode!=='live'||!freshData())return;const files=((S.sync.topost||{}).files)||[];if(!files.length)return;let n=0;
  S.items.filter(it=>it.stage==='shot'||it.stage==='toedit').forEach(it=>{const since=(it.stageAt&&(it.stageAt.shot||it.stageAt.toedit))||it.created||0;
    const fs=files.filter(f=>(f.mtime||0)>=since-DAY&&itemMatches(it,f));if(!fs.length)return;n++;
    save('items',Object.assign({},it,{stage:'ready',auto:true,files:fs.map(f=>f.name),stageAt:Object.assign({},it.stageAt,{ready:Math.max(...fs.map(f=>f.mtime||0))})}),true)});
  if(n){render();toast(n+' item'+(n>1?'s':'')+' moved to Ready (video rendered)')}}
/* Lepas sheet dibaca: item lama yang dah ada video dalam Sheet keluar dari Shot / Edit, folder edit yang dah render ditanda siap,
   link dari To Shoot dan harga sample ditulis ke Sheet. Sekali setiap 2 minit. */
let autoSheetAt=0;const autoDone={};
function autoSheet(){if(mode!=='live'||!freshData()||!sheetRaw.PRODUCTS||!sheetIsLive()||Date.now()-autoSheetAt<120000)return;autoSheetAt=Date.now();
  const sv=sheetView();if(!sv)return;const gs=sv.groups.filter(g=>g.tab==='PRODUCTS');let moved=0;
  S.items.filter(it=>it.stage==='shot'||it.stage==='toedit').forEach(it=>{const g=gs.find(x=>itMatch(it,x.name));if(!g||!g.rows.length||(it.sample&&g.start<=(it.sample.sheetRowAtAdd||0)))return;
    if((it.stageAt&&(it.stageAt.shot||it.stageAt.toedit)||0)>Date.now()-3*DAY)return;
    moved++;save('items',Object.assign({},it,{stage:'published',sheetMatched:true,stageAt:Object.assign({},it.stageAt,{published:Date.now()})}),true)});
  /* 13 Dis 2026: kad projek di Ready tutup sendiri bila Mira dah tekan Settled pada SEMUA videonya (Aerocool, Love Best). Kad posting tak disentuh.
     Tak tutup kalau masih ada draf dalam app Editor, folder footage dalam tab Video, atau fail finalnya masih dalam 00. SIAP POST. */
  const inPost=new Set((((S.sync.topost||{}).files)||[]).map(f=>f.name)),teR=teRowsAll();
  S.items.filter(it=>it.stage==='ready').forEach(it=>{const R=smpRows(it);if(!R.length||!R.every(isSettled))return;
    if(edOpenL().some(e=>itMatch(it,e.title||''))||teR.some(r=>itMatch(it,r.name))||(it.files||[]).some(n=>inPost.has(n)))return;
    save('items',Object.assign({},it,{stage:'published',sheetMatched:true,stageAt:Object.assign({},it.stageAt,{published:Date.now()})}),true)});
  (((S.sync.toedit||{}).stages)||[]).forEach(st=>(st.items||[]).forEach(f=>{const key=st.name+'/'+f.name;const mk=(S.sync.toeditmarks||{}).done||{};if(!mk[key]&&!multiKey(key)&&folderRendered(f,key))markToEdit(key,'done')}));
  S.items.filter(it=>it.sample||it.shopee||it.tiktok).forEach(it=>{const g=gs.find(x=>itMatch(it,x.name));if(!g)return;
    if((it.shopee&&!g.shopee)||(it.tiktok&&!g.tt)){const k='lk'+g.start;if(!autoDone[k]){autoDone[k]=1;itemLinksToSheet(it,g).catch(()=>{})}}
    if(it.sample&&it.sample.price&&(!g.price||!g.kind)){const k='pr'+g.start;if(!autoDone[k]){autoDone[k]=1;rowSave1('PRODUCTS',g.start,[[18,[g.kind||'SAMPLE',g.price||it.sample.price]]]).catch(()=>{})}}});
  /* 24 Nov: tanda doc edpwa yang dah published (sama syarat dengan tab Editor) supaya app Editor sendiri sorok dari senarai */
  (S.edpwa||[]).forEach(e=>{const pub=e.final==='siap'&&edPublished({name:e.title,folder:String(e.dir||'').split('/CLAUDE EDITS/')[1]||''});if(!!e.pub!==pub)save('edpwa',Object.assign({},e,{pub}),true)});
  autoSched().catch(()=>{});   /* 24 Nov: jadual posting */
  if(typeof ppSheetSync==='function')ppSheetSync().catch(()=>{});   /* 29 Nov: rekod posting gambar ke Sheet PHOTO POSTS */
  try{rawPlanSync()}catch(e){}   /* 25 Nov: pelan raw footage untuk Mac mini */
  if(moved){render();toast(moved+' old item'+(moved>1?'s':'')+' moved to Published (video is in the Sheet)')}}

/* 3 Dis 2026: Footage Sorter dibuang (kad Sort gambar peribadi + Start sort dibuang). */
