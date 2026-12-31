// Publication diagrams use the same player as the architecture notes.
// Card indices follow reading order. Routes name the source and destination.
export const knowledge={
 'knowledge-systems':[115],
 'zettelkasten-as-a-writing-engine':[116],
 'building-my-digital-garden':[117],
 'what-is-a-zettelkasten':[118],
 'hooni-codex-plugin':[119,120]
};
const palette=['green','blue','amber','coral'];
function label(x,y,s,size=22,weight=650){
 return `<text x="${x}" y="${y}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="${size}" font-weight="${weight}" fill="var(--diagram-text)">${s}</text>`;
}
function arrow(d,dashed=false){
 return `<path d="${d}" fill="none" stroke="var(--diagram-strong)" stroke-width="3" ${dashed?'stroke-dasharray="6 7"':''} marker-end="url(#tip)"/>`;
}
function diagram(title,description,h,body){
 return `<svg class="themed-diagram-svg" data-knowledge="" viewBox="0 0 720 ${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${title}"><title>${title}</title><desc>${description}</desc><defs><marker id="tip" markerWidth="5" markerHeight="6" refX="4" refY="3" orient="auto"><polygon points="0,0 5,3 0,6" fill="var(--diagram-strong)"/></marker></defs><rect width="720" height="${h}" fill="var(--diagram-panel)"/>${label(360,47,title,28,750)+body}</svg>`;
}
function card([x,y,name,detail,color]){
 return `<rect x="${x-137}" y="${y-47}" width="274" height="94" rx="14" fill="var(--diagram-${palette[color]})" stroke="var(--diagram-border)" stroke-width="1.5"/>`+
 label(x,y-6,name,23,720)+label(x,y+25,detail,19,500);
}
const plots={
 115:['How a note becomes two drafts','One idea can support different arguments. An index leads back to the same source note.',[
  [175,137,'Index note','Memory hierarchy',1],[545,137,'Permanent note','Locality in array access',0],
  [175,318,'Draft A','Designing a cache',2],[545,318,'Draft B','Reordering a loop',2]
 ],['M314 137H402','M545 186V266','M495 186V222H175V266']],
 116:['Two ways into one idea','An observation and a source meet in a permanent note. An index points to it, and a draft uses it.',[
  [175,135,'Fleeting note','Why is this loop slow?',2],[545,135,'Literature note','Ch. 2 · Cache lines',1],
  [360,303,'Permanent note','Nearby reads reuse a line',0],
  [175,471,'Index note','Locality',1],[545,471,'Draft','Choosing loop order',2]
 ],['M175 184V219H307V251','M545 184V219H413V251','M175 421V387H307V355','M413 352V387H545V420']],
 117:['What can go public?','A private reference blocks publication until the link is corrected and the note passes validation.',[
  [175,136,'Private vault','Research and sources',1],[545,136,'Reviewed draft','Marked public',2],
  [175,316,'Blocked export','Link to a private note',3],[545,316,'Link validation','Check every target',1],
  [545,484,'Public site','Validated copy only',0],[175,484,'Stays private','Vault and search index',1]
 ],['M314 136H402','M545 185V264','M406 330H318','M175 267V224H463V264','M545 365V432']],
 118:['Branching without renumbering','Illustrative card addresses. The dashed line is a reference to a separate line of thought.',[
  [175,135,'12  ·  Memory','How do we recall?',0],[545,135,'13  ·  Attention','What do we notice?',0],
  [175,310,'12a  ·  Cues','A question aids recall',2],[545,310,'37  ·  Writing','Questions as prompts',1]
 ],['M314 135H402','M175 184V258','M314 310H402']],
 119:['What survives a session?','Two kinds of continuity: a stored request for another agent and an indexed note for later use.',[
  [175,135,'Agent continuity','A task to hand off',2],[545,135,'Knowledge continuity','An idea to revisit',0],
  [175,296,'Mailbox','Store the full request',2],[545,296,'Markdown note','Keep its ID and links',0],
  [175,457,'Next session','Handle the request',2],[545,457,'Later search','Find it via SQLite FTS5',0]
 ],['M175 184V244','M175 345V405','M545 184V244','M545 345V405']]
};
function sequence(){
 const xs=[100,360,620];
 const lanes=xs.map((x,i)=>label(x,106,['Human','Agent 1','Agent 2'][i])+
 `<line x1="${x}" x2="${x}" y1="126" y2="512" stroke="var(--diagram-border)" stroke-width="3" stroke-dasharray="6 6"/>`).join('');
 const messages=[[0,1,'Request'],[1,2,'Mailbox handoff'],[2,1,'Findings'],[1,0,'Validated draft']];
 return diagram('An optional handoff', 'Read down the timeline. The second agent is involved only when needed.',540,lanes+messages.map(([a,b,message],i)=>{
  const y=194+98*i,from=xs[a],to=xs[b];
  return label((from+to)/2,y-22,message,21)+arrow('M'+from+' '+y+'H'+(to+Math.sign(from-to)*6))+
   `<circle cx="${from}" cy="${y}" r="8" fill="var(--diagram-strong)"/>`;
 }).join(''));
}
export function knowledgeSVG(id){
 if(id===120)return sequence();
 const [title,desc,cards,routes]=plots[id];
 return diagram(title,desc,Math.max(...cards.map(c=>c[1]))+80,
  routes.map((d,i)=>arrow(d,id===118&&i===2)).join('')+cards.map(card).join(''));
}
