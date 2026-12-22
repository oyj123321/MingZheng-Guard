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
function localSearch(){
 openSearch27('')
}
$('kb').onclick=$('ref').onclick=localSearch
if($('searchBtn27'))$('searchBtn27').onclick=localSearch
function replayFacts(){
 const item=pub.runs[field('sample').selectedIndex]
 if(!item)return
 const event=item.scan.trace.find(t=>t.tool==='model')
 log17('AI 历史回放 · '+item.captured.slice(0,10)+' · 原提取耗时 '+(event.ms/1000).toFixed(1)+' 秒')
 for(const f of item.scan.facts.filter(x=>x.source==='模型')){
   log17({label:['AI 候选',f.record,f.name,f.state].join(' · '),target:()=>trace17(f)})
 }
 log17('AI 历史回放 · '+event.output)
}
