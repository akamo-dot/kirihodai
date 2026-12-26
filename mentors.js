"use strict";
const mentors=(()=>{
 const panel=$("coach"),scene=$("honor"),pic=panel.querySelector("img"),line=panel.querySelector("span");
 const root="./public/art/masters/";
 let data=[],hideTimer,switchTimer,serial=0,start,prev="",current,visits=0,rank,late=0;
 const teacher=()=>pathA.p.teacher==="none"?null:data.find(o=>o.id===pathA.p.teacher)||data[0];
 const stage=()=>pathA.p.gold?7:pathA.p.mastered?6:Math.min(4,Math.ceil(pathA.p.level/2));
 const src=(m,f,body=false)=>root+m.art[f]+(body?"-body":"")+".webp";
 const en=()=>document.documentElement.lang==="en";
 const words=o=>en()?o.en:o.ja;
 const busy=()=>pathA.freeze||!!matGame.scene?.locked||(!matGame.active&&(inp.on||state==="giant"));
 const warm=url=>{const i=new Image();i.src=url;return i.decode().catch(()=>{})};
 function hide(){panel.hidden=true;start=null;clearTimeout(hideTimer);clearTimeout(switchTimer)}
 function paint(node,m,o,full=false){
   const body=m.reaction==="catch"&&(node===scene||full&&m.body.includes(o.face));
   const img=node.querySelector("img"),url=src(m,o.face,body);
   node.dataset.shape=body?"body":m.reaction==="split"?"straw":"face";
   node.dataset.face=o.face;
   node.querySelectorAll(".inkFX").forEach(e=>e.remove());
   img.src=url;node.style.setProperty("--portrait","url("+url+")");
   const label=node.querySelector("span,strong");
   label.textContent=words(o);
   if(node===panel){
     prev=label.textContent;
     label.style.setProperty("--letters",Math.max(12,prev.length));
   }
   for(const fx of m.effects[o.face]||[]){
     const layer=document.createElement("b");
     layer.className="inkFX "+fx;layer.style.backgroundImage="url("+root+"fx-"+fx+".webp)";node.append(layer)
   }
   if(!calm)img.animate([{transform:"scale(1.18)"},{transform:"scale(1)"}],{duration:120,easing:"ease-out"})
 }
 function syncButton(){
   const m=teacher(),button=$("callCoach");
   button.hidden=!m;
   if(m)button.style.backgroundImage="url("+src(m,m.stages[stage()-1].portrait)+")"
 }
 function show(event,n=0,r=stage()){
   hide();const m=teacher();if(!m||!scene.hidden||gear.modal)return;
   if(busy()){
     if(["sword","ken","up","stop"].includes(event))
       switchTimer=setTimeout(()=>show(event,n,r),90);
     return
   }
   const list=m.stages[r-1].lines;
   let o=m.events[event];
   if(event==="daily"&&r!==1)o=null;
   if(event==="preview")o=list.find(a=>a.face===m.stages[r-1].portrait);
   if(r>=6&&event!=="preview"&&event!=="one"&&++late%10===0)o=m.events.serious;
   if(!o||words(o)===prev&&event!=="preview"&&event!=="one"&&event!=="serious")o=any(list.filter(a=>words(a)!==prev))||list[0];
   current=m;rank=r;panel.className="";
   const enter=()=>{
     if(busy()||gear.modal)return hide();
     paint(panel,m,o,true);panel.hidden=false;
   };
   if(n>=20){
     warm(src(m,o.face,m.body.includes(o.face)));
     paint(panel,m,m.events.many);panel.hidden=false;switchTimer=setTimeout(enter,400)
   }else enter();
   hideTimer=setTimeout(hide,event==="welcome"||event==="call"?2400:1500);
   if(m.reaction==="catch")warm(src(m,r>=6?"catch_dreamy":"catch",true));
   if(r===1)nz("lowpass",580,60,1,.23,.8);else osc("sine",150+r*34,270+r*68,.29,.18)
 }
 panel.onpointerdown=e=>{e.preventDefault();start=[e.clientX,e.clientY];panel.setPointerCapture(e.pointerId)};
 panel.onpointercancel=hide;
 panel.onpointerup=e=>{
   if(!start||hyp(e.clientX-start[0],e.clientY-start[1])<12)return hide();
   clearTimeout(hideTimer);clearTimeout(switchTimer);start=null;
   if(current.reaction==="catch"){
     paint(panel,current,current.catchByStage.find(a=>a.stages.includes(rank)),true);
     panel.className="blocked";nz("bandpass",1900,430,1,.11,.93)
   }else {panel.className="sliced";edgeSound("katana")}
   hideTimer=setTimeout(hide,1050)
 };
 document.addEventListener("pointerdown",e=>{if(!panel.contains(e.target)&&!e.target.closest("#matActions"))hide()},true);
 // Keep the button under the finger until the tap has finished.
 const controls=$("matActions");
 controls.addEventListener("pointerdown",()=>{clearTimeout(hideTimer);clearTimeout(switchTimer)});
 controls.addEventListener("pointerup",()=>{if(!panel.hidden)hideTimer=setTimeout(hide,500)});
 controls.addEventListener("pointercancel",hide);
 controls.addEventListener("click",hide,true);
 function burst(){
   if(calm)return;
   for(let i=0;i<20;i++){
     const chip=document.createElement("i"),a=i*2.4;
     scene.append(chip);
     const dx=72*Math.cos(a),dy=76*Math.sin(a);
     chip.animate([{transform:"translate("+dx*.22+"vw,"+dy*.21+"vh)"},{transform:"translate("+dx+"vw,"+dy+"vh) rotate("+i*63+"deg)",opacity:0}],{duration:750+i*20,easing:"ease-out",fill:"both"}).onfinish=()=>chip.remove();
   }
 }
 function ceremony(n=0){
   $("feelDialog").close();hide();
   const m=teacher();if(!m)return;
   if(busy()){setTimeout(()=>ceremony(n),100);return}
   const id=++serial,img=scene.querySelector("img"),wet=$("wetStraw"),delay=n>=20?400:0;
   scene.hidden=false;scene.className="";wet.hidden=m.reaction==="split";wet.className="";
   const after=(ms,fn)=>setTimeout(()=>{if(serial===id)fn()},ms+delay);
   warm(src(m,"cry",m.reaction==="catch"));warm(root+"fx-tears.webp");
   if(delay)paint(scene,m,m.events.many);
   after(0,()=>{
     paint(scene,m,m.events.tremble);
     if(!calm)img.animate([{transform:"translateX(-2px)"},{transform:"translateX(2px)"}],{duration:70,iterations:14})
   });
   after(1000,()=>{burst();paint(scene,m,m.stages[4].lines[0]);nz("lowpass",1700,100,1,.4,.88)});
   after(3500,()=>{wet.className="wet";scene.className="soaked";scene.querySelector("strong").textContent=words(m.events.wet);nz("highpass",2400,5400,1,.18,.18)});
   function close(){scene.hidden=true;serial++;delete scene.dataset.start}
   scene.onclick=close;
   function split(e){
     e.stopPropagation();
     if(wet.hidden)scene.className="sliced";else wet.className="split";
     edgeSound("katana");setTimeout(()=>{if(serial===id)close()},540)
   }
   const target=wet.hidden?img:wet;
   img.onclick=null;wet.onclick=null;target.onclick=split;
   scene.onpointerdown=e=>{if(e.target===target)scene.dataset.start=e.clientX};
   scene.onpointermove=e=>{
     if(scene.dataset.start&&Math.abs(e.clientX-Number(scene.dataset.start))>16){
       delete scene.dataset.start;target.click()
     }
   };
   scene.onpointerup=()=>delete scene.dataset.start;
   after(7500,close)
 }
 async function init(){
   data=(await (await fetch("./masters.json")).json()).teachers;
   const m=teacher();
   if(m) setTimeout(async()=>{
     const faces=["shock","catch","brow","hold","praise","fist","tremble","cry","dreamy","catch_dreamy","ecstasy","rice"];
     for(const f of faces){
       if(m!==teacher()||navigator.connection?.saveData)return;
       if(!m.art[f])continue;
       while(busy()||document.hidden)await new Promise(resolve=>setTimeout(resolve,650));
       await warm(src(m,f,m.body.includes(f)));
       await new Promise(resolve=>setTimeout(resolve,400))
     }
   },3000);
   if(m)for(const face of ["stern","shout","bored"])if(m.art[face])warm(src(m,face));
   function cards(){
     $("teachers").replaceChildren();
     for(const m of [...data,{id:"none",name:"出さない"}]){
       const b=document.createElement("button");
       if(m.id===pathA.p.teacher)b.className="selected";
       if(m.art){const i=new Image();i.src=src(m,m.stages[stage()-1].portrait);b.append(i)}
       b.append(m.name);b.onclick=()=>{pathA.p.teacher=m.id;pathA.save();syncButton();cards();$("feelDialog").close();show("choose")};
       $("teachers").append(b)
     }
   }
   $("feelSettings").addEventListener("click",cards);
   syncButton();
   document.addEventListener("visibilitychange",()=>{if(document.hidden)hide();else if((matGame.active&&!$("arena").hidden)||(!matGame.active&&state==="menu"))show("welcome")});
   $("callCoach").onclick=()=>show("call");
   $("certificate").onclick=()=>ceremony();
   for(let i=1;i<=7;i++)$("mentorStage").add(new Option(i+"段",i));
   $("mentorPreview").onclick=()=>{const r=+$("mentorStage").value;$("tune").open=false;if(r===5)ceremony();else show("preview",0,r)};
 }
 return {init,hide,show,ceremony,
 welcome(){
   syncButton();
   if(!document.hidden&&scene.hidden)show("welcome")
 },
 daily(){
   const date=new Date().toDateString();
   if(pathA.p.day!==date){pathA.p.day=date;pathA.save()}
   if(panel.hidden&&!location.search.includes("dev"))show("daily")
 },after(n,lines){
   if(visits++%3&&n<20&&n!==1)return;
   const a=lines?.map(l=>l.p?.a).filter(Number.isFinite);
   const uniform=a?.length>2&&Math.max(...a)-Math.min(...a)<.08;
   show(n===1?"one":uniform&&n<20?"even":"end",n)
 }}
})();
