/* ---------- PELAN BULAN CREATIVE ---------- */
const PL2_MONTH=['Januari','Februari','Mac','April','Mei','Jun','Julai','Ogos','September','Oktober','November','Disember'];
const PL2_DAY=['Ahd','Isn','Sel','Rab','Kha','Jum','Sab'];
const pl2Day=d=>new Date(d+'T00:00:00');
const pl2Shift=(m,n)=>{const d=pl2Day(m+'-01');d.setMonth(d.getMonth()+n);return ymd(d).slice(0,7)};
const pl2Next=()=>pl2Shift(ymd(new Date()).slice(0,7),1);
const pl2Name=m=>PL2_MONTH[Number(m.slice(5))-1];
const pl2Doc=m=>get('insight','plan-'+m);
const pl2Featured=()=>pl2Doc(pl2Next())||pl2Doc(ymd(new Date()).slice(0,7));
const pl2Ideas=d=>d?.ideas||[];
const pl2Counts=d=>{const ideas=pl2Ideas(d);return [ideas.filter(i=>i.st!=='buang').length,ideas.filter(i=>i.st==='ok').length,ideas.filter(i=>i.st==='semak').length]};
const pl2Date=d=>{const date=pl2Day(d);return isNaN(date)?'':PL2_DAY[date.getDay()]+' '+date.getDate()+' '+BULAN[date.getMonth()]};
const pl2Platform=i=>(i.plat||[]).map(p=>p.toUpperCase()).join(' ');
const pl2Key=(m,k)=>k?'plan_fix:'+m+':'+k:'plan_make:'+m;
const pl2Draft=(m,k)=>'pl2:'+m+':'+k;
const pl2Pending=new Set();
const pl2Progress=(at,est)=>at?Math.max(2,Math.min(95,Math.floor((Date.now()-at)/(est*10)))):2;

function pl2Button(act,id,label,style='',attrs=''){
  return `<button type="button" class="btn sm ${style}" data-act="${act}" data-id="${esc(id)}" ${attrs}>${label}</button>`;
}
const pl2Token=n=>` <span class="pl2-token" aria-label="Token ${n===2?'sederhana':'rendah'}" title="Token ${n===2?'sederhana':'rendah'}">${n===2?'●●':'●'}</span>`;

function pl2Running(m,i){
  const key=pl2Key(m,i?.k),label=i?'Menukar idea':'Membuat pelan';
  if(jbOf(key))return jbBtn(key,label)+jbWait(key);
  if(pl2Pending.has(key))return ldr('Menghantar',0);
  if(!i&&pl2Stale(m))return ldr('Ambil hasil terkini',96);
  const d=pl2Doc(m);
  if((i?i.fix==='jalan':d?.st==='jalan')&&!jbErr(key)){
    const at=Number(d?.at)||0;
    if(at&&Date.now()-at>40*60000)return '';
    const est=JOB_EST[i?'plan_fix':'plan_make'];
    return `<span class="pill" data-pl2-at="${at}" data-pl2-est="${est}"><i class="spin"></i>${esc(label)} <span>${pl2Progress(at,est)}%</span></span>`;
  }
  return '';
}
/* Codex semak 4 Dis: lepas hantar job, kunci sampai salinan dalam phone dah terima tulisan Mac mini (updated >= masa hantar),
   supaya ✓ / ✕ / tarikh tak simpan salinan lama dan padam hasil Claude. Had 45 minit. */
const PL2_SINCE={};
function pl2Stale(m){const t=PL2_SINCE[m];if(!t)return false;if(Date.now()-t>45*60000){delete PL2_SINCE[m];return false}
  const d=pl2Doc(m);if(d&&Number(d.updated)>=t&&d.st!=='jalan'&&!pl2Ideas(d).some(i=>i.fix==='jalan')){delete PL2_SINCE[m];return false}return true}
function pl2Locked(m){
  return pl2Stale(m)||!!pl2Running(m)||pl2Ideas(pl2Doc(m)).some(i=>pl2Running(m,i));
}
function pl2Retry(key,title,act,id,tokens){
  return jbFail(key,title,act,id).replace('Cuba lagi</button>','Cuba lagi'+pl2Token(tokens)+'</button>');
}
function pl2MakeControl(m,label,redo=false){
  const d=pl2Doc(m),key=pl2Key(m),retry=pl2Retry(key,'Pelan gagal','pl2Make',m,2);
  const running=pl2Running(m);
  if(running||retry)return running||retry;
  if(d?.st==='gagal'||d?.st==='jalan')return `<div class="kalwarn jbf"><b>Pelan belum siap</b><span>${esc(d.err||'Mac mini belum siapkan pelan.')}</span>${pl2Button('pl2Make',m,'Cuba lagi'+pl2Token(2),'','data-r="1"')}</div>`;
  return pl2Button(redo?'pl2Redo':'pl2Make',m,esc(label)+pl2Token(2),redo?'':'solid tab',pl2Locked(m)?'disabled':'');
}
function pl2InsightControl(){
  const d=pl2Featured(),next=pl2Next();
  return `<div class="pl2-surface pl2-actions">${d?pl2Button('pl2Open',d.month,'Buka pelan')+pl2Running(d.month):pl2MakeControl(next,'Buat pelan bulan depan')}</div>`;
}
function pl2Box(){
  const d=pl2Featured(),next=pl2Next();
  const [all,ok,review]=pl2Counts(d);
  return `<section class="card glass pl2-surface pl2-box">
    <b>Pelan Bulan${d?' · '+esc(pl2Name(d.month)):''}</b>
    ${d?`<div class="meta">${all} dicadang · ${ok} ✓ lulus · ${review} nak semak</div>`:''}
    <div class="pl2-actions">
      ${pl2Button('pl2Open',d?.month||next,'Buka pelan')}
      ${d&&d.month!==next?pl2Running(d.month):''}
      ${!pl2Doc(next)||pl2Doc(next).st!=='siap'||jbOf(pl2Key(next))||jbErr(pl2Key(next))?pl2MakeControl(next,'Buat pelan '+pl2Name(next)):''}
    </div>
  </section>`;
}
function pl2Home(){
  const d=pl2Featured();
  if(!d)return '';
  const review=pl2Counts(d)[2];
  return `<button type="button" class="hprow pl2-home" data-act="pl2Open" data-id="${esc(d.month)}">${review?'<i class="pl2-dot" aria-hidden="true"></i>':''}Pelan ${esc(pl2Name(d.month))} · ${review} idea nak semak</button>`;
}
function pl2Row(i){
  const status=i.st==='ok'?'✓ Lulus':'Semak';
  return `<button type="button" class="card glass pl2-row" data-act="pl2Idea" data-id="${esc(i.k)}">
    ${insMedia(i)}
    <span class="pl2-rowtext"><b>${esc(i.title)}</b><small>${esc([pl2Date(i.date),i.cat,pl2Platform(i)].filter(Boolean).join(' · '))}</small></span>
    <span class="pl2-status${i.st==='ok'?' pl2-ok':''}">${status}</span>
  </button>`;
}
const pl2Active=d=>pl2Ideas(d).filter(i=>i.st!=='buang').sort((a,b)=>a.date.localeCompare(b.date));
function pl2View(){
  const m=ui.pl2Month,d=pl2Doc(m),[all,ok,review]=pl2Counts(d),f=ui.pl2Filter||'all';
  const active=pl2Active(d).filter(i=>f==='all'||i.st===f),removed=pl2Ideas(d).filter(i=>i.st==='buang');
  const groups=new Map();
  for(const i of active){
    const week=Math.floor((Number(i.date.slice(-2))-1)/7)+1;
    const group=i.date.slice(0,7)+'-'+week;
    if(!groups.has(group))groups.set(group,[]);
    groups.get(group).push(i);
  }
  const locked=pl2Locked(m)?'disabled':'';
  return `<section class="pl2-surface pl2-screen">
    <div class="pl2-actions">${pl2Button('pl2Back','','‹ Creative')}</div>
    <h1>Pelan Creative</h1>
    <div class="pl2-nav">
      ${pl2Button('pl2Month',pl2Shift(m,-1),'‹','','aria-label="Bulan lepas"')}
      <h2>${esc(pl2Name(m))} ${esc(m.slice(0,4))}</h2>
      ${pl2Button('pl2Month',pl2Shift(m,1),'›','','aria-label="Bulan seterusnya"')}
    </div>
    <div class="pl2-stats">${[[all,'Dicadang'],[ok,'✓ Lulus'],[review,'Nak semak']].map(([n,l])=>`<div class="card glass"><b>${n}</b><span>${l}</span></div>`).join('')}</div>
    ${d?.dates?.length?`<div class="card glass pl2-dates"><b>Tarikh penting bulan ni</b><ul>${d.dates.map(x=>`<li>${esc(pl2Date(x.d))} · ${esc(x.l)}</li>`).join('')}</ul></div>`:''}
    ${d?.ideas?.length?`<div class="seg pl2-seg">${[['all','Semua'],['semak','Nak semak'],['ok','Lulus']].map(([k,l])=>`<button type="button" class="${f===k?'on':''}" aria-pressed="${f===k}" data-act="pl2Filter" data-id="${k}">${l}</button>`).join('')}</div>`:''}
    ${[...groups].map(([group,ideas])=>{
      const month=group.slice(0,7),w=Number(group.slice(8)),last=pl2Day(addDays(pl2Shift(month,1)+'-01',-1)).getDate();
      return `<div class="pl2-week"><p class="eyebrow">Minggu ${w} · ${7*w-6}–${Math.min(7*w,last)} ${esc(BULAN[Number(month.slice(5))-1])}</p>${ideas.map(pl2Row).join('')}</div>`;
    }).join('')||(!d?'<div class="empty">Belum ada pelan bulan ni.</div>':d.st==='siap'?'<div class="empty">Tiada idea dalam senarai ini.</div>':'')}
    ${removed.length?`<div>${pl2Button('pl2Removed','',removed.length+' dibuang','','aria-expanded="'+!!ui.pl2Removed+'"')}
      ${ui.pl2Removed?removed.map(i=>`<div class="card glass pl2-removed"><span>${esc(i.title)}</span>${pl2Button('pl2Restore',i.k,'Pulih','',locked)}</div>`).join(''):''}</div>`:''}
    <div class="pl2-actions">
      ${review?pl2Button('pl2All',m,'Lulus semua yang tinggal','solid tab',locked):''}
      ${pl2MakeControl(m,d?'Buat semula pelan':'Buat pelan '+pl2Name(m),!!d)}
    </div>
  </section>`;
}
function pl2Detail(){
  const m=ui.pl2Month,d=pl2Doc(m),active=pl2Active(d);
  const pos=active.findIndex(i=>i.k===ui.pl2Idea),i=active[pos];
  if(!i)return pl2View();
  const key=pl2Key(m,i.k),draft=pl2Draft(m,i.k),running=pl2Running(m,i);
  const locked=pl2Locked(m)?'disabled':'';
  return `<section class="pl2-surface pl2-screen">
    <div class="pl2-actions">${pl2Button('pl2List','','‹ Pelan Creative')}</div>
    <div class="pl2-nav">
      ${pl2Button('pl2Idea',active[pos-1]?.k||'','‹','',pos?'aria-label="Idea sebelum"':'aria-label="Idea sebelum" disabled')}
      <span class="meta">${pos+1} daripada ${active.length}</span>
      ${pl2Button('pl2Idea',active[pos+1]?.k||'','›','',pos+1<active.length?'aria-label="Idea seterusnya"':'aria-label="Idea seterusnya" disabled')}
    </div>
    <div class="pl2-tags">${insMedia(i)}<span class="pill">${esc(i.cat)}</span><span class="pill">@${esc(i.acc)}</span>${insPrio({rank:pl2Ideas(d).indexOf(i)+1,prio:i.prio})}</div>
    <div><h1>${esc(i.title)}</h1><p class="meta">${esc([pl2Date(i.date),pl2Platform(i)].filter(Boolean).join(' · '))}${i.st==='ok'?' · ✓ Lulus':''}</p></div>
    <div class="card glass pl2-note"><b>Kenapa (dari Insight)</b><p>${esc(i.why||'')}</p></div>
    <div class="card glass pl2-note"><b>Hook cadangan</b><p>${esc(i.hook||'')}</p><div class="pl2-tags">${(i.fmt||[]).map(x=>`<span class="insch">${esc(x)}</span>`).join('')}</div></div>
    <label class="f"><span>Tukar tarikh</span><input type="date" class="inp" data-pl2-date="${esc(i.k)}" value="${esc(i.date)}" ${locked}></label>
    ${i.st==='ok'?`<p class="meta">Dah lulus dan jadi kad dalam Shoot › Creative. Ubah tajuk / isi pada kad tu.</p>`:`<label class="f"><span>Nak tukar? Tulis sini</span><textarea class="inp" rows="2" data-draft="${esc(draft)}" placeholder="Nota untuk Claude" ${running?'disabled':''}>${esc(ui.draft[draft]??i.note??'')}</textarea></label>
    <div class="pl2-actions">${running||pl2Retry(key,'Idea gagal ditukar','pl2Fix',i.k,1)||pl2Button('pl2Fix',i.k,(i.fix==='jalan'?'Cuba lagi':'✎ Tukar')+pl2Token(1),'',locked)}</div>`}
    ${i.st==='ok'&&get('items',i.item)?'':`<div class="pl2-actions">${i.st==='ok'?'':pl2Button('pl2Drop',i.k,'✕ Buang','bad',locked)}
      ${pl2Button('pl2Approve',i.k,i.st==='ok'?'✓ Buat semula kad Shoot':'✓ Lulus','solid tab',locked)}</div>`}
  </section>`;
}

A.pl2Open=el=>{
  A.pl2Month(el,false);
  ui.shootTab='pelan';
  if(ui.view==='to-shoot'){render(true);window.scrollTo(0,0)}else go('to-shoot');
};
A.pl2Month=(el,draw=true)=>{ui.pl2Month=el.dataset.id;ui.pl2Filter='all';ui.pl2Idea='';ui.pl2Removed=false;if(draw)render(true)};
A.pl2Back=()=>{A.insGoCre();render(true)};
A.pl2Filter=el=>{ui.pl2Filter=el.dataset.id;render(true)};
A.pl2Removed=()=>{ui.pl2Removed=!ui.pl2Removed;render(true)};
A.pl2Idea=el=>{ui.pl2Idea=el.dataset.id;render(true);window.scrollTo(0,0)};
A.pl2List=()=>{ui.pl2Idea='';render(true);window.scrollTo(0,0)};

async function pl2Job(m,k,input){
  const key=pl2Key(m,k),type=k?'plan_fix':'plan_make',lab=k?'Claude sedang tukar idea':'Claude sedang buat pelan';
  if(pl2Locked(m))return;
  if(ui.jbErr)delete ui.jbErr[key];
  pl2Pending.add(key);render(true);
  try{const t=Date.now();await jobGo(key,type,input,{lab});PL2_SINCE[m]=t}
  catch(e){ui.jbErr=ui.jbErr||{};ui.jbErr[key]={m:String(e?.message||'Tak dapat hantar ke Mac mini').slice(0,160),type}}
  finally{pl2Pending.delete(key);render(true)}
}
function pl2Make(m){
  const slots=[],perDay=schedSlots().filter(s=>s.k==='C').length;
  for(let d=m+'-01';d.startsWith(m+'-');d=addDays(d,1)){
    for(let n=0;n<perDay;n++)slots.push(d);
  }
  /* tajuk creative sedia ada (idea, nak shoot, dah post) supaya Claude tak ulang */
  const avoid=S.items.filter(it=>!isJob(it)&&it.title&&!String(it.id||'').startsWith('pl-'+m+'-')).sort((a,b)=>(b.created||0)-(a.created||0)).slice(0,60).map(it=>String(it.title).slice(0,80));
  return pl2Job(m,'',{month:m,n:12,slots,avoid});
}
A.pl2Make=el=>pl2Make(el.dataset.id);
function pl2Confirm(msg,yes,label){
  confirmBox(msg,yes,label);
  $('#modal .btns').classList.add('pl2-surface');
}
A.pl2Redo=el=>{const m=el.dataset.id;pl2Confirm('Buat semula pelan? Idea yang dah lulus kekal.',()=>pl2Make(m),'Buat semula')};
A.pl2Fix=el=>{
  const month=ui.pl2Month,k=el.dataset.id,i=pl2Ideas(pl2Doc(month)).find(x=>x.k===k);
  if(!i)return;
  const note=String(ui.draft[pl2Draft(month,k)]??i.note??'').trim();
  if(!note){toast('Tulis nota dulu');return}
  return pl2Job(month,k,{month,k,note});
};
/* Studio tarik perubahan insight secara berkala melalui langganan sedia ada. */
JB_DONE.plan_make=()=>toast('Pelan Creative dah siap');
JB_DONE.plan_fix=key=>{const [,month,k]=key.split(':');delete ui.draft[pl2Draft(month,k)];toast('Idea dah ditukar')};

function pl2Change(m,keys,update){
  const d=pl2Doc(m);
  if(!d||pl2Locked(m))return;
  const ideas=pl2Ideas(d).map((i,index)=>keys.includes(i.k)?update(i,index):i);
  save('insight',Object.assign({},d,{ideas}));
}
function pl2Approve(m,keys){
  pl2Change(m,keys,(i,index)=>{
    /* semak = lulus biasa; ok tanpa kad = kad Shoot tak tersimpan / dipadam, buat semula */
    if(!(i.st==='semak'||(i.st==='ok'&&!get('items',i.item))))return i;
    const id=i.item||'pl-'+m+'-'+i.k;
    if(!get('items',id)){
      const now=Date.now(),today=ymd(new Date()),shoot=addDays(i.date,-PROD_SHOOT);
      save('items',{id,stage:'toshoot',kind:'creative',media:i.media,title:i.title,account:i.acc,details:i.hook,postDate:i.date,
        shootDate:shoot<today?today:shoot,ins:{rank:index+1,prio:i.prio,why:i.why,plat:i.plat,fmt:i.fmt,plan:m},
        created:now,stageAt:{toshoot:now},src:{type:'text',text:''}},true);
    }
    return Object.assign({},i,{st:'ok',item:id});
  });
}
A.pl2Approve=el=>pl2Approve(ui.pl2Month,[el.dataset.id]);
A.pl2All=el=>{
  const m=el.dataset.id;
  const keys=pl2Ideas(pl2Doc(m)).filter(i=>i.st==='semak').map(i=>i.k);
  if(keys.length)pl2Confirm('Lulus '+keys.length+' idea yang tinggal?',()=>pl2Approve(m,keys),'✓ Lulus semua');
};
A.pl2Drop=el=>{if(pl2Locked(ui.pl2Month))return;ui.pl2Idea='';pl2Change(ui.pl2Month,[el.dataset.id],i=>Object.assign({},i,{st:'buang'}))};
A.pl2Restore=el=>pl2Change(ui.pl2Month,[el.dataset.id],i=>Object.assign({},i,{st:i.item?'ok':'semak'}));
document.addEventListener('change',e=>{
  const el=e.target,k=el.dataset?.pl2Date;
  if(!k)return;
  if(!el.value){toast('Pilih tarikh');render(true);return}
  pl2Change(ui.pl2Month,[k],i=>{
    /* dah lulus: kad Shoot ikut tarikh baru (jadual produksi baca postDate) */
    const it=i.item&&get('items',i.item);
    if(it&&it.postDate!==el.value){const today=ymd(new Date()),sh=addDays(el.value,-PROD_SHOOT);save('items',Object.assign({},it,{postDate:el.value,shootDate:sh<today?today:sh}),true)}
    return Object.assign({},i,{date:el.value})});
});

/* keluar dari Shoot = skrin pelan ditutup, supaya tab Shoot buka Jobs / Creative macam biasa */
addEventListener('hashchange',()=>{if(location.hash!=='#to-shoot'&&ui.shootTab==='pelan'){ui.shootTab='creative';ui.pl2Idea=''}});
setInterval(()=>{
  if(document.visibilityState!=='visible')return;
  for(const meter of document.querySelectorAll('[data-pl2-at]')){
    const at=Number(meter.dataset.pl2At);
    if(at&&Date.now()-at>40*60000){render();break}
    meter.lastElementChild.textContent=pl2Progress(at,Number(meter.dataset.pl2Est))+'%';
  }
},4000);
