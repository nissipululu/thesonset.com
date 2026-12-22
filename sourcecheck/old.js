// A browser too old for the page would show no buttons and no reason. This says why.
addEventListener('load',function(){if(document.querySelector('[data-do]'))return;var p=document.createElement('p');p.textContent='Source Check needs a newer browser. Update this one, or open the page in a current Chrome, Safari, Edge or Firefox.';document.getElementById('head').appendChild(p)});
