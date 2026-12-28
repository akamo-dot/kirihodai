"use strict";
function setupHome() {
  const read = (k, d) => {
    try {
      return localStorage.getItem(k) || d;
    } catch {
      return d;
    }
  };
  document.body.classList.remove("opening");
  const menu = $("menu"),
    m = $("modes"),
    box = $("readyMode");
  arcadeMusic.home();
  const prime = $("runCity");
  m.prepend(prime);
  m.insertBefore($("maki"), $("m1"));
  $("maki").insertAdjacentHTML("beforeend", "<small>キュウリ・大根・巻藁・バルーン</small>");
  $("m0").querySelector("span").textContent = "斬り放題";
  $("loadout").hidden = true;
  $("musouStart").hidden = true;
  menu.querySelector("nav").prepend($("mr"));
  $("roomRow").hidden = true;
  $("runBest").textContent =
    "自己最高 " + read("zubaban-dash-city-best", "0") + " m";
  $("hint").textContent = "";
  box.insertBefore($("chooseGear"), $("begin"));
  $("cancelMode").onclick = () => box.close();
  function go(fn) {
    const el = $("wipe");
    if (!el.hidden) return;
    audio();
    el.hidden = false;
    setTimeout(fn, 240);
    setTimeout(() => (el.hidden = true), 510);
  }
  window.modeReady = (id, title, desc) => {
    box.querySelector("h2").textContent = title;
    box.querySelector("p").textContent = desc;
    $("begin").onclick = () => {
      box.close();
      go(() => launch(id));
    };
    box.showModal();
    arcadeMusic.prepare(id);
    if (id === "normal") actions.prepare(id).catch(() => {});
  };
  let enter = $("maki").onclick;
  $("maki").onclick = () => go(enter);
  arcade.setup();
  if(!new URLSearchParams(location.search).has("home"))shatterScreen(true);
  $("m0").onclick=()=>arcade.choose("normal",i=>window.modeReady(i?"hard":"normal","斬り放題 ・ "+arcade.name,i?"白い光を斬る。ドクロは避ける":"光が消えるまで斬る"));
  prime.onclick = () =>arcade.choose("dash",()=>
    go(() => {
      try {
        sessionStorage.setItem("dashGo", "yes");
        sessionStorage.setItem("dashMuted", mute?"yes":"no");
      } catch {}
      location.href = "./dash.html";
    }));
}

// Snapshot once. A common triangulated mesh keeps adjoining edges together until impact.
function shatterScreen(title){
  const canvas=$("intro"),c=canvas.getContext("2d"),still=document.createElement("canvas");
  const w=innerWidth,h=innerHeight,d=Math.min(2,devicePixelRatio,1500/Math.max(w,h));
  still.width=canvas.width=Math.round(w*d);still.height=canvas.height=Math.round(h*d);
  const b=still.getContext("2d"),reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  b.scale(d,d);b.fillStyle="#050916";b.fillRect(0,0,w,h);
  if(title){
    const light=b.createRadialGradient(w/2,h/2,0,w/2,h/2,w*.79);
    light.addColorStop(0,"#183951");light.addColorStop(1,"#01040b");b.fillStyle=light;b.fillRect(0,0,w,h);
    const size=Math.min(w*.94,h*1.64);
    b.drawImage($("logo"),(w-size)/2,h*.5-size*3/14,size,size*3/7)
  }else b.drawImage($("c"),0,0,w,h);
  const cols=Math.max(4,Math.round(5*w/Math.min(w,h))),rows=Math.max(4,Math.round(5*h/Math.min(w,h)));
  const mesh=Array.from({length:rows+1},(_,y)=>Array.from({length:cols+1},(_,x)=>[
    (x+(x&&x<cols?Math.random()*.74-.37:0))*w/cols,
    (y+(y&&y<rows?Math.random()*.74-.37:0))*h/rows
  ]));
  const bits=[];
  function shard(a,b,e){
    const x=(a[0]+b[0]+e[0])/3,y=(a[1]+b[1]+e[1])/3;
    const path=new Path2D();path.moveTo(...a);path.lineTo(...b);path.lineTo(...e);path.closePath();
    const l=Math.min(a[0],b[0],e[0]),top=Math.min(a[1],b[1],e[1]);
    bits.push({path,x,y,l,top,width:Math.max(a[0],b[0],e[0])-l,height:Math.max(a[1],b[1],e[1])-top,
      vx:(x-w*.5)*.9+(Math.random()-.5)*200,vy:-Math.random()*h*.37,spin:(Math.random()-.5)*8,wait:Math.random()*.12})
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const a=mesh[j][i],b=mesh[j][i+1],e=mesh[j+1][i+1],f=mesh[j+1][i];
    if(Math.random()<.5){shard(a,b,e);shard(a,e,f)}else{shard(a,b,f);shard(b,e,f)}
  }
  let struck=false,frame=0,shown=0,broken=false;
  function assemble(time){
    const progress=Math.min(1,Math.max(0,(time-.13)/.87));
    const ease=1-(1-progress)**2,zoom=3.95-2.95*ease;
    const scale=Math.min(w*.94,h*1.64)/700*zoom;
    c.save();c.fillStyle="#010510";c.fillRect(0,0,w,h);
    const halo=c.createRadialGradient(w/2,h/2,0,w/2,h/2,.77*w);
    halo.addColorStop(0,"#193957");halo.addColorStop(1,"#020712");c.fillStyle=halo;c.fillRect(0,0,w,h);
    c.translate(w/2,h/2);c.scale(scale,scale);c.translate(-108-242*ease,-150);
    c.translate(5,35);c.rotate(-.064);
    brand.tiles.forEach((tile,i)=>{
      const age=time-[0,.25,.405,.55,.70,.845][i];if(age<0)return;
      if(shown<=i){
        shown=i+1;
        if(ac?.state==="running"){osc("sine",184-i*9,51,.21,i?.38:.69);nz("lowpass",1600,120,.8,.096,.22)}
      }
      const k=[1.1,.89,.94,1.12,.77,1.12][i];
      c.save();c.translate([58,159,257,367,460,560][i]+52*k,72+60*k);
      const bump=1+.58*Math.max(0,1-age/.12)**2;c.scale(bump,bump);
      c.drawImage(tile,-100*k,-102*k,200*k,204*k);c.restore()
    });c.restore()
  }
  const hit=()=>{if(struck)return;struck=true;if(title&&ac?.state==="running")mix.play("edge",.87,1.22)};
  function dismiss(){
    cancelAnimationFrame(frame);canvas.hidden=true;canvas.width=canvas.height=1;
    canvas.onpointerdown=null;canvas.style.pointerEvents=""
  }
  const start=performance.now(),impact=title?(reduced?.38:1.43):0;
  canvas.hidden=false;canvas.style.pointerEvents=title?"auto":"none";
  canvas.onpointerdown=e=>{e.preventDefault();audio();if(reduced)dismiss()};
  function draw(now){
    const time=(now-start)/1000,t=time-impact;
    if(t>(reduced?.19:.85)||document.hidden||(!title&&state==="menu")){dismiss();return}
    c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
    if(t>=-.15)hit();
    if(title&&t>=0&&!broken){
      broken=true;
      if(ac?.state==="running"){mix.play("shatter",.83,1);mix.play("crack",.69,.85,.105);mix.play("shatter",.61,.52,.235);osc("sine",107,35,.47,.53)}
    }
    if(title&&!reduced&&t<-.15){
      assemble(time);
      if(t>-.32){c.save();c.globalCompositeOperation="lighter";c.globalAlpha=.68*Math.sin(Math.PI*(t+.32)/.17);c.drawImage(canvas,0,0,w,h);c.restore()}
      if(ac?.state!=="running"&&!mute){c.fillStyle="#ffebbc";c.font="bold 14px sans-serif";c.textAlign="center";c.fillText("タップで音をオン",w/2,h*.83)}
      frame=requestAnimationFrame(draw);return
    }
    if(t<0||reduced){
      c.save();if(reduced&&t>0)c.globalAlpha=Math.max(0,1-t/.19);
      c.drawImage(still,0,0,w,h);c.restore()
    }else{
      for(const q of bits){
        const u=Math.max(0,t-q.wait-.065),y=q.vy*u+h*3.45*u*u;
        if(q.top+y>h+q.height)continue;
        c.save();c.translate(q.x+q.vx*u,q.y+y);c.rotate(q.spin*u);c.scale(Math.cos(u*q.spin*1.7),1);c.translate(-q.x,-q.y);
        c.clip(q.path);c.drawImage(still,q.l*d,q.top*d,q.width*d,q.height*d,q.l,q.top,q.width,q.height);
        c.strokeStyle="rgba(190,230,255,"+Math.max(.26,.94-2*t)+")";c.lineWidth=2;c.stroke(q.path);c.restore()
      }
    }
    if(title&&t>-.15&&t<.1){
      c.save();c.beginPath();c.moveTo(0,h*.5+w*.104);c.lineTo(w*Math.min(1,(t+.15)/.13),h*.5+w*.104-w*.208*Math.min(1,(t+.15)/.13));
      c.strokeStyle="white";c.shadowColor="#2ecaff";c.shadowBlur=12;c.lineWidth=3;c.stroke();c.restore()
    }
    frame=requestAnimationFrame(draw)
  }
  draw(start)
}
