/* ---------- Tests & Reports (9 Dis 2026, Mira lulus lakaran https://claude.ai/artifact/34Edv5muA1MpBUkBZmQ7UX) ----------
   Satu tempat untuk SEMUA ujian / report yang Mira suruh Claude buat, supaya dia boleh ingat dan semak.
   Koleksi `tests`, baca sahaja dalam app. Claude tulis: python3 ~/MiracikcitTranscribe/studio.py put tests/<id> '<json>'
   Doc: {t tajuk, st run|wait|soon|done|stop, who jabatan, when "9 – 16 Dis", due "YYYY-MM-DD" (tarikh report / semakan seterusnya),
         d satu baris, ans jawapan setakat ni, upd "YYYY-MM-DD", rep:[bahagian]}
   Bahagian rep (k): text {h,p} · steps {h,items:[{b,p}]} · nums {h,sub,items:[[nilai,label]],bar:{pct,a,b}}
     · diff {h,sub,a,b,groups:[{tone ok|bad|idle,t,rows:[[kiri,kanan]]}],foot} · two {h,good:{t,items},bad:{t,items}} · list {h,items:[{tag,tone,b,p}]} */
const TS_ST={run:['Running','run'],wait:['Waiting for you','idle'],soon:['Not started','idle'],done:['Done','ok'],stop:['Stopped','bad']};
const tsAll=()=>(S.tests||[]).filter(d=>d&&d.t);
const tsPill=(l,tone)=>`<span class="tspill ${tone||'idle'}">${esc(l)}</span>`;
const tsSt=d=>TS_ST[d.st]||TS_ST.run;
const tsDue=d=>(d.st||'run')==='run'&&d.due&&d.due<=ymd(new Date());   /* report / semakan dah sampai tarikh */
const tsDay=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(s||'');return m?(+m[3])+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+m[2]-1]:''};
const tsSort=L=>L.slice().sort((a,b)=>String(a.due||'9999').localeCompare(String(b.due||'9999'))||String(a.t).localeCompare(String(b.t)));

const tsRow=d=>{const [l,tone]=tsSt(d);return `<button type="button" class="card glass tsrow" data-act="tsOpen" data-id="${esc(d.id)}"><span class="tsr1"><b>${esc(d.t)}</b>${tsDue(d)?tsPill('Report due','bad'):tsPill(l,tone)}</span><span class="meta">${esc([d.who,d.when].filter(Boolean).join(' · '))}</span>${d.d?`<span class="tsd">${esc(d.d)}</span>`:''}${(d.rep||[]).length?'<span class="tsmore">Open report</span>':''}</button>`};

const tsLi=a=>(a||[]).map(x=>`<li>${esc(x)}</li>`).join('');
function tsSec(s){const h=s.h?`<h3>${esc(s.h)}</h3>`:'',sub=s.sub?`<p class="meta">${esc(s.sub)}</p>`:'';
  if(s.k==='text')return `<section class="tssec">${h}<p>${esc(s.p||'')}</p></section>`;
  if(s.k==='steps')return `<section class="tssec">${h}${sub}<ol class="tssteps">${(s.items||[]).map(i=>`<li><div><b>${esc(i.b||'')}</b> ${esc(i.p||'')}</div></li>`).join('')}</ol></section>`;
  if(s.k==='nums'){const p=s.bar?Math.max(0,Math.min(100,+s.bar.pct||0)):0;
    return `<section class="tssec">${h}${sub}<div class="tsnums">${(s.items||[]).map(([v,l])=>`<div><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('')}</div>${s.bar?`<div class="tsbar" role="img" aria-label="${esc(s.bar.a)}, ${esc(s.bar.b)}"><i style="width:${p}%"></i><i class="o" style="width:${100-p}%"></i></div><p class="tsleg"><span><i></i>${esc(s.bar.a)}</span><span><i class="o"></i>${esc(s.bar.b)}</span></p>`:''}</section>`}
  if(s.k==='diff')return `<section class="tssec">${h}${sub}${(s.groups||[]).map(g=>`<div class="tsgrp"><div class="tsgh">${tsPill(g.t,g.tone)}</div><div class="tsgr hd"><span>${esc(s.a||'')}</span><span>${esc(s.b||'')}</span></div>${(g.rows||[]).map(([x,y])=>`<div class="tsgr"><span${x?'':' class="no"'}>${esc(x||'none')}</span><span${y?'':' class="no"'}>${esc(y||'none')}</span></div>`).join('')}</div>`).join('')}${s.foot?`<p class="meta">${esc(s.foot)}</p>`:''}</section>`;
  if(s.k==='two')return `<section class="tssec">${h}<div class="tstwo">${[['good',s.good],['bad',s.bad]].map(([c,o])=>o?`<div class="${c}"><b>${esc(o.t||'')}</b><ul>${tsLi(o.items)}</ul></div>`:'').join('')}</div></section>`;
  if(s.k==='list')return `<section class="tssec">${h}${sub}<ul class="tslist">${(s.items||[]).map(i=>`<li>${i.tag?tsPill(i.tag,i.tone)+' ':''}<b>${esc(i.b||'')}</b> ${esc(i.p||'')}</li>`).join('')}</ul></section>`;
  return ''}

function tsDetail(d){const [l,tone]=tsSt(d);
  return `<div class="tsdet"><button type="button" class="btn sm" data-act="tsBack">Back to list</button>
   <h2>${esc(d.t)}</h2><p class="tsr1">${tsPill(l,tone)}<span class="meta">${esc([d.who,d.when,d.due?'next check '+tsDay(d.due):''].filter(Boolean).join(' · '))}</span></p>
   ${d.ans?`<div class="tsans"><span class="tseb">Answer so far</span><b>${esc(d.ans)}</b>${d.d?`<p>${esc(d.d)}</p>`:''}</div>`:d.d?`<p>${esc(d.d)}</p>`:''}
   ${(d.rep||[]).map(tsSec).join('')||'<div class="empty">Report belum ditulis. Ia muncul di sini bila ujian ni ada hasil.</div>'}
   ${d.upd?`<p class="meta">Updated ${esc(tsDay(d.upd))}</p>`:''}</div>`}

V.tests=()=>{const L=tsAll(),o=ui.tsOpen&&L.find(d=>d.id===ui.tsOpen);
  if(o)return head('Everything you asked Claude to test')+tsDetail(o);
  const g=(t,h,A2)=>A2.length?`<p class="tpday">${t} · ${A2.length}</p>${h?`<p class="meta pvh">${h}</p>`:''}<div class="list">${tsSort(A2).map(tsRow).join('')}</div>`:'';
  const by=s=>L.filter(d=>(d.st||'run')===s);
  return head('Everything you asked Claude to test')+(L.length?
    g('Running','Claude is measuring. The date is when you get the report.',by('run'))
    +g('Waiting for you','Nothing moves until you try it or decide.',by('wait'))
    +g('Not started','',by('soon'))
    +g('Done','Result is kept here.',by('done'))
    +g('Stopped','',by('stop'))
    :'<div class="empty">No tests yet. When you ask Claude to test something, it appears here.</div>')};

A.tsOpen=el=>{ui.tsOpen=el.dataset.id;render(true);window.scrollTo(0,0)};
A.tsBack=()=>{ui.tsOpen=null;render(true);window.scrollTo(0,0)};

/* Kad Home, di bawah kad POV (kecil, sama rupa). Tekan = senarai. */
function tsHomeCard(){const L=tsAll();if(!L.length)return '';const run=L.filter(d=>(d.st||'run')==='run'),w=L.filter(d=>d.st==='wait'),due=run.filter(tsDue).length,nx=tsSort(run.filter(d=>d.due&&!tsDue(d)))[0];
  return `<button type="button" class="card glass ythome tshome" data-act="tsHome">${due?`<span class="ytdot big" aria-hidden="true">${due}</span>`:''}<span class="yttag">Tests &amp; Reports</span><strong>${due?due+' report dah sampai tarikh':run.length?run.length+' ujian sedang jalan':'Tiada ujian sedang jalan'}</strong>
    <span class="ythst"><span><b>${run.length}</b>running</span><span><b>${w.length}</b>waiting for you</span><span><b>${L.filter(d=>d.st==='done'||d.st==='stop').length}</b>finished</span></span>${nx?`<em>Next: ${esc(nx.t)} · ${esc(tsDay(nx.due))}</em>`:''}</button>`}
A.tsHome=()=>{ui.tsOpen=null;location.hash='tests'};
