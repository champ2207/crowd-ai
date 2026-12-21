/* Decorative, schematic urban grid: not a geographic or operational map. */
(() => {
 const c=document.getElementById('cityBackground'),ctx=c.getContext('2d'),root=document.documentElement,mq=matchMedia('(prefers-reduced-motion: reduce)');
 let w=0,h=0,dpr=1,x=0,y=0,tx=0,ty=0,t=0,prev=0,frame=0;
 const seeded=i=>{let a=Math.sin(i*127.1+311.7)*43758.5453;return a-Math.floor(a)};
 const nodes=Array.from({length:65},(_,i)=>({x:seeded(i+1),y:seeded(i+100),p:seeded(i+500),speed:.15+seeded(i+67)*.3}));
 function size(){w=innerWidth;h=innerHeight;dpr=Math.min(devicePixelRatio||1,1.5);c.width=w*dpr;c.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)}
 function draw(now){frame=0;if(prev&&now-prev<30&&!mq.matches&&!document.hidden){frame=requestAnimationFrame(draw);return}let dt=Math.min(50,now-prev||16);prev=now;const active=!mq.matches&&!document.hidden&&!document.body.classList.contains('analysis-running');if(active){t+=dt*.001;x+=(tx-x)*.055;y+=(ty-y)*.055}else{x=y=0}root.style.setProperty('--motion-x',((x+1)*50)+'%');root.style.setProperty('--motion-y',((y+1)*50)+'%');root.style.setProperty('--shift-x',(x*15)+'px');root.style.setProperty('--shift-y',(y*11)+'px');
 ctx.clearRect(0,0,w,h);const glow=ctx.createRadialGradient(w*.65+x*65,h*.36+y*45,10,w*.65+x*65,h*.36+y*45,Math.max(w,h)*.68);glow.addColorStop(0,'rgba(10,115,124,.21)');glow.addColorStop(1,'rgba(8,13,24,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
 ctx.save();ctx.translate(x*30,y*25);ctx.strokeStyle='rgba(45,130,147,.18)';ctx.lineWidth=1;const step=70;
 for(let i=-h;i<w+h;i+=step){ctx.beginPath();ctx.moveTo(i,-90);ctx.lineTo(i+h*.6,h+90);ctx.stroke()}
 for(let j=-90;j<h+90;j+=step){ctx.beginPath();ctx.moveTo(-80,j);ctx.lineTo(w+80,j);ctx.stroke()}
 for(let i=0;i<30;i++){let bx=seeded(i+21)*w,by=seeded(i+91)*h;ctx.strokeStyle='rgba(40,141,149,.15)';ctx.strokeRect(bx,by,25+seeded(i+3)*70,18+seeded(i+8)*48)}
 for(let n of nodes){let px=n.x*w+Math.sin(t*n.speed+n.p*8)*15,py=n.y*h+Math.cos(t*n.speed+n.p*6)*12;let a=.15+.4*(1+Math.sin(t*.5+n.p*8))/2;ctx.fillStyle='rgba(0,217,192,'+a+')';ctx.beginPath();ctx.arc(px,py,1.4+n.p*1.4,0,Math.PI*2);ctx.fill()}
 for(let k=0;k<3;k++){let px=[.18,.78,.55][k]*w,py=[.32,.68,.13][k]*h,r=(t*22+k*57)%145;ctx.strokeStyle='rgba(0,217,192,'+(.26*(1-r/145))+')';ctx.beginPath();ctx.arc(px,py,r+10,0,Math.PI*2);ctx.stroke();ctx.strokeStyle='rgba(0,217,192,.10)';ctx.beginPath();ctx.arc(px,py,30,0,Math.PI*2);ctx.stroke()}
 ctx.restore();if(active)frame=requestAnimationFrame(draw);else if(!document.hidden&&!mq.matches) setTimeout(schedule,1000)}
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(draw)};
 document.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||mq.matches)return;tx=(e.clientX/w-.5)*2;ty=(e.clientY/h-.5)*2;schedule()},{passive:true});document.addEventListener('pointerleave',()=>{tx=ty=0});
 window.addEventListener('resize',()=>{size();schedule()});document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule()});mq.addEventListener('change',schedule);size();schedule();
})();
