/* ---------- Langkah projek dalam kad Edit (Footage → Edit → Draf → Final) ----------
   3 Dis 2026 (Mira): B-Roll Picker (pre-cut, swipe, ✓ Final, alamat :8787) DIBUANG. B-roll VO kini dipadan ikut ayat oleh Claude
   (tapis.json dari app Editor › tab Footage → B-ROLL LIBRARY desc.json → raw), lihat peraturan/VO.md "B-roll untuk VO: padan ikut ayat".
   Fail ni tinggal pembantu yang fail lain guna: brsFor / brLib (data lama broll/<slug> untuk Stok klip + kad Editor),
   ftState (Tapis footage), brSteps (langkah kad Edit) dan A.brGo. */
const brsFor=key=>S.broll.filter(b=>b.key===key||b.project===key||String(b.key||'').startsWith(key+'/'));
const brLib=key=>brsFor(key).filter(b=>b.status==='stok').reduce((a,b)=>a+(b.kept||(b.clips||[]).length||0),0);

/* 1 Dis 2026 (Mira: "masukkan dalam tracker di Edit untuk broll, takut aku langkau step bila tekan Edit Now"): langkah FOOTAGE = tapis ikut bahagian
   (doc ftap/<id> dari worker ftapis.py, keputusan ftsel/<id>). ok = dah ditapis dan tiada bahagian kuning / footage baru yang belum diputus. */
function ftState(key){const id=sbIdOf(key),d=get('ftap',id),sel=(get('ftsel',id)||{}).dec||{};
  if(!d||!d.v)return {has:false,lab:'Belum ditapis',ok:false,cur:false,id};
  if(d.status==='proses'&&Date.now()-(d.updated||0)<30*60000)return {has:true,lab:'Ditapis '+Math.round(d.pct||0)+'%',ok:false,cur:true,id};
  if(d.status!=='sedia')return {has:true,lab:'Tapisan tak siap',ok:false,cur:true,id};
  let rag=0;(d.files||[]).forEach(f=>(f.segs||[]).forEach(sg=>{const k=f.f+'|'+String(+sg[0]);if(!sel[k]&&(sg[2]==='w'||(d.flag||{})[k]))rag++}));
  /* 19 Dis 2026 petang (Mira "Bina semua", lakaran KN9KXunPqvzxm5zaooaZos; GANTI keputusan pagi "Filter tak tunggu Lulus"): Creative + Soft Sell, Filter Mac mini
     jalan dulu, KEMUDIAN Mira tapis + tekan Lulus · Start dalam app Editor, baru Claude mula. ok = ftsel.ok selepas tapisan terakhir bermula (t0). need = giliran Mira. */
  const ok=+((get('ftsel',id)||{}).ok||0)>=+(d.t0||0)&&+((get('ftsel',id)||{}).ok||0)>0;
  if(!ok)return {has:true,lab:'Ready for you · Lulus · Start',ok:false,cur:false,need:true,rag,id};
  return {has:true,lab:'Approved ✓',ok:true,cur:false,rag,id}}
function brSteps(r,e){const useBr=r.kind==='f'&&BR_VO.test(r.stage||'');const ft=r.kind==='f'&&(useBr||FT_ON(r.stage,r.name))?ftState(r.key):null;const st=String((e&&e.status)||'');
  const vo=useBr&&typeof voState==='function'?voState(r):null;
  const steps=[...(ft?[['Footage',ft.lab,ft.ok,ft.cur]]:[]),...(vo?[['VO',vo.lab,vo.ok,vo.cur]]:[]),['Edit',e?'Sesi dibuka':'',!!e&&!/sesi/i.test(st),!!e&&/sesi/i.test(st)],['Draf',/draf|semak|render/i.test(st)?st:'',/render|siap/i.test(st)||!!(e&&e.final),/draf|semak/i.test(st)],['Final','',!!(e&&(e.final||/siap/i.test(st))),false]];
  return `<div class="brsteps">${steps.map(([n,l,ok,cur])=>`<button type="button" class="brs${ok?' ok':''}${cur?' cur':''}"${n==='Footage'?` data-act="edGo" data-u="${esc(EDAPP+'&ft='+ft.id)}"`:n==='VO'?` data-act="voGo" data-id="${esc(vo.id)}" data-x="${esc(r.stage||'')}" data-n="${esc(r.name)}" aria-label="Buka kad VO"`:n==='Edit'?' data-act="brGo"':' tabindex="-1"'}><i>${ok?IC.check:''}</i><b>${n}</b>${l?`<span>${esc(l)}</span>`:''}</button>`).join('<em></em>')}</div>
`}
/* 27 Nov (Mira: "tekan Edit tak jalan apa-apa"): bulatan langkah EDIT nampak macam butang tapi dulu kosong.
   Kini ia tekan butang utama kad tu: EDIT NOW / Sambung kerja, atau Buka chat Claude bila sesi dah ada. */
A.brGo=el=>{const c=el.closest('.card');const b=c&&(c.querySelector('.tem a.btn.solid,.tem .edgo.solid:not([disabled])')||c.querySelector('.tem a.btn,.tem .edgo:not([disabled])'));
  if(b)b.click();else toast('Belum boleh buka: Mac mini tak jawab atau sesi sedang dibuka')};
