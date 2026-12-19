/* The retrieval layer is independent of clinical alerts. Its output never changes a disposition. */
function publicChecks(data, facts, rx, timeline){
 const norm=s=>s.trim().toLowerCase().replace(/’/g,"'")
 const aliases=new Map()
 for(const [en,zh] of Object.entries(data.names)){
   aliases.set(norm(en),en);aliases.set(norm(zh),en)
 }
 for(const [,kind,name,other] of data.entities||[]){
   if(aliases.has(norm(name)))for(const a of other.split('|').filter(Boolean))aliases.set(norm(a),aliases.get(norm(name)))
 }
 const inputs=new Map()
 function add(name,entry){
   const k=aliases.get(norm(name))
   if(!k)return
   if(!inputs.has(k))inputs.set(k,[])
   inputs.get(k).push(entry)
 }
 for(const f of facts){
   const t=timeline.find(x=>x.id===f.id)
   if(!(!['排除','条件假设','历史已解'].includes(f.state)&&f.subject!=='家属'&&f.ownerConfirmed!=='家属')||(t&&t.confirmed&&t.owner==='家属'))continue
   const uncertain=t&&(t.pending||t.conflicts.length)||(!f.edited&&(f.source==='模型'||f.model&&f.model!==f.state))
   add(f.name,{id:f.id,state:f.state,uncertain:!!uncertain})
 }
 for(const x of rx)add(x,{id:'rx:'+x,state:'拟用'})
 const hits=[]
 data.rules.forEach(([a,b,section,topic],i)=>{
   if(!inputs.has(a)||!inputs.has(b))return
   const rows=[...inputs.get(a),...inputs.get(b)]
   const states=new Set(rows.map(r=>r.state))
   const status=rows.some(r=>r.uncertain)?'主体或状态待核':
     states.has('否认')?'含否认记录':states.has('既往')?'含既往记录':
     states.has('未知')?'使用状态未知':states.has('计划')||states.has('拟用')?'含拟用成分':'均有当前线索'
   const prompts=[]
   // Limited contextual checklist adapted from the HL7 PDDI-CDS informational example.
   if(a==='warfarin'&&['ibuprofen','naproxen'].includes(b)){
     const ages=facts.filter(f=>f.kind==='年龄'&&!['排除','条件假设','历史已解'].includes(f.state)&&f.subject!=='家属'&&f.ownerConfirmed!=='家属')
     const older=ages.some(f=>parseInt(f.raw,10)>65)
     const additional=['omeprazole','esomeprazole','dexamethasone'].filter(x=>inputs.has(x))
     prompts.push('核实实际合用、给药途径、剂量与是否重复使用 NSAID。',
       '核实消化性溃疡或上消化道出血史。',older?'存在超过 65 岁的年龄线索，核实主体与年龄。':'核实年龄是否超过 65 岁。',
       '核实抑酸药、米索前列醇、全身用糖皮质激素及醛固酮拮抗剂。'+
         (additional.length?'另见记录或拟方：'+additional.map(x=>data.names[x]).join('、')+'，需核实状态。':''))
   }
   hits.push({prompts,id:'SPL-'+String(i+1).padStart(3,'0'),index:i,section,topic,status,
     label:data.names[a]+' × '+data.names[b],refs:rows.map(r=>r.id)})
 })
 return hits
}

function buildAtlas(book,hits,graph,round){
 const data=book.publicRules
 const nodes=new Map(),links=[],seen=new Set()
 const node=(id,label,type,group,extra={})=>{
   if(!nodes.has(id))nodes.set(id,{id,label,type,group,...extra})
   return id
 }
 function edge(a,b,role,active=false){
   if(!nodes.has(a)||!nodes.has(b))throw Error('Missing ontology endpoint '+a+' '+b)
   const key=JSON.stringify([a,b,role])
   if(!seen.has(key)){links.push({a,b,role,active});seen.add(key)}
   if(active){nodes.get(a).active=true;nodes.get(b).active=true}
 }
 const know=book.knowledge
 const names=new Map()
 const label=en=>data.names[en]||en
 const substance=(en,group)=>node('sub:'+en,label(en),'物质',group,{alias:en})
 for(const en of Object.keys(data.names))names.set(label(en),en)
 function concept(name,kind='概念'){
   if(names.has(name))return substance(names.get(name),'药物')
   return node('term:'+name,name,kind,'临床')
 }
 for(const r of know.references)node('ref:'+r.id,r.name,'来源','文献',{url:r.url})
 for(const [id,kind,name,aliases,source] of know.entities){
   const n=concept(name,kind)
   nodes.get(n).alias=[nodes.get(n).alias,aliases,id].filter(Boolean).join(' · ')
   if(source)edge(n,'ref:'+source,'词表来源')
 }
 for(const [id,parts] of Object.entries(know.regimens)){
   const name=code=>know.entities.find(e=>e[0]===code)[2]
   for(const part of parts)edge(concept(name(id)),concept(name(part)),'标准组成 · 非实际给药')
 }
 for(const [id,title] of Object.entries({A1:'治疗',A2:'急症',A3:'药物与拟方',A4:'检验',A5:'缺项'})){
   const row=round&&round.assessments.find(a=>a[0].startsWith(id+' '))
   node(id,id+' '+title,'评估','评估',{info:row&&row[1],active:!!row})
 }
 edge(concept('伊立替康'),'A1','治疗时间轴输入')
 edge(concept('FOLFIRINOX'),'A1','方案线索')
 const target={emergency:'A2',interaction:'A3',draft:'A3',lab:'A4'}
 for(const r of book.rules){
   const t=round&&round.trace.find(s=>s.id===r.id)
   node(r.id,r.id+' '+(r.title||r.question),'核查规则','评估',
     {info:[r.review,r.question,r.follow,r.source,t&&t.status,t&&t.output].filter(Boolean).join(' · '),url:r.url})
   for(const key of ['left','right','clues'])for(const x of r[key]||[])edge(concept(x),r.id,key==='clues'?'方案线索':'条件输入')
   if(r.kind)for(const ent of know.entities.filter(e=>e[1]===r.kind))edge(concept(ent[2]),r.id,'类别输入')
   if(r.unknown)for(const x of r.unknown)edge(concept(x,'缺项词'),r.id,'拟方缺项')
   edge(r.id,target[r.tool],t?'已执行 · '+t.status:'核查范围',!!t)
   for(const ref of know.sources[r.id]||[])edge(r.id,'ref:'+ref,'依据',!!(graph&&graph.paths[r.id]))
 }
 for(const q of book.policy.checks){
   node(q.id,q.id+' '+q.title,'条件规则','评估',{info:q.ask+' · '+JSON.stringify(q.when)})
   edge(q.id,'A5','资料核查',!!(graph&&graph.paths[q.id]))
   function visit(x){
     if(!x||typeof x!=='object')return
     for(const [k,v] of Object.entries(x)){
       if(['name','kind','draft','dated'].includes(k))edge(concept(v),q.id,'条件 · '+k)
       else visit(v)
     }
   }
   visit(q.when)
 }
 for(const [en,d] of Object.entries(data.labels)){
   node('label:'+en,d.brand,'药品标签','文献',{url:d.url,info:d.date+' · v'+d.version+' · '+d.route.join(', ')+' · SHA256 '+d.sha})
 }
 data.rules.forEach(([a,b,section,topic,start,end],i)=>{
   const id='SPL-'+String(i+1).padStart(3,'0'),h=hits.find(x=>x.index===i)
   const active=!!h
   node(id,label(a)+' × '+label(b),'标签查证','查证',{index:i,url:data.labels[a].url,alias:a+' '+b,
     info:[h&&h.status,topic,'§'+section,'drug_interactions[0] · '+start+'–'+end,'未审核 · 仅查证，不判定合用或禁忌'].filter(Boolean).join(' · ')})
   for(const en of [a,b])edge(substance(en,'药物'),id,'查证条件',active)
   edge(id,'label:'+a,'标签 §'+section,active)
   edge(id,'A3','并行查证 · 不改变结论',active)
   if(a==='warfarin'&&['ibuprofen','naproxen'].includes(b)){
     const p=node('PDDI','华法林与 NSAID · 补查','公开示例','评估',
       {url:'https://hl7.org/fhir/uv/pddi/en/use-cases.html',info:'仅布洛芬和萘普生。节选为复核问题，未实现完整临床算法。'})
     edge(id,p,'情境补查',active)
     edge(p,'A5','独立补查 · 不计入原有缺项',active)
   }
   if(h)for(const fid of h.refs)edge(node('case:'+fid,fid,'病例输入','病例'),id,'查证输入',true)
 })
 for(const [en,target,role,notes] of data.roles){
   const group=target.startsWith('CYP')?target:'转运体'
   const id=substance(en,group)
   nodes.get(id).url=data.table.url
   edge(id,node('path:'+target,target,'机制',group,{url:data.table.url,info:'FDA Table 1 · '+data.table.date}),
     role+(notes.length?' · 脚注 '+notes.join(','):''))
 }
 if(graph){
   for(const n of graph.nodes){
     const id='case:'+n.id
     const item=node(id,n.label,n.type,'病例')
     Object.assign(nodes.get(item),{label:n.label,type:n.type,active:true,ref:n.id,info:[n.record,n.verification,n.owner,n.sha256].filter(Boolean).join(' · ')})
     if(nodes.has(n.id))edge(item,n.id,'规则实例',true)
     if(n.type==='规则'&&nodes.has(n.label))edge(item,n.label,'执行版本 '+n.version,true)
     if(n.type==='文献'&&nodes.has('ref:'+n.id))edge(item,'ref:'+n.id,'来源',true)
     if(names.has(n.label))edge(item,concept(n.label),'名称映射',true)
     if(know.entities.some(e=>e[0]===n.id))edge(item,concept(n.label),'词表对应',true)
   }
   for(const l of graph.links)edge('case:'+l.from,'case:'+l.to,l.role,true)
   for(const c of round.computed||[]){
     const dest=['时间轴','影像原句'].includes(c.group)?'A1':c.group==='用药暴露'?'A3':'A4'
     edge('case:'+c.id,dest,'计算与原文 · 仅供核对',true)
     if(c.pending)edge('case:'+c.id,'A5','待核',true)
   }
   for(const t of round.trace){
     if(t.id==='OBS-BLEED'&&nodes.has('case:'+t.id))edge('case:'+t.id,'A2','线索提示',true)
   }
   for(const [i,doc] of (round.retrieved||[]).entries()){
     const rid=node('rag:'+i,doc.title,'检索原文','文献',{info:doc.query+' · '+doc.section+' · 只作参考',url:doc.url})
     edge(rid,'A3','检索候选 · 不参与判断',true)
   }
   let previous
   for(const [i,t] of (round&&round.trace||[]).entries()){
     const step=node('step:'+i,t.id+' · '+t.status,'执行记录','执行',
       {info:[t.tool,t.output,t.ms!=null?t.ms+' ms':'',t.refs.join(' / ')].filter(Boolean).join(' · '),active:true})
     if(previous)edge(previous,step,'记录顺序 · 非因果',true)
     previous=step
     if(t.id==='OBS-BLEED')edge(step,'A2','线索核对',true)
     if(nodes.has(t.id))edge(step,t.id,'对应规则',true)
     if(t.id==='ASK')edge(step,'A5','补问汇总',true)
     if(t.id==='SPL')for(const h of hits)edge(step,h.id,'标签查证',true)
     if(['scan','model','emergency','interaction','lab','draft'].includes(t.tool))
       for(const ref of t.refs)if(nodes.has('case:'+ref))edge('case:'+ref,step,'工具引用',true)
   }
 }
 return {nodes:[...nodes.values()],links}
}
if(typeof module!=='undefined')module.exports={buildAtlas,publicChecks}
