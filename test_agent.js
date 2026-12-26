const assert=require('assert').strict
if(!global.performance)global.performance=require('perf_hooks').performance
const {runAgent,guardTools}=require('./agent')
const book=JSON.parse(require('fs').readFileSync('rules.json','utf8').replace(/^\uFEFF/,''))
function run(names,a={},rx=[],tools=guardTools){
 return runAgent(book,names.map((name,i)=>({name,id:'F'+i,state:'当前'})),rx,a,tools)
}
function matches(t,pattern){assert.ok(pattern.test(t))}
const drug=['伊立替康','圣约翰草']
const get=r=>r.cards.find(x=>x.id==='HDI-001')
assert.ok(get(run(drug)).title.includes("优先复核"))
matches(get(run(drug,{'HDI-001.right':'否认'})).title,/分歧.*优先复核/)
matches(get(run(['伊立替康'],{'HDI-001.right':'当前'})).title,/优先复核/)
assert.ok(run(['伊立替康'],{'HDI-001.right':'既往'}).questions.some(q=>q.date))
assert.ok(run(['胆道支架','发热']).cards[0].urgent)
assert.ok(run(['胆道支架'],{'EM-001.right':'当前'}).cards[0].urgent)
assert.ok(!run(['发热']).cards[0].urgent)
const failed=run(drug,{},['组成不详'],{...guardTools,emergency(){throw Error()}})
assert.equal(failed.trace[0].status,'失败')
assert.ok(failed.cards[0].urgent)
assert.ok(failed.questions.some(q=>q.id==='D1.composition'))
matches(get(failed).title,/优先复核/)
assert.deepEqual(failed.trace.map(t=>t.tool),['emergency','interaction','draft','lab','verify','ask'])
book.rules.push({...book.rules[1],id:'DEMO-TEST',left:['甲'],right:['乙']})
assert.ok(run(['甲','乙']).cards.some(c=>c.id==='DEMO-TEST'&&c.title.includes('优先复核')))
console.log('Agent checks passed')

const {route}=require('./router')
book.knowledge=JSON.parse(require('fs').readFileSync('catalog.json','utf8').replace(/^\uFEFF/,''))
function checkRoute(text,raw,kind,state,tools){
 const result={cards:[{id:'EM-001',refs:['F1']}],trace:[]}
 const f={raw,name:raw,id:'F1',record:'R1',kind,state,start:text.indexOf(raw),end:text.indexOf(raw)+raw.length}
 const ctx=route(book,[{id:'R1',date:'2026-12-01',text}],[f],['未收录草药'],{},result,tools)
 assert.equal(result.cards[0].id,'EM-001')
 return {ctx,trace:result.trace}
}
const planTest=checkRoute('拟用FOLFIRINOX','FOLFIRINOX','方案','计划')
assert.equal(planTest.ctx.links.filter(x=>x[1].includes('未确认')).length,4)
assert(planTest.ctx.notes.join('').includes('未收录草药'))
assert.equal(checkRoute('圣约翰草停用时间不详','圣约翰草','草药','既往').ctx.timeline.events[0].date,'')
assert(checkRoute('2周前PLT 100','PLT 100','检验','当前').ctx.notes.join('').includes('14 天'))
assert.equal(checkRoute('发热','发热','症状','当前',[['bad','测试',()=>true,()=>{throw Error()}]]).trace[0].status,'失败')
console.log('router OK')

const proposed=run(['伊立替康'],{},['贯叶连翘'])
assert(proposed.cards.some(a=>a.id==='RX-HDI-001'&&a.title.includes('复核')))
assert(!get(proposed).title.includes('潜在合用'))
assert(!run(drug).cards.some(a=>a.id==='RX-HDI-001'))
const unverified=drug.map((name,i)=>({name,id:'F'+i,state:'当前',source:'模型'}))
assert(!get(runAgent(book,unverified,[],{})).title.includes('优先复核'))
assert(get(runAgent(book,unverified.map(f=>({...f,edited:true})),[],{})).title.includes('优先复核'))
console.log('draft and verification OK')

const {evaluateCondition,inspectEvidence,planReview}=require('./verification')
const {dayOf}=require('./router')
book.rules.pop() // remove DEMO-TEST from the earlier registry extension test
book.policy=JSON.parse(require('fs').readFileSync('checks.json','utf8').replace(/^\uFEFF/,''))
const lab={id:'F1',kind:'检验',raw:'PLT 4 u',value:'4',unit:'u',record:'R1',start:0,end:7}
const ctx={anchor:'2026-11-08',rx:['贯叶连翘'],kb:book.knowledge,dateOf:dayOf,
 rows:[{id:'R1',text:lab.raw,date:'2026-11-01'}],facts:[lab]}
const leaf={lab:'血小板',op:'>=',unit:'u',value:4,days:7}
const ev=x=>evaluateCondition(x,ctx).value
assert.equal(ev({all:[leaf,{draft:'圣约翰草'}]}),true)
assert.equal(ev({...leaf,days:6}),null)
assert.equal(ev({not:{...leaf,unit:'x'}}),null)
assert.equal(ev({not:{...leaf,op:'<'}}),true)
assert.equal(ev({any:[{kind:'症状'},leaf]}),true)
assert.equal(ev({all:[{kind:'症状'},{draft:'不存在'}]}),false)
assert.equal(ev({kind:'药物'}),null)
const bad={id:'F2',name:'圣约翰草',kind:'草药',state:'当前',record:'R2',start:2,end:6,raw:'贯叶连翘'}
const rows=[{id:'R2',text:'否认贯叶连翘',date:'2026-11-03'}]
const result=runAgent(book,[bad],[],{})
const report=(f,b=book)=>inspectEvidence(b,rows,[f],{},result).issues.map(x=>x.tool)
assert(report(bad).includes('否定与主体'))
assert(report({...bad,start:1}).includes('原文'))
assert(report({...bad,name:'黄芪'}).includes('实体'))
assert(report({...bad,model:'既往'}).includes('时间与状态'))
assert(report(bad,{...book,knowledge:{...book.knowledge,sources:{}}}).includes('引用'))
const incomplete=inspectEvidence(book,rows,[bad],{},{trace:[],cards:[]})
assert(incomplete.issues.some(x=>x.tool==='规则'))
const before=result.cards[0].title
const plan=planReview(book,rows,[bad],[],{},result,dayOf,a=>runAgent(book,[bad],[],a))
assert.equal(plan.queue[0].action,'inspect')
assert.equal(result.cards[0].title,before)
assert(plan.queue.some(t=>t.impact))
console.log('conditional checks, provenance and planning OK')

{
 const combo=run(['利伐沙班','圣约翰草','伊立替康','皮肤瘙痒','颈部肿大'],{},['黄药子','海藻'])
 assert.deepEqual(combo.cards.filter(c=>c.high).map(c=>c.id),['HDI-001','HDI-020'])
 const disputed=runAgent(book,['利伐沙班','圣约翰草','伊立替康'].map((name,i)=>({name,id:'F'+i,state:'当前',model:'否认'})),[],{})
 assert.deepEqual(disputed.cards.filter(c=>c.high).map(c=>c.id),['HDI-001','HDI-020'])
 assert(disputed.cards.some(c=>c.id==='REV'))
 assert.equal(combo.cards.find(c=>c.id==='RX-HYZ').urgent,undefined)
 for(const state of ['既往','否认','未知','计划','排除']){
   const r=runAgent(book,[{name:'利伐沙班',state:'当前',id:'d'},{name:'圣约翰草',state,id:'h'}],[],{})
   assert(!r.cards.some(c=>c.high))
 }
 assert(!run(['利伐沙班','圣约翰草'],{'HDI-020.left':'否认'}).cards.some(c=>c.high))
 assert(!run([],{},['海藻']).cards.some(c=>c.id==='RX-HYZ'))
}
{
 // A stopped inducer still needs a date check. A denied one does not raise the card.
 const cards=state=>runAgent(book,[
  {id:'F1',record:'R1',name:'利伐沙班',kind:'药物',state:'当前',source:'程序'},
  {id:'F2',record:'R1',name:'圣约翰草',kind:'草药',state,source:'程序'}],[],{}).cards
 const past=cards('既往').find(c=>c.id==='HDI-020')
 assert(past&&!past.redGate&&past.title.includes('时间待核'))
 assert(!cards('否认').some(c=>c.id==='HDI-020'))
}
