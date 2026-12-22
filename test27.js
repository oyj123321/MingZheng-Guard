if(!global.performance)global.performance=require('perf_hooks').performance
const assert=require('node:assert/strict')
const {runAgent,guardTools}=require('./agent')
const book=require('./rules.json')

// 1. Main Demo Case: PDAC + 当归饮子加减 (14剂) + 黄药子 6g 散剂冲服
const mainFacts=[
 {id:'F1',name:'皮肤瘙痒',kind:'症状',state:'当前',record:'R1'},
 {id:'F2',name:'颈部肿大',kind:'症状',state:'当前',record:'R1'},
 {id:'F3',name:'胰腺癌',kind:'疾病',state:'当前',record:'R2'},
 {id:'F4',name:'胃炎',kind:'疾病',state:'既往',record:'R2'},
 {id:'F5',name:'伊立替康',kind:'药物',state:'当前',record:'R3'},
 {id:'F6',name:'利伐沙班',kind:'药物',state:'当前',record:'R3'},
 {id:'F7',name:'圣约翰草',kind:'草药',state:'当前',record:'R3'}
]
const mainRx=['当归 10g','白芍 10g','川芎 6g','生地黄 12g','白蒺藜 10g','防风 9g','荆芥 9g','何首乌 15g','黄芪 15g','甘草 6g','黄药子 6g（散剂冲服）']
const mainMeta={
 formula:{name:'当归饮子加减',form:'汤剂＋另冲散剂',days:14},
 rows:[
  {name:'当归',prep:'常规',dose:'10',unit:'g',decoct:'常规同煎'},
  {name:'何首乌',prep:'未选（未标生/制）',dose:'15',unit:'g',decoct:'常规同煎'},
  {name:'黄药子',prep:'散剂',dose:'6',unit:'g',decoct:'冲服（日2次）'}
 ],
 externalProducts:[]
}
const res1=runAgent(book,mainFacts,mainRx,{},guardTools,mainMeta)
const byId=id=>res1.cards.find(c=>c.id===id)
assert.equal(byId('HDI-001').level,'L1')
assert.equal(byId('HDI-020').level,'L1')
assert.equal(byId('CN25-HSW').level,'L1')
assert.equal(byId('CN25-HSW').unspecifiedPrep,true)
assert.equal(byId('RX-HYZ').level,'L1')
assert.equal(byId('RX-HYZ').powder,true)
assert.equal(byId('RX-HYZ').dualLiver,true)
assert.equal(byId('RX-BLEED').level,'L2')
assert.equal(byId('RX-BLEED').redGate,false)
// Verify 1-click question chip presets
const sjwQ=res1.questions.find(q=>q.id==='HDI-001.right')
assert.ok(sjwQ.chips.some(c=>c.label.includes('近4周内')&&c.value==='当前'))
assert.ok(sjwQ.chips.some(c=>c.label.includes('>4周')&&c.value==='既往'))

// 2. Revising formula (remove 黄药子 + remove 何首乌) + confirming St. John's wort stopped clears all L1 redGate items!
const revisedRx=['当归 10g','白芍 10g','川芎 6g','黄芪 15g','甘草 6g']
const resClean=runAgent(book,mainFacts,revisedRx,{'HDI-001.right':'既往'},guardTools,{formula:{days:7},rows:[],externalProducts:[]})
assert.equal(resClean.cards.filter(c=>c.redGate).length,0)
assert.equal(resClean.cards.find(c=>c.id==='RX-BLEED').level,'L2')

// 3. Demo Case 2: Hospital-default Fuzi Lizhong Wan (without printing #Z20044273) + Haizao + Dangshen
const res2=runAgent(book,[],['附子理中丸','海藻 10g','党参 15g'],{},guardTools,{
 formula:{days:7},
 rows:[
  {name:'附子理中丸',prep:'本院常备',dose:'1',unit:'丸',productId:'Z20044273',isHospitalDefault:true},
  {name:'海藻',prep:'常规',dose:'10',unit:'g'},
  {name:'党参',prep:'常规',dose:'15',unit:'g'}
 ],
 externalProducts:[]
})
assert.ok(res2.cards.some(c=>c.id==='CN25-GC'))
assert.ok(res2.cards.some(c=>c.id==='CN26-DUP'&&c.ingredients.includes('党参')))

// 4. Section 03 external patient-brought HKC patent medicine check
const res3=runAgent(book,[],['川乌','白术'],{},guardTools,{
 formula:{days:7},rows:[],
 externalProducts:[{name:'香砂六君丸',id:'HKC-00823'}]
})
assert.ok(res3.cards.some(c=>c.id==='CN25-WT'))

console.log('v0.27 clinical rules & stratification OK')
