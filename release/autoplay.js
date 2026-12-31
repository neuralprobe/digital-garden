// Keep playback local to each figure. Explicit pause or stepping survives scrolling.
const diagramPlayback=(()=>{
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const active=new Map();
 function sync(){for(const update of active.values())update()}
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries)entry.target.playbackVisibility?.(entry.isIntersecting && entry.intersectionRatio>=.15);
 },{threshold:[0,.15]});
 document.addEventListener('visibilitychange',sync);
 reduced.addEventListener('change',sync);
 new MutationObserver(()=>{
  for(const panel of active.keys())if(!panel.isConnected){
   panel.playbackVisibility(false);observer.unobserve(panel);active.delete(panel);
  }
 }).observe(document.body,{childList:true,subtree:true});
 return (panel,button,advance,delay)=>{
  let visible=false,manual=null,timer,paused=[];
  const caption=panel.querySelector('.figure-caption,.explain');
  panel.querySelector('output').setAttribute('aria-live','off');
  function tick(){advance();timer=setTimeout(tick,delay())}
  function update(){
   const run=visible&&!document.hidden&&(manual??!reduced.matches);
   if(run===Boolean(timer))return;
   button.textContent=run?'Ⅱ Pause':'▶ Play';
   panel.classList.toggle('running',run);
   caption.setAttribute('aria-live',run?'off':'polite');
   if(run){
    paused.forEach(a=>{if(a.playState==='paused')a.play()});paused=[];
    if(!panel.querySelector('output').textContent)advance();
    timer=setTimeout(tick,delay());
   }else{
    clearTimeout(timer);timer=null;
    paused=panel.getAnimations({subtree:true}).filter(a=>a.playState==='running'&&a.effect.target.closest('svg,.matrix'));
    paused.forEach(a=>a.pause());
   }
  }
  panel.playbackVisibility=value=>{visible=value;update()};
  button.onclick=()=>{manual=!timer;update()};
  observer.observe(panel);active.set(panel,update);
  return ()=>{manual=false;update();paused.forEach(a=>a.cancel());paused=[]};
 };
})();
