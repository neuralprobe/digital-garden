// Numeric examples use explicit assumptions. All drawing units refer to the viewBox.
const range=n=>Array.from({length:n},(_,i)=>i);
const ink='var(--diagram-text)',paper='var(--diagram-panel)';
const palette=['var(--diagram-strong)','var(--diagram-accent)','var(--diagram-plum)','var(--diagram-slate)'];
const text=(x,y,t,size=21,align='middle',bold=550)=>`<text x="${x}" y="${y}" font-family="system-ui,sans-serif" font-size="${size}" font-weight="${bold}" text-anchor="${align}" fill="${ink}">${t}</text>`;
const path=(d,stroke=ink,width=2)=>`<path d="${d}" stroke="${stroke}" stroke-width="${width}" fill="none" stroke-linejoin="round"/>`;
const box=(x,y,w,h,c=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="var(--diagram-surface)" stroke="${palette[c]}" stroke-width="3" rx="11"/>`;
function drawing(title,sub,body){
 return `<svg class="themed-diagram-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 570" role="img" aria-label="${title}"><title>${title}</title><desc>${sub}</desc><rect width="1100" height="570" fill="${paper}"/>${text(42,55,title,32,'start',750)+text(42,93,sub,20,'start')+body}</svg>`;
}
function chart(title,sub,xlabel,ylabel,xs,max,curves){
 const X=x=>106+900*(x-xs[0])/(xs.at(-1)-xs[0]),Y=y=>460-245*y/max;
 let body=text(48,183,ylabel,18,'start',700)+text(550,545,xlabel,20);
 for(let i=0;i<=4;i++){
  const y=i*max/4;
  body+=path('M106 '+Y(y)+'h900','var(--diagram-border)',1)+text(88,Y(y)+6,+y.toFixed(2),17,'end');
 }
 for(const x of xs)body+=text(X(x),499,x,18);
 curves.forEach(([name,f],k)=>{
  const color=palette[k],x=60+345*k;
  body+=path('M'+x+' 136h36',color,5)+text(x+48,142,name,18,'start');
  body+=path(range(129).map(i=>{const v=xs[0]+(xs.at(-1)-xs[0])*i/128;return (i?'L':'M')+X(v)+' '+Y(f(v))}).join(' '),color,5);
  for(const v of xs)body+='<circle cx="'+X(v)+'" cy="'+Y(f(v))+'" r="6" fill="'+color+'"/>';
 });
 return drawing(title,sub,body);
}
function matrix(id){
 const wave=id===106;
 const rows=wave?4:3,cols=wave?4:3;
 let body='';
 for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
  const x=370+j*98,y=168+i*82;
  body+=box(x,y,84,64,(i+j)%4)+text(x+42,y+40,wave?'t = '+(i+j):'C'+i+j,20);
 }
 for(let i=0;i<rows;i++){
  const x=412+i*98,y=200+i*82;
  body+=text(220,y+7,wave?'A'+i+' →':'A'+i+'k',21)+path('M263 '+y+'H351l-9 -6m9 6l-9 6',palette[0],3);
  body+=text(x,130,wave?'B'+i:'Bk'+i,20)+path('M'+x+' 138v21l-6 -9m6 9l6 -9',palette[1],3);
 }
 body+=text(805,236,wave?'Start cycle':'One reduction step',21,'start',750)+text(805,280,wave?'t = row + column':'Cij += Aik × Bkj',21,'start')+text(805,331,wave?'One hop per cycle':'Reuse across a row',18,'start')+text(805,360,wave?'Inputs enter skewed':'and down a column',18,'start');
 return drawing(wave?'When does each cell receive its first pair?':'Nine updates from six inputs',wave?'The first matching pair enters the top-left cell at cycle 0. Equal start cycles form a diagonal.':'At fixed k, each activation crosses one row and each weight feeds one column.',body);
}
function lanes(banks){
 let body='';
 for(let r=0;r<3;r++){
  const stride=[1,2,4][r],y=170+r*111;
  body+=text(50,y+35,banks?'Stride '+stride:'Cycle '+r,20,'start',700);
  for(let j=0;j<8;j++){
   const k=banks?stride*j%8:j,x=215+j*102;
   if(r===0)body+=text(x+44,145,banks?'Word '+j:'Lane '+j,17);
   body+=box(x,y,88,63,k%4)+text(x+44,y+39,banks?'B'+k:'e'+(8*r+j),21);
  }
 }
 body+=text(550,527,banks?'Distinct banks per batch: 8, 4, 2. A bank with one port serves one word per cycle.':'Lane j processes elements j, j + 8 and j + 16 in three consecutive issue groups.',20);
 return drawing(banks?'Eight requests to eight interleaved banks':'Eight lanes issue a vector of 24 elements',banks?'Batch starts at word 0. Bank number = (request position × stride) mod 8.':'Assume unit stride, one element per lane per cycle and no stalls.',body);
}
export function redraw(id){
 switch(id){
 case 35:return drawing('Two banks share one data bus','Illustrative intervals only. Bank 1 opens its row while bank 0 serves the first request.',
  ['Bank 0','Bank 1'].map((label,i)=>text(54,235+120*i,label,22,'start')).join('')+
  range(5).map(i=>text(248+175*i,159,'t'+i,19)).join('')+
  [0,1].map(i=>['Activate','Read','Precharge'].map((op,j)=>box(170+175*(i+j),195+120*i,156,65,j)+text(248+175*(i+j),235+120*i,op,22)).join('')).join('')+
  text(54,475,'Data bus',22,'start')+['Bank 0','Bank 1'].map((op,j)=>box(520+175*j,434,156,65,3)+text(598+175*j,475,op,21)).join('')+
  text(550,540,'The reads are staggered. Each burst occupies the shared bus in its own interval.',19));
 case 18:return chart('Where the time goes as a grid is partitioned','Example with fixed work. Compute takes 64/P ms and exchange adds 0.5 × (P − 1) ms.','Workers P','Time (ms)',[1,4,8,12,16,20,24,28,32],64,[['Compute',p=>64/p],['Exchange',p=>.5*(p-1)],['Total',p=>64/p+.5*(p-1)]]);
 case 66:return chart('The roofline changes slope at four FLOPs per byte','100 GB/s of bandwidth and 400 GFLOP/s of compute. Attainable rate = min(100 × intensity, 400).','Arithmetic intensity (FLOP/byte)','GFLOP/s',[0,1,2,3,4,5,6,7,8],400,[['Attainable upper bound',i=>Math.min(100*i,400)]]);
 case 74:return chart('A fixed serial fraction limits speedup','With 2% serial work, speedup = 1 / (0.02 + 0.98/P). The ideal line assumes no serial work.','Processors P','Speedup ×',[1,8,16,24,32,40,48,56,64],64,[['Ideal',p=>p],['2% serial',p=>1/(.02+.98/p)]]);
 case 75:return chart('Communication can erase a speedup','Model: T(P) = 0.02 + 0.98/P + 0.002 × (P − 1). Times are relative to one worker.','Processors P','Speedup ×',[1,8,16,24,32,40,48,56,64],32,[['Without overhead',p=>1/(.02+.98/p)],['With overhead',p=>1/(.02+.98/p+.002*(p-1))]]);
 case 94:return chart('Idle power changes the cost of low utilization','Example: a 200 W server draws 80 W at idle. The facility curve assumes a constant PUE of 1.2.','Utilization (%)','Power (W)',[0,20,40,60,80,100],240,[['Proportional',u=>2*u],['Server',u=>80+1.2*u],['Facility share',u=>1.2*(80+1.2*u)]]);
 case 114:return drawing('One request, three measures of performance','Example: one trillion operations. Add transfer and queue time only to the service measurement.',[["Peak bound",10],["Kernel",20],["Service",50]].map(([name,t],i)=>{const y=160+i*120;return text(52,y+34,name,22,'start')+box(235,y,11*t,52,i)+text(255,y+34,t+' ms',19,'start')+text(835,y+34,(1000/t)+' TFLOP/s',22,'start',700)}).join('')+text(550,531,'20 ms of execution + 12 ms of transfers + 18 ms of queueing = 50 ms per request.',20));
 case 62:case 64:return lanes(id===64);
 case 103:case 106:return matrix(id);
 case 76:return drawing('MESI permissions for one private cache','Selected transitions for a write-back, invalidation-based protocol. Transactions are shown after completion.',
 [['I','No valid copy','Read, no other copy','E'],['E','Clean, exclusive','Local write, no bus request','M'],['M','Dirty, exclusive','Peer read, supply data and flush','S'],['S','Clean, shared','Local write, invalidate peers','M'],['S','Clean, shared','Peer obtains write permission','I']].map(([from,label,event,to],i)=>{const y=135+83*i;return box(65,y,85,55,i%4)+text(107,y+36,from,25)+text(185,y+35,label,20,'start')+text(480,y+35,event,19,'start')+path('M820 '+(y+28)+'h91l-12 -8m12 8l-12 8',palette[0],3)+box(940,y,85,55,1)+text(983,y+36,to,25)}).join(''));
 }
}
