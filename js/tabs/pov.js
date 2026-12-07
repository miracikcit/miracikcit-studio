/* ---------- POV (7 Dis 2026, Mira lulus lakaran https://claude.ai/artifact/VPWeKwF1x3RJt5QQy7rms4; kad Home di bawah YouTube, bukan atas) ----------
   Klip POV mingguan: koleksi `pov`, st idea → giliran → buat → semak → siap | buang. TIADA Editor.
   Job: pov_go (sesi Claude, Opus M) dan pov_ok (final ke 00. SIAP POST + Sheet NON PRODUCT, 0 token). Enjin: mac-mini/pov.py; jadual mingguan = quick(). */
/* Mira 7 Dis: guna Low / Medium / High, bukan angka token atau kos */
const pvLv=(l,n)=>`<span class="pvlv ${l.toLowerCase()}" title="${n}"><i></i><i></i><i></i>Guna Claude: ${l}</span>`;
const pvBy=(...s)=>(S.pov||[]).filter(d=>s.includes(d.st));
const pvWait=()=>pvBy('semak').length+pvBy('idea').length;
const pvView=d=>'https://drive.google.com/file/d/'+encodeURIComponent(d.drive)+'/view';
const pvTh=d=>d.drive?`<a class="pvth" href="${esc(pvView(d))}" target="_blank" rel="noopener" aria-label="Tengok video ${esc(d.f)}"><img src="https://drive.google.com/thumbnail?id=${encodeURIComponent(d.drive)}&sz=w480" alt="" loading="lazy" onerror="this.remove()"><i>▶</i></a>`:'';
const pvLink=d=>`<input class="inp pvsong" data-pvsong="${esc(d.id)}" value="${esc(d.song||'')}" placeholder="Link lagu trending (kalau ada)" aria-label="Link lagu">${/^https?:\/\//i.test(d.song||'')?`<a class="btn sm" href="${esc(d.song)}" target="_blank" rel="noopener">Buka lagu</a>`:''}`;
/* Lagu trending (7 Dis 2026, Mira: "aku malas pilih", "cari di TikTok dan IG sebab aku post situ"): mac-mini/lagu.py pilih 3 IG + 3 TikTok, satu ditunjuk setiap tempat. */
const PVPL={ig:['Instagram','songI',/^https:\/\/www\.instagram\.com\/reels\/audio\/\d+\/$/],tt:['TikTok','songT',/^https:\/\/www\.tiktok\.com\/music\/[\w%.-]*\d+$/]};
const pvOf=(d,p)=>(d.songs||[]).filter(s=>(s.pl||'ig')===p);
const pvCur=d=>(d.songs||[]).length;
function pvRow(d,p){const [n,k,re]=PVPL[p],L=pvOf(d,p);if(!L.length)return '';const s=L[(+d[k]||0)%L.length],nm=s.t+' '+String(s.a||'').split(',')[0];
  return `<div class="pvlg"><div class="pvlt">${/^https:\/\/[\w.-]+\.mzstatic\.com\//.test(s.img||'')?`<img src="${esc(s.img)}" alt="" loading="lazy">`:''}<div><b>${esc(s.t)}</b><span class="meta">${esc(s.a)} · ${esc(s.src)}</span><span class="meta">${esc(s.why)}</span></div>${/^https:\/\/audio-ssl\.itunes\.apple\.com\//.test(s.p||'')?`<button type="button" class="btn pvply" data-act="pvPlay" data-x="${esc(s.p)}" aria-label="Dengar ${esc(s.t)}">${pvAu.u===s.p?'■':'▶'}</button>`:''}</div>
    <div class="btns pvb">${re.test(s.u||'')?`<a class="btn solid" href="${esc(s.u)}" target="_blank" rel="noopener">Buka di ${n}</a>`:`<button class="btn solid" data-act="copy" data-x="${esc(nm)}">Copy nama lagu</button>`}${L.length>1?`<button class="btn" data-act="pvNext" data-id="${esc(d.id)}" data-x="${p}">Lagu lain</button>`:''}</div></div>`}
function pvSong(d){const jk='pov:lagu-'+d.id;return pvCur(d)?pvRow(d,'ig')+pvRow(d,'tt')+pvLg(d,jk):d.st==='giliran'||d.song?pvLink(d):pvLg(d,jk)}
const pvLg=(d,jk)=>`<div class="btns pvb">${jbOf(jk)?jbBtn(jk,'Cari lagu')+jbWait(jk):`<button class="btn sm" data-act="pvLagu" data-id="${esc(d.id)}">${(d.songs||[]).length?'Cari lagu baru':'Pilihkan lagu'}</button>${pvLv('Low','Claude pilih dari carta hari ni')}`}</div>${jbErr(jk)?`<p class="pvq">${esc(jbErr(jk).m)}</p>`:''}`;
const pvAu={a:null,u:''};
const pvStop=()=>{if(pvAu.a)pvAu.a.pause();pvAu.u='';document.querySelectorAll('.pvply').forEach(b=>b.textContent='▶')};
A.pvPlay=el=>{const u=el.dataset.x,same=pvAu.u===u;pvStop();if(same)return;const a=pvAu.a=pvAu.a||new Audio();a.onended=pvStop;a.src=u;pvAu.u=u;el.textContent='■';a.play().catch(()=>{if(pvAu.u===u){pvStop();toast('Pratonton tak dapat dimainkan')}})};
A.pvNext=el=>{const d=get('pov',el.dataset.id),p=PVPL[el.dataset.x];if(!d||!p)return;const n=pvOf(d,el.dataset.x).length;if(!n)return;pvStop();save('pov',Object.assign({},d,{[p[1]]:((+d[p[1]]||0)+1)%n}))};
A.pvLagu=el=>{pvStop();jobGo('pov:lagu-'+el.dataset.id,'pov_go',{id:el.dataset.id,mode:'lagu'},{est:40,lab:'Cari lagu trending'}).catch(e=>toast('Tak dapat hantar: '+String(e&&e.message||e).slice(0,80)))};
/* To Publish: lagu untuk baris Sheet video POV */
const pvRowSong=r=>{if(r.tab!=='NON')return '';const d=(S.pov||[]).find(x=>x.st==='siap'&&+x.row===+r.row&&nrm(r.group&&r.group.name||'').startsWith(nrm('POV '+x.f)));return d&&pvCur(d)?pvSong(d):''};
const pvEd=(d,lab,val,ph,act,btn,t)=>`<label class="meta" for="pvta">${lab}</label><textarea class="inp" id="pvta" placeholder="${ph}">${esc(val)}</textarea><div class="btns pvb"><button class="btn solid" data-act="${act}" data-id="${esc(d.id)}">${btn}</button><button class="btn" data-act="pvX">Batal</button>${t||''}</div>`;

function pvCard(d){const x=esc(d.id),e=ui.pvE||{},jk='pov:'+d.id;let b='';
  const top=`<h3>${esc(d.t)}</h3><div class="meta">Footage: ${esc(d.f)}</div>`;
  const b1=(a,l,c)=>`<button class="btn ${c||''}" data-act="${a}" data-id="${x}">${l}</button>`;
  if(d.st==='idea')b=e.id===d.id?pvEd(d,'Ayat atas video',d.t,'','pvSave','Simpan'):top+(d.q?`<p class="pvq">${esc(d.q)}</p>`:'')+`<div class="btns pvb">${b1('pvOk','Lulus','solid')}${b1('pvE','Ubah')}${b1('pvDel','Buang')}</div>`;
  else if(d.st==='giliran')b=top+`<div class="meta">Menunggu giliran minggu dia</div>${pvSong(d)}<div class="btns pvb">${jbOf(jk)?jbBtn(jk,'Buka sesi')+jbWait(jk):b1('pvNow','Buat sekarang')+b1('pvBack','Tarik balik')+pvLv('High','Claude pilih klip dan render final')}</div>`;
  else if(d.st==='buat'){const old=Date.now()-(d.updated||0)>45*60000;
    b=top+`<div class="meta">${d.note?'Claude baiki: '+esc(d.note)+' · ':''}${esc(d.status||'Claude sedang buat')} · ${+d.pct||0}%</div><div class="pvbar"><i style="width:${Math.max(2,Math.min(100,+d.pct||0))}%"></i></div>${old?'<p class="pvq">Tiada berita lebih 45 minit. Buka chat, atau buka sesi semula.</p>':''}<div class="btns pvb">${d.chat?`<a class="btn sm" href="${esc(d.chat)}" target="_blank" rel="noopener">Buka chat Claude</a>`:''}${old&&!jbOf(jk)?b1('pvNow','Buka sesi semula'):jbBtn(jk,'Buka sesi')}</div>`}
  else if(d.st==='semak')b=`<div class="pvv">${pvTh(d)}<div>${top}${d.drive?`<a class="btn sm pvplay" href="${esc(pvView(d))}" target="_blank" rel="noopener">Tengok video</a>`:''}</div></div>`
    +(e.fix===d.id?pvEd(d,'Apa nak dibaiki?',(ui.pvN||{})[d.id]||'','Contoh: tukar klip kedua, teks turun sikit','pvSend','Hantar ke Claude',pvLv('Medium','Claude baiki dan render semula'))
      :`${pvSong(d)}<div class="btns pvb">${jbOf(jk)?jbBtn(jk,'Hantar')+jbWait(jk):b1('pvPass','Lulus, hantar ke To Publish','solid')+b1('pvFix','Minta baiki')}</div>`);
  else if(d.st==='siap')b=top+`<div class="meta">${esc(d.final||'')}</div>`+pvSong(d);
  const er=jbErr(jk);
  return `<div class="card glass pvc" id="pv-${x}">${b}${er?`<div class="kalwarn jbf"><b>Tak berjaya</b><span>${esc(er.m)}</span></div>`:''}</div>`}

V.pov=()=>{const s=pvBy('semak'),i=pvBy('idea').sort((a,b)=>(a.created||0)-(b.created||0)),b=[...pvBy('buat'),...pvBy('giliran').sort((a,b)=>(a.ideaOk||0)-(b.ideaOk||0))],z=pvBy('siap').sort((a,b)=>(b.okAt||0)-(a.okAt||0)),del=pvBy('buang');
  const g=(k,t,h,L,none)=>`<p class="tpday pvg" id="pvg-${k}">${t} · ${L.length}</p><p class="meta pvh">${h}</p>${L.length?`<div class="list">${L.map(pvCard).join('')}</div>`:`<div class="empty">${none}</div>`}`;
  const nj='pov:idea';
  return head('Satu klip seminggu')+`<div class="pvst">${[['semak','Semak',s],['idea','Idea',i],['buat','Dibuat',b],['siap','Siap',z]].map(([k,l,a])=>`<button type="button" class="${a.length&&(k==='semak'||k==='idea')?'on':''}" data-act="pvJump" data-id="${k}"><b>${a.length}</b>${l}</button>`).join('')}</div>`
    +g('semak','Semak hasil akhir','Tunggu kau',s,'Tiada video menunggu.')
    +g('idea','Idea','Ubah, lulus atau buang',i,'Semua idea dah disemak.')
    +`<div class="btns pvb">${jbOf(nj)?jbBtn(nj,'Buka sesi')+jbWait(nj):`<button class="btn sm" data-act="pvNew">Cadang idea baru</button>${pvLv('Low','Claude semak Insight dan footage')}`}${jbErr(nj)?`<span class="pvq">${esc(jbErr(nj).m)}</span>`:''}</div>`
    +g('buat','Dibuat Claude','Setiap Isnin, satu idea yang kau lulus',b,'Lulus satu idea untuk mula.')
    +g('siap','Siap','Dalam To Publish',z,'Belum ada.')
    +(del.length?`<details class="pvdel"><summary>Idea dibuang · ${del.length}</summary>${del.map(d=>`<div class="pvdr"><span>${esc(d.t)}</span><button class="btn sm" data-act="pvBack" data-id="${esc(d.id)}">Pulih</button></div>`).join('')}</details>`:'')};

const pvSet=(el,from,f,msg)=>{const d=get('pov',el.dataset.id);if(!d||!from.includes(d.st))return;save('pov',Object.assign({},d,f));if(msg)toast(msg)};
const pvFocus=()=>{render(true);const t=document.getElementById('pvta');t&&t.focus()};
const pvJob=(id,type,inp,lab)=>jobGo('pov:'+id,type,inp,{est:40,lab}).catch(e=>toast('Tak dapat hantar: '+String(e&&e.message||e).slice(0,80)));
A.pvJump=el=>{const c=document.getElementById('pvg-'+el.dataset.id);c&&c.scrollIntoView({block:'start',behavior:'smooth'})};
A.pvE=el=>{ui.pvE={id:el.dataset.id};pvFocus()};
A.pvFix=el=>{ui.pvE={fix:el.dataset.id};pvFocus()};
A.pvX=()=>{ui.pvE=null;render(true)};
A.pvSave=el=>{const t=$('#pvta').value.trim();if(!t){toast('Ayat kosong, tulis dulu');return}ui.pvE=null;pvSet(el,['idea'],{t,q:''},'Ayat disimpan');render(true)};
A.pvOk=el=>pvSet(el,['idea'],{st:'giliran',ideaOk:Date.now()},'Idea lulus, masuk giliran');
A.pvDel=el=>pvSet(el,['idea'],{st:'buang'},'Idea dibuang. Boleh pulih di bawah');
A.pvBack=el=>pvSet(el,['giliran','buang'],{st:'idea'},'Balik ke Idea');
A.pvNow=el=>{const d=get('pov',el.dataset.id);if(!d)return;confirmBox('Buat video "'+d.f+'" sekarang? Sesi Claude dibuka di Mac mini (guna token).',()=>pvJob(d.id,'pov_go',{id:d.id,mode:d.file?'fix':'build'},'Buka sesi Claude'),'Ya, buat')};
A.pvSend=el=>{const n=$('#pvta').value.trim(),id=el.dataset.id;if(!n){toast('Tulis apa nak dibaiki');return}ui.pvE=null;(ui.pvN=ui.pvN||{})[id]=n;   /* gagal hantar = nota kekal */
  pvJob(id,'pov_go',{id,mode:'fix',note:n},'Hantar ke Claude')};
A.pvPass=el=>pvJob(el.dataset.id,'pov_ok',{id:el.dataset.id},'Salin ke SIAP POST');
A.pvNew=()=>confirmBox('Minta Claude cadang idea POV baru? Ditambah sampai ada 3 idea (guna token).',()=>pvJob('idea','pov_go',{mode:'idea'},'Buka sesi Claude'),'Ya, cadang');
JB_DONE.pov_go=k=>{if(k.startsWith('pov:lagu-')){toast('Lagu dah dipilih');return}if(ui.pvN)delete ui.pvN[k.slice(4)];toast('Sesi Claude dibuka di Mac mini')};
JB_DONE.pov_ok=()=>toast('Masuk To Publish. Video naik ke Drive dalam beberapa minit');
document.addEventListener('change',e=>{const i=e.target.closest&&e.target.closest('input[data-pvsong]');if(!i)return;const d=get('pov',i.dataset.pvsong);if(d&&(d.song||'')!==i.value.trim()){save('pov',Object.assign({},d,{song:i.value.trim()}),true);toast('Link lagu disimpan')}});

/* Kad Home, tepat di bawah kad YouTube (Mira 7 Dis: jangan besar di atas) */
function pvHomeCard(){if(!(S.pov||[]).length)return '';const s=pvBy('semak').length,i=pvBy('idea').length,q=pvBy('giliran').length,b=pvBy('buat')[0],n=pvWait();
  return `<button type="button" class="card glass ythome pvhome" data-act="go" data-id="pov">${n?`<span class="ytdot big" aria-hidden="true">${n}</span>`:''}<span class="yttag">POV</span><strong>${s?s+' video tunggu kau lulus':i?i+' idea untuk disemak':'Semua dah disemak'}</strong>
    <span class="ythst"><span><b>${s}</b>semak</span><span><b>${i}</b>idea</span><span><b>${q}</b>giliran</span></span>${b?`<em>Claude buat: ${esc(b.f)} · ${+b.pct||0}%</em>`:''}</button>`}
