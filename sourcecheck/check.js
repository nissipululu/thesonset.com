// Source Check, the checker itself. Runs in the visitor's browser: the report never leaves it, only single source lines are looked up.
// Plain code, no AI. A source is only marked when two separate facts are against it.
import ENT from './entities.js';

/* ---------- small tools ---------- */
const L_='\\p{L}\\p{N}_',SP=' \\t\\n\\r\\f\\v\\x1c-\\x1f\\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000';
function pattern(p,all){                                   // letters of every language count as letters, and $ allows a last line end
  let o='',c=false;
  for(let i=0;i<p.length;i++){const h=p[i];
    if(h==='\\'){const n=p[++i];
      if(n==='w')o+=c?L_:`[${L_}]`;else if(n==='W'){if(c)throw Error(p);o+=`[^${L_}]`}
      else if(n==='s')o+=c?SP:`[${SP}]`;else if(n==='S'){if(c)throw Error(p);o+=`[^${SP}]`}
      else if(n==='b')o+=`(?:(?<=[${L_}])(?![${L_}])|(?<![${L_}])(?=[${L_}]))`;
      else if(/[dDnrtfv1-9]/.test(n)||/[\^$\\.*+?()[\]{}|/]/.test(n)||n==='-'&&c)o+='\\'+n;else o+=n}
    else if(c){if(h===']')c=false;o+=h}
    else if(h==='['){if(p.startsWith('[^\\W\\d_]',i)){o+='[\\p{L}\\p{Nl}\\p{No}]';i+=7;continue}c=true;o+=h;if(p[i+1]==='^'){o+='^';i++}}
    else if(h==='.')o+=all?'[\\s\\S]':'[^\\n]';else if(h==='$')o+='(?=\\n?(?![\\s\\S]))';else o+=h}
  return o}
class Re{
  constructor(p,f=''){const s=pattern(p,f.includes('s')),u=f.includes('i')?'iu':'u';this.r=RegExp(s,u);this.g=RegExp(s,'g'+u);this.y=RegExp(s,'y'+u);this.f=RegExp(`(?:${s})(?![\\s\\S])`,'y'+u)}
  search(s){return this.r.exec(s)}
  match(s){this.y.lastIndex=0;return this.y.exec(s)}
  full(s){this.f.lastIndex=0;return this.f.exec(s)}
  test(s){return this.r.test(s)}
  all(s){return[...s.matchAll(this.g)]}
  sub(to,s){return s.replace(this.g,to)}
  split(s){return s.split(this.r)}}
const re=(p,f)=>new Re(p,f),r_=String.raw,end=m=>m.index+m[0].length;
const escape=s=>s.replace(/[\\^$.*+?()[\]{}|/-]/g,'\\$&');
const WS=RegExp(`[${SP}]+`,'gu'),HEADW=RegExp(`^[${SP}]+`,'u'),TAILW=RegExp(`[${SP}]+$`,'u');
const rtrim=s=>s.replace(TAILW,''),strip=s=>rtrim(s.replace(HEADW,'')),split=s=>{s=strip(s);return s?s.split(WS):[]},squash=s=>s.replace(WS,' ');
const off=(s,cs)=>{let a=0,b=s.length;while(a<b&&cs.includes(s[a]))a++;while(b>a&&cs.includes(s[b-1]))b--;return s.slice(a,b)},roff=(s,cs)=>{let b=s.length;while(b&&cs.includes(s[b-1]))b--;return s.slice(0,b)};
const splitlines=s=>{const o=s.split(/\r\n|[\n\r\v\f\x1c-\x1e\x85\u2028\u2029]/);if(o[o.length-1]==='')o.pop();return o};
const clip=(s,n)=>/[\ud800-\udfff]/.test(s)?[...s].slice(0,n).join(''):s.slice(0,n);
const quote=(s,safe='/')=>{let o=encodeURIComponent(s.replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g,'\ufffd')).replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase());for(const c of safe)o=o.replaceAll(encodeURIComponent(c),c);return o};
const r3=x=>{if(Math.abs(x*16%2)===1){const n=Math.floor(x*1000);return(n%2?n+1:n)/1000}return Number(x.toFixed(3))},uniq=a=>[...new Set(a)],sum=a=>a.reduce((x,y)=>x+y,0),count=(a,f)=>{let n=0;for(const x of a)if(f(x))n++;return n},last=a=>a[a.length-1];
const best=(a,k)=>{let b=a[0],m=k(b);for(let i=1;i<a.length;i++){const v=k(a[i]);if(v>m){m=v;b=a[i]}}return b};   // the first of the largest
const isupper=s=>s!==s.toLowerCase()&&s===s.toUpperCase(),islower=s=>s!==s.toUpperCase()&&s===s.toLowerCase(),titled=s=>s.replace(/\p{L}+/gu,w=>w[0].toUpperCase()+w.slice(1).toLowerCase());
const BAD={0:'\ufffd',128:'\u20ac',130:'\u201a',131:'\u0192',132:'\u201e',133:'\u2026',134:'\u2020',135:'\u2021',136:'\u02c6',137:'\u2030',138:'\u0160',139:'\u2039',140:'\u0152',142:'\u017d',145:'\u2018',146:'\u2019',147:'\u201c',148:'\u201d',149:'\u2022',150:'\u2013',151:'\u2014',152:'\u02dc',153:'\u2122',154:'\u0161',155:'\u203a',156:'\u0153',158:'\u017e',159:'\u0178'};
export function unescape(s){
  if(!s.includes('&'))return s;
  return s.replace(/&(#[0-9]+;?|#[xX][0-9a-fA-F]+;?|[^\t\n\f <&#;]{1,32};?)/g,(all,k)=>{
    if(k[0]==='#'){const n=/^#x/i.test(k)?parseInt(k.slice(2),16):parseInt(k.slice(1),10);if(n in BAD)return BAD[n];if(n>=0xd800&&n<=0xdfff||n>0x10ffff)return'\ufffd';if(n<32&&![9,10,12,13].includes(n)||n>126&&n<160)return'';return String.fromCodePoint(n)}
    if(Object.hasOwn(ENT,k))return ENT[k];
    for(let x=k.length-1;x>1;x--){const h=k.slice(0,x);if(Object.hasOwn(ENT,h))return ENT[h]+k.slice(x)}
    return all})}
/** How alike two texts are, the way Python's difflib counts it: the longest shared run, then the same on both sides of it. */
function blocks(a,b){
  const at=new Map;for(let j=0;j<b.length;j++){const c=b.charCodeAt(j),l=at.get(c);l?l.push(j):at.set(c,[j])}
  const o=[],Q=[[0,a.length,0,b.length]];let len=new Int32Array(b.length+1),nxt=new Int32Array(b.length+1);
  while(Q.length){
    const[al,ah,bl,bh]=Q.pop();let bi=al,bj=bl,k=0,used=[],was=[];
    for(let i=al;i<ah;i++){const l=at.get(a.charCodeAt(i));used=[];
      if(l)for(const j of l){if(j<bl)continue;if(j>=bh)break;const n=(j?len[j]:0)+1;nxt[j+1]=n;used.push(j+1);if(n>k){bi=i-n+1;bj=j-n+1;k=n}}
      for(const j of was)len[j]=0;[len,nxt]=[nxt,len];was=used}
    for(const j of was)len[j]=0;
    if(k){o.push([bi,bj,k]);if(al<bi&&bl<bj)Q.push([al,bi,bl,bj]);if(bi+k<ah&&bj+k<bh)Q.push([bi+k,ah,bj+k,bh])}}
  o.sort((x,y)=>x[0]-y[0]||x[1]-y[1]||x[2]-y[2]);
  const m=[];let i1=0,j1=0,k1=0;for(const[i,j,k]of o){if(i1+k1===i&&j1+k1===j)k1+=k;else{if(k1)m.push([i1,j1,k1]);i1=i;j1=j;k1=k}}if(k1)m.push([i1,j1,k1]);return m}
const ratio=(a,b)=>a.length+b.length?2*sum(blocks(a,b).map(x=>x[2]))/(a.length+b.length):1;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function gate(n){const q=[];return async f=>{if(n>0)n--;else await new Promise(r=>q.push(r));try{return await f()}finally{const r=q.shift();r?r():n++}}}
async function each(n,items,f){const q=[...items];await Promise.all(Array.from({length:Math.min(n,q.length)},async()=>{while(q.length)await f(q.shift())}))}

/* ---------- asking the indexes ---------- */
export const net={kept:null,agent:null,asked:null,listed:null};             // kept: saved answers, used by the tests only
const MEM=new Map,GOING=new Map,SPENT=new Set,GATE={},RATE={'api.crossref.org':1.05,'www.ebi.ac.uk':.12,'doi.org':.12,'api.openalex.org':.12};
const LANE={'api.crossref.org':gate(1),'www.ebi.ac.uk':gate(5),'api.openalex.org':gate(2),'doi.org':gate(4),'one record':gate(1)},MANY=gate(4);
const HOSTS=['api.crossref.org','api.openalex.org','www.ebi.ac.uk','api.datacite.org','doi.org'];   // the only places a source line is ever sent
/** The same question is never asked twice. Each index gets no more at once than it allows. */
async function get(u,tries=4){
  net.asked?.(u);const r=MEM.get(u)||await net.kept?.(u);if(r)return r;
  if(GOING.has(u))return GOING.get(u);const p=ask(u,tries).finally(()=>GOING.delete(u));GOING.set(u,p);return p}
async function ask(u,tries){
  const host=new URL(u).host;if(!HOSTS.includes(host))throw Error('not one of the indexes: '+host);if(SPENT.has(host))return[429,''];
  const one=/crossref\.org\/works\/10\./.test(u),lane=one?'one record':host,gap=1000*(one?.21:RATE[host]??.05);let s=0,b='';   // single records have their own, faster lane
  for(let n=0;n<tries;n++){
    const over=await(LANE[lane]||MANY)(async()=>{
      const t=Date.now(),w=Math.max(0,(GATE[lane]||0)-t);GATE[lane]=Math.max(t,GATE[lane]||0)+gap;if(w)await sleep(w);
      const c=new AbortController,k=setTimeout(()=>c.abort(),25000);
      try{
        const x=await fetch(u,{signal:c.signal,credentials:'omit',referrerPolicy:'no-referrer',headers:{Accept:'application/json',...(net.agent?{'User-Agent':net.agent}:{})}});s=x.status;b=x.ok?await x.text():'';
        const left=x.headers.get('x-ratelimit-remaining');if(s===429&&host==='api.openalex.org'&&left!==null&&+left<10){SPENT.add(host);return true}   // its free daily share is used up
      }catch(e){s=0;b=''}finally{clearTimeout(k)}
      if([0,429,500,502,503,504].includes(s)&&n<tries-1){await sleep(2000*(n+1)+1500*Math.random());return false}
      return true});
    if(over)break}
  if(s===200||s===404)MEM.set(u,[s,b]);                         // a failed lookup is not kept, and is never a finding
  return[s,b]}

/* ---------- reading one source ---------- */
const TAG=/<[^>]+>/g,MARKS=/(?![\ufe00-\ufe0f\u034f])\p{Mn}/gu;
export const norm=s=>{s=s?String(s):'';return(unescape(s).replace(TAG,' ').normalize('NFKD').replace(MARKS,'').toLowerCase().replaceAll('&',' and ').match(/[a-z0-9]+/g)||[]).join(' ')};
const LINK=re(r_`https?://\S+|10\.\d{4,9}/\S+`),Y1=re(r_`\((?:[^()\d]{0,14})((?:19|20)\d\d)[a-z]?\b`),Y2=re(r_`[.?!]\s*((?:19|20)\d\d)(?:\s+[A-Z][a-z]{2}[a-z]*(?:\s+\d{1,2})?)?\s*;`),QUOTED=re(r_`“[^”]*”|\"[^\"]*\"`),RANGE=re(r_`\b\d+\s*[–-]\s*[A-Za-z]?\d+\b`),Y3=re(r_`\b((?:19|20)\d\d)[a-z]?\b`);
/** The year a source prints for itself. Page numbers (1897-1906) and years inside the title are not it. */
export function year(raw){const b=LINK.sub(' ',raw);let m=Y1.search(b)||Y2.search(b);if(!m)m=Y3.search(RANGE.sub(' ',QUOTED.sub(' ',b)))||Y3.search(b);return m?+m[1]:null}
const NA="[A-ZÀ-Ý][\\w'’-]+",PA='(?:(?:de|del|van|von|der|den|la|le|di|da|dos)\\s+)*';
const WH=[re(r_`\W*(?:[A-ZÀ-Ý]\.[ -]?)+\s*[^\W\d_]`),re(`(?:[A-ZÀ-Ý]\\.[ -]?)+\\s*(${PA}${NA}(?: (?!Eds?\\b)${NA})?)`),re(`\\W*${PA}${NA}(?: ${NA})? [A-Z]{1,3}[,.]`),re(`(${PA}${NA}(?: ${NA})?) [A-Z]{1,3}(?=[,.]|\\s*$)`),re(`(${PA}${NA}(?:[ -]${NA})?),\\s+[A-ZÀ-Ý](?:\\.|[A-Z]?\\b|[a-z]+)`),re(`(?:\\band|&|,)\\s+(?:[A-ZÀ-Ý][a-zà-ÿ]+\\s+|[A-ZÀ-Ý]\\.\\s?){1,2}\\s*(${NA})(?=[,.]|\\s*$|\\s+(?:and|&))`)];
/** The authors as printed: every one, or short: one, two, or the first and others. */
export function who(raw,every){
  const y=year(raw),b=raw.slice(0,500),cut=[b.indexOf('“'),b.indexOf('"'),b.indexOf(`(${y??'None'}`),b.indexOf(String(y??'None'))].filter(i=>i>0),h=cut.length?b.slice(0,Math.min(...cut)):'';let l;
  if(WH[0].match(h))l=WH[1].all(h).map(m=>m[1]);else if(WH[2].match(h))l=WH[3].all(h).map(m=>m[1]);
  else{l=WH[4].all(h).map(m=>m[1]);if(l.length)l=l.concat(WH[5].all(h.slice(l[0].length)).map(m=>m[1]).filter(x=>!l.includes(x)))}
  l=uniq(l);const more=h.includes('et al')||h.includes('. . .')||h.includes('…');
  return every?l:!l.length?'':more||l.length>2?l[0]+' and others':l.join(' and ')}
export function alike(a,b){a=norm(a);b=norm(b);if(!a||!b)return 0;let r=ratio(a,b);const[s,l]=a.length<=b.length?[a,b]:[b,a];if(s.split(' ').length>=4&&(l.startsWith(s+' ')||l.endsWith(' '+s)))r=Math.max(r,.96);return r3(r)}   // a subtitle left off
const yearof=i=>((i.issued||{})['date-parts']||[[null]])[0]?.[0]??null,one0=a=>(a||[''])[0]||'';
async function crossref(q,rows=6){
  const[s,b]=await get(`https://api.crossref.org/works?rows=${rows}&select=DOI,title,subtitle,author,container-title,issued,volume,page,type,score&query.bibliographic=${quote(clip(q,300))}`);if(s!==200)return null;
  return JSON.parse(b).message.items.map(i=>{const t=one0(i.title),st=one0(i.subtitle);
    return{index:'Crossref',title:t+(st&&!norm(t).includes(norm(st))?': '+st:''),authors:(i.author||[]).map(a=>a.family||a.name||''),journal:one0(i['container-title']),year:yearof(i),volume:i.volume,page:i.page,link:'https://doi.org/'+i.DOI,type:i.type}})}
const WORKS='id,doi,title,authorships,publication_year,primary_location,biblio,type',NOTW=re(r_`[^\w\s]`);
async function openalex(t,rows=6){const[s,b]=await get(`https://api.openalex.org/works?per-page=${rows}&select=${WORKS}&filter=title.search:${quote(clip(split(NOTW.sub(' ',t)).join(' '),250))}`);return s===200?JSON.parse(b).results.map(shape):null}
function shape(i){const p=(i.primary_location||{}).source||{},b=i.biblio||{};
  return{index:'OpenAlex',title:i.title||'',authors:(i.authorships||[]).slice(0,80).filter(a=>a.author).map(a=>last((a.author.display_name||'').split(' '))),journal:p.display_name||'',year:i.publication_year,volume:b.volume,page:b.first_page,doi:(i.doi||'').replace('https://doi.org/','')||null,link:i.doi||i.id,type:i.type}}
const EPMC='https://www.ebi.ac.uk/europepmc/webservices/rest/search?format=json&',OPENS=new Map,pulled=w=>((w.pubTypeList||{}).pubType||[]).some(t=>t.toLowerCase().includes('retract')),ODD=re(r_`[,|\s]`),FROM=(a,n)=>{const o=[];for(let i=0;i<a.length;i+=n)o.push(a.slice(i,i+n));return o};
/** What do these links open? Fifty in one quick request. Only used to settle good links: a bad one is always checked again. */
async function opens(dois){
  let D=uniq(dois.map(x=>x.toLowerCase())).filter(d=>!OPENS.has(d)&&!ODD.test(d));
  for(const l of FROM(D,50)){const[s,b]=await get(`https://api.openalex.org/works?per-page=100&select=${WORKS},is_retracted&filter=doi:${quote(l.join('|'),'|/:')}`);
    if(s===200)for(const w of JSON.parse(b).results){const x=shape(w);if(x.doi)OPENS.set(x.doi.toLowerCase(),{...x,retracted:!!w.is_retracted})}}
  D=D.filter(d=>!OPENS.has(d)&&!d.includes('"'));
  await each(3,FROM(D,40),async l=>{const[s,b]=await get(`${EPMC}resultType=core&pageSize=100&query=${quote(l.map(d=>`DOI:"${d}"`).join(' OR '))}`,2);   // what is left goes to Europe PMC
    if(s===200)for(const w of rowsof(b)||[]){if(!w.doi||!w.title)continue;const n=w.journalInfo||{},j=n.journal||{};
      OPENS.set(w.doi.toLowerCase(),{index:'Europe PMC',title:roff(w.title,'.'),authors:((w.authorList||{}).author||[]).slice(0,80).map(a=>a.lastName||a.collectiveName||a.fullName||''),journal:j.title||'',year:w.pubYear,volume:n.volume,issue:n.issue,page:w.pageInfo,doi:w.doi,type:'article',link:'https://doi.org/'+w.doi,retracted:pulled(w)})}})}
/** Up to ten titles in one request. Returns what came back, and whether everything that matched fits in it. */
async function many(ph){const[s,b]=await get(`https://api.openalex.org/works?per-page=100&select=${WORKS}&filter=title.search:${quote('('+ph.map(p=>`"${p}"`).join(' OR ')+')')}`);if(s!==200)return[[],false];const d=JSON.parse(b);return[d.results.map(shape),d.meta.count<=100]}
const TWO=re(r_`\s+[/=]\s+`),OFFICIAL=re(r_`[:;,]\s*(?:the\s+)?(?:official\b|journal of the\b)`,'i'),nothe=s=>s.replace(/^the /,'');
/** The ways one journal's name is printed: without The, either language of a double name, without "the official journal of". */
function names(s){s=unescape(s||'');const o=[];for(const p of[s,...TWO.split(s),OFFICIAL.split(s)[0]]){const n=nothe(norm(p));if(n.length>2&&!o.includes(n))o.push(n)}return o}
const SMALL=new Set('the of and in for on a an de la et du des y und der'.split(' '));
/** Is a the short form of b, word for word? nat aging is nature aging. */
function short(a,b){const A=a.split(' ').filter(w=>!SMALL.has(w)),B=b.split(' ').filter(w=>!SMALL.has(w));return A.length===B.length&&B.length>1&&a!==b&&A.every((x,i)=>B[i].startsWith(x)&&(x.length>1||x==='j'))}
/** How surely are these two names the same journal? A longer name is another journal. */
function samename(a,b){let r=0;for(const x of names(a))for(const y of names(b)){const q=x===y?1:ratio(x,y);r=Math.max(r,q===1||q>=.94&&x.split(' ').length===y.split(' ').length?q:short(x,y)?.92:0)}return r}
/** Does this journal exist, and does Crossref hold it? null: no answer. false: it does not. */
async function journal(name){
  let[s,b]=await get('https://api.crossref.org/journals?rows=8&query='+quote(name));if(s!==200)return null;
  const held=j=>(j.counts||{})['total-dois']||0;let C=JSON.parse(b).message.items.filter(j=>(j.ISSN||[]).length).map(j=>[samename(name,j.title),held(j),j]).filter(c=>c[0]),n=null,r;
  if(!C.length){                                                // its journal search is weak. Europe PMC knows the short names medicine uses
    [s,b]=await get(`${EPMC}resultType=core&pageSize=1&query=${quote(`JOURNAL:"${norm(name)}"`)}`);
    const l=s===200?(JSON.parse(b).resultList||{}).result||[]:[],g=((l.length?l[0]:{}).journalInfo||{}).journal||{};
    if(Object.keys(g).length&&(norm(g.medlineAbbreviation)===norm(name)||norm(g.isoabbreviation)===norm(name)||samename(name,g.title)>=.94)){n=g.issn||g.essn||null;r=1}}
  if(!C.length&&!n){                                            // or ask which journals print articles under that name
    const q=names(name);[s,b]=await get('https://api.crossref.org/works?rows=40&filter=type:journal-article&select=ISSN,container-title,short-container-title&query.container-title='+quote(q.length?last(q):name));if(s!==200)return null;
    let W=new Map;for(const i of JSON.parse(b).message.items){const T=i['container-title']||[],v=Math.max(0,...T.map(t=>samename(name,t)),...(i['short-container-title']||[]).map(t=>norm(name)===norm(t)?.92:0));if(v&&(i.ISSN||[]).length&&T.length&&!W.has(norm(T[0])))W.set(norm(T[0]),[v,i.ISSN[0]])}
    const top=Math.max(0,...[...W.values()].map(v=>v[0])),V=[...W.values()].filter(v=>v[0]===top);if(V.length!==1)return false;[r,n]=V[0]}   // none, or a short form that fits two journals
  if(n){[s,b]=await get('https://api.crossref.org/journals/'+n);if(s!==200)return s!==404?null:false;const j=JSON.parse(b).message;C=[[r,held(j),j]]}
  let t=C[0];for(const c of C)if(c[0]>t[0]||c[0]===t[0]&&c[1]>t[1])t=c;
  const j=t[2],years={};for(const[y,k]of(j.breakdowns||{})['dois-by-issued-year']||[])years[+y]=k;return{title:j.title,issn:j.ISSN[0],sure:t[0],held:held(j),years}}

/* ---------- is this record the source that is printed? ---------- */
const sq=s=>norm(s).replaceAll(' ','');
/** How much of this title is really printed in the source, in order? 1 is all of it. */
export function inside(title,raw){
  const t=sq(title),r=sq(raw);if(t.length<8)return 0;if(r.includes(t))return 1;
  const b=blocks(t,r).filter(x=>x[2]>=5);if(!b.length)return 0;const z=last(b),span=z[1]+z[2]-b[0][1];
  return r3((span<1.35*t.length+12?sum(b.map(x=>x[2])):Math.max(...b.map(x=>x[2])))/t.length)}
/** A quick no: can this title possibly be 55% printed in the source? Saves the slow comparison on thousands of titles. */
function could(title,G){const t=sq(title),n=t.length;if(n<8)return false;let k=0,i=0;while(i<=n-5){if(G.has(t.slice(i,i+5))){let j=i+5;while(j<n&&G.has(t.slice(j-4,j+1)))j++;k+=j-i;i=j}else i++}return k>=.55*n}
const grams=raw=>{const r=sq(raw),o=new Set;for(let i=0;i<r.length-4;i++)o.add(r.slice(i,i+5));return o},words=t=>{const n=norm(t);return n?n.split(' ').length:0};
const OTHER=re(r_`\b(updated?|erratum|corrigendum|correction|reply|repl(?:ies|y) to|response to|comment(?:ary)? on|protocol)\b`),CUTS=re(r_`:\s|[?!]\s`);
const PARTS=re(r_`[:?!.]\s|\s[–—-]+\s|—`);
/** Is t the printed title without its subtitle, or the subtitle alone? Only a colon, a dash, a full stop, a question or an exclamation mark parts the two. */
const part=(t,p)=>PARTS.all(p).some(m=>sq(p.slice(0,m.index))===t||sq(p.slice(end(m)))===t);
export function ok(x,raw){
  const mine=new Set(OTHER.all(norm(raw)).map(m=>m[1]));if(OTHER.all(norm(x.title)).some(m=>!mine.has(m[1])))return[0,false];   // an update, a correction or a reply is a different piece from the study it follows
  if(['journal','journal-issue','journal-volume','book-series'].includes(String(x.type)))return[0,false];                       // the journal itself is not the article
  const T=sq(x.title),J=sq(x.journal);if(T&&J&&(J.includes(T)||J===sq(nothe(norm(x.title)))))return[0,false];                     // an index can list the journal as a work too
  const p=titleof(raw);if(p&&(words(x.title)<5||T.length<.6*sq(p).length)&&inside(x.title,p)<.6)return[0,false];                 // "Economic History" is printed in "The Journal of Economic History", but it is not the title printed
  const s=inside(x.title,raw),R=sq(raw),by=x.authors.slice(0,6).some(a=>norm(a).length>2&&R.includes(sq(a))),yr=!!x.year&&[-1,0,1].some(k=>raw.includes(String(+x.year+k))),jr=J.length>5&&R.includes(J);
  if(p&&T.length<.6*sq(p).length&&!part(T,p)&&!(s>=.99&&by&&yr))return[0,false];                 // "Sleep disorders" opens "Sleep disorders, work productivity and health care use", but it is another piece
  if(s>=.8&&words(x.title)>=8&&x.authors.length>1&&x.authors.slice(0,6).every(a=>sq(a).length>2&&sq(raw).includes(sq(a))))return[s,true];   // every author and nearly every word: the study that is meant, whatever else is printed wrong
  if(s<.9&&yr&&(by||jr)){                                        // the subtitle was left off, or the record adds the name of a section in front
    const t=sq(p||''),cut=CUTS.all(x.title).flatMap(m=>[x.title.slice(0,m.index),x.title.slice(end(m))]);if(t&&cut.some(c=>sq(c)===t&&words(c)>=5))return[.95,true]}
  // a title alone is never enough: the author, or the journal and year together, must be printed there too
  return[s,s>=.9&&(by||jr&&yr)||s>=.99&&words(x.title)>=9||s>=.78&&by&&yr&&(jr||s>=.86)]}
const D0=re(r_`10\.\d{4,9}/+`),D1=re(r_`[\d.\-]+$`),D2=re(r_`[.,;)\]]+$`),D3=re(r_`[.,;\]]+$`),D4=re(r_`https?:|www\.`,'i');
/** A link can be cut by a line end in the PDF, so every way of joining it back is tried. */
function dois(raw){
  const m=D0.search(raw);if(!m)return[];let o=[],s='';
  for(const p of split(raw.slice(m.index)).slice(0,3)){if(s&&!('-._/('.includes(last(s))||'-._/'.includes(p[0])||D1.match(p)))break;s+=p;o.push((s.includes('(')?D3:D2).sub('',s))}
  o=o.map(x=>D4.test(x)?D2.sub('',D4.split(x)[0]):x);return uniq(o.filter(x=>x.length>9)).reverse()}   // two addresses printed with no space between them
/** Every year a publisher's record gives for a study: in print, online, and the day its link was made. */
function dated(i){const j=i['journal-issue']||{};
  return uniq([...['issued','published','published-print','published-online','created'].map(k=>i[k]),...['published-print','published-online'].map(k=>j[k])].map(d=>(((d||{})['date-parts']||[[null]])[0]||[])[0]??null).filter(y=>y!==null)).sort((a,b)=>a-b)}
async function bydoi(d){
  let[s,b]=await get('https://doi.org/api/handles/'+quote(d));if(s===404)return false;          // the quick question first: does this link exist at all?
  [s,b]=await get('https://api.crossref.org/works/'+quote(d));
  if(s===200){const i=JSON.parse(b).message,y=yearof(i),pp=i['published-print']||(i['journal-issue']||{})['published-print']||(i['journal-issue']||{})['published-online']||((y||9999)<1995?i.issued:null)||{};return{index:'Crossref',title:one0(i.title),authors:(i.author||[]).map(a=>a.family||a.name||''),journal:one0(i['container-title']),year:y,print:(pp['date-parts']||[[null]])[0]?.[0]??null,volume:i.volume,issue:i.issue,page:i.page,years:dated(i),sort:i.type,link:'https://doi.org/'+d}}
  if(s!==404)return null;
  [s,b]=await get('https://doi.org/api/handles/'+quote(d));
  if(s===200){
    [s,b]=await get('https://api.datacite.org/dois/'+quote(d));                                  // datasets and government tables live here
    if(s===200){const a=JSON.parse(b).data.attributes;return{index:'DataCite',title:((a.titles||[]).length?a.titles[0]:{}).title||'',authors:(a.creators||[]).map(c=>c.familyName||c.name||''),journal:String((a.container||{}).title||a.publisher||''),year:a.publicationYear,link:'https://doi.org/'+d}}
    return{index:'doi.org',title:'',authors:[],journal:'',year:null,link:'https://doi.org/'+d}}  // exists, other registry
  return s===404?false:null}
const WD=re(r_`[A-Za-z][A-Za-z’'-]{3,}`),WD2=re(r_`[^\W\d_][\w’'-]*`),INI=re(r_`\s+[A-Z]{1,4}\.?$`);
const rowsof=b=>(JSON.parse(b).resultList||{}).result,hits=b=>rowsof(b)?.map(i=>({index:'Europe PMC',title:i.title||'',authors:(i.authorString||'').split(',').filter(a=>off(a,' .')).map(a=>INI.sub('',off(a,' .'))),journal:i.journalTitle||'',year:i.pubYear,volume:i.journalVolume,issue:i.issue,page:i.pageInfo,doi:i.doi,link:`https://europepmc.org/article/${i.source}/${i.id}`}));
async function epmc(raw){const w=WD.all(LINK.sub(' ',raw)).map(m=>m[0]).slice(0,26);if(w.length<3)return[];const[s,b]=await get(`${EPMC}pageSize=8&query=${quote(w.slice(2,16).join(' '))}`);return s===200?hits(b):null}
const NOLINK=re(r_`https?://\S+|doi:?\s*\S+`),TITLES=[[2,re(r_`[“\"‘]([^”\"]{9,280}?)[,.?!]?(?:[”\"]|’(?!\s[A-Za-z][^‘’”\"]{2,150}’[,.;]))(?=[\s.,;]|$)`)],[2,re(r_`\((?:19|20)\d\d[^)]{0,18}\)[.,:]?\s*(“[^”]{3,60}”[?!.]\s.{8,250}?)[.?!](?=\s|$)`)],[2,re(r_`\((?:19|20)\d\d[^)]{0,18}\)[.,:]?\s*(.{12,300}?)[.?!](?=\s|$)`)],[3,re(r_`[.,]\s(?:19|20)\d\d[a-z]?\.\s+(.{12,300}?)[.?!](?=\s|$)`)],[3,re(r_`(?:et al|\b[A-Z]{1,3})\.\s+([A-Z](?!\.).{12,300}?)[.?!](?=\s|$)`)]];
/** The title, from the common styles: in quotes, after (2016), after 2016., or after the author list. */
export function titleof(raw){const r=NOLINK.sub(' ',raw);for(const[n,p]of TITLES){const m=p.search(r);if(m&&split(m[1]).length>=n&&/[A-Za-z]{4}/.test(m[1]))return strip(m[1])}return null}
const DULL=new Set(['and','the','for','with','from','not','are']);
async function eptitle(t){const w=WD2.all(t).map(m=>m[0]).filter(x=>x.length>2&&!DULL.has(x.toLowerCase())).slice(0,12),[s,b]=await get(`${EPMC}pageSize=6&query=${quote('TITLE:('+w.map(x=>`"${x}"`).join(' AND ')+')')}`);return s===200?hits(b):null}
/** What does the printed link open? Fills in doi and doi_state, and returns a finding when it is the right work. */
async function byid(x){
  const raw=x.raw,D=dois(raw);if(!D.length)return null;
  for(const c of D){const d=OPENS.get(c.toLowerCase());if(d&&d.title&&ok(d,raw)[1]){x.doi=c;return{...x,verdict:'found',by:'doi',hit:{...d,link:'https://doi.org/'+c}}}}
  x.doi=D[0];const A=[];for(const c of D)A.push([c,await bydoi(c)]);const G=A.filter(a=>a[1]),tailch='-_/',e=last(rtrim(raw)),cut=!e||tailch.includes(e)||tailch.includes(last(D[0]));
  if(!G.length){x.doi_state=A.some(a=>a[1]===null)?'not answered':cut?'cut off in the report':'does not exist';return null}
  const d=G[0][1];x.doi=G[0][0];if(!d.title){x.doi_state='exists elsewhere';return null}
  const[s,y]=ok(d,raw);if(y||s>=.95&&!d.authors.some(a=>a)&&words(d.title)>=4)return{...x,verdict:'found',by:'doi',hit:d};   // an edited book has no author on record; its own link and its whole title are enough
  x.doi_state='belongs to something else';x.doi_hit={...d,inside:s};return null}
const phrase=raw=>{const t=titleof(raw),w=t?split(norm(t)):[];return w.length>=5?w.slice(0,9).join(' '):null};
/** Look up many titles ten at a time. What it finds is still judged one by one, with the same strict match. */
async function ahead(raws){const o=new Map;for(const l of FROM(raws.filter(phrase),10)){const g=await many(l.map(phrase));for(const r of l)o.set(r,g)}return o}
/** The fast half: the link, then Europe PMC, then OpenAlex. null means nobody fast knows it. */
async function quick(x,seen){
  const raw=x.raw,f=await byid(x);if(f)return f;if(!x.article&&!x.doi)return{...x,verdict:'not a journal article'};
  x.near=[];const t=titleof(raw),[got,whole]=seen?.get(raw)||[[],false];
  for(const s of got){const[k,y]=ok(s,raw);if(y)return{...x,verdict:'found',by:'openalex',hit:{...s,inside:k}};if(k>.4)x.near.push({...s,inside:k})}
  for(const[by,q]of[['europe pmc',()=>t?eptitle(t):[]],['europe pmc',()=>epmc(raw)],['openalex',()=>t&&!whole?openalex(split(norm(t)).slice(0,14).join(' '),5):[]]]){
    const r=await q();if(by==='europe pmc'&&r===null)x.quiet=true;
    for(const s of r||[]){const[k,y]=ok(s,raw);if(y)return{...x,verdict:'found',by,hit:{...s,inside:k}};x.near.push({...s,inside:k})}}
  return null}
/** The careful half. Nothing is called missing until Crossref, which holds the most, has answered too. */
async function slow(x){
  const raw=x.raw;x.near??=[];const a=await crossref(raw,5);
  for(const s of a||[]){const[k,y]=ok(s,raw);x.near.push({...s,inside:k});if(y)return{...x,verdict:'found',by:'crossref',hit:{...s,inside:k}}}
  return{...x,verdict:a===null||x.quiet?'could not check':'no trace yet'}}

/* ---------- what contradicts it? ---------- */
const CITE=[r_`[.?!”\"’]\s*([A-Z][^.?!”\"]{3,120}?),?\s+(\d{1,4})\s*\((?:(\d{1,3})[^)]*|[A-Z][a-z]+)\)\s*[,:]?\s*(?:pp?\.?\s*)?([A-Za-z]?\d+)`,
 r_`[.?!”\"’]\s*([A-Z][^?!”\"]{3,120}?)\.?\s*(?:19|20)\d\d[^;]{0,12};\s*(\d{1,4})\s*(?:\((\d{1,3})[^)]*\))?\s*:\s*([A-Za-z]?\d+)`,
 r_`[”\"’,]\s*([A-Z][^”\"]{3,120}?),?\s+vol\.?\s*(\d{1,4}),?\s*(?:no\.?\s*(\d{1,3}))?[^p]{0,20}pp?\.?\s*([A-Za-z]?\d+)`,
 r_`[.?!”\"’]\s*([A-Z][^.?!”\"]{3,120}?),?\s+(\d{1,4})()\s*[,:]\s*([A-Za-z]?\d+)\s*[-–]`,
 r_`[.?!”\"’]\s*([A-Z][^.?!”\"\d]{3,120}?),\s+(?!(?:19|20)\d\d\b)(\d{1,4})()(?:,\s*(?:Article\s*)?([A-Za-z]?\d+))?\.?\s*$`,
 r_`[.?!”\"’]\s*([A-Z][^.?!”\"]{3,120}?),?\s+(\d{1,4})\s*\((?:(\d{1,3})[^)]*|[A-Z][a-z]+)\)()\s*(?:\.|$)`].map(p=>re(p));   // APA, Vancouver, IEEE, and three shorter ways
const NOLINK0=re(r_`https?://\S+|doi:?\s*\S+`);
/** Journal, year, volume, issue, first page, from the common styles. */
export function cite(raw){const r=NOLINK0.sub('',raw),y=year(raw);for(const p of CITE){const m=p.search(r);if(m)return{journal:off(m[1],' ,.'),volume:m[2],issue:m[3]||null,page:m[4]||null,year:y}}return null}
const NUMTAIL=re(r_`^(?:[\s\d()\[\].,;:/–—-]|\b(?:vol(?:ume)?|nos?|nr|iss(?:ue)?|pp?|pages?|art(?:icle)?|suppl(?:ement)?|jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec|january|february|march|april|august|september|october|november|december|spring|summer|fall|autumn|winter)\b|\b[A-Za-z]{1,2}\d+)*$`,'i');
const PAGESIN=re(r_`([A-Za-z]?\d+)\s*[–—-]\s*[A-Za-z]?\d+`),PAGEIN=re(r_`(?:\bpp?\.?\s*|:\s*|,\s*)([A-Za-z]?\d+)\s*\.?\s*$`),FIRSTNUM=re(r_`[\s,.;:(\[]+(?:vol(?:ume)?\.?\s*|nos?\.?\s*|pp?\.?\s*)?\d`,'i'),DAY=re(r_`((?:19|20)\d\d\s+[A-Z][a-z]{2,8}\.?)\s+\d{1,2}(?:\s*[–-]\s*\d{1,2})?(?=\s*[;,:])`),SHUT=re(r_`[”\"’][,.]?\s+(?=[A-Z])`),LAWTAIL=re(r_`[”\"]\s*,?\s*[(\[](?:19|20)\d\d[)\]]\s+(\d{1,4})(?::(\d{1,3}))?\s+([A-Z][^\d”\"()]{2,90}?)\s+(\d{1,5})(?=[\s.,;]|$)`),STEP=re(r_`[.?!]\s+|,\s+`),AFTERLINK=re(r_`\s*(?:available (?:at|from):?|retrieved from:?|accessed.*|doi:?|online:?)?[\s.,;:]*$`,'i');
/** The second reader, for the styles the patterns above do not know. It takes away what is already understood (link, authors, title, year), and what is left is a journal's name and its numbers.
    More than one name can fit. They come longest first, and the journal's own records decide. Anything unclear is left out. */
export function reads(raw){
  const y=year(raw);if(!y||!article(raw))return[];
  let b=AFTERLINK.sub('',NOLINK0.sub('',raw));const law=LAWTAIL.search(b);if(law)return[{journal:law[3],volume:law[1],issue:law[2]||null,page:law[4],year:y,second:true}];
  const t=titleof(raw),at=t?b.indexOf(t):-1,sure=at>=0&&!ART.test(t)&&at+t.length<b.length-8;let rest=sure?b.slice(at+t.length).replace(/^[\s.,;:?!”"’]+/,''):b;
  const m=FIRSTNUM.search(rest);if(!m||!m.index)return[];
  let tail=rest.slice(m.index),head=rest.slice(0,m.index);if(!sure){const h=[...rest.matchAll(/[\s,.;:(]+(?:vol(?:ume)?\.?\s*|nos?\.?\s*)?\d/gi)].find(h=>NUMTAIL.test(rest.slice(h.index)));if(!h)return[];tail=rest.slice(h.index);head=rest.slice(0,h.index)}
  if(!NUMTAIL.test(tail))return[];                              // words among the numbers: two sources in one, a publisher, a book
  tail=DAY.sub('$1',tail).replace(RegExp(`(?<![–—-]\\s*)\\b${y}[a-z]?\\b(?!\\s*[–—-]\\s*\\d)`,'g'),' ');const P=PAGESIN.all(tail),pg=P.length?last(P):PAGEIN.search(tail),left=(pg?tail.slice(0,pg.index):tail).replace(/(\d)\s*[–—-]\s*\d+/g,'$1').match(/[A-Za-z]?\d+/g)||[];
  if(left.length>2||!/^\d{1,4}$/.test(left[0]||''))return[];     // a volume and an issue, no more. Pages without a volume prove nothing
  const q=SHUT.all(head);if(q.length)head=head.slice(end(last(q)));
  const cuts=[0,...STEP.all(head).map(end)],from=sure?[cuts[0],...cuts.slice(-2)]:cuts.slice(-3),o=[];
  for(const i of uniq(from).sort((a,b)=>a-b)){const j=off(head.slice(i),' ,.;:');if(j.length>2&&j.length<120&&/^["“‘(]?[A-Z]/.test(j)&&!o.some(c=>c.journal===j))o.push({journal:j,volume:left[0]||null,issue:left[1]||null,page:pg?pg[1]:null,year:y,second:true})}
  return o}
/** Which of those names is a journal? The longest that is one, whole. null: no answer, so nobody can say. */
async function second(raw,tried){for(const c of reads(raw)){if(c.journal===tried)continue;const j=await journal(c.journal);if(j===null)return null;if(j&&j.sure>=.94)return[c,j]}return null}
/** Words left over between the study's title and the journal's name may belong to that name: "Nature reviews. Neuroscience" is not the journal Neuroscience. Returns the longer name, to be asked about first, and whether those words can only belong to it: then the shorter name proves nothing. */
export function wider(raw,name){
  const r=NOLINK0.sub('',raw),k=r.lastIndexOf(name);if(k<1)return null;
  const t=titleof(raw),b=r.slice(0,k),at=t?b.indexOf(t):-1,q=STEP.all(b.replace(/[\s.,;:]+$/,'')).map(end),done=at>=0&&/\p{L}{2}/u.test(b.slice(at+t.length)),from=done?at+t.length:q.length?last(q):0,gap=r.slice(from,k),lead=/^[\s.,;:?!”"’]*/.exec(gap)[0].length,w=gap.slice(lead);if(from<=at)return null;   // only the title itself stands before the name
  return/^[A-ZÀ-Ý]/.test(w)&&/[A-Za-zÀ-ÿ]{2}/.test(w)&&!/[\d“”"()]/.test(w)&&w.length<120?[r.slice(from+lead,k+name.length),done?!/^[?!]/.test(gap):at<0&&split(w).length<5]:null}   // after a question mark the words left over are the title's second half
const FIELDS='DOI,title,volume,issue,page,author,issued',num=s=>s===undefined||s===null||s===''?'None':String(s);
/** Everything a journal printed from the year before to the year after, and how many pieces that is. A list is only given when it is whole. */
async function printed(issn,y,held={}){
  let o=[],n=null;
  for(let p=1;p<26;p++){
    const[s,b]=await get(`https://api.openalex.org/works?per-page=200&page=${p}&select=doi,title,biblio&filter=primary_location.source.issn:${issn},publication_year:${y-1}-${y+1}`);if(s!==200){o=[];break}
    const m=JSON.parse(b);n=m.meta.count;for(const i of m.results){const g=i.biblio||{};o.push({title:[i.title||''],volume:g.volume,issue:g.issue,page:`${num(g.first_page)}-${g.last_page||num(g.first_page)}`,DOI:(i.doi||'').replace('https://doi.org/','')})}
    if(n<30||n>5000||m.results.length<200)break}
  if(n&&n>=30&&o.length>=.98*n)return[o,n];
  o=[];let cur='*';n=sum([y-1,y,y+1].map(k=>held[k]||0));if(n>3200)return[[],n];                // the journal's yearly counts already say it is too large to list
  for(;;){
    const[s,b]=await get(`https://api.crossref.org/journals/${issn}/works?rows=700&cursor=${quote(cur)}&filter=from-pub-date:${y-1},until-pub-date:${y+1}&select=${FIELDS}`);if(s!==200)return[null,null];
    const m=JSON.parse(b).message;n=m['total-results'];o=o.concat(m.items);cur=m['next-cursor'];if(n>2800)return[[],n];if(m.items.length<700||o.length>=n)return o.length>=.98*n?[o,n]:[[],n]}}
/** Ask one journal's own records. */
async function within(issn,q){const[s,b]=await get(`https://api.crossref.org/journals/${issn}/works?rows=40&select=${FIELDS}&${q}`);return s===200?JSON.parse(b).message.items:null}
const SPAN=re(r_`(\d+)\s*[-–]\s*(\d+)$`);
/** The pages an article runs over. 885-91 is 885 to 891. */
function span(x){const g=SPAN.match(strip(String(x.page||'')));if(!g)return null;const a=+g[1],z=+g[2];return[a,z>=a?z:+(String(a).slice(0,-String(z).length)+String(z))]}
/** Do these articles follow each other through one run of pages? Where every issue starts again at page 1, a page number alone proves nothing. */
function runs(l){const S=l.map(span).filter(Boolean).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);let k=0;for(let i=1;i<S.length;i++)if(S[i][0]<S[i-1][1])k++;return S.length>2&&k<=.05*S.length}
const surnames=raw=>uniq(who(raw,true).filter(a=>norm(a)).map(a=>last(norm(a).split(' '))));
/** Has none of the printed authors a piece in this journal in those years? null when that can't be said. */
async function nobody(issn,raw,y,A){
  const N=surnames(raw);if(!N.length||N.some(a=>a.length<3))return null;
  if(!A.length||count(A,x=>(x.author||[]).length)<.8*A.length){A=await within(issn,`filter=from-pub-date:${y-1},until-pub-date:${y+1}&query.author=${quote([...N].sort().slice(0,6).join(' '))}`);if(A===null)return null}
  const S=new Set(A.flatMap(x=>(x.author||[]).flatMap(a=>split(norm(a.family||a.name||'')))));
  return!N.some(n=>S.has(n)||[...S].some(s=>Math.abs(n.length-s.length)<2&&ratio(n,s)>=.85))}
/** Two separate facts: the link, the place in the journal, the journal's own record. In a journal without page ranges the authors stand in for the place.
    Many journals can share a name of one word ("Insight"). There everything the journal says counts as one fact: it may be the wrong journal. */
export function enough(F,j){
  const place='page'in F||'end'in F||'volume'in F,l='list'in F,k='link'in F;
  if(j&&split(norm(j.printed)).filter(w=>w!=='the').length<2)return k&&(place||l);
  return k+place+l+(l&&'nobody'in F)>=2}
/** A wrong year puts a real study outside the years that were read. So the journal is asked for the title in any year too. */
async function anyyear(j,raw,fit){
  const t=titleof(raw);if(!t)return null;const N=surnames(raw);
  const L=await within(j.issn,'query.bibliographic='+quote(clip(t+' '+[...N].sort().slice(0,3).join(' '),300)));if(!L)return false;                 // no answer
  for(const x of L){
    const k=one0(x.title),s=await fit(k,x),S=new Set((x.author||[]).flatMap(a=>split(norm(a.family||'')))),both=N.filter(n=>S.has(n)).length;
    if(s>=.9&&(words(k)>=5||both)||s>=.6&&words(k)>=5&&N.length&&both>=Math.min(2,N.length))return[x,s]}
  return null}
/** Is one of this article's authors named in the source? names: the source's words without its title and journal, so "Row" is not found in "borrowed". null: its record did not answer, so nobody can say. */
async function same(x,names){
  if(!('author'in x)){const d=x.DOI?await bydoi(x.DOI):false;if(d===null)return null;x.author=((d||{}).authors||[]).map(a=>({family:a}))}
  return!(x.author||[]).length||x.author.slice(0,6).some(w=>norm(w.family).length>2&&names.includes(` ${norm(w.family)} `))}
/** How much of this piece's title is printed in the source? One much shorter than the title printed ("Discussion") only counts when its author is printed too. */
async function fits(t,x,text,names,size,quiet){
  const s=inside(t,text);if(s<.6||sq(t).length>=.6*size)return s;if(!x.DOI)return Math.min(s,.75);   // no record to ask for its author: not the study, and nothing against the source either
  const k=await same(x,names);if(k===null){quiet.on=true;return Math.min(s,.75)}                      // no answer: the same
  return k&&(x.author||[]).length?s:0}                                                                 // a heading has no author on record
const NUMS=re(r_`\d+$`),VOLS=re(r_`\d{1,4}$`);
export async function facts(v,every){
  const F={},st=v.doi_state,raw=v.raw;
  if(st==='belongs to something else'&&(v.doi_hit.inside||0)<.6)F.link=`The link opens a different work: "${v.doi_hit.title}"`;
  if(st==='does not exist')F.link='The link does not exist';
  let c=cite(raw),j=c&&c.year?await journal(c.journal):false;
  if(j===false){const z=await second(raw,c?.journal);if(z)[c,j]=z}   // the usual ways gave no journal: read it the second way
  if(!j)return[F,c,null];const y=c.year;
  for(const i of[...SHUT.all(c.journal),...STEP.all(c.journal)].map(end).sort((a,b)=>b-a)){const n=c.journal.slice(i);if(samename(n,j.title)>=j.sure){c={...c,journal:n};break}}   // the end of the title can be stuck to the journal: Adults’ Quality of Life’, Canadian Journal on Aging
  const w=wider(raw,c.journal);if(w){const z=await journal(w[0]);if(z===null||!z&&w[1])return[F,c,null];if(z){c={...c,journal:w[0]};j=z}}
  let[A,n]=await printed(j.issn,y,j.years),whole=!!(A||[]).length;
  if(!whole&&n&&n>=30){const t=titleof(raw);A=t?await within(j.issn,'query.bibliographic='+quote(clip(t,250))):null}   // too large to list: ask its records for this title, any year
  if(!(A||[]).length)return[F,c,{...j,n:0}];
  net.listed?.();const own=new Set([j.title,c.journal].flatMap(z=>[norm(z),nothe(norm(z))]));A=A.filter(x=>!own.has(norm(one0(x.title))));if(!A.length)return[F,c,{...j,n:0}];   // the journal's own record is not an article
  const at=raw.lastIndexOf(c.journal),text=at<0?raw:raw.slice(0,at)+' '+raw.slice(at+c.journal.length),title=titleof(raw)||'',names=` ${norm(text.replace(title,' '))} `,size=sq(title).length,quiet={on:false},fit=(t,x)=>fits(t,x,text,names,size,quiet);
  let T=A.map(x=>[one0(x.title),x]);const G=grams(text);let N=T.filter(t=>could(t[0],G));if(!N.length)N=T.slice(0,1);
  let bi=-1,top;for(const t of N){const s=await fit(...t);if(s>bi){bi=s;top=t}}if(whole)n=A.length;
  const info={name:j.title,printed:c.journal,n,best:top[0],best_inside:bi,more:{}},more=info.more,name=unescape(j.title);
  if(n>=30&&bi<.75)F.list=`Not among the ${n} pieces ${j.title} printed from ${y-1} to ${y+1}`;
  if(bi>=.9){const k=split(norm(top[0])).length>=5||await same(top[1],names);if(k)info.there=top[1];else if(k===null)quiet.on=true}   // a short title ("Book reviews") needs its author too
  const q=NUMS.match(c.page||'')?+c.page:null,past=y<new Date().getFullYear(),V_=x=>String(x.volume||'');
  if(q!==null&&whole&&'list'in F&&past&&!info.there){                                              // an issue can hold articles that went online up to four years before it was printed
    const B=((await printed(j.issn,y-3,j.years))[0]||[]).filter(x=>V_(x)===c.volume),U=B.map(x=>[one0(x.title),x]);A=A.concat(B);T=T.concat(U);
    for(const[t,x]of U){const s=await fit(t,x);if(s>=.75)delete F.list;if(s>=.9){info.there=x;break}}}
  if(q!==null){
    const here=x=>String(x.volume)===c.volume&&(!c.issue||!x.issue||String(x.issue)===c.issue),P=T.filter(t=>here(t[1])),steady=runs(P.map(t=>t[1])),first=t=>span(t[1])?.[0]===q;let hold=false;
    if(!info.there&&(q>1||steady))for(const[,x]of P.filter(first)){const k=await same(x,names);     // where every article starts at page 1, the page says nothing
      if(k&&(x.author||[]).length){info.there=x;hold=true;break}                                    // it starts on that very page and names the same author: same article, another title
      if(k!==false)hold=true;if(k===null)quiet.on=true}                                             // no answer, or no author on record: neither for nor against the source
    if(steady&&!hold)for(const[t,x]of[...P.filter(first),...P.filter(t=>!first(t))]){const g=span(x);if(g&&g[0]<=q&&q<=g[1]&&await fit(t,x)<.6){F.page=`Page ${q} of that volume is inside "${t}" (pages ${g[0]} to ${g[1]})`;break}}}
  if(info.there)info.title_fits=await fit(one0(info.there.title),info.there)>=.75;
  else if('list'in F&&!every){const z=await anyyear(j,raw,fit);if(z===false)return[F,c,{...info,silent:true}];if(z){info.there=z[0];info.title_fits=z[1]>=.9}}
  if(quiet.on&&!info.there&&!every)return[F,c,{...info,silent:true}];                              // one of these pieces may be the study, and its record did not answer
  if(!every&&(!('list'in F)||info.there))return[F,c,info];
  const V=A.filter(x=>V_(x)===c.volume),S=V.map(span).filter(Boolean),W=A.filter(x=>VOLS.match(V_(x))).map(x=>parseInt(x.volume,10));
  if(whole&&past&&!('page'in F)&&!c.second){                    // the second reader may have the wrong journal or number, and then these two would count one mistake twice
    const lo=Math.min(...W),hi=Math.max(...W);
    if(!V.length&&j.sure>=.94&&W.length&&n>=30&&W.length>=.9*A.length&&hi-lo<=12){F.volume=`The journal printed no volume ${c.volume} from ${y-1} to ${y+1}`;more.volume={volume:c.volume,volumes:[lo,hi],journal:name,years:[y-1,y+1]}}
    const stop=Math.max(...S.map(s=>s[1]));if(q&&runs(V)&&V.length>=20&&S.length>=.8*V.length&&q>stop+20){F.end=`Page ${q} is past the end of volume ${c.volume}`;more.end={page:q,volume:c.volume,last:stop}}}
  const numbered=whole?S.length<=.2*V.length&&V.length>=10:count(A,x=>span(x))<=.2*A.length&&A.length>=10;
  if(past&&!c.second&&numbered&&j.sure>=.94&&await nobody(j.issn,raw,y,whole?A:[])){F.nobody=`None of the authors printed has a piece in that journal from ${y-1} to ${y+1}`;more.nobody={journal:name,years:[y-1,y+1]}}
  return[F,c,info]}

/* ---------- which real study was probably meant? ---------- */
const COMMON=new Set('the a an of and in on for with to from by at as is are its their among between using use study review systematic journal research analysis overview'.split(' '));
const key=s=>new Set(split(norm(s)).filter(w=>w.length>3&&!COMMON.has(w)).map(w=>w.slice(0,6)));
const LEAD=[re(r_`\s*((?:(?:de|van|von|der|den|del|della|di|da|dos|du|la|le|ter|ten|el|al|bin|ibn)[ -]){0,3}[A-ZÀ-Ý][\w'’\-]+(?:[ -][A-ZÀ-Ý][\w'’\-]+)?)\s[A-Z]{1,3}[,.]`),re(r_`\s*((?:(?:de|van|von|der|den|del|della|di|da|dos|du|la|le|ter|ten|el|al|bin|ibn)[ -]){0,3}[^\W\d_][\w'’\-]+(?:\s[^\W\d_][\w'’\-]+)?),`),re(r_`\s*(?:[A-Z]\.\s?)+\s*([^\W\d_][\w'’\-]+)`),re(r_`\s*([^\W\d_][\w'’\-]+)\s[A-Z]{1,3}[,.]`)],SECOND=re(r_`,\s*(?:&|and)?\s*(?:[A-Z]\.\s?)*([^\W\d_][\w'’\-]{2,})(?=,|\s+and\b|\s*“)`),NOTSUBJECT=re(r_`https?://\S+|\d+`);
export const lead=raw=>{for(const p of LEAD){const m=p.match(raw);if(m)return m[1]}return null};
/** Same lead surname, same year, same subject. Shown as "likely", with the link, for a person to confirm. */
async function meant(raw){
  const a=lead(raw),y=year(raw);if(!a||!y)return[];
  const q0=raw.indexOf('“'),body=NOTSUBJECT.sub('',q0>=0?raw.slice(q0):raw.slice(raw.indexOf(String(y))+5)),k=key(body);let own=key(titleof(raw)||'');if(!own.size)own=k;   // engineering styles print the year last. own: the words of the title, not of the journal's name
  const second=SECOND.search(raw.slice(raw.indexOf(a)+a.length,160)),o=new Map,sur=s=>last(norm(s).split(' ')),top=()=>[...o.values()].sort((x,z)=>z.score-x.score).slice(0,2);
  const weigh=i=>{
    const au=i.authors;if(!au.length||!norm(au[0])||sur(a)!==sur(au[0]))return;
    const T=key(i.title),hit=[...T].filter(w=>k.has(w));if(!hit.some(w=>own.has(w)))return;          // it only shares words with the journal's name
    const sc=hit.length/Math.max(3,T.size)+(second&&au.filter(z=>norm(z)).map(sur).includes(sur(second[1]))?.35:0)+(i.year===y?.1:0);
    if(sc>=.4)o.set(i.link.toLowerCase(),{score:Number(sc.toFixed(2)),title:i.title,authors:au.slice(0,6),journal:i.journal,year:i.year,link:i.link})};
  const W=uniq(split(norm(body)).filter(w=>k.has(w.slice(0,6)))).slice(0,9),sure=()=>[...o.values()].some(x=>x.score>=.65);
  let[s,b]=await get(`${EPMC}pageSize=50&query=${quote(`AUTH:"${a}" AND PUB_YEAR:[${y-1} TO ${y+1}] AND TITLE:(${W.map(w=>`"${w}"`).join(' OR ')})`)}`);
  if(s===200)for(const i of hits(b)||[])weigh({...i,year:+(i.year||0),link:i.doi?'https://doi.org/'+i.doi:i.link});if(sure())return top();
  [s,b]=await get(`https://api.openalex.org/works?per-page=50&select=${WORKS}&filter=raw_author_name.search:${quote(norm(a))},publication_year:${y-1}-${y+1},title.search:${quote('('+W.join(' OR ')+')')}`);
  if(s===200)JSON.parse(b).results.forEach(i=>weigh(shape(i)));if(sure())return top();
  for(const q of[W.join(' '),second?second[1]:'']){
    [s,b]=await get(`https://api.crossref.org/works?rows=12&select=DOI,title,author,container-title,issued&filter=from-pub-date:${y-1},until-pub-date:${y+1}&query.author=${quote(a)}&query.bibliographic=${quote(q||[...k].slice(0,6).join(' '))}`);if(s!==200)continue;
    for(const i of JSON.parse(b).message.items)weigh({title:one0(i.title),authors:(i.author||[]).map(x=>x.family||''),journal:one0(i['container-title']),year:yearof(i),link:'https://doi.org/'+i.DOI})}
  return top()}

/* ---------- finding the source list in a report ---------- */
const HEAD=re(r_`^\s*(?:\d+(?:\.\d+)*\.?\s+|[A-Z]\.\s+|appendix [a-z0-9]+\W+|annex [a-z0-9]+\W+)?(references?(?: cited| list)?|bibliograph(?:y|ies)|works cited|literature cited|end ?notes?|notes|footnotes?|sources|reference materials?|selected bibliography|citations|list of (?:references|sources|works cited))\s*:?\s*$`,'i');
const STOP=re(r_`^\s*(?:appendix|annex|glossary|about the authors?|acknowledge?ments?|tables?|figures?)\b.{0,60}$`,'i'),NUM=re(r_`^\s*[\[(]?(\d{1,3})[\]).]?\s+(?=[\"“‘'A-Z])`);
// "de Geus, E. Q." or "van Dijk J," opens a source only when the line above it is finished; inside a list of authors it does not
const LOW=re(r_`^\s*(?:(?:de|van|von|der|den|del|della|di|da|dos|du|la|le|ter|ten|el|al|bin|ibn)[ -]){1,3}[A-ZÀ-Ý][\w'’À-ÿ-]+(?:[ -][A-ZÀ-Ý][\w'’À-ÿ-]+)?(?:,\s+[A-ZÀ-Ý](?:\.|[a-z]+)| [A-Z]{1,3}(?:, |\.))`),DONE=re(r_`(?:(?:https?://|10\.\d{4,9}/)\S*[^\s-]|\d\.?|(?:[a-z)\]”\"’]|[A-Z]{2})\.)$`);
const AUT=re(r_`^\s*(?:[A-ZÀ-Ý][\w'’À-ÿ-]+ [A-Z]{1,3}, [A-ZÀ-Ý][\w'’À-ÿ-]+ [A-Z]{1,3}[,.]|[A-ZÀ-Ý][^\n]{3,90}?\(n\.?d\.?[^)]{0,3}\)|[A-ZÀ-Ý][\w'’À-ÿ-]+(?:[ -][A-ZÀ-Ý][\w'’À-ÿ-]+){0,3},\s+[A-ZÀ-Ý](?:\.|[a-z]+)|[A-ZÀ-Ý][^\n]{3,90}?\(?(?:19|20)\d\d[a-z]?\)?[.,])`);
const ART=re(r_`(?:\b\d{1,4}\s*\(\s*\d{1,3}[^)]{0,14}\)\s*[,:;.]?\s*(?:pp?\.?\s*)?[A-Za-z]?\d+)|(?:\bvol(?:ume)?\.?\s*\d+)|(?:\b\d{1,4}\s*:\s*[A-Za-z]?\d+\s*[–-]\s*\d+)|(?:\b(?!(?:19|20)\d\d,)\d{1,4},\s*(?:no\.?\s*\d+,?\s*)?(?:pp?\.?\s*)?\d+\s*[–-]\s*\d+)|(?:\b\d{1,4}\s*\(\d{1,3}(?:\s*[–/-]\s*\d{1,3})?\)\s*[.,;]?\s*(?:$|https?:|doi|retrieved))|(?:,\s*\d{1,4},\s*(?:article\s*)?(?:e\d{2,8}|\d{5,8})\b)|(?:\b\d{1,4}\s*:\s*[A-Za-z]\d+\s*[–-]\s*[A-Za-z]?\d+)`,'i');
// the shorter ways a journal is cited: its name with only a volume, a volume and one number, or only the pages
const PLAIN=re(r_`\bJournal (?:of|for|on) [A-Z]|\bNew England Journal\b|\bAnnals of [A-Z]|\bFrontiers in [A-Z]|[.?!”\"’]\s*[A-Z][^.?!”\"\d]{3,90}[a-z],\s*(?!(?:19|20)\d\d\b)\d{1,4}(?:,\s*(?:Article\s*)?[A-Za-z]?\d+)?\.?\s*$|[.?!”\"’]\s*[A-Z][^.?!”\"\d]{3,90}[a-z],\s*\d{2,5}\s*[–-]\s*\d{2,5}\.?\s*$|,[”\"’]\s*(?:The )?[A-Z][^.”\"\d]{3,70},\s*pp?\.\s*\d+\s*[–-]\s*\d+`);
const DOI=re(r_`10\.\d{4,9}/[^\s\"<>”’]+`),A1=re(r_`(?:working|discussion) paper|\btech(?:nical|\.) rep|\breport no\b`,'i'),A2=re(r_`\bJournal\b|\bQuarterly\b|\bReview\b(?! of)|\bvol\.? ?\d+, no\.? ?\d`),A3=re(r_`\s*(?:https?://|www\.)\S*|\s*doi:?\s*$`,'i'),A4=re(r_`[.,”\"’]\s*In:?\s+(?:[A-Z]\.|[A-Z][\w'’-]+,? [A-Z]\.|Proceedings)|\((?:pp?|pages)\.? ?\d|\bAct\b|\bc\. ?\d|[Ww]orking [Pp]aper|\beds?\.`);
export function article(raw){let b=DOI.sub('',raw);if(A1.test(b)&&!A2.test(b))return false;if(ART.test(b)||LAWTAIL.test(b))return true;b=A3.sub('',b);return PLAIN.test(b)&&!A4.test(b)}   // numbered like a journal, but it is a report
const PAGE=re(r_`(\[\[page \d+\]\])`),PAGEN=re(r_`\[\[page (\d+)\]\]`),hash=l=>strip(l).replace(/\d+/g,'#'),YEAR=re(r_`\b(?:1[89]|20)\d\d[a-z]?\b`),FOLIO=re(r_`\s*(?:page\s*)?\d{1,4}\s*(?:\|.*|of \d+)?`,'i');
/** The report without its running titles: a line near the top or bottom that repeats on a quarter of the pages. */
function bare(t){
  const P=PAGE.split(t),C=new Map;let n=0;
  for(let i=2;i<P.length;i+=2){n++;const l=splitlines(P[i]).filter(x=>strip(x));for(const e of new Set([...l.slice(0,3),...l.slice(-3)].filter(x=>x.replace(/[^A-Za-z]/g,'').length>3).map(hash)))C.set(e,(C.get(e)||0)+1)}
  const run=new Set([...C].filter(([,k])=>k>=Math.max(3,.2*n)).map(x=>x[0]));if(!run.size)return t;
  for(let i=2;i<P.length;i+=2){const l=splitlines(P[i]),W=l.map((x,j)=>strip(x)?j:-1).filter(j=>j>=0),edge=new Set([...W.slice(0,3),...W.slice(-3)]);P[i]=l.filter((x,j)=>!(edge.has(j)&&run.has(hash(x)))).join('\n')+'\n'}
  return P.join('')}
function lines(t){const o=[];let pg=0;for(const l of splitlines(bare(t))){const m=PAGEN.search(l);if(m){pg=+m[1];continue}if(strip(l)&&!FOLIO.full(l))o.push([pg,strip(l)])}return o}
const G1=re(r_`[a-z]-$`),G2=re(r_`https?://\S*$`),G3=re(r_`(?:https?://|doi\.org/)\S*[./_=-]$`),G4=re(r_`\S+`);
const stick=(s,l)=>G1.test(s)&&islower(l.slice(0,1))&&!G2.test(s)?s.slice(0,-1)+l:G3.test(s)&&G4.match(l)?s+l:s+' '+l;
function glue(chunk){let s=chunk[0][1];for(const[,l]of chunk.slice(1))s=stick(s,l);return strip(squash(NUM.sub('',s)))}
// a line that surely opens a new source: a surname with initials, or a name followed by its year
const NEW=re(r_`\W*(?:[^\W\d_][\w'’-]+(?:[ -][^\W\d_][\w'’-]+){0,3},\s+[A-ZÀ-Ý](?:\.|[A-Z]?\b)|(?:[A-Z]\.[ -]?)+\s*[A-ZÀ-Ý]|[^\W\d_][\w'’-]+ [A-Z]{1,3}[,.])|[^“\".]{3,140}?[.,]?\s*\((?:(?:19|20)\d\d|n\.d)|[^“\".,]{3,90}\.\s*(?:19|20)\d\d[a-z]?\.`),OPENEND=re(r_`(?:,|&|;|\band|\b[A-Z]\.|\. ?\.)$`),MIDWORD=re(r_`[a-z]{2}$`);
/* The second splitter, for lists whose style the patterns above do not know. Every line is asked one thing: did the line before it end on purpose?
   A line that still had room for the next word was ended on purpose, so a new source may start there. The list is cut in the way that makes the most pieces look like one whole source.
   Then it is cut once more, now knowing how the sources of this very list begin. No citation style is named anywhere. */
const THIN=/[iljtfrI.,;:'’‘|!()\[\] ]/g,FAT=/[mwMW@—]/g,TALL=/\p{Lu}/gu,wide=s=>s.length-.44*(s.match(THIN)||[]).length+.6*(s.match(FAT)||[]).length+.35*(s.match(TALL)||[]).length;
const DATED=re(r_`^[^“\"\d]{3,140}?[.,]?\s*[(\[](?:(?:19|20)\d\d|n\.d)`),INSIDE=re(r_`^\s*(?:https?:|www\.|doi\b|10\.\d{4}|[a-z(\[&\d.,;:–-]|(?:Retrieved|Available|Accessed|In|Vol|No|Pp)\b)`),SMALLW=re(r_`^\s*(?:The|A|An|Ed|Eds|Edited)\b`),AGAIN=re(r_`^\s*(?:[—–_-]{2,}|—)`),YEARLED=re(r_`^\s*\((?:19|20)\d\d[a-z]?\)\s*[:.]`),INITIAL=re(r_`(?:\b[A-Z]\.|&|,)$`);
const HANG=re(r_`(?:[,&:(“‘–-]|\b(?:and|the|of|in|for|on|to|a|an|with|from|by|or|at|its|vol\.|no\.|pp?\.|eds?\.|In))$`),SHUTS=re(r_`(?:[.)”’]|\d)$`),LINKEND=re(r_`(?:https?://|10\.\d{4,9}/)\S*$`);
// how a source begins: Smith, J. | Smith, John | Smith JA, | J. Smith | John Smith, | “Title | anything else
const CN="[A-ZÀ-Ý][\\w'’-]+(?:[ -][A-ZÀ-Ý][\\w'’-]+)?",BEGIN=[`^\\W{0,2}${PA}${CN}, ?[A-ZÀ-Ý]\\.`,`^\\W{0,2}${PA}${CN}, [A-ZÀ-Ý][\\w'’-]`,`^\\W{0,2}${PA}${CN} [A-Z]{1,3}[,.]? `,`^\\W{0,2}(?:[A-ZÀ-Ý]\\.[ -]?)+ ?${PA}${CN}`,`^\\W{0,2}[A-ZÀ-Ý][\\w'’-]+ (?:[A-ZÀ-Ý]\\.? ?)*${PA}${CN}(?:,|\\.| and | & )`,'^[“\"‘]'].map(p=>re(p)),begins=l=>{const i=BEGIN.findIndex(p=>p.match(l));return i<0?6:i};
const ARTS=s=>{let n=0,e=-99,at=1e9;for(const m of ART.all(s)){if(!n)at=m.index;if(m.index-e>18)n++;e=end(m)}return[n,at]};
function chain(S){
  const n=S.length,W=S.map(x=>wide(x[1])),by=new Map,most=w=>w.sort((a,b)=>a-b)[Math.floor(w.length*.96)],K=S.map(x=>begins(x[1])),L=[];
  S.forEach(([p,l],i)=>{L.push(LINKEND.test(l)||!!i&&L[i-1]&&!/\s/.test(l));if(LINK.test(l))return;if(!by.has(p))by.set(p,[]);by.get(p).push(W[i])});
  const any=[...by.values()].flat(),all=any.length?most(any):most([...W]),full=new Map([...by].map(([p,w])=>[p,w.length>9?most(w):all]));   // how much a full line of this page holds. Links are left out: they run over the edge
  const open=S.map(([p,l],i)=>{                                 // how much speaks for a new source at this line
    if(!i)return 2;const[pp,b]=S[i-1],w=full.get(pp)??all,room=(w-W[i-1]-wide(' '+l.split(/\s/)[0]))/w,low=LOW.match(l);
    let s=room>.12?3:room>.05?1.5:room>0?0:L[i-1]?.5:-1.2;
    if(/[”"]$/.test(b))s-=1.5;else if(SHUTS.test(b)||L[i-1])s+=.8;else if(HANG.test(b))s-=4;else s-=2;
    if(AGAIN.match(l))s+=2;else if(YEARLED.match(l))s-=INITIAL.test(b)?4:0;else if(INSIDE.test(l)&&!low)s-=4;else if(DATED.match(l))s+=2.4;else if(low||NEW.match(l)||AUT.match(l))s+=1.6;else if(SMALLW.test(l))s-=1;else if(K[i]<6)s+=.4;
    return s});
  const like=[];                                                // how much a piece looks like one whole source
  for(let i=0;i<n;i++){let s='';for(let j=i+1;j<=n&&j-i<=22;j++){
    s=s?stick(s,S[j-1][1]):S[i][1];const k=LINK.sub('',s);if(s.length>1400&&j>i+1)break;
    const y=new Set(YEAR.all(k).map(m=>m[0].slice(0,4))).size,[a,at]=ARTS(k),d=new Set(DOI.all(s).map(m=>m[0])).size;
    (like[j-1]??=[])[j-1-i]=-.5+(y===1?1.5:y===2?.8:y?-.5:/n\.d\.|in press|forthcoming/i.test(k)?1:-2.5)+(a===1?1:a>1?-3*(a-1):0)-(d>1?4*(d-1):0)-(K[i]>5&&at<70?2.5:0)-(s.split('“').length!==s.split('”').length||s.split('"').length%2===0?2.5:0)-(s.length<45?2:s.length>800?2:0)}}
  const cut=own=>{const B=Array(n+1).fill(-1e9),from=Array(n+1).fill(-1),at=[];B[0]=0;
    for(let j=1;j<=n;j++)like[j-1].forEach((v,x)=>{const i=j-1-x,z=B[i]+v+open[i]+own[K[i]];if(z>B[j]){B[j]=z;from[j]=i}});
    for(let j=n;j>0;j=from[j])at.unshift(from[j]);return at};
  let at=cut(Array(7).fill(0));if(at.length<6)return at;
  for(let k=0;k<2;k++){const c=Array(7).fill(0);for(const i of at)c[K[i]]+=1/at.length;at=cut(c.map(q=>q>=.4?1:q<.2?-10*(.2-q):0))}
  return at}
const BRACKET=re(r_`[(\[](?:(?:19|20)\d\d|n\.d)`);
/** Does this piece look like one whole source? A row of a table and a line of ordinary words do not. own: this list's sources mostly begin in no known way. */
function fine(s,own){const k=LINK.sub('',s),d=(k.match(/\d/g)||[]).length;
  return s.length>40&&s.length<900&&d<.3*k.length&&(YEAR.test(k)||k.includes('n.d.'))&&ARTS(k)[0]<2&&!STOP.match(s)&&(begins(s)<6||!!LOW.match(s)||!!AGAIN.match(s)||!INSIDE.test(s)&&(own||BRACKET.test(s)||LINK.test(s)))}
/** The pieces of the list, and the line where it ends: past it come an appendix, tables, ordinary words, and most pieces no longer look like a source. null when this is no list, or today's way cuts it better. */
function whole(S,weak){
  const at=chain(S),P=at.map((a,x)=>S.slice(a,at[x+1]??S.length)),T=P.map(glue),own=T.length>5&&count(T.slice(0,30),s=>begins(s)>5)>=.5*Math.min(30,T.length);
  let v=0,top=0,to=0,good=0,G=0;T.forEach((s,x)=>{const f=fine(s,own);v+=f?1:-2;G+=f;if(v>top){top=v;to=x+1;good=G}});
  if(!(good>=4&&good>=(weak?.9:.7)*to||good>1&&good===P.length))return null;
  const stop=at[to]??S.length,old=listed(S.slice(0,stop),1,9)[0],was=count(old,r=>fine(r.raw,own));
  return 2*was-old.length>2*good-to+Math.max(1,.04*to)?null:[P.slice(0,to),stop]}
/** One source list, from under its heading to the next heading. Numbered, or one entry per author line. */
function listed(S,exp0,again,weak){
  let exp=1;const starts=[];S.forEach(([,l],i)=>{const m=NUM.match(l);if(!m)return;const n=+m[1];if(exp<=n&&n<=exp+2||!starts.length&&exp0>1&&(n===exp0||n===exp0+1)){starts.push(i);exp=n+1}});
  const A=[];S.forEach(([,l],i)=>{if(AUT.match(l)||LOW.match(l)&&(!i||DONE.test(S[i-1][1])))A.push(i)});
  const use=starts.length>=5&&starts.length>=.25*count(S.slice(0,last(starts)+1),([,l])=>YEAR.test(l))||starts.length>=2&&starts[0]<=1&&starts.length>=A.length*.5?starts:A;if(use===A)exp=1;
  if(use===A&&!(again>3)&&S.length>3){                             // no numbers to go by: cut it by its own evidence. What follows the list is read the old way
    const h=S.findIndex(([,l],i)=>i>2&&STOP.match(l)&&!YEAR.test(l)&&SHUTS.test(S[i-1][1])),w=whole(S.slice(0,h>0?Math.min(h,3000):3000),weak);if(w){const R=[];for(const c of w[0]){const s=glue(c);if(s.length>30&&s.length<1400&&(YEAR.test(s)||s.includes('n.d.')))R.push({page:c[0][0],raw:s,num:null})}
      return[w[1]<S.length?[...R,...listed(S.slice(w[1]),1,w[1]<2900?9:(again||0)+1,weak)[0]]:R,1]}}

  const out=[],ends=[...use.slice(1),Math.min(S.length,(use.length?last(use):0)+7)];let carry=null;
  use.forEach((a,x)=>{
    const b=ends[x];let chunk=S.slice(a,b).slice(0,14);const k=chunk.findIndex(([,l],i)=>i&&STOP.match(l));if(k>0)chunk=chunk.slice(0,k);
    let s=glue(chunk),p=chunk[0][0];const nm=use===starts?NUM.match(chunk[0][1]):null;if(carry){s=carry[1]+' '+s;p=carry[0];carry=null}
    // a long author list can run over a line that itself looks like a new entry: keep its start and join it on
    if(use===A&&!YEAR.test(LINK.sub('',s))&&s.length<700&&(OPENEND.test(s)||NEW.match(s)&&MIDWORD.test(s)&&b<S.length&&!NEW.match(S[b][1]))){carry=[p,s];return}
    if(s.length>30&&s.length<1400&&(YEAR.test(s)||s.includes('n.d.')))out.push({page:p,raw:s,num:nm&&+nm[1]})});
  return[out,exp]}
const FN=re(r_`\s*[\[(]?(\d{1,3})[\]).]?\s+(?=[\"“‘'A-ZÀ-Ý])`),DOTS=re(r_`\.{5}`),SEMI=re(r_`;\s+(?=[A-Z][\w'’-]+,? [A-Z]\.)`);
/** Sources printed at the foot of each page. Numbers must run 1, 2, 3 through the report, or start again on a page. */
function footnotes(t){
  const out=[],P=PAGEN.split(t).slice(1);let exp=1;
  for(let z=0;z+1<P.length;z+=2){
    const p=+P[z],l=splitlines(P[z+1]).map(strip).filter(Boolean);let at=[],e=exp;
    l.forEach((s,i)=>{const m=FN.match(s),n=m?+m[1]:0;if(m&&s.length>14&&!DOTS.test(s)&&(e<=n&&n<=e+1||n===1&&!at.length)){at.push(i);e=n+1}});
    while(at.length>1&&at[0]<.25*l.length)at=at.slice(1);                                         // footnotes sit together at the end of a page
    at.forEach((a,x)=>{const s=glue(l.slice(a,at[x+1]??l.length).slice(0,9).map(q=>[p,q]));for(const q of SEMI.split(s))if(q.length>30&&q.length<900&&YEAR.test(q))out.push({page:p,raw:strip(q)})});
    if(at.length)exp=e}
  return out}
const WEAK=re(r_`^\s*(?:[\dA-Z.]+\s+)?(?:end ?notes?|notes|footnotes?|sources|citations)\s*:?\s*$`,'i'),DOIGAP=re(r_`(doi\.org/|doi:?\s*)\s+`,'i');
const linkin=raw=>{const d=DOI.search(DOIGAP.sub('$1',raw));return d?roff(d[0],'.,;)]'):null};
/** A source list is a run of full pages. Single lines on later pages belong to an appendix that follows it. */
function together(got){const C=new Map;for(const r of got)C.set(r.page,(C.get(r.page)||0)+1);const full=[...C].filter(([,n])=>n>=5).map(x=>x[0]);if(!full.length)return got;let e=Math.min(...full);for(const p of[...C.keys()].sort((a,b)=>a-b))if(p>e&&C.get(p)>=5&&p<=e+3)e=p;return got.filter(r=>r.page<=e+1)}
function sources(t){
  const l=lines(t),end_=Math.max(0,...uniq(l.map(x=>x[0]))),heads=[];l.forEach(([p,s],i)=>{if(HEAD.match(s)&&(p>1||end_<=3))heads.push(i)});
  let out=[],exp=1,where='list';const seen=new Set,to=heads.map((h,i)=>heads[i+1]??l.length),firm=Math.max(0,...heads.map((h,i)=>WEAK.match(l[h][1])?0:listed(l.slice(h+1,to[i]),1)[0].length));
  heads.forEach((h,i)=>{
    let got;[got,exp]=listed(l.slice(h+1,to[i]),exp,0,!!WEAK.match(l[h][1]));got=together(got);if(got.length<2&&!out.length)return;
    if(WEAK.match(l[h][1])&&firm>=8&&got.length&&got.length<3*(last(got).page-got[0].page+1)&&last(got).page>got[0].page)return;   // "Notes" inside the report's own text, not a source list
    for(const r of got)if(!seen.has(r.raw)){seen.add(r.raw);out.push(r)}});
  if(out.length<2||!out.some(r=>ART.test(r.raw)||DOI.test(r.raw))){const f=footnotes(t);if(f.length>=2&&(!out.length||count(f,r=>ART.test(r.raw))>0&&f.length>out.length)){out=f;where='foot'}}
  for(const r of out){r.doi=linkin(r.raw);r.article=article(r.raw);r.where=where}
  return out}
const J1=re(r_`https?://|www\.`),J2=re(r_`\b[Ii]n:?\s+(?:[A-Z]\.\s*)+$`),J3=re(r_`(?:[A-Za-z]{2,}|,|&)$`),J4=re(r_`(?:\b(?:the|of|and|in|for|on|to|a|an|with|from|by)|,|&)$`),J5=re(r_`https?://\S+(?:\s\S*\d\S*)?|10\.\d{4,9}/\S+`),J6=re(r_`\b(?:1[89]|20)\d\d[a-z]?\b|n\.d\.|in press|forthcoming`);
/** Is b the second half of a? The first half stops in mid sentence, and b does not open with an author or a body and its year. */
function tail(a,b){
  if(a.length+b.length>1400||DOI.test(a)||J1.test(a)||ART.test(a))return false;if(J2.test(a))return true;   // "In C." and then the editor's surname on the next line
  if(!(a.split('“').length>a.split('”').length)){if(!J3.test(strip(a)))return false;const y=YEAR.all(a);if(y.length&&end(last(y))>.7*a.length&&!J4.test(strip(a)))return false}   // words after a year near the end are a heading that got caught, not half a title
  return!NEW.match(b)}
/** A source with no year outside its link is the tail of the one before it, cut by a line end. */
function join(R){
  const o=[];for(const x of R){const p=last(o);
    if(p&&!J6.test(J5.sub('',x.raw))&&p.raw.length+x.raw.length<1400&&!DOI.test(p.raw)){p.raw+=' '+x.raw;p.doi=linkin(p.raw);p.article=article(p.raw)}
    else if(p&&x.where!=='foot'&&tail(p.raw,x.raw)){p.raw+=' '+x.raw;p.doi=x.doi;p.article=article(p.raw)}
    else o.push({...x})}
  return o}
/** The report's words without the lines that repeat on every page (running titles, page numbers). */
function plain(t){const Q=PAGEN.split(t).slice(1),P=[],C=new Map;for(let i=0;i+1<Q.length;i+=2)P.push([+Q[i],splitlines(Q[i+1])]);for(const[,l]of P)for(const k of new Set(l.filter(x=>strip(x)).map(hash)))C.set(k,(C.get(k)||0)+1);const m=Math.max(4,.25*P.length);return P.map(([p,l])=>[p,l.filter(x=>strip(x)&&C.get(hash(x))<m)])}
const LISTNO=re(r_`^\W{0,2}\d{1,3}[\]).]\s*`);
/** Word files and pasted lists keep one source to a paragraph, so nothing has to be guessed from line ends. */
function paragraphs(t,pasted){
  const l=splitlines(t.replaceAll('[[page 0]]','')).map(x=>strip(squash(x))).filter(Boolean);let H=[],top=[];l.forEach((x,i)=>{if(HEAD.match(x)&&!WEAK.match(x))H.push(i)});if(!H.length&&pasted)H=[-1];
  for(const h of H){const part=[];for(const x of l.slice(h+1)){if(HEAD.match(x)||STOP.match(x)&&!YEAR.test(x))break;part.push(x)}
    const N=part.filter(x=>x.length>30&&x.length<1400&&(YEAR.test(x)||DOI.test(x)||x.includes('n.d.')));if(N.length>=2&&N.length>=.6*count(part,x=>x.length>12)&&N.length>top.length)top=N}
  return top.map((q,i)=>{const raw=strip(LISTNO.sub('',q));return{page:2,raw,where:'list',num:i+1,doi:linkin(raw),article:article(raw)}})}
const GAP=re(r_`\n\s*\n`);
const CUT=re(r_`((?:https?://|10\.\d{4,9}/)\S*-)[ \t]*\n[ \t]*(?=\S*\d)(\S{4,})[ \t]*(?=\n(?!\s*\[\[page))`);   // a link broken at a hyphen: its second half alone on the next line is not a page number
export function entries(t,pasted){
  t=CUT.sub('$1$2',t);
  const word=t.includes('[[page 0]]'),body=t.replaceAll('[[page 0]]','');
  if(pasted&&GAP.test(strip(body))){                           // a blank line between the sources says where each one ends
    const G=GAP.split(strip(body)).map(q=>glue(splitlines(q).map(l=>[2,strip(l)]).filter(x=>x[1]))).filter(q=>q.length>30);
    if(G.length>2&&count(G,q=>q.length<1400&&YEAR.test(q)&&ARTS(LINK.sub('',q))[0]<2)>=.9*G.length)return G.map((raw,i)=>({page:null,raw,where:'list',num:i+1,doi:linkin(raw),article:article(raw)}))}
  const w=word?paragraphs(t,pasted):[];if(pasted&&w.length)return w.map(x=>({...x,page:null}));let r=sources(t.replaceAll('[[page 0]]','[[page 2]]'));
  if(word){if(w.length>=Math.max(1,r.length))return w.map(x=>({...x,page:null}))}
  if(pasted&&(!r.length||r[0].where==='foot')){const z=sources('[[page 2]]\nReferences\n'+body);if(z.length>=r.length)r=z}
  if(!r.length&&pasted)r=(GAP.test(strip(t))?GAP.split(body):body.split('\n')).filter(q=>strip(q).length>30).map(q=>{const raw=strip(squash(q)),d=DOI.search(raw);return{page:2,raw,doi:d?roff(d[0],'.,;)]'):null,article:article(raw)}});   // one source, or an unusual style: one entry a paragraph
  r=join(r);if(word)for(const x of r)x.page=null;return r}

const keyed=s=>s.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
/** The pages where part of the source list was not read as single sources: lines inside the list that ended up in no source, or two sources in one piece. A person has to look there. */
export function missed(t,R){
  if(!R.length||R.length>5e3||R[0].where!=='list'||!R[0].page)return[];
  const l=lines(CUT.sub('$1$2',t)),K=R.map(r=>[r.page,keyed(r.raw)]),kept=new Map,near=p=>{if(!kept.has(p))kept.set(p,K.filter(k=>k[0]<=p&&k[0]>=p-2).map(k=>k[1]).join('|'));return kept.get(p)},from=R[0].page,to=last(R).page+1,on=new Set,at=[];
  l.forEach(([p,s],i)=>{const k=keyed(NUM.sub('',s));if(p>=from&&p<=to&&k.length>11&&near(p).includes(k))at.push(i)});
  for(let x=0;x+1<at.length;x++){const run=l.slice(at[x]+1,at[x+1]).filter(([p,s])=>!near(p).includes(keyed(NUM.sub('',s))));if(!run.length)continue;
    const s=run.map(q=>q[1]).join(' '),k=LINK.sub('',s);if(s.length>60&&(ART.test(k)||DOI.test(s)||YEAR.test(k)&&(NEW.match(s)||AUT.match(s))))on.add(run[0][0])}
  if(at.length)for(const side of[l.slice(0,at[0]).reverse(),l.slice(last(at)+1)]){   // the list may open before the first source, or run on past the last one
    let two=[];for(const[p,s]of side){if(HEAD.match(s)||STOP.match(s)||p<from-1||p>to+1)break;if(ART.test(LINK.sub('',s))||DOI.test(s))two.push(p)}if(two.length>1)for(const p of two)on.add(p)}
  for(const r of R)if(ARTS(LINK.sub('',r.raw))[0]>1&&new Set(YEAR.all(LINK.sub('',r.raw)).map(m=>m[0].slice(0,4))).size>1||new Set(DOI.all(r.raw).map(m=>roff(m[0],'.,;)]').toLowerCase())).size>1)on.add(r.page);
  return[...on].sort((a,b)=>a-b)}

/* ---------- where does the report lean on it? ---------- */
const BR=re(r_`\[([\d\s,;–-]{1,60})\]`),BRN=re(r_`(\d{1,4})(?:\s*[–-]\s*(\d{1,4}))?`);
/** Every [77], [75, 77] or [75-78] in the text that points at source number 77. */
const cited=(s,n)=>BR.all(s).filter(m=>BRN.all(m[1]).some(x=>+x[1]<=n&&n<=+(x[2]||x[1])));
/** Does this report point at its sources by number? Only when a third of the list is pointed at that way and no number is used twice. */
function numbered(P,R,first){const N=R.map(r=>r.num).filter(Boolean),s=P.filter(([p])=>p<first).map(([,l])=>l.join(' ')).join(' ');if(!N.length||new Set(N).size<N.length||count(N,n=>cited(s,n).length)*3<N.length)for(const r of R)r.num=null}
let RUN={};
/** The report before its source list as one running text, and where each page starts in it. */
function running(P,first){
  if(RUN.P===P&&RUN.first===first)return RUN.out;const o=[],at=[];let n=0;
  for(const[p,L]of P){if(p>=first)break;at.push([n,p]);for(let l of L){l=strip(l).replace(/[ \t]/g,' ');if(o.length&&/[a-z]- \n?$/.test(last(o).slice(-3))&&islower(l.slice(0,1))){o[o.length-1]=last(o).slice(0,-1);n--}o.push(l+' ');n+=l.length+1}}   // a word split over two lines
  RUN={P,first,out:[o.join(''),at]};return RUN.out}
const SB=re(r_`(?<!al)(?<!e\.g)(?<!i\.e)[.?!][”\"’)]?\s+(?=[A-Z“\"])`),SE=re(r_`(?<!al)[.?!](?=\s+[A-Z“\"]|\s*$)`),TABLE=re(r_`\d%|\(20\d\d\)|\(19\d\d\)`);
/** The sentences that name its lead author and year, or its number. */
function uses(P,raw,first,n){
  const a=lead(raw),y=year(raw);if(!first||!n&&(!a||!y))return[];const[s,at]=running(P,first),o=[];
  let N=a&&y?re(escape(a)+r_`\b(?:[^.;()]{0,60}?|\s+et al\.?,?)\s*\(?`+y).all(s):[];if(!N.length&&n)N=cited(s,n);
  for(const m of N){
    const f=Math.max(0,m.index-900),i=f+Math.max(0,...SB.all(s.slice(f,m.index)).map(end)),z=end(m),e=SE.search(s.slice(z,z+500)),q=strip(squash(s.slice(i,z+(e?end(e):0))));
    if(!e||q.length>620||q.length<30||TABLE.all(q).length>5)continue;const p=last(at.filter(([k])=>k<=m.index))[1];if(!o.some(u=>u.page===p&&u.text===q))o.push({page:p,text:q})}
  return o.slice(0,4)}

/* ---------- one source, one answer ---------- */
const DOIEND=re(r_`10\.\d{4,9}/\S+$`),DOIIN=re(r_`10\.\d{4,9}/\S+`);
/** Was a study that was found later withdrawn? OpenAlex marks them, Crossref gives the notice and its date. unsure: nobody answered. */
async function withdrawn(out){
  const D=new Map;out.forEach((r,i)=>{const h=r?.hit,m=h&&DOIIN.search(h.doi||h.link);if(m&&!m[0].includes(',')){const d=m[0].toLowerCase();D.has(d)?D.get(d).push(i):D.set(d,[i])}});
  await opens([...D.keys()]);const left=[...D.keys()].filter(d=>(OPENS.get(d)||{retracted:true}).retracted),bad=new Map;let K=[];
  for(const l of FROM(left,40)){const good=new Set,[s,b]=await get(`${EPMC}resultType=core&pageSize=100&query=${quote(l.filter(d=>!d.includes('"')).map(d=>`DOI:"${d}"`).join(' OR '))}`,2);   // Europe PMC clears most of the rest, forty at a time
    if(s===200)for(const x of rowsof(b)||[])if(x.doi&&!pulled(x))good.add(x.doi.toLowerCase());K.push(...l.filter(d=>!good.has(d)))}
  for(let n=0;n<2;n++){const quiet=[];let no=0;                 // who did not answer is asked once more at the end
    for(const d of K){if(no>2){quiet.push(d);continue}          // three silences in a row: stop asking, and say so
      const[s,b]=await get('https://api.crossref.org/works/'+quote(d),2),u=s===200?(JSON.parse(b).message['updated-by']||[]).filter(z=>['retraction','withdrawal','removal'].includes(z.type)):[];no=s===200||s===404?0:no+1;if(no)quiet.push(d);if(u.length)bad.set(d,u[0])}
    K=quiet}
  return[...bad].flatMap(([d,u])=>D.get(d).map(i=>[i,{year:u.updated['date-parts'][0][0],link:'https://doi.org/'+u.DOI}])).concat(K.flatMap(d=>D.get(d).map(i=>[i,{unsure:true}])))}
/** Old records are often typed in capitals. BEHAVIORAL STUDY becomes Behavioral study. */
function calm(t){t=strip(unescape(unescape(t||'').replace(TAG,'')));if(t.endsWith('.')&&!t.endsWith('..'))t=t.slice(0,-1);return isupper(t)&&t.includes(' ')?t.slice(0,1)+t.slice(1).toLowerCase():t}
const slim=h=>({title:calm(h.title),authors:(h.authors||[]).filter(Boolean).map(a=>isupper(a)&&a.length>3?titled(a):a).slice(0,4),journal:unescape(h.journal||''),year:h.year??null,doi:h.doi??null,link:h.link});
const GROUP=re(r_`\b(?:network|centre|center|institute|association|society|organi[sz]ation|committee|council|commission|agency|department|ministry|office|foundation|university|consortium|collaborat\w*|group)\b`),GROUP2=re(r_`\b(?:collaborat\w*|group|consortium|network|investigators?|committee|association|society|organi[sz]ation|team|council|institute|initiative|programme?)\b`),NOAUTHOR=re(r_`\W*(?:[A-Z]\.?[A-Z]?\.?[\s,&]+)*(?:\(?(?:19|20)\d\d|&|and\b)`),ATYEAR=re(r_`\(?\b(?:19|20)\d\d`),ANYYEAR=re(r_`\b((?:19|20)\d\d)\b`),PRESS=re(r_`\b(?:press\b|publish\w*|edition|\bed\.|brooks|thomson|springer|wiley|routledge|mcgraw|pearson|north.holland|elsevier)`,'i'),PREPRINT=re(r_`rxiv|ssrn|preprint|repec|working paper|zenodo|repository|pubmed|research square|osf|econstor|nber`);
// a closing quote mark with no opening one: the second half of a source that was cut in its title. Its year and journal may be read wrong, so it proves nothing
const HALF=/^[^“”]*”(?![^“”]*”)/;
/** Is the study's own journal printed after its title, whole or in short form (J Abnorm Psychol)? Every word, in order and close together. One word names prove nothing. */
function ownname(n,title,R){
  const w=split(R).filter(x=>!PLAINJ.has(x)),at=title?n.indexOf(title):-1,T=split(at<0?n:n.slice(at+title.length));if(w.length<2)return false;
  return T.some((_,i)=>{let k=0;for(let j=i;j<T.length&&j<i+w.length+4&&k<w.length;j++)if(T[j].startsWith(w[k]))k++;else if(j===i)return false;return k===w.length})}
/** The study was found by its title. Do the author and the year printed beside it fit? Spelling slips, cut off lists and later editions are let go. */
export function differs(raw,h,early){
  const b=LINK.sub('',raw),n=norm(b),W=n.split(' '),flat=n.replaceAll(' ',''),A=(h.authors||[]).filter(a=>norm(a)).map(a=>last(norm(a).split(' '))),o=[],head=norm(b.slice(0,400)).split(' ').filter(w=>w.length>3),book=String(h.type??'None').includes('book');
  const near=a=>(a.length<4?W.includes(a):flat.includes(a))||head.some(w=>Math.abs(w.length-a.length)<3&&ratio(a,w)>=.84);
  if(A.length&&!NOAUTHOR.match(raw)&&!GROUP.test(norm(ATYEAR.split(raw)[0].slice(0,200)))&&!GROUP2.test(norm((h.authors||[]).join(' ')))&&A.slice(0,3).every(a=>a.length>2)&&!A.some(near))o.push({kind:'author',text:'The author printed is different',title:null,real:h.authors.filter(Boolean).slice(0,3),link:h.link});
  const J=printedin(raw),R=norm(unescape(h.journal||'')),odd=!!(J&&R&&!samejournal(norm(J),R)&&!flat.includes(R.replaceAll(' ',''))),Y=ANYYEAR.all(b).map(m=>+m[1]),named=ownname(n,norm(h.title||''),R);   // odd: another journal and another year is another piece, not a slip. named: no volume or pages, but the study's own journal is printed whole
  // an index can date an old paper by the day it was put online, so a year printed too early only counts against a record that has the print date
  if(h.year&&Y.length&&!odd&&(ART.test(b)||named)&&!book&&!PRESS.test(b)&&(Math.min(...Y)-h.year>2||(early||h.print===h.year)&&h.year-Math.max(...Y)>2))o.push({kind:'year',text:'The year printed is different',title:null,real:[String(h.year)],link:h.link});
  if(odd&&!o.length&&!PREPRINT.test(R+' '+norm(J))&&!book)o.push({kind:'journal',text:'The journal printed is different',title:null,real:[unescape(h.journal)],link:h.link});
  return o}
/** A detail is only called wrong when the publisher's own record for that study says so too. null: a detail does not fit, and that record did not answer. Marked doubt: each of the two records disputes a detail, but not the same one. */
async function agreed(raw,h){
  const D=differs(raw,h,true);if(!D.length)return D;const d=DOIEND.search(h.doi||h.link||''),b=d?await bydoi(d[0]):false;if(b===null)return null;
  if(!b||!b.title)return differs(raw,{...h,journal:''});const K=new Set(differs(raw,{...b,type:h.type}).map(x=>x.kind)),Y=ANYYEAR.all(LINK.sub('',raw)).map(m=>+m[1]);
  if(b.years?.some(y=>Y.includes(y)))K.delete('year');                                          // online in 2013, in print in 2016: either is right
  const both=D.filter(x=>K.has(x.kind)).map(x=>x.kind==='year'&&b.print?{...x,real:[String(b.print)]}:x);return both.length||!K.size?both:D.map(x=>({...x,doubt:true}))}
const figures=s=>(String(s??'').match(/[0-9]+/g)||[]).map(n=>n.replace(/^0+/,'')),VOL=/^[^0-9]*([0-9]+(?:\s*[-–/]\s*[0-9]+)?)/,FROMTO=/^\s*([A-Za-z]*)0*([0-9]+)(?:\s*[-–]\s*[A-Za-z]*([0-9]+))?/,ISYEAR=/^(?:19|20)\d\d$/;
/** Which of this record's volume, first page and year are nowhere in the source as printed? What the record says, by kind.
    strict, for the publisher's record: page numbers only when both sides print a plain range, a year only when the record has the print date. */
function lacks(raw,c,x,strict){
  const b=LINK.sub('',raw),N=new Set(figures(b)),o={},A=x.years?.length?x.years:x.year?[+x.year]:[],Y=ANYYEAR.all(b).map(m=>+m[1]);
  if(A.length&&Y.length&&!A.some(y=>Y.includes(y))&&(x.print||!strict))o.year=[String(x.print||x.year)];
  const m=VOL.exec(x.volume||''),V=m?figures(m[1]):[];                                        // XLI has no figure to compare. 12-13 is either
  if(V.length&&!V.some(v=>N.has(v))&&![...V,c.volume].some(v=>ISYEAR.test(v)))o.vol=V;          // some journals number a volume by its year
  const p=FROMTO.exec(x.page||''),g=/^[0-9]+$/.test(c.page||'')&&new RegExp(`(?<![0-9])${c.page}\\s*[-–—]\\s*[0-9]+`).exec(b);
  // 1 to 15 is how a study with an article number is often printed, and "36, 3-4" is an issue
  if(p&&g&&+c.page>1&&!N.has(p[2])&&figures(g[0]).join()!==figures(x.issue).join()&&(!strict||(p[3]||new RegExp(`^\\s*0*${p[2]}\\s*[-–]\\s*[0-9]`).test(strict.page||''))&&!p[1]&&+p[2]>1))o.pages=(span(x)||strict&&span(strict)||[p[2]]).map(String);
  return o}
const SAYS={year:'The year printed is different',vol:'The volume printed is different',pages:'The page numbers printed are different'},HAS={year:'year',vol:'volume',pages:'page'};
/** The study is found. Are its volume, its first page and its exact year printed right? [] yes, or nothing to compare. null: a detail does not fit, and the publisher's record did not answer.
    Only the publisher's own record can call one wrong, and never when the index has it the way it is printed. */
async function misprinted(raw,h){
  const c=cite(raw),J=c&&printedin(raw.replaceAll(c.journal||'',(c.journal||'').replaceAll(':',' '))),link=h=>DOIEND.search(h.doi||h.link||'');if(!c||!J)return[];   // Disability and Rehabilitation: Assistive Technology
  let q=lacks(raw,c,h),d=link(h),any=Object.keys(q).length;
  if(any&&!d){                                                                                 // this record has no link to the publisher's. Another record of the same study may
    const[it,quiet]=await another(raw,link);if(!it)return quiet?null:[];h=it;q=lacks(raw,c,h);d=link(h);any=Object.keys(q).length}
  if(!d||!any&&(h.volume||h.page||h.index==='Crossref'))return[];
  const b=await bydoi(d[0]);if(b===null)return any?null:[];
  if(b.sort!=='journal-article'||!samejournal(norm(J),norm(unescape(b.journal))))return[];      // a reprint in a book has its own pages
  return Object.entries(lacks(raw,c,b,h)).filter(([k])=>k in q||!h[HAS[k]]).map(([kind,real])=>({kind,text:SAYS[kind],title:null,real,link:b.link}))}
/** The same paper can be printed twice: is there a record that fits exactly? Second answer: somebody did not reply. */
async function another(raw,fits){
  const t=titleof(raw);let quiet=false;
  for(const q of[()=>t?eptitle(t):[],()=>crossref(raw,8)]){const a=await q(),it=(a||[]).find(h=>ok(h,raw)[1]&&!(String(h.type).includes('book')&&printedin(raw))&&fits(h)&&!differs(raw,h,true).length);if(it)return[it,false];if(!a)quiet=true}
  return[null,quiet]}
/** A detail the publisher's record calls wrong, added to what is already known to be wrong. */
const joined=(D,E)=>{if(E===null&&!D.length)return null;const K=D.map(d=>d.kind);return[...D,...(E||[]).filter(e=>!K.includes(e.kind))]};
const NOTJ=re(r_`\d{3}|:|https?`);function printedin(raw){const c=cite(raw),j=c&&c.journal;return j&&j.length>2&&j.length<90&&!NOTJ.test(j)?j:null}
const PLAINJ=new Set(['the','of','and','in','for','on','a','an','de','la','et','international','journal','j','int']),LITTLE=new Set(['of','and','the','in','for']);
/** The same journal, allowing short forms (J Autism Dev Disord), a dropped subtitle and small slips. */
function samejournal(a,b){
  const A=split(a).filter(w=>!PLAINJ.has(w)),B=split(b).filter(w=>!PLAINJ.has(w));if(alike(a,b)>=.7||b.includes(a)||a.includes(b))return true;if(!A.length||!B.length)return true;
  if(split(b).filter(w=>!LITTLE.has(w)).map(w=>w[0]).join('')===a.replaceAll(' ',''))return true;   // JAMA, PNAS
  return count(A,w=>B.some(y=>y.startsWith(w.slice(0,4))||w.startsWith(y.slice(0,4))))>=.5*Math.min(A.length,B.length)}
const WEB=re(r_`https?://|www\.|\[internet\]`,'i'),PG=re(r_`Page (\d+) of that volume is inside "(.*)" \(pages (\d+) to (\d+)\)$`,'s'),LS=re(r_`Not among the (\d+) pieces (.*) printed from (\d+) to (\d+)$`),lower=s=>s[0].toLowerCase()+s.slice(1);
/** An unanswered question is never read as "it matches", and never as "it is wrong". */
const UNREAD={state:'look',why:'The study was found, but a library index did not answer',again:true};
// two records that dispute different details: neither "it matches" nor "it is wrong" can be said
const DOUBT={state:'look',why:'The study was found, but the library records disagree about it',doubt:true};
function settle(r,D){Object.assign(r,!D?UNREAD:D[0]?.doubt?DOUBT:D.length?{state:'look',why:'The study is real, but '+lower(D[0].text),facts:D}:{});
  const y=D&&r.state==='look'&&!r.again&&!r.doubt&&D.find(d=>d.kind==='year');if(y)r.hit.year=+y.real[0]}   // the study and the correction must give the same year
export async function judge(x,v){
  if(!v){const c={...x};v=await quick(c)||await slow(c)}const k=v.verdict,r={page:x.page,raw:x.raw,facts:[],meant:null,hit:null,state:'found',why:''},st=v.doi_state,dh=v.doi_hit;
  if(k==='not a journal article')return{...r,state:'skip',why:'Not a journal article'};
  if(k==='could not check')return{...r,state:'look',why:'A library index did not answer',again:true};
  if(k==='found'){
    let h=v.hit,D=await agreed(x.raw,h);r.hit=slim(h);
    if(D?.length){const[it,quiet]=await another(x.raw,h=>D.every(d=>d.kind==='author'?(h.authors||[]).length:h[d.kind]));if(it){h=it;r.hit=slim(h);D=[]}else if(quiet)D=null}
    if(D&&!D[0]?.doubt){
      let E=await misprinted(x.raw,h);
      if(E?.length&&!D.length){const c=cite(x.raw),[it,quiet]=await another(x.raw,h=>(h.volume||h.page)&&!Object.keys(lacks(x.raw,c,h)).length);if(it){r.hit=slim(it);E=[]}else if(quiet)E=null}
      D=joined(D,E)}
    settle(r,D);
    const o=DOIEND.search(v.hit.doi||v.hit.link||''),own=!!o&&dois(x.raw).some(c=>c.toLowerCase()===o[0].toLowerCase());   // the printed link is the study's own, by the index's word
    if((st==='does not exist'||st==='belongs to something else'&&!own)&&!(dh&&(dh.inside||0)>=.6))Object.assign(r,{state:'look',why:'The study is real, but the link is wrong',facts:[...r.facts,{kind:'link',text:st==='does not exist'?'The link does not exist':'The link opens a different paper',title:dh?slim(dh).title:null,link:'https://doi.org/'+v.doi}],again:false});
    else if(st==='not answered'&&!r.facts.length){if(!own)Object.assign(r,UNREAD)}   // the printed link could not be opened, and the study's own link is another one
    return r}
  if(st==='exists elsewhere')return{...r,state:'look',why:'The link works, but we could not read what it opens'};
  const[F,c,j]=await facts(v);
  if(!Object.keys(F).length&&!c&&!x.doi&&(WEB.test(x.raw)||x.where==='foot'))return{...r,state:'skip',why:'A web page or report, not a journal article'};
  if(j?.silent)return{...r,state:'look',why:'A library index did not answer',again:true};
  if(j?.there){
    const i=j.there,h={title:one0(i.title),authors:(i.author||[]).map(a=>a.family||''),journal:j.name,year:yearof(i)||c.year,volume:i.volume,issue:i.issue,page:i.page,link:'https://doi.org/'+i.DOI};r.hit=slim(h);let D=j.title_fits?await agreed(x.raw,h):[];
    if(j.title_fits&&D&&!D[0]?.doubt)D=joined(D,await misprinted(x.raw,h));
    settle(r,D);
    if(!j.title_fits)Object.assign(r,{state:'look',why:'The study is real, but the title printed is different',facts:[{kind:'title',text:'The title printed is different',title:r.hit.title,link:h.link}]});
    return r}
  if(HALF.test(x.raw))for(const k of Object.keys(F))delete F[k];
  for(const kind of['link','page','end','volume','list','nobody']){
    if(!(kind in F))continue;const f={kind,text:F[kind]};
    if(kind==='link')Object.assign(f,{link:'https://doi.org/'+v.doi,text:st==='does not exist'?'The link does not exist':'The link opens a different paper',title:dh&&st!=='does not exist'&&slim(dh).title||null});
    if(kind==='page'){const m=PG.match(F[kind]);Object.assign(f,{text:`Page ${m[1]} belongs to a different paper`,page:+m[1],title:calm(m[2]),pages:[+m[3],+m[4]]})}
    if(kind==='list'){const m=LS.match(F[kind]);Object.assign(f,{count:+m[1],journal:unescape(m[2]),years:[+m[3],+m[4]]})}
    r.facts.push(Object.assign(f,j?.more?.[kind]))}
  if(c)r.cite={journal:c.journal,volume:c.volume,page:c.page,year:c.year};
  const M=await meant(x.raw);if(M.length&&ok(M[0],x.raw)[1])return judge(x,{...v,verdict:'found',hit:M[0]});   // the second search turned up the very study that is printed
  r.meant=M.length?{...slim(M[0]),sure:M[0].score>=.65}:null;const red=enough(F,j);
  return{...r,state:red?'flag':'look',why:red?"Can't be found as printed":r.facts.length?'Not found, and one detail is wrong':'Not in the indexes we search'}}
/** Which printed lines belong to which source? Lines are matched in order. view: [{page, lines:[[text,x,y,w,h]]}] */
export function place(view,refs){
  const k=s=>norm(s).replace(/[^a-z0-9]/g,''),o=new Map,begun=new Set;let at=null,cur=null;
  for(const v of view){const R=refs.filter(r=>r.page===v.page||r.page===v.page-1).map(r=>[r.n,k(r.raw)]);
    for(const l of v.lines){const t=k(l[0]);if(t.length<4)continue;const mine=([n,raw])=>raw.includes(t)&&(t.length>14||at===v.page+'/'+n);let hit=R.find(r=>r[0]===cur&&mine(r))||R.find(mine);   // a line two sources could hold stays with the one being read
      if(!hit&&NUM.match(l[0])){const s=k(NUM.sub('',l[0]));if(s.length>3)hit=R.find(([n,raw])=>raw.startsWith(s)&&!begun.has(n))}   // "[1] Smith, J.": the number was cut off the source, so without it this must be the very start of one that has no line yet
      if(!hit)continue;const n=cur=hit[0],id=v.page+'/'+n;if(!o.has(id)){o.set(id,{page:v.page,n,boxes:[]});at=id;begun.add(n)}o.get(id).boxes.push(l.slice(1))}}
  return[...o.values()]}
/** One report in, one answer per source out. t is the report's words, each page opened by [[page 3]]; a Word file or a pasted list is one [[page 0]]. */
export async function check(name,t,say=()=>{},workers=6){
  const pasted=name==='Pasted sources',R=entries(t,pasted),paged=!t.includes('[[page 0]]'),on=R.map(x=>x.page).filter(Boolean);let first=on.length?Math.min(...on):0;
  const head={name,pages:paged?t.split('[[page ').length-1:null,words:split(t).length,total:R.length,journal:count(R,x=>x.article||x.doi),missed:missed(t,R)};say({kind:'start',...head});
  if(!R.length){say({kind:'end',...head});return{...head,refs:[]}}
  say({kind:'list',refs:R.map((x,i)=>({n:i,page:x.page,raw:x.raw,title:titleof(x.raw),who:who(x.raw),year:year(x.raw),check:!!(x.article||x.doi)}))});
  const out=Array(R.length).fill(null);let P=plain(t);
  if(!first){const l=P.length?P[0][1]:[],h=norm(R[0].raw).slice(0,24),k=Math.max(0,l.findIndex(s=>norm(s).includes(h)));P=[[0,l.slice(0,k)]];first=1}   // Word has no pages: read up to where the source list starts
  numbered(P,R,first);
  const put=(i,r)=>{if(r.state==='flag'||r.state==='look')r.uses=uses(P,r.raw,first,R[i].num);r.n=i;out[i]=r;say({kind:'ref',...r})};
  const safe=async(i,f)=>{try{await f()}catch(e){put(i,{page:R[i].page,raw:R[i].raw,facts:[],meant:null,hit:null,state:'look',why:'This one could not be checked',again:true,error:String(e).slice(0,200)})}};
  const X=R.map(x=>({...x})),T=[],todo=[],late=gate(3);
  for(let i=0;i<R.length;i++){if(R[i].article||R[i].doi)T.push(i);else put(i,await judge(R[i]))}
  // two lanes: the quick one settles most sources in seconds, the careful one takes what is left
  const links=opens(R.flatMap(r=>dois(r.raw))).catch(()=>{}),seen=ahead(T.filter(i=>!R[i].doi).map(i=>R[i].raw)).catch(()=>new Map);
  await each(workers,[...T].sort((a,b)=>!!R[a].doi-!!R[b].doi),i=>safe(i,async()=>{
    let got=null;if(X[i].doi)await links;else got=await seen;const v=await quick(X[i],got);
    if(v)put(i,await judge(R[i],v));else{const q={i,done:false};todo.push(q);q.p=late(()=>safe(i,async()=>put(i,await judge(R[i],await slow(X[i]))))).then(()=>q.done=true)}}));
  say({kind:'closer',left:count(todo,q=>!q.done)});await Promise.all(todo.map(q=>q.p));
  for(const[i,w]of await withdrawn(out).catch(()=>out.flatMap((r,i)=>r?.hit?[[i,{unsure:true}]]:[]))){const r=out[i];if(w.unsure){r.unsure=true;say({kind:'ref',...r});continue}r.facts.push({kind:'withdrawn',text:`The study was withdrawn in ${w.year}`,title:null,link:w.link});if(r.state!=='flag')Object.assign(r,{state:'look',why:`The study was withdrawn in ${w.year}`,uses:uses(P,r.raw,first,R[i].num)});say({kind:'ref',...r})}
  say({kind:'end',...head});return{...head,refs:out}}
export const inner={quick,slow,opens,ahead,dois,withdrawn,sources,join,plain,journal,meant,squash,strip,splitlines,uses,cited};
export function forget(){MEM.clear();OPENS.clear();SPENT.clear()}
