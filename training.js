"use strict";
function boxOf(P) {
  let l = Infinity,
    t = Infinity,
    r = -Infinity,
    b = -Infinity;
  for (const [x, y] of P) {
    l = Math.min(l, x);
    r = Math.max(r, x);
    t = Math.min(t, y);
    b = Math.max(b, y);
  }
  return { l, t, r, b, w: r - l, h: b - t };
}
function captureLayer(stage, q) {
  const P = stage.polygon(q),
    b = boxOf(P),
    pad = stage.desk ? 22 : 48,
    k = clamp(stage.scale, 1, stage.mesh ? 1.25 : 1.65);
  const x = Math.floor(b.l) - pad,
    y = Math.floor(b.t) - pad,
    c = mk((b.w + pad * 2) * k, (b.h + pad * 2) * k);
  const g = c.getContext("2d", { willReadFrequently: true });
  g.setTransform(k, 0, 0, k, -x * k, -y * k);
  stage.paintPart(g, q);
  const image = g.getImageData(0, 0, c.width, c.height);
  return {
    c,
    g,
    k,
    x,
    y,
    P,
    b,
    source: stage.mesh ? image.data.slice() : image.data,
    pixels: image,
    alpha: image.data,
    kind: q.o?.n || "roll",
    energy: 0,
    kick: 0,
  };
}
function layerAt(s, x, y) {
  for (let i = s.layers.length - 1; i >= 0; i--) {
    const o = s.layers[i],
      u = Math.floor((x - o.x) * o.k),
      v = Math.floor((y - o.y) * o.k);
    if (
      u >= 0 &&
      v >= 0 &&
      u < o.c.width &&
      v < o.c.height &&
      o.alpha[(v * o.c.width + u) * 4 + 3] > 60
    )
      return o;
  }
}
function paintLayer(g, o) {
  g.drawImage(o.c, o.x, o.y, o.c.width / o.k, o.c.height / o.k);
}
function pushMesh(o, h) {
  const { k, c, g, b } = o,
    w = c.width,
    height = c.height,
    cell = Math.round(6 * k),
    cols = Math.ceil(w / cell) + 1,
    rows = Math.ceil(height / cell) + 1;
  if (!o.mesh) {
    o.mesh = new Float32Array(cols * rows * 3);
  }
  const roll = o.kind === "roll",
    board = o.kind === "board",
    rad = roll ? 69 : board ? 55 : 42;
  const X = (h.x - o.x) * k,
    Y = (h.y - o.y) * k,
    R = rad * k;
  const x0 = Math.max(0, Math.floor((X - R) / cell)),
    x1 = Math.min(cols - 1, Math.ceil((X + R) / cell)),
    y0 = Math.max(0, Math.floor((Y - R) / cell)),
    y1 = Math.min(rows - 1, Math.ceil((Y + R) / cell));
  const m = o.mesh,
    src = o.source,
    dst = o.alpha;
  const nx = roll
    ? Math.abs(h.dx) < 0.28
      ? h.x < b.l + b.w * 0.5
        ? 0.78
        : -0.78
      : h.dx
    : h.dx * 0.55;
  const ny = board ? 1 : roll ? h.dy * 0.46 : h.dy * 0.6 + 0.5;
  const limit = (roll ? 42 : board ? 18 : 19) * k;
  for (let j = y0; j <= y1; j++)
    for (let i = x0; i <= x1; i++) {
      const a = (i * cell - X) / R,
        v = (j * cell - Y) / R,
        z = a * a + v * v;
      if (z > 1) continue;
      const p = 3 * (j * cols + i),
        weight = (1 - z) ** 2,
        dot = a * nx + v * ny;
      const strength = weight * k * (roll ? 21 : board ? 12 : 16);
      m[p] = clamp(m[p] - strength * (nx + 0.31 * a), -limit, limit);
      m[p + 1] = clamp(
        m[p + 1] - strength * (ny + (roll ? 0.74 : 0.56) * v),
        -limit,
        limit,
      );
      m[p + 2] = clamp(
        m[p + 2] + weight * (1.38 * dot - 0.34 + v * 0.19),
        -0.74,
        0.57,
      );
    }
  const stride = cols * 3;
  for (let y = y0 * cell; y < Math.min(height, y1 * cell); y++) {
    const j = Math.floor(y / cell),
      v = y / cell - j;
    for (let i = x0; i < x1; i++) {
      const p = j * stride + i * 3;
      let dx = m[p] * (1 - v) + m[p + stride] * v,
        dy = m[p + 1] * (1 - v) + m[p + stride + 1] * v,
        l = m[p + 2] * (1 - v) + m[p + stride + 2] * v;
      const du = (m[p + 3] * (1 - v) + m[p + stride + 3] * v - dx) / cell,
        dv = (m[p + 4] * (1 - v) + m[p + stride + 4] * v - dy) / cell,
        dl = (m[p + 5] * (1 - v) + m[p + stride + 5] * v - l) / cell;
      const end = Math.min(w, (i + 1) * cell);
      for (let x = i * cell; x < end; x++, dx += du, dy += dv, l += dl) {
        const xx = Math.round(x + dx),
          yy = Math.round(y + dy),
          a = (y * w + x) * 4,
          f = (yy * w + xx) * 4;
        if (xx < 0 || xx >= w || yy < 0 || yy >= height) {
          dst[a + 3] = 0;
          continue;
        }
        dst[a + 3] = src[f + 3];
        if (!dst[a + 3]) continue;
        dst[a] = src[f] * (1 + l);
        dst[a + 1] = src[f + 1] * (1 + l);
        dst[a + 2] = src[f + 2] * (1 + l);
      }
    }
  }
  g.putImageData(
    o.pixels,
    0,
    0,
    x0 * cell,
    y0 * cell,
    (x1 - x0) * cell,
    (y1 - y0) * cell,
  );
  if (o.kind === "monitor") {
    if (!o.cracks) o.cracks = new Path2D();
    const path = o.cracks;
    if (o.energy < 7)
      for (let j = 0; j < 7; j++) {
        const a = j * 0.897 + rnd(-0.3, 0.3);
        path.moveTo(h.x, h.y);
        for (let d = 4; d < rnd(28, 68); d += 7)
          path.lineTo(
            h.x + Math.cos(a) * d + rnd(-3, 3),
            h.y + Math.sin(a) * d + rnd(-2, 2),
          );
      }
    g.save();
    g.globalCompositeOperation = "source-atop";
    g.strokeStyle = "#152635";
    g.lineWidth = 2;
    g.stroke(path);
    g.strokeStyle = "#e4faff";
    g.lineWidth = 0.78;
    g.stroke(path);
    g.restore();
  }
}

function trainScene(base,host,id){
 const cv=$("mat"),g=cv.getContext("2d");
 let mode=host.effect,ken=host.ken,s,seen=0,lastK=null,since=0,post=null;
 const setup=()=>{
   seen=0;lastK=null;since=0;post=null;s=null;
   if(!["kitchen","wood"].includes(mode))return;
   const w=base.surface();w.mesh=true;
   s={...w,layers:w.parts.map(q=>captureLayer(w,q)),age:0,t:0,ph:"idle",hits:[],count:0,done:0,mark:null,scars:[],last:-9};
   $("read").textContent=mode==="wood"?"木刀":"包丁"
 };
 function bump(h){
   const o=h.o;o.energy++;o.axis=h.dx;pushMesh(o,h);s.mark=h;s.last=s.t;
   nz("lowpass",980,68,1.4,.235,.91,0,false,.001,true);
   osc("sine",185,44,.22,.88);
   nz("bandpass",1400,180,2,.117,.7);
   feedback.emit("cut",mode,h.dx,h.dy)
 }
 function snap(){
   nz("bandpass",2200,170,1,.22,1,0,false,.001,true);
   nz("lowpass",950,60,1,.32,1,.06);
   s.ph="fall";s.age=0
 }
 function hit(h){
   if(mode==="wood"){
     if(ken){s.hits.push(h);nz("lowpass",620,90,1,.067,.42)}
     else bump(h);
     s.count++;$("read").textContent=s.count+" 打";
     if(!ken){
       const final=!s.desk&&((pathA.p.level===3&&pathA.p.n+1>=pathA.limit)||s.count>=pathA.limit);
       if(final){snap();$("remain").innerHTML="あと <strong>0</strong> 回！"}
       if(!s.desk&&!final)pathA.record("wood",1,0)
     }
   }else{
     s.mark=h;s.last=s.t;
     if(s.desk){
       nz("bandpass",5600,3500,19,.27,.91);s.scars.push(h);
       if(s.scars.length>18)s.scars.shift();$("read").textContent="はじかれた"
     }else{
       s.ph="stuck";s.age=0;
       nz("lowpass",1240,170,2,.122,1,0,false,.001,true);
       $("read").textContent="包丁では斬れない。";
       pathA.wooden()
     }
   }
 }
 function move(e){
   if(s.pid!==e.pointerId||s.ph!=="cut"||ken&&s.age>=3)return;
   const [x,y]=canvasPoint(cv,e,s.scale),a=s.prev||[x,y],dx=x-a[0],dy=y-a[1],l=hyp(dx,dy);
   s.prev=[x,y];if(!l)return;
   const n=Math.ceil(l/5);
   for(let i=1;i<=n;i++){
     const X=a[0]+i*dx/n,Y=a[1]+i*dy/n,o=layerAt(s,X,Y);
     if(!o){s.inside=false;continue}
     if(!s.inside&&s.t-s.last>.06&&s.hits.length<60){
       s.inside=true;hit({x:X,y:Y,dx:dx/l,dy:dy/l,o});if(s.ph!=="cut")break
     }
   }
 }
 function end(){
   s.pid=null;if(s.ph!=="cut")return;
   if(ken&&s.hits.length){s.ph="beat";s.age=0;blades.sheathe()}
   else s.ph="idle"
 }
 for(const type of ["pointerdown","pointermove","pointerup","pointercancel","lostpointercapture"]){
   cv.addEventListener(type,e=>{
     if(!s)return;
     e.preventDefault();e.stopImmediatePropagation();
     if(type==="pointerdown"){
       if(s.ph!=="idle")return;
       audio();host.beginSwing();cv.setPointerCapture(e.pointerId);
       s.pid=e.pointerId;s.prev=null;s.inside=false;s.ph="cut";s.age=0;
       if(ken&&mode==="wood")blades.ready();move(e)
     }else if(type==="pointermove")move(e);
     else if(s.pid===e.pointerId)end()
   },{capture:true,signal:host.signal})
 }
 function step(dt){
   if(!s){
     base.step(dt);const {count,K}=base.state;
     if(K?.ph==="fall"&&K!==lastK){
       lastK=K;post={n:K.cuts.length,time:0,lines:K.cuts};seen=count
     }
     if(post&&(post.time+=dt)>1.55&&!base.locked){pathA.complete(id,post.n,true,post.lines);post=null}
     if(!ken&&count>seen){
       pathA.record(id==="maki"&&mode==="katana"?"katana":"practice",count-seen);seen=count;since=0
     }
     if(!ken&&seen&&pathA.p.level===4&&id==="maki"&&(since+=dt)>1.65&&!base.locked){base.reset();setup()}
     return
   }
   s.age+=dt;s.t+=dt;
   if(s.ph==="beat"&&s.age>=.45){s.age=0;s.ph="release";blades.scatter(s.hits.length,id)}
   if(s.ph==="release"&&s.age>=s.done*Math.min(.12,1/s.hits.length)){
     if(s.done<s.hits.length)bump(s.hits[s.done++]);else snap()
   }
   if(s.ph==="fall"&&s.age>.68){
     s.ph="rest";nz("lowpass",540,75,1,.235,.81);
     if(ken)pathA.complete(s.desk?"woodDesk":"wood",s.hits.length,true);
     else if(!s.desk)pathA.record("wood",1,0)
   }
   if(s.ph==="stuck"&&s.age>1.55){s.mark=null;s.ph="idle";$("read").textContent="包丁"}
 }
 function render(){
   if(!s)return base.render();
   g.setTransform(s.scale,0,0,s.scale,0,0);
   s.paintBase(g);
   const h=s.mark,elapsed=s.t-s.last,fall=s.ph==="fall"||s.ph==="rest";
   const shake=calm?0:Math.sin(29*elapsed)*Math.exp(-8*elapsed);
   for(const o of s.layers){
     g.save();
     const X=o.b.l+o.b.w/2,Y=o.b.b;
     g.translate(X,Y);
     if(fall){
       const u=Math.min(1,s.age/.62),sign=(h.dx<0?-1:1);
       if(s.desk)g.translate(0,(s.floor-Y)*u*u);
       else g.translate(-sign*s.W*.34*u,0);
       g.rotate(sign*(s.desk?.8:1.37)*u*u);
     }else if(h?.o===o)g.transform(1,0,-h.dx*shake*(mode==="wood"?.18:.035),1,0,0);
     g.translate(-X,-Y);paintLayer(g,o);g.restore()
   }
   g.save();
   if(h&&mode==="kitchen"&&!s.desk){
     g.translate(h.x+h.dx*36,h.y+h.dy*36+shake*5);g.rotate(Math.atan2(h.dy,h.dx));
     g.drawImage(gear.icon("kitchen"),-167,-31,184,62)
   }
   for(const a of s.scars){
     g.save();g.translate(a.x,a.y);g.rotate(Math.atan2(a.dy,a.dx));g.fillStyle="#ffeabfa1";g.fillRect(0,0,25,1);
     if(a===h&&elapsed<.13&&!calm){g.fillStyle="#ffb451";g.fillRect(-elapsed*140,0,10,2)}g.restore()
   }
   if(!fall)for(const a of s.hits.slice(s.done)){
     g.strokeStyle="#ffdc85";g.beginPath();g.arc(a.x,a.y,5,0,TAU);g.stroke()
   }
   g.restore()
 }
 setup();
 return {step,render,reset(){base.reset();setup()},resize(){const w=cv.width,h=cv.height;base.resize();if(w!==cv.width||h!==cv.height)setup()},
 cancel(){s=null;base.cancel()},interrupt(){if(s)end();else base.interrupt()},
 get locked(){return s?!["idle","rest","stuck"].includes(s.ph):base.locked},
 switchBlade(v){base.reset();mode=v;base.switchBlade(v);setup()},
 ken(v){ken=v;base.ken(v);if(s){base.reset();setup()}},
 get state(){return s?{...base.state,count:s.count,training:s}:base.state}}
}
