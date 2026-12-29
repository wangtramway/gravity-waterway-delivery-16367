import { Game, LEVELS, FIXED_DT, WIDTH, HEIGHT, boardSegment, SimulationClock } from "./physics.mjs";
import { draw, hitBoard } from "./render.mjs";
const $=id=>document.getElementById(id), canvas=$("field"), game=new Game(0), clock=new SimulationClock(game);
let selected=0,lastFrame=null,progress=new Set();
function createButton(label,attributes){
 const e=document.createElement("button");e.type="button";e.textContent=label;
 for(const [k,v] of Object.entries(attributes||{}))e.setAttribute(k,String(v));return e;
}
const gatesName={west:"西侧出口",east:"东侧出口"};
function editBoard(i,k){
 if(game.setBoard(i,k)){selected=i;syncSelection();draw(canvas,game,selected);}
}
function syncSelection(){
 for(const btn of document.querySelectorAll("[data-board-select]"))btn.setAttribute("aria-pressed", Number(btn.dataset.boardSelect)===selected);
 for(const btn of document.querySelectorAll("[data-board][data-angle]"))btn.setAttribute("aria-pressed", game.settings[Number(btn.dataset.board)]===Number(btn.dataset.angle));
}
function syncGate(){for(const btn of document.querySelectorAll("[data-gate]"))btn.setAttribute("aria-pressed",btn.dataset.gate===game.switch)}
function controls(){
 $("stage-code").textContent="CHANNEL "+game.level.id+" / 03";
 $("stage-title").textContent=game.level.name;
 $("objective").textContent=game.level.story;
 $("limit").textContent="上限 "+game.level.time+" s";
 $("gates-note").textContent=game.level.gates.length===1?"固定":"二选一";
 const boards=$("board-controls");boards.replaceChildren();
 game.level.boards.forEach((b,i)=>{
 const row=document.createElement("div");row.className="boardrow";
 const select=createButton(b.id,{"class":"select","data-board-select":i,"aria-label":"选中导流板 "+b.id});
 select.addEventListener("click",()=>{selected=i;syncSelection();draw(canvas,game,selected);});
 const choices=document.createElement("div");choices.className="choices";choices.setAttribute("role","group");choices.setAttribute("aria-label","导流板 "+b.id+" 角度");
 b.angles.forEach((a,k)=>{
  const btn=createButton((a>0?"+":"")+a+"°",{"data-board":i,"data-angle":k,"aria-label":"导流板 "+b.id+" "+(a>0?"+":"")+a+" 度"});
  btn.addEventListener("click",()=>editBoard(i,k));choices.append(btn);
 });row.append(select,choices);boards.append(row);
 });
 const gates=$("gate-controls");gates.replaceChildren();
 for(const g of game.level.gates){const btn=createButton(gatesName[g.id]||g.id,{"data-gate":g.id});btn.addEventListener("click",()=>{if(game.setSwitch(g.id)){syncGate();draw(canvas,game,selected)}});gates.append(btn);}
 const sensorList=$("sensor-list");sensorList.replaceChildren();
 for(const s of game.level.sensors){const chip=document.createElement("div");chip.className="sensorchip";chip.dataset.sensor=s.id;const mark=document.createElement("i");mark.setAttribute("aria-hidden","true");chip.append(mark,document.createTextNode(s.id));sensorList.append(chip);}
 syncSelection();syncGate();
 for(const btn of document.querySelectorAll("button[data-level]")){const i=Number(btn.dataset.level);if(i===game.levelIndex)btn.setAttribute("aria-current","step");else btn.removeAttribute("aria-current");btn.textContent=(progress.has(i)?"✓ ":"")+String(i+1).padStart(2,"0");}
 updateStatus(true);draw(canvas,game,selected);
}
let prevPhase="",prevSensors=-1;
function updateStatus(force=false){
 const state=game.state;
 if(force||state!==prevPhase){
  prevPhase=state;const label={ready:"待布置",running:"运行中",won:"通关成功",failed:"路线未完成"}[state];
  $("status").textContent=label;$("status").dataset.state=state;$("notice").dataset.state=state;
  $("phase-code").textContent={ready:"01",running:"02",won:"03",failed:"04"}[state];
  $("notice").textContent=state==="ready"?"布置路线，依序触发检测器，再释放一颗弹珠。":state==="running"?"弹珠正在运动，导流板与闸门已锁定。":game.reason;
  const locked=state!=="ready";
  for(const btn of document.querySelectorAll("[data-board-select],[data-board][data-angle],[data-gate]"))btn.disabled=locked;
  for(const btn of document.querySelectorAll("[data-level]"))btn.disabled=state==="running";
  $("release").disabled=locked;$("retry").disabled=state==="ready";
  $("next").hidden=!(state==="won"&&game.levelIndex<LEVELS.length-1);
  if(state==="won"){progress.add(game.levelIndex);const active=document.querySelector(`[data-level="${game.levelIndex}"]`);active.textContent="✓ "+String(game.levelIndex+1).padStart(2,"0");}
 }
 if(force||game.visited.length!==prevSensors){
  prevSensors=game.visited.length;
  $("sensor-count").textContent=game.visited.length+" / "+game.level.sensors.length;
  document.querySelectorAll(".sensorchip").forEach((chip,i)=>{const done=game.visited.includes(chip.dataset.sensor);chip.classList.toggle("done",done);chip.classList.toggle("current",!done&&i===game.nextSensor);chip.setAttribute("aria-label","传感器 "+chip.dataset.sensor+(done?" 已触发":i===game.nextSensor?" 待触发（下一）":" 待触发"));});
 }
 $("clock").firstChild.textContent=(game.tick*FIXED_DT).toFixed(2);
}
function reset(keep){game.reset(keep);clock.reset();lastFrame=null;selected=Math.min(selected,game.level.boards.length-1);controls();}
function choose(i){if(game.state==="running")return;game.selectLevel(i);clock.reset();lastFrame=null;selected=0;controls();}
for(const btn of document.querySelectorAll("[data-level]"))btn.addEventListener("click",()=>choose(Number(btn.dataset.level)));
$("release").addEventListener("click",()=>{if(game.release()){clock.reset();lastFrame=null;updateStatus(true);draw(canvas,game,selected);}else if(game.state==="ready"){$("notice").textContent="起始工程：请先完成 physics.mjs 中的 TODO，再验证物理与通关。";}});
$("retry").addEventListener("click",()=>reset(true));$("reset").addEventListener("click",()=>reset(false));$("next").addEventListener("click",()=>choose(game.levelIndex+1));
canvas.addEventListener("pointerdown",ev=>{if(game.state!=="ready")return;const rect=canvas.getBoundingClientRect();const b=hitBoard(game,(ev.clientX-rect.left)*WIDTH/rect.width,(ev.clientY-rect.top)*HEIGHT/rect.height);if(b!==-1){selected=b;syncSelection();draw(canvas,game,selected);document.querySelector(`[data-board-select="${b}"]`).focus({preventScroll:true});}});
document.addEventListener("keydown",ev=>{
 if(game.state!=="ready"||!["ArrowLeft","ArrowRight"].includes(ev.key))return;
 if(!ev.target.closest?.("[data-board-select],[data-board]"))return;
 ev.preventDefault();const b=Number(ev.target.dataset.boardSelect??ev.target.dataset.board??selected), options=game.level.boards[b].angles.length;
 const step=ev.key==="ArrowLeft"?-1:1;editBoard(b,(game.settings[b]+step+options)%options);
});
function frame(now){
 if(game.state==="running"){
 if(lastFrame!==null)clock.advance((now-lastFrame)/1000);
 lastFrame=now;updateStatus();draw(canvas,game,selected);
 }else lastFrame=null;
 requestAnimationFrame(frame);
}
document.addEventListener("visibilitychange",()=>{lastFrame=null;clock.reset();});
new ResizeObserver(()=>draw(canvas,game,selected)).observe(canvas);
controls();requestAnimationFrame(frame);
