const $=id=>document.getElementById(id),f=x=>x==null?'—':x.toFixed(2),all=Object.keys(rows),classes={ok:'双车驶离',some:'部分驶离',bad:'基本静止',odd:'异常变化'}
const names={Old:'原筛选',Grid:'均匀',Rand1:'随机 1',Rand2:'随机 2',Rand3:'随机 3',Rel:'相对运动',Res:'时间残差',Tube:'运动轨迹',Box:'手工诊断'}
const recipes={Old:'一半预算分给空间锚点，剩余按深度帧差和结构边缘选取。',Grid:'重复 2 × 4 点阵，每个单元按固定次序保留 1 至 6 个位置。',Rand1:'每个时间位置独立打乱，三组随机掩码在不同预算下复用各自的顺序。',Rel:'帧间深度变化除以邻域平均变化加 1，使微弱的局部变化更突出。',Res:'移除单帧深度中位数后，以整段的逐像素时间中位数为背景，按偏差分配条件。',Tube:'按背景波动归一化时间残差，叠加邻域时空最大值和全段峰值，保留运动经过的区域。',Box:'强制保留车道的 3 × 25 个网格位置，再从其余区域补齐。使用了场景先验，仅作诊断。'}
$('recipes').innerHTML=Object.entries(recipes).map(([k,t])=>'<p><b>'+names[k]+'</b>　'+t+'</p>').join('')+'<p>三种新运动方法都预留均匀锚点，数量为预算的四分之一，最多 126 个。轨迹方法没有调用目标检测器。</p>'
for(const id of ['lead','finding','jointText','limits'])$(id).textContent=notes[id]
function title(m){if(m==='A')return 'A · 完整计算';let r=rows[m];return (r.vae==='V3'?'联合 · ':'')+names[r.kind]+'　'+r.pct+'%'}
function cell(m){let r=rows[m];return '<td data-m="'+m+'" class="'+r.state+'">'+classes[r.state]+'<small>'+f(r.total)+' s　'+f(r.speed)+'×</small></td>'}
function grid(id,ks,counts,b){$(id).innerHTML='<table><tr><th>条件保留率</th>'+counts.map(c=>'<th>'+c/10.08+'%</th>').join('')+'</tr>'+ks.map(k=>'<tr><td>'+names[k]+'</td>'+counts.map(c=>cell(b+k+c)).join('')+'</tr>').join('')+'</table>'}
grid('grid',Object.keys(names),[126,252,378,504,756],'')
grid('jointGrid',['Old','Grid','Rel','Res','Tube','Box'],[126,252],'B')
document.querySelector('.legend').innerHTML=Object.keys(classes).map(k=>'<span class="'+k+'">'+classes[k]+'</span>').join('')
const cols={mode:'配置',state:'车辆表现',total:'合计 s',speed:'加速 ×',enc:'编码',dit:'去噪',dec:'解码',map:'含选区 s',imaging:'成像',aesthetic_quality:'美学',smooth:'平滑',flicker:'抗闪烁',subject_consistency:'主体',background_consistency:'背景',dynamic_degree:'动态',lpips:'LPIPS',motion:'运动 LPIPS',roi:'起点覆盖 /72'}
let sort='mode',asc=1
function table(){
 let keys=all.filter(k=>!$('filter').value||k==='A'||($('filter').value==='joint')===(rows[k].vae==='V3'))
 if(sort!='mode')keys.sort((a,b)=>asc*(sort==='state'?rows[a].state.localeCompare(rows[b].state):rows[a][sort]-rows[b][sort]))
 function format(m,k){let v=rows[m][k];if(k==='mode')return title(m);if(k==='state')return '<span class="pill '+v+'">'+classes[v]+'</span>';if(v==null)return '—';return Object.keys(cols).slice(8,14).includes(k)?f(v*100):v.toFixed(['lpips','motion','map'].includes(k)?4:['roi','dynamic_degree'].includes(k)?0:2)}
 $('table').innerHTML='<table><thead><tr>'+Object.entries(cols).map(([k,v])=>'<th data-sort="'+k+'">'+v+(k===sort?(asc>0?' ↑':' ↓'):'')+'</th>').join('')+'</tr></thead><tbody>'+keys.map(m=>'<tr data-m="'+m+'">'+Object.keys(cols).map(k=>'<td>'+format(m,k)+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
}
table();$('filter').onchange=table
let frame=0,playing=false,pending=false,epoch=0,handles=[]
function video(){let v=document.createElement('video');v.muted=true;v.preload='auto';v.playsInline=true;return v}
let vids=[video(),video(),video()]
const options=all.map(m=>'<option value="'+m+'">'+title(m)+'</option>').join('')
for(let i=0;i<2;i++){
 $('pair').insertAdjacentHTML('beforeend','<article><div class=line><select aria-label="对照 '+i+'" id="sel'+i+'">'+options+'</select><a id="file'+i+'">MP4 ↗</a></div><canvas id="full'+i+'" width=1344 height=768></canvas><canvas id="zoom'+i+'" width=920 height=212></canvas><canvas id="plot'+i+'" width=780 height=74></canvas><p id="desc'+i+'"></p></article>')
 $('masks').insertAdjacentHTML('beforeend','<div><b id="label'+i+'"></b><canvas id="mask'+i+'" width=672 height=384></canvas></div>')
 $('sel'+i).onchange=()=>load($('sel0').value,$('sel1').value)
}
function draw(){
 $('frame').value=String(frame+1).padStart(2,'0')+' / 56';$('time').value=frame
 for(let i=0;i<2;i++){
  let m=$('sel'+i).value,r=rows[m],ctx=id=>$(id+i).getContext('2d'),v=vids[i],c=ctx('full')
  c.drawImage(v,0,0);c.strokeStyle='#ffcb61';c.lineWidth=3;c.strokeRect(340,451,460,106);c.strokeStyle='#66fff4';c.lineWidth=2;c.strokeRect(384,480,192,64)
  ctx('zoom').drawImage(v,340,451,460,106,0,0,920,212)
  c=ctx('plot');c.clearRect(0,0,780,74);c.beginPath()
  r.light.forEach((n,j)=>c.lineTo(4+j*14,70-Math.min(n,400)*.16))
  c.strokeStyle='#95ddcd';c.lineWidth=2;c.stroke()
  c.fillStyle='#ffcd62';c.fillRect(3+frame*14,0,3,74)
  c=ctx('mask');c.drawImage(vids[2],0,0,672,384)
  let t=Math.floor(frame/17)*5+Math.floor(frame%17*(frame>=51?2/5:5/17))
  c.fillStyle='#ffce6280'
  for(let k=0;k<1008;k++)if(m==='A'||(handles[i].charCodeAt(t*126+(k>>3))&(1<<(k%8))))c.fillRect(k%42*16,Math.floor(k/42)*16,15,15);c.strokeStyle='#66fff4';c.lineWidth=2;c.strokeRect(192,240,96,32)
 }
}
let timer,request=0
function pause(){playing=false;clearTimeout(timer);$('play').textContent='播放'}
function step(n){
 clearTimeout(timer);let id=++request,st=performance.now();frame=(n+56)%56
 let count=0
 function done(){if(id!==request||++count!==3)return;draw();if(playing)timer=setTimeout(()=>step(frame+1),Math.max(0,1000/24/Number($('speed').value)-performance.now()+st))}
 for(let v of vids){v.onseeked=done;v.currentTime=(frame+.25)/24}
}
function play(){if(pending)return;playing=true;$('play').textContent='暂停';step(frame)}
async function load(a,b){
 let gen=++epoch;pause();pending=true;request++
 let ready=[a,b,'Proxy'].map((m,i)=>{
 let v=vids[i],file='videos/city'+m+'.mp4'
 if(i<2){let r=rows[m];$('sel'+i).value=m;$('file'+i).href=file;$('label'+i).textContent=title(m)
 $('desc'+i).innerHTML='<span class="pill '+r.state+'">'+classes[r.state]+'</span>　'+f(r.total)+' s　'+f(r.speed)+'×　'+m+'　起点 '+r.roi+'/72'
 handles[i]=atob(r.mask||'')}
 v.onseeked=null
 if(v.getAttribute('src')===file&&v.readyState>=2)return Promise.resolve()
 return new Promise((ok,bad)=>{v.onloadeddata=ok;v.onerror=()=>bad(file);v.src=file})
 })
 await Promise.all(ready);if(gen!==epoch)return
 pending=false;frame=0;play()
}
function manual(n){if(!pending){pause();step(n)}}
$('play').onclick=()=>playing?pause():play()
$('time').oninput=e=>manual(+e.target.value)
$('next').onclick=()=>manual(frame+1);$('prev').onclick=()=>manual(frame-1)
$('swap').onclick=()=>load($('sel1').value,$('sel0').value)
document.addEventListener('keydown',e=>{if(['SELECT','INPUT'].includes(e.target.tagName))return;if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();manual(frame+(e.key==='ArrowLeft'?-1:1))}})
for(let [name,a,b] of notes.presets){let el=document.createElement('button');el.textContent=name;el.onclick=()=>load(a,b);$('presets').append(el)}
document.onclick=e=>{let t=e.target.closest('[data-sort]');if(t){asc=t.dataset.sort===sort?-asc:1;sort=t.dataset.sort;table()}let x=e.target.closest('[data-m]');if(x){load('A',x.dataset.m);$('viewer').scrollIntoView()}}
load('A',notes.feature)
