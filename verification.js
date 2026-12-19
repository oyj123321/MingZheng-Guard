// Three-valued logic. A missing record or an incompatible unit is never a negative.
function evaluateCondition(node,ctx){
 const {facts,rows,rx,kb,anchor,dateOf}=ctx
 const out=(value,refs=[],why='')=>({value,refs,why})
 if(node.not){
   const part=evaluateCondition(node.not,ctx)
   return {...part,value:part.value===null?null:!part.value}
 }
 if(node.all||node.any){
   const parts=(node.all||node.any).map(n=>evaluateCondition(n,ctx))
   const values=parts.map(p=>p.value),deciding=!!node.any
   const value=values.includes(deciding)?deciding:values.includes(null)?null:!deciding
   return out(value,[...new Set(parts.flatMap(p=>p.refs))],parts.map(p=>p.why).filter(Boolean).join(' / '))
 }
 const normalize=s=>s.trim().toLowerCase().replace(/’/g,"'")
 const canonical=s=>{
   const e=kb.entities.find(x=>[x[2],...x[3].split('|')].some(t=>normalize(s)===normalize(t)))
   return e?e[2]:s
 }
 if(node.draft)return out(rx.some(t=>canonical(t)===canonical(node.draft)))
 const pool=facts.filter(f=>{
   if(node.lab)return f.kind==='检验'&&canonical(f.raw.split(/[\s:=：0-9]/)[0])===canonical(node.lab)
   if(node.name)return canonical(f.name)===canonical(node.name)
   return f.kind===(node.kind||node.dated)
 })
 if(!pool.length)return out(null,[],'缺少 '+(node.name||node.lab||node.kind||node.dated))
 const refs=pool.map(f=>f.id)
 if(node.kind)return out(true,refs)
 const values=pool.map(f=>{
   const row=rows.find(r=>r.id===f.record)
   const date=row&&dateOf(row,f)
   if(node.dated)return !!date
   if(node.days!==undefined){
     const age=(Date.parse(anchor)-Date.parse(date))/86400000
     if(!Number.isFinite(age)||age<0||age>node.days)return null
   }
   if(node.lab){
     const v=Number(f.value),n=node.value
     if(!String(f.value||'').trim()||!Number.isFinite(v)||f.unit!==node.unit||
        ['计划','否认'].includes(f.state))return null
     return {'<':v<n,'<=':v<=n,'>':v>n,'>=':v>=n,'==':v===n}[node.op]
   }
   return f.state==='未知'&&node.state!=='未知'?null:f.state===node.state
 })
 if(node.dated)return out(values.every(Boolean),refs)
 if(values.includes(null)||new Set(values).size>1)return out(null,refs,'记录冲突、日期、状态或单位待核')
 return out(values[0],refs)
}

function inspectEvidence(book,rows,facts,answers,result){
 const issues=[],tools=[],kb=book.knowledge
 const add=(tool,id,reason)=>issues.push({tool,id,reason})
 const normalized=t=>t.toLowerCase().replace(/’/g,"'")
 const active=facts.filter(f=>f.state!=='排除')
 for(const f of active){
   const row=rows.find(r=>r.id===f.record)
   if(!row||!Number.isInteger(f.start)||!Number.isInteger(f.end)||f.start<0||
       f.end>Array.from(row.text).length||!f.raw||Array.from(row.text).slice(f.start,f.end).join('')!==f.raw){
     add('原文',f.id,'位置与原句不匹配');continue
   }
   if(['药物','草药','方案'].includes(f.kind)){
     const concept=kb.entities.find(e=>[e[2],...e[3].split('|')].some(s=>normalized(s)===normalized(f.raw)))
     if(!concept||concept[1]!==f.kind||concept[2]!==f.name)add('实体',f.id,'别名、类型或标准名待核')
   }
   const chars=Array.from(row.text)
   const prefix=chars.slice(0,f.start).join('').split(/[，,。；;！]/).pop()
   const clause=prefix+chars.slice(f.end).join('').split(/[，,。；;！]/)[0]
   if(/家族|父亲|母亲|家属服用|family history/i.test(clause)||
      (/否认|未服|没有|不曾|未使用|无$|\b(denies|no|not taking)\b/i.test(prefix)&&f.state!=='否认')||
      (/拟用|计划|考虑|planned/i.test(prefix)&&f.state==='当前'))
     add('否定与主体',f.id,'否认、拟用或用药主体需核对')
   if((/曾服|既往|已停|停用|不详|不清楚|是否|stopped|previously/i.test(clause)&&f.state==='当前')||
       (!f.edited&&f.model&&f.model!==f.state)||f.modelKind&&f.modelKind!==f.kind||
       active.some(g=>g.name===f.name&&g.state!==f.state))
     add('时间与状态',f.id,'时间、类别或多来源状态有分歧')
 }
 const refs=new Map(kb.references.map(r=>[r.id,r.url]))
 for(const r of book.rules){
   if(!result.trace.some(t=>t.id===r.id&&t.status==='完成'))add('规则',r.id,'必需工具未完成')
   if(!r.url)continue
   for(const side of ['left','right']){
     const reply=answers[r.id+'.'+side]
     if(!reply||reply==='未知')continue
     for(const f of active.filter(f=>r[side].includes(f.name)&&f.state!=='未知'&&f.state!==reply)){
       add('时间与状态',f.id,'补问回答与记录不同，请核对对应日期')
     }
   }
   const links=kb.sources[r.id]||[]
   if(!links.some(k=>refs.get(k)===r.url)||links.some(k=>!refs.has(k)))
     add('引用',r.id,'本地文献编号或地址不匹配')
   for(const a of result.cards.filter(a=>a.id===r.id||a.rule===r.id)){
     const usable=active.filter(f=>a.refs.includes(f.id)&&(f.source!=='模型'||f.edited))
     if(a.refs.some(id=>!active.some(f=>f.id===id)))add('规则',a.id,'引用了无效事实')
     if(a.title.includes(r.title)||a.urgent||a.title.includes('拟方涉及目标药对')){
       for(const side of ['left','right']){
         const confirmed=usable.some(f=>r[side].includes(f.name)&&f.state==='当前')||answers[r.id+'.'+side]==='当前'
         const proposed=(a.rx||[]).some(x=>r[side].includes(x)||kb.entities.some(e=>r[side].includes(e[2])&&
           e[3].split('|').some(t=>normalized(t)===normalized(x))))
         if(!confirmed&&!proposed)add('规则',a.id,'缺少支持条件 '+side)
       }
     }
   }
 }
 for(const name of ['原文','实体','否定与主体','时间与状态','规则','引用']){
   const found=issues.filter(i=>i.tool===name)
   tools.push({id:'VERIFY-'+name,tool:name+'核验',status:found.length?'待核':'完成',
     refs:found.map(i=>i.id),output:found.map(i=>i.reason).join(' / ')||'未发现结构异常'})
 }
 return {issues,tools}
}

function planReview(book,rows,facts,rx,answers,result,dateOf,simulate){
 const audit=inspectEvidence(book,rows,facts,answers,result)
 result.trace.push(...audit.tools)
 const usable=facts.filter(f=>!['排除','条件假设','历史已解'].includes(f.state)&&f.subject!=='家属'&&f.ownerConfirmed!=='家属'&&!f.ownerPending&&(f.source!=='模型'||f.edited)&&!audit.issues.some(x=>x.id===f.id))
 const ctx={facts:usable,rows,rx,kb:book.knowledge,anchor:rows.map(r=>r.date).sort().pop(),dateOf}
 const outcomes=[]
 for(const rule of [...book.policy.checks].sort((a,b)=>b.priority-a.priority)){
   const test=evaluateCondition(rule.when,ctx)
   const status=test.value===null?'未知':test.value?'命中':'未命中'
   outcomes.push({id:rule.id,status,...test})
   result.trace.push({id:rule.id,tool:'条件核查',status,refs:test.refs,output:rule.title+' '+test.why})
   if(test.value===false||test.value===null&&!test.refs.length)continue
   const title=test.value?rule.title:'待核 · '+rule.title
   result.cards.push({id:rule.id,refs:test.refs,title,review:rule.review,source:rule.source,cls:'neutral',msg:rule.ask})
   result.questions.push({id:rule.id+'.verify',text:rule.ask,options:['已核对原始资料','未知'],score:rule.priority})
 }
 const queue=[]
 for(const x of rx){
   const key=x.toLowerCase().replace(/’/g,"'")
   if(!book.knowledge.entities.some(e=>[e[2],...e[3].split('|')].some(s=>s.toLowerCase()===key)))
     queue.push({action:'lookup',id:'D1',term:x,text:x+' 未收录，核实名称或组成',score:55})
 }
 for(const i of audit.issues)queue.push({action:'inspect',id:i.id,text:i.reason,score:110})
 for(const q of result.questions){
   q.score=q.score||(q.id.startsWith('EM-')?130:q.id.startsWith('HDI-')?90:q.id.startsWith('D1')?70:30)
   if(simulate&&q.options&&q.options.includes('当前')&&!answers[q.id]){
     const rule=q.id.split('.')[0]
     const changes=q.options.map(value=>{
       const card=simulate({...answers,[q.id]:value}).cards.find(a=>a.id===rule)
       return card?card.title:''
     })
     if(new Set(changes).size>1){q.score+=10;q.impact='不同回答将改变该项提醒'}
   }
   if(!answers[q.id]||answers[q.id]==='未知')
     queue.push({action:answers[q.id]==='未知'?'hold':'ask',id:q.id,text:q.text,impact:q.impact||'',score:answers[q.id]==='未知'?0:q.score})
 }
 for(const f of facts.filter(f=>f.source==='模型'&&!f.edited&&f.state!=='排除'))
   queue.push({action:'inspect',id:f.id,text:'模型独有 · '+f.name+'，请回查并确认',score:105})
 result.questions.sort((a,b)=>b.score-a.score)
 result.pending=result.questions.filter(q=>!answers[q.id]||answers[q.id]==='未知')
 queue.sort((a,b)=>b.score-a.score)
 result.trace.push({id:'NEXT',tool:'主动核验',status:'完成',refs:[],output:queue.map(x=>x.id+' '+x.action+' '+x.score).join(' / ')||'无待分派项'})
 return {issues:audit.issues,outcomes,queue}
}
if(typeof module!=='undefined')module.exports={evaluateCondition,inspectEvidence,planReview}
