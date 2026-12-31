import {knowledge,knowledgeSVG} from './knowledge.mjs';
import ink from './ink.json' with {type:'json'};
import {redraw} from './plots.mjs';
import {steps} from './traces.mjs';

// Each entry records the original SVG title and per-label decisions in DOM order.
// "-" preserves the original color. w/b request white/black on the measured fill.
function repair(svg,[id,title,light,dark]){
 if(!svg.includes('>'+title+'</title>')) throw Error('Recheck diagram '+id);
 let i=0;
 svg=svg.replace(/<text\b([^>]*)>(.*?)<\/text>/gs,(_,attrs,content)=>{
  const n=i++;
  let a=light[n],b=dark[n];
  if(content==='farther / larger'){
   attrs=attrs.replace('x="1070"','x="1130"');a='b';b='w';
  }
  if(id===29&&n===4)content='Vector: data lanes';
  if(id===54&&n===48){attrs=attrs.replace('x="850"','x="862"').replace('y="520"','y="527"');content='match Q tags'}

  if(id===36&&n===2)content='tag  ·  index  ·  offset';
  if(id===37&&n===1)attrs=attrs.replace('font-size="21"','font-size="23"');
  if(id===36&&n===2)attrs=attrs.replace('font-size="16"','font-size="19"');
  if(id===77&&n===7)content='X=0 · E';
  if(id===77&&n===23)content='clean exclusive fill';
  if(id===112&&n===4)attrs=attrs.replace('y="625"','y="644"');
  if(id===112&&n===5)attrs=attrs.replace('y="650"','y="670"');
  return '<text'+attrs+((a==='-'&&b==='-')?'':' data-ink="'+a+b+'"')+'>'+content+'</text>';
 });
 if(i!==light.length||i!==dark.length)throw Error('Recheck label count '+id);
 if(id===52)svg=svg.replace('M517 282H550M790 282H890','M517 282H550').replace('</svg>','<path d="M790 282H890" fill="none" stroke="var(--diagram-accent)" stroke-width="4"/></svg>');
 if(id===36)svg=svg.replace('M745 155H850M745 285H850','M745 155H850').replace('</svg>','<path d="M985 200V230" stroke="var(--diagram-accent)" stroke-width="5"/><path d="M975 224h20l-10 14z" fill="var(--diagram-accent)"/><path d="M745 285H850" fill="none" stroke="var(--diagram-accent)" stroke-width="5"/></svg>');
 if(id===38)svg=svg.replace(/<path [^>]*d="M855 305V385"[^>]*><\/path>/,
  [428,573,718,862].map(x=>'<path fill="none" d="M855 305V350H'+x+'V390" stroke="var(--diagram-accent)" stroke-width="4" marker-end="url(#arrow)"></path>').join(''));
 if(id===41)svg=svg.replace('M440 260v80h295v-80','M440 260V330H1035V270').replace('m735 340-10-16h20z','M1035 260l-10 16h20z').replace('</svg>','<text x="660" y="318" font-size="18" fill="var(--diagram-text)">TLB hit</text></svg>');
 if(id===32)svg=svg.replace('stop-color="var(--diagram-border, #e8e2d5)"','stop-color="var(--diagram-bg)"').replace('M1050 535V190','M1110 535V190').replace('M150 190V535','M90 190V535');
 return svg;
}
export function diagrams(slug,body){
 const custom=knowledge[slug];
 if(!ink[slug]&&!custom) return body;
 let pos=0;
 const out=body.replace(/<!-- card-branch -->|<div class="diagram-figure">(<svg class="themed-diagram-svg".*?<\/svg>)\s*<\/div>/gs,(_,original)=>{
  const record=ink[slug]?.[pos],id=custom?.[pos]??record[0];
  pos++;
  const svg=(custom?knowledgeSVG(id):redraw(id)||repair(original,record))
   .replace(/\bid="([^"]+)"/g,'id="d'+id+'-$1"').replace(/url\(#/g,'url(#d'+id+'-')
   .replace(/<style>.*?<\/style>/gs,'')
   .replace('role="img"','role="img" data-figure="'+id+'"');
  const trace=steps[id];
  const labelCount=(svg.match(/<text /g)||[]).length;
  const paths=(svg.replace(/<defs>.*?<\/defs>/gs,'').match(/<path /g)||[]).length;
  for(const [labels,caption,links] of trace||[]){
   if(!caption||labels.some(n=>n>=labelCount)||links?.some(n=>n>=paths))throw Error('Invalid step in diagram '+id);
  }
  return '<div class="diagram-figure atlas" data-atlas="'+id+'"><div class="drawing">'+svg+'</div><div class="figure-controls">'+(trace?'<button type="button" data-play>▶ Play</button><button type="button" data-back aria-label="Previous step">←</button><button type="button" data-next aria-label="Next step">→</button><output></output>':'')+'<button type="button" data-expand aria-label="Enlarge diagram">⤢ Expand</button></div>'+(trace?'<div class="figure-caption" aria-live="polite"></div><script type="application/json" data-trace>'+JSON.stringify(trace).replaceAll('<','\\u003c')+'</script>':'')+'</div>';
 });
 if(pos!==(custom||ink[slug]).length)throw Error('Missing figure '+slug+' '+pos);
 return out;
}
