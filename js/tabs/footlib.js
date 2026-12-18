/* ---------- FOOTAGE › Best clips (18 Dis 2026, Pusingan 1 "Studio di Mac + Footage"; mockup GEN4Ht9khdj8Z47MGBYyJy) ----------
   Mira 18 Dis: Best clips = markah `cantik` 3 yang Claude beri sendiri (desc.json B-ROLL LIBRARY); Mira TAK tanda bintang.
   Klip sahaja. Mac: butang Footage dalam rel kiri; phone: petak Footage di Home (menu bawah kekal 5).
   TUNJUK sahaja: tiada fail Mira dipindah / dipotong. Data: koleksi `footlib` ditulis Mac mini `footlib.py` (0 token):
   idx {n, sprites[], cols, per, built}, c-<k> {clips[[id, sprite_i, tempat, desc, kat, shot, len, prev, used[]]]}.
   Studio tulis SATU doc sahaja: footlib/rm {ids[]} (Not good · remove; Put back = keluarkan id). */
const FL_SUB=[['kids','Kids',['aktiviti-budak','orang-keluarga','permainan']],['home','Home',['kerja-rumah','bilik','bilik-air']],['food','Food',['masak','makan','kafe-restoran']],
  ['product','Product',['produk']],['outdoors','Outdoors',['luar-bangunan','pemandangan','taman-pokok','kebun','kolam','ride-taman-tema','malam-lampu']],
  ['road','On the road',['jalan-kereta','pengangkutan']],['places','Shops & lobby',['kedai','lobi','papan-tanda']],['anim','Animation',['animasi']]];
const FL_SHOT=[['wide','Wide'],['medium','Medium'],['close','Close-up']];
const flSubOf=k=>(FL_SUB.find(s=>s[2].includes(k))||['other'])[0];
const flPlace=t=>String(t||'').replace(/^Raw\s+/i,'').replace(/^Genting\s+SkyWorlds$/i,'SkyWorlds').trim()||'Other';
const flIdx=()=>(S.footlib||[]).find(d=>d.id==='idx')||null;
const flRmSet=()=>new Set(((S.footlib||[]).find(d=>d.id==='rm')||{}).ids||[]);
function flAll(){const r=flMemo('flAll');if(r)return r;
  const idx=flIdx(),out=[];if(!idx)return flMemoSet('flAll',out);
  (S.footlib||[]).filter(d=>/^c-\d+$/.test(d.id)).sort((a,b)=>a.part-b.part).forEach(d=>(d.clips||[]).forEach(c=>out.push({id:c[0],si:c[1],place:flPlace(c[2]),raw:c[2],desc:c[3]||'',kat:c[4]||'',sub:flSubOf(c[4]),shot:c[5]||'',len:+c[6]||0,prev:c[7]||'',used:c[8]||[],src:c[9]||c[0]})));
  return flMemoSet('flAll',out)}
/* simpanan satu render (window.__rm, shell.js render); luar render = kira terus */
function flMemo(k){return window.__rm&&window.__rm[k]}
function flMemoSet(k,v){if(window.__rm)window.__rm[k]=v;return v}
function flThumb(c,idx){const per=idx.per||100,cols=idx.cols||10,sp=Math.floor(c.si/per),j=c.si%per,inSp=Math.min(per,(idx.n||0)-sp*per),rows=Math.max(1,Math.ceil(inSp/cols));
  const id=(idx.sprites||[])[sp];if(!id)return '';
  return `background-image:url('${ptImg(id,1440)}');background-size:${cols*100}% ${rows*100}%;background-position:${cols>1?(j%cols)/(cols-1)*100:0}% ${rows>1?Math.floor(j/cols)/(rows-1)*100:0}%`}
/* klip dari SATU rakaman asal = satu kad (Mira tak perlu tengok 6 klip kereta yang hampir sama); bahagian lain dalam panel kanan */
function flGroups(L){const m=new Map();L.forEach(c=>{const k=c.raw+'|'+c.src;m.has(k)?m.get(k).push(c):m.set(k,[c])});return [...m.values()]}
const flMac=()=>!!(window.matchMedia&&matchMedia('(min-width:1024px)').matches);
function flFilter(all,skip){const q=(ui.q.fl||'').trim().toLowerCase(),rm=flRmSet(),u=ui.flU||'';
  return all.filter(c=>(u==='rm'?rm.has(c.id):!rm.has(c.id))&&(skip==='u'||!u||u==='rm'||(u==='new'?!c.used.length:c.used.length))&&
    (skip==='k'||!ui.flK||c.sub===ui.flK)&&(skip==='s'||!ui.flS||c.shot===ui.flS)&&(skip==='p'||!ui.flP||c.place===ui.flP)&&
    (!q||(c.desc+' '+c.raw+' '+c.kat+' '+c.used.join(' ')).toLowerCase().includes(q)))}
function flSide(c,idx,g){if(!c)return `<div class="flsx"><p class="meta">Click a clip to open it here.</p></div>`;
  const rm=flRmSet().has(c.id);
  return `<div class="flpv">${c.prev?`<iframe src="https://drive.google.com/file/d/${encodeURIComponent(c.prev)}/preview" allow="autoplay" title="Clip preview" loading="lazy"></iframe>`:`<span style="${flThumb(c,idx)}"></span>`}</div>
   <h3 class="flt">${esc(c.desc)}</h3>
   <div class="flkv"><span>From</span><b>${esc(c.raw)}</b></div>
   <div class="flkv"><span>Shot</span><b>${esc([(FL_SHOT.find(s=>s[0]===c.shot)||['',c.shot])[1],c.len?c.len+' s':''].filter(Boolean).join(' · '))}</b></div>
   <div class="flkv"><span>Used in</span>${c.used.length?`<b>${esc(c.used.join(', '))}</b>`:'<b class="flnu">Never used</b>'}</div>
   ${g&&g.length>1?`<p class="flh" style="margin:8px 0 2px">Same recording · ${g.length} parts</p><div class="flpt">${g.map(x=>`<button type="button" class="flc${x.id===c.id?' on':''}" data-act="flOpen" data-id="${esc(x.id)}" aria-label="${esc(x.desc)}"><span class="flim" style="${flThumb(x,idx)}"></span><i>${x.len?Math.round(x.len)+'s':''}</i></button>`).join('')}</div>`:''}
   <div class="btns flbt">${c.prev?`<a class="btn sm" href="${esc(dView(c.prev))}" target="_blank" rel="noopener">${IC.ext}Open clip</a>`:''}
    <button class="btn sm${rm?' solid tab':' flbad'}" data-act="flRm" data-id="${esc(c.id)}">${rm?'Put back':'Not good · remove'}</button></div>`}
V.footage=()=>{const idx=flIdx(),all=flAll();
  const st=S.sync.storage||{},m=st.mac||{},free=m.total?m.total-m.used:0;
  const right=free?`<span class="pill" style="--pc:${free<50*1073741824?'var(--warn)':'var(--ok)'}">${gb(free)} free on Mac</span>`:'';
  if(!idx)return head('Best clips',right)+`<div class="card glass"><p class="meta" style="margin:0">Mac mini is preparing your best clips. Check again in a few minutes.</p></div>`;
  const list=flFilter(all).sort((a,b)=>(a.sub==='anim')-(b.sub==='anim')||(a.used.length>0)-(b.used.length>0)),rm=flRmSet();   /* footage sebenar dulu, belum pernah guna dulu, animasi Claude di hujung */
  const cnt=(skip,f)=>flGroups(flFilter(all,skip).filter(f)).length;const G=flGroups(list);
  const fb=(k,v,l,n)=>`<button type="button" class="flfb${(ui[k]||'')===v?' on':''}" data-act="flF" data-k="${k}" data-x="${esc(v)}"><span>${esc(l)}</span><b>${n}</b></button>`;
  const places=[...new Set(all.map(c=>c.place))].sort();
  const sel=list.find(c=>c.id===ui.flSel)||null,selG=sel?(G.find(g=>g.includes(sel))||[sel]):[];
  const card=g=>{const c=g[0],on=g.some(x=>x.id===ui.flSel);return `<button type="button" class="flc${on?' on':''}" data-act="flOpen" data-id="${esc(c.id)}" aria-label="${esc(c.desc)}"><span class="flim" style="${flThumb(c,idx)}"></span><i>${c.len?Math.round(c.len)+'s':''}</i><em class="${c.used.length?'':'n'}">${c.used.length?'used '+c.used.length+'×':'never used'}</em>${g.length>1?`<u>${g.length} parts</u>`:''}</button>`};
  return head('Best clips · '+flGroups(all.filter(c=>!rm.has(c.id))).length,right)+
   `<div class="fl"><div class="flq">${searchBox('fl','Type what you need, e.g. budak main kolam')}</div>
    <div class="flb"><aside class="flf">
     ${fb('flU','','All best clips',cnt('u',()=>1))}${fb('flU','new','Never used',cnt('u',c=>!c.used.length))}${fb('flU','used','Used before',cnt('u',c=>c.used.length))}
     <p class="flh">Subject</p>${fb('flK','','All',cnt('k',()=>1))}${FL_SUB.map(([k,l])=>{const n=cnt('k',c=>c.sub===k);return n?fb('flK',k,l,n):''}).join('')}
     <p class="flh">Shot</p>${fb('flS','','All',cnt('s',()=>1))}${FL_SHOT.map(([k,l])=>{const n=cnt('s',c=>c.shot===k);return n?fb('flS',k,l,n):''}).join('')}
     <p class="flh">Place</p>${fb('flP','','All',cnt('p',()=>1))}${places.map(p=>{const n=cnt('p',c=>c.place===p);return n?fb('flP',p,p,n):''}).join('')}
     ${rm.size?`<p class="flh">Removed</p>${fb('flU','rm','Removed by you',rm.size)}`:''}
    </aside>
    <div class="flw">${G.length?`<div class="flg">${G.map(card).join('')}</div>`:`<div class="empty">No clip matches.</div>`}
     <p class="meta" style="font-size:11px;margin:12px 0 0">Claude's own score: only clips marked most beautiful, without plates, strangers' faces or clips you dropped in Filter. Your folders are not moved. ${tok(0)}</p></div>
    <aside class="fls">${flSide(sel,idx,selG)}</aside></div></div>`};
A.flF=el=>{const k=el.dataset.k;ui[k]=el.dataset.x||'';render(true)};
A.flOpen=el=>{const id=el.dataset.id;ui.flSel=id;if(flMac()){render(true);return}
  const A0=flAll(),c=A0.find(x=>x.id===id),idx=flIdx();if(!c||!idx)return;const g=flGroups(flFilter(A0)).find(x=>x.includes(c))||[c];
  modal(`<div class="rowh" style="align-items:center;margin-bottom:8px"><button class="btn icon sm" data-act="closeModal" aria-label="Back">${IC.back}</button><h2 style="margin:0;flex:1;font-size:15px">Best clip</h2></div><div class="fls in">${flSide(c,idx,g)}</div>`,TAB.footage.c)};
A.flRm=el=>{const id=el.dataset.id,d=Object.assign({id:'rm',ids:[]},(S.footlib||[]).find(x=>x.id==='rm')||{});const s=new Set(d.ids||[]);
  const back=s.has(id);back?s.delete(id):s.add(id);d.ids=[...s];save('footlib',d,true);dataBump();
  if(!flMac()&&typeof A.closeModal==='function')A.closeModal();render(true);toast(back?'Clip put back':'Clip removed from Best clips. Your file is not touched')};
