;(()=>{
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const players=new WeakMap();
 const NS='http://www.w3.org/2000/svg';
 function svgItem(tag,attrs){
  const obj=document.createElementNS(NS,tag);
  for(const [k,v] of Object.entries(attrs))obj.setAttribute(k,v);
  return obj;
 }
 let running;
 function setup(panel){
  if(players.has(panel))return;
  const select=key=>panel.querySelector('[data-'+key+']');
  const svg=panel.querySelector('svg'),drawing=panel.querySelector('.drawing');
  const frames=JSON.parse(select('trace')?.textContent||'[]');
  const text=[...svg.querySelectorAll('text')],paths=[...svg.querySelectorAll('path')].filter(x=>!x.closest('defs'));
  const play=select('play'),expand=select('expand'),output=panel.querySelector('output');
  const layer=svgItem('g',{'aria-hidden':true,'pointer-events':'none'});svg.append(layer);
  let at=-1,timer,dialog;
  const stop=()=>{
   clearTimeout(timer);timer=null;
   if(running===stop)running=null;
   if(play)play.textContent=at===frames.length-1?'↻ Replay':at<0?'▶ Play':'▶ Resume';
   layer.getAnimations({subtree:true}).forEach(a=>a.finish());
  };
  players.set(panel,stop);
  function show(idx){
   at=idx;layer.replaceChildren();
   panel.classList.toggle('tracing',idx>=0);
   const [ids,note,links]=frames[idx]||[[],''];
   select('back').disabled=idx<0;
   select('next').disabled=idx===frames.length-1;
   output.textContent=idx<0?'':(idx+1)+' / '+frames.length;
   panel.querySelector('.figure-caption').textContent=note;
   for(const i of ids){
    const t=text[i],r=t.getBBox();
    const rect=svgItem('rect',{x:r.x-6,y:r.y-4,width:r.width+12,height:r.height+8,rx:6,fill:'none',stroke:'var(--trace)','stroke-width':3,'vector-effect':'non-scaling-stroke'});
    const rim=rect.cloneNode();rim.setAttribute('stroke','var(--paper)');rim.setAttribute('stroke-width','5');
    layer.append(rim,rect);
    if(!reduced.matches)rect.animate([{opacity:.18},{opacity:1}],{duration:380});
   }
   if(!links&&idx>=0&&!reduced.matches&&[5,9,13,15,16,35,50,55,61,62,64,65,69,77,78,90,103,106].includes(+panel.dataset.atlas)){
    const rects=ids.map(i=>text[i].getBBox());
    for(const [j,r] of rects.entries()){
     const badge=svgItem('circle',{cx:r.x+r.width/2,cy:r.y-11,r:6,fill:'var(--trace)',stroke:'var(--paper)','stroke-width':2});
     layer.append(badge);
     const prev=frames[idx-1]?.[0],prior=prev&&text[prev[Math.min(j,prev.length-1)]].getBBox();
     const dx=prior?prior.x+prior.width/2-r.x-r.width/2:-10,dy=prior?prior.y-r.y:-10;
     badge.animate([{transform:'translate('+dx+'px,'+dy+'px)',opacity:.45},{transform:'translate(0,0)',opacity:1}],{duration:640,easing:'ease-in-out'});
    }
   }
   if(links&&!reduced.matches)for(const route of links.flatMap(i=>{
    const original=paths[i],segments=original.getAttribute('d').split(/(?=M)/);
    if(segments.length===1)return [original];
    return segments.map(d=>svgItem('path',{d,fill:'none'}));
   })){

    if(!route)continue;
    const line=route.cloneNode(false);
    line.removeAttribute('marker-end');line.setAttribute('stroke','var(--trace)');line.setAttribute('stroke-width',7);
    line.setAttribute('stroke-dasharray','10 10');layer.prepend(line);
    const packet=svgItem('rect',{x:-10,y:-10,width:20,height:20,rx:5,fill:'var(--trace)',stroke:'var(--paper)','stroke-width':3});
    layer.append(packet);
    const length=route.getTotalLength();
    const points=Array.from({length:65},(_,j)=>{const p=route.getPointAtLength(length*j/64);return {transform:'translate('+p.x+'px,'+p.y+'px)'}});
    packet.animate(points,{duration:1250,easing:'ease-in-out',fill:'forwards'}).onfinish=()=>packet.remove();
   }
   if(ids.length&&drawing.scrollWidth>drawing.clientWidth+1){
    const rect=text[ids[0]].getBoundingClientRect(),view=drawing.getBoundingClientRect();
    if(rect.left<view.left||rect.right>view.right)drawing.scrollBy({left:rect.left-view.left+(rect.width-view.width)/2,behavior:reduced.matches?'instant':'smooth'});
   }
  }
  if(play){
   const tick=()=>{
    if(!panel.isConnected||document.hidden)return stop();
    if(at===frames.length-1){stop();return}
    show(at+1);
    timer=setTimeout(tick,Math.max(1950,frames[at][1].length*29));
   };
   play.onclick=()=>{
    if(timer)return stop();
    running?.();running=stop;
    if(at===frames.length-1)at=-1;
    play.textContent='Ⅱ Pause';tick();
   };
   select('next').onclick=()=>{stop();show(at+1);stop()};
   select('back').onclick=()=>{stop();show(at-1);stop()};
   show(-1);
  }
  expand.onclick=()=>{
   if(dialog)return dialog.close();
   const anchor=document.createComment('diagram');
   panel.before(anchor);
   dialog=document.createElement('dialog');dialog.className='atlas-dialog prose';
   dialog.setAttribute('aria-label',svg.querySelector('title').textContent);
   document.body.append(dialog);dialog.append(panel);
   expand.textContent='× Close';expand.setAttribute('aria-label','Close diagram');
   dialog.onclose=()=>{
    stop();anchor.replaceWith(panel);dialog.remove();dialog=null;
    expand.textContent='⤢ Expand';expand.setAttribute('aria-label','Enlarge diagram');expand.focus({preventScroll:true});
   };
   dialog.showModal();expand.focus();
  };
 }
 const scan=root=>root.querySelectorAll('.atlas').forEach(setup);
 scan(document);
 const reader=document.querySelector('[data-reader-body]');
 if(reader)new MutationObserver(()=>scan(reader)).observe(reader,{childList:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)running?.()});
})();
