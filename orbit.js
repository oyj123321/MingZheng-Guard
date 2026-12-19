const orbit=(()=>{
const host=document.getElementById('orbit'),root=host.attachShadow({mode:'open'})
root.append(document.getElementById('orbitTemplate').content.cloneNode(true))
const $=id=>root.getElementById('orb-'+id), field=id=>document.getElementById(id)
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
let visible=true
new IntersectionObserver(([e])=>visible=e.isIntersecting).observe(host)
const icons=['M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z','M5 5V19M10 6H21M10 12H17M10 18H19','M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15','M5 4h14v16H5zM8 8h8M8 12h8M8 16h5','M3 12a9 9 0 1 0 2-6M3 2v6h6']
icons.forEach((path,i)=>{let b=document.createElement('button');b.title=['证据网络','就诊时间轴','医学资料','核查摘要','完整工作台'][i];b.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"><path d="'+path+'"/></svg>';b.onclick=()=>[()=>layout(0),()=>layout(1),reference,report,()=>field('workspace').scrollIntoView()][i]();root.querySelector('nav').append(b)})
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
   if(id==='A1'){
     for(const x of therapy099(t))fact(x.id,x.owner+' · '+x.date)
     item(mid,'治疗时间轴 · 汇总','按记录日期整理治疗线索，排除已确认为家属的记录。日期不代表实际给药。')
   }
   if(id==='A5'){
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
 return {reset,sync,close}
}
const assessment=assessmentView()

let index=0, lastResult, busy=false, sequence=[], runId=0, extracting=false
const text=(id,value)=>$(id).textContent=value
function jump(id){field(id).scrollIntoView({block:'center'})}
function report(){if(ready)field('preview').click();else jump('input')}
function reference(){
 const pane=document.querySelector('.rag010')
 if(pane){pane.open=true;pane.scrollIntoView({block:'center'})}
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
 if(pane){pane.open=true;pane.scrollIntoView({block:'center'})}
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
     put(pin,'b',rows[page+i].title);pin.dataset.note='就诊记录'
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
function stopReplay(){clearTimeout(timer);text('play','▷ 轨迹回放')}
function reset(){
 assessment.reset()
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
 stopReplay();++runId;busy=false;lastResult=result
 assessment.sync(result,round)
 text('atlas','规则网络'+(round.lookup.length?' · '+round.lookup.length+' 条查证':'')+' ↗')
 $('cases').selectedIndex=field('sample').selectedIndex
 $('report').disabled=$('trace').disabled=false
 $('live').disabled=!!playback||extracting;$('play').disabled=extracting
 rows.length=0;text('list','')
 records.forEach((r,i)=>{
   const row=put($('list'),'button','','record')
   row.title=facts.filter(f=>f.record===r.id).map(f=>f.name).join(' · ')||'就诊原文'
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
 text('guide',urgent?.title||'点击节点查看原文 · 下方进入完整工作台')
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
async function live(){
 if(!ready||busy||extracting||playback)return
 if(!field('ok').checked){jump('ok');return}
 const before=epoch,begin=performance.now()
 $('progress').style.width='12%'
 const duration=t=>((performance.now()-t)/1000).toFixed(1)+'s'
 await parse(true)
 if(epoch!==before+1||!ready)return
 const id=++runId,current=context
 busy=true;$('live').disabled=$('play').disabled=true
 let partial=!modelStatus.includes('模型候选')
 $('liveState').textContent=modelStatus+' · '+duration(begin)
 try{
   for(const [stage,label,fn,width] of [['plan','Agent 选工具',current.planOrbit,50],['retrieve','动态检索',current.searchOrbit,78]]){
     const t=performance.now()
     setPhase(stage,label,'RUNNING');text('liveState',label+'中');$('progress').style.width=width+'%'
     let value
     try{value=await fn?.()}catch{}
     if(id!==runId||current!==context)return
     if(value==null)partial=true
     const event={id:stage==='plan'?'AGENT':'RAG',tool:label,status:value==null?'未完成':'完成',refs:[],
       output:value==null?'转人工核验':String(value),ms:Math.round(performance.now()-t)}
     const latest=runs.at(-1)
     latest.trace.push(event)
     field('runCount').textContent='第 '+revision+' 次核查 · '+latest.trace.length+' 步'
     atlas.sync(latest)
     if(field('round').selectedIndex===0)showTrace()
     logStep(stage,label,(value==null?'未完成':typeof value==='number'?value+' 条':value)+' · '+duration(t))
     if(stage==='retrieve'&&value!=null)text('ref','检索原文 · '+value+' 条 ↗')
   }
   const urgent=alerts.some(a=>a.urgent)
   setPhase(urgent||partial?'error':'done',urgent?'优先复核':partial?'部分完成':'待复核','REVIEW')
   text('liveState',(partial?'部分完成 · 请人工复核':'执行完成')+' · '+duration(begin))
   $('progress').style.width='100%'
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
$('desk').onclick=()=>field('workspace').scrollIntoView()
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
 for(const [title,id] of [['完整工作台','workspace'],['编辑病历','input'],['今日拟方','draft'],['事实修订','facts'],['核查结果','results'],['主动补问','questions'],['医师复核','who']]){
   put(out,'button',title+' ↗').onclick=()=>{$('modal').close();jump(id)}
 }
}
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||$('modal').open)return
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('cmd').click();return}
 if(e.key==='Escape'){assessment.close();return}
 if(!visible||!ready||!['ArrowDown','ArrowUp',' '].includes(e.key)||e.composedPath()[0].matches('textarea,input,select,button,a,summary'))return
 e.preventDefault()
 if(e.key===' ')put(modal('就诊原文'),'p',records[index].text,'quote')
 else pick((index+(e.key==='ArrowUp'?-1:1)+records.length)%records.length)
})
layout(0)
return {reset,start,finish,sync,live,available:()=>ready&&!busy&&!extracting&&!playback}
})()
