export const WIDTH=900, HEIGHT=540, FIXED_DT=1/120, RADIUS=10;
const G=800, EPS=1e-6;
const rad=d=>d*Math.PI/180, dot=(a,b)=>a.x*b.x+a.y*b.y;
const minus=(a,b)=>({x:a.x-b.x,y:a.y-b.y});
const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
const unit=v=>{const n=Math.hypot(v.x,v.y); return n>EPS?{x:v.x/n,y:v.y/n}:{x:0,y:-1}; };
const rail=(x1,y1,x2,y2)=>({a:{x:x1,y:y1},b:{x:x2,y:y2}});
export function boardSegment(board,angle){
 const h=board.length/2,c=Math.cos(rad(angle))*h,s=Math.sin(rad(angle))*h;
 return rail(board.x-c,board.y-s,board.x+c,board.y+s);
}
const guide=(id,x,y,length,angles,initial)=>({id,x,y,length,angles,initial});
const sensor=(id,x,y,r=15)=>({id,x,y,r});
export const LEVELS=[
 {id:"A",name:"入流校准",subtitle:"一块导流板 · 单传感器",start:{x:170,y:45},boards:[guide("A",218,145,238,[-28,48,28],0)],sensors:[sensor("01",350,215)],exitY:490,gates:[{id:"east",x:541,w:106}],defaultGate:"east",time:9,story:"先将 A 板调整成能把弹珠导向 01 的坡度。出口固定开启。"},
 {id:"B",name:"双级转向",subtitle:"两块导流板 · 双传感器",start:{x:170,y:45},boards:[guide("A",218,145,238,[-28,28,48],0),guide("B",430,300,230,[45,-30,25],0)],sensors:[sensor("01",400,255),sensor("02",589,370)],exitY:490,gates:[{id:"west",x:284,w:110},{id:"east",x:725,w:110}],defaultGate:"west",time:10,story:"按 01 → 02 的顺序通过两级路径，并开启正确出口。"},
 {id:"C",name:"回流水道",subtitle:"三块导流板 · 三传感器",start:{x:170,y:30},boards:[guide("A",195,110,205,[-25,47,30],0),guide("B",390,240,230,[-30,23,44],0),guide("C",615,365,220,[43,25,-28],0)],sensors:[sensor("01",390,224),sensor("02",650,331),sensor("03",510,415)],exitY:505,gates:[{id:"west",x:418,w:108},{id:"east",x:855,w:85}],defaultGate:"east",time:12,story:"三段坡面与闸门共同决定最终流向。依次通过全部检测器。"}
];
// STARTER — COMPLETE THE PHYSICS AND ACCEPTANCE RULES.
// The editable controls/layout are supplied so the learner can focus on the
// deterministic simulation, continuous collision, sensor order and exit state.
// Do not copy code from the reference if using this as an independent exercise.
export function sweepCircle(p, delta, r, a, b){
 // TODO 01: return earliest {t, normal}, or null. Include endpoint collisions.
 return null;
}
export class Game{
 constructor(index=0){this.selectLevel(index);}
 selectLevel(index){if(!Number.isInteger(index)||index<0||index>=LEVELS.length)return false;this.levelIndex=index;this.level=LEVELS[index];this.reset(false);return true;}
 reset(keep=false){
   if(!keep){this.settings=this.level.boards.map(b=>b.initial);this.switch=this.level.defaultGate;}
   const {x,y}=this.level.start;this.ball={x,y,vx:0,vy:0};this.tick=0;this.state="ready";this.reason="";this.visited=[];this.nextSensor=0;this.touched=new Set();this.impacts=0;this.trail=[];
 }
 setBoard(i,k){let b=this.level.boards[i];if(this.state!=="ready"||!b||!Number.isInteger(k)||k<0||k>=b.angles.length)return false;this.settings[i]=k;return true;}
 setSwitch(id){if(this.state!=="ready"||!this.level.gates.some(g=>g.id===id))return false;this.switch=id;return true;}
 release(){
   // TODO 02: ready -> running once, never spawn a second ball.
   return false;
 }
 segments(){return this.level.boards.map((b,i)=>boardSegment(b,b.angles[this.settings[i]]));}
 fail(reason){if(this.state==="running"){this.state="failed";this.reason=reason;}}
 observe(a,b){
   // TODO 03/04: swept sensor hits in temporal order; evaluate open exit
   // plane only after all required sensors are visited. No missing/duplicate
   // sensors may count as a completed route.
 }
 step(count=1){
   // TODO 01/04: integrate G*FIXED_DT, find earliest collision, reflect normal
   // component, continue remainder of step. Observe all real motion segments.
   // Derive failures from bounds and tick*FIXED_DT; maintain trail.
 }
 snapshot(){return {level:this.level.id,state:this.state,reason:this.reason,settings:[...this.settings],switch:this.switch,visited:[...this.visited],tick:this.tick,ball:{...this.ball},impacts:this.impacts};}
}
export class SimulationClock{
 constructor(game){this.game=game;this.accumulator=0;}
 reset(){this.accumulator=0;}
 advance(elapsed){
   // TODO 01/05: accumulate elapsed time, run integer fixed steps only; cap
   // background suspension; return step count.
   return 0;
 }
}
