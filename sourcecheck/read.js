// Opens a report inside the browser and takes out its words. Nothing is sent anywhere.
import{inner,unescape}from'./check.js?v=10';
const told=t=>Object.assign(Error(t),{told:t}),{squash,strip}=inner;
let lib;const pdfjs=()=>lib??=import('./pdf/pdf.min.js').then(m=>{m.GlobalWorkerOptions.workerSrc=new URL('./pdf/pdf.worker.min.js',import.meta.url).href;return m});

/* ---------- PDF ---------- */
/** The words of one page, line by line in the order they were written, with the place of every line as a share of the page. */
export function lineup(items,view){
  const L=[];let c=null;
  for(const i of items){
    if(!i.str&&!i.hasEOL||!i.transform)continue;const[a,b,,,x,y]=i.transform,z=i.height||Math.hypot(i.transform[2],i.transform[3]),w=i.width,flat=Math.abs(b)<Math.abs(a)*.3||!a&&!b;
    if(i.str){
      const gap=c?x-c.r:0;
      if(!c||!flat||c.end||Math.abs(y-c.y)>.6*Math.max(z,c.z)||gap<-1.2*Math.max(z,c.z)){if(!i.str.trim())continue;c={t:'',x,y,r:x,z:0,lo:y,hi:y};L.push(c)}
      else if(gap>.16*Math.max(z,c.z)&&!/\s$/.test(c.t)&&!/^\s/.test(i.str))c.t+=' ';
      c.t+=i.str;c.r=Math.max(c.r,x+w);if(i.str.trim()){if(z>c.z){c.z=z;c.y=y}c.lo=Math.min(c.lo,y-.24*z);c.hi=Math.max(c.hi,y+.8*z)}}
    if(i.hasEOL&&c)c.end=true}
  return L.filter(l=>l.t.trim()).map(l=>{const p=view.convertToViewportPoint(l.x,l.hi),q=view.convertToViewportPoint(l.r,l.lo);return[l.t.replace(/\s+$/,''),Math.min(p[0],q[0])/view.width,Math.min(p[1],q[1])/view.height,Math.abs(q[0]-p[0])/view.width,Math.abs(q[1]-p[1])/view.height]})}
async function pdf(bytes,on){
  let m,doc;try{m=await pdfjs()}catch{throw told('The PDF reader did not load. Check your connection and try again.')}
  try{doc=await m.getDocument({data:bytes,isEvalSupported:false,verbosity:0}).promise}catch{throw told('This PDF would not open. It may be locked or damaged.')}
  const n=doc.numPages,L=[];let t='';
  for(let i=1;i<=n;i++){const p=await doc.getPage(i),v=p.getViewport({scale:1}),l=lineup((await p.getTextContent()).items,v);L[i]=l;t+=`\f[[page ${i}]]\n${l.map(x=>x[0]).join('\n')}\n`;p.cleanup();on?.(i,n)}
  if(L.flat().reduce((k,x)=>k+x[0].trim().length,0)<20*n)throw told('This PDF is a scan. Its pages are pictures, so there are no words to read. Paste the source list instead.');
  return{text:t,pages:n,lines:L,close:()=>doc.loadingTask.destroy(),
    /** A picture of one page. */
    async picture(i,wide){const p=await doc.getPage(i),b=p.getViewport({scale:1}),v=p.getViewport({scale:wide/b.width}),c=document.createElement('canvas');c.width=Math.round(v.width);c.height=Math.round(v.height);
      await p.render({canvas:c,canvasContext:c.getContext('2d',{alpha:false}),viewport:v,intent:'print'}).promise;const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.85));c.width=c.height=0;p.cleanup();return{page:i,ratio:b.height/b.width,src:URL.createObjectURL(blob),lines:L[i]}}}}

/* ---------- Word ---------- */
/** One file out of a zip. */
async function unzip(b,want){
  const d=new DataView(b.buffer,b.byteOffset,b.byteLength),T=new TextDecoder;let e=b.length-22;while(e>=0&&d.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw 0;
  const o={};let p=d.getUint32(e+16,true);
  for(let k=d.getUint16(e+10,true);k--;){
    if(d.getUint32(p,true)!==0x02014b50)throw 0;const how=d.getUint16(p+10,true),size=d.getUint32(p+20,true),big=d.getUint32(p+24,true),nl=d.getUint16(p+28,true),n=T.decode(b.subarray(p+46,p+46+nl)),at=d.getUint32(p+42,true);p+=46+nl+d.getUint16(p+30,true)+d.getUint16(p+32,true);
    if(!want.test(n))continue;if(big>6e7)throw told('This Word file is too large to read.');
    const s=at+30+d.getUint16(at+26,true)+d.getUint16(at+28,true),z=b.subarray(s,s+size);if(how&&how!==8)throw 0;
    if(!how){o[n]=T.decode(z);continue}
    const r=new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(),P=[];let total=0;for(;;){const{value,done}=await r.read();if(done)break;total+=value.length;if(total>6e7)throw told('This Word file is too large to read.');P.push(value)}
    o[n]=await new Blob(P).text()}
  return o}
async function word(b){
  let z;try{z=await unzip(b,/^(?:word\/(?:document|footnotes|endnotes)\d*\.xml|mimetype|xl\/workbook\.xml|ppt\/presentation\.xml|Index\/Document\.iwa)$/)}catch(e){throw e?.told?e:told('This Word file would not open.')}   // Word online calls it document2.xml
  const N=['document','footnotes','endnotes'].map(k=>Object.keys(z).find(n=>n.startsWith('word/'+k)));if(!N[0])throw told(Object.keys(z).length?OTHER:'This Word file would not open.');
  const o=[];for(const n of N){if(!n)continue;if(n!==N[0])o.push('Notes');for(const p of z[n].replace(/<mc:Fallback>[\s\S]*?<\/mc:Fallback>/g,'').replace(/<w:noBreakHyphen\/>/g,'<w:t>-</w:t>').split('</w:p>').slice(0,-1)){const t=unescape([...p.matchAll(/(<w:(?:tab|br)\b[^>]*\/>)|<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map(m=>m[1]?' ':m[2]).join(''));if(strip(t))o.push(strip(squash(t)))}}
  return'[[page 0]]\n'+o.join('\n')}

const OTHER='Source Check reads PDF and Word files. Save this one as a PDF and try again.';
/** A text file's words, whichever way they were saved. */
function words(b){const wide=b[0]===255&&b[1]===254?'utf-16le':b[0]===254&&b[1]===255?'utf-16be':null;if(wide)return new TextDecoder(wide).decode(b);try{return new TextDecoder('utf-8',{fatal:true}).decode(b)}catch{return new TextDecoder('windows-1252').decode(b)}}
/** A dropped file in, its words out. */
export async function read(name,blob,on){
  if(blob.size>8e7)throw told('This file is over 80 MB.');if(!blob.size)throw told('This file is empty.');
  const b=new Uint8Array(await blob.arrayBuffer()),h=String.fromCharCode(...b.subarray(0,4));
  const at=h==='%PDF'?0:String.fromCharCode(...b.subarray(0,1024)).indexOf('%PDF-');                    // some programs put blank lines first
  if(at>=0)return pdf(at?b.slice(at):b,on);if(h.startsWith('PK'))return{text:await word(b)};
  if(/\.(txt|md)$/i.test(name)||name==='Pasted sources')return{text:'[[page 0]]\n'+words(b)};
  throw told(/\.doc$/i.test(name)?'This is an older Word file. Save it as a .docx or a PDF and try again.':OTHER)}
