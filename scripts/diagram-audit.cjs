// Optional browser QA after npm run build. Requires playwright-core and Chrome.
// Rasterize each SVG without text and sample its actual background under each label.
const fs=require('node:fs'),{chromium}=require('playwright-core');
const ink=require('../release/ink.json');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
const p=await b.newPage({viewport:{width:1440,height:900}});
const {knowledge}=await import('../release/knowledge.mjs');
const post=id=>fs.readFileSync('dist/posts/'+id+'/index.html','utf8');
const css=fs.readdirSync('dist/_astro').filter(s=>s.endsWith('.css')).map(s=>fs.readFileSync('dist/_astro/'+s,'utf8')).join('')+fs.readFileSync('release/site.css','utf8');
const svgs=Object.keys({...ink,...knowledge}).flatMap(id=>post(id).match(/<svg class="themed-diagram-svg".*?<\/svg>/gs)??[]);
if(svgs.length!==121)throw Error('Diagram count changed');
await p.setContent('<style>'+css+'</style><style>body{display:grid;grid-template-columns:repeat(4,360px);width:1440px;max-width:none;margin:0}.diagram-figure{margin:0!important;border:none;border-radius:0}.diagram-figure svg{width:360px!important;min-width:0!important}section{background:var(--paper);color:var(--ink);font:12px system-ui}</style>'+svgs.map((s,i)=>'<section>'+i+'<div class="diagram-figure atlas">'+s+'</div></section>').join(''));
for(let theme of ['light','dark']){
await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);
await p.waitForTimeout(300);
const report=await p.evaluate(async()=>{
function luminance(rgb){return rgb.map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,v,i)=>a+[.2126,.7152,.0722][i]*v,0)}
let results=[];
for(const svg of document.querySelectorAll('.themed-diagram-svg')){
 const v=svg.viewBox.baseVal;
 const canvas=document.createElement('canvas');canvas.width=v.width;canvas.height=v.height;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 const c=svg.cloneNode(true);c.querySelectorAll('text').forEach(n=>n.remove());
 const css=getComputedStyle(svg);
 let src=new XMLSerializer().serializeToString(c).replace(/var\((--diagram-[\w-]+)(?:,[^)]*)?\)/g,(_,key)=>css.getPropertyValue(key));
 let img=new Image;img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(src);await img.decode();ctx.drawImage(img,0,0);
 const vb=svg.getBoundingClientRect(),k=v.width/vb.width;
 const rect=t=>{const r=t.getBoundingClientRect();return [(r.x-vb.x)*k,(r.y-vb.y)*k,r.width*k,r.height*k]};
 const boxes=[...svg.querySelectorAll('rect')].map(rect);
 let rs=[...svg.querySelectorAll('text')].map((t,i)=>{
 const style=getComputedStyle(t),[x,y,w,h]=rect(t),cx=x+w/2,cy=y+h/2;
 const box=boxes.filter(([a,b,c,d])=>a<cx&&cx<a+c&&b<cy&&cy<b+d).at(-1);
 const samples=[];
 for(let x=-4;x<=4;x++)for(let y=-2;y<=2;y++){
 const val=Array.from(ctx.getImageData(cx+x*w/11,cy+y*h/9,1,1).data);
 if(val[3])samples.push(val.slice(0,3))}
 samples.sort((a,b)=>luminance(a)-luminance(b));
 const bg=samples[Math.floor(samples.length/2)]||[255,255,255];
 const rgb=style.fill.match(/\d+/g).slice(0,3).map(Number);
 const contrast=(r)=>{const l=luminance(bg)+.05,m=luminance(r)+.05;return Math.max(l/m,m/l)};
 const alt=contrast([255,255,255])>contrast([0,0,0])?'w':'b';
 const bound=box&&box[2]<v.width*.96&&h<=box[3]*1.25&&w<box[2]*1.4?box:[0,0,v.width,v.height];
 const available=style.textAnchor==='middle'?2*Math.min(cx-bound[0],bound[0]+bound[2]-cx):style.textAnchor==='end'?x+w-bound[0]:bound[0]+bound[2]-x;
 return {i,t:t.textContent,fg:style.fill,bg:bg.join(','),alt,r:+contrast(rgb).toFixed(2),x,y,w,h,box,size:parseFloat(style.fontSize),scale:Math.min(1,(available-10)/w),outer:x<0||x+w>v.width||y<0||y+h>v.height}
 });
 for(const a of rs)a.conflict=rs.filter(t=>a.i!==t.i&&Math.min(a.x+a.w,t.x+t.w)-Math.max(a.x,t.x)>1&&Math.min(a.y+a.h,t.y+t.h)-Math.max(a.y,t.y)>4).map(t=>t.i);
 results.push(rs)
}
return results});
const problems=report.flatMap((labels,figure)=>labels
 .filter(t=>t.t.trim()&&(t.r<4.5||t.outer||t.conflict.length))
 .map(t=>({figure,text:t.t,contrast:t.r,clipped:t.outer,overlaps:t.conflict})));
console.log(theme,report.length,'diagrams,',report.flat().filter(t=>t.t.trim()).length,'labels');
if(problems.length){console.error(problems);process.exitCode=1}
}
}finally{await b.close()}})()
