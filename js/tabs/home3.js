/* ---------- HOME 3 KAD SWIPE (19 Dis 2026, Mira lulus lakaran Trvsoy2DzdgDEYjZiLuV2M: "Boleh bina") ----------
   Di atas Tracker: TO DO · TO SHOOT · RECORD VO, kad panjang di-swipe ke kiri (gaya Overview To Post). 0 token.
   3 butang atas = sticker sahaja (tiada kotak, tiada label). Butang dalam baris = sticker bertulisan (HM_STK + H3_STK).
   TRACKER TAK DISENTUH (Mira): kad ni hanya MEMBACA hmTrRows() / todoRows() / voPending() / sgIdeaL(); tiada data baru kecuali
   items.hmHide (idea ✕ Not now: hilang dari kad ni sahaja, kekal dalam tab Ideas). Delete idea = tanya dulu.
   Sticker belum ada (Check / Approve / Open) = tulisan biasa sampai Codex lukis + Mira lulus. */
const H3_STK={'Shoot':'t-to-shoot','Record VO':'t-vo','Upload VO':'t-upload-vo'};
const h3Stk=b=>(typeof HM_STK!=='undefined'&&HM_STK[b])||H3_STK[b]||'';
const h3At=(act,d)=>`data-act="${esc(act)}"`+Object.entries(d||{}).filter(([k])=>k!=='one').map(([k,v])=>` data-${k}="${esc(v)}"`).join('');
const h3Ago=t=>t>1e12?Math.floor((Date.now()-t)/864e5):0;
const h3Bt=b=>{const im=h3Stk(b);return im?`<img class="hsb" src="img/nav/${im}.webp" alt="${esc(b)}">`:b?`<em>${esc(b)}</em>`:'<i class="hgo" aria-hidden="true">›</i>'};
/* satu baris: gambar · nama · satu ayat · sticker. o = {nm,sub,late,key,fd,cv,bt,at} (at = atribut data-act siap) */
const h3Row=o=>`<button type="button" class="htr h3r" ${o.at}>${hmPic(o.key,o.fd,o.cv)}<span class="tx"><b>${esc(o.nm)}</b><small${o.late?' class="late"':''}>${esc(o.sub||'')}</small></span>${h3Bt(o.bt)}</button>`;
/* gambar kecil baris bukan projek = sticker tab berkenaan */
const h3Cv=(r,L)=>{const a=r.act,k=a==='todoGo'?((L[+r.d.id])||{}).k:'',id=(r.d||{}).id;
  return a==='ytHome'||a==='tdYtLong'?'s-youtube':id==='pov'?'s-pov':id==='aied'||k==='ai'?'s-aied':a==='tsHome'?'s-tests':/^tr/.test(a)?'post':a==='pp2StGo'||k==='storyap'?'photo':a==='teSeg'?'video':k==='proj'?'jobs':k==='shoot'?'shoot':k==='pov'?'s-pov':'home'};
function h3Data(L,R,T){const m=rmScope();if(m.h3)return m.h3;const E=new Map(hmTry(()=>teRowsAll(),[]).map(r=>[r.key,r])),td=ymd(nowMY());
  const todo={late:[],me:[],idle:[]},shoot={miss:[],up:[],ideas:[]},vo=[];
  /* projek yang tunggu Mira (dari Tracker, dibaca sahaja) */
  T.me.forEach(o=>{if(o.act==='hmTrVo')return;const r=E.get(o.key),e=r&&r.ed,x=Object.assign({},o),stuck=/stuck \d+ days/.test(o.sub||'');
    x.sub=String(o.sub||'').replace(/Session closed · continue/i,'Paused, waiting for next step');
    if(/shoot needed/i.test(o.sub||'')){x.bt='Shoot';x.late=stuck;x.at=h3At('hmTrGo',{id:o.id});shoot.miss.push(x);return}
    const d=h3Ago(e&&(e.updated||0));if(d>=2&&!stuck)x.sub+=' · waiting '+d+' days';
    /* Check draft / Check storyboard: terus ke Editor bila link betul ada, kalau tak = baris projek */
    const u=String((e&&e.url)||''),dr=x.bt==='Check draft'&&/[?&]v=/.test(u)&&!hmTry(()=>edPwFin(u),false),sb=x.bt==='Check storyboard'&&/[?&]sb=/.test(u);
    x.at=dr||sb?h3At('edGo',{u,n:o.nm}):h3At('hmTrGo',{id:o.id});(d>=7?todo.late:todo.me).push(Object.assign(x,{late:d>=7}))});
  /* baris Your turn bukan posting (todoRows, dibaca sahaja) */
  R.forEach(r=>{if(r.act==='vsHome')return;const t=String(r.t||''),late=/late|decide/.test(r.r||'');
    if(r.act==='tsHome'){const n=hmTry(()=>tsAll().filter(tsDue).length,0);if(!n)return;todo.me.push({nm:n+' test report'+(n>1?'s':'')+' due',sub:'your answer needed',cv:'s-tests',bt:'Check',at:h3At('tsHome')});return}
    const bt=/to approve/i.test(t)?'Approve':/to check|to fix|ready to read|^Video AI|^Check /i.test(t)?'Check':/CapCut/i.test(t)||r.r==='CapCut'?'CapCut · Mac':'Open';
    (late?todo.late:todo.me).push({nm:t,sub:late?r.r:(r.r==='today'?'today':r.r||''),late,cv:h3Cv(r,L),bt,at:h3At(r.act,r.d)})});
  /* projek ada footage, belum mula */
  T.idle.filter(o=>o.q).forEach(o=>todo.idle.push(Object.assign({},o,{at:h3At(o.act,{id:o.id})})));
  /* TO SHOOT: kad Shoot tanpa footage, ikut tarikh; lepas tarikh = lewat */
  T.idle.filter(o=>!o.q).forEach(o=>{const it=get('items',o.id)||{},d=/^\d{4}-\d\d-\d\d$/.test(it.shootDate||'')?it.shootDate:'',n=d?daysTo(d):null;
    shoot.up.push({nm:o.nm,sub:d?(n<0?'planned '+hcDay(d)+' · '+(-n)+' day'+(n<-1?'s':'')+' late':n===0?'shoot today':'shoot '+hcDay(d)):'no date yet',late:d&&n<=0,cv:'shoot',bt:'Shoot',at:h3At('sgAt',{id:o.id}),d:d||'9'})});
  /* idea berbintang (⭐ = nak shoot, tiada footage) = Upcoming juga */
  hmTry(()=>{const has=new Set(T.idle.filter(o=>!o.q).map(o=>o.id));sgIdeaL().filter(x=>x.star&&!x.wait&&!has.has(x.it.id)).forEach(x=>{const it=x.it,d=/^\d{4}-\d\d-\d\d$/.test(it.shootDate||'')?it.shootDate:'',n=d?daysTo(d):null;
    shoot.up.push({nm:it.title||'Untitled',sub:d?(n<0?'planned '+hcDay(d)+' · '+(-n)+' day'+(n<-1?'s':'')+' late':n===0?'shoot today':'shoot '+hcDay(d)):'no date yet',late:d&&n<=0,cv:'shoot',bt:'Shoot',at:h3At('sgAt',{id:it.id}),d:d||'9'})})});
  shoot.up.sort((a,b)=>a.d.localeCompare(b.d));
  hmTry(()=>{const n=(abShootList()||[]).length;if(n)shoot.up.push({nm:'Video AI · '+n+' product'+(n>1?'s':'')+' to shoot',sub:'same 8 shots for every product',cv:'s-aied',bt:'Shoot',at:h3At('go',{id:'aied'})})});
  hmTry(()=>{shoot.ideas=sgIdeaL().filter(x=>!x.star&&!x.wait&&!x.it.hmHide).map(x=>x.it)});
  /* RECORD VO: memo disimpan belum Done dulu, kemudian semua VO belum rekod */
  hmTry(()=>vsHoldAll().forEach(x=>vo.push({nm:vsNm(x.id),sub:'VO saved · press Done',late:1,cv:'vo',bt:'Upload VO',at:h3At('vsHome')})));
  hmTry(()=>voPending().forEach(d=>{const au=voFolderAud(d).length,pts=(d.points||[]).length;
    vo.push({nm:voName(d),sub:au?'VO is in the folder':pts?'script ready · not recorded':'not recorded',key:(d.folder||'')+'/'+(d.sub||''),fd:hmTry(()=>voClips(d),null),cv:'vo',bt:'Record VO',at:h3At('hmTrVo',{id:d.id})})}));
  return m.h3={todo,shoot,vo}}
/* baris idea: tekan = buka idea · sticker TO SHOOT = tanda nak shoot · ✕ = Not now / Delete */
const h3Idea=it=>{const id=esc(it.id),x=ui.h3x===it.id;
  return `<div class="htr h3r h3i${x?' x':''}"><button type="button" class="h3m" data-act="sgAt" data-id="${id}">${hmPic('',null,'s-ideas')}<span class="tx"><b>${esc(it.title||'Untitled')}</b><small>${x?'Hide it from this card, or delete it?':'idea'}</small></span></button>
    ${x?`<button type="button" class="h3t" data-act="h3Hide" data-id="${id}">Not now</button><button type="button" class="h3t bad" data-act="h3Del" data-id="${id}">Delete</button><button type="button" class="h3x" data-act="h3X" data-id="${id}" aria-label="Cancel">‹</button>`
      :`<button type="button" class="h3s" data-act="sgStar" data-id="${id}" aria-label="Add to To shoot"><img class="hsb" src="img/nav/t-to-shoot.webp" alt="To shoot"></button><button type="button" class="h3x" data-act="h3X" data-id="${id}" aria-label="Not now or delete">✕</button>`}</div>`};
A.h3X=el=>{ui.h3x=ui.h3x===el.dataset.id?'':el.dataset.id;render(true)};
A.h3Hide=el=>{const it=get('items',el.dataset.id);if(!it)return;ui.h3x='';save('items',Object.assign({},it,{hmHide:Date.now()}));toast('Hidden here. Still in Ideas')};
A.h3Del=el=>{const id=el.dataset.id,it=get('items',id);if(!it)return;confirmBox('Delete idea "'+String(it.title||'Untitled').slice(0,60)+'"? This cannot be undone.',()=>{ui.h3x='';del('items',id);toast('Idea deleted')},'Delete')};
function hm3(L,R,T){const D=hmTry(()=>h3Data(L,R,T),null);if(!D)return '';const {todo,shoot,vo}=D,O=ui.hmO||{},done=L.filter(o=>o.done);
  const nT=todo.late.length+todo.me.length+todo.idle.length,nS=shoot.miss.length+shoot.up.length,nV=vo.length;
  const hot=[todo.late.length||R.some(r=>r.c==='r'&&r.act!=='vsHome')||todo.me.some(o=>/draft|storyboard|answer/i.test(o.bt||'')),shoot.miss.length||shoot.up.some(o=>o.late),vo.some(o=>o.late)];
  /* kad yang ada benda lewat dibuka dulu (sekali; selepas tu ikut swipe Mira) */
  if(ui.h3pg==null)ui.h3pg=todo.late.length?0:hot[1]&&!hot[0]?1:0;
  const pg=[0,1,2].includes(ui.h3pg)?ui.h3pg:0,sec=(t,X)=>X.length?`<p class="tndn">${t}</p>`+X.map(h3Row).join(''):'';
  const cut=(X,k,mx,f)=>{const all=!!O[k]||X.length<=mx;return (all?X:X.slice(0,mx)).map(f).join('')+(X.length>mx?`<button type="button" class="htr more" data-act="hmFold" data-id="${k}">${all?'Show less':'+'+(X.length-mx)+' more'}</button>`:'')};
  const tab=(i,im,l,n)=>`<button type="button" class="h3tb${hot[i]?' hot':''}" data-act="h3Pg" data-id="${i}" aria-pressed="${pg===i}" aria-label="${l}${n?', '+n:''}"><img src="img/nav/${im}.webp" alt="">${n?`<u>${n}</u>`:''}</button>`;
  const card=(t,n,note,body,empty)=>`<article class="h3c glass"><header><b>${t}</b>${n?`<u>${n}</u>`:''}<small>${note}</small></header>${n||body?body:''}${n?'':`<p class="h3e">${empty}</p>`}</article>`;
  const cTodo=card('To do',nT,'needs you',sec('Late',todo.late)+sec(todo.late.length?'Needs you':'',todo.me).replace('<p class="tndn"></p>','')+(todo.idle.length?`<p class="tndn">Not started · footage is in</p>`+cut(todo.idle,'h3I',3,h3Row):'')
    +(done.length?`<button type="button" class="htr more dn" data-act="hmFold" data-id="h3D">✓ Done today · ${done.length}</button>${O.h3D?done.map(o=>`<div class="tnr dn"><i aria-hidden="true">${IC.check}</i><span>${esc(tdEn(o.title))}</span></div>`).join(''):''}`:''),'Nothing waits for you ♡');
  const cShoot=card('To shoot',nS,'footage',sec('Footage missing · video is stuck',shoot.miss)+sec('Upcoming',shoot.up)+(shoot.ideas.length?`<p class="tndn">Ideas · ${shoot.ideas.length}</p>`+cut(shoot.ideas,'h3Id',3,h3Idea):''),'Nothing to shoot ♡');
  const cVo=card('Record VO',nV,'to record',vo.map(h3Row).join(''),'Nothing to record ♡');
  return `<div class="h3"><div class="h3tabs" role="group" aria-label="To do, To shoot, Record VO">${tab(0,'t-todo','To do',nT)}${tab(1,'t-to-shoot','To shoot',nS)}${tab(2,'t-vo','Record VO',nV)}</div>
    <div class="h3sw" id="h3sw">${cTodo}${cShoot}${cVo}</div></div>`}
/* tekan sticker = lompat ke kad; swipe = sticker menyala ikut kad; kad diingat (ui.h3pg) bila skrin dilukis semula */
let h3Lock=0;
const h3Left=(sc,i)=>{const c=sc.children[i];return c?c.offsetLeft-sc.children[0].offsetLeft:0};
const h3Mark=i=>document.querySelectorAll('.h3tb').forEach((b,j)=>b.setAttribute('aria-pressed',j===i?'true':'false'));
A.h3Pg=el=>{const i=+el.dataset.id,sc=document.getElementById('h3sw');ui.h3pg=i;h3Mark(i);h3Lock=Date.now()+700;if(sc)sc.scrollTo({left:h3Left(sc,i),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})};
document.addEventListener('scroll',e=>{const sc=e.target;if(!sc||sc.id!=='h3sw'||Date.now()<h3Lock)return;let i=0,b=1e9;[...sc.children].forEach((c,j)=>{const d=Math.abs(h3Left(sc,j)-sc.scrollLeft);if(d<b){b=d;i=j}});
  if(sc.scrollLeft+sc.clientWidth>=sc.scrollWidth-4)i=sc.children.length-1;if(i!==ui.h3pg){ui.h3pg=i;h3Mark(i)}},true);
{const prev=AFTER.home;AFTER.home=()=>{prev&&prev();const sc=document.getElementById('h3sw');if(sc&&ui.h3pg){h3Lock=Date.now()+300;sc.scrollLeft=h3Left(sc,ui.h3pg)}}}
