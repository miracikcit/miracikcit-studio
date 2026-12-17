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
/* 15 Dis 2026 (Mira, Lakaran 2 jadual posting; ganti 4 + 4 dan SCHED_22): LORONG TETAP setiap hari.
   @miracikcit: creative 7am + 7pm, hard sell 12pm + 4pm (IG / FB hard sell ni di @miracikcitjuga 2pm + 6pm HARI SAMA, SCHED_XT).
   @miracikcitjuga: hard sell 7am, 12pm, 4pm, 7pm + Video AI 9am, 9pm (k 'A': TikTok abgwah & miracikcit; 9am juga TikTok miracikcitjuga). */
const SCHED_DEF=[{t:'07:00',a:'miracikcit',k:'C'},{t:'12:00',a:'miracikcit',k:'J'},{t:'16:00',a:'miracikcit',k:'J'},{t:'19:00',a:'miracikcit',k:'C'},
  {t:'07:00',a:'miracikcitjuga',k:'J'},{t:'09:00',a:'miracikcitjuga',k:'A'},{t:'12:00',a:'miracikcitjuga',k:'J'},{t:'16:00',a:'miracikcitjuga',k:'J'},{t:'19:00',a:'miracikcitjuga',k:'J'},{t:'21:00',a:'miracikcitjuga',k:'A'}];
const SCHED_XT={'12:00':'14:00','16:00':'18:00'};   /* IG / FB @miracikcitjuga untuk hard sell slot @miracikcit */
const AI_TJ='09:00';   /* Video AI slot ni juga ke TikTok @miracikcitjuga (tick dalam readymeta.tj, i 8) */
const MIX_GOAL={miracikcit:70,miracikcitjuga:0};   /* matlamat % Creative/Tips seminggu */
/* 6 Dis 2026 (Mira): video AI TAK PERNAH ke @miracikcit. Kenal pasti: akaun Sheet ada abangwah (final AI tulis "miracikcitjuga + abangwah") atau nama produk mula "AI ". */
const isAiRow=r=>!!r&&(/abangwah/i.test((r.acc||[]).join(' ')+' '+((r.sch||{}).acc||''))||/^AI\s/.test(String((r.group||{}).name||'')));
const accDesig=r=>isAiRow(r)?'miracikcitjuga':r.tab==='NON'?'miracikcit':SCHED_ACC.includes(r.acc[0])?r.acc[0]:'';   /* akaun yang ditulis dalam Sheet (bukan pilihan auto) */
const SCHED_MIN_BATCH=3;   /* sekurang-kurangnya 3 video produk sama setiap akaun dalam satu batch */
const SCHED_SS=SCHED_DEF.slice().sort((x,y)=>x.t.localeCompare(y.t));
/* 15 Dis 2026 (Mira, Lakaran 2 no. 12): TikTok Bonda. Lorong 8 pagi = creative, 12 tengah hari = hard sell (ditukar 15 Dis petang; dulu 2 petang + 9 malam), topik Kids / Parenting / Cooking (settings.bonda: kunci projek → topik).
   Projek bertopik yang ada 2 video ke atas: SATU video ke Bonda, selebihnya akaun biasa. IG / FB video Bonda di @miracikcit (sampai 4 sehari bersama 2 creative).
   Lorong Bonda hanya wujud bila ada sekurang-kurangnya satu projek bertopik. */
const BONDA='bondamiracikcit',BD_TOP=['Kids','Parenting','Cooking'];
const bdMap=()=>((S.settings||{}).bonda)||{};
/* 15 Dis 2026 (Mira, lakaran butang akaun): Bonda DIPILIH SENDIRI. Topik projek dibaca dari nama + caption (0 token); Mira tak pilih topik lagi.
   settings.bonda[kunci projek]: '-' = projek ni jangan ke Bonda; nilai lain = paksa (data lama Kids / Parenting / Cooking). readymeta.nobd = video ni bukan untuk Bonda. */
const BD_KW=[['Kids',/\b(anak|anak2|anak-anak|sekolah|mainan|maliq|musa|baby|bayi|kids?)\b/i],['Parenting',/\b(mak|ibu|didik|rutin|marah|tantrum|parenting)\b/i],['Cooking',/\b(masak|memasak|resepi|dapur|menu|bekal)\b/i]];
const bdHook=r=>String((r&&r.caption)||'').split('\n')[0];
const bdHit=t=>{const h=BD_KW.find(x=>x[1].test(t));return h?h[0]:''};
/* Ketat (data sebenar 15 Dis: "anak dara" dalam satu caption period panties terpilih): NAMA projek ada perkataan, atau HOOK (baris pertama caption) sekurang-kurangnya 2 video projek tu ada perkataan. Isi caption penuh tak dikira */
function bdAuto(){const M=rmScope();if(M.bdA)return M.bdA;const G=parseSheet()||[],T=new Map(),o={};
  G.forEach(g=>(g.rows||[]).forEach(r=>{if(!r.group||isAiRow(r)||isPovRow(r))return;const k=projKey(r,G);if(!T.has(k))T.set(k,{n:String(g.name||''),h:[]});const t=bdHit(bdHook(r));if(t)T.get(k).h.push(t)}));
  T.forEach((x,k)=>{const t=bdHit(x.n)||(x.h.length>=2?x.h[0]:'');if(t)o[k]=t});return M.bdA=o}
const bdProj=k=>{const m=bdMap()[k];return m==='-'?'':m||bdAuto()[k]||''};
const bdOn=()=>{const M=rmScope();if(!('bdOn' in M)){const m=bdMap();M.bdOn=Object.values(m).some(v=>v&&v!=='-')||Object.keys(bdAuto()).some(k=>m[k]!=='-')}return M.bdOn};
/* 15 Dis 2026 petang (Mira): masa Bonda ditukar, 8 pagi = creative, 12 tengah hari = hard sell (dulu 2 petang + 9 malam). Video Auto di slot lama dapat slot baru sendiri */
const SCHED_BD=[{t:'08:00',a:BONDA,k:'C'},{t:'12:00',a:BONDA,k:'J'}];
const SCHED_SSB=SCHED_SS.concat(SCHED_BD).sort((x,y)=>x.t.localeCompare(y.t));
const SCHED_ACCV=()=>bdOn()?SCHED_ACC.concat([BONDA]):SCHED_ACC;
/* readymeta.bd = Mira pilih VIDEO INI untuk Bonda (ikon tukar): video lain projek tu tak layak selagi pin tu ada */
function bdPin(){const M=rmScope();if(M.bdP)return M.bdP;const G=parseSheet()||[],o={},at={};G.forEach(g=>(g.rows||[]).forEach(r=>{if(r.group&&(get('readymeta',rmKey(r))||{}).bd&&!isSettled(r)){const k=projKey(r,G),t=+(get('readymeta',rmKey(r))||{}).bdAt||0;if(!o[k]||t>at[k]){o[k]=rmKey(r);at[k]=t}}}));return M.bdP=o}   /* 15 Dis (Mira pilih A): dua video bertanda = pilihan TERBARU (bdAt) menang */
const bdTopic=r=>{if(!r||isAiRow(r)||isPovRow(r)||(get('readymeta',rmKey(r))||{}).nobd)return '';const k=projKey(r,parseSheet()||[]),pin=bdPin()[k];return pin&&pin!==rmKey(r)&&!r.sched[0]?'':bdProj(k)};
/* 15 Dis 2026 (Mira tekan ⇄ pada video yang dah ada tick IG, tiada apa berubah): video yang slotnya TETAP (ada tick / Scheduled / Tetap) = akaun TikTok bertukar DI TEMPAT, tarikh + masa kekal. TikTok dah ditick = tak diusik */
/* Codex 15 Dis: hard sell yang IG / FB dah ditick (mungkin di @miracikcitjuga) tak diusik; larangan projek ('-') menang atas pin */
const bdAcc=(r,a)=>{if(!r||r.sched[0]||isAiRow(r)||isPovRow(r)||(r.tab!=='NON'&&(r.sched[1]||r.sched[2])))return a;const rm=get('readymeta',rmKey(r))||{},off=bdMap()[projKey(r,parseSheet()||[])]==='-';if(rm.bd&&!off)return BONDA;return a===BONDA&&(rm.nobd||off)?'miracikcit':a};
const schedSlots=date=>{const s=((S.settings||{}).sched||{}).slots;if(Array.isArray(s)&&s.length)return s.slice().sort((x,y)=>x.t.localeCompare(y.t));return bdOn()?SCHED_SSB:SCHED_SS};
/* slot (tarikh, masa, akaun) masih wujud dan jenisnya padan dengan video? Tidak = video Auto dapat slot baru */
/* 8 Dis 2026 (Mira): POV = @miracikcit sahaja, ganti SATU slot hard sell (4 pm dulu) pada hari ada POV, bukan slot creative */
const isPovRow=r=>!!r&&r.tab==='NON'&&/^POV\b/i.test(String((r.group||{}).name||''));
const slotFit=(r,x)=>x.a===BONDA?(!!bdTopic(r)&&(x.k==='C'?r.tab==='NON':r.tab==='PRODUCTS')):isAiRow(r)?x.k==='A'&&x.a==='miracikcitjuga':isPovRow(r)?x.k==='J'&&x.a==='miracikcit':r.tab==='NON'?x.k==='C'&&x.a==='miracikcit':x.k==='J';
const schedSlotOk=(r,s)=>schedSlots(s.date).some(x=>x.t===s.time&&x.a===s.acc&&slotFit(r,x));
const timeLbl=t=>{const m=String(t||'').match(/^(\d{1,2}):(\d{2})/);if(!m)return t||'';let h=+m[1];const ap=h>=12?'pm':'am';h=h%12||12;return h+(m[2]!=='00'?':'+m[2]:'')+ap};
const schKey=r=>r.tab+'|'+r.row;
const schFixed=st=>/^(scheduled|tetap)$/i.test(st);
function addDays(d,n){const x=new Date(d+'T00:00:00');x.setDate(x.getDate()+n);return ymd(x)}
const dayDiff=(a,b)=>Math.round((new Date(b+'T00:00:00')-new Date(a+'T00:00:00'))/864e5);
function schedPrio(g){/* deadline sample paling dekat dulu */
  const it=(typeof activeSamples==='function'?activeSamples():[]).find(x=>itMatch(x,g.name));return it&&it.sample&&it.sample.postBy||'9999-99-99'}

/* ---------- 15 Dis 2026 (Mira, Lakaran 2 jadual posting) ----------
   Kad DAH MULA = ada tick mana-mana platform tapi belum Settled: masuk kotak Finish these (To Post + Home), tak pernah dislot semula.
   Keluar dulu: Post now SEBELUM hari slotnya (readymeta.pnow) = slot asal dilepaskan untuk video lain. Tick schedule biasa = kekal di slot (17 Dis).
   Selepas Settled kad kekal 1 minit dengan butang Undo (Mira selalu tertekan). */
const rowStarted=r=>!isSettled(r)&&postStarted(r);   /* 15 Dis (lakaran missed): Shopee tak dikira, sheet.js postStarted */
const SETTLE_HOLD=60000;
const justSettled=r=>{const m=get('readymeta',rmKey(r))||{};return m.settled===true&&Date.now()-(+m.settledAt||0)<SETTLE_HOLD};
const rowStartDay=r=>{const a=(get('readymeta',rmKey(r))||{}).startAt;return a?ymd(new Date(+a)):ymd(nowMY())};
/* 17 Dis 2026 (Mira: Awana P2 schedule TikTok untuk esok, kad tercabut dari slot 7am dan diganti Lagu Peti Parcel). Mira pilih "Schedule = kekal":
   tick TikTok / IG / FB sebelum hari slot = Mira SCHEDULE untuk hari slot tu, kad KEKAL pegang slot. Slot dilepas hanya bila Mira tekan Post now
   (readymeta.pnow, A.postNow) sebelum hari slot, atau Settled awal (settledAt). Dulu startAt sahaja = keluar dulu. */
const pnowDay=r=>{const a=(get('readymeta',rmKey(r))||{}).pnow;return a?ymd(new Date(+a)):''};
const outEarly=r=>{const d=pnowDay(r);return !!d&&!!r.sch.date&&d<r.sch.date};
/* ---------- 15 Dis 2026 (Mira lulus lakaran missed J4b13fMabt8GnFFYLTkuxT, no. 5–7) ----------
   readymeta: moved = tarikh slot terakhir yang terlepas, movedTo = tarikh baru, missN = berapa kali terlepas (data lama tanpa missN = 1).
   missNext: perubahan readymeta selepas pelan dikira (autoSched). Kad Auto yang ditolak ke belakang lagi (lorong undur, hari render) = movedTo ikut, label kekal.
   missInfo: {n, last} untuk label "Missed 2× · last 14 Dec" (tpMoved, jadual.js). missAsk: terlepas MISS_ASK kali = Your turn (Post now atau Excluded).
   planBad: PENJAGA. Kad belum mula post yang pelan masih letak pada masa yang dah lepas = langgar peraturan (baris merah Home, alerts.js). Patut sentiasa kosong. */
const MISS_ASK=3;
function missNext(rm,v,r){if(!v||!v.date)return null;
  if(v.moved){if(rm.moved===v.moved&&rm.movedTo===v.date)return null;return {moved:v.moved,movedTo:v.date,missN:rm.moved===v.moved?(rm.missN||1):(rm.missN||(rm.moved?1:0))+1}}
  if(rm.moved&&rm.movedTo&&rm.movedTo!==v.date&&/^auto$/i.test(v.status||'')&&!isSettled(r)&&!postStarted(r))return {movedTo:v.date};
  return null}
function missInfo(r,v){if(!v||v.status==='Excluded'||isSettled(r))return null;const rm=get('readymeta',rmKey(r))||{};
  if(v.moved){const p=missNext(rm,v,r);return {n:(p&&p.missN)||rm.missN||1,last:v.moved}}
  return rm.moved&&rm.movedTo===v.date?{n:rm.missN||1,last:rm.moved}:null}
const missAsk=(r,v)=>{const m=!postStarted(r)&&missInfo(r,v);return m&&m.n>=MISS_ASK?m:null};
function planBad(groups,plan,now){now=now||nowMY();const td=ymd(now),nt=pad(now.getHours())+':'+pad(now.getMinutes()),L=[];
  (groups||[]).forEach(g=>g.rows.forEach(r=>{const v=plan.get(schKey(r));if(!v||!v.date||!v.time||v.free||v.wait||/^(excluded|posted)$/i.test(v.status||'')||isSettled(r)||postStarted(r))return;
    if(v.date<td||(v.date===td&&v.time<=nt))L.push({r,v})}));return L}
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
/* 15 Dis 2026 (Mira, Lakaran 2 no. 8): kunci projek. Produk = nama produk. Creative = dua perkataan pertama nama kad (Pasang Almari 2..5 = satu projek).
   POV = projek video asal (pov.src), atau folder POV tu kalau tiada video asal. Projek sama TAK berturut hari pada akaun sama. */
function povDocOf(r){if(r.tab!=='NON')return null;const F=(((S.sync||{}).topost||{}).files)||[];
  return (S.pov||[]).find(x=>x.final&&(String(x.row)===String(r.row)||F.some(f=>f.name===x.final&&f.sr&&f.sr.tab==='NON'&&+f.sr.row===r.row)))||null}
const w2=t=>String(t||'').toUpperCase().replace(/^POV\s+/,'').replace(/[^A-Z0-9 ]+/g,' ').trim().split(/\s+/).slice(0,2).join(' ');
function projKey(r,groups){if(r.tab!=='NON')return 'p|'+nrm(r.group.name);
  if(isPovRow(r)){const m=povMainOf(r,groups);if(m)return projKey(m,groups);const d=povDocOf(r);if(d&&d.src)return 'n|'+w2(String(d.src).split('/').filter(Boolean).pop())}
  return 'n|'+w2(r.group.name)}
function schedPlan0(groups,now){now=now||nowMY();const today=ymd(now),nowT=pad(now.getHours())+':'+pad(now.getMinutes());
  /* v6 (15 Dis): lorong tetap baru + projek tak berturut = semua Auto DAN Tetap tanpa tick disemak semula SEKALI (settings sched.v). Lepas tu Tetap (Mira seret) dihormati */
  const resort=(((S.settings||{}).sched||{}).v||0)<6;
  const out=new Map(),occ=new Map(),last={},prodDay=new Set(),moved=new Map(),PD=new Map();
  /* 15 Dis (Mira): slot yang masa dah lalu TIDAK diisi lagi. Video terlepas = esok masa sama (blok lorong di bawah) */
  const later=(d,t)=>d>today||(d===today&&String(t||'')>nowT);
  let rows=[];groups.forEach(g=>g.rows.forEach(r=>{if(g.tab==='PRODUCTS'&&!r.vid)return;
    /* 15 Dis 2026 (Mira, lakaran missed no. 2): status Scheduled tanpa tick TikTok / IG / FB = kesan tick Shopee lama (kad terkunci). Kembali Auto, ikut peraturan missed semula.
       Tick Shopee tak disentuh. autoSched tulis Auto ke Sheet */
    if(/^scheduled$/i.test(r.sch.status||'')&&!postStarted(r)&&!isSettled(r))r=Object.assign({},r,{sch:Object.assign({},r.sch,{status:'Auto'})});
    rows.push(r)}));
  const pkey=r=>r.tab==='NON'?'':nrm(r.group.name);
  const PKC=new Map(),pk=r=>{const k=schKey(r);if(!PKC.has(k))PKC.set(k,projKey(r,groups));return PKC.get(k)};
  const pdS=(r,a)=>{const k=pk(r)+'|'+a;if(!PD.has(k))PD.set(k,new Set());return PD.get(k)};
  const sameDay=(r,a,d)=>pdS(r,a).has(d);
  const near=(r,a,d,skip)=>{const s=pdS(r,a);return [d,addDays(d,-1),addDays(d,1)].some(x=>x!==skip&&s.has(x))};   /* skip = tarikh video tu sendiri */
  const tick=postStarted;   /* 15 Dis (lakaran missed no. 1): tick Shopee tak kunci kad */
  const put=(r,v)=>{if(moved.has(schKey(r)))v.moved=moved.get(schKey(r));out.set(schKey(r),v);if(v.date&&v.time){const dd=v.free?v.live:v.date;if(!v.free)occ.set(v.date+'|'+v.time+'|'+v.acc,r);
      const p=pkey(r);if(p&&dd){prodDay.add(p+'|'+v.acc+'|'+dd);if(!last[p]||last[p]<dd)last[p]=dd}if(dd&&v.acc&&v.status!=='Excluded')pdS(r,v.acc).add(dd)}};   /* free = kad keluar dulu, tak pegang slot (live = hari mula post) */
  const unput=(r,v)=>{occ.delete(v.date+'|'+v.time+'|'+v.acc);const p=pkey(r);if(p)prodDay.delete(p+'|'+v.acc+'|'+v.date);pdS(r,v.acc).delete(v.date)};
  /* 15 Dis 2026 (Mira, Lakaran 2 no. 3): TERLEPAS SLOT. Masa slot dah lalu + tiada tick = esok masa sama (lorong sama).
     Video di belakangnya dalam lorong sama undur sehari, berhenti bila jumpa slot kosong. Lorong lain tak berubah. Kad bertick / Scheduled tak dialih (dilangkau). */
  {const early=r=>tick(r)&&outEarly(r);
   const mov=r=>{const s=r.sch;return !isSettled(r)&&s.date&&s.time&&s.acc&&!tick(r)&&!/^(excluded|scheduled|posted)$/i.test(s.status||'')&&!povWait(r,groups)};
   const lanes=new Map(),fixed=new Set(),adj=new Map();
   rows.forEach(r=>{const s=r.sch;if(!s.date||!s.time||!s.acc)return;if(mov(r)){if(!schedSlotOk(r,s))return;   /* lorong salah (POV di slot creative, masa lama) = disusun semula di bawah, tak tolak video lain */
      const k=s.acc+'|'+s.time;if(!lanes.has(k))lanes.set(k,[]);lanes.get(k).push(r)}
     else if(!isSettled(r)&&!early(r)&&!/^excluded$/i.test(s.status||''))fixed.add(s.date+'|'+s.time+'|'+s.acc)});
   const bd=(a,b)=>a.sch.date.localeCompare(b.sch.date)||a.row-b.row;
   lanes.forEach((L,k)=>{const i=k.indexOf('|'),acc=k.slice(0,i),t=k.slice(i+1),taken=new Set(),free=d=>!taken.has(d)&&!fixed.has(d+'|'+t+'|'+acc);
     const first=later(today,t)?today:addDays(today,1);
     L.filter(r=>!later(r.sch.date,t)).sort(bd).forEach(r=>{let d=first;while(!free(d))d=addDays(d,1);taken.add(d);adj.set(schKey(r),d);moved.set(schKey(r),r.sch.date)});
     L.filter(r=>later(r.sch.date,t)).sort(bd).forEach(r=>{let d=r.sch.date;while(!free(d))d=addDays(d,1);taken.add(d);if(d!==r.sch.date)adj.set(schKey(r),d)})});
   rows=rows.map(r=>adj.has(schKey(r))?Object.assign({},r,{sch:Object.assign({},r.sch,{date:adj.get(schKey(r))})}):r)}
  const R0=new Map(rows.map(r=>[schKey(r),r]));
  /* 11 Dis 2026 (grid IG To Post): IG / FB hard sell slot @miracikcit yang Mira SERET ke satu slot @miracikcitjuga (readymeta xd / xt + xpin) pegang slot tu; video Auto lain tak boleh masuk */
  rows.forEach(r=>{if(r.tab==='NON'||isAiRow(r))return;const rm=get('readymeta',rmKey(r))||{};/* 13 Dis 2026: IG / FB yang dah DITANDA (xd beku, termasuk yang dah Settled tapi harinya belum sampai) pun pegang slot. Dulu hanya xpin: 3 pasang video bertembung 14 Dis */
    if(rm.xd&&rm.xd>=today&&(r.sched[1]||r.sched[2]||(rm.xpin&&!isSettled(r)))&&r.sch.acc==='miracikcit'&&!/^excluded$/i.test(r.sch.status||''))occ.set(rm.xd+'|'+(rm.xt||'')+'|miracikcitjuga',{})});
  /* 11 Dis 2026 (Fasa 4): unit Photo post yang Mira SERET dalam grid IG ke satu slot (photos units[].gp) pegang slot tu selagi belum semua Scheduled; video Auto lain tak boleh masuk */
  (S.photos||[]).forEach(p=>(p.units||[]).forEach(u=>{if(u&&u.gp&&u.fixed&&u.date&&u.date>=today&&u.time&&u.acc&&!((u.rows||[]).length&&u.rows.every(x=>x.ok)))occ.set(u.date+'|'+u.time+'|'+u.acc,{})}));
  const base=r=>({acc:r.sch.acc,kind:r.tab==='NON'?'Creative':'Jualan',prod:r.group.name});
  const todo=[],aiOff=new Set(),keep=[];   /* aiOff: video AI slot Auto @miracikcit yang kena cari slot @miracikcitjuga */
  const creMis=r=>r.tab==='NON'&&!isAiRow(r)&&r.sch.acc==='miracikcitjuga'&&/^auto$/i.test(r.sch.status)&&!isSettled(r),creFix=rows.some(creMis);
  rows.forEach(r=>{const s=r.sch,st=s.status;
    if(isSettled(r)){let d=s.date,t=s.time;
      /* 10 Dis (Mira): dah post tapi tarikh Sheet masih akan datang (contoh BATH GARDEN 11 & 13 Dis) = tarikh jadi hari Settled, slot dilepaskan untuk video lain.
         Tiada rekod Settled = hari ni tanpa masa (tak pegang slot). */
      if(d&&d>today){const sa=(get('readymeta',rmKey(r))||{}).settledAt;const sd=sa?ymd(new Date(sa)):'';if(sd&&sd<=today)d=sd;else{d=today;t=''}}
      put(r,Object.assign(base(r),{date:d,time:t,status:'Posted'}));return}
    if(/^excluded$/i.test(st)){put(r,Object.assign(base(r),{date:'',time:'',status:'Excluded'}));return}
    /* tarikh dah lepas tanpa masa / akaun dan belum ada tick = masuk semula barisan (yang ada masa dah dialih oleh blok lorong di atas) */
    /* 15 Dis (Mira, Lakaran 2 no. 6): POV dari projek yang ada video utama tunggu sampai video utama Settled. Belum ada tick sahaja; Tetap pun tunggu.
       15 Dis (uji-jadual 7): semak SEBELUM tarikh lepas; dulu POV menunggu yang ada tarikh lama dalam Sheet terus dapat slot */
    {const m=!tick(r)&&povWait(r,groups);if(m){put(r,Object.assign(base(r),{date:'',time:'',acc:'miracikcit',status:'',wait:m.group.name}));return}}
    if(s.date&&s.date<today&&!tick(r)){moved.set(schKey(r),s.date);todo.push(r);return}
    if(s.date&&tick(r)){const sd=pnowDay(r),fr=s.date>=today&&!!s.time&&outEarly(r);   /* bertick = tak dialih walaupun tarikh dah lepas (kad Finish these) */   /* 15 Dis (Mira, Lakaran 2 no. 5): ditick sebelum hari slot = keluar dulu, slot dilepaskan */
      put(r,Object.assign(base(r),{date:s.date,time:s.time,acc:(a=>a!==s.acc&&occ.has(s.date+'|'+s.time+'|'+a)?s.acc:a)(bdAcc(r,s.acc)),status:/^auto$/i.test(st)||!st?'Scheduled':st},fr?{free:1,live:sd}:{}));return}
    if(isAiRow(r)&&s.acc==='miracikcit'&&!schFixed(st)){if(/^auto$/i.test(st))aiOff.add(schKey(r));todo.push(r);return}   /* 6 Dis: slot auto lama video AI di @miracikcit = cari slot @miracikcitjuga */
    if(creFix&&r.tab==='NON'&&!isAiRow(r)&&!schFixed(st)){if(creMis(r))aiOff.add(schKey(r));todo.push(r);return}   /* 8 Dis: ada creative Auto di @miracikcitjuga = susun semula ikut turutan asal */
    /* Auto (dan Tetap sekali masa v6) dalam lorong yang betul = disimpan dulu (keep), disemak peraturan projek di bawah; video urgent / baru render boleh ambil slotnya */
    if(s.date&&s.time&&s.acc&&!tick(r)&&(/^auto$/i.test(st)||!st||(resort&&/^tetap$/i.test(st)))&&later(s.date,s.time)){if(schedSlotOk(r,s))keep.push(r);else todo.push(r);return}
    if(s.date&&s.time&&!tick(r)&&!later(s.date,s.time)&&!/^scheduled$/i.test(st)){moved.set(schKey(r),s.date);todo.push(r);return}   /* terlepas di lorong salah (tak dialih blok lorong) = cari slot baru */
    if(s.date&&s.time&&schFixed(st)&&(s.date>=today)){put(r,Object.assign(base(r),{date:s.date,time:s.time,acc:(a=>a!==s.acc&&occ.has(s.date+'|'+s.time+'|'+a)?s.acc:a)(bdAcc(r,s.acc)),status:st.charAt(0).toUpperCase()+st.slice(1).toLowerCase()}));return}
    todo.push(r)});
  /* 6 Dis 2026 (Mira): produk yang deadline sample dah sampai (postBy <= esok) dan belum ada video dipost = video PERTAMA
     masuk slot paling awal yang ada, tolak video Auto lain ke belakang. Tetap / Scheduled tak disentuh. */
  const rowsOf=new Map();rows.forEach(r=>{const p=pkey(r);if(p){if(!rowsOf.has(p))rowsOf.set(p,[]);rowsOf.get(p).push(r)}});
  const pkN=new Map(),bdUsed=new Set();rows.forEach(r=>{const k=pk(r);pkN.set(k,(pkN.get(k)||0)+1);if(r.sch.acc===BONDA&&!/^excluded$/i.test(r.sch.status||'')&&(bdTopic(r)||tick(r)))bdUsed.add(k)});   /* Bonda: satu video setiap projek (batch 2+) */
  rowsOf.forEach((rs,p)=>{const pr=schedPrio(rs[0].group);if(pr>addDays(today,1))return;
    if(rs.some(r=>isSettled(r)||postStarted(r)))return;
    const cand=rs.filter(r=>!/^excluded$/i.test(r.sch.status)&&!out.has(schKey(r))||keep.includes(r));if(!cand.length)return;
    if(rs.some(r=>out.has(schKey(r))&&schFixed(r.sch.status)&&r.sch.date<=today))return;   /* Mira dah tetapkan hari ni */
    const r=cand.sort((a,b)=>(a.vid||0)-(b.vid||0)||a.row-b.row)[0];const des=accDesig(r);
    const accs=isAiRow(r)?['miracikcitjuga']:des?[des]:SCHED_ACC.includes(r.sch.acc)?[r.sch.acc]:SCHED_ACC;
    for(let d=0;d<14;d++){const date=addDays(today,d);
      const s=schedSlots(date).filter(x=>accs.includes(x.a)&&slotFit(r,x)&&later(date,x.t)&&!occ.has(date+'|'+x.t+'|'+x.a)).sort((x,y)=>x.t.localeCompare(y.t))[0];
      if(!s)continue;const ki=keep.indexOf(r);if(ki>=0)keep.splice(ki,1);const ti=todo.indexOf(r);if(ti>=0)todo.splice(ti,1);
      const j=keep.findIndex(k=>k.sch.date===date&&k.sch.time===s.t&&k.sch.acc===s.a);
      if(j>=0){const bk=keep.splice(j,1)[0];const os=ki>=0?r.sch:null;   /* tukar tempat: video yang ditolak ambil slot lama video urgent */
        if(os&&os.acc===s.a&&!(os.date===date&&os.time===s.t)){const nb=Object.assign({},bk,{sch:Object.assign({},bk.sch,{date:os.date,time:os.time})});R0.set(schKey(nb),nb);keep.push(nb)}else todo.push(bk)}
      put(r,Object.assign(base(r),{date,time:s.t,acc:s.a,status:'Auto'}));break}});
  /* keep disemak ikut masa: slot masih kosong + projek sama tak berturut hari pada akaun sama (15 Dis, Lakaran 2 no. 8). Langgar = masuk barisan semula */
  keep.sort((a,b)=>(a.sch.date+a.sch.time).localeCompare(b.sch.date+b.sch.time));
  for(let i=0;i<keep.length;i++){const r=keep[i],s=r.sch;if(occ.has(s.date+'|'+s.time+'|'+s.acc)||prodDay.has(pkey(r)+'|'+s.acc+'|'+s.date)||(resort?near(r,s.acc,s.date):sameDay(r,s.acc,s.date))){   /* berturut hanya disusun semula masa v6; selepas tu slot yang diisi kerana stok tinggal satu projek kekal (stabil) */keep.splice(i,1);i--;todo.push(r);continue}
    pdS(r,s.acc).add(s.date);occ.set(s.date+'|'+s.time+'|'+s.acc,r)}
  keep.forEach(r=>{const s=r.sch;occ.delete(s.date+'|'+s.time+'|'+s.acc);pdS(r,s.acc).delete(s.date)});   /* didaftar semula oleh put di bawah */
  /* 15 Dis 2026 (Mira: "auto select video untuk Bonda"): projek layak yang belum ada video Bonda = SATU video Auto sedia ada (belum tick, bukan Tetap) dipindah ke lorong Bonda terdekat;
     video yang hook-nya sendiri kena topik dulu, kemudian yang tarikhnya paling jauh (paling kurang ganggu). Slot lamanya dilepas untuk video lain */
  if(bdOn()){const held=new Set(keep.map(r=>r.sch.date+'|'+r.sch.time+'|'+r.sch.acc)),pin=bdPin(),liveN=new Map();rows.forEach(r=>{if(!isSettled(r)&&!/^excluded$/i.test(r.sch.status||''))liveN.set(pk(r),(liveN.get(pk(r))||0)+1)});
    const rmOf=r=>get('readymeta',rmKey(r))||{};   /* Codex 15 Dis: IG / FB yang Mira seret (xpin / xd) tak diusik; projek mesti ada 2 video belum Settled (hari render); slot hari ni tak diganggu kecuali video yang Mira pin */
    for(let d=0;d<14;d++){const date=addDays(today,d);schedSlots(date).filter(x=>x.a===BONDA&&later(date,x.t)&&!occ.has(date+'|'+x.t+'|'+BONDA)&&!held.has(date+'|'+x.t+'|'+BONDA)).forEach(s=>{
      const C=keep.filter(r=>r.sch.acc!==BONDA&&!/^tetap$/i.test(r.sch.status||'')&&slotFit(r,s)&&(pkN.get(pk(r))||0)>=2&&!bdUsed.has(pk(r))&&!near(r,BONDA,date)&&!rmOf(r).xpin&&!rmOf(r).xd&&(pin[pk(r)]===rmKey(r)||((liveN.get(pk(r))||0)>=2&&r.sch.date>today)))
        .sort((x,y)=>(pin[pk(x)]===rmKey(x)?0:1)-(pin[pk(y)]===rmKey(y)?0:1)||(bdHit(bdHook(x))?0:1)-(bdHit(bdHook(y))?0:1)||(y.sch.date+y.sch.time).localeCompare(x.sch.date+x.sch.time));
      const r=C[0];if(!r)return;keep.splice(keep.indexOf(r),1);bdUsed.add(pk(r));put(r,Object.assign(base(r),{date,time:s.t,acc:BONDA,status:'Auto'}))})}}
  /* 9 Dis 2026 (Mira): HARI RENDER. Hari video dirender (masa fail final), sekurang-kurangnya SATU video projek tu masuk jadual hari yang sama:
     jualan = slot jualan; creative = slot creative @miracikcit (7am / 7pm); POV = slot jualan @miracikcit (4 petang dulu); Video AI = slot AI.
     15 Dis (Mira, Lakaran 2 no. 9): penuh = ganti slot video lain yang belum ditick; slot ULANGAN (projek sama berturut sebab stok tinggal satu produk) diganti dulu.
     Render selepas slot terakhir hari tu = kira hari esok. Produk ZZ (ujian) tak dikira. */
  {const U=new Map();((((S.sync||{}).topost||{}).files)||[]).forEach(f=>{const r0=typeof srRow==='function'?srRow(f.sr,groups):null;const r=r0&&R0.get(schKey(r0));if(!r||!f.mtime)return;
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
     const fit=(r,x)=>slotFit(r,x)&&accOf(r).includes(x.a);
     const ord=(x,y)=>(cand.some(isPovRow)?(y.t==='16:00')-(x.t==='16:00'):0)||x.t.localeCompare(y.t);
     for(let d=0;d<14;d++){const date=addDays(d0,d);if(hasDay(u,date))return;if(cand.every(isPovRow)&&povOn.has(date))continue;   /* satu POV sehari */
       const js=schedSlots(date).filter(x=>later(date,x.t)&&!occ.has(date+'|'+x.t+'|'+x.a)).sort(ord);
       let pick=null;
       const rep=k=>near(k,k.sch.acc,k.sch.date,k.sch.date)||keep.some(o=>o!==k&&pk(o)===pk(k)&&o.sch.acc===k.sch.acc&&Math.abs(dayDiff(o.sch.date,k.sch.date))<=1);
       for(const mode of ['free','rep','take'])for(const r of cand){if(pick)break;
         for(const x of js){if(!fit(r,x))continue;const k=kAt(date,x.t,x.a);
           if(mode==='free'?!k:(k&&!inU(u,k)&&!prot.has(k)&&(mode==='take'||rep(k)))){pick={r,x,k};break}}}
       if(!pick)continue;const {r,x,k}=pick;
       if(k){keep.splice(keep.indexOf(k),1);todo.push(k)}   /* video lama ditolak: masuk barisan, dapat slot kosong terdekat */
       const ki=inK(r);if(ki>=0)keep.splice(ki,1);const ti=todo.indexOf(r);if(ti>=0)todo.splice(ti,1);if(isPovRow(r))povOn.add(date);
       put(r,Object.assign(base(r),{date,time:x.t,acc:x.a,status:'Auto'}));return}})}
  keep.forEach(r=>{const s=r.sch;if(occ.has(s.date+'|'+s.time+'|'+s.acc)||prodDay.has(pkey(r)+'|'+s.acc+'|'+s.date)||sameDay(r,s.acc,s.date)){todo.push(r);return}
    put(r,Object.assign(base(r),{date:s.date,time:s.time,acc:s.acc,status:/^tetap$/i.test(s.status||'')?'Tetap':'Auto'}))});
  /* barisan: produk (hard sell), Video AI, creative + POV */
  const Q=new Map(),creQ=[],aiQ=[];
  const posted=p=>(rowsOf.get(p)||[]).some(r=>isSettled(r)||tick(r));
  todo.forEach(r=>{if(r.tab==='NON'){creQ.push(r);return}if(isAiRow(r)){aiQ.push(r);return}const p=pkey(r);if(!Q.has(p))Q.set(p,{p,g:r.group,rows:[],prio:schedPrio(r.group),started:posted(p)});Q.get(p).rows.push(r)});
  const byOld=(a,b)=>String((a.sch.date||'9')+a.sch.time).localeCompare(String((b.sch.date||'9')+b.sch.time))||a.row-b.row;
  creQ.sort(byOld);aiQ.sort((a,b)=>(a.vid||0)-(b.vid||0)||byOld(a,b));   /* 8 Dis: kekal turutan tarikh asal */
  /* pilih satu dari senarai: projek tak berturut dulu; tiada = projek sama berturut juga (stok tinggal satu projek, Mira 15 Dis), tapi tak dua kali sehari */
  const pickNear=(L,a,date,ok)=>{let i=L.findIndex(r=>ok(r)&&!near(r,a,date));if(i<0)i=L.findIndex(r=>ok(r)&&!sameDay(r,a,date));return i};
  const left=()=>[...Q.values()].some(q=>q.rows.length)||creQ.length||aiQ.length;
  for(let d=0;d<90&&left();d++){const date=addDays(today,d);const slots=schedSlots(date),cre=slots.filter(s=>s.k==='C'&&s.a==='miracikcit');
    const free=(x,a)=>later(date,x.t)&&!occ.has(date+'|'+x.t+'|'+(a||x.a));
    /* POV: satu sehari, slot hard sell @miracikcit (4 petang dulu) */
    if(!rows.some(r=>{if(!isPovRow(r))return false;const v=out.get(schKey(r));return !!v&&v.date===date&&v.status!=='Excluded'})){
      const ps=slots.filter(x=>x.a==='miracikcit'&&x.k==='J'&&free(x));const s=ps.find(x=>x.t==='16:00')||ps[ps.length-1];
      const pi=s?pickNear(creQ,'miracikcit',date,isPovRow):-1;if(pi>=0){const r=creQ.splice(pi,1)[0];put(r,Object.assign(base(r),{date,time:s.t,acc:s.a,status:'Auto'}))}}
    cre.forEach(s=>{if(!creQ.length||!free(s))return;
      /* creative dengan akaun dalam Sheet ke akaun tu; yang tiada akaun ke mana-mana slot creative */
      const i=pickNear(creQ,s.a,date,r=>!isPovRow(r)&&(accDesig(r)===s.a||!accDesig(r)));if(i<0)return;
      const r=creQ.splice(i,1)[0];put(r,Object.assign(base(r),{date,time:s.t,acc:s.a,status:'Auto'}))});
    /* Video AI: lorong 9am / 9pm @miracikcitjuga sahaja */
    slots.filter(x=>x.k==='A'&&free(x)).forEach(s=>{const i=pickNear(aiQ,s.a,date,()=>true);if(i<0)return;const r=aiQ.splice(i,1)[0];put(r,Object.assign(base(r),{date,time:s.t,acc:s.a,status:'Auto'}))});
    /* 9 Dis + 15 Dis 2026 (Mira, Lakaran 2): produk yang BELUM PERNAH post jalan dulu, kemudian deadline sample.
       Pusingan 1: satu produk sehari (akaun yang banyak slot kosong dulu); 2: slot jualan yang masih kosong = video kedua produk sama di akaun lain.
       Pusingan 1 + 2 = projek tak berturut hari pada akaun sama. Pusingan 3 + 4 = isi juga walaupun berturut (stok tinggal satu produk), tetap sekali sehari setiap akaun. */
    /* 15 Dis (Lakaran 2 no. 12): Bonda 8 pagi (creative) + 12 tengah hari (hard sell). Projek bertopik, 2 video ke atas, satu sahaja ke Bonda */
    slots.filter(x=>x.a===BONDA&&free(x)).forEach(s=>{const ok=r=>slotFit(r,s)&&(pkN.get(pk(r))||0)>=2&&!bdUsed.has(pk(r))&&!near(r,BONDA,date);let r=null;
      if(s.k==='C'){const i=creQ.findIndex(ok);if(i>=0)r=creQ.splice(i,1)[0]}
      else for(const q of [...Q.values()].filter(q=>q.rows.length).sort((a,b)=>a.prio.localeCompare(b.prio)||(a.g.start-b.g.start))){const i=q.rows.findIndex(ok);if(i>=0){r=q.rows.splice(i,1)[0];q.started=true;break}}
      if(r){bdUsed.add(pk(r));put(r,Object.assign(base(r),{date,time:s.t,acc:BONDA,status:'Auto'}))}});
    const freeJ=a=>slots.filter(x=>x.k==='J'&&x.a===a&&free(x)).length;
    const candAll=[...Q.values()].filter(q=>q.rows.length).sort((a,b)=>(a.started-b.started)||a.prio.localeCompare(b.prio)||(a.g.start-b.g.start));
    for(const [pass,strict] of [[1,1],[2,1],[1,0],[2,0]])for(const q of candAll){const p=q.p;
      (pass===1?SCHED_ACC.slice().sort((x,y)=>freeJ(y)-freeJ(x)):SCHED_ACC).forEach(a=>{if(!q.rows.length||prodDay.has(p+'|'+a+'|'+date))return;
        if(pass===1&&SCHED_ACC.some(b=>prodDay.has(p+'|'+b+'|'+date)))return;
        if(strict&&near(q.rows[0],a,date))return;
        const s=slots.filter(x=>x.k==='J'&&x.a===a).find(x=>free(x,a));if(!s)return;   /* 15 Dis (Lakaran 2): lorong tetap, hard sell tak tumpang slot creative (IG / FB juga hanya 2 lorong untuk hard sell @miracikcit) */
        let i=q.rows.findIndex(r=>r.sch.acc===a||r.acc[0]===a);if(i<0)i=q.rows.findIndex(r=>!SCHED_ACC.includes(r.sch.acc)&&!SCHED_ACC.includes(r.acc[0]));if(i<0)i=0;
        const r=q.rows.splice(i,1)[0];put(r,Object.assign(base(r),{date,time:s.t,acc:a,status:'Auto'}));q.started=true})}}
  /* 15 Dis 2026 (Mira, Lakaran 2 no. 5): slot yang dilepaskan oleh kad keluar dulu = diisi video SETERUSNYA dalam lorong sama (satu langkah sahaja; tarikh video lain tak berubah) */
  out.forEach((v,k)=>{if(!v.free||!later(v.date,v.time)||occ.has(v.date+'|'+v.time+'|'+v.acc))return;let best=null;
    out.forEach((w,k2)=>{const r=R0.get(k2);if(!r||w.status!=='Auto'||w.free||w.acc!==v.acc||w.time!==v.time||!(w.date>v.date)||tick(r)||occ.get(w.date+'|'+w.time+'|'+w.acc)!==r)return;
      if(sameDay(r,v.acc,v.date)||near(r,v.acc,v.date,w.date))return;if(!best||w.date<best.w.date)best={r,w,k2}});
    if(!best)return;unput(best.r,best.w);const nv=Object.assign({},best.w,{date:v.date});out.delete(best.k2);put(best.r,nv)});
  /* 6 Dis: video AI yang tadi di slot auto @miracikcit tapi tiada slot @miracikcitjuga kosong = kosongkan slot lama dalam Sheet. */
  [...[...Q.values()].flatMap(q=>q.rows),...creQ,...aiQ].forEach(r=>{if(aiOff.has(schKey(r))&&!out.has(schKey(r)))put(r,Object.assign(base(r),{date:'',time:'',acc:'',status:''}))});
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
    /* 15 Dis (lakaran missed no. 6): kiraan terlepas (missN) untuk label jujur + Your turn */
    let mv=0;groups.forEach(g=>g.rows.forEach(r=>{const v=plan.get(schKey(r));if(!v)return;const id=rmKey(r),rm=get('readymeta',id)||{id},p=missNext(rm,v,r);if(p){save('readymeta',Object.assign({},rm,p));if(v.moved)mv++}}));
    if((((S.settings||{}).sched||{}).v||0)<6&&typeof saveSettings==='function')saveSettings({sched:Object.assign({},(S.settings||{}).sched,{v:6})});   /* susun semula sekali dah ditulis (v6 = 15 Dis lorong tetap) */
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
    schedSlots(date).forEach(s=>{if(d===0&&s.t<=nowT)return;let used=false;plan.forEach(v=>{if(v.date===date&&v.time===s.t&&v.acc===s.a&&!v.free)used=true});if(used)return;if(s.k==='C')cre[date]++;else if(s.k==='J'&&cap[date][s.a]!=null)cap[date][s.a]++})}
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
  /* 15 Dis 2026 (Mira, Lakaran 2): IG / FB @miracikcitjuga untuk hard sell slot @miracikcit = HARI SAMA, lorong tetap (12pm → 2pm, 4pm → 6pm) */
  const XT=Object.values(SCHED_XT);
  L.sort((a,b)=>(a.v.date+a.v.time).localeCompare(b.v.date+b.v.time)).forEach(({k,v})=>{const pf=SCHED_XT[v.time],o=pf?[pf,...XT.filter(t=>t!==pf)]:XT;
    const t=o.find(t=>!used.has(v.date+'|'+t))||pf||XT[0];used.add(v.date+'|'+t);out.set(k,{date:v.date,time:t})});
  return out}
/* senarai platform satu video: pl kod, i indeks tick Sheet, l label, a akaun ('shopee' = Shopee Video), d tarikh post, x = IG / FB di @miracikcitjuga, none = tiada slot */
/* 12 Dis 2026 (Mira): kad creative / POV dan soft sell ada butang YouTube juga. Soft sell = baris PRODUCTS yang kad kerjanya Soft sell (cat soft) atau Soft VO. Video AI tidak. */
const isSoftRow=r=>!!r&&r.tab==='PRODUCTS'&&!isAiRow(r)&&(S.items||[]).some(it=>(it.cat==='soft'||it.mode==='vo')&&itMatch(it,(r.group||{}).name||''));
const hasYT=r=>!isAiRow(r)&&(r.tab==='NON'||isSoftRow(r));
function plRoute(r,v,X){v=v||{};const hs=r.tab!=='NON',a=v.acc||'',L=[];
  /* 15 Dis 2026 (Mira, Lakaran 2): Video AI = TikTok abgwah & miracikcit (satu akaun) + IG / FB @miracikcitjuga; slot 9am juga TikTok @miracikcitjuga (tick readymeta.tj, i 8) */
  if(isAiRow(r)){L.push({pl:'tt',i:0,l:'TT abgwah',a:'abgwah',d:v.date||''});if(v.time===AI_TJ||(get('readymeta',rmKey(r))||{}).tj)L.push({pl:'tt',i:8,l:'TT juga',a:'miracikcitjuga',d:v.date||''});
    [['ig',1,'IG'],['fb',2,'FB']].forEach(([pl,i,l])=>L.push({pl,i,l,a:'miracikcitjuga',d:v.date||''}))}
  else if(a===BONDA){L.push({pl:'tt',i:0,l:'TT Bonda',a:BONDA,d:v.date||''});[['ig',1,'IG'],['fb',2,'FB']].forEach(([pl,i,l])=>L.push({pl,i,l,a:'miracikcit',d:v.date||''}))}   /* 15 Dis: Bonda = TikTok Bonda, IG / FB @miracikcit */
  else if(schedXNeed(r,v)){const x=(X&&X.get(schKey(r)))||{none:1};L.push({pl:'tt',i:0,l:'TikTok',a,d:v.date||''});
    [['ig',1,'IG'],['fb',2,'FB']].forEach(([pl,i,l])=>L.push({pl,i,l,a:'miracikcitjuga',d:x.date||'',t:x.time||'',x:1,none:!x.date&&!r.sched[i]}))}
  else [['tt',0,'TikTok'],['ig',1,'IG'],['fb',2,'FB']].forEach(([pl,i,l])=>L.push({pl,i,l,a,d:v.date||''}));
  if(hs||!isAiRow(r)||r.sched[3])L.push({pl:'sv',i:3,l:'Shopee Video',a:'shopee',d:v.date||''});
  /* 15 Dis 2026 (Mira, lakaran missed no. 6 + Soalan 1 A): butang platform SENTIASA tunjuk masa yang belum lepas. Platform belum ditick yang masanya dah lepas
     (kad separuh post kekal SATU kad di tarikh asal dalam Finish these) = masa sama, hari terdekat yang masa tu belum lepas (hari ni kalau sempat, kalau tidak esok).
     was = tarikh asal. Shopee tiada masa, tak diubah */
  {const n=nowMY(),td=ymd(n),nt=pad(n.getHours())+':'+pad(n.getMinutes());
   L.forEach(p=>{if(p.pl==='sv'||!p.d||tpOn(r,p.i))return;const t=p.x?p.t:v.time;if(!t||p.d>td||(p.d===td&&t>nt))return;p.was=p.d;p.d=t>nt?td:addDays(td,1);p.t=t})}
  return L}
const rowRoute=r=>{const g=parseSheet()||[],plan=schedPlan(g);return plRoute(r,plan.get(schKey(r))||{acc:r.sch.acc,date:r.sch.date},schedX(g,plan))};
