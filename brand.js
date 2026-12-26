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
  // Independent ink strokes for the title, drawn once at twice display size.
  const beats = [0,178,305,399,473];
  const clamp = x => Math.max(0,Math.min(1,x));
  const marks = "M58 9L72 1 79 22 70 27 67 22 67 25Z M76 4L92 -2 96 19 86 22Z";
  const strokes = {
    ズ:"M-1 23L6 25 53 14 67 29 54 55Q88 66 111 100L89 91 96 100 73 91 43 67Q19 92 -22 104L-7 93 -21 98Q17 70 33 40L5 51Z"+marks,
    バ:"M14 31L25 31 46 40Q30 87 -13 99L-4 92 -17 97 4 76 -4 82Q14 55 14 31M48 33L57 27Q89 44 99 82L91 78 96 87 72 99 70 90 68 94Q67 64 48 33Z"+marks,
    ー:"M-4 39L5 45 103 29 93 34 106 34 86 54 63 55 77 57 4 68Z",
    ン:"M-2 11Q18 13 46 26L31 54 3 24 12 27ZM-5 71L4 73Q52 65 105 2L90 32 104 18Q85 70 9 102L12 96 5 99Z",
    "！":"M14 3L50 -6 23 65 4 69ZM1 77L24 71 18 94 -6 100Z"
  };
  let seed = 841;
  const random = () => (seed = seed*16807%2147483647)/2147483647;
  function stamp(key, red) {
    const image = make(400,320), g = image.getContext("2d");
    g.setTransform(2,0,-.32,2,108,40);
    const p = new Path2D(strokes[key]);
    const ink = g.createLinearGradient(0,0,0,104);
    ink.addColorStop(0,red?"#ff6334":"#fffef8");
    ink.addColorStop(.45,red?"#ff3620":"#fffdfa");
    ink.addColorStop(1,red?"#c6110d":"#e7e6db");
    g.lineJoin="round";
    g.strokeStyle="#090709";
    g.lineWidth=red?9:7;
    g.stroke(p);
    g.fillStyle=g.strokeStyle=ink;
    g.lineWidth=red?3:1;
    g.stroke(p);
    g.fill(p);
    g.clip(p);
    g.globalCompositeOperation="destination-out";
    for(let i=0;i<230;i++){
      const x=random()*115-12,y=random()*111;
      g.globalAlpha=.24+random()*.75;
      g.beginPath();
      g.moveTo(x,y);
      g.lineTo(x+(random()-.4)*1.8,y+random()*1.35);
      g.lineTo(x-2-random()**4*18,y+random()**3*8);
      g.fill();
    }
    return image;
  }
  const rows=[
    ["ズババババ",[[96,26,1.32,-.085],[214,36,1.05,-.09],[313,36,.94,-.05],[405,24,1.1,-.06],[516,14,1.18,.015]]],
    ["バババーン！",[[67,148,1.37,-.07],[192,142,1.22,-.07],[301,138,1.27,-.045],[403,126,.94,-.085],[497,116,1.37,-.02],[612,107,1.5,.045]]]
  ].map(([text,pos],row)=>Array.from(text,(ch,i)=>({image:stamp(ch,row),pos:pos[i]})));
  function row(g,n,ms){
    rows[n].forEach(({image,pos:[x,y,k,r]},i)=>{
      const u=clamp((ms-(n?1550:beats[i]))/150);
      if(!u)return;
      g.save();
      g.translate(x+38*k,y+52*k);
      g.rotate(r);
      const scale=k*(1+.56*(1-u)**3);
      g.scale(scale,scale);
      g.globalAlpha=Math.min(1,u*4);
      g.drawImage(image,-92,-72,200,160);
      g.restore();
    });
  }
  const paper=layer.getContext("2d");
  const bottom=make(1400,600), base=bottom.getContext("2d");
  base.scale(2,2);
  row(base,1,2000);
  // One shared blade plane for the two displaced pieces and the edge highlight.

  function draw(ms){
    paper.setTransform(2,0,0,2,0,0);
    paper.clearRect(0,0,700,300);
    row(paper,0,ms);
    ctx.setTransform(2,0,0,2,0,0);
    ctx.clearRect(0,0,700,300);
    const split=1-(1-clamp((ms-1550)/135))**3;
    for(const sign of [-1,1]){
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0,161);
      ctx.lineTo(700,62);
      ctx.lineTo(700,sign<0?0:300);
      ctx.lineTo(0,sign<0?0:300);
      ctx.closePath();
      ctx.translate(sign*6*split,sign*4*split);
      ctx.clip();
      ctx.drawImage(layer,0,0,700,300);
      ctx.restore();
    }
    if(ms>1550){
      const k=1+.49*(1-clamp((ms-1550)/150))**3;
      ctx.save();
      ctx.translate(350,211);
      ctx.scale(k,k);
      ctx.drawImage(bottom,-350,-211,700,300);
      ctx.restore();
    }
    if(ms>658){
      const u=clamp((ms-658)/380), v=clamp((ms-1550)/250);
      ctx.save();
      ctx.translate(0,161);
      ctx.rotate(Math.atan2(-99,700));
      const end=700*u;
      function stroke(x,y,w,color){
        ctx.fillStyle=color;
        ctx.beginPath();
        ctx.moveTo(x,0);
        ctx.lineTo((x+y)*.5,-w);
        ctx.lineTo(y,0);
        ctx.lineTo((x+y)*.4,w);
        ctx.fill();
      }
      stroke(0,end,8,"#09070bee");
      stroke(0,end,6-4*v,"#34ccff");
      stroke(12,end,2.6-1.7*v,"#edffff");
      ctx.restore();
    }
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
