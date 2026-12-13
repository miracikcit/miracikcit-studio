/* ---------- Imbang Dua Akaun (29 Nov 2026, Mira lulus lakaran https://claude.ai/artifact/9Z9nrBWHPt96h3uffGju62) ----------
   14 Dis 2026 (Mira): kad Imbang akaun di Home DIBUANG (langkah peralihan TikTok + komisen). Tinggal gaya jualan setiap video: readymeta/<rmKey>.sell. */

/* Gaya jualan satu baris Sheet: '' = belum ditanda (hanya @miracikcit produk) */
function sellOf(r,acc){if(r.tab==='NON')return 'creative';const rm=get('readymeta',rmKey(r))||{};if(rm.sell)return rm.sell;
  return (acc||r.sch.acc)==='miracikcitjuga'?'hard':''}
/* Platform i (0 TT, 1 IG, 2 FB, 3 SV) dibenarkan? @miracikcit produk: IG/FB hanya bila Soft */
/* 2 Dis 2026 (Mira): "video soft hanya untuk IG dan FB miracikcit, video lain masuk miracikcitjuga, buka balik caption": IG / FB tak dikunci lagi; tanda Soft / Hard sahaja, kad TAK dialih */
function plOk(r,i,acc){return true}
const sellChip=(r,v)=>{if(r.tab==='NON'||!v.acc)return '';const s=sellOf(r,v.acc),id=esc(rmKey(r));
  if(v.acc==='miracikcitjuga')return `<button type="button" class="sellb on h" data-act="sellSet" data-id="${id}" data-x="${s==='hard'?'soft':'hard'}" aria-label="Tukar gaya jualan">${s==='soft'?'Soft':'Hard'}</button>`;
  return `<span class="sellg${s?'':' need'}" role="group" aria-label="Gaya jualan">${['soft','hard'].map(k=>`<button type="button" class="sellb${s===k?' on':''}${k==='hard'?' h':''}" data-act="sellSet" data-id="${id}" data-x="${k}" aria-pressed="${s===k}">${k==='soft'?'Soft':'Hard'}</button>`).join('')}</span>`};
A.sellSet=el=>{const id=el.dataset.id,k=el.dataset.x;const rm=get('readymeta',id)||{id};save('readymeta',Object.assign({},rm,{sell:k}));
  toast(k==='hard'?'Ditanda Hard':'Ditanda Soft')};   /* 2 Dis (Mira): jangan alih kad / akaun; dia post satu video ke semua akaun sekali */

/* 2 Dis 2026 (Mira: "kenapa IG dan FB tak ada caption?"): butang IG / FB dikunci dulu senyap sahaja; kini tekan = terangkan kenapa */
A.plLock=el=>toast(el.dataset.x==='hard'?'Video Hard: @miracikcit post TikTok sahaja. Tekan Soft kalau nak IG dan FB':'Tekan Soft dulu (atas tajuk video), baru caption IG dan FB keluar');
