const $=id=>document.getElementById(id),cases={bike:'林间骑行',jogg:'迎面慢跑',rail:'列车进站',city:'夜间车流'},vs=[$('v1'),$('v2')],num=x=>x.toFixed(2),get=(m,c='mean')=>rows.find(r=>r.mode===m&&r.case===c)
let scene='bike',ref='A',active=false,epoch=0
function show(i){$('frame').textContent=(i+1)+' / 56';$('seek').value=i}
function stop(){active=false;epoch++;vs.forEach(v=>v.pause());$('play').textContent='播放'}
function seek(i){stop();i=Math.min(55,Math.max(0,i));show(i);vs.forEach(v=>v.currentTime=(i+.05)/24)}
async function start(){
 const id=++epoch;active=true;$('play').textContent='暂停'
 try{await Promise.all(vs.map(v=>{v.playbackRate=parseFloat($('rate').value);return v.play()}))}catch{if(id===epoch)stop();return}
 function tick(){if(id!==epoch)return
 const [a,b]=vs
 if(a.ended||b.ended){seek(0);start();return}
 if(!b.seeking&&Math.abs(a.currentTime-b.currentTime)>.045)b.currentTime=a.currentTime
 show(Math.min(55,Math.floor(a.currentTime*24)));requestAnimationFrame(tick)}
 tick()
}
function load(){
 stop();show(0);let mode=$('mode').value
 if(mode===ref)ref='A'
 for(let btn of $('refs').children)btn.classList.toggle('on',btn.dataset.v===ref)
 for(let btn of $('scenes').children)btn.classList.toggle('on',btn.dataset.k===scene)
 vs.forEach((v,i)=>{let m=i?mode:ref;v.src='media/'+scene+m+'.mp4';$(i?'right':'left').textContent=m==='Proxy'?'深度输入':(m==='A'?'A · 全量':m)+'　'+num(get(m,scene).total)+' s'})
 let r=get(mode,scene);$('readout').textContent=cases[scene]+'　·　'+num(r.speed)+'×　·　成像 '+num(r.imaging*100)+'　·　运动 LPIPS '+r.motion.toFixed(3)
 $('mapname').textContent=cases[scene]+'　/　O111'
 $('depth').src='media/'+scene+'Proxy.mp4';start()
}
for(let [k,v] of Object.entries(cases)){
 $('scope').add(new Option(v,k));let b=document.createElement('button');b.textContent=v;b.dataset.k=k;b.onclick=()=>{scene=k;load()};$('scenes').append(b)
}
for(let b of $('refs').children)b.onclick=()=>{ref=b.dataset.v;if(ref==='R111'&&$('mode').value===ref)$('mode').value='O111';load()}
$('prev').onclick=()=>seek(+$('seek').value-1);$('next').onclick=()=>seek(+$('seek').value+1)
$('play').onclick=()=>active?stop():start();$('seek').oninput=e=>seek(+e.target.value)
$('rate').onchange=()=>vs.forEach(v=>v.playbackRate=parseFloat($('rate').value));$('mode').onchange=load
const depth=$('depth')
function position(){let j=+$('latent').value-1;$('lid').textContent=(j+1)+' / 17';depth.currentTime=(Math.min(55,Math.floor(j/5)*17+(j%5)*4)+.1)/24}
function draw(){
 if(depth.readyState<2)return
 for(let k of ['tile','cond','local']){
 let g=$(k).getContext('2d');g.drawImage(depth,0,0,672,384)
 g.fillStyle='rgba(1,18,14,.38)';g.fillRect(0,0,672,384)
 if(k==='tile'){
 for(let j=0;j<6;j++){let x=j%3*224,y=Math.floor(j/3)*192,hi=tiles[scene][Math.floor((+$('latent').value-1)/5)].includes(j)
 g.strokeStyle=hi?'#ffe0a0':'#ffffff88';g.lineWidth=hi?5:2;g.strokeRect(x+3,y+3,218,186)
 if(hi){g.drawImage(depth,x/1.5,y/1.5,224/1.5,128,x+6,y+6,212,180);g.fillStyle='#ffcb78';g.fillRect(x+9,y+9,55,32);g.fillStyle='#171e1d';g.font='bold 19px system-ui';g.fillText('HD',x+20,y+32)}
 }}else{
 g.fillStyle=k==='cond'?'#73fdbbbf':'#ffbf64d9'
 for(let j of masks[scene+'O111_'+k][+$('latent').value-1])g.fillRect((j%42)*16+1,Math.floor(j/42)*16+1,14,14)
 }
 }}
depth.onloadedmetadata=position;depth.onseeked=draw;depth.onloadeddata=draw;$('latent').oninput=position
for(let [m,l] of Object.entries({A:'A 全量',O001:'多分辨率 VAE',O100:'条件筛选',O010:'局部更新',O111:'三项联合'})){
 let r=get(m);$('bars').innerHTML+='<div class=bar>'+l+'<div class=track>'+['encode','dit','decode'].map(k=>'<i class="'+(k==='encode'?'enc':k==='decode'?'dec':'dit')+'" style="width:'+r[k]/get('A').total*100+'%" title="'+k+' '+num(r[k])+' s"></i>').join('')+'</div><span>'+num(r.total)+' s</span><b>'+num(r.speed)+'×</b></div>'
}
function tbl(head,values){return '<table><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+values.map(a=>'<tr class="'+(a[0]==='O111'?'mark':'')+'">'+a.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>'}
function table(){
 let data=rows.filter(x=>x.case===$('scope').value)
 $('table').innerHTML=tbl(['配置','加速比','成像 ↑','美学 ↑','主体 ↑','背景 ↑','LPIPS ↓','运动 LPIPS ↓'],data.filter(x=>['A','P111','O111','R111'].includes(x.mode)).map(r=>[r.mode,num(r.speed)+'×',...[r.imaging,r.aesthetic_quality,r.subject_consistency,r.background_consistency].map(x=>num(x*100)),r.lpips?.toFixed(4)||'—',r.motion?.toFixed(4)||'—']))
 $('all').innerHTML=tbl(['配置','成像 ↑','美学 ↑','主体 ↑','背景 ↑','平滑 ↑','抗闪烁 ↑','动态比例 %'],data.map(r=>[r.mode,...[r.imaging,r.aesthetic_quality,r.subject_consistency,r.background_consistency,r.smooth,r.flicker,r.dynamic_degree].map(x=>num(x*100))]))
}
$('scope').onchange=table
table();load()
