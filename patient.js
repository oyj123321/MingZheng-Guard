// Build the same evidence structure for a visit, a simulation and an evaluation.
function mergeCandidates(facts,candidates,model,origin){
 let updated=false
 for(const f of candidates){
   if(model&&f.source==='程序')continue
   const old=facts.find(x=>x.record===f.record&&x.start===f.start&&x.end===f.end)
   if(old){
     if(f.source==='模型'){
       if(old.model!==f.state||old.modelKind!==f.kind)updated=true
       old.model=f.state;old.modelKind=f.kind;old.modelOrigin=origin
     }
   }else{
     facts.push({...f,id:'F'+(facts.length+1),original:f.state,
       modelOrigin:f.source==='模型'?origin:undefined})
     updated=true
   }
 }
 return updated
}

function patientGraph(book,rows,facts,rx,answers,result,ctx,previous={}){
 const nodes=[],links=[],paths={},ids=new Set()
 function add(id,type,label,data={}){
   if(!ids.has(id)){nodes.push({id,type,label,...data});ids.add(id)}
   return id
 }
 function edge(from,role,to){links.push({from,role,to})}
 add('patient','患者','本次合成复诊')
 for(const [i,r] of rows.entries()){
   const encounter=add('visit:'+r.id,'就诊',r.date||'日期未知')
   edge('patient','就诊',encounter)
   edge(encounter,'记录',add(r.id,'原文',r.id,{pointer:'/records/'+i,sha256:r.sha256}))
 }
 for(const f of facts){
   const flags=ctx.review.issues.filter(i=>i.id===f.id).map(i=>i.reason)
   const pending=f.source==='模型'&&!f.edited
   add(f.id,f.kind,f.name,{state:f.state,raw:f.raw,source:f.source,model:f.modelOrigin,
     verification:f.state==='排除'?'已排除':flags.length||pending?'待核':f.edited?'人工修订':'程序候选',
     flags,span:[f.start,f.end],record:f.record,original:f.original,modelState:f.model})
   edge(f.record,'提及',f.id)
 }
 for(const name of rx)edge('patient','拟用',add('rx:'+name,'今日拟方',name))
 for(const [i,t] of (ctx.timeline.periods||[]).entries()){
   const n=add('interval:'+i,'用药区间',t.name,{from:t.from,to:t.to})
   for(const e of ctx.timeline.events.filter(e=>e.name===t.name&&[t.from,t.to].includes(e.date)))
     if(ids.has(e.id))edge(e.id,'区间端点',n)
 }
 for(const [a,role,b] of ctx.links){
   const concept=book.knowledge.entities.find(e=>e[0]===b)
   if(ids.has(a)&&concept)edge(a,role,add(b,concept[1],concept[2]))
 }
 for(const card of result.cards){
   const code=card.rule||card.id
   const rule=book.rules.find(r=>r.id===code)
   const config=book.policy.checks.find(r=>r.id===code)
   const path=paths[card.id]={title:card.title,items:[]}
   add(card.id,'提醒',card.title)
   for(const p of card.products||[]){
     const pid=add('product:'+p.id,'中成药',p.name+' '+p.id,{url:p.url,region:p.region})
     edge('rx:'+p.raw,'定位产品',pid)
     for(const n of p.items.filter(n=>!card.ingredients||card.ingredients.includes(n))){
       const node=add('ingredient:'+p.id+':'+n,'标签成分',n)
       edge(pid,'含有',node)
       edge(node,'复核线索',card.id)
     }
   }
   const citation=typeof citations20==='undefined'?null:citations20[code]
   if(citation)edge(card.id,'引用',add('ref20:'+code,'文献',citation.label,{url:citation.url,excerpt:citation.quote}))
   if(rule||config)edge(card.id,'触发规则',add('rule:'+code,'规则',code,{
     version:config?book.policy.version:book.version,sha256:config?book.policy.sha256:book.sha256}))
   function item(key,role,text){
     path.items.push({key,role,text})
     edge(key,role,card.id)
   }
   for(const f of facts.filter(x=>card.refs.includes(x.id))){
     const disputed=ctx.review.issues.some(i=>i.id===f.id)
     const role=f.ownerPending?'主体待核':f.state==='否认'?'反驳当前使用':f.state!=='当前'||(f.source==='模型'&&!f.edited)?'待核线索':
       rule&&rule.clues&&rule.clues.includes(f.name)?'方案线索':'支持当前记录'
     item(f.id,role,f.record+' · '+f.raw+' · '+f.state+(disputed?' · 存在分歧':'')+(f.edited?' · 人工修订':''))
   }
   for(const x of card.id==='D1'?rx:card.rx||[])item('rx:'+x,'拟用，未确认',x)
   for(const q of result.questions.filter(q=>q.id.split('.')[0]===code)){
     const answer=answers[q.id]
     const missing=!answer||answer==='未知'
     const text=q.text+(answer?' · '+answer:'')
     item(add('q:'+q.id,'补问',text),missing?'待补问':'补问回答',text)
   }
   for(const id of book.knowledge.sources[code]||(config&&config.source!=='LOCAL'?[config.source]:[])){
     const ref=book.knowledge.references.find(x=>x.id===id)
     if(ref)edge(card.id,'引用',add(id,'文献',ref.name,{url:ref.url}))
   }
 }
 const affected=[...new Set([...Object.keys(previous),...Object.keys(paths)])]
   .filter(k=>JSON.stringify(previous[k])!==JSON.stringify(paths[k]))
 return {schema:'guard.patient.v1',nodes,links,paths,affected,catalog:book.knowledge.sha256}
}
if(typeof module!=='undefined')module.exports={patientGraph,mergeCandidates}
