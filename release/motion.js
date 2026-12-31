// Computed, text-based diagrams. No frames, canvas bitmaps or external libraries.
const figureTypes = {
 cache:['Inside a four-way cache','Physical address','0xA54','0x2A54','0xA7F'],
 refill:['Which byte arrives first?','Requested beat','2','0','3','1'],
 pipe:['Five stages, one dependency','Sequence','Load → add','Add → add'],
 mesi:['Who owns this cache line?','Writer','Core B','Core A'],
 banks:['One request per bank per cycle','Stride in words','2','1','3','4'],
 tlb:['A hit can still fault','Access','Write','Read'],
 vliw:['One loop, two resource limits','Memory slots','1','2'],
 network:['One load, three possible paths','Data found in','DRAM','L2','L1'],
 dram:['Same bank, different cost','Bank state','Wrong row','Closed','Row hit'],
 nested:['The cost of a nested walk','Levels per table','4','3','2'],
 amat:['A small cost on every access','Miss rate','2%','1%','5%'],
 overlap:['Independent work hides latency','Work available','3 cycles','0 cycles','6 cycles']
};
function mount(fig){
 const [title,label,...opts]=figureTypes[fig.dataset.motion];
 fig.innerHTML='<div class="diagram-top"><strong>'+title+'</strong><label>'+label+' <select>'+opts.map(x=>'<option>'+x+'</option>').join('')+'</select></label></div><div class="matrix"></div><div class="explain" aria-live="polite"></div><div class="transport"><button type="button" data-run>▶ Play</button><button type="button" aria-label="Previous step">←</button><button type="button" aria-label="Next step">→</button><output></output><button type="button">Reset</button></div>';
 const select=fig.querySelector('select'),grid=fig.querySelector('.matrix'),buttons=fig.querySelectorAll('button'),caption=fig.querySelector('.explain');
 if(fig.dataset.motion==='cache'){
 const field=document.createElement('input');field.setAttribute('aria-label','Custom hexadecimal address');field.value=select.value;field.maxLength=14;field.spellcheck=false;select.after(field);
 field.oninput=()=>{const ok=/^(0x)?[0-9a-f]{1,12}$/i.test(field.value);field.setCustomValidity(ok?'':'Enter up to 12 hexadecimal digits');buttons.forEach(b=>b.disabled=!ok);if(ok)reset();else{pause();caption.textContent='Enter up to 12 hexadecimal digits.'}};
 select.onchange=()=>{field.value=select.value;field.oninput()};
 }else select.onchange=()=>reset();
 let step=0,last=-1,timer;
 function render(){
 const v=select.value,n=parseInt(v),rows=[],say=[];
 const row=(name,cells,hot=[],done=[])=>rows.push([name,cells,hot,done]);
 const path=(name,cells)=>row(name,cells,[step],cells.map((_,i)=>i).filter(i=>i<step));
 switch(fig.dataset.motion){
 case 'cache':{
 const addr=parseInt(fig.querySelector('input').value,16);
 if(!Number.isSafeInteger(addr)||!fig.querySelector('input').validity.valid){pause();return}
 const set=Math.floor(addr/64)%128,tag=Math.floor(addr/8192),offset=addr%64;
 const tags=[0,3,7,10],way=tags.indexOf(tag);
 row('48 bits',['Tag · '+tag.toString(16).toUpperCase(),'Set '+set,'Byte '+offset],[step===0?1:step===1?0:2]);
 row('Set '+set,tags.map((t,i)=>'W'+i+' · '+t.toString(16).toUpperCase()),step===1?[0,1,2,3]:[],step>=2?[way]:[]);
 row('Result',['Compare','Hit','Miss'],[step<2?0:way>=0?1:2]);
 say.push('Bits 6–12 select set '+set+' of 128. The six low bits locate byte '+offset+'.','Compare the 35-bit tag with all four valid ways. Each example set starts with the same four sample tags in hex.',way<0?'No tag matches. Fetch the line starting at 0x'+(addr-offset).toString(16)+'.':'Way '+way+' matches. Select byte '+offset+' from this 64-byte line.');break}
 case 'refill':{
 for(const [name,start] of [['In order',0],['Wrapped',n]]){
 const seq=[0,1,2,3].map(i=>(i+start)%4);
 row(name,seq.map(i=>'B'+i),[step],seq.indexOf(n)<step?[seq.indexOf(n)]:[])}
 for(let i=0;i<4;i++)say.push('Transfer '+(i+1)+' of 4. '+(i===0?'The wrapped burst delivers B'+n+' now. ':'')+(i===n?'The in-order burst delivers the requested beat now.':i<n?'The in-order load still waits.':'Both loads have their data.')+(i===3?' Both refills moved 64 bytes.':''));break}
 case 'pipe':{
 const stall=!select.selectedIndex,seq=['IF','ID','EX','MEM','WB'];
 path(stall?'Load':'Add',seq.concat(stall?['','']:['']));
 path('Uses it',['', 'IF','ID',...(stall?['Hold']:[]),'EX','MEM','WB']);
 say.push('Fetch the producer.','Decode the producer and fetch its consumer.','The consumer needs the result in its next EX stage.',stall?'The load only produces data at the end of MEM. Hold the consumer for one cycle.':'Forward the ALU result directly to EX.');
 if(stall)say.push('Forward the loaded value into EX.');say.push('The consumer crosses MEM.','Write the result back.');break}
 case 'mesi':{
 const states=[['I','E','S'],['I','I','S']];
 states[0][3]=select.selectedIndex?'M':'I';states[1][3]=select.selectedIndex?'I':'M';
 path('Core A',states[0]);path('Core B',states[1]);say.push('Both caches start invalid.','A reads the clean line. No other cache holds it, so A receives Exclusive.','B reads the same line. Both copies are now Shared.',v+' obtains write permission, invalidates its peer, then writes. Only the writer holds Modified.');break}
 case 'banks':{
 const seq=[0,1,2,3,4,5,6,7].map(i=>(i*n)%8);
 row('Bank',[0,1,2,3,4,5,6,7],[seq[step]],seq.slice(0,step));
 row('Word',seq.map((_,i)=>i*n),[step]);
 seq.forEach((b,i)=>say.push('Word '+i*n+' maps to bank '+b+'. '+new Set(seq.slice(0,i+1)).size+' distinct banks so far. Repeated banks must serialize a simultaneous batch.'));break}
 case 'tlb':path('Page',['VPN 3','PFN 9','R only',select.selectedIndex?'Read':'Fault']);say.push('Virtual address 0x3028 splits into page 3 and offset 0x028.','The TLB holds page 3 → frame 9. No page-table walk is required.','The cached permission allows reads only.',select.selectedIndex?'Read physical address 0x9028.':'The write faults before changing memory. The TLB lookup still hit.');break;
 case 'vliw':path('Memory',['Load','Store',n===1?'2 cycles':'1 cycle']);path('Bound',['2 ops',n+' / cycle','II ≥ '+(3-n)]);say.push('Each iteration loads one value and stores one result.','In steady state, loads and stores can belong to different iterations.','Resource bound = ceil(2 / '+n+'). Dependencies can impose a larger interval.');break;
 case 'network':{
 const seq=['Core','L1','L2','DRAM'].slice(0,4-select.selectedIndex);path('Request',seq);say.push('Issue a load with translation already complete.',...seq.slice(1).map(x=>x===v?x+' supplies the line. Deeper levels see no request.':x+' misses. Continue to the next level.'));break}
 case 'dram':{
 const seq=['PRE','ACT','READ','Data'].slice(select.selectedIndex);path('Bank',seq);say.push(...seq.map(x=>({PRE:'Close the previously active row.',ACT:'Activate the requested row into the row buffer.',READ:'Select the requested columns.',Data:'Return the burst. Stages show command order, not equal durations.'})[x]));break}
 case 'nested':{
 const counts=Array.from({length:n+1},(_,i)=>(i+1)*(n+1));path('Reads',counts);
 say.push(...counts.map((c,i)=>i===n?'The final translation and data read bring the total to '+c+' accesses, assuming no cache hits.':'Guest PTE '+(i+1)+' needs '+n+' nested lookups and its own read. Running total: '+c+'.'));break}
 case 'amat':path('Cycles',['1',n+'% × 80',String(1+n*.8)]);say.push('Every request pays one cycle for the lookup.','Each miss adds 80 cycles. Average penalty: '+n*.8+' cycles.','Average = '+(1+n*.8)+' cycles per request, ignoring overlap.');break;
 case 'overlap':path('Load',['1','2','3','4','5','6']);path('Core',Array.from({length:6},(_,i)=>i<n?'Work':'Wait'));for(let i=0;i<6;i++)say.push('Cycle '+(i+1)+'. '+(i<n?'Execute an independent operation.':'Wait for the load.')+' Visible stall: '+Math.max(0,i+1-n)+' cycles so far.');break;
 }
 last=say.length-1;
 const prev=[...grid.querySelectorAll('.track')].map(t=>t.querySelector('.hot')?.getBoundingClientRect());
 grid.innerHTML=rows.map(([name,cells,hot,done])=>'<div class="lane"><b>'+name+'</b><div class="track" style="--cols:'+cells.length+'">'+cells.map((s,i)=>'<span class="'+(hot.includes(i)&&s!==''?'hot':done.includes(i)?'done':'')+'">'+s+'</span>').join('')+'</div></div>').join('');
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const prevStep=Number(fig.dataset.frame||0);
   const current=[...grid.querySelectorAll('.track')];
   const modes=['cache','vliw'];
   const connections=modes.includes(fig.dataset.motion);
   current.forEach((track,i)=>{
    const hot=track.querySelector('.hot');
    if(!hot)return;
    let start=prev[i];
    if(connections){
      if(i!==step||!step)return;
      start=prev[i-1];
    }
    if(!start||prevStep===step)return;
    const end=hot.getBoundingClientRect();
    const dx=start.left+start.width/2-end.left-end.width/2;
    const dy=start.top+start.height/2-end.top-end.height/2;
    const distance=Math.hypot(dx,dy);
    if(distance<2)return;
    const packet=document.createElement('i');packet.className='packet';hot.append(packet);
    const frames=[{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'translate(0,0)'}];
    if(dy)frames.splice(1,0,{transform:'translate('+dx+'px,'+dy/2+'px)'},{transform:'translate(0,'+dy/2+'px)'});
    packet.animate(frames,{duration:750,easing:'ease-in-out'}).onfinish=()=>packet.remove();
   });
 }
 fig.dataset.frame=step;
 caption.textContent=say[step];fig.querySelector('output').textContent=(step+1)+' / '+say.length;
 buttons[1].disabled=step===0;buttons[2].disabled=step===last;
 if(step===last)pause();else if(!timer)buttons[0].textContent='▶ Play';
 }
 function pause(){clearInterval(timer);timer=null;buttons[0].textContent=step===last?'↻ Replay':'▶ Play';fig.classList.remove('running')}
 function reset(){step=0;pause();render()}
 buttons[0].onclick=()=>{if(timer)return pause();if(step===last)reset();fig.classList.add('running');buttons[0].textContent='Ⅱ Pause';timer=setInterval(()=>{if(!fig.isConnected||document.hidden)return pause();step++;render()},1700)};
 buttons[1].onclick=()=>{step--;pause();render()};buttons[2].onclick=()=>{step++;pause();render()};buttons[3].onclick=reset;
 reset();
}
function hydrate(){document.querySelectorAll('[data-motion]:empty').forEach(mount)}
hydrate();
const reader=document.querySelector('[data-reader-body]');
if(reader)new MutationObserver(hydrate).observe(reader,{childList:true});
