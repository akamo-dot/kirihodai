"use strict";
function setupHome(){
 const read=(k,d)=>{try{return localStorage.getItem(k)||d}catch{return d}};
 const menu=$("menu"),m=$("modes"),box=$("readyMode"), intro=$("intro"), c=intro.getContext("2d");
 const prime=$("runCity");
 m.prepend(prime);m.insertBefore($("maki"),$("m1"));
 $("maki").insertAdjacentHTML("beforeend","<small>巻藁や机を斬る</small>");
 $("m0").querySelector("span").textContent="斬り放題";
 $("loadout").hidden=true;$("musouStart").hidden=true;
 menu.querySelector("nav").prepend($("mr"));$("roomRow").hidden=true;
 $("runBest").textContent="自己最高 "+read("zubaban-dash-city-best","0")+" m";
 $("hint").textContent="";
 box.insertBefore($("chooseGear"),$("begin"));
 $("cancelMode").onclick=()=>box.close();
 function go(fn){
   const el=$("wipe");if(!el.hidden)return;
   audio();el.hidden=false;drawSnd();setTimeout(fn,240);setTimeout(()=>el.hidden=true,510)
 }
 window.modeReady=(id,title,desc)=>{
   box.querySelector("h2").textContent=title;box.querySelector("p").textContent=desc;
   $("begin").onclick=()=>{box.close();go(()=>launch(id))};box.showModal();
   if(id==="normal")actions.prepare(id).catch(()=>{});
 };
 let enter=$("maki").onclick;$("maki").onclick=()=>go(enter);
 prime.onclick=()=>go(()=>{try{sessionStorage.setItem("dashGo","yes")}catch{}location.href="./dash.html"});
 const style=$("styleToggle");
 function label(){const on=read("zubaban-style","normal")==="extra";style.innerHTML="演出 <span class='"+(!on?"chosen":"")+"'>ふつう</span><span class='"+(on?"chosen":"")+"'>過剰</span>"}
 style.onclick=()=>{flair.toggle();label()};label();flair.label();
 $("compare").onclick=()=>{flair.toggle();label();launch(mode)};
 $("matCompare").onclick=()=>{flair.toggle();label();$("new").click()};

 const load=src=>{let im=new Image();im.src=src;return im};
 const bg=load("night.webp"),sheet=load("pile.webp"),sheetPaper=load("city/r019_mid.webp");
 const date=new Date(),day=Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000);
 const daily=load("public/art/"+["apple","daruma","clock","onion","camera","melon","neko"][day%7]+"_out.webp");
 const sat=v=>Math.max(0,Math.min(1,v)),wall=document.createElement("canvas"),b=wall.getContext('2d');
 let first=false,at,release,A,B,cut=false,raf=0,elapsed=0,w,h,k,stamp=-1;
 function open(movie){
  cancelAnimationFrame(raf);first=movie;at=performance.now();release=0;cut=false;A=B=null;stamp=-1;
  intro.hidden=false;document.body.classList.add("opening");
  requestAnimationFrame(paint)
 }
 const tiles=[[8,2,598,608],[638,1,608,608],[1,637,612,610],[618,618,636,635]];
 function drawPile(el){
  b.clearRect(0,0,w,h);
  if(!first){
    let r=Math.min(w*.32,h*.25),y=h*.665;
    b.save();b.translate(w*.5,y);b.scale(1,.25);
    let steel=b.createLinearGradient(-r,0,r,0);["#090b0f","#70695e","#302e2e","#10171c","#555d64"].forEach((v,i)=>steel.addColorStop(i*.25,v));
    b.fillStyle=steel;for(let i=70;i>=0;i-=2){b.beginPath();b.arc(0,i,r*1.15,0,7);b.fill()}
    b.fillStyle="#141819";b.fill();b.restore();
    let img=daily.naturalWidth?daily:$("mark"),scale=1.68*r/Math.max(img.width,img.height);
    if(img.naturalWidth)b.drawImage(img,w*.5-img.width*scale/2,y-img.height*scale,img.width*scale,img.height*scale);
    return
  }
  const unit=Math.min(w,h*.65);
  if(sheetPaper.naturalWidth){const p=sat(el/1120);b.save();b.translate(w*.5+Math.sin(p*7)*unit*.13,h*(-.16+.86*p));b.rotate(.32*Math.sin(p*9));b.drawImage(sheetPaper,-unit*.22,-unit*.22*sheetPaper.height/sheetPaper.width,unit*.44,unit*.44*sheetPaper.height/sheetPaper.width);b.restore()}
  if(!sheet.naturalWidth)return;
  const cols=Math.max(3,Math.ceil(w/(unit*.39))),total=cols*6;
  for(let i=0;i<total;i++){
   const row=Math.floor(i/cols),j=i%cols,kind=i<4?i:[3,2,3,0,3,1,3][i%7],start=910+3540*(1-(1-i/total)**2),p=sat((el-start)/420);
   if(!p)continue;
   const size=unit*(kind===3?.64:.53),x=(j+.5)*w/cols+Math.sin(i*3.1)*unit*.053;
   const y=h*(.85-row*.159)-(1-p*p)*h*1.4;
   b.save();b.translate(x,y);b.rotate(.21*Math.sin(i*8.81)+(1-p)*.35);b.shadowColor="#000a";b.shadowBlur=12;b.shadowOffsetY=9;
   b.drawImage(sheet,...tiles[kind],-size/2,-size/2,size,size);b.restore()
  }
 }
 function paint(now){
   if(intro.hidden)return;
   w=innerWidth;h=innerHeight;k=Math.min(devicePixelRatio,1.6);
   if(intro.width!==Math.floor(w*k)||intro.height!==Math.floor(h*k)){wall.width=intro.width=w*k;wall.height=intro.height=h*k;stamp=-1}
   c.setTransform(k,0,0,k,0,0);b.setTransform(k,0,0,k,0,0);
   elapsed=now-at;
   if(!first&&!release&&elapsed>1950)release=now;
   let u=release?sat((now-release)/910):0,ready=!first||elapsed>=5000;
   if(!ready||stamp!==sheet.naturalWidth+daily.naturalWidth+sheetPaper.naturalWidth){drawPile(elapsed);stamp=ready?sheet.naturalWidth+daily.naturalWidth+sheetPaper.naturalWidth:-1}
   c.clearRect(0,0,w,h);
   if(release){
    const r=$("logo").getBoundingClientRect(),t=sat((u-.43)/.56),y=(h-r.height)/2+(r.top-(h-r.height)/2)*t*t*(3-2*t);
    c.globalAlpha=sat(u*5);c.drawImage($("logo"),r.left,y,r.width,r.height);c.textAlign="center";c.font="bold 16px serif";c.fillStyle="white";c.fillText("もう、ズバるしかない。",w/2,y+r.height-4);
    c.globalAlpha=1
   }
   let angle=cut?Math.atan2(B.y-A.y,B.x-A.x):-.52,x=cut?(A.x+B.x)/2:w*.5,y=cut?(A.y+B.y)/2:h*.5;
   if(!cut&&!release)c.drawImage(wall,0,0,w,h);
   else for(let sign of [-1,1]){
     c.save();c.globalAlpha=1-sat(u*1.7);c.translate(x+sign*(6+u*95),y+u*u*h*2+sign*7);c.rotate(angle+sign*u*.58);
     c.beginPath();c.rect(-w-h,0,(w+h)*2,sign*(w+h));c.clip();c.rotate(-angle);c.drawImage(wall,-x,-y,w,h);c.restore()
   }
   if(ready&&!release){
    c.save();c.translate(x,y);c.rotate(angle);c.shadowColor="#42caff";c.shadowBlur=14;c.strokeStyle="white";c.lineWidth=2.5;
    const a=Math.min(w*.4,h*.46);c.beginPath();c.moveTo(-a,0);c.lineTo(a,0);c.stroke();
    if(!cut){let t=((elapsed%1250)/1250);c.beginPath();c.arc(a*(t*2-1),3,13,0,7);c.fillStyle="#fff9";c.fill();c.stroke()}
    c.restore();c.fillStyle="white";c.shadowColor="#000";c.shadowBlur=12;c.textAlign="center";c.font="900 36px serif";c.lineWidth=6;c.strokeStyle="#0a101bcc";c.strokeText(first?"斬れ":"今日の1個",w*.5,h*.33);c.fillText(first?"斬れ":"今日の1個",w*.5,h*.33);c.shadowBlur=0
   }
   if(u>=1){intro.hidden=true;document.body.classList.remove("opening");try{localStorage.setItem("zubaban-opening","1")}catch{}return}
   raf=requestAnimationFrame(paint)
 }
 intro.onpointerdown=e=>{if(release)return;if(first&&elapsed<5000){at=performance.now()-5001;stamp=-1;return}A={x:e.clientX,y:e.clientY};intro.setPointerCapture(e.pointerId)};
 intro.onpointermove=e=>{if(!A||release)return;if(Math.hypot(e.clientX-A.x,e.clientY-A.y)>16){B={x:e.clientX,y:e.clientY};cut=true}};
 intro.onpointerup=e=>{if(!A||release)return;if(cut||elapsed>=8000||!first){release=performance.now();try{audio();blades.chin();nz("lowpass",650,80,.5,.42,.68)}catch{}}else A=null};
 intro.onpointercancel=()=>{A=null;cut=false};
 $("movieReplay").onclick=()=>{$("feelDialog").close();open(true)};
 if(new URLSearchParams(location.search).has("home")){intro.hidden=true;document.body.classList.remove("opening")}else open(!read("zubaban-opening",""));
}

