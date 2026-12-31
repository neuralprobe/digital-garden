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

test('public edits, editorial defaults, throttling, pause and scoped recovery',async()=>{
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
 const [base]=(await req()).data;
 assert.equal((await add(3)).status,409);
 const first=await add(5),cookie=first.headers['Set-Cookie'].split(';')[0];
 assert.equal(first.status,201);
 assert.equal((await req({edit:first.data.id,style:'pink'},cookie)).status,400);
 assert.equal((await req({edit:'unknown',style:'mint'})).status,409);
 for(const id of [base.id,first.data.id]){
  for(const style of ['yellow','orange','purple','underline','mint']){
   assert.equal((await req({edit:id,style})).status,200);
   assert.equal((await req()).data.find(m=>m.id===id).style,style);
  }
 }
 assert.equal((await add(6)).status,409);
 for(const id of [base.id,first.data.id]){
  assert.equal((await req({remove:id})).status,200);
  assert.equal((await req({edit:id,style:'yellow'})).status,409);
 }
 assert.equal((await req()).data.length,0);
 assert.equal((await add(0)).status,201);
 const actor=db.prepare("SELECT actor FROM garden_edits WHERE mark_id=? AND action='remove'").get(first.data.id).actor;
 db.exec("UPDATE garden_edits SET at=150 WHERE action='remove'");
 const args=['1970-01-01T00:02:30Z','1970-01-01T00:03:20Z','a'];
 db.exec(recovery([...args,actor])[3]);
 assert.deepEqual((await req()).data.map(m=>m.lo),[0,5]);
 for(let i=1;i<11;i++)assert.equal((await add(5+5*i)).status,201);
 assert.equal((await add(100)).status,409);
 db.exec('UPDATE garden_marks SET created=150 WHERE lo=0; UPDATE garden_marks SET created=200 WHERE lo=15');
 const [preview,,,undoEdits,,apply]=recovery(args);
 assert.equal(db.prepare(preview).all().length,1);
 db.exec(undoEdits);
 db.exec(apply);
 assert.equal((await req()).data[0].id,base.id);
 db.exec('INSERT INTO garden_pause VALUES(1)');
 assert.equal((await add(100)).status,409);
 assert.equal((await req({remove:base.id})).status,409);
 assert.equal((await req()).data.length,12);
 db.close();
});
