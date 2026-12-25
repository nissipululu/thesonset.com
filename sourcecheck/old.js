// The page did not start. Right after an update that can be an old saved file, so load once more. If that does not help, the browser is too old, and this says so.
addEventListener('load',function(){
  if(document.querySelector('[data-do]'))return;
  var n=window.performance&&performance.getEntriesByType&&performance.getEntriesByType('navigation')[0];
  if(n&&n.type!=='reload'){location.reload();return}
  var p=document.createElement('p');p.textContent='Source Check needs a newer browser. Update this one, or open the page in a current Chrome, Safari, Edge or Firefox.';document.getElementById('head').appendChild(p)});
