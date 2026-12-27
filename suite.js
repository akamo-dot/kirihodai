"use strict";
// Photo coordinates remain stable across DPR changes and rotation.
function makeSuite(t,images,host){
 const cv=$("mat"),g=cv.getContext("2d"),photo=images[t.background],cores=images[t.extra[0]],
   id=t.id.slice(6),arena=$("arena"),call=$("suiteCall"),end=$("suiteEnd");
 const physics=suitePhysics(id);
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
   blades.beamOff();pid=null;physics.reset();pieces=original.slice();fx=[];clock=age=count=air=0;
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
   ends.sort(([a,b],[c,d])=>(a-c)*ny-(b-d)*nx);
   const along=ends.map(([a,b])=>(a-x)*ny-(b-y)*nx);
   if(Math.min(...along)>d+2||Math.max(...along)<-2)return;
   // A stroke through the air between two limbs of a concave outline is a miss.
   if(ends.length>2){
     let contact=false;
     for(let j=1;j<along.length;j++){
       const u=Math.max(0,along[j-1]),v=Math.min(d,along[j]);
       if(v<=u)continue;
       const px=x+ny*(u+v)/2,py=y-nx*(u+v)/2;
       let inside=false;
       q.P.forEach(([ax,ay],i)=>{
         const [bx,by]=q.P[(i+1)%q.P.length];
         if((ay>py)!==(by>py)&&px<ax+(py-ay)*(bx-ax)/(by-ay))inside=!inside
       });
       if(inside){contact=true;break}
     }
     if(!contact)return
   }
   return {ps,ends,nx,ny}
 }
 function child(q,P,j,h){
   const [a,b]=cen(P),c=Math.cos(q.r),s=Math.sin(q.r),dir=j?-1:1;
   return {...q,P,a,b,x:q.x+c*(a-q.a)-s*(b-q.b),y:q.y+s*(a-q.a)+c*(b-q.b),
    rims:null,gen:q.gen+1,age:q.age,wait:0,edges:[...q.edges,h.ends],
    vx:q.vx-q.spin*(s*(a-q.a)+c*(b-q.b))+dir*((c*h.nx-s*h.ny)*54+27),
    vy:q.vy+q.spin*(c*(a-q.a)-s*(b-q.b))+dir*(s*h.nx+c*h.ny)*32,
    spin:q.spin+dir*rnd(.26,.56),hot:sword==="beam"}
 }
 function prop(n,x,y,size,vx,vy){
   const P=Array.from({length:16},(_,i)=>[x+size*.46*Math.cos(TAU*i/16),y+size*.46*Math.sin(TAU*i/16)]);
   const item={...original[0],P,a:x,b:y,x,y,vx,vy,spin:vx/92,gen:1,mat:[8,8,4,0][n],sprite:n,size,sx:x,sy:y};
   pieces.push(item);seen.add(item)
 }
 function shatter(pair,n,power){
   for(let i=0;i<n;i++){
     pair.sort((a,b)=>area(b.P)-area(a.P));
     const q=pair.shift(),a=rnd(0,TAU),nx=Math.sin(a),ny=Math.cos(a);
     const h=section(q,[q.x-2000*nx,q.y-2000*ny],[q.x+2000*nx,q.y+2000*ny]);
     if(!h){pair.push(q);break}
     h.ps.forEach((P,j)=>{
       const p=child(q,P,j,h);p.gen=1;p.edges=[...q.edges,h.ends];
       p.vx=(p.x-512)*power*.61+rnd(-144,144);p.vy=rnd(-336,65);p.spin*=2;pair.push(p)
     })
   }
   return pair
 }
 // Keep the player's kerf, then separate paper along its layers and the
 // airplane along the wing spars, engine and landing gear.
 function separate(pair,lengthwise,seams){
   for(const at of seams){
     const nx=lengthwise?0:1,ny=1-nx;
     const edge=lengthwise?[[0,at],[1024,at]]:[[at,0],[at,1536]];
     pair=pair.flatMap(q=>{
       const sides=split(q.P,at,at,nx,ny);
       if(sides.some(p=>area(p)<175))return [q];
       return sides.map(P=>{
         const [a,b]=cen(P);
         return {...q,P,a,b,x:a,y:b,edges:[...q.edges,edge]}
       })
     })
   }
   return pair
 }
 function hero(pair){
   callTime=clock;call.innerHTML="切ったらあかん！<span>"+stars()+"</span>";call.hidden=false;
   if(id==="tv"){
     for(const [j,q] of pair.entries()){
       const sign=q.y===pair[1-j].y?(q.x<512?-1:1):q.y<pair[1-j].y?-1:1;
       q.front=sign<0;q.vx=sign*86;q.vy=sign*60;q.spin=sign*.29;q.screen=true;
     }
   }
   if(id==="garage"){
     nz("lowpass",4700,184,1,.37,.85);
     for(const j of [-1,1]){
       prop(0,512+j*247,904,176,j*254,-105);
       prop(1,512+j*108,604,216,j*49,-115)
     }
   }
   if(id==="treasure"){
     pair=separate(pair,true,[593,719,768]);
     pair=separate(pair,false,[151,255,349,479,631,778]);
     for(const p of pair){
       p.spin=rnd(-3,3);p.vx=(p.x-510)*.47+rnd(-113,113);p.vy=rnd(-324,-18)
     }
     for(let j=0;j<11;j++)osc("sine",rnd(900,3800),rnd(530,1120),.09,.085,rnd(.03,.39))
   }
   if(id==="staff"){
     pair=separate(pair,true,[558,648,748,846,881,920,966,1024,1102,1197]);
     pair=separate(pair,false,[438,641]);
     for(const p of pair){
       p.paper=true;p.vx=rnd(-348,348);p.vy=rnd(-855,-210);
       p.front=Math.random()<.48;p.spin=rnd(-2,2)
     }
     for(let i=0;i<75;i++)fx.push({stop:rnd(1140,1360),x:rnd(310,771),y:rnd(580,958),vx:rnd(-600,600),vy:rnd(-1240,-320),r:rnd(0,6),w:rnd(12,44)});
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
     for(const p of pair){p.wait=.46;p.front=p.y<770;p.vy*=.27}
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
           wait:index*.186,tier:true,front:index%2===0,edges:[...q.edges,[[256,y],[764,y]]]})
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
     if(seen.has(q)||!pieces.includes(q)||q.wait>0||q.gen>=7||pieces.length>=100&&q.gen)continue;
     const h=section(q,A,Z);if(!h)continue;
     const first=!done.has(q.i);done.add(q.i);
     let pair=h.ps.map((P,j)=>child(q,P,j,h));
     physics.remove(q);
     if(first&&!q.i)pair=hero(pair);
     if(pair.length===2){
       const [a,b]=pair,span=hyp(a.x-b.x,a.y-b.y)||1;
       const slide=Math.sign(Z[0]-A[0])*(b.y-a.y)/span;
       const heavy=!q.gen&&!q.i&&(id==="moving"||id==="garage");
       const push=(q.gen?42:heavy?72:78)*slide;
       a.vx+=push;b.vx-=push;
       a.spin+=slide*.45;b.spin-=slide*.45;
       // Keep weight on the original contact patch. A severed roof slides
       // down the bodywork; a vertical cut leaves two independently grounded halves.
       if(heavy){
         const drive=Math.sign(Z[0]-A[0])||1;
         for(const p of pair){
           const bounds=boxOf(p.P),seated=bounds.b>=physics.ground(p)-9;
           if(seated){
             p.vx=(p.x<q.x?-1:1)*(bounds.w<415?124:18);
             p.vy=0;p.spin=(p.x<q.x?-1:1)*.06;
           }else{
             p.slide=true;p.vx=drive*(id==="garage"?331:228);
             p.vy=-26;p.spin=drive*.21
           }
         }
       }
     }
     if(first&&((id==="tv"&&(q.i===7||q.i===8))||(id==="museum"&&q.i===3))){
       const above=q.i===8?[1,2,3,4]:[0];
       pieces=pieces.map(p=>{
         if(p.gen||p.falling||!above.includes(p.i))return p;
         const part={...p,falling:true,front:id==="tv"&&p.i===0,spin:.34,vx:53};seen.add(part);return part
       })
     }
     pieces.splice(pieces.indexOf(q),1,...pair);pair.forEach(p=>seen.add(p));
     if(clock-stamp>.056&&!(id==="museum"&&special)){
       stamp=clock;
       if(id==="garage"&&!q.i&&q.sprite===undefined){
         edgeSound(sword);nz("bandpass",1960,188,.96,.22,.58);
         nz("lowpass",570,80,.85,.27,.61,.03);
         osc("sine",145,43,.24,.39)
       }else targetImpact({photo:{sound:materials[q.mat]}});
       if(sword==="beam")blades.sizzle(.25,.22);
     }
     hit=true
   }
   if(hit){
     if(!scored){host.noteSwing(A,Z);$("read").textContent=++count+" 太刀";scored=true}
     feedback.emit("cut",sword,Z[0]-A[0],Z[1]-A[1]);
     if(done.size===original.length)finishAt=clock+2.25;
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
     if(f.y<f.stop){f.x+=dt*(f.vx+Math.sin(f.r)*93);f.y+=dt*f.vy}
   }
   if(id==="museum"&&special&&clock>=special){
      special=null;targetImpact({photo:{sound:"ceramic"}});
      for(let i=0;i<8;i++){const hz=rnd(900,3800);osc("sine",hz,hz*.98,.31,.092,rnd(.025,.32),true)}
   }

   physics.advance(dt,pieces)
 }
 function rims(q){
   // Only actual polygon sides on a cut line can expose a section.
   const sides=[];
   for(let i=0;i<q.P.length;i++){
     const [x,y]=q.P[i],[u,v]=q.P[(i+1)%q.P.length],L=hyp(u-x,v-y);
     if(L<3)continue;
     const on=([a,b])=>Math.abs((a-x)*(v-y)-(b-y)*(u-x))<.035*L;
     if(!q.edges.some(e=>on(e[0])&&on(e[e.length-1])))continue;
     const w=Math.min([18,20,8,6,10,12,34,17,9][q.mat],L*.087,Math.sqrt(area(q.P))*.093);
     sides.push({x,y,L,w,theta:Math.atan2(v-y,u-x),dir:(q.b-y)*(u-x)<(q.a-x)*(v-y)?-1:1})
   }
   return sides
 }
 function surface(q){
   for(const {x,y,L,w,theta,dir} of q.rims??=rims(q)){
     const depth=w*(.48+.52*Math.abs(Math.cos(theta+q.r)));
     const lip=Math.min(depth*1.8,L*.23);
     g.save();g.translate(x,y);g.rotate(theta);g.scale(1,dir);
     g.beginPath();g.moveTo(0,0);g.lineTo(L,0);
     g.quadraticCurveTo(L-lip*.55,depth,L-lip,depth);
     g.lineTo(lip,depth);g.quadraticCurveTo(lip*.55,depth,0,0);g.clip();
     const mat=q.mat,src=mat%3*418+5,row=Math.floor(mat/3)*418+5;
     const tile=Math.max(96,depth*(mat===6?4:9));
     for(let at=0;at<L;at+=tile)g.drawImage(cores,src,row,405,405,at,0,tile+.5,depth);
     const shade=g.createLinearGradient(0,0,0,depth);
     shade.addColorStop(0,q.hot?"#ffccff":"#170b05cc");
     shade.addColorStop(.21,q.hot?"#bb3bff99":"#ffffff33");
     shade.addColorStop(1,q.hot?"#180b25ec":dir*Math.cos(theta+q.r)>0?"#311c0d3b":"#0c0805a4");
     g.fillStyle=shade;g.fillRect(0,0,L,depth);g.restore()
   }
 }
 function path(P){g.beginPath();for(const [x,y] of P)g.lineTo(x,y);g.closePath()}
 function draw(q){
   g.save();g.translate(q.x,q.y);g.rotate(q.r);if(q.sprite===1&&q.gen===1){const s=.13+.87*out(Math.min(1,q.age*6));g.scale(s,s)}
   g.translate(-q.a,-q.b);
   path(q.P);g.clip();const b=boxOf(q.P);
   if(q.sprite!==undefined){
     const im=images[t.extra[1]],d=im.width/2,s=q.size,n=q.sprite;
     g.drawImage(im,(n%2)*d,(n>>1)*d,d,d,q.sx-s/2,q.sy-s/2,s,s)
   }else g.drawImage(photo,b.l,b.t,b.w,b.h,b.l,b.t,b.w,b.h);
   if(q.screen){
     const shade=g.createLinearGradient(232,477,499,855);
     shade.addColorStop(0,"#232b34");shade.addColorStop(.46,"#10151c");shade.addColorStop(.5,"#0b0e12");shade.addColorStop(1,"#030609");
     g.globalAlpha=clamp((q.age-.23)*4,0,1);g.fillStyle=shade;g.fillRect(194,481,631,363);g.globalAlpha=1
   }
   surface(q)
   g.restore()
 }
 function render(){
   g.setTransform(k,0,0,k,0,0);g.drawImage(photo,0,0,1024,1536);
   if(id==="museum"&&done.size){
     g.drawImage(photo,0,150,1024,223,0,150,1024,902);
     g.drawImage(photo,0,1350,1024,185,0,1052,1024,484);
     if(!done.has(3))g.drawImage(photo,352,976,54,39,405,975,231,43);
     for(const q of [...original].reverse())if(!done.has(q.i)&&!(q.i===0&&done.has(3))||q.i===0&&special)draw(q)
   }
   if(t.wall&&done.size){
     const [x,y,w,h,f,z]=t.wall,top=id==="garage"?192:0;
     g.drawImage(photo,x,y,w,h,0,top,1024,f-top);
     g.drawImage(photo,0,z,1024,1536-z,0,f,1024,1536-f);
     if(id==="moving"&&!done.has(3)&&done.has(0)){
       g.drawImage(photo,554,566,169,52,554,622,170,243);
       g.drawImage(photo,733,810,94,70,554,810,181,70)
     }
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
     if(done.has(0)||done.has(7)){
       g.drawImage(photo,186,198,647,265,186,474,647,389);
       g.drawImage(photo,306,864,398,30,236,864,544,30)
     }
     for(const i of done)if(i!==0){
       const b=boxOf(original[i].P);
       if(i===8)g.drawImage(photo,177,916,221,34,164,916,693,136);
       if(i===5||i===6){
         g.drawImage(photo,b.l,30,b.w,326,b.l,b.t,b.w,1094-b.t);
         g.drawImage(photo,b.l,1190,b.w,99,b.l,1094,b.w,b.b-1094)
       }else if(i<5){
         const x=i<3?169:i===3?432:658,w=i<3?241:i===3?203:196;
         g.drawImage(photo,x,916,w,36,x,916,w,135);
         if(i<3&&!done.has(8)&&!done.has(3-i))draw(original[3-i])
       }else g.drawImage(photo,b.l,344,b.w,96,b.l,b.t,b.w,b.h)
     }
   }
   const active=pieces.filter(q=>(q.gen||q.falling)&&!(q.wait>0&&id==="museum"));
   for(const q of active){
     if(q.wait>0||q.paper)continue;
     const size=Math.sqrt(area(q.P)),width=Math.min(280,size*.62);
     const level=physics.ground(q);
     const depth=clamp(1-(level-q.y-size*.45)/330,0,1);
     if(depth===0)continue;
     g.save();g.translate(q.x,level);g.scale(width,Math.min(21,width*.14));
     const fade=g.createRadialGradient(0,0,0,0,0,1);
     fade.addColorStop(0,"rgba(20,8,2,"+depth*.49+")");fade.addColorStop(1,"rgba(18,6,1,0)");
     g.fillStyle=fade;g.fillRect(-1,-1,2,2);g.restore()
   }
   const layer=q=>physics.ground(q);
   for(const q of active.sort((a,b)=>layer(a)-layer(b)))draw(q);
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

// Separate depth planes for objects thrown out of a container and objects on a shelf.
function suitePhysics(id){
 const M=Matter, k=.36, engine=M.Engine.create({enableSleeping:true,positionIterations:9,velocityIterations:7});
 const bodies=new Map(),supports=new Map(),world=engine.world;
 // Contact heights measured in the original 1024 x 1536 photographs.
// Entries follow targets.json. Each distinct depth has its own collision plane.
const base={
  tv:[1155,1155,1155,1155,1155,1160,1140,1155,1155],
  garage:[995,825,1062,818,818,1066],
  treasure:[874,428,428,1295,1295,1295],
  staff:[1286,631,515,646,1132,1157],
  moving:[1094,888,879,882,1221,1222],
  museum:[1155,1052,1070,1155,1339,1342,1342],
  wedding:[969,991,979,968,1092,980]
}[id];
 const floor=1,loose=2,front=4;
 const raised=id==="tv"||id==="museum";
 const levels=[...new Set(base)],main=8;
 const laneOf=q=>q.sprite!==undefined?loose:q.front?front:main<<levels.indexOf(base[q.i]);
 const plane=q=>q.sprite!==undefined?(id==="garage"?1090:1190):q.front?
   ({tv:1214,museum:1232,staff:1364,wedding:1012}[id]||base[q.i]):base[q.i];
 function ground(q){
   if(laneOf(q)===main&&raised){
     if(id==="tv"){
       if(q.i===0&&supports.has(7))return 855;
       if(q.i<8&&supports.has(8))return 1053
     }else if(q.i===0&&supports.has(3))return 1008
   }
   return plane(q)
 }

 let rest=0,last=-1;
 engine.gravity.y=1.17;
 function reset(){
   M.Composite.clear(world,false);M.Engine.clear(engine);bodies.clear();supports.clear();rest=0;last=-1;
   function bar(x,y,w,h,mask=0x7fffffff){
     const b=M.Bodies.rectangle(x*k,y*k,w*k,h*k,{isStatic:true,friction:.72,collisionFilter:{category:floor,mask}});
     M.Composite.add(world,b);return b
   }
   levels.forEach((y,j)=>bar(512,y+56,1350,112,main<<j));
   bar(512,plane({front:true,i:0})+56,1350,112,front);
   bar(512,plane({sprite:0})+56,1350,112,loose);
   bar(-56,700,108,2700);bar(1080,700,108,2700);
   if(id==="tv"){
     supports.set(7,bar(512,882,700,54,main));
     supports.set(8,bar(512,1062,704,18,main))
   }
   if(id==="museum")supports.set(3,bar(520,1080,395,144,main));
 }
 function remove(q){
   const b=bodies.get(q);
   if(b){M.Composite.remove(world,b);bodies.delete(q)}
   if(!q.gen&&supports.has(q.i)){
     M.Composite.remove(world,supports.get(q.i));supports.delete(q.i);
     for(const body of bodies.values())M.Sleeping.set(body,false)
   }
 }
 // Triangulate concave silhouettes so an empty notch does not act like a solid surface.
 function shape(q,opt){
   const pts=q.P.map(([x,y])=>({x:x*k,y:y*k}));
   const convex=P=>{
     const vertices=M.Vertices.isConvex(P)?P:M.Vertices.hull(P);
     return M.Body.create({...opt,position:M.Vertices.centre(vertices),vertices})
   };
   if(M.Vertices.isConvex(pts))return convex(pts);
   const turn=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
   const P=pts.slice(),parts=[];
   if(M.Vertices.area(P,true)<0)P.reverse();
   while(P.length>3){
     const i=P.findIndex((b,j)=>{
       const a=P[(j+P.length-1)%P.length],c=P[(j+1)%P.length];
       if(turn(a,b,c)<.01)return false;
       return !P.some(p=>p!==a&&p!==b&&p!==c&&turn(a,b,p)>=0&&turn(b,c,p)>=0&&turn(c,a,p)>=0)
     });
     if(i<0)return convex(pts);
     parts.push(convex([P[(i+P.length-1)%P.length],P[i],P[(i+1)%P.length]]));P.splice(i,1)
   }
   if(Math.abs(turn(...P))>.01)parts.push(convex(P));
   return M.Body.create({...opt,parts})
 }
 function add(q){
   const lane=laneOf(q);
   const tire=q.sprite===0&&q.gen===1;
   const car=id==="garage"&&!q.i&&q.sprite===undefined,bag=q.sprite===1;
   const opt={friction:tire ? .88 : q.slide ? .075 : car ? .79 : q.paper ? .22 : q.tier ? .24 : .55,
     frictionStatic:car ? .69 : .8,frictionAir:q.paper ? .038 : bag ? .04 : car ? .009 : .006,
     density:car ? .005 : bag ? .00012 : [.002,.003,.0016,.00023,.0018,.00055,.00077,.0012,.00055][q.mat],
     restitution:tire ? .32 : (car||q.tier||q.paper||bag) ? .008 : q.mat===5 ? .025 : .091,slop:.038,sleepThreshold:36,
     collisionFilter:{category:lane,mask:floor|lane}};
   const b=tire?M.Bodies.circle(0,0,q.size*.454*k,opt,32):shape(q,opt);
   M.Body.setPosition(b,{x:q.x*k,y:q.y*k});M.Body.setAngle(b,q.r);
   M.Body.setVelocity(b,{x:q.vx*k/60,y:q.vy*k/60});M.Body.setAngularVelocity(b,q.spin/60);
   b.roomPiece=q;bodies.set(q,b);M.Composite.add(world,b)
 }
 M.Events.on(engine,"collisionStart",e=>{
   const now=engine.timing.timestamp;
   if(now-last<115)return;
   for(const {bodyA,bodyB} of e.pairs){
     const a=bodyA.parent,b=bodyB.parent;
     const speed=hyp(a.velocity.x-b.velocity.x,a.velocity.y-b.velocity.y);
     if(speed<3.2)continue;
     const gain=Math.min(.53,speed*.054);
     const hit=a.isStatic?b:b.isStatic?a:(a.mass>b.mass?a:b);
     const q=hit.roomPiece;
     if(!q||q.paper||q.sprite===1)continue;
     last=now;
     if(id==="garage"&&!q.i&&q.sprite===undefined){
       osc("sine",108,39,.24,gain*.8);
       nz("lowpass",404,66,.8,.23,gain,0,false,.006,true)
     }else if(q.mat===6||q.mat===8||q.mat===5){
       nz("lowpass",q.mat===5?846:365,115,.75,.109,gain*.55)
     }else nz("lowpass",570,79,1,.18,gain,0,false,.003,true);
     if(speed>5&&Math.max(a.isStatic?0:a.mass,b.isStatic?0:b.mass)>2)feedback.contact({bodyA:a,bodyB:b},plane(q)*k);
     break
   }
 });
 function advance(dt,pieces){
   for(const q of pieces){
     if(!q.gen&&!q.falling)continue;
     if(q.wait>0){q.wait-=dt;if(q.wait>0)continue}
     q.age+=dt;
     if(!bodies.has(q))add(q)
   }
   rest+=Math.min(dt,.05);
   while(rest>=1/120){
     for(const [q,b] of bodies){
       if(b.isSleeping)continue;
       if(q.slide&&q.age>.29)b.friction=.65;
       if(q.paper&&b.velocity.y>0){
         b.force.y-=.62*b.mass*engine.gravity.y*engine.gravity.scale;
         b.force.x+=Math.sin(q.age*8+q.a)*.00022*b.mass
       }
     }
     M.Engine.update(engine,1000/120);rest-=1/120
   }
   for(const [q,b] of bodies){
     q.x=b.position.x/k;q.y=b.position.y/k;q.r=b.angle;
     q.vx=b.velocity.x*60/k;q.vy=b.velocity.y*60/k;q.spin=b.angularVelocity*60
   }
 }
 return {reset,remove,advance,ground}
}
