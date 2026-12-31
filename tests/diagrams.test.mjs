import {knowledge} from '../release/knowledge.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ink from '../release/ink.json' with {type:'json'};
import {diagrams} from '../release/diagrams.mjs';
import {steps} from '../release/traces.mjs';

test('all interactive diagrams keep accessible labels and valid playback targets',()=>{
 const seen=new Set();
 for(const [slug,records] of Object.entries({...ink,...knowledge})){
  const body=diagrams(slug,readFileSync('baseline/posts/'+slug+'/index.html','utf8'));
  const svgs=body.match(/<svg class="themed-diagram-svg".*?<\/svg>/gs);
  assert.equal(svgs.length,records.length);
  for(const svg of svgs){
   const id=Number(svg.match(/data-figure="(\d+)"/)[1]);
   assert(!seen.has(id));seen.add(id);
   assert.match(svg,/<title[^>]*>[^<]+<\/title>/);
   const labels=[...svg.matchAll(/<text[^>]*>(.*?)<\/text>/gs)].map(m=>m[1]);
   for(const [ids,caption] of steps[id]||[]){
    assert(caption.length>10);
    for(const i of ids)assert(labels[i]?.trim(),id+' missing label '+i);
   }
  }
 }
 assert.equal(seen.size,121);
 assert(Object.keys(steps).every(id=>seen.has(+id)));
});
test('cache labels follow the background in both themes',()=>{
 const slug='designing-caches-fast-hits-high-bandwidth';
 const page=diagrams(slug,readFileSync('baseline/posts/'+slug+'/index.html','utf8'));
 assert.match(page,/data-ink="-b">CPU requests/);
 assert.match(page,/data-ink="wb">tag  ·  index  ·  offset/);
});
