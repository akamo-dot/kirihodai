"use strict";
const pathA=(()=>{
  let levels,p,ready=false,freeze=0,advanceTimer,noticeTimer,run=0,blocked=false;
  const key="kirihodai-path-v1", modeAt=[];
  function fresh(level=1){return {level,n:0,total:0,tries:0,wood:false,teacher:"oni",light:"#b2faff",mastered:false,gold:false}}
  function save(){try{localStorage.setItem(key,JSON.stringify(p))}catch{}}
  const rule=()=>levels[p.level-1],all=()=>gear.all;
  const allowed=n=>all()||p.level>=n;
  function remaining(){
    const r=rule();

    return Math.max(0,r.goal-(r.event==="total"?p.total:r.event==="normal"?run:p.n))
  }
  function update(bounce=false){
    if(!ready)return;
    const r=rule(),left=remaining();
    const pending=p.level===3&&!p.wood;
    const goal=pending?"包丁で巻藁に挑む":r.label;
    if(bounce){
      const counter=$("remain").querySelector("strong");
      if(counter)counter.textContent=String(left);
      $("remain").classList.toggle("last",left<=5);
      if(!calm)$("remain").animate([{transform:"scale(1.24)"},{transform:"scale(1)"}],{duration:180});
      return;
    }
    const badge=p.gold?"剣聖":p.mastered?"免許皆伝":r.name;
    $("journey").innerHTML="<span>腕前 "+p.level+"　"+badge+"</span><b>"+(p.gold?"試し斬り":goal+"　›")+"</b>";
    $("journey").title=r.reward;
    $("progressText").textContent=p.gold?"剣聖":pending?"巻藁":goal+" → "+r.reward;
    $("remain").innerHTML=p.gold?"皆伝":'あと <strong>'+ (pending?1:left)+'</strong> '+(r.event==="total"||r.event==="normal"?"太刀":"回")+"！";
    $("remain").classList.toggle("last",left<=5);

    $("lightChoice").hidden=!p.mastered&&!all();
    $("certificate").hidden=!p.mastered&&!all();
    $("goldTitle").hidden=!p.gold;
    modeAt.forEach((n,i)=>{const b=$("m"+i);b.disabled=!allowed(n);b.classList.toggle("sealed",b.disabled);b.querySelector("small").textContent=b.disabled?"腕前 "+n+" で開く":i?MODES[i][2]:MODES[i][1]});
    $("ken").disabled=!allowed(5);
    $("ken").title=allowed(5)?"":"腕前5で開く";
    $("levelPick").value=p.level;
    $("progress").hidden=p.gold||(!matGame.active&&["menu","over"].includes(state))||(matGame.active&&$("arena").hidden)||state==="end";
  }
  function popup(name,line,callback){
    clearTimeout(noticeTimer);clearTimeout(advanceTimer);
    const el=$("unlock");el.hidden=false;el.innerHTML="<small>"+line+"</small><b>"+name+"</b>";
    let done=false;
    function next(){if(done)return;done=true;el.hidden=true;callback?.()}
    el.onclick=next;noticeTimer=setTimeout(next,1450);
  }
  function promote(){
    if(blocked)return;
    const old=rule();
    blocked=true;freeze=performance.now()+300;
    blades.chin();
    if(p.level===10)p.gold=true;
    else {if(p.level===9)p.mastered=true;p.level++}
    p.n=0;p.tries=0;run=0;save();
    advanceTimer=setTimeout(()=>{
      blocked=false;
      if(p.gold)gear.repaint();
      update();
      if(old.level===9){mentors.ceremony();return}
      const actions={1:["root","kitchen"],2:["maki","kitchen"],3:["maki","katana"],4:["maki","katana",true],5:["desk","katana",true]};
      const a=actions[old.level];
      popup(old.reward,"腕前 "+p.level+"　"+rule().name,()=>{if(a&&matGame.active)matGame.direct(...a);});
      if(!matGame.active&&typeof inp!=="undefined"&&inp.on)return;
      mentors.show(old.level===3?"sword":old.level===4?"ken":"up");
    },300);
  }
  function record(event,n=1,cuts=n){
    if(!ready||blocked||n<=0)return;
    p.total+=cuts;
    const r=rule();
    if(event==="normal")run+=n;
    if(event===r.event)p.n+=n;
    if(p.gold){save();return}
    const hit=r.event===event||r.event==="total";
    if(hit)update(true);
    save();
    if(hit&&remaining()===0)promote();
  }
  function wooden(){
    if(p.level!==3||p.wood)return;
    p.wood=true;save();
    $("remain").innerHTML="あと <strong>0</strong> 回！";
    setTimeout(()=>{
      if(!matGame.active||$("arena").hidden||p.level!==3)return;
      update();mentors.show("stop");popup("木刀","まずは、振れ！",()=>{if(matGame.active)matGame.direct("maki","wood")})
    },1050)
  }
  function resume(){
    const map=[null,["kyuri","kitchen"],["root","kitchen"],["maki",p.wood?"wood":"kitchen"],["maki","katana"],["maki","katana",true]];
    if(map[p.level])return matGame.direct(...map[p.level]);
    if(p.level===6)return launch("normal");
    if(p.level===7)return launch("sen");
    return matGame.direct(p.level===8?"desk":"maki","katana",true);
  }
  function selectLevel(l){
    clearTimeout(advanceTimer);clearTimeout(noticeTimer);blocked=false;freeze=0;$("unlock").hidden=true;
    p={...fresh(l),teacher:p.teacher,wood:l>=3,mastered:l===10};
    if(l===10)p.total=levels[8].goal;
    gear.master(false);save();$("tune").open=false;
    if(matGame.active)$("practiceHome").click();else toMenu();
    gear.equip(l>=4?"katana":"kitchen");update();
  }
  async function init(){
    levels=await (await fetch("./levels.json")).json();
    for(const [id] of MODES)modeAt.push(1+levels.find(r=>r.opens.includes(id)).level);
    let existing=false,loaded;
    try{
      loaded=JSON.parse(localStorage.getItem(key));
      existing=["v1-rank","v1-best","v1-rec","v1-hard","target","hint"].some(k=>localStorage.getItem("kirihodai-"+k)!==null)
    }catch{}
    p=loaded||fresh(existing?5:1);
    if(p.level>3)p.wood=true;
    if(p.level>=4)gear.equip("katana");
    $("journey").onclick=resume;
    for(const r of levels)$("levelPick").add(new Option(r.level+" "+r.name,r.level));
    $("levelPick").onchange=e=>selectLevel(+e.target.value);
    $("resetPath").onclick=()=>{selectLevel(1);resume()};
    $("openAll").onclick=()=>{gear.master(true);$("tune").open=false;update()};
    $("lightChoice").value=p.light;
    $("lightChoice").onchange=e=>{p.light=e.target.value;save()};
    await mentors.init();
    ready=true;update();save();
    if(p.level<=4&&!all()&&!location.search.includes("dev")){brand.finish();await resume()}
    mentors.daily()
  }
  return {init,update,record,save,allowed,wooden,resume,
    gate(id){return 1+(levels?.find(r=>r.opens.includes(id))?.level||0)},
    get freeze(){return performance.now()<freeze},
    get p(){return p},get limit(){return levels[2].goal},
    get light(){return p.gold?"#ffce44":p.mastered||all()?p.light:"#b2faff"},
    resetRun(){run=0;update()},
    finishRun(){if(p.level===6&&++p.tries>=rule().fallback)promote();run=0;save();update()},
    complete(id,n,ken,stats){
      if(!ken)record(id,n);
      else {
        record(p.level===8&&id==="desk"?"desk":"ken",1,n);
        if(!blocked)mentors.after(n,stats)
      }
    }
  }
})();