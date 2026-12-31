import editions from './editions.json' with {type:'json'};
export function enhance(id,body){
 const edit=editions[id];
 if(edit){
 body=body.replace(/<p>All seven articles are editorial drafts.*?<\/p>/,'')
 .replace('When all MSHRs are occupied, the cache becomes structurally blocking even if its data array could serve hits.','When all MSHRs are occupied, a miss to a new block must wait. Whether hits or requests to an already outstanding block can proceed depends on the controller and its queues.');
 let {text,section,motion,link}=edit;
 if(link)text=text.replace(link[0],'<a href="/posts/'+link[1]+'/">'+link[0]+'</a>');
 const addition='<p class="worked">'+text+'</p>'+(motion?'<figure class="kinetic" data-motion="'+motion+'"></figure>':'');
 const index=section?body.indexOf('<h2 id="'+section+'"'):0;
 if(index<0)throw Error(id);
 const end=body.indexOf('</p>',index);
 if(end<0)throw Error('paragraph missing: '+id);
 body=body.slice(0,end+4)+addition+body.slice(end+4);
 }
 return body;
}
