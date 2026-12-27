const MARK=new URL(import.meta.url).search,TITLE=document.title,small=()=>innerWidth<=760;
const LATE='The checker could not start. Check your connection and try again. If that does not help, try a newer browser.',HEAVY='This was too much for the browser. Try fewer months at a time.',MOST=25;

function crew(more=''){
  const w=new Worker(new URL('desk.js'+MARK+more,import.meta.url),{type:'module'}),open=new Map();let n=0,go,quiet=0;
  const me={load:0,on:false,over:false,kept:true,told(){},ready:new Promise((y,no)=>go=[y,no]),
    ask:(what,x,move=[])=>new Promise((y,no)=>{if(me.over)return no(Error(LATE));open.set(++n,[y,no]);w.postMessage({n,what,...x},move)}),
    end(e=Error('ended')){if(me.over)return;me.over=true;w.terminate();clearInterval(dog);go[1](e);open.forEach(p=>p[1](e));open.clear()}};
  const dog=setInterval(()=>{if(me.on)clearInterval(dog);else if(++quiet>8)me.end(Error(LATE))},5000);  me.ready.catch(()=>{});w.onerror=e=>{e.preventDefault();me.end(Error(me.on?HEAVY:LATE))};
  w.onmessage=({data:d})=>{
    quiet=0;if(d.load!==undefined)me.load=d.load;else if(d.ready){me.on=true;me.load=1;me.kept=d.kept;go[0]()}else if(d.broken)me.end(Error(LATE));else if(d.told)me.told(d.told);
    else{const p=open.get(d.n);open.delete(d.n);if(p)d.error===undefined?p[0](d.v):p[1](Error(d.error))}};
  return me;
}

let A=null,stays=true;
const up=()=>{if(!A||A.over){const a=A=crew();a.told=far;a.ready=a.ready.then(()=>{stays=a.kept;if(stays)setTimeout(hold,1500);for(const i of marked())a.ask('call',{m:'POST',p:'/api/remove/'+i,b:'{}'}).then(()=>{mark(i,false);renote(0)},()=>{})});a.ready.catch(()=>{})}return A.ready},warm=()=>{up().catch(()=>{})};
async function hold(){  try{
    if(!navigator.serviceWorker)return;const name='money-investigator-'+MARK.slice(3),c=await caches.open(name);
    if(!await c.match('./')){const r=await fetch('./',{cache:'no-cache'});if(!r.ok||!(await r.clone().text()).includes('app.js'+MARK))return;await Promise.all(['app.js?','desk.js?','desk.js?&long','shared.css?','home.css?','results.css?','inter.woff','example.json?','example.csv?','rules.zip?','engine-314.0.8/pyodide.mjs','engine-314.0.8/pyodide.asm.mjs','engine-314.0.8/pyodide.asm.wasm','engine-314.0.8/python_stdlib.zip','engine-314.0.8/pyodide-lock.json'].map(async f=>{f=f.replace('?',MARK);if(!await c.match(f))await c.add(f)}));await c.put('./',r)}
    for(const k of await caches.keys())if(k.startsWith('money-investigator-')&&k!==name)await caches.delete(k);await navigator.serviceWorker.register('offline.js');
  }catch{}
}
async function ask(what,x,move){
  await up();
  try{return await A.ask(what,x,move)}
  catch(e){if(e.message===HALT)throw e;const dead=A.over||/fatal|memory|abort|unreachable|bounds|allocation|call stack|invalid array/i.test(e.message);if(dead&&!A.over)A.end();throw Error(e.message===LATE?LATE:dead?HEAVY:'Something went wrong with that. Try it again.')}
}
async function api(p,b){  const [what,id]=p.split('?')[0].split('/');if(what==='remove')return drop(id,b.from);if(gone.has(id))throw Error(GONE);if(b!==undefined&&what!=='ask')renote();if(what==='job'&&RUN.has(id))return RUN.get(id).job;if(what==='stop')return halt(id);
  const v=await call(p,b);return what==='files'?v.filter(f=>!gone.has(f.id)):v;
}
async function call(p,b){
  if(b instanceof Blob){if(b.size>MOST*1e6)throw Error('That file is over '+MOST+' MB. Try fewer months at a time.');try{b=new Uint8Array(await b.arrayBuffer())}catch{throw Error('That file could not be opened.')}}
  const raw=b instanceof Uint8Array,v=await ask('call',{m:b===undefined?'GET':'POST',p:'/api/'+p,b:raw||b===undefined?b:JSON.stringify(b)},raw?[b.buffer]:[]);
  stays=v.kept;if(v.wait)await enlist(v.wait);const j=JSON.parse(v.text);if(v.code!==200)throw Error(j.error==='Not found'?GONE:j.error||'That did not work.');return j;
}
const GONE='That file is not in this browser any more. Open it again.';

const MARKED='money-investigator-deleted',marked=()=>{try{return(JSON.parse(localStorage.getItem(MARKED))||[]).filter(i=>/^[0-9a-f]{12}$/.test(i))}catch{return[]}},gone=new Set(marked());
const mark=(id,on)=>{try{const v=marked().filter(i=>i!==id);if(on)v.push(id);v.length?localStorage.setItem(MARKED,JSON.stringify(v)):localStorage.removeItem(MARKED)}catch{}};
const erase=ids=>new Promise((y,no)=>{  const some=[];let r,none=false;try{r=indexedDB.open('money-investigator')}catch(e){return no(e)}r.onupgradeneeded=()=>{none=true;r.transaction.abort()};r.onerror=e=>{e.preventDefault();none?y(some):no(r.error)};
  r.onsuccess=()=>{const d=r.result;let t;try{t=d.transaction('files','readwrite')}catch(e){d.close();return no(e)}const left=e=>{if(e.persisted)try{t.abort()}catch{}},end=()=>{removeEventListener('pagehide',left);d.close()};addEventListener('pagehide',left);t.oncomplete=()=>{end();y(some)};t.onabort=()=>{end();no(t.error)};    const s=t.objectStore('files');for(const i of ids){const q=s.get(i+'/file.json');q.onsuccess=()=>{let f={};try{f=JSON.parse(new TextDecoder().decode(q.result))}catch{}if(f.in)some.push(i);else for(const k of [i,...f.parts||[]])s.delete(IDBKeyRange.bound(k+'/',k+'0'))}}
    const n=s.get('#');n.onsuccess=()=>{s.put((n.result||0)+1,'#');t.commit?.()}}});
const breath=()=>new Promise(r=>setTimeout(r,250)),wipe=async ids=>{for(let n=1;;n++)try{return await erase(ids)}catch{if(n>3)throw Error('That file could not be deleted. Try it again.');await breath()}};async function drop(id,from){
  const was=noted();mark(id,true);if(RUN.has(id))halt(id).catch(()=>{});const tell=()=>call('remove/'+id,{}).catch(e=>{if(e.message!==GONE)throw e});
  try{
    if(from){const [first,...more]=(look&&look.files||[]).filter(f=>!marked().includes(f.id));note(noted().map(f=>f.id===from?{...f,rows:null,state:'check',old:false,name:first?first.name+(more.length?` and ${more.length} more`:''):f.name}:f));await tell();await api('files').then(note,()=>{})}
    else{gone.add(id);note(noted());const some=stays||await shelf()?await wipe([id]):[];if(some.length||!stays)await tell()}    mark(id,false);
  }catch(e){await breath();mark(id,false);gone.delete(id);note(was);renote(0);throw e}
}
const swept=gone.size?wipe([...gone]).then(v=>{gone.forEach(i=>v.includes(i)||mark(i,false));if(v.length)warm()},()=>{}):null;const HALT='halt';
function far({page,of}){
  const d=$('far');if(!d)return;const now=performance.now();if(!d.from){d.from=now;const every=setInterval(()=>$('far')===d?move(d):clearInterval(every),150)}
  Object.assign(d,{page,of,at:now});move(d);
}
function move(d){
  const now=performance.now(),took=d.at-d.from,last=d.page>=d.of;
  if(!d.firstChild){if(now-d.from<700)return;d.innerHTML=`<div class="going"><b class="pct" id="pct" aria-hidden="true"></b><div class="track" role="progressbar" aria-labelledby="now" aria-valuemin="0" aria-valuemax="100" id="track"><i id="fill"></i></div><p><b id="now"></b></p></div>${stays&&!RUN.size?'<div class="run"><button class="btn big" id="stop">Stop</button></div>':''}`;if($('stop'))$('stop').onclick=()=>A.end(Error(HALT))}
  const at=Math.round(last?32+64*(now-d.at)/(now-d.at+3*Math.max(took,300)):d.page/d.of*32);$('pct').textContent=at+'%';$('fill').style.width=at+'%';$('track').setAttribute('aria-valuenow',at);$('now').textContent=last?'Putting The Payments In Order':'Reading Page '+num(d.page)+' Of '+num(d.of);
}
async function loaded(){  if(A&&A.on)return;const wait=up();let every;const late=setTimeout(()=>{
    put('<h1>Getting The Checker Ready</h1><p class="lead">It runs inside this page, so it has to load first.</p><div class="going"><b class="pct" id="pct" aria-hidden="true"></b><div class="track" role="progressbar" aria-labelledby="now" aria-valuemin="0" aria-valuemax="100" id="track"><i id="fill"></i></div><p><b id="now">Loading</b></p></div>');
    const show=()=>{if(!$('fill'))return;const n=Math.round(A.load*100);$('fill').style.width=n+'%';$('pct').textContent=n+'%';$('now').textContent=n<100?'Loading':'Starting';$('track').setAttribute('aria-valuenow',n)};show();every=setInterval(show,150)},300);
  try{await wait}finally{clearTimeout(late);clearInterval(every)}
}

const RUN=new Map();let spare=null,queue=Promise.resolve(),awake=null;
const ahead=()=>{if(!spare&&!RUN.size){const w=spare=crew('&long');w.ready.catch(()=>{if(spare===w)spare=null})}},rest=()=>{if(spare){spare.end();spare=null}},stay=e=>e.preventDefault();
function guard(){  RUN.size?addEventListener('beforeunload',stay):removeEventListener('beforeunload',stay);
  if(RUN.size&&!document.hidden)awake=awake||(navigator.wakeLock?navigator.wakeLock.request('screen').catch(()=>null):null);else if(awake){awake.then(l=>l&&l.release()).catch(()=>{});awake=null}
}
document.addEventListener('visibilitychange',guard);
async function enlist(id){const step=RUN.size?'wait':'load',r={id,off:false,top:0,job:{step}};RUN.set(id,r);guard();r.job={step,name:await ask('call',{m:'GET',p:'/api/job/'+id}).then(v=>JSON.parse(v.text).name,()=>'')};queue=queue.then(()=>long(r))}
async function long(r){
  if(r.off)return;const {id}=r;r.job={...r.job,step:'load'};
  try{
    const files=await ask('take',{id});if(r.off)return;
    const w=r.w=spare&&!spare.over?spare:crew('&long');spare=null;w.told=j=>{r.job={...j,step:/^(done|failed|stopped)$/.test(j.step)?'build':j.step,run:r,since:r.since=r.since||performance.now(),at:performance.now()}};
    await w.ready;const v=await w.ask('check',{id,files},files.map(f=>f[1].buffer));if(!r.off)stays=await ask('give',{id,files:v.files,gone:v.gone,job:v.job},v.files.map(f=>f[1].buffer));
  }catch(e){if(!r.off)await ask('stop',{id,job:JSON.stringify({step:'failed',why:e.message===LATE?LATE:HEAVY})}).catch(()=>{})}
  if(r.w)r.w.end();if(RUN.get(id)===r)RUN.delete(id);guard();renote(0);if($('mine'))start();
}
async function halt(id){const r=RUN.get(id);if(r){r.off=true;RUN.delete(id);if(r.w)r.w.end()}guard();await ask('stop',{id});return {}}
function stage(j){  if(j.step==='wait')return [1,'Waiting For The Other Check To Finish',''];
  const p=j.part||0,here=j.here||0,now=performance.now(),gone=j.since?j.at-j.since:0,p2=Math.max(j.run?j.run.top:0,gone>0?Math.min(p+Math.min((now-j.at)*p/gone,.04),.985):p),s=gone>4000&&p>.06?(now-j.since)/1000*(1-p2)/p2:0;
  if(j.run)j.run.top=p2;const what=j.step==='build'||here>=.97?'Almost Done':here<.02?'Opening The File':here<.27?'Looking For Strange Patterns':here<.4?'Reading Every Payment And Its Note':here<.82?'Comparing Each Payment With The Rest':'Deciding What Is Worth A Question';
  return [Math.max(2,p2*100),what,!s||j.step==='build'?'':s<10?'A few seconds left':s<55?'About '+Math.ceil(s/10)*10+' seconds left':s<90?'About a minute left':'About '+Math.round(s/60)+' minutes left'];
}

const $=i=>document.getElementById(i),M='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '),num=n=>n.toLocaleString('en-CA'),usd=c=>(look&&look.sign||'$')+(c/100).toLocaleString('en-CA',{minimumFractionDigits:2,maximumFractionDigits:2}),day=d=>M[+d.slice(5,7)-1]+' '+ +d.slice(8)+', '+d.slice(0,4),mon=d=>M[+d.slice(5,7)-1]+' '+d.slice(0,4),esc=t=>String(t??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),many=(n,w)=>num(n)+' '+w+(n===1?'':'s');
let busy=false,timer,to='';
const put=h=>{$('in').innerHTML=h;scrollTo(0,0);const t=$('in').querySelector('h1');t.tabIndex=-1;t.focus({preventScroll:true})},fail=e=>{let n=$('err');if(!n){const at=document.querySelector('.run');(at||$('in')).insertAdjacentHTML(at?'beforebegin':'beforeend','<p class="err" id="err" role="alert"></p>');n=$('err')}n.hidden=false;n.textContent=e.message;n.scrollIntoView({block:'nearest'})};

const caps=t=>t.replace(/(^|[\s(“])(\p{Ll})/gu,(m,a,b)=>a+b.toUpperCase()),facts=v=>`<dl class="say">${v.map(([n,w])=>`<div><dt>${w}</dt><dd>${n}</dd></div>`).join('')}</dl>`,went=f=>[[usd(f.out),'Went Out'],...(f.back?[[usd(f.back),f.back>.2*f.out?'Came In':'Came Back']]:[])];

function yours(v){
  const mine=v.filter(f=>!f.example),n=f=>f.questions-f.decided;
  return `${mine.length?`<section class="files"><h2>Your Files</h2><div class="box">${mine.map(f=>`<div class="file"><button data-go="${f.id}" data-state="${f.state}"><strong>${esc(f.name)}</strong></button><span>${f.rows?many(f.rows,'Payment'):''}</span>${f.old?`<button class="redo" data-redo="${f.id}" aria-label="Check ${esc(f.name)} again">Check Again</button>`:`<span class="tag${f.state==='done'&&n(f)>0?' todo':''}">${f.state==='working'?'Reading Now':f.state==='check'?'Not Started':n(f)>0?'<b>'+num(n(f))+'</b> To Ask About':f.unread?'Not Finished':f.questions?'All Answered':'Nothing To Ask About'}</span>`}<button class="rm" data-rm="${f.id}" data-name="${esc(f.name)}">Remove</button></div>`).join('')}</div>${mine.some(f=>f.old)?'<p class="why">The checks got better since. Checking again keeps your answers.</p>':''}<p class="why">${stays?'Kept in this browser, on this device only.'+(/^Apple/.test(navigator.vendor)?' It may clear them after a week without a visit.':''):'They stay here until you close this page.'}</p></section>`:''}`;
}
let line=[];async function send(files,to){
  files=[...files||[]].filter(f=>f.name[0]!=='.');if(busy){line.push(...files);return}if(!files.length)return;line=files;let seen=0;busy=true;const ids=[],bad=[],why=()=>bad.map(([n,m])=>files.length>1?n+': '+m:m).join('\n');
  try{
    trip++;clearTimeout(timer);home();await loaded();
    for(const [i,f] of files.entries()){seen++;put(`<h1>Reading ${files.length>1?'File '+(i+1)+' Of '+files.length:esc(caps(f.name))}</h1><p class="lead">${files.length>1?esc(f.name):/\.pdf$/i.test(f.name)?'Finding the payments on each page.':'Working out what each column is.'}</p><div id="far"></div>`);try{const r=await api('open?name='+encodeURIComponent(f.name),f);ids.push(...r.ids||[r.id])}catch(e){if(e.message===HALT)throw e;bad.push([f.name,e.message])}}
    if(!ids.length&&!to)return await start(why());
    let id=to||ids[0];if(ids.length+(to?1:0)>1){put('<h1>Putting Your Files Together</h1><p class="lead">Payments that are in two of them are counted once.</p>');id=(await api('join',{ids:to?[to,...ids]:ids})).id}
    history.pushState(null,'','#check/'+id);await check(id);if(bad.length){const n=$('note'),t='Not added. '+why();if(n){n.hidden=false;n.textContent=t;n.scrollIntoView({block:'nearest'})}else fail(Error(t))}
  }catch(e){await start(e.message===HALT?'':e.message);seen=files.length}finally{busy=false;const late=files.slice(seen),[a,i]=location.hash.slice(1).split('/');if(late.length)send(late,a==='check'&&i?(look&&look.in)||i:'')}
}

const limitBox=f=>`<label class="h" for="limit">Do Purchases Over A Certain Amount Need Approval?</label><input type="text" id="limit" inputmode="decimal" placeholder="Type The Amount, Like 3,000" value="${f.limit?num(f.limit/100):f.over?num(f.over):''}"><p class="small">${f.over&&(!f.limit||f.limit===Math.round(f.over*100))?'This is what your file says.':'Leave it empty if not.'}</p>`,
  runBox=(f,add)=>`<div class="run"><button class="btn go big" id="rules">Check My Payments</button>${add?'<button class="btn low big" id="add">Add More Files</button>':''}</div>
  <p class="small">Everything is checked inside this page, and nothing leaves it.${f.n>10000?' A list this long can take a few minutes.':''}</p>`,
  limit=f=>{if(!$('limit'))return f.limit||null;const v=$('limit').value.replace(/[$,\s]/g,'');return v&&+v>0?Math.round(+v*100):null};
function run(id,f){
  const go=async()=>{try{const v=$('limit').value.trim();if(v&&!limit(f))throw Error('Type the limit as a number, like 3,000, or leave it empty.');await api('look/'+id,{limit:limit(f)});await api('start/'+id,{});history.pushState(null,'','#work/'+id);watch(id)}catch(e){fail(e)}};
  if($('rules'))$('rules').onclick=go;
}
function group(id,f){
  const v=f.files,stuck=v.filter(x=>!x.n).length,off=v.filter(x=>x.paper==='Does Not Add Up'),tag=x=>!x.n?['Needs A Fix',1]:!x.sure?['Check The Dates',1]:x.sales?['Looks Like Sales',1]:x.paper?[x.paper,1]:x.twice===x.n?['Already In Another File']:x.twice?[many(x.twice,'Repeat')+' Counted Once']:['Ready'];
  put(`<h1>Is This Right?</h1>${f.n?`<p class="lead">${day(f.start)} To ${day(f.end)}</p>${facts([[num(f.n),'Payments'+(f.more?' So Far':'')],[num(v.length),v.length===1?'File':'Files'],...went(f)])}`:''}
  ${stuck?`<p class="err" role="alert">${stuck===1?'One file':num(stuck)+' files'} could not be read yet. Open ${stuck===1?'it':'them'} to fix ${stuck===1?'it':'them'}, or remove ${stuck===1?'it':'them'}.</p>`:''}
  ${off.length?`<p class="err" role="alert">The payments in ${off.length===1?esc(off[0].name):off.length+' of the PDFs'} do not add up to the balances printed there, so some may be missing or read wrong. Open ${off.length===1?'it':'them'} to see what to do.</p>`:''}
  ${f.same.map(([a,b])=>`<p class="err" role="alert">${esc(a)} and ${esc(b)} seem to list the same spending, like your books and your bank. Every payment would look paid twice. Remove one of them.</p>`).join('')}
  ${(f.tells||[]).length?`<p class="err heed">${f.tells.map(t=>esc(t[1])).join('\n')}</p>`:''}
  <section class="files mine"><div class="box">${v.map(x=>`<div class="file"><button data-part="${x.id}" aria-label="See how ${esc(x.name)} was read"><strong>${esc(x.name)}</strong></button><span>${x.n?`${many(x.n,'Payment')}, ${mon(x.start)===mon(x.end)?mon(x.end):(x.start.slice(0,4)===x.end.slice(0,4)?mon(x.start).slice(0,3):mon(x.start))+' To '+mon(x.end)}`:'Not Read Yet'}</span><span class="tag${tag(x)[1]?' look':''}">${tag(x)[0]}</span>${v.length>1?`<button class="rm" data-rm="${x.id}" data-in="${id}" data-name="${esc(x.name)}">Remove</button>`:''}</div>`).join('')}<p><button class="link" id="add">Add More Files</button></p></div></section><p class="err" id="note" role="alert" hidden></p>
  ${f.n&&!stuck?f.more?`<p class="err" role="alert">This page checks up to 30,000 payments at a time, and there are more in here. Try fewer months.</p>`:`<div class="asks"><div>${limitBox(f)}</div></div>${runBox(f)}`:''}`);
  $('add').onclick=()=>{to=id;$('pick').click()};run(id,f);
}

const F=[['','Not Used'],['date','Date'],['who','Paid To'],['amount','Amount'],['out','Money Out'],['in','Money In'],['note','What It Was For'],['bill','Bill Number'],['card','Card Or Desk'],['dept','Department'],['kind','Kind Of Shop'],['day2','A Second Date'],['ok','Approved By'],['po','Order Or Claim Number']];
let look,fix='';
async function check(id,s){
  $('all').hidden=false;look=s||await api('look/'+id);if(location.hash!=='#check/'+id)return;document.title=TITLE;ahead();if(look.files)return group(id,look);const f=look,has=v=>Object.values(f.map).includes(v),one=Object.values(f.map).filter(v=>v==='amount').length,row=f.side&&!f.side_off,ok=has('date')&&(has('amount')||has('out')||has('in'))&&f.n>0,amb=f.amb;
  const swap=v=>{const m=v.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/),y=m[3].length<3?'20'+m[3]:m[3],a=+m[1],b=+m[2];return {mdy:a<=12?M[a-1]+' '+b+', '+y:'',dmy:b<=12?M[b-1]+' '+a+', '+y:''}},sw=amb&&swap(amb),two=has('date')&&sw&&sw.mdy&&sw.dmy;
  const which=two?`<div role="radiogroup" aria-labelledby="dq"><b class="h" id="dq">Which Day Is ${esc(amb)}?</b>${['mdy','dmy'].map(o=>`<label class="pick"><input type="radio" name="order" value="${o}"${f.order===o?' checked':''}><span>${sw[o]}</span></label>`).join('')}</div>`:'';
  put(`<h1>Is This Right?</h1>${f.in||ok?`<p class="lead">${f.in?esc(f.name)+(ok?', ':''):''}${ok?day(f.start)+' To '+day(f.end):''}</p>`:''}${ok?`${facts([[num(f.n),(f.n===1?'Payment':'Payments')+(f.more?' So Far':'')],[num(f.who),f.who===1?'Supplier':'Suppliers'],...went(f)])}
  <div class="grid few"><table><thead><tr><th>Date</th><th>Paid To</th><th>Amount</th></tr></thead><tbody>${f.sample.slice(0,4).map(x=>`<tr><td>${day(x.day)}</td><td><span>${esc(x.who||'No Name')}</span></td><td>${usd(Math.abs(x.cents))}${x.cents<0?(f.back>.2*f.out?' In':' Back'):''}</td></tr>`).join('')}</tbody></table></div>`:`<p class="err" role="alert">${has('date')?(has('amount')||has('out')||has('in')?'No row has both a date and an amount with these columns.':'Choose the column with the amount.'):'Choose the column with the date.'}</p>`}
  ${ok&&f.sales?'<p class="err" role="alert">This looks like a list of sales. Only money that was paid out can be checked, so open a list of what was paid, like a bank or card file.</p>':''}
  ${ok?['bad','look','note','good'].map(k=>(v=>v.length?`<p class="${{bad:'err',look:'err heed'}[k]||'small under'}"${k==='bad'?' role="alert"':''}>${v.map(esc).join('\n')}</p>`:'')((f.tells||[]).filter(t=>t[0]===k).map(t=>t[1]))).join(''):''}
  ${ok&&f.never?`<p class="small under">${/^[A-Z]{3}(, [A-Z]{3})*$/.test(f.said)?`${many(f.never,'row')} in ${esc(f.said.replace(/, ([A-Z]{3})$/,' and $1'))} not counted, because the rest of the file is in another currency.`:`${many(f.never,'payment')} not counted, because the file says “${esc(f.said)}”.`}</p>`:''}
  ${ok&&f.bad?`<p class="small under">${many(f.bad,'row')} left out, with no date or no amount. ${f.left[0]?'The first is row '+num(f.left[0][0])+': '+esc(f.left[0][1])+'.':''}</p>`:''}
  <details class="fix" id="fix"${!ok||fix===id?' open':''}><summary>Not Right? Fix It Here</summary>
  ${(f.sure&&which)||one||f.tabs.length>1?`<div class="asks">${f.sure?which:''}
  ${one?`<div role="radiogroup" aria-labelledby="mq"><b class="h" id="mq">Money Going Out Is Written As</b><label class="pick"><input type="radio" name="flip" value=""${f.flip||row?'':' checked'}><span>A Plain Amount, Like 25.00</span></label><label class="pick"><input type="radio" name="flip" value="1"${f.flip&&!row?' checked':''}><span>A Minus Amount, Like -25.00</span></label>${f.side?`<label class="pick"><input type="radio" name="flip" value="row"${row?' checked':''}><span>${'col' in f.side?'A Plain Amount, And The '+esc(caps(f.names[f.side.col]||'next'))+' Column Says Out Or In':'A Plain Amount, And The Balance Goes Down'}</span></label>`:''}</div>`:''}
  <div role="radiogroup" aria-labelledby="sq"><b class="h" id="sq">The Money Is In</b>${[['$','Dollars'],['£','Pounds'],['€','Euros']].map(([c,t])=>`<label class="pick"><input type="radio" name="sign" value="${c}"${(f.sign||'$')===c?' checked':''}><span>${t}, ${c}</span></label>`).join('')}</div>
  ${f.tabs.length>1?`<div><label class="h" for="sheet">Sheet</label><select id="sheet">${f.tabs.map(t=>`<option${t===f.sheet?' selected':''}>${esc(t)}</option>`).join('')}</select></div>`:''}</div>`:''}
  <div class="grid all" tabindex="0" aria-label="The first payments in the file"><table><thead><tr>${Array.from({length:f.wide},(_,i)=>`<th class="${f.map[i]?'':'off'}"><em>${esc(f.names[i]||'Column '+(i+1))}</em><select data-col="${i}" aria-label="What is ${esc(f.names[i]||'column '+(i+1))}?">${F.map(([v,t])=>`<option value="${v}"${(f.map[i]||'')===v?' selected':''}>${t}</option>`).join('')}</select></th>`).join('')}</tr></thead><tbody>${f.raw.slice(0,8).map(r=>`<tr>${Array.from({length:f.wide},(_,i)=>`<td class="${f.map[i]?'':'off'}">${esc(r[i]||'')}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>
  ${ok?f.more&&!f.in?`<p class="err" role="alert">This page checks up to 30,000 payments at a time, and there are more in here. Try fewer months.</p>`:`<div class="asks">${f.sure?'':which}${f.in?'':`<div>${limitBox(f)}</div>`}</div>${f.in?'':runBox(f,true)}`:''}
  ${f.in?`<div class="run"><button class="btn go big" id="back">${ok?'Yes, This Is Right':'Back To Your Files'}</button></div>`:''}`);
  $('fix').ontoggle=()=>{fix=$('fix').open?id:''};
  if($('back'))$('back').onclick=async()=>{try{if(ok&&!f.sure)await api('look/'+id,{order:f.order});history.pushState(null,'','#check/'+f.in);await check(f.in)}catch(e){fail(e)}};if($('add'))$('add').onclick=()=>{to=id;$('pick').click()};
  const ask=async b=>{const y=scrollY,x=document.querySelector('.grid.all').scrollLeft,a=document.activeElement,k=a&&(a.id||a.dataset.col);try{const s=await api('look/'+id,{limit:limit(f),...b});await check(id,s);scrollTo(0,y);document.querySelector('.grid.all').scrollLeft=x;const n=k&&(document.querySelector(`[data-col="${k}"]`)||$(k));n&&n.focus({preventScroll:true})}catch(e){fail(e)}};
  document.querySelectorAll('[data-col]').forEach(s=>s.onchange=()=>{const m={...f.map},v=s.value;if(v&&v!=='who'&&v!=='note')for(const k in m)if(m[k]===v)delete m[k];if(v==='amount')for(const k in m)if(m[k]==='out'||m[k]==='in')delete m[k];if(v==='out'||v==='in')for(const k in m)if(m[k]==='amount')delete m[k];v?m[s.dataset.col]=v:delete m[s.dataset.col];ask({map:m})});
  document.querySelectorAll('[name=order]').forEach(r=>r.onchange=()=>ask({order:r.value}));document.querySelectorAll('[name=sign]').forEach(r=>r.onchange=()=>ask({sign:r.value}));document.querySelectorAll('[name=flip]').forEach(r=>r.onchange=()=>ask({flip:r.value==='row'?'row':!!r.value}));
  if($('sheet'))$('sheet').onchange=async()=>{const t=$('sheet').value;try{await check(id,await api('look/'+id,{sheet:t,limit:limit(f)}))}catch(e){$('sheet').value=f.sheet;fail(Error(e.message.startsWith('No payments')?'There are no payments on the sheet '+t+'.':e.message))}};
  run(id,f);
}

async function watch(id){
  $('all').hidden=false;clearTimeout(timer);let j;try{j=await api('job/'+id)}catch(e){return fail(e)}
  if(location.hash!=='#work/'+id)return;
  if(j.step==='done'){history.replaceState(null,'','#file/'+id);return route()}
  if(j.step==='none'||j.step==='stopped'){history.replaceState(null,'','#check/'+id);return check(id)}
  if(j.step==='failed'){history.replaceState(null,'','#check/'+id);await check(id);return fail(Error(j.why))}
  const [at,now,side]=stage(j);document.title=Math.round(at)+'% Checked, Money Investigator';
  if(!$('stop'))put(`<h1>Checking ${esc(caps(j.name||'The File'))}</h1><p class="lead">It works inside this page, so keep the page open until it is done.</p><div class="going"><b class="pct" id="pct" aria-hidden="true"></b><div class="track" role="progressbar" aria-labelledby="now" aria-valuemin="0" aria-valuemax="100" id="track"><i id="fill"></i></div><p><b id="now" role="status"></b><span id="side"></span></p></div><div class="run"><button class="btn big" id="stop">Stop</button></div>`);
  if($('now').textContent!==now)$('now').textContent=now;$('side').textContent=side;$('pct').textContent=Math.round(at)+'%';$('fill').style.width=at+'%';$('track').setAttribute('aria-valuenow',Math.round(at));
  $('stop').onclick=async()=>{$('stop').disabled=true;$('stop').textContent='Stopping';await api('stop/'+id,{})};
  timer=setTimeout(()=>watch(id),500);
}

$('pick').onchange=()=>{const v=[...$('pick').files],t=to;to='';$('pick').value='';send(v,t)};
$('in').onclick=async e=>{
  const t=e.target.closest('button');if(!t)return;if(t.id==='choose'){to='';return $('pick').click()}if(t.dataset.part){history.pushState(null,'','#check/'+t.dataset.part);return check(t.dataset.part)}
  if(t.dataset.go){const s=t.dataset.state;return visit((s==='done'?'#file/':s==='working'?'#work/':'#check/')+t.dataset.go)}
  if(t.dataset.redo){try{await api('start/'+t.dataset.redo,{});history.pushState(null,'','#work/'+t.dataset.redo);watch(t.dataset.redo)}catch(e){fail(e)}}
  if(t.dataset.rm){const from=t.dataset.in,calm=()=>{if(t.isConnected){delete t.dataset.sure;t.disabled=false;t.textContent='Remove';t.removeAttribute('aria-label')}};
    if(t.dataset.sure){clearTimeout(t.calm);t.disabled=true;t.textContent=from?'Removing':'Deleting';t.setAttribute('aria-label',t.textContent+' '+t.dataset.name);try{await api('remove/'+t.dataset.rm,{from});from?await check(from):await start()}catch(e){calm();fail(e)}}
    else{t.dataset.sure=1;t.textContent=from?'Remove?':'Delete?';t.setAttribute('aria-label','Delete '+t.dataset.name+' and its answers from this browser');t.calm=setTimeout(calm,4000)}}
};
let deep=0;const some=e=>[...e.dataTransfer&&e.dataTransfer.types||[]].includes('Files');addEventListener('dragenter',e=>{if(!some(e))return;e.preventDefault();warm();deep++;document.body.classList.add('over')});addEventListener('dragleave',()=>{if(--deep<=0){deep=0;document.body.classList.remove('over')}});addEventListener('dragover',e=>{if(some(e))e.preventDefault()});
addEventListener('drop',e=>{if(!some(e))return;e.preventDefault();deep=0;document.body.classList.remove('over');const plain=[...e.dataTransfer.files],it=[...e.dataTransfer.items].map(x=>x.webkitGetAsEntry&&x.webkitGetAsEntry()).filter(Boolean),[a,i]=location.hash.slice(1).split('/');
  const walk=async x=>x.isFile?[await new Promise((y,n)=>x.file(y,n))]:(await new Promise((y,n)=>{const r=x.createReader(),v=[],go=()=>r.readEntries(b=>b.length?(v.push(...b),go()):y(v),n);go()}).then(v=>Promise.all(v.map(walk)))).flat();
  const at=a==='check'&&i?(look&&look.in)||i:'';Promise.all(it.map(walk)).then(v=>send(v.length?v.flat():plain,at)).catch(()=>start('Those files could not be opened. Try Choose Files.'))});

const OPENING=$('in').innerHTML,NOTE='money-investigator-files',real=v=>v.map(f=>RUN.has(f.id)?{...f,state:'working'}:f.state==='working'?{...f,state:f.questions?'done':'check'}:f),noted=()=>{try{return real(JSON.parse(localStorage.getItem(NOTE))||[]).filter(f=>!gone.has(f.id))}catch{return[]}},note=v=>{try{v.length&&stays?localStorage.setItem(NOTE,JSON.stringify(v)):localStorage.removeItem(NOTE)}catch{}};
let later;const renote=(wait=300)=>{clearTimeout(later);later=setTimeout(()=>api('files').then(v=>marked().some(i=>!gone.has(i))||note(v),()=>{}),wait)};const shelf=()=>new Promise(y=>{try{const r=indexedDB.open('money-investigator');r.onupgradeneeded=()=>r.transaction.abort();r.onerror=e=>{e.preventDefault();y(false)};r.onsuccess=()=>{const d=r.result;try{const t=d.transaction('files'),c=t.objectStore('files').count();t.commit?.();c.onsuccess=()=>{d.close();y(c.result>1)};c.onerror=()=>{d.close();y(false)}}catch{d.close();y(false)}}}catch{y(false)}});
async function start(err){
  home();rest();$('all').hidden=true;document.title=TITLE;if(!$('mine'))put(OPENING);$('err').hidden=!err;$('err').textContent=err||'';if(err)$('err').scrollIntoView({block:'nearest'});
  const was=noted();$('mine').innerHTML=yours(was);if(!was.length&&!(A&&A.on)&&(await swept,!await shelf()))return;
  try{const v=await api('files');note(v);if($('mine')&&JSON.stringify(v)!==JSON.stringify(was))$('mine').innerHTML=yours(v)}catch(e){if($('mine')&&!err)fail(e)}
}

let EX=null;
const get=n=>fetch(new URL(n+MARK,import.meta.url)).then(r=>{if(!r.ok)throw 0;return r}).catch(()=>{throw Error('The example could not be loaded. Check your connection and try again.')});
async function example(){if(!EX){const v=await get('example.json').then(r=>r.json());EX={...v,id:'example',done:{},asks:[],decide:async()=>{},answer:async q=>{await up();const a=A;if(!a.fed)a.fed=get('example.csv').then(r=>r.arrayBuffer()).then(b=>ask('example',{files:[['source.csv',new Uint8Array(b)],['result.json',new TextEncoder().encode(JSON.stringify(v.data))]]})).catch(e=>{a.fed=null;throw e});await a.fed;return api('ask/example',{q})}}}return EX}
const file=async id=>({...await api('result/'+id),id,decide:v=>api('decide/'+id,v),answer:q=>api('ask/'+id,{q})});

const HOME=[...document.body.childNodes],styled=new Promise(r=>{const l=$('look2');l.sheet?r():l.onload=l.onerror=r});let V=null,trip=0,home_y=0;
const dress=(a,b)=>{$('look1').media=a?'all':'not all';$('look2').media=b?'all':'not all'};
function home(){if(!V)return;V.end();V=null;dress(true,false);document.body.className='';document.body.replaceChildren(...HOME)}
async function open(id,q,what,me){
  if(V&&V.id===id)return V.at(q);const v=await what();await styled;if(me!==trip)return;
  if(V)V.end();else home_y=scrollY;rest();dress(false,true);document.body.className='';document.body.replaceChildren($('results').content.cloneNode(true));V=results(v.data,v,q);document.title=(id==='example'?'Example':v.data.name)+', Money Investigator';scrollTo(0,0);
}
async function route(e){
  const me=++trip,back=e&&V;clearTimeout(timer);const [a,i,q]=location.hash.slice(1).split('/');
  try{
    if(a==='example')return await open('example',i,example,me);
    if(i&&['file','check','work'].includes(a)){
      if(!(A&&A.on)){home();await loaded();if(me!==trip)return}
      if(a==='file')return await open(i,q,()=>file(i),me);home();return await(a==='check'?check(i):watch(i))}
    await start();if(back)scrollTo(0,home_y);
  }catch(x){if(me===trip){history.replaceState(null,'',location.pathname);await start(x.message)}}
}
const visit=to=>{history.pushState(null,'',to);route()};
addEventListener('popstate',route);$('all').onclick=e=>{e.preventDefault();visit(location.pathname)};
$('in').addEventListener('click',e=>{const t=e.target.closest('button');if(t&&(t.id==='example'||t.id==='see'||t.dataset.see))visit('#example'+(t.dataset.see?'/'+t.dataset.see:''))});
for(const k of ['pointerover','pointerdown','focusin'])addEventListener(k,e=>{if(!A&&e.target.closest&&e.target.closest('#choose,#ta'))warm()},{passive:true});

function results(DATA,SERVED,first){
const ended=new AbortController(),{signal}=ended,EXAMPLE=SERVED.id==='example',BASE=EXAMPLE?'example':'file/'+SERVED.id;
const OWN=SERVED.head||{},LIMIT=DATA.limit,DESK=DATA.desk&&(OWN.desk||DATA.desk),GROUP=DATA.group,LIM=LIMIT?(DATA.sign||'$')+(LIMIT/100).toLocaleString('en-CA')+' Limit':'';
const $=i=>document.getElementById(i),C=DATA.cases,M='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const caps=t=>t.replace(/(^|[\s(“])(\p{Ll})/gu,(m,a,b)=>a+b.toUpperCase());
const facts=v=>`<dl class="say">${v.map(([n,w])=>`<div><dt>${w}</dt><dd>${n}</dd></div>`).join('')}</dl>`;
const num=n=>n.toLocaleString('en-CA'),usd=(c,d=2)=>(DATA.sign||'$')+(Math.abs(c)/100).toLocaleString('en-CA',{minimumFractionDigits:d,maximumFractionDigits:d})+(c<0?' In':''),day=d=>M[+d.slice(5,7)-1]+' '+ +d.slice(8)+', '+d.slice(0,4),esc=t=>t.replace(/\$-(?=\d)/g,'$$').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let done=SERVED.done,saving=Promise.resolve(),kept={...done};
const save=()=>{saving=saving.then(async()=>{const now={...done},news={};for(const k in {...kept,...now})if(now[k]!==kept[k])news[k]=now[k]||'';await SERVED.decide(news);kept=now}).catch(()=>{const t=$('toast');if(t){t.textContent='That could not be saved.';t.hidden=false;clearTimeout(timer)}})};
const SAID={ask:'Asked',fine:'Fine',later:'Later'};
let cur=null,pin=-1,last=null,timer;

$('dept').innerHTML=`<option value="">${OWN.group?esc(OWN.group)+': All':'All '+caps(GROUP||'')}</option>`+[...new Set(C.map(c=>c.dept))].filter(Boolean).sort().map(d=>`<option>${esc(d)}</option>`).join('');$('dept').hidden=!GROUP;
const words=c=>(c.title+' '+(c.who||'')+' '+c.label+' '+c.dept+' '+c.rows.map(r=>r[2]+' '+r[3]+' '+r[4]+' '+usd(r[1])).join(' ')).toLowerCase();C.forEach(c=>c.words=words(c));
function shown(){
  const q=$('find').value.trim().toLowerCase().split(/\s+/).filter(Boolean),d=$('dept').value,s=$('sort').value;
  const v=C.filter(c=>(!d||c.dept===d)&&q.every(w=>c.words.includes(w)));
  const end=c=>c.rows[c.rows.length-1][0];
  v.sort((a,b)=>s==='money'?b.total-a.total:s==='new'?end(b).localeCompare(end(a)):end(a).localeCompare(end(b)));
  const rank=c=>!done[c.id]?0:done[c.id]==='later'?1:2;return v.map((c,i)=>[rank(c),i,c]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[2]);
}
function list(){
  const v=shown(),open=C.filter(c=>!done[c.id]||done[c.id]==='later').length;$('count').textContent=!C.length?'Nothing To Ask About':open?num(open)+' To Ask About':'All Answered';$('gone').textContent=' '+num(DATA.ruled.reduce((a,r)=>a+r.n,0));
  $('rows').innerHTML=v.length?v.map(c=>`<button class="row${done[c.id]?' done':''}" data-id="${c.id}"${c===cur?' aria-current="true"':''}><b>${esc(c.title)}</b><i>${usd(c.total,0)}</i><small>${esc(caps(c.label))}</small><small>${done[c.id]?SAID[done[c.id]]:M[+c.rows[0][0].slice(5,7)-1]+' '+c.rows[0][0].slice(0,4)}</small></button>`).join(''):!C.length?'':`<p class="none">Nothing matches that. <button id="clear">Clear The Search</button></p>`;
}
const see=()=>{const r=document.querySelector('.row[aria-current]');r&&r.scrollIntoView({block:'nearest'})};

function plot(c){
  const R=c.rows,L=!LIMIT||c.chart==='time'&&!/\blimit\b/i.test([c.q,c.label,c.why,...c.claims.map(x=>x.t)].join(' '))?0:LIMIT;if(c.chart==='none')return '';const W=Math.max(280,Math.min(760,$('sheet').clientWidth-2*parseFloat(getComputedStyle($('sheet')).paddingLeft)));
  if(c.chart==='pieces'){
    const top=Math.max(c.total,L*1.12),near=R.every(r=>r[0].slice(0,4)===R[0][0].slice(0,4)),w=x=>x/top*100,few=R.length<=4,at=w(L)*W/100;
    return `<div class="plot pieces"><div class="track" style="width:${w(c.total)}%">${R.map((r,i)=>`<button data-r="${i}" style="flex:${Math.abs(r[1])} 1 0" aria-label="${day(r[0])}, ${usd(r[1])}"></button>`).join('')}<div class="lim${at+LIM.length*7+10>W?' flip':''}" style="left:${L/c.total*100}%"><span>${LIM}</span></div></div>${few?`<div class="cap" style="width:${w(c.total)}%">${R.map(r=>`<div style="flex:${Math.abs(r[1])} 1 0">${usd(r[1])}<small>${near?day(r[0]).split(',')[0]:day(r[0])}</small></div>`).join('')}</div>`:''}<p class="sum">Together ${usd(c.total)}, which is ${usd(c.total-L)} over the limit for one purchase.</p></div>`}
  if(c.chart==='twice'){
    const top=Math.max(...R.map(r=>Math.abs(r[1]))),gap=Math.round((new Date(R[R.length-1][0])-new Date(R[0][0]))/864e5),same=R.every(r=>r[1]===R[0][1]);
    return `<div class="plot"><div class="twice" style="--sum:${Math.ceil(Math.max(...R.map(r=>usd(r[1]).replace(/[.,]/g,"").length+usd(r[1]).replace(/[^.,]/g,"").length*.5))*11)}px">${R.map((r,i)=>`<button data-r="${i}"><small>${day(r[0])}</small><s style="width:${Math.abs(r[1])/top*100}%"></s><em>${usd(r[1])}</em></button>`).join('')}</div><p class="sum">${c.sum!==undefined?esc(c.sum):(same?'The same amount to the cent':'Two linked amounts')+`, ${gap?gap+(gap>1?' days':' day')+' apart':'on the same day'}. `+(same?`If it is one bill, ${usd(c.back)} is owed back.`:`If it is one bill, up to ${usd(c.back)} is owed back.`)}</p></div>`}
  const IN=R.every(r=>r[1]<=0),size=r=>IN?-r[1]:r[1],H=230,l=52,b=26,t=20,t0=+new Date(R[0][0]),t1=+new Date(R[R.length-1][0]),days=Math.round((t1-t0)/864e5)+1,max=Math.max(...R.map(size)),step=[1000,2000,5000,10000,20000,50000,100000,200000,500000,1e6,2e6,5e6].find(s=>max/s<=4.6)||1e7,top=Math.max(max,L&&max>L/2?L*1.08:0),y=v=>H-b-(H-b-t)*v/top;
  const per={};R.forEach(r=>per[r[0]]=(per[r[0]]||0)+1);const most=Math.max(...Object.values(per)),dw=(W-l)/days,bw=dw>=12?Math.max(2,Math.min(9,(dw-4)/most-1)):6,k={};
  const x=r=>{const n=k[r[0]]=(k[r[0]]||0)+1;return Math.min(l+(new Date(r[0])-t0)/864e5*dw,W-per[r[0]]*(bw+1.5))+(n-1)*(bw+1.5)};
  let g='';for(let v=0;v<=top;v+=step)g+=`<line x1="${l}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="${v?'#ECECF1':'#D7D8E1'}"/><text x="${l-10}" y="${y(v)+4}" text-anchor="end">${usd(v,0)}</text>`;
  if(L&&top>=L)g+=`<line x1="${l}" x2="${W}" y1="${y(L)}" y2="${y(L)}" stroke="#151724" stroke-width="2" stroke-linecap="round"/>`;
  const spots=R.map(x),wide=LIM.length*5.9;let lx=W,least=1e9;for(let X=W;least&&X-wide>l;X-=6){const o=R.reduce((a,r,i)=>a+(size(r)>L?Math.max(0,Math.min(X+3,spots[i]+bw)-Math.max(X-wide-3,spots[i])):0),0);if(o<least){least=o;lx=X}}const words=L&&top>=L?`<text class="at" x="${lx}" y="${y(L)-7}" text-anchor="end" style="fill:#151724;font-weight:500">${LIM}</text>`:'';
  const ticks=[];if(days>45){const d=new Date(R[0][0].slice(0,7)+'-01T00:00Z');while(+d<=t1){if(+d>=t0)ticks.push([+d,M[d.getUTCMonth()]+(d.getUTCMonth()===0||!ticks.length?' '+d.getUTCFullYear():'')]);d.setUTCMonth(d.getUTCMonth()+1)}}else Object.keys(per).forEach((d,i,a)=>{ticks.push([+new Date(d),M[+d.slice(5,7)-1]+' '+ +d.slice(8)])});
  let end=-99;g+=ticks.map(([d,s])=>{const w=s.length*6.9,X=Math.min(l+(d-t0)/864e5*dw,W-w);if(X<end+10)return '';end=X+w;return `<text x="${X}" y="${H-6}">${s}</text>`}).join('');
  return `<div class="plot time${bw<5?' thin':''}"><svg viewBox="0 0 ${W} ${H}" style="width:${W}px" role="img" aria-label="${R.length} payments over ${days} days">${g}${R.map((r,i)=>{const X=spots[i],h=Math.max(2,H-b-y(size(r)));const q=Math.min(3.5,bw/2,h);return `<path class="bar" data-r="${i}" d="M${X},${H-b}v${q-h}q0,${-q} ${q},${-q}h${bw-2*q}q${q},0 ${q},${q}v${h-q}z"/><rect class="hit" data-r="${i}" x="${X-.7}" y="${t}" width="${bw+1.5}" height="${H-b-t}"/>`}).join('')}${words}</svg></div>`;
}

function signed(c){
  const n=DESK?[...new Set(c.rows.map(r=>r[2]).filter(Boolean))]:[],w=n.length===2?n.join(' and '):n.length>2?'':c.who;
  return w&&w!==c.title&&!(/^2 /.test(w)&&/ and /.test(c.title))?', '+esc(w):c.dept?', '+esc(c.dept):'';
}
function across(R){return R.length<2||R.some(r=>r[1]<0)?'':'In '+num(R.length)+' Payments'}
function show(c,go){
  const other=c!==cur;cur=c;pin=-1;$('draft').hidden=true;$('act').hidden=false;
  if(!c)return;
  const was=$('app').classList.contains('open');if(go)$('app').classList.add('open');
  $('sheet').innerHTML=`<button class="back link" id="back">All Questions</button><h1>${esc(caps(c.q))}</h1><div class="case"><p class="q"><b>${esc(c.title)}</b>${signed(c)}</p><p class="money">${usd(c.total,0)} <small>${across(c.rows)}</small></p></div><section class="why"><h2>What The Records Show</h2><p>${esc(c.why)}</p></section>${plot(c)}
  <div class="args"><section${c.claims.length?'':' class="side"'}>${c.claims.length?`<h2>Why It Stands Out</h2>`:`<h2>It Would Be Fine If</h2><p>${esc(c.fine)}</p>`}${c.claims.map((x,i)=>x.r.length?`<button class="claim" data-c="${i}" aria-pressed="false">${esc(x.t)} <u>Show ${x.r.length===1?'It':x.r.length===c.rows.length?(x.r.length===2?'Both':'All '+x.r.length):x.r.length}</u></button>`:`<p class="claim">${esc(x.t)}</p>`).join('')}</section>
  <section class="side">${c.claims.length?`<h2>It Would Be Fine If</h2><p>${esc(c.fine)}</p>`:''}<h2>What Would Settle It</h2><p>${esc(c.settle)}</p></section></div>
  ${c.out.length?`<details class="else"><summary>What Else Was Checked</summary><ul>${c.out.map(o=>`<li>${esc(o)}</li>`).join('')}</ul></details>`:''}`;
  $('work').scrollTop=0;
  const one=c.rows.length>2&&c.rows.every(r=>r[4]===c.rows[0][4]),spot=one&&c.rows.every(r=>r[3]===c.rows[0][3]),cols=DESK?0:1,mix=!!DESK&&!one,src=[...new Set(c.rows.map(r=>r[6]).filter(Boolean))],spotted=r=>r[7]?'page '+num(r[7]):'row '+num(r[5]),from=(r,also)=>src.length>1&&r[6]?`<small>${esc(r[6])}, ${spotted(r)}</small>`:r[7]&&!also&&DATA.pages>1?`<small>Page ${num(r[7])}</small>`:'';
  const cut=c.rows.length>8?6:99;$('pay').className='pay'+(cut<99?' few':'');
  $('pay').innerHTML=`<header><h2>${c.rows.length===1?'The Payment':'The '+c.rows.length+' Payments'}</h2>${src.length===1?`<p class="from">${c.rows.length===1?'In':c.rows.length===2?'Both In':'All In'} ${esc(src[0])}</p>`:''}</header>${one?`<p class="same"><span>Every payment has the same ${DATA.hasnote?'note':'line on the statement'}${spot&&c.rows[0][3]?' and the same kind of shop, '+esc(c.rows[0][3]):''}</span>${esc(c.rows[0][4])||'No Note'}</p>`:''}<div><table class="any${mix?' tight':DESK?'':' nodesk'}"><thead><tr><th>Date</th>${DESK?`<th class="whom">${esc(caps(DESK))}</th>`:''}${spot?'':`<th>${one?'Kind Of Shop':DATA.hasnote?'Note':'On The Statement'}${mix?`<span class="signer">, ${esc(caps(DESK))}</span>`:''}</th>`}<th>Amount</th></tr></thead><tbody>${c.rows.map((r,i)=>`<tr${i>=cut?' class="more"':''} data-r="${i}"${r[5]?` title="${caps(spotted(r))} in ${r[6]?esc(r[6]):EXAMPLE?'the example':'your file'}"`:''}><td>${day(r[0])}${from(r)}</td>${DESK?`<td class="whom">${esc(r[2])||'Not Given'}</td>`:''}${spot?'':one?`<td>${esc(r[3])}</td>`:`<td>${esc(r[4])||'No Note'}<small>${esc(r[3])}</small>${mix?`<small class="signer">${esc(r[2])||'Not Given'}</small>`:''}</td>`}<td>${usd(r[1])}</td></tr>`).join('')}</tbody><tbody class="sum1"><tr>${mix?'<td>Total</td><td class="whom"></td><td></td>':`<td colspan="${(spot?2:3)-cols}">Total</td>`}<td>${usd(c.total)}</td></tr></tbody>${c.also.length?`<tbody class="also"><tr><th colspan="${(spot?3:4)-cols}" scope="rowgroup">${c.also.every(r=>r[1]<0)?'Money That Came Back':c.beside?'Also Read, To Compare':'Also Read, From The Same Supplier'}</th></tr>${c.also.map(r=>`<tr><td>${day(r[0])}${from(r,1)}</td>${DESK?`<td class="whom">${esc(r[2])||'Not Given'}</td>`:''}${spot?'':`<td>${r[1]<0?'Refund Of The Same Amount':one?esc(r[3]):esc(r[4])||'No Note'}${mix?`<small class="signer">${esc(r[2])||'Not Given'}</small>`:''}</td>`}<td>${usd(Math.abs(r[1]))}${r[1]<0?' Back':''}</td></tr>`).join('')}</tbody>`:''}</table></div>${cut<99?`<p class="all"><button id="all">Show All ${c.rows.length} Payments</button></p>`:''}`;$('all')&&($('all').onclick=full);
  bar();list();see();if((go||other&&$('app').classList.contains('open'))&&innerWidth<=760)scrollTo(0,0);
  const to='#'+BASE+(small()&&!$('app').classList.contains('open')?'':'/'+c.id);try{go===true&&small()&&!was?history.pushState({list:true},'',to):history.replaceState(history.state,'',to)}catch{}
}
function bar(){
  const s=done[cur.id],v=shown(),i=v.indexOf(cur);
  $('act').innerHTML='<div>'+(s&&s!=='later'?`<span class="was">${s==='ask'?'You asked about this.':'You marked this as fine.'}</span><button class="btn" data-do="undo">Reopen</button>`:`<button class="btn go" data-do="ask">Ask About It</button><button class="btn" data-do="fine">It Is Fine</button><button class="btn low" data-do="later">Later</button>`)+(i>=0?`<span class="pos">${i+1} Of ${v.length}</span>`:'')+'</div>';
}
function full(){$('pay').classList.remove('few');$('all')&&$('all').parentNode.remove()}
function light(r){
  const on=new Set(r||[]),any=on.size>0;if([...on].some(i=>i>=6))full();document.querySelectorAll('.plot,.plot>.twice').forEach(p=>p.classList.toggle('dim',any));
  document.querySelectorAll('[data-r]').forEach(e=>e.classList.toggle('on',on.has(+e.dataset.r)));
}
function hold(i){pin=pin===i?-1:i;document.querySelectorAll('[data-c]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.c===pin));light(pin<0?[]:cur.claims[pin].r);if(pin>=0)near()}
const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth';
function near(){const low=innerHeight-$('act').offsetHeight,on=[...document.querySelectorAll('.plot .bar.on,.plot button.on,tr.on')],seen=on.some(e=>{const b=e.getBoundingClientRect();return b.height&&b.top>60&&b.bottom<low});if(!seen){const t=document.querySelector('tr.on');t&&t.scrollIntoView({block:'center',behavior:still()})}}
function toast(t){$('toast').innerHTML=esc(t)+'<button id="undo">Undo</button>';$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>{if(!signal.aborted)$('toast').hidden=true},6000)}
function decide(s){
  const c=cur,v=shown(),i=v.indexOf(c);last={id:c.id,was:done[c.id]};done[c.id]=s;save();
  const next=v.slice(i+1).concat(v.slice(0,i)).find(x=>!done[x.id]);
  toast({ask:'Message copied. ',fine:'Marked as fine. ',later:'Saved for later. '}[s]+(next?'':C.some(x=>done[x.id]==='later')?'Only the ones for later are left.':'That was the last open question.'));show(next||c);
}
function undo(){if(!last)return;last.was?done[last.id]=last.was:delete done[last.id];save();const c=C.find(x=>x.id===last.id);last=null;$('toast').hidden=true;show(c)}
function compose(){$('draft').hidden=false;$('act').hidden=true;$('msg').value=cur.ask;$('note').textContent='Nothing is sent from here.';$('msg').scrollTop=0;if(!matchMedia('(hover:hover)').matches)return $('msgto').focus({preventScroll:true});$('msg').focus({preventScroll:true});$('msg').setSelectionRange(0,0)}
function shut(){$('draft').hidden=true;$('act').hidden=false}
function step(n){const v=shown(),i=v.indexOf(cur),x=v[Math.max(0,Math.min(v.length-1,i<0?0:i+n))];x&&show(x,innerWidth<=760&&$('app').classList.contains('open'))}
function act(d){d==='ask'?compose():d==='undo'?(last={id:cur.id,was:undefined},undo()):decide(d)}

const why=(n,t,d,ex)=>`<details${ex?'':' class="flat"'}><summary${ex?'':' tabindex="-1"'}><b>${num(n)}</b><div><strong>${esc(caps(t))}</strong><p>${esc(d)}</p></div><i>${ex?'Examples':''}</i></summary>${ex?`<dl>${ex.map(e=>`<div><span>${esc(e[0])}, ${e[2]} ${e[2]>1?'Payments':'Payment'}</span><span>${esc(e[1])}</span><span>${e[4]}</span><span>${usd(e[3])}</span></div>`).join('')}</dl>`:''}</details>`;
const whys=v=>`<div class="why2" style="--n:${Math.max(...v.map(r=>num(r[0]).length))}">${v.map(r=>why(...r)).join('')}</div>`;
const unsure=()=>DATA.doubt?`<div class="why4">${DATA.doubt.slice(1).map(x=>`<p>${esc(x)}</p>`).join('')}</div>`:'';  // a statement whose payments do not add up, or with a page missing
const read=v=>`<div class="why3">${v.map(([n,w,k])=>`<div><strong>${esc(n)}</strong><p>${esc(w)}</p></div>`).join('')}</div>`;
{const cleared=DATA.ruled.reduce((a,r)=>a+r.n,0),pl=(n,w)=>num(n)+' '+w+(n===1?'':'s');
  $('ruled').innerHTML=`<h1>${DATA.doubt?'Every Payment Read Was Checked':'Every Payment Was Checked'}</h1><p class="lead">${cleared?'What only looked strange is here, with the reason it was set aside.':C.length?'Nothing had to be set aside.':'Nothing stood out.'}</p>${facts([[DATA.source.match(/[\d,]+/)[0],'Payments Checked'],[num(C.length),'Worth A Question'],[num(cleared),'Set Aside']])}
  ${unsure()}
  ${cleared?`<h2>${pl(cleared,'Strange Pattern')} The Rules Could Explain</h2>${whys(DATA.ruled.map(r=>[r.n,r.t,r.d]))}`:''}
  ${DATA.skipped.length?`<h2>What Could Not Be Checked</h2>${read(DATA.skipped.map(x=>[caps(x.t),x.d+'.']))}`:''}
  ${DATA.left?`<h2>${pl(DATA.left,'Row')} Left Out Of The File</h2><p class="lead">No date or no amount.</p>${read(DATA.examples.map(x=>['Row '+num(x[0]),x[1]]))}`:''}
  ${EXAMPLE?'':`<p style="margin-top:32px"><a class="link" href="#check/${SERVED.id}">Change The Columns Or The Limit</a></p>`}`;
}
$('ruled').onclick=e=>{if(e.target.closest('.flat'))e.preventDefault()};
function tab(r){r=+r;$('ruled').hidden=r!==1;$('askp').hidden=r!==2;['list','work'].forEach(i=>$(i).hidden=r>0);['tq','tr','ta'].forEach((i,n)=>$(i).setAttribute('aria-selected',n===r));if(r){shut();$('ruled').scrollTop=0;if(innerWidth<=760)scrollTo(0,0)}if(r===2&&matchMedia('(hover:hover)').matches)$('ask').focus({preventScroll:true})}

const ASKS=SERVED.asks;
const tries=()=>(SERVED.ideas&&SERVED.ideas[0]?SERVED.ideas:(!/ to [A-Z]/.test(DATA.source||'')?['Who did we pay the most?','What were the 10 biggest payments?','How many suppliers did we pay?','Which payments look strange?']:['Who did we pay the most?','How much did we spend each month?','Which suppliers went up the most?','Which payments look strange?'])).map(t=>`<button type="button" class="btn" data-try="${t}">${caps(t)}</button>`).join('');
function askp(){
  $('askp').innerHTML=`<div class="ask"><h1>Ask Anything About These Payments</h1><form id="askf"><input id="ask" type="text" maxlength="400" placeholder="Type A Question" aria-label="Your question" autocomplete="off"><button class="btn go" id="asks">Ask</button></form>
  <div class="tries">${tries()}</div>
  <p class="small">Answered inside this page, and nothing leaves it.</p>${unsure()}<div id="answers" aria-live="polite">${ASKS.map(said).reverse().join('')}</div></div>`;
  $('askf').onsubmit=e=>{e.preventDefault();ask($('ask').value)};
  $('askp').onclick=e=>{const t=e.target.closest('button');if(!t)return;if(t.dataset.try)ask(t.dataset.try);if(t.dataset.all!==undefined){t.closest('.ans').classList.remove('few');t.parentNode.remove()}};
}
const told=(a,r,i)=>/^question$/i.test(a.head[i])?caps(r[i]):String(r[i]??'');
const fold=a=>{const has=i=>a.num.includes(i),sum=i=>has(i)&&a.rows.some(r=>/\d\.\d\d$/.test(r[i])),who=Math.max(0,a.head.findIndex(h=>/^paid to$/i.test(h))),all=a.head.map((_,i)=>i).filter(i=>i!==who),lead=all.filter(sum).pop()??all.filter(has).pop()??-1,rest=all.filter(i=>i!==lead);
  const date=a.head.map((_,i)=>a.rows.every(r=>!r[i]||/^[A-Z][a-z]{2} \d{1,2}, \d{4}$/.test(r[i]))),side=lead<0||rest.length<2?-1:rest.find(i=>has(i)&&!sum(i))??rest.find(i=>date[i])??-1;
  const tell=(r,i)=>{const v=told(a,r,i),h=caps(a.head[i]);return !v?'':/^(date|first day|note|question)$/i.test(h)?v:has(i)&&!sum(i)&&/s$/.test(h)?v+' '+(v==='1'?h.slice(0,-1):h):h+' '+v};
  const small=v=>v.filter(Boolean).map(x=>`<small class="fold">${esc(x)}</small>`).join('');
  return {as:i=>(i===who?'who':i===lead?'':'off')+(has(i)?' n':'')+(date[i]?' d':''),under:(r,i)=>i===who?small(rest.filter(j=>j!==side).map(j=>tell(r,j))):i===lead&&side>=0?small([tell(r,side)]):''}};
const halves=s=>{const m=/(?:^|\s)(?:[a-z]+|[$\d][\d.,]*)\. (?=[A-Z\d$])/.exec(s),i=m?m.index+m[0].length:s.length;return [s.slice(0,i).trim(),s.slice(i)]};
const said=a=>{const n=a.rows.length,few=n>10,F=fold(a),[is,too]=halves(a.a);return `<section class="ans${few?' few':''}"><h2>${esc(caps(a.q))}</h2><p class="is">${esc(is)}</p>${too?`<p class="behind">${esc(too)}</p>`:''}${a.how?`<p class="small">${esc(a.how)}</p>`:''}${n>1||n===1&&a.head.length>2?`<div class="scroll" tabindex="0" aria-label="The rows behind this answer"><table><thead><tr>${a.head.map((h,i)=>`<th class="${F.as(i)}">${esc(caps(h))}</th>`).join('')}</tr></thead><tbody>${a.rows.map(r=>`<tr>${r.map((_,i)=>`<td class="${F.as(i)}">${esc(told(a,r,i))}${F.under(r,i)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${few?`<p><button class="btn" data-all>Show All ${num(n)}</button></p>`:''}${a.more?`<p class="small">Only the first ${num(n)} rows are listed. The answer counts all of them.</p>`:''}`:''}</section>`};
const newest=()=>$('answers').firstElementChild.scrollIntoView({block:'nearest'});async function ask(q){
  q=q.trim();if(!q||$('asks').disabled)return;$('ask').value=q;$('asks').disabled=true;$('asks').textContent='Looking';if(!matchMedia('(hover:hover)').matches)$('ask').blur();  $('answers').insertAdjacentHTML('afterbegin',`<section class="ans" id="wait"><h2>${esc(caps(q))}</h2><p class="small">${A&&A.on?'Looking through the payments.':'Getting the checker ready first. This takes a few seconds.'}</p></section>`);newest();
  let a,why;try{a=await SERVED.answer(q)}catch(e){why=e.message}
  if(signal.aborted){if(a)ASKS.push(a);return}$('asks').disabled=false;$('asks').textContent='Ask';if(a){ASKS.push(a);$('wait').outerHTML=said(a);$('ask').value=''}else{$('wait').querySelector('p').textContent=why;$('wait').removeAttribute('id')}
  newest();
}
$('ta').hidden=false;$('ta').onclick=()=>tab(2);askp();

const none=()=>{const n=+$('gone').textContent.replace(/\D/g,'');$('sheet').innerHTML=`<h1>Nothing To Ask About</h1><p class="q">${n?'Nothing was strong enough to be a question. What was found, and why it was let go, is under Set Aside.':DATA.doubt?'Every payment that was read was checked, and nothing stood out.':'Every payment was checked, and nothing stood out.'}</p>${unsure()}${$('ta').hidden?'':`<h2 class="also">You Can Still Ask Anything</h2><div class="tries">${tries()}</div>`}`};

$('from').textContent=DATA.name;$('intro').textContent='Out Of '+DATA.source.match(/[\d,]+/)[0]+' Payments Checked';if(EXAMPLE)$('home').innerHTML='<span class="wide">Check Your Files</span><span class="slim">Your Files</span>';$('home').onclick=e=>{e.preventDefault();visit(location.pathname)};
const closed=()=>{if(!small()||!C.length||!$('app').classList.contains('open'))return;if(history.state&&history.state.list)return history.back();$('app').classList.remove('open');history.replaceState(null,'','#'+BASE);see()};
if(C.length<12){$('field').hidden=$('sorts').hidden=true}if(new Set(C.map(c=>c.dept)).size<2)$('dept').hidden=true;
if(DATA.doubt){$('intro').insertAdjacentHTML('afterend',`<button class="unsure" id="unsure">${esc(DATA.doubt[0])}</button>`);$('unsure').onclick=()=>$('tr').click()}
$('tq').onclick=()=>{tab(0);closed()};$('tr').onclick=()=>tab(true);
$('find').oninput=$('dept').onchange=$('sort').onchange=()=>{list();const v=shown();innerWidth>760&&v.length&&!v.includes(cur)?show(v[0]):cur&&bar()};
$('rows').onclick=e=>{if(e.target.id==='clear'){$('find').value='';$('dept').value='';list();return}const r=e.target.closest('.row');r&&show(C.find(c=>c.id===r.dataset.id),true)};
$('sheet').onclick=e=>{const y=e.target.closest('[data-try]');if(y){tab(2);return void ask(y.dataset.try)}if(e.target.id==='back')return closed();const c=e.target.closest('[data-c]');if(c)return hold(+c.dataset.c);const r=e.target.closest('[data-r]');if(r){const t=$('pay').querySelector(`tr[data-r="${r.dataset.r}"]`);pin=-1;document.querySelectorAll('[data-c]').forEach(b=>b.setAttribute('aria-pressed',false));light([+r.dataset.r]);t.scrollIntoView({block:'center',behavior:still()})}else{pin=-1;document.querySelectorAll('[data-c]').forEach(b=>b.setAttribute('aria-pressed',false));light([])}};
const over=(e,on)=>{const r=e.target.closest&&e.target.closest('[data-r]');if(r)document.querySelectorAll(`.bar[data-r="${r.dataset.r}"]`).forEach(b=>b.classList.toggle('hov',on))};
document.addEventListener('mouseover',e=>over(e,true),{signal});document.addEventListener('mouseout',e=>over(e,false),{signal});
$('act').onclick=e=>{const b=e.target.closest('[data-do]');b&&act(b.dataset.do)};
$('cancel').onclick=shut;$('toast').onclick=e=>{e.target.id==='undo'&&undo()};
$('draft').onsubmit=async e=>{e.preventDefault();let ok=true;try{await navigator.clipboard.writeText($('msg').value)}catch{$('msg').select();ok=document.execCommand('copy')}if(!ok){$('note').textContent='Copy did not work. Select the text and copy it.';return}shut();decide('ask')};
addEventListener('keydown',e=>{
  if(e.key==='Escape'){if(!$('draft').hidden)return shut();if(document.activeElement===$('find')){$('find').value='';$('find').blur();list();return}pin=-1;hold(-1);pin=-1;light([]);return}
  if(e.metaKey||e.ctrlKey||e.altKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||$('work').hidden)return;
  const k=e.key.toLowerCase();if(k==='/'){e.preventDefault();$('find').focus();return}
  if(k==='j'||k==='arrowdown'){e.preventDefault();step(1)}else if(k==='k'||k==='arrowup'){e.preventDefault();step(-1)}
  else if(cur&&(!done[cur.id]||done[cur.id]==='later')&&'afl'.includes(k)&&k.length===1){e.preventDefault();act({a:'ask',f:'fine',l:'later'}[k])}
  else if(k==='u')undo();
},{signal});
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{const p=document.querySelector('.plot');if(p){p.outerHTML=plot(cur);if(pin>=0)light(cur.claims[pin].r)}},120)},{signal});
const want=C.find(c=>c.id===first);list();if(C.length)show(want||shown()[0],want&&small()?'here':false);else{$('app').classList.add('open');none();document.querySelector('.foot').hidden=true}
return {id:SERVED.id,end(){ended.abort();clearTimeout(timer);clearTimeout(rz)},at(q){tab(0);const c=C.find(c=>c.id===q),on=$('app').classList.contains('open');if(c){if(c!==cur||small()&&!on)show(c,small()?'here':false)}else if(small()&&on&&C.length){$('app').classList.remove('open');see()}}};
}

route();
