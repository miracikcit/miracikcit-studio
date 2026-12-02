/* ---------- Imbang Dua Akaun (29 Nov 2026, Mira lulus lakaran https://claude.ai/artifact/9Z9nrBWHPt96h3uffGju62) ----------
   Fasa 1: (1) jadual Creative/Tips naik sikit-sikit (sched.js SCHED_DEF, MIX_GOAL), (2) tanda Soft / Hard setiap video produk,
   (3) kad Imbang di Home: campuran minggu ni, peralihan TikTok @miracikcit ke soft, semakan komisen.
   Peraturan platform: @miracikcit IG + FB = soft SAHAJA. @miracikcit TikTok beralih hard -> soft dalam 4 langkah (2 minggu setiap satu).
   @miracikcitjuga = hard. Video Hard @miracikcit = TikTok (+ Shopee Video) sahaja, IG / FB dikunci.
   Data: readymeta/<rmKey>.sell = 'soft' | 'hard'. settings/main.imbang = {start, base, step 1-4, stepAt, held, kom:{<isnin>: RM}}. 0 token. */
const IMB_HARD=[100,75,50,25,0];          /* % video produk TikTok @miracikcit yang hard, ikut langkah */
const IMB_GATE=.85;                        /* komisen bawah 85% garis asas = tahan */

/* Gaya jualan satu baris Sheet: '' = belum ditanda (hanya @miracikcit produk) */
function sellOf(r,acc){if(r.tab==='NON')return 'creative';const rm=get('readymeta',rmKey(r))||{};if(rm.sell)return rm.sell;
  return (acc||r.sch.acc)==='miracikcitjuga'?'hard':''}
/* Platform i (0 TT, 1 IG, 2 FB, 3 SV) dibenarkan? @miracikcit produk: IG/FB hanya bila Soft */
/* 2 Dis 2026 (Mira): "video soft hanya untuk IG dan FB miracikcit, video lain masuk miracikcitjuga, buka balik caption": IG / FB tak dikunci lagi; Hard pada @miracikcit = pindah ke @miracikcitjuga (A.sellSet) */
function plOk(r,i,acc){return true}
const sellChip=(r,v)=>{if(r.tab==='NON'||!v.acc)return '';const s=sellOf(r,v.acc),id=esc(rmKey(r));
  if(v.acc==='miracikcitjuga')return `<button type="button" class="sellb on h" data-act="sellSet" data-id="${id}" data-x="${s==='hard'?'soft':'hard'}" aria-label="Tukar gaya jualan">${s==='soft'?'Soft':'Hard'}</button>`;
  return `<span class="sellg${s?'':' need'}" role="group" aria-label="Gaya jualan">${['soft','hard'].map(k=>`<button type="button" class="sellb${s===k?' on':''}${k==='hard'?' h':''}" data-act="sellSet" data-id="${id}" data-x="${k}" aria-pressed="${s===k}">${k==='soft'?'Soft':'Hard'}</button>`).join('')}</span>`};
A.sellSet=el=>{const id=el.dataset.id,k=el.dataset.x;const rm=get('readymeta',id)||{id};save('readymeta',Object.assign({},rm,{sell:k}));
  const r=(parseSheet()||[]).flatMap(g=>g.rows).find(x=>rmKey(x)===id),sk=r&&schKey(r),v=sk&&schedPlan(parseSheet()).get(sk);
  if(k==='hard'&&v&&v.acc==='miracikcit'&&v.status!=='Posted'&&typeof schSet==='function'){schSet(sk,{acc:'miracikcitjuga',date:'',time:'',status:''},'Hard: dipindah ke @miracikcitjuga, slot baru dipilih');return}
  toast(k==='hard'?'Hard: post di @miracikcitjuga':'Soft: @miracikcit IG, FB dan TikTok')};

/* Isnin minggu ni / minggu lepas */
const imbMon=d=>{const x=new Date(d+'T00:00:00');const w=(x.getDay()+6)%7;return addDays(d,-w)};
const imbSet=()=>Object.assign({kom:{}},(S.settings||{}).imbang||{});
function imbSave(p){saveSettings({imbang:Object.assign(imbSet(),p)})}

/* Campuran 7 hari ke depan (hari ni + 6) dari pelan jadual, tanpa Excluded: yang masih boleh diubah */
function imbWeek(plan,groups,today){const m0=today,m1=addDays(today,6);const by={};SCHED_ACC.forEach(a=>by[a]={c:0,j:0,hard:0,soft:0,none:0});
  const rows=new Map();groups.forEach(g=>g.rows.forEach(r=>rows.set(schKey(r),r)));
  plan.forEach((v,k)=>{if(!v.date||v.date<m0||v.date>m1||!by[v.acc]||v.status==='Excluded')return;const o=by[v.acc];if(v.kind==='Creative'){o.c++;return}o.j++;
    if(v.acc==='miracikcit'){const s=sellOf(rows.get(k),v.acc);o[s||'none']++}});
  return {m0,m1,by}}
const imbTarget=a=>{const s=schedSlots().filter(x=>x.a===a);return s.length?Math.round(s.filter(x=>x.k==='C').length/s.length*100):0};

function imbangHome(){if(!sheetRaw.PRODUCTS)return '';const groups=parseSheet();if(!groups)return '';const plan=schedPlan(groups);const today=ymd(new Date());
  const W=imbWeek(plan,groups,today),st=imbSet();
  const accs=SCHED_ACC.map(a=>{const o=W.by[a],n=o.c+o.j,pct=n?Math.round(o.c/n*100):0,tg=imbTarget(a);const need=Math.max(0,Math.ceil(tg*n/100)-o.c);
    return `<div class="imbacc"><div class="imbl"><b>@${esc(a)}</b><span>${o.c} Creative/Tips · ${o.j} jualan</span></div>
      <div class="imbbar" role="img" aria-label="Creative/Tips ${pct}%, sasaran ${tg}%"><i style="width:${pct}%"></i><em style="left:${tg}%"></em></div>
      <div class="imbs">${n?(need&&pct<tg-5?`<button type="button" class="imbw" data-act="go" data-id="to-shoot">Perlu ${need} lagi Creative/Tips · idea ›</button>`:`<span class="imbok">${pct}% · ikut sasaran ${tg}%</span>`):'<span class="imbok">Belum ada post 7 hari ni</span>'}<span class="imbg">matlamat ${MIX_GOAL[a]}%</span></div></div>`}).join('');
  /* video @miracikcit produk yang belum ditanda, dari hari ni ke depan */
  let untag=0;groups.forEach(g=>g.rows.forEach(r=>{const v=plan.get(schKey(r));if(v&&v.acc==='miracikcit'&&r.tab!=='NON'&&v.status!=='Posted'&&v.date&&v.date>=today&&!sellOf(r,v.acc))untag++}));
  /* peralihan TikTok */
  let tt;if(!st.base){tt=`<p class="imbp">Isi purata komisen TikTok seminggu untuk 4 minggu lepas (@miracikcit + @miracikcitjuga dicampur). Ini garis asas peralihan ke soft.</p>
      <div class="imbin"><span>RM</span><input class="inp" id="imbBase" inputmode="decimal" placeholder="contoh 850"><button class="btn solid tab" data-act="imbStart">Mula</button></div>`}
  else{const step=Math.min(4,Math.max(1,st.step||1)),hp=IMB_HARD[step],o=W.by.miracikcit;const lw=addDays(imbMon(today),-7);
    const ks=Object.keys(st.kom||{}).sort();const lk=ks[ks.length-1];const lr=lk?Math.round(st.kom[lk]/st.base*100):null;
    const ask=lw>=imbMon(st.start||today)&&st.kom[lw]==null;
    tt=`<div class="imbstep">${[1,2,3,4].map(i=>`<i class="${i<step?'d':i===step?'on':''}">${IMB_HARD[i]}%</i>`).join('')}</div>
      <p class="imbp"><b>Langkah ${step}${st.held?' · ditahan':''}:</b> ${hp?`${hp}% video produk TikTok @miracikcit hard (lebih kurang ${Math.round(hp/25)} dari 4)`:'soft sahaja. Hard sell kau duduk di @miracikcitjuga'}. 7 hari ni: ${o.hard} hard, ${o.soft} soft${o.none?`, ${o.none} belum ditanda`:''}.</p>
      ${lr!=null?`<p class="imbp ${lr>=IMB_GATE*100?'ok':'bad'}">Komisen terakhir RM${esc(String(st.kom[lk]))} = ${lr}% garis asas (RM${esc(String(st.base))})</p>`:''}
      ${ask?`<div class="imbin"><span>Komisen TikTok minggu lepas RM</span><input class="inp" id="imbKom" inputmode="decimal" placeholder="dua akaun"><button class="btn solid tab" data-act="imbKom">Simpan</button></div>`:''}`}
  return `<div class="card glass hpc imb"><div class="hphd"><span><strong>Imbang akaun</strong><em>${esc(dmy(W.m0))} – ${esc(dmy(W.m1))}</em></span></div>
    ${accs}
    ${untag?`<button type="button" class="tpchip w imbtag" data-act="go" data-id="ready"><b>${untag}</b> video @miracikcit belum ditanda Soft / Hard ›</button>`:''}
    <p class="eyebrow" style="margin:12px 0 5px">TikTok @miracikcit ke soft</p>${tt}</div>`}

A.imbStart=()=>{const b=parseFloat(($('#imbBase')||{}).value);if(!(b>0)){toast('Isi jumlah RM dulu');return}
  const t=ymd(new Date());imbSave({base:b,start:t,step:1,stepAt:t,held:false,kom:{}});toast('Peralihan bermula: langkah 1, 75% hard')};
/* Simpan komisen minggu lepas, kemudian semak sama ada naik, tahan atau undur langkah (setiap 2 minggu) */
A.imbKom=()=>{const v=parseFloat(($('#imbKom')||{}).value);if(!(v>=0)||$('#imbKom').value===''){toast('Isi jumlah RM dulu');return}
  const t=ymd(new Date()),lw=addDays(imbMon(t),-7);const st=imbSet();st.kom=Object.assign({},st.kom,{[lw]:v});let msg='Disimpan';
  if(dayDiff(st.stepAt||st.start,t)>=14){const ks=Object.keys(st.kom).filter(k=>k>=imbMon(st.stepAt||st.start)).sort().slice(-2);
    const avg=ks.length?ks.reduce((n,k)=>n+(+st.kom[k]||0),0)/ks.length:v;const ok=avg>=st.base*IMB_GATE;
    if(ok){if((st.step||1)<4){st.step=(st.step||1)+1;msg='Komisen okay. Naik ke langkah '+st.step+': '+IMB_HARD[st.step]+'% hard'}else msg='Komisen okay. Kekal soft sahaja';st.held=false}
    else if(!st.held){st.held=true;msg='Komisen jatuh lebih 15%. Langkah ditahan 2 minggu'}
    else{st.step=Math.max(1,(st.step||1)-1);st.held=false;msg='Komisen masih rendah. Undur ke langkah '+st.step}
    st.stepAt=t}
  imbSave(st);toast(msg)};
/* 2 Dis 2026 (Mira: "kenapa IG dan FB tak ada caption?"): butang IG / FB dikunci dulu senyap sahaja; kini tekan = terangkan kenapa */
A.plLock=el=>toast(el.dataset.x==='hard'?'Video Hard: @miracikcit post TikTok sahaja. Tekan Soft kalau nak IG dan FB':'Tekan Soft dulu (atas tajuk video), baru caption IG dan FB keluar');
