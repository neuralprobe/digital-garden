// Apply to the pinned production graph bundle, preserving its filters and panel controls.
export function patchGraph(src){
 function sub(a,b){
   if(!src.includes(a))throw Error('Graph bundle changed: '+a);
   src=src.replace(a,()=>b);
 }
 sub('to.href=`/posts/${n.slug}/`','to.href=n.type===`page`?`/routine/?card=${n.slug}`:`/posts/${n.slug}/`');
 sub('fetch(`/posts/${n.slug}/`)','fetch(to.href)');
 sub('querySelector(`[data-article]`)','querySelector(n.type!==`page`?`[data-article]`:n.slug===`routine-library`?`.routine-page`:`[data-routine-panel="${n.slug}"]`)');
 sub('r.querySelector(`.article-header`)?.remove(),eo.replaceChildren(r)','if(Q!==n.id)return;r.hidden=false;r.removeAttribute("role");r.querySelector(".article-header")?.remove();r.querySelector(".note-actions")?.remove();if(n.slug==="routine-library"){r.replaceChildren(...Y.nodes.filter(x=>x.type==="page"&&x.id!==n.id).map(x=>{let a=document.createElement("a");a.textContent=x.title;a.href="/routine/?card="+x.slug;a.style.display="block";return a}))}eo.replaceChildren(r);eo.scrollTop=0');
 sub('catch{eo.innerHTML=', 'catch{if(Q!==n.id)return;eo.innerHTML=');
 sub('href="/posts/${n.slug}/"','href="${to.href}"');
 sub('let _=h.append(`g`)',`const springs=new Map;for(const edge of s){const key=[edge.source.id,edge.target.id].sort().join('|');if(!springs.has(key)||edge.relation==='depends_on')springs.set(key,edge)}
 let _=h.append("g")`);
 sub('126+(e.source.radius+e.target.radius)*1.4).strength(.7)','(e.relation==="depends_on"?78:128)+e.source.radius+e.target.radius).strength(e=>e.relation==="depends_on"?.43:.20)');
 sub('else $=ha(r).force(`link`,oa(s)','else $=ha(r).velocityDecay(.32).force(`link`,oa([...springs.values()])');
 sub('-390-e.radius*11','-245-42*c.get(e.id)');
 sub('$.tick(160),x(),$.stop()', '$.tick(135),x(),$.alpha(.085).restart()');
 sub('b.call(Ut()',`b.on("pointerenter.near focus.near",(_,node)=>{
 const near=new Set([node]);for(const edge of s)if(edge.source===node||edge.target===node){near.add(edge.source);near.add(edge.target)}
 b.style("opacity",n=>near.has(n)?1:.26);y.style("opacity",edge=>edge.source===node||edge.target===node?1:.09)
 }).on("pointerleave.near blur.near",()=>{b.style("opacity",null);y.style("opacity",null)});
 b.call(Ut()`);
 sub('e=>e.relation===`wikilink`?.28:.72','e=>e.relation===`wikilink`?.21:.46');
 sub('e=>e.relation===`wikilink`?1:1.8','e=>e.relation===`wikilink`?1:1.3');
 sub('_.attr(`transform`,e.transform)','_.attr(`transform`,e.transform),_.selectAll(".graph-nodes text").style("display",n=>e.transform.k<.55&&c.get(n.id)<6&&n.id!==Q?"none":null)');
 sub('e=>{e.active||$.alphaTarget(.3)','e=>{e.active||$.alphaTarget(.22)');
 const k=src.indexOf('else $=ha(r)');
 return src.slice(0,k)+src.slice(k).replace('radius(e=>e.collisionRadius)','radius(e=>e.radius+14)');
}
