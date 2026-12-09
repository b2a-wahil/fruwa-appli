(function(){var s=document.getElementById('splash'),t0=Date.now(),gone=false;
function out(){ if(gone) return; gone=true; s.classList.add('out'); setTimeout(function(){ s.remove() },450) }
s.addEventListener('click',out);
var rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
addEventListener('load',function(){ setTimeout(out,Math.max(0,(rm?400:1700)-(Date.now()-t0))) });
setTimeout(out,4000);})();
