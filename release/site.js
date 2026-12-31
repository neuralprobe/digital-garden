(()=>{
 const rail=document.querySelector('.article-rail');
 const mobile=matchMedia('(max-width:850px)');
 const key='garden:';
 function restore(d,k){
   try{const v=localStorage.getItem(key+k);if(v!==null)d.open=v==='1'}catch{}
   d.addEventListener('toggle',()=>{try{localStorage.setItem(key+k,d.open?'1':'0')}catch{}});
 }
 document.querySelectorAll('[data-panel]').forEach(d=>restore(d,d.dataset.panel));
 document.querySelectorAll('[data-group]:not([data-path])').forEach(d=>restore(d,(rail?'note:':'library:')+d.dataset.group));
 if(rail){
   const fit=()=>rail.style.setProperty('--top',Math.max(28,rail.parentElement.getBoundingClientRect().top)+'px');
   fit();addEventListener('scroll',fit,{passive:true});addEventListener('resize',fit);
   const toggle=document.createElement('button');
   toggle.className='mobile-index';toggle.textContent='Contents & notebook';
   rail.id='reading-panel';toggle.setAttribute('aria-controls',rail.id);
   toggle.setAttribute('aria-expanded','false');
   toggle.onclick=()=>toggle.setAttribute('aria-expanded',String(rail.classList.toggle('expanded')));
   rail.before(toggle);
   const center=()=>{
     const a=rail.querySelector('[aria-current]');
     if(a?.offsetHeight)rail.scrollTop+=a.getBoundingClientRect().top-rail.getBoundingClientRect().top-rail.clientHeight*.52;
   };
   toggle.addEventListener('click',center);
   rail.querySelector('[data-panel="tree"]')?.addEventListener('toggle',center);
   if(!mobile.matches)requestAnimationFrame(center);
   rail.onclick=e=>{if(mobile.matches&&e.target.closest('a[href^="#"]'))toggle.click()};
 }
 const active=[...document.querySelectorAll('.shelf .leaf')].find(a=>a.pathname==='/posts/'+location.hash.slice(1)+'/');
 if(active){
   for(let p=active.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;
   active.setAttribute('aria-current','page');requestAnimationFrame(()=>active.scrollIntoView({block:'center'}));
 }
 document.addEventListener('click',e=>{
   const menu=document.querySelector('.note-share[open]');
   if(menu&&(!menu.contains(e.target)||e.target.closest('a')))menu.open=false;
 });
 document.addEventListener('keydown',e=>{
   const menu=document.querySelector('.note-share[open]');
   if(menu&&e.key==='Escape'){menu.open=false;menu.querySelector('summary').focus()}
 });
})();
