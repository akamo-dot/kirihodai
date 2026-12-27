"use strict";
// Photo coordinates remain stable across DPR changes and rotation.
function makeSuite(t,images,host){
 const cv=$("mat"),g=cv.getContext("2d"),photo=images[t.background],cores=images[t.extra[0]],
   id=t.id.slice(6),arena=$("arena"),call=$("suiteCall"),end=$("suiteEnd");
 const materials=["glass","metal","glass","paper","ceramic","paper","wet","wood","cloth"];
 const original=t.items.map(([mat,...v],i)=>{
   const [x,y,u,w]=v;
   const P=v.length===4?[[x,y],[u,y],[u,w],[x,w]]:Array.from({length:v.length/2},(_,n)=>v.slice(2*n,2*n+2));
   const [a,b]=cen(P);
   return {i,mat,P,a,b,x:a,y:b,r:0,gen:0,edges:[],vx:0,vy:0,spin:0,wait:0,age:0}
 });
 let pieces,fx,clock,phase,age,count,done,callTime,ken=host.ken,sword=host.effect,
   pid=null,last,trail,marks,stroke,seen,k,air,finishAt,special,stamp,scored;
 const bind=(type,fn)=>cv.addEventListener(type,fn,{signal:host.signal});
 function resize(){
   const w=arena.clientWidth,h=arena.clientHeight;if(!w||!h)return;
   const width=Math.min(w,(h-Math.min(105,h*.18))/1.5);
   k=Math.min(1.4,width*devicePixelRatio/1024);
   cv.width=Math.round(1024*k);cv.height=Math.round(1536*k);
   cv.style.cssText="width:"+width+"px;height:"+width*1.5+"px;top:"+(-Math.min(52,h*.06))+"px;left:0";
 }
 function reset(){
   blades.beamOff();pid=null;pieces=original.slice();fx=[];clock=age=count=air=0;
   stamp=-1;done=new Set();marks=[];trail=[];phase="idle";callTime=-5;finishAt=Infinity;special=null;
   end.hidden=call.hidden=true;host.startSwings();$("read").textContent="0 太刀";
 }
 const stars=()=>"あかん度　"+"★".repeat(t.stars)+"☆".repeat(5-t.stars);
 function finish(){
   if(phase==="end")return;
   pid=null;blades.beamOff();call.hidden=true;phase="end";
   end.querySelector("small").textContent=t.name+"　"+count+" 太刀";
   end.querySelector("h2").textContent=done.has(0)?"切ったらあかん！":"試し斬り";
   end.querySelector("p").textContent=done.has(0)?stars():"主役は無事";
   end.hidden=false
 }
 function local(q,[x,y]){
   const c=Math.cos(q.r),s=Math.sin(q.r);
   return [q.a+(x-q.x)*c+(y-q.y)*s,q.b+(y-q.y)*c-(x-q.x)*s]
 }
 function section(q,A,Z){
   const [x,y]=local(q,A),[u,v]=local(q,Z),d=hyp(u-x,v-y);if(d<.1)return;
   const nx=(y-v)/d,ny=(u-x)/d,ps=split(q.P,x,y,nx,ny);
   if(ps.some(p=>area(p)<(q.gen?290:115)))return;
   const ends=ps[0].filter(([a,b])=>Math.abs((a-x)*nx+(b-y)*ny)<.01);
   if(ends.length<2)return;
   const along=ends.map(([a,b])=>(a-x)*ny-(b-y)*nx);
   if(Math.min(...along)>d+2||Math.max(...along)<-2)return;
   return {ps,ends,nx,ny}
 }
 function child(q,P,j,h){
   const [a,b]=cen(P),c=Math.cos(q.r),s=Math.sin(q.r),dir=j?-1:1;
   return {...q,P,a,b,x:q.x+c*(a-q.a)-s*(b-q.b),y:q.y+s*(a-q.a)+c*(b-q.b),
    sleep:false,gen:q.gen+1,age:0,wait:0,edges:[...q.edges.slice(-4),h.ends],
    vx:q.vx*.32+dir*(h.nx*162+62),vy:-140+dir*h.ny*143,spin:dir*rnd(.38,1.8),hot:sword==="beam"}
 }
 function prop(n,x,y,size,vx,vy){
   const P=Array.from({length:16},(_,i)=>[x+size*.46*Math.cos(TAU*i/16),y+size*.46*Math.sin(TAU*i/16)]);
   pieces.push({...original[0],P,a:x,b:y,x,y,vx,vy,spin:vx/92,gen:1,mat:[8,8,4,0][n],sprite:n,size})
 }
 function shatter(pair,n,power){
   for(let i=0;i<n;i++){
     pair.sort((a,b)=>area(b.P)-area(a.P));
     const q=pair.shift(),a=rnd(0,TAU),nx=Math.sin(a),ny=Math.cos(a);
     const h=section(q,[q.x-2000*nx,q.y-2000*ny],[q.x+2000*nx,q.y+2000*ny]);
     if(!h){pair.push(q);break}
     h.ps.forEach((P,j)=>{
       const p=child(q,P,j,h);p.gen=1;p.edges=[h.ends];
       p.vx=(p.x-512)*power+rnd(-300,300);p.vy=rnd(-790,50);p.spin*=4;pair.push(p)
     })
   }
   return pair
 }
 function hero(pair){
   callTime=clock;call.innerHTML="切ったらあかん！<span>"+stars()+"</span>";call.hidden=false;
   if(id==="tv"){
     for(const [j,q] of pair.entries()){
       const sign=j?-1:1;q.vx=sign*149;q.vy=sign*92;q.spin=0;q.screen=true;
     }
   }
   if(id==="garage"){
     nz("lowpass",4700,184,1,.37,.85);
     for(const j of [-1,1]){
       prop(0,512+j*247,914,204,j*350,-316);
       prop(1,512+j*98,615,244,j*121,-394)
     }
   }
   if(id==="treasure"){
     shatter(pair,30,1.25);
     for(let j=0;j<11;j++)osc("sine",rnd(900,3800),rnd(530,1120),.09,.085,rnd(.03,.39))
   }
   if(id==="staff"){
     shatter(pair,38,.83);
     for(const p of pair){p.paper=true;p.vy=rnd(-920,-210);p.spin*=.42}
     for(let i=0;i<75;i++)fx.push({x:rnd(310,771),y:rnd(580,958),vx:rnd(-600,600),vy:rnd(-1240,-320),r:rnd(0,6),w:rnd(12,44)});
     for(let j=0;j<6;j++)nz("bandpass",rnd(2200,4300),870,.87,.23,.23,j*.062)
   }
   if(id==="moving"){
     const choices=[[2,2,2],[3],[0],[2,3]],index=any([0,1,2,3].filter(i=>i!==makeSuite.lastBox));
     makeSuite.lastBox=index;
     const contents=choices[index];
     contents.forEach((n,i)=>{
       const j=i-(contents.length-1)/2;
       prop(n,512+j*82,775,contents.length>1?170:293,j*310+rnd(-61,61),rnd(-1180,-952))
     });
     osc("triangle",316,85,.22,.34)
   }
   if(id==="museum"){
     special=clock+.46;
     shatter(pair,23,.94);
     for(const p of pair)p.wait=.46
   }
   if(id==="wedding"){
     const tiers=[];
     for(const q of pair){
       let P=q.P;
       for(const [index,y] of [483,644,786,980].entries()){
         const [below,top]=split(P,0,y,0,1);P=below;
         if(area(top)<10)continue;
         const sign=index%2?-1:1,[a,b]=cen(top);
         tiers.push({...q,P:top,x:a,y:b,a,b,vx:sign*364+q.vx*.42,vy:-25,spin:sign*.52,
           wait:index*.186,tier:true,edges:[...q.edges,[[256,y],[764,y]]]})
       }
     }
     for(let j=0;j<4;j++)nz("lowpass",1190,140,1,.23,.46,j*.186);
     return tiers
   }
   return pair
 }
 function strike(A,Z){
   let hit=false;
   for(const q of pieces.slice()){
     if(seen.has(q)||q.wait>0||q.gen>=7||pieces.length>=100&&q.gen)continue;
     const h=section(q,A,Z);if(!h)continue;
     const first=!done.has(q.i);done.add(q.i);
     let pair=h.ps.map((P,j)=>child(q,P,j,h));
     if(first&&!q.i)pair=hero(pair);
     pieces.splice(pieces.indexOf(q),1,...pair);pair.forEach(p=>seen.add(p));
     if(clock-stamp>.056&&!(id==="museum"&&special)){
       stamp=clock;targetImpact({photo:{sound:materials[q.mat]}});
       if(sword==="beam")blades.sizzle(.25,.22);
     }
     hit=true
   }
   if(hit){
     if(!scored){host.noteSwing(A,Z);$("read").textContent=++count+" 太刀";scored=true}
     feedback.emit("cut",sword,Z[0]-A[0],Z[1]-A[1]);
     if(done.size===original.length)finishAt=clock+1.65;
   }
 }
 function sweep(A,Z){
   const lines=sword==="claw"?clawLines(A,Z,32):[[A,Z]];
   for(const [a,b] of lines){
     if(sword==="claw")seen.clear();
     if(ken){
       if(marks.length<60&&pieces.some(q=>section(q,a,b))){marks.push([a,b,stroke]);edgeSound(sword)}
     }else strike(a,b);
     trail.push([a,b,clock])
   }
 }
 function point(e){return canvasPoint(cv,e,k)}
 function move(e){
   if(pid!==e.pointerId||phase!=="cut")return;
   const z=point(e),dx=z[0]-last[0],dy=z[1]-last[1],len=hyp(dx,dy);
   if(len<5)return;
   if(sword==="beam")blades.move(false,len*22);
   if(stroke.dx*dx+stroke.dy*dy<0){seen.clear();scored=false;stroke={}}
   stroke.dx=dx;stroke.dy=dy;sweep(last,z);last=z
 }
 function lift(e){
   if(pid===null||e&&pid!==e.pointerId)return;
   if(e&&e.type==="pointerup")move(e);
   pid=null;blades.beamOff();age=0;
   if(ken&&marks.length){phase="beat";blades.sheathe()}else phase="idle"
 }
 bind("pointerdown",e=>{
   if(phase!=="idle"||pathA.freeze)return;
   audio();cv.setPointerCapture(e.pointerId);pid=e.pointerId;last=point(e);age=0;phase="cut";
   host.beginSwing();seen=new Set();scored=false;stroke={};marks=[];
   if(sword==="beam"){blades.beamOn();blades.move(true,0)}else if(ken)blades.ready()
 });
 bind("pointermove",move);for(const e of ["pointerup","pointercancel","lostpointercapture"])bind(e,lift);
 function step(dt){
   if(phase==="end")return;
   clock+=dt;age+=dt;
   if(phase==="cut"&&ken&&age>=3)lift();
   if(phase==="beat"&&age>=.45){
     feedback.emit("release",sword);let prior;
     for(const [a,b,key] of marks){if(sword==="claw")seen.clear();if(prior!==key){seen.clear();scored=false;prior=key}strike(a,b)}
     phase="idle";marks=[]
   }
   if(clock>=finishAt&&phase==="idle")finish();
   if(clock-callTime>1.28)call.hidden=true;
   trail=trail.filter(l=>clock-l[2]<.135);
   if(clock>=air&&!document.hidden&&!mute&&!special){
     air=clock+1.5;nz("bandpass",t.air,t.air*.88,1.8,2.1,.054,0,false,.51)
   }
   for(const f of fx){
     f.vx*=Math.exp(-1.65*dt);f.vy=Math.min(317,f.vy+dt*1150);f.r+=dt*7;
     if(f.y<1420){f.x+=dt*(f.vx+Math.sin(f.r)*93);f.y+=dt*f.vy}
   }
   if(id==="museum"&&special&&clock>=special){
      special=null;targetImpact({photo:{sound:"ceramic"}});
      for(let i=0;i<8;i++){const hz=rnd(900,3800);osc("sine",hz,hz*.98,.31,.092,rnd(.025,.32),true)}
   }

   for(const q of pieces){
     if(!q.gen||q.sleep)continue;
     if(q.sprite===0&&q.gen===1){
       q.spin=q.vx/94;
       if(q.x<94||q.x>930){q.x=clamp(q.x,94,930);q.vx*=-.78}
       if(q.y>1300)q.vx*=Math.exp(-1.2*dt)
     }
     if(q.wait>0){q.wait-=dt;continue}
     q.age+=dt;
     if(q.tier&&q.age<.24){q.x+=q.vx*dt;q.r+=q.spin*dt*.22;continue}
     if(q.screen&&q.age<.54){q.x+=q.vx*dt;q.y+=q.vy*dt;continue}
     if(q.paper){
       q.vy=Math.min(525,q.vy+dt*1020);q.vx*=Math.exp(-.73*dt);q.x+=dt*Math.sin(q.age*7+q.a)*75
     }else q.vy+=2030*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.r+=q.spin*dt;
     if(q.x<20&&q.vx<0||q.x>1004&&q.vx>0)q.vx*=-.51;
     let bottom=0;
     for(const [x,y] of q.P)bottom=Math.max(bottom,q.y+(x-q.a)*Math.sin(q.r)+(y-q.b)*Math.cos(q.r));
     if(bottom>1410){
       q.y-=bottom-1410;if(q.sprite!==undefined&&q.vy>665&&clock-stamp>.07){stamp=clock;targetImpact({photo:{sound:materials[q.mat]}})}q.vy=-Math.abs(q.vy)*.24;q.vx*=.77;q.spin*=.7;
       if(Math.abs(q.vy)<24){q.sleep=true;q.vy=0}
     }
   }
 }
 function path(P){g.beginPath();for(const [x,y] of P)g.lineTo(x,y);g.closePath()}
 function draw(q){
   g.save();g.translate(q.x,q.y);g.rotate(q.r);if(q.sprite===1&&q.gen===1){const s=.13+.87*out(Math.min(1,q.age*6));g.scale(s,s)}
   g.translate(-q.a,-q.b);
   path(q.P);g.clip();const b=boxOf(q.P);
   if(q.sprite!==undefined){
     const im=images[t.extra[1]],d=im.width/2,s=q.size,n=q.sprite;
     g.drawImage(im,(n%2)*d,(n>>1)*d,d,d,q.a-s/2,q.b-s/2,s,s)
   }else g.drawImage(photo,b.l,b.t,b.w,b.h,b.l,b.t,b.w,b.h);
   if(q.screen){g.fillStyle="rgba(4,8,12,"+clamp((q.age-.23)*4,0,.98)+")";g.fillRect(b.l,b.t,b.w,b.h)}
   for(const [[x,y],[u,v]] of q.edges){
     const L=hyp(u-x,v-y),w=Math.min(32,L*.15,Math.sqrt(area(q.P))*.15);
     g.save();g.translate(x,y);g.rotate(Math.atan2(v-y,u-x));
     if((q.b-y)*(u-x)<(q.a-x)*(v-y))g.scale(1,-1);
     g.beginPath();g.moveTo(0,0);g.lineTo(L,0);g.lineTo(.94*L,w);g.lineTo(.05*L,w);g.closePath();g.clip();
     g.drawImage(cores,q.mat%3*418+6,Math.floor(q.mat/3)*418+5,404,404,0,0,L,w);
     g.fillStyle=q.hot?"#30123486":"#21160436";g.fillRect(0,0,L,w);
     g.fillStyle=q.hot?"#f8a1ff":"#fffcdf87";g.fillRect(0,0,L,2);g.restore()
   }
   g.restore()
 }
 function render(){
   g.setTransform(k,0,0,k,0,0);g.drawImage(photo,0,0,1024,1536);
   if(id==="museum"&&done.size){
     g.drawImage(photo,0,150,1024,223,0,150,1024,902);
     g.drawImage(photo,0,1350,1024,185,0,1052,1024,484);
     if(!done.has(3))g.drawImage(photo,352,976,54,39,405,975,231,43);
     for(const q of [...original].reverse())if(!done.has(q.i)||q.i===0&&special)draw(q)
   }
   if(t.wall&&done.size){
     const [x,y,w,h,f,z]=t.wall,top=id==="garage"?192:0;
     g.drawImage(photo,x,y,w,h,0,top,1024,f-top);
     g.drawImage(photo,0,z,1024,1536-z,0,f,1024,1536-f);
     for(const q of [...original].reverse())if(!done.has(q.i)){
       const b=boxOf(q.P);g.save();g.shadowColor="#230f0466";g.shadowBlur=18;g.shadowOffsetY=12;
       g.fillStyle="#291605";g.beginPath();g.ellipse((b.l+b.r)/2,b.b,b.w*.43,6,0,0,TAU);g.fill();g.restore();draw(q)
     }
   }
   if(done.size&&["treasure","staff","wedding"].includes(id)){
     if(id==="wedding"){
       g.drawImage(photo,0,6,1024,42,0,0,1024,944);
       g.drawImage(photo,0,993,342,107,0,944,1024,156);
       g.drawImage(photo,268,969,500,18,268,969,500,18)
     }else if(id==="treasure"){
       for(const [top,bottom] of [[0,428],[462,837],[906,1248]]){
         g.drawImage(photo,384,34,86,362,0,top,1024,bottom-top);
         const light=g.createLinearGradient(0,top,1010,bottom);
         light.addColorStop(0,"#ffbd6d31");light.addColorStop(1,"#0801008c");
         g.fillStyle=light;g.fillRect(0,top,1024,bottom-top);
         const h=bottom===428?34:bottom===837?67:85;
         g.drawImage(photo,345,bottom,79,h,0,bottom,1024,h)
       }
     }else{
       if([1,2,3].some(i=>done.has(i))){
         for(let j=0;j<4;j++)g.drawImage(photo,322,0,106,460,256*j,0,256,460)
       }
       g.drawImage(photo,15,663,270,62,0,460,1024,942);
       const light=g.createLinearGradient(0,460,680,1380);
       light.addColorStop(0,"#ffeed834");light.addColorStop(1,"#fff5e767");
       g.fillStyle=light;g.fillRect(0,460,1024,942)
     }
     for(const q of [...original].reverse())if(!done.has(q.i))draw(q)
   }
   if(id==="tv"&&done.size){
     if(done.has(0)){
       g.drawImage(photo,186,198,647,265,186,474,647,389);
       g.drawImage(photo,306,864,398,30,236,864,544,30)
     }
     for(const i of done)if(i!==0){
       const b=boxOf(original[i].P);
       if(i===5||i===6){
         g.drawImage(photo,b.l,30,b.w,326,b.l,b.t,b.w,1094-b.t);
         g.drawImage(photo,b.l,1190,b.w,99,b.l,1094,b.w,b.b-1094)
       }else if(i<5){
         const x=i<3?169:i===3?432:658,w=i<3?241:i===3?203:196;
         g.drawImage(photo,x,916,w,36,x,916,w,135);
         if(i<3&&!done.has(3-i))draw(original[3-i])
       }else g.drawImage(photo,b.l,344,b.w,96,b.l,b.t,b.w,b.h)
     }
   }
   for(const q of pieces)if(q.gen&&!(q.wait>0&&id==='museum'))draw(q);
   for(const f of fx){
     g.save();g.translate(f.x,f.y);g.rotate(f.r);
     g.fillStyle="#fff4dc";g.fillRect(-f.w/2,0,f.w,f.w*.75*Math.cos(f.r));g.restore()
   }

   g.lineCap="round";
   for(const [a,b,start] of [...marks,...trail]){
     g.save();g.globalAlpha=typeof start==="number"?1-(clock-start)/.135:.82;
     g.beginPath();g.moveTo(...a);g.lineTo(...b);
     g.strokeStyle=sword==="beam"?"#a936ff":"#23bdf5";g.lineWidth=12;g.stroke();
     g.strokeStyle="white";g.lineWidth=4;g.stroke();g.restore()
   }
   if(pid!==null&&sword==="beam")blades.tip(g,...last)
 }
 arena.classList.add("suite");arena.style.backgroundImage="linear-gradient(#100c09de,#100c09ed),url(./public/"+t.card+")";
 stamp=-1;resize();reset();
 return {step,render,resize,reset,finish,interrupt:()=>lift(),cancel(){blades.beamOff();arena.classList.remove("suite");arena.style.backgroundImage="";call.hidden=end.hidden=true;cv.style.cssText=""},
   switchBlade(v){sword=v},ken(v){ken=v},get locked(){return phase!=="idle"},
   get state(){return {id:t.id,count,parts:pieces,done:[...done],phase,sword,ken}}}
}
