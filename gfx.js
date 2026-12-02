'use strict';
/* SYSTEM - visuals only: particles, boot portal, dotted globe, rings orb. No logic. */
var CR = window.CR = window.CR || {};
CR.clamp=function(v,a,b){return v<a?a:v>b?b:v;};
CR.ease=function(t){return t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;};
CR.rgba=function(h,a){var n=parseInt(h.slice(1),16);return 'rgba('+(n>>16&255)+','+(n>>8&255)+','+(n&255)+','+a+')';};

/* gyro rings shape */
(function(){
  function ring(axis,n,r){var v=[];for(var i=0;i<n;i++){var a=i/n*Math.PI*2,c=Math.cos(a)*r,s=Math.sin(a)*r;v.push(axis===0?[0,c,s]:axis===1?[c,0,s]:[c,s,0]);}return v;}
  var v=[],e=[];
  [ring(0,28,1),ring(1,28,.82),ring(2,28,.64)].forEach(function(r){var base=v.length;r.forEach(function(p){v.push(p);});for(var i=0;i<r.length;i++)e.push([base+i,base+(i+1)%r.length]);});
  CR.GYRO={v:v,e:e};
})();
CR.drawWire=function(ctx,sh,cx,cy,r,rx,ry,rz,color,alpha,glow){
  var sx=Math.sin(rx),cxr=Math.cos(rx),sy=Math.sin(ry),cyr=Math.cos(ry),sz=Math.sin(rz),czr=Math.cos(rz);
  var pts=sh.v.map(function(p){
    var x=p[0],y=p[1],z=p[2];
    var y1=y*cxr-z*sx,z1=y*sx+z*cxr;
    var x2=x*cyr+z1*sy,z2=-x*sy+z1*cyr;
    var x3=x2*czr-y1*sz,y3=x2*sz+y1*czr;
    var pr=1.6/(1.6+z2*.5);
    return [cx+x3*r*pr,cy+y3*r*pr,z2];
  });
  ctx.save();ctx.strokeStyle=CR.rgba(color,alpha);ctx.lineWidth=1.6;ctx.shadowColor=color;ctx.shadowBlur=glow||10;ctx.lineCap='round';
  sh.e.forEach(function(ed){
    var a=pts[ed[0]],b=pts[ed[1]];
    var aa=alpha*(.35+.65*Math.max(0,(a[2]+b[2])/2+.5));
    ctx.strokeStyle=CR.rgba(color,aa);
    ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
  });
  ctx.restore();
};

CR.scene=(function(){
  var cv=document.getElementById('scene'),ctx=cv.getContext('2d'),W=0,H=0,dpr=1;
  var parts=[];
  var S={mode:'boot',t:0,session:false,orbScale:.62,orbMorph:0,bootP:0,fx:true};
  function resize(){dpr=Math.min(1.5,window.devicePixelRatio||1);W=window.innerWidth;H=window.innerHeight;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);}
  window.addEventListener('resize',resize);resize();
  for(var i=0;i<80;i++)parts.push({x:Math.random(),y:Math.random(),z:Math.random(),s:Math.random()*.0004+.00008,r:Math.random()*1.6+.4,c:Math.random()<.5?'#67e8f9':'#2dd4bf'});

  function bg(boot){
    var g=ctx.createRadialGradient(W/2,H*.4,10,W/2,H*.4,Math.max(W,H)*.75);
    if(boot){g.addColorStop(0,'#101a19');g.addColorStop(.55,'#080f0f');g.addColorStop(1,'#030607');}
    else{g.addColorStop(0,'#11181d');g.addColorStop(.55,'#0b1014');g.addColorStop(1,'#05080a');}
    ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    ctx.save();ctx.strokeStyle='rgba(45,212,191,.06)';ctx.lineWidth=1;
    var hy=H*.72,n=10;
    for(var i=0;i<=n;i++){var x=W/2+(i-n/2)*W*.28;ctx.beginPath();ctx.moveTo(W/2+(i-n/2)*W*.04,hy);ctx.lineTo(x,H);ctx.stroke();}
    for(var j=0;j<8;j++){var y=hy+Math.pow(j/8,2)*(H-hy);ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
    ctx.restore();
  }
  function dParts(alpha,dt,boot){
    ctx.save();ctx.globalCompositeOperation='lighter';
    for(var i=0;i<parts.length;i++){
      var p=parts[i];p.y-=p.s*dt*(0.4+p.z);if(p.y<-.02){p.y=1.02;p.x=Math.random();}
      var tw=.5+.5*Math.sin(S.t*1.5+i);
      ctx.fillStyle=CR.rgba(p.c,alpha*(.25+.6*p.z)*tw);
      ctx.beginPath();ctx.arc(p.x*W+Math.sin(S.t*.3+i)*8,p.y*H,p.r*(.5+p.z),0,6.2832);ctx.fill();
    }
    ctx.restore();
  }
  function dPortal(cx,cy,R,p,tt){
    ctx.save();ctx.lineCap='round';
    for(var k=0;k<4;k++){
      var pp=CR.clamp(p*1.4-k*.2,0,1);if(pp<=0)continue;
      var rr=R*(1-k*.17);
      ctx.strokeStyle=CR.rgba(k%2?'#67e8f9':'#2dd4bf',.8*pp);ctx.lineWidth=k===0?3:1.6;ctx.shadowColor=k%2?'#67e8f9':'#2dd4bf';ctx.shadowBlur=16;
      ctx.setLineDash(k===2?[8,10]:k===3?[2,8]:[]);
      ctx.beginPath();var st=tt*(.4+k*.2)*(k%2?-1:1);ctx.arc(cx,cy,rr,st,st+6.2832*pp);ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }
  function dGlobe(cx,cy,R,act,alpha){
    ctx.save();ctx.globalAlpha=alpha===undefined?1:alpha;
    var rot=S.t*(act?.55:.22),tilt=.42,ct=Math.cos(tilt),st=Math.sin(tilt);
    var g=ctx.createRadialGradient(cx,cy,R*.1,cx,cy,R*2.1);
    g.addColorStop(0,'rgba(45,212,191,'+(.14+act*.12)+')');g.addColorStop(1,'rgba(45,212,191,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,R*2.1,0,6.2832);ctx.fill();
    ctx.strokeStyle='rgba(45,212,191,'+(.45+act*.25)+')';ctx.lineWidth=1.4;ctx.shadowColor='#2dd4bf';ctx.shadowBlur=10+act*8;
    ctx.beginPath();ctx.arc(cx,cy,R,0,6.2832);ctx.stroke();ctx.shadowBlur=0;
    var step=Math.PI/22,a,x,y,z,y2,z2;
    for(var la=-60;la<=60;la+=30){
      var lat=la*Math.PI/180,r0=Math.cos(lat),y0=Math.sin(lat);
      for(a=0;a<6.2832;a+=step){
        x=r0*Math.cos(a+rot);z=r0*Math.sin(a+rot);y2=y0*ct-z*st;z2=y0*st+z*ct;
        ctx.fillStyle=z2>0?'rgba(160,248,232,.9)':'rgba(45,212,191,.26)';
        ctx.beginPath();ctx.arc(cx+x*R,cy+y2*R,z2>0?1.7:1.1,0,6.2832);ctx.fill();
      }
    }
    for(var lo=0;lo<180;lo+=30){
      var off=lo*Math.PI/180+rot;
      for(a=0;a<6.2832;a+=step){
        x=Math.sin(a)*Math.cos(off);z=Math.sin(a)*Math.sin(off);y=Math.cos(a);
        y2=y*ct-z*st;z2=y*st+z*ct;
        ctx.fillStyle=z2>0?'rgba(160,248,232,.75)':'rgba(45,212,191,.22)';
        ctx.beginPath();ctx.arc(cx+x*R,cy+y2*R,z2>0?1.4:1,0,6.2832);ctx.fill();
      }
    }
    if(act){
      for(var k=0;k<2;k++){
        ctx.strokeStyle='rgba(45,212,191,'+(k?.32:.6)+')';ctx.lineWidth=k?1.4:2.2;ctx.shadowColor='#2dd4bf';ctx.shadowBlur=10;
        ctx.setLineDash(k?[3,9]:[10,14]);
        var sa=S.t*(.5+k*.3)*(k?-1:1);
        ctx.beginPath();ctx.arc(cx,cy,R*(1.18+k*.17),sa,sa+6.2832);ctx.stroke();
      }
      ctx.setLineDash([]);
    }
    ctx.restore();
  }
  function dRings(cx,cy,R,alpha){
    ctx.save();ctx.globalAlpha=alpha===undefined?1:alpha;
    var g=ctx.createRadialGradient(cx,cy,0,cx,cy,R*1.4);
    g.addColorStop(0,'rgba(103,232,249,.4)');g.addColorStop(.45,'rgba(45,212,191,.16)');g.addColorStop(1,'rgba(45,212,191,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,R*1.4,0,6.2832);ctx.fill();
    ctx.strokeStyle='rgba(103,232,249,.15)';ctx.lineWidth=1;
    for(var i=0;i<5;i++){ctx.beginPath();ctx.ellipse(cx,cy,R*(1.12+i*.2),R*(.34+i*.06),0,0,6.2832);ctx.stroke();}
    var cg=ctx.createRadialGradient(cx,cy,0,cx,cy,R*.42);
    cg.addColorStop(0,'rgba(255,255,255,.95)');cg.addColorStop(.35,'rgba(103,232,249,.7)');cg.addColorStop(1,'rgba(103,232,249,0)');
    ctx.fillStyle=cg;ctx.beginPath();ctx.arc(cx,cy,R*.42,0,6.2832);ctx.fill();
    CR.drawWire(ctx,CR.GYRO,cx,cy,R,S.t*.7,S.t*.45,S.t*.3,'#67e8f9',.95,16);
    ctx.restore();
  }

  function frame(now,dt){
    var otgt=S.session?1:.62;S.orbScale+=(otgt-S.orbScale)*Math.min(1,dt*.008);
    var mt=(S.session&&S.orbScale>.95)?1:0;S.orbMorph+=(mt-S.orbMorph)*Math.min(1,dt*.006);
    if(S.mode==='boot'){
      bg(true);if(S.fx!==false)dParts(.9,dt,true);
      var cx=W/2,cy=H*.4,R=Math.min(W,H)*.2;
      var p=S.bootP;
      dPortal(cx,cy,R*2.1,CR.clamp(p*1.6,0,1),S.t);
      if(p>.2)dGlobe(cx,cy,R*.85*CR.clamp((p-.2)/.4,0,1),0,CR.clamp((p-.2)/.5,0,1));
    }else{
      bg(false);if(S.fx!==false)dParts(.9,dt,false);
      var cx=W/2,cy=H*.42,R=Math.min(W,H)*.17;
      var bl=S.orbMorph;
      if(bl<0.99)dGlobe(cx,cy,R*1.35*S.orbScale,S.session?1:0,1-bl);
      if(bl>0.01)dRings(cx,cy,R*1.5*S.orbScale,bl);
    }
  }
  var last=0;
  function loop(now){
    var dt=Math.min(64,now-last||16);last=now;S.t+=dt/1000;
    if(!document.hidden){try{frame(now,dt);}catch(e){}}
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  CR.sceneState=S;
  return S;
})();
