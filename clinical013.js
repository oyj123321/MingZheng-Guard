// Pure calculations. Each result carries source pointers into the exported visit.
const clinical013=(()=>{
 const panels={
  '骨髓与凝血':'WBC ANC PLT HGB PT INR APTT',
  '肝胆':'TBIL DBIL ALT AST ALP GGT',
  '肾功与电解质':'CR EGFR K NA CA MG',
  '营养与代谢':'ALB FPG HBA1C WT',
  '肿瘤标志物':'CA19-9'
 }
 const aliases=new Map(Object.entries({'血小板':'PLT','白细胞':'WBC','血红蛋白':'HGB',HB:'HGB','NEUT#':'ANC',SCR:'CR','肌酐':'CR','总胆红素':'TBIL','直接胆红素':'DBIL','白蛋白':'ALB','空腹血糖':'FPG','体重':'WT','CA199':'CA19-9','K+':'K','NA+':'NA','CA2+':'CA','MG2+':'MG'}))
 function code(s){
   const k=String(s||'').normalize('NFKC').toUpperCase().replace(/\s/g,'')
   return aliases.get(k)||k
 }
 const panel=k=>Object.keys(panels).find(g=>panels[g].split(' ').includes(k))||'未映射'
 const valid=v=>v&& !/不详|未知|待核|待确认|^(?:NA|[-—?])$/i.test(v)
 const numeric=v=>/^\d+(\.\d+)?$/.test(v)&&Number.isFinite(+v)
 const day=(a,b)=>(Date.parse(a)-Date.parse(b))/86400000
 const fmt=v=>Number.isFinite(v)?String(+v.toFixed(3)):'不可计算'
 function compute(d){
   const out=[]
   if(!d)return out
   function add(group,label,value,formula,refs,pending=false){
     out.push({id:'calc:'+out.length,group,label,value,formula,refs:[...new Set(refs)],pending})
   }
   function interval(label,a,b,extra=0){
     if(!d[a]&&!d[b])return
     const days=day(d[a],d[b])
     const ok=days>=0
     add('时间轴',label,ok?(extra?'D':'')+(days+extra)+(extra?'':' 天'):'日期缺失或顺序待核',
       a+' − '+b+(extra?' + 1（按自然日）':''),[a,b],!ok)
   }
   if(d.手术日期)interval('距手术','复诊日','手术日期')
   interval('距实际给药','复诊日','实际末次给药')
   if(d.周期首日)interval('本周期','复诊日','周期首日',1)
   if(d.原定给药日){
     const n=day(d.实际末次给药,d.原定给药日)
     add('时间轴','同次给药偏移',!Number.isFinite(n)?'实际日期待核':n===0?'如期':(n>0?'延后':'提前')+Math.abs(n)+' 天','实际末次给药 − 同次原定日期，不使用下次计划',['实际末次给药','原定给药日'],!Number.isFinite(n))
   }
   if(d.置入日||d.更换日)interval('距最近置入或更换','复诊日',d.更换日?'更换日':'置入日')
   function change(g,k,a,b,refs){
     const delta=+b- +a
     add(g,k,fmt(+a)+' → '+fmt(+b)+'　'+(+a?fmt(delta*100/+a)+'%':'基线为零，百分比未知'),
       '差值 '+fmt(delta)+'，变化率 = (末值 − 初值) ÷ 初值 × 100%',refs,+a===0)
   }
   if(d.此前体重kg||d.本次体重kg){
     const keys=['此前体重kg','本次体重kg','此前称重日','复诊日']
     if(keys.slice(0,2).every(k=>numeric(d[k])&&+d[k]>0)&&day(d.复诊日,d.此前称重日)>0)
       change('营养与代谢','体重 kg',d.此前体重kg,d.本次体重kg,keys)
     else add('营养与代谢','体重','待核','需两次有效体重和先后日期',keys,true)
   }
   const findings=[['位置',/胰头|胰体|胰尾|钩突/],['尺寸',/\d+(?:\.\d+)?\s*(?:cm|mm|厘米|毫米)/i],['血管',/血管|动脉|静脉|侵犯|包绕/],['转移',/转移|播散/],['胆道或支架',/胆管|胆道|支架/],['变化',/较前|稳定|增大|缩小|新发/]]
   for(const [i,r] of (d.images||[]).entries()){
     const label=(r.检查日||'日期待核')+' '+r.类型
     const ptr='images/'+i
     let count=0
     for(const m of (r.报告结论||'').matchAll(/[^。；;\n]+/g)){
       const tags=findings.filter(([,re])=>re.test(m[0])).map(([s])=>s)
       if(!tags.length)continue
       count++
       add('影像原句',label+' · '+tags.join(' / '),m[0],'原文字符 '+m.index+'–'+(m.index+m[0].length)+'，保留否定与不确定性，仅供核对',[ptr],!r.检查日||!r.类型)
     }
     if(!count)add('影像原句',label,'未定位到目标句','不推断阴性，请回看完整报告',[ptr],true)
   }
   const unitOK=(k,u)=>{
     const s=String(u||'').trim().replace(/^×/,'').replace('⁹','^9').replace('µ','μ')
     if(!valid(s))return false
     if(['PLT','WBC','ANC'].includes(k))return /^(?:10\^9\/L|10\^3\/μL)$/.test(s)
     if(['ALT','AST','ALP','GGT'].includes(k))return /^(?:I?U)\/L$/.test(s)
     if(['HGB','ALB'].includes(k))return /^g\/(?:dL|L)$/.test(s)
     return /^[a-zA-Zμ%0-9^./²·×-]+$/.test(s)
   }
   const groups=new Map()
   for(const [i,l] of d.labs.entries()){
     const k=code(l.指标)
     if(!groups.has(k))groups.set(k,[])
     groups.get(k).push({...l,ptr:'labs/'+i})
   }
   for(const [k,rows] of groups){
     const g=panel(k),refs=rows.map(x=>x.ptr)
     rows.sort((a,b)=>a.采样日.localeCompare(b.采样日))
     const a=rows[0],b=rows[rows.length-1]
     const age=day(d.复诊日,b.采样日)
     const mapped=g!=='未映射'&&rows.every(x=>unitOK(k,x.单位))
     const required=(d.本阶段需核指标||'').split(/[,，、\s]+/).map(code).includes(k)
     const windowed=required&&numeric(d.有效天数)&&valid(d.治疗阶段)
     add(g,k+' · 最新记录',!mapped?'指标或单位待核':age>=0?age+' 天前'+(windowed&&age>+d.有效天数?' · 超出手填时限':''):'日期待核',
       '复诊日 − 最新采样日'+(windowed?'，手填时限 '+d.有效天数+' 天':'，不推断时效'),[b.ptr,'复诊日',...(required?['治疗阶段','本阶段需核指标','有效天数']:[])],!mapped||!(age>=0)||!!(windowed&&age>+d.有效天数))
     if(rows.length<2)continue
     const compatible=mapped&&new Set(rows.map(x=>x.采样日)).size===rows.length&&rows.every(x=>
       x.采样日&&day(d.复诊日,x.采样日)>=0&&numeric(x.数值)&&['机构','单位','原报告参考区间'].every(j=>valid(x[j])&&x[j]===a[j]))
     if(compatible)change(g,k+' '+a.单位,a.数值,b.数值,rows.map(x=>x.ptr))
     else add(g,k+' 趋势','不可直接比较','检查指标映射、数值、不同采样日、同一机构、单位与原参考区间，不自动换算',refs,true)
   }
   const meds=new Map()
   for(const [i,x] of (d.exposure||[]).entries()){
     const ref='exposure/'+i,days=day(x.末日||d.复诊日,x.起日)+1
     const ok=days>0&&(x.末日||x.持续状态==='仍在用')&&day(d.复诊日,x.末日||d.复诊日)>=0
     const total=ok&&numeric(x.每日量)&&+x.每日量>0&&valid(x.单位)&&Number.isFinite(+x.每日量*days)?days*+x.每日量:null
     add('用药暴露',x.来源+' · '+x.成分,(ok?days+' 天':'时间待核')+' · '+(total===null?'累计未知':fmt(total)+' '+x.单位),'连续用药，含首尾两日 × 每日量，不计拟方',[ref,...(!x.末日?['复诊日']:[])],total===null)
     if(!valid(x.成分))continue
     if(!meds.has(x.成分))meds.set(x.成分,[])
     meds.get(x.成分).push({ref,x,total})
   }
   for(const k of new Set(d.rx.map(x=>x.药名))){
     const repeated=d.rx.flatMap((x,i)=>x.药名===k?['rx/'+i]:[])
     if(k&&repeated.length>1)add('用药暴露',k+' · 拟方重复','需人工核对','同名拟方不合计剂量',repeated,true)
   }
   for(const [k,list] of meds){
     const rx=d.rx.flatMap((x,i)=>x.药名===k?['rx/'+i]:[])
     if(list.length+rx.length<2)continue
     const a=list[0].x
     const same=list.length>1&&new Set(list.map(m=>m.x.来源)).size===list.length&&list.every(m=>m.total!==null&&['单位','规格'].every(j=>valid(m.x[j])&&a[j]===m.x[j]))
     add('用药暴露',k+' · 同名待核',same?'已用记录合计 '+fmt(list.reduce((s,m)=>s+m.total,0))+' '+a.单位:'未合并剂量',
       '跨来源同名、同规格、同单位才汇总。拟方仅提示重名，需核实是否重复记账',[...list.map(m=>m.ref),...rx],true)
   }
   return out
 }
 function source(d,key){return key.split('/').reduce((x,k)=>x&&x[k],d)}
 function attach(graph,d,rows){
   const seen=new Set()
   for(const c of rows){
     graph.nodes.push({...c,type:'计算',label:c.label+' · '+c.value})
     for(const ref of c.refs){
       const from='profile:'+ref
       if(!seen.has(from)){
         seen.add(from)
         graph.nodes.push({id:from,label:ref,type:'录入',pointer:'/intake012/'+ref,raw:source(d,ref)})
         graph.links.push({from:'patient',role:'资料',to:from})
       }
       graph.links.push({from,role:'计算依据',to:c.id})
     }
   }
 }
 return {code,compute,attach,source}
})()
if(typeof module!=='undefined')module.exports=clinical013
