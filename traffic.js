(()=>{
 const clips=[['A','全量 · 24.45 s','两辆车驶离'],['BOld252','原筛选 25% · 13.00 s','两辆车停在原位'],['BTube252','Motion Tube 25% · 12.80 s','两辆车驶离，后半段未重现']]
 const vs=clips.map(([m,title,caption])=>{
 const div=document.createElement('div')
 div.innerHTML='<b>'+title+'</b><canvas width="504" height="166"></canvas><small>'+caption+'</small>'
 $('road').append(div)
 const v=document.createElement('video');v.muted=true;v.playsInline=true
 v.src='traffic/videos/city'+m+'.mp4';v.preload='auto'
 return [v,div.querySelector('canvas').getContext('2d')]
 })
 let n=0,on=false,seq=0,timer
 function pause(){on=false;clearTimeout(timer);$('toggle').textContent='播放'}
 function draw(x){
 let j=++seq,ready=0,start=performance.now();n=(x+56)%56
 clearTimeout(timer)
 for(let [v] of vs){
 v.onseeked=()=>{
 if(j!==seq||++ready!==3)return
 for(let [a,c] of vs)c.drawImage(a,333,424,504,166,0,0,504,166)
 $('pos5').value=n;$('count5').textContent=(n+1)+' / 56'
 if(on)timer=setTimeout(()=>draw(n+1),Math.max(1,83.33-performance.now()+start))
 }
 v.currentTime=(n+.25)/24
 }
 }
 function start(){on=true;$('toggle').textContent='暂停';draw(n)}
 $('toggle').onclick=()=>on?pause():start()
 $('less').onclick=()=>{pause();draw(n-1)}
 $('more').onclick=()=>{pause();draw(n+1)}
 $('pos5').oninput=e=>{pause();draw(+e.target.value)}
 $('showCity').onclick=()=>{pause();go('Balanced','A','city')}
 Promise.all(vs.map(([v])=>v.readyState>=2?Promise.resolve():new Promise(r=>v.onloadeddata=r))).then(()=>{
 draw(0);new IntersectionObserver(([e])=>{if(e.isIntersecting){stop();start()}else pause()},{threshold:.15}).observe($('road'))
 })
})()
