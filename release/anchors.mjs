import { parseFragment } from 'parse5';
import { createHash } from 'node:crypto';

// Keep the original HTML byte-for-byte apart from stable paragraph identifiers.
export function anchorNotes(html) {
  const blocks = {}, inserts = [], occurrences = new Map();
  function visit(node) {
    if (['svg','script','style','pre','figure','nav','header','footer','form','button'].includes(node.tagName)) return;
    if (node.attrs?.some(a=>a.name==='class' && /\b(diagram-figure|note-actions|katex)\b/.test(a.value))) return;
    if (['p','li','td','dd','blockquote'].includes(node.tagName)) {
      let text='',skip=false,math=false;
      const editorial=[];
      function collect(n) {
        if (n.nodeName==='#text') text+=n.value;
        if (n.tagName==='math') math=true;
        if (n!==node && ['p','li','ol','ul','pre','svg','button','script','figure','img','table'].includes(n.tagName)) skip=true;
        const start=text.length;
        n.childNodes?.forEach(collect);
        if (n.tagName==='mark') editorial.push([start,text.length]);
      }
      collect(node);
      if(!skip && (!math||editorial.length) && text.trim().length>=2 && node.sourceCodeLocation?.startTag){
        const hash=createHash('sha256').update(text).digest('hex').slice(0,24);
        const index=occurrences.get(hash)||0;
        occurrences.set(hash,index+1);
        const key=hash+'-'+index;
        blocks[key]=[text.length,editorial];
        inserts.push([node.sourceCodeLocation.startTag.endOffset-1,key]);
        return;
      }
    }
    node.childNodes?.forEach(visit);
  }
  visit(parseFragment(html,{sourceCodeLocationInfo:true}));
  for(const [at,key] of inserts.reverse())html=html.slice(0,at)+' data-anchor="'+key+'"'+html.slice(at);
  return {html,blocks};
}
