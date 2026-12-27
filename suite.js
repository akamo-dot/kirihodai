"use strict";
// Photo coordinates remain stable across DPR changes and rotation.
function makeSuite(t,images,host){
 const cv=$("mat"),g=cv.getContext("2d"),photo=images[t.background],cores=images[t.extra[0]],
   id=t.id.slice(6),arena=$("arena"),end=$("suiteEnd");

 const materials=["glass","metal","glass","paper","ceramic","paper","wet","wood","cloth"];
 const original=t.items.map(([mat,cx,bottom,maxW,maxH,src],i)=>{
   const image=images[src],z=Math.min(maxW/image.width,maxH/image.height);
   const w=image.width*z,h=image.height*z,l=cx-w/2,top=bottom-h;
   // Generate a compact collision outline once, read transparency only on load.
   const pixels=mk(160,160),ctx=pixels.getContext("2d",{willReadFrequently:true});
   ctx.drawImage(image,0,0,160,160);
   const rgba=ctx.getImageData(0,0,160,160).data;
   const solid=(x,y)=>{
     const u=Math.floor((x-l)*160/w),v=Math.floor((y-top)*160/h);
     return u>=0&&v>=0&&u<160&&v<160&&rgba[(v*160+u)*4+3]>60
   };
   let drained;
   if(i===t.whisky){
     // Keep reflections in the glass as the amber liquid drains.
     drained=mk(image.width,image.height);const dc=drained.getContext("2d");
     dc.drawImage(image,0,0);const layer=dc.getImageData(0,0,image.width,image.height);
     for(let j=Math.floor(image.height*.32)*image.width*4;j<layer.data.length;j+=4){
       const p=layer.data,s=clamp((p[j]-p[j+2]-28)/85,0,1),light=p[j]*.34+p[j+1]*.58+p[j+2]*.08;
       p[j]+=s*(light-p[j]);p[j+1]+=s*(light-p[j+1]);p[j+2]+=s*(light+6-p[j+2]);p[j+3]*=1-.53*s
     }
     dc.putImageData(layer,0,0)
   }
   const points=[];
   for(let j=0;j<160;j++){
     let first=160,last=-1;
     for(let u=0;u<160;u++)if(rgba[(j*160+u)*4+3]>85){first=Math.min(first,u);last=u}
     if(last>=0)points.push({x:l+w*first/160,y:top+h*j/160},{x:l+w*(last+1)/160,y:top+h*(j+1)/160})
   }
   const P=Matter.Vertices.hull(points).map(p=>[p.x,p.y]);
   const [a,b]=cen(P);
   return {i,mat,P,a,b,x:a,y:b,r:0,gen:0,edges:[],vx:0,vy:0,spin:0,wait:0,age:0,
     art:{image,l,top,w,h,solid,drained}}
 });
 if(id==="wedding"){
   const pair=original[5],{l,top,w,h}=pair.art;
   const border=[[.555,0],[.555,.22],[.534,.305],[.46,.397],[.412,.49],[.49,.56],[.49,1]].map(([x,y])=>[l+x*w,top+y*h]);
   for(let n=0;n<2;n++){
     const x=l+w*n,P=[[x,top],...border,[x,top+h]];
     const [a,b]=cen(P);
     original[5+n]={...pair,P,a,b,x:a,y:b,i:5+n,balloon:true}
   }
 }
 const physics=suitePhysics(id,t);

 let drops=[],pools=[],blast=-1,burst=[],paper=[],lastPour=-1;
 const worldPoint=(q,[x,y])=>{
   const c=Math.cos(q.r),s=Math.sin(q.r),u=x-q.a,v=y-q.b;
   return [q.x+c*u-s*v,q.y+s*u+c*v]
 };
 function liquid(q){
   return q.P.reduce((b,p)=>{
     const y=worldPoint(q,p)[1];return [Math.min(y,b[0]),Math.max(y,b[1])]
   },[Infinity,-Infinity])
 }
 function startFlow(q,pair){
   const level=q.level??q.art.top+q.art.h*.45;
   for(const p of pair){
     const [lo,hi]=liquid(p);p.fill=clamp((hi-level)/Math.max(hi-lo,1),0,1);p.level=level;
     p.next=0
   }
 }
 function pour(dt){
   if(t.whisky!==undefined)for(const q of pieces){
     if(q.i!==t.whisky||!q.gen||!q.fill)continue;
     const [lo,hi]=liquid(q),span=Math.max(hi-lo,1);
     q.level=hi-q.fill*span;
     let rim,edge;
     for(const e of q.rims??=rims(q))for(const d of [0,e.L]){
       const p=worldPoint(q,[e.x+d*Math.cos(e.theta),e.y+d*Math.sin(e.theta)]);
       if(!rim||p[1]>rim[1]){rim=p;edge=e}
     }
     if(!rim)continue;
     const head=rim[1]-q.level;
     if(head<1.5)continue;
     const speed=Math.sqrt(2*2070*head),rate=Math.min(1,head/75);
     q.fill=Math.max(0,q.fill-dt*(.16+rate*.72));q.next-=dt;
     if(clock-lastPour>.085){
       lastPour=clock;
       const f=rnd(390,880);nz("bandpass",f*2,f,1.4,.119,.12*rate);
       osc("sine",f*.65,f,.053,.052*rate)
     }
     while(q.next<=0&&drops.length<108){
       const side=rim[0]<q.x?-1:1;
       const slope=edge.theta+q.r,vertical=Math.abs(Math.sin(slope));
       const rise=Math.min(head*.7,edge.L*vertical*.84);
       const lip=vertical>.68?rise:0;
       drops.push({x:rim[0]-(lip?lip/Math.tan(slope):0),y:rim[1]-lip,
         vx:clamp(q.vx,-170,170)+side*(lip?23+speed*.083:38+speed*.18)*rnd(.94,1.06),
         vy:Math.max(12,q.vy*.42),r:(1.5+rate*4)*rnd(.88,1.08),floor:t.floors[q.i],owner:q});
       q.next+=.009
     }
   }
   for(const d of drops){
     d.vy+=2130*dt;d.y+=d.vy*dt;d.x+=d.vx*dt;
     if(d.y<d.floor)continue;
     d.gone=true;
     if(d.foam||d.x<0||d.x>1024)continue;
     let pool=pools.find(p=>Math.abs(p.x-d.x)<90);
     if(!pool){pool={x:d.x,y:d.floor,r:2};pools.push(pool)}
     pool.r=Math.min(118,Math.sqrt(pool.r**2+d.r*30))
   }
   drops=drops.filter(d=>!d.gone)
 }
 function puddle(){
   for(const p of pools){
     g.save();g.translate(p.x,p.y);g.scale(p.r,p.r*.095);
     const fill=g.createRadialGradient(0,0,.1,0,0,1);
     fill.addColorStop(0,"#803706dc");fill.addColorStop(.85,"#a04f0da1");fill.addColorStop(1,"#ffbd5360");
     g.fillStyle=fill;g.beginPath();g.arc(0,0,1,0,TAU);g.fill();
     g.strokeStyle="#ffc972";g.lineWidth=.055;g.beginPath();g.arc(0,0,.86,.28,1.72);g.stroke();g.restore()
   }
 }
 function splash(){
   const prev=new Map();
   for(const d of drops){
     const p=prev.get(d.owner);
     g.lineCap="round";
     if(p&&!d.foam&&hyp(p.x-d.x,p.y-d.y)<33){
       g.beginPath();g.moveTo(p.x,p.y);g.lineTo(d.x,d.y);
       g.strokeStyle="#b15b0ab9";g.lineWidth=1.65*d.r;g.stroke();
       g.strokeStyle="#ffe3a57a";g.lineWidth=1;g.stroke()
     }else{
       g.fillStyle=d.foam?"#fff2adcf":"#bc670eca";
       g.beginPath();g.ellipse(d.x,d.y,d.r,d.r*1.4,0,0,TAU);g.fill()
     }
     prev.set(d.owner,d)
   }
 }
 function cupTower(q,h){
   const {l,top,w,h:height}=q.art,unit=w/4,dy=height/4;
   const cups=[];let broken=-1;
   for(let row=0;row<4;row++)for(let j=0;j<=row;j++){
     const x=l+w/2+(j-row/2)*unit,y=top+row*dy;
     const P=[[x-unit/2,y],[x+unit/2,y],[x+unit/2,y+dy*.29],[x+unit*.15,y+dy*.55],
       [x+unit*.15,y+dy*.9],[x+unit*.35,y+dy],[x-unit*.35,y+dy],[x-unit*.15,y+dy*.9],
       [x-unit*.15,y+dy*.55],[x-unit/2,y+dy*.29]];
     const [a,b]=cen(P),c={...q,P,a,b,x:a,y:b,gen:1,cup:true};
     const [X,Y]=h.ends[0],halves=split(P,X,Y,h.nx,h.ny);
     if(halves.every(p=>area(p)>32)){
       broken=Math.max(row,broken);cups.push(...halves.map((p,k)=>child(c,p,k,h)));
       for(let n=0;n<9;n++)drops.push({x:a,y:b,vx:rnd(-150,150),vy:rnd(-310,-38),r:rnd(1,3.5),foam:true,floor:t.floors[1]})
     }else cups.push(c)
   }
   for(const c of cups){
     const row=Math.floor((c.b-top)/dy),side=c.x<q.x?-1:1;
     if(row>broken)continue;
     c.front=row<broken&&row%2===0;
     c.vx=side*rnd(118,215);c.vy=rnd(-111,-37);
     c.spin=side*rnd(3.6,6.3);
     if(c.gen===2){c.vx*=1.28;c.spin*=1.44}
   }
   return cups
 }
 function sheets(q){
   for(let j=0;j<29;j++)paper.push({
     x:q.a+rnd(-146,146),y:q.art.top+rnd(68,248),vx:rnd(-570,570),vy:rnd(-1040,-440),
     angle:rnd(-.45,.45),turn:rnd(-1.1,1.1),delay:rnd(0,.16),seed:rnd(0,6),speed:rnd(4,8),
     floor:rnd(1118,1372),w:rnd(64,138)
   })
 }
 function paperStep(dt){
   for(const p of paper){
     if(p.delay>0){p.delay-=dt;continue}
     if(p.landed)continue;
     p.seed+=dt*p.speed;p.vx*=Math.exp(-1.6*dt);
     p.vy=Math.min(330+95*Math.sin(p.seed),p.vy+dt*1420);
     p.x+=dt*(p.vx+Math.sin(p.seed)*100);p.y+=p.vy*dt;p.angle+=p.turn*dt*.54;
     if(p.y>=p.floor){p.landed=true;p.angle*=.14;p.seed=0}
   }
 }
 function drawSheets(){
   for(const p of paper){
     if(p.delay>0)continue;
     g.save();g.translate(p.x,p.y);g.rotate(p.angle);
     const h=p.w*(p.landed?.17:.86*Math.sin(p.seed)),curl=p.landed?1:6*Math.cos(p.seed);
     const im=original[0].art.image;
     for(let j=0;j<8;j++){
       g.save();g.translate((j/8-.5)*p.w,Math.sin(j*Math.PI/8)*curl);
       g.transform(1,(Math.sin((j+1)*Math.PI/8)-Math.sin(j*Math.PI/8))*curl*8/p.w,0,h/p.w,0,0);
       g.drawImage(im,im.width*(.16+.085*j),im.height*.23,im.width*.085,im.height*.235,0,-p.w/2,p.w/8+.5,p.w);
       g.restore()
     }
     g.restore()
   }
 }
 function pop(q){
   const {l,w,h,top}=q.art;
   for(let j=0;j<24;j++){
     const a=rnd(0,TAU),v=rnd(180,675);
     burst.push({x:l+w*(q.i===5?.26:.74),y:top+h*(q.i===5?.24:.32),vx:Math.cos(a)*v,vy:Math.sin(a)*v,
       c:q.i===5?"#f59a93":"#ffe5bb",age:0,life:rnd(.17,.39)})
   }
   nz("bandpass",3000,285,.77,.076,.81);osc("sine",312,68,.082,.62);
   nz("lowpass",870,145,1.1,.093,.55,.058)
 }
 function burstStep(dt){
   for(const p of burst){p.age+=dt;p.x+=dt*p.vx;p.y+=dt*p.vy;p.vy+=dt*1110}
   burst=burst.filter(p=>p.age<p.life);
   if(blast>=0&&clock>=blast){
     blast=-1;recording("car",.97,.91);feedback.emit("explosion");
     for(let j=0;j<32;j++)burst.push({x:rnd(421,584),y:rnd(820,906),vx:rnd(-690,690),vy:rnd(-845,-120),age:0,life:rnd(.15,.48),ember:true});
     for(let j=0;j<27;j++)burst.push({x:rnd(337,688),y:rnd(810,943),vx:rnd(-335,335),vy:rnd(-820,-186),age:0,life:rnd(.26,.66),smoke:true})
   }
 }
 function drawBurst(){
   for(const p of burst){
     const a=p.age/p.life;
     g.save();g.translate(p.x,p.y);g.globalAlpha=1-a;
     if(p.ember){
       g.strokeStyle="#ffc767";g.lineWidth=2.2;g.beginPath();g.moveTo(0,0);g.lineTo(p.vx*.026,p.vy*.026);g.stroke()
     }else if(p.smoke){
       const r=52+a*126,gradient=g.createRadialGradient(0,0,0,0,0,r);
       gradient.addColorStop(0,a<.32?"#fff0ac":"#363330c7");
       gradient.addColorStop(.38,a<.32?"#ff7610bf":"#54493f85");gradient.addColorStop(1,"#362d2300");
       g.fillStyle=gradient;g.fillRect(-r,-r,2*r,2*r)
     }else{
       g.rotate(a*9);g.fillStyle=p.c;g.beginPath();g.moveTo(-8,0);g.lineTo(6,-5);g.lineTo(2,6);g.fill()
     }
     g.restore()
   }
 }
 let pieces,clock,phase,age,count,done,ken=host.ken,sword=host.effect,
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
   blades.beamOff();pid=null;physics.reset();drops=[];pools=[];paper=[];burst=[];lastPour=blast=-1;pieces=original.slice();clock=age=count=air=0;
   stamp=-1;done=new Set();marks=[];trail=[];phase="idle";finishAt=Infinity;special=null;
   end.hidden=true;host.startSwings();$("read").textContent="0 太刀";
 }
 const stars=()=>""+"★".repeat(t.stars)+"☆".repeat(5-t.stars);
 function finish(){
   if(phase==="end")return;
   pid=null;blades.beamOff();phase="end";
   end.querySelector("small").textContent=t.name+"　"+count+" 太刀";
   end.querySelector("h2").textContent="試し斬り";
   end.querySelector("p").textContent=done.has(0)?stars():"";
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
   if(q.sprite===undefined){
     const lo=Math.max(0,Math.min(...along)),hi=Math.min(d,Math.max(...along));
     let hit=false;
     for(let r=lo;r<=hi+.01;r+=1.7){
       const X=x+ny*r,Y=y-nx*r;
       if(id==="tv"&&q.i===6&&!q.gen&&Y>988&&Y<1059&&X>187&&X<835&&Math.abs(X-401)>5&&Math.abs(X-629)>5)continue;
       if(q.balloon&&Y>q.art.top+q.art.h*.65)continue;
       if(!q.gen&&id==="moving"&&q.i===3&&(!done.has(0)||stroke?.blocked)&&original[0].art.solid(X,Y))continue;
       if(q.art.solid(X,Y)){hit=true;break}
     }
     if(!hit)return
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
 function hero(pair){

   if(id==="tv"){
     for(const [j,q] of pair.entries()){
       const sign=q.y===pair[1-j].y?(q.x<512?-1:1):q.y<pair[1-j].y?-1:1;
       q.front=sign<0;q.vx=sign*86;q.vy=sign*60;q.spin=sign*.29;q.screen=true;
     }
   }
   if(id==="treasure"){
     for(const p of pair){p.spin*=.55;p.vx*=.8}
     osc("sine",831,515,.106,.12)
   }
   if(id==="staff"){
     sheets(original[0]);
     for(const p of pair){p.spin*=.27;p.vx*=.38}
     for(let j=0;j<5;j++)nz("bandpass",rnd(2200,4300),870,.87,.23,.23,j*.049)
   }
   if(id==="garage")blast=clock+.46;
   if(id==="moving"){
     const choices=[[2,2,2],[3],[2,3]],index=any([0,1,2].filter(i=>i!==makeSuite.lastBox));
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
       for(const [index,y] of [555,668,801,1010].entries()){
         const [below,top]=split(P,0,y,0,1);P=below;
         if(area(top)<10)continue;
         const sign=index%2?-1:1,[a,b]=cen(top);
         tiers.push({...q,P:top,x:a,y:b,a,b,vx:sign*364+q.vx*.42,vy:-25,spin:sign*.52,
           wait:index*.186,tier:true,front:index%2===0,edges:[...q.edges,[[0,y],[1024,y]]]})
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
     if(first&&id==="moving"&&q.i===0)stroke.blocked=true;
     let pair=h.ps.map((P,j)=>child(q,P,j,h));
     physics.remove(q);
     if(q.i===t.whisky)startFlow(q,pair);
     if(first&&id==="wedding"&&q.i===1)pair=cupTower(q,h);
     if(q.balloon){pop(q);pair=[]}
     if(first&&!q.i)pair=hero(pair);
     if(pair.length===2){
       const [a,b]=pair,span=hyp(a.x-b.x,a.y-b.y)||1;
       const slide=Math.sign(Z[0]-A[0])*(b.y-a.y)/span;
       const heavy=!q.gen&&!q.i&&(id==="moving"||id==="garage");
       const fragile=id==="treasure"&&(q.i===1||q.i===2);
       const push=(q.gen?42:fragile?185:heavy?72:78)*slide;
       a.vx+=push;b.vx-=push;
       a.spin+=slide*.45;b.spin-=slide*.45;
       // Keep weight on the original contact patch. A severed roof slides
       // down the bodywork; a vertical cut leaves two independently grounded halves.
       if(fragile)for(const p of pair){
         p.slide=true;p.spin*=1.25;
         if(q.i===2&&!q.gen&&p.y>=q.y&&Math.abs(slide)>.5){p.vx=-Math.sign(Z[0]-A[0])*67;p.spin=0}
         if(q.i===2&&!q.gen&&p.y<q.y&&Math.abs(slide)>.5){
           p.vx=Math.sign(Z[0]-A[0])*397;p.vy=-165;p.spin=Math.sign(p.vx)*2.2
         }
       }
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
     if(first&&((id==="tv"&&q.i===6)||(id==="museum"&&q.i===2))){
       const above=id==="tv"?[0,3,4,5]:[0];
       pieces=pieces.map(p=>{
         if(p.gen||p.falling||!above.includes(p.i))return p;
         const part={...p,falling:true,front:id==="tv"&&p.i===0,spin:.34,vx:53};seen.add(part);return part
       })
     }
     pieces.splice(pieces.indexOf(q),1,...pair);pair.forEach(p=>seen.add(p));
     if(clock-stamp>.056&&!(id==="museum"&&special)&&!q.balloon){
       stamp=clock;
       if(id==="garage"&&!q.i&&q.sprite===undefined){
         edgeSound(sword);nz("bandpass",1960,188,.96,.22,.58);
         nz("lowpass",570,80,.85,.27,.61,.03);
         osc("sine",145,43,.24,.39)
       }else if(id==="tv"&&(q.i===0||q.i===1)){
         edgeSound(sword);recording(q.i?"speaker":"tv",q.gen?1.09:.96,q.gen?.4:.79)
       }else if(q.i===t.whisky||id==="wedding"&&q.i===1){
         edgeSound(sword);recording("shatter",rnd(.95,1.1),q.gen?.38:.74)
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
     for(const [a,b,key] of marks){if(sword==="claw")seen.clear();if(prior!==key){seen.clear();scored=false;prior=stroke=key}strike(a,b)}
     phase="idle";marks=[]
   }
   if(clock>=finishAt&&phase==="idle")finish();

   trail=trail.filter(l=>clock-l[2]<.135);
   if(clock>=air&&!document.hidden&&!mute&&!special){
     air=clock+1.5;nz("bandpass",t.air,t.air*.88,1.8,2.1,.054,0,false,.51)
   }
   paperStep(dt);burstStep(dt);
   if(id==="museum"&&special&&clock>=special){
      special=null;targetImpact({photo:{sound:"ceramic"}});
      for(let i=0;i<8;i++){const hz=rnd(900,3800);osc("sine",hz,hz*.98,.31,.092,rnd(.025,.32),true)}
   }

   physics.advance(dt,pieces);pour(dt)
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
     const theta=Math.atan2(v-y,u-x),dir=(q.b-y)*(u-x)<(q.a-x)*(v-y)?-1:1;
     const dx=(u-x)/L,dy=(v-y)/L;
     let start=null;
     for(let j=0;j<=Math.ceil(L);j++){
       const visible=j<L&&(q.sprite!==undefined||q.art.solid(x+j*dx-dy*dir,y+j*dy+dx*dir));
       if(visible&&start===null)start=j;
       if(!visible&&start!==null){
         const length=j-start;
         if(length>2)sides.push({x:x+start*dx,y:y+start*dy,L:length,w:Math.min(w,length*.16),theta,dir});
         start=null
       }
     }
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
   g.save();g.translate(q.x,q.y);g.rotate(q.r);g.translate(-q.a,-q.b);
   if(q.sprite!==undefined){
     const im=images[t.extra[1]],d=im.width/2,s=q.size,n=q.sprite;
     path(q.P);g.clip();
     g.drawImage(im,(n%2)*d,(n>>1)*d,d,d,q.sx-s/2,q.sy-s/2,s,s)
   }else{
     const {image,l,top,w,h}=q.art;
     if(q.gen||q.balloon){path(q.P);g.clip()}
     if(q.art.drained&&q.gen){
       const level=q.level;
       g.drawImage(q.art.drained,l,top,w,h);
       g.save();g.translate(q.a,q.b);g.rotate(-q.r);g.translate(-q.x,-q.y);
       g.beginPath();g.rect(-2048,level,5120,2600);g.clip();
       g.translate(q.x,q.y);g.rotate(q.r);g.translate(-q.a,-q.b);
       g.drawImage(image,l,top,w,h);g.restore()
     }else g.drawImage(image,l,top,w,h);
     if(q.screen){
       const shade=g.createLinearGradient(l,top,l+w,top+h);
       shade.addColorStop(0,"#232b34");shade.addColorStop(.46,"#10151c");shade.addColorStop(.5,"#0b0e12");shade.addColorStop(1,"#030609");
       g.globalAlpha=clamp((q.age-.23)*4,0,1);g.fillStyle=shade;g.fillRect(l+w*.018,top+h*.03,w*.964,h*.852);g.globalAlpha=1
     }
   }
   if(q.gen)surface(q);
   g.restore()
 }
 function contact(q){
   const level=q.gen||q.falling?physics.ground(q):q.art.top+q.art.h;
   if(q.balloon||q.paper||q.wait>0||!q.gen&&t.floors[q.i]>level+36)return;
   const width=q.gen?Math.min(275,Math.sqrt(area(q.P))*.6):q.art.w*.57;
   const depth=clamp(1-(level-q.y-Math.sqrt(area(q.P))*.5)/350,0,1);
   g.save();g.translate(q.x,level-1);g.scale(width,Math.min(22,width*.16));
   const fade=g.createRadialGradient(0,0,0,0,0,1);
   fade.addColorStop(0,"rgba(20,8,2,"+depth*.59+")");fade.addColorStop(1,"rgba(18,6,1,0)");
   g.fillStyle=fade;g.fillRect(-1,-1,2,2);g.restore()
 }
 function render(){
   g.setTransform(k,0,0,k,0,0);
   g.drawImage(photo,0,0,1024,1536);
   if(id==="garage"){
     g.save();g.shadowBlur=8;g.shadowOffsetY=4;g.shadowColor="#0008";
     for(const x of [751,862]){
       g.fillStyle="#292728";g.fillRect(x-10,303,20,44);
       g.fillStyle="#b3b4b2";g.fillRect(x-5,310,9,4);
       g.strokeStyle="#393636";g.lineWidth=8;g.beginPath();g.moveTo(x,339);g.lineTo(x-6,358);g.lineTo(x-16,358);g.stroke()
     }
     g.restore()
   }
   puddle();
   const order=q=>q.gen||q.falling?physics.ground(q):q.art.top+q.art.h;
   const active=pieces.filter(q=>!(q.wait>0&&id==="museum"));
   if(id==="museum"&&special)active.push(original[0]);
   active.sort((a,b)=>order(a)-order(b));
   if(id==="tv"||id==="museum"){
     const support=id==="tv"?6:2;
     for(const p of active)if(p.i===support&&!p.gen){contact(p);draw(p)}
     for(let j=active.length-1;j>=0;j--)if(active[j].i===support&&!active[j].gen)active.splice(j,1)
   }
   for(const p of active){contact(p);draw(p)}
   splash();
   drawSheets();drawBurst();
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
 return {step,render,resize,reset,finish,interrupt:()=>lift(),cancel(){blades.beamOff();arena.classList.remove("suite");arena.style.backgroundImage="";end.hidden=true;cv.style.cssText=""},
   switchBlade(v){sword=v},ken(v){ken=v},get locked(){return phase!=="idle"},
   get state(){return {id:t.id,count,parts:pieces,done:[...done],phase,sword,ken}}}
}

// Separate depth planes for objects thrown out of a container and objects on a shelf.
function suitePhysics(id,t){
 const M=Matter, k=.36, engine=M.Engine.create({enableSleeping:true,positionIterations:9,velocityIterations:7});
 const bodies=new Map(),supports=new Map(),world=engine.world;
 const base=id==="wedding"?[...t.floors,t.floors[5]]:t.floors;
 const floor=1,loose=2,front=4;
 const raised=id==="tv"||id==="museum";
 const levels=[...new Set(base)],main=8;
 const laneOf=q=>q.sprite!==undefined?loose:q.front?front:main<<levels.indexOf(base[q.i]);
 const plane=q=>q.sprite!==undefined?1190:q.front?
   ({tv:1214,museum:1232,staff:1364,wedding:1012}[id]||base[q.i]):base[q.i];
 function ground(q){
   if(laneOf(q)===main&&raised){
     if(id==="tv"&&supports.has(6)&&q.i!==6)return q.i===0?962:1057;
     if(id==="museum"&&q.i===0&&supports.has(2))return 960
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
   if(id==="tv")supports.set(6,bar(512,971,694,18,main));
   if(id==="museum")supports.set(2,bar(512,1063,232,206,main));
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

   const car=id==="garage"&&!q.i;
   const opt={friction:q.slide ? .075 : car ? .79 : q.paper ? .22 : q.tier ? .24 : .55,
     frictionStatic:car ? .69 : .8,frictionAir:q.paper ? .038 : car ? .009 : .006,
     density:car ? .005 : [.002,.003,.0016,.00023,.0018,.00055,.00077,.0012,.00055][q.mat],
     restitution:(car||q.tier||q.paper) ? .008 : q.mat===5 ? .025 : .091,slop:.038,sleepThreshold:36,
     collisionFilter:{category:lane,mask:floor|lane}};
   const b=shape(q,opt);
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
     if(!q||q.paper)continue;
     last=now;
     if(q.cup){recording("shatter",rnd(1.1,1.42),.19*gain)}else if(id==="garage"&&!q.i&&q.sprite===undefined){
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
       if(q.slide&&q.age>.32)b.friction=.65;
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
