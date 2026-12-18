let answers={},runs=[],extraction=[],revision=0
const toolNames={scan:'程序扫描',model:'Qwen 提取',emergency:'急症核查',interaction:'药物交互',draft:'拟方清点',lab:'检验清点',verify:'核对分歧',ask:'生成补问'}
function check(reason='事实或资料更新'){
 const rx=draft(), result=runAgent(book,facts,rx,answers)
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
   put(box,'small',a.id+' · '+(a.review||'人工确认'))
   put(box,'h3',a.title);put(box,'p',a.msg)
   disposition(box,a)
   if(a.refs.length){
     const path=put($('graph'),'div','','path')
     put(path,'strong',a.id+' · '+a.title)
     for(const id of a.refs){
       const f=byId.get(id)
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
 context=route(book,records,facts,rx,answers,result)
 edges.push(...context.links)
 $('insights').textContent=context.notes.join('\n')
 const round={catalog:kb.sha256,revision:++revision,time:new Date().toISOString(),reason,
   rules:book.version,sha256:book.sha256,answers:{...answers},draft:rx,
   facts:facts.map(f=>[f.id,f.state,f.model||'',!!f.edited]),trace:[...extraction,...result.trace]}
 runs.push(round)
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
