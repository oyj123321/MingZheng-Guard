// Headless adapter for the production rules. Expected labels are kept in Python.
const {runAgent,guardTools}=require('./agent')
const {inspectEvidence,planReview}=require('./verification')
const {dayOf,route}=require('./router')
const {mergeCandidates,patientGraph}=require('./patient')
if(!global.performance)global.performance=require('perf_hooks').performance

function evaluate(book,s,arm){
 const start=performance.now(),facts=[]
 const {rows,model,program}=s
 const origin={name:s.modelName,promptHash:s.promptHash}
 if(arm==='C'||arm==='E'){
   // Experimental comparator; no model output is written to the workbench.
   mergeCandidates(facts,model.map(f=>({...f,source:'实验候选'})),false,origin)
 }else{
   mergeCandidates(facts,program,false)
   if(arm==='F')mergeCandidates(facts,model,true,origin)
 }
 if(arm==='F')require('./review099').timeline099(rows,facts,{})
 let review={issues:[],queue:[]},graph,context
 const tools={...guardTools}
 if(s.fault==='tool')tools.interaction=()=>{throw Error('fixture')}
 let result=runAgent(book,facts,[],{},tools)
 if(arm==='E'){
   const audit=inspectEvidence(book,rows,facts,{},result)
   const keep=facts.filter(f=>!audit.issues.some(i=>i.id===f.id))
   result=runAgent(book,keep,[],{})
   result.trace.push(...audit.tools)
   review.issues=audit.issues
 }
 if(arm==='F'){
   review=planReview(book,rows,facts,[],{},result,dayOf,a=>runAgent(book,facts,[],a))
   context=route(book,rows,facts,[],{},result)
   graph=patientGraph(book,rows,facts,[],{},result,{...context,review})
   const ids=new Set(graph.nodes.map(n=>n.id))
   if(graph.links.some(l=>!ids.has(l.from)||!ids.has(l.to)))throw Error('dangling graph edge')
 }
 const card=result.cards.find(c=>c.id==='HDI-001')
 const label=card.title.includes('优先复核')?'A':card.title.includes('指定组合未命中')?'B':'C'
 const refs=card.refs.map(id=>facts.find(f=>f.id===id))
 const matched=refs.filter(f=>Array.from(rows.find(r=>r.id===f.record).text).slice(f.start,f.end).join('')===f.raw)
 return {label,title:card.title,issues:review.issues,questions:review.queue.length,
   tools:result.trace.filter(t=>t.status!=='跳过').length,refs:refs.length,matched:matched.length,
   failed:result.trace.filter(t=>t.status==='失败').map(t=>t.tool),ms:performance.now()-start,
   state:facts.map(f=>[f.name,f.state]),path:graph&&graph.paths['HDI-001']}
}
if(require.main===module){
 const {book,items}=JSON.parse(require('fs').readFileSync(0,'utf8'))
 const output=items.map(s=>{
   try{return evaluate(book,s,s.arm)}catch(e){return {error:e.message}}
 })
 console.log(JSON.stringify(output))
}
module.exports={evaluate}
