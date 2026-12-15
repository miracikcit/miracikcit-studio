/* ---------- Jadual Posting (24 Nov 2026) ----------
   Sehari (8 Dis 2026): @miracikcit 3 jualan + 1 creative, @miracikcitjuga 4 jualan. Slot dalam settings/main.sched.slots (boleh ubah).
   Peraturan: video berlainan setiap akaun (satu baris Sheet = satu video), produk sama berselang hari,
   satu produk sekali sehari setiap akaun, creative hanya @miracikcit, produk ikut deadline sample (postBy) dulu.
   Status Sheet: Auto (app pilih) | Tetap (Mira ubah manual) | Scheduled (dah schedule) | Excluded (post cepat, tak dikira) | Posted.
   0 token: semua kiraan dalam app. */
const SCHED_ACC=['miracikcit','miracikcitjuga'];
/* 29 Nov 2026 (Mira, Imbang Dua Akaun): Creative/Tips naik sikit-sikit ke matlamat 70% @miracikcit.
   8 Dis 2026 (Mira, ganti 70/30): Creative @miracikcit SAHAJA (2 creative + 3 jualan), @miracikcitjuga hard sell sahaja (4 jualan). Bilangan post sehari kekal 9.
   Slot creative kosong (tiada stok creative) boleh diisi video jualan akaun yang sama, supaya tiada slot terbiar. */
/* 8 Dis 2026 (Mira lulus lakaran https://claude.ai/artifact/JjNJFNEPeEFsMBPtcFjw2P, ganti 9 post sehari): 4 + 4, masa sama.
   10 Dis 2026 (Mira): creative @miracikcit setiap hari = slot 7am (dulu 12pm).
   @miracikcit 3 hard sell + 1 creative sekarang; mulai SCHED_22 jadi 2 + 2 (k2: 7pm jadi creative). @miracikcitjuga 4 hard sell. */
const SCHED_22='2027-02-08';
const SCHED_DEF=[{t:'07:00',a:'miracikcit',k:'C'},{t:'12:00',a:'miracikcit',k:'J'},{t:'16:00',a:'miracikcit',k:'J'},{t:'19:00',a:'miracikcit',k:'J',k2:'C'},
  {t:'07:00',a:'miracikcitjuga',k:'J'},{t:'12:00',a:'miracikcitjuga',k:'J'},{t:'16:00',a:'miracikcitjuga',k:'J'},{t:'19:00',a:'miracikcitjuga',k:'J'}];
const MIX_GOAL={miracikcit:70,miracikcitjuga:0};   /* matlamat % Creative/Tips seminggu */
/* 6 Dis 2026 (Mira): video AI TAK PERNAH ke @miracikcit. Kenal pasti: akaun Sheet ada abangwah (final AI tulis "miracikcitjuga + abangwah") atau nama produk mula "AI ". */
const isAiRow=r=>!!r&&(/abangwah/i.test((r.acc||[]).join(' ')+' '+((r.sch||{}).acc||''))||/^AI\s/.test(String((r.group||{}).name||'')));
const accDesig=r=>isAiRow(r)?'miracikcitjuga':r.tab==='NON'?'miracikcit':SCHED_ACC.includes(r.acc[0])?r.acc[0]:'';   /* akaun yang ditulis dalam Sheet (bukan pilihan auto) */
const SCHED_MIN_BATCH=3;   /* sekurang-kurangnya 3 video produk sama setiap akaun dalam satu batch */
const SCHED_SS=[0,1].map(two=>SCHED_DEF.map(x=>two&&x.k2?Object.assign({},x,{k:x.k2}):x).sort((x,y)=>x.t.localeCompare(y.t)));
const schedSlots=date=>{const s=((S.settings||{}).sched||{}).slots;if(Array.isArray(s)&&s.length)return s.slice().sort((x,y)=>x.t.localeCompare(y.t));return SCHED_SS[(date||ymd(nowMY()))>=SCHED_22?1:0]};
/* slot (tarikh, masa, akaun) masih wujud dan jenisnya padan dengan video? Tidak = video Auto dapat slot baru */
/* 8 Dis 2026 (Mira): POV = @miracikcit sahaja, ganti SATU slot hard sell (4 pm dulu) pada hari ada POV, bukan slot creative 12 pm */
const isPovRow=r=>!!r&&r.tab==='NON'&&/^POV\b/i.test(String((r.group||{}).name||''));
const schedSlotOk=(r,s)=>schedSlots(s.date).some(x=>x.t===s.time&&x.a===s.acc&&(isAiRow(r)||(isPovRow(r)?x.k==='J'&&x.a==='miracikcit':x.k===(r.tab==='NON'?'C':'J'))));
const timeLbl=t=>{const m=String(t||'').match(/^(\d{1,2}):(\d{2})/);if(!m)return t||'';let h=+m[1];const ap=h>=12?'pm':'am';h=h%12||12;return h+(m[2]!=='00'?':'+m[2]:'')+ap};
const schKey=r=>r.tab+'|'+r.row;
const schFixed=st=>/^(scheduled|tetap)$/i.test(st);
function addDays(d,n){const x=new Date(d+'T00:00:00');x.setDate(x.getDate()+n);return ymd(x)}
const dayDiff=(a,b)=>Math.round((new Date(b+'T00:00:00')-new Date(a+'T00:00:00'))/864e5);
function schedPrio(g){/* deadline sample paling dekat dulu */
  const it=(typeof activeSamples==='function'?activeSamples():[]).find(x=>itMatch(x,g.name));return it&&it.sample&&it.sample.postBy||'9999-99-99'}

/* ---------- 15 Dis 2026 (Mira, Lakaran 2 jadual posting) ----------
   Kad DAH MULA = ada tick mana-mana platform tapi belum Settled: masuk kotak Finish these (To Post + Home), tak pernah dislot semula.
   Keluar dulu: ditick SEBELUM hari slotnya (readymeta.startAt) = slot asal dilepaskan untuk video lain.
   Selepas Settled kad kekal 1 minit dengan butang Undo (Mira selalu tertekan). */
const rowStarted=r=>!isSettled(r)&&(r.sched.some(Boolean)||r.posted.some(Boolean));
const SETTLE_HOLD=60000;
const justSettled=r=>{const m=get('readymeta',rmKey(r))||{};return m.settled===true&&Date.now()-(+m.settledAt||0)<SETTLE_HOLD};
const rowStartDay=r=>{const a=(get('readymeta',rmKey(r))||{}).startAt;return a?ymd(new Date(+a)):ymd(nowMY())};
/* POV tunggu video asal (pov.src = folder projek; kad utama = baris NON bukan POV yang namanya padan nama folder). Tiada kad utama = POV sahaja, jalan terus.
   readymeta.povOnly = suis "POV only" (Mira kata Studio tersilap). */
function povMainOf(r,groups){if(r.tab!=='NON')return null;
  const d=(S.pov||[]).find(x=>x.final&&(String(x.row)===String(r.row)||(((((S.sync||{}).topost||{}).files)||[]).some(f=>f.name===x.final&&f.sr&&f.sr.tab==='NON'&&+f.sr.row===r.row))));
  if(!d||!d.src)return null;const a=nrm(String(d.src).split('/').filter(Boolean).pop()||'');if(a.length<5)return null;
  for(const g of groups){if(g.tab!=='NON'||/^POV\b/i.test(g.name))continue;const b=nrm(g.name);if(b.length>=5&&(a.startsWith(b)||b.startsWith(a)))return g.rows[0]}
  return null}
function povWait(r,groups){if(!isPovRow(r)&&!(S.pov||[]).some(x=>x.final&&String(x.row)===String(r.row)))return null;
  if((get('readymeta',rmKey(r))||{}).povOnly)return null;const m=povMainOf(r,groups);return m&&!isSettled(m)?m:null}

/* Pelan penuh: kekalkan slot Tetap/Scheduled/Auto yang masih akan datang, isi baris lain ke slot kosong seterusnya. */
function schedPlan(groups,now){const M=rmScope();if(M&&!now&&groups===M.ps){if(!M.sp)M.sp=schedPlan0(groups);return M.sp}return schedPlan0(groups,now)}
function schedPlan0(groups,now){now=now||nowMY();const today=ymd(now),nowT=pad(now.getHours())+':'+pad(now.getMinutes());
  /* 8 Dis: slot ikut tarikh (2 + 2 mulai SCHED_22). resort: sekali sahaja selepas peraturan 4 + 4, semua Auto disusun semula (settings sched.v) */
  const resort=(((S.settings||{}).sched||{}).v||0)<5;   /* v5 (10 Dis): creative pindah ke 7am, susun semula sekali */   /* v4 (9 Dis): susun semula sekali ikut peraturan hari render + produk lain-lain sehari */
  const out=new Map(),occ=new Map(),last={},prodDay=new Set(),moved=new Map();const later=(d,t)=>d>=today;   /* 10 Dis (Mira): slot hari ni yang masa dah lepas tetap diisi sampai habis hari, Mira post terus */
  const rows=[];groups.forEach(g=>g.rows.forEach(r=>{if(g.tab==='PRODUCTS'&&!r.vid)return;rows.push(r)}));
  const pkey=r=>r.tab==='NON'?'':nrm(r.group.name);
  const put=(r,v)=>{if(moved.has(schKey(r)))v.moved=moved.get(schKey(r));out.set(schKey(r),v);if(v.date&&v.time){const dd=v.free?v.live:v.date;if(!v.free)occ.set(v.date+'|'+v.time+'|'+v.acc,r);const p=pkey(r);if(p&&dd){prodDay.add(p+'|'+v.acc+'|'+dd);if(!last[p]||last[p]<dd)last[p]=dd}}};   /* 15 Dis: free = kad keluar dulu, tak pegang slot (live = hari mula post) */
  /* 11 Dis 2026 (grid IG To Post): IG / FB hard sell slot @miracikcit yang Mira SERET ke satu slot @miracikcitjuga (readymeta xd / xt + xpin) pegang slot tu; video Auto lain tak boleh masuk */
  rows.forEach(r=>{if(r.tab==='NON'||isAiRow(r))return;const rm=get('readymeta',rmKey(r))||{};/* 13 Dis 2026: IG / FB yang dah DITANDA (xd beku, termasuk yang dah Settled tapi harinya belum sampai) pun pegang slot. Dulu hanya xpin: 3 pasang video bertembung 14 Dis */
    if(rm.xd&&rm.xd>=today&&(r.sched[1]||r.sched[2]||(rm.xpin&&!isSettled(r)))&&r.sch.acc==='miracikcit'&&!/^excluded$/i.test(r.sch.status||''))occ.set(rm.xd+'|'+(rm.xt||'')+'|miracikcitjuga',{})});
  /* 11 Dis 2026 (Fasa 4): unit Photo post yang Mira SERET dalam grid IG ke satu slot (photos units[].gp) pegang slot tu selagi belum semua Scheduled; video Auto lain tak boleh masuk */
  (S.photos||[]).forEach(p=>(p.units||[]).forEach(u=>{if(u&&u.gp&&u.fixed&&u.date&&u.date>=today&&u.time&&u.acc&&!((u.rows||[]).length&&u.rows.every(x=>x.ok)))occ.set(u.date+'|'+u.time+'|'+u.acc,{})}));
  const base=r=>({acc:r.sch.acc,kind:r.tab==='NON'?'Creative':'Jualan',prod:r.tab==='NON'?r.group.name:r.group.name});
  const todo=[],aiOff=new Set(),keep=[];   /* aiOff: video AI slot Auto @miracikcit yang kena cari slot @miracikcitjuga */
  const creMis=r=>r.tab==='NON'&&!isAiRow(r)&&r.sch.acc==='miracikcitjuga'&&/^auto$/i.test(r.sch.status)&&!isSettled(r),creFix=rows.some(creMis);
  rows.forEach(r=>{const s=r.sch,st=s.status;
    if(isSettled(r)){let d=s.date,t=s.time;
      /* 10 Dis (Mira): dah post tapi tarikh Sheet masih akan datang (contoh BATH GARDEN 11 & 13 Dis) = tarikh jadi hari Settled, slot dilepaskan untuk video lain.
         Tiada rekod Settled = hari ni tanpa masa (tak pegang slot). */
      if(d&&d>today){const sa=(get('readymeta',rmKey(r))||{}).settledAt;const sd=sa?ymd(new Date(sa)):'';if(sd&&sd<=today)d=sd;else{d=today;t=''}}
      put(r,Object.assign(base(r),{date:d,time:t,status:'Posted'}));return}
    if(/^excluded$/i.test(st)){put(r,Object.assign(base(r),{date:'',time:'',status:'Excluded'}));return}
    /* 25 Nov (Mira): tarikh dah lepas dan belum settled = masuk semula barisan, dapat slot kosong seterusnya */
    if(s.date&&s.date<today&&!r.sched.some(Boolean)){moved.set(schKey(r),s.date);todo.push(r);return}
    /* 10 Dis (Mira): dah tick schedule / posted di platform (hari ni atau akan datang) = Mira dah letak di platform, jangan alih (contoh Bantal 4pm: tick semua, belum Settled) */
    if(s.date&&s.time&&s.date>=today&&(r.sched.some(Boolean)||r.posted.some(Boolean))){const sd=rowStartDay(r),fr=sd<s.date;   /* 15 Dis (Mira, Lakaran 2 no. 5): ditick sebelum hari slot = keluar dulu, slot dilepaskan */
      put(r,Object.assign(base(r),{date:s.date,time:s.time,acc:s.acc,status:/^auto$/i.test(st)||!st?'Scheduled':st},fr?{free:1,live:sd}:{}));return}
    /* 15 Dis (Mira, Lakaran 2 no. 6): POV dari projek yang ada video utama tunggu sampai video utama Settled. Belum ada tick sahaja; Tetap pun tunggu */
    {const m=!r.sched.some(Boolean)&&!r.posted.some(Boolean)&&povWait(r,groups);if(m){put(r,Object.assign(base(r),{date:'',time:'',acc:'miracikcit',status:'',wait:m.group.name}));return}}
    if(isAiRow(r)&&s.acc==='miracikcit'&&!schFixed(st)){if(/^auto$/i.test(st))aiOff.add(schKey(r));todo.push(r);return}   /* 6 Dis: slot auto lama video AI di @miracikcit = cari slot @miracikcitjuga */
    if(creFix&&r.tab==='NON'&&!isAiRow(r)&&!schFixed(st)){if(creMis(r))aiOff.add(schKey(r));todo.push(r);return}   /* 8 Dis: ada creative Auto di @miracikcitjuga = susun semula semua creative Auto di @miracikcit ikut turutan asal */
    if(s.date&&s.time&&/^auto$/i.test(st)&&later(s.date,s.time)&&!schFixed(st)){if(resort||!schedSlotOk(r,s))todo.push(r);else keep.push(r);return}   /* 6 Dis: Auto disimpan dulu, video urgent boleh ambil slotnya */
    if(s.date&&s.time&&(schFixed(st)||(/^auto$/i.test(st)&&later(s.date,s.time)))){put(r,Object.assign(base(r),{date:s.date,time:s.time,acc:s.acc,status:schFixed(st)?st.charAt(0).toUpperCase()+st.slice(1).toLowerCase():'Auto'}));return}
    todo.push(r)});
  /* 6 Dis 2026 (Mira): produk yang deadline sample dah sampai (postBy <= esok) dan belum ada video dipost = video PERTAMA
     masuk slot paling awal yang ada (atas sekali jadual), tolak video Auto lain ke belakang. Tetap / Scheduled tak disentuh. */
  const urgent=new Set();const rowsOf=new Map();rows.forEach(r=>{const p=pkey(r);if(p){if(!rowsOf.has(p))rowsOf.set(p,[]);rowsOf.get(p).push(r)}});
  rowsOf.forEach((rs,p)=>{const pr=schedPrio(rs[0].group);if(pr>addDays(today,1))return;
    if(rs.some(r=>isSettled(r)||r.sched.some(Boolean)))return;
    const cand=rs.filter(r=>!/^excluded$/i.test(r.sch.status)&&!out.has(schKey(r))||keep.includes(r));if(!cand.length)return;
    if(rs.some(r=>out.has(schKey(r))&&schFixed(r.sch.status)&&r.sch.date<=today))return;   /* Mira dah tetapkan hari ni */
    urgent.add(p);const r=cand.sort((a,b)=>(a.vid||0)-(b.vid||0)||a.row-b.row)[0];const des=accDesig(r);
    const accs=isAiRow(r)?['miracikcitjuga']:des?[des]:SCHED_ACC.includes(r.sch.acc)?[r.sch.acc]:SCHED_ACC;   /* kekal akaun asal (Hard = @miracikcitjuga) */
    for(let d=0;d<14;d++){const date=addDays(today,d);
      const s=schedSlots(date).filter(x=>accs.includes(x.a)&&later(date,x.t)&&!occ.has(date+'|'+x.t+'|'+x.a)).sort((x,y)=>x.t.localeCompare(y.t))[0];
      if(!s)continue;const ki=keep.indexOf(r);if(ki>=0)keep.splice(ki,1);const ti=todo.indexOf(r);if(ti>=0)todo.splice(ti,1);
      /* slot ni mungkin dipegang video Auto lain: lepaskan dia ke barisan */
      const j=keep.findIndex(k=>k.sch.date===date&&k.sch.time===s.t&&k.sch.acc===s.a);
      if(j>=0){const bk=keep.splice(j,1)[0];const os=ki>=0?r.sch:null;   /* tukar tempat: video yang ditolak ambil slot lama video urgent */
        if(os&&os.acc===s.a&&!(os.date===date&&os.time===s.t))keep.push(Object.assign({},bk,{sch:Object.assign({},bk.sch,{date:os.date,time:os.time})}));else todo.push(bk)}
      put(r,Object.assign(base(r),{date,time:s.t,acc:s.a,status:'Auto'}));break}});
  /* 9 Dis 2026 (Mira): HARI RENDER. Hari video dirender (masa fail final dalam 00. SIAP POST), sekurang-kurangnya SATU video projek tu
     masuk jadual hari yang sama: jualan = slot jualan; creative = slot creative @miracikcit; POV = slot jualan @miracikcit (4 petang dulu).
     Penuh = satu video Auto lain ditolak ke barisan (esok / slot kosong seterusnya). Render selepas slot terakhir hari tu = kira hari esok.
     Hari tu semua slot Posted / Tetap / Scheduled = hari terdekat seterusnya. Produk ZZ (ujian) tak dikira. */
  {const U=new Map();((((S.sync||{}).topost||{}).files)||[]).forEach(f=>{const r=typeof srRow==='function'?srRow(f.sr,groups):null;if(!r||!f.mtime)return;
     if(r.tab==='PRODUCTS'&&(!pkey(r)||/^ZZ\b/i.test(r.group.name)))return;const key=r.tab==='PRODUCTS'?pkey(r):'n|'+schKey(r);
     const u=U.get(key)||{key,mt:0,prod:r.tab==='PRODUCTS',rows:r.tab==='PRODUCTS'?(rowsOf.get(key)||[]):[r]};if(f.mtime>u.mt)u.mt=f.mtime;U.set(key,u)});
   const sk=(a,b)=>schKey(a)===schKey(b),inK=r=>keep.findIndex(k=>sk(k,r)),inU=(u,k)=>u.rows.some(r=>sk(r,k));
   const povOn=new Set();rows.forEach(r=>{if(!isPovRow(r))return;const v=out.get(schKey(r));if(v&&v.date)povOn.add(v.date)});keep.forEach(k=>{if(isPovRow(k))povOn.add(k.sch.date)});
   const prot=new Set(),kAt=(date,t,a)=>keep.find(k=>k.sch.date===date&&k.sch.time===t&&k.sch.acc===a);
   const hasDay=(u,date)=>{if(u.prod){if(SCHED_ACC.some(a=>prodDay.has(u.key+'|'+a+'|'+date)))return true}else{const v=out.get(schKey(u.rows[0]));if(v&&v.date===date)return true}
     const k=keep.find(k=>inU(u,k)&&k.sch.date===date&&!occ.has(date+'|'+k.sch.time+'|'+k.sch.acc));if(k){prot.add(k);return true}return false};
   [...U.values()].sort((a,b)=>a.mt-b.mt).forEach(u=>{const t=new Date(u.mt);let d0=ymd(t);const hm=pad(t.getHours())+':'+pad(t.getMinutes());
     const ls=schedSlots(d0).map(x=>x.t).sort().pop();if(ls&&hm>=ls)d0=addDays(d0,1);if(d0<today)return;
     const cand=u.rows.map(r=>{const i=inK(r);return i>=0?keep[i]:r}).filter(r=>(todo.includes(r)||inK(r)>=0)&&!isSettled(r)&&!/^excluded$/i.test(r.sch.status)).sort((a,b)=>(a.vid||0)-(b.vid||0)||a.row-b.row);if(!cand.length)return;
     const accOf=r=>{const des=accDesig(r);return isAiRow(r)?['miracikcitjuga']:des?[des]:SCHED_ACC.includes(r.sch.acc)?[r.sch.acc]:SCHED_ACC};
     const fit=(r,x)=>u.prod?x.k==='J'&&accOf(r).includes(x.a):isPovRow(r)?x.k==='J'&&x.a==='miracikcit':x.k==='C'&&x.a==='miracikcit';
     const ord=(x,y)=>(cand.some(isPovRow)?(y.t==='16:00')-(x.t==='16:00'):0)||x.t.localeCompare(y.t);
     for(let d=0;d<14;d++){const date=addDays(d0,d);if(hasDay(u,date))return;if(cand.every(isPovRow)&&povOn.has(date))continue;   /* satu POV sehari */
       /* slot belum lepas dan tiada video Posted / Tetap / Scheduled / urgent (occ): kosong dulu, kemudian ambil slot Auto video lain */
       const js=schedSlots(date).filter(x=>later(date,x.t)&&!occ.has(date+'|'+x.t+'|'+x.a)).sort(ord);
       let pick=null;
       for(const mode of ['free','take'])for(const r of cand){if(pick)break;
         for(const x of js){if(!fit(r,x))continue;const k=kAt(date,x.t,x.a);
           if(mode==='free'?!k:(k&&!inU(u,k)&&!prot.has(k))){pick={r,x,k};break}}}
       if(!pick)continue;const {r,x,k}=pick;
       if(k){keep.splice(keep.indexOf(k),1);todo.push(k)}   /* video lama ditolak: masuk barisan, dapat slot kosong terdekat */
       const ki=inK(r);if(ki>=0)keep.splice(ki,1);const ti=todo.indexOf(r);if(ti>=0)todo.splice(ti,1);if(isPovRow(r))povOn.add(date);
       put(r,Object.assign(base(r),{date,time:x.t,acc:x.a,status:'Auto'}));return}})}
  keep.forEach(r=>{const s=r.sch;if(occ.has(s.date+'|'+s.time+'|'+s.acc)||prodDay.has(pkey(r)+'|'+s.acc+'|'+s.date)){todo.push(r);return}
    put(r,Object.assign(base(r),{date:s.date,time:s.time,acc:s.acc,status:'Auto'}))});
  /* barisan setiap produk */
  const Q=new Map(),creQ=[];
  todo.forEach(r=>{if(r.tab==='NON'){creQ.push(r);return}const p=pkey(r);if(!Q.has(p))Q.set(p,{g:r.group,rows:[],prio:schedPrio(r.group),started:!!last[p]});Q.get(p).rows.push(r)});
  creQ.sort((a,b)=>String((a.sch.date||'9')+a.sch.time).localeCompare(String((b.sch.date||'9')+b.sch.time))||a.row-b.row);   /* 8 Dis: kekal turutan tarikh asal */
  const left=()=>[...Q.values()].some(q=>q.rows.length)||creQ.length;
  for(let d=0;d<90&&left();d++){const date=addDays(today,d);const slots=schedSlots(date),cre=slots.filter(s=>s.k==='C'&&s.a==='miracikcit');
    {const pi=creQ.findIndex(isPovRow);if(pi>=0&&!rows.some(r=>{if(!isPovRow(r))return false;const v=out.get(schKey(r));return !!v&&v.date===date&&v.status!=='Excluded'})){const ps=slots.filter(x=>x.a==='miracikcit'&&x.k==='J'&&later(date,x.t)&&!occ.has(date+'|'+x.t+'|'+x.a));const s=ps.find(x=>x.t==='16:00')||ps[ps.length-1];
      if(s){const r=creQ.splice(pi,1)[0];put(r,Object.assign(base(r),{date,time:s.t,acc:s.a,status:'Auto'}))}}}
    cre.forEach(s=>{if(!creQ.length||!later(date,s.t)||occ.has(date+'|'+s.t+'|'+s.a))return;
      /* creative dengan akaun dalam Sheet ke akaun tu; yang tiada akaun ke mana-mana slot creative */
      let i=creQ.findIndex(r=>!isPovRow(r)&&accDesig(r)===s.a);if(i<0)i=creQ.findIndex(r=>!isPovRow(r)&&!accDesig(r));if(i<0)return;
      const r=creQ.splice(i,1)[0];put(r,Object.assign(base(r),{date,time:s.t,acc:s.a,status:'Auto'}))});
    const cand=[...Q.entries()].filter(([p,q])=>q.rows.length&&(!last[p]||(last[p]!==date&&dayDiff(last[p],date)>=2)))
      .sort((a,b)=>(b[1].started-a[1].started)||a[1].prio.localeCompare(b[1].prio)||(a[1].g.start-b[1].g.start));
    /* 9 Dis 2026 (Mira): stok cukup = setiap hari produk lain-lain. Pusingan 1: satu video satu produk sehari (akaun yang banyak slot kosong dulu);
       pusingan 2: slot jualan yang masih kosong baru diisi video kedua produk sama di akaun lain.
       Stok tak cukup (slot masih kosong) = pusingan 3 + 4 abaikan jarak 2 hari, supaya video tak tunggu lama sementara slot terbiar. */
    const freeJ=a=>slots.filter(x=>x.k==='J'&&x.a===a&&later(date,x.t)&&!occ.has(date+'|'+x.t+'|'+a)).length;
    const candAll=[...Q.entries()].filter(([p,q])=>q.rows.length).sort((a,b)=>(b[1].started-a[1].started)||a[1].prio.localeCompare(b[1].prio)||(a[1].g.start-b[1].g.start));
    for(const [pass,cl] of [[1,cand],[2,cand],[1,candAll],[2,candAll]])for(const [p,q] of cl){
      (pass===1?SCHED_ACC.slice().sort((x,y)=>freeJ(y)-freeJ(x)):SCHED_ACC).forEach(a=>{if(!q.rows.length||prodDay.has(p+'|'+a+'|'+date))return;
        if(pass===1&&SCHED_ACC.some(b=>prodDay.has(p+'|'+b+'|'+date)))return;
        const free=x=>later(date,x.t)&&!occ.has(date+'|'+x.t+'|'+a);
        const s=slots.filter(x=>x.k==='J'&&x.a===a).find(free)||(creQ.some(r=>!isPovRow(r)&&(!accDesig(r)||accDesig(r)===a))?null:cre.filter(x=>x.a===a).find(free));if(!s)return;
        const okA=r=>a!=='miracikcit'||!isAiRow(r);if(!q.rows.some(okA))return;   /* AI: slot @miracikcitjuga sahaja */
        let i=q.rows.findIndex(r=>okA(r)&&(r.sch.acc===a||r.acc[0]===a));if(i<0)i=q.rows.findIndex(r=>okA(r)&&!SCHED_ACC.includes(r.sch.acc)&&!SCHED_ACC.includes(r.acc[0]));if(i<0)i=q.rows.findIndex(okA);
        const r=q.rows.splice(i,1)[0];put(r,Object.assign(base(r),{date,time:s.t,acc:a,status:'Auto'}));q.started=true})}}
  /* 10 Dis 2026 (Mira: "kenapa masih ada slot kosong, ada je video hard sell belum post"): slot kosong (termasuk hari ni yang masa dah lepas)
     = tarik video Auto dari hari kemudian ke depan. Ikut masa; slot yang ditinggal diisi pula dari hari lebih jauh. Tetap / Scheduled / Posted tak disentuh.
     Pilihan terbaik dulu: jenis slot betul (creative ke slot creative), akaun dalam Sheet, produk lain-lain sehari, jarak 2 hari; kalau tiada, tetap isi. */
  {const R=new Map(rows.map(r=>[schKey(r),r])),own=new Map();
   out.forEach((v,k)=>{const r=R.get(k);if(r&&v.status==='Auto'&&v.date&&v.time&&occ.get(v.date+'|'+v.time+'|'+v.acc)===r&&!r.sched.some(Boolean)&&!r.posted.some(Boolean))own.set(k,r)});
   const pDates=(p,skip)=>{const D=[];out.forEach((v,k)=>{const r=R.get(k);if(k!==skip&&r&&v.date&&v.status!=='Excluded'&&pkey(r)===p)D.push([v.date,v.acc])});return D};
   const povDay=(date,skip)=>[...out.entries()].some(([k,v])=>k!==skip&&v.date===date&&isPovRow(R.get(k)));
   for(let d=0;d<14;d++){const date=addDays(today,d);
     for(const x of schedSlots(date)){if(occ.has(date+'|'+x.t+'|'+x.a))continue;let best=null;
       own.forEach((r,k)=>{const v=out.get(k);if(!v||v.date<=date)return;
         if(isAiRow(r)?x.a!=='miracikcitjuga':isPovRow(r)?!(x.k==='J'&&x.a==='miracikcit')||povDay(date,k):r.tab==='NON'&&!(x.k==='C'&&x.a==='miracikcit'))return;   /* hard sell boleh slot creative, tapi creative didahulukan (sc[0]) */
         const p=pkey(r),D=p?pDates(p,k):[];if(p&&D.some(([dd,aa])=>dd===date&&aa===x.a))return;   /* satu produk sekali sehari setiap akaun */
         const des=accDesig(r);
         const sc=[r.tab!=='NON'&&x.k==='C'?1:0,des&&des!==x.a?1:0,D.some(([dd])=>dd===date)?1:0,D.some(([dd])=>Math.abs(dayDiff(dd,date))<2)?1:0,v.date+v.time];
         const i=best?sc.findIndex((c,j)=>c!==best.sc[j]):-1;if(!best||(i>=0&&sc[i]<best.sc[i]))best={k,r,v,sc}});
       if(!best)continue;const {k,r,v}=best,p=pkey(r);
       occ.delete(v.date+'|'+v.time+'|'+v.acc);if(p)prodDay.delete(p+'|'+v.acc+'|'+v.date);
       const nv=Object.assign({},v,{date,time:x.t,acc:x.a});out.set(k,nv);occ.set(date+'|'+x.t+'|'+x.a,r);if(p)prodDay.add(p+'|'+x.a+'|'+date)}}}
  /* 6 Dis: video AI yang tadi di slot auto @miracikcit tapi tiada slot @miracikcitjuga kosong = kosongkan slot lama dalam Sheet.
     Tanpa ni baris kekal tertulis @miracikcit (autoSched kekalkan nilai lama bila baris tiada dalam pelan). Kosong = cuba lagi pusingan seterusnya.
     Hanya slot Auto (aiOff); Tetap / Scheduled / tarikh lepas tak disentuh. */
  [...[...Q.values()].flatMap(q=>q.rows),...creQ].forEach(r=>{if(aiOff.has(schKey(r))&&!out.has(schKey(r)))put(r,Object.assign(base(r),{date:'',time:'',acc:'',status:''}))});
  return out}

/* Amaran + stok: slot kosong, kuota akaun, belum schedule dalam 3 hari, produk kurang dari 3 video setiap akaun */
function schedWarn(plan,groups,now){now=now||nowMY();const today=ymd(now);const by=new Map();
  plan.forEach((v,k)=>{if(v.date&&v.time&&!v.free)by.set(v.date+'|'+v.time+'|'+v.acc,Object.assign({k},v))});
  const days=[];let fullUntil=null,gap=false,hsUntil=null,hsGap=false,creUntil=null,creGap=false;
  for(let d=0;d<14;d++){const date=addDays(today,d),slots=schedSlots(date);const empty=slots.filter(s=>!by.has(date+'|'+s.t+'|'+s.a)&&(d>0||s.t>pad(now.getHours())+':'+pad(now.getMinutes())));
    const quota={};SCHED_ACC.forEach(a=>{const need=slots.filter(s=>s.a===a).length;quota[a]={need,have:need-empty.filter(s=>s.a===a).length}});
    /* 8 Dis: stok berasingan. Hard sell = semua slot jualan berisi; Creative = setiap slot creative diisi video creative (bukan hard sell tumpang) */
    if(!empty.some(s=>s.k==='J')&&!hsGap)hsUntil=date;else hsGap=true;
    if(slots.filter(s=>s.k==='C').every(s=>{const v=by.get(date+'|'+s.t+'|'+s.a);return v?v.kind==='Creative':d===0&&!empty.includes(s)})&&!creGap)creUntil=date;else creGap=true;
    days.push({date,empty,quota});if(!empty.length&&!gap)fullUntil=date;else gap=true}
  const soon=[...by.values()].filter(v=>v.status==='Auto'||v.status==='Tetap').filter(v=>dayDiff(today,v.date)<=3);
  const short=[];(groups||[]).filter(g=>g.tab==='PRODUCTS').forEach(g=>{const c={};g.rows.forEach(r=>{const v=plan.get(schKey(r));if(v&&v.status!=='Posted'&&v.status!=='Excluded'&&v.acc)c[v.acc]=(c[v.acc]||0)+1});
    const n=Object.values(c).reduce((a,b)=>a+b,0);const accs=g.rows.length&&g.rows.every(isAiRow)?['miracikcitjuga']:SCHED_ACC;   /* 6 Dis: produk AI = @miracikcitjuga sahaja */
    if(n&&accs.some(a=>(c[a]||0)<SCHED_MIN_BATCH))short.push({name:g.name,c})});
  return {days,fullUntil,hsUntil,creUntil,soon,short}}

/* 3 Dis: baca jadual terkini dan tulis baris yang berubah sahaja. */
let schedBusy=false,schedAt=0,schedProg=null;
async function schedRefresh(){
  const tabs=Object.keys(SH),rows=await Promise.all(tabs.map(tab=>sheetRead(SH[tab].range)));
  tabs.forEach((tab,i)=>{sheetRaw[tab]=rows[i];if(typeof sheetLive==='object')sheetLive[tab]=true});dataBump()}
async function autoSched(force){if(schedBusy||mode!=='live'||!MCP||!sheetRaw.PRODUCTS||!sheetRaw.NON)return;if(!force&&Date.now()-schedAt<120000)return;schedAt=Date.now();
  schedBusy=true;let n=0;
  try{await schedRefresh();const groups=parseSheet(),plan=schedPlan(groups);const tabs=Object.keys(SH);
    for(let ti=0;ti<tabs.length;ti++){const tab=tabs[ti],t=SH[tab],raw=sheetRaw[tab];
      schedProg={pct:Math.round(ti/tabs.length*100),txt:'Kemas kini jadual dalam Sheet'};
      /* 13 Dis 2026: hanya baris yang berubah dihantar, dengan nilai lama (`was`). Baris yang Mira ubah di peranti lain selepas app baca = ditolak, tak ditimpa */
      const last=raw.length;if(last<5)continue;const L=[];
      for(let rn=5;rn<=last;rn++){const r=raw[rn-1]||[],cur=[0,1,2,3,4,5].map(i=>String(r[t.sc+i]??''));const v=plan.get(tab+'|'+rn);
        const nx=v?[v.date||'',v.time||'',v.acc||'',v.kind||'',v.prod||'',v.status||'']:cur;
        if(v&&nx.some((x,i)=>x!==(i===0?schDate(cur[0])||cur[0]:cur[i]))){const was={};cur.forEach((x,i)=>was[t.sc+i+1]=x);L.push({row:rn,nx,was,sets:[[t.sc+1,nx]]})}}
      if(!L.length)continue;const res=await rowSave(tab,L,false);
      if(sheetRaw[tab]!==raw||res.some(x=>x.e)){await schedRefresh();render();return}
      L.forEach(o=>{const a=raw[o.row-1]=(raw[o.row-1]||[]).slice();o.nx.forEach((x,j)=>a[t.sc+j]=x)});dataBump();n+=L.length}
    let mv=0;groups.forEach(g=>g.rows.forEach(r=>{const v=plan.get(schKey(r));if(v&&v.moved&&v.date){const id=rmKey(r);const rm=get('readymeta',id)||{id};if(rm.moved!==v.moved||rm.movedTo!==v.date){save('readymeta',Object.assign({},rm,{moved:v.moved,movedTo:v.date}));mv++}}}));
    if((((S.settings||{}).sched||{}).v||0)<5&&typeof saveSettings==='function')saveSettings({sched:Object.assign({},(S.settings||{}).sched,{v:5})});   /* susun semula sekali dah ditulis */
    if(n){render();toast(mv?mv+' missed video'+(mv>1?'s':'')+' moved to a new date':'Posting schedule updated: '+n+' video'+(n>1?'s':''))}}
  catch(e){toast('Tak dapat tulis jadual ke Sheet')}finally{if(n)MCP.invalidate(GS,'get_values').catch(()=>{});schedBusy=false;schedProg=null}}

/* ---------- Pelan produksi (24 Nov, peringkat 3) ----------
   Job akan datang (Shoot / Shot / Edit, belum dalam Sheet): setiap produk perlu 3 video setiap akaun = 6 video,
   post berselang hari (D, D+2, D+4). App cari slot kosong terawal yang muat, kemudian kira undur:
   Edit siap = D-2, Shoot siap = D-4 (folder VO/VLOG D-6). Creative: 1 video setiap slot creative kosong. 0 token. */
const PROD_SHOOT=4,PROD_SHOOT_VO=6,PROD_EDIT=2,PROD_DAYS=14;
function prodPlan(now){now=now||nowMY();const today=ymd(now);const groups=parseSheet();if(!groups)return null;
  const plan=schedPlan(groups,now),W=schedWarn(plan,groups,now);
  const cap={},cre={};for(let d=0;d<75;d++){const date=addDays(today,d);cap[date]={};SCHED_ACC.forEach(a=>cap[date][a]=0);cre[date]=0}
  for(let d=0;d<75;d++){const date=addDays(today,d);const nowT=pad(now.getHours())+':'+pad(now.getMinutes());
    schedSlots(date).forEach(s=>{if(d===0&&s.t<=nowT)return;let used=false;plan.forEach(v=>{if(v.date===date&&v.time===s.t&&v.acc===s.a&&!v.free)used=true});if(used)return;if(s.k==='C')cre[date]++;else cap[date][s.a]++})}
  const isVO=it=>it.mode==='vo'||/^0[23]\.|VO|VLOG/i.test(String(it.folder||''));
  const due=it=>it.sample&&it.sample.postBy||it.postDate||'';
  const up=S.items.filter(it=>['toshoot','shot','toedit'].includes(it.stage));
  const jobs=up.filter(isJob).sort((a,b)=>(due(a)||'9').localeCompare(due(b)||'9')||(a.created||0)-(b.created||0));
  const cres=up.filter(it=>!isJob(it)).sort((a,b)=>(a.postDate||'9').localeCompare(b.postDate||'9')||(a.created||0)-(b.created||0));
  const res={},need=SCHED_MIN_BATCH*SCHED_ACC.length;
  const lead=it=>it.stage==='toshoot'?(isVO(it)?PROD_SHOOT_VO:PROD_SHOOT):PROD_EDIT;
  const fits=date=>[0,2,4].every(o=>{const x=addDays(date,o);return cap[x]&&SCHED_ACC.every(a=>cap[x][a]>0)});
  /* deadline dah dekat: mampatkan (shoot hari ni, edit esok, post lusa) */
  jobs.forEach(it=>{const L=lead(it),du=due(it);const L0=du?Math.max(2,Math.min(L,dayDiff(today,du))):L;let D=null;for(let d=L0;d<70;d++){const date=addDays(today,d);if(fits(date)){D=date;break}}
    if(D)[0,2,4].forEach(o=>SCHED_ACC.forEach(a=>cap[addDays(D,o)][a]--));
    const back=D?dayDiff(today,D):0,tight=D&&back<L;
    const sh=D?(tight?today:addDays(D,-(isVO(it)?PROD_SHOOT_VO:PROD_SHOOT))):'',ed=D?(tight?addDays(D,-1):addDays(D,-PROD_EDIT)):'';
    res[it.id]={kind:'Jualan',need,post:D||'',postEnd:D?addDays(D,4):'',shootBy:it.stage==='toshoot'?sh:'',editBy:ed,due:du,late:!!(D&&du&&D>du),urgent:!!(D&&(it.stage==='toshoot'?sh:ed)<=today)}});
  cres.forEach(it=>{const start=it.postDate?Math.max(lead(it),dayDiff(today,it.postDate)):lead(it);let D=null;for(let d=start;d<70;d++){const date=addDays(today,d);if(cre[date]>0){D=date;cre[date]--;break}}
    res[it.id]={kind:'Creative',need:1,post:D||'',shootBy:D&&it.stage==='toshoot'?addDays(D,-PROD_SHOOT):'',editBy:D?addDays(D,-PROD_EDIT):'',urgent:!!(D&&addDays(D,-(it.stage==='toshoot'?PROD_SHOOT:PROD_EDIT))<=today)}});
  /* baki kekosongan 14 hari selepas job akan datang */
  let gapJ=0,gapC=0;for(let d=0;d<PROD_DAYS;d++){const date=addDays(today,d);gapJ+=SCHED_ACC.reduce((n,a)=>n+Math.max(0,cap[date][a]),0);gapC+=Math.max(0,cre[date])}
  return {res,jobs,cres,W,gapJ,gapC,moreProducts:Math.ceil(gapJ/need)}}
const prodLine=it=>{const P=prodPlanC();const p=P&&P.res[it.id];if(!p)return '';const c=p.late||p.urgent?'#C0392B':'#7A4E2D';
  if(!p.post)return `<div class="tsplan" style="--pc:#C0392B">Perlu ${p.need} video · tiada slot kosong dalam 70 hari</div>`;
  return `<div class="tsplan" style="--pc:${c}"><b>Perlu ${p.need} video</b>${p.kind==='Jualan'?' (3 setiap akaun)':''}${p.shootBy?' · Shoot by '+dmy(p.shootBy):''} · Edit by ${dmy(p.editBy)} · Post ${dmy(p.post)}${p.postEnd?'–'+dmy(p.postEnd):''}${p.late?' · lewat dari deadline '+dmy(p.due):''}</div>`};
let prodCache=null,prodAt=0;
function prodPlanC(){if(!prodCache||Date.now()-prodAt>5000){try{prodCache=prodPlan()}catch(e){prodCache=null}prodAt=Date.now()}return prodCache}

/* ---------- 8 Dis 2026 (Mira): laluan platform + tarikh IG / FB @miracikcitjuga untuk hard sell slot @miracikcit ----------
   Creative @miracikcit: TT + IG + FB @miracikcit (YT dari ytplan). Hard sell slot @miracikcit: TT @miracikcit; IG + FB dipost di @miracikcitjuga
   pada slot @miracikcitjuga yang KOSONG (hari tu atau hari lain, cari 14 hari), tarikh tu ditunjuk dalam kad yang sama. Hard sell / AI @miracikcitjuga: semua hari sama.
   Shopee Video: semua video jualan, soft sell, creative dan POV (12 Dis, Mira; dulu hard sell sahaja). Tarikh IG / FB dibekukan (readymeta xd / xt) sebaik IG atau FB ditanda; sebelum tu ia ikut slot kosong semasa. 0 token. */
const schedXNeed=(r,v)=>r.tab!=='NON'&&!isAiRow(r)&&v&&v.acc==='miracikcit'&&v.status!=='Excluded';
function schedX(groups,plan,now){const M=rmScope();if(M&&!now&&groups===M.ps){if(!M.sx)M.sx=schedX0(groups,plan);return M.sx}return schedX0(groups,plan,now)}
function schedX0(groups,plan,now){now=now||nowMY();const today=ymd(now),nowT=pad(now.getHours())+':'+pad(now.getMinutes());const out=new Map(),used=new Set(),L=[];
  plan.forEach(v=>{if(v.acc==='miracikcitjuga'&&v.date&&v.time&&!v.free)used.add(v.date+'|'+v.time)});
  (S.photos||[]).forEach(p=>(p.units||[]).forEach(u=>{if(u&&u.gp&&u.fixed&&u.acc==='miracikcitjuga'&&u.date&&u.date>=today&&u.time)used.add(u.date+'|'+u.time)}));   /* Fasa 4: slot yang Photo post ambil melalui grid */
  (groups||[]).forEach(g=>g.rows.forEach(r=>{const v=plan.get(schKey(r));if(!schedXNeed(r,v))return;const rm=get('readymeta',rmKey(r))||{},k=schKey(r);
    const tk=r.sched[1]||r.sched[2];
    /* 11 Dis: xpin = Mira seret dalam grid IG (belum tick): masih boleh diseret (fix 0); tarikh dah lepas tanpa tick = lepas, kira semula */
    if(rm.xd&&(!rm.xpin||tk||rm.xd>=today)){out.set(k,{date:rm.xd,time:rm.xt||'',fix:rm.xpin&&!tk?0:1});used.add(rm.xd+'|'+(rm.xt||''));return}
    if(v.status==='Posted'||r.sched[1]||r.sched[2]){out.set(k,{date:v.date||'',time:v.time||'',fix:1});return}   /* ditanda sebelum 8 Dis: kira pada hari TikTok */
    if(v.date)L.push({k,v})}));
  L.sort((a,b)=>(a.v.date+a.v.time).localeCompare(b.v.date+b.v.time)).forEach(({k,v})=>{const d0=v.date>today?v.date:today;
    for(let d=0;d<14;d++){const date=addDays(d0,d);const s=schedSlots(date).find(x=>x.a==='miracikcitjuga'&&(date>today||x.t>nowT)&&!used.has(date+'|'+x.t));
      if(s){used.add(date+'|'+s.t);out.set(k,{date,time:s.t});return}}
    out.set(k,{none:1})});
  return out}
/* senarai platform satu video: pl kod, i indeks tick Sheet, l label, a akaun ('shopee' = Shopee Video), d tarikh post, x = IG / FB di @miracikcitjuga, none = tiada slot */
/* 12 Dis 2026 (Mira): kad creative / POV dan soft sell ada butang YouTube juga. Soft sell = baris PRODUCTS yang kad kerjanya Soft sell (cat soft) atau Soft VO. Video AI tidak. */
const isSoftRow=r=>!!r&&r.tab==='PRODUCTS'&&!isAiRow(r)&&(S.items||[]).some(it=>(it.cat==='soft'||it.mode==='vo')&&itMatch(it,(r.group||{}).name||''));
const hasYT=r=>!isAiRow(r)&&(r.tab==='NON'||isSoftRow(r));
function plRoute(r,v,X){v=v||{};const hs=r.tab!=='NON',a=v.acc||'',L=[];
  if(schedXNeed(r,v)){const x=(X&&X.get(schKey(r)))||{none:1};L.push({pl:'tt',i:0,l:'TikTok',a,d:v.date||''});
    [['ig',1,'IG'],['fb',2,'FB']].forEach(([pl,i,l])=>L.push({pl,i,l,a:'miracikcitjuga',d:x.date||'',t:x.time||'',x:1,none:!x.date&&!r.sched[i]}))}
  else [['tt',0,'TikTok'],['ig',1,'IG'],['fb',2,'FB']].forEach(([pl,i,l])=>L.push({pl,i,l,a,d:v.date||''}));
  if(hs||!isAiRow(r)||r.sched[3])L.push({pl:'sv',i:3,l:'Shopee Video',a:'shopee',d:v.date||''});
  return L}
const rowRoute=r=>{const g=parseSheet()||[],plan=schedPlan(g);return plRoute(r,plan.get(schKey(r))||{acc:r.sch.acc,date:r.sch.date},schedX(g,plan))};
