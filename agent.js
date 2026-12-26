// Deterministic tool routing. No configuration strings are evaluated as code.
function runAgent(book, facts, draft, answers, registry=guardTools, meta=null) {
  const active=facts.filter(f=>!['排除','条件假设','历史已解'].includes(f.state)&&f.subject!=='家属'&&f.ownerConfirmed!=='家属')
    .map(f=>f.ownerPending?{...f,state:'未知'}:f)
    // The drug picked for an unnamed stop. Read from answers, so the recorded fact is unchanged and undo works.
    .map(f=>f.state==='当前'&&Object.entries(answers).some(([k,v])=>/^MED-STOP\.R\d+$/.test(k)&&v===f.name)?{...f,state:'既往',stopAsked:true}:f)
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
      else ask.push(question({id:'OBS-BLEED'},f.id,f.record+' · 请确认患者是否出现'+f.name+'及发生时间',['当前','既往','否认','未知'],[
        {label:'近期确有出现',value:'当前'},{label:'既往曾有，已缓解',value:'既往'},{label:'确认无此症状',value:'否认'},{label:'暂不清楚',value:'未知'}
      ]))
    }
    questions.push(...ask)
    const title=refs.length?'出血线索 · 优先人工核实':'出血线索待补问'
    if(refs.length||ask.some(q=>!answers[q.id]||answers[q.id]==='未知'))cards.unshift({id:'OBS-BLEED',title,refs:refs.length?refs:bleed.map(f=>f.id),urgent:!!refs.length,
      level:refs.length?'L1':'L2',redGate:!!refs.length,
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
      level:match?'L1':'L2',redGate:match,
      refs:refs.map(f=>f.id),cls:match?'':'neutral',
      msg:involved.join('、')+' 仅为拟用。'+(match?r.message:'未确认共同使用，不能推定安全。')})
    trace.push({tool:'draft',id,status:'完成',refs:refs.map(f=>f.id),output:title})
  }
  review20(active,draft,answers,cards,trace,questions,meta)
  reviewMedlist(active,answers,cards,trace,questions,meta)
  const extra=active.filter(f=>!f.edited&&(f.source==='模型'||(f.model&&f.model!==f.state)))
  if(extra.length)cards.push({id:'REV',title:'模型独有或分歧线索',msg:'逐项回查原句，修订或排除。',
    level:'L3',refs:extra.map(f=>f.id),cls:'neutral'})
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
  for(const c of cards){
    if(!c.level){
      c.level=(c.urgent||c.high)?'L1':(c.id==='D1'||c.id==='L1'||c.cls==='info')?'L3':'L2'
    }
    if(c.redGate===undefined)c.redGate=!!(c.urgent||c.high||c.level==='L1'&&!['OBS-SKIN','OBS-NECK','L1'].includes(c.id))
  }
  return {cards,trace,questions,pending}
}

// Open fields from medlist.verify. One question per visit for an unnamed stop; drugs and warnings stay as they are.
function reviewMedlist(active,answers,cards,trace,questions,meta){
  const gaps=(meta&&meta.medlist&&meta.medlist.gaps)||[]
  const push=card=>{
    cards.push({level:'L2',redGate:false,cls:'neutral',review:'未审核草案',source:'病历原文',...card})
    trace.push({tool:'verify',id:card.id,status:'完成',refs:card.refs,output:card.title})
  }
  for(const g of gaps.filter(g=>g.field==='停的是哪种药')){
    const id='MED-STOP.'+g.record,listed=(g.options||[]).filter(n=>active.some(f=>f.name===n))
    const picked=answers[id],known=listed.includes(picked)
    const refs=active.filter(f=>(known?[picked]:listed).includes(f.name)).map(f=>f.id)
    questions.push({...question({id:'MED-STOP'},g.record,'停用的是哪一种药？',[...listed,'都不是','未知'],
      [...listed.map(n=>({label:n,value:n})),{label:'都不是，另有其药',value:'都不是'},{label:'暂不清楚',value:'未知'}])})
    if(known&&!questions.some(q=>q.id==='HDI-001.last'&&picked==='圣约翰草'))
      questions.push({...question({id:'MED-STOP'},g.record+'.last',picked+' 末次使用日期（未知可留空）'),date:true})
    push({id:'MED-STOP',gap:g.record,refs,quote:g.quote,
      title:known?'已选停用药物 · '+picked:picked==='都不是'?'停用药物不在清单 · 请补录药名':'停药对象待核',
      msg:known?'停用后影响可能持续，相关提醒不会因此撤销。请核对末次使用日期。':
        '病历提到停用了某种药，但没写药名。确认前，原有药物按在用处理，相关提醒全部保留。'})
    if(!known)for(const c of cards)if(/HDI-|RX-BLEED/.test(c.id)&&c.refs.some(r=>refs.includes(r)))c.msg+=' 另有停药说法待核，确认前保留本提醒。'
  }
  // Skip what the rules already ask, and the diagnosis when the visit form states it.
  const rest=gaps.filter(g=>g.field!=='停的是哪种药'&&!(g.field==='停用日期'&&questions.some(q=>q.id==='HDI-001.last')&&g.name==='圣约翰草')&&
    !(g.field==='肿瘤病史'&&g.status==='UNKNOWN'&&/癌|瘤/.test(meta.diagnosis||'')))
  if(rest.length)push({id:'MED-GAPS',refs:[],level:'L3',title:'病历待补问 · '+rest.length+' 项',
    msg:'以下信息原文未写明或前后矛盾，未作推断。',lines:rest.map(g=>g.record+' · '+g.ask)})
}

function question(rule,key,text,options=['当前','既往','否认','未知'],chips=null){
  const preset=chips||options.map(v=>({label:v,value:v}))
  return {id:rule.id+'.'+key,ruleId:rule.id,text,options,chips:preset}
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
    if(!has(left,'left')||get('left')||split(left,'left'))ask.push(question(r,'left',r.question,['当前','既往','否认','未知'],[
      {label:'支架仍在位',value:'当前'},{label:'已取出/既往置入',value:'既往'},{label:'无胆道支架',value:'否认'},{label:'暂不清楚',value:'未知'}
    ]))
    if(!has(right,'right')||get('right')||split(right,'right'))ask.push(question(r,'right',r.follow,['当前','既往','否认','未知'],[
      {label:'目前有发热或黄疸',value:'当前'},{label:'既往曾发，已缓解',value:'既往'},{label:'确认均无',value:'否认'},{label:'暂不清楚',value:'未知'}
    ]))
    const disputed=split(left,'left')||split(right,'right')
    return {refs,ask,urgent,level:urgent?'L1':'L2',redGate:urgent,title:urgent?r.title:'支架与症状核对',
      msg:(urgent?r.message:'仅按已提供的支架、发热及黄疸线索核对，请确认时间与现状。')+
        (disputed?' 存在不同陈述，请优先回查。':''),cls:urgent?'':'neutral'}
  },
  interaction(r,facts,rx,a){
    const {refs,left,right,clues,get,has,split}=pairInput(r,facts,rx,a)
    const ask=[]
    const hit=has(left,'left')&&has(right,'right')
    const disputed=split(left,'left')||split(right,'right')
    const denied=(!disputed&&[get('right'),...right.map(f=>f.state)].includes('否认'))
    const sjwChips=[
      {label:'正在使用（近4周内）',value:'当前'},
      {label:'曾用，已停用>4周',value:'既往'},
      {label:'确认未使用',value:'否认'},
      {label:'暂不清楚',value:'未知'}
    ]
    const chemoChips=[
      {label:'本周期正在使用',value:'当前'},
      {label:'既往方案已结束',value:'既往'},
      {label:'未使用此药',value:'否认'},
      {label:'暂不清楚',value:'未知'}
    ]
    if(left.length||right.length||clues.length||get('left')||get('right')){
      ask.push(question(r,'right',r.question,['当前','既往','否认','未知'],r.id==='HDI-001'?sjwChips:null))
      if(!has(left,'left')||get('left')||split(left,'left'))ask.push(question(r,'left',r.follow,['当前','既往','否认','未知'],r.id==='HDI-001'?chemoChips:null))
      if(get('right')==='既往'||right.some(f=>f.state==='既往')){
        ask.push({...question(r,'last','末次停用日期（未知可留空）'),date:true})
      }
    }
    let title='目标药对资料不足',msg='未同时确认目标成分。方案名不推定实际给药。'
    // Stopped at an unknown recent date: keep the gate until the clinician records the interval.
    const recent=r.id==='HDI-001'&&right.some(f=>f.stopAsked)&&has(left,'left')&&get('right')!=='既往'
    if(recent)return {refs,ask,title:'圣约翰草近期停用 · 影响期待核',msg:'停用后酶诱导作用可能持续。请核对末次使用日期，再判断能否视为已无影响。',
      high:true,level:'L1',redGate:true,cls:''}
    if(denied){title='指定组合未命中';msg='有否认记录，未排除其他风险。'}
    else if(hit){title=r.title;msg=r.message}
    else if(right.length||get('right')){title='时间关系待核实';msg='核对实际使用及末次停用日期。'}
    if(disputed){title='证据分歧 · '+title;msg='原始陈述与其他记录或补问不一致。'+msg}
    const high=hit&&r.id==='HDI-001'&&left.length>0&&right.length>0&&
      [...left,...right].every(f=>f.state==='当前')&&[get('left'),get('right')].every(v=>!v||v==='当前')
    return {refs,ask,title,msg,high,level:high?'L1':hit?'L2':'L3',redGate:high,cls:hit||disputed?'':'neutral'}
  },
  draft(r,facts,rx){
    const incomplete=rx.some(x=>r.unknown.some(k=>x.includes(k)))
    return {refs:[],level:'L3',redGate:false,title:rx.length?'拟方需人工核对':'未录入拟方',
      msg:rx.length?(incomplete?'先补齐组成。':'')+rx.join('、')+'  仅核对已配置药对，其余组合证据不足。':'尚未核查。',
      ask:incomplete?[question(r,'composition',r.question,['可补充，请编辑拟方','未知'],[
        {label:'可补充，请编辑拟方',value:'可补充，请编辑拟方'},{label:'暂不清楚',value:'未知'}
      ])]:[],cls:'info'}
  },
  lab(r,facts){
    const refs=facts.filter(f=>f.kind===r.kind)
    return {refs,level:refs.length?'L3':'L2',redGate:false,title:refs.length?'检验记录待审核':'缺失关键检验 · 待核对肝功与胆红素',
      msg:refs.length?'仅摘录原文，不判断指标是否正常。':'近期缺失肝功能（ALT/AST）与总胆红素（TBIL）报告，请先核查原报告后再评估肝毒风险，未自动判定正常。',
      ask:refs.length?[]:[question(r,'report',r.question,['有报告，待录入','暂无报告','未知'],[
        {label:'有近期肝功报告，待补充',value:'有报告，待录入'},{label:'确认近期未查肝功/胆红素',value:'暂无报告'},{label:'暂不清楚',value:'未知'}
      ])],cls:'info'}
  }
}
if(typeof module!=='undefined')module.exports={runAgent,guardTools}

// Additional, jurisdiction-specific review prompts. No treatment decisions.
function review20(active,rx,answers,cards,trace,questions,meta=null){
  const usable=active.filter(f=>f.source!=='模型'||f.edited)
  function emit(id,title,msg,items,props={}){
    const refs=items.map(f=>f.id)
    cards.push({id,title,msg,refs,cls:'neutral',review:'待执业专科复核',source:(citations20[id]||{}).label||"产品标签核对",...props})
    trace.push({id,tool:props.rx?'draft':id==='HDI-020'?'interaction':'verify',status:'完成',refs,output:title})
  }
  const drug=usable.filter(f=>f.name==='利伐沙班')
  const herb=usable.filter(f=>f.name==='圣约翰草')
  const possible=f=>f.stopAsked||!['否认','既往','计划'].includes(f.state)
  // Enzyme induction outlasts the last dose, so a stopped herb keeps a card to check the date.
  if(drug.some(possible)&&herb.some(f=>possible(f)||f.state==='既往')){
    const pair=drug.concat(herb)
    const recent=drug.some(f=>f.state==='当前')&&herb.some(f=>f.stopAsked)&&answers['HDI-001.right']!=='既往'
    const high=recent||pair.every(f=>f.state==='当前')&&
      [answers['HDI-001.right'],answers['HDI-020.left']].every(v=>!v||v==='当前')
    questions.push(question({id:'HDI-020'},'left','请核对利伐沙班是否仍在使用及末次用药时间',['当前','既往','否认','未知'],[
      {label:'正在规律服用',value:'当前'},{label:'近期已停用',value:'既往'},{label:'确认未服用',value:'否认'},{label:'暂不清楚',value:'未知'}
    ]))
    emit('HDI-020',recent?'利伐沙班与圣约翰草 · 近期停用，影响期待核':high?'利伐沙班与圣约翰草 · 避免合用':'利伐沙班与圣约翰草 · 时间待核',
      recent?'停用后酶诱导作用可能持续。请核对末次使用日期并交处方医师复核，勿自行调整抗凝药。':high?'圣约翰草强诱导 CYP3A4 / P-gp，可能降低利伐沙班暴露致抗凝失效（血栓高危）。请核实实际用药并交处方医师复核，勿自行停药。':'核对双方实际用药、否认或停用记录，不能据此认定合用。',
      pair,{high,level:high?'L1':'L2',redGate:high})
  }
  const hasPruritus=usable.some(f=>f.name==='皮肤瘙痒'&&possible(f))
  const hasNeck=usable.some(f=>f.name==='颈部肿大'&&possible(f))
  const hasJaundice=usable.some(f=>f.name==='黄疸'&&possible(f))
  for(const [name,id,msg] of [
    ['皮肤瘙痒','OBS-SKIN','提示排查胰腺癌合并胆道梗阻／黄疸风险，优先核查总胆红素与肝功能。单凭瘙痒不能单独确诊梗阻。'],
    ['颈部肿大','OBS-NECK','提示排查锁骨上淋巴结转移或局部病变，核实部位、持续时间及既有影像检查，交专科评估，不自动推断转移。']
  ]){
    const list=usable.filter(f=>f.name===name&&possible(f))
    if(list.length)emit(id,name+' · 急症与红旗排查',msg,list,{level:'L2',redGate:false,symptomRedFlag:true})
  }
  // 0.28 氟尿嘧啶类重复：替吉奥说明书列为不得与其他氟尿嘧啶类或氟胞嘧啶合用，停药后至少间隔 7 天。
  const dropped=/去掉|去除|减去|不用|不含|停用|未用|删除|已停|取消|排除/
  // 既往停药也要查 7 天间隔，所以这里不沿用 possible()，只排除明确否认与仅计划的记录。
  const fuPair=[
    {names:['替吉奥','替加氟'],rx:/替吉奥|替加氟|爱斯万|维康达/},
    {names:['卡培他滨','氟尿嘧啶','氟胞嘧啶'],rx:/卡培他滨|氟尿嘧啶|氟胞嘧啶|希罗达/}
  ].map(side=>({
    rx:rx.filter(t=>side.rx.test(t)&&!dropped.test(t)),
    facts:usable.filter(f=>side.names.includes(f.name)&&f.state!=='否认'&&f.state!=='计划')
  }))
  // 两侧对称：替吉奥可能来自病历，另一侧氟尿嘧啶类可能来自今日拟方，反之亦然。
  if(fuPair.every(s=>s.rx.length||s.facts.length)){
    const current=fuPair.every(s=>s.rx.length||s.facts.some(f=>f.state==='当前'))
    emit('RX-TEG',(current?'替吉奥与其他氟尿嘧啶类重复 · 优先复核':'替吉奥与氟尿嘧啶类 · 停药间隔待核'),
      '替吉奥说明书将正在使用其他氟尿嘧啶类抗肿瘤药或氟胞嘧啶列为不得合用，并要求停用后至少间隔 7 天再给药。请核实两侧的实际给药记录、末次用药日期与间隔天数，交处方医师与临床药师复核，不依据本提示自行停药或放行。',
      fuPair.flatMap(s=>s.facts),{rx:fuPair.flatMap(s=>s.rx),level:current?'L1':'L2',redGate:!!current})
  }

  const externalRx=((meta&&meta.externalProducts)||[]).map(p=>p.name+(p.id?' '+p.id:''))
  const products=resolve26(rx,emit,meta,externalRx)

  const hyzRows=((meta&&meta.rows)||[]).filter(r=>/[黄黃][药藥]子/.test(r.name||''))
  const found=rx.filter(t=>/[黄黃][药藥]子/.test(t)&&!/去掉|去除|减去|不用|不含|停用|未用|删除/.test(t))
  const hswCard=cards.find(c=>c.id==='CN25-HSW')
  const courseDays=Number(meta&&meta.formula&&meta.formula.days)||0
  const hasHsw=!!hswCard
  const suspectObstruction=hasPruritus||hasJaundice
  const hyzPowder=found.some(t=>/散[剂劑]|冲服|沖服|直服/.test(t))||hyzRows.some(r=>/冲服|沖服|散/.test((r.decoct||'')+(r.prep||'')+(r.form||'')))

  if(hswCard){
    const hswRows=((meta&&meta.rows)||[]).filter(r=>/何首[乌烏]/.test(r.name||''))
    const hswDirect=rx.filter(t=>/何首[乌烏]/.test(t)&&!/去掉|去除|减去|不用|不含|停用|未用|删除|外用|外敷|外洗/.test(t))
    const rawSpecified=hswDirect.some(t=>/^生/.test(t.trim()))||hswRows.some(r=>!/未选|未标/.test(r.prep||'')&&/生/.test(r.prep||''))
    const prepSpecified=hswDirect.some(t=>/^[制製]/.test(t.trim()))||hswRows.some(r=>!/未选|未标/.test(r.prep||'')&&/[制製炙]/.test(r.prep||''))
    const unspecPrep=!rawSpecified&&!prepSpecified
    const longCourse=courseDays>=14
    hswCard.unspecifiedPrep=unspecPrep
    hswCard.longCourse=longCourse
    if(unspecPrep||found.length||suspectObstruction||longCourse){
      hswCard.level='L1'
      hswCard.redGate=true
      const flags=[unspecPrep?'未标生/制炮制规格':'',longCourse?('预计疗程 '+courseDays+' 剂'):'',found.length?'叠加黄药子强肝毒':'',suspectObstruction?'伴疑似胆道梗阻线索':''].filter(Boolean)
      hswCard.title='何首乌 · 强肝毒高危复核'+(flags.length?'（'+flags.join(' · ')+'）':'')
      hswCard.msg=(unspecPrep?'刻意/未标注生品或制品，生何首乌肝损伤风险显著高于制何首乌；':'')+
        (longCourse?'长疗程（'+courseDays+' 剂）累积肝损风险升高；':'')+
        (found.length?'与黄药子联用存在双重强肝毒叠加风险；':'')+
        (suspectObstruction?'患者存在瘙痒/黄疸且缺失近期肝功，须先排除胆道梗阻并核查肝功/胆红素。':'')+
        hswCard.msg
    }else{
      hswCard.level='L2'
      hswCard.redGate=false
    }
  }
  if(found.length){
    const dual=hasHsw||suspectObstruction
    const extraTags=[hyzPowder?'散剂直服':'',hasHsw?'叠加何首乌双重肝毒':'',suspectObstruction?'疑似胆道梗阻基线':''].filter(Boolean)
    emit('RX-HYZ','黄药子 · 肝损伤高危复核'+(extraTags.length?'（'+extraTags.join(' · ')+'）':''),
      (hyzPowder?'黄药子散剂冲服吸收快、肝毒性负荷更高；':'')+
      (dual?'与何首乌／疑似胆道梗阻叠加属 L1 级高危红灯，请优先修方剔除或按院内流程双签确认，并监测肝功能与胆红素。':'核对药材、剂量、疗程、肝肾功能及其他用药。不能仅凭散剂认定禁用。'),
      [],{rx:found,level:'L1',redGate:true,powder:hyzPowder,dualLiver:dual})
  }
  // L2/L3 bleeding risk stratification: Danggui / Chuanxiong with anticoagulant and/or gastritis
  const bleedHerbs=rx.filter(t=>/[当當][归歸]|川芎/.test(t)&&!/去掉|去除|减去|不用|不含|停用|未用|删除/.test(t))
  const anticoag=usable.filter(f=>['利伐沙班','华法林','阿哌沙班','达比加群','依诺肝素','氯吡格雷','阿司匹林'].includes(f.name)&&possible(f))
  const gastritis=usable.filter(f=>f.name==='胃炎')
  // 当归 or 川芎 inside a product on today's prescription counts the same as a loose herb.
  const bleedProducts=products.filter(p=>p.channel==='拟方'&&p.items.some(n=>/当归|川芎/.test(n)))
  if((bleedHerbs.length||bleedProducts.length)&&(anticoag.length||gastritis.length)){
    const level=anticoag.length?'L2':'L3'
    const reasons=[anticoag.length?('併用抗凝药（'+[...new Set(anticoag.map(f=>f.name))].join('、')+'）'):'',gastritis.length?'既往胃炎消化道黏膜基线':''].filter(Boolean).join('及')
    emit('RX-BLEED',[...bleedHerbs.map(x=>x.replace(/\s*\d.*$/,'')),...bleedProducts.map(p=>p.name+'（含'+p.items.filter(n=>/当归|川芎/.test(n)).join('、')+'）')].join('、')+' · 出血风险留意（'+level+'）',
      '当归、川芎等活血养血药味'+reasons+'，临床需留意牙龈/皮下瘀斑及消化道出血征兆（如黑便）。此为 '+level+' 分级提醒，不与 L1 红灯混同，原型草案待专科复核。',
      [...anticoag,...gastritis],{rx:[...bleedHerbs,...bleedProducts.map(p=>p.raw)],products:bleedProducts,ingredients:['当归','川芎'],level,redGate:false,source:'临床活血药併用抗凝/胃炎出血风险核对草案'})
  }
}
const citations20={
 'HDI-001':{label:'美国 CAMPTOSAR 说明书 · §7.2',url:'https://www.dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=e518dfc6-7e93-4fee-a66c-51e1ab71c056&type=display',quote:'Exposure to irinotecan or its active metabolite SN-38 is substantially reduced'},
 'HDI-020':{label:'美国 XARELTO 说明书 · §7.3',url:'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=10db92f9-2300-4a80-836b-673e1ae91610',quote:"Avoid concomitant use of XARELTO with drugs that are combined P-gp and strong CYP3A inducers (e.g., carbamazepine, phenytoin, rifampin, St. John's wort)"},
 'RX-HYZ':{label:'香港卫生署 · 黄药子 · 使用注意',url:'https://www.cmro.gov.hk/files/b5/useful_information/public_health/publication/AdverseEvents_tc_pp.pdf#page=52',quote:'服藥期間定期檢查肝功能，避免與其他有肝毒性藥合用，避免酗酒。'},
 'OBS-SKIN':{label:'美国癌症协会 · 症状参考',url:'https://www.cancer.org/cancer/types/pancreatic-cancer/detection-diagnosis-staging/signs-and-symptoms.html'},
 'OBS-NECK':{label:'英国 NICE NG12 · 颈部肿块评估参考',url:'https://www.nice.org.uk/guidance/ng12/chapter/Recommendations-organised-by-site-of-cancer'},
 'RX-BLEED':{label:'活血中药併用口服抗凝药与胃炎基线 · 临床出血留意',url:'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=10db92f9-2300-4a80-836b-673e1ae91610',quote:'Concomitant use of drugs affecting hemostasis increases the risk of bleeding.'},
 'RX-TEG':{label:'替吉奥胶囊说明书（第三方药品资料页）· 禁忌与药物相互作用',url:'https://ypk.39.net/2012282/manual/',
   quote:'停用本品后至少间隔7天以上再使用其他药物。',grade:'说明书转载资料 · 待核官方说明书'}
}

// Shared declarative entries read by kb24.py; no evaluation of JS on the server.
// The array must stay plain JSON (kb24.py parses it as text): no comments inside it.
// CN25-* are the 十八反 and 列管 drafts; CN28-* add the 十九畏 pairs from the same appendix page.
const domestic25=[
 {"id":"CN25-HSW","label":"湖南省药监局 · 湘药监函〔2024〕108号","url":"https://mpa.hunan.gov.cn/mpa/xyjh/202409/t20240909_33713172.html","grade":"地方监管通知","left":"何首乌 生何首乌 制何首乌","topic":"何首乌 肝损伤","note":"何首乌 Polygonum multiflorum · liver injury。核实剂型、途径、肝功能、疗程及合并用药。通知针对含何首乌口服医疗机构中药制剂，其他情形须另核适用依据。"},
 {"id":"CN25-TOX","label":"国务院令第23号 · 毒性药品管理品种","url":"https://amr.hainan.gov.cn/himpa/yprz/zcfg/yp/202407/t20240707_3693813.html","grade":"管理品种目录","left":"砒石 砒霜 水银 生马前子 生川乌 生草乌 生白附子 生附子 生半夏 生南星 生巴豆 斑蝥 青娘虫 红娘虫 生甘遂 生狼毒 生藤黄 生千金子 生天仙子 闹阳花 雪上一枝蒿 红升丹 白降丹 蟾酥 洋金花 红粉 轻粉 雄黄","topic":"毒性中药品种","note":"核对毒性中药品种、炮制规格、处方及调配复核要求。列管不等同于一律禁用。"},
 {"id":"CN25-GC","label":"北京药监局 · 附录 III 十八反注释 2","url":"https://yjj.beijing.gov.cn/yjj/resource/cms/article/yjj_722907/436201572/2023082812473662375.pdf#page=9","grade":"地方配伍参考","left":"甘草","right":"海藻 京大戟 芫花 甘遂","topic":"甘草 配伍","note":"甘草 licorice 配伍。核对同方药味及各品种注意项。传统配伍提示不代表已证实发生毒性。"},
 {"id":"CN25-WT","label":"北京药监局 · 附录 III 十八反注释 1","url":"https://yjj.beijing.gov.cn/yjj/resource/cms/article/yjj_722907/436201572/2023082812473662375.pdf#page=9","grade":"地方配伍参考","left":"川乌 草乌 附子","right":"半夏 瓜蒌 全瓜蒌 瓜蒌皮 瓜蒌子 天花粉 贝母 川贝母 浙贝母 伊贝母 平贝母 湖北贝母 白蔹 白及","topic":"乌头 配伍","note":"乌头 配伍。请复核实际药材、炮制规格与同方必要性。不能据此判定中毒。"},
 {"id":"CN25-LL","label":"北京药监局 · 附录 III 十八反注释 3","url":"https://yjj.beijing.gov.cn/yjj/resource/cms/article/yjj_722907/436201572/2023082812473662375.pdf#page=9","grade":"地方配伍参考","left":"藜芦","right":"人参 党参 苦参 丹参 玄参 南沙参 北沙参 细辛 赤芍 白芍","topic":"藜芦 配伍","note":"藜芦 配伍。核对同方药味及各品种注意项，不能推定已经发生不良反应。"},
 {"id":"CN28-RS","label":"北京药监局 · 附录 III 十九畏注释 8","url":"https://yjj.beijing.gov.cn/yjj/resource/cms/article/yjj_722907/436201572/2023082812473662375.pdf#page=9","grade":"地方配伍参考","left":"人参","right":"五灵脂","topic":"人参 五灵脂 配伍","note":"人参畏五灵脂。核对同方关系、来源制剂与实际必要性。相畏提示不等于已证实发生毒性，也不等于法定禁忌。"},
 {"id":"CN28-DX","label":"北京药监局 · 附录 III 十九畏注释 5","url":"https://yjj.beijing.gov.cn/yjj/resource/cms/article/yjj_722907/436201572/2023082812473662375.pdf#page=9","grade":"地方配伍参考","left":"丁香","right":"郁金","topic":"丁香 郁金 配伍","note":"丁香畏郁金。核对药味、炮制规格与同方必要性，母丁香及郁金各品种须按实物复核。"},
 {"id":"CN28-SL","label":"北京药监局 · 附录 III 十九畏注释 6","url":"https://yjj.beijing.gov.cn/yjj/resource/cms/article/yjj_722907/436201572/2023082812473662375.pdf#page=9","grade":"地方配伍参考","left":"三棱","right":"芒硝 牙硝","topic":"三棱 芒硝 配伍","note":"牙硝（芒硝）畏三棱。核对矿物药品名、剂量与同方关系，不能据此判定不良反应。"},
 {"id":"CN28-GC2","label":"北京药监局 · 附录 III 十九畏注释 9","url":"https://yjj.beijing.gov.cn/yjj/resource/cms/article/yjj_722907/436201572/2023082812473662375.pdf#page=9","grade":"地方配伍参考","left":"官桂 肉桂 桂枝","right":"赤石脂","topic":"肉桂 赤石脂 配伍","note":"官桂（肉桂、桂枝）畏赤石脂。核对实际药味与炮制规格。"},
 {"id":"CN28-WJ","label":"北京药监局 · 附录 III 十九畏注释 7","url":"https://yjj.beijing.gov.cn/yjj/resource/cms/article/yjj_722907/436201572/2023082812473662375.pdf#page=9","grade":"地方配伍参考","left":"川乌 草乌 制川乌 制草乌","right":"犀角 广角","topic":"乌头 犀角 配伍","note":"川乌、草乌畏犀角（广角）。犀角属禁止使用的濒危物种药材，出现该药名须先核实品名与替代品，再按配伍提示复核。"},
 {"id":"CN28-LH","label":"北京药监局 · 附录 III 十九畏注释 1","url":"https://yjj.beijing.gov.cn/yjj/resource/cms/article/yjj_722907/436201572/2023082812473662375.pdf#page=9","grade":"地方配伍参考","left":"硫黄","right":"朴硝 芒硝","topic":"硫黄 朴硝 配伍","note":"硫黄畏朴硝（芒硝）。核对矿物药品名与给药途径。"},
 {"id":"CN28-SY","label":"北京药监局 · 附录 III 十九畏注释 2","url":"https://yjj.beijing.gov.cn/yjj/resource/cms/article/yjj_722907/436201572/2023082812473662375.pdf#page=9","grade":"地方配伍参考","left":"水银","right":"砒霜 砒石","topic":"水银 砒霜 配伍","note":"水银畏砒霜。两者同属毒性药品管理品种，出现该药名须先核对管理要求与来源制剂。"},
 {"id":"CN28-LD","label":"北京药监局 · 附录 III 十九畏注释 3","url":"https://yjj.beijing.gov.cn/yjj/resource/cms/article/yjj_722907/436201572/2023082812473662375.pdf#page=9","grade":"地方配伍参考","left":"狼毒 生狼毒","right":"密陀僧","topic":"狼毒 密陀僧 配伍","note":"狼毒畏密陀僧。核对品种、炮制规格与毒性药品管理要求。"},
 {"id":"CN28-BD","label":"北京药监局 · 附录 III 十九畏注释 4","url":"https://yjj.beijing.gov.cn/yjj/resource/cms/article/yjj_722907/436201572/2023082812473662375.pdf#page=9","grade":"地方配伍参考","left":"巴豆 生巴豆 巴豆霜","right":"牵牛子 炒牵牛子 黑丑 白丑","topic":"巴豆 牵牛子 配伍","note":"巴豆畏牵牛子。核对炮制规格、剂量与同方必要性，巴豆及其霜另属毒性药品管理品种。"}
]
for(const item of domestic25)citations20[item.id]=item
function review25(rx,emit,origins=new Map()){
 const forms={'蜜炙甘草':'甘草','制半夏':'半夏','川乌（甘草银花炙）':'川乌','草乌（甘草银花炙）':'草乌','制川乌':'川乌','制草乌':'草乌','制附子':'附子','炙甘草':'甘草','法半夏':'半夏','姜半夏':'半夏','清半夏':'半夏','生川乌':'川乌','生草乌':'草乌','生附子':'附子','生甘遂':'甘遂','生半夏':'半夏','红砒':'砒石','白砒':'砒石',
 // 0.28 醋制与炒制饮片按基原药材归并，仅用于查找配伍线索，炮制规格仍须按实物复核。
 '醋甘遂':'甘遂','醋京大戟':'京大戟','醋芫花':'芫花','醋三棱':'三棱','醋莪术':'莪术',
 '炒牵牛子':'牵牛子','巴豆霜':'巴豆','生巴豆':'巴豆','生狼毒':'狼毒','何首烏':'何首乌','製何首烏':'制何首乌','制何首烏':'制何首乌','生何首烏':'生何首乌','黨參':'党参','人參':'人参'}
 const terms=rx.flatMap(line=>line.split(/[，,、；;+\n]/)).flatMap(raw=>{
   const text=(origins.has(raw)?raw.split("::")[1]:raw).trim().replace(/^(?:今日)?(?:拟方|拟用|处方)[：:]\s*/,'')
   if(/去掉|去除|减去|不用|不含|停用|未用|删除|已停|不加|取消|排除|既往|家属|否认/.test(text))return []
   const unsure=/待核|待确认|备选|可能|待定|考虑|疑似|[?？]|或/.test(text)
   const stripped=forms[text]?text:text.replace(/(?:待核|待确认|备选|可能|待定|考虑|疑似|[?？])/g,'').replace(/\s*\d+(?:\.\d+)?\s*(?:mg|g|克|毫克|钱)/gi,' ').replace(/[（(](?:散[剂劑]|冲服|沖服|直服|先煎|久煎|后下|包煎|另冲|未标生[\/／]制|刻意未标生[\/／]制)[^）)]*[）)]/g,' ')
   return stripped.split(/[\s或]+/).filter(Boolean).map(name=>({name,raw,unsure}))
 })
 for(const r of domestic25){
   const find=names=>terms.filter(t=>names.split(' ').some(n=>t.name===n||forms[t.name]===n))
   const left=find(r.left).filter(t=>r.id!=='CN25-HSW'||!/外用|外敷|外洗/.test(t.raw)),right=r.right?find(r.right):[]
   if(!left.length||(r.right&&!right.length))continue
   const hits=[...left,...right],pending=hits.some(h=>h.unsure||(r.right&&forms[h.name]))
   const products=[...new Set(hits.flatMap(h=>origins.get(h.raw)||[]))]
   const direct=hits.filter(h=>!origins.has(h.raw)).map(h=>h.raw)
   if(r.right&&products.length===1&&!direct.length)continue
   const label=xs=>[...new Set(xs.map(x=>x.name))].join('、')
   const title=label(left)+(r.right?' × '+label(right):'')+' · '+(pending?'拟方待确认':r.right?'配伍复核':r.id==='CN25-HSW'?'肝损伤风险复核':'列管品种复核')
   emit(r.id,title,(pending?'请先核对炮制规格、成分及同方关系。':'')+r.note,[],{rx:[...new Set([...direct,...products.map(p=>p.raw)])],products,ingredients:hits.map(t=>t.name),pending,governance:{evidence:r.grade,version:'0.25.0',url:r.url}})
 }
}

const db26=typeof catalog26!=='undefined'?catalog26:typeof require==='function'?require('./products26.json'):{rows:[]}
function product26(input){
 const raw=input.trim()
 if(/^(?:否认|停用|已停|去掉|不用|删除|既往|家属)/.test(raw))return {raw,unresolved:true,reason:"非明确拟用，不展开"}
 const term=raw.replace(/^(?:今日)?(?:拟方|拟用|处方)[：:]\s*/,'').replace(/国药准字/g,'').replace(/\s*\d+(?:\.\d+)?\s*(?:mg|g|克|毫克|粒|片|丸|袋)(?=$|\s)/gi,'').replace(/[（）()\s]/g,'')
 const code=(term.match(/(HKC-\d{5}|Z\d{8})$/i)||[])[0]||''
 const name=code?term.slice(0,-code.length):term
 const found=db26.rows.find(p=>p.id===code.toUpperCase())
 if(found&&(!name||found.name===name))return {...found,raw}
 const options=db26.rows.filter(p=>p.name===name)
 if(options.length||code||/(丸|散|胶囊|片|颗粒|口服液|合剂|滴丸)$/.test(name)&&!['炮附片','黑顺片','白附片'].includes(name)||/国药准字|HKC-|Z\d{4}/i.test(raw))
    return {raw,unresolved:true,options:code?[]:options,reason:code?'编号未收录或药名不符':options.length?'请按包装核对编号':'未识别制剂，需补充标签'}
}
function resolve26(rx,emit,meta=null,externalRx=[]){
 const products=[],unknown=[],direct=[],origins=new Map(),byIngredient=new Map()
 const structuredRows=(meta&&meta.rows)||[]
 const combined=[...rx.map((raw,idx)=>({raw,source:'拟方',row:structuredRows[idx]})),...externalRx.map(raw=>({raw,source:'院外自用',row:null}))]
 for(const entry of combined){
   const raw=entry.raw
   let row=product26(raw)
   if(row&&row.unresolved&&entry.row&&entry.row.productId){
     const picked=db26.rows.find(p=>p.id===entry.row.productId)
     if(picked)row={...picked,raw:entry.row.name+(entry.row.isHospitalDefault?'（本院常备）':'')}
   }
   if(!row){if(entry.source==='拟方')direct.push(raw);continue}
   if(row.unresolved){unknown.push(row);continue}
   if(products.some(x=>x.id===row.id)){
     unknown.push({raw,reason:'同一编号重复录入，请核对'});continue
   }
   products.push({...row,channel:entry.source})
   for(const name of new Set(row.items)){
     origins.set(row.id+'::'+name,[row])
     if(!byIngredient.has(name))byIngredient.set(name,[])
     byIngredient.get(name).push(row)
   }
 }
 const notices={
   Z11020012:'请核实妊娠状态及乌头相关警示。厂家资料列有孕妇忌服，核对实际说明书，不推定妊娠。',
   Z11020076:'请核对朱砂、雄黄相关注意事项、疗程、肝肾功能与妊娠状态。不能仅凭药名判定禁用。',
   Z11020652:'核对是否同时使用滋补性中药，复核该产品说明书注意事项。',
   // 0.28 胰腺癌常用内地中成药。提示来自各自标签页的禁忌与注意事项，均待执业专科复核。
   Z11020073:'第三方药品资料列有孕妇忌服、运动员慎用。核对实物包装、处方状态及妊娠情况，不推定妊娠或禁用。',
   Z61021330:'标签成分含马钱子粉与五灵脂。核对剂量、疗程及毒性饮片来源；同方含人参类药味时另见相畏提示。',
   Z52020238:'标签成分含斑蝥，属毒性药品管理品种来源。核对剂量、疗程、血尿与肝肾功能；第三方资料列有糖尿病及糖代谢紊乱者慎用。',
   Z52020236:'标签成分含斑蝥。核对给药途径、剂量与肝肾功能；第三方资料列有孕妇及哺乳期妇女禁用。',
   Z12020223:'活血化瘀类制剂，标签成分含当归、川芎、红花、桃仁。合用抗凝或抗血小板药时核对出血征兆；第三方资料列有孕妇禁用。',
   Z10950111:'标签成分含丹参、三七。合用华法林等抗凝药时核对出血征兆与凝血指标；第三方资料列有孕妇慎用。不按本提示判定禁用。',
   Z20013244:'本品名在收录中对应两个不同企业与文号（Z20013244、Z62020414）。请按实物包装核对编号，不同文号不可互相替代。',
   Z62020414:'本品名在收录中对应两个不同企业与文号（Z20013244、Z62020414）。请按实物包装核对编号，不同文号不可互相替代。'
 }
 for(const p of products)if(notices[p.id])emit('CN26-'+p.id,p.name+' · 说明书复核',notices[p.id],[],
   {rx:[p.raw],products:[p],source:p.url,governance:{version:'0.26.6',evidence:'厂家产品资料',url:p.url}})
 review25([...direct,...origins.keys()],emit,origins)
 const repeated=[],related=new Set(),extra=[]
 for(const [name,list] of byIngredient){
   const other=direct.filter(x=>x.trim().replace(/\s*\d+(?:\.\d+)?\s*(?:mg|g|克|毫克)$/i,'').replace(/[（(][^）)]*[）)]/g,'').trim()===name)
   if(list.length>1||other.length){
     repeated.push(name);list.forEach(x=>related.add(x));extra.push(...other)
   }
 }
 if(repeated.length)emit('CN26-DUP','同名成分重复 · '+repeated.join('、'),'核对各来源、总量和实际使用时间。名称重合不能判定超量。',[],{products:[...related],ingredients:repeated,rx:[...related].map(x=>x.raw).concat(extra)})
 if(unknown.length)emit('CN26-ID','中成药身份待核',unknown.map(x=>x.raw+' · '+x.reason).join('；')+'。未对这些条目推定新成分。',[],{rx:unknown.map(x=>x.raw),pending:true})
 if(products.length)emit('CN26-LABEL','已定位 '+products.length+' 个产品标签','仅展开标签列明成分，不保证完整。请核对实物、生产企业、剂型和最新说明书。',[],{products,rx:products.map(x=>x.raw),level:'L3',redGate:false})
 return products
}
if(typeof module!=='undefined')module.exports.product26=product26
