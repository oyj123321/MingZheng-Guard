/* Localize only the Orbit presentation. Source records, evidence spans and workflow values stay intact. */
function orbitLanguage(root,host){
 const toggle=root.getElementById('orb-language')
 const key='guard.orbit.language'
 const dictionary={
 '当前主诉与症状':'Current symptoms','既往史与肿瘤基线':'History and cancer baseline','在用西药与院外自用':'Medication and supplements','今日中药拟方':'Proposed herbal formula','载入综合陷阱病例':'Load complex case','粘贴完整病历 · 自动分区':'Paste notes · Sort by section','证据工作台':'Evidence desk','返回核查单':'Back to review','查看依据 · 临床规则与循证证据图谱':'Clinical rules and evidence','展开本条证据图':'Open evidence graph','重新分区':'Sort again','确认合成资料并用 AI 分区':'Confirm synthetic notes and sort with AI',
 '▶ 回放本次核查':'▶ Replay review','Ⅱ 暂停回放':'Ⅱ Pause','▶ 继续回放':'▶ Resume','↻ 重新播放':'↻ Replay','要去专业视图查看本次核查依据吗？':'Open the workspace to review this check?','暂时留在这里':'Stay here for now','可以沿证据网络回看病历原文、提取线索和规则。当前病例及补问回答会保留。':'Trace source notes, extracted findings, and rules in the evidence network. Your case and answers will be kept.','同时用 AI 复核病历':'Also review with AI','（耗时较长）':'(takes longer)','正在解析病历并核对规则':'Parsing notes and checking rules','Guard 正在提取病历线索':'Guard is extracting findings','想查看这次核查的依据吗？':'Explore the evidence behind this review?','留在这里':'Stay here','进入专业视图':'Open workspace','本次处理记录':'Processing history','进入专业视图，沿证据网络回看原文和规则。当前病例和回答会保留。':'Explore sources and rules without losing your case or answers.','正在整理核查主题':'Organizing review topics','正在检索医学证据':'Retrieving medical evidence','专业视图':'Workspace','简洁视图':'Guided','01　录入病历':'01　Intake','02　核对风险':'02　Review','03　补问与预览':'03　Follow-up','本次复诊':'Follow-up visit','开始核查 →':'Run checks →','继续补问 →':'Follow-up →','预览核查单 →':'Preview report →','上一步':'Back','为什么提示？':'Why flagged?','本次需要核实的事项':'Items to verify','补充确认':'Follow-up questions','已提供合成示例，可直接核查或替换。请勿输入真实患者信息。':'Use or replace this synthetic example. Never enter real patient information.','确认仅使用合成资料':'Synthetic data only','更多录入方式':'More input options','先核对以下线索。有疑问时，展开查看依据。':'Review these findings. Expand for evidence.',
 '粘贴病历 ↗':'Paste notes ↗','计算与规则 ↗':'Calculations & rules ↗','PDAC 复诊录入 ↗':'PDAC intake ↗','结构化核查 · 仅限合成病例':'Structured review · synthetic only','基于公开标准与指南的原型草案（待执业专科复核）':'Prototype based on public standards and guidelines · specialist review pending',
 '中医肿瘤门诊':'TCM Oncology','复诊工作台':'Follow-up','更多工具':'More tools','患者资料':'Patient','核查':'Review','风险与复核':'Risks','事实修订':'Edit facts','操作记录':'History','完整工作台':'Workspace','快速操作':'Shortcuts',
 '核查摘要':'Summary','合成演示':'SYNTHETIC DEMO','复诊 · 处方前核查':'Pre-prescription review',
 '编辑病历':'Edit notes','选择合成情景':'Choose a synthetic case','规则网络':'Atlas','证据网络':'Evidence','时间轴':'Timeline',
 '五项评估':'5 checks','点选查看证据链':'Select a check to trace evidence','切换专注模式':'Toggle focus mode',
 '合用线索':'Possible overlap','停用日期未知':'Stop date unknown','跨次矛盾':'Conflicting visits','支架急症':'Stent red flags',
 '英文复诊':'English notes','跨次用药区间':'Treatment dates','方案待确认':'Regimen to verify','空白 · 自拟病例':'Custom case',
 '待解析':'Awaiting notes','未解析':'Not parsed','复核清单':'Checklist','查看结果':'View results',
 '待补问':'Follow-up','待复核':'Review','优先复核':'Priority','未标日期':'Undated','拖动旋转':'Drag to rotate',
 '轨迹回放':'Replay','暂停动效':'Pause','恢复动效':'Resume','实时核查':'Run live','未运行':'Not started',
 '执行详情与出处':'Trace & sources','就诊记录':'Visits','切换':'Navigate','快速预览':'Preview',
 '处方前复核':'Review','下一步':'Next step','记录补问':'Record answers','查看核查结果':'View results',
 '医学资料':'References','仅限合成演示 · 未命中不代表安全。粒子表示执行阶段，不代表置信度。规则待临床复核。':'Synthetic cases only. No match does not mean safe. The ring shows workflow stages, not confidence. Rules await clinical review.',
 '仅限合成病例':'Synthetic cases only','编辑并确认合成病历':'Enter and confirm synthetic notes','填写病历':'Enter notes',
 '打开医学知识库':'Open library','点击节点查看原文 · 点选评估追溯依据':'Select a node for text or a check for evidence',
 '急症':'Urgency','治疗':'Therapy','药物与拟方':'Medicines','检验':'Labs','缺项':'Gaps','未见目标线索':'No target finding',
 '核对实际给药':'Verify administration','给药记录待核':'Administration unverified','潜在合用':'Possible overlap',
 '拟方需人工核对':'Review proposed formula','未录入拟方':'No formula entered','检验记录待审核':'Review lab records',
 '检验资料未识别':'No labs identified','急症优先':'Urgent review','支架与症状核对':'Check stent and symptoms',
 '胆道支架是否仍在位？':'Is the biliary stent still in place?',
 '目前是否有发热或黄疸？':'Is there fever or jaundice now?',
 '支架与发热或黄疸均有当前线索，请医师立即评估急诊需求。':'Current stent and fever or jaundice are documented. Assess the need for emergency care immediately.',
 '仅按已提供的支架、发热及黄疸线索核对，请确认时间与现状。':'Check the timing and current status of the documented stent, fever and jaundice.',
 '患者是否实际使用圣约翰草（贯叶连翘）？':"Is the patient taking St. John’s wort?",
 '是否正在使用伊立替康？请核对实际给药记录。':'Is the patient on irinotecan? Verify administration records.',
 '核实实际合用时间与末次停用日期，交专业人员复核。':'Verify overlap and the last stop date, then refer for professional review.',
 '末次停用日期（未知可留空）':'Last stop date (leave blank if unknown)',
 '本次是否有近期检验报告可供核对？':'Are recent lab reports available?',
 '拟方组成能否补齐？':'Can the missing ingredients be confirmed?',
 '未同时确认目标成分。方案名不推定实际给药。':'Both agents have not been confirmed. A regimen name does not confirm administration.',
 '有否认记录，未排除其他风险。':'Use was denied. Other risks remain possible.',
 '核对实际使用及末次停用日期。':'Verify actual use and the last stop date.',
 '未同时确认':'Not both confirmed','证据分歧':'Conflicting evidence','指定组合未命中':'No match for this pair',
 '目标药对资料不足':'Insufficient pair data','时间关系待核实':'Timing unverified',
 '原始陈述与其他记录或补问不一致。':'Records or follow-up answers disagree. ',
 '人工复核资料完整性':'Review record completeness','仅核对已配置药对，其余组合证据不足。':'Only configured pairs were checked. Other combinations lack evidence.',
 '仅摘录原文，不判断指标是否正常。':'Extracted only. Lab values have not been interpreted.',
 '请核对近期报告，未自动判定为正常。':'Review recent reports. Normal results are not assumed.',
 '尚未核查。':'Not reviewed.','当前':'Current','否认':'Denied','既往':'Past','计划':'Planned','未知':'Unknown','排除':'Excluded',
 '快速核查':'Quick check','实时提取 + 规则':'Live extraction + rules','就诊原文':'Original note','就诊时间轴':'Visit timeline',
 '程序解析中':'Parsing','程序解析':'Parse','Qwen 提取中':'Extracting','Qwen 提取':'Qwen extraction',
 '解析失败':'Parse failed','回放结束':'Replay ended','部分完成':'Partial','执行完成':'Completed','请人工复核':'Manual review needed',
 '动态检索':'Retrieval','离线回放':'Offline replay','执行详情 · 当前核查':'Current run','工具执行轨迹':'Execution trace',
 '证据路径与移除模拟':'Evidence paths & simulation','规则与依据':'Rules & sources','Agent 选工具':'Tool selection',
 '今日拟方':'Proposed formula','事实修订':'Edit facts','核查结果':'Results','主动补问':'Follow-up','医师复核':'Clinician review',
 '固定病例演示':'Sample demo','评测报告':'Evaluation','模型实验室':'Model lab','编辑医学问题':'Edit query','检索原文':'Source passages',
 '程序扫描':'Scan','急症核查':'Urgency','药物交互':'Interactions','拟方清点':'Formula','检验清点':'Labs','核对分歧':'Conflicts',
 '生成补问':'Questions','原文核验':'Source check','实体核验':'Entities','否定与主体核验':'Negation & subject','时间与状态核验':'Time & status',
 '规则核验':'Rules','引用核验':'Citations','条件核查':'Conditions','主动核验':'Verification','名称映射':'Normalization','方案解析':'Regimen',
 '时间核对':'Timing','未知项检索':'Unknowns','来源核验':'Sources','文献定位':'References','标签查证':'Label lookup',
 '完成':'Done','未完成':'Incomplete','跳过':'Skipped','降级':'Fallback','失败':'Failed','未命中':'No match','命中':'Match',
 '评估溯源':'Evidence trace','返回粒子环':'Back to Orbit','原始证据':'Source evidence','核查过程':'Checks','评估与依据':'Findings & sources',
 '治疗时间轴 · 汇总':'Treatment timeline','缺项统计 · 汇总':'Missing information',
 '计入未明确的补问和主体待核项，跨次差异按名称去重。':'Counts open questions and unverified subjects. Cross-visit differences are grouped by name.',
 '按记录日期整理治疗线索，排除已确认为家属的记录。日期不代表实际给药。':'Uses note dates and excludes confirmed family records. Dates do not establish administration.',
 '支持当前记录':'Supports current record','反驳当前使用':'Disputes current use','待核线索':'Unverified','主体待核':'Subject unverified',
 '方案线索':'Regimen clue','拟用，未确认':'Proposed, unconfirmed','补问回答':'Answer','跨次差异':'Cross-visit differences',
 '核查输入':'Input','无关联证据':'No linked evidence','本轮未记录可回查的关联项。':'No linked evidence was recorded for this run.',
 '仅供人工复核 · 未命中不代表安全':'For manual review. No match does not mean safe.',
 '公开标签查证':'Public label lookup','未审核，独立于规则结论':'Unreviewed. Separate from rule conclusions.',
 '证据网络与移除模拟':'Evidence & simulation','本轮执行记录':'Run details','人工修订':'Manual edit','程序':'Parser','模型':'Model','规则':'Rule',
 '胆道支架':'Biliary stent','发热':'Fever','黄疸':'Jaundice','胰腺癌':'Pancreatic cancer','乏力':'Fatigue','血小板':'Platelets',
 '黄芪':'Astragalus','陈皮':'Tangerine peel','白术':'White atractylodes','丹参':'Danshen','当归':'Dang gui',
 '先补齐组成。':'Confirm missing ingredients first. ','存在不同陈述，请优先回查。':'Prioritize review of conflicting accounts.','工具未完成 · 转人工':'Incomplete check · manual review','模型请求失败，程序结果保留':'Model unavailable. Rule results retained.','图形不可用':'Graphics unavailable','图形上下文中断':'Graphics interrupted','不可用 · 事件列表仍可用':'unavailable · Events still available'
 }
 for(const [en,zh] of Object.entries(book.publicRules.names))dictionary[zh]??=en==='st. john\'s wort'?'St. John’s wort':en[0].toUpperCase()+en.slice(1)
 const pattern=new RegExp(Object.keys(dictionary).sort((a,b)=>b.length-a.length).map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'g')
 function translate(s){
   if(!/[一-鿿]/.test(s))return s
   return s.split(/(「[^」]*」)/g).map(t=>t.startsWith('「')?t:t
     .replace(/(\d+) 条记录/g,(_,n)=>n+' note'+(n==='1'?'':'s')).replace(/(\d+) 项候选/g,(_,n)=>n+' candidate'+(n==='1'?'':'s'))
     .replace(/(\d+) 项待明确/g,'Open: $1').replace(/(\d+) 项补问/g,'Questions: $1')
     .replace(/(\d+) 项主体待核/g,'Subjects: $1').replace(/(\d+) 项跨次差异/g,'Differences: $1')
     .replace(/(\d+) 项提醒/g,'Alerts: $1').replace(/(\d+) 条查证/g,(_,n)=>n+' label check'+(n==='1'?'':'s'))
     .replace(/(\d+) 条/g,'$1 results').replace(/(\d+)岁/g,'Age $1')
     .replace(pattern,k=>dictionary[k]).replace(/[，、]/g,', ')).join('')
 }
 const originals=new WeakMap()
 let english=false
 try{english=localStorage.getItem(key)==='en'}catch{}
 const observer=new MutationObserver(changes=>{
   for(const c of changes){
     if(c.type==='attributes')render(c.target)
     else for(const n of c.addedNodes)render(n)
   }
 })
 function render(n){
   if(n.nodeType===3){
     if(!n.parentElement||n.parentElement.closest('style,.seal,.quote,.record span,.sourceLink,#orb-language'))return
     if(!originals.has(n))originals.set(n,n.data)
     const s=originals.get(n),value=english?translate(s):s
     if(n.data!==value)n.data=value
     return
   }
   if(n.nodeType===1){
     if(n.matches('svg,canvas,style,#orb-language'))return
     for(const attr of ['aria-label','data-note','title']){
       if(!n.hasAttribute(attr))continue
       const memo=originals.get(n)||{}
       const v=n.getAttribute(attr)
       if(!memo[attr]||v!==memo[attr].shown)memo[attr]={original:v}
       const entry=memo[attr]
       entry.shown=english?translate(entry.original):entry.original
       originals.set(n,memo)
       if(entry.shown!==v)n.setAttribute(attr,entry.shown)
     }
   }
   for(const child of n.childNodes)render(child)
 }
 function apply(){
   host.lang=english?'en':'zh-CN'
   toggle.textContent=english?'中文':'EN'
   toggle.title=english?'切换到中文':'Switch to English'
   toggle.setAttribute('aria-label',toggle.title)
   root.querySelector('.avatar').textContent=english?'MD':'医'
   render(root)
 }
 toggle.onclick=()=>{
   english=!english
   try{localStorage.setItem(key,english?'en':'zh-CN')}catch{}
   apply()
 }
 apply()
 observer.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['title','aria-label','data-note']})
}

const orbit=(()=>{
const host=document.getElementById('orbit'),root=host.attachShadow({mode:'open'})
root.append(document.getElementById('orbitTemplate').content.cloneNode(true))
const $=id=>root.getElementById('orb-'+id), field=id=>document.getElementById(id)
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
let visible=true
new IntersectionObserver(([e])=>visible=e.isIntersecting).observe(host)
const icons=['M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z','M5 5V19M10 6H21M10 12H17M10 18H19','M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15','M5 4h14v16H5zM8 8h8M8 12h8M8 16h5','M3 12a9 9 0 1 0 2-6M3 2v6h6']
icons.forEach((path,i)=>{let b=document.createElement('button');b.title=['证据网络','就诊时间轴','医学资料','核查摘要','完整工作台'][i];b.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"><path d="'+path+'"/></svg>';b.onclick=()=>[()=>layout(0),()=>layout(1),reference,report,()=>jump('workspace')][i]();root.querySelector('nav').append(b)})
let selected=1,mode=0,paused=reduce,answer=false,timer
const pins=[],rows=[],colors=['#a4baff','#6ae8d5','#c1aaff','#f5bb76']
for(let i=0;i<4;i++)pins.push(put($('layer'),'button','','pin'))
function link(){
 const box=$('stage'),w=box.clientWidth,h=box.clientHeight,small=w<570
 const coords=mode?(small?[[28,20],[72,39],[28,60],[72,80]]:[[14,34],[38,66],[62,34],[86,66]]):(small?[[24,23],[76,23],[24,77],[76,77]]:[[18,29],[81,26],[18,72],[82,71]])
 $('links').innerHTML=coords.map(([x,y],i)=>{
  pins[i].style.left=x+'%';pins[i].style.top=y+'%'
  if(pins[i].hidden)return ''
  if(mode&&!i)return ''
  const [a,b]=mode?coords.slice(0,i).filter((_,j)=>!pins[j].hidden).pop()||[50,50]:[50,50],X=w*x/100,Y=h*y/100,A=w*a/100,B=h*b/100
  const angle=Math.atan2(Y-B,X-A),radius=mode?0:Math.min(w*(w<570?.244:.169),h*(w<570?.208:.32))*.87
  const sx=A+Math.cos(angle)*radius,sy=B+Math.sin(angle)*radius
  const path='M'+sx+' '+sy+' C'+(sx*.56+X*.44)+' '+sy+' '+(X*.48+A*.52)+' '+Y+' '+X+' '+Y
  const dot=mode?'':'<circle cx="'+sx+'" cy="'+sy+'" r="4" fill="'+colors[i]+'" style="filter:drop-shadow(0 0 7px '+colors[i]+')"/>'
  return dot+'<path d="'+path+'" fill="none" stroke="'+colors[i]+'" opacity="'+(i===selected?.96:.31)+'" stroke-width="1.6" stroke-dasharray="'+(i===3&&!answer?"5 6":"none")+'"/><path class="flow" pathLength="145" d="'+path+'" fill="none" stroke="'+colors[i]+'" stroke-linecap="round" stroke-width="3" style="animation-play-state:'+(paused?'paused':'running')+'"/>'
 }).join('')
}
let showTimer
function layout(m){
 assessment.close()
 if(mode!==m&&!reduce){$('stage').classList.add('moving');clearTimeout(showTimer);showTimer=setTimeout(()=>$('stage').classList.remove('moving'),440)}
 mode=m;host.classList.toggle('time',!!m);[$('graph'),$('time')].forEach((b,i)=>{b.classList.toggle('on',m===i);root.querySelectorAll('nav button')[i].classList.toggle('on',m===i)});link();paint()}
const canvas=$('art'),gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true})
let phase=0,tilt=.14,yaw=-.1,tx=.14,ty=-.1,drag=null,last=0,dt=0,program,stageId='idle',spin=.3,shape=.1,spread=0
const styles={
 idle:[.3,.1,0,[.29,.61,1]],scan:[.95,.28,.22,[.22,.78,1]],extract:[1.1,.77,.31,[.52,.31,1]],
 verify:[.48,.02,-.17,[.11,.89,.84]],plan:[.94,.68,.19,[.7,.36,1]],review:[.55,.53,.1,[1,.54,.16]],
 ask:[.58,.58,.04,[1,.58,.17]],retrieve:[1.24,.28,.58,[.12,.66,1]],done:[.24,.06,-.07,[.12,.89,.69]],error:[.06,.15,.11,[1,.25,.22]]}
let rgb=styles.idle[3].slice()
function init(){
 if(!gl){$('engine').textContent='WebGL2 不可用 · 事件列表仍可用';return}
 program=gl.createProgram()
 function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(program,s)}
 shader(gl.VERTEX_SHADER,`#version 300 es
 precision highp float;
 uniform vec2 size,angles;
 uniform float t,radius,dpr,morph,bloom;
 uniform vec3 tint;
 out vec4 color;
 mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 void main(){
 float id=float(gl_VertexID);
 float a=mod(id,512.)*.0122718463,b=floor(id/512.)*.09817477;
 float seed=fract(sin(id*.237)*437.17);
 float wave=sin(3.*a+t)*.081+cos(a*5.-t*.68)*.044;
 float u=b+2.*a+t*.84;
 float tube=.173+.054*cos(3.*a+t)+.033*sin(6.*a-t)+.072*morph;
 float R=.843+wave+.056*cos(2.*a-t)+tube*cos(u)+.024*sin(4.*u+a)+bloom*(seed-.2)*.23;
 float theta=a+.085*sin(u)+.04*morph*sin(b*3.+t);
 vec3 p=vec3(R*cos(theta),R*sin(theta),tube*sin(u)+(.14+.11*morph)*cos(2.*a+t)+.06*sin(3.*a-t)+bloom*(seed-.5));
 float edge=step(30720.,id);
 if(edge>.5){a+=t*.13;p=vec3(cos(a),sin(a),.04*sin(a*4.+t))*(1.19+floor((id-30720.)/512.)*.064);}
 p.yz=rot(angles.x+.1*sin(t*.4))*p.yz;
 p.xz=rot(angles.y+.16*cos(t*.37))*p.xz;
 float depth=3.9/(3.9-p.z);
 gl_Position=vec4(p.xy*depth*radius*2./size,-p.z*.38,1.);
 float hot=pow(.5+.5*cos(a*3.-t*2.+b*.13),12.);
 float z=clamp(.53+p.z*.7,.17,1.);
 float strand=step(.93,fract(id/7.13));
 vec3 ink=mix(tint,vec3(.26,.96,1.),(.5+.5*sin(a+t*.45))*.71);
 ink=mix(ink,vec3(.87,.96,1.),hot*.61+strand*.2);
 color=vec4(ink,(.48+hot*.4+strand*.2)*(.52+.48*z));
 gl_PointSize=dpr*depth*(1.54+z*.75+hot*.9+strand*.55);
 if(edge>.5){float spark=pow(.5+.5*cos(a*2.+b*8.-t*1.25),210.);gl_PointSize=dpr*(1.72+spark*3.);color=vec4(tint,.45+spark*.76);}
 }`)
 shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 in vec4 color;out vec4 frag;
 void main(){float d=length(gl_PointCoord-.5)*2.;frag=vec4(color.rgb,color.a*(1.-smoothstep(.1,1.,d)));}`)
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 $('engine').textContent='WEBGL  3D　·　拖动旋转'
}
function paint(){
 if(!gl||!program)return
 const w=canvas.clientWidth,h=canvas.clientHeight,d=canvas.width/w
 gl.clear(gl.COLOR_BUFFER_BIT)
 const loc=k=>gl.getUniformLocation(program,k)
 gl.uniform2f(loc('size'),w,h);gl.uniform2f(loc('angles'),tilt,yaw)
 for(const [k,v] of Object.entries({t:phase,radius:Math.min(w*(w<570?.25:.168),h*(w<570?.188:.277)),dpr:d,morph:shape,bloom:spread}))gl.uniform1f(loc(k),v)
 gl.uniform3fv(loc('tint'),rgb);gl.drawArrays(gl.POINTS,0,32768)
}
function fit(){const d=Math.min(2,devicePixelRatio);canvas.width=canvas.clientWidth*d;canvas.height=canvas.clientHeight*d;if(gl)gl.viewport(0,0,canvas.width,canvas.height);link();paint()}
function frame(t){
 if(visible&&!paused&&!mode&&!document.hidden&&t-last>=25){
 dt=Math.min(.055,(t-last)/1000);last=t;const [s,m,b,col]=styles[stageId]
 spin+=(s-spin)*.1;shape+=(m-shape)*.11;spread+=(b-spread)*.1;rgb=rgb.map((v,i)=>v+(col[i]-v)*.09)
 phase+=dt*spin;tilt+=(tx-tilt)*.13;yaw+=(ty-yaw)*.13;paint()
 }
 requestAnimationFrame(frame)
}
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,tx,ty];canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{if(drag){tx=drag[2]+(e.clientY-drag[1])*.008;ty=drag[3]+(e.clientX-drag[0])*.008;if(paused){tilt=tx;yaw=ty;paint()}}}
canvas.onlostpointercapture=()=>drag=null
canvas.ondblclick=()=>{tx=tilt=.24;ty=yaw=-.19;paint()}
canvas.onwebglcontextlost=e=>{e.preventDefault();program=null;$('engine').textContent='图形上下文中断'}
canvas.onwebglcontextrestored=()=>{init();fit()}
try{init()}catch{program=null;$('engine').textContent="图形不可用"};new ResizeObserver(fit).observe(canvas);fit();requestAnimationFrame(frame)
/* A single view over the current rule run. Never infer evidence links from proximity. */
function assessmentView(){
 const strip=$('assess'),pane=$('proof')
 let current='',run,round,buttons={},observer
 function wire(flow,left,mid,right){
   const ns='http://www.w3.org/2000/svg'
   const svg=document.createElementNS(ns,'svg')
   svg.setAttribute('aria-hidden','true')
   flow.append(svg)
   const cards=[...flow.querySelectorAll('[data-route]')]
   const matches=(a,b)=>b.dataset.route==='*'||b.dataset.route===a.dataset.route
   function draw(){
     svg.replaceChildren()
     if(innerWidth<=760)return
     const box=flow.getBoundingClientRect()
     for(const hub of mid.querySelectorAll('[data-route]')){
       const hue=['#6fdecf','#ab9fff','#ffbf87'][Array.from(mid.children).indexOf(hub)%3]
       for(const node of cards){
         if(node.parentNode===mid||!matches(hub,node))continue
         const [a,b]=(node.parentNode===left?[node,hub]:[hub,node]).map(n=>n.getBoundingClientRect())
         const x=a.right-box.left,y=a.top+a.height/2-box.top,u=b.left-box.left,v=b.top+b.height/2-box.top
         const path=document.createElementNS(ns,'path')
         path.dataset.route=hub.dataset.route
         path.setAttribute('d','M'+x+' '+y+' C'+(x+24)+' '+y+' '+(u-24)+' '+v+' '+u+' '+v)
         path.setAttribute('stroke',hue)
         svg.append(path)
       }
     }
   }
   function light(node){
     for(const el of flow.querySelectorAll('[data-route]')){
       el.classList.toggle('dim',!!node&&node.dataset.route!=='*'&&!matches(node,el))
     }
   }
   for(const node of cards){
     node.onmouseenter=node.onfocus=()=>light(node)
     node.onmouseleave=node.onblur=()=>light(null)
   }
   observer?.disconnect()
   observer=new ResizeObserver(draw)
   observer.observe(flow)
   draw()
 }
 function close(){
   observer?.disconnect()
   current=''
   pane.hidden=true
   pane.replaceChildren()
   for(const b of Object.values(buttons))b.setAttribute('aria-pressed','false')
 }
 function reset(){
   close();run=round=null;buttons={}
   strip.replaceChildren()
 }
 function sync(result,snapshot){
   run=result;round=snapshot
   strip.replaceChildren();buttons={}
   for(const [label,value] of round.assessments){
     const [id,name]=label.split(' ')
     const b=buttons[id]=put(strip,'button','','meter')
     b.title=label+' · '+value
     b.setAttribute('aria-pressed',String(current===id))
     put(b,'i',id)
     put(b,'b',name)
     put(b,'span',value)
     b.onclick=()=>current===id?close():show(id)
   }
   if(run.cards.some(c=>c.urgent))buttons.A2.classList.add('urgent')
   if(current)show(current)
 }
 function show(id){
   switch14("main")
   current=id
   for(const key in buttons)buttons[key].setAttribute('aria-pressed',String(key===id))
   const [label,value]=round.assessments.find(([s])=>s.startsWith(id+' '))
   const graph=context.patient,t=context.timeline099
   const relevant={A2:['emergency'],A3:['interaction','draft'],A4:['lab'],A5:['ask']}[id]||[]
   const steps=run.trace.filter(x=>relevant.includes(x.tool))
   pane.replaceChildren();pane.hidden=false
   const head=put(pane,'div','','flex')
   put(head,'b',label+'　 /　 评估溯源')
   put(head,'small','ASSESSMENT　·　#'+round.revision)
   put(head,'button',id+' 规则路径 ↗','ghost networkAction').onclick=()=>atlas.focusCase(id)
   put(head,'button','返回粒子环 ×','ghost').onclick=()=>{layout(0);buttons[id].focus({preventScroll:true})}
   const flow=put(pane,'div','','chain')
   const col=title=>{const c=put(flow,'div','','lane');put(c,'small',title);return c}
   const left=col('01　原始证据'),mid=col('02　核查过程'),right=col('03　评估与依据')
   let route=id
   function item(parent,title,body,fn){
     const el=put(parent,fn?'button':'div','','proofCard')
     if(route)el.dataset.route=route
     put(el,'strong',title+(fn?' ↗':''))
     if(body)put(el,'span',body)
     if(fn)el.onclick=fn
     return el
   }
   function fact(fid,role,rule=''){
     const f=facts.find(f=>f.id===fid)
     if(!f)return
     const row=records.find(r=>r.id===f.record)
     const el=item(left,[f.record,fid,rule].filter(Boolean).join(' · '),
       '「'+f.raw+'」 · '+f.state+'\n'+role,()=>locate(f))
     put(el,'small',(row?.date||'未标日期')+' · '+f.source+(f.edited?' · 人工修订':''))
   }
   item(right,label,value).dataset.route='*'
   for(const c of round.computed||[]){
     const lane=['时间轴','影像原句'].includes(c.group)?'A1':c.group==='用药暴露'?'A3':'A4'
     if(id===lane)item(mid,c.label,c.value,()=>audit013(c.id)).dataset.route='*'
   }
   if(id==='A1'){
     for(const x of therapy099(t))fact(x.id,x.owner+' · '+x.date)
     item(mid,'治疗时间轴 · 汇总','按记录日期整理治疗线索，排除已确认为家属的记录。日期不代表实际给药。')
   }
   if(id==='A5'){
     if(round.profile)for(const gap of visit012.assess(round.profile).gaps)item(left,'复诊录入 · 人工核对',gap,()=>visit012.open()).dataset.route='ASK'
     for(const x of t){
       if(x.pending||x.conflicts.length)fact(x.id,[x.pending?'主体待核':'',x.conflicts.length?'跨次差异 '+x.conflicts.join(' / '):''].filter(Boolean).join(' · '))
     }
     for(const q of run.pending)item(left,q.id,q.text,()=>jump('questions')).dataset.route='ASK'
     item(mid,'缺项统计 · 汇总','计入未明确的补问和主体待核项，跨次差异按名称去重。')
   }
   const refs=new Map()
   const cite=url=>refs.set(route+'|'+url,{url,key:route})
   for(const s of steps){
     route=s.id
     const card=run.cards.find(c=>c.id===s.id)
     const code=card?.rule||s.id
     const rule=book.rules.find(r=>r.id===code)
     const items=graph.paths[s.id]?.items||[]
     for(const fid of s.refs)fact(fid,items.find(i=>i.key===fid)?.role||'核查输入',s.id)
     for(const i of items){
       if(i.key.startsWith('rx:'))item(left,s.id+' · '+i.role,i.text,()=>jump('draft'))
       if(i.key.startsWith('q:'))item(left,s.id+' · '+i.role,i.text,()=>jump('questions'))
     }
     const info=item(mid,s.id+' · '+s.status,s.output,rule?()=>field('source').click():null)
     if(rule){
       put(info,'small','规则 '+round.rules+' · '+round.sha256.slice(0,10))
       info.title=round.sha256
       if(rule.url)cite(rule.url)
     }
     for(const edge of graph.links.filter(e=>e.from===s.id&&e.role==='引用')){
       const ref=graph.nodes.find(n=>n.id===edge.to)
       if(ref?.url)cite(ref.url)
     }
     if(card?.msg)item(right,s.id,card.msg)
   }
   route=null
   if(left.childElementCount===1)item(left,'无关联证据','本轮未记录可回查的关联项。')
   for(const {url,key} of refs.values()){
     const source=book.knowledge.references.find(r=>r.url===url)||book.rules.find(r=>r.url===url)
     const link=put(right,'a',(source?.name||source?.source||'规则来源')+' ↗','sourceLink')
     link.dataset.route=key
     link.href=url;link.target='_blank';link.rel='noopener'
   }
   put(right,'small','仅供人工复核 · 未命中不代表安全')
   if(id==='A3')item(right,'公开标签查证 · '+round.lookup.length+' 条','未审核，独立于规则结论',()=>atlas.open('hits'))
   wire(flow,left,mid,right)
   pane.scrollTop=0
   const footer=put(pane,'div','','flex')
   put(footer,'button','证据网络与移除模拟 ↗','link').onclick=()=>field('showMap').click()
   put(footer,'button','本轮执行记录 ↗','link').onclick=()=>{field('trace').open=true;field('round').selectedIndex=0;field('round').dispatchEvent(new Event('change'));jump('trace')}
 }
 return {reset,sync,close,show}
}
const assessment=assessmentView()

let index=0, lastResult, busy=false, sequence=[], runId=0, extracting=false
const text=(id,value)=>$(id).textContent=value
const drawer=field('drawer14'),scroll14=field('scroll14')
const groups14=[['input','病历'],['draft','拟方'],['facts','事实'],['showMap','证据'],['results','结果'],['questions','补问'],['trace','轨迹'],['who','复核'],['workspace','全部']]
const sections14=[...scroll14.querySelectorAll('main>.bar,main>#top,main>#guide,main>#banner,main>aside,main>footer,main section,#workspace')]
function jump(id){
 const el=typeof id==='string'?field(id):id
 if(!el)return
 const full=el===field('workspace')
 const target=el.closest('section,aside')||el
 for(const s of sections14)s.classList.toggle('off14',!full&&s!==target&&!(target.contains(field('input'))&&s.contains(field('records'))))
 drawer.classList.toggle('full14',full)
 field('section14').textContent=full?'更多工具':target.querySelector('h2,summary')?.textContent.replace(/^0[1-4]/,'').slice(0,22)||'复诊操作'
 for(const b of field('switch14').children)b.setAttribute('aria-pressed',String(full?b.dataset.id==='workspace':target.contains(field(b.dataset.id))))
 if(!drawer.open)drawer.showModal()
 scroll14.scrollTop=0
 if(!full&&el!==field('input')&&el!==field('results'))el.scrollIntoView({block:'nearest'})
}
for(const [id,title] of groups14){
 const button=put(field('switch14'),'button',title)
 button.dataset.id=id
 button.onclick=()=>{if(id==='trace')field(id).open=true;jump(id)}
}
field('back14').onclick=()=>drawer.close()
field('workspace').querySelector('.orbit-brand').onclick=e=>{e.preventDefault();drawer.close()}
drawer.onclick=e=>{if(e.target===drawer&&e.clientX<drawer.getBoundingClientRect().left)drawer.close()}
function switch14(view){
 host.dataset.view=view
 if(view!=='main')host.classList.remove('focus')
 for(const b of $('mobile').children)b.classList.toggle('on',b.dataset.view===view)
}
for(const b of $('mobile').children)b.onclick=()=>switch14(b.dataset.view)
switch14('main')
const shell=root.querySelector('.app')
shell.prepend(root.querySelector('.lower'))
$('admit').append($('quick13'),$('clinic'),$('edit').parentElement,$('audit13'))
$('priority').append($('critical13'))
for(const [key,id] of Object.entries({med:'draft',fact:'facts',follow:'questions',review:'who',history:'events'})){
 $(key).onclick=()=>{
   const dest=id==='events'?scroll14.querySelector('main>aside:last-of-type'):field(id)
   if(id==='events'){jump(dest);const log=field('trail').closest('details');log.open=true;log.scrollIntoView({block:'start'});return}
   jump(dest)
 }
}
$('kb').onclick=()=>field('openKB').click()
if(location.hash==='#workspace')jump('workspace')
function report(){if(ready)field('preview').click();else jump('input')}
function reference(){
 const pane=document.querySelector('.rag010')
 if(pane){pane.open=true;jump(pane)}
 else field('openKB').click()
}
function modal(title){
 text('heading',title);text('content','');$('modal').showModal()
 return $('content')
}
function details(){
 const out=modal('执行详情 · 当前核查')
 sequence.forEach(e=>put(out,'div',e.label+'　'+e.detail))
 for(const [label,fn] of [['工具执行轨迹',()=>{field('trace').open=true;jump('trace')}],['证据路径与移除模拟',()=>field('showMap').click()],['规则与依据',()=>field('source').click()],['动态检索',reference],['Agent 选工具',()=>{
 const pane=document.querySelector('#assess099 details:not(.rag010):last-of-type')
 if(pane){pane.open=true;jump(pane)}
 }]])put(out,'button',label+' ↗').onclick=()=>{$('modal').close();fn()}
}
function pick(n,peek=false){
 if(peek)assessment.close()
 index=n;const page=Math.floor(n/3)*3
 selected=n-page
 host.style.setProperty('--accent',colors[selected])
 rows.forEach((row,i)=>row.classList.toggle('active',i===index))
 pins.forEach((pin,i)=>{
   const r=records[page+i]
   pin.hidden=i!==3&&!r;pin.replaceChildren()
   pin.classList.toggle('active',i===selected)
   pin.classList.toggle('wait',i===3&&!answer)
   if(pin.hidden)return
   if(i===3){
     put(pin,'small','复核清单');put(pin,'b',answer?'查看结果':field('pending').textContent)
     pin.dataset.note=alerts.length+' 项提醒';pin.onclick=()=>$('ask').click()
   }else{
     put(pin,'em',r.id);put(pin,'small',r.date||'未标日期')
     put(pin,'b',rows[page+i].dataset.caption);pin.dataset.note='就诊记录'
     pin.onclick=()=>pick(page+i,true)
   }
 })
 link()
 const r=records[n]
 text('detail','')
 if(!r)return
 put($('detail'),'small',r.id+'　 /　 '+(r.date||'未标日期'))
 put($('detail'),'p',r.text,'quote')
 for(const f of facts.filter(f=>f.record===r.id)){
   const b=put($('detail'),'button',f.name+' · '+f.state+' ↗　','link')
   b.onclick=()=>locate(f)
 }
 if(peek&&(innerWidth<=960||host.classList.contains('focus')))put(modal(r.id+' · 就诊原文'),'p',r.text,'quote')
}
function locate(f){
 const recordIndex=records.findIndex(r=>r.id===f.record)
 if(recordIndex<0)return
 if(simple15())mode15(false)
 switch14('left')
 pick(recordIndex,true)
 const row=rows[recordIndex]
 if(row){
   row.scrollIntoView({block:'center',behavior:reduce?'auto':'smooth'})
   row.classList.add('historyTarget')
   setTimeout(()=>row.classList.remove('historyTarget'),1800)
 }
}
function setPhase(id,label,code){
 atlas.phase(id,label,code)
 stageId=id;text('center',label);text('code',code)
 if(paused){rgb=styles[id][3].slice();paint()}
}
function logStep(id,label,detail=''){
 atlas.step(label,detail)
 sequence.push({id,label,detail})
 const b=put($('logbook'),'button',label+' '+detail,'event')
 b.onclick=details
 $('logbook').scrollLeft=$('logbook').scrollWidth
}
/* ACTIVE23 */
function stopReplay(){clearTimeout(timer);text('play','▷ 轨迹回放')}
function reset(){
 clear23()
 failures=[];$('failed').hidden=true
 if(!recording){metrics22=null;clearReel()}
 rows17=[]
 assessment.reset()
 $('mobile').lastElementChild.classList.remove('warn')
 $('critical13').replaceChildren()
 text('audit13','计算与规则 ↗')
 text('gaps','结构化核查 · 仅限合成病例')
 text('atlas','规则网络 ↗')
 $('ref').disabled=!!playback
 ++runId;busy=extracting=false;stopReplay();index=0;sequence=[];lastResult=null
 if($('modal').open)$('modal').close()
 for(const id of ['list','detail','question','logbook','links','guide'])text(id,'')
 pins.forEach(p=>p.hidden=true)
 $('cases').selectedIndex=field('sample').selectedIndex
 text('caption','仅限合成病例');text('state','待解析');text('next','编辑并确认合成病历')
 text('ask','填写病历 ↗');$('ask').onclick=()=>jump('input')
 text('ref','打开医学知识库 ↗');text('liveState','未解析')
 setPhase('idle','待解析','GUARD')
 $('report').disabled=$('trace').disabled=$('live').disabled=$('play').disabled=true
 $('progress').style.width='0'
}
function start(model){
 assessment.close()
 stopReplay();++runId;busy=false;extracting=true
 $('live').disabled=$('play').disabled=true
 text('logbook','');sequence=[]
 const label=model?'Qwen 提取':'程序解析'
 setPhase(model?'extract':'scan',label,playback?'REPLAY':'RUNNING')
 text('liveState',label+'中')
}
function finish(){
 extracting=false
 atlas.ready()
 if(!ready){setPhase('error','解析失败','ERROR');text('liveState',field('state').textContent);return}
 $('live').disabled=!!playback;$('play').disabled=false
}
function sync(result,round){
 if(!recording)clear23()
 if(!recording){clearReel();rows17=[]}
 stopReplay();++runId;busy=false;lastResult=result
 switch14("main")
 assessment.sync(result,round)
 if(simple15()&&step15){copy15();render15(step15,true)}
 $('mobile').lastElementChild.classList.toggle('warn',result.cards.some(c=>c.urgent))
 const critical=$('critical13')
 critical.replaceChildren()
 const chip=(id,label,color)=>{
   const b=put(critical,'button',label+'  ↗','ghost')
   b.style.cssText='border-left:3px solid '+color+';background:'+color+'12;color:'+color+';padding:10px 14px;text-align:left;white-space:normal;flex:1;min-width:170px'
   b.onclick=()=>orbit.showAssessment(id)
 }
 for(const c of result.cards.filter(c=>c.urgent||c.id==='HDI-001'||c.id==='RX-HDI-001').sort((a,b)=>Number(!!b.urgent)-Number(!!a.urgent)).slice(0,3)){
   const names=[...new Set([...c.refs.map(x=>facts.find(f=>f.id===x)?.name),...(c.rx||[])].filter(Boolean))]
   chip(c.urgent?'A2':'A3',c.title+'　'+names.join(' × '),c.urgent?'#ff9a88':'#ffd589')
 }
 if(result.pending.length)chip('A5','待补问 '+result.pending.length+' 项 · '+result.pending[0].text,'#9acdef')
 text('gaps',visit012.summary(round.profile,result))
 text('audit13',round.computed?.length?'计算与规则 · '+round.computed.length+' ↗':'计算与规则 ↗')
 text('atlas','规则网络'+(round.lookup.length?' · '+round.lookup.length+' 条查证':'')+' ↗')
 $('cases').selectedIndex=field('sample').selectedIndex
 $('report').disabled=$('trace').disabled=false
 $('live').disabled=!!playback||extracting;$('play').disabled=extracting
 rows.length=0;text('list','')
 records.forEach((r,i)=>{
   const row=put($('list'),'button','','record')
   row.title=row.dataset.caption=facts.filter(f=>f.record===r.id).map(f=>f.name).join(' · ')||'就诊原文'
   put(row,'time',r.date?.slice(5)||r.id);put(row,'b',row.title);put(row,'span',r.text);put(row,'i','›')
   row.onclick=()=>pick(i,true);rows.push(row)
 })
 answer=!result.pending.length
 pick(Math.min(index,records.length-1))
 const urgent=alerts.find(a=>a.urgent)
 text('caption',records.length+' 条记录　·　'+facts.length+' 项候选')
 text('state',urgent?'优先复核':field('pending').textContent)
 text('next',urgent?.title||result.pending[0]?.text||alerts[0]?.title||'人工复核资料完整性')
 text('question',urgent?.msg||alerts[0]?.msg||'核对拟方、原文与提取结果。')
 text('guide',urgent?.title||'点击节点查看原文 · 点选评估追溯依据')
 text('ask',urgent||answer?'查看核查结果 ↗':'记录补问 ↗')
 $('ask').onclick=()=>jump(urgent||answer?'results':'questions')
 const query=document.querySelector('.rag010 input')?.value
 text('ref',playback?'离线回放 · 检索已停用':(query||'编辑医学问题')+'　↗')
 $('ref').disabled=!!playback
 sequence=[];text('logbook','')
 for(const t of round.trace)logStep(styles[t.tool]?t.tool:t.tool==='model'?'extract':'verify',toolNames[t.tool]||t.tool,t.status||'')
 text('liveState',playback?'离线回放':field('mode').textContent+' · #'+round.revision)
 setPhase(urgent?'error':answer?'idle':'review',urgent?'优先复核':answer?'待复核':'待补问','REVIEW · '+round.revision)
 $('progress').style.width='100%'
}
let failures=[]
function failurePanel(){
 $('failed').hidden=step15!==1||!failures.length
 $('retry').hidden=!failures.some(f=>f.stage==='ai')
 text('reason',failures.map(f=>f.message).join('。')+'。')
}
function retrying(code){
 const label=code==='busy'?'推理服务正忙':code==='worker'?'推理连接中断':'请求暂时失败'
 if(taskTimer16!==null)task16('准备重试 · '+label+'（1/1）')
 text('liveState',label+' · 自动重试 1/1')
}
$('retry').onclick=async()=>{
 if(busy||extracting||!ready||taskTimer16!==null)return
 $('retry').disabled=true
 const ticket=epoch+1
 recording=true
 if(!reel.length)reelStart=performance.now()
 pauseReel();$('reel').hidden=true
 task16('重新提取病历线索')
 try{
   await parse(true,'',true)
   if(ticket!==epoch||!ready)return
   failures=failures.filter(f=>f.stage!=='ai')
   if(!modelStatus.includes('模型候选'))failures.unshift({stage:'ai',message:modelStatus})
   log17(modelStatus.replace('模型候选','复核候选'))
   log17('重新核对规则 · '+alerts.length+' 条提醒')
   render15(1,true)
   text('msg15',failures.length?'部分完成 · 请人工复核':'AI 复核完成 · 检索未重跑')
 }finally{
   recording=false;task16('');$('retry').disabled=false
   if(ready&&reel.length){$('seek').max=reel.length-1;frameReel();pauseReel();$('reel').hidden=false}
 }
}
async function live(){
 if(!ready||busy||extracting||playback)return
 if(!field('ok').checked){jump('ok');return}
 failures=[];failurePanel()
 const before=epoch,begin=performance.now()
 $('progress').style.width='12%'
 const duration=t=>((performance.now()-t)/1000).toFixed(1)+'s'
 const query=context.queryOrbit?.()
 const prefetch=query?{query,response:lookup23(query).then(r=>r?.clone()||null)}:null
 if(prefetch&&taskTimer16!==null){
   const log=rows17
   prefetch.response.then(response=>{
     if(rows17===log&&taskTimer16!==null&&cycle17!==Infinity){
       log17(response?.ok?'医学资料已返回 · 等待核对相关性':'医学资料预检索未完成')
     }
   })
 }
 await parse(true,'',true)
 if(epoch!==before+1||!ready)return
 if(taskTimer16!==null){
   cycle17=Infinity
   log17(modelStatus.includes('模型候选')?'Guard 复核 · '+modelStatus.replace('模型候选','候选线索'):modelStatus)

   log17('更新结果 · '+alerts.length+' 条提醒')
 }
 const id=++runId,current=context
 current.prefetch=prefetch
 busy=true;$('live').disabled=$('play').disabled=true
 let partial=!modelStatus.includes('模型候选')
 if(partial)failures.push({stage:'ai',message:modelStatus})
 $('liveState').textContent=modelStatus+' · '+duration(begin)
 try{
   for(const [stage,label,fn,width] of [['plan','固定主题排序',current.planOrbit,50],['retrieve','动态检索',current.searchOrbit,78]]){
     if(stage==='retrieve'&&current.queryOrbit&&!current.queryOrbit()){
       const note='无当前药物或拟方检索词 · 未运行资料检索'
       runs.at(-1).trace.push({id:'RAG',tool:label,status:'跳过',refs:[],output:note,ms:0})
       if(taskTimer16!==null)log17(note)
       text('ref','手动检索资料 ↗')
       continue
     }
     const t=performance.now()
     if(taskTimer16!==null)task16(stage==='plan'?'正在整理核查主题':'正在检索医学证据');setPhase(stage,label,'RUNNING');text('liveState',label+'中');$('progress').style.width=width+'%'
     let value
     try{value=await fn?.()}catch{}
     if(id!==runId||current!==context)return
     if(value==null){partial=true;failures.push({stage,message:label+'未完成，需人工核验'})}
     const event={id:stage==='plan'?'AGENT':'RAG',tool:label,status:value==null?'未完成':'完成',refs:[],
       output:value==null?'转人工核验':String(value),ms:Math.round(performance.now()-t)}
     if(stage==='retrieve'&&current.keywordOnly&&value!=null){
       event.output+=' · 仅关键词检索'
       if(taskTimer16!==null)log17('向量检索未使用 · 本次仅关键词检索')
     }
     const latest=runs.at(-1)
     latest.trace.push(event)
     if(taskTimer16!==null)log17(label+' · '+(value==null?'未完成，需人工核验':typeof value==='number'?value+' 条':'完成'))
     field('runCount').textContent='第 '+revision+' 次核查 · '+latest.trace.length+' 步'
     atlas.sync(latest)
     if(field('round').selectedIndex===0)showTrace()
     logStep(stage,label,(value==null?'未完成':typeof value==='number'?value+' 条':value)+' · '+duration(t))
     if(stage==='retrieve'&&value!=null)text('ref','检索原文 · '+value+' 条 ↗')
   }
   if(taskTimer16!==null&&work23.jobs.size)task16('正在核对各条风险的来源')
   await finish23()
   if(id!==runId||current!==context)return
   const linked=Object.values(runs.at(-1)?.evidence23||{})
   if(linked.some(x=>x.failed)&&!failures.some(f=>f.stage==='retrieve')){
     partial=true
     failures.push({stage:'retrieve',message:'部分风险检索未完成，可在对应卡片重试'})
   }
   const urgent=alerts.some(a=>a.urgent)
   setPhase(urgent||partial?'error':'done',urgent?'优先复核':partial?'部分完成':'待复核','REVIEW')
   failurePanel()
   const summary=(partial?'部分完成 · '+failures.map(f=>f.stage==='ai'?'AI 提取':f.stage==='plan'?'主题排序':'医学检索').join('、')+'未完成':current.keywordOnly?'核查完成 · 仅关键词检索':linked.length?'执行完成 · 已检索 '+linked.length+' 项':!current.queryOrbit?.()?'规则与 AI 完成 · 无药物检索词':'执行完成')+' · '+duration(begin)
   text('liveState',summary)
   $('progress').style.width='100%'
   return summary
 }finally{
   if(id===runId){busy=false;$('live').disabled=$('play').disabled=false;atlas.ready()}
 }
}
$('cases').replaceChildren(...Array.from(field('sample').options,o=>o.cloneNode(true)))
$('cases').onchange=()=>{
 field('sample').selectedIndex=$('cases').selectedIndex;load()
 if(!field('input').value)jump('input')
}
$('live').onclick=live
$('play').onclick=()=>{
 assessment.close()
 if(!lastResult||busy||extracting)return
 stopReplay();let n=0
 function tick(){
   const e=sequence[n++]
   if(!e){stopReplay();setPhase(alerts.some(a=>a.urgent)?'error':'idle','回放结束','REPLAY');return}
   setPhase(e.id,e.label,'REPLAY · '+n);timer=setTimeout(tick,800)
 }
 tick()
}
$('desk').onclick=()=>jump('workspace')
$('audit13').onclick=()=>audit013()
$('quick13').onclick=()=>{if(!playback)field('fast13').showModal()}
$('clinic').onclick=()=>visit012.open()
$('edit').onclick=()=>jump('input')
$('trace').onclick=details;$('ref').onclick=reference;$('report').onclick=report
$('atlas').onclick=()=>atlas.open()
$('graph').onclick=()=>layout(0);$('time').onclick=()=>layout(1)
$('close').onclick=()=>$('modal').close()
$('pause').onclick=()=>{paused=!paused;text('pause',paused?'▷ 恢复动效':'Ⅱ 暂停动效');link()}
if(paused)text('pause','▷ 恢复动效')
$('expand').onclick=()=>host.classList.toggle('focus')
$('cmd').onclick=()=>{
 const out=modal('快速操作')
 if(!playback)for(const a of document.querySelectorAll('.routes a:not([aria-current])')){
   put(out,'button',a.textContent+' ↗').onclick=()=>{location.href=a.href}
 }
 for(const [title,id] of [['更多工具','workspace'],['编辑病历','input'],['今日拟方','draft'],['事实修订','facts'],['核查结果','results'],['主动补问','questions'],['医师复核','who']]){
   put(out,'button',title+' ↗').onclick=()=>{$('modal').close();jump(id)}
 }
}
document.addEventListener('keydown',e=>{
 if(simple15()||document.querySelector('dialog[open]')||$('modal').open)return
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('cmd').click();return}
 if(e.key==='Escape'){assessment.close();return}
 if(!visible||!ready||!['ArrowDown','ArrowUp',' '].includes(e.key)||e.composedPath()[0].matches('textarea,input,select,button,a,summary'))return
 e.preventDefault()
 if(e.key===' ')put(modal('就诊原文'),'p',records[index].text,'quote')
 else pick((index+(e.key==='ArrowUp'?-1:1)+records.length)%records.length)
})
if(!playback&&location.protocol.startsWith('http')){
 const plane=$('planeCT'),box=$('viewCT'),ctx=$('axial').getContext('2d')
 let request,buffer,delay
 function paintCT(){
   if(!buffer)return
   const pixels=ctx.createImageData(512,512),data=pixels.data,hu=new Int16Array(buffer,0,262144),mask=new Uint8Array(buffer,524288)
   for(let i=0;i<hu.length;i++){
     const g=(hu[i]+150)*255/400,hot=$('maskCT').checked&&(mask[i>>3]&(128>>(i%8)))
     data[i*4]=hot?255:g;data[i*4+1]=hot?g*.55:g;data[i*4+2]=hot?g*.4:g;data[i*4+3]=255
   }
   ctx.putImageData(pixels,0,0)
 }
 function loadCT(z){
   plane.value=z;request?.abort();clearTimeout(delay)
   buffer=null;ctx.clearRect(0,0,512,512)
   const num=plane.value
   text('sliceCT','读取第 '+num+' 层…')
   delay=setTimeout(async()=>{
     request=new AbortController()
     const signal=request.signal
     try{
       const res=await fetch('/demo-ct/'+num,{signal})
       if(!res.ok)throw Error()
       const bytes=await res.arrayBuffer()
       if(signal.aborted)return
       if(bytes.byteLength!==557056)throw Error()
       buffer=bytes;paintCT();text('sliceCT',num+' / 561')
     }catch{if(!signal.aborted)text('sliceCT','影像暂不可用')}
   },90)
 }
 $('ct').hidden=!host.hasAttribute('data-ct')
 $('ct').onclick=()=>{box.showModal();loadCT(312)}
 $('closeCT').onclick=()=>box.close()
 box.onclose=()=>{clearTimeout(delay);request?.abort()}
 plane.oninput=()=>loadCT(plane.value)
 $('maskCT').onchange=paintCT
 $('prevCT').onclick=()=>loadCT(+plane.value-1)
 $('nextCT').onclick=()=>loadCT(+plane.value+1)
 $('homeCT').onclick=()=>loadCT(312)
}
let reel=[],reelTimer=null,recording=false,reelStart=0
function pauseReel(){
 clearInterval(reelTimer);reelTimer=null
 text('reelPlay',$('reelFrame').hidden?'▶ 回放本次核查':+$('seek').value===reel.length-1?'↻ 重新播放':'▶ 继续回放')
}
function clearReel(){
 $('reel').hidden=$('reelFrame').hidden=true
 pauseReel();reel=[];$('seek').value=0
}
function frameReel(){
 const i=+$('seek').value,frame=reel[i]
 if(!frame)return
 $('reelFrame').hidden=false
 $('seek').style.setProperty('--played',(100*i/Math.max(1,reel.length-1))+'%')
 text('reelTime','回放 · +'+frame.at+'s')
 text('reelText',frame.label)
 text('reelCount',(i+1)+' / '+reel.length)
 $('seek').setAttribute('aria-valuetext',(i+1)+' / '+reel.length+' '+frame.label)
 if(i===reel.length-1)pauseReel()
}
function captureReel(label){
 if(recording)reel.push({at:((performance.now()-reelStart)/1000).toFixed(1),label})
}
$('seek').oninput=()=>{frameReel();pauseReel()}
$('reelPlay').onclick=()=>{
 if(reelTimer!==null)return pauseReel()
 if(+$('seek').value>=reel.length-1)$('seek').value=0
 text('reelPlay','Ⅱ 暂停回放')
 reelTimer=setInterval(()=>{$('seek').stepUp();frameReel()},1500)
 frameReel()
}
let step15=0,taskTimer16=null,rows17=[],cycle17=0
function historySummary17(){
 const d=$('history17')?.closest('details')
 if(d)d.querySelector('summary').textContent='本次处理记录 · '+rows17.length+' 条 · 点击高亮条目查看依据'
}
function historyItem17(list,row){
 const li=put(list,'li','')
 if(!row.target){li.textContent=row.label;return}
 const link=put(li,'button',row.label,'historyLink')
 link.type='button';link.onclick=row.target
}
function log17(line){
 if(!line)return
 const row=typeof line==='string'?{label:line}:line
 rows17.push(row)
 captureReel(row.label)
 text('detail17',row.label)
 const list=$('history17')
 if(list){historyItem17(list,row);historySummary17()}
}
function ruleSource17(c){
 const body=modal(c.id+' · '+c.title)
 put(body,'p',c.msg)
 const ids=new Set(c.refs.map(id=>facts.find(f=>f.id===id)?.record))
 for(const r of records.filter(r=>ids.has(r.id)))put(body,'p',r.id+' · '+r.text,'quote')
 if(c.rx?.length)put(body,'p','拟方 · '+c.rx.join('、'),'quote')
 const lane=c.urgent?'A2':c.id.includes('HDI')||c.id==='D1'?'A3':c.id==='L1'?'A4':null
 if(lane)put(body,'button','查看规则网络 ↗','networkAction').onclick=()=>{$('modal').close();atlas.focusCase(lane)}
}
function collect17(){
 rows17=[];cycle17=0
 log17({label:'已读取 '+records.length+' 条就诊记录 · 快速提取 '+facts.length+' 条候选线索',target:()=>jump('facts')})
 for(const f of facts){
   const row=records.find(r=>r.id===f.record)
   const target=()=>trace17(f)
   log17({label:[f.edited?'人工修订':f.source==='程序'?'快速提取':'已有线索',f.record,row?.date,f.name,f.state,f.subject].filter(Boolean).join(' · '),target})
 }
 for(const c of lastResult.cards){
   log17({label:'规则核查 · '+c.id+' · '+c.title,target:()=>ruleSource17(c)})
 }
 log17({label:'待补问 '+lastResult.pending.length+' 项 · 请由医师确认',target:()=>jump('questions')})
 text('detail17',typeof rows17[0]==='string'?rows17[0]:rows17[0]?.label||'')
}
function show17(){
 if(!rows17.length||!step15)return
 const out=$('output15')
 const d=put(out,'details','')
 put(d,'summary','本次处理记录 · '+rows17.length+' 条 · 点击高亮条目查看依据')
 const list=put(d,'ol','');list.id='orb-history17'
 for(const row of rows17)historyItem17(list,row)
}
function openSource17(f){
 const idx=records.findIndex(r=>r.id===f.record)
 if(idx<0){jump('facts');return}
 const r=records[idx],raw=r.text||''
 text('sourceHead17','病历原文 · '+r.id+(r.date?'　/　'+r.date:''))
 const body=$('sourceBody17');body.replaceChildren()
 if(f.name){
   const meta=document.createElement('div');meta.className='srcMeta'
   meta.textContent=[f.name,f.state,f.source,f.edited?'人工修订':''].filter(Boolean).join(' · ')
   body.append(meta)
 }
 const p=document.createElement('p');p.className='srcQuote'
 const a=f.start,b=f.end
 if(Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&b>a&&b<=raw.length){
   p.append(raw.slice(0,a))
   const mark=document.createElement('mark');mark.textContent=raw.slice(a,b);p.append(mark)
   p.append(raw.slice(b))
 }else p.textContent=raw
 body.append(p)
 $('sourceOpen17').onclick=()=>{
   $('source17').close()
   mode15(false);switch14('left');pick(idx,true)
   const row=rows[idx]
   if(row){row.scrollIntoView({block:'center',behavior:reduce?'auto':'smooth'});row.classList.add('historyTarget');setTimeout(()=>row.classList.remove('historyTarget'),1800)}
 }
 $('source17').showModal()
}
function trace17(f){
 if(!f||!f.record)return
 if(simple15())return openSource17(f)
 locate(f)
}
function invite17(show){
 const invite=$('invite17')
 invite.hidden=!show
 if(show){
   requestAnimationFrame(()=>{
     invite.scrollIntoView({block:'nearest',behavior:reduce?'auto':'smooth'})
     $('stay17').focus({preventScroll:true})
   })
 }
}
field('report').addEventListener('close',()=>{
 if(simple15()&&step15===2&&ready)invite17(true)
})
$('stay17').onclick=()=>{invite17(false);$('next15').focus()}
$('go17').onclick=()=>{invite17(false);mode15(false)}
$('sourceClose17').onclick=()=>$('source17').close()

function task16(label){
 if(!simple15()&&taskTimer16===null)return
 const running=!!label
 $('task16').hidden=!running
 if($('desk22'))$('desk22').disabled=running
 for(const [id] of cases22)$(id).disabled=running
 for(const id of ['next15','back15','switch15','hx20','med20','paste20','aiSort20','combo20','sort20','note15','rx15','ok15','ai16','full15','example15'])$(id).disabled=running
 if(!running){clearInterval(taskTimer16);taskTimer16=null;return}
 text('work16','Guard '+label)
 captureReel('Guard '+label)
 if(taskTimer16===null){
   const start=performance.now()
   const tick=()=>{
     const seconds=Math.floor((performance.now()-start)/1000)
     text('clock16',seconds+'s')
     if(cycle17+1<rows17.length&&seconds>=2&&seconds%2===0){
       cycle17++
       const row=rows17[cycle17]
       text('detail17',typeof row==='string'?row:row.label)
       if(!reduce)$('detail17').animate([{opacity:.25,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:260})
     }
   }
   tick();taskTimer16=setInterval(tick,1000)
 }
}
async function ai16(continueTask=false){
 if((taskTimer16!==null&&!continueTask)||busy||extracting||!ready)return
 collect17()
 render15(1,step15===1)
 task16('正在提取病历线索')
 try{
   const summary=(await live())||'核查未完成 · 请人工复核'
   log17(summary)
   text('msg15',summary)
 }catch{ text('msg15','AI 核查未完成，请人工复核') }
 finally{task16('')}
}
const simple15=()=>host.classList.contains('simple15')
function mode15(on){
 pauseReel()
 host.classList.toggle('simple15',on)
 text('switch15',on?'证据工作台 ↗':'返回核查单')
 if(on){assessment.close();copy15();render15(ready?1:0)}
 else {requestAnimationFrame(()=>layout(mode));if(!ready&&!extracting&&field('ok').checked)parse(false)}
}
const parts20=['note15','hx20','med20']
let mapped20=null
function partition20(raw,labels=[]){
 let idx=0
 const bins=[[],[],[]]
 for(const line of raw.split(/\r?\n/)){
   if(!line.trim())continue
   const slot=/主诉|症状|瘙痒|肿大|黑便|发热/.test(line)?0:
     /用药|服用|方案|现用|西药|保健品|利伐沙班|伊立替康|圣约翰草|taking|treatment/i.test(line)?2:
     /既往|病史|分期|基线|PDAC|胰腺癌|胃炎/i.test(line)?1:0
   bins[labels[idx++]??slot].push(line)
 }
 parts20.forEach((id,i)=>$(id).value=bins[i].join('\n'))
 mapped20=raw
}
function replace20(note,rx,example){
 if(playback||intake012||taskTimer16!==null)return
 if(!note.trim()||rx.length>150){text('msg15','请检查病历，拟方限 150 字');return}
 field('input').value=note;field('input').oninput()
 field('draft').value=rx;field('ok').checked=example
 mapped20=null;copy15();render15(0)
 if(example)$('paste20').value=''
 else text('msg15','已整理 · 请核对四区内容并确认合成资料')
}
function select22(i){
 scan22=null
 if(i>=0&&!playback){
   // Only prefetch deterministic spans for built-in synthetic text, never AI or alerts.
   const text=cases22[i][2]
   const pending=fetch('/api/intake',{method:'POST',headers:{'Content-Type':'application/json','X-Guard':'synthetic'},
     body:JSON.stringify({text,model:false}),signal:AbortSignal.timeout(5000)})
     .then(r=>r.ok?r.json():null).catch(()=>null)
   scan22={text,pending}
 }
 selected22=i
 cases22.forEach(([id],j)=>$(id).setAttribute('aria-pressed',String(i===j)))
 $('hint22').hidden=i<0
 if(i>=0)text('hint22',cases22[i][1]+(playback?' · 本例仅程序核查，无 AI 回放':''))
}
$('cases22').hidden=!!playback&&!playback.publicData
cases22.forEach(([id,hint,note,rx],i)=>{
 $(id).onclick=()=>{
   if(taskTimer16!==null)return
   clear();field('sample').selectedIndex=samples.length-1
   field('input').value=note;field('draft').value=rx;field('ok').checked=true
   $('paste20').value='';mapped20=null;select22(i);copy15();render15(0)
 }
})
$('aiSort20').onclick=async()=>{
 const raw=$('paste20').value
 if(!raw.trim()||playback||intake012||taskTimer16!==null)return
 const rev=epoch
 task16('正在按原文整理四区')
 try{
   const response=await fetch('/api/partition',{method:'POST',headers:{'Content-Type':'application/json','X-Guard':'synthetic'},body:JSON.stringify({text:raw}),signal:AbortSignal.timeout(195000)})
   if(!response.ok)throw Error()
   const {labels}=await response.json()
   task16('')
   if(rev===epoch&&raw===$('paste20').value)sort20(labels)
 }catch{task16('');text('msg15','AI 分区未完成，请核对原文与四格')}
}
$('sort20').onclick=()=>sort20([])
function sort20(labels){
 const notes=[],rx=[],slots=[]
 let i=0
 for(const line of $('paste20').value.split(/\r?\n/)){
   const m=line.match(/^\s*(?:今日|当日|今日中药)?(?:中药)?拟方\s*[:：]\s*(.+)$/)
   if(!line.trim())continue
   const label=labels[i++]
   if(m)rx.push(m[1])
   else {notes.push(line);slots.push(label===3?undefined:label)}
 }
 const raw=notes.join('\n')
 if(!raw.trim()||rx.join('、').length>150){text('msg15','病历不能为空，拟方限 150 字');return}
 replace20(raw,rx.join('、'),false)
 if(labels.length){partition20(raw,slots);text('msg15','AI 已分区 · 请核对原句与拟方')}
}
$('paste20').onpaste=()=>setTimeout(()=>$('sort20').click(),0)
$('task16').onclick=()=>{
 const list=put(modal('本次执行轨迹'),'ol','')
 for(const row of rows17)put(list,'li',row.label)
 if(!rows17.length)put(list,'li',$('work16').textContent)
}
$('task16').onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();$('task16').click()}}
function copy15(){
 if(selected22>=0&&(cases22[selected22][2]!==field('input').value||cases22[selected22][3]!==field('draft').value))select22(-1)
 if(mapped20!==field('input').value)partition20(field('input').value)
 $('import20').hidden=!!playback||!!intake012
 for(const id of parts20)$(id).readOnly=!!playback||!!intake012
 $('rx15').value=field('draft').value;options26()
 $('ok15').checked=field('ok').checked
 $('note15').readOnly=$('rx15').readOnly=!!intake012
 $('full15').parentElement.open=!!intake012
}
function showTiming22(){
 const m=metrics22,node=$('speed22')
 if(!m||!node)return
 node.textContent=(m.high?'优先提醒':'规则首屏')+' · '+(m.firstMs===null?'呈现中':m.firstMs+' ms')+
   (m.live?(m.totalMs===null?'　｜　AI 与资料核查中，可展开依据':'　｜　全程 '+(m.totalMs/1000).toFixed(1)+' s'):
    playback?'　｜　浏览器本地规则':'　｜　仅程序核查')
}
function quote22(parent,r,ids){
 const row=put(parent,'p',r.id+'　','quote'),chars=Array.from(r.text)
 let pos=0
 for(const f of facts.filter(f=>f.record===r.id&&ids.includes(f.id)).sort((a,b)=>a.start-b.start)){
   if(f.start<pos||chars.slice(f.start,f.end).join('')!==f.raw)continue
   row.append(chars.slice(pos,f.start).join(''))
   put(row,'mark',f.raw)
   pos=f.end
 }
 row.append(chars.slice(pos).join(''))
}
function render15(n,refresh=false){
 step15=n
 failurePanel()
 pauseReel();$('reel').hidden=!reel.length||recording||n===2
 invite17(false)
 const out=$('output15'),scroll=$('scroll15'),pos=refresh?scroll.scrollTop:0
 const panels23=new Map()
 if(refresh)for(const card of out.querySelectorAll('.active23')){
   const panel=card.querySelector('.panel23')
   if(!panel.hidden)panels23.set(card.dataset.risk,{title:panel.querySelector('strong')?.textContent,draft:panel.querySelector('input')?.value})
 }
 const expanded=refresh?new Set([...out.querySelectorAll('details[open]')].map(el=>el.dataset.rule)):new Set()
 out.replaceChildren()
 $('form15').hidden=!!n
 $('back15').hidden=!n
 root.querySelectorAll('.steps15 span').forEach((s,i)=>i===n?s.setAttribute('aria-current','step'):s.removeAttribute('aria-current'))
 text('next15',['开始核查 →','继续补问 →','预览核查单 →'][n])
 text('msg15',n===0?'仅限合成病例':n===1?'快速核查 · 需人工复核':'未回答项保留为待核实')
 scroll.scrollTop=pos
 if(!n||!lastResult)return
 const {cards,pending}=lastResult
 const group=(parent,title)=>{const d=put(parent,'details','');put(d,'summary',title);return d}
 const names=c=>[...new Set([...c.refs.map(id=>facts.find(f=>f.id===id)?.name),...(c.rx||[])].filter(Boolean))].join(' × ')
 const priority=c=>c.urgent?0:c.high?0.5:(citations20[c.id]||c.id.startsWith('CN26-'))?0.8:c.id.includes('HDI')?1:2
 const ordered=[...cards].sort((a,b)=>priority(a)-priority(b))
 function card(c,parent){
   const el=put(parent,'div','','item15'+(c.urgent||c.high?' hot15':''))
   put(el,'b',[c.title,names(c)].filter(Boolean).join('　'))
   put(el,'p',c.msg)
   for(const p of c.products||[]){
     const hit=p.items.filter(n=>c.ingredients?.includes(n))
     put(el,'small',p.name+' · '+p.id+' → '+(hit.length?hit.join('、')+' → '+c.title:p.items.join('、')))
   }
   mount23(el,c,panels23.get(c.id))
   const d=group(el,'临床规则与循证证据图谱 ↗')
   d.classList.add('graph23');d.dataset.rule=c.id;d.open=expanded.has(c.id)
   const path=put(d,'div','','path20')
   for(const name of [...new Set([...(c.rx||[]),...c.refs.map(id=>facts.find(f=>f.id===id)?.name)].filter(Boolean))]){
     put(path,'span',name);put(path,'small','→')
   }
   put(path,'span',c.title)
   const src=el.querySelector('.active23')&&citations20[c.rule||c.id]
   if(src){
     if(src.quote)put(d,'mark',src.quote)
     const link=put(d,'a',src.label+' ↗')
     link.href=src.url;link.target='_blank';link.rel='noopener noreferrer'
     put(d,'p','境外参考资料 · 待执业专科复核，不代替内地说明书')
   }
   put(d,'button','展开本条证据图 ↗','networkAction').onclick=()=>{
     field('showMap').click();field('filter').value=c.id;draw()
   }
   put(d,'small','规则编号 · '+c.id)
   const ids=new Set(c.refs.map(id=>facts.find(f=>f.id===id)?.record))
   for(const r of records.filter(r=>ids.has(r.id)))quote22(d,r,c.refs)
   if(c.rx?.length)put(d,'p','拟方 · '+c.rx.join('、'),'quote')
   const lane=c.products?.length?'A3':c.urgent?'A2':c.id.includes('HDI')||c.id==='D1'?'A3':c.id==='L1'?'A4':null
   if(lane)put(d,'button','查看规则网络 ↗','networkAction').onclick=()=>atlas.focusCase(lane)
   else put(d,'button','核查明细 ↗').onclick=()=>ruleSource17(c)
 }
 if(n===1){
   put(out,'h2',cards.length?'本次需要核实的事项':'未发现匹配的提醒')
   put(out,'p',cards.length?'先核对以下线索。有疑问时，展开查看依据。':'未命中规则不代表安全，请核对资料是否完整。')
   put(out,'div','','speed22').id='orb-speed22'
   showTiming22()
   if(cards.length){
     const brief=brief20(cards)
     const lead=put(out,'section','','lead20'+(brief.red?'':' soft'))
     lead.setAttribute('role','status')
     put(lead,'small',brief.red?'优先复核 · 处方前':'人工核对 · 未命中不代表安全')
     put(lead,'b',brief.title)
     brief.steps.forEach((t,i)=>put(lead,'div','0'+(i+1)+'　'+t))
   }
   const labs=facts.filter(x=>x.kind==='检验'&&x.source==='程序'&&x.state!=='排除')
   if(labs.length){
     const lab=group(out,'检验原文 · '+labs.length+' 项，点击核对单位和日期')
     lab.dataset.rule='labs';lab.open=expanded.has('labs')||selected22===3
     const chips=put(lab,'div','','labs22')
     for(const item of labs)put(chips,'span',(records.find(r=>r.id===item.record)?.date||'日期待核')+'　'+item.raw)
     for(const r of records.filter(r=>labs.some(x=>x.record===r.id)))quote22(lab,r,labs.map(x=>x.id))
     put(lab,'small','仅展示记录值，须核对原报告及参考区间。')
   }
   for(const c of ordered)card(c,out)
   const desk=put(out,'button','证据工作台 · 时间线与规则网络 ↗','networkAction')
   desk.id='orb-desk22';desk.disabled=taskTimer16!==null
   desk.onclick=()=>mode15(false)
 }else{
   put(out,'h2','补充确认')
   put(out,'p','可先跳过不确定的问题。修改回答后系统会重新核查。')
   if(intake012)for(const gap of visit012.assess(intake012).gaps)put(out,'p',gap)
   const qs=field('questions')
   for(const child of qs.children){
     const mirror=child.cloneNode(true),original=child.querySelector('select,input'),control=mirror.querySelector('select,input')
     if(control){
       control.removeAttribute('id');control.value=original.value
       control.onchange=()=>{original.value=control.value;original.dispatchEvent(new Event('change'))}
     }
     out.append(mirror)
   }
   put(out,'h3','当前提醒 · '+cards.length)
   for(const c of ordered)put(out,'p',[c.title,names(c)].join('　'))
   const extra=group(out,'填写医师复核意见')
   put(extra,'button','医师复核 ↗').onclick=()=>jump('who')
 }
 show17()
 scroll.scrollTop=pos
}
$('back15').onclick=()=>render15(step15-1)
$('next15').onclick=async()=>{
 if(step15===2)return report()
 if(step15===1)return render15(2)
 if(!field('input').value.trim()||!$('ok15').checked){text('msg15','请填写病历并确认仅使用合成资料');return}
 clear23()
 const useAI=$('ai16').checked
 const timer=metrics22={start:performance.now(),live:useAI,firstMs:null,totalMs:null}
 clearReel();recording=true;reelStart=performance.now()
 try{
   if(!ready){
     rows17=[];cycle17=0;text('detail17','正在读取就诊记录和拟方');task16('正在解析病历并核对规则')
     await parse(false)
   }
   if(!ready){text('msg15',field('state').textContent);return}
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
     if(timer!==metrics22||step15!==1)return
     timer.firstMs=Math.round(performance.now()-timer.start)
     timer.high=!!root.querySelector('.lead20:not(.soft)')
     showTiming22()
   }))
   if(useAI)await ai16(true)
   else {failures=[];collect17();render15(1);await finish23()}
 }finally{
   task16('');recording=false
   if(ready&&metrics22===timer){timer.totalMs=Math.round(performance.now()-timer.start);showTiming22()}
   if(ready&&reel.length){
     $('seek').max=reel.length-1;$('seek').value=0
     $('seek').style.removeProperty('--played')
     $('seek').removeAttribute('aria-valuetext')
     text('reelCount','1 / '+reel.length)
     $('reel').hidden=false
   }else clearReel()
 }
}
for(const id of parts20)$(id).oninput=()=>{
 select22(-1)
 mapped20=parts20.map(k=>$(k).value).filter(Boolean).join('\n')
 field('input').value=mapped20;field('input').oninput()
 field('draft').value=$('rx15').value;$('ok15').checked=false
}
function options26(){
 const box=$('options26')
 box.replaceChildren()
 for(const raw of $('rx15').value.split(/[，,、;；\n]+/)){
   const r=product26(raw)
   if(!r?.options?.length)continue
   put(box,'small',r.raw+' · 仅在包装编号一致时选择，内地和香港产品不可互代')
   if(r.options.some(p=>p.region==='香港'))put(box,'small',db26.credit)
   for(const p of r.options){
     const b=put(box,'button',p.region+' · '+p.id+' '+p.form+' · '+p.holder,'ghost')
     b.type='button'
     b.onclick=()=>{
       const field=$('rx15')
       const next=field.value.split(/([，,、;；\n]+)/).map(t=>t===raw?p.name+' '+p.id:t).join('')
       if(next.length>field.maxLength){put(box,'small','超出长度，请分项核对');return}
       field.value=next;field.oninput()
     }
   }
 }
}
$('rx15').oninput=()=>{options26();if(!playback)select22(-1);field('draft').value=$('rx15').value;field('draft').oninput()}
$('ok15').onchange=()=>{field('ok').checked=$('ok15').checked}
$('example15').onclick=()=>{$('paste20').value='';mapped20=null;clear();field('sample').selectedIndex=0;field('input').value=samples[0];field('draft').value='黄芪、陈皮';field('ok').checked=true;copy15();render15(0)}
$('full15').onclick=()=>visit012.open()
$('switch15').onclick=()=>mode15(!simple15())
if(!playback&&!['#professional','#ontology','#workspace'].includes(location.hash)){
 host.classList.add('simple15');render15(0)
}else {text('switch15','返回核查单');$('switch15').hidden=!!playback}

orbitLanguage(root,host)
layout(0)
return {jump,retrying,findings17(items){
 if(taskTimer16===null)return
 for(const f of items.filter(f=>f.source==='模型')){
   const match=facts.find(x=>x.record===f.record&&x.start===f.start&&x.end===f.end)
   const row=records.find(r=>r.id===f.record)
   const target=()=>row?trace17({record:row.id,start:f.start,end:f.end,name:f.name,state:f.state,source:'模型'}):jump('facts')
   log17({label:[!match?'新增候选':match.state!==f.state?'状态分歧，待核实':'复核线索',f.record,row?.date,f.name,f.state,f.subject].filter(Boolean).join(' · '),target})
 }
},init15:()=>{if(simple15())copy15()},structured15:()=>{if(simple15()){copy15();render15(ready?1:0)}},showAssessment:id=>{if(simple15())mode15(false);assessment.show(id)},reset,start,finish,sync,live,available:()=>ready&&!busy&&!extracting&&!playback}
})()
