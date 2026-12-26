let answers={},runs=[],extraction=[],revision=0
const toolNames={scan:'程序扫描',model:'Qwen 提取',emergency:'急症核查',interaction:'药物交互',draft:'拟方清点',lab:'检验清点',verify:'核对分歧',ask:'生成补问'}
function check(reason='事实或资料更新'){
 const timeline=timeline099(records,facts,owners099)
 const rx=draft(), result=runAgent(book,facts,rx,answers,guardTools,typeof rxMeta27!=='undefined'?{...rxMeta27,medlist:medlist27}:null)
 const reviewPlan=reviewSafely(facts,rx,result)
 const byId=new Map(facts.map(f=>[f.id,f]))
 const valid=new Set(result.questions.map(q=>q.id))
 for(const key of Object.keys(answers))if(!valid.has(key))delete answers[key]
 alerts=result.cards
 edges=facts.filter(f=>f.state!=='排除').map(f=>[f.record,'提及',f.id])
 for(const t of rx)edges.push(['拟方:'+t,'待核对','D1'])
 $('graph').replaceChildren();$('results').replaceChildren();$('banner').hidden=true
 renderClinic(reason)
 for(const a of alerts){
   for(const x of a.rx||[])edges.push(['拟方:'+x,'待核对',a.id])
   if(a.rule)for(const source of kb.sources[a.rule]||[])edges.push([a.id,'依据',source])
   if(a.urgent){$('banner').hidden=false;$('banner').textContent=a.title+' ｜ '+a.msg}
   const box=put($('results'),'div','','alert '+a.cls)
   put(box,'small',a.id+' · '+(a.governance?a.governance.severity+' / '+a.governance.evidence+' · ':'')+(a.review||'人工确认'))
   put(box,'h3',a.title);put(box,'p',a.msg)
   disposition(box,a)
   if(a.refs.length){
     const path=put($('graph'),'div','','path')
     put(path,'strong',a.id+' · '+a.title)
     for(const id of a.refs){
       const f=byId.get(id)
       if(!f)continue
       edges.push([id,'关联',a.id])
       put(path,'button',f.record+' → '+f.name+' · '+f.state,'node').onclick=()=>locate(f)
     }
   }
 }
 if(!$('graph').childElementCount)put($('graph'),'small','暂无关联路径')
 $('questions').replaceChildren()
 $('pending').textContent=result.pending.length+' 项待明确'
 if(!result.questions.length)put($('questions'),'small','当前无自动补问。仍需人工确认资料完整性。')
 for(const q of result.questions){
   const label=put($('questions'),'label',q.text)
   const sel=put(label,q.date?'input':'select','')
   sel.id=q.id==='HDI-001.right'?'answer':q.id.replace('.','-')
   if(q.date)sel.type='date';else opts(sel,['选择回答 / 撤回',...q.options])
   if(answers[q.id]){
     sel.value=answers[q.id]
     edges.push([q.id,'补问',q.id.split('.')[0]])
   }
   sel.onchange=()=>{
     if(q.date?sel.value:sel.selectedIndex)answers[q.id]=sel.value
     else delete answers[q.id]
     const event='补问 '+q.text+' '+(answers[q.id]||'撤回')
     log(event);invalidate();check(event)
   }
 }
 const prior=context.patient?context.patient.paths:{}
 context=route(book,records,facts,rx,answers,result)
 context.review=reviewPlan
 context.patient=patientGraph(book,records,facts,rx,answers,result,context,prior)
 const computed=clinical013.compute(intake012)
 clinical013.attach(context.patient,intake012,computed)
 if(computed.length)result.trace.push({id:'CALC',tool:'复诊计算',status:'完成',output:computed.length+' 条记录 · '+computed.filter(c=>c.pending).length+' 条待核',refs:[]})
 render099(timeline,result)
 showLineage(context.patient)
 showReview(reviewPlan)
 edges.push(...context.links)
 $('insights').textContent=context.notes.join('\n')
 const round={computed,profile:intake012,owners:{...owners099},assessments:context.assessments,affected:context.patient.affected,reviewPlan,policy:book.policy.sha256,catalog:kb.sha256,revision:++revision,time:new Date().toISOString(),reason,
   rules:book.version,sha256:book.sha256,answers:{...answers},draft:rx,
   facts:facts.map(f=>[f.id,f.state,f.model||'',!!f.edited]),trace:[...extraction,...result.trace]}
 round.lookup=publicChecks(book.publicRules,facts,rx,timeline)
 round.lookupVersion=book.publicRules.sha
 round.trace.push({tool:'标签查证',id:'SPL',status:'完成',output:round.lookup.length+' 条资料线索，非临床判定',refs:round.lookup.flatMap(h=>h.refs)})
 runs.push(round)
 atlas.sync(round)
 orbit.sync(result,round)
 if(runs.length>100)runs.shift()
 $('runCount').textContent='第 '+revision+' 次核查 · '+round.trace.length+' 步'
 $('round').replaceChildren()
 for(const item of [...runs].reverse()){
   const opt=put($('round'),'option','#'+item.revision+'　'+item.reason)
   opt.value=item.revision
 }
 showTrace();sheet()
}
function showTrace(){
 const item=runs.find(r=>r.revision===Number($('round').value))
 $('steps').replaceChildren()
 if(!item)return
 put($('steps'),'small',item.time+' · 规则 '+item.rules+' · SHA-256 '+item.sha256)
 for(const [key,value] of Object.entries(item.answers))put($('steps'),'small','补问 '+key+' · '+value)
 for(const t of item.trace){
   const row=put($('steps'),'div','','step')
   put(row,'b',(toolNames[t.tool]||t.tool)+'　'+t.status)
   put(row,'small',t.id+'　'+t.output+(t.ms!=null?'　'+t.ms+' ms':'')+'　'+t.refs.join(' / '))
 }
 put($('steps'),'small','快照 · '+item.facts.map(x=>x[0]+' '+x[1]).join('、')+' ｜ 拟方 '+item.draft.join('、'))
}
$('round').onchange=showTrace
function answersText(){
 return [...$('questions').children].filter(x=>x.tagName==='LABEL').map(label=>{
   const sel=label.querySelector('select,input')
   return label.firstChild.textContent+'　'+((sel.type==='date'?sel.value:sel.selectedIndex)?sel.value:'待补问')
 }).join('\n')||'暂无自动补问'
}

function reviewSafely(input,rx,result){
 try{
   return planReview(book,records,input,rx,answers,result,dayOf,
     reply=>runAgent(book,input,rx,reply))
 }catch{
   const msg='核验未完成，请回查原文并转人工。保留基础提醒。'
   result.trace.push({id:'VERIFY',tool:'独立核验',status:'失败',output:msg,refs:[]})
   return {issues:[{tool:'核验',id:'VERIFY',reason:msg}],outcomes:[],
     queue:[{id:'VERIFY',action:'inspect',score:150,text:msg}]}
 }
}
function showReview(plan){
 const area=$('focusPanel')
 area.replaceChildren()
 $('verifyBadge').textContent=plan.issues.length+' 项需回查 · 条件版本 '+book.policy.version
 $('verification').textContent=[
   '仅检查原文位置、词表映射、否定与主体、时间状态、规则前提及本地引用。未验证文献内容。',
   '规则 SHA-256 · '+book.policy.sha256,
   ...plan.outcomes.map(o=>o.id+'　'+o.status+'　'+o.refs.join('、')+' '+o.why),
   ...plan.issues.map(i=>i.tool+'　'+i.id+'　'+i.reason),
   ...plan.queue.map(t=>t.id+'　排序权重 '+t.score+'　'+t.text+' '+(t.impact||''))
 ].join('\n')
 if(!plan.queue.length)return
 function task(el,t){
   const f=facts.find(x=>x.id===t.id)
   const label=t.action==='lookup'?'核名':t.action==='inspect'?'回查':t.action==='hold'?'保留未知':'补问'
   put(el,'p',label+' · '+t.text)
   if(t.impact)put(el,'small',t.impact)
   if(t.action==='lookup'){
     put(el,'button','查本地词表').onclick=()=>openKB(t.term)
     put(el,'button','修订拟方').onclick=()=>$('draft').focus()
   }else if(f){
     put(el,'button',f.record+' · '+f.raw).onclick=()=>locate(f)
     if(['方案','草药','药物'].includes(f.kind))put(el,'button','别名与组成').onclick=()=>openKB(f.name)
     if(!playback)put(el,'button','Qwen 复核本条').onclick=()=>{
       if($('model').disabled)return
       log('请求二次提取 '+f.record)
       parse(true,f.record)
       orbit.jump('state')
     }
   }else if(t.action==='inspect'){
     put(el,'button','核对依据').onclick=()=>locate()
   }else{
     const field=$(t.id==='HDI-001.right'?'answer':t.id.replace('.','-'))
     if(field)put(el,'button',t.action==='hold'?'更新回答':'前往补问').onclick=()=>{
       orbit.jump(field);field.focus({preventScroll:true})
     }
   }
 }
 put(area,'b','下一步 · '+plan.queue.length+' 项待处理')
 task(area,plan.queue[0])
 if(plan.queue.length>1){
   const more=put(area,'details','')
   put(more,'summary','其余 '+(plan.queue.length-1)+' 项')
   for(const t of plan.queue.slice(1))task(more,t)
 }
}

function showLineage(graph){
 const root=$('lineage')
 root.replaceChildren()
 $('impact').textContent=revision===0?'已建立 '+graph.nodes.length+' 个证据节点':
   '本轮证据变化 · '+(graph.affected.join(' / ')||'无')
 for(const [id,path] of Object.entries(graph.paths)){
   put(root,'h3',id+' · '+path.title)
   for(const item of path.items){
     const cls=item.role.startsWith('反驳')?'against':item.role==='待补问'?'missing':''
     const btn=put(root,'button',item.role+' ｜ '+item.text,cls)
     const f=facts.find(x=>x.id===item.key)
     if(f)put(root,'small',f.source+' · '+(f.modelOrigin?f.modelOrigin.name+' · ':'')+f.start+'–'+f.end+
       ' · '+graph.nodes.find(n=>n.id===f.id).verification)
     btn.onclick=()=>{
       if(f)return locate(f)
       if(item.key.startsWith('rx:'))return $('draft').focus()
       const key=item.key.slice(2)
       const target=$(key==='HDI-001.right'?'answer':key.replace('.','-'))
       if(target)target.focus()
     }
   }
 }
}
