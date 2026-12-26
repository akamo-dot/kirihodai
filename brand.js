"use strict";
const brand = (() => {
  const name = "ズババババ バババーン！",
    motto = "もう、ズバるしかない。";
  const dak = "M63 7L76 2 83 21 73 23Z M80 1L94 -3 98 16 88 18Z";
  const glyph = {
    ズ:
      "M7 22L58 13 76 30Q63 50 54 57Q77 61 97 88L77 100 49 67Q29 87 -6 96L3 89 -7 92Q32 70 48 36L16 47Z" +
      dak,
    バ:
      "M25 29L49 38Q38 77 -6 96L3 88 -6 92Q19 61 25 29ZM53 36L64 29Q89 48 96 84L75 96 74 87 71 94Q68 66 53 36Z" +
      dak,
    ー: "M0 42L98 34 91 40 100 39 76 59 13 66Z",
    ン: "M4 13Q23 15 44 29L30 52 3 21 14 26ZM2 75Q52 66 99 10L91 30 100 19Q78 72 17 100Z",
    "！": "M9 4L44 -5 21 66 3 68ZM0 77L22 73 20 95 -3 100Z",
  };
  // Keep the text label accessible while using the title lettering on the start button.
  const startLabel = $("m0").querySelector(".modeTitle");
  const ru =
    "M13 13L76 6 86 20 52 45C109 29 115 98 49 100C9 101 12 59 46 68Q59 71 63 84C88 75 77 48 44 60Q28 65 11 84L-2 66 47 28 18 34Z M48 86Q44 75 36 80Q33 86 48 86Z";
  const word = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  word.setAttribute("aria-hidden", "true");
  word.setAttribute("viewBox", "0 0 330 120");
  for (const [d, transform] of [
    [glyph.ズ, "translate(32 14) skewX(-10)"],
    [glyph.バ, "translate(136 10) skewX(-10)"],
    [ru, "translate(238 11) skewX(-10) scale(.94)"],
  ]) {
    const path = document.createElementNS(word.namespaceURI, "path");
    path.setAttribute("d", d);
    path.setAttribute("transform", transform);
    path.setAttribute("fill-rule", "evenodd");
    word.append(path);
  }
  startLabel.append(word);

  const make = (w, h) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  };
  const logo = $("logo"),
    ctx = logo.getContext("2d"),
    layer = make(1400, 600);
  let seed = 723;
  function random() {
    return (seed = (seed * 16807) % 2147483647) / 2147483647;
  }
  function stamp(c, key, x, y, k, rot, heavy) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.transform(k, 0, (heavy ? -0.19 : -0.3) * k, k, 0, 0);
    const path = new Path2D(glyph[key]);
    const ink = c.createLinearGradient(0, 0, 0, 100);
    ink.addColorStop(0, "#fff");
    ink.addColorStop(0.7, "#f6fbff");
    ink.addColorStop(1, heavy ? "#93c3e8" : "#c1e6ff");
    c.lineJoin = "round";
    c.strokeStyle = "#020817";
    c.lineWidth = heavy ? 12 : 9;
    c.save();
    c.translate(2, 4);
    c.stroke(path);
    c.restore();
    c.stroke(path);
    c.fillStyle = ink;
    c.strokeStyle = ink;
    c.lineWidth = heavy ? 5 : 2;
    c.stroke(path);
    c.fill(path);
    for (let i = 0; i < 20; i++) {
      const a = random() * 96,
        b = random() * 94;
      if (key === "！" && a > 25) continue;
      c.fillRect(a, b, 0.4 + random() * 0.9, random() * 4);
    }
    c.globalCompositeOperation = "destination-out";
    c.clip(path);
    for (let i = 0; i < 70; i++) {
      const a = random() * 100,
        b = random() * 100;
      c.globalAlpha = 0.22 + random() * 0.42;
      c.beginPath();
      c.moveTo(a, b);
      c.lineTo(a + random() * 1.65, b + random() * 2);
      c.lineTo(a - 3 - random() * 12, b + 3 + random() * 6);
      c.fill();
    }
    c.restore();
  }
const beats = [0, 178, 305, 399, 473];
  const clamp = v => Math.max(0, Math.min(1, v));
  // Each group is cut along the very same axis as its light trail.
  const groups = [
    [10,176,213,57,658,[ [ "ズ",73,48,1.41,-.15 ] ]],
    [164,143,416,72,796,[["バ",207,53,1.02,-.12],["バ",309,41,1.14,-.06]]],
    [373,149,685,39,912,[["バ",416,37,1.01,-.12],["バ",526,28,1.24,-.07]]],
    [6,281,313,151,1550,[["バ",61,149,1.34,-.13],["バ",197,161,1.14,-.07]]],
    [274,267,448,160,1575,[["バ",304,146,1.26,-.04],["ー",391,150,.93,-.1]]],
    [406,277,694,120,1600,[["ン",491,117,1.54,.01],["！",610,109,1.56,.025]]],
  ];
  let index = 0;
  const pieces = groups.map(([x,y,X,Y,start,chars],i)=>{
    const source = layer, p=source.getContext("2d");
    p.setTransform(2,0,0,2,0,0);
    const letters=chars.map(([key,a,b,k,r])=>{
      const im=make(480,480), g=im.getContext("2d");
      g.scale(2,2);
      stamp(g,key,60,24,k,r,i>=3);
      return {im,a,b,t:beats[index++]};
    });
    const angle=Math.atan2(Y-y,X-x),len=Math.hypot(X-x,Y-y);
    function ink(ms){
      p.clearRect(0,0,700,300);
      for(const {im,a,b,t} of letters){
        const u=i>=3?1:clamp((ms-t)/145);
        if(!u)continue;
        p.save();
        p.globalAlpha=clamp(u*4);
        p.translate(a+43,b+58);
        const k=1+.72*(1-u)**2;
        p.scale(k,k);
        p.drawImage(im,-103,-82,240,240);
        p.restore();
      }
    }
    ink(999);
    const left=Math.max(0,x-66), top=i<3?0:76;
    const width=Math.min(700-left,X-left+70),height=i<3?216:224;
    const shards=[-1,1].map(sign=>{
      const im=make(width*2,height*2),g=im.getContext("2d");
      g.scale(2,2);
      g.translate(x-left,y-top);
      g.rotate(angle);
      g.beginPath();
      g.rect(-300,0,900,sign*400);
      g.clip();
      g.save();
      g.rotate(-angle);
      g.translate(-x,-y);
      g.drawImage(source,0,0,700,300);
      g.restore();
      g.globalCompositeOperation="source-atop";
      const edge=g.createLinearGradient(0,0,0,sign*19);
      edge.addColorStop(0,"#eaffff");
      edge.addColorStop(.12,"#25daff");
      edge.addColorStop(.29,"#0065fc");
      edge.addColorStop(1,"#007aff00");
      g.fillStyle=edge;
      g.fillRect(-300,0,900,sign*19);
      return im;
    });
    return ms=>{
      if(i>=3 && ms<1550)return;
      const split=1-(1-clamp((ms-1550)/145))**3;
      ctx.save();
      if(i>=3){
        const k=1+.54*(1-clamp((ms-1550)/155))**2;
        ctx.translate(350,215);
        ctx.scale(k,k);
        ctx.translate(-350,-215);
      }
      if(!split){
        ink(ms);
        ctx.drawImage(source,0,0,700,300);
      }else{
        shards.forEach((im,j)=>{
          const d=(j?1:-1)*split;
          ctx.drawImage(im,left+(i%2?4:-5)*d,top+(i%2?3:7)*d,width,height);
        });
      }
      const u=clamp((ms-start)/128);
      if(u){
        ctx.translate(x,y);
        ctx.rotate(angle);
        const power=1-clamp((ms-start-120)/210);
        function blade(l,r,h,w,color){
          ctx.beginPath();
          ctx.moveTo(l,h);
          ctx.lineTo(l+(r-l)*.56,h-w);
          ctx.lineTo(r,h);
          ctx.lineTo(l+(r-l)*.46,h+w);
          ctx.fillStyle=color;
          ctx.fill();
        }
        const end=len*u;
        blade(0,end,0,9+power*5,"#005fff44");
        blade(0,end,0,4+power*3,"#007aff");
        blade(0,end,0,2.7+power,"#3ceaff");
        blade(0,end,0,1.4+power,"#ffffff");
        blade(end*.56,end*1.01,-10,1.4,"#57dfff");
        blade(3,end*.34,8,1,"#18bcff");
        }
      ctx.restore();
    };
  });
  function draw(ms){
    ctx.setTransform(2,0,0,2,0,0);
    ctx.clearRect(0,0,700,300);
    ctx.translate(10,5);
    ctx.scale(.97,.96);
    for(const paint of pieces) paint(ms);
  }

  let frame = 0,
    started = 0,
    skipped = false;
  function finish() {
    cancelAnimationFrame(frame);
    frame = 0;
    draw(1940);
  }
  function play() {
    if (calm) {
      finish();
      return;
    }
    audio();
    started = performance.now();
    let index = 0;
    const times = [...beats, 658, 796, 912, 1490, 1550];
    function tick(now) {
      const ms = now - started;
      while (index < times.length && times[index] <= ms) {
        const n = index++;
        if (!ac || ac.state !== "running" || mute || ms - times[n] > 95)
          continue;
        if (n < 5) {
          nz("bandpass", 5600, 490 + n * 65, 1.4, 0.105, 0.63);
          osc("triangle", 360, 75, 0.08, 0.2);
        } else if (n < 8) nz("highpass", 7400, 1100, 0.9, 0.135, 0.28);
        else if (n === 8) blades.chin();
        else thud(0.8);
      }
      draw(ms);
      frame = ms < 1940 ? requestAnimationFrame(tick) : 0;
    }
    frame = requestAnimationFrame(tick);
  }
  addEventListener(
    "pointerdown",
    (e) => {
      skipped = !!frame && $("replay").contains(e.target);
      if (frame) finish();
    },
    true,
  );
  $("replay").onclick = (e) => {
    if (!skipped || !e.detail) {
      finish();
      play();
    }
    skipped = false;
  };
  play();
  let item = "",
    n = 0;
  function hit(id, swing) {
    item = catalog.get(id)?.name || item;
    if (swing) {
      if (swing.scored) return;
      swing.scored = true;
    }
    n++;
  }
  function result() {
    if (matGame.active)
      return {
        what: matGame.subject,
        count: matGame.swings,
      };
    return { what: item, count: n };
  }
  function caption(r) {
    return r.count && r.what
      ? r.what + "を、ズバった。"
      : "もう、ズバるしかない。";
  }
  function show() {
    const r = result();
    $("outcome").textContent = caption(r);
    $("resultBrand").hidden = false;
  }
  function card(r) {
    const card = make(1200, 630),
      c = card.getContext("2d");
    c.fillStyle = "#080c17";
    c.fillRect(0, 0, 1200, 630);
    const im = $("mark");
    if (im.naturalWidth) {
      c.drawImage(im, 0, 65, 500, 500);
      const vignette = c.createRadialGradient(250, 315, 210, 250, 315, 250);
      vignette.addColorStop(0, "#080c1700");
      vignette.addColorStop(1, "#080c17");
      c.fillStyle = vignette;
      c.fillRect(0, 65, 500, 500);
    }
    c.drawImage(logo, 458, 87, 730, 313);
    c.textAlign = "center";
    c.fillStyle = "white";
    c.font = "bold 34px sans-serif";
    c.fillText(caption(r), 816, 460, 670);
    if (r.count) {
      c.fillStyle = "#86dcff";
      c.font = "bold 38px sans-serif";
      c.fillText(r.count + "太刀", 816, 532);
    }
    return card;
  }
  return {
    name,
    card,
    finish,
    hit,
    show,
    reset() {
      item = "";
      n = 0;
      $("resultBrand").hidden = true;
    },
    message() {
      const r = result(),
        choices = ["ストレスやわー。もうズバるしかないわ。", motto];
      if (r.what && r.count) choices.push(caption(r) + r.count + "太刀。");
      return { r, text: choices[Math.floor(Math.random() * choices.length)] };
    },
  };
})();
