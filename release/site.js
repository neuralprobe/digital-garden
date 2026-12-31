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
   toggle.className='mobile-index';toggle.textContent=rail.matches('.routine-rail')?'Notebook Tree':'Contents & notebook';
   rail.id='reading-panel';toggle.setAttribute('aria-controls',rail.id);
   toggle.setAttribute('aria-expanded','false');
   toggle.onclick=()=>toggle.setAttribute('aria-expanded',String(rail.classList.toggle('expanded')));
   rail.before(toggle);
   const center=()=>{
     const a=rail.querySelector('[aria-current=location]')||rail.querySelector('.tree [aria-current]');
     if(a?.offsetHeight)rail.scrollTop+=a.getBoundingClientRect().top-rail.getBoundingClientRect().top-rail.clientHeight*.52;
   };
   toggle.addEventListener('click',center);
   rail.querySelector('[data-panel="tree"]')?.addEventListener('toggle',center);
   if(!mobile.matches)requestAnimationFrame(center);
   if(rail.matches('.routine-rail')){
     const detail=document.querySelector('[data-routine-detail]');
     const links=[...rail.querySelectorAll('.leaf')];
     const tabs=[...document.querySelectorAll('[data-routine-target]')];
     const targets=new Map(links.map(a=>[new URL(a.href).searchParams.get('card'),a]));
     const update=()=>{
       const tab=tabs.find(t=>t.getAttribute('aria-selected')==='true');
       const next=targets.get(detail.getBoundingClientRect().top<innerHeight*.52?tab?.dataset.routineTarget:null);
       if(!next||next.hasAttribute('aria-current'))return;
       links.forEach(a=>a.removeAttribute('aria-current'));
       next.setAttribute('aria-current','page');
       for(let group=next.closest('[data-group]');group;group=group.parentElement.closest('[data-group]'))group.open=true;
       center();
     };
     addEventListener('scroll',update,{passive:true});
     addEventListener('pageshow',update);
     new MutationObserver(update).observe(document.querySelector('.routine-picker'),{subtree:true,attributeFilter:['aria-selected']});
     rail.addEventListener('click',e=>{
       const a=e.target.closest('.leaf');
       if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
       e.preventDefault();
       if(mobile.matches&&rail.classList.contains('expanded'))toggle.click();
       const id=new URL(a.href).searchParams.get('card');
       if(id)tabs.find(t=>t.dataset.routineTarget===id)?.click();
       else{
         history.replaceState(null,'',a.href);
         scrollTo({top:0,behavior:'smooth'});
       }
     });
     update();
   }
   rail.onclick=e=>{if(mobile.matches&&e.target.closest('a[href^="#"]'))toggle.click()};
 }
 const active=[...document.querySelectorAll('.shelf .leaf')].find(a=>location.hash==='#routine'?a.pathname==='/routine/'&&!a.search:a.pathname==='/posts/'+location.hash.slice(1)+'/');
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

// Keep the location in the note separate from the current notebook page.
(()=>{
 const contents=document.querySelector('.article-rail [data-panel="contents"]');
 if(!contents)return;
 const rail=contents.closest('aside');
 const entries=[...contents.querySelectorAll('a[href^="#"]')].map(link=>[link,document.getElementById(decodeURIComponent(link.hash.slice(1)))]).filter(([,h])=>h);
 if(!entries.length)return;
 let active,pending=false,manualUntil=0;
 function reveal(){
  if(!active||!contents.open||!active.offsetHeight||rail.matches(':hover,:focus-within')||performance.now()<manualUntil)return;
  const a=active.getBoundingClientRect(),r=rail.getBoundingClientRect();
  if(a.top<r.top+10||a.bottom>r.bottom-10)rail.scrollTop+=a.top-r.top-r.height*.28;
 }
 function read(){
  pending=false;
  const atEnd=scrollY+innerHeight>=document.documentElement.scrollHeight-3;
  const current=atEnd?entries.at(-1):entries.findLast(([,h])=>h.getBoundingClientRect().top<=Math.min(innerHeight*.28,180));
  if(active===current?.[0])return;
  active?.removeAttribute('aria-current');
  active=current?.[0];
  active?.setAttribute('aria-current','location');
  reveal();
 }
 const schedule=()=>{if(!pending){pending=true;requestAnimationFrame(read)}};
 rail.addEventListener('wheel',()=>manualUntil=performance.now()+1400,{passive:true});
 contents.addEventListener('toggle',reveal);
 addEventListener('scroll',schedule,{passive:true});
 addEventListener('resize',schedule);
 addEventListener('pageshow',schedule);
 new ResizeObserver(schedule).observe(document.querySelector('[data-article]'));
 schedule();
})();
