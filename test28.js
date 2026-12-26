// 0.28 PDAC dictionary and sourced rule drafts. Expectations are written from the
// label and appendix sources listed in KB28.md, independently of the rule code.
if(!global.performance)global.performance=require('perf_hooks').performance
const assert=require('assert').strict
const {runAgent,product26}=require('./agent')
const book=require('./rules.json')
const db=require('./products26.json')

const run=(...rx)=>runAgent(book,[],rx,{}).cards
const has=(cards,id)=>cards.some(c=>c.id===id)

// 1. Every new mainland product resolves by its own approval number, and only by it.
const added=[['西黄丸','Z11020073','麝香'],['平消胶囊','Z61021330','马钱子粉'],
 ['复方斑蝥胶囊','Z52020238','斑蝥'],['艾迪注射液','Z52020236','刺五加'],
 ['贞芪扶正胶囊','Z20013244','女贞子'],['贞芪扶正胶囊','Z62020414','黄芪'],
 ['复方苦参注射液','Z14021231','白土苓'],['参芪扶正注射液','Z19990065','党参'],
 ['血府逐瘀胶囊','Z12020223','当归'],['复方丹参滴丸','Z10950111','三七'],
 ['京制牛黄解毒丸','Z20044281','人工牛黄'],['十全大补酒','Z11020354','肉桂'],
 ['杞菊地黄丸','Z20044277','枸杞子']]
for(const [name,id,ingredient] of added){
  const row=db.rows.find(p=>p.id===id)
  assert(row&&row.name===name&&row.region==='内地'&&row.url.startsWith('https://'),id)
  assert(row.items.includes(ingredient),id+' '+ingredient)
  for(const token of [id,'国药准字'+id,name+' '+id,name+'（'+id+'）'])
    assert.equal(product26(token).id,id,token)
  assert(product26(name+' Z99999999').unresolved,name)
}

// 2. One product name, two holders and two approval numbers: never auto-merged.
const zhenqi=db.rows.filter(p=>p.name==='贞芪扶正胶囊')
assert.equal(zhenqi.length,2)
assert.notEqual(zhenqi[0].holder,zhenqi[1].holder)
const bare=product26('贞芪扶正胶囊')
assert(bare.unresolved&&bare.options.length===2&&bare.reason.includes('核对编号'))
for(const id of ['Z20013244','Z62020414'])
  assert(run(id).some(c=>c.id==='CN26-'+id&&/不可互相替代/.test(c.msg)),id)

// 3. Label ingredients drive the existing 十八反 / 列管 checks through the code only.
assert(run('Z12020223','海藻').some(c=>c.id==='CN25-GC'&&c.ingredients.includes('甘草')))
assert(run('Z10950111','藜芦').some(c=>c.id==='CN25-LL'&&c.ingredients.includes('丹参')))
assert(run('Z52020238','藜芦').some(c=>c.id==='CN25-LL'&&c.ingredients.includes('人参')))
assert(run('Z19990065','藜芦').some(c=>c.id==='CN25-LL'&&c.ingredients.includes('党参')))
assert(!run('贞芪扶正胶囊','藜芦').some(c=>c.id==='CN25-LL'))
assert(!run('Z12020223','去掉海藻').some(c=>c.id==='CN25-GC'))

// 4. 十九畏 drafts: nine pairs, each hit only when both sides are present.
const mutual=[['CN28-RS','人参','五灵脂'],['CN28-DX','丁香','郁金'],['CN28-SL','三棱','芒硝'],
 ['CN28-GC2','肉桂','赤石脂'],['CN28-WJ','制川乌','犀角'],['CN28-LH','硫黄','朴硝'],
 ['CN28-SY','水银','砒霜'],['CN28-LD','狼毒','密陀僧'],['CN28-BD','巴豆','牵牛子']]
for(const [id,left,right] of mutual){
  for(const rx of [[left,right],[right,left]]){
    const card=run(...rx).find(c=>c.id===id)
    assert(card&&card.governance.url.includes('yjj.beijing.gov.cn'),rx.join())
    assert(/待执业专科复核/.test(card.review||''),id)
  }
  assert(!has(run(left),id),id+' left only')
  assert(!has(run(right),id),id+' right only')
  assert(!has(run(left,'去掉'+right),id),id+' removed')
}
// Processed pieces map back to the crude drug for the same pair, and stay pending review.
assert(run('醋三棱','芒硝').some(c=>c.id==='CN28-SL'&&c.pending))
assert(run('巴豆霜','炒牵牛子').some(c=>c.id==='CN28-BD'&&c.pending))
assert(run('醋京大戟','甘草').some(c=>c.id==='CN25-GC'&&c.pending))
// A product reaches the pair through its label ingredients.
assert(run('Z52020238','芒硝').some(c=>c.id==='CN28-SL'&&c.products.length===1))
assert(run('Z52020236','五灵脂').some(c=>c.id==='CN28-RS'))
assert(run('Z61021330','人参').some(c=>c.id==='CN28-RS'&&c.ingredients.includes('五灵脂')))

// 5. 替吉奥 and another fluoropyrimidine: label lists the combination as not to be used.
const teg=run('替吉奥 40mg','卡培他滨 1000mg').find(c=>c.id==='RX-TEG')
assert(teg&&teg.level==='L1'&&teg.redGate===true&&/7\s*天/.test(teg.msg))
const brand=run('爱斯万','希罗达').find(c=>c.id==='RX-TEG')
assert(brand&&brand.redGate===true)
const past=runAgent(book,[{id:'F1',name:'卡培他滨',kind:'药物',state:'既往',record:'R1'}],['维康达'],{}).cards
assert(past.some(c=>c.id==='RX-TEG'&&c.level==='L2'&&c.redGate===false))
// Symmetric: 替吉奥 recorded in the notes, another fluoropyrimidine proposed today.
const fromNotes=runAgent(book,[{id:'F1',name:'替吉奥',kind:'药物',state:'当前',record:'R1'}],['卡培他滨 1000mg'],{}).cards
const sym=fromNotes.find(c=>c.id==='RX-TEG')
assert(sym&&sym.level==='L1'&&sym.redGate===true&&sym.refs.includes('F1'))
const stopped=runAgent(book,[{id:'F1',name:'替加氟',kind:'药物',state:'既往',record:'R1'},
  {id:'F2',name:'卡培他滨',kind:'药物',state:'既往',record:'R1'}],[],{}).cards
assert(stopped.some(c=>c.id==='RX-TEG'&&c.level==='L2'&&c.redGate===false))
assert(!has(runAgent(book,[{id:'F1',name:'替吉奥',kind:'药物',state:'否认',record:'R1'}],['卡培他滨'],{}).cards,'RX-TEG'))
assert(!has(runAgent(book,[{id:'F1',name:'替吉奥',kind:'药物',state:'当前',record:'R1'}],[],{}).cards,'RX-TEG'))
assert(!has(run('替吉奥'),'RX-TEG'))
assert(!has(run('替吉奥','去掉卡培他滨'),'RX-TEG'))
assert(!has(run('卡培他滨'),'RX-TEG'))

console.log({products:db.rows.length,mainland:db.rows.filter(p=>p.region==='内地').length,
  mutualPairs:mutual.length,added:added.length})
