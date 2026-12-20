let context={notes:[],timeline:{},links:[]}
const kb=book.knowledge
const library=kb.entities.map(([id,type,name,alias,source])=>({id,type,name,alias,source}))
for(const r of book.rules)library.push({id:r.id,type:r.tool==='interaction'?'交互':'规则',name:r.title||r.id,alias:[...(r.left||[]),...(r.right||[]),r.question,r.review].join(' · '),source:r.url||''})
for(const r of book.policy.checks)library.push({id:r.id,type:'条件规则',name:r.title,alias:r.ask+' · '+r.review+' · '+JSON.stringify(r.when),source:r.source==='LOCAL'?'':r.source})
for(const r of kb.references)library.push({id:r.id,type:'文献',name:r.name,alias:'',source:r.url})
function showLibrary(){
 const s=$('search').value.toLowerCase().trim()
 $('catalog').replaceChildren()
 for(const item of library){
   if($('type').selectedIndex&&item.type!==$('type').value)continue
   if(!JSON.stringify(item).toLowerCase().includes(s))continue
   const row=put($('catalog'),'div','','step')
   put(row,'small',item.id+' · '+item.type)
   put(row,'b',item.name)
   put(row,'p',item.alias.replaceAll('|',' · '))
   const rule=book.rules.find(r=>r.id===item.id)
   if(rule){
     put(row,'small',rule.review+' · '+rule.source)
     if(rule.left)put(row,'p','核对当前状态 · '+rule.left.join(' / ')+' × '+rule.right.join(' / '))
     if(rule.message)put(row,'p',rule.message)
   }
   if(kb.regimens[item.id])put(row,'p','标准组成，实际给药待核对 · '+kb.regimens[item.id].map(x=>library.find(l=>l.id===x).name).join('、'))
   const url=kb.references.find(r=>r.id===item.source)?.url||item.source
   if(url){const link=put(row,'a','查阅依据 ↗');link.href=url;link.target='_blank';link.rel='noopener'}
   else put(row,'small','本地演示条目 · 待复核')
 }
 if(!$('catalog').childElementCount)put($('catalog'),'p','没有匹配条目。未收录不等于安全。')
}
opts($('type'),['全部类型',...new Set(library.map(i=>i.type))])
$('type').onchange=$('search').oninput=showLibrary
function openKB(id=''){
 $('search').value=id;$('type').selectedIndex=0;showLibrary();$('library').showModal()
}
$('openKB').onclick=()=>openKB()
function draw(){
 const canvas=$('canvas');canvas.replaceChildren()
 const filter=$('filter').selectedIndex?$('filter').value:''
 const date=$('day').selectedIndex?$('day').value:''
 const drugs=filter==='仅用药'
 const selected=alerts.filter(a=>!filter||a.id===filter)
 const valid=records.filter(r=>!date||r.id===date)
 const items=facts.filter(f=>f.state!=='排除'&&valid.some(r=>r.id===f.record)&&(!filter||drugs&&['药物','草药','方案'].includes(f.kind)||selected.some(a=>a.refs.includes(f.id))))
 const columns=[[],[],[],[]]
 const positions=new Map(),relations=[]
 function add(id,label,col,action){
   if(positions.has(id))return
   const node=put(canvas,'button',label,'vertex c'+col)
   node.title=label;node.onclick=action;node.dataset.id=id
   const x=col*230+12,y=columns[col].length*70+16
   node.style.left=x+'px';node.style.top=y+'px'
   positions.set(id,{x,y:y+23,node});columns[col].push(id)
 }
 for(const f of items){
   const r=valid.find(r=>r.id===f.record)
   add(r.id,r.id+' · '+(r.date||'无日期'),0,()=>locate(f))
   add(f.id,f.name+' · '+f.state,1,()=>locate(f))
 }
 for(const a of selected)if(!date||a.refs.some(id=>positions.has(id))){
   add(a.id,a.id+' · '+a.title,2,()=>{
     const ref=citations20[a.rule||a.id]
     if(ref)window.open(ref.url,'_blank','noopener,noreferrer')
     else openKB(a.rule||a.id)
   })
 }
 const drawn=edges.filter(([,k])=>k!=='关联'&&k!=='补问')
 for(const card of selected){
   if(!positions.has(card.id))continue
   const source=citations20[card.rule||card.id]
   if(source){
     const ref='ref20:'+card.id
     add(ref,source.label+' ↗',3,()=>window.open(source.url,'_blank','noopener,noreferrer'))
     drawn.push([card.id,'参考',ref])
   }
   for(const item of context.patient.paths[card.id].items){
     if(item.key.startsWith('q:')){
       add(item.key,item.role+' · '+item.text,1,()=>{
         $('map').close()
         const key=item.key.slice(2)
         const field=$(key==='HDI-001.right'?'answer':key.replace('.','-'))
         if(field)field.focus()
       })
     }
     if(!item.key.startsWith('rx:'))drawn.push([item.key,item.role,card.id])
   }
 }
 for(const [a,k,b] of drawn){
   if(k==='补问'||k==='待核对'){
     if(positions.has(b))add(a,k==='补问'?a+' '+answers[a]:a,1,()=>$('map').close())
   }
   if(!positions.has(a))continue
   const item=library.find(l=>l.id===b)
   if(item&&!positions.has(b)&&!alerts.some(x=>x.id===b))add(b,item.type+' · '+item.name,k.startsWith('标准组成')?3:k==='依据'?3:2,()=>openKB(b))
   if(positions.has(b))relations.push([a,k,b])
 }
 const height=Math.max(1,...columns.map(c=>c.length))*70+24
 canvas.style.height=height+'px'
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg')
 svg.setAttribute('width','920');svg.setAttribute('height',height)
 canvas.prepend(svg)
 for(const [a,k,b] of relations){
   const u=positions.get(a),v=positions.get(b)
   const path=document.createElementNS(ns,'path')
   path.setAttribute('d','M'+(u.x+182)+' '+u.y+' C'+(u.x+215)+' '+u.y+' '+(v.x-30)+' '+v.y+' '+v.x+' '+v.y)
   path.setAttribute('fill','none');path.setAttribute('stroke',k==='反驳当前使用'?'#b43a24':k==='待补问'?'#ac7819':'#337e79')
   path.dataset.role=k
   if(k.startsWith('标准组成')||k==='待补问'||k==='待核线索')path.setAttribute('stroke-dasharray','5 4')
   const label=document.createElementNS(ns,'title')
   label.textContent=k+' · 点击查看依据'
   path.append(label)
   path.style.pointerEvents='stroke'
   path.style.cursor='pointer'
   path.setAttribute('stroke-width','3')
   path.onclick=()=>{
     const alert=alerts.find(x=>x.id===b||x.id===a)
     const fact=facts.find(x=>x.id===b||x.id===a)
     if(alert)openKB(alert.rule||alert.id)
     else if(fact)locate(fact)
     else openKB(b)
   }
   svg.append(path)
   for(const n of [u.node,v.node]){
     for(const evt of ['mouseenter','focus'])n.addEventListener(evt,()=>path.setAttribute('stroke-width','6'))
     for(const evt of ['mouseleave','blur'])n.addEventListener(evt,()=>path.setAttribute('stroke-width','3'))
   }
 }
 if(!positions.size)put(canvas,'p','此筛选下没有关联事实。')
}
$('filter').onchange=$('day').onchange=draw
$('showMap').onclick=()=>{
 opts($('filter'),['全部路径','仅用药',...alerts.map(a=>a.id)])
 opts($('day'),['全部就诊',...records.map(r=>r.id)])
 const focus=alerts.find(a=>a.id.startsWith('RX-')||a.urgent)||alerts.find(a=>a.refs.length)
 if(focus)$('filter').value=focus.id
 draw();$('map').showModal()
}
$('omit').onclick=()=>{
 const f=facts.find(x=>x.id===$('omitId').value)
 const sim=facts.filter(x=>x!==f)
 const r=runAgent(book,sim,draft(),answers)
 const simReview=reviewSafely(sim,draft(),r)
 const ctx=route(book,records,sim,draft(),answers,r)
 const updated=patientGraph(book,records,sim,draft(),answers,r,{...ctx,review:simReview},context.patient.paths)
 $('diff').textContent='仅模拟移除 '+f.id+' '+f.name+'，保留补问。原记录和核查单未变化。'
 put($('diff'),'small','证据变化 · '+(updated.affected.join('、')||'无'))
 for(const id of new Set([...r.cards,...alerts].map(a=>a.id))){
   const before=alerts.find(a=>a.id===id)?.title||'无'
   const after=r.cards.find(a=>a.id===id)?.title||'无'
   put($('diff'),'p',id+'　'+before+' → '+after,before===after?'muted':'warn')
 }
 put($('diff'),'small',ctx.notes.join(' / ')+' · 模拟待核 '+simReview.queue.length+' 项')
}
$('map').addEventListener('close',()=>$('diff').replaceChildren())
$('showMap').addEventListener('click',()=>{
 opts($('omitId'),facts.filter(f=>f.state!=='排除').map(f=>f.id))
 for(const o of $('omitId').options){
   const id=o.textContent;o.value=id;o.textContent=id+' · '+facts.find(f=>f.id===id).name
 }
 $('omit').disabled=!$('omitId').value
})
