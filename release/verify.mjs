import {knowledge} from './knowledge.mjs';
import assert from 'node:assert/strict';
import {readFileSync as read,existsSync,readdirSync} from 'node:fs';
import edits from './editions.json' with {type:'json'};
const all=readdirSync('baseline',{recursive:true});
const file=p=>read(p,'utf8');
let posts=0,figures=0,diagrams=0;
const missing=new Set();
for(const path of all){
 assert(existsSync('dist/'+path),path);
 if(!path.endsWith('.html'))continue;
 const s=file('dist/'+path),orig=file('baseline/'+path);
 for(const [,asset] of s.matchAll(/(?:src|href)="(\/(?!\/)[^"?#]*)/g)){
  if(!existsSync('dist'+asset+(asset.endsWith('/')?'index.html':'')))missing.add(asset);
 }
 if(!path.startsWith('posts/'))continue;
 posts++;
 assert(s.includes('Notebook Tree')&&s.includes('class="note-actions"'),path);
 const id=path.split('/')[1];
 const before=orig.match(/<svg class="themed-diagram-svg".*?<\/svg>/gs)||[];
 const count=(s.match(/<svg class="themed-diagram-svg"/g)||[]).length;
 if(knowledge[id]){
  assert.equal(count,knowledge[id].length,path);
  for(const figure of knowledge[id])assert(s.includes('data-atlas="'+figure+'"'),path);
  assert.equal((s.match(/data-trace>/g)||[]).length,count,path);
 }else assert.equal(count,before.length,path);
 if(edits[id])assert.equal((s.match(/data-atlas="/g)||[]).length,count,path);
 else if(!knowledge[id])for(const svg of before)assert(s.includes(svg),path);
 diagrams+=count;
 if(edits[id])assert(s.includes('class="worked"'),path);
 if(edits[id]?.motion){assert(s.includes('data-motion="'+edits[id].motion+'"'));figures++}
 assert(s.indexOf('class="note-actions"')>s.indexOf('</header>',s.indexOf('<article')));
 assert.equal(s.match(/<button[^>]*data-like-button/g)?.length,1);
}
assert.equal(posts,68);
assert.equal(Object.keys(edits).length,62);
assert.equal(figures,12);
assert.equal(missing.size,0,[...missing].join(', '));
console.log({posts,figures,diagrams});
const map='computer-architecture-reading-map';
for(const slug of [map,...Object.keys(edits)]){
 const page=file('dist/posts/'+slug+'/index.html');
 const first=page.split('data-panel="tree"')[1].match(/<a class="leaf" href="([^"]+)" ([^>]*)>([^<]+)/);
 assert.equal(first[1],'/posts/'+map+'/',slug);
 assert.equal(first[3],'Reading Map');
 assert.equal(first[2].includes('aria-current'),slug===map);
}
const library=file('dist/library/index.html'),routine=file('dist/routine/index.html');
assert(library.includes('Sustainable Engineering: Health &amp; Routines'));
assert(library.includes('href="/routine/" >Overview'));
const cards=[...routine.matchAll(/data-routine-target="([^"]+)"/g)];
assert.equal(cards.length,8);
for(const [,id] of cards)assert(library.includes('href="/routine/?card='+id+'#routine-detail"'),id);
assert(routine.includes('class="article-rail routine-rail"'));
assert.equal((routine.match(/class="leaf"/g)||[]).length,9);
