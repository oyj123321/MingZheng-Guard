// Independent expectations from manufacturer ingredient lists and two HK labels.
if(!global.performance)global.performance=require('perf_hooks').performance
const assert=require('assert').strict
const {runAgent,product26}=require('./agent')
const book=require('./rules.json')
const db=require('./products26.json')
const gold=[
 ['附子理中丸','Z20044273','甘草','海藻','GC'],
 ['参苓白术散','Z11020755','人参','藜芦','LL'],
 ['补中益气丸','Z11020244','党参','藜芦','LL'],
 ['人参归脾丸','Z11020104','人参','藜芦','LL'],
 ['加味逍遥丸','Z11020248','甘草','京大戟','GC'],
 ['二陈丸','Z11020652','甘草','芫花','GC'],
 ['人参健脾丸','Z11020106','人参','藜芦','LL'],
 ['八珍益母丸','Z11020099','甘草','海藻','GC'],
 ['香砂六君丸','HKC-00823','党参','藜芦','LL'],
 ['香砂六君丸','HKC-01341','党参','藜芦','LL']]
const run=(...rx)=>runAgent(book,[],rx,{}).cards
let positive=0,negative=0
for(const [name,id,ingredient,other,code] of gold){
 const target='CN25-'+code
 for(const token of [id,name+' '+id,name+'（'+id+'）',...(id.startsWith('Z')?['国药准字'+id]:[])]){
   for(const rx of [[token,other],[other,token]]){
     const c=run(...rx).find(x=>x.id===target)
     assert(c&&c.products[0].id===id&&c.ingredients.includes(ingredient)&&c.products[0].url.startsWith('https://'),rx.join())
     positive++
   }
   assert(run(token,ingredient).some(c=>c.id==='CN26-DUP'))
 }
 for(const rx of [[name,other],['无关丸 '+id,other],['停用'+id,other],[id,'去掉'+other],[other],[id],[name+' Z99999999',other]]){
    assert(!run(...rx).some(c=>c.id===target),rx.join());negative++
 }
}
assert(product26('HKC-00823').items.includes('姜半夏'))
assert(product26('HKC-01341').items.includes('法半夏'))
assert(!product26('HKC-01341').items.includes('姜半夏'))
assert(run('Z11020076').some(c=>c.id==='CN25-TOX'))
assert(run('Z11020012','半夏').some(c=>c.id==='CN25-WT'&&c.pending))
assert(!run('Z11020012','海藻').some(c=>c.id==='CN25-GC'))
assert(run('Z20044273','Z11020652').some(c=>c.id==='CN26-DUP'))
assert(run('Z20044273','Z11020652').some(c=>c.id==='CN25-WT'&&c.products.length===2))
for(const id of ['Z11020652','Z11020012','Z11020076'])assert(run(id).some(c=>c.id==='CN26-'+id))
for(const p of db.rows){
 assert.equal(product26(p.name+' '+p.id).id,p.id)
 assert(product26(p.name).unresolved)
 assert(p.items.length>=2)
}
console.log({positive,negative,identity:db.rows.length})
