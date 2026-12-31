import {anchorNotes} from './anchors.mjs';
import {diagrams} from './diagrams.mjs';
import fs from 'node:fs';
import {parse} from 'yaml';
import {createHash} from 'node:crypto';
import {enhance} from './notes.mjs';
import {patchGraph} from './graph.mjs';
const read=p=>fs.readFileSync(p,'utf8');
const write=(p,s)=>fs.writeFileSync('dist/'+p,s);
const hash=s=>createHash('sha256').update(s).digest('hex').slice(0,10);
const books=parse(read('notebooks/library.yaml'));
const graph=JSON.parse(read('baseline/graph/index.html').match(/(\{"edges":.*?\})<\/script>/s)[1]);
const docs=new Map(graph.nodes.filter(n=>n.type!=='page'&&n.visibility==='public').map(n=>[n.slug,n]));
// Routine cards have stable tab URLs and remain separate from blog posts.
const routines=new Map([['routine',{title:'Overview',summary:'How I balance engineering, learning, and my physical and mental health.',url:'/routine/'}]]);
const routinePage=read('baseline/routine/index.html');
for(const [,id,title,summary] of routinePage.matchAll(/data-routine-target="([^"]+)"[^>]*>.*?<strong>([^<]+)<\/strong><em>([^<]+)<\/em>/gs)){
 routines.set(id,{title,summary,url:'/routine/?card='+id+'#routine-detail'});
}
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const flatten=x=>typeof x==='string'?[x]:Object.values(x)[0].flatMap(flatten);
const locate=slug=>books.find(b=>flatten(b).includes(slug));
const root='computer-architecture-reading-map';
for(const b of books){
 const ids=flatten(b);
 if(new Set(ids).size!==ids.length||ids.some(id=>!docs.has(id)&&!routines.has(id))) throw Error('Invalid notebook '+Object.keys(b));
}
for(const id of [...docs.keys(),...routines.keys()])if(!locate(id))throw Error('Unassigned '+id);
const url=id=>routines.get(id)?.url??'/posts/'+id+'/';
function tree(item,here='',depth=0){
 if(typeof item==='string'){
 const n=routines.get(item)??docs.get(item), letter=item.match(/appendix-([a-m])-/)?.[1];
 const label=item===root?'Reading Map':n.type==='index'?'Overview':(letter?letter.toUpperCase()+' · ':'')+n.title;
 return '<a class="leaf" href="'+url(item)+'" '+(here===item?'aria-current="page"':'')+'>'+esc(label)+(!here?'<small>'+esc(n.summary)+'</small>':'')+'</a>';
 }
 const [title,children]=Object.entries(item)[0],ids=flatten(item);
 const active=ids.includes(here);
 return '<details data-group="'+esc(title)+'" '+(active?'data-path open':(here==='routine'||(!here&&!depth&&item===books[0]))?'open':'')+'><summary><span>'+esc(title)+'</span><i>'+ids.length+'</i></summary><div>'+children.map(x=>tree(x,here,depth+1)).join('')+'</div></details>';
}
const library='<section class="shelf"><p class="eyebrow">'+books.length+' notebooks · '+docs.size+' notes · '+(routines.size-1)+' routines</p><h1>Library</h1><div class="tree">'+books.map(b=>tree(b)).join('')+'</div></section>';
function panel(name,label,body){return '<details open data-panel="'+name+'"><summary>'+label+'</summary>'+body+'</details>'}
function article(html,id){
 const n=docs.get(id),b=locate(id)||books[0],ids=flatten(b),pos=ids.indexOf(id);
 const link=(k,label,c)=>k?'<a class="series-'+c+'" href="'+url(k)+'"><span>'+label+'</span><strong>'+esc(docs.get(k).title)+'</strong></a>':'';
 const nav='<nav class="series-navigation" aria-label="Notebook navigation"><a class="series-overview" href="/library/#'+id+'"><span>Notebook</span><strong>'+esc(Object.keys(b)[0])+'</strong></a><div class="series-neighbors">'+link(ids[pos-1],'← Previous','previous')+link(ids[pos+1],'Next →','next')+'</div></nav>';
 const canonical='https://jonghoon.blog'+url(id);
 const shares=[['Threads','https://www.threads.com/intent/post?'+new URLSearchParams({text:n.title+'\n'+canonical})],['X','https://twitter.com/intent/tweet?'+new URLSearchParams({text:n.title,url:canonical})],['LinkedIn','https://www.linkedin.com/sharing/share-offsite/?'+new URLSearchParams({url:canonical})]];
 const like=html.match(/<div class="article-like">.*?<\/div>/s)?.[0];
 if(!like||!html.includes('class="article-rail"'))throw Error(id);
 const actions='<div class="note-actions">'+like+'<details class="note-share"><summary class="like-button">↑ Share</summary><div class="share-links">'+shares.map(([l,h])=>'<a href="'+esc(h)+'" target="_blank" rel="noopener noreferrer">'+l+' <span>↗</span></a>').join('')+'</div></details></div>';
 const notebook=panel('tree','Notebook Tree','<div class="tree">'+tree(b,id)+'</div>');
 html=html.replace(like,'').replace('class="article-rail"','class="article-rail" tabindex="0"').replace(/<p class="eyebrow">Reading map<\/p><ol>(.*?)<\/ol>/s,(_,toc)=>(toc?panel('contents','Table of Contents','<ol>'+toc+'</ol>'):'')+notebook);
 if(!html.includes("Notebook Tree"))html=html.replace('</aside>',notebook+'</aside>');
 return html.replace(/(<article class="prose"[^>]*>[\s\S]*?<\/header>)([\s\S]*?)<\/article>/,(_,head,body)=>head+annotate(id,diagrams(id,enhance(id,body.replace(/<nav class="series-navigation".*?<\/nav>/s,''))))+actions+nav+'</article>');
}
fs.rmSync('dist',{recursive:true,force:true});
fs.cpSync('baseline','dist',{recursive:true});
fs.mkdirSync('dist/anchors',{recursive:true});
function annotate(id,body){
 const {html,blocks}=anchorNotes(body);
 write('anchors/'+id+'.json',JSON.stringify(blocks));
 return html;
}
const sourceCSS=read('src/styles/global.css');
const css=sourceCSS.slice(sourceCSS.indexOf('.note-actions {'),sourceCSS.indexOf('.like-button {'))+sourceCSS.slice(sourceCSS.lastIndexOf('.prose mark {'))+read('release/site.css');
const script=read('release/site.js')+'\n'+read('release/autoplay.js')+'\n'+read('release/motion.js')+'\n'+read('release/player.js')+'\n'+read('release/shared.js');
const bundle='garden-enhancements-'+hash(css+script);
write(bundle+'.css',css);write(bundle+'.js',script);
const file=fs.readdirSync('baseline/_astro').find(x=>x.startsWith('graph.')&&x.endsWith('.js'));
const patched=patchGraph(read('baseline/_astro/'+file)),name='garden-'+hash(patched)+'.js';
write('_astro/'+name,patched);
for(const path of fs.readdirSync('baseline',{recursive:true}).filter(x=>x.endsWith('.html'))){
 let html=read('baseline/'+path).replace(/<a href="\/">Posts<\/a><a href="\/graph\/">Graph<\/a><a href="\/topics\/">Topics<\/a>/,'<a href="/">Notes</a><a href="/library/">Library</a><a href="/graph/">Graph</a>').replace('</head>','<link rel="stylesheet" href="/'+bundle+'.css"><script defer src="/'+bundle+'.js"></script></head>');
 if(path==='routine/index.html'){
  const body='<div class="tree">'+tree(locate('routine'),'routine')+'</div>';
  const rail='<aside class="article-rail routine-rail" tabindex="0">'+panel('tree','Notebook Tree',body)+'</aside>';
  html=html.replace('<section class="routine-page">','<div class="routine-layout">'+rail+'<section class="routine-page">')
   .replace('</section><script type="module">','</section></div><script type="module">');
 }
 if(path==='graph/index.html')html=html.replace(file,name);
 if(path.startsWith('posts/')&&!docs.has(path.split('/')[1]))throw Error(path);
 if(path.startsWith('posts/'))html=article(html,path.split('/')[1]);
 if(path==='topics/index.html'){
 html=html.replace(/<main>.*?<\/main>/s,'<main>'+library+'</main>').replaceAll('Topics','Library').replaceAll('jonghoon.blog/topics/','jonghoon.blog/library/');
 fs.mkdirSync('dist/library',{recursive:true});write('library/index.html',html);
 }
 write(path,html);
}
write('robots.txt',read('baseline/robots.txt').split('# END Cloudflare Managed Content').at(-1).trim()+'\n');
write('sitemap-0.xml',read('baseline/sitemap-0.xml').replace('jonghoon.blog/topics/','jonghoon.blog/library/'));
console.log('Built',docs.size,'notes');
