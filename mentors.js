"use strict";
const mentors=(()=>{
 const panel=$("coach"),scene=$("honor"),pic=panel.querySelector("img"),line=panel.querySelector("span");
 let data,hideTimer,serial=0,start,prev="",current,visits=0;
 const teacher=()=>data.find(o=>o.id===pathA.p.teacher);
 const stage=()=>pathA.p.gold?6:pathA.p.mastered?5:Math.min(3,Math.floor((pathA.p.level-1)/2));
 const src=(m,i)=>"./public/art/"+m.art[i]+".webp";
 const english=()=>document.documentElement.lang==="en";
 function hide(){panel.hidden=true;clearTimeout(hideTimer)}
 function show(event,text){
   hide();const m=teacher();if(!m||!scene.hidden)return;
   let i=stage();if(i>=5&&Math.random()<.1){i=0;text="まだまだ！"}
   const lines=m[english()?"en":"ja"][i];
   const messages={sword:"折りおったか。……持っていけ。",ken:"斬ってから、納めよ。",stop:m.stop};
   line.textContent=text||messages[event]||any(lines.filter(l=>l!==prev))||lines[0];
   prev=line.textContent;pic.src=src(m,i);current=m;
   panel.className="";panel.style.setProperty("--portrait","url("+pic.src+")");
   panel.hidden=false;hideTimer=setTimeout(hide,1500);
   if(i<2)nz("lowpass",580,60,1,.23,.8);else osc("sine",150+i*34,270+i*68,.29,.18)
 }
 panel.onpointerdown=e=>{e.preventDefault();start=[e.clientX,e.clientY];panel.setPointerCapture(e.pointerId)};
 panel.onpointerup=e=>{
   if(!start||hyp(e.clientX-start[0],e.clientY-start[1])<12)return hide();
   clearTimeout(hideTimer);
   if(current.reaction==="catch"){
     const blade=gear.icon("katana");panel.style.setProperty("--guard","url("+blade.toDataURL()+")");
     panel.className="blocked";line.textContent=current.responses[stage()<2?0:stage()<5?1:2];nz("bandpass",1900,430,1,.11,.93)
   }else {panel.className="sliced";edgeSound("katana")}
   hideTimer=setTimeout(hide,1050)
 };
 document.addEventListener("pointerdown",e=>{if(!panel.contains(e.target))hide()},true);
 function burst(){
   if(calm)return;
   for(let i=0;i<20;i++){
     const chip=document.createElement("i"),a=i*2.4;
     scene.append(chip);
     const dx=72*Math.cos(a),dy=76*Math.sin(a);
     chip.animate([{transform:"translate("+dx*.22+"vw,"+dy*.21+"vh)"},{transform:"translate("+dx+"vw,"+dy+"vh) rotate("+i*63+"deg)",opacity:0}],{duration:750+i*20,easing:"ease-out",fill:"both"}).onfinish=()=>chip.remove();
   }
 }
 function ceremony(){
   $("feelDialog").close();hide();
   if(!teacher())return;
   const m=teacher()||data[0],id=++serial,img=scene.querySelector("img"),words=scene.querySelector("strong");
   scene.hidden=false;img.src=src(m,3);words.textContent="免許……";$("wetStraw").className="";
   if(!calm)img.animate([{transform:"translateX(-2px)"},{transform:"translateX(2px)"}],{duration:70,iterations:14});
   const after=(ms,fn)=>setTimeout(()=>{if(serial===id)fn()},ms);
   after(1000,()=>{burst();img.src=src(m,4);words.textContent="皆伝じゃあああ！";nz("lowpass",1700,100,1,.4,.88);if(!calm)img.animate([{transform:"scale(1.55)"},{transform:"scale(1)"}],{duration:450})});
   after(3500,()=>{$("wetStraw").className="wet";words.textContent="……濡れて、斬り頃じゃ。";nz("highpass",2400,5400,1,.18,.18)});
   function close(){scene.hidden=true;serial++}
   scene.onclick=close;
   scene.onpointerdown=e=>{if(e.target===$("wetStraw"))scene.dataset.start=e.clientX};
   scene.onpointermove=e=>{
     if(scene.dataset.start&&Math.abs(e.clientX-Number(scene.dataset.start))>16){
       delete scene.dataset.start;
       $("wetStraw").click();
     }
   };
   scene.onpointerup=()=>delete scene.dataset.start;
   $("wetStraw").onclick=e=>{e.stopPropagation();$("wetStraw").className="split";edgeSound("katana");after(540,close)};
   img.onclick=e=>{if(m.reaction==="split"){e.stopPropagation();img.style.transform="rotate(18deg)";$("wetStraw").click()}};
   img.style.transform="";
   after(7600,close)
 }
 async function init(){
   data=(await (await fetch("./masters.json")).json()).teachers;
   function cards(){
     $("teachers").replaceChildren();
     for(const m of [...data,{id:"none",name:"出さない"}]){
       const b=document.createElement("button");
       if(m.id===pathA.p.teacher)b.className="selected";
       if(m.art){const i=new Image();i.src=src(m,stage());b.append(i)}
       b.append(m.name);b.onclick=()=>{pathA.p.teacher=m.id;pathA.save();cards();$("feelDialog").close();show("choose")};
       $("teachers").append(b)
     }
   }
   cards();$("feelSettings").addEventListener("click",cards);
   $("certificate").onclick=ceremony
 }
 return {init,hide,show,ceremony,daily(){
   const date=new Date().toDateString();
   if(pathA.p.day!==date){pathA.p.day=date;pathA.save();show("daily")}
 },after(n,lines){
   if(++visits%3)return;
   const a=lines?.map(l=>l.p?.a).filter(Number.isFinite);
   const uniform=a?.length>2&&Math.max(...a)-Math.min(...a)<.08;
   show("end",n===1?"……それだけか？":n>=20?"なんと、二十太刀以上じゃ！":uniform?"その断面、もう一度見せい。":null)
 }}
})();