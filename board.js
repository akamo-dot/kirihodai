"use strict";
function makeBoard(target,images,host){
 const cv=$("mat"),g=cv.getContext("2d"),root=target.id==="root",L=318,R=root?L*images[target.extra[0]].height/images[target.extra[0]].width/2:21;
 const skin=mk(512,1536),b=skin.getContext("2d"),face=images[target.extra[1]];
 b.translate(512,0);b.rotate(Math.PI/2);b.drawImage(images[target.extra[0]],0,0,1536,512);
 const inside=mk(128,768),f=inside.getContext("2d");
 f.drawImage(face,0,face.height*.44,face.width,face.height*.12,0,0,128,768);
 const art={skin,face,long:inside,veg:true};
 let pieces=[],ken=host.ken,sword=host.effect,W,H,k,t=0,ctx,pointer=null,last,phase,age,count,marks,trail=[],idle=0;
 const fx=practiceLight(g);let realTime=0;
 let velocity=0,stamp=0;
 const bind=(type,fn)=>bladeListener(cv,type,fn,{signal:host.signal});
 // Sample the actual silhouette along the length. The two ends have different radii.
 const outline=[];
 if(root){
   const data=b.getImageData(0,0,512,1536).data;
   for(let i=0;i<=80;i++){
     const y=Math.min(1535,Math.round(i*1535/80));
     let lo=512,hi=-1;
     for(let x=0;x<512;x++)if(data[(y*512+x)*4+3]>28){lo=Math.min(x,lo);hi=x}
     if(hi<lo){outline.push(outline.at(-1)||[-R/2,R/2]);continue}
     outline.push([(lo/256-1)*R,(hi/256-1)*R]);
   }
 }
 function rootBake(q){
   const unit=ctx.unit,w=Math.ceil((R*2+8)*unit);
   const ys=q.P.map(p=>p[1]),lo=Math.max(0,Math.min(...ys)-5);
   const h=Math.ceil((Math.min(L+2,Math.max(...ys)+5)-lo)*unit);
   const canvas=mk(w,h),c=canvas.getContext("2d");
   c.scale(unit,unit);c.translate(R+4,-lo);
   c.save();c.beginPath();for(const p of q.P)c.lineTo(...p);c.closePath();c.clip();
   c.drawImage(skin,-R,0,2*R,L);c.restore();
   for(let i=0;i<q.P.length;i++){
     const a=q.P[i],z=q.P[(i+1)%q.P.length],dx=z[0]-a[0],dy=z[1]-a[1],len=hyp(dx,dy);
     if(len<2||hullDist(rootHull,(a[0]+z[0])/2,(a[1]+z[1])/2)<.2)continue;
     const thick=Math.min(len*.29,7);
     c.save();c.translate((a[0]+z[0])/2,(a[1]+z[1])/2);c.rotate(Math.atan2(dy,dx));
     c.drawImage(face,-len/2,-thick/2,len,thick);c.restore();
   }
   return {c:canvas,w,h,sx:0,sy:0,lo}
 }
 const rootHull=outline.map((a,i)=>[a[0],i*L/80]).concat(outline.map((a,i)=>[a[1],i*L/80]).reverse());
 function bake(q){q.cache=root?rootBake(q):ctx.bake({...q,tip:0});return q}
 function freeBoard(cache){
   if(root&&cache?.c){cache.c.width=cache.c.height=1}
   else release(cache)
 }
 function clean(){for(const p of pieces)freeBoard(p.cache);pieces=[]}
 function reset(){
   if(pointer!==null){if(cv.hasPointerCapture(pointer))cv.releasePointerCapture(pointer);blades.beamOff()}
   mix.setPhase("");last=null;insideBand=false;over=false;
   fx.reset();fallTime=2;clean();pointer=null;count=0;marks=[];phase="idle";age=0;idle=0;trail=[];host.startSwings();
   pieces=[bake({P:root?rootHull:[[-R,0],[R,0],[R,L],[-R,L]],T:[{y:0,a:0,b:0}],B:[{y:L,a:0,b:0}],x:0,y:0,dx:0,dy:0,angle:0,turn:0,at:0})];
   $("read").textContent="0 太刀"
 }
 function resize(){
   const rect=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio,2),s=Math.min(rect.width/390,rect.height/495);
   if(!s)return;
   k=d*s;W=rect.width/s;H=rect.height/s;
   cv.width=rect.width*d;cv.height=rect.height*d;
   ctx=cylinder({R,TOP:0,GY:L,H:500,S:s,dpr:d,images:art});reset()
 }
 function sound(){
   if(!mix.old&&sword!=="beam"&&phase!=="release")return materialCut("wet",88);
   if(sword==="beam"){blades.hit("beam");blades.sizzle(.26,.28);return}
   if(sword==="claw")return edgeSound(sword);
   nz("bandpass",root?1580:4100,root?415:1290,1.25,.093,.81,0,false,.001);
   nz("highpass",root?1450:3400,820,.8,.075,.27,.003);
   nz("bandpass",870,335,3,.085,.8,.025,false,.001);
   osc("sine",root?305:430,136,.054,.25,.022)
 }
 function local(q,a){
   const u=a.x-q.x,v=a.y-q.y,c=Math.cos(q.angle),s=Math.sin(q.angle);
   return [-v*c+u*s,u*c+v*s+L/2]
 }
 function world(q,[x,y]){
   const c=Math.cos(q.angle),s=Math.sin(q.angle);
   return [q.x+(y-L/2)*c+x*s,q.y+(y-L/2)*s-x*c]
 }
 function queue(a,z){
   if(cut(a,z,0,true)){marks.push([a,z]);edgeSound(sword);feedback.emit("cut",sword,z.x-a.x,z.y-a.y);$("read").textContent=(count+marks.length)+" 太刀"}
 }
 function cut(a,z,delay=0,preview=false){
   const dx=z.x-a.x,dy=z.y-a.y,len=hyp(dx,dy);
   if(!len)return false;
   let hit=false;
   for(const q of [...pieces]){

     const A=local(q,a),B=local(q,z),u=B[0]-A[0],v=B[1]-A[1];
     const [p1,p2]=split(q.P,...A,-v/len,u/len);
     if([p1,p2].some(p=>p.length<3||area(p)<22))continue;
     const along=q.P.map(p=>((p[0]-A[0])*u+(p[1]-A[1])*v)/(len*len));
     if(Math.min(...along)>1||Math.max(...along)<0)continue;
     if(preview||sword==="beam"){
       const edge=p1.filter(p=>Math.abs((p[0]-A[0])*v-(p[1]-A[1])*u)<.01*len)
         .sort((p,r)=>(p[0]-r[0])*u+(p[1]-r[1])*v);
       if(edge.length>=2){
         const start=world(q,edge[0]),end=world(q,edge.at(-1));
         if(preview)fx.mark(start,end,sword==="beam");
         else if(!root)fx.burn(start,end)
       }
       if(preview){hit=true;continue}
     }
     const slope=clamp(v/(Math.abs(u)<.001?.001:u),-28,28);
     const m=Math.abs(slope)>5?(A[1]+B[1]-slope*(A[0]+B[0]))/2:A[1]-slope*A[0];
     const plane={y:m,a:slope,b:.31+Math.abs(slope)*.44};
     const next=[p1,p2].map(P=>{
       const c=cen(P),sign=c[1]>m+c[0]*slope?1:-1,thin=area(P)<4*R*R;
       const span=Math.max(...P.map(p=>p[1]))-Math.min(...P.map(p=>p[1]));
       const round=(!root||sword!=="beam")&&thin&&span<2.25*R&&Math.abs(slope)<.7&&Math.max(...P.map(p=>p[0]))-Math.min(...P.map(p=>p[0]))>1.85*R;
       const Q={...q,P,cache:null,T:q.T.slice(),B:q.B.slice(),at:t+delay,disc:round?c[1]:0,roll:sign};

       if(sword==="beam"){
         Q.burns=[];
         for(let i=0;i<P.length;i++){
           const p=P[i],z=P[(i+1)%P.length];
           if(Math.abs((p[0]-A[0])*v-(p[1]-A[1])*u)<.01*len&&Math.abs((z[0]-A[0])*v-(z[1]-A[1])*u)<.01*len)
             Q.burns.push({p,z,at:t});
         }
         // Keep only the portion of each old hot edge owned by this child.
         for(const b of q.burns||[]){
           const side=(p)=>((p[0]-A[0])*v-(p[1]-A[1])*u)*Math.sign((c[0]-A[0])*v-(c[1]-A[1])*u);
           const a=side(b.p),z=side(b.z);
           if(a<0&&z<0)continue;
           const mid=b.p.map((x,i)=>x+(b.z[i]-x)*a/(a-z||1));
           Q.burns.push({...b,p:a<0?mid:b.p,z:z<0?mid:b.z})
         }
       }
       (sign>0?Q.T:Q.B).push({...plane,b:thin&&Math.abs(slope)<1?sign*.92:plane.b});
       Q.dx=clamp(q.x+sign*(thin?10:5),-40,40);Q.dy=clamp(q.y+(thin?rnd(22,46):rnd(-12,9)),-57,57);
       if(Math.abs(slope)>4)Q.dy=sign*R*.83;
       Q.turn=clamp(q.angle+sign*(thin?.15:.034),-.22,.22);
       return bake(Q)
     });
     if(next.some(p=>!p.cache)){next.forEach(p=>freeBoard(p.cache));continue}
     freeBoard(q.cache);pieces.splice(pieces.indexOf(q),1,...next);hit=true;
   }
   if(preview)return hit;
   while(pieces.length>40){
     const chip=pieces.reduce((a,b)=>area(a.P)<area(b.P)?a:b);
     freeBoard(chip.cache);pieces.splice(pieces.indexOf(chip),1)
   }
   if(hit){
     count++;idle=0;host.noteSwing([a.x,a.y],[z.x,z.y]);$("read").textContent=count+" 太刀";
     sound();if(!ken)feedback.emit("cut",sword,dx,dy);
     if(!ken)pathA.record(sword==="kitchen"||root?target.id:"practice")
   }
   return hit
 }
 function point(e){const [x,y]=canvasPoint(cv,e,k);return {x:x-W/2,y:y-H/2}}
 let anchor,insideBand,over;
 function move(e){
   if(pointer!==e.pointerId||over)return;
   const z=point(e);trail.push({...z,t:realTime});
   if(!last){anchor=z;last=z;insideBand=false;return}
   const now=performance.now();
   velocity=hyp(z.x-last.x,z.y-last.y)*1000/Math.max(4,now-stamp);stamp=now;
   const near=Math.abs(z.x)<L/2+3&&Math.abs(z.y)<R+11;
   if(near)insideBand=true;
   if(!near&&insideBand){strike(anchor,z);insideBand=false;anchor=z;last=z;return}
   if(!near&&!insideBand&&Math.abs(z.y-last.y)>R*2+15&&z.y*last.y<0)strike(last,z);
   if(!near)anchor=z;
   last=z
 }
 function strike(a,z){
   if(hyp(z.x-a.x,z.y-a.y)<9)return;
   if(sword==="claw"){
     for(const [[x,y],[u,v]] of clawLines([a.x,a.y],[z.x,z.y],12)){
       if(!ken)cut({x,y},{x:u,y:v});
       else queue({x,y},{x:u,y:v})
     }

     return
   }
   if(ken)queue(a,z);
   else cut(a,z)
 }
 function end(e){
   if(pointer===null)return;
   if(e&&e.pointerId!==pointer)return;
   if(e)move(e);
   if(insideBand&&last)strike(anchor,last);
   if(sword==="beam")blades.beamOff();
   pointer=null;last=null;
   if(ken&&marks.length){phase="beat";age=0;feedback.emit("lift",sword);blades.sheathe();marks.sort((a,b)=>a[0].x-b[0].x)}
   else phase="idle"
 }
 bind("pointerdown",e=>{
   if(pointer!==null||phase!=="idle"||pathA.freeze)return;

   audio();if(ken)feedback.emit("touch",sword);host.beginSwing();pointer=e.pointerId;cv.setPointerCapture(pointer);last=null;over=false;phase="cut";age=0;
   velocity=0;stamp=performance.now();
   if(sword==="beam"){blades.loadSnd();blades.beamOn();blades.move(true,0)}else if(ken)blades.ready();move(e)
 });
 bind("pointermove",move);bind("pointerup",end);bind("pointercancel",()=>end());bind("lostpointercapture",()=>end());
 let landed,fallTime=2;
 function step(dt){
   realTime+=dt;age+=dt;trail=trail.filter(a=>realTime-a.t<.105);
   if(sword==="beam"&&pointer!==null){velocity*=Math.exp(-dt*6);blades.move(!over,velocity)}
   if(ken&&phase==="cut"&&age>=3&&!over){over=true;if(sword==="beam")blades.beamOff()}
   const frozen=ken&&(phase==="cut"||phase==="beat"&&age<mix.beat);
   fx.step(dt,frozen);
   if(frozen)return;
   if(phase==="beat")fallTime=0;
   fallTime+=dt;t+=dt*practiceFall(fallTime);idle+=dt;
   if(phase==="beat"&&age>=mix.beat){phase="release";age=0;landed=count;blades.scatter(marks.length,"board");feedback.emit("release",sword)}
   if(phase==="release"&&age>=0){
     if(marks.length){cut(...marks.shift());age=-Math.min(.084,.95/(marks.length+1))}
     else if(age>.42){$("read").textContent=count+" 太刀";phase="idle";if(count>landed)pathA.complete(target.id,count-landed,true)}
   }
   if(phase==="idle"&&idle>1.45&&pieces.length>=5)reset();
   for(const q of pieces){
     if(t<q.at)continue;const u=Math.min(1,dt*practiceFall(fallTime)*11);
     q.x+=(q.dx-q.x)*u;q.y+=(q.dy-q.y)*u;q.angle+=(q.turn-q.angle)*u
   }

 }
 function paintBase(g){
   const bg=images[target.background],w=Math.min(W,H*.82),h=w*bg.height/bg.width;
   g.fillStyle="#181613";g.fillRect(-W/2,-H/2,W,H);if(W>w){g.save();g.globalAlpha=.54;for(let i=1;i*w<W/2+w*.5;i++){for(let side of [-1,1]){g.save();g.translate(side*w*i,0);g.scale(i%2?-1:1,1);g.drawImage(bg,-w/2,-h/2,w,h);g.restore()}}g.restore()}
   g.drawImage(bg,-w/2,-h/2,w,h);
 }
 function paintPart(g,q,mask=false){
     const c=q.cache;if(!c)return;
     g.save();g.translate(q.x,q.y);g.rotate(q.angle-Math.PI/2);
     g.shadowColor=mask?"transparent":"#24150888";g.shadowOffsetX=-4*k;g.shadowBlur=5*k;
     const u=clamp((t-q.at)/.26,0,1);
     if(q.disc&&u>.12){
       const open=.22+.78*Math.sin(u*1.57);
       g.translate(0,q.disc-L/2);if(root){const [a,z]=outline[clamp(Math.round(80*q.disc/L),0,80)];g.translate((a+z)/2,0);g.scale((z-a)/(2*R),(z-a)/(2*R))}g.scale(1,open);g.rotate(q.turn);
       g.drawImage(face,-R-2,-R,2*R,2*R);
       g.shadowColor="transparent";g.drawImage(face,-R,-R,2*R,2*R);
       if(q.burns?.length){
         g.beginPath();g.arc(0,0,R*.94,0,Math.PI*2);
         g.fillStyle="#40160388";g.fill();g.strokeStyle="#35180a";g.lineWidth=4;g.stroke();
         g.globalAlpha=clamp(1-(t-q.burns[0].at)/2,0,1);
         g.strokeStyle="#ff3b09";g.lineWidth=3;g.stroke();
         g.strokeStyle="#ffdb79";g.lineWidth=1;g.stroke()
       }
     }else{
       if(q.roll)g.translate(Math.sin(u*Math.PI)*q.roll*4,0);
       g.drawImage(c.c,c.sx,c.sy,c.w,c.h,-R-4,c.lo-L/2,c.w/ctx.unit,c.h/ctx.unit);
       if(q.burns?.length){
         g.shadowColor="transparent";g.translate(0,-L/2);
         g.beginPath();for(const p of q.P)g.lineTo(...p);g.closePath();g.clip();
         for(const {p,z,at} of q.burns){
           const heat=clamp(1-(t-at)/2,0,1);
           g.beginPath();g.moveTo(...p);g.lineTo(...z);
           for(const [w,color,al] of [[7,"#67360f",.32],[4,"#3c1b0a",.87],[3,"#f53003",heat],[1.4,"#ffad32",heat],[.65,"#fff4cd",heat]]){
             g.lineWidth=w;g.globalAlpha=al;g.strokeStyle=color;g.stroke()
           }
         }
       }
     }
     g.restore()
   }
 function render(){
   g.setTransform(k,0,0,k,W*k/2,H*k/2);paintBase(g);
   for(const q of pieces)paintPart(g,q);fx.paint();
   if(sword==="beam"&&last&&pointer!==null)blades.tip(g,last.x,last.y);
   g.strokeStyle=sword==="beam"?"#eacaff":pathA.light;g.lineWidth=2;g.beginPath();

   if(sword==="claw"){g.stroke();clawTrail(g,trail,12);return}
   trail.forEach((a,i)=>i?g.lineTo(a.x,a.y):g.moveTo(a.x,a.y));
   if(sword==="beam"){
     g.save();g.lineCap="round";g.lineJoin="round";
     for(const [w,c] of [[23,"#ff300855"],[11,"#ff640ed6"],[5,"#ffcd82"],[2,"white"]]){g.strokeStyle=c;g.lineWidth=w;g.stroke()}
     g.restore()
   }else g.stroke()
 }
 resize();
 return {surface(){return {scale:k,parts:pieces,floor:H*.41,paintBase(g){g.translate(W/2,H/2);paintBase(g);g.translate(-W/2,-H/2)},paintPart(g,q){g.translate(W/2,H/2);paintPart(g,q,true)},polygon:q=>q.P.map(([x,y])=>[W/2+y-L/2,H/2-x])}},step,render,reset,resize,cancel(){pointer=null;marks=[];trail=[];mix.setPhase('');clean()},interrupt:()=>end(),get locked(){return phase!=="idle"},switchBlade(id){sword=id;gear.preview(id)},ken(v){ken=v},get state(){return {count,parts:pieces,sword,phase}}}
}
