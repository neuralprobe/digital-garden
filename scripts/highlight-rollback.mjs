// Generate statements for the authenticated D1 console. Never accept SQL from HTTP.
import {pathToFileURL} from 'node:url';
export function recovery([start,end,slug='*',owner='*',...extra]){
 const times=[start,end].map(s=>s&&/(?:Z|[+-]\d\d:\d\d)$/.test(s)?Date.parse(s)/1000:NaN);
 const [a,b]=times;
 if(!times.every(Number.isSafeInteger)||a>=b||extra.length||
   (slug!=='*'&&!/^[a-z0-9-]+$/.test(slug))||(owner!=='*'&&!/^[a-f0-9]{64}$/.test(owner)))
  throw Error('Expected ISO start and end including timezone, then optional slug and owner hash (or *)');
 const added='(created >= '+a+' AND created < '+b+' AND cancelled IS NULL)';
 const removed='(removed >= '+a+' AND removed < '+b+' AND restored IS NULL AND cancelled IS NULL)';
 const filter=[slug!=='*'&&"slug='"+slug+"'",owner!=='*'&&"owner='"+owner+"'"].filter(Boolean).join(' AND ')||'1';
 const scope=filter+' AND ('+added+' OR '+removed+')';
 const styles='at >= '+a+' AND at < '+b+' AND reverted IS NULL AND mark_id IN (SELECT id FROM garden_marks WHERE '+filter+')';
 const changes='at >= '+a+' AND at < '+b+' AND reverted IS NULL AND '+filter.replace('owner=', 'actor=');
 return [
  'SELECT slug,owner,count(*) AS affected FROM garden_marks WHERE '+scope+' GROUP BY slug,owner;',
  'SELECT count(*) AS style_events FROM garden_styles WHERE '+styles+';',
  'SELECT slug,actor,count(*) AS edits FROM garden_edits WHERE '+changes+' GROUP BY slug,actor;',
  'UPDATE garden_edits SET reverted=unixepoch() WHERE '+changes+';',
  'UPDATE garden_styles SET reverted=unixepoch() WHERE '+styles+';',
  'UPDATE garden_marks SET cancelled=CASE WHEN '+added+' THEN unixepoch() ELSE cancelled END, restored=CASE WHEN '+removed+' THEN unixepoch() ELSE restored END WHERE '+scope+';'
 ];
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(recovery(process.argv.slice(2)).join('\n'));
