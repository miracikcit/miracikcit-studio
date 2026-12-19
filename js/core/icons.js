/* ---------- tabs, colours, icons ---------- */
const P=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const IC={
 home:P('<path d="M4 11l8-6.5 8 6.5"/><path d="M6 10v9h12v-9"/>'),
 kalendar:P('<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17"/><path d="M8 3v4M16 3v4"/><path d="M8 14h3"/>'),
 ideas:P('<path d="M9 17h6"/><path d="M10 20h4"/><path d="M12 3.5a6 6 0 0 0-3.6 10.8c.6.5.9 1.1.9 1.7h5.4c0-.6.3-1.2.9-1.7A6 6 0 0 0 12 3.5z"/>'),
 toshoot:P('<rect x="3" y="7" width="18" height="12" rx="3"/><path d="M8.5 7l1.2-2.5h4.6L15.5 7"/><circle cx="12" cy="13" r="3.2"/>'),
 shot:P('<circle cx="12" cy="12" r="8.5"/><path d="M8 12.2l2.8 2.8L16 9.5"/>'),
 toedit:P('<circle cx="6.5" cy="7" r="2.5"/><circle cx="6.5" cy="17" r="2.5"/><path d="M8.6 8.4L20 17"/><path d="M8.6 15.6L20 7"/>'),
 ready:P('<path d="M4 20l16-8L4 4l2.5 8L4 20z"/><path d="M6.5 12H13"/>'),
 published:P('<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10.5 9.5v5l4-2.5-4-2.5z"/>'),
 links:P('<path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V7a3 3 0 0 1 6 0v1"/>'),
 jobs:P('<rect x="3" y="7.5" width="18" height="12" rx="3"/><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5"/><path d="M3 13h18"/>'),
 editor:P('<rect x="3" y="4.5" width="18" height="15" rx="3"/><path d="M3 9h18"/><path d="M8 4.5V9M16 4.5V9"/><path d="M8 14h8"/>'),
 footage:P('<ellipse cx="12" cy="6.5" rx="7.5" ry="3"/><path d="M4.5 6.5v11c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-11"/><path d="M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3"/>'),
 inspiration:P('<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>'),
 transcribe:P('<path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 11v2"/>'),
 design:P('<rect x="7" y="5" width="10" height="14" rx="2"/><path d="M4 7.5v9M20 7.5v9"/><path d="M9.5 15l2-2.5 1.5 1.8 1-1.2 1.5 1.9"/>'),
 mediakit:P('<path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20V3.5z"/><path d="M14 3.5v4h4"/><path d="M10 12h5M10 15.5h5"/>'),
 plus:P('<path d="M12 5v14M5 12h14"/>'),trash:P('<path d="M5 7h14"/><path d="M9 7V5h6v2"/><path d="M7 7l1 13h8l1-13"/>'),copy:P('<rect x="8" y="8" width="11" height="12" rx="2.5"/><path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15"/>'),
 check:P('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),chev:P('<path d="M6 9l6 6 6-6"/>'),mic:P('<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0"/><path d="M12 18v2.5"/>'),
 up:P('<path d="M12 16V5"/><path d="M7.5 9.5L12 5l4.5 4.5"/><path d="M5 19.5h14"/>'),search:P('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>'),back:P('<path d="M15 6l-6 6 6 6"/>'),next:P('<path d="M9 6l6 6-6 6"/>'),
 broll:P('<rect x="6" y="3.5" width="12" height="17" rx="3"/><path d="M10.5 9.5v5l4-2.5-4-2.5z"/><path d="M3 9l-1.5 3L3 15M21 9l1.5 3L21 15"/>'),
 threads:P('<rect x="3.5" y="5" width="17" height="14" rx="3"/><circle cx="8.8" cy="10" r="1.6"/><path d="M4 17l4.8-4.2 3.4 3 3-2.6 4.8 4"/>'),
 edit:P('<path d="M4 20l1-4L16.5 4.5l3 3L8 19l-4 1z"/>'),caption:P('<path d="M5 6h14M5 10h14M5 14h8"/><path d="M14.5 17.5l2 2 4-4"/>'),dl:P('<path d="M12 4v11"/><path d="M7.5 10.5L12 15l4.5-4.5"/><path d="M5 19.5h14"/>'),ext:P('<path d="M10 5H6a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-4"/><path d="M14 4h6v6"/><path d="M20 4l-8.5 8.5"/>'),x:P('<path d="M6 6l12 12M18 6L6 18"/>')
};
IC.pertama=P('<rect x="3.5" y="6" width="17" height="12" rx="2"/><path d="M7 14.5h3"/><circle cx="16.5" cy="12" r="1.2"/>');
IC.play=P('<path d="M8 5.5v13l10.5-6.5z"/>');
IC.aied=P('<rect x="4" y="3.5" width="16" height="17" rx="3"/><circle cx="12" cy="10" r="3"/><path d="M7 17.5c1.2-2 3-3 5-3s3.8 1 5 3"/><path d="M17.5 3.5l1 -1.5M19.5 6l1.5-.5"/>');   /* 4 Dis: AI EDITOR */
IC.insight=P('<path d="M4 20h16"/><rect x="5.5" y="12" width="3" height="6" rx="1"/><rect x="10.5" y="8" width="3" height="10" rx="1"/><rect x="15.5" y="4.5" width="3" height="13.5" rx="1"/>');
IC.youtube=P('<rect x="3" y="6" width="18" height="12" rx="3.5"/><path d="M10.5 9.5v5l4.2-2.5z"/>');   /* 5 Dis 2026: tab YouTube */
IC.guides=P('<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5z"/><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z"/><path d="M7 8h1.5M15.5 8H17"/>');   /* 9 Dis 2026: tab Shoot Guides */
IC.tests=P('<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"/><path d="M7.5 15h9"/>');   /* 9 Dis 2026: tab Tests & Reports */
IC.kit=P('<path d="M5 4h14v13l-3-1.5L13 17l-3-1.5L7 17l-2-1z"/><path d="M9 2.5h6v3H9zM8.5 9.5h7M8.5 12.5h4"/>');   /* 9 Dis 2026: tab Kit Mira */
IC.reference=P('<path d="M6.5 3.5h11v17L12 16.5l-5.5 4z"/><path d="M9.5 8h5M9.5 11.5h5"/>');   /* 12 Dis 2026: tab Reference */
IC.pov=P('<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.8"/>');   /* 7 Dis 2026: tab POV */
IC.plans=P('<rect x="4.5" y="4.5" width="15" height="15" rx="2"/><path d="M9.5 4.5v15m5-15v15m-10-10h15m-15 5h15"/>');
/* 19 Dis 2026 (Mira lulus "Latte + espresso", artifact 2Afq7ybfLcGV8XA1hxiTDR): ikon garis halus untuk menu + Home (ganti sticker berkilat; fail img/nav/*.webp TAK dibuang) */
IC.vcam=P('<rect x="3" y="8" width="12" height="9" rx="2"/><path d="M15 11l6-3v9l-6-3"/>');
IC.clap=P('<rect x="3" y="9" width="18" height="11" rx="2"/><path d="M3 9l17-4M8 8l2-3M13 7l2-3"/>');
IC.todo=P('<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4h6v3H9zM9 11h6M9 15h4"/>');
IC.track=P('<path d="M4 7l2 2 3-4M4 15l2 2 3-4M12 7h8M12 16h8"/>');
IC.decide=P('<path d="M12 21v-8"/><path d="M12 13L6.5 7.5M12 13l5.5-5.5"/><path d="M6.5 11.5v-4h4M17.5 11.5v-4h-4"/>');   /* 19 Dis malam: bulatan Decide di Home */
/* 14 Dis 2026 (Mira, lakaran 3): tab Shoot = Projects; `links` (Jobs) kini sub tab di dalamnya, hash #links dihantar ke situ (shell.js). */
const TABS_=[
 ['home','Home','#9A4F5D'],['ideas','Ideas','#C29A3C'],['links','Jobs','#5A8FB5'],['to-shoot','Projects','#CF8A55'],['to-edit','Edit','#8676BE'],
 ['ready','To Publish','#8A6A52'],['published','Published','#6B5548'],['caption','Caption','#B0704F'],['threads','Photo & Stories','#7A5C6E'],
 ['editor','Editor','#9C6396'],['inspiration','Gaya','#4E3A2E'],['transcribe','Transcribe','#8C6A4F'],['media-kit','Media Kit','#B0937B'],['vo','VO','#B5546B'],['plans','Creative Plans','#9A4F5D'],['insight','Insight','#6E6A9E'],['youtube','YouTube','#C4302B'],['pov','POV','#2F6F78'],['tests','Tests & Reports','#7C6A3E'],['guides','Shoot Guides','#2F7D32'],['kit','Kit Mira','#A65A41'],['reference','Reference','#8C6A4F'],['pertama','PERTAMA & Gambar','#7A6A8C'],['aied','Video AI','#5E7F6E'],['kalendar','Kalendar','#B07A3C'],['footage','Footage','#3F7D6B']
].map(([k,l,c])=>({k,l,c,ic:IC[k==='vo'?'mic':k.replace('-','')]||IC.plus}));
const NAV=['home','to-shoot','to-edit','threads','ready'];   /* 11 Dis 2026 (Mira, menu B, lakaran 7KZ7Agcs68dg7j8C29vYbm): HOME | SHOOT | VIDEO | PHOTO | POST. VIDEO = tab Edit (kad projek, BUKAN app Editor), PHOTO = Photo post, POST = To Publish. Lagi = butang More di penjuru atas Home */
/* 14 Dis 2026 (Mira, lakaran 6XGfgjL7dFbQc9WhvFT6oa): tiada More langsung; semua alat = petak kecil di Home (home.js HM_TOOLS). Tab Shot, Jobs, Design, Footage library dibuang (Footage + Storan dalam PERTAMA). */
const NAVM=['home','to-shoot','to-edit','footage','threads','ready'];   /* 18 Dis 2026 (Mira, Pusingan 1): rel kiri Mac = NAV + Footage; Footage disorok di phone (.nav a.mx), phone kekal 5 */
const NAVI={footage:'published',home:'home','to-shoot':'shoot','to-edit':'video',threads:'photo',ready:'post'};   /* 19 Dis 2026: NAVI tak dipakai lagi (menu guna NAVSV ikon garis); kekal sebagai rekod */
const NAVSV={home:'home','to-shoot':'vcam','to-edit':'clap',footage:'published',threads:'threads',ready:'ready'};   /* 11 Dis 2026 (Mira pilih Doodle, CODEX GAMBAR/2026-12-11 Ikon menu tab/c-doodle.png): ikon menu bawah img/nav/*.webp */
const NAVL={'to-edit':'Video',threads:'Photo',ready:'Post'};   /* label pendek menu bawah sahaja; nama tab di tempat lain kekal */   /* 3 Dis malam (Mira): Home, Shoot, Edit, To Publish + Lagi; Projects dalam Lagi */   /* 3 Dis 2026 (Mira, lakaran A3): 5 tab; Edit, VO, Editor, Published, Insight dalam Lagi + kad Home */   /* 28 Nov: Insight (data sosmed) dalam menu bawah */   /* 23 Nov: Ideas dalam Lagi, VO antara Shoot dan Edit */
const navLabel=l=>l.replace('Ready to Publish','Ready');
const TAB=Object.fromEntries(TABS_.map(t=>[t.k,t]));
const STAGE_TAB={ideas:'ideas',toshoot:'to-shoot',shot:'to-edit',toedit:'to-edit',ready:'ready',published:'published'};
const FCOL={'01':'#9A4F5D','02':'#9C6396','03':'#5A8FB5','04':'#CF8A55','05':'#5E8C6A'};
const FOLDERS=['01. HARD SELL','02. SOFT SELL VO','03. VLOG & RUMAH','04. MASAK','05. CREATIVE'];   /* 6 Dis 2026: 06. AI sengaja TIADA di sini (video AI tak di-shoot; projek dibuat skrip AI) */   /* 5 Dis 2026 (Mira): 05. CREATIVE = video bukan Hard Sell */   /* 29 Nov 2026: 17 folder jadi 5 */
const ACCOUNTS=['miracikcit','miracikcitjuga','bondamiracikcit'];
const ACC_COL={miracikcit:'#9A4F5D',miracikcitjuga:'#5A7FA8',bondamiracikcit:'#B98A2E'};
const accSel=(attrs,val,ph)=>`<select class="inp acc" style="--ac:${ACC_COL[val]||'transparent'}" ${attrs}><option value="">${ph||'Pilih akaun'}</option>${ACCOUNTS.concat(val&&!ACCOUNTS.includes(val)?[val]:[]).map(a=>`<option ${val===a?'selected':''}>${esc(a)}</option>`).join('')}</select>`;
const accPill=a=>a?`<span class="pill" style="--pc:${ACC_COL[a]||'#999'}">${esc(a)}</span>`:'';
const JOB_STATUS=['Baru','Dalam proses','Draf dihantar','Siap post','Invois dihantar','Bayaran diterima'];
const DAY=864e5;

