'use strict'
const $=id=>document.getElementById(id),cases={bike:'林间骑行',jogg:'迎面慢跑',rail:'列车进站',city:'夜间车流'},modes=Object.keys(plan),joint=['A','Balanced','Fast','Turbo','Extreme'],refs={V3:'RV3',T3:'RT3',L4:'RL4',Fast:'RFast'},sets={V:'多分辨率编码',T:'条件筛选',L:'局部更新',J:'联合加速',R:'随机对照'}
const avg=results.mean,fix=(n,d=2)=>n==null?'—':n.toFixed(d),pct=x=>fix(100*x),signed=(n,d=2)=>(n>0?'+':'')+fix(n,d)
const fmt=m=>m==='A'?'A · 全量':m==='Proxy'?'深度输入':m
const family=m=>joint.includes(m)?'J':m[0],vids=[$('a'),$('b')]
let scene='bike',playing=false,epoch=0,selected='V'
for(let k of ['lead','jointNote','randomNote'])$(k).textContent=notes[k]
function stop(){epoch++;playing=false;vids.forEach(v=>v.pause());$('play').textContent='播放'}
function show(n){$('pos').textContent=(n+1)+' / 56';$('seek').value=n}
function seek(n){n=Math.max(0,Math.min(55,n));stop();show(n);vids.forEach(v=>v.currentTime=(n+.05)/24)}
async function play(){
 let e=++epoch;playing=true;$('play').textContent='暂停'
 try{await Promise.all(vids.map(v=>{v.playbackRate=parseFloat($('rate').value);return v.play()}))}catch{if(e===epoch)stop();return}
 function tick(){if(e!==epoch)return
 let [a,b]=vids;if(a.ended||b.ended){seek(0);play();return}
 if(Math.abs(a.currentTime-b.currentTime)>.045&&!b.seeking)b.currentTime=a.currentTime
 show(Math.min(55,Math.floor(a.currentTime*24)));requestAnimationFrame(tick)}
 tick()
}
function btn(parent,k,text,fn){let b=document.createElement('button');b.textContent=text;b.dataset.k=k;b.onclick=fn;$(parent).append(b)}
function mark(id,k){for(let b of $(id).children)b.classList.toggle('on',b.dataset.k===k)}
function load(){
 stop();show(0)
 const m=$('method').value
 if(m===$('ref').value)$('ref').value=m==='A'?'Proxy':'A'
 $('cityBack').hidden=scene!=='city';mark('scenes',scene);mark('quick',m)
 vids.forEach((v,i)=>{
 let id=i?m:$('ref').value
 v.src=(id==='Proxy'?'media/':'r4/')+scene+id+'.mp4'
 $(i?'lb':'la').textContent=fmt(id)+(id==='Proxy'?'':'　'+fix(results[scene][id].total)+' s')
 })
 let r=results[scene][m],q=avg[m]
 $('info').textContent=cases[scene]+'　·　'+fix(r.speed)+'×　·　成像 '+pct(r.imaging)+'　·　LPIPS '+fix(r.lpips,4)
 $('kpis').innerHTML=[[fix(q.speed)+'×',m+' 平均加速比'],[fix(avg.A.total)+' → '+fix(q.total)+' s','56 帧分段总耗时'],[pct(avg.A.imaging)+' → '+pct(q.imaging),'VBench 成像质量']].map(([v,t])=>'<div><b>'+v+'</b>'+t+'</div>').join('')
 play()
}
function go(m,left='A',c='mean'){if(c!=='mean')scene=c;$('method').value=m;$('ref').value=left;load();$('demo').scrollIntoView({block:'start'})}
$('ref').add(new Option('深度输入','Proxy'))
for(let m of modes)for(let s of ['ref','method'])$(s).add(new Option(fmt(m),m))
for(let id of ['scope','fullscope'])for(let [k,v] of Object.entries({mean:'四例平均',...cases}))$(id).add(new Option(v,k))
for(let [k,v] of Object.entries(cases))if(k!=='city')btn('scenes',k,v,()=>{scene=k;load()})
for(let m of joint.slice(1))btn('quick',m,m,()=>{$('method').value=m;$('ref').value='A';load()})
$('play').onclick=()=>playing?stop():play();$('back').onclick=()=>seek(+$('seek').value-1);$('next').onclick=()=>seek(+$('seek').value+1);$('seek').oninput=e=>seek(+e.target.value)
$('rate').onchange=()=>vids.forEach(v=>v.playbackRate=parseFloat($('rate').value))
$('ref').onchange=$('method').onchange=load
for(let m of joint){
 let r=avg[m],el=document.createElement('div');el.className='bar'
 el.innerHTML=fmt(m)+'<div class=track>'+['encode','dit','decode'].map(k=>'<i class="'+(k==='encode'?'enc':k==='decode'?'dec':'dit')+'" style="width:'+r[k]/Math.max(...joint.map(t=>avg[t].total))*100+'%" title="'+k+' '+fix(r[k])+' s"></i>').join('')+'</div><span>'+fix(r.total)+' s</span><b>'+fix(r.speed)+'×</b>'
 el.onclick=()=>go(m);$('bars').append(el)
 btn('choices',m,fmt(m),()=>budget(m))
}
const vae={A:'全量',V2:'672×384 + 1/6',V3:'448×256 + 1/6',RV3:'448×256 + 随机 1/6',V4:'448×256',V5:'336×192'}
function budget(m){
 mark('choices',m);let [v,n,l,e]=plan[m],r=avg[m]
 $('target').innerHTML='<h3>'+fix(r.speed)+'×　·　'+fix(r.total)+' 秒　<span class=badge>实测</span></h3><p>'+vae[v]+'　/　每潜帧 '+n+' 个条件位置　/　成像 '+pct(r.imaging)+'　/　运动 LPIPS '+fix(r.motion,4)+'</p>'
 $('steps').innerHTML=[1008,l,l,e].map((v,i)=>'<div>Step '+(i+1)+' · '+fix(v/10.08).replace(/\.00$/,'')+'%<span><i style="width:'+v/10.08+'%"></i></span></div>').join('')
}
const colors={J:'#006d51',V:'#ce7614',T:'#2f78b0',L:'#985290',R:'#758582'},axes={imaging:'成像质量 ↑',aesthetic_quality:'美学质量 ↑',motion:'运动 LPIPS ↓',lpips:'全图 LPIPS ↓',subject_consistency:'主体一致性 ↑',background_consistency:'背景一致性 ↑'}
for(let [k,v] of Object.entries(axes))$('metric').add(new Option(v,k))
$('key').innerHTML=Object.keys(colors).map(k=>'<span><i style="background:'+colors[k]+'"></i>'+sets[k]+'</span>').join('')
function scatter(){
 let k=$('metric').value,lower=['motion','lpips'].includes(k),value=m=>lower?(avg[m][k]??0):avg[m][k]*100
 let max=Math.ceil(Math.max(...modes.map(m=>avg[m].speed))*10+1)/10
 let vals=modes.map(value),range=Math.max(...vals)-Math.min(...vals),minY=Math.min(...vals)-.1*range,maxY=Math.max(...vals)+.1*range
 let html='<svg viewBox="0 0 1010 350" aria-label="不同配置的加速比和质量散点图">'
 for(let i=0;i<=5;i++){
 let y=20+i*54,x=76+i*174
 html+='<path stroke="#dce7e1" d="M76 '+y+'H946"/><text x="65" y="'+(y+5)+'" text-anchor="end">'+fix(maxY-(maxY-minY)*i/5,lower?3:2)+'</text><text x="'+x+'" y="314" text-anchor="middle">'+fix(.9+(max-.9)*i/5)+'×</text>'
 }
 html+='<text x="512" y="343" text-anchor="middle">四例平均加速比 →</text>'
 for(let m of [...modes.filter(m=>!joint.includes(m)),...joint]){
 let x=76+870*(avg[m].speed-.9)/(max-.9),y=20+270*(maxY-value(m))/(maxY-minY),label=m+'　'+fix(avg[m].speed)+'×　'+axes[k]+' '+fix(value(m),lower?4:2)
 html+='<g class="dot" tabindex="0" data-id="'+m+'" aria-label="'+label+'"><title>'+label+'</title><circle cx="'+x+'" cy="'+y+'" r="'+(joint.includes(m)?7:5.5)+'" fill="'+colors[family(m)]+'" stroke="white"/>'+(joint.includes(m)?'<text x="'+x+'" y="'+(y-12)+'" text-anchor="middle" font-weight="bold">'+m+'</text>':'')+'</g>'
 }
 $('plot').innerHTML=html+'</svg>'
 $('plotnote').textContent='悬停查看配置，选择圆点播放视频。'+(lower?'全量 A 的自身偏差按 0 标示。':'纵轴为百分制，范围随指标变化。')
 for(let g of $('plot').querySelectorAll('g')){g.onclick=()=>go(g.dataset.id);g.onmouseenter=g.onfocus=()=>{$('plotnote').textContent=g.getAttribute('aria-label')};g.onkeydown=e=>{if(e.key==='Enter')g.onclick()}}
}
$('metric').onchange=scatter
function table(id,headers,body,fn){
 $(id).innerHTML='<table><thead><tr>'+headers.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+body.map(row=>'<tr class="'+(row[0]===notes.feature?'mark':'')+'">'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
 $(id).querySelectorAll('tbody tr').forEach((tr,i)=>tr.onclick=()=>fn(body[i][0]))
}
for(let [k,title] of Object.entries(sets))btn('groups',k,title,()=>{selected=k;part()})
for(let [i,k] of ['V','T','L'].entries()){
 let m=['V4','T3','L4'][i],r=avg[m]
 let el=document.createElement('article')
 el.innerHTML='<small>0'+(i+1)+'　/　'+m+'</small><h3>'+sets[k]+'</h3><p>'+notes[k]+'</p><b>'+fix(r.speed)+'×</b><small>'+fix(r.total)+' s　·　成像 '+pct(r.imaging)+'</small>'
 $('cards').append(el)
}
function part(){
 mark('groups',selected);let c=$('scope').value,d=results[c]
 table('part',['配置','编码尺寸与补块','条件数','四步更新 %','编码 s','DiT s','解码 s','合计 s','加速','成像 ↑','运动 LPIPS ↓'],modes.filter(m=>m==='A'||family(m)===selected).map(m=>{
 let r=d[m],pc=x=>fix(x/10.08,2).replace(/\.00$/,'')
 return [m,vae[r.vae],r.tokens,[1008,r.mid,r.mid,r.end].map(pc).join(' / '),...[r.encode,r.dit,r.decode,r.total].map(x=>fix(x)),fix(r.speed)+'×',pct(r.imaging),fix(r.motion,4)]
 }),m=>go(m,'A',c))
 $('hint').textContent=notes[selected+'hint']
}
function full(){
 let c=$('fullscope').value
 table('matrix',['配置','秒','加速','成像 ↑','美学 ↑','主体 ↑','背景 ↑','平滑 ↑','抗闪烁 ↑','动态 %','LPIPS ↓','运动 ↓','PSNR ↑','SSIM ↑'],modes.map(m=>{
 let r=results[c][m]
 return [m,fix(r.total),fix(r.speed)+'×',...[r.imaging,r.aesthetic_quality,r.subject_consistency,r.background_consistency,r.smooth,r.flicker,r.dynamic_degree].map(pct),fix(r.lpips,4),fix(r.motion,4),fix(r.psnr),fix(r.ssim,4)]
 }),m=>go(m,'A',c))
}
table('pairs',['引导','随机','加速对比','成像 Δ','美学 Δ','全图 LPIPS Δ','运动 LPIPS Δ','运动偏差更小'],Object.entries(refs).map(([m,r])=>{
 const a=avg[m],b=avg[r]
 return [m,r,fix(a.speed)+'× / '+fix(b.speed)+'×',signed(100*(a.imaging-b.imaging)),signed(100*(a.aesthetic_quality-b.aesthetic_quality)),signed(a.lpips-b.lpips,4),signed(a.motion-b.motion,4),Object.keys(cases).filter(c=>results[c][m].motion<results[c][r].motion).length+' / 4']
}),m=>go(m,refs[m]))
$('scope').onchange=part;$('fullscope').onchange=full
$('method').value=notes.feature;$('ref').value='A'
part();full();scatter();budget(notes.feature);load()

