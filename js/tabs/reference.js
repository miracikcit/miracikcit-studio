/* ---------- REFERENCE (12 Dis 2026, Mira) ----------
   Creator TikTok rujukan + formula + tips. Sumber: Sheet CONTENT 2026 tab REFERENCE (A1:L), BACA SAHAJA: app tak pernah tulis ke tab ni.
   Dibaca semula setiap kali tab dibuka (hashchange). Lajur dicari ikut tajuk baris 1, jadi susunan lajur boleh beralih. */
const RF_RANGE='REFERENCE!A1:L';
const RF_COLS={sec:'Bahagian',name:'Nama',acc:'Akaun TikTok',fol:'Followers',day:'Video sehari',time:'Waktu post',prod:'Produk utama',style:'Gaya',copy:'Boleh Mira tiru',how:'Cara post / butiran',top:'Video paling laku',url:'Pautan'};
const RF_SECS=['10 Creator','Formula','Tips Mira','Creator lain','Sumber'];
let rfRaw=null,rfErr='',rfBusy=false;
const rfKey=s=>String(s??'').trim().toLowerCase();
function rfRows(){if(!rfRaw)return [];const h=(rfRaw[0]||[]).map(rfKey),ix=Object.entries(RF_COLS).map(([k,t],i)=>{const n=h.indexOf(rfKey(t));return [k,n<0?i:n]});
  return rfRaw.slice(1).map((r,i)=>{const o={id:String(i+2)};ix.forEach(([k,n])=>o[k]=String((r||[])[n]??'').trim());return o}).filter(o=>o.sec&&(o.name||o.how))}
async function rfLoad(){if(rfBusy||!MCP)return;rfBusy=true;rfErr='';
  try{const v=await sheetRead(RF_RANGE),same=rfRaw&&JSON.stringify(v)===JSON.stringify(rfRaw);rfRaw=v;rfBusy=false;if(same)return}
  catch(e){rfErr=sheetErrText(e&&e.code)}
  rfBusy=false;if(ui.view==='reference')renderSoon()}
window.addEventListener('hashchange',()=>{if(location.hash==='#reference')rfLoad()});
AFTER.reference=()=>{if(!rfRaw&&!rfErr)rfLoad()};   /* app dibuka terus di tab ni: tunggu sambungan Sheet siap */

const rfFact=(l,v)=>v?`<div><dt>${l}</dt><dd>${esc(v)}</dd></div>`:'';
const rfFold=(o,k,l)=>{if(!o[k])return '';const id=o.sec+'|'+o.name+'|'+k,on=!!(ui.rfO||{})[id];
  return `<div class="rffold"><button type="button" data-act="rfTog" data-id="${esc(id)}" aria-expanded="${on}"><span>${l}</span>${IC.chev}</button>${on?`<p>${esc(o[k])}</p>`:''}</div>`};
const rfCreator=o=>`<article class="card glass rfcard"><div class="rfhd"><h3>${esc(o.name)}</h3>${o.acc?/^https:\/\//i.test(o.url)?`<a href="${esc(o.url)}" target="_blank" rel="noopener">${esc(o.acc)}${IC.ext}</a>`:`<span class="meta">${esc(o.acc)}</span>`:''}</div>
  <dl>${rfFact('Followers',o.fol)}${rfFact('Video sehari',o.day)}${rfFact('Waktu post',o.time)}${rfFact('Produk utama',o.prod)}${rfFact('Gaya',o.style)}</dl>
  ${o.copy?`<div class="rfcopy"><b>Boleh Mira tiru</b><p>${esc(o.copy)}</p></div>`:''}${rfFold(o,'how','Cara post / butiran')}${rfFold(o,'top','Video paling laku')}</article>`;
const rfTip=o=>`<article class="card glass rfcard rftip"><h3>${esc(o.name)}</h3><p>${esc(o.how)}</p></article>`;
const rfSec=(s,L)=>s==='Sumber'?`<ul class="rfsrc">${L.map(o=>`<li>${esc([o.name,o.how].filter(Boolean).join(': '))}</li>`).join('')}</ul>`
  :`<div class="rfgrid">${L.map(/creator/i.test(s)?rfCreator:rfTip).join('')}</div>`;

V.reference=()=>{const all=rfRows(),q=(ui.q.reference||'').trim(),secs=RF_SECS.concat([...new Set(all.map(o=>o.sec))].filter(s=>!RF_SECS.includes(s)));
  const cur=secs.includes(ui.rfSec)?ui.rfSec:RF_SECS[0],of=s=>all.filter(o=>o.sec===s&&hit('reference',...Object.keys(RF_COLS).map(k=>o[k])));
  const top=head('TikTok creators, formula and tips')+(rfErr?`<div class="banner glass">${esc(rfErr)} <button type="button" class="btn sm" data-act="rfRetry">Try again</button></div>`:'');
  if(!rfRaw)return top+(rfErr?'':'<div class="empty">Sedang baca sheet CONTENT 2026.</div>');
  /* ada carian = tapis SEMUA bahagian, dikumpul ikut bahagian; tekan butang bahagian = kosongkan carian */
  const found=q?secs.map(s=>[s,of(s)]).filter(x=>x[1].length):[];
  return `<div class="rf">${top}${searchBox('reference','Search name, product, style')}
  <div class="chips rfchips">${secs.map(s=>`<button type="button" class="chip${!q&&s===cur?' on':''}" data-act="rfSec" data-x="${esc(s)}" aria-pressed="${!q&&s===cur}">${esc(s)} · ${of(s).length}</button>`).join('')}</div>
  ${q?found.map(([s,L])=>`<p class="tpday">${esc(s)} · ${L.length}</p>${rfSec(s,L)}`).join('')||'<div class="empty">Tiada kad yang sepadan dengan carian ni.</div>'
    :rfSec(cur,of(cur))}</div>`};
A.rfSec=el=>{ui.rfSec=el.dataset.x;ui.q.reference='';render(true)};
A.rfTog=el=>{const o=ui.rfO=ui.rfO||{},id=el.dataset.id;o[id]=!o[id];render(true)};
A.rfRetry=()=>{rfErr='';rfLoad();render(true)};
