;(()=>{
 const slug=location.pathname.match(/^\/posts\/([a-z0-9-]+)\/?$/)?.[1];
 if(!slug)return;
 const endpoint='/api/highlights/'+slug;
 const blocks=new Map([...document.querySelectorAll('article [data-anchor]')].map(el=>[el.dataset.anchor,el]));
 const menu=document.createElement('div'),button=document.createElement('button'),hint=document.createElement('span');
 menu.className='garden-selection';menu.hidden=true;
 button.type='button';hint.setAttribute('role','status');
 const palette=document.createElement('div');
 palette.className='garden-palette';palette.setAttribute('role','group');
 palette.setAttribute('aria-label','Highlight style');
 for(const [style,label] of Object.entries({mint:'Mint',yellow:'Yellow',orange:'Orange',purple:'Purple',underline:'Red underline'})){
  const option=document.createElement('button');
  option.type='button';option.dataset.tint=style;option.title=label;
  option.setAttribute('aria-label',label);
  option.onclick=()=>save(style);
  palette.append(option);
 }
 button.textContent='Remove';button.setAttribute('aria-label','Remove highlight');
 palette.append(button);
 menu.append(palette,hint);document.body.append(menu);
 let items=[],menuY,action,busy=false,ready=false,version=0,timeout;
 // Use the same inline boxes as editorial marks, keeping links and emphasis intact.
 function paint(rows){
  const changed=new Set();
  // Leave static marks in place until the first successful shared snapshot.
  if(!ready)for(const [key,el] of blocks)if(el.querySelector('mark'))changed.add(key);
  const before=new Map(items.map(m=>[m.id,m.style])),after=new Set(rows.map(m=>m.id));
  for(const m of items)if(!after.has(m.id))changed.add(m.block);
  for(const m of rows)if(!before.has(m.id)||before.get(m.id)!==m.style)changed.add(m.block);
  items=rows;
  for(const block of changed){
   const el=blocks.get(block);if(!el)continue;
   for(const mark of el.querySelectorAll('mark'))mark.replaceWith(...mark.childNodes);
   el.normalize();
   const spans=rows.filter(m=>m.block===block).sort((a,b)=>b.lo-a.lo);
   const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
   const nodes=[];
   while(walker.nextNode())nodes.push(walker.currentNode);
   let offset=0;
   for(const node of nodes){
    const start=offset;offset+=node.length;
    if(node.parentElement.closest('mark'))continue;
    for(const m of spans){
     const lo=Math.max(0,m.lo-start),hi=Math.min(node.length,m.hi-start);
     if(lo>=hi)continue;
     if(hi<node.length)node.splitText(hi);
     const part=lo?node.splitText(lo):node;
     const mark=document.createElement('mark');
     mark.dataset.readerId=m.id;
     mark.dataset.tint=m.style||'mint';
     part.replaceWith(mark);mark.append(part);
     if(!lo)break;
    }
   }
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
 function offer(rect,message,next){
  menuY=scrollY;clearTimeout(timeout);action=next;palette.hidden=!next;button.hidden=!next?.edit;
  for(const option of palette.querySelectorAll('[data-tint]')){
   option.setAttribute('aria-pressed',String(option.dataset.tint===next?.style));
  }
  hint.textContent=message;menu.hidden=false;
  menu.style.left=Math.max(6,Math.min(innerWidth-menu.offsetWidth-6,(rect.left+rect.right-menu.offsetWidth)/2))+'px';
  menu.style.top=Math.max(4,rect.top>menu.offsetHeight+12?rect.top-menu.offsetHeight-8:Math.min(innerHeight-menu.offsetHeight-4,rect.bottom+8))+'px';
  if(!next)timeout=setTimeout(hide,2600);
 }
 function existing(m,rect){
  offer(rect,'Changes apply to everyone',{edit:m.id,style:m.style});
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
  if(!ready)return offer(rect,'Highlights unavailable');
  const other=items.find(m=>m.block===block&&lo<m.hi&&m.lo<hi);
  if(other)return existing(other,rect);
  if(trim.length>180)return offer(rect,'Select up to 180 characters');
  offer(rect,'Visible to everyone',{block,lo,hi});
 }
 menu.onpointerdown=e=>e.preventDefault();
 button.onclick=()=>save(null);
 async function save(style){
  if(busy||!action)return;
  if(style&&action.style===style)return hide();
  const data=style?{...action,style}:{remove:action.edit},rect=menu.getBoundingClientRect();
  busy=true;button.disabled=true;version++;
  try{
   const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
   if(!res.ok)throw Error(res.status===409?'Already marked or temporarily limited':'Could not save the change');
   const {id}=await res.json();
   if(data.edit)paint(items.map(m=>m.id===id?{...m,style}:m));
   else paint(data.remove?items.filter(m=>m.id!==id):items.concat({...data,id}));
   getSelection().removeAllRanges();menu.hidden=true;action=null;
  }catch(err){offer(rect,err.message)}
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
  const mark=e.target.closest('mark[data-reader-id]');
  const hit=mark&&items.find(m=>m.id===mark.dataset.readerId);
  if(hit)existing(hit,mark.getBoundingClientRect());
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()});
 addEventListener('scroll',()=>{if(scrollY!==menuY)hide()},{passive:true});
 addEventListener('resize',hide);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!busy)load()});
 setInterval(()=>{if(!document.hidden&&!busy)load()},60000);
 load();
})();
