import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {anchorNotes} from '../release/anchors.mjs';
import {sharedMarks} from '../worker/shared.js';
import {recovery} from '../scripts/highlight-rollback.mjs';

test('anchors follow prose and skip controls and diagrams',()=>{
 const {blocks,html}=anchorNotes('<p>가 &amp; <mark>나</mark></p><figure><p>skip</p></figure><nav><p>skip</p></nav>');
 assert.deepEqual(Object.values(blocks),[[5,[[4,5]]]]);
 assert.equal(anchorNotes(html.replace(/ data-anchor=".*?"/,'').replace('<p>','<p>new</p><p>')).blocks[Object.keys(blocks)[0]][0],5);
});

test('reader ownership, protected ranges, throttling, pause and scoped recovery',async()=>{
 const db=new DatabaseSync(':memory:');
 const env={DB:{prepare(sql){
  const query={run:()=>db.exec(sql)};
  return {query,bind(...args){const stmt=db.prepare(sql);
   if(sql.includes('?1'))args=[Object.fromEntries(args.map((v,i)=>['?'+(i+1),v]))];
   return {first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)})}}};
 },batch:items=>Promise.resolve(items.map(i=>i.all?i.all():i.query.run()))},
 ASSETS:{fetch:()=>Response.json({p:[500,[[0,5]]]})}};
 const req=(payload,cookie='')=>{
  const body=JSON.stringify(payload);
  return sharedMarks(new Request('https://test.example/api/highlights/a',{method:body?'POST':'GET',body,
    headers:{Cookie:cookie,Origin:'https://test.example','Content-Type':'application/json','Content-Length':String(body?.length||0)}}),env,'a',
    (data,status=200,headers)=>({data,status,headers}));
 };
 const add=lo=>req({block:'p',lo,hi:lo+5});
 assert.equal((await add(3)).status,400);
 const first=await add(5),cookie=first.headers['Set-Cookie'].split(';')[0];
 assert.equal(first.status,201);
 assert.equal((await req()).data[0].style,'mint');
 assert.equal((await req({edit:first.data.id,style:'pink'},cookie)).status,400);
 assert.equal((await req({edit:first.data.id,style:'purple'})).status,403);
 for(const style of ['yellow','orange','purple','underline','mint']){
  assert.equal((await req({edit:first.data.id,style},cookie)).status,200);
  assert.equal((await req()).data[0].style,style);
 }
 assert.equal((await add(6)).status,409);
 assert.equal((await req({remove:first.data.id})).status,403);
 assert.equal((await req({remove:first.data.id},cookie)).status,200);
 for(let i=1;i<12;i++)assert.equal((await add(5+5*i)).status,201);
 assert.equal((await add(100)).status,409);
 db.exec('UPDATE garden_marks SET created=100,removed=150 WHERE lo=5; UPDATE garden_marks SET created=150 WHERE lo=10; UPDATE garden_marks SET created=200 WHERE lo=15;');
 const [preview,,undoStyles,apply]=recovery(['1970-01-01T00:02:30Z','1970-01-01T00:03:20Z','a']);
 assert.equal(db.prepare(preview).all().length,2);
 db.exec("UPDATE garden_styles SET at=150 WHERE style='yellow'");
 db.exec(undoStyles);
 assert.equal(db.prepare('SELECT count(*) AS n FROM garden_styles WHERE reverted IS NOT NULL').get().n,1);
 db.exec(apply);
 assert.deepEqual(db.prepare('SELECT lo FROM garden_active WHERE lo<=15 ORDER BY lo').all().map(r=>r.lo),[5,15]);
 db.exec('INSERT INTO garden_pause VALUES(1)');
 assert.equal((await add(100)).status,409);
 assert.equal((await req()).data.length,11);
 db.close();
});
