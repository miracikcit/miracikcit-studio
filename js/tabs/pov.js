/* ---------- POV (7 Dis 2026, Mira lulus lakaran https://claude.ai/artifact/VPWeKwF1x3RJt5QQy7rms4; kad Home di bawah YouTube, bukan atas) ----------
   Klip POV mingguan: koleksi `pov`, st idea → giliran → buat → semak → siap | buang. TIADA Editor.
   Job: pov_go (sesi Claude, Opus M) dan pov_ok (final ke 00. SIAP POST + Sheet NON PRODUCT, 0 token). Enjin: mac-mini/pov.py; jadual mingguan = quick(). */
/* Mira 7 Dis: guna Low / Medium / High, bukan angka token atau kos */
const pvLv=(l,n)=>`<span class="pvlv ${l.toLowerCase()}" title="${n}"><i></i><i></i><i></i>Guna Claude: ${l}</span>`;
const pvBy=(...s)=>(S.pov||[]).filter(d=>s.includes(d.st));
const pvWait=()=>pvBy('semak').length+pvBy('idea').length;
const pvView=d=>'https://drive.google.com/file/d/'+encodeURIComponent(d.drive)+'/view';
const pvTh=d=>d.drive?`<a class="pvth" href="${esc(pvView(d))}" target="_blank" rel="noopener" aria-label="Tengok video ${esc(d.f)}"><img src="https://drive.google.com/thumbnail?id=${encodeURIComponent(d.drive)}&sz=w480" alt="" loading="lazy" onerror="this.remove()"><i>▶</i></a>`:'';
const pvSong=d=>`<input class="inp pvsong" data-pvsong="${esc(d.id)}" value="${esc(d.song||'')}" placeholder="Trending song link (if any)" aria-label="Song link">${/^https?:\/\//i.test(d.song||'')?`<a class="btn sm" href="${esc(d.song)}" target="_blank" rel="noopener">Open song</a>`:''}`;
const pvEd=(d,lab,val,ph,act,btn,t)=>`<label class="meta" for="pvta">${lab}</label><textarea class="inp" id="pvta" placeholder="${ph}">${esc(val)}</textarea><div class="btns pvb"><button class="btn solid" data-act="${act}" data-id="${esc(d.id)}">${btn}</button><button class="btn" data-act="pvX">Cancel</button>${t||''}</div>`;

function pvCard(d){const x=esc(d.id),e=ui.pvE||{},jk='pov:'+d.id;let b='';
  const top=`<h3>${esc(d.t)}</h3><div class="meta">Footage: ${esc(d.f)}</div>`;
  const b1=(a,l,c)=>`<button class="btn ${c||''}" data-act="${a}" data-id="${x}">${l}</button>`;
  if(d.st==='idea')b=e.id===d.id?pvEd(d,'Line on the video',d.t,'','pvSave','Save'):top+(d.q?`<p class="pvq">${esc(d.q)}</p>`:'')+`<div class="btns pvb">${b1('pvOk','Approve','solid')}${b1('pvE','Edit')}${b1('pvDel','Discard')}</div>`;
  else if(d.st==='giliran')b=top+`<div class="meta">Waiting for its week</div>${pvSong(d)}<div class="btns pvb">${jbOf(jk)?jbBtn(jk,'Opening session')+jbWait(jk):b1('pvNow','Make now')+b1('pvBack','Take back')+pvLv('High','Claude picks clips and renders the final')}</div>`;
  else if(d.st==='buat'){const old=Date.now()-(d.updated||0)>45*60000;
    b=top+`<div class="meta">${d.note?'Claude baiki: '+esc(d.note)+' · ':''}${esc(d.status||'Claude sedang buat')} · ${+d.pct||0}%</div><div class="pvbar"><i style="width:${Math.max(2,Math.min(100,+d.pct||0))}%"></i></div>${old?'<p class="pvq">No news for over 45 minutes. Open the chat, or open the session again.</p>':''}<div class="btns pvb">${d.chat?`<a class="btn sm" href="${esc(d.chat)}" target="_blank" rel="noopener">Open Claude chat</a>`:''}${old&&!jbOf(jk)?b1('pvNow','Open session again'):jbBtn(jk,'Opening session')}</div>`}
  else if(d.st==='semak')b=`<div class="pvv">${pvTh(d)}<div>${top}${d.drive?`<a class="btn sm pvplay" href="${esc(pvView(d))}" target="_blank" rel="noopener">Watch video</a>`:''}</div></div>`
    +(e.fix===d.id?pvEd(d,'What should be fixed?',(ui.pvN||{})[d.id]||'','Example: change the second clip, move the text down','pvSend','Send to Claude',pvLv('Medium','Claude baiki dan render semula'))
      :`${pvSong(d)}<div class="btns pvb">${jbOf(jk)?jbBtn(jk,'Sending')+jbWait(jk):b1('pvPass','Approve, send to To Publish','solid')+b1('pvFix','Ask to fix')}</div>`);
  else if(d.st==='siap')b=top+(d.song?pvSong(d):'')+`<div class="meta">${esc(d.final||'')} · pilih lagu trending masa post</div>`;
  const er=jbErr(jk);
  return `<div class="card glass pvc" id="pv-${x}">${b}${er?`<div class="kalwarn jbf"><b>Did not work</b><span>${esc(er.m)}</span></div>`:''}</div>`}

V.pov=()=>{const s=pvBy('semak'),i=pvBy('idea').sort((a,b)=>(a.created||0)-(b.created||0)),b=[...pvBy('buat'),...pvBy('giliran').sort((a,b)=>(a.ideaOk||0)-(b.ideaOk||0))],z=pvBy('siap').sort((a,b)=>(b.okAt||0)-(a.okAt||0)),del=pvBy('buang');
  const g=(k,t,h,L,none)=>`<p class="tpday pvg" id="pvg-${k}">${t} · ${L.length}</p><p class="meta pvh">${h}</p>${L.length?`<div class="list">${L.map(pvCard).join('')}</div>`:`<div class="empty">${none}</div>`}`;
  const nj='pov:idea';
  return head('One clip a week')+`<div class="pvst">${[['semak','To check',s],['idea','Ideas',i],['buat','Making',b],['siap','Ready',z]].map(([k,l,a])=>`<button type="button" class="${a.length&&(k==='semak'||k==='idea')?'on':''}" data-act="pvJump" data-id="${k}"><b>${a.length}</b>${l}</button>`).join('')}</div>`
    +g('semak','Check the final video','Waiting for you',s,'No videos waiting.')
    +g('idea','Ideas','Edit, approve or discard',i,'All ideas reviewed.')
    +`<div class="btns pvb">${jbOf(nj)?jbBtn(nj,'Opening session')+jbWait(nj):`<button class="btn sm" data-act="pvNew">Suggest new ideas</button>${pvLv('Low','Claude checks Insight and footage')}`}${jbErr(nj)?`<span class="pvq">${esc(jbErr(nj).m)}</span>`:''}</div>`
    +g('buat','Being made by Claude','Every Monday, one idea you approved',b,'Approve one idea to start.')
    +g('siap','Ready','In To Publish',z,'Nothing yet.')
    +(del.length?`<details class="pvdel"><summary>Idea dibuang · ${del.length}</summary>${del.map(d=>`<div class="pvdr"><span>${esc(d.t)}</span><button class="btn sm" data-act="pvBack" data-id="${esc(d.id)}">Restore</button></div>`).join('')}</details>`:'')};

const pvSet=(el,from,f,msg)=>{const d=get('pov',el.dataset.id);if(!d||!from.includes(d.st))return;save('pov',Object.assign({},d,f));if(msg)toast(msg)};
const pvFocus=()=>{render(true);const t=document.getElementById('pvta');t&&t.focus()};
const pvJob=(id,type,inp,lab)=>jobGo('pov:'+id,type,inp,{est:40,lab}).catch(e=>toast('Could not send: '+String(e&&e.message||e).slice(0,80)));
A.pvJump=el=>{const c=document.getElementById('pvg-'+el.dataset.id);c&&c.scrollIntoView({block:'start',behavior:'smooth'})};
A.pvE=el=>{ui.pvE={id:el.dataset.id};pvFocus()};
A.pvFix=el=>{ui.pvE={fix:el.dataset.id};pvFocus()};
A.pvX=()=>{ui.pvE=null;render(true)};
A.pvSave=el=>{const t=$('#pvta').value.trim();if(!t){toast('Line is empty. Write it first');return}ui.pvE=null;pvSet(el,['idea'],{t,q:''},'Line saved');render(true)};
A.pvOk=el=>pvSet(el,['idea'],{st:'giliran',ideaOk:Date.now()},'Idea approved, added to the queue');
A.pvDel=el=>pvSet(el,['idea'],{st:'buang'},'Idea discarded. You can restore it below');
A.pvBack=el=>pvSet(el,['giliran','buang'],{st:'idea'},'Back to Ideas');
A.pvNow=el=>{const d=get('pov',el.dataset.id);if(!d)return;confirmBox('Buat video "'+d.f+'" sekarang? Sesi Claude dibuka di Mac mini (guna token).',()=>pvJob(d.id,'pov_go',{id:d.id,mode:d.file?'fix':'build'},'Open Claude session'),'Yes, make it')};
A.pvSend=el=>{const n=$('#pvta').value.trim(),id=el.dataset.id;if(!n){toast('Write what should be fixed');return}ui.pvE=null;(ui.pvN=ui.pvN||{})[id]=n;   /* gagal hantar = nota kekal */
  pvJob(id,'pov_go',{id,mode:'fix',note:n},'Send to Claude')};
A.pvPass=el=>pvJob(el.dataset.id,'pov_ok',{id:el.dataset.id},'Copying to SIAP POST');
A.pvNew=()=>confirmBox('Minta Claude cadang idea POV baru? Ditambah sampai ada 3 idea (guna token).',()=>pvJob('idea','pov_go',{mode:'idea'},'Open Claude session'),'Yes, suggest');
JB_DONE.pov_go=k=>{if(ui.pvN)delete ui.pvN[k.slice(4)];toast('Claude session opened on the Mac mini')};
JB_DONE.pov_ok=()=>toast('Sent to To Publish. The video reaches Drive in a few minutes');
document.addEventListener('change',e=>{const i=e.target.closest&&e.target.closest('input[data-pvsong]');if(!i)return;const d=get('pov',i.dataset.pvsong);if(d&&(d.song||'')!==i.value.trim()){save('pov',Object.assign({},d,{song:i.value.trim()}),true);toast('Song link saved')}});

/* Kad Home, tepat di bawah kad YouTube (Mira 7 Dis: jangan besar di atas) */
function pvHomeCard(){if(!(S.pov||[]).length)return '';const s=pvBy('semak').length,i=pvBy('idea').length,q=pvBy('giliran').length,b=pvBy('buat')[0],n=pvWait();
  return `<button type="button" class="card glass ythome pvhome" data-act="go" data-id="pov">${n?`<span class="ytdot big" aria-hidden="true">${n}</span>`:''}<span class="yttag">POV</span><strong>${s?s+' video tunggu kau lulus':i?i+' idea untuk disemak':'Semua dah disemak'}</strong>
    <span class="ythst"><span><b>${s}</b>semak</span><span><b>${i}</b>idea</span><span><b>${q}</b>giliran</span></span>${b?`<em>Claude buat: ${esc(b.f)} · ${+b.pct||0}%</em>`:''}</button>`}
