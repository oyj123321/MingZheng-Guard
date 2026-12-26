const assert=require('assert').strict
if(!global.performance)global.performance=require('perf_hooks').performance
const {runAgent,guardTools}=require('./agent')
const book=JSON.parse(require('fs').readFileSync('rules.json','utf8').replace(/^\uFEFF/,''))
const facts=[['伊立替康','药物'],['利伐沙班','药物'],['圣约翰草','草药']].map(([name,kind],i)=>({id:'F'+i,record:'R1',name,kind,state:'当前',source:'程序'}))
const names=facts.map(f=>f.name)
const meta={rows:[],medlist:{gaps:[{field:'停的是哪种药',record:'R2',quote:'上周停了一种药',options:names}]}}
const run=(answers={},m=meta,rx=['补中益气丸Z11020244'])=>runAgent(book,facts,rx,answers,guardTools,m)
const card=(r,id)=>r.cards.find(c=>c.id===id)
const before=run({},null),open=run()
// The question is added. No warning is removed or downgraded.
for(const c of before.cards)assert.equal(card(open,c.id).level,c.level)
assert.equal(open.questions.filter(q=>q.ruleId==='MED-STOP').length,1)
assert(card(open,'HDI-020').msg.includes('确认前保留本提醒'))
// 当归 inside today's product counts for the bleeding prompt; a product without it does not.
assert(card(open,'RX-BLEED').title.includes('补中益气丸（含当归）'))
assert(!card(run({},meta,['二陈丸Z11020652']),'RX-BLEED'))
// Stopped herb: gate stays until the clinician records more than four weeks.
const herb=run({'MED-STOP.R2':'圣约翰草'})
for(const id of ['HDI-001','HDI-020'])assert(card(herb,id).redGate&&card(herb,id).title.includes('影响期待核'),id)
const cleared=run({'MED-STOP.R2':'圣约翰草','HDI-001.right':'既往'})
for(const id of ['HDI-001','HDI-020'])assert(card(cleared,id)&&!card(cleared,id).redGate,id)
// Stopped anticoagulant: prompts stay, without the co-use gate.
const drug=run({'MED-STOP.R2':'利伐沙班'})
assert(card(drug,'RX-BLEED')&&card(drug,'HDI-020')&&!card(drug,'HDI-020').redGate)
assert(drug.questions.some(q=>q.id==='MED-STOP.R2.last'&&q.date))
for(const reply of ['未知','都不是'])assert(card(run({'MED-STOP.R2':reply}),'HDI-020').redGate)
assert(facts.every(f=>f.state==='当前'&&!f.stopAsked))
// Diagnosis on the visit form answers the history question.
const history={field:'肿瘤病史',status:'UNKNOWN',record:'R1',ask:'是否得过肿瘤？'}
assert(card(run({},{medlist:{gaps:[history]}}),'MED-GAPS'))
assert(!card(run({},{diagnosis:'胰腺癌',medlist:{gaps:[history]}}),'MED-GAPS'))
console.log('Unnamed stop checks OK')
