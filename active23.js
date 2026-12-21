// One queue per visit. Share the same response with the professional search;
// serialise distinct queries because the local ranker accepts one job at a time.
const topics23={
 ...Object.fromEntries(domestic25.map(r=>[r.id,r.topic])),
 'HDI-001':'伊立替康 圣约翰草','HDI-020':'利伐沙班 圣约翰草',
 'RX-HYZ':'Dioscorea bulbifera','OBS-SKIN':'PDAC pruritus','OBS-NECK':'neck mass'
}
const sources23={
 ...citations20,
 'EM-001':{label:'NHS · 胆道支架术后须知',url:book.rules.find(r=>r.id==='EM-001')?.url,
   quote:'Shivering, fever or lower than usual body temperature (hypothermia)'},
 'OBS-BLEED':{label:'NHS · 便血症状参考',url:'https://www.nhs.uk/symptoms/bleeding-from-the-bottom-rectal-bleeding/',
   quote:'black or dark red poo (this can be blood mixed in poo)'}
}
const session23=()=>({cache:new Map(),logged:new Set(),jobs:new Set(),tail:Promise.resolve(),stop:new AbortController()})
let work23=session23()
function clear23(){
 work23.stop.abort()
 work23=session23()
}
function lookup23(query,question=''){
 const w=work23
 if(!question&&w.cache.has(query))return w.cache.get(query)
 const job=w.tail.then(async()=>{
   if(w.stop.signal.aborted)return null
   const ctl=new AbortController(),cancel=()=>ctl.abort()
   w.stop.signal.addEventListener('abort',cancel,{once:true})
   const timer=setTimeout(cancel,question?195000:30000)
   try{
     return await fetch('/api/rag',{method:'POST',headers:{'Content-Type':'application/json','X-Guard':'assist'},
       body:JSON.stringify(question?{query,question,generate:true}:{query,generate:false}),signal:ctl.signal})
   }catch{return null}
   finally{clearTimeout(timer);w.stop.signal.removeEventListener('abort',cancel)}
 })
 w.tail=job.then(()=>{})
 if(!question)w.cache.set(query,job)
 return job
}
async function finish23(){
 const w=work23
 await Promise.allSettled([...w.jobs])
}
function link23(box,title,url){
 if(!/^https:\/\//i.test(url||''))return put(box,'small',title)
 const a=put(box,'a',title+' ↗')
 a.href=url;a.target='_blank';a.rel='noopener noreferrer'
}
function exact23(doc,m){
 if(!doc||!m?.quote||!Number.isInteger(m.start)||!Number.isInteger(m.end)||m.start<doc.start)return false
 return Array.from(doc.body).slice(m.start-doc.start,m.end-doc.start).join('')===m.quote
}
function document23(box,doc,m){
 const row=put(box,'div','','ref23')
 link23(row,doc.title,doc.url)
 put(row,'small',[doc.kind||'资料',doc.version,doc.section,'段落 '+doc.start+'–'+doc.end].join(' · '))
 const p=put(row,'p','','quote'),chars=Array.from(doc.body)
 if(exact23(doc,m)){
   p.append(chars.slice(0,m.start-doc.start).join(''))
   put(p,'mark',m.quote)
   p.append(chars.slice(m.end-doc.start).join(''))
 }else p.textContent=doc.body
}
function mount23(el,c,previous){
 const id=c.rule||c.id
 // An empty coverage check is not a patient-specific drug risk.
 if(id==='HDI-001'&&!c.refs.length&&!c.rx?.length&&!answers[id+'.left']&&!answers[id+'.right'])return
 const cited=sources23[id]
 const rule=book.rules.find(r=>r.id===id)
 const related=facts.filter(f=>c.refs.includes(f.id))
 const names=related.map(f=>f.name)
 let query=topics23[id]||(id==='CN26-LABEL'&&c.products.length===1?c.products[0].id:'')
 if(id==='EM-001')query=['biliary stent',names.includes('发热')?'fever':names.includes('黄疸')?'jaundice':''].join(' ').trim()
 if(id==='OBS-BLEED')query=names.includes('黑便')?'melena':'hematemesis'
 const w=work23,round=runs.at(-1)
 const box=put(el,'div','','active23')
 box.dataset.risk=c.id
 const bar=put(box,'div','','bar23')
 const status=put(bar,'small',query?'正在查找本条依据…':c.products?.length?'标签核对 · 点击查看来源':'病例核对 · 本地检查')
 const panel=put(box,'div','','panel23')
 panel.hidden=true
 let result=null,failed=false,turn=0
 const alive=()=>w===work23&&el.isConnected
 function button(parent,t,fn){
   const b=put(parent,'button',t,'ghost')
   b.type='button';b.onclick=fn;return b
 }
 function show(title){
   turn++
   panel.hidden=false;panel.replaceChildren()
   button(panel,'收起',()=>{turn++;panel.hidden=true}).classList.add('close23')
   put(panel,'strong',title)
 }
 function patient(){
   for(const r of records.filter(r=>related.some(f=>f.record===r.id)))quote22(panel,r,c.refs)
   if(c.rx?.length)put(panel,'p','拟方 · '+c.rx.join('、'),'quote')
   if(!related.length&&!c.rx?.length)put(panel,'p','本项为资料核对，尚无关联的病历片段。')
 }
 function reference(){
   for(const p of c.products||[]){
     link23(panel,p.name+' · '+p.id+' · '+p.region+' · '+p.form,p.url)
     put(panel,'small',p.holder+' · 标签索引，非完整说明书')
     put(panel,'p',p.items.join('、'))
     if(p.original)put(panel,'small',db26.credit+' · 原标签 '+p.original)
   }
   if(cited){
     link23(panel,cited.label,cited.url)
     if(cited.quote)put(panel,'mark',cited.quote)
     put(panel,'small',cited.grade?cited.grade+' · 国内资料，待专科复核':'规则随附资料 · 境外参考，待专科复核')
   }else if(rule?.url)link23(panel,rule.source,rule.url)
 }
 function originals(){
   show('原文与出处')
   patient();reference()
   if(result?.items.length){
     put(panel,'small',result.mode+' · 快照 '+result.snapshot+' · 同段提及不等于支持结论')
     for(const doc of result.items)document23(panel,doc,doc.match)
   }else if(query&&!playback)put(panel,'p',status.textContent)
 }
 button(bar,'查看原文 ↗',originals)
 button(bar,'追问',ask)
 if(previous?.title==='原文与出处')originals()
 if(previous?.title==='就这条提醒追问'){
   ask()
   if(previous.draft&&panel.querySelector('input'))panel.querySelector('input').value=previous.draft
 }
 function ask(){
   show('就这条提醒追问')
   const actions=put(panel,'div','','choices23')
   const answer=put(panel,'div','','answer23')
   function quick(label,fn){
     button(actions,label,()=>{turn++;answer.replaceChildren();fn()})
   }
   quick('为什么提示？',()=>{
     put(answer,'p',c.msg)
     for(const r of records.filter(r=>related.some(f=>f.record===r.id)))quote22(answer,r,c.refs)
     if(c.rx?.length)put(answer,'p','拟方 · '+c.rx.join('、'))
   })
   quick('证据有多强？',()=>{
     put(answer,'p',cited?.label||c.source||'本地资料检查')
     const grade=c.governance?.evidence
     put(answer,'p',(!grade||grade==='UNRATED'?'本规则尚未分级':'规则分级 · '+grade)+'。'+(c.review||'需人工复核')+'。检索排序不代表证据强度。')
   })
   quick('还需核实什么？',()=>{
     const qs=lastResult.questions.filter(q=>q.id.startsWith(id+'.')||q.id.startsWith(c.id+'.'))
     if(!qs.length)put(answer,'p',c.msg)
     for(const q of qs)put(answer,'p',q.text+' · '+(answers[q.id]||'待补问'))
   })
   if(!query||playback){
     put(panel,'small',playback?'公开演示使用本地资料，实时追问请使用服务器版。':c.products?.length?'产品信息见查看原文，须核对最新包装。':'本项为资料核对，未关联文献查询。')
     return
   }
   const form=put(panel,'form','','ask23')
   const input=put(form,'input','')
   input.maxLength=120;input.placeholder='只问本条资料，不输入个人信息'
   input.setAttribute('aria-label','追问本条依据')
   const submit=put(form,'button','查原句','ghost')
   form.onsubmit=async e=>{
     e.preventDefault()
     const question=input.value.trim()
     if(!question||submit.disabled)return
     if(extracting||busy){
       answer.textContent='请等本轮 AI 核查完成再提交，或先使用上方快捷追问。'
       return
     }
     const ticket=++turn
     submit.disabled=true;answer.textContent='仅在「'+query+'」相关段落中查找原句…'
     try{
       const response=await lookup23(query,question)
       if(!response?.ok)throw Error()
       const d=await response.json()
       if(!alive()||turn!==ticket)return
       const a=d.answer,doc=d.items?.[a?.index]
       if(d.query!==query||!exact23(doc,a)){
         answer.textContent='没有可逐字核对的回答。请查看原文或请专业人员复核。'
         return
       }
       answer.replaceChildren()
       put(answer,'small','模型选引 · 已核对原文字串，是否回答问题仍需人工确认')
       document23(answer,doc,a)
       if(round?.evidence23?.[c.id])round.evidence23[c.id].lastQuote={key:doc.key,version:doc.version,section:doc.section,url:doc.url,quote:a.quote,start:a.start,end:a.end}
     }catch{if(alive()&&turn===ticket)answer.textContent='追问服务暂不可用，原提醒保留。'}
     finally{submit.disabled=false}
   }
 }
 if(!query)return
 function report(){
   const count=result?.items.length||0
   const guides=result?.items.filter(d=>d.guide).length||0
   const label=count&&guides===count?result.mode==='产品编号索引'?'标签索引 · 请核对编号':'仅有导读 · 请核对出处':count?'检索到 '+(count-guides)+' 段原文'+(guides?'、'+guides+' 条导读':'')+' · '+(result.mode==='FTS5'?'仅关键词':result.mode==='本地'?'本地快照':'混合检索'):
     failed?'检索未完成':'未命中动态资料'
   status.textContent=label+(cited?'　｜　规则出处 · '+cited.label:c.products?.length?' · 待核对实物':' · 证据不足')
   if(!panel.hidden&&panel.querySelector('strong')?.textContent==='原文与出处')originals()
   if(round){
     round.evidence23??={}
     round.evidence23[c.id]={query,label,failed,mode:result?.mode,source:cited?.url,snapshot:result?.snapshot,
       items:(result?.items||[]).map(({key,section,version,url,match,guide,kind,rights})=>({key,section,version,url,match,guide,kind,rights}))}
   }
   if(taskTimer16!==null&&!w.logged.has(query)){
     w.logged.add(query)
     log17('循证 · '+query+' · '+label)
   }
 }
 if(playback){
   status.textContent=cited?'规则随附 · '+cited.label:'本地规则 · 需复核'
   if(previous?.title==='原文与出处')originals()
   return
 }
 async function retrieve(){
   try{
     const res=await lookup23(query)
     if(!res?.ok)throw Error()
     const d=await res.clone().json()
     if(d.query!==query||!Array.isArray(d.items))throw Error()
     result=d
   }catch{failed=true}
   if(!alive())return
   report()
   if(failed){
     button(bar,'重试',e=>{
       e.currentTarget.remove();w.cache.delete(query);failed=false
       status.textContent='正在重试…';retrieve()
     })
   }
 }
 const job=retrieve()
 w.jobs.add(job)
 job.finally(()=>w.jobs.delete(job))
}
