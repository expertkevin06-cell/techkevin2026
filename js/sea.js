"use strict";
var Sea=(function(){
  var DEF={speed:1,amp:1,density:1,glow:.75,depth:.6,hue:198,foam:.5,drift:.6,quality:1};
  var cfg=Object.assign({},DEF,Store.read(CONFIG.K.sea,{}));
  var cv,ctx,W=0,H=0,dpr=1,raf=0,t=0,running=false,lines=[];
  var reduce=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function build(){
    var n=Math.round(26*cfg.density);lines=[];
    for(var i=0;i<n;i++)lines.push({y:i/n,amp:6+Math.random()*22,len:.6+Math.random()*1.6,
      ph:Math.random()*Math.PI*2,sp:.4+Math.random()*1.1,w:.6+Math.random()*2.2,a:.06+Math.random()*.2});
  }
  function resize(){
    if(!cv)return;
    dpr=Math.min(window.devicePixelRatio||1,cfg.quality>=1?2:1.25);
    W=cv.clientWidth||window.innerWidth;H=cv.clientHeight||window.innerHeight;
    cv.width=Math.max(1,Math.round(W*dpr));cv.height=Math.max(1,Math.round(H*dpr));
    ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  function frame(){
    if(!running)return;
    t+=0.006*cfg.speed*(reduce?0.25:1);
    var hue=cfg.hue;
    var g=ctx.createLinearGradient(0,0,W*.35,H);
    g.addColorStop(0,"hsl("+hue+" 62% "+(7+cfg.depth*5)+"%)");
    g.addColorStop(.45,"hsl("+(hue+8)+" 58% "+(11+cfg.depth*7)+"%)");
    g.addColorStop(1,"hsl("+(hue-14)+" 66% "+(5+cfg.depth*3)+"%)");
    ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    var beams=Math.max(1,Math.round(5*cfg.density));
    for(var i=0;i<beams;i++){
      var x=((i/beams)*W+Math.sin(t*.5+i)*70*cfg.drift+t*26*cfg.drift)%(W+300)-150;
      var rg=ctx.createLinearGradient(x,0,x+180,H);
      rg.addColorStop(0,"hsla("+(hue+16)+" 92% 62% "+(.05*cfg.glow)+")");
      rg.addColorStop(.5,"hsla("+(hue+30)+" 96% 70% "+(.11*cfg.glow)+")");
      rg.addColorStop(1,"hsla(0 0% 0% 0)");
      ctx.fillStyle=rg;
      ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+150,0);ctx.lineTo(x+330,H);ctx.lineTo(x+90,H);ctx.closePath();ctx.fill();
    }
    ctx.lineCap="round";
    lines.forEach(function(L,i){
      var y0=L.y*H+Math.sin(t*L.sp+L.ph)*L.amp*cfg.amp;
      ctx.beginPath();
      for(var x=-20;x<=W+20;x+=14){
        var y=y0+Math.sin((x/W)*Math.PI*2*L.len+t*L.sp*1.7+L.ph)*L.amp*cfg.amp+Math.sin((x/W)*Math.PI*6+t*2.2)*3*cfg.amp;
        if(x===-20)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      var hueL=hue+(i%3===0?26:i%3===1?-10:8);
      ctx.strokeStyle="hsla("+hueL+" 94% "+(58+(i%4)*6)+"% "+(L.a*(0.5+cfg.glow))+")";
      ctx.lineWidth=L.w*(0.7+cfg.amp*0.5);
      ctx.stroke();
    });
    if(cfg.foam>0.02){
      var n=Math.round(70*cfg.foam*cfg.density);
      for(var j=0;j<n;j++){
        var px=((j*97+t*40*(1+j%5))%(W+40))-20;
        var py=(H*0.12+((j*53)%Math.max(1,Math.round(H*0.86))))+Math.sin(t*1.4+j)*10*cfg.amp;
        var r=(0.6+(j%4)*0.5)*cfg.foam*1.6;
        ctx.fillStyle="hsla("+(hue+34)+" 100% 88% "+(.05+.12*cfg.foam)+")";
        ctx.beginPath();ctx.arc(px,py,r,0,6.283);ctx.fill();
      }
    }
    var v=ctx.createRadialGradient(W*.5,H*.42,Math.min(W,H)*.18,W*.5,H*.5,Math.max(W,H)*.78);
    v.addColorStop(0,"rgba(0,0,0,0)");v.addColorStop(1,"rgba(2,8,16,"+(.45+cfg.depth*.35)+")");
    ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
    raf=requestAnimationFrame(frame);
  }
  function start(){
    cv=document.getElementById("sea");if(!cv)return;
    ctx=cv.getContext("2d",{alpha:false});if(!ctx)return;
    build();resize();
    if(!running){running=true;raf=requestAnimationFrame(frame);}
    window.addEventListener("resize",resize);
    document.addEventListener("visibilitychange",function(){
      if(document.hidden){running=false;cancelAnimationFrame(raf);}
      else if(!running){running=true;raf=requestAnimationFrame(frame);}
    });
  }
  function set(k,v){cfg[k]=v;Store.write(CONFIG.K.sea,cfg);if(k==="density"||k==="quality"){build();resize();}}
  function reset(){cfg=Object.assign({},DEF);Store.write(CONFIG.K.sea,cfg);build();resize();}
  function random(){
    cfg={speed:.5+Math.random()*1.6,amp:.5+Math.random()*1.6,density:.6+Math.random()*1.4,
      glow:.4+Math.random()*.8,depth:.3+Math.random()*.7,hue:170+Math.random()*70,
      foam:.2+Math.random()*.8,drift:.2+Math.random()*1.2,quality:1};
    Store.write(CONFIG.K.sea,cfg);build();resize();
  }
  function exportPNG(){
    if(!cv)return;
    var a=document.createElement("a");a.href=cv.toDataURL("image/png");a.download="techkevin2026-fond-marin.png";
    document.body.appendChild(a);a.click();setTimeout(function(){a.remove();},400);
  }
  return {start:start,set:set,reset:reset,random:random,exportPNG:exportPNG,get:function(){return Object.assign({},cfg);},DEF:DEF};
})();
