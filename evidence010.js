function priorityQuery013(rules,items,rx,cards){
 const meds=items.filter(x=>!x.ownerPending&&x.subject!=='家属'&&x.state==='当前'&&(!x.source||x.source!=='模型'||x.edited)&&['药物','草药','方案'].includes(x.kind))
 const names=[...new Set([...meds.map(x=>x.name),...rx])]
 for(const c of cards){
   const rule=rules.find(t=>t.id===(c.rule||c.id)&&t.tool==='interaction')
   if(!rule)continue
   const match=side=>side.find(name=>meds.some(x=>x.name===name&&c.refs.includes(x.id))||rx.includes(name))
   const a=match(rule.left),b=match(rule.right)
   if(a&&b)return [a,b].join(' ')
 }
 return names.slice(0,2).join(' ')
}
if(typeof module!=='undefined')module.exports=priorityQuery013
function evidenceSearch010(host,current,timeline){
 const pane=put(host,'details','','rag010')
 put(pane,'summary','动态循证检索 · 原文与出处')
 if(playback){put(pane,'p','离线回放不连接医学资料库。');return}
 const q=put(pane,'input','')
 q.maxLength=150;q.placeholder='例如：阿哌沙班与圣约翰草'
 q.setAttribute('aria-label','医学问题')
 const candidates=[...new Set([...timeline.filter(x=>!(x.owner==='家属'&&x.confirmed)&&
   ['药物','草药','方案'].includes(facts.find(f=>f.id===x.id).kind)).map(x=>x.name),...draft()])]
 q.value=priorityQuery013(book.rules,facts,draft(),alerts)
 put(pane,'small','优先查本次规则涉及的药对，未匹配时取当前用药与拟方前两项，不代表实际合用。可编辑药名、指标或问题。')
 const tags=put(pane,'div','')
 for(const name of candidates){
   put(tags,'button',name,'link').onclick=()=>{
     const existing=q.value.split(/\s+/).filter(Boolean)
     q.value=(existing.includes(name)?existing.filter(v=>v!==name):[...existing,name]).join(' ')
     q.oninput()
   }
 }
 const find=put(pane,'button','检索原文'),ask=put(pane,'button','27B 循证选引')
 const out=put(pane,'div','')
 out.setAttribute('aria-live','polite')
 q.oninput=()=>out.replaceChildren()
 current.queryOrbit=()=>q.value.trim()
 current.searchOrbit=()=>!find.disabled&&q.value.trim()?run(false):undefined
 async function run(generate){
   const query=q.value.trim()
   if(!query){out.textContent='请填写药名或问题';return}
   const data={query,generate}
   q.disabled=find.disabled=ask.disabled=true;tags.hidden=true
   out.textContent=generate?'检索并核对逐字选引…':'正在检索本地资料…'
   try{
     const cached=!generate&&current.prefetch?.query===query?await current.prefetch.response:null
     if(context!==current)return
     const res=cached?.ok?cached:await fetch('/api/rag',{method:'POST',headers:{'Content-Type':'application/json','X-Guard':'assist'},
       body:JSON.stringify(data),signal:AbortSignal.timeout(218000)})
     current.prefetch=null
     if(!res.ok)throw Error()
     const d=await res.json()
     current.keywordOnly=d.mode==='FTS5'
     if(context!==current)return
     history099.push({revision,data,result:d})
     const round=runs.at(-1)
     if(round){
       round.retrieved=query===priorityQuery013(book.rules,facts,draft(),alerts)?d.items.map(({title,url,section})=>({title,url,section,query})):[]
       atlas.sync(round)
     }
     log('动态检索 · '+query+' · '+d.items.length+' 条 · '+d.snapshot)
     out.replaceChildren()
     put(out,'p',query+' · '+d.status)
     put(out,'small',d.sources+' 份资料 · '+d.passages+' 段 · '+d.mode+' ｜ '+d.terms.join(' / '))
     if(d.fallback||d.abstain)put(out,'p',[d.fallback,d.abstain].filter(Boolean).join(' · '))
     if(d.answer){
       put(out,'h3','模型选引 ['+(d.answer.index+1)+'] · 已逐字定位')
       put(out,'p',d.answer.quote)
     }
     if(d.items.length)put(out,'p','仅限合成演示。核对原文版本、上下文及适用范围，不能据此放行。')
     d.items.forEach((doc,i)=>{
       const card=put(out,'div','','entry')
       put(card,'strong','['+(i+1)+'] '+doc.title)
       put(card,'p',doc.kind+' · '+doc.version+' · '+doc.section+' · '+doc.start+'–'+doc.end)
       const body=put(card,'p','')
       if(d.answer?.index===i){
         const start=d.answer.start-doc.start
         body.append(doc.body.slice(0,start));put(body,'mark',d.answer.quote)
         body.append(doc.body.slice(start+d.answer.quote.length))
       }else body.textContent=doc.body
       const a=put(card,'a','核对来源 ↗');a.href=doc.url;a.target='_blank';a.rel='noopener noreferrer'
       put(card,'small',' · '+doc.review+' · '+doc.sha.slice(0,12))
       const select=put(card,'select','')
       opts(select,['待复核','支持所问关系','反驳所问关系','证据不足','不适用'])
       select.setAttribute('aria-label','人工复核第'+(i+1)+'条')
       select.onchange=()=>{
         doc.review=select.value
         log('人工复核 '+doc.key.slice(0,10)+' · '+select.value)
         history099.push({revision,key:doc.key,query,review:select.value})
       }
     })
     return d.items.length
   }catch{
     if(context===current){
       history099.push({revision,data,error:'未完成'})
       out.textContent='检索未完成，保留基础规则，请人工复查。'
     }
   }finally{q.disabled=find.disabled=ask.disabled=false;tags.hidden=false}
 }
 find.onclick=()=>run(false);ask.onclick=()=>run(true)
 q.onkeydown=e=>{if(e.key==='Enter')run(false)}
}

async function inventory010(box){
 if(!box.open||playback)return
 const out=$('sourceList010')
 out.textContent='加载资料清单…'
 try{
   const res=await fetch('/api/rag/catalog')
   if(!res.ok)throw Error()
   const docs=await res.json()
   out.replaceChildren()
   put(out,'p',docs.length+' 份资料 · '+docs.reduce((n,d)=>n+d.count,0)+' 段 · 未经临床复核')
   for(const d of docs){
     const a=put(out,'a',d.title);a.href=d.url;a.target='_blank';a.rel='noopener noreferrer'
     put(out,'p',d.kind+' · '+d.version+' · '+d.count+' 段 · '+d.source)
   }
 }catch{out.textContent='当前无可用索引'}
}
