const assert=require('assert')
const {publicChecks,buildAtlas}=require('./ontology')
const knowledge=require('./catalog.json')
const publicRules={...require('./public_rules.json'),entities:knowledge.entities}
const book={...require('./rules.json'),policy:require('./checks.json'),knowledge,publicRules}
const check=(facts,rx=[],timeline=[])=>publicChecks(publicRules,facts,rx,timeline)
const fact=(name,state='当前',id='F1')=>({name,state,id,source:'程序'})
const base=buildAtlas(book,[],null,null)
console.log('global',base.nodes.length,'nodes',base.links.length,'links')
assert.strictEqual(base.nodes.filter(n=>n.type==='标签查证').length,71)
assert.strictEqual(base.nodes.filter(n=>n.active).length,0)
assert.strictEqual(new Set(base.nodes.map(n=>n.id)).size,base.nodes.length)
const drug=fact('华法林')
for(const [a,b] of publicRules.rules){
 const names=publicRules.names
 const pair=[fact(names[a]),fact(names[b],'当前','F2')]
 const hits=check(pair)
 assert(hits.some(h=>h.label===names[a]+' × '+names[b]))
 assert.deepStrictEqual(check(pair.slice(0,1)),[])
 assert.deepStrictEqual(check([pair[0],{...pair[1],state:'排除'}]),[])
 assert.deepStrictEqual(check([pair[0],{...pair[1],ownerConfirmed:'家属'}]),[])
 assert.strictEqual(check([pair[0]],[names[b]])[0].status,'含拟用成分')
}
assert.strictEqual(check([drug],['贯叶连翘'])[0].status,'含拟用成分')
assert.strictEqual(check([drug,fact('人参','否认','F2')])[0].status,'含否认记录')
assert.strictEqual(check([drug,fact('人参','既往','F2')])[0].status,'含既往记录')
assert.strictEqual(check([drug,{...fact('人参'),source:'模型'}])[0].status,'主体或状态待核')
assert.strictEqual(check([drug],['布洛芬'])[0].prompts.length,4)
assert.strictEqual(check([drug],['黄芪']).length,0)
assert.strictEqual(check([fact('FOLFIRINOX')],['圣约翰草']).length,0)
assert.strictEqual(check([fact('姜黄素')],['华法林']).length,0)
console.log('public lookup checks OK')
