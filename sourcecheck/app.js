import{read}from'./read.js?v=10';import{place as spot}from'./check.js?v=10';
const $=(q,e=document)=>e.querySelector(q),$$=(q,e=document)=>e.querySelectorAll(q),body=document.body,num=n=>Number(n).toLocaleString('en-CA');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const el=(h)=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstChild};
const s=(n,one,many)=>`${num(n)} ${n===1?one:many||one+'s'}`;
// tick, cross and dash are the Phosphor library's own shapes (MIT)
const SHAPE={found:'M229.66,77.66l-128,128a8,8,0,0,1-11.32,0l-56-56a8,8,0,0,1,11.32-11.32L96,188.69,218.34,66.34a8,8,0,0,1,11.32,11.32Z',
 flag:'M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z',
 skip:'M224,128a8,8,0,0,1-8,8H40a8,8,0,0,1,0-16H216A8,8,0,0,1,224,128Z'};
const mark=k=>`<svg class="m ${k}" viewBox="0 0 256 256" aria-hidden="true">${SHAPE[k]?`<path d="${SHAPE[k]}"/>`:`<text x="128" y="200" text-anchor="middle">${k==='fix'?'!':'?'}</text>`}</svg>`;
const SAY={flag:'can’t be found as printed',fix:'needs correcting',look:'check by hand',again:'could not be checked',found:'found',skip:'not a journal article'};
const GROUPS=[['flag','Can’t Be Found As Printed'],['fix','Needs Correcting'],['look','Check By Hand'],['again','Could Not Be Checked'],['found','Found'],['skip','Not Journal Articles, So Not Checked']];
const R=[];let now=null,busy=false;

/* ---------- reading what a source says ---------- */
const kind=r=>r.again?'again':r.state==='look'&&r.hit&&r.facts.length?'fix':r.state;   // the study is real and known, a detail printed beside it is wrong
const people=a=>!a.length?'':a.length===1?a[0]:a.length===2?a[0]+' and '+a[1]:a[0]+' and others';
function printed(x){                                   // title, authors and year as the report prints them
  if(x.t)return x.t;
  const raw=x.raw;
  let t=x.title||(raw.match(/[“"]([^”"]{12,})[”"]/)||raw.match(/\((?:19|20)\d\d[^)]*\)[.,:]?\s*(.+?[.?!])(?:\s|$)/)||[])[1]||'';
  t=t.replace(/\s+/g,' ').replace(/[.,]$/,'').trim();if(raw.includes(t+'?'))t+='?';
  if(split(t)<4){const m=raw.match(/\((?:19|20)\d\d[^)]*\)[.,:]?\s*(.+?[.?!])(?:\s|$)/);if(m&&m[1].length>t.length+12&&m[1].includes(t))t=m[1].replace(/[.]$/,'')}
  return x.t={title:t.length>8?t:raw.length>140?raw.slice(0,140).replace(/\s\S*$/,'')+'…':raw,who:t.length>8?[x.who,x.year].filter(Boolean).join(', '):'',full:t.length>8};
}
const split=t=>t.split(' ').length;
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
const NOWD=['Could not check if this study was withdrawn','A library index did not answer. Check the report again later.'];
function lines(r){const l=told1(r);return r.unsure&&!r.again?[...l,NOWD]:l}
function told1(r){return r.facts.length?[...r.facts.map(proof),...right(r)]:kind(r)==='look'?[nofact(r)]:kind(r)==='again'?[r.hit?['The study was found, but a library index did not answer','Its details could not be compared. Check the report again later.']:['A library index did not answer','Check the report again later.']]:[]}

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
let W=null,turn=0;const worker=()=>W??=new Worker(new URL('./work.js?v=10',import.meta.url),{type:'module'});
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
  if(e.kind==='start'){r.pages=e.pages;r.total=e.total;r.missed=e.missed||[]}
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
  if(x.hit&&!twice(x))h+=`${k==='found'&&!L.length?'':'<h3>The Study It Matches</h3>'}<p><strong>${link(x.hit.link,x.hit.title)}</strong><br>${esc(work(x.hit))}</p>`;
  if(x.meant)h+=`<div class="best"><h3>${x.meant.sure?'Likely The Right Source':'Possible Match'}</h3><p><strong>${link(x.meant.link,x.meant.title)}</strong><br>${esc(work(x.meant))}</p><p>Confirm it before using it.</p></div>`;
  if(uses.length)h+=`<h3>Where The Report Relies On It</h3>${uses.map(u=>`<blockquote>${u.page&&r.pages?`<strong>Page ${u.page}.</strong> `:''}${esc(u.text)}</blockquote>`).join('')}`;
  if(!printed(x).full||k==='skip')h+=`<h3>As Printed</h3><p>${esc(x.raw)}</p>`;
  return h}
function pick(r,n,quiet){
  const old=r.sel;r.sel=n;
  for(const[i,on]of[[old,false],[n,true]]){if(i==null||(i===n&&!on))continue;r.rows[i]?.classList.toggle('on',on);$('button',r.rows[i])?.setAttribute('aria-expanded',on);(r.spots[i]||[]).forEach(e=>e.classList.toggle('on',on))}
  if(n==null)return;const li=r.rows[n],calm=matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth';if(!li)return;
  const g=li.closest('.group');if(g.dataset.shut==='true')open(g,true);
  if(!quiet)setTimeout(()=>{const s=$('#scroll'),a=li.getBoundingClientRect(),b=innerWidth>900?s.getBoundingClientRect():{top:60,bottom:innerHeight-($('#act').offsetHeight||0)};if(a.top<b.top)(innerWidth>900?s:window).scrollBy({top:a.top-b.top-12,behavior:calm});else if(a.bottom>b.bottom)(innerWidth>900?s:window).scrollBy({top:Math.min(a.top-b.top-12,a.bottom-b.bottom+20),behavior:calm})},240);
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
  r.blank?.remove();const t=el('<div class="sheet typed"><h2>Source List</h2></div>');
  for(const x of r.x){const d=el(`<div>${esc(x.raw)}<i class="wait"></i></div>`);touch(r,x.n,d);r.marks[x.n]={f:d,e:$('i',d),typed:true};t.append(d)}
  r.doc.append(t)}
function tick(r,x){
  const k=kind(x);(r.spots[x.n]||[]).forEach(e=>{e.classList.remove('flag','fix','look','again','found','skip');e.classList.add(k)});
  const w=r.marks[x.n];if(!w||w.k===k)return;w.k=k;
  const b=el(`<span class="tick" title="Source ${x.n+1}, ${SAY[k]}">${mark(k)}</span>`);if(!w.typed){b.style.left=(w.x*100).toFixed(3)+'%';b.style.top=`calc(${(w.y*100).toFixed(3)}% - 1.15%)`;b.onclick=()=>{if(innerWidth<=900)tab('findings');pick(r,x.n)}}
  w.e.replaceWith(b);w.e=b}

/* ---------- summary ---------- */
function counts(r){const c={};for(const[k]of GROUPS)c[k]=by(r,k).length;c.all=c.flag+c.fix+c.look+c.found+c.again;return c}
/** Part of the list that could not be read as single sources: say where, so a person looks there. */
const gap=r=>{const p=r.missed||[],n=p.length;return n?` Part of the source list on ${n===1?`page ${p[0]}`:n<6?`pages ${p.slice(0,-1).join(', ')} and ${p[n-1]}`:`${n} pages between ${p[0]} and ${p[n-1]}`} could not be read. Check ${n===1?'that page':'those pages'} by hand.`:''};
const unsure=r=>r.x.filter(x=>x.unsure&&!x.again).length;
function told(r){
  const c=counts(r),w=unsure(r),late=w?` ${w===1?'One study':num(w)+' studies'} could not be checked for withdrawal, because a library index did not answer.`:'',skip=c.skip?c.skip===1?' The other one is not a journal article, so it wasn’t checked.':` The other ${num(c.skip)} are not journal articles, so they weren’t checked.`:'';
  if(!r.x.length)return['No source list found','Source Check reads the list under a heading such as References, Sources or Bibliography. This report has none it can read. You can paste the list instead.'];
  if(!c.all)return['No journal articles to check',`This report lists ${s(r.x.length,'source')}, and none of them are journal articles. Source Check only looks up journal articles.${gap(r)}`];
  const rest=[c.found&&`${num(c.found)} found`,c.flag&&c.fix&&`${num(c.fix)} ${c.fix===1?'needs':'need'} correcting`,(c.flag||c.fix)&&c.look&&`${num(c.look)} to check by hand`].filter(Boolean).join(', ');
  const some=c.flag||c.fix||c.look||c.again,head=`${c.again?num(c.all-c.again)+' of ':''}${s(c.all,'journal source')} checked`,off=c.again?` ${c.again===1?'One':num(c.again)} could not be checked, because a library index did not answer.`:'';
  const p=some?`${head}: ${rest||'none found'}.${off}`:c.all===1?'The one journal source was found.':`${c.all===2?'Both':'All '+num(c.all)} journal sources were found.`;
  return[c.flag?`${s(c.flag,'source')} can’t be found as printed`:c.fix?`${s(c.fix,'source needs','sources need')} correcting`:c.look?`${s(c.look,'source')} to check by hand`:c.again?`${s(c.again,'source')} could not be checked`:'Nothing flagged',p+late+skip+gap(r),some?head+'.':p,(off+late+skip).trim(),gap(r).trim()]}
/** The tab's name shows how far the check is, for a visitor who is working in another tab. */
const TITLE=document.title;
function name(){
  const r=R.find(r=>r.state==='run'),end=' (Source Check)',of=R.length>1?`, report ${R.indexOf(r)+1} of ${R.length}`:'';
  if(!r&&R.some(r=>r.state==='wait'))return;                              // the next report starts at once: not done yet
  document.title=r?(r.todo?`${num(r.done)} of ${num(r.todo)} checked`:'Reading the report')+of+end:now&&R.length>1?`Done: ${R.length} reports`+end:now&&now.state==='done'?'Done: '+plain(told(now)[0])+end:now&&now.state==='fail'?'Not checked'+end:TITLE}
const SLICE=['flag','fix','look','again','found','skip'],track=(n,of)=>`<div class="track" role="progressbar" aria-label="Sources checked" aria-valuemin="0" aria-valuemax="${of}" aria-valuenow="${n}">${SLICE.map(k=>`<i class="${k}" hidden></i>`).join('')}<i class="rest" hidden></i></div>`;
const key=c=>`<ul class="key">${GROUPS.filter(([k])=>k!=='skip'&&c[k]).map(([k,t])=>`<li><button type="button" data-go="${k}"><i class="${k}"></i>${t}<b>${num(c[k])}</b></button></li>`).join('')}</ul>`;
function slices(T,c,rest,was){                                           // was: how wide the slices were in the bar this one replaces
  const put=(e,n)=>{e.hidden=!n;e.style.flexGrow=n},N=[...SLICE.map(k=>c[k]||0),rest];
  [...T.children].forEach((e,i)=>{if(was?.[i]&&N[i]&&!+e.style.flexGrow){put(e,was[i]);e.offsetWidth}put(e,N[i])})}
/** New words in the header, the same buttons: a press on Stop is not lost when the count moves. */
function swap(H,h){
  const t=document.createElement('template');t.innerHTML=h;const a=[...H.children],b=[...t.content.children];
  if(a.length!==b.length||a.some((x,i)=>x.tagName!==b[i].tagName||x.className!==b[i].className)){H.replaceChildren(t.content);return}
  a.forEach((x,i)=>{if(x.className==='track')for(const k of['aria-valuemax','aria-valuenow'])x.setAttribute(k,b[i].getAttribute(k));else if(x.outerHTML!==b[i].outerHTML)x.replaceWith(b[i])})}
function paint(){
  name();const v=now?(now.state==='done'||now.state==='fail'?'done':'run'):'start';body.dataset.view=now?.ask?'ask':v;
  const nav=$('#reports');nav.hidden=now?R.length<2:!R.length;   // on the opening page even one report stays in reach
  if(!nav.hidden){for(const r of R){const c=counts(r),t=r.state==='wait'?'Waiting':r.state==='run'?(r.todo?`${r.done} of ${r.todo}`:'Reading'):r.state==='fail'?'Not read':c.flag?`${c.flag} can’t be found`:c.fix?`${c.fix} ${c.fix===1?'needs':'need'} correcting`:c.look?`${c.look} to check by hand`:c.again?`${c.again} could not be checked`:!r.x.length?'No source list':c.all?'Nothing flagged':'No journal articles';if(!r.tab){r.tab=el(`<button type="button"><b>${esc(r.name)}</b><span></span></button>`);r.tab.onclick=()=>show(r)}const l=$('span',r.tab);r.tab.setAttribute('aria-current',r===now);l.className=c.flag&&r.state==='done'?'flag':'';if(l.textContent!==t)l.textContent=t}
    if(R.length!==nav.children.length||R.some((r,i)=>nav.children[i]!==r.tab))nav.replaceChildren(...R.map(r=>r.tab))}   // the buttons stay the same ones, so a press is never lost
  const can=now?.state==='done'&&now.x.length?'yes':'';if(body.dataset.act!==can){body.dataset.act=can;$('#act').innerHTML=can&&'<button type="button" class="plain" data-do="csv">Spreadsheet</button><button type="button" class="main" data-do="pdf">Save as PDF</button>'}
  if(!now)return;const r=now,H=$('#head');for(const[k]of GROUPS){const g=r.groups[k],n=by(r,k).length;g.hidden=!n;$('em',g).textContent=num(n)}
  let h='';
  if(r.state==='wait')h='<h1>Waiting its turn</h1><p>Reports are checked one at a time.</p>';
  else if(r.state==='run'){const c=counts(r),n=r.todo;h=n===undefined?'<h1>Reading the report</h1>':`<h1>Checking ${s(n,'source')}</h1><p>${r.done>=n?'All looked up. Checking for withdrawn studies.':r.left?`${num(r.done)} done. ${n-r.done===1?'The last one needs':`The last ${num(n-r.done)} need`} a slower, closer look. Keep this page open. It can take several minutes.${innerWidth>900?' The tab’s name shows the progress.':''}`:`${num(r.done)} done.`}${c.flag?` ${num(c.flag)} can’t be found so far.`:''}</p>`;
    h+=`${track(r.done,n||1)}<div class="row"><button type="button" class="plain" data-do="stop">Stop</button></div>`}
  else if(r.state==='fail')h=`<h1>This report wasn’t checked</h1><p>${esc(r.error)}</p><div class="row"><button type="button" class="main" data-do="file">Choose another file</button>${r.ask?'<button type="button" class="plain" data-do="list" disabled>Check pasted list</button>':''}</div>`;
  else{const[a,b,lead,more,gone]=told(r),c=counts(r);
    if(!r.x.length)h=`<h1>${a}</h1><p>${b}</p><div class="row"><button type="button" class="main" data-do="list" disabled>Check pasted list</button><button type="button" class="plain" data-do="file">Choose another file</button></div>`;
    else h=(c.all?`<h1>${a}</h1><p>${lead}</p>${track(c.all,c.all)}${key(c)}`:`<h1>${a}</h1><p>${b}</p>`)+(gone?`<p class="gap">${gone}</p>`:'')+(more?`<p class="more-said">${more}</p>`:'')+(c.again||unsure(r)?'<div class="row"><button type="button" class="plain" data-do="again">Check again</button></div>':'')}
  const was=H.dataset.of===r.name?[...$$('.track i',H)].map(e=>+e.style.flexGrow):null;if(H.dataset.h!==h){swap(H,h);H.dataset.h=h}H.dataset.of=r.name;ready();
  const bar=$('.track',H),c=counts(r),run=r.state==='run';if(bar)slices(bar,run?c:{...c,skip:0},run?(r.todo||1)-r.done:0,was)}
function show(r){
  if(now){now.top={list:$('#scroll').scrollTop,desk:$('#desk').scrollTop}}
  now=r;body.dataset.paste='';scrollTo(0,0);$('#list').replaceChildren(...(r?[r.list]:[]));$('#desk').replaceChildren(...(r?[r.doc]:[]));tab('findings');paint();
  if(r){$('#scroll').scrollTop=r.top.list;$('#desk').scrollTop=r.top.desk;if(r.state==='done'&&r.sel==null&&first(r)&&innerWidth>900)pick(r,first(r).n,true)}}
const tab=t=>{body.dataset.tab=t};
/** From a count in the summary to the sources behind it. */
function jump(g){tab('findings');open(g,true);const wide=innerWidth>900,s=$('#scroll'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth';(wide?s:window).scrollBy({top:g.getBoundingClientRect().top-(wide?s.getBoundingClientRect().top:64)-8,behavior:calm})}

/* ---------- start ---------- */
function start(paste){
  if(now)now.top={list:$('#scroll').scrollTop,desk:$('#desk').scrollTop};now=null;scrollTo(0,0);$('#list').replaceChildren();delete $('#head').dataset.h;paint();
  $('#head').innerHTML=paste?`<h1>Paste A Source List</h1><p>One source per line, the way the report prints them.</p>`
   :`<h1>Check The Sources In A Report</h1><p>Source Check looks up every journal study a report cites and shows you the ones that can’t be found or were printed wrong, with the proof.</p><div class="row"><button type="button" class="main" data-do="file">Choose files</button><button type="button" class="plain" data-do="paste">Paste a source list</button></div><p class="note">PDF or Word, one or several.<span> You can also drop them anywhere on this page.</span><br>Your report stays on this device. Only its source list is looked up, in public library indexes.</p>`;
  // three of these are real papers; the last one's year is printed wrong on purpose (it came out in 1963). Pasted in, all four come back as shown here
  const k=(m,a,b,c)=>`<li class="${m}">${mark(m)}<p>${a}</p><div><b>${b}</b>${c?`<span>${c}</span>`:''}</div></li>`;
  const d=paste?el('<div class="ask"></div>')
   :el(`<div class="show"><h2>Every Source Gets A Mark, Like This</h2><ul>${k('found','Shannon, C. E. (1948). A mathematical theory of communication. <i>Bell System Technical Journal</i>, 27(3), 379.','Found')}${k('flag','Author, A., and Writer, B. (2019). A study nobody can find. <i>Psychological Review</i>, 126(3), 345.','Can’t Be Found As Printed','Page 345 belongs to a different article, and the journal has no record of it.')}${k('found','Turing, A. M. (1950). Computing machinery and intelligence. <i>Mind</i>, 59(236), 433.','Found')}${k('fix','Milgram, S. (1936). Behavioral study of obedience. <i>Journal of Abnormal and Social Psychology</i>, 67(4), 371.','Needs Correcting','The study is real, but the year printed is wrong.')}</ul></div>`);
  if(paste)d.append(paper(),el('<div class="row"><button type="button" class="main" data-do="list" disabled>Check pasted list</button><button type="button" class="plain" data-do="home">Back</button></div>'));
  $('#desk').replaceChildren(d);$('#desk').scrollTop=0;body.dataset.paste=paste?'yes':'';
  if(paste)$('textarea').focus()}

/* ---------- taking the findings away ---------- */
const plain=h=>{const d=document.createElement('div');d.innerHTML=h;return d.textContent};
function save(n,b){const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1e3)}
const base=r=>r.name.replace(/\.[a-z]+$/i,'');
function csv(r){
  const q=v=>{v=String(v??'');if(/^[=+\-@\t]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'},W={...Object.fromEntries(GROUPS),skip:'Not A Journal Article, So Not Checked'};
  const rows=[['Source','Result','Page','As Printed','Proof','Study Found','Link','Likely The Right Source','Link To It','Where The Report Relies On It']];
  for(const x of r.x)rows.push([x.n+1,W[kind(x)],r.pages?x.page:'',x.raw,lines(x).map(([a,b])=>a+(b?': '+plain(b):'')).join('. '),x.hit?.title,x.hit?.link,x.meant?(x.meant.sure?'':'Possible match: ')+x.meant.title:'',x.meant?.link,(x.uses||[]).map(u=>(u.page&&r.pages?`Page ${u.page}: `:'')+u.text).join(' ')]);
  for(const p of r.missed||[])rows.push(['','Could not be read',p,'','Part of the source list on this page could not be read. Check the page by hand.']);
  save(base(r)+' source check.csv',new Blob(['\ufeff'+rows.map(l=>l.map(q).join(',')).join('\r\n')],{type:'text/csv'}))}
function pdf(r){
  const[a,b,lead,more,gone]=told(r),c=counts(r),art=x=>`<article><h3>${esc(printed(x).title)}</h3><div>${esc([printed(x).who,x.page&&r.pages?'printed on page '+x.page:''].filter(Boolean).join(', '))}</div><dl><dt>As Printed</dt><dd>${esc(x.raw)}</dd>${lines(x).map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')}${x.hit&&!twice(x)?`<dt>The Study It Matches</dt><dd>${esc(x.hit.title)}. ${esc(work(x.hit))}. ${esc(x.hit.link)}</dd>`:''}${x.meant?`<dt>${x.meant.sure?'Likely The Right Source':'Possible Match'}</dt><dd>${esc(x.meant.title)}. ${esc(work(x.meant))}. ${esc(x.meant.link)}</dd>`:''}${(x.uses||[]).length?`<dt>Where The Report Relies On It</dt><dd>${x.uses.map(u=>`<p>${u.page&&r.pages?`Page ${u.page}. `:''}${esc(u.text)}</p>`).join('')}</dd>`:''}</dl></article>`;
  const part=(k,t)=>by(r,k).length?`<h2>${t} <em>${num(by(r,k).length)}</em></h2>${by(r,k).map(art).join('')}`:'';
  $('#print').innerHTML=`<h1>${a}</h1><p class="name-of">${esc(r.name)}</p>${c.all?`<p class="top">${lead}</p><div class="track">${SLICE.slice(0,5).map(k=>c[k]?`<i class="${k}" style="flex-grow:${c[k]}"></i>`:'').join('')}</div><p class="counts">${GROUPS.slice(0,5).map(([k,t])=>c[k]?`<span><i class="${k}"></i>${t} <b>${num(c[k])}</b></span>`:'').join('')}</p>`:`<p class="top">${b}</p>`}${c.all&&gone?`<p class="gap">${gone}</p>`:''}<p class="small">${c.all&&more?more+' ':''}Checked on ${new Date().toLocaleDateString('en-CA',{year:'numeric',month:'long',day:'numeric'})} against Crossref, OpenAlex, Europe PMC and DataCite. Confirm a suggested source before using it.</p>${part('flag','Can’t Be Found As Printed')}${part('fix','Needs Correcting')}${part('look','Check By Hand')}<h2>Every Source <em>${num(r.x.length)}</em></h2><table><tbody>${r.x.map(x=>`<tr class="${kind(x)}"><td>${x.n+1}</td><td>${esc(x.raw)}</td><td>${{...Object.fromEntries(GROUPS),skip:'Not Checked'}[kind(x)]}</td></tr>`).join('')}</tbody></table>`;
  const t=document.title;document.title=base(r)+' source check';window.print();document.title=t}

const DO={file:()=>$('#file').click(),paste:()=>start(true),home:()=>start(),csv:()=>csv(now),pdf:()=>pdf(now),
 list:()=>{const v=$('textarea').value.trim();if(v){show(add('Pasted sources',new Blob([v])));next()}},
 stop:()=>{const r=now;r.state='gone';if(r.quit){W?.terminate();W=null;r.quit({told:'Stopped'})}r.urls?.forEach(u=>URL.revokeObjectURL(u));R.splice(R.indexOf(r),1);R.length?show(R[0]):start()},
 again:()=>{const r=now,i=R.indexOf(r),n=add(r.name,r.data);R.pop();R.splice(i,1,n);show(n);next()}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-do]'),g=e.target.closest('[data-go]');if(b)DO[b.dataset.do]();if(g)jump(now.groups[g.dataset.go])});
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
// An old saved page can ask for this file under its old address and get the new one. Then load once more: a reload always brings the new page.
const MARK='10',load=performance.getEntriesByType?.('navigation')[0];
if(import.meta.url.endsWith('?v='+MARK)||!load||load.type==='reload')start();else location.reload();
