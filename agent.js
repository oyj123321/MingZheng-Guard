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
    cards.push({id,title,msg,refs,cls:'neutral',review:'待执业专科复核',source:(citations20[id]||{}).label||"产品标签核对",...props})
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
  resolve26(rx,emit)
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

// Shared declarative entries read by kb24.py; no evaluation of JS on the server.
const domestic25=[
 {"id":"CN25-HSW","label":"湖南省药监局 · 湘药监函〔2024〕108号","url":"https://mpa.hunan.gov.cn/mpa/xyjh/202409/t20240909_33713172.html","grade":"地方监管通知","left":"何首乌 生何首乌 制何首乌","topic":"何首乌 肝损伤","note":"何首乌 Polygonum multiflorum · liver injury。核实剂型、途径、肝功能、疗程及合并用药。通知针对含何首乌口服医疗机构中药制剂，其他情形须另核适用依据。"},
 {"id":"CN25-TOX","label":"国务院令第23号 · 毒性药品管理品种","url":"https://amr.hainan.gov.cn/himpa/yprz/zcfg/yp/202407/t20240707_3693813.html","grade":"管理品种目录","left":"砒石 砒霜 水银 生马前子 生川乌 生草乌 生白附子 生附子 生半夏 生南星 生巴豆 斑蝥 青娘虫 红娘虫 生甘遂 生狼毒 生藤黄 生千金子 生天仙子 闹阳花 雪上一枝蒿 红升丹 白降丹 蟾酥 洋金花 红粉 轻粉 雄黄","topic":"毒性中药品种","note":"核对毒性中药品种、炮制规格、处方及调配复核要求。列管不等同于一律禁用。"},
 {"id":"CN25-GC","label":"北京药监局 · 附录 III 十八反注释 2","url":"https://yjj.beijing.gov.cn/yjj/resource/cms/article/yjj_722907/436201572/2023082812473662375.pdf#page=9","grade":"地方配伍参考","left":"甘草","right":"海藻 京大戟 芫花 甘遂","topic":"甘草 配伍","note":"甘草 licorice 配伍。核对同方药味及各品种注意项。传统配伍提示不代表已证实发生毒性。"},
 {"id":"CN25-WT","label":"北京药监局 · 附录 III 十八反注释 1","url":"https://yjj.beijing.gov.cn/yjj/resource/cms/article/yjj_722907/436201572/2023082812473662375.pdf#page=9","grade":"地方配伍参考","left":"川乌 草乌 附子","right":"半夏 瓜蒌 全瓜蒌 瓜蒌皮 瓜蒌子 天花粉 贝母 川贝母 浙贝母 伊贝母 平贝母 湖北贝母 白蔹 白及","topic":"乌头 配伍","note":"乌头 配伍。请复核实际药材、炮制规格与同方必要性。不能据此判定中毒。"},
 {"id":"CN25-LL","label":"北京药监局 · 附录 III 十八反注释 3","url":"https://yjj.beijing.gov.cn/yjj/resource/cms/article/yjj_722907/436201572/2023082812473662375.pdf#page=9","grade":"地方配伍参考","left":"藜芦","right":"人参 党参 苦参 丹参 玄参 南沙参 北沙参 细辛 赤芍 白芍","topic":"藜芦 配伍","note":"藜芦 配伍。核对同方药味及各品种注意项，不能推定已经发生不良反应。"}
]
for(const item of domestic25)citations20[item.id]=item
function review25(rx,emit,origins=new Map()){
 const forms={'蜜炙甘草':'甘草','制半夏':'半夏','川乌（甘草银花炙）':'川乌','草乌（甘草银花炙）':'草乌','制川乌':'川乌','制草乌':'草乌','制附子':'附子','炙甘草':'甘草','法半夏':'半夏','姜半夏':'半夏','清半夏':'半夏','生川乌':'川乌','生草乌':'草乌','生附子':'附子','生甘遂':'甘遂','生半夏':'半夏','红砒':'砒石','白砒':'砒石','何首烏':'何首乌','製何首烏':'制何首乌','制何首烏':'制何首乌'}
 const terms=rx.flatMap(line=>line.split(/[，,、；;+\n]/)).flatMap(raw=>{
   const text=(origins.has(raw)?raw.split("::")[1]:raw).trim().replace(/^(?:今日)?(?:拟方|拟用|处方)[：:]\s*/,'')
   if(/去掉|去除|减去|不用|不含|停用|未用|删除|已停|不加|取消|排除|既往|家属|否认/.test(text))return []
   const unsure=/待核|待确认|备选|可能|待定|考虑|疑似|[?？]|或/.test(text)
   return text.replace(/(?:待核|待确认|备选|可能|待定|考虑|疑似|[?？])/g,'').replace(/\s*\d+(?:\.\d+)?\s*(?:mg|g|克|毫克|钱)/gi,' ')
    .split(/[\s或]+/).filter(Boolean).map(name=>({name,raw,unsure}))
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
 const term=raw.replace(/^(?:今日)?(?:拟方|拟用|处方)[：:]\s*/,'').replace(/国药准字/g,'').replace(/[（）()\s]/g,'')
 const code=(term.match(/(HKC-\d{5}|Z\d{8})$/i)||[])[0]||''
 const name=code?term.slice(0,-code.length):term
 const found=db26.rows.find(p=>p.id===code.toUpperCase())
 if(found&&(!name||found.name===name))return {...found,raw}
 const options=db26.rows.filter(p=>p.name===name)
 if(options.length||code||/(丸|散|胶囊|片|颗粒|口服液|合剂|滴丸)$/.test(name)&&!['炮附片','黑顺片','白附片'].includes(name)||/国药准字|HKC-|Z\d{4}/i.test(raw))
    return {raw,unresolved:true,options:code?[]:options,reason:code?'编号未收录或药名不符':options.length?'请按包装核对编号':'未识别制剂，需补充标签'}
}
function resolve26(rx,emit){
 const products=[],unknown=[],direct=[],origins=new Map(),byIngredient=new Map()
 for(const raw of rx){
   const row=product26(raw)
   if(!row){direct.push(raw);continue}
   if(row.unresolved){unknown.push(row);continue}
   if(products.some(x=>x.id===row.id)){
     unknown.push({raw,reason:'同一编号重复录入，请核对'});continue
   }
   products.push(row)
   for(const name of new Set(row.items)){
     origins.set(row.id+'::'+name,[row])
     if(!byIngredient.has(name))byIngredient.set(name,[])
     byIngredient.get(name).push(row)
   }
 }
 const notices={
   Z11020012:'请核实妊娠状态及乌头相关警示。厂家资料列有孕妇忌服，核对实际说明书，不推定妊娠。',
   Z11020076:'请核对朱砂、雄黄相关注意事项、疗程、肝肾功能与妊娠状态。不能仅凭药名判定禁用。',
   Z11020652:'核对是否同时使用滋补性中药，复核该产品说明书注意事项。'
 }
 for(const p of products)if(notices[p.id])emit('CN26-'+p.id,p.name+' · 说明书复核',notices[p.id],[],
   {rx:[p.raw],products:[p],source:p.url,governance:{version:'0.26.6',evidence:'厂家产品资料',url:p.url}})
 review25([...direct,...origins.keys()],emit,origins)
 const repeated=[],related=new Set(),extra=[]
 for(const [name,list] of byIngredient){
   const other=direct.filter(x=>x.trim().replace(/\s*\d+(?:\.\d+)?\s*(?:mg|g|克|毫克)$/i,'')===name)
   if(list.length>1||other.length){
     repeated.push(name);list.forEach(x=>related.add(x));extra.push(...other)
   }
 }
 if(repeated.length)emit('CN26-DUP','同名成分重复 · '+repeated.join('、'),'核对各来源、总量和实际使用时间。名称重合不能判定超量。',[],{products:[...related],ingredients:repeated,rx:[...related].map(x=>x.raw).concat(extra)})
 if(unknown.length)emit('CN26-ID','中成药身份待核',unknown.map(x=>x.raw+' · '+x.reason).join('；')+'。未对这些条目推定新成分。',[],{rx:unknown.map(x=>x.raw),pending:true})
 if(products.length)emit('CN26-LABEL','已定位 '+products.length+' 个产品标签','仅展开标签列明成分，不保证完整。请核对实物、生产企业、剂型和最新说明书。',[],{products,rx:products.map(x=>x.raw)})
}
if(typeof module!=='undefined')module.exports.product26=product26
