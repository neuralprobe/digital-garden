import editions from './editions.json' with {type:'json'};
const words = /\b(?:instruction set architecture|microarchitecture|power density|register renaming|data dependence|cache coherence|virtual memory|address translation|instruction-level parallelism|data-level parallelism|thread-level parallelism|memory hierarchy|temporal locality|spatial locality|miss penalty|miss rate|row buffer|physical address|critical-word-first|early restart|page fault|page-table walk|nested paging|page offset|TLB hit|TLB miss|MSHR|bandwidth|hit time|software pipelining|predication|initiation interval|critical path|control dependence|reorder buffer|reservation stations?|branch prediction|loop unrolling|forwarding|vector length|bank conflicts?|arithmetic intensity|coalescing|divergence|occupancy|strong scaling|weak scaling|exclusive permission|false sharing|sequential consistency|store buffer|first-touch allocation|tail latency|oversubscription|PUE|systolic array|data reuse|quantization|speedup|Amdahl.s law|latency|throughput|Zettelkasten|digital garden|knowledge continuity|agent continuity)\b/gi;
export function enhance(id,body){
 const edit=editions[id];
 if(edit){
 body=body.replace(/<p>All seven articles are editorial drafts.*?<\/p>/,'')
 .replace('When all MSHRs are occupied, the cache becomes structurally blocking even if its data array could serve hits.','When all MSHRs are occupied, a miss to a new block must wait. Whether hits or requests to an already outstanding block can proceed depends on the controller and its queues.');
 let {text,section,motion,link}=edit;
 if(link)text=text.replace(link[0],'<a href="/posts/'+link[1]+'/">'+link[0]+'</a>');
 const addition='<p class="worked">'+text+'</p>'+(motion?'<figure class="kinetic" data-motion="'+motion+'"></figure>':'');
 const index=section?body.indexOf('<h2 id="'+section+'"'):0;
 if(index<0)throw Error(id);
 const end=body.indexOf('</p>',index);
 if(end<0)throw Error('paragraph missing: '+id);
 body=body.slice(0,end+4)+addition+body.slice(end+4);
 }
 const used=new Set();
 return body.replace(/<p(?: class="worked")?>[\s\S]*?<\/p>/g,p=>{
 if(p.includes('<mark')||used.size>=8)return p;
 let inside=0,done=false;
 return p.split(/(<[^>]+>)/).map(token=>{
 if(token.startsWith('<')){
 if(/^<(a|code|span|math|svg|sup|sub)\b/.test(token)&&!token.endsWith('/>'))inside++;
 if(/^<\/(a|code|span|math|svg|sup|sub)>/.test(token))inside--;
 return token
 }
 if(inside||done)return token;
 return token.replace(words,w=>{
 if(done||used.has(w.toLowerCase()))return w;
 used.add(w.toLowerCase());done=true;return '<mark>'+w+'</mark>'
 })
 }).join('')
 });
}
