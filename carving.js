"use strict";
// Coordinates are in the object's unrotated frame. Tiles retain their alpha
// across cuts, including transparent holes and disconnected silhouettes.
const carving=(()=>{
 function smooth(raw){
   let a=[];
   for(const p of raw)if(!a.length||hyp(p[0]-a.at(-1)[0],p[1]-a.at(-1)[1])>1.45)a.push(p);
   if(a.length<2)return [];
   const [x,y]=a[0],d=hyp(x-a.at(-1)[0],y-a.at(-1)[1]);
   const span=Math.max(...a.map(p=>hyp(x-p[0],y-p[1])));
   if(span<5)return [];
   if(a.length>=5&&d<clamp(span*.35,7,23)&&span>12)a.push(a[0]);
   if(a.length===2)return a;
   for(let j=0;j<2;j++){
     let b=[a[0]];
     for(let i=1;i<a.length;i++){
       const [x,y]=a[i-1],[u,v]=a[i];
       b.push([x*.75+u*.25,y*.75+v*.25],[u*.75+x*.25,v*.75+y*.25])
     }
     b.push(a.at(-1));a=b
   }
   return a
 }
 const trace=(g,a)=>{g.beginPath();for(const p of a)g.lineTo(...p);g.lineCap=g.lineJoin="round"};
 function preview(g,raw){
   const a=smooth(raw);if(!a.length)return;
   g.save();trace(g,a);
   g.strokeStyle="#57caff70";g.lineWidth=5;g.stroke();g.strokeStyle="#f2ffff";g.lineWidth=1.45;g.stroke();
   const [x,y]=a.at(-1);g.fillStyle="#fff";g.beginPath();g.arc(x,y,2.25,0,TAU);g.fill();g.restore()
 }
 let last=-Infinity;
 function glide(){
   const n=performance.now();if(n-last<66)return;last=n;
   nz("bandpass",3300,2180,.86,.116,.16,0,false,.014)
 }
 function pop(loop){
   if(loop){osc("sine",186,728,.093,.49);osc("sine",540,148,.132,.26,.064);nz("lowpass",1520,255,1,.095,.38)}
   else nz("highpass",3560,1470,1,.103,.31)
 }
 function tile(c,x,y,k){
   return {c,x,y,k,alpha:c.getContext("2d").getImageData(0,0,c.width,c.height).data}
 }
 function hit(o,x,y){
   const i=Math.floor((x-o.x)*o.k),j=Math.floor((y-o.y)*o.k);
   return i>=0&&j>=0&&i<o.c.width&&j<o.c.height&&o.alpha[(i+j*o.c.width)*4+3]>60
 }
 function divide(o,a,inside,thin=false,beam=false,material=""){
   if(a.length<2)return;
   const {c,x,y,k,alpha}=o,w=c.width,h=c.height,N=w*h;
   const line=a.map(([u,v])=>[(u-x)*k,(v-y)*k]);
   const bounds=boxOf(line);
   if(bounds.l>w||bounds.t>h||bounds.r<0||bounds.b<0)return;
   const mask=mk(w,h),g=mask.getContext("2d",{willReadFrequently:true});
   trace(g,line);g.lineWidth=1.35;g.stroke();
   const ink=g.getImageData(0,0,w,h).data,labels=new Int32Array(N);
   let touched=0;
   for(let i=0;i<N;i++)if(alpha[i*4+3]>44){
     if(ink[i*4+3]>64){labels[i]=-1;touched++}else labels[i]=-2
   }
   if(touched<5*k)return;
   // Four-way flood fill avoids jumping a diagonal cut by a single pixel.
   const queue=new Int32Array(N),groups=[null];
   for(let i=0;i<N;i++)if(labels[i]===-2){
     const id=groups.length;
     let end=1,l=w,r=0,t=h,b=0,contact=0;
     queue[0]=i;labels[i]=id;
     function add(j){
       if(labels[j]===-1)contact++;
       else if(labels[j]===-2){labels[j]=id;queue[end++]=j}
     }
     for(let n=0;n<end;n++){
       const q=queue[n],u=q%w,v=(q/w)|0;
       if(u<l)l=u;if(u>r)r=u;if(v<t)t=v;if(v>b)b=v;
       if(u)add(q-1);if(u<w-1)add(q+1);if(v)add(q-w);if(v<h-1)add(q+w)
     }
     groups.push({id,l,r,t,b,n:end,contact})
   }
   const big=groups.slice(1).filter(f=>f.contact>3&&f.n>15*k*k).sort((a,b)=>b.n-a.n).slice(0,6);
   if(big.length<2)return;
   const loop=hyp(a[0][0]-a.at(-1)[0],a[0][1]-a.at(-1)[1])<1;
   if(loop){
     const path=new Path2D();for(const v of line)path.lineTo(...v);
     for(const f of big){
       const j=labels.indexOf(f.id);f.plug=g.isPointInPath(path,j%w+.5,Math.floor(j/w)+.5)
     }
     if(!big.some(f=>f.plug)||!big.some(f=>!f.plug))return;
     big.sort((a,b)=>Number(a.plug)-Number(b.plug))
   }
   const parts=big.map(({id,l,r,t,b})=>{
     const W=r-l+1,H=b-t+1,out=mk(W,H),z=out.getContext("2d"),im=z.createImageData(W,H);
     for(let v=0;v<H;v++)for(let u=0;u<W;u++){
       const i=(t+v)*w+l+u;if(labels[i]!==id)continue;
       const j=(v*W+u)*4;
       for(let q=0;q<4;q++)im.data[j+q]=alpha[i*4+q]
     }
     z.putImageData(im,0,0);
     z.save();z.translate(-l,-t);z.globalCompositeOperation="source-atop";
     trace(z,line);
     const depth=thin?1.65:clamp(Math.min(w,h)/k*.079,3.4,11);
     // Project the cut wall towards the light. Opposite sides of a hole
     // expose different widths, with occlusion against the back edge.
     function rim(ctx,r,paint,offset=.53){
       ctx.save();ctx.translate(-.38*r*offset,-r*offset);
       trace(ctx,line);ctx.strokeStyle=paint;ctx.lineWidth=2*r;ctx.stroke();ctx.restore()
     }
     const D=depth*k;
     rim(z,D+1.4,"#140c07ce");
     if(inside){
       const band=mk(W,H),bc=band.getContext("2d");bc.translate(-l,-t);
       rim(bc,D,"#000");bc.globalCompositeOperation="source-in";
       inside(bc,x,y,k,w,h);z.drawImage(band,l,t)
     }
     rim(z,D,"#140a063c");rim(z,D*.77,"#fee7a61a");
     if(material==="fridge"){
       rim(z,D*.57,"#f3eedf");rim(z,D*.49,"#b69f69");
       rim(z,D*.43,"#f5dfa7");rim(z,D*.23,"#373a3c");rim(z,D*.17,"#acb8bd")
     }
     if(material==="monitor"){
       rim(z,D*.42,"#14171a");rim(z,D*.31,"#656f79");rim(z,D*.21,"#151a1f")
     }
     rim(z,1+D*.18,"#110c08a1",.12);rim(z,1+k*.39,beam?"#ffad51":"#fff1ccbe",.09);
     z.restore();
     return tile(out,x+l/k,y+t/k,k)
   });
   return {parts,loop}
 }
 return {smooth,preview,glide,pop,tile,hit,divide}
})();

function carvedScene(base,game,host,target,images){
 const cv=$("mat"),g=cv.getContext("2d");
 let mode=host.effect,ken=host.ken,s,parts,hand,path=[],count=0,stage="idle",age=0;
 let sim,lastThud=-1;
 function drop(p){
   const cat=p.plug?16:p.front?32:p.layer===3?8:p.layer===2?4:2;
   sim.add(p,p.o,p.cx,p.cy,cat,cat===16?17:cat===32?33:cat===8?15:9|cat,p.density)
 }
 function impact(p,h){
   const glass=p.kind==="monitor"||p.kind==="mug";
   if(glass&&h.v>(p.kind==="mug"?245:340)&&parts.length<37&&(p.breaks||0)<1){
     const shards=impactSplit(p.o,p.cx,p.cy,p,h,p.inner?(b,x,y,k,w,H)=>b.drawImage(p.inner,0,0,w,H):null);
     if(shards){
       sim.remove(p);parts.splice(parts.indexOf(p),1);
       const c=Math.cos(p.r),sn=Math.sin(p.r);
       for(const [j,o] of shards.slice(0,40-parts.length).entries()){
         const cx=o.x+o.c.width/(2*o.k),cy=o.y+o.c.height/(2*o.k),U=cx-p.cx,V=cy-p.cy;
         const q={...p,o,cx,cy,x:p.x+c*U-sn*V,y:p.y+sn*U+c*V,breaks:1,
           vx:p.vx*.45+(c*U-sn*V>=0?1:-1)*Math.min(170,h.v*.28),vy:-Math.min(155,h.v*.28),spin:(c*U-sn*V>=0?1:-1)*3.4};
         parts.push(q);drop(q)
       }
       nz("highpass",5400,1170,.9,.145,.4);osc("sine",2310,1350,.076,.09);
       return
     }
   }
   const now=performance.now();
   if(now-lastThud<96)return;lastThud=now;
   const heavy=p.o.c.width*p.o.c.height>6000*p.o.k*p.o.k;
   nz("lowpass",heavy?510:1180,heavy?87:290,1,heavy?.21:.093,Math.min(.63,h.v/840));
   if(heavy&&h.v>225)feedback.emit("land",mode)
 }
 function load(){
   s=base.surface();sim=carvePhysics(cv.width/s.scale,s.floor,impact);
   parts=s.parts.map(q=>{
     const o=captureLayer(s,q),inner=q.o?.cIn||images.long||images.face||images[target.extra?.[1]];
     return {o,inner,layer:q.o?.layer,density:q.o?.dens,kind:o.kind,cx:o.b.l+o.b.w/2,cy:o.b.t+o.b.h/2,x:o.b.l+o.b.w/2,y:o.b.t+o.b.h/2,r:0,fixed:true}
   });
   count=0;stage="idle";age=0;path=[];hand=null;
   $("read").textContent="輪でくり抜く　端から端で斬る"
 }
 function reset(){
   if(s&&mode!=="carve"){game.switchBlade(mode);game.ken(ken)}
   game.reset();s=null;parts=[];hand=null;stage="idle";path=[];
   if(mode==="carve")load()
 }
 function perform(){
   const a=carving.smooth(path);
   if(a.length<2)return;
   const [x,y]=a[0],[u,v]=a.at(-1),dx=u-x,dy=v-y,d=hyp(dx,dy);
   const curve=mode==="carve";
   const lines=curve?[a]:mode==="claw"?clawLines([x,y],[u,v]):[[[x,y],[u,v]]];
   if(!curve&&d<5)return;
   let hit=false,loop=false,collapse=false;
   for(const line of lines){
     for(const p of [...parts].reverse()){
       if(parts.length>=40)break;
       const c=Math.cos(p.r),sn=Math.sin(p.r);
       const l=line.map(([X,Y])=>[p.cx+(X-p.x)*c+(Y-p.y)*sn,p.cy-(X-p.x)*sn+(Y-p.y)*c]);
       if(!curve){
         const [A,B]=l;let touch=false;
         for(let i=0;i<=d;i+=2)if(carving.hit(p.o,A[0]+(B[0]-A[0])*i/d,A[1]+(B[1]-A[1])*i/d)){touch=true;break}
         if(!touch)continue;
         for(const [i,z] of l.entries()){const sign=i?1:-1;z[0]+=sign*(dx*c+dy*sn)/d*1400;z[1]+=sign*(dy*c-dx*sn)/d*1400}
       }
       const inside=p.inner?(b,x,y,k,w,h)=>b.drawImage(p.inner,0,0,w,h):null;
       const out=carving.divide(p.o,l,inside,p.kind==="papers",mode==="beam",p.kind);
       if(!out)continue;
       loop||=out.loop;hit=true;
       const active=sim.has(p);sim.remove(p);
       if(!out.loop&&s.desk&&!p.plug)collapse=true;
       const idx=parts.indexOf(p);parts.splice(idx,1);
       for(const [i,o] of out.parts.entries()){
         const cx=o.x+o.c.width/(2*o.k),cy=o.y+o.c.height/(2*o.k),U=cx-p.cx,V=cy-p.cy;
         const fixed=!active&&i===0&&out.loop;
         const plug=p.plug||i>0&&out.loop;
         const dir=Math.abs(U)>8?Math.sign(U):V<0?1:-1;
         const base=V>0&&target.type==="cylinder"&&Math.abs(V)>Math.abs(U),top=target.type==="cylinder"&&!base;
         const q={...p,o,cx,cy,x:p.x+c*U-sn*V,y:p.y+sn*U+c*V,fixed,plug,t:0,front:p.front||top&&!active&&Math.abs(V)>Math.abs(U),
           vx:fixed?0:(p.vx||0)*.62+(plug?52:base?0:dir*(s.desk?48:top?207:112)),
           vy:fixed?0:(p.vy||0)*.55-(plug?103:base?0:top?109:68),
           spin:fixed?0:(p.spin||0)*.7+dir*(plug?1.4:base?0:top?-1.75:1.2)};
         if(fixed)parts.splice(idx,0,q);else{parts.push(q);drop(q)}
       }
       if(out.loop)break
     }
   }
   if(collapse)for(const p of parts)if(!sim.has(p))drop(p);
   if(hit){
     count++;host.noteSwing([x,y],[u,v]);$("read").textContent=count+" 太刀";
     if(curve)carving.pop(loop);else edgeSound(mode);
     feedback.emit("cut",mode,dx||1,dy);
     if(ken)pathA.complete(target.id,1,true);else pathA.record("practice")
   }
 }
 function clear(){hand=null;path=[];stage="idle"}
 function event(e){
   if(!s)return;
   e.stopImmediatePropagation();
   if(e.type==="pointerdown"){
     if(stage!=="idle"||pathA.freeze||hand!=null)return;
     audio();host.beginSwing();hand=e.pointerId;cv.setPointerCapture(hand);age=0;path=[];
     if(ken)blades.ready()
   }
   if(e.pointerId!==hand)return;
   if(e.type==="pointercancel"||e.type==="lostpointercapture"){clear();return}
   if(!ken||age<3){
     const a=canvasPoint(cv,e,s.scale),b=path.at(-1);
     if(!b||hyp(a[0]-b[0],a[1]-b[1])>1){
       if(path.length>=600)path=path.filter((_,i)=>i%2===0);
       path.push(a);if(b&&mode==="carve")carving.glide()
     }
   }
   if(e.type==="pointerup"){
     hand=null;
     if(ken&&path.length>1){stage="beat";age=0;blades.chin()}
     else{perform();clear()}
   }
 }
 for(const type of ["pointerdown","pointermove","pointerup","pointercancel","lostpointercapture"])
   cv.parentElement.addEventListener(type,e=>{if(e.target===cv)event(e)},{capture:true,signal:host.signal});
 function step(dt){
   if(!s)return game.step(dt);
   age+=dt;
   if(stage==="beat"&&age>=.45){feedback.emit("release",mode);perform();clear()}
   for(const p of parts)if(p.plug)p.t+=dt;
   sim.step(dt)
 }
 function render(){
   if(!s)return game.render();
   g.setTransform(s.scale,0,0,s.scale,0,0);s.paintBase(g);
   for(const p of parts){
     const o=p.o;g.save();g.translate(p.x,p.y);g.rotate(p.r);
     if(p.front){g.shadowBlur=9;g.shadowColor='#15090480';g.shadowOffsetY=6}
     if(!p.fixed&&p.plug){
       const m=1+.21*Math.sin(Math.min(1,p.t/.55)*Math.PI);
       g.scale(m,m);g.shadowBlur=10;g.shadowColor="#160a028c";g.shadowOffsetY=8
     }
     g.drawImage(o.c,o.x-p.cx,o.y-p.cy,o.c.width/o.k,o.c.height/o.k);g.restore()
   }
   carving.preview(g,path)
 }
 if(mode==="carve")load();
 return {step,render,reset,
   resize(){const w=cv.width,h=cv.height;game.resize();if(s&&(cv.width!==w||cv.height!==h))reset();else if(s)$("read").textContent=count?count+" 太刀":"輪でくり抜く　端から端で斬る"},
   cancel(){s=null;parts=[];game.cancel()},interrupt(){if(s)clear();else game.interrupt()},
   switchBlade(v){
     mode=v;
     if(!s){game.switchBlade(v);if(v==="carve")load()}
     else if(count===0&&v!=="carve"){s=null;game.switchBlade(v);game.ken(ken)}
     else{gear.preview(v);$("read").textContent=v==="carve"?"輪でくり抜く　端から端で斬る":count+" 太刀"}
   },
   ken(v){ken=v;if(!s)game.ken(v)},
   get locked(){return s?hand!==null||stage!=="idle":game.locked},
   get state(){return s?{parts,count,sword:mode,phase:stage}:game.state}
 }
}
