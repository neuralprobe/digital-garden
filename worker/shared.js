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
    const visible=m=>Object.hasOwn(blocks,m.block) && m.hi<=blocks[m.block][0] &&
      !blocks[m.block][1].some(([a,b])=>m.lo<b&&a<m.hi);
    if(!write){
      const {results}=await db.prepare(`SELECT id,block,lo,hi,owner=? AS mine,
        coalesce((SELECT style FROM garden_styles WHERE mark_id=m.id AND reverted IS NULL ORDER BY seq DESC LIMIT 1),'mint') AS style
        FROM garden_active m WHERE slug=? ORDER BY created,id LIMIT 300`).bind(owner,slug).all();
      return json(results.filter(visible));
    }
    let m;
    try{m=await req.json()}catch{return json({},400)}
    const style=m?.style??'mint';
    if(!styles.includes(style))return json({},400);
    if(m?.edit){
      if(!cookie)return json({},403);
      if(typeof m.edit!=='string'||m.edit.length!==36)return json({},400);
      const row=await db.prepare(`INSERT INTO garden_styles(mark_id,style)
        SELECT id,? FROM garden_active WHERE slug=? AND id=? AND owner=?
        AND NOT EXISTS(SELECT 1 FROM garden_pause)
        AND (SELECT count(*) FROM garden_styles WHERE mark_id=? AND at>unixepoch()-60)<12
        RETURNING mark_id AS id,style`).bind(style,slug,m.edit,owner,m.edit).first();
      return row?json(row):json({},403);
    }
    if(m?.remove){
      if(!cookie)return json({},403);
      if(typeof m.remove!=='string'||m.remove.length!==36)return json({},400);
      const row=await db.prepare(`UPDATE garden_marks SET removed=unixepoch(), restored=NULL
        WHERE slug=? AND id=? AND owner=? AND cancelled IS NULL AND (removed IS NULL OR restored IS NOT NULL)
        AND NOT EXISTS(SELECT 1 FROM garden_pause) RETURNING id`).bind(slug,m.remove,owner).first();
      return row?json(row):json({},403);
    }
    if(typeof m?.block!=='string'||!Number.isInteger(m.lo)||!Number.isInteger(m.hi)||
       m.lo<0||m.hi-m.lo<2||m.hi-m.lo>180||!visible(m))return json({},400);
    // A single conditional insert serializes duplicate checks and quotas in SQLite.
    const id=crypto.randomUUID();
    const insert=db.prepare(`INSERT INTO garden_marks(id,slug,block,lo,hi,owner)
      SELECT ?1,?2,?3,?4,?5,?6 WHERE NOT EXISTS(SELECT 1 FROM garden_pause)
      AND NOT EXISTS(SELECT 1 FROM garden_active WHERE slug=?2 AND block=?3 AND lo<?5 AND hi>?4)
      AND (SELECT count(*) FROM garden_marks WHERE owner=?6 AND created>unixepoch()-3600)<40
      AND (SELECT count(*) FROM garden_marks WHERE created>unixepoch()-60)<60
      AND (SELECT count(*) FROM garden_marks WHERE slug=?2 AND created>unixepoch()-60)<12
      AND (SELECT count(*) FROM garden_active WHERE slug=?2)<300 RETURNING id`)
      .bind(id,slug,m.block,m.lo,m.hi,owner);
    const tint=db.prepare('INSERT INTO garden_styles(mark_id,style) SELECT id,? FROM garden_marks WHERE id=?').bind(style,id);
    const row=(await db.batch([insert,tint]))[0].results[0];
    if(!row)return json({error:'Already marked or temporarily limited.'},409);
    return json(row,201,cookie?{}:{'Set-Cookie':'__Host-garden='+token+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=31536000'});
  }catch{return json({error:'Highlights unavailable.'},503)}
}
