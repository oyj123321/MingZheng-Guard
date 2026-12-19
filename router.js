// Optional tools may add context but never remove mandatory findings.
function dayOf(row,f){
 const s=Array.from(row.text).slice(0,f.start).join('').split(/[。；;，,]/).pop()
 const offset=s.match(/(昨日|昨天|前天|(\d+)(天|周)前)/)
 const dates=[...s.matchAll(/(\d{4})[年./-](\d{1,2})[月./-](\d{1,2})/g)]
 let date=row.date
 if(dates.length){
   const d=dates[dates.length-1]
   date=d[1]+'-'+d[2].padStart(2,'0')+'-'+d[3].padStart(2,'0')
   if(!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)return ''
 }
 if(!date)return ''
 if(offset){
   const n=offset[2]?Number(offset[2])*(offset[3]==='周'?7:1):offset[1]==='前天'?2:1
   if(n>36500)return ''
   return new Date(Date.parse(date)-86400000*n).toISOString().slice(0,10)
 }
 return date
}
function timing(ctx){
 const {active,rows,answers}=ctx
 const anchor=rows.map(r=>r.date).sort().pop()
 const lines=[],events=[],periods=[]
 for(const f of active){
   const row=rows.find(r=>r.id===f.record)
   let date=dayOf(row,f)
   const clause=Array.from(row.text).slice(0,f.start).join('').split(/[，。；,;]/).pop()
   const suffix=Array.from(row.text).slice(f.end).join('').split(/[，。；,;]/)[0]
   const op=/停用|已停|stopped/i.test(clause+suffix)?'停用':/开始|started/i.test(clause)?'开始':'记录'
   if(op!=='记录'&&(/不详|不明|未知|不确定/.test(clause+suffix)||['计划','否认','未知'].includes(f.state)))date=''
   if(f.kind==='检验'&&date&&anchor){
     const days=(Date.parse(anchor)-Date.parse(date))/86400000
     lines.push(f.record+' '+f.raw+' · '+(days>=0?'距最近就诊 '+days+' 天':'日期晚于最近就诊，需核实'))
   }
   if(['药物','草药','方案'].includes(f.kind))events.push({id:f.id,date,name:f.name,state:f.state,op})
 }
 if(answers['HDI-001.last'])events.push({id:'HDI-001.last',date:answers['HDI-001.last'],name:'圣约翰草',op:'停用',state:'既往'})
 for(const name of new Set(events.map(e=>e.name))){
   const items=events.filter(e=>e.name===name).sort((a,b)=>a.date.localeCompare(b.date))
   if(new Set(items.map(e=>e.state)).size>1)lines.push(name+' · 状态有变化或分歧，请核原文')
   let from=null
   for(const e of items){
     if(!e.date||['否认','计划','排除','未知'].includes(e.state))continue
     if(e.op==='开始')from=e.date
     if(e.op==='停用'&&from){
       periods.push({name,from,to:e.date});from=null
     }
   }
   const stops=items.filter(e=>e.op==='停用'&&e.date)
   if(new Set(stops.map(e=>e.date)).size>1)lines.push(name+' · 停用日期冲突')
   if(stops.some(e=>anchor&&e.date>anchor))lines.push(name+' · 停用日期晚于最近就诊，请核实')
   if(from)lines.push(name+' · '+from+' 起，终点未知')
 }
 for(const x of periods)lines.push(x.name+'　'+x.from+' 至 '+x.to)
 for(let i=0;i<periods.length;i++)for(const b of periods.slice(i+1)){
   const a=periods[i]
   if(a.name===b.name)continue
   const from=[a.from,b.from].sort()[1],to=[a.to,b.to].sort()[0]
   lines.push(a.name+' × '+b.name+' · '+(from<=to?'日期交集 '+from+' 至 '+to:'明确区间未重叠，不能排除延迟影响'))
 }
 ctx.timeline={anchor,events,periods}
 return lines
}
const optional=[
 ['alias','名称映射',c=>c.active.length>0,c=>{
   const out=[]
   for(const f of c.active){
     const row=c.lookup(f.raw)||c.lookup(f.name)||(f.kind==='检验'&&c.lookup(f.raw.split(/[\s:=：0-9]/)[0]))
     if(row){
       c.links.push([f.id,'标准概念',row[0]])
       if(row[2]!==f.raw&&f.kind!=='检验')out.push(f.raw+' → '+row[2])
     }
   }
   return out
 }],
 ['regimen','方案解析',c=>c.active.some(f=>f.kind==='方案'),c=>{
   const out=[]
   for(const f of c.active.filter(f=>f.kind==='方案')){
     const row=c.lookup(f.name),parts=row&&c.kb.regimens[row[0]]
     if(!parts){out.push(f.name+' · 未收录方案');continue}
     for(const id of parts)c.links.push([row[0],'标准组成，未确认给药',id])
     out.push(f.name+' 标准组成 · '+parts.map(id=>c.kb.entities.find(e=>e[0]===id)[2]).join('、')+'。实际给药待确认。')
   }
   return out
 }],
 ['time','时间核对',c=>c.active.length>0,timing],
 ['lookup','未知项检索',c=>c.unknown.length>0,c=>['本地词表未覆盖 · '+c.unknown.join('、')+'，请补充名称与来源。']],
 ['reconcile','来源核验',c=>c.active.some(f=>f.model||f.source==='模型'),c=>{
   const issues=c.active.filter(f=>!f.edited&&(f.source==='模型'||f.model&&f.state!==f.model))
   return issues.length?['逐句复核 · '+issues.map(f=>f.id+' '+f.raw).join('、')]:[]
 }],
 ['refs','文献定位',c=>c.cards.some(a=>c.kb.sources[a.id]&&a.refs.length),c=>{
   for(const a of c.cards)if(a.refs.length)for(const id of c.kb.sources[a.id]||[])c.links.push([a.id,'依据',id])
   return []
 }]
]
function route(book,rows,facts,rx,answers,result,tools=optional){
 const kb=book.knowledge
 const norm=x=>x.trim().toLowerCase().replace(/’/g,"'")
 const lookup=x=>kb.entities.find(e=>[e[2],...e[3].split('|')].filter(Boolean).some(t=>norm(t)===norm(x)))
 const active=facts.filter(f=>!['排除','条件假设','历史已解'].includes(f.state)&&f.subject!=='家属'&&f.ownerConfirmed!=='家属'&&!f.ownerPending)
 const unknown=[...new Set([...rx,...active.filter(f=>['药物','草药'].includes(f.kind)).map(f=>f.name)].filter(x=>!lookup(x)))]
 const ctx={active,rows,answers,kb,lookup,unknown,cards:result.cards,links:[],notes:[],timeline:{}}
 for(const [id,name,when,run] of tools){
   const t=performance.now()
   let status='跳过',output='未满足调用条件'
   try{
     if(when(ctx)){
       const notes=run(ctx)
       ctx.notes.push(...notes)
       status='完成';output=notes.join(' / ')||'已核对 · '+ctx.links.length+' 条累计关联'
     }
   }catch{status='失败';output=name+'未完成，请人工核对';ctx.notes.push(output)}
   result.trace.push({id,tool:name,status,output,refs:active.map(f=>f.id),ms:+(performance.now()-t).toFixed(2)})
 }
 return {links:ctx.links,notes:ctx.notes,timeline:ctx.timeline}
}
if(typeof module!=='undefined')module.exports={route,timing,dayOf}
