// Deterministic tool routing. No configuration strings are evaluated as code.
function runAgent(book, facts, draft, answers, registry=guardTools) {
  const active=facts.filter(f=>!['排除','条件假设','历史已解'].includes(f.state)&&f.subject!=='家属'&&f.ownerConfirmed!=='家属')
    .map(f=>f.ownerPending?{...f,state:'未知'}:f)
  const trace=[], cards=[], questions=[]
  const order=['emergency','interaction','draft','lab']
  const plan=[...book.rules].sort((a,b)=>order.indexOf(a.tool)-order.indexOf(b.tool))
  for(const rule of plan){
    const start=performance.now()
    let result, status='完成'
    try {
      result=registry[rule.tool](rule,active.filter(f=>f.source!=="模型"||f.edited),draft,answers)
      if(!result || !Array.isArray(result.refs))throw Error()
    } catch {
      status='失败'
      result={title:'工具未完成 · 转人工',msg:'请人工核查 '+rule.id+'，不可依据本次结果放行。',
              refs:[],cls:'',urgent:rule.tool==='emergency'}
    }
    const refs=result.refs.map(f=>f.id)
    const ask=result.ask||[]
    questions.push(...ask)
    trace.push({tool:rule.tool,id:rule.id,status,refs,output:result.title||'未发现目标线索',
                questions:ask.map(q=>q.id),ms:+(performance.now()-start).toFixed(3)})
    if(result.title)cards.push({...result,refs,id:rule.id,source:rule.source,review:rule.review})
  }
  const bleed=active.filter(f=>['黑便','呕血'].includes(f.name)&&!['否认','既往','计划'].includes(f.state))
  if(bleed.length){
    const refs=[],ask=[]
    for(const f of bleed){
      const key='OBS-BLEED.'+f.id
      if((f.state==='当前'&&(f.source!=='模型'||f.edited))||answers[key]==='当前')refs.push(f.id)
      else ask.push(question({id:'OBS-BLEED'},f.id,f.record+' · 请确认患者是否出现'+f.name+'及发生时间'))
    }
    questions.push(...ask)
    const title=refs.length?'出血线索 · 优先人工核实':'出血线索待补问'
    if(refs.length||ask.some(q=>!answers[q.id]||answers[q.id]==='未知'))cards.unshift({id:'OBS-BLEED',title,refs:refs.length?refs:bleed.map(f=>f.id),urgent:!!refs.length,
      cls:refs.length?'':'neutral',msg:'核对原句、主体及时间。仅为原文提示，不能据此判定出血。',source:'症状原文',review:'待执业专科复核'})
    trace.push({tool:'emergency',id:'OBS-BLEED',status:'完成',output:title,refs:bleed.map(f=>f.id),questions:ask.map(q=>q.id)})
  }
  // Proposed products have a separate identity from recorded administrations.
  const entities=book.knowledge ? book.knowledge.entities : []
  const normalize=x=>x.trim().toLowerCase().replace(/’/g,"'")
  const names=draft.map(x=>{
    const entry=entities.find(e=>['药物','草药'].includes(e[1])&&
      [e[2],...e[3].split('|')].some(t=>normalize(t)===normalize(x)))
    return entry?entry[2]:x
  })
  for(const r of plan.filter(r=>r.tool==='interaction'&&draft.length)){
    const involved=draft.filter((x,i)=>[...r.left,...r.right].includes(names[i]))
    if(!involved.length)continue
    const left=names.some(n=>r.left.includes(n)),right=names.some(n=>r.right.includes(n))
    const refs=active.filter(f=>(f.source!=='模型'||f.edited)&&
      ((left&&r.right.includes(f.name))||(right&&r.left.includes(f.name))))
    const match=(left&&right)||refs.some(f=>f.state==='当前')||
      (left&&answers[r.id+'.right']==='当前')||(right&&answers[r.id+'.left']==='当前')
    const id='RX-'+r.id
    const title=match?'拟方涉及目标药对 · 请复核':'拟方成分命中 · 待核对另一成分'
    cards.push({id,rule:r.id,rx:involved,title,source:r.source,review:r.review,
      refs:refs.map(f=>f.id),cls:match?'':'neutral',
      msg:involved.join('、')+' 仅为拟用。'+(match?r.message:'未确认共同使用，不能推定安全。')})
    trace.push({tool:'draft',id,status:'完成',refs:refs.map(f=>f.id),output:title})
  }
  review20(active,draft,answers,cards,trace,questions)
  const extra=active.filter(f=>!f.edited&&(f.source==='模型'||(f.model&&f.model!==f.state)))
  if(extra.length)cards.push({id:'REV',title:'模型独有或分歧线索',msg:'逐项回查原句，修订或排除。',
    refs:extra.map(f=>f.id),cls:'neutral'})
  trace.push({tool:'verify',id:'REV',refs:extra.map(f=>f.id),status:'完成',output:extra.length+' 项待核实'})
  const pending=questions.filter(q=>!answers[q.id]||answers[q.id]==='未知')
  trace.push({tool:'ask',id:'ASK',refs:[],status:'完成',output:pending.length+' 项未明确'})
  for(const entry of [...cards,...trace]){
    const matched=plan.find(r=>r.id===(entry.rule||entry.id))
    if(!matched||!matched.governance)continue
    entry.governance=matched.governance
    if(entry.governance.evidence==='E3'){
      entry.urgent=false
      entry.cls='neutral'
      if(entry.title)entry.title='弱证据参考 · '+entry.title
    }
  }
  return {cards,trace,questions,pending}
}

function question(rule,key,text,options=['当前','既往','否认','未知']){
  return {id:rule.id+'.'+key,text,options}
}
function pairInput(rule,facts,rx,answers){
  const select=names=>facts.filter(f=>names.includes(f.name))
  const left=select(rule.left),right=select(rule.right),clues=select(rule.clues||[])
  const get=k=>answers[rule.id+'.'+k]
  const has=(arr,k)=>arr.some(f=>f.state==='当前')||get(k)==='当前'
  const split=(arr,k)=>new Set([...arr.map(f=>f.state),get(k)].filter(Boolean)).size>1||
    arr.some(f=>!f.edited&&f.model&&f.model!==f.state)
  return {left,right,clues,get,has,split,refs:[...left,...right,...clues]}
}
const guardTools={
  emergency(r,facts,rx,a){
    const {refs,left,right,get,has,split}=pairInput(r,facts,rx,a)
    if(!left.length&&!right.length&&!get('left')&&!get('right'))return {refs}
    const urgent=has(left,'left')&&has(right,'right')
    const ask=[]
    if(!has(left,'left')||get('left')||split(left,'left'))ask.push(question(r,'left',r.question))
    if(!has(right,'right')||get('right')||split(right,'right'))ask.push(question(r,'right',r.follow))
    const disputed=split(left,'left')||split(right,'right')
    return {refs,ask,urgent,title:urgent?r.title:'支架与症状核对',
      msg:(urgent?r.message:'仅按已提供的支架、发热及黄疸线索核对，请确认时间与现状。')+
        (disputed?' 存在不同陈述，请优先回查。':''),cls:urgent?'':'neutral'}
  },
  interaction(r,facts,rx,a){
    const {refs,left,right,clues,get,has,split}=pairInput(r,facts,rx,a)
    const ask=[]
    const hit=has(left,'left')&&has(right,'right')
    const disputed=split(left,'left')||split(right,'right')
    const denied=(!disputed&&[get('right'),...right.map(f=>f.state)].includes('否认'))
    if(left.length||right.length||clues.length||get('left')||get('right')){
      ask.push(question(r,'right',r.question))
      if(!has(left,'left')||get('left')||split(left,'left'))ask.push(question(r,'left',r.follow))
      if(get('right')==='既往'||right.some(f=>f.state==='既往')){
        ask.push({...question(r,'last','末次停用日期（未知可留空）'),date:true})
      }
    }
    let title='目标药对资料不足',msg='未同时确认目标成分。方案名不推定实际给药。'
    if(denied){title='指定组合未命中';msg='有否认记录，未排除其他风险。'}
    else if(hit){title=r.title;msg=r.message}
    else if(right.length||get('right')){title='时间关系待核实';msg='核对实际使用及末次停用日期。'}
    if(disputed){title='证据分歧 · '+title;msg='原始陈述与其他记录或补问不一致。'+msg}
    return {refs,ask,title,msg,high:hit&&r.id==='HDI-001'&&left.length>0&&right.length>0&&
      [...left,...right].every(f=>f.state==='当前')&&[get('left'),get('right')].every(v=>!v||v==='当前'),cls:hit||disputed?'':'neutral'}
  },
  draft(r,facts,rx){
    const incomplete=rx.some(x=>r.unknown.some(k=>x.includes(k)))
    return {refs:[],title:rx.length?'拟方需人工核对':'未录入拟方',
      msg:rx.length?(incomplete?'先补齐组成。':'')+rx.join('、')+'  仅核对已配置药对，其余组合证据不足。':'尚未核查。',
      ask:incomplete?[question(r,'composition',r.question,['可补充，请编辑拟方','未知'])]:[],cls:'info'}
  },
  lab(r,facts){
    const refs=facts.filter(f=>f.kind===r.kind)
    return {refs,title:refs.length?'检验记录待审核':'检验资料未识别',
      msg:refs.length?'仅摘录原文，不判断指标是否正常。':'请核对近期报告，未自动判定为正常。',
      ask:refs.length?[]:[question(r,'report',r.question,['有报告，待录入','暂无报告','未知'])],cls:'info'}
  }
}
if(typeof module!=='undefined')module.exports={runAgent,guardTools}

// Additional, jurisdiction-specific review prompts. No treatment decisions.
function review20(active,rx,answers,cards,trace,questions){
  const usable=active.filter(f=>f.source!=='模型'||f.edited)
  function emit(id,title,msg,items,props={}){
    const refs=items.map(f=>f.id)
    cards.push({id,title,msg,refs,cls:'neutral',review:'待执业专科复核',source:citations20[id].label,...props})
    trace.push({id,tool:props.rx?'draft':id==='HDI-020'?'interaction':'verify',status:'完成',refs,output:title})
  }
  const drug=usable.filter(f=>f.name==='利伐沙班')
  const herb=usable.filter(f=>f.name==='圣约翰草')
  const possible=f=>!['否认','既往','计划'].includes(f.state)
  if(drug.some(possible)&&herb.some(possible)){
    const pair=drug.concat(herb)
    const high=pair.every(f=>f.state==='当前')&&
      [answers['HDI-001.right'],answers['HDI-020.left']].every(v=>!v||v==='当前')
    questions.push(question({id:'HDI-020'},'left','请核对利伐沙班是否仍在使用及末次用药时间'))
    emit('HDI-020',high?'利伐沙班与圣约翰草 · 避免合用':'利伐沙班与圣约翰草 · 时间待核',
      high?'美国说明书提示避免合用，可能降低利伐沙班暴露。请核实实际用药并交处方医师复核，勿自行停药。':'核对双方实际用药、否认或停用记录，不能据此认定合用。',pair,{high})
  }
  for(const [name,id,msg] of [
    ['皮肤瘙痒','OBS-SKIN','核对黄疸、尿色及近期胆红素资料。瘙痒不能单独判定胆道梗阻。'],
    ['颈部肿大','OBS-NECK','核实部位、持续时间及既有检查，交医师评估性质，不推断转移。']
  ]){
    const list=usable.filter(f=>f.name===name&&possible(f))
    if(list.length)emit(id,name+' · 需核实',msg,list)
  }
  const found=rx.filter(t=>/[黄黃][药藥]子/.test(t)&&!/去掉|去除|减去|不用|不含|停用|未用|删除/.test(t))
  if(found.length)emit('RX-HYZ','黄药子 · 肝损伤风险复核','核对药材、剂量、疗程、肝肾功能及其他用药。不能仅凭散剂认定禁用。',[],{rx:found})
}
const citations20={
 'HDI-001':{label:'美国 CAMPTOSAR 说明书 · §7.2',url:'https://www.dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=e518dfc6-7e93-4fee-a66c-51e1ab71c056&type=display',quote:'Exposure to irinotecan or its active metabolite SN-38 is substantially reduced'},
 'HDI-020':{label:'美国 XARELTO 说明书 · §7.3',url:'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=10db92f9-2300-4a80-836b-673e1ae91610',quote:"Avoid concomitant use of XARELTO with drugs that are combined P-gp and strong CYP3A inducers (e.g., carbamazepine, phenytoin, rifampin, St. John's wort)"},
 'RX-HYZ':{label:'香港卫生署 · 黄药子 · 使用注意',url:'https://www.cmro.gov.hk/files/b5/useful_information/public_health/publication/AdverseEvents_tc_pp.pdf#page=52',quote:'服藥期間定期檢查肝功能，避免與其他有肝毒性藥合用，避免酗酒。'},
 'OBS-SKIN':{label:'美国癌症协会 · 症状参考',url:'https://www.cancer.org/cancer/types/pancreatic-cancer/detection-diagnosis-staging/signs-and-symptoms.html'},
 'OBS-NECK':{label:'英国 NICE NG12 · 颈部肿块评估参考',url:'https://www.nice.org.uk/guidance/ng12/chapter/Recommendations-organised-by-site-of-cancer'}
}
