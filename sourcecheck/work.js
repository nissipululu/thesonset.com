// The checker works in the background, so the page never freezes.
import{check}from'./check.js?v=10';
onmessage=async e=>{const{id,name,text}=e.data,say=m=>postMessage({id,...m});
  try{await check(name,text,say)}catch(x){console.error(x);say({kind:'error',text:'Something went wrong while checking this report. Try it again.'})}};
