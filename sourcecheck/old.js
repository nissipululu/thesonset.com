// The page did not start. Right after an update a browser can hold old files next to new ones, so take fresh copies once and load again.
// If it still does not start, the browser is too old, and this says so.
addEventListener('load',function(){
  if(document.querySelector('[data-do]'))return;
  var n=window.performance&&performance.getEntriesByType&&performance.getEntriesByType('navigation')[0],again=function(){location.reload()};
  if(window.fetch&&n&&n.type!=='reload'){Promise.all(['./','app.css','app.js','read.js','check.js','work.js','entities.js'].map(function(f){return fetch(f,{cache:'reload'})})).then(again,again);return}
  var p=document.createElement('p');p.textContent='Source Check needs a newer browser. Update this one, or open the page in a current Chrome, Safari, Edge or Firefox.';document.getElementById('head').appendChild(p)});
