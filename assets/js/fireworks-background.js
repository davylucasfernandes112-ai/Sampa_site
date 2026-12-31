(function(){
"use strict";
if(window.__sampaFireworksBackgroundLoaded)return;
window.__sampaFireworksBackgroundLoaded=true;
var canvas=document.createElement("canvas");
canvas.id="sampa-fireworks-background";canvas.setAttribute("aria-hidden","true");canvas.setAttribute("role","presentation");
var ctx=canvas.getContext("2d",{alpha:true});if(!ctx)return;
document.body.insertBefore(canvas,document.body.firstChild);
var width=0,height=0,dpr=1,lastTime=0,lastLaunch=0,rockets=[],sparks=[],rings=[],running=false,raf=0;
var colors=["#ffe3a0","#fff8e8","#ff5268","#c7ddff","#ffad72"];
function reduced(){return document.documentElement.classList.contains("reduce-motion")||(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches);}
function resize(){dpr=Math.min(window.devicePixelRatio||1,1.5);width=Math.max(1,window.innerWidth);height=Math.max(1,window.innerHeight);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);canvas.style.width=width+"px";canvas.style.height=height+"px";ctx.setTransform(dpr,0,0,dpr,0,0);}
function isLoadingScreen(){var gate=document.querySelector(".access-gate");return !!gate&&!gate.hidden&&getComputedStyle(gate).display!=="none";}
function launch(now,rapid){
 var x=width*(.12+Math.random()*.76),targetY=height*(.12+Math.random()*.38);
 rockets.push({x:x,y:height+8,px:x,py:height+8,vx:(Math.random()-.5)*(rapid?1.8:1.15),vy:-(rapid?11.5+Math.random()*3.2:7.2+Math.random()*2.4),targetY:targetY,color:colors[Math.floor(Math.random()*colors.length)],born:now,trail:[]});
}
function burst(r){
 var loading=isLoadingScreen();var count=loading?42+Math.floor(Math.random()*13):76+Math.floor(Math.random()*35),power=2.15+Math.random()*1.15;
 rings.push({x:r.x,y:r.y,r:5,life:0,max:15,color:r.color});
 for(var i=0;i<count;i++){
  var a=Math.PI*2*i/count+(Math.random()-.5)*.08,speed=(.75+Math.random()*1.35)*power;
  sparks.push({x:r.x,y:r.y,px:r.x,py:r.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,life:0,max:62+Math.random()*34,color:r.color,size:1.35+Math.random()*1.65});
 }
}
function frame(now){
 if(!running)return;if(!lastTime)lastTime=now;
 var dt=Math.min(2,(now-lastTime)/16.67||1);lastTime=now;ctx.clearRect(0,0,width,height);
 var rapid=isLoadingScreen();
 var launchInterval=rapid?900:(width<600?2850:2350);
 var maxRockets=3;
 if(now-lastLaunch>launchInterval&&rockets.length<maxRockets){launch(now,rapid);lastLaunch=now;}
 for(var i=rockets.length-1;i>=0;i--){
  var r=rockets[i];r.px=r.x;r.py=r.y;r.x+=r.vx*dt;r.y+=r.vy*dt;r.vy+=.035*dt;
  r.trail.push({x:r.x,y:r.y});if(r.trail.length>9)r.trail.shift();
  ctx.save();ctx.shadowColor=r.color;ctx.shadowBlur=16;ctx.strokeStyle=r.color;ctx.globalAlpha=.95;ctx.lineWidth=2.5;ctx.beginPath();
  if(r.trail.length){ctx.moveTo(r.trail[0].x,r.trail[0].y);for(var t=1;t<r.trail.length;t++)ctx.lineTo(r.trail[t].x,r.trail[t].y);}
  ctx.stroke();ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(r.x,r.y,2.1,0,Math.PI*2);ctx.fill();ctx.restore();
  if(r.y<=r.targetY||r.vy>=-.5||now-r.born>2200){burst(r);rockets.splice(i,1);}
 }
 for(var j=sparks.length-1;j>=0;j--){
  var p=sparks[j];p.px=p.x;p.py=p.y;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.pow(.985,dt);p.vy=(p.vy+.045*dt)*Math.pow(.992,dt);p.life+=dt;
  var alpha=Math.max(0,1-p.life/p.max);
  ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=p.color;ctx.fillStyle=p.color;ctx.shadowColor=p.color;ctx.shadowBlur=10;ctx.lineWidth=p.size*.85;
  ctx.beginPath();ctx.moveTo(p.px,p.py);ctx.lineTo(p.x,p.y);ctx.stroke();ctx.beginPath();ctx.arc(p.x,p.y,p.size,0,Math.PI*2);ctx.fill();ctx.restore();
  if(p.life>=p.max)sparks.splice(j,1);
 }
 for(var k=rings.length-1;k>=0;k--){
  var ring=rings[k];ring.life+=dt;ring.r+=5.2*dt;
  ctx.save();ctx.globalAlpha=Math.max(0,1-ring.life/ring.max)*.72;ctx.strokeStyle=ring.color;ctx.lineWidth=2;ctx.shadowColor=ring.color;ctx.shadowBlur=15;
  ctx.beginPath();ctx.arc(ring.x,ring.y,ring.r,0,Math.PI*2);ctx.stroke();ctx.restore();
  if(ring.life>=ring.max)rings.splice(k,1);
 }
 if(sparks.length>360)sparks.splice(0,sparks.length-360);
 raf=window.requestAnimationFrame(frame);
}
function start(){if(running||reduced()||document.visibilityState==="hidden")return;running=true;lastTime=0;lastLaunch=performance.now()-(isLoadingScreen()?500:1800);raf=window.requestAnimationFrame(frame);}
function stop(){running=false;if(raf)window.cancelAnimationFrame(raf);raf=0;ctx.clearRect(0,0,width,height);rockets=[];sparks=[];rings=[];}
resize();start();
window.addEventListener("resize",resize,{passive:true});
document.addEventListener("visibilitychange",function(){
 if(document.visibilityState==="hidden")stop();
 else {stop();start();}
});
window.addEventListener("pagehide",stop,{passive:true});
window.addEventListener("pageshow",function(){stop();start();},{passive:true});
var motionObserver=new MutationObserver(function(){if(reduced())stop();else start();});
motionObserver.observe(document.documentElement,{attributes:true,attributeFilter:["class"]});
if(window.matchMedia){var media=window.matchMedia("(prefers-reduced-motion: reduce)");if(media.addEventListener)media.addEventListener("change",function(){if(reduced())stop();else start();});}
})();