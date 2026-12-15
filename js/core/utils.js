/* ---------- utils ---------- */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
/* 13 Dis 2026: jam dinding Malaysia walaupun phone bertukar zon masa (jadual, slot dan Google Calendar semua ikut +08:00). Di Malaysia = new Date() */
const nowMY=()=>{const n=new Date();return new Date(n.getTime()+(n.getTimezoneOffset()+480)*6e4)};
const BULAN=['Jan','Feb','Mac','Apr','Mei','Jun','Jul','Ogo','Sep','Okt','Nov','Dis'];
const HARI=['Ahad','Isnin','Selasa','Rabu','Khamis','Jumaat','Sabtu'];
const fmtD=t=>{if(!t)return '';const d=typeof t==='string'?new Date(t+'T00:00:00'):new Date(t);return isNaN(d)?'':d.getDate()+' '+BULAN[d.getMonth()]+' '+d.getFullYear()};
const noEmoji=s=>String(s||'').replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{1F3FB}-\u{1F3FF}\u{20E3}]/gu,'').replace(/[ \t]+\n/g,'\n').replace(/[ \t]{2,}/g,' ').replace(/ +([,.!?])/g,'$1').trim();
/* 10 Dis 2026 (Mira "Studio asyik stuck"): kiraan Sheet / jadual di LUAR render (todoSync selepas setiap render, autoSched, timer)
   dulu dikira semula setiap panggilan: rowRoute satu baris = parseSheet + schedPlan baru, schedPrio = sheetView baru setiap produk.
   Diukur di Mac: 2 kali beku ~5 s masa buka (iPhone lebih lama). Kini hasil disimpan sampai data berubah (dataBump) atau minit bertukar. */
let dataVer=0;const dataBump=()=>{dataVer++;window.__mm=null};
function rmScope(){if(window.__rm)return window.__rm;const k=dataVer+'|'+Math.floor(Date.now()/60000);let m=window.__mm;if(!m||m.k!==k)m=window.__mm={k};return m}
const nrm=x=>String(x||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const lines=t=>String(t||'').split('\n').map(x=>x.trim()).filter(Boolean);
const clean=o=>JSON.parse(JSON.stringify(o));
const blobUrl=id=>window.studioFileUrl(id);
const isUrl=u=>/^https?:\/\//i.test(String(u||'').trim());
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('show'),2400)}
async function copyText(txt,msg){
  try{await navigator.clipboard.writeText(txt);toast(msg||'Dicopy')}
  catch(e){const ta=document.createElement('textarea');ta.value=txt;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');toast(msg||'Dicopy')}catch(_){toast('Tak dapat copy. Pilih teks dan copy sendiri')}ta.remove()}
}
function pickFile(accept,cb,multi){const i=$('#filePick');i.accept=accept;i.multiple=!!multi;i.value='';i.onchange=()=>{if(i.files.length)cb(multi?[...i.files]:i.files[0])};i.click()}
function loadScript(src){return new Promise((res,rej)=>{if(document.querySelector(`script[src="${src}"]`))return res();const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>rej(new Error('load'));document.head.appendChild(s)})}
const chk=(on,act,id,label,x)=>`<button class="chk" type="button" aria-pressed="${on?'true':'false'}" data-act="${act}" data-id="${esc(id)}"${x?` data-x="${esc(x)}"`:''}><i>${IC.check}</i>${label}</button>`;
/* countdown: start ms, limit days -> {left, pct, color, label} */
function deadline(start,days){if(!start)return null;const left=Math.ceil((start+days*DAY-Date.now())/DAY);const pct=Math.max(4,Math.min(100,Math.round((Date.now()-start)/(days*DAY)*100)));
  const lim=days>=14?[7,3]:[3,1];const color=left>lim[0]?'var(--ok)':left>=lim[1]?'var(--warn)':'var(--bad)';
  return {left,pct,color,label:left>0?left+' hari lagi':left===0?'Hari terakhir':'Lewat '+(-left)+' hari'}}
const trk=(d,title)=>d?`<div class="trk" style="--sc:${d.color}"><div class="t"><span>${title}</span><span>${d.label}</span></div><div class="bar"><i style="width:${d.pct}%"></i></div></div>`:`<div class="trk"><div class="t"><span>${title}</span><span>Tarikh mula tiada</span></div><div class="bar"><i style="width:0"></i></div></div>`;

/* Penanda token (2026-11-23): bulatan kecil gaya loader, isi ikut anggaran token Claude yang butang tu guna. 0 = percuma. */
/* Suara Mira (26 Nov 2026): ringkasan voice.md (~/.claude/skills/caption-mira/voice.md). Dipakai prompt Caption + Threads; versi pendek supaya jimat token. */
const VOICE_MIRA=`SUARA MIRA (wajib):
- Rojak: Melayu harian sebagai asas, English untuk rasa (honestly, so far, obsessed, stress) dan benda tech (app, set up, screen). Tiada Melayu buku teks, tiada English formal.
- Kata ganti: post tech (Claude, app, Mac, gadget) guna "aku". Post umum (rumah, keluarga, produk harian, perasaan) campur "I", "saya", "Mira".
- Cerita apa jadi pada Mira sendiri, bukan tutorial atau nasihat. Jangan sebut "anda" atau "korang" untuk syarah. Bila minta, minta pada crowd ("Yg hebat2 tolong suggest...").
- Satu perenggan mengalir macam bercakap: setup panjang, kemudian punch pendek 2-5 perkataan. Satu detail konkrit (masa, nombor, nama).
- Buka terus dengan sebab, pengakuan ("Honestly aku...") atau ayat punchy. Tiada "Hai semua", "Korang pernah tak", "Dalam video ni".
- Tutup dengan punchline dulu-sekarang, minta tolong crowd, masalah jujur belum selesai, atau rasa pendek ("Stress la 😭"). JANGAN tutup dengan moral atau soalan pada pembaca.
- Kekalkan: je, la, ya, pun, weh, memang, betul2, sbb, yg, mcm, skrg, "...", HAHA. Maks 1 emoji, maks 2 tanda seru, tiada em dash, tiada bullet atau hashtag dalam badan.
- Jangan guna: anda, sememangnya, tidak dapat dinafikan, justeru, oleh itu, jom kita terokai, rahsia yang ramai tak tahu, bukan sekadar X tetapi Y, tahukah anda, semoga bermanfaat, delve, unlock, elevate, game-changer, seamless, journey, must-have.
- Tak salesy, tiada hype: "memang happy", "menolong sangat-sangat ya".
`;
const TOK={idea:3000,caption:10000,jobparse:8000,nota:30000,gaya:30000,look:120000,autolabel:3000,edit:250000,edsend:150000,threads:8000,thstyle:7000,kit:120000,reftag:3000,plcar:7000,plfix:6000,sbhs:25000,sbhook:5000,sbredo:20000,skrip:25000,skfix:3000,gset:10000};   /* skrip: skrip v2 6 video + shot list (Opus L, diukur 30 Nov ±12K) */   /* sb*: storyboard Hard Sell dalam app Editor (Fasa 4, Sonnet L) */
/* 2026-11-25 (Mira): penanda tunjuk juga model + effort (cth 'Opus M', 'Sonnet L'). TOKM = model setiap kerja, ikut worker. */
const TOKM={caption:'Opus M',edit:'Opus M',edsend:'Opus L',gaya:'Opus L',look:'Opus M',nota:'Opus L',jobparse:'Opus L',sbhs:'Sonnet L',sbhook:'Sonnet L',sbredo:'Sonnet L'};
function tok(n,note,m){if(!n)return `<span class="tokn free" title="Tiada token Claude"><svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6"/></svg>0 token</span>`;
  const f=Math.max(.08,Math.min(1,Math.log10(n)/Math.log10(500000))),c=2*Math.PI*6,col=n<10000?'var(--ok)':n<100000?'var(--warn)':'var(--bad)';
  const t=n>=1000?'~'+Math.round(n/1000)+'k':'~'+n;
  return `<span class="tokn" style="--tc:${col}" title="Anggaran token Claude${m?' ('+esc(m)+')':''}${note?': '+esc(note):''}"><svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6"/><circle class="a" cx="8" cy="8" r="6" stroke-dasharray="${(f*c).toFixed(1)} ${c.toFixed(1)}"/></svg>${m?esc(m)+' · '+t:t+' token'}</span>`}
/* Loader dengan %: pill kecil berputar, % bila diketahui */
function ldr(txt,pct){return `<span class="pill" style="--pc:var(--c)"><i class="spin"></i>${esc(txt)}${pct!=null&&isFinite(pct)?' '+Math.max(0,Math.min(100,Math.round(pct)))+'%':''}</span>`}
/* Kerja Mac mini dengan % (29 Nov 2026, Mira: "nota dari tadi loading, buat % untuk semua termasuk skrip").
   Mac mini buat kerja SATU-SATU, jadi kerja boleh beratur lama. jobGo(key,type,input,opt) hantar job dan simpan {id,t0} dalam localStorage 'jbRun'
   (tutup / buka app pun % sambung). Setiap 4 s tanya job_get: 'queued' = "Menunggu giliran · N kerja beratur" (status.queued), 'running' = %
   ikut masa biasa kerja tu (JOB_EST saat) sejak Mac mini MULA buat, maks 95. Siap = JB_DONE[type](key,output). Gagal / senyap 40 min = ui.jbErr[key]
   (kotak merah + Cuba lagi, jbFail). Paparan: jbBtn (butang kecil dengan %), jbWait (baris status), jbPct / jbTxt. */
const JOB_EST={nota:160,skrip:160,skripvo:60,rasa:45,skfix:35,plan_make:240,plan_fix:40};
const JB_DONE={},JB_FAIL={};   /* JB_FAIL[type](key,ralat,kerja): 13 Dis, pulangkan kad ke keadaan sebelum hantar bila kerja gagal */
let JBS=null;
/* 13 Dis 2026: `p` (sedang disemak) hanya dalam memori. Dulu ia ikut tersimpan, jadi lepas app dibuka semula tiada siapa bertanya dan loader sangkut 95% */
function jbAll(){if(!JBS){try{JBS=JSON.parse(localStorage.getItem('jbRun')||'{}')||{}}catch(e){JBS={}}Object.values(JBS).forEach(j=>{if(j)delete j.p})}return JBS}
function jbSave(){try{localStorage.setItem('jbRun',JSON.stringify(JBS||{},(k,v)=>k==='p'?undefined:v))}catch(e){}}
const jbOf=key=>jbAll()[key]||null;
function jbPct(j){if(!j)return 0;if(!j.rs)return Math.min(8,2+Math.floor((Date.now()-j.t0)/30000));return Math.max(9,Math.min(95,9+Math.round((Date.now()-j.rs)/1000/(j.est||90)*86)))}
function jbTxt(j){return !j?'':!j.rs?'Menunggu giliran Mac mini'+(j.q>1?' · nombor '+j.q:''):(j.lab||'Mac mini sedang buat')}
function jbErr(key){return (ui.jbErr||{})[key]||null}
async function jbPoll(key){const j=jbOf(key);if(!j||j.p)return;j.p=1;let miss=0;
  const fin=(err)=>{delete JBS[key];jbSave();if(err){ui.jbErr=ui.jbErr||{};ui.jbErr[key]={m:String(err).slice(0,160),type:j.type};try{(JB_FAIL[j.type]||(()=>{}))(key,String(err),j)}catch(e){}}render(true)};
  try{while(jbOf(key)===j){await new Promise(r=>setTimeout(r,4000));let x=null;
      try{x=(await studioCall('job_get',{id:j.id})).job}catch(e){if(++miss>8&&/tiada/i.test(String(e&&e.message)))return fin('Kerja hilang dari giliran. Cuba lagi');continue}
      miss=0;if(!x)continue;
      if(x.status==='running'&&!j.rs){j.rs=Date.now();jbSave()}
      if(x.status==='queued'&&(!j.qt||Date.now()-j.qt>20000)){j.qt=Date.now();try{{const s=await studioCall('status',{id:j.id});j.q=s.pos!=null?s.pos:s.queued||0}}catch(e){}}
      if(x.status==='done'){fin('');try{(JB_DONE[j.type]||(()=>{}))(key,x.output||{})}catch(e){}return}
      if(x.status==='error')return fin((x.output&&x.output.error)||'gagal');
      if(Date.now()-(j.rs||j.t0)>40*60000)return fin('Mac mini senyap lebih 40 minit (mungkin direstart). Cuba lagi');
      if(document.visibilityState==='visible')render()}}
  finally{j.p=0}}
async function jobGo(key,type,input,opt){opt=opt||{};if(ui.jbErr)delete ui.jbErr[key];
  const r=await studioCall('job_add',{type,input});JBS=jbAll();JBS[key]={id:r.id,type,t0:Date.now(),est:opt.est||JOB_EST[type]||90,lab:opt.lab||'',x:opt.x};jbSave();render(true);jbPoll(key);return r.id}
function jbResume(){Object.keys(jbAll()).forEach(k=>jbPoll(k));if(typeof mkfResume==='function')mkfResume()}
function jbBtn(key,lab){const j=jbOf(key);if(!j)return '';return `<button class="btn sm st-run" disabled title="${esc(jbTxt(j))}"><i class="spin"></i>${esc(lab)} ${jbPct(j)}%</button>`}
function jbWait(key){const j=jbOf(key);return j?`<span class="meta jbw">${esc(jbTxt(j))}</span>`:''}
function jbFail(key,title,act,id,x){const e=jbErr(key);return e?`<div class="kalwarn jbf"><b>${esc(title)}</b><span>${esc(e.m)}</span><button class="btn sm" data-act="${act}" data-id="${esc(id)}"${x?` data-x="${esc(x)}"`:''} data-r="1">Cuba lagi</button></div>`:''}
