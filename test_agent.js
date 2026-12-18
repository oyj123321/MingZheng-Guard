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
