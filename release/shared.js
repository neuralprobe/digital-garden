;(()=>{
 const slug=location.pathname.match(/^\/posts\/([a-z0-9-]+)\/?$/)?.[1];
 if(!slug||!window.CSS?.highlights||!window.Highlight)return;
 const endpoint='/api/highlights/'+slug;
 const blocks=new Map([...document.querySelectorAll('article [data-anchor]')].map(el=>[el.dataset.anchor,el]));
 const ink=new Highlight();
 CSS.highlights.set('garden-readers',ink);
 const menu=document.createElement('div'),button=document.createElement('button'),hint=document.createElement('span');
 menu.className='garden-selection';menu.hidden=true;
 button.type='button';hint.setAttribute('role','status');
 menu.append(button,hint);document.body.append(menu);
 let items=[],action,busy=false,ready=false,version=0,timeout;
 function rangeFor({block,lo,hi}){
  const el=blocks.get(block);if(!el)return;
  const iterator=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
  const range=new Range();
  for(let n,offset=0;(n=iterator.nextNode());offset+=n.length){
   if(lo>=offset&&lo<offset+n.length)range.setStart(n,lo-offset);
   if(hi<=offset+n.length){range.setEnd(n,hi-offset);return range}
  }
 }
 function paint(rows){
  ink.clear();items=[];
  for(const m of rows){
   const range=rangeFor(m);
   if(range){ink.add(range);items.push({...m,range})}
  }
 }
 async function load(){
  const current=++version;
  try{
   const res=await fetch(endpoint,{cache:'no-store'});
   if(!res.ok)return;
   const rows=await res.json();
   if(current===version){paint(rows);ready=true}
  }catch{}
 }
 function hide(){if(!busy){menu.hidden=true;action=null;clearTimeout(timeout)}}
 function offer(rect,label,message,next){
  clearTimeout(timeout);action=next;button.hidden=!next;button.textContent=label;
  hint.textContent=message;menu.hidden=false;
  menu.style.left=Math.max(6,Math.min(innerWidth-menu.offsetWidth-6,(rect.left+rect.right-menu.offsetWidth)/2))+'px';
  menu.style.top=Math.max(4,rect.top>menu.offsetHeight+12?rect.top-menu.offsetHeight-8:Math.min(innerHeight-menu.offsetHeight-4,rect.bottom+8))+'px';
  if(!next)timeout=setTimeout(hide,2600);
 }
 function existing(m){
  offer(m.range.getBoundingClientRect(),'Remove highlight',m.mine?'':'Shared by another reader',m.mine?{remove:m.id}:null);
 }
 function selection(){
  if(busy)return;
  hide();
  const s=getSelection();if(!s.rangeCount||s.isCollapsed)return;
  const r=s.getRangeAt(0),start=r.startContainer;
  const el=(start.nodeType===1?start:start.parentElement)?.closest('[data-anchor]');
  if(!el||!el.contains(r.endContainer))return;
  const text=r.toString(),trim=text.trim();if(trim.length<2)return;
  const prefix=r.cloneRange();prefix.selectNodeContents(el);prefix.setEnd(r.startContainer,r.startOffset);
  const block=el.dataset.anchor,lo=prefix.toString().length+text.indexOf(trim),hi=lo+trim.length;
  const rect=r.getBoundingClientRect();
  if(rect.bottom<0||rect.top>innerHeight)return;
  if(!ready)return offer(rect,'','Highlights unavailable');
  const other=items.find(m=>m.block===block&&lo<m.hi&&m.lo<hi);
  if(other)return existing(other);
  if([...el.querySelectorAll('mark')].some(mark=>r.intersectsNode(mark)))return offer(rect,'','Author highlight');
  if(trim.length>180)return offer(rect,'','Select up to 180 characters');
  offer(rect,'Highlight','Visible to everyone',{block,lo,hi});
 }
 button.onpointerdown=e=>e.preventDefault();
 button.onclick=async()=>{
  if(busy||!action)return;
  const data=action,rect=menu.getBoundingClientRect();
  busy=true;button.disabled=true;version++;
  try{
   const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
   if(!res.ok)throw Error(res.status===409?'Already marked or temporarily limited':'Could not save the change');
   const {id}=await res.json();
   paint(data.remove?items.filter(m=>m.id!==id):items.concat({...data,id,mine:true}));
   getSelection().removeAllRanges();menu.hidden=true;action=null;
  }catch(err){offer(rect,'',err.message)}
  finally{busy=false;button.disabled=false;load()}
 };
 let debounce;
 document.addEventListener('selectionchange',()=>{
  clearTimeout(debounce);
  if(!getSelection().isCollapsed)debounce=setTimeout(selection,180);
  else if(action?.block)hide();
 });
 document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target))hide()});
 document.addEventListener('click',e=>{
  if(busy||!getSelection().isCollapsed||!e.target.closest('[data-anchor]')||e.target.closest('a'))return;
  const hit=items.find(m=>[...m.range.getClientRects()].some(r=>r.left<=e.clientX&&r.right>=e.clientX&&r.top<=e.clientY&&r.bottom>=e.clientY));
  if(hit)existing(hit);
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()});
 addEventListener('scroll',hide,{passive:true});
 addEventListener('resize',hide);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!busy)load()});
 setInterval(()=>{if(!document.hidden&&!busy)load()},60000);
 load();
})();
