"use strict";
// Each row follows targets.json. Approximate intact kg, exposed depth in scene
// pixels, friction, rebound and acoustic material. Mass is conserved on recuts.
const suiteStock={
 tv:[[21,17,.55,.018,"panel"],[9,34,.62,.04,"speaker"],[4,28,.65,.04,"pot"],[3,22,.41,.08,"device"],[.14,13,.42,.12,"device"],[.24,9,.8,.04,"wire"],[37,25,.64,.02,"wood"]],
 garage:[[1460,49,.87,.006,"steel"],[12,17,.46,.1,"tube"],[5,16,.39,.09,"tube"],[31,26,.91,.26,"rubber"],[15,27,.58,.04,"steel"],[6,21,.43,.08,"water"]],
 treasure:[[.8,29,.47,.05,"model"],[1.35,29,.34,.035,"bottle"],[.13,24,.39,.08,"clock"],[2.1,18,.34,.07,"brass"],[1.4,32,.49,.035,"camera"],[.45,15,.51,.12,"reel"]],
 staff:[[7,29,.51,.01,"paper"],[1.2,18,.39,.13,"hollow"],[2,18,.46,.02,"paper"],[1.8,20,.38,.04,"bottle"],[2.4,18,.57,.04,"mic"],[.016,9,.27,.16,"pen"]],
 moving:[[8,30,.6,.025,"box"],[84,36,.73,.01,"steel"],[11,28,.82,.02,"rug"],[4,26,.86,.005,"cloth"],[3,17,.42,.05,"porcelain"],[8,25,.62,.016,"book"]],
 museum:[[17,25,.49,.025,"porcelain"],[6,20,.57,.04,"wood"],[220,39,.85,.006,"stone"],[39,14,.54,.025,"glass"],[10,14,.69,.06,"rope"]],
 wedding:[[18,48,.72,.002,"cake"],[2,10,.31,.06,"glass"],[3,19,.5,.03,"pot"],[.46,21,.47,.04,"fold"],[.01,6,.48,.008,"paper"],[.004,2,.5,.05,"latex"]]
};
function suiteStockFor(row,P,cell){
 const [kg,depth,grip,bounce,voice]=row;
 return {kg,depth,grip,bounce,voice,cell,whole:area(P)}
}
const suiteWeight=q=>q.stock.kg*area(q.P)/q.stock.whole;
function suiteFoley(q,land,speed=1){
 const v=q.stock.voice,m=suiteWeight(q),weight=Math.log2(1+m);
 const rate=clamp(1.13-.072*weight,.65,1.17)*rnd(.96,1.04);
 const gain=land?Math.min(.58,speed*.055)*clamp(.48+weight*.18,.32,1.21):q.gen?.44:.82;
 const noise=(a,b,d,g,t=0)=>nz("bandpass",a*rate,b*rate,.91,d,g*gain,t);
 const knock=(f,g,d=.13)=>osc("sine",f*rate,f*rate*.39,d,g*gain);
 const ring=(f,d=.25)=>[1,1.72,2.64].forEach((r,i)=>osc("sine",f*r*rate,f*r*rate*.97,d/(1+i*.3),gain*.13/(1+i),i*.009,true));
 if(land)knock(172,.49,.09+.019*Math.min(6,weight));
 switch(v){
 case "panel":case "speaker":case "device":case "mic":
   if(!land&&recording(v==="panel"?"tv":"speaker",rate*(v==="device"?1.4:1),gain))break;
   noise(v==="panel"?1750:770,147,.18,.64);knock(124,.49);break;
 case "glass":case "bottle":case "porcelain":case "pot":
   if(!recording("shatter",rate*(v==="glass"?1.13:v==="bottle"?.9:.72),gain*(land?.42:.9)))noise(4520,1630,.17,.29);
   if(v!=="glass")knock(286,.32);break;
 case "cake":case "cloth":case "rug":case "rope":
   noise(v==="cake"?570:1390,106,.2,.64);knock(149,.29);
   if(v==="cake")noise(920,211,.145,.3,.076);break;
 case "fold":case "paper":case "book":case "box":
   for(let i=0;i<(land?2:5);i++)noise(5390-i*620,920,.065,.33,i*.022);
   if(v==="book"||v==="box")knock(v==="box"?266:155,.5);break;
 case "steel":case "tube":case "brass":
   noise(2350,185,.24,.66);ring(v==="steel"?409:v==="tube"?802:663,.39);knock(156,.49,.23);break;
 case "camera":case "clock":case "reel":
   ring(v==="camera"?810:1290,.12);
   for(let i=0;i<4;i++)noise(3660+i*270,865,.046,.48,.028*i);break;
 case "water":noise(1570,347,.29,.68);knock(357,.37);break;
 case "rubber":case "wire":noise(1390,249,.124,.55);knock(v==="wire"?313:126,.58);break;
 case "stone":noise(740,90,.31,.83);knock(112,.62,.27);
   for(let i=0;i<5;i++)noise(2160,440,.07,.3,.041*i);break;
 default:noise(v==="pen"?3310:1800,382,.112,.71);noise(3127,587,.061,.42,.029);
   knock(v==="hollow"?362:v==="model"?286:194,.42)
 }
}
// Photo coordinates remain stable across DPR changes and rotation.
function makeSuite(t,images,host){
 const cv=$("mat"),g=cv.getContext("2d"),photo=images[t.background],cores=images[t.extra[0]],
   id=t.id.slice(6),arena=$("arena"),end=$("suiteEnd");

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
   return {stock:suiteStockFor(suiteStock[id][i],P,i),i,mat,P,a,b,x:a,y:b,r:0,gen:0,edges:[],vx:0,vy:0,spin:0,wait:0,age:0,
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

 let drops=[],pools=[],blast=-1,ignition=-1,crackle=0,burst=[],paper=[],lastPour=-1;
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
     c.vx=side*rnd(45,117);c.vy=rnd(-18,2);
     c.spin=side*rnd(1.5,3.1);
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
 function crumbs(q,h){
   const [a,b]=[h.ends[0],h.ends[h.ends.length-1]];
   const n=Math.min(17,Math.ceil(hyp(a[0]-b[0],a[1]-b[1])/22));
   for(let j=0;j<n&&burst.length<68;j++){
     const t=(j+Math.random())/n,u=a[0]+(b[0]-a[0])*t,v=a[1]+(b[1]-a[1])*t;
     if(!q.art.solid(u,v))continue;
     const [x,y]=worldPoint(q,[u,v]);
     burst.push({x,y,vx:q.vx*.4+rnd(-74,74),vy:rnd(-19,64),age:0,life:rnd(.69,1.16),
       crumb:rnd(2,7),floor:physics.ground(q),sx:rnd(.08,.39),sy:rnd(.04,.21)})
   }
 }
 function burstStep(dt){
   if(ignition>=0&&clock>crackle&&!mute&&!document.hidden){
     crackle=clock+rnd(.135,.29);
     nz("lowpass",365,124,.71,.36,.15);
     nz("bandpass",rnd(2100,4600),600,1,.04,rnd(.043,.11))
   }
   for(const p of burst){p.age+=dt;p.x+=dt*p.vx;p.y+=dt*p.vy;if(!p.smoke)p.vy+=dt*(p.crumb?3030:1110);
     if(p.crumb&&p.y>=p.floor){p.y=p.floor;p.vx*=.49;p.vy=0}
   }
   burst=burst.filter(p=>p.age<p.life);
   if(blast>=0&&clock>=blast){
     ignition=clock;blast=-1;recording("car",.97,.91);feedback.emit("explosion");
     for(let j=0;j<32;j++)burst.push({x:rnd(421,584),y:rnd(820,906),vx:rnd(-690,690),vy:rnd(-845,-120),age:0,life:rnd(.15,.48),ember:true});
     burst.push({x:510,y:923,vx:22,vy:-136,age:0,life:.84,smoke:true})
   }
 }
 function drawBurst(){
   for(const p of burst){
     const a=p.age/p.life;
     g.save();g.translate(p.x,p.y);g.globalAlpha=1-a;
     if(p.crumb){
       g.rotate(a*6);g.drawImage(cores,p.sx*cores.width,p.sy*cores.height,18,14,-p.crumb/2,-p.crumb/2,p.crumb,p.crumb*.78)
     }else if(p.ember){
       g.strokeStyle="#ffc767";g.lineWidth=2.2;g.beginPath();g.moveTo(0,0);g.lineTo(p.vx*.026,p.vy*.026);g.stroke()
     }else if(p.smoke){
       const w=190+538*(1-Math.exp(-a*5)),h=w*2/3;
       g.globalAlpha=Math.pow(1-a,1.35);
       g.drawImage(images["interiors/layers/plume.webp"],-w/2,-h,w,h)
     }else{
       g.rotate(a*9);g.fillStyle=p.c;g.beginPath();g.moveTo(-8,0);g.lineTo(6,-5);g.lineTo(2,6);g.fill()
     }
     g.restore()
   }
 }
 let pieces,clock,phase,age,count,done,ken=host.ken,sword=host.effect,
   pid=null,last,trail,marks,stroke,seen,k,air,stamp,scored;
 const fx=practiceLight(g,2.55,arena);let fallTime=2,pending=0,realTime=0,velocity=0,lastMove=0;
 const bind=(type,fn)=>cv.addEventListener(type,fn,{signal:host.signal});
 function resize(){
   const w=arena.clientWidth,h=arena.clientHeight;if(!w||!h)return;
   const width=Math.min(w,(h-Math.min(105,h*.18))/1.5);
   k=Math.min(1.4,width*devicePixelRatio/1024);
   cv.width=Math.round(1024*k);cv.height=Math.round(1536*k);
   cv.style.cssText="width:"+width+"px;height:"+width*1.5+"px;top:"+(-Math.min(52,h*.06))+"px;left:0";
 }
 function reset(){
   blades.beamOff();pid=null;fx.reset();fallTime=2;physics.reset();drops=[];pools=[];paper=[];burst=[];lastPour=blast=ignition=-1;crackle=0;pieces=original.slice();clock=age=count=air=0;
   stamp=-1;done=new Set();marks=[];trail=[];phase="idle";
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
    rims:null,gen:q.gen+1,age:q.age,wait:0,slid:0,slide:false,edges:[...q.edges,Object.assign(h.ends.slice(),{burn:sword==='beam'?clock:null})],
    vx:q.vx-q.spin*(s*(a-q.a)+c*(b-q.b))+dir*(c*h.nx-s*h.ny)*13,
    vy:q.vy+q.spin*(c*(a-q.a)-s*(b-q.b))+dir*(s*h.nx+c*h.ny)*5,
    spin:q.spin+dir*.042}
 }
 function prop(n,x,y,size,vx,vy){
   const P=Array.from({length:16},(_,i)=>[x+size*.46*Math.cos(TAU*i/16),y+size*.46*Math.sin(TAU*i/16)]);
   const item={...original[0],P,a:x,b:y,x,y,vx,vy,spin:vx/92,gen:1,mat:[8,8,4,0][n],stock:suiteStockFor(n===2?[.24,13,.36,.06,"porcelain"]:[.82,23,.42,.07,"camera"],P,n+4),sprite:n,size,sx:x,sy:y};
   pieces.push(item);seen.add(item)
 }
 function tidy(){
   if(pieces.length<=100)return;
   const small=pieces.filter(p=>p.gen).sort((a,b)=>area(a.P)-area(b.P));
   for(const q of small){
     if(pieces.length<=100)break;
     physics.remove(q);pieces.splice(pieces.indexOf(q),1)
   }
 }
 function fire(){
   if(ignition<0)return;
   const age=clock-ignition,flame=images["art/flame.webp"],smoke=images["interiors/layers/plume.webp"];
   const parts=pieces.filter(q=>!q.i);
   if(!parts.length){ignition=-1;return}
   // Track a point on the hood as it falls or gets sliced again.
   const hood=parts.find(p=>Matter.Vertices.contains(p.P.map(([x,y])=>({x,y})),{x:503,y:880}));
   const q=hood||
     parts.reduce((a,b)=>area(a.P)>area(b.P)?a:b);
   const [x,y]=worldPoint(q,hood?[503,880]:[q.a,q.b]);
   const scale=clamp(Math.sqrt(area(q.P))/283,.31,1)*Math.min(1,age*9);
   g.save();g.translate(x,y);g.scale(scale,scale);
   for(let i=0;i<3;i++){
     const t=(age*.54+i/3)%1,w=190+352*t;
     g.globalAlpha=.43*Math.sin(Math.PI*t)*Math.min(1,age*2);
     g.drawImage(smoke,-w*.5+Math.sin(clock*2+i)*38,-w*.66-t*312,w,w*.667)
   }
   g.globalAlpha=1;g.globalCompositeOperation="screen";
   const glow=g.createRadialGradient(0,-18,0,0,-18,227);
   glow.addColorStop(0,"#ff690089");glow.addColorStop(1,"#ff320000");g.fillStyle=glow;g.fillRect(-227,-245,454,454);
   for(let i=0;i<8;i++){
     const t=(age*1.46+i*.377)%1,d=96+89*Math.sin(Math.PI*t);
     const h=d*(.87+.22*Math.sin(i*71+age*6));
     g.globalAlpha=Math.sin(Math.PI*t)*.88;
     g.drawImage(flame,(i%4-1.5)*56-d/2+Math.sin(age*4+i)*11,-h-79*t,d,h)
   }
   g.restore()
 }
 function hero(pair){

   if(id==="tv"){
     for(const [j,q] of pair.entries()){
       const sign=q.y===pair[1-j].y?(q.x<512?-1:1):q.y<pair[1-j].y?-1:1;
       q.front=sign<0;q.vx=sign*66;q.vy=0;q.spin=sign*.24;q.screen=true;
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
       prop(n,512+j*82,775,contents.length>1?170:293,j*210+rnd(-61,61),n===2?rnd(-853,-756):-636)
     });
     osc("triangle",316,85,.22,.34)
   }
   return pair
 }
 function strike(A,Z){
   let hit=false;
   for(const q of pieces.slice()){
     if(seen.has(q)||!pieces.includes(q)||q.wait>0)continue;
     const h=section(q,A,Z);if(!h)continue;
     if(sword==="beam")fx.burn(worldPoint(q,h.ends[0]),worldPoint(q,h.ends.at(-1)));
     const first=!done.has(q.i);done.add(q.i);
     if(first&&id==="moving"&&q.i===0)stroke.blocked=true;
     let pair=h.ps.map((P,j)=>child(q,P,j,h));
     physics.remove(q);
     if(q.i===t.whisky)startFlow(q,pair);
     if(first&&id==="wedding"&&q.i===1)pair=cupTower(q,h);
     if(q.stock.voice==="cake")crumbs(q,h);
     if(q.balloon){pop(q);pair=[]}
     if(first&&!q.i)pair=hero(pair);
     if(pair.length===2){
       const drive=Math.sign(Z[0]-A[0])||1;
       const [a,b]=pair,span=hyp(a.x-b.x,a.y-b.y)||1;
       const shear=(b.y-a.y)/span;
       for(const p of pair){
         const kg=suiteWeight(p),v=p.stock.voice;
         const seated=boxOf(p.P).b>=physics.ground(p)-8;
         const side=p.x<q.x?-1:1;
         const onBase=!q.gen&&seated;
         const resistance=1/(1+Math.sqrt(kg)*.42);
         const upper=(p===a?shear:-shear)>.18;
         const soft=v==="cake"||v==="cloth"||v==="rug";
         const kick=(28+144*resistance)*(soft?.56:1)*(q.gen?.52:1);
         const across=upper?drive*Math.abs(shear):side*.54;
         p.vx+=kick*across*(onBase?.31:1);
         p.spin+=kick*(onBase?.0009:.0034)*across;
         if(!q.gen){
           p.slide=upper&&!seated;
           if(id==="museum"&&!q.i){
             p.vx=seated?side*35:drive*157;p.vy=0;p.spin=seated?side*.065:drive*.18
           }else if(v==="cake"){
             p.vy=0;p.spin=seated?side*.024:drive*.1;
             p.vx=seated?side*14:drive*138
           }else if((v==="steel"&&p.stock.kg>60)||v==="stone"){
             p.vx=seated?side*19:drive*(v==="stone"?63:146);
             p.vy=0;p.spin=seated?side*.022:drive*.113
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
     if(clock-stamp>.056&&!q.balloon){
       stamp=clock;
       if(id==="garage"&&!q.i&&q.sprite===undefined){
         edgeSound(sword);nz("bandpass",1960,188,.96,.22,.58);
         nz("lowpass",570,80,.85,.27,.61,.03);
         osc("sine",145,43,.24,.39)
       }else{edgeSound(sword);suiteFoley(q,false)}
       if(sword==="beam")blades.sizzle(.25,.22);
     }
     hit=true
   }
   if(hit){
     if(!scored){host.noteSwing(A,Z);$("read").textContent=++count+" 太刀";scored=true}
     if(!ken)feedback.emit("cut",sword,Z[0]-A[0],Z[1]-A[1]);
     tidy();
   }
 }
 function sweep(A,Z){
   const lines=sword==="claw"?clawLines(A,Z,32):[[A,Z]];
   for(const [lane,[a,b]] of lines.entries()){
     if(sword==="claw")seen.clear();
     if(ken){
       let hit=false;
       const group=(stroke.lanes??=[])[lane]??=new Set();
       for(const q of pieces){
         const h=section(q,a,b);if(!h)continue;
         hit=true;
         if(group.has(q))continue;
         group.add(q);
         fx.mark(worldPoint(q,h.ends[0]),worldPoint(q,h.ends.at(-1)),sword==="beam");
         if(!stroke.sounded){
           edgeSound(sword);stroke.sounded=true;
           feedback.emit("cut",sword,b[0]-a[0],b[1]-a[1]);
           $("read").textContent=(count+(++pending))+" 太刀"
         }
       }
       if(hit)marks.push([a,b,stroke])
     }else strike(a,b);
     trail.push([a,b,realTime])
   }
 }
 function point(e){return canvasPoint(cv,e,k)}
 function move(e){
   if(pid!==e.pointerId||phase!=="cut"||(ken&&age>=3))return;
   const z=point(e),dx=z[0]-last[0],dy=z[1]-last[1],len=hyp(dx,dy);
   if(len<5)return;
   if(sword==="beam"){
     const now=performance.now();
     velocity=len/2.55*1000/Math.max(4,now-lastMove);lastMove=now
   }
   if(stroke.dx*dx+stroke.dy*dy<0||stroke.ax*dx+stroke.ay*dy<.45*len){seen.clear();scored=false;stroke={}}
   if(stroke.ax===undefined){stroke.ax=dx/len;stroke.ay=dy/len}
   stroke.dx=dx;stroke.dy=dy;sweep(last,z);last=z
 }
 function lift(e){
   if(pid===null||e&&pid!==e.pointerId)return;
   if(e&&e.type==="pointerup")move(e);
   pid=null;blades.beamOff();age=0;
   if(ken&&marks.length){phase="beat";feedback.emit("lift",sword);blades.sheathe()}else phase="idle"
 }
 bind("pointerdown",e=>{
   if(phase!=="idle"||pathA.freeze)return;
   audio();cv.setPointerCapture(e.pointerId);pid=e.pointerId;last=point(e);age=0;phase="cut";
   if(ken)feedback.emit("touch",sword);
   host.beginSwing();pending=0;seen=new Set();scored=false;stroke={};marks=[];
   if(sword==="beam"){velocity=0;lastMove=performance.now();blades.beamOn();blades.move(true,0)}else if(ken)blades.ready()
 });
 bind("pointermove",move);for(const e of ["pointerup","pointercancel","lostpointercapture"])bind(e,lift);
 function step(dt){
   if(phase==="end")return;
   realTime+=dt;age+=dt;
   if(sword==="beam"&&pid!==null&&(!ken||age<3)){
     velocity*=Math.exp(-dt*6);blades.move(true,velocity)
   }
   trail=trail.filter(l=>realTime-l[2]<.135);
   const frozen=ken&&(phase==="cut"||phase==="beat"&&age<.45);
   fx.step(dt,frozen);
   if(frozen){
     if(sword==="beam"&&phase==="cut"&&age>=3&&age-dt<3)blades.beamOff();
     return
   }
   if(phase==="beat")fallTime=0;
   fallTime+=dt;dt*=practiceFall(fallTime);clock+=dt;
   if(phase==="release"&&age>=.32)phase="idle";
   if(phase==="beat"&&age>=.45){
     const before=new Set(pieces);
     blades.scatter(new Set(marks.map(m=>m[2])).size,"desk");
     feedback.emit("release",sword);let prior;
     for(const [a,b,key] of marks){if(sword==="claw")seen.clear();if(prior!==key){seen.clear();scored=false;prior=stroke=key}strike(a,b)}
     const falling=pieces.filter(q=>!before.has(q)&&q.gen);
     falling.forEach((q,i)=>q.wait=i*Math.min(.009,.055/falling.length));
     $("read").textContent=count+" 太刀";phase="release";age=0;marks=[]
   }



   if(clock>=air&&!document.hidden&&!mute){
     air=clock+1.5;nz("bandpass",t.air,t.air*.88,1.8,2.1,.054,0,false,.51)
   }
   paperStep(dt);burstStep(dt);
   physics.advance(dt,pieces);pour(dt)
 }
 function rims(q){
   // Only actual polygon sides on a cut line can expose a section.
   const sides=[];
   for(let i=0;i<q.P.length;i++){
     const [x,y]=q.P[i],[u,v]=q.P[(i+1)%q.P.length],L=hyp(u-x,v-y);
     if(L<3)continue;
     const on=([a,b])=>Math.abs((a-x)*(v-y)-(b-y)*(u-x))<.035*L;
     const edge=q.edges.find(e=>on(e[0])&&on(e[e.length-1]));if(!edge)continue;
     const w=Math.min(id==="museum"&&!q.i?10:q.stock.depth,L*.16,Math.sqrt(area(q.P))*.178);
     const theta=Math.atan2(v-y,u-x),dir=(q.b-y)*(u-x)<(q.a-x)*(v-y)?-1:1;
     const dx=(u-x)/L,dy=(v-y)/L;
     let start=null;
     for(let j=0;j<=Math.ceil(L);j++){
       const visible=j<L&&(q.sprite!==undefined||q.art.solid(x+j*dx-dy*dir,y+j*dy+dx*dir));
       if(visible&&start===null)start=j;
       if(!visible&&start!==null){
         const length=j-start;
         if(length>2)sides.push({burn:edge.burn,x:x+start*dx,y:y+start*dy,L:length,w:Math.min(w,length*.16),theta,dir});
         start=null
       }
     }
   }
   return sides
 }
 function surface(q){
   const {cell,voice}=q.stock;
   const cw=cores.width/2,ch=cores.height/4;
   const cx=(cell%2+.5)*cw,cy=((cell>>1)+.5)*ch;
   for(const {x,y,L,w,theta,dir,burn} of q.rims??=rims(q)){
     const facing=dir*Math.cos(theta+q.r);
     // Foreshortening hides most of the underside. Show the cut inside the silhouette.
     const depth=w*(.52+.44*Math.max(0,facing)-.32*Math.max(0,-facing));
     const curved=["cake","bottle","porcelain","rubber","pot","water","hollow","rug"].includes(voice);
     const lip=Math.min(depth*(curved?2.3:1.08),L*(curved?.46:.19));
     g.save();g.translate(x,y);g.rotate(theta);g.scale(1,dir);
     g.beginPath();g.moveTo(0,0);g.lineTo(L,0);
     g.quadraticCurveTo(L-lip*.61,depth,L-lip,depth);
     g.lineTo(lip,depth);g.quadraticCurveTo(lip*.61,depth,0,0);g.clip();
     // A single macro crop rather than a repeating tile. Bound stretching on thin cuts.
     const srcW=cw*.91,srcH=clamp(srcW*depth*2.55/L,ch*.22,ch*.88);
     if(Math.cos(theta)<0){g.translate(L,0);g.scale(-1,1)}
     if(voice==="bottle"&&q.art.drained)g.globalAlpha=clamp(1-q.age*.42,.32,1);
     g.drawImage(cores,cx-srcW/2,cy-srcH/2,srcW,srcH,0,0,L,depth);
     g.globalAlpha=1;
     const shade=g.createLinearGradient(0,0,0,depth);
     const soft=voice==="cake"||voice==="paper"||voice==="cloth";
     shade.addColorStop(0,soft?"#6b351c70":"#0d0c0cd9");
     shade.addColorStop(.13,soft?"#fff4d922":"#fff8e52b");
     shade.addColorStop(.68,facing>0?"#140a0208":"#0d090745");
     shade.addColorStop(.94,soft?"#8d572322":"#0b0c1363");
     shade.addColorStop(1,soft?"#ffeac733":"#dfedff65");
     g.fillStyle=shade;g.fillRect(0,0,L,depth);
     if(burn!=null){
       const band=Math.min(15,depth);
       g.fillStyle="#281109dc";g.fillRect(0,0,L,band*.68);
       g.globalAlpha=clamp(1-(clock-burn)/2,0,1);
       const heat=g.createLinearGradient(0,0,0,band);
       heat.addColorStop(0,"#fff3bc");heat.addColorStop(.23,"#ff800d");
       heat.addColorStop(.54,"#fa2400");heat.addColorStop(1,"#bf150000");
       g.fillStyle=heat;g.fillRect(0,0,L,band)
     }
     g.restore()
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
   const active=pieces.slice();

   active.sort((a,b)=>order(a)-order(b));
   if(id==="tv"||id==="museum"){
     const support=id==="tv"?6:2;
     for(const p of active)if(p.i===support&&!p.gen){contact(p);draw(p)}
     for(let j=active.length-1;j>=0;j--)if(active[j].i===support&&!active[j].gen)active.splice(j,1)
   }
   for(const p of active){contact(p);draw(p)}
   splash();
   drawSheets();fire();drawBurst();fx.paint();
   g.lineCap="round";
   for(const [a,b,start] of trail){
     g.save();g.globalAlpha=1-(realTime-start)/.135;
     g.beginPath();g.moveTo(...a);g.lineTo(...b);
     g.strokeStyle=sword==="beam"?"#ff6612":"#23bdf5";g.lineWidth=12;g.stroke();
     g.strokeStyle="white";g.lineWidth=4;g.stroke();g.restore()
   }
   if(pid!==null&&sword==="beam")blades.tip(g,...last)
 }
 arena.classList.add("suite");arena.style.backgroundImage="linear-gradient(#100c09de,#100c09ed),url(./public/"+t.card+")";
 stamp=-1;resize();reset();
 return {step,render,resize,reset,finish,interrupt:()=>lift(),cancel(){fx.reset();blades.beamOff();arena.classList.remove("suite");arena.style.backgroundImage="";end.hidden=true;cv.style.cssText=""},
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

   const {grip,bounce,voice}=q.stock;
   const light=suiteWeight(q)<.08;
   const opt={friction:q.slide?(voice==="cake"?.023:.062):grip,
     frictionStatic:q.slide?.045:grip+.26,frictionAir:light?.026:voice==="cloth"?.02:.006,
     restitution:bounce,slop:.038,sleepThreshold:40,
     collisionFilter:{category:lane,mask:floor|lane}};
   const b=shape(q,opt);
   // Compress extreme mass ratios between neighbouring props for the solver.
   M.Body.setMass(b,Math.max(.028,Math.pow(q.stock.kg,.67)*area(q.P)/q.stock.whole));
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

     const hit=a.isStatic?b:b.isStatic?a:(a.mass>b.mass?a:b);
     const q=hit.roomPiece;
     if(!q||q.paper)continue;
     last=now;
     suiteFoley(q,true,speed);
     if(speed>5&&suiteWeight(q)>2)feedback.contact({bodyA:a,bodyB:b},plane(q)*k);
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
       if(q.slide&&(q.slid+=1/120)>.28){
         b.friction=q.stock.grip;b.frictionStatic=q.stock.grip+.26;q.slide=false
       }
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
