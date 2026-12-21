const assert=require('node:assert/strict')
const {runAgent}=require('./agent')
const book=require('./rules.json')
function check(...terms){
 const {cards,trace}=runAgent(book,[],terms,{})
 const selected=cards.filter(x=>x.id.startsWith('CN25-'))
 for(const c of selected){
   assert(c.rx.length && c.governance.url.startsWith('https://'))
   assert(!c.high&&!c.urgent&&trace.some(t=>t.id===c.id))
 }
 return selected.map(c=>c.id.slice(5)+(c.pending?'?':'')).sort()
}
for(const [code,a,b] of [
 ['GC','甘草','甘遂 京大戟 海藻 芫花'],
 ['WT','川乌 草乌 附子','半夏 瓜蒌 全瓜蒌 瓜蒌皮 瓜蒌子 天花粉 贝母 川贝母 浙贝母 伊贝母 平贝母 湖北贝母 白蔹 白及'],
 ['LL','藜芦','人参 党参 苦参 丹参 玄参 南沙参 北沙参 细辛 赤芍 白芍']
])for(const x of a.split(' '))for(const y of b.split(' ')){
 assert.deepEqual(check(x,y),[code])
 assert.deepEqual(check(y,x),[code])
 assert.deepEqual(check(x,'去掉'+y),[])
}
for(const x of '砒石 砒霜 水银 生马前子 生川乌 生草乌 生白附子 生附子 生半夏 生南星 生巴豆 斑蝥 青娘虫 红娘虫 生甘遂 生狼毒 生藤黄 生千金子 生天仙子 闹阳花 雪上一枝蒿 红升丹 白降丹 蟾酥 洋金花 红粉 轻粉 雄黄'.split(' '))assert.deepEqual(check(x),['TOX'])
assert.deepEqual(check('甘草6g 海藻3克','制何首乌','生川乌','法半夏'),['GC','HSW','TOX','WT?'])
assert.deepEqual(check('甘草或海藻'),['GC?'])
assert.deepEqual(check('何首乌 外洗','停用何首乌','生白附子','半夏'),['TOX'])
assert.deepEqual(check('白附子','法半夏','制川乌丸','何首乌洗发水','生姜'),[])
console.log('CN25 draft checks OK')
