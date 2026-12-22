import{read}from'./read.js';import{place as spot}from'./check.js';
const $=(q,e=document)=>e.querySelector(q),body=document.body,num=n=>Number(n).toLocaleString('en-CA');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const el=(h)=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstChild};
const s=(n,one,many)=>`${num(n)} ${n===1?one:many||one+'s'}`;
// tick, cross and dash are the Phosphor library's own shapes (MIT)
const SHAPE={found:'M229.66,77.66l-128,128a8,8,0,0,1-11.32,0l-56-56a8,8,0,0,1,11.32-11.32L96,188.69,218.34,66.34a8,8,0,0,1,11.32,11.32Z',
 flag:'M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z',
 skip:'M224,128a8,8,0,0,1-8,8H40a8,8,0,0,1,0-16H216A8,8,0,0,1,224,128Z'};
const mark=k=>`<svg class="m ${k}" viewBox="0 0 256 256" aria-hidden="true">${SHAPE[k]?`<path d="${SHAPE[k]}"/>`:`<text x="128" y="200" text-anchor="middle">${k==='fix'?'!':'?'}</text>`}</svg>`;
const SAY={flag:'can’t be found as printed',fix:'needs correcting',look:'check by hand',again:'could not be checked',found:'found',skip:'not a journal article'};
const GROUPS=[['flag','Can’t be found as printed'],['fix','Needs correcting'],['look','Check by hand'],['again','Could not be checked'],['found','Found'],['skip','Not journal articles, so not checked']];
const R=[];let now=null,busy=false;

/* ---------- reading what a source says ---------- */
const kind=r=>r.again?'again':r.state==='look'&&r.hit&&r.facts.length?'fix':r.state;   // the study is real and known, a detail printed beside it is wrong
const people=a=>!a.length?'':a.length===1?a[0]:a.length===2?a[0]+' and '+a[1]:a[0]+' and others';
function printed(x){                                   // title, authors and year as the report prints them
  if(x.t)return x.t;
  const raw=x.raw;
  let t=x.title||(raw.match(/[“"]([^”"]{12,})[”"]/)||raw.match(/\((?:19|20)\d\d[^)]*\)[.,:]?\s*(.+?[.?!])(?:\s|$)/)||[])[1]||'';
  t=t.replace(/\s+/g,' ').replace(/[.,]$/,'').trim();if(raw.includes(t+'?'))t+='?';
  return x.t={title:t.length>8?t:raw.length>140?raw.slice(0,140).replace(/\s\S*$/,'')+'…':raw,who:t.length>8?[x.who,x.year].filter(Boolean).join(', '):'',full:t.length>8};
}
const work=h=>[people(h.authors||[]),h.year,h.journal].filter(Boolean).join(', ');
const link=(u,t)=>/^https?:\/\//.test(u||'')?`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>`:esc(t);
const bare=u=>(u||'').replace(/^https?:\/\/(?:dx\.)?doi\.org\//,'');
function proof(f){return f.kind==='link'?(f.title?['The link opens a different study',link(f.link,f.title)]:['The link does not exist',esc(bare(f.link))])
  :f.kind==='page'?[`Page ${f.page} belongs to a different article`,`${esc(f.title)}, pages ${f.pages[0]} to ${f.pages[1]}`]
  :f.kind==='list'?['The journal has no record of it',`Not among the ${num(f.count)} pieces ${esc(f.journal)} printed from ${f.years[0]} to ${f.years[1]}`]
  :f.kind==='end'?[`Page ${num(f.page)} is past the end of volume ${esc(f.volume)}`,`That volume stops at page ${num(f.last)}`]
  :f.kind==='volume'?[`The journal printed no volume ${esc(f.volume)} in those years`,`${esc(f.journal)} printed ${f.volumes[0]===f.volumes[1]?'volume '+f.volumes[0]:'volumes '+f.volumes[0]+' to '+f.volumes[1]} from ${f.years[0]} to ${f.years[1]}`]
  :f.kind==='nobody'?['None of these authors is in that journal',`No author printed here has a piece in ${esc(f.journal)} from ${f.years[0]} to ${f.years[1]}`]
  :f.kind==='title'?['The title printed is different',link(f.link,f.title)]
  :f.kind==='author'?['The authors printed are different',`The study is by ${esc(people(f.real||[]))}`]
  :f.kind==='year'?['The year printed is different',`The record says ${esc((f.real||[])[0])}`]
  :f.kind==='journal'?['The journal printed is different',`The record says ${esc((f.real||[])[0])}`]
  :f.kind==='vol'?['The volume printed is different',`The record says volume ${esc(f.real.join(' and '))}`]
  :f.kind==='pages'?['The page numbers printed are different',`The record says page${f.real[1]?'s':''} ${esc(f.real.join(' to '))}`]
  :f.kind==='withdrawn'?[esc(f.text),link(f.link,'Read the notice')]:[esc(f.text),'']}
const SHORT={end:'wrong page',volume:'wrong volume',nobody:'authors not in that journal',link:'wrong link',page:'wrong page',title:'wrong title',author:'wrong authors',year:'wrong year',journal:'wrong journal',vol:'wrong volume',pages:'wrong page numbers',withdrawn:'withdrawn',list:'not in the journal’s record'};
// wrong year, volume and page numbers
const listed=a=>{const w=a.length>1&&a.every(s=>s.startsWith('wrong '));if(w)a=a.map((s,i)=>i?s.slice(6):s);return a.length>2?a.slice(0,-1).join(', ')+' and '+a[a.length-1]:a.join(' and ')};
const reason=r=>/^(look|fix)$/.test(kind(r))?(r.facts.length?(r.hit?'Real study, ':'Not found, ')+listed(r.facts.map(f=>SHORT[f.kind]).filter(Boolean)):r.doubt?'Found, but the records disagree':r.why.startsWith('The link works')?'The link works, but it can’t be read':'No index lists it'):r.unsure?'Not checked for withdrawal':'';
const nofact=r=>r.doubt?['The library records disagree about this study','Each record disputes a different detail. Compare what the report prints with the study it matches.']:r.why.startsWith('The link works')?['The link works, but what it opens can’t be read','Open the link and compare it with the report.']:['No index lists this study','It may still exist. Small and older journals are often missing from public indexes.'];
const right=r=>{const d=r.hit&&(r.hit.doi||(/doi\.org\/(10\..+)/.exec(r.hit.link||'')||[])[1]);return d&&r.facts.some(f=>f.kind==='link')?[['The right link',link('https://doi.org/'+d,d)]]:[]};
const flat=t=>String(t||'').toLowerCase().replace(/[^\p{L}\d]/gu,'');
// only the link was wrong and the title is the same: showing the study again would repeat what is already on screen
const twice=x=>right(x).length&&x.facts.length===1&&flat(x.hit.title)===flat(printed(x).title);
const NOWD=['Could not check if this study was withdrawn','A library index did not answer. Check the report again in a few minutes.'];
function lines(r){const l=told1(r);return r.unsure&&!r.again?[...l,NOWD]:l}
function told1(r){return r.facts.length?[...r.facts.map(proof),...right(r)]:kind(r)==='look'?[nofact(r)]:kind(r)==='again'?[r.hit?['The study was found, but a library index did not answer','Its details could not be compared. Check the report again in a few minutes.']:['A library index did not answer','Check the report again in a few minutes.']]:[]}

/* ---------- reports ---------- */
function add(name,data){
  const r={name,data,state:'wait',x:[],pages:0,done:0,left:null,sel:null,groups:{},rows:{},spots:{},marks:{},list:el('<div></div>'),doc:el('<div></div>'),top:{list:0,desk:0}};
  r.doc.innerHTML=`<div class="name"><b>${esc(name)}</b><span></span></div>`;blank(r,'Waiting its turn');
  for(const[k,t]of GROUPS){const shut=k==='found'||k==='skip',g=el(`<section class="group" data-shut="${shut}" hidden>${shut?`<button type="button" aria-expanded="false"><span>${t}</span><i>Show</i><em></em></button>`:`<h2><span>${t}</span><em></em></h2>`}<ul></ul></section>`);
    if(shut)$('button',g).onclick=()=>open(g,g.dataset.shut==='true');r.groups[k]=g;r.list.append(g)}
  R.push(r);return r}
function open(g,on){g.dataset.shut=!on;const i=$('button i',g);if(i)i.textContent=on?'Hide':'Show';$('button',g)?.setAttribute('aria-expanded',on)}
const ready=()=>{const b=$('[data-do=list]'),t=$('#desk textarea');if(b)b.disabled=!t||t.value.trim().length<20};
function paper(){const d=el('<div class="sheet"><textarea class="paste" aria-label="Source list" placeholder="Paste the source list here, one source per line" spellcheck="false"></textarea></div>');$('textarea',d).oninput=ready;return d}
function blank(r,t){r.blank?.remove();r.blank=el(`<div class="sheet" style="min-height:70vh;padding:9%"><p style="color:var(--soft)">${esc(t)}</p></div>`);r.doc.append(r.blank)}
function take(files){
  const F=[...files];if(!F.length)return;
  const N=F.map(f=>add(f.name,f));show(N[0]);next()}
async function next(){
  if(busy)return;const r=R.find(r=>r.state==='wait');if(!r)return;busy=true;r.state='run';blank(r,'Reading the report');paint();
  try{await run(r)}catch(e){if(r.state!=='gone'){r.state='fail';r.error=e.told||'Something went wrong while reading this report. Try it again.';if(!e.told)console.error(e)}}
  busy=false;finish(r);next()}
// the checker runs in the background. One report at a time, and a stopped report takes its worker with it
let W=null,turn=0;const worker=()=>W??=new Worker(new URL('./work.js',import.meta.url),{type:'module'});
async function run(r){
  const f=r.file=await read(r.name,r.data,(i,n)=>{if(n>40&&i%10===0)blank(r,`Reading page ${i} of ${n}`)});
  if(r.state!=='run'){f.close?.();return}
  try{await new Promise((ok,no)=>{
    const w=worker(),id=++turn;r.quit=no;
    w.onerror=()=>{W=null;w.terminate();no({told:'The check stopped before it finished. Try this report again.'})};
    w.onmessage=async({data:e})=>{if(e.id!==id)return;try{if(e.kind==='end'){await Promise.race([r.drawn,new Promise(k=>setTimeout(k,6e4))]);hear(r,e);ok()}else hear(r,e);if(e.kind==='list'&&f.picture)r.drawn=pictures(r,f).catch(()=>{})}catch(x){no(x)}};
    w.postMessage({id,name:r.name,text:f.text})})}finally{r.quit=null;Promise.resolve(r.drawn).finally(()=>f.close?.())}}
/** The source list pages, drawn here on this device, with the place of every source on them. */
async function pictures(r,f){
  const on=new Set(r.x.map(x=>x.page)),P=[...new Set([...on].flatMap(p=>p<f.pages?[p,p+1]:[p]))].sort((a,b)=>a-b).slice(0,60),refs=r.x.map(x=>({n:x.n,page:x.page,raw:x.raw})),wide=innerWidth>900?1500:1000;
  const M=spot(P.map(p=>({page:p,lines:f.lines[p]})),refs),K=new Set(M.map(m=>m.page));
  for(const p of P){if(!K.has(p))continue;if(r.state!=='run')return;const v=await f.picture(p,wide);if(r.state!=='run'){URL.revokeObjectURL(v.src);return}(r.urls??=[]).push(v.src);draw(r,{pics:[v],marks:M})}}
function hear(r,e){
  if(e.kind==='start'){r.pages=e.pages;r.total=e.total}
  else if(e.kind==='list'){r.x=e.refs.map(x=>({...x,facts:[],state:null}));r.todo=e.refs.length;if(!r.pages)typed(r)}
  else if(e.kind==='ref'){const x=r.x[e.n],was=x.state;Object.assign(x,e);if(!was)r.done++;place(r,x);tick(r,x)}
  else if(e.kind==='closer')r.left=e.left;
  else if(e.kind==='end')r.state='done';
  else if(e.kind==='error')throw{told:e.text};
  name();soon()}
function finish(r){
  r.ask=r.state==='fail'||!r.x.length;                                    // nothing could be read: the page becomes the place to paste the list
  if(r.ask){r.blank?.remove();r.blank=paper();r.doc.append(r.blank)}
  if(r.state==='done'&&!first(r)&&by(r,'found').length)open(r.groups.found,true);   // nothing wrong: show what was found
  const f=first(r);if(r.state==='done'&&!r.sel&&f&&now===r&&innerWidth>900)pick(r,f.n,true);paint()}
const by=(r,k)=>r.x.filter(x=>x.state&&kind(x)===k),first=r=>by(r,'flag')[0]||by(r,'fix')[0]||by(r,'look')[0];

/* ---------- left: findings ---------- */
let due;const soon=()=>{due??=requestAnimationFrame(()=>{due=null;paint()})};
function place(r,x){
  const k=kind(x),p=printed(x),why=reason(x);let li=r.rows[x.n];
  if(!li){li=r.rows[x.n]=el('<li class="item"><button type="button" aria-expanded="false"></button><div class="more"><div><div class="proof"></div></div></div></li>');li.dataset.n=x.n;$('button',li).onclick=()=>pick(r,r.sel===x.n?null:x.n)}
  $('button',li).innerHTML=`${mark(k)}<span class="t">${esc(p.title)}</span><span class="p">${x.page&&r.pages?'p. '+x.page:''}</span>${p.who||why?`<span class="w">${esc([p.who,why].filter(Boolean).join('. '))}</span>`:''}`;
  $('.proof',li).innerHTML=detail(r,x);
  const u=$('ul',r.groups[k]);if(li.parentNode!==u){const after=[...u.children].find(c=>+c.dataset.n>x.n);u.insertBefore(li,after||null)}}
function detail(r,x){
  const k=kind(x),L=lines(x),uses=x.uses||[];let h='';
  if(L.length)h+=`<dl>${L.map(([a,b])=>`<dt>${a}</dt>${b?`<dd>${b}</dd>`:''}`).join('')}</dl>`;
  if(k==='skip')h+=`<p>${esc(x.why)}. Source Check only looks up journal articles.</p>`;
  if(x.hit&&!twice(x))h+=`${k==='found'&&!L.length?'':'<h3>The study it matches</h3>'}<p><strong>${link(x.hit.link,x.hit.title)}</strong><br>${esc(work(x.hit))}</p>`;
  if(x.meant)h+=`<h3>${x.meant.sure?'Likely the right source':'Possible match'}</h3><p><strong>${link(x.meant.link,x.meant.title)}</strong><br>${esc(work(x.meant))}</p><p>Confirm it before using it.</p>`;
  if(uses.length)h+=`<h3>Where the report relies on it</h3>${uses.map(u=>`<blockquote>${u.page&&r.pages?`<strong>Page ${u.page}.</strong> `:''}${esc(u.text)}</blockquote>`).join('')}`;
  if(!printed(x).full||k==='skip')h+=`<h3>As printed</h3><p>${esc(x.raw)}</p>`;
  return h}
function pick(r,n,quiet){
  const old=r.sel;r.sel=n;
  for(const[i,on]of[[old,false],[n,true]]){if(i==null||(i===n&&!on))continue;r.rows[i]?.classList.toggle('on',on);$('button',r.rows[i])?.setAttribute('aria-expanded',on);(r.spots[i]||[]).forEach(e=>e.classList.toggle('on',on))}
  if(n==null)return;const li=r.rows[n],calm=matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth';if(!li)return;
  const g=li.closest('.group');if(g.dataset.shut==='true')open(g,true);
  if(!quiet)setTimeout(()=>{const s=$('#scroll'),a=li.getBoundingClientRect(),b=innerWidth>900?s.getBoundingClientRect():{top:60,bottom:innerHeight};if(a.top<b.top)(innerWidth>900?s:window).scrollBy({top:a.top-b.top-12,behavior:calm});else if(a.bottom>b.bottom)(innerWidth>900?s:window).scrollBy({top:Math.min(a.top-b.top-12,a.bottom-b.bottom+20),behavior:calm})},240);
  const e=(r.spots[n]||[])[0],d=$('#desk');if(e&&innerWidth>900){const a=e.getBoundingClientRect(),b=d.getBoundingClientRect();if(a.top<b.top+60||a.bottom>b.bottom-60)d.scrollBy({top:a.top-b.top-b.height*.3,behavior:quiet?'auto':calm})}}

/* ---------- right: the report, ticked ---------- */
function touch(r,n,e){e.dataset.n=n;(r.spots[n]??=[]).push(e);const x=r.x[n];if(x?.state)e.classList.add(kind(x));if(r.sel===n)e.classList.add('on');e.onclick=()=>{if(!r.x[n].state)return;if(innerWidth<=900)tab('findings');pick(r,n)}}
function draw(r,e){
  r.blank?.remove();const pc=v=>(v*100).toFixed(3)+'%';
  for(const p of e.pics){
    const f=el(`<figure class="page"><img alt="Page ${p.page} of the report" src="${p.src}"></figure>`);f.style.aspectRatio=`1/${p.ratio}`;
    for(const m of e.marks.filter(m=>m.page===p.page)){
      const x0=Math.min(...m.boxes.map(b=>b[0])),y0=Math.min(...m.boxes.map(b=>b[1])),x1=Math.max(...m.boxes.map(b=>b[0]+b[2])),y1=Math.max(...m.boxes.map(b=>b[1]+b[3]));
      const s=el('<div class="src"></div>');s.style.cssText=`left:${pc(x0-.007)};top:${pc(y0-.0022)};width:${pc(x1-x0+.014)};height:${pc(y1-y0+.0044)}`;touch(r,m.n,s);f.append(s);
      if(!r.marks[m.n]){const w=r.marks[m.n]={f,x:x0-.014,y:y0+m.boxes[0][3]/2};w.e=el('<i class="wait"></i>');w.e.style.left=pc(w.x);w.e.style.top=pc(y0+.002);f.append(w.e);if(r.x[m.n]?.state)tick(r,r.x[m.n])}}
    r.doc.append(f)}
  const P=[...new Set([...(r.shown||[]),...e.pics.map(p=>p.page)])];r.shown=P;if(P.length)$('.name span',r.doc).textContent=P.length===1?`Source list, page ${P[0]}`:`Source list, pages ${Math.min(...P)} to ${Math.max(...P)}`}
function typed(r){
  r.blank?.remove();const t=el('<div class="sheet typed"><h2>Source list</h2></div>');
  for(const x of r.x){const d=el(`<div>${esc(x.raw)}<i class="wait"></i></div>`);touch(r,x.n,d);r.marks[x.n]={f:d,e:$('i',d),typed:true};t.append(d)}
  r.doc.append(t)}
function tick(r,x){
  const k=kind(x);(r.spots[x.n]||[]).forEach(e=>{e.classList.remove('flag','fix','look','again','found','skip');e.classList.add(k)});
  const w=r.marks[x.n];if(!w||w.k===k)return;w.k=k;
  const b=el(`<span class="tick" title="Source ${x.n+1}, ${SAY[k]}">${mark(k)}</span>`);if(!w.typed){b.style.left=(w.x*100).toFixed(3)+'%';b.style.top=`calc(${(w.y*100).toFixed(3)}% - 1.15%)`;b.onclick=()=>{if(innerWidth<=900)tab('findings');pick(r,x.n)}}
  w.e.replaceWith(b);w.e=b}

/* ---------- summary ---------- */
function counts(r){const c={};for(const[k]of GROUPS)c[k]=by(r,k).length;c.all=c.flag+c.fix+c.look+c.found+c.again;return c}
const unsure=r=>r.x.filter(x=>x.unsure&&!x.again).length;
function told(r){
  const c=counts(r),w=unsure(r),late=w?` ${w===1?'One study':num(w)+' studies'} could not be checked for withdrawal, because a library index did not answer.`:'',skip=c.skip?c.skip===1?' The other one is not a journal article, so it wasn’t checked.':` The other ${num(c.skip)} are not journal articles, so they weren’t checked.`:'';
  if(!r.x.length)return['No source list found','Source Check reads the list under a heading such as References, Sources or Bibliography. This report has none it can read. You can paste the list instead.'];
  if(!c.all)return['No journal articles to check',`This report lists ${s(r.x.length,'source')}, and none of them are journal articles. Source Check only looks up journal articles.`];
  const rest=[c.found&&`${num(c.found)} found`,c.flag&&c.fix&&`${num(c.fix)} ${c.fix===1?'needs':'need'} correcting`,(c.flag||c.fix)&&c.look&&`${num(c.look)} to check by hand`].filter(Boolean).join(', ');
  const p=c.flag||c.fix||c.look||c.again?c.again?`${num(c.all-c.again)} of ${s(c.all,'journal source')} checked: ${rest||'none found'}. ${c.again===1?'One':num(c.again)} could not be checked, because a library index did not answer.`:`${s(c.all,'journal source')} checked: ${rest||'none found'}.`:c.all===1?'The one journal source was found.':`${c.all===2?'Both':'All '+num(c.all)} journal sources were found.`;
  return[c.flag?`${s(c.flag,'source')} can’t be found as printed`:c.fix?`${s(c.fix,'source needs','sources need')} correcting`:c.look?`${s(c.look,'source')} to check by hand`:c.again?`${s(c.again,'source')} could not be checked`:'Nothing flagged',p+late+skip]}
/** The tab's name shows how far the check is, for a visitor who is working in another tab. */
const TITLE=document.title;
function name(){
  const r=R.find(r=>r.state==='run'),end=' (Source Check)',of=R.length>1?`, report ${R.indexOf(r)+1} of ${R.length}`:'';
  if(!r&&R.some(r=>r.state==='wait'))return;                              // the next report starts at once: not done yet
  document.title=r?(r.todo?`${num(r.done)} of ${num(r.todo)} checked`:'Reading the report')+of+end:now&&R.length>1?`Done: ${R.length} reports`+end:now&&now.state==='done'?'Done: '+plain(told(now)[0])+end:now&&now.state==='fail'?'Not checked'+end:TITLE}
function paint(){
  name();const v=now?(now.state==='done'||now.state==='fail'?'done':'run'):'start';body.dataset.view=now?.ask?'ask':v;
  const nav=$('#reports');nav.hidden=R.length<2||!now;
  if(!nav.hidden){nav.innerHTML='';for(const r of R){const c=counts(r),t=r.state==='wait'?'Waiting':r.state==='run'?(r.todo?`${r.done} of ${r.todo}`:'Reading'):r.state==='fail'?'Not read':c.flag?`${c.flag} can’t be found`:c.fix?`${c.fix} ${c.fix===1?'needs':'need'} correcting`:c.look?`${c.look} to check by hand`:c.again?`${c.again} could not be checked`:!r.x.length?'No source list':c.all?'Nothing flagged':'No journal articles';const b=el(`<button type="button" aria-current="${r===now}"><b>${esc(r.name)}</b><span class="${c.flag&&r.state==='done'?'flag':''}">${t}</span></button>`);b.onclick=()=>show(r);nav.append(b)}}
  if(!now)return;const r=now,H=$('#head');for(const[k]of GROUPS){const g=r.groups[k],n=by(r,k).length;g.hidden=!n;$('em',g).textContent=num(n)}
  let h='';
  if(r.state==='wait')h='<h1>Waiting its turn</h1><p>Reports are checked one at a time.</p>';
  else if(r.state==='run'){const c=counts(r),n=r.todo;h=n===undefined?'<h1>Reading the report</h1>':`<h1>Checking ${s(n,'source')}</h1><p>${r.done>=n?'All looked up. Checking for withdrawn studies.':r.left?`${num(r.done)} done. ${n-r.done===1?'The last one needs':`The last ${num(n-r.done)} need`} a slower, closer look. Keep this page open. It can take several minutes.${innerWidth>900?' The tab’s name shows the progress.':''}`:`${num(r.done)} done.`}${c.flag?` ${num(c.flag)} can’t be found so far.`:''}</p>`;
    h+=`<div class="track" role="progressbar" aria-valuemin="0" aria-valuemax="${n||1}" aria-valuenow="${r.done}"><i></i></div><div class="row"><button type="button" class="plain" data-do="stop">Stop</button></div>`}
  else if(r.state==='fail')h=`<h1>This report wasn’t checked</h1><p>${esc(r.error)}</p><div class="row"><button type="button" class="main" data-do="file">Choose another file</button>${r.ask?'<button type="button" class="plain" data-do="list" disabled>Check pasted list</button>':''}</div>`;
  else{const[a,b]=told(r);h=`<h1>${a}</h1><p>${b}</p><div class="row">${r.x.length?`<button type="button" class="main" data-do="pdf">Save as PDF</button><button type="button" class="plain" data-do="csv">Spreadsheet</button>`:`<button type="button" class="main" data-do="list" disabled>Check pasted list</button><button type="button" class="plain" data-do="file">Choose another file</button>`}${counts(r).again||unsure(r)?'<button type="button" class="plain" data-do="again">Check again</button>':''}</div>`}
  const old=$('.track i',H),was=old&&old.style.transform;if(H.dataset.h!==h){H.innerHTML=h;H.dataset.h=h}ready();
  const bar=$('.track i',H);if(bar){if(was)bar.style.transform=was;const to=`scaleX(${r.todo?r.done/r.todo:0})`;requestAnimationFrame(()=>bar.style.transform=to)}}
function show(r){
  if(now){now.top={list:$('#scroll').scrollTop,desk:$('#desk').scrollTop}}
  now=r;$('#list').replaceChildren(...(r?[r.list]:[]));$('#desk').replaceChildren(...(r?[r.doc]:[]));tab('findings');paint();
  if(r){$('#scroll').scrollTop=r.top.list;$('#desk').scrollTop=r.top.desk;if(r.state==='done'&&r.sel==null&&first(r)&&innerWidth>900)pick(r,first(r).n,true)}}
const tab=t=>{body.dataset.tab=t};

/* ---------- start ---------- */
function start(paste){
  if(now)now.top={list:$('#scroll').scrollTop,desk:$('#desk').scrollTop};now=null;$('#list').replaceChildren();delete $('#head').dataset.h;paint();
  $('#reports').hidden=!R.length;
  $('#head').innerHTML=paste?`<h1>Paste a source list</h1><p>One source per line, the way the report prints them.</p><div class="row"><button type="button" class="main" data-do="list" disabled>Check pasted list</button><button type="button" class="plain" data-do="home">Back</button></div>`
   :`<h1>Check the sources in a report</h1><p>Source Check looks up every journal study a report cites and shows you the ones that can’t be found or were printed wrong, with the proof.</p><div class="row"><button type="button" class="main" data-do="file">Choose files</button><button type="button" class="plain" data-do="paste">Paste a source list</button></div>`;
  // three of these are real papers; the last one's year is printed wrong on purpose (it came out in 1963). Pasted in, all four come back as shown here
  const k=(m,a,b)=>`<li class="${m}">${mark(m)}<p>${a}</p><span>${b}</span></li>`;
  const d=paste?paper()
   :el(`<div class="sheet drop"><div class="wide"><h2>Drop a report here</h2><p>PDF or Word, one or several</p></div><h3>Every source gets a mark, like this</h3><ul>${k('found','Shannon, C. E. (1948). A mathematical theory of communication. <i>Bell System Technical Journal</i>, 27(3), 379.','Found')}${k('flag','Author, A., and Writer, B. (2019). A study nobody can find. <i>Psychological Review</i>, 126(3), 345.','Can’t be found as printed. Page 345 belongs to a different article, and the journal has no record of it.')}${k('found','Turing, A. M. (1950). Computing machinery and intelligence. <i>Mind</i>, 59(236), 433.','Found')}${k('fix','Milgram, S. (1936). Behavioral study of obedience. <i>Journal of Abnormal and Social Psychology</i>, 67(4), 371.','Needs correcting. The study is real, but the year printed is wrong.')}</ul></div>`);
  $('#desk').replaceChildren(d);$('#desk').scrollTop=0;
  if(paste)$('textarea').focus();else d.onclick=()=>$('#file').click()}

/* ---------- taking the findings away ---------- */
const plain=h=>{const d=document.createElement('div');d.innerHTML=h;return d.textContent};
function save(n,b){const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1e3)}
const base=r=>r.name.replace(/\.[a-z]+$/i,'');
function csv(r){
  const q=v=>{v=String(v??'');if(/^[=+\-@\t]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'},W={flag:'Can’t be found as printed',fix:'Needs correcting',look:'Check by hand',again:'Could not be checked',found:'Found',skip:'Not checked, not a journal article'};
  const rows=[['Source','Result','Page','As printed','Proof','Study found','Link','Likely the right source','Link to it','Where the report relies on it']];
  for(const x of r.x)rows.push([x.n+1,W[kind(x)],r.pages?x.page:'',x.raw,lines(x).map(([a,b])=>a+(b?': '+plain(b):'')).join('. '),x.hit?.title,x.hit?.link,x.meant?(x.meant.sure?'':'Possible match: ')+x.meant.title:'',x.meant?.link,(x.uses||[]).map(u=>(u.page&&r.pages?`Page ${u.page}: `:'')+u.text).join(' ')]);
  save(base(r)+' source check.csv',new Blob(['\ufeff'+rows.map(l=>l.map(q).join(',')).join('\r\n')],{type:'text/csv'}))}
function pdf(r){
  const[a,b]=told(r),art=x=>`<article><h3>${esc(printed(x).title)}</h3><div>${esc([printed(x).who,x.page&&r.pages?'printed on page '+x.page:''].filter(Boolean).join(', '))}</div><dl><dt>As printed</dt><dd>${esc(x.raw)}</dd>${lines(x).map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')}${x.hit&&!twice(x)?`<dt>The study it matches</dt><dd>${esc(x.hit.title)}. ${esc(work(x.hit))}. ${esc(x.hit.link)}</dd>`:''}${x.meant?`<dt>${x.meant.sure?'Likely the right source':'Possible match'}</dt><dd>${esc(x.meant.title)}. ${esc(work(x.meant))}. ${esc(x.meant.link)}</dd>`:''}${(x.uses||[]).length?`<dt>Where the report relies on it</dt><dd>${x.uses.map(u=>`<p>${u.page&&r.pages?`Page ${u.page}. `:''}${esc(u.text)}</p>`).join('')}</dd>`:''}</dl></article>`;
  const part=(k,t)=>by(r,k).length?`<h2>${t}</h2>${by(r,k).map(art).join('')}`:'';
  $('#print').innerHTML=`<h1>${a}</h1><p class="top">${esc(r.name)}<br>${b}<br>Checked on ${new Date().toLocaleDateString('en-CA',{year:'numeric',month:'long',day:'numeric'})} against Crossref, OpenAlex, Europe PMC and DataCite. Confirm a suggested source before using it.</p>${part('flag','Can’t be found as printed')}${part('fix','Needs correcting')}${part('look','Check by hand')}<h2>Every source</h2><table><tbody>${r.x.map(x=>`<tr><td>${x.n+1}</td><td>${esc(x.raw)}</td><td>${{flag:'Can’t be found as printed',fix:'Needs correcting',look:'Check by hand',again:'Could not be checked',found:'Found',skip:'Not checked'}[kind(x)]}</td></tr>`).join('')}</tbody></table>`;
  const t=document.title;document.title=base(r)+' source check';window.print();document.title=t}

const DO={file:()=>$('#file').click(),paste:()=>start(true),home:()=>start(),csv:()=>csv(now),pdf:()=>pdf(now),
 list:()=>{const v=$('textarea').value.trim();if(v){show(add('Pasted sources',new Blob([v])));next()}},
 stop:()=>{const r=now;r.state='gone';if(r.quit){W?.terminate();W=null;r.quit({told:'Stopped'})}r.urls?.forEach(u=>URL.revokeObjectURL(u));R.splice(R.indexOf(r),1);R.length?show(R[0]):start()},
 again:()=>{const r=now,i=R.indexOf(r),n=add(r.name,r.data);R.pop();R.splice(i,1,n);show(n);next()}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b)DO[b.dataset.do]()});
$('#tabs').onclick=e=>{const t=e.target.dataset.tab;if(t){tab(t);scrollTo(0,0)}};
$('#home').onclick=$('#more').onclick=()=>start();
$('#file').onchange=e=>{take(e.target.files);e.target.value=''};
let deep=0;addEventListener('dragenter',e=>{e.preventDefault();deep++;body.classList.add('over')});
addEventListener('dragleave',()=>{if(--deep<=0){deep=0;body.classList.remove('over')}});
addEventListener('dragover',e=>e.preventDefault());
addEventListener('drop',e=>{e.preventDefault();deep=0;body.classList.remove('over');take(e.dataTransfer.files)});
addEventListener('keydown',e=>{if(!now||!/^Arrow(Up|Down)$/.test(e.key)||e.target.closest?.('textarea')||innerWidth<=900)return;
  const L=[...now.list.querySelectorAll('.group:not([hidden]):not([data-shut=true]) .item')],i=L.findIndex(l=>+l.dataset.n===now.sel),t=L[i+(e.key==='ArrowDown'?1:-1)];if(t){e.preventDefault();pick(now,+t.dataset.n);$('button',t).focus({preventScroll:true})}});
addEventListener('beforeunload',e=>{if(busy)e.preventDefault()});
start();
