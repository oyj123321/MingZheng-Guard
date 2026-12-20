const pub=playback.publicData
const plane=$('planeCT'),box=$('viewCT'),ctx=$('axial').getContext('2d')
let pendingCT=0,delayCT
function pageCT(z){
 plane.value=z
 const num=+plane.value,id=++pendingCT
 clearTimeout(delayCT)
 ctx.clearRect(0,0,512,512)
 text('sliceCT','读取第 '+num+' 层…')
 delayCT=setTimeout(async()=>{
   try{
     const img=new Image()
     img.src='ct/'+num+'.webp'
     await img.decode()
     if(id!==pendingCT)return
     ctx.drawImage(img,0,0)
     if($('maskCT').checked&&pub.masks.includes(num)){
       const mask=new Image()
       mask.src='ct/m'+num+'.webp'
       await mask.decode()
       if(id!==pendingCT)return
       const layer=document.createElement('canvas')
       layer.width=layer.height=512
       const g=layer.getContext('2d')
       g.drawImage(mask,0,0)
       g.globalCompositeOperation='multiply';g.fillStyle='#ff3520';g.fillRect(0,0,512,512)
       ctx.save();ctx.globalCompositeOperation='screen';ctx.drawImage(layer,0,0);ctx.restore()
     }
     text('sliceCT',num+' / 561')
   }catch{if(id===pendingCT)text('sliceCT','本层或标注加载失败')}
 },90)
}
$('ct').hidden=false
$('ct').onclick=()=>{box.showModal();pageCT(312)}
$('closeCT').onclick=()=>box.close()
box.onclose=()=>{pendingCT++;clearTimeout(delayCT)}
plane.oninput=$('maskCT').onchange=()=>pageCT(plane.value)
$('prevCT').onclick=()=>pageCT(+plane.value-1)
$('nextCT').onclick=()=>pageCT(+plane.value+1)
$('homeCT').onclick=()=>pageCT(312)
const kb=pub.kb
const drug=x=>[kb.names[x],x,kb.labels[x]?.brand].filter(Boolean).join(' ')
const corpus=[
 ...pub.rules.filter(r=>r.url).map(r=>[r.title+' · '+r.id,[...r.left,...r.right].join('、')+' · '+r.message,r.source+' · 待复核',r.url]),
 ...kb.rules.map(([a,b,section,role])=>[drug(a)+' × '+drug(b),role+' · 标签提及，需核对原文','DailyMed §'+section+' · v'+kb.labels[a].version,kb.labels[a].url]),
 ...kb.roles.map(([a,b,c])=>[drug(a),b+' · '+c,'FDA · '+kb.table.date,kb.table.url])
]
const norm=x=>x.toLowerCase().replace(/贯叶连翘|贯叶金丝桃/g,'圣约翰草').replace(/[’']/g,'')
function localSearch(){
 const body=modal('医学资料 · 本地检索')
 put(body,'small','按关键词匹配标签、机制和规则草案。未命中不代表安全。来源链接需联网。')
 const query=put(body,'input','')
 query.type='search';query.id='orb-queryLocal';query.placeholder='药名、机制或症状，可用空格组合'
 query.style.cssText='width:100%;margin:14px 0;padding:12px;border-radius:10px;background:#0a1623;color:white;border:1px solid #416277'
 const tools=put(body,'div',''),results=put(body,'div','')
 function run(){
   results.replaceChildren()
   const tokens=norm(query.value).trim().split(/[\s，、×]+/).filter(Boolean)
   const hits=corpus.filter(r=>tokens.every(t=>norm(r.slice(0,3).join(' ')).includes(t)))
   put(results,'p','匹配 '+hits.length+' 条'+(hits.length>30?' · 显示前 30 条，请细化关键词':''))
   for(const [name,description,src,url] of hits.slice(0,30)){
     const row=put(results,'div','','quote')
     put(row,'b',name);put(row,'p',description)
     const link=put(row,'a',src+' ↗')
     link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.style.color='#8fead9'
   }
 }
 for(const word of ['伊立替康 圣约翰草','阿哌沙班','胆道支架','CYP3A']){
   put(tools,'button',word,'ghost').onclick=()=>{query.value=word;run()}
 }
 const known=ready?[...new Set(facts.map(f=>f.name).filter(name=>Object.values(kb.names).includes(name)))]:[]
 for(const name of known.slice(0,4)){
   put(tools,'button','本例 · '+name,'ghost').onclick=()=>{query.value=name;run()}
 }
 query.value=known.slice(0,2).join(' ');query.oninput=run;run();query.focus()
}
const searchButton=put($('form15'),'button','医学资料检索 ↗','networkAction')
searchButton.id='orb-publicSearch'
$('ct').after(searchButton)
searchButton.onclick=$('kb').onclick=$('ref').onclick=localSearch
function replayFacts(){
 const item=pub.runs[field('sample').selectedIndex]
 const event=item.scan.trace.find(t=>t.tool==='model')
 log17('AI 历史回放 · '+item.captured.slice(0,10)+' · 原提取耗时 '+(event.ms/1000).toFixed(1)+' 秒')
 for(const f of item.scan.facts.filter(x=>x.source==='模型')){
   log17({label:['AI 候选',f.record,f.name,f.state].join(' · '),target:()=>trace17(f)})
 }
 log17('AI 历史回放 · '+event.output)
}
