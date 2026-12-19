// Project a clustered 3D graph into a WebGL point/line layer with a readable text overlay.
function createAtlasRenderer(onSelect){
 const surface=$('atGL'),overlay=$('atLabels'),ctx=overlay.getContext('2d')
 let gl,program,buffer,w,h,dpr,zoom=1,angle=-.16,tilt=.15,drag,selection,hover,activeOnly=false
 let points=[],links=[],frame=0,playing=false
 const palette=['#95b7ff','#70e5d5','#c594ff','#87beff','#8dd6fc','#b2aaff','#f3a7d8','#93e3ce','#95aff9','#fab988']
 function init(){
   try{
     gl=surface.getContext('webgl',{alpha:true,antialias:true})
     if(!gl)return
     program=gl.createProgram()
     for(const [type,src] of [[gl.VERTEX_SHADER,'attribute vec3 point; attribute vec4 tint; varying vec4 color; void main(){gl_Position=vec4(point.xy,0.,1.);gl_PointSize=point.z;color=tint;}'],
       [gl.FRAGMENT_SHADER,'precision mediump float; varying vec4 color; uniform bool dotMode; void main(){float a=1.;if(dotMode){float r=length(gl_PointCoord-.5);a=(1.-smoothstep(.13,.23,r))+.44*(1.-smoothstep(.1,.5,r));} gl_FragColor=vec4(color.rgb,color.a*a); }']]){
       const shader=gl.createShader(type)
       gl.shaderSource(shader,src);gl.compileShader(shader);gl.attachShader(program,shader)
     }
     gl.linkProgram(program)
     if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('shader')
     gl.useProgram(program);buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
     for(const [key,size,offset] of [['point',3,0],['tint',4,12]]){
       const loc=gl.getAttribLocation(program,key)
       gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,28,offset)
     }
     gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
   }catch{gl=null}
 }
 init()
 surface.onwebglcontextlost=e=>{e.preventDefault();gl=null;paint()}
 surface.onwebglcontextrestored=()=>{init();resize()}
 function resize(){
   if(!$('atlas').open)return
   w=overlay.clientWidth;h=overlay.clientHeight;dpr=Math.min(2,devicePixelRatio)
   for(const c of [surface,overlay]){c.width=w*dpr;c.height=h*dpr}
   ctx.setTransform(dpr,0,0,dpr,0,0)
   if(gl)gl.viewport(0,0,surface.width,surface.height)
   paint()
 }
 new ResizeObserver(resize).observe(overlay)
 function load(model,only,selected){
   selection=selected;activeOnly=only;hover=null
   points=model.nodes.filter(n=>!only||n.active)
   const map=new Map(points.map(n=>[n.id,n]))
   links=model.links.filter(e=>!only||e.active).map(e=>({...e,s:map.get(e.a),t:map.get(e.b)})).filter(e=>e.s&&e.t)
   const groups=[...new Set(points.map(n=>n.group))].sort()
   const centers={评估:[0,0],病例:[-.73,-.59],执行:[.07,-.71],文献:[.8,-.58],查证:[.71,.02],临床:[-.83,.02],药物:[.06,.44],
     CYP3A:[-.89,.62],转运体:[.91,.61],CYP2C9:[-.4,.76],CYP2D6:[.39,.77],
     CYP2C19:[-.38,-.29],CYP1A2:[-.52,.23],CYP2B6:[.45,-.23],CYP2C8:[.5,.36]}
   for(const n of points)n.degree=0
   for(const e of links){e.s.degree++;e.t.degree++}
   groups.forEach((group,i)=>{
     const members=points.filter(n=>n.group===group).sort((a,b)=>b.degree-a.degree)
     const theta=i*2.4
     const radius=group==='评估'?0:.41+.41*Math.sqrt(i/groups.length)
     members.forEach((n,j)=>{
       const r=j===0?0:(.13+.21*Math.sqrt(members.length/100))*Math.sqrt(j/members.length)
       n.x=radius*Math.cos(theta)*1.24+r*Math.cos(j*2.4)
       n.y=radius*Math.sin(theta)+r*Math.sin(j*2.4)
       if(centers[group]){
         const [cx,cy]=centers[group]
         n.x=cx+r*Math.cos(j*2.4)
         n.y=cy+r*Math.sin(j*2.4)
       }
       n.z=.19*Math.sin(theta*2)+.16*Math.cos(j*1.7)
       n.color=({评估:'#adc5ff',查证:'#81e8d9',病例:'#ffca87',文献:'#efa7cb'})[group]||palette[(i+2)%palette.length]
       if(n.type==='机制')n.color='#cca5ff'
       if(n.group==='执行')n.color='#ffafca'
       n.hub=!j
     })
   })
   resize()
 }
 const rgb=new Map()
 function vertex(arr,n,size,hex,a){
   if(!rgb.has(hex))rgb.set(hex,[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255))
   arr.push(2*n.u/w-1,1-2*n.v/h,size*dpr,...rgb.get(hex),a)
 }
 function draw(arr,dots){
   if(!arr.length)return
   gl.uniform1i(gl.getUniformLocation(program,'dotMode'),dots?1:0)
   gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.DYNAMIC_DRAW)
   gl.drawArrays(dots?gl.POINTS:gl.LINES,0,arr.length/7)
 }
 function paint(){
   if(!w||!h||!$('atlas').open)return
   ctx.clearRect(0,0,w,h)
   const focus=hover||selection
   const near=new Set([focus])
   const lines=[],dots=[]
   const radius=Math.min(w*.345,h*.395)*zoom*(activeOnly?1.1:1)
   for(const p of points){
     const z=p.x*Math.sin(angle)+p.z*Math.cos(angle)
     p.u=w/2+radius*(p.x*Math.cos(angle)-p.z*Math.sin(angle))
     p.v=h/2+radius*(p.y*Math.cos(tilt)-z*Math.sin(tilt))
   }
   for(const e of links){
     const hot=focus===e.a||focus===e.b
     if(hot){near.add(e.a);near.add(e.b)}
     const color=hot?'#8effed':e.active?'#ffc482':e.s.color
     const a=hot?.94:e.active?.68:focus?.055:.17
     if(gl){
       vertex(lines,e.s,1,color,a);vertex(lines,e.t,1,color,a)
       if(playing&&(hot||e.active)){
         const t=(performance.now()/1500)%1
         vertex(dots,{u:e.s.u+(e.t.u-e.s.u)*t,v:e.s.v+(e.t.v-e.s.v)*t},10,color,1)
       }
     }else{
       ctx.strokeStyle=color;ctx.globalAlpha=a;ctx.beginPath();ctx.moveTo(e.s.u,e.s.v);ctx.lineTo(e.t.u,e.t.v);ctx.stroke()
     }
   }
   for(const p of points){
     const hot=near.has(p.id),size=p.id===focus?32:hot?21:p.hub?23:p.active?17:10
     const a=hot||p.active?1:focus?.4:.83,color=p.id===focus?'#ffffff':p.color
     if(gl)vertex(dots,p,size,color,a)
     else{ctx.globalAlpha=a;ctx.fillStyle=color;ctx.beginPath();ctx.arc(p.u,p.v,size*.2,0,Math.PI*2);ctx.fill()}
   }
   if(gl){gl.clear(gl.COLOR_BUFFER_BIT);draw(lines,false);draw(dots,true)}
   ctx.globalAlpha=1;ctx.font='12px Segoe UI, sans-serif'
   const used=[]
   const rank=p=>p.id===focus?5:near.has(p.id)?4:p.active?3:p.hub?2:zoom>1.5?1:0
   for(const p of [...points].sort((a,b)=>rank(b)-rank(a))){
     if(!rank(p))break
     const title=p.label.length>19?p.label.slice(0,18)+'…':p.label
     const width=ctx.measureText(title).width+12,x=p.u+8+width>w?p.u-9-width:p.u+8,y=p.v
     if(x<0||x+width>w||y<41||y>h-53||used.some(r=>Math.abs(r.y-y)<22&&x<r.x+r.width&&x+width>r.x))continue
     used.push({x,y,width})
     ctx.fillStyle='#0b1322d9';ctx.fillRect(x,y-10,width,20)
     ctx.fillStyle=p.id===focus?'white':p.color;ctx.fillText(title,x+5,y+4)
   }
 }
 function tick(){
   frame=0
   if(playing&&$('atlas').open&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
     paint();frame=requestAnimationFrame(tick)
   }
 }
 function hit(e){
   return points.filter(n=>Math.hypot(n.u-e.offsetX,n.v-e.offsetY)<12).sort((a,b)=>Math.hypot(a.u-e.offsetX,a.v-e.offsetY)-Math.hypot(b.u-e.offsetX,b.v-e.offsetY))[0]?.id
 }
 overlay.onpointerdown=e=>{drag=[e.clientX,e.clientY,angle,tilt];overlay.setPointerCapture(e.pointerId)}
 overlay.onpointermove=e=>{
   if(drag){angle=drag[2]+(e.clientX-drag[0])*.006;tilt=drag[3]+(e.clientY-drag[1])*.006}
   else{hover=hit(e);overlay.style.cursor=hover?'pointer':'grab'}
   paint()
 }
 overlay.onpointerup=e=>{
   if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<5){const id=hit(e);if(id)onSelect(id)}
   drag=null
 }
 overlay.onlostpointercapture=()=>drag=null
 overlay.onpointerleave=()=>{hover=null;paint()}
 overlay.onwheel=e=>{e.preventDefault();zoom=Math.max(.45,Math.min(4,zoom*Math.exp(-e.deltaY*.001)));paint()}
 return {load,highlight(id){selection=id;paint()},play(value){playing=value;if(!frame)tick()},
   fit(){zoom=1;angle=-.16;tilt=.15;paint()}}
}

const atlas=(()=>{
 const panel=$('atlas'),info=$('atInfo'),related=$('atRelated'),data=book.publicRules
 let pending,model,view='all',selection='',renderer,snapshot,activity='',action=''
 const all=()=>model.nodes
 const button=(parent,label,fn)=>{const b=put(parent,'button',label);b.onclick=fn;return b}
 function status(){
   $('atStatus').textContent=[activity,action].filter(Boolean).join('\n')||'拖动旋转　 /　 滚轮缩放　 /　 点击节点查看来源'
   $('atRun').disabled=!orbit.available()
   $('atReplay').disabled=!snapshot||!!pending
 }
 function phase(id,label,code){
   const previous=pending
   pending=code==='RUNNING'?{id:'live:'+id,label,type:'进行中',group:'执行',active:true}:null
   activity=code+'　·　'+label
   if(!panel.open)return
   status()
   if(pending||previous){assemble();draw()}
   if(code.startsWith('REPLAY ·'))renderer.highlight('step:'+(Number(code.split('·')[1])-1))
   else if(code==='RUNNING')renderer.highlight('live:'+id)
   else renderer.highlight(selection)
   renderer.play(code==='RUNNING'||code.startsWith('REPLAY ·'))
 }
 function step(label,detail){
   action=label+'　'+detail
   if(panel.open)status()
 }
 function reset(){
   pending=null;snapshot=null;selection='';activity=action=''
   $('atlasOpen').textContent='规则网络 ↗'
   if(panel.open)panel.close()
 }
 function sync(round){
   snapshot=round;model=null
   $('atlasOpen').textContent='规则网络'+(round.lookup.length?' · '+round.lookup.length+' 条标签查证':'')+' ↗'
   if(panel.open)refresh()
 }
 function list(nodes){
   related.replaceChildren()
   put(related,'small',nodes.length+' 个匹配节点')
   for(const n of nodes)button(related,n.label+'　·　'+n.type,()=>select(n.id))
 }
 function search(){
   const q=$('atSearch').value.trim().toLowerCase()
   if(!q){overview();return}
   selection='';renderer.highlight('')
   info.replaceChildren();put(info,'small','搜索全网 · 含查证草案')
   list(all().filter(n=>[n.id,n.label,n.alias].some(s=>s?.toLowerCase().includes(q))))
 }
 async function excerpt(index,box){
   if(playback){box.textContent='离线版仅保留章号与定位信息。';return}
   try{
     const res=await fetch('/api/atlas/label/'+index,{signal:AbortSignal.timeout(8000)})
     if(!res.ok)throw Error()
     const v=await res.json()
     if(v.sha!==data.labels[data.rules[index][0]].sha)throw Error()
     box.replaceChildren('…'+v.before);put(box,'mark',v.term);box.append(v.after+'…')
   }catch{box.textContent='本地标签快照不可用或校验失败。请核对来源与版本。'}
 }
 function select(id){
   const n=all().find(x=>x.id===id)
   if(!n)return
   if(view==='case'&&!n.active){view='all';draw()}
   selection=id;renderer.highlight(id)
   info.replaceChildren();related.replaceChildren()
   put(info,'small',n.type+'　/　'+id)
   put(info,'h3',n.label)
   if(n.alias)put(info,'small',n.alias)
   if(n.info)put(info,'p',n.info)
   if(n.url){
     const a=put(info,'a','打开来源 ↗');a.href=n.url;a.target='_blank';a.rel='noopener noreferrer'
   }
   if(n.index!=null){
     const h=snapshot?.lookup.find(x=>x.index===n.index)
     if(h?.prompts.length){
       put(info,'small','HL7 PDDI · 情境补查草案')
       for(const q of h.prompts)put(info,'p','· '+q)
     }
     const lab=data.labels[data.rules[n.index][0]]
     put(info,'small',lab.brand+' · '+lab.date+' v'+lab.version+' · '+lab.route.join(', '))
     excerpt(n.index,put(info,'p','定位原文…'))
   }
   const f=facts.find(x=>x.id===n.ref)
   if(f)button(info,'定位病例原句 ↗',()=>{panel.close();locate(f)})
   if(n.type==='核查规则'||n.type==='条件规则')button(info,'查看规则配置 ↗',()=>{panel.close();openKB(id)})
   const neighbors=model.links.filter(e=>e.a===id||e.b===id).sort((a,b)=>Number(b.active)-Number(a.active))
   put(related,'small','直接关系　/　'+neighbors.length)
   for(const e of neighbors){
     const next=e.a===id?e.b:e.a
     const name=all().find(x=>x.id===next).label
     button(related,(e.active?'● ':'')+(e.a===id?'→ ':'← ')+e.role+'　'+name,()=>select(next))
   }
   $('atPanel').scrollTop=0
 }
 function overview(){
   info.replaceChildren();related.replaceChildren()
   selection='';renderer.highlight('')
   const hits=snapshot?.lookup||[]
   put(info,'small',view==='case'?'CASE　/　本轮输入与已执行核查':view==='hits'?'LABELS　/　开放标签索引':'ONTOLOGY　/　全局结构')
   put(info,'h3',view==='hits'?'标签查证规则':view==='case'?'本次证据与核查':'从证据到评估')
   put(info,'p','4 条主规则 · 2 条条件规则\n'+data.rules.length+' 条标签查证 · '+data.roles.length+' 条机制关系')
   put(info,'small','FDA Table 1 · '+data.table.date+'　/　查证草案待专业审核')
   put(info,'p','病例匹配 '+hits.length+' 条标签线索。仅反映记录与拟方中出现的名称，需核对主体、时间、剂型及原文。')
   for(const h of hits)button(info,h.label+'\n'+h.status+' · §'+h.section,()=>select(h.id))
   if(view==='hits')list(all().filter(n=>n.type==='标签查证'))
   else{
     put(related,'small','评估与规则')
     for(const n of all().filter(n=>n.group==='评估'&&(view!=='case'||n.active)))button(related,n.label,()=>select(n.id))
     if(view==='case'&&snapshot){
       put(related,'small','本轮工具记录')
       for(const t of snapshot.trace)put(related,'p',t.id+' · '+t.status+'　'+(t.output||''))
     }
   }
   $('atPanel').scrollTop=0
 }
 function draw(){
   const only=view==='case'
   $('atCounts').textContent=model.nodes.filter(n=>!only||n.active).length+' 节点　/　'+model.links.filter(e=>!only||e.active).length+' 关系'
   for(const key of ['All','Case','Hits'])$('at'+key).classList.toggle('on',view===key.toLowerCase())
   renderer.load(model,only,selection)
 }
 function assemble(){
   model=buildAtlas(book,snapshot?.lookup||[],snapshot?context.patient:null,snapshot)
   if(!pending)return
   model.nodes.push(pending)
   const input=pending.id==='live:extract'?model.nodes.filter(n=>n.type==='原文'):model.nodes.filter(n=>n.type==='执行记录').slice(-1)
   for(const n of input)model.links.push({a:n.id,b:pending.id,role:pending.id==='live:extract'?'提交提取':'执行顺序',active:true})
 }
 function refresh(){
   assemble()
   $('atSearch').value=''
   $('atOmit').replaceChildren()
   for(const f of facts.filter(f=>f.state!=='排除'))put($('atOmit'),'option',f.id+' · '+f.name).value=f.id
   $('atCompare').disabled=!$('atOmit').value
   $('atCase').disabled=!snapshot
   draw();overview();status()
 }
 function open(which='all'){
   view=which
   if(!panel.open)panel.showModal()
   renderer??=createAtlasRenderer(select)
   refresh()
   if(pending)renderer.highlight(pending.id)
   renderer.play(!!pending)
 }
 $('atlasOpen').onclick=()=>open()
 $('atClose').onclick=()=>panel.close()
 panel.onclose=()=>{
   renderer?.play(false)
   if(location.hash==='#ontology')history.replaceState(null,'',location.pathname+location.search)
 }
 $('atFit').onclick=()=>{renderer.fit();open(view)}
 $('atSearch').oninput=search
 for(const key of ['All','Case','Hits'])$('at'+key).onclick=()=>open(key.toLowerCase())
 $('atReplay').onclick=()=>document.getElementById('orbit').shadowRoot.getElementById('orb-play').click()
 $('atRun').onclick=async()=>{
   $('atRun').disabled=true
   try{await orbit.live()}finally{status();renderer.play(false)}
 }
 $('atCompare').onclick=()=>{
   const f=facts.find(x=>x.id===$('atOmit').value)
   if(!f||!snapshot)return
   const subset=facts.filter(x=>x!==f).map(x=>({...x}))
   const timeline=timeline099(records,subset,owners099)
   const result=runAgent(book,subset,draft(),answers)
   const after=publicChecks(data,subset,draft(),timeline)
   const before=snapshot.lookup
   overview()
   const box=put(info,'div','','atDiff')
   info.prepend(box)
   put(box,'strong','仅模拟移除 '+f.id+' · '+f.name)
   put(box,'p','保留补问与拟方，原始图谱和核查单不变。')
   for(const h of before){
     const now=after.find(x=>x.id===h.id)
     if(!now||now.status!==h.status)put(box,'p',h.label+'　'+h.status+' → '+(now?.status||'无此查证线索'))
   }
   for(const [i,[name,value]] of assessments099(timeline,result).entries()){
     const prev=snapshot.assessments[i][1]
     if(prev!==value)put(box,'p',name+'　'+prev+' → '+value)
   }
   if(box.children.length===2)put(box,'p','五项评估摘要与查证状态未变化。')
 }
 return {open,reset,sync,phase,step,ready:status}
})()
