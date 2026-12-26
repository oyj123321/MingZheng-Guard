const kin099='母亲|父亲|妈妈|爸爸|婆婆|公公|岳母|岳父|丈夫|妻子|老伴|爱人|配偶|儿子|女儿|哥哥|姐姐|弟弟|妹妹|外婆|外公|奶奶|爷爷|姥姥|姥爷|儿媳|女婿|我妈|我爸|家属|家人|家里人|亲属|朋友|邻居|爸|妈(?!富隆)|老豆|老母|阿婆|阿公|阿嫲|阿爷|老公|老婆|(?:我|他|她|佢|嘅)(?:先生|太太)|我(?:个|嘅)?(?:仔|女)|阿哥|阿姐|家姐|细佬|大佬|细妹|叔|姨|舅|姑姑|姑妈'
const t2s099='丟丢並并亞亚佈布佔占併并來来侶侣個个備备傢家傷伤僅仅兒儿兩两別别則则劑剂務务匱匮區区卻却厤历參参問问喫吃單单嗎吗嘔呕嚥咽嚮向嚴严囑嘱國国執执塊块壓压壯壮壽寿奧奥婦妇媽妈宮宫實实寧宁寫写寶宝將将對对導导屬属嵗岁嶽岳帶带幾几強强彆别彔录後后從从復复悅悦悶闷惡恶愛爱態态慮虑慾欲換换據据擬拟敎教敗败敵敌數数斷断旂旗旣既時时曆历曏向朮术査查條条棄弃棗枣極极榮荣構构樂乐標标樣样檢检歲岁歷历歸归氣气沒没涼凉減减測测湯汤準准溫温溼湿滅灭漸渐潛潜潤润濃浓濕湿濟济濱滨瀉泻為为烏乌無无熱热燒烧營营爲为爺爷狀状獨独現现瓊琼產产産产甯宁異异當当痠酸瘡疮療疗癒愈癢痒癥症發发眞真確确祕秘種种稱称窩窝箇个範范簡简約约紅红級级細细組组結结絡络給给絲丝經经綫线維维緊紧編编緩缓縮缩總总繼继續续纔才羣群翹翘聖圣脈脉脩修脫脱腎肾腦脑腫肿腸肠膚肤膠胶膽胆與与荊荆華华葉叶葯药蓮莲蔘参薈荟薑姜藍蓝藥药蘆芦處处虛虚號号蟲虫蠶蚕術术衕同衚胡裏里補补裝装裡里製制複复覈核見见親亲計计記记設设訴诉診诊註注詞词試试詳详誌志認认語语說说説说調调請请諾诺譯译議议護护貝贝貫贯賽赛軟软輔辅輸输轉转迴回連连週周進进過过達达遙遥適适選选遺遗還还鄰邻醣糖釋释鈎钩鈣钙鉑铂鉤钩銀银鋒锋錄录錐锥錢钱録录錶表鎖锁長长間间閤合闆板闇暗陰阴陳陈陽阳際际隻只雙双雞鸡雲云靈灵韆千韋韦項项順顺須须頭头頸颈顆颗顏颜顔颜類类顯显風风飲饮養养馬马驅驱驗验體体髮发鬆松鬍胡鬚须鬱郁魚鱼鰐鳄鱷鳄鳳凤鷄鸡麥麦黃黄點点黴霉齒齿齡龄齣出龍龙龜龟囉啰'
const map099=new Map(t2s099.match(/../g).map(p=>[p[0],p[1]]))
// One character to one, so spans keep their offsets. Same table as intake.T2S.
const fold099=s=>s.replace(/[\u4e00-\u9fff]/g,c=>map099.get(c)||c)
let owners099={}, visual099=null, history099=[]
function timeline099(rows,items,confirmed){
 const timeline=[]
 const resolveDay=typeof dayOf==='function'?dayOf:require('./router').dayOf
 for(const f of items){
   const row=rows.find(r=>r.id===f.record)
   if(!row)continue
   const before=Array.from(fold099(row.text)).slice(0,f.start).join('').split(/[。；;！]/).pop()
   const speaker=new RegExp(kin099+'|本人|患者','g')
   const after=Array.from(fold099(row.text)).slice(f.end).join('').split(/[。；;！]/)[0]
   const mentions=[...before.matchAll(speaker)]
   const who=s=>!s?'未知':/本人|患者/.test(s)?'患者':'家属'
   const report=before.match(new RegExp('('+kin099+'|患者|本人)(?:代诉|表示|称|说|提到|自述|告知)'))
   // "家里有华法林，是老伴的药" names the owner after the drug.
   const belongs=new RegExp('^[^。；;！]{0,12}(?:是|为|给)(?:'+kin099+')(?:的|用|吃|服|在)').test(after)
   const own=new RegExp('患者本人(?:(?!'+kin099+')[^，,])*$').test(before)&&!belongs
   const owner=belongs?'家属':who(report?(before.slice(report.index+report[0].length).match(speaker)||[]).slice(-1)[0]:(mentions.slice(-1)[0]||[])[0])
   const ambiguous=belongs||!own&&mentions.some(m=>who(m[0])==='家属')&&(['草药','药物','方案'].includes(f.kind)||owner!=='患者')
   const key=JSON.stringify([row.id,row.sha256,f.start,f.end,f.raw])
   const chosen=confirmed[key]
   f.subject=chosen||owner
   f.ownerConfirmed=chosen
   f.ownerPending=ambiguous&&!chosen
   const day=resolveDay(row,f)
   if(f.state==='排除')continue
   timeline.push({id:f.id,key,record:f.record,name:f.name,state:f.state,owner:chosen||owner,
      pending:f.ownerPending,speaker:who(report&&report[1]),date:row.date||'日期未知',
      relative:day&&day!==row.date?day:null,confirmed:!!chosen})
 }
 timeline.sort((a,b)=>a.date.localeCompare(b.date))
 for(const t of timeline){
   t.conflicts=timeline.filter(u=>u.name===t.name&&u.owner!=='家属'&&t.owner!=='家属'&&u.state!==t.state&&u.record!==t.record).map(u=>u.id)
 }
 return timeline
}

function therapy099(t){return t.filter(x=>/伊立替康|FOLFIRINOX/i.test(x.name)&&x.owner!=='家属'&&!['条件假设','历史已解'].includes(x.state))}
function assessments099(t,r){
 const status=id=>r.trace.find(x=>x.id===id)
 const title=id=>(status(id)||{}).status==='失败'?'未完成，转人工':(r.cards.find(x=>x.id===id)||{}).title||'未见目标线索'
 const meds=therapy099(t)
 return [['A2 急症',[...r.cards.filter(c=>c.id==='OBS-BLEED').map(c=>c.title),title('EM-001')].filter((v,i)=>!i||v!=='未见目标线索').join(' / ')],['A1 治疗',meds.length?meds.map(m=>m.record+' '+m.name+' · '+m.state).join('、')+'，核对实际给药':'给药记录待核'],
 ['A3 药物与拟方',title('HDI-001')+' / '+title('D1')],['A4 检验',title('L1')],
 ['A5 缺项',r.pending.length+' 项补问 · '+t.filter(x=>x.pending).length+' 项主体待核 · '+new Set(t.filter(x=>x.conflicts.length).map(x=>x.name)).size+' 项跨次差异']]
}

function render099(t,r){
 const panel=$('assess099'), detail=$('detail099'), current=context
 panel.replaceChildren();detail.replaceChildren()
 current.timeline099=t
 current.assessments=assessments099(t,r)
 if(intake012){
   const {info,gaps}=visit012.assess(intake012)
   if(info.length)current.assessments[1][1]+=' · '+info.join('、')
   current.assessments[4][1]=gaps.length+' 项录入待核 · '+current.assessments[4][1]
 }
 const graph=current.patient
 for(const x of t){
   const node=graph.nodes.find(n=>n.id===x.id)
   if(node)Object.assign(node,{owner:x.owner,ownerPending:x.pending,speaker:x.speaker,relative:x.relative})
   for(const id of x.conflicts)if(x.id<id)graph.links.push({from:x.id,to:id,role:'跨次状态差异'})
 }
 for(const a of current.assessments)put(panel,'p',a.join('　'),'entry')
 put(panel,'small','规则草案 · 未覆盖的组合未知。A1 日期为记录日期，不推定给药。')
 const details=put(detail,'details','')
 put(details,'summary','谁在用药？查看原句与跨次差异')
 details.open=t.some(x=>x.pending)
 for(const x of t){
   const line=put(details,'div','','entry')
   put(line,'button',x.date+' · '+x.name+' ↗','link').onclick=()=>locate(facts.find(f=>f.id===x.id))
   put(line,'p',[x.id,x.state,'陈述者 '+x.speaker,'主体'+(x.confirmed?'已核 ':'候选 ')+x.owner,
    x.relative?'事件时间候选 '+x.relative:'',x.conflicts.length?'与 '+x.conflicts.join('/')+' 跨次状态不同':''].filter(Boolean).join(' · '))
   if(x.pending||x.confirmed||['药物','草药','方案','症状','操作'].includes(facts.find(f=>f.id===x.id).kind)){
     put(line,'small','请核对原文中的实际用药人')
     const pick=put(line,'select','')
     opts(pick,['需补问','患者','家属']);pick.value=owners099[x.key]||'需补问'
     if(x.pending&&!playback){
       const verify=put(line,'button','2B 复核主体')
       verify.onclick=async()=>{
         verify.disabled=true
         verify.textContent='小模型复核中…'
         const f=facts.find(f=>f.id===x.id)
         try{
           const res=await fetch('/api/subject',{method:'POST',headers:{'X-Guard':'assist','Content-Type':'application/json'},
             body:JSON.stringify({text:records.find(r=>r.id===f.record).text,start:f.start,end:f.end})})
           if(!res.ok)throw Error()
           const result=await res.json()
           if(context!==current)return
           verify.textContent='2B 候选 · '+result.owner+'，请人工核对'
           history099.push({revision,id:x.id,result})
           log('2B 主体候选 '+x.id+' '+result.owner)
         }catch{verify.textContent='2B 未完成，请人工核对'}
       }
     }
     pick.onchange=()=>{
       if(!pick.selectedIndex)delete owners099[x.key];else owners099[x.key]=pick.value
       answers={}
       changed(x.id+' 主体复核 '+pick.value+'，重新核对补问')
     }
   }
 }
 evidenceSearch010(panel,current,t)
 const tools=put(panel,'details','')
 put(tools,'summary','预设主题与 Agent 下一步')
 const select=put(tools,'select','')
 const tasks=['HDI-001','A1','EM-001','HERB']
 opts(select,['指定药对','治疗方案','支架资料','药材名称'])
 if(r.cards.some(c=>c.id==='EM-001'))select.selectedIndex=2
 const search=put(tools,'button','查资料'),plan=put(tools,'button','27B 选工具')
 plan.hidden=true
 if(playback){search.disabled=plan.disabled=true;put(tools,'p','离线回放，在线工具已停用')}
 const output=put(tools,'div','')
 current.planOrbit=()=>{
   const has=id=>r.cards.some(c=>c.id===id||c.rule===id)
   const task=has('EM-001')?2:has('HDI-001')?0:
     facts.some(f=>f.kind==='方案')?1:facts.some(f=>f.kind==='草药')||draft().length?3:-1
   if(task<0)return '无适用主题 · 跳过'
   if(plan.disabled)return
   select.selectedIndex=task
   const tool=select.options[task].text
   history099.push({revision,result:{choice:{tool},mode:'固定排序'}})
   return '固定排序 · '+tool
 }
 async function requestTool(llm){
   const data={task:tasks[select.selectedIndex]}
   const conflicts=t.filter(x=>x.pending||x.conflicts.length)
   if(llm)Object.assign(data,{missing:r.pending.length,conflicts:conflicts.length})
   select.disabled=plan.disabled=search.disabled=true
   output.textContent='执行中，基础核查保持有效…'
   try{
     const res=await fetch(llm?'/api/next':'/api/evidence',{method:'POST',headers:{'Content-Type':'application/json','X-Guard':'assist'},body:JSON.stringify(data),signal:AbortSignal.timeout(218000)})
     if(!res.ok)throw Error()
     const result=await res.json()
     if(context!==current)return
     const docs=result.evidence||result
     output.replaceChildren()
     const action=(result.choice||{}).tool||'retrieve'
     if(action==='review'){details.open=true;put(output,'p','先回查 '+conflicts.map(x=>x.id).join('、')+'，核对主体与时间。')}
     if(action==='ask')put(output,'button',r.pending[0].text+' ↗').onclick=()=>orbit.jump('questions')
     put(output,'small',(result.model||'手动检索')+' · '+action+' · '+docs.mode+' · 本地摘要，非全文')
     docs.items.forEach(([id,section,text],i)=>{
       const ref=book.knowledge.references.find(x=>x.id===id)
       put(output,'p',((result.choice||{}).cite===i?'模型选引 · ':'')+section+' · '+text)
       if(ref){const a=put(output,'a',ref.name);a.href=ref.url;a.target='_blank';a.rel='noopener'}
     })
     if(result.choice){
       const selected=docs.items[result.choice.cite]
       put(output,'p','核查摘要 · '+docs.query+' ｜ '+selected[2]+' ['+selected[0]+']。仅供回查，不改变规则结果。')
     }
     history099.push({revision,data,result})
     log('工具 '+action+' · '+docs.query)
     return action
   }catch{
     if(context===current){
       output.textContent='工具未完成，保留基础核查，请人工复核。'
       history099.push({revision,data,error:'未完成'})
     }
   }finally{select.disabled=plan.disabled=search.disabled=false}
 }
 search.onclick=()=>requestTool(false);plan.onclick=()=>requestTool(true)
 put(detail,'p','基于公开标准与指南的原型草案（待执业专科复核）')
}

function tongue099(detail,current){
 const box=put(detail,'details','')
 put(box,'summary','可选舌象 · 合成裁剪图')
 put(box,'small','模型不能验证是否为舌体。只允许无个人信息的合成图。请先裁剪舌体。仅供演示，不参与警报。')
 if(visual099)put(box,'p',visual099.note+' · 医师已确认')
 const file=put(box,'input','');file.type='file';file.accept='image/jpeg,image/png'
 const canvas=put(box,'canvas','');canvas.style.maxWidth='100%';canvas.hidden=true
 const btn=put(box,'button','分析合成图'),out=put(box,'div','')
 btn.onclick=async()=>{
   const f=file.files[0]
   if(!f||f.size>5000000){out.textContent='请选择 5 MB 以内合成图';return}
   btn.disabled=file.disabled=true;out.textContent='正在分析…'
   try{
     const image=await createImageBitmap(f)
     const k=Math.min(1,320/Math.max(image.width,image.height))
     canvas.width=image.width*k;canvas.height=image.height*k;canvas.hidden=false
     canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);image.close()
     const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.65))
     const res=await fetch('/api/tongue',{method:'POST',headers:{'X-Guard':'assist','X-Synthetic':'yes'},body:blob})
     if(!res.ok)throw Error()
     const v=await res.json()
     if(context!==current)return
     out.replaceChildren()
     if(v.warning){out.textContent=v.warning;return}
     const note='舌色候选 '+v.tongue_color.label+' · 苔色候选 '+v.tongue_coat_color.label
     put(out,'p',note)
     put(out,'button','对照原图确认记录').onclick=()=>{
       if(current!==context)return
       visual099={...v,note,confirmed:true,time:new Date().toISOString()}
       history099.push({revision,visual099});changed('确认合成舌象观察')
     }
   }catch{out.textContent='图像分析未完成，请人工核对。'}
   finally{btn.disabled=file.disabled=false}
 }
 file.onchange=()=>{canvas.hidden=true;out.replaceChildren()}
}
if(typeof module!=='undefined')module.exports={fold099,t2s099,timeline099,assessments099}
