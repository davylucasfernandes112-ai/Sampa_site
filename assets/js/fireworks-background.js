(function(){
  "use strict";
  if(window.__sampaFireworksBackgroundLoaded)return;
  window.__sampaFireworksBackgroundLoaded=true;
  var canvas=document.createElement("canvas");
  canvas.id="sampa-fireworks-background";
  canvas.setAttribute("aria-hidden","true");
  canvas.setAttribute("role","presentation");
  var ctx=canvas.getContext("2d",{alpha:true});
  if(!ctx)return;
  document.body.insertBefore(canvas,document.body.firstChild);
  var width=0,height=0,dpr=1,lastTime=0,lastLaunch=0,rockets=[],sparks=[],running=false,raf=0;
  var colors=["#e9c77e","#e8e9ef","#d94b5d","#b9c8dc","#f2a66d"];
  function reduced(){return document.documentElement.classList.contains("reduce-motion")||(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches);}
  function resize(){
    dpr=Math.min(window.devicePixelRatio||1,1.5);
    width=Math.max(1,window.innerWidth);height=Math.max(1,window.innerHeight);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    canvas.style.width=width+"px";canvas.style.height=height+"px";
    ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  function launch(now){
    var x=width*(.13+Math.random()*.74),targetY=height*(.14+Math.random()*.42);
    rockets.push({x:x,y:height+8,px:x,py:height+8,vx:(Math.random()-.5)*.7,vy:-(5.1+Math.random()*2.1),targetY:targetY,color:colors[Math.floor(Math.random()*colors.length)],born:now});
  }
  function burst(r,now){
    var count=34+Math.floor(Math.random()*17),power=1.25+Math.random()*.9;
    for(var i=0;i<count;i++){
      var a=Math.PI*2*i/count+(Math.random()-.5)*.12,speed=(.65+Math.random()*.9)*power;
      sparks.push({x:r.x,y:r.y,px:r.x,py:r.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,life:0,max:48+Math.random()*25, color:r.color,size:.8+Math.random()*1.45});
    }
  }
  function frame(now){
    if(!running)return;
    if(!lastTime)lastTime=now;
    var dt=Math.min(2,(now-lastTime)/16.67||1);lastTime=now;
    ctx.clearRect(0,0,width,height);
    if(now-lastLaunch>(width<600?3900:3000)&&rockets.length<2){launch(now);lastLaunch=now;}
    for(var i=rockets.length-1;i>=0;i--){
      var r=rockets[i];r.px=r.x;r.py=r.y;r.x+=r.vx*dt;r.y+=r.vy*dt;r.vy+=.035*dt;
      ctx.beginPath();ctx.moveTo(r.px,r.py);ctx.lineTo(r.x,r.y);ctx.strokeStyle=r.color;ctx.globalAlpha=.7;ctx.lineWidth=1.5;ctx.stroke();
      if(r.y<=r.targetY||r.vy>=-.5||now-r.born>2200){burst(r,now);rockets.splice(i,1);}
    }
    for(var j=sparks.length-1;j>=0;j--){
      var p=sparks[j];p.px=p.x;p.py=p.y;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.pow(.985,dt);p.vy=(p.vy+.045*dt)*Math.pow(.992,dt);p.life+=dt;
      var alpha=Math.max(0,1-p.life/p.max);
      ctx.globalAlpha=alpha*.85;ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.size,0,Math.PI*2);ctx.fill();
      if(p.life>=p.max)sparks.splice(j,1);
    }
    ctx.globalAlpha=1;
    if(sparks.length>180){sparks.splice(0,sparks.length-180);}
    raf=window.requestAnimationFrame(frame);
  }
  function start(){
    if(running||reduced()||document.visibilityState==="hidden")return;
    running=true;lastTime=0;lastLaunch=performance.now()-1800;raf=window.requestAnimationFrame(frame);
  }
  function stop(){
    running=false;if(raf)window.cancelAnimationFrame(raf);raf=0;
    ctx.clearRect(0,0,width,height);rockets=[];sparks=[];
  }
  resize();start();
  window.addEventListener("resize",resize,{passive:true});
  document.addEventListener("visibilitychange",function(){if(document.visibilityState==="hidden")stop();else start();});
  var motionObserver=new MutationObserver(function(){if(reduced())stop();else start();});
  motionObserver.observe(document.documentElement,{attributes:true,attributeFilter:["class"]});
  if(window.matchMedia){
    var media=window.matchMedia("(prefers-reduced-motion: reduce)");
    if(media.addEventListener)media.addEventListener("change",function(){if(reduced())stop();else start();});
  }
})();