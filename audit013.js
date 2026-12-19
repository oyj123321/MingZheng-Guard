function audit013(focus){
 const root=$('entries13'),round=runs[runs.length-1]
 root.replaceChildren()
 const rows=round?.computed||[]
 put(root,'p','Guard '+book.version+'　/　合成演示 · 待执业专科复核。计算结果和影像摘句只供核对。')
 if(!rows.length)put(root,'p','从 PDAC 复诊录入载入合成示例，可查看计算和影像原句。')
 const groups=new Map()
 for(const c of rows){
   if(!groups.has(c.group)){
     put(root,'h3',c.group)
     groups.set(c.group,put(root,'div',''))
   }
   const el=put(groups.get(c.group),'details','')
   el.dataset.calc=c.id
   put(el,'summary',(c.pending?'待核　':'')+c.label+'　·　'+c.value)
   put(el,'p',c.id+'　/　'+c.formula)
   for(const ref of c.refs){
     const raw=clinical013.source(round.profile,ref)
     put(el,'p',ref+'　→　'+(typeof raw==='object'?Object.entries(raw).map(([k,v])=>k+' '+(v||'未填')).join('　'):raw||'未填'))
   }
 }
 put(root,'h3','核心规则　/　'+book.rules.length+' 条')
 put(root,'p','E1 法定依据　·　E2 人体研究　·　E3 理论参考　·　LOCAL 资料检查　·　UNRATED 未评级。当前全部为非阻断草案，级别为人工复核优先级。')
 for(const r of book.rules){
   const g=r.governance,el=put(root,'details','')
   put(el,'summary',g.key+'　/　'+g.severity+' · '+g.evidence+'　'+g.action)
   put(el,'p','执行编号 '+r.id+'　版本 '+g.version+'　'+g.status+'　'+g.scope)
   const t=round?.trace.find(x=>x.id===r.id)
   put(el,'p','本轮　'+(t?t.output+' '+t.refs.join(' / '):'未运行'))
   put(el,'p','工具　'+r.tool+'　'+[r.left,r.right,r.kind,r.unknown].filter(Boolean).map(x=>[].concat(x).join('、')).join(' × '))
   put(el,'p',g.exclusions+'。缺项处理　'+g.missing+'。'+r.question)
   put(el,'p',g.section+'　/　'+r.source)
   if(r.url){const link=put(el,'a','查看出处 ↗');link.href=r.url;link.target='_blank';link.rel='noopener noreferrer'}
 }
 put(root,'p','独立条件检查 '+book.policy.checks.length+' 条。原文线索、条件检查和公开资料查证均与核心规则分开计数。')
 $('proof13').showModal()
 $('proof13').scrollTop=0
 if(focus)for(const el of root.querySelectorAll('[data-calc]'))if(el.dataset.calc===focus){
   el.open=true;el.scrollIntoView({block:'center'})
 }
}
