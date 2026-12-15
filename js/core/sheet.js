/* ---------- Google Sheet CONTENT 2026 ---------- */
const SHEET_ID='1JryxaXeebnpFbAcZWGW_UkxUS7H7EkMBFgdE_14Y9Kw',GS='Google Sheets',PLAT4=['TT','IG','FB','SV'];
const SH={PRODUCTS:{range:'PRODUCTS!A1:Z',q:'PRODUCTS',sched:6,posted:10,acc:14,sc:20},NON:{range:"'NON PRODUCT'!A1:U",q:"'NON PRODUCT'",sched:3,posted:7,acc:11,sc:15}};
/* 24 Nov: lajur jadual posting (PRODUCTS U:Z, NON P:U): Tarikh, Masa, Akaun, Jenis, Produk, Status */
const schOf=(r,c)=>({date:schDate(r[c]),time:String(r[c+1]||'').trim(),acc:String(r[c+2]||'').trim(),kind:String(r[c+3]||'').trim(),prod:String(r[c+4]||'').trim(),status:String(r[c+5]||'').trim()});
function schDate(v){v=String(v||'').trim();let m=v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);if(m)return m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0');m=v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);if(m)return m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0');return ''}
const sheetRaw={PRODUCTS:null,NON:null};
/* 3 Dis 2026: data Sheet dari cache phone (storedAt 0) belum segar; autoSheet tulis ikut nombor baris, jadi tunggu data dari internet */
const sheetLive={};const sheetIsLive=()=>Object.keys(sheetRaw).every(k=>!sheetRaw[k]||sheetLive[k]);let sheetState='off',sheetErr=null,sheetAt=0;
const isT=v=>v===true||String(v).toUpperCase()==='TRUE';
function parseSheet(){const M=rmScope();if(M){if(!('ps' in M))M.ps=parseSheet0();return M.ps}return parseSheet0()}
function parseSheet0(){
  if(!sheetRaw.PRODUCTS&&!sheetRaw.NON)return null;
  const groups=[];let g=null,seq=0;
  (sheetRaw.PRODUCTS||[]).forEach((r,i)=>{const rn=i+1;if(rn<5)return;r=r||[];
    if(String(r[3]||'').trim()!==''){seq++;const c=String(r[2]||'').trim();g={tab:'PRODUCTS',name:String(r[1]||'').trim(),no:String(r[0]||'').trim()||String(seq),shopee:isUrl(c)?c:'',tt:'',start:rn,rows:[],kind:String(r[17]||'').trim(),price:String(r[18]||'').trim()};groups.push(g)}
    else if(g){const c=String(r[2]||'').trim();if(isUrl(c)&&!g.tt)g.tt=c}
    if(g&&String(r[4]||'').trim()!=='')g.rows.push({tab:'PRODUCTS',row:rn,vid:String(r[4]),caption:r[5]||'',sched:[6,7,8,9].map(c=>isT(r[c])),posted:[10,11,12,13].map(c=>isT(r[c])),acc:[String(r[14]||'').trim(),String(r[15]||'').trim()],sub:String(r[16]||''),sch:schOf(r,20),group:g})});
  let nseq=0;(sheetRaw.NON||[]).forEach((r,i)=>{const rn=i+1;if(rn<5)return;r=r||[];const nm=String(r[1]||'').trim();if(!nm)return;nseq++;
    const ng={tab:'NON',name:nm,rows:[],start:rn,no:String(r[0]||'').trim()||String(nseq)};ng.rows.push({tab:'NON',row:rn,vid:'',caption:r[2]||'',sched:[3,4,5,6].map(c=>isT(r[c])),posted:[7,8,9,10].map(c=>isT(r[c])),acc:[String(r[11]||'').trim(),String(r[12]||'').trim()],sub:String(r[13]||''),sch:schOf(r,15),group:ng});groups.push(ng)});
  /* 3 Dis: rekod lama kekal pada kemunculan pertama; batch seterusnya ada kunci sendiri. */
  const seen=new Set();groups.forEach(g=>g.rows.forEach(r=>{const key=nrm(g.name)+'-'+(r.vid||'0');
    r.metaKey=seen.has(key)?(g.no?key+'-b'+nrm(g.no):r.tab+'-'+r.row+'-'+key):key;seen.add(key);
    if(g.tab==='NON'&&!g.shopee)g.shopee=(get('readymeta',r.metaKey)||{}).shopee||''}));   /* 7 Dis: NON PRODUCT tiada lajur link, link Shopee disimpan dalam readymeta */   /* 3 Dis: ikut nombor batch, bukan baris */
  return groups}
/* 15 Dis 2026 (Mira lulus lakaran missed J4b13fMabt8GnFFYLTkuxT, no. 1 + 3): SATU tempat sahaja jawab "kad ni dah mula post?".
   Ya = tick TikTok / IG / FB (lajur Scheduled atau Posted, indeks 0–2) atau TikTok juga Video AI (readymeta.tj).
   Shopee (indeks 3) TAK dikira: Mira tick Shopee setiap pagi dalam kotak Shopee Video; dulu tick tu kunci kad di tarikh lama (7 kad 15 Dis).
   Semua tempat (jadual, Finish these, grid IG, Undo, Settled lama, startAt) guna postStarted. JANGAN tulis r.sched.some(Boolean) lagi (uji-jadual.mjs semak). */
const PL_START=[0,1,2];
const postStarted=r=>!!r&&(PL_START.some(i=>r.sched[i]||r.posted[i])||!!(get('readymeta',rmKey(r))||{}).tj);
const isPub=r=>postStarted(r)&&(PL_START.some(i=>r.sched[i])?r.sched.every((sc,i)=>!sc||r.posted[i]):r.posted.every(Boolean));
/* tick pertama TikTok / IG / FB (atau TT juga) pada kad belum mula = hari kad mula keluar (readymeta.startAt, stPl 1).
   startAt tanpa stPl = datang dari tick Shopee sebelum 15 Dis: tak dikira, ditulis semula (kalau tidak, tick TikTok esok dikira "keluar dulu" dan slot dilepas) */
const startPatch=(x,rm)=>!postStarted(x)&&!(rm.startAt&&rm.stPl&&Date.now()-rm.startAt<=2*864e5)?{startAt:Date.now(),stPl:1}:{};
/* 5 Dis 2026 (Mira: Awana / Skytropolis tak masuk jadual): 5 video Genting semua dipadan ke kad GENTING AWANA 4 ikut nama.
   Final dari Mac mini kini bawa baris Sheet sebenar (sync/topost files[].sr {tab,row,vid?}); padan ikut itu dulu. */
const srRow=(sr,groups)=>{if(!sr)return null;for(const g of groups)for(const r of g.rows){if(r.tab!==sr.tab)continue;if(sr.tab==='NON'?r.row===+sr.row:(String(r.vid)===String(sr.vid)&&!!sr.name&&nrm(g.name)===nrm(sr.name)))return r}return null};   /* PRODUCTS: baris boleh beralih, padan nama produk + VID */
const fileSr=name=>((((S.sync||{}).topost||{}).files||[]).find(x=>x.name===name)||{}).sr;
function matchFile(name,groups){{const r=srRow(fileSr(name),groups);if(r)return r.group}
  const t=name.replace(/\.(mp4|mov|m4v)$/i,'').split(/[_-]+/);const t1=nrm(t[0]),t2=nrm(t[1]);
  const taken=new Set((((S.sync||{}).topost||{}).files||[]).map(x=>srRow(x.sr,groups)).filter(r=>r&&r.tab==='NON').map(r=>r.group));   /* kad yang dah ada video tepat tak ambil video lain ikut nama */
  let c=groups.filter(g=>{const gn=nrm(g.name);return gn&&t1&&!taken.has(g)&&(gn.startsWith(t1)||t1.startsWith(gn))});
  if(c.length>1&&t2&&!/^\d+$/.test(t2)){const c2=c.filter(g=>nrm(g.name).includes(t2));if(c2.length)c=c2}
  /* 24 Nov: ayat hook video (dari Mac) lawan nama kad Sheet: Genting_1 "Berapa BAJET sebenar naik Genting" -> "BERAPA BAJET TRIP GENTING" */
  {const f=(((S.sync||{}).topost||{}).files||[]).find(x=>x.name===name);const hw=f&&f.hook?String(f.hook).toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(w=>w.length>=4):[];
   if(hw.length){const sc=g=>{const n=' '+String(g.name).toLowerCase()+' ';return hw.filter(w=>n.includes(w)).reduce((t,w)=>t+(w.length>=6?2:1),0)};const pool=groups.filter(g=>!taken.has(g)&&(sc(g)>=2||(sc(g)>=1&&c.includes(g))));
     if(pool.length){const best=Math.max(...pool.map(sc));c=pool.filter(g=>sc(g)===best)}}}
  /* 24 Nov: TanamPokok_2 -> "TANAM POKOK 2 ..." (nombor dalam nama fail); nama sama berulang (batch baru) -> kad yang belum settled, kalau tiada, yang terbaru */
  if(c.length>1&&t2&&/^\d+$/.test(t2)){const c2=c.filter(g=>nrm(g.name).startsWith(t1+t2));if(c2.length)c=c2}
  if(c.length>1){const open=c.filter(g=>g.rows.some(r=>!isSettled(r)));c=open.length?open:[c[c.length-1]]}
  return c.length?c[0]:null}
function sheetView(){const M=rmScope();if(M){if(!('sv' in M))M.sv=sheetView0();return M.sv}return sheetView0()}
function sheetView0(){
  const groups=parseSheet();if(!groups)return null;
  const files=((S.sync.topost||{}).files)||[];const gf=new Map();const unmatched=[];
  files.forEach(f=>{const g=matchFile(f.name,groups);if(g){if(!gf.has(g))gf.set(g,[]);gf.get(g).push(f)}else unmatched.push(f)});
  const ready=[],pub=[];groups.forEach(g=>g.rows.forEach(r=>(isSettled(r)?pub:ready).push(r)));
  return {groups,gf,unmatched,ready,pub}}
function rowStart(r,sv){const fs=sv.gf.get(r.group)||[];const m=fs.find(f=>new RegExp('_'+r.vid+'_').test(f.name));if(m&&m.mtime)return m.mtime;
  const rm=get('readymeta',rmKey(r));if(rm&&rm.start)return rm.start;return fs.length?Math.max(...fs.map(f=>f.mtime||0))||null:null}
const rmKey=r=>r.metaKey;
/* 7 Dis 2026 (Mira): kad hilang HANYA bila Mira tekan Settled. isPub = rekod lama sahaja; settled:false (dibatalkan) sentiasa kekal */
const isSettled=r=>{const s=(get('readymeta',rmKey(r))||{}).settled;return s===false?false:!!s||isPub(r)};   /* 25 Nov petang (Mira): tick TT+IG+FB TIDAK buang kad; hanya Settled */   /* 24 Nov: video dah posted semua platform terus ke Published */
function sheetErrText(c){return {needs_reauth:'Sambung semula Google Sheets dalam Settings, Connectors.',server_not_connected:'Tambah connector Google Sheets dalam Settings, Connectors.',approval_required:'App perlukan kebenaran kau untuk baca sheet.',not_in_manifest:'Akses Google Sheets ditutup untuk app ni.',selection_required:'Pilih akaun Google Sheets bila diminta.',moved:'Baris video ni dah berubah dalam Sheet. Senarai dibaca semula, cuba sekali lagi.'}[c]||'Tak dapat baca sheet sekarang. Cuba lagi sekejap.'}
async function initSheet(){
  try{MCP=await claude.use('mcp')}catch(e){MCP=null}
  if(!MCP){sheetState='off';render();return}
  sheetState='loading';
  Object.entries(SH).forEach(([k,t])=>MCP.watchTool(GS,'get_values',{spreadsheetId:SHEET_ID,range:t.range},ev=>{
    if(ev.type==='data'){const nv=(ev.result.payload||{}).values||[];if(sheetState==='ok'&&!sheetErr&&sheetRaw[k]&&JSON.stringify(sheetRaw[k])===JSON.stringify(nv)){sheetLive[k]=sheetLive[k]||!!(ev.result.cache&&ev.result.cache.storedAt);return}   /* 9 Dis: Sheet sama = tak lukis semula */
      sheetRaw[k]=nv;dataBump();sheetLive[k]=!!(ev.result.cache&&ev.result.cache.storedAt);sheetState='ok';sheetAt=(ev.result.cache&&ev.result.cache.storedAt)||Date.now();sheetErr=null;setTimeout(autoSheet,1500)}
    else{sheetErr=ev.error&&ev.error.code;if(!sheetRaw[k]&&sheetState==='loading'&&navigator.onLine!==false)sheetState='err';   /* 13 Dis: bacaan pertama gagal = tunjuk sebab + butang, bukan "Sedang baca" selamanya */
      if(['needs_reauth','server_not_connected','blocked_by_policy','approval_required','not_in_manifest','not_granted','capability_disabled','selection_required','consent_required'].includes(sheetErr)){sheetRaw[k]=null;sheetState='err'}}
    renderSoon()},{refetchInterval:60000}));
  MCP.watchTool(GS,'get_values',{spreadsheetId:SHEET_ID,range:JOBS_RANGE},ev=>{if(ev.type==='data'){jobsRaw=(ev.result.payload||{}).values||[];jobsFromSheet()}},{refetchInterval:60000});
  MCP.watchTool(GS,'get_values',{spreadsheetId:SHEET_ID,range:TR_RANGE},ev=>{if(ev.type==='data')trOnData((ev.result.payload||{}).values||[])},{refetchInterval:20000});
  loadCal()}
async function sheetRead(range){if(!MCP)throw {code:'off'};
  const r=await MCP.callTool(GS,'get_values',{spreadsheetId:SHEET_ID,range},{cache:false});
  if(!r.payload||!Array.isArray(r.payload.values))throw {code:'tool_error'};return r.payload.values}
async function sheetWrite(range,values,refresh=true){if(!MCP)throw {code:'off'};await MCP.callTool(GS,'update_values',{spreadsheetId:SHEET_ID,range,values});if(refresh)MCP.invalidate(GS,'get_values').catch(()=>{})}
/* 13 Dis 2026: baris Sheet boleh berganjak (baris ditambah dari peranti lain) selepas app baca. Setiap tulisan ke baris video kini bawa tanda pengenal
   (nama, VID, caption / nama NON / id job). Apps Script semak, cari baris yang betul sendiri, atau tolak ('moved'). Ditolak = app baca semula Sheet,
   cari video yang sama ikut metaKey dan cuba sekali lagi. list = [{row, sets:[[lajur mula (1 = A), [nilai..]]], was:{lajur: nilai lama}}] */
const ROWT={PRODUCTS:['PRODUCTS',[2,5,6]],NON:['NON PRODUCT',[2]],JOBS:['JOBS',[14]]};
const rowRaw=(tab,row)=>(tab==='JOBS'?(jobsRaw||[])[row-2]:(sheetRaw[tab]||[])[row-1])||[];
async function rowSave(tab,list,refresh=true){if(!MCP)throw {code:'off'};const [name,ids]=ROWT[tab];
  const send=L=>studioCall('row_write',{tab:name,list:L.map(x=>{const r=rowRaw(tab,x.row),id={};ids.forEach(c=>id[c]=String(r[c-1]??''));return {row:+x.row,id:Object.assign(id,x.id||{}),was:x.was,sets:x.sets}})}).then(j=>L.map((x,i)=>(j.res||[])[i]||{row:+x.row,ok:1}));
  const keyOf=new Map();if(tab!=='JOBS')(parseSheet()||[]).forEach(g=>g.rows.forEach(r=>{if(r.tab===tab)keyOf.set(+r.row,r.metaKey)}));
  const res=await send(list),mv=list.map((x,i)=>res[i].e==='moved'&&keyOf.has(+x.row)?i:-1).filter(i=>i>=0);
  if(mv.length||res.some((r,i)=>r.ok&&r.row!==+list[i].row)){await schedRefresh();
    const at=new Map();(parseSheet()||[]).forEach(g=>g.rows.forEach(r=>{if(r.tab===tab)at.set(r.metaKey,+r.row)}));
    const re=mv.map(i=>({i,row:at.get(keyOf.get(+list[i].row))})).filter(x=>x.row);
    if(re.length)(await send(re.map(x=>Object.assign({},list[x.i],{row:x.row})))).forEach((r,n)=>{res[re[n].i]=r})}
  if(refresh)MCP.invalidate(GS,'get_values').catch(()=>{});return res}
/* satu baris: pulangkan nombor baris sebenar, atau lempar {code:'moved'} */
async function rowSave1(tab,row,sets,refresh){const x=(await rowSave(tab,[{row,sets}],refresh))[0];if(x.e)throw {code:'moved'};return x.row}
async function sheetTick(tab,row,kind,idx){
  /* 15 Dis 2026: i 8 = TikTok @miracikcitjuga untuk Video AI 9am. Bukan lajur Sheet: disimpan dalam readymeta.tj */
  if(idx===8){const x=(parseSheet()||[]).flatMap(g=>g.rows).find(y=>y.tab===tab&&y.row===row);if(!x)return;const rm=get('readymeta',rmKey(x))||{id:rmKey(x)};
    save('readymeta',Object.assign({},rm,{tj:!rm.tj},!rm.tj?startPatch(x,rm):{}));dataBump();render();return}
  const t=SH[tab],raw=sheetRaw[tab];if(!raw)return;
  const r=raw[row-1]=(raw[row-1]||[]).slice();const cur=isT(r[t[kind]+idx]);
  /* 15 Dis 2026 (Lakaran 2): tick pertama = hari kad mula keluar (readymeta.startAt). Ditick sebelum hari slot = slot asal dilepaskan */
  /* 15 Dis (lakaran missed): tick Shopee (idx 3) tak simpan startAt */
  if(!cur&&PL_START.includes(+idx)){const x=(parseSheet()||[]).flatMap(g=>g.rows).find(y=>y.tab===tab&&y.row===row);if(x){const rm=get('readymeta',rmKey(x))||{id:rmKey(x)},p=startPatch(x,rm);if(p.startAt)save('readymeta',Object.assign({},rm,p))}}
  r[t[kind]+idx]=cur?'FALSE':'TRUE';dataBump();render();
  try{await rowSave1(tab,row,[[t[kind]+idx+1,[!cur]]]);toast('Sheet dikemas kini')}catch(e){r[t[kind]+idx]=cur?'TRUE':'FALSE';render();toast(e.code==='tool_error'?'Sheet tolak perubahan':sheetErrText(e.code))}}
/* Link Shopee / TikTok dari kad To Shoot ke baris produk dalam Sheet (lajur C, baris kedua untuk link beli) */
async function itemLinksToSheet(it,g){if(!MCP||!g)return;const sv=g.shopee||it.shopee||'',tv=g.tt||it.tiktok||'';if(sv===g.shopee&&tv===g.tt)return;
  const raw=sheetRaw.PRODUCTS;const next=(raw&&raw[g.start])||[];const nextIsProduct=String(next[3]||'').trim()!=='';
  const rn=await rowSave1('PRODUCTS',g.start,[[3,[sv]]]);if(rn!==g.start){if(!nextIsProduct)await sheetWrite(`PRODUCTS!B${rn+1}:C${rn+1}`,[[bothText(sv,tv),tv]]);return}
  if(!nextIsProduct)await sheetWrite(`PRODUCTS!B${g.start+1}:C${g.start+1}`,[[bothText(sv,tv),tv]]);
  if(raw){const a=raw[g.start-1]=(raw[g.start-1]||[]).slice();a[2]=sv;if(!nextIsProduct){const b=raw[g.start]=(raw[g.start]||[]).slice();b[1]=bothText(sv,tv);b[2]=tv}}}
async function saveLinks(start,link){
  const groups=parseSheet()||[];const g=groups.find(x=>x.tab==='PRODUCTS'&&x.start===start);if(!g)return;
  const sEl=document.querySelector(`[data-lk="${start}|s"]`),tEl=document.querySelector(`[data-lk="${start}|t"]`);
  const sv=link||(sEl?sEl.value.trim():g.shopee),tv=tEl?tEl.value.trim():g.tt;
  if((sv&&!isUrl(sv))||(tv&&!isUrl(tv))){toast('Link mesti mula dengan https://');return}
  if(!MCP){toast('Sheet belum bersambung');return}
  const buy=[sv?'✅ Beli di Shopee: '+sv:'',tv?'✅ Beli di Tiktok: '+tv:''].filter(Boolean).join('\n');
  const raw=sheetRaw.PRODUCTS;const next=(raw&&raw[start])||[];const nextIsProduct=String(next[3]||'').trim()!=='';
  try{const rn=await rowSave1('PRODUCTS',start,[[3,[sv]]]);
    if(!nextIsProduct)await sheetWrite(`PRODUCTS!B${rn+1}:C${rn+1}`,[[buy,tv]]);
    if(raw&&rn===start){const a=raw[start-1]=(raw[start-1]||[]).slice();a[2]=sv;if(!nextIsProduct){const b=raw[start]=(raw[start]||[]).slice();b[1]=buy;b[2]=tv}}
    document.activeElement&&document.activeElement.blur&&document.activeElement.blur();render();toast('Link disimpan. Sheet dan tab Links dikemas kini')
  }catch(e){toast(e.code==='tool_error'?'Sheet tolak perubahan':sheetErrText(e.code))}}
const sheetNote=()=>sheetState==='err'?`<div class="banner glass">${esc(sheetErrText(sheetErr))} <button class="btn sm" data-act="shConn">Sambung sheet</button></div>`:sheetState==='loading'&&!sheetRaw.PRODUCTS?`<div class="banner glass">Sedang baca sheet CONTENT 2026.</div>`:sheetState==='off'&&mode!=='loading'?`<div class="banner glass">Sheet CONTENT 2026 tak bersambung dalam paparan ni.</div>`:'';

