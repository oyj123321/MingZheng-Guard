const assert=require('assert')
const {compute,attach,source,code}=require('./clinical013')
const base={指标:'PLT',数值:'180',单位:'10^9/L',机构:'甲',原报告参考区间:'100–300',采样日:'2026-12-01'}
const end={...base,指标:'血小板',数值:'126',采样日:'2026-12-14'}
const x={来源:'自用',成分:'模拟',规格:'A',每日量:'2',单位:'g',起日:'2026-12-01',末日:'2026-12-04'}
const y={...x,来源:'处方',每日量:'1',末日:'2026-12-03'}
const d={复诊日:'2026-12-18',实际末次给药:'2026-12-10',周期首日:'2026-12-10',原定给药日:'2026-12-08',下次计划:'2026-12-24',labs:[end,base],exposure:[x,y],rx:[{药名:'模拟'}],images:[{类型:'MRI',检查日:'2026-12-01',报告结论:'未见明确肝转移。胰头病灶较前稳定。'}]}
const check=(v,patch={})=>assert(compute({...d,...patch}).some(c=>c.value.includes(v)),v)
for(const v of ['D9','延后2 天','-30%','11 g','未见明确肝转移'])check(v)
for(const v of [{机构:'乙'},{单位:'g'},{原报告参考区间:''},{数值:'<100'},{采样日:base.采样日},{指标:'PLT',单位:'未知'}])check('不可直接比较',{labs:[base,{...end,...v}]})
for(const v of [{单位:'mg'},{规格:'B'},{来源:'自用'},{末日:''}])check('未合并剂量',{exposure:[x,{...y,...v}]})
check('累计未知',{exposure:[{...x,末日:''}]})
assert.equal(code('Hb'),'HGB')
const graph={nodes:[{id:'patient'}],links:[]}
attach(graph,d,compute(d))
assert(graph.links.every(e=>[e.from,e.to].every(id=>graph.nodes.some(n=>n.id===id))))
assert.strictEqual(source(d,'labs/1'),base)
assert.deepEqual(compute(null),[])
console.log('clinical013 OK')
