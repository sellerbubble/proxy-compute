const credits={"pony":"Adon Metcalfe · CC BY 2.0","wing":"PDX Aviation - HD(ish) Plane Spotting · CC BY 3.0","surf":"Daniel Peckham · CC BY 3.0","fall":"flowcomm · CC BY 2.0"};
'use strict'
const $=id=>document.getElementById(id),vids=[$('a'),$('b')],depth=$('depth')
let key='bike',left='A',playing=false,epoch=0,userPaused=false
function stop(){epoch++;playing=false;vids.forEach(v=>v.pause());$('play').textContent='播放'}
function show(n){$('pos').value=(n+1)+' / 56';$('seek').value=n}
function seek(n){n=Math.max(0,Math.min(55,n));stop();show(n);vids.forEach(v=>v.currentTime=(n+.15)/24)}
async function play(){
 let e=++epoch;playing=true;$('play').textContent='暂停'
 try{await Promise.all(vids.map(v=>{v.playbackRate=parseFloat($('rate').value);return v.play()}))}catch{if(e===epoch)stop();return}
 function tick(){if(e!==epoch)return
 let [a,b]=vids;if(a.ended||b.ended){seek(0);play();return}
 if(Math.abs(a.currentTime-b.currentTime)>.045&&!b.seeking)b.currentTime=a.currentTime
 show(Math.min(55,Math.floor(a.currentTime*24)));requestAnimationFrame(tick)}
 tick()
}
function position(){
 let j=+$('latent').value-1;$('lid').value=(j+1)+' / 17'
 if(depth.readyState>=1)depth.currentTime=(Math.min(55,Math.floor(j/5)*17+j%5*4)+.2)/24
}
function draw(){
 if(depth.readyState<2)return
 const j=+$('latent').value-1
 for(let id of ['tile','cond','local']){
 let g=$(id).getContext('2d');g.drawImage(depth,0,0,672,384)
 g.fillStyle='#001b16'+(id==='tile'?'88':'5a');g.fillRect(0,0,672,384)
 if(id==='tile'){
 let hi=data[key].tiles[Math.floor(j/5)]
 for(let t=0;t<6;t++){
 let x=t%3*224,y=Math.floor(t/3)*192
 if(t===hi){g.drawImage(depth,x*2/3,y*2/3,224*2/3,128,x,y,224,192);g.fillStyle='#ffcd76';g.fillRect(x+3,y+3,57,36);g.fillStyle='#0b2c24';g.font='bold 22px Arial';g.fillText('HD',x+15,y+29)}
 g.strokeStyle=t===hi?'#ffcd76':'#ffffff99';g.lineWidth=t===hi?6:2;g.strokeRect(x+3,y+3,218,186)
 }
 }else{
 g.fillStyle=id==='cond'?'#80ffbedd':'#ffc95eef'
 for(let i of data[key][id][j])g.fillRect(i%42*16+1,Math.floor(i/42)*16+1,14,14)
 }
 }
}
depth.onloadedmetadata=position;depth.onseeked=draw;depth.onloadeddata=draw
function load(){
 stop();show(0);userPaused=false
 let r=data[key];$('credit').innerHTML=credits[key]?'<a href=sources.html#'+key+'>素材改编 · '+credits[key]+' ↗</a>':''
 for(let b of $('scenes').children)b.classList.toggle('on',b.dataset.id===key)
 $('proxy').classList.toggle('on',left==='Proxy');$('full').classList.toggle('on',left==='A')
 $('la').textContent=left==='Proxy'?'Proxy 输入':'全量　'+r.A.toFixed(2)+' s'
 $('lb').textContent='Balanced　'+r.Balanced.toFixed(2)+' s'
 $('speed').textContent=r.gpu+' · '+(r.A/r.Balanced).toFixed(2)+'×'
 $('mapname').textContent=r.name+' · 选区'
 let proxy=(r.dir==='r4/'?'media/':'r7/')+key+'Proxy.mp4'
 depth.src=proxy
 vids[0].src=left==='Proxy'?proxy:r.dir+key+'A.mp4'
 vids[1].src=r.dir+key+'Balanced.mp4'
 play()
}
for(let id of order){
 const b=document.createElement('button');b.textContent=data[id].name;b.dataset.id=id;b.onclick=()=>{key=id;load()};$('scenes').append(b)
}
$('play').onclick=()=>{userPaused=playing;playing?stop():play()}
$('back').onclick=()=>{userPaused=true;seek(+$('seek').value-1)}
$('next').onclick=()=>{userPaused=true;seek(+$('seek').value+1)}
$('seek').oninput=e=>{userPaused=true;seek(+e.target.value)}
$('rate').onchange=()=>vids.forEach(v=>v.playbackRate=parseFloat($('rate').value))
$('full').onclick=()=>{left='A';load()};$('proxy').onclick=()=>{left='Proxy';load()}
$('latent').oninput=position
load()
new IntersectionObserver(([e])=>{if(!e.isIntersecting)stop();else if(!playing&&!userPaused)play()}).observe($('demo'))
