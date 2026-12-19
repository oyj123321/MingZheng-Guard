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
 stageId=id;text('center',label);text('code',code)
 if(paused){rgb=styles[id][3].slice();paint()}
}
function logStep(id,label,detail=''){
 sequence.push({id,label,detail})
 const b=put($('logbook'),'button',label+' '+detail,'event')
 b.onclick=details
 $('logbook').scrollLeft=$('logbook').scrollWidth
}
function stopReplay(){clearTimeout(timer);text('play','▷ 轨迹回放')}
function reset(){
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
 stopReplay();++runId;busy=false;extracting=true
 $('live').disabled=$('play').disabled=true
 text('logbook','');sequence=[]
 const label=model?'Qwen 提取':'程序解析'
 setPhase(model?'extract':'scan',label,playback?'REPLAY':'RUNNING')
 text('liveState',label+'中')
}
function finish(){
 extracting=false
 if(!ready){setPhase('error','解析失败','ERROR');text('liveState',field('state').textContent);return}
 $('live').disabled=!!playback;$('play').disabled=false
}
function sync(result,round){
 stopReplay();++runId;busy=false;lastResult=result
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
 logStep('extract',modelStatus,duration(begin))
 try{
   for(const [stage,label,fn,width] of [['plan','Agent 选工具',current.planOrbit,50],['retrieve','动态检索',current.searchOrbit,78]]){
     const t=performance.now()
     setPhase(stage,label,'RUNNING');text('liveState',label+'中');$('progress').style.width=width+'%'
     let value
     try{value=await fn?.()}catch{}
     if(id!==runId||current!==context)return
     if(value==null)partial=true
     logStep(stage,label,(value==null?'未完成':typeof value==='number'?value+' 条':value)+' · '+duration(t))
     if(stage==='retrieve'&&value!=null)text('ref','检索原文 · '+value+' 条 ↗')
   }
   const urgent=alerts.some(a=>a.urgent)
   setPhase(urgent||partial?'error':'done',urgent?'优先复核':partial?'部分完成':'待复核','REVIEW')
   text('liveState',(partial?'部分完成 · 请人工复核':'执行完成')+' · '+duration(begin))
   $('progress').style.width='100%'
 }finally{
   if(id===runId){busy=false;$('live').disabled=$('play').disabled=false}
 }
}
$('cases').replaceChildren(...Array.from(field('sample').options,o=>o.cloneNode(true)))
$('cases').onchange=()=>{
 field('sample').selectedIndex=$('cases').selectedIndex;load()
 if(!field('input').value)jump('input')
}
$('live').onclick=live
$('play').onclick=()=>{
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
 if(!visible||!ready||!['ArrowDown','ArrowUp',' '].includes(e.key)||e.composedPath()[0].matches('textarea,input,select,button,a,summary'))return
 e.preventDefault()
 if(e.key===' ')put(modal('就诊原文'),'p',records[index].text,'quote')
 else pick((index+(e.key==='ArrowUp'?-1:1)+records.length)%records.length)
})
layout(0)
return {reset,start,finish,sync}
})()
