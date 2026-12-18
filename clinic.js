// Case-scoped state. Never merge unverified free text into safety findings.
let decisions={},baseline=[],previous=[],lastRx=[],comparison=null,requestId=0
function resetClinic(){
 decisions={};baseline=[];previous=[];lastRx=[];comparison=null;requestId++
 for(const id of ['raw','guardSide','caseText','currentRx','delta','diff'])$(id).replaceChildren()
 $('mode').textContent=playback?'离线回放':'快速核查'
 $('herb').value=''
 $('direct').disabled=false
 $('guide').hidden=true
}
const medicines=library.filter(e=>['药物','草药'].includes(e.type))
for(const m of medicines){
 for(const x of [m.name,...m.alias.split('|')].filter(Boolean)){
   const o=put($('herbs'),'option',m.name)
   o.value=x
 }
}
function setDraft(list){
 const s=[...new Set(list)].join('、')
 if(s.length>150){$('delta').textContent='拟方超过 150 字，请缩短。';return}
 $('draft').value=s
 $('draft').oninput()
 $('draft').onchange()
}
$('insert').onclick=()=>{
 const x=$('herb').value.trim()
 const m=medicines.find(e=>[e.name,...e.alias.split('|')].some(v=>v.toLowerCase()===x.toLowerCase()))
 if(x)setDraft([...draft(),m?m.name:x])
 $('herb').value=''
}
$('undo').onclick=()=>$('diff').replaceChildren()
function renderClinic(reason){
 const rx=draft()
 $('currentRx').replaceChildren()
 for(const name of rx)put($('currentRx'),'button',name+' ×').onclick=()=>setDraft(rx.filter(x=>x!==name))
 const current=alerts.map(a=>a.id+' · '+a.title)
 if(reason==='拟方更新'){
   const lines=[]
   for(const [label,a,b] of [['加入',rx,lastRx],['移除',lastRx,rx],['新增提醒',current,previous],['撤去提醒',previous,current]]){
     const changes=a.filter(x=>!b.includes(x))
     if(changes.length)lines.push(label+'　'+changes.join('、'))
   }
   const retained=current.filter(t=>previous.includes(t)&&!/^D1 |^L1 /.test(t))
   if(retained.length)lines.push('保留　'+retained.join('、'))
   $('delta').textContent=lines.join('\n')||'未改变目标提醒'
 }else $('delta').textContent=''
 previous=current;lastRx=rx
 $('openCompare').disabled=!ready
}
function disposition(box,a){
 const link=put(box,'button',a.id==='REV'?'回查原文 ↗':'条件与依据 ↗','link')
 link.onclick=()=>a.id==='REV'?locate():openKB(a.rule||a.id)
 if(a.refs.length||a.rx){
   put(box,'button','证据图 ↗','link').onclick=()=>{
     $('showMap').click()
     $('filter').value=a.id
     draw()
   }
   const list=put(box,'div','','chips')
   for(const id of a.refs){
     const fact=facts.find(f=>f.id===id)
     put(list,'button',fact.record+' · '+fact.raw).onclick=()=>locate(fact)
   }
 }
 const panel=put(box,'details','')
 const title=put(panel,'summary','记录本项处置')
 const choice=put(panel,'select','')
 choice.setAttribute('aria-label',a.id+' 处置')
 opts(choice,['确认需复核','补问患者','记录事实修订','转交临床药师','不适用','保留未知'])
 const note=put(panel,'textarea','')
 note.placeholder='填写理由；事实修订请在事实清单操作'
 note.maxLength=140
 const save=put(panel,'button','保存本项')
 const status=put(box,'small','')
 save.onclick=()=>{
   if(!note.value.trim()){status.textContent='请填写理由';return}
   decisions[a.id]=[$('who').value,choice.value,note.value.trim()].join(' · ')
   log(a.id+' '+decisions[a.id])
   title.textContent='修改本项处置'
   status.textContent=decisions[a.id]
   panel.open=false
   sheet()
 }
}
function renderDirect(d,mode){
 $('raw').textContent=mode+' · '+d.model+'\n'+d.at+'\n\n'+d.output
}
$('openCompare').onclick=()=>{
 const input={text:$('input').value,draft:$('draft').value}
 $('caseText').textContent=input.text+' ｜ 拟方 '+(input.draft||'空')
 $('guardSide').textContent=runAgent(book,baseline,draft(),{}).cards.map(a=>a.id+' '+a.title+'\n'+a.msg).join('\n\n')
 if(playback){
   if(playback.direct&&playback.text===input.text&&playback.draft===input.draft)
     renderDirect(playback.direct,'已保存回放')
   else $('raw').textContent='此输入没有对应的已保存模型回答。请选 01 并重新载入。'
 }else if(comparison&&comparison.input===JSON.stringify(input))renderDirect(comparison.data,'本次已运行')
 else $('raw').textContent=$('direct').disabled?'模型运行中，等待返回。':'点击运行，首次加载可能需要数分钟。'
 $('compare').showModal()
}
$('direct').onclick=async()=>{
 if(playback||!ready||!$('ok').checked){$('raw').textContent='请确认仅使用合成材料';return}
 const input=JSON.stringify({text:$('input').value,draft:$('draft').value})
 const id=++requestId
 $('direct').disabled=true
 $('raw').textContent='实时推理中…'
 try{
   const r=await fetch('/api/direct',{method:'POST',headers:{'Content-Type':'application/json','X-Guard':'synthetic'},body:input,signal:AbortSignal.timeout(195000)})
   if(!r.ok)throw Error()
   const data=await r.json()
   if(id!==requestId)return
   comparison={input,data}
   if(input===JSON.stringify({text:$('input').value,draft:$('draft').value}))renderDirect(data,'实时推理')
   else $('raw').textContent='拟方已变更，请重新运行。'
 }catch{
   if(id===requestId)$('raw').textContent='模型忙或未完成。保留快速核查，请稍后重试或使用离线文件。'
 }finally{if(id===requestId)$('direct').disabled=false}
}
const guide=[
 ['00–10 秒　核对两次就诊记录与日期','records'],
 ['10–20 秒　点药名，回看“贯叶连翘”的原句','facts'],
 ['20–30 秒　检查现有用药的提醒及依据','results'],
 ['30–40 秒　点“组成不详”，观察新增补问与保留的提醒','rx'],
 ['40–50 秒　核对患者回答，保留冲突线索','questions'],
 ['50–60 秒　记录处理理由，再预览核查单','save']
]
let stage=0
function guideStep(){
 const [cue,id]=guide[stage]
 $('cue').textContent=cue
 $('next').textContent=stage===guide.length-1?'预览核查单':'下一步 →'
 $(id).scrollIntoView({block:'center'})
}
$('tour').onclick=async()=>{
 if((runs.length>1||review||events.length>1||!samples.includes($('input').value))&&!confirm('将载入 01 并清空本次编辑，继续吗？'))return
 $('sample').selectedIndex=0
 await load()
 if(!ready)return
 stage=0;$('guide').hidden=false;guideStep()
}
$('stop').onclick=()=>$('guide').hidden=true
$('next').onclick=()=>{
 if(stage===guide.length-1){$('guide').hidden=true;$('preview').click()}
 else{stage++;guideStep()}
}
if(playback){
 $('input').readOnly=true
 $('sample').lastElementChild.disabled=true
 for(const el of document.querySelectorAll('header a,#model,#direct,#scan'))el.hidden=true
 $('ok').disabled=true
 $('state').nextElementSibling.textContent='离线文件 · 预存程序扫描，拟方和补问在本地重算。'
}
