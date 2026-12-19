let intake012=null
const visit012=(()=>{
 const dialog=$('v12'), form=$('v12form'), body=$('profile12')
 const seed={病种:'PDAC',部位:'胰头',分期:'待核',复诊日:'2026-12-18',治疗阶段:'系统治疗中',实际末次给药:'2026-12-10',下次计划:'2026-12-24',手术与置入物:'胆道支架在位',抗肿瘤用药:'伊立替康',处方伴随西药:'奥美拉唑',自用药及保健品:'圣约翰草',病程:'家属今日发烧，患者自诉无不适。\n已嘱患者如出现发热、黑便即赴急诊。\n患者否认呕血，但昨夜开始黑便两次。',labs:[{指标:'PLT',数值:'126',单位:'×10^9/L',采样日:'2026-12-14',原报告参考区间:'100–300',机构:'模拟检验科'}],rx:[{药名:'黄芪',炮制:'生',剂型:'饮片',日剂量:'待确认'}]}
 Object.assign(seed,{TNM:'待核',周期首日:'2026-12-10',原定给药日:'2026-12-08',置入日:'2026-11-02',此前体重kg:'65',本次体重kg:'63',此前称重日:'2026-11-18',
   images:[{类型:'增强 CT',检查日:'2026-12-12',报告结论:'胰头部占位约 3.2 × 2.8 cm，较前稳定。未见明确肝转移。胆道支架在位。'}],
   exposure:[{来源:'自用',成分:'示例成分甲',规格:'模拟规格 A',每日量:'2',单位:'g',起日:'2026-12-01',末日:'2026-12-04'},{来源:'处方',成分:'示例成分甲',规格:'模拟规格 A',每日量:'1',单位:'g',起日:'2026-12-03',末日:'2026-12-05'}]})
 seed.labs.push({...seed.labs[0],数值:'180',采样日:'2026-12-01'})
 const diff=(a,b)=>(Date.parse(a)-Date.parse(b))/86400000
 function assess(d){
   const gaps=[],info=[]
   if(d.病种!=='PDAC')gaps.push('病种待核或超出 PDAC 范围')
   for(const k of ['部位','分期','体能状态','手术与置入物','抗肿瘤用药','处方伴随西药','自用药及保健品','病程'])if(!d[k]||/待核|待确认|不详/.test(d[k]))gaps.push(k)
   if(d.治疗阶段==='待确认')gaps.push('治疗阶段')
   const days=diff(d.复诊日,d.实际末次给药)
   if(days>=0)info.push('距实际末次给药 '+days+' 天')
   else if(d.治疗阶段!=='术后随访')gaps.push('实际末次给药日期')
   if(!d.labs.length)gaps.push('检验资料未提供')
   const latest=new Map()
   for(const l of d.labs){
     if(!l.指标||!l.数值||!l.单位||!l.原报告参考区间||!l.机构||!l.采样日)gaps.push((l.指标||'检验')+' 报告字段不全')
     const k=clinical013.code(l.指标)
     if(k&&l.采样日&&(!latest.has(k)||latest.get(k).采样日<l.采样日))latest.set(k,l)
   }
   const plan=d.本阶段需核指标.split(/[,，、\s]+/).filter(Boolean).map(clinical013.code)
   if(!plan.length||!d.有效天数||d.治疗阶段==='待确认')gaps.push('阶段检验要求或时限待核')
   for(const k of new Set(plan)){
     const l=latest.get(k)
     if(!l){gaps.push(k+' 缺报告或采样日期');continue}
     const age=diff(d.复诊日,l.采样日)
     if(d.治疗阶段!=='待确认'&&d.有效天数&&age>Number(d.有效天数))gaps.push(k+' 超出手填时限')
     if(age>=0)info.push(k+' 采样距今 '+age+' 天')
   }
   if(!d.rx.length)gaps.push('拟方未提供')
   d.rx.forEach(x=>{if(Object.values(x).some(v=>!v||/待确认|不详/.test(v)))gaps.push((x.药名||'拟方')+' 规格或用法待补')})
   for(const x of clinical013.compute(d))if(x.pending&&!x.value.includes('超出手填时限'))gaps.push(x.label+' · '+x.value)
   return {gaps,info}
 }
 function describe(d){
   const {gaps,info}=assess(d)
   return [info.join('　·　'),'人工核对 '+gaps.length+' 项　'+gaps.join('、')].filter(Boolean).join('\n')
 }
 function draw(d){
   body.replaceChildren()
   function heading(s){const h=document.createElement('h3');h.textContent=s;body.append(h);return h}
   function btn(parent,s,fn){const b=document.createElement('button');b.type='button';b.textContent=s;b.onclick=fn;parent.append(b)}
   function group(spec,source=d,parent=body){
     const g=document.createElement('div');g.className='fields';parent.append(g)
     for(const [key,type] of Object.entries(spec)){
       const lab=document.createElement('label');lab.textContent=key
       const f=document.createElement(Array.isArray(type)?'select':type==='memo'?'textarea':'input')
       if(Array.isArray(type))type.forEach(v=>f.add(new Option(v,v)))
       else if(['date','number'].includes(type))f.type=type
       else f.placeholder=type
       f.name=key;f.value=source[key]??(Array.isArray(type)?type[0]:'')
       if(['复诊日','药名','指标','成分','报告结论'].includes(key))f.required=true
       if(type==='number'){f.min=0;if(key!=='有效天数')f.step='any'}
       if(key==='指标')f.oninput=()=>f.value=f.value.toUpperCase()
       if(key==='治疗阶段')f.onchange=()=>{for(const k of ['本阶段需核指标','有效天数'])form.elements[k].value='';refresh()}
       lab.append(f);g.append(lab)
     }
     return g
   }
   function repeat(title,key,spec){
     const h=heading(title), section=document.createElement('section');body.append(section)
     function add(x){
       const g=group(spec,x,section);g.dataset.part=key
       btn(g,'移除此行',()=>{g.remove();refresh()})
     }
     btn(h,'＋ 添加',()=>{add({});refresh()})
     for(const row of d[key]||[])add(row)
   }
   heading('01　病程与实际治疗')
   group({病种:['待确认','PDAC','其他'],部位:'原发部位',分期:'按原记录',体能状态:'如 ECOG',复诊日:'date',治疗阶段:['待确认','治疗前','系统治疗中','治疗间歇','术后随访','支持治疗'],实际末次给药:'date',下次计划:'date',手术与置入物:'含当前状态'})
   group({TNM:'按原文',可切除状态:'按报告',转移部位:'未提及留空',此前体重kg:'number',此前称重日:'date',本次体重kg:'number',手术日期:'date',置入日:'date',更换日:'date',置入物状态:'在位 / 已取出等',周期编号:'周期序号',周期首日:'date',原定给药日:'date'})
   repeat('影像文字报告 · 仅提取原句，原片、OCR、舌象未启用','images',{类型:['CT','增强 CT','MRI','增强 MRI'],检查日:'date',报告结论:'memo'})
   heading('02　正在使用的药物与病历原文')
   group({抗肿瘤用药:'药名或方案',处方伴随西药:'抗凝、止痛、激素等',自用药及保健品:'含草药及补充剂'})
   group({病程:'memo'})
   repeat('连续用药明细 · 仅作累计计算，当前用药仍需填上方三栏','exposure',{来源:['处方','自用','抗肿瘤','其他'],成分:'标准名称',规格:'基原、炮制与剂型等',每日量:'数值',单位:'g / mg 等',起日:'date',末日:'date',持续状态:['待确认','仍在用','已结束']})
   heading('03　阶段检验要求 · 仅按本次手填条件演算，切换阶段后需重新填写')
   group({本阶段需核指标:'如 PLT、ANC',有效天数:'number'})
   repeat('原始化验单','labs',{指标:'英文缩写',数值:'按原报告',单位:'原单位',采样日:'date',原报告参考区间:'保留原文',机构:'合成机构'})
   repeat('04　拟用中药 · 与已用药分开','rx',{药名:'单味药名',基原:'原记录',炮制:'炮制方法',剂型:'剂型',日剂量:'含单位',用法:'用法',疗程:'天数'})
   refresh();$('v12scroll').scrollTop=0
 }
 function read(){
   const obj=g=>Object.fromEntries([...g.querySelectorAll('[name]')].map(f=>[f.name,f.value.trim()]))
   const d={}; for(const g of body.querySelectorAll('.fields:not([data-part])'))Object.assign(d,obj(g))
   for(const k of ['labs','rx','images','exposure'])d[k]=[...body.querySelectorAll('[data-part='+k+']')].map(obj)
   return d
 }
 function refresh(){$('hint12').textContent=describe(read())}
 form.oninput=refresh
 $('seed12').onclick=()=>draw(seed)
 $('close12').onclick=()=>dialog.close()
 form.onsubmit=async e=>{
   e.preventDefault()
   const d=read()
   if([...body.querySelectorAll('[required]')].some(f=>!f.value.trim()))return alert('请补全必填项目或移除空行')
   if(d.病种!=='PDAC')return alert('本版仅用于已确认 PDAC 的合成情景。')
   if(d.实际末次给药>d.复诊日||d.labs.some(x=>x.采样日>d.复诊日))return alert('实际给药或采样日不能晚于复诊日。')
   if([...body.querySelectorAll('input[type=date]')].some(f=>f.name!=='下次计划'&&f.name!=='原定给药日'&&f.value>d.复诊日))return alert('历史资料日期不得晚于复诊日')
   if(d.exposure.some(x=>x.末日&&(x.末日<x.起日||x.持续状态==='仍在用')))return alert('请核对用药起止日期与持续状态')
   if(d.更换日&&d.更换日<d.置入日)return alert('更换日不得早于置入日')
   const lines=[d.复诊日+' 胰腺癌（PDAC） '+d.手术与置入物]
   for(const key of ['抗肿瘤用药','处方伴随西药','自用药及保健品'])if(d[key])lines.push(d.复诊日+' '+key+' 当前 '+d[key])
   for(const l of d.labs)lines.push([l.采样日,l.指标,l.数值,l.单位].join(' ').trim())
   for(const line of d.病程.split('\n').map(s=>s.trim()).filter(Boolean))lines.push(/^\d{4}[-年/]/.test(line)?line:d.复诊日+' '+line)
   const note=lines.join('\n')
   if(lines.length>20||note.length>1800)return alert('请限制在 20 行、1800 字以内。')
   if(ready&&!confirm('替换当前合成病例并清空本轮修订？'))return
   $('sample').selectedIndex=samples.length-1;clear();intake012=d
   $('input').value=note;$('ok').checked=true;$('draft').value=d.rx.map(r=>r.药名).join('、')
   dialog.close();await parse(false);orbit.structured15()
 }
 return {
   assess,
   open(){if(playback)return;draw(intake012||{});$('consent12').checked=false;dialog.showModal()},
   report(){return intake012?describe(intake012)+'\n'+clinical013.compute(intake012).map(c=>c.label+'　'+c.value+' · '+c.formula).join('\n')+'\n'+JSON.stringify(intake012):'自由文本 · 未提供结构化复诊资料'},
   summary(d,r){
     const first=r.cards.find(c=>c.urgent)
     const lead=first?first.title+'　·　':''
     if(!d)return lead+'自由文本　/　'+r.pending.length+' 项待补问'
     const {gaps,info}=assess(d)
     return lead+[info[0],gaps.length+' 项待核',gaps.slice(0,2).join('、')].filter(Boolean).join(' · ')
   }
 }
})()
