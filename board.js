"use strict";
function makeBoard(target,images,host){
 const cv=$("mat"),g=cv.getContext("2d"),root=target.id==="root",L=318,R=root?L*images[target.extra[0]].height/images[target.extra[0]].width/2:21;
 const skin=mk(512,1536),b=skin.getContext("2d"),face=images[target.extra[1]];
 b.translate(512,0);b.rotate(Math.PI/2);b.drawImage(images[target.extra[0]],0,0,1536,512);
 let pieces=[],ken=host.ken,sword=host.effect,W,H,k,t=0,pointer=null,last,phase,age,count,marks,glint,trail=[];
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
 // Horizontal cylinder. Each visible patch keeps its own projected texture basis.
 const rootHull=outline.map(([l],i)=>[i*L/80-L/2,-l]).concat(outline.map(([,r],i)=>[i*L/80-L/2,-r]).reverse());
 const disk=Array.from({length:64},(_,i)=>[Math.cos(i*TAU/64),Math.sin(i*TAU/64)]);
 const apply=([a,b,c,d,e,f],[x,y])=>[a*x+c*y+e,b*x+d*y+f];
 const join=([a,b,c,d,e,f],[u,v,w,z,x,y])=>[a*u+c*v,b*u+d*v,a*w+c*z,b*w+d*z,a*x+c*y+e,b*x+d*y+f];
 const init=[1,0,0,1,0,0];
 const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
 function bounds(P){
   const xs=P.map(p=>p[0]),ys=P.map(p=>p[1]);
   return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]
 }
 function clean(){pieces=[]}
 // As a slice falls, its back arc can pass the receding skin.
 function envelope(points){
   const sorted=points.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
   function chain(list){
     const out=[];
     for(const p of list){
       while(out.length>1){
         const b=out.at(-1),a=out.at(-2);
         if((b[0]-a[0])*(p[1]-a[1])>(b[1]-a[1])*(p[0]-a[0]))break;
         out.pop()
       }
       out.push(p)
     }
     out.pop();return out
   }
   return chain(sorted).concat(chain(sorted.reverse()))
 }
 function update(q){
   if(!q.motion)return;
   const m=q.motion,{tx,ty,nx,ny,x,y,r,h,thin,start,flat}=m;
   const elapsed=Math.max(0,t-start),slide=smooth(elapsed/.18);
   const u=clamp((elapsed-.04)/(thin?.39:.32),0,1);
   const fall=smooth(u),tilt=fall*(thin?Math.PI/2:.79);
   const bounce=elapsed<.43||elapsed>.61?0:Math.sin((elapsed-.43)*Math.PI/.18);
   const depth=h*Math.sin(tilt)*(1-.08*bounce);
   const squeeze=thin?Math.cos(tilt):1-.025*fall;
   const turn=m.spin*fall,c=Math.cos(turn),s=Math.sin(turn);
   // Slide parallel to the blade before rolling onto the board.
   const advance=m.shift*slide+m.travel*fall;
   const apart=depth+m.space*slide;
   const X=x+tx*advance+nx*apart;
   const Y=y+ty*advance+ny*apart+m.drop*fall-bounce*(thin?3:1.3);
   const ax=c*tx-s*ty,ay=s*tx+c*ty,bx=c*nx-s*ny,by=s*nx+c*ny;
   const a=ax*tx+bx*nx*squeeze,b=ay*tx+by*nx*squeeze,d=ay*ty+by*ny*squeeze,kx=ax*ty+bx*ny*squeeze;
   const M=[a,b,kx,d,X-a*x-kx*y,Y-b*x-d*y];
   q.layers=m.layers.map(o=>({...o,P:o.P.map(p=>apply(M,p)),M:join(M,o.M),alpha:o.alpha*(thin?1-smooth((u-.78)/.22):o.cap&&!flat&&!o.notched?1-fall:1)}));
   q.P=m.P.map(p=>apply(M,p));
   if(depth>.01){
     const F=[ax*r,ay*r,bx*depth,by*depth,X,Y];
     const faceP=disk.map(p=>apply(F,p));
     q.layers.push({P:faceP,M:F,cap:true,born:m.born,alpha:1});
     // The side ends on the far rim. The near arc extends beyond the old silhouette.
     const j=m.edge;
     const rev=(m.P[j][0]-x)*tx+(m.P[j][1]-y)*ty>0;
     const arc=faceP.slice(33);
     if(rev)arc.reverse();
     q.P.splice(j+1,0,...arc);
     if(thin&&u<1){
       // An oblique slice has an overhanging heel. Retract its silhouette
       // along with the vanishing side so neither shadow nor hit area snaps.
       const heel=1-smooth((u-.68)/.32);
       if(heel<1)for(const patch of q.layers.slice(0,-1)){
         const retract=[heel,0,0,heel,X*(1-heel),Y*(1-heel)];
         patch.M=join(retract,patch.M);patch.P=patch.P.map(p=>apply(retract,p))
       }
       q.P=envelope(faceP.concat(q.P.map(([px,py])=>[X+(px-X)*heel,Y+(py-Y)*heel])))
     }
     if(thin&&u>=1){q.P=faceP;q.layers=q.layers.slice(-1);q.flat=true}
   }
   q.lift=bounce*2+4*Math.sin(u*Math.PI);
   q.box=bounds(q.P);
   if(elapsed>.62){q.motion=null;q.layers=q.layers.filter(l=>l.alpha>.001)}
 }
 function fragment(q,P,index,A,tx,ty,delay){
   const side=index?-1:1,nx=-ty*side,ny=tx*side;
   const signed=p=>(p[0]-A[0])*nx+(p[1]-A[1])*ny;
   let edge=-1,r=0,x,y;
   for(let i=0;i<P.length;i++){
     const p=P[i],z=P[(i+1)%P.length];
     if(Math.abs(signed(p))>.001||Math.abs(signed(z))>.001)continue;
     const radius=hyp(z[0]-p[0],z[1]-p[1])/2;
     if(radius>r){edge=i;r=radius;x=(p[0]+z[0])/2;y=(p[1]+z[1])/2}
   }
   if(edge<0||r<.3)return;
   // As in cylinder.faceOf, keep only the part of each older face on this side.
   const layers=[];
   for(const patch of q.layers){
     const half=split(patch.P,...A,nx,ny)[0];
     if(half.length<3||area(half)<.001)continue;
     layers.push({...patch,P:half,notched:patch.notched||patch.P.some(p=>signed(p)<-.001)})
   }
   const flat=q.flat||q.motion?.thin&&t>q.motion.start+.29;
   const axial=q.layers.find(l=>!l.cap)?.M||init;
   const cross=Math.abs(axial[0]*ty-axial[1]*tx)/(hyp(axial[0],axial[1])||1);
   const [left,right]=outline[clamp(Math.round((x/L+.5)*80),0,80)];
   const radius=cross>.34?r*cross:Math.min(r,(right-left)/2);
   const width=Math.max(...P.map(signed));
   const thin=!flat&&cross>.32&&width<=1.6*radius+.8;
   const dir=ty<0?-1:1;
   const push=sword==="kitchen"?2:sword==="claw"?2.6:5;
   const slide=sword==="katana"?10:sword==="kitchen"?2:4;
   const down=ty*dir,stagger=thin?Math.max(0,lastDrop+.068-t):0;
   const start=t+delay+(sword==="katana"?.1:0)+Math.min(stagger,.32);
   if(thin)lastDrop=start;
   // Separate middle sections along the blade, away from the end pieces.
   const old=q.motion;
   const middle=!thin&&!flat&&old&&Math.abs(old.tx*tx+old.ty*ty)>.86&&signed([old.x,old.y])>1;
   const m={P,layers,edge,x,y,r,tx,ty,nx,ny,flat,thin,start,
     h:flat?Math.min(2.2,r*.17):radius,space:thin?push*.35:push,
     born:sword==="beam"?realTime:null,spin:side*(thin?.17:.022),
     shift:side*(slide+Math.abs(tx)*4),travel:thin?dir*18*down:0,
     drop:thin?28+radius*.54+Math.sin(x*.123)*9+Math.abs(tx)*19:middle?(x<0?-1:1)*(2*radius+12):0};
   return {P,layers,box:bounds(P),motion:m,flat,lift:0}
 }
 let lastDrop=-1;
 function reset(){
   if(pointer!==null){if(cv.hasPointerCapture(pointer))cv.releasePointerCapture(pointer);blades.beamOff()}
   mix.setPhase("");last=null;insideBand=false;over=false;
   glint=null;fx.reset();fallTime=2;clean();pointer=null;count=0;marks=[];phase="idle";age=0;trail=[];host.startSwings();
   lastDrop=-1;pieces=[{P:rootHull,box:bounds(rootHull),layers:[{P:rootHull,M:init,alpha:1}]}];
   $("read").textContent="0 太刀"
 }
 function resize(){
   const rect=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio,2),s=Math.min(rect.width/390,rect.height/495);
   if(!s)return;
   k=d*s;W=rect.width/s;H=rect.height/s;
   cv.width=rect.width*d;cv.height=rect.height*d;

   if(!phase)reset();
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
 function queue(a,z,group){
   if(cut(a,z,0,true)){marks.push(Object.assign([a,z],{group}));if(!practiceHit(sword,"wet"))edgeSound(sword);feedback.emit("cut",sword==="kitchen"?"chop":sword,z.x-a.x,z.y-a.y);$("read").textContent=(count+marks.length)+" 太刀"}
 }
 function cut(a,z,delay=0,preview=false){
   const dx=z.x-a.x,dy=z.y-a.y,len=hyp(dx,dy);
   if(!len)return false;
   let hit=false;
   for(const q of [...pieces]){
     const A=[a.x,a.y],tx=dx/len,ty=dy/len;
     const halves=split(q.P,...A,-ty,tx);
     if(halves.some(p=>p.length<3||area(p)<22))continue;
     const edge=halves[0].filter(([x,y])=>Math.abs((x-a.x)*ty-(y-a.y)*tx)<.001);
     const dist=p=>(p[0]-a.x)*tx+(p[1]-a.y)*ty;
     edge.sort((p,r)=>dist(p)-dist(r));
     if(edge.length<2||dist(edge[0])>len||dist(edge.at(-1))<0)continue;
     if(preview){fx.mark(edge[0],edge.at(-1),sword==="beam");hit=true;continue}
     const next=halves.map((P,i)=>fragment(q,P,i,A,tx,ty,delay));
     if(next.some(p=>!p))continue;
     if(sword==="beam")fx.burn(edge[0],edge.at(-1));
     pieces.splice(pieces.indexOf(q),1,...next);hit=true;
   }
   if(preview)return hit;
   while(pieces.length>40){
     const chip=pieces.reduce((a,b)=>area(a.P)<area(b.P)?a:b);
     pieces.splice(pieces.indexOf(chip),1)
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
   const near=pieces.some(q=>{const [l,u,r,b]=q.box;return z.x>=l-3&&z.x<=r+3&&z.y>=u-8&&z.y<=b+8});
   if(near)insideBand=true;
   if(!near&&insideBand){strike(anchor,z);insideBand=false;anchor=z;last=z;return}
   if(!near&&!insideBand&&hyp(z.x-last.x,z.y-last.y)>12&&pieces.some(({box:[l,u,r,b]})=>Math.min(z.x,last.x)<=r&&Math.max(z.x,last.x)>=l&&Math.min(z.y,last.y)<=b&&Math.max(z.y,last.y)>=u))strike(last,z);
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
     if(marks.length){for(const mark of marks)cut(...mark);marks=[]}
     else if(age>.42){$("read").textContent=count+" 太刀";phase="idle";if(count>landed)pathA.complete(target.id,count-landed,true)}
   }

   for(const q of pieces)update(q)
 }
 function paintBase(g){
   const bg=images[target.background],w=Math.min(W,H*.82),h=w*bg.height/bg.width;
   g.fillStyle="#181613";g.fillRect(-W/2,-H/2,W,H);if(W>w){g.save();g.globalAlpha=.54;for(let i=1;i*w<W/2+w*.5;i++){for(let side of [-1,1]){g.save();g.translate(side*w*i,0);g.scale(i%2?-1:1,1);g.drawImage(bg,-w/2,-h/2,w,h);g.restore()}}g.restore()}
   g.drawImage(bg,-w/2,-h/2,w,h);
 }
 function path(g,P){
   g.beginPath();for(const p of P)g.lineTo(...p);g.closePath()
 }
 function paintPart(g,q,mask=false){
   if(!mask){
     g.save();g.translate(-1.4,2.3+(q.lift||0));path(g,q.P);
     g.fillStyle="#21110073";g.shadowColor="#251407ab";g.shadowBlur=4*k;g.fill();g.restore()
   }
   for(const layer of q.layers){
     if(layer.alpha<=0)continue;
     g.save();path(g,layer.P);g.clip();g.globalAlpha=layer.alpha;
     g.transform(...layer.M);
     if(!layer.cap)g.drawImage(images[target.extra[0]],-L/2,-R,L,R*2);
     else{
       g.fillStyle=root?"#e9dec7":"#4c7419";g.fillRect(-1,-1,2,2);
       g.drawImage(face,-1.01,-1.01,2.02,2.02);
       const burned=layer.born!==null;
       const shade=g.createRadialGradient(0,0,.06,0,0,1);
       shade.addColorStop(0,burned?"#4a210ba9":"#ffffe90d");
       shade.addColorStop(.81,burned?"#210c05e5":"#fffdd510");
       shade.addColorStop(1,burned?"#090404ff":"#36190770");
       g.fillStyle=shade;g.fillRect(-1,-1,2,2);
       const heat=burned?clamp(1-(realTime-layer.born)/1.5,0,1):0;
       if(heat){
         g.globalAlpha=heat*layer.alpha;
         for(const [w,col] of [[.23,"#ff1a0798"],[.105,"#ff4506"],[.038,"#ffdf8e"]]){
           g.beginPath();g.arc(0,0,.945,0,TAU);g.lineWidth=w;g.strokeStyle=col;g.stroke()
         }
       }
     }
     g.restore()
   }
 }
 function render(){
   g.setTransform(k,0,0,k,W*k/2,H*k/2);paintBase(g);
   for(const q of pieces.slice().sort((a,b)=>a.box[3]-b.box[3]))paintPart(g,q);fx.paint();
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
 return {surface(){return {scale:k,parts:pieces,floor:H*.41,paintBase(g){g.translate(W/2,H/2);paintBase(g);g.translate(-W/2,-H/2)},paintPart(g,q){g.translate(W/2,H/2);paintPart(g,q,true)},polygon:q=>q.P.map(([x,y])=>[W/2+x,H/2+y])}},step,render,reset,resize,cancel(){pointer=null;marks=[];trail=[];mix.setPhase('');clean()},interrupt:()=>end(),get locked(){return phase!=="idle"},switchBlade(id){sword=id;gear.preview(id)},ken(v){ken=v},get state(){return {count,parts:pieces,sword,phase}}}
}
