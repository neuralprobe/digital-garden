// Additive installation on the existing Worker binding. No administrative HTTP routes.
const styles=['mint','yellow','orange','purple','underline'];
const schema=[
  `CREATE TABLE IF NOT EXISTS garden_styles (
    seq INTEGER PRIMARY KEY, mark_id TEXT NOT NULL, style TEXT NOT NULL,
    at INTEGER DEFAULT(unixepoch()), reverted INTEGER
  )`,
  'CREATE INDEX IF NOT EXISTS gs_mark ON garden_styles(mark_id,seq)',
  `CREATE TRIGGER IF NOT EXISTS gs_added AFTER INSERT ON garden_styles BEGIN
     INSERT INTO garden_history(mark_id,action) VALUES(NEW.mark_id,'style:'||NEW.style);
   END`,
  `CREATE TABLE IF NOT EXISTS garden_marks (
    id TEXT PRIMARY KEY, slug TEXT NOT NULL, block TEXT NOT NULL,
    lo INTEGER NOT NULL, hi INTEGER NOT NULL, owner TEXT NOT NULL,
    created INTEGER NOT NULL DEFAULT(unixepoch()), removed INTEGER,
    cancelled INTEGER, restored INTEGER
  )`,
  'CREATE INDEX IF NOT EXISTS gm_page ON garden_marks(slug,block)',
  'CREATE INDEX IF NOT EXISTS gm_time ON garden_marks(created)',
  'CREATE INDEX IF NOT EXISTS gm_reader ON garden_marks(owner,created)',
  'CREATE TABLE IF NOT EXISTS garden_history (mark_id TEXT, action TEXT, at INTEGER DEFAULT(unixepoch()))',
  `CREATE TRIGGER IF NOT EXISTS gm_created AFTER INSERT ON garden_marks BEGIN
     INSERT INTO garden_history(mark_id,action) VALUES(NEW.id,'add');
   END`,
  `CREATE TRIGGER IF NOT EXISTS gm_changed AFTER UPDATE OF removed,restored,cancelled ON garden_marks BEGIN
     INSERT INTO garden_history(mark_id,action) VALUES(NEW.id,CASE
       WHEN NEW.cancelled IS NOT OLD.cancelled THEN 'cancel'
       WHEN NEW.restored IS NOT NULL THEN 'restore'
       ELSE 'remove' END);
   END`,
  'CREATE TABLE IF NOT EXISTS garden_pause (id INTEGER PRIMARY KEY CHECK(id=1))',
  `CREATE VIEW IF NOT EXISTS garden_active AS SELECT * FROM garden_marks
    WHERE cancelled IS NULL AND (removed IS NULL OR restored IS NOT NULL)`
];
// Each community edit belongs to its actor, independently of the original author.
schema.push(
  `CREATE TABLE IF NOT EXISTS garden_edits (
    seq INTEGER PRIMARY KEY, slug TEXT NOT NULL, mark_id TEXT NOT NULL,
    actor TEXT NOT NULL, action TEXT NOT NULL, at INTEGER DEFAULT(unixepoch()), reverted INTEGER
  )`,
  'CREATE INDEX IF NOT EXISTS ge_target ON garden_edits(slug,mark_id,seq)',
  'CREATE INDEX IF NOT EXISTS ge_actor ON garden_edits(actor,at)',
  'CREATE INDEX IF NOT EXISTS ge_time ON garden_edits(at)'
);
// Editorial marks are defaults, never inserted as reader activity.
const current=`WITH originals AS (
  SELECT value->>'id' AS id,value->>'block' AS block,value->>'lo' AS lo,value->>'hi' AS hi,'mint' AS tint
  FROM json_each(?1)
  UNION ALL
  SELECT id,block,lo,hi,coalesce((SELECT style FROM garden_styles
    WHERE mark_id=m.id AND reverted IS NULL ORDER BY seq DESC LIMIT 1),'mint')
  FROM garden_active m WHERE slug=?2
), visible AS (
  SELECT id,block,lo,hi,coalesce((SELECT action FROM garden_edits e
    WHERE e.slug=?2 AND e.mark_id=o.id AND e.reverted IS NULL ORDER BY seq DESC LIMIT 1),tint) AS style
  FROM originals o
)`;
let ready;
async function identity(token){
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token));
  return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
}
export async function sharedMarks(req,env,slug,json){
  const write=req.method==='POST';
  if(!write && req.method!=='GET')return json({},405);
  const url=new URL(req.url);
  if(write && (req.headers.get('Origin')!==url.origin || req.headers.get('Content-Type')!=='application/json'))return json({},403);
  if(write && !(Number(req.headers.get('Content-Length'))>0 && Number(req.headers.get('Content-Length'))<=512))return json({},413);
  try{
    const manifest=await env.ASSETS.fetch(new URL('/anchors/'+slug+'.json',url).href);
    if(!manifest.ok || !manifest.headers.get('content-type')?.includes('application/json'))return json({},404);
    const blocks=await manifest.json();
    const db=env.DB;
    ready??=db.batch(schema.map(sql=>db.prepare(sql))).catch(e=>{ready=null;throw e});
    await ready;
    const cookie=req.headers.get('Cookie')?.match(/(?:^|;\s*)__Host-garden=([0-9a-f-]{36})(?:;|$)/)?.[1];
    const token=cookie||crypto.randomUUID(),owner=await identity(token);
    const defaults=JSON.stringify(Object.entries(blocks).flatMap(([block,[,ranges]])=>
      ranges.map(([lo,hi])=>({id:'base:'+block+':'+lo+':'+hi,block,lo,hi}))));
    const visible=m=>Object.hasOwn(blocks,m.block) && m.hi<=blocks[m.block][0];
    if(!write){
      const {results}=await db.prepare(current+` SELECT * FROM visible WHERE style!='remove' ORDER BY block,lo`)
        .bind(defaults,slug).all();
      return json(results.filter(visible));
    }
    const headers=cookie?{}:{'Set-Cookie':'__Host-garden='+token+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=31536000'};
    let m;
    try{m=await req.json()}catch{return json({},400)}
    const style=m?.style??'mint';
    if(!styles.includes(style))return json({},400);
    if(m?.edit||m?.remove){
      const target=m.edit||m.remove;
      if(typeof target!=='string'||target.length>96||m.edit&&m.remove)return json({},400);
      const row=await db.prepare(current+` INSERT INTO garden_edits(slug,mark_id,actor,action)
        SELECT ?2,id,?3,?4 FROM visible WHERE id=?5 AND style!='remove'
        AND NOT EXISTS(SELECT 1 FROM garden_pause)
        AND (SELECT count(*) FROM garden_edits WHERE actor=?3 AND at>unixepoch()-3600)<60
        AND (SELECT count(*) FROM garden_edits WHERE at>unixepoch()-60)<60
        AND (SELECT count(*) FROM garden_edits WHERE slug=?2 AND at>unixepoch()-60)<20
        RETURNING mark_id AS id,action AS style`)
        .bind(defaults,slug,owner,m.remove?'remove':style,target).first();
      return row?json(row,200,headers):json({},409);
    }
    if(typeof m?.block!=='string'||!Number.isInteger(m.lo)||!Number.isInteger(m.hi)||
       m.lo<0||m.hi-m.lo<2||m.hi-m.lo>180||!visible(m))return json({},400);
    // A single conditional insert serializes duplicate checks and quotas in SQLite.
    const id=crypto.randomUUID();
    const insert=db.prepare(current+` INSERT INTO garden_marks(id,slug,block,lo,hi,owner)
      SELECT ?3,?2,?4,?5,?6,?7 WHERE NOT EXISTS(SELECT 1 FROM garden_pause)
      AND NOT EXISTS(SELECT 1 FROM visible WHERE style!='remove' AND block=?4 AND lo<?6 AND hi>?5)
      AND (SELECT count(*) FROM garden_marks WHERE owner=?7 AND created>unixepoch()-3600)<40
      AND (SELECT count(*) FROM garden_marks WHERE created>unixepoch()-60)<60
      AND (SELECT count(*) FROM garden_marks WHERE slug=?2 AND created>unixepoch()-60)<12
      AND (SELECT count(*) FROM visible WHERE style!='remove')<300 RETURNING id`)
      .bind(defaults,slug,id,m.block,m.lo,m.hi,owner);
    const tint=db.prepare('INSERT INTO garden_styles(mark_id,style) SELECT id,? FROM garden_marks WHERE id=?').bind(style,id);
    const row=(await db.batch([insert,tint]))[0].results[0];
    if(!row)return json({error:'Already marked or temporarily limited.'},409);
    return json(row,201,headers);
  }catch{return json({error:'Highlights unavailable.'},503)}
}
