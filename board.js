"use strict";
function makeBoard(target,images,host){
 const cv=$("mat"),g=cv.getContext("2d"),root=target.id==="root",L=318,R=root?L*images[target.extra[0]].height/images[target.extra[0]].width/2:21;
 const skin=mk(512,1536),b=skin.getContext("2d"),face=images[target.extra[1]];
 b.translate(512,0);b.rotate(Math.PI/2);b.drawImage(images[target.extra[0]],0,0,1536,512);
 let pieces=[],ken=host.ken,sword=host.effect,W,H,k,t=0,unit,pointer=null,last,phase,age,count,marks,glint,trail=[];
 const fx=practiceLight(g);let realTime=0;
 let velocity=0,stamp=0;
 const bind=(type,fn)=>bladeListener(cv,type,fn,{signal:host.signal});
 // Sample the actual silhouette along the length. The two ends have different radii.
 const outline=[];
 {
   const data=b.getImageData(0,0,512,1536).data;
   for(let i=0;i<=80;i++){
     const y=Math.min(1535,Math.round(i*1535/80));
     let lo=512,hi=-1;
     for(let x=0;x<512;x++)if(data[(y*512+x)*4+3]>28){lo=Math.min(x,lo);hi=x}
     if(hi<lo){outline.push(outline.at(-1)||[-R/2,R/2]);continue}
     outline.push([(lo/256-1)*R,(hi/256-1)*R]);
   }
 }
 function vegetableBake(q){
   const w=Math.ceil((R*2+8)*unit);
   const ys=q.P.map(p=>p[1]),lo=Math.max(0,Math.min(...ys)-5);
   const h=Math.ceil((Math.min(L+2,Math.max(...ys)+5)-lo)*unit);
   const canvas=mk(w,h),c=canvas.getContext("2d");
   c.scale(unit,unit);c.translate(R+4,-lo);
   c.save();c.beginPath();for(const p of q.P)c.lineTo(...p);c.closePath();c.clip();
   c.drawImage(skin,-R,0,2*R,L);c.restore();
   q.caps=[];
   for(let i=0;i<q.P.length;i++){
     const a=q.P[i],z=q.P[(i+1)%q.P.length],dx=z[0]-a[0],dy=z[1]-a[1],len=hyp(dx,dy);
     if(len<2||hullDist(rootHull,(a[0]+z[0])/2,(a[1]+z[1])/2)<.2)continue;
     const x=(a[0]+z[0])/2,y=(a[1]+z[1])/2,angle=Math.atan2(dy,dx);
     // Clockwise in local math coordinates. Positive depth points into the piece.
     const span=Math.max(...q.P.map(([px,py])=>((px-x)*dy-(py-y)*dx)/len));
     const [left,right]=outline[clamp(Math.round(y*80/L),0,80)];
     const width=right-left,depth=Math.min(span*.46,len*.3,width*.29);
     if(depth<.18)continue;
     const burn=q.burns?.find(b=>hullDist([b.p,b.z],x,y)<.15&&Math.abs((b.z[0]-b.p[0])*dy-(b.z[1]-b.p[1])*dx)<.02*len);
     q.caps.push({x,y,angle,len,depth,burn});
     c.save();c.beginPath();for(const p of q.P)c.lineTo(...p);c.closePath();c.clip();
     c.translate(x,y);c.rotate(angle);c.scale(1,-1);
     c.beginPath();c.moveTo(-len/2,0);c.ellipse(0,0,len/2,depth,0,0,Math.PI);c.clip();
     c.fillStyle=root?"#ece5cd":"#bed686";c.fillRect(-len/2,0,len,depth);
     if(Math.abs(dy)<len*.63){
       const size=Math.max(len,width);
       c.drawImage(face,-size/2,-size/2+depth*.45,size,size);
     }else{
       const flesh=c.createLinearGradient(0,0,0,depth);
       [root?"#dfd7bb":"#8ab24d",root?"#fffced":"#eef5b6",root?"#e8ddc0":"#b1c775"].forEach((v,i)=>flesh.addColorStop(i/2,v));
       c.fillStyle=flesh;c.fillRect(-len/2,0,len,depth);
       for(let j=0;j<len;j+=3.4){
         const u=j-len/2,v=depth*(.48+.12*Math.sin(j*.7));
         c.fillStyle=j%2<1?"#fffefbb3":"#97784149";
         c.beginPath();c.ellipse(u,depth*(.5+.46*Math.cos(j*5)),8,.26,.02,0,TAU);c.fill();
         if(!root&&depth>3){c.beginPath();c.ellipse(u,v,1.7,.78,.17,0,TAU);c.fillStyle="#99a44c";c.fill();c.fillStyle="#ffffdc";c.beginPath();c.ellipse(u,v-.32,1.54,.64,.17,0,TAU);c.fill()}
       }
     }
     const shade=c.createLinearGradient(0,0,0,depth);
     const colors=burn?["#0d0705fa","#47200bc9","#26140cd9","#0b0504ff"]:["#59452955","#ffffff22","#ffffff06","#51452777"];
     colors.forEach((v,i)=>shade.addColorStop(i/3,v));c.fillStyle=shade;c.fillRect(-len/2,0,len,depth);
     if(burn){c.strokeStyle="#190b06";c.lineWidth=1.9;c.stroke()}
     c.restore();
   }
   return {c:canvas,w,h,sx:0,sy:0,lo}
 }
 const rootHull=outline.map((a,i)=>[a[0],i*L/80]).concat(outline.map((a,i)=>[a[1],i*L/80]).reverse());
 function bake(q){q.cache=vegetableBake(q);return q}
 function freeBoard(cache){
   if(cache?.c){cache.c.width=cache.c.height=1}
   else release(cache)
 }
 function clean(){for(const p of pieces)freeBoard(p.cache);pieces=[]}
 function reset(){
   if(pointer!==null){if(cv.hasPointerCapture(pointer))cv.releasePointerCapture(pointer);blades.beamOff()}
   mix.setPhase("");last=null;insideBand=false;over=false;
   glint=null;fx.reset();fallTime=2;clean();pointer=null;count=0;marks=[];phase="idle";age=0;trail=[];host.startSwings();
   pieces=[bake({P:rootHull,x:0,y:0,dx:0,dy:0,angle:0,turn:0,at:0})];
   $("read").textContent="0 太刀"
 }
 function resize(){
   const rect=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio,2),s=Math.min(rect.width/390,rect.height/495);
   if(!s)return;
   k=d*s;W=rect.width/s;H=rect.height/s;
   cv.width=rect.width*d;cv.height=rect.height*d;
   unit=Math.min(2.5,k*1.15);
   if(!phase)reset();else for(const q of pieces){freeBoard(q.cache);bake(q)}
 }
 function sound(){
   if(phase!=='release'&&practiceHit(sword,'wet'))return;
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
 function queue(a,z,group){
   if(cut(a,z,0,true)){marks.push(Object.assign([a,z],{group}));if(!practiceHit(sword,"wet"))edgeSound(sword);feedback.emit("cut",sword==="kitchen"?"chop":sword,z.x-a.x,z.y-a.y);$("read").textContent=(count+marks.length)+" 太刀"}
 }
 function cut(a,z,delay=0,preview=false){
   const dx=z.x-a.x,dy=z.y-a.y,len=hyp(dx,dy);
   if(!len)return false;
   let hit=false;
   for(const q of [...pieces]){

     const A=local(q,a),B=local(q,z),u=B[0]-A[0],v=B[1]-A[1];
     const [p1,p2]=split(q.P,...A,-v/len,u/len);
     if([p1,p2].some(p=>p.length<3||area(p)<22))continue;
     const along=p1.filter(p=>Math.abs((p[0]-A[0])*v-(p[1]-A[1])*u)<.01*len).map(p=>((p[0]-A[0])*u+(p[1]-A[1])*v)/(len*len));
     if(!along.length||Math.min(...along)>1||Math.max(...along)<0)continue;
     if(preview||sword==="beam"){
       const edge=p1.filter(p=>Math.abs((p[0]-A[0])*v-(p[1]-A[1])*u)<.01*len)
         .sort((p,r)=>(p[0]-r[0])*u+(p[1]-r[1])*v);
       if(edge.length>=2){
         const start=world(q,edge[0]),end=world(q,edge.at(-1));
         if(preview)fx.mark(start,end,sword==="beam");
         else fx.burn(start,end)
       }
       if(preview){hit=true;continue}
     }
     const next=[p1,p2].map((P,index)=>{
       const c=cen(P),sign=index?-1:1,thin=area(P)<4*R*R;
       const Q={...q,P,cache:null,at:t+delay,hold:realTime+(sword==="katana"?.1:0)};
       if(sword==="beam"){
         Q.burns=[];
         for(let i=0;i<P.length;i++){
           const p=P[i],z=P[(i+1)%P.length];
           if(Math.abs((p[0]-A[0])*v-(p[1]-A[1])*u)<.01*len&&Math.abs((z[0]-A[0])*v-(z[1]-A[1])*u)<.01*len)
             Q.burns.push({p,z,at:realTime});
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
       const push=sword==="kitchen"?3:sword==="claw"?2.8:6,slide=sword==="katana"?11:0;
       const twist=sign*(sword==="claw"?.012:thin?.068:.019),target=clamp(q.angle+twist,-.22,.22);
       const [wx,wy]=world(q,c),[rx,ry]=world({...q,angle:target},c);
       Q.dx=clamp(q.dx+wx-rx+sign*(slide*dx-push*dy)/len,-42,42);
       Q.dy=clamp(q.dy+wy-ry+sign*(slide*dy+push*dx)/len,-57,57);
       Q.turn=target;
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
     count++;host.noteSwing([a.x,a.y],[z.x,z.y]);$("read").textContent=count+" 太刀";
     glint={x0:a.x,y0:a.y,x1:z.x,y1:z.y,t:0};sound();if(!ken)feedback.emit("cut",sword==="kitchen"?"chop":sword,dx,dy);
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
   const near=pieces.some(q=>{const [x,y]=local(q,z);return y>=-3&&y<=L+3&&Math.abs(x)<R+11});
   if(near)insideBand=true;
   if(!near&&insideBand){strike(anchor,z);insideBand=false;anchor=z;last=z;return}
   if(!near&&!insideBand&&Math.abs(z.y-last.y)>R*2+15&&z.y*last.y<0)strike(last,z);
   if(!near)anchor=z;
   last=z
 }
 function gap(x){const [l,r]=outline[clamp(Math.round((x+L/2)*80/L),0,80)];return clamp((r-l)*.23,4,18)}
 function strike(a,z){
   if(hyp(z.x-a.x,z.y-a.y)<9)return;
   if(sword==="claw"){
     const group={};
     for(const [[x,y],[u,v]] of clawLines([a.x,a.y],[z.x,z.y],gap((a.x+z.x)/2))){
       if(!ken)cut({x,y},{x:u,y:v});
       else queue({x,y},{x:u,y:v},group)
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
   if(ken&&marks.length){phase="beat";age=0;feedback.emit("lift",sword);blades.sheathe();if(sword!=="claw")marks.sort((a,b)=>a[0].x-b[0].x)}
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
   realTime+=dt;age+=dt;if(glint)glint.t+=dt;trail=trail.filter(a=>(a.l=.2-realTime+a.t)>(sword==="katana"?0:.095));
   if(sword==="beam"&&pointer!==null){velocity*=Math.exp(-dt*6);blades.move(!over,velocity)}
   if(ken&&phase==="cut"&&age>=3&&!over){over=true;if(sword==="beam")blades.beamOff()}
   const frozen=ken&&(phase==="cut"||phase==="beat"&&age<mix.beat);
   fx.step(dt,frozen);
   if(frozen)return;
   if(phase==="beat")fallTime=0;
   fallTime+=dt;t+=dt*practiceFall(fallTime);
   if(phase==="beat"&&age>=mix.beat){phase="release";age=0;landed=count;blades.scatter(marks.length,"board");feedback.emit("release",sword)}
   if(phase==="release"&&age>=0){
     if(marks.length){const group=marks[0].group;do{cut(...marks.shift())}while(group&&marks[0]?.group===group);age=-Math.min(.084,.95/(marks.length+1))}
     else if(age>.42){$("read").textContent=count+" 太刀";phase="idle";if(count>landed)pathA.complete(target.id,count-landed,true)}
   }

   for(const q of pieces){
     if(t<q.at||realTime<q.hold)continue;const u=Math.min(1,dt*practiceFall(fallTime)*11);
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

     g.drawImage(c.c,c.sx,c.sy,c.w,c.h,-R-4,c.lo-L/2,c.w/unit,c.h/unit);
     g.shadowColor="transparent";g.translate(0,-L/2);
     g.beginPath();for(const p of q.P)g.lineTo(...p);g.closePath();g.clip();
     for(const {x,y,angle,len,depth,burn} of q.caps){
       if(!burn||realTime-burn.at>=1.5)continue;
       g.save();g.translate(x,y);g.rotate(angle);g.globalAlpha=clamp(1-(realTime-burn.at)/1.5,0,1);
       g.beginPath();g.ellipse(0,0,len/2,depth,0,Math.PI,TAU);g.closePath();
       for(const [w,color] of [[4,"#ff260688"],[2,"#ff4208"],[.72,"#ffdd80"]]){g.lineWidth=w;g.strokeStyle=color;g.stroke()}
       g.restore()
     }
     g.restore()
   }
 function render(){
   g.setTransform(k,0,0,k,W*k/2,H*k/2);paintBase(g);
   for(const q of pieces.slice().sort((a,b)=>a.y-b.y))paintPart(g,q);fx.paint();
   if(sword==="beam"&&last&&pointer!==null)blades.tip(g,last.x,last.y);
   g.strokeStyle=sword==="beam"?"#eacaff":pathA.light;g.lineWidth=2;g.beginPath();

   if(practiceStroke(g,trail,sword,glint))return;
   if(sword==="claw"){g.stroke();clawTrail(g,trail,gap(last?.x||0));return}
   trail.forEach((a,i)=>i?g.lineTo(a.x,a.y):g.moveTo(a.x,a.y));
   if(sword==="beam"){
     g.save();g.lineCap="round";g.lineJoin="round";
     for(const [w,c] of [[23,"#ff300855"],[11,"#ff640ed6"],[5,"#ffcd82"],[2,"white"]]){g.strokeStyle=c;g.lineWidth=w;g.stroke()}
     g.restore()
   }else g.stroke()
 }
 resize();
 return {surface(){return {scale:k,parts:pieces,floor:H*.41,paintBase(g){g.translate(W/2,H/2);paintBase(g);g.translate(-W/2,-H/2)},paintPart(g,q){g.translate(W/2,H/2);paintPart(g,q,true)},polygon:q=>q.P.map(([x,y])=>[W/2+world(q,[x,y])[0],H/2+world(q,[x,y])[1]])}},step,render,reset,resize,cancel(){pointer=null;marks=[];trail=[];mix.setPhase('');clean()},interrupt:()=>end(),get locked(){return phase!=="idle"},switchBlade(id){sword=id;gear.preview(id)},ken(v){ken=v},get state(){return {count,parts:pieces,sword,phase}}}
}
