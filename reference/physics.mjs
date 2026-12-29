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
// Exact continuous moving circle vs finite line segment capsule. Test both
// sides of the segment's strip, then its endpoint circles, choosing earliest
// approaching contact. All calculations use world pixels.
export function sweepCircle(p,delta,r,a,b){
 const e=minus(b,a), L=Math.hypot(e.x,e.y), tangent=L>EPS?{x:e.x/L,y:e.y/L}:{x:1,y:0};
 const normal={x:-tangent.y,y:tangent.x}; let best=null;
 const add=(t,n)=>{
   if(t>=-EPS&&t<=1+EPS&&dot(delta,n)<-EPS&&(best===null||t<best.t)){
     best={t:Math.max(0,Math.min(1,t)),normal:n};
   }
 };
 // If initial overlap, recover by approaching normal; regular steps offset
 // each impact by a tiny epsilon to avoid zero-distance repeat contacts.
 const local=minus(p,a), q=Math.max(0,Math.min(L,dot(local,tangent))), closest={x:a.x+tangent.x*q,y:a.y+tangent.y*q};
 const diff=minus(p,closest), distance=Math.hypot(diff.x,diff.y);
 if(distance<r-EPS){const n=distance>EPS?unit(diff):unit({x:-delta.x,y:-delta.y}); if(dot(delta,n)<-EPS)return {t:0,normal:n};}
 const d0=dot(local,normal), dd=dot(delta,normal);
 if(L>EPS&&Math.abs(dd)>EPS)for(const side of [-1,1]){
  const t=(side*r-d0)/dd;
  if(t>=-EPS&&t<=1+EPS){const moved={x:local.x+delta.x*t,y:local.y+delta.y*t},u=dot(moved,tangent);
    if(u>=-EPS&&u<=L+EPS)add(t,{x:normal.x*side,y:normal.y*side});}
 }
 const A=dot(delta,delta);
 if(A>EPS)for(const end of [a,b]){
   const d=minus(p,end),B=2*dot(d,delta),C=dot(d,d)-r*r,disc=B*B-4*A*C;
   if(disc>=0){const t=(-B-Math.sqrt(disc))/(2*A);if(t>=-EPS&&t<=1+EPS){
     const pos={x:p.x+delta.x*t,y:p.y+delta.y*t};add(t,unit(minus(pos,end)));
   }}
 }
 return best;
}
// Plane crossings and circle/sensor crossings are evaluated along the actual
// swept motion path, never only at the final position of a step.
function sensorTime(a,b,s){
 const d=minus(b,a),q=dot(d,d),offset=minus(a,s), r=s.r+RADIUS;
 const C=dot(offset,offset)-r*r;
 if(C<=0)return 0;
 if(q<EPS)return null;
 const B=2*dot(offset,d), disc=B*B-4*q*C;
 if(disc<0)return null;
 const t=(-B-Math.sqrt(disc))/(2*q);
 return t>=0&&t<=1?t:null;
}
const guide=(id,x,y,length,angles,initial)=>({id,x,y,length,angles,initial});
const sensor=(id,x,y,r=15)=>({id,x,y,r});
export const LEVELS=[
 {id:"A",name:"入流校准",subtitle:"一块导流板 · 单传感器",start:{x:170,y:45},boards:[guide("A",218,145,238,[-28,48,28],0)],sensors:[sensor("01",350,215)],exitY:490,gates:[{id:"east",x:541,w:106}],defaultGate:"east",time:9,story:"先将 A 板调整成能把弹珠导向 01 的坡度。出口固定开启。"},
 {id:"B",name:"双级转向",subtitle:"两块导流板 · 双传感器",start:{x:170,y:45},boards:[guide("A",218,145,238,[-28,28,48],0),guide("B",430,300,230,[45,-30,25],0)],sensors:[sensor("01",400,255),sensor("02",589,370)],exitY:490,gates:[{id:"west",x:284,w:110},{id:"east",x:725,w:110}],defaultGate:"west",time:10,story:"按 01 → 02 的顺序通过两级路径，并开启正确出口。"},
 {id:"C",name:"回流水道",subtitle:"三块导流板 · 三传感器",start:{x:170,y:30},boards:[guide("A",195,110,205,[-25,47,30],0),guide("B",390,240,230,[-30,23,44],0),guide("C",615,365,220,[43,25,-28],0)],sensors:[sensor("01",390,224),sensor("02",650,331),sensor("03",510,415)],exitY:505,gates:[{id:"west",x:418,w:108},{id:"east",x:855,w:85}],defaultGate:"east",time:12,story:"三段坡面与闸门共同决定最终流向。依次通过全部检测器。"}
];
export class Game{
 constructor(index=0){this.selectLevel(index);}
 selectLevel(index){if(!Number.isInteger(index)||index<0||index>=LEVELS.length)return false;this.levelIndex=index;this.level=LEVELS[index];this.reset(false);return true;}
 reset(keep=false){
  if(!keep){this.settings=this.level.boards.map(b=>b.initial);this.switch=this.level.defaultGate;}
  const start=this.level.start;this.ball={x:start.x,y:start.y,vx:0,vy:0};
  this.tick=0;this.state="ready";this.reason="";this.visited=[];this.nextSensor=0;this.touched=new Set();this.impacts=0;this.trail=[];
 }
 setBoard(i,k){const b=this.level.boards[i];if(this.state!=="ready"||!b||!Number.isInteger(k)||k<0||k>=b.angles.length)return false;this.settings[i]=k;return true;}
 setSwitch(id){if(this.state!=="ready"||!this.level.gates.some(g=>g.id===id))return false;this.switch=id;return true;}
 release(){if(this.state!=="ready")return false;this.state="running";return true;}
 fail(reason){if(this.state==="running"){this.state="failed";this.reason=reason;}}
 segments(){return this.level.boards.map((b,i)=>boardSegment(b,b.angles[this.settings[i]]));}
 observe(a,b){
   if(this.state!=="running")return;
   const events=[];
   for(let i=0;i<this.level.sensors.length;i++){
     if(this.touched.has(i))continue;
     const t=sensorTime(a,b,this.level.sensors[i]);if(t!==null)events.push({t,i});
   }
   if(a.y<this.level.exitY&&b.y>=this.level.exitY)events.push({t:(this.level.exitY-a.y)/(b.y-a.y),i:-1});
   events.sort((a,b)=>a.t-b.t || b.i-a.i);
   for(const {t,i} of events){
     if(this.state!=="running")break;
     if(i===-1){
       const p=mix(a,b,t), gate=this.level.gates.find(g=>g.id===this.switch);
       if(!gate||Math.abs(p.x-gate.x)>gate.w/2-RADIUS){this.fail("未进入开放出口");return;}
       if(this.nextSensor!==this.level.sensors.length){this.fail("未经过全部传感器");return;}
       this.state="won";this.reason="全部传感器已按序触发，弹珠安全到达出口";break;
     }
     this.touched.add(i);
     if(i!==this.nextSensor){this.fail("传感器触发乱序");return;}
     this.visited.push(this.level.sensors[i].id);this.nextSensor++;
   }
 }
 step(count=1){
  for(let n=0;n<count&&this.state==="running";n++){
   this.tick++;const b=this.ball;
   b.vy+=G*FIXED_DT;
   let remaining=FIXED_DT;
   const segments=this.segments();
   for(let i=0;i<8&&remaining>1e-7&&this.state==="running";i++){
     const p={x:b.x,y:b.y},delta={x:b.vx*remaining,y:b.vy*remaining};let hit=null;
     for(const seg of segments){const h=sweepCircle(p,delta,RADIUS,seg.a,seg.b);if(h&&(!hit||h.t<hit.t))hit=h;}
     if(!hit){b.x+=delta.x;b.y+=delta.y;this.observe(p,b);remaining=0;break;}
     b.x+=delta.x*hit.t;b.y+=delta.y*hit.t;this.observe(p,b);
     if(this.state!=="running")break;
     const N=hit.normal, vn=b.vx*N.x+b.vy*N.y;
     if(vn<0){const restore=Math.abs(vn)<32?0:0.12;b.vx-=(1+restore)*vn*N.x;b.vy-=(1+restore)*vn*N.y;
       // Tangential rolling drag, small enough to continue along the rails.
       b.vx*=0.997;b.vy*=0.997;}
     b.x+=N.x*0.001;b.y+=N.y*0.001;this.impacts++;remaining*=1-hit.t;
   }
   if(this.tick%4===0){this.trail.push({x:b.x,y:b.y});if(this.trail.length>40)this.trail.shift();}
   if(b.x<-RADIUS||b.x>WIDTH+RADIUS||b.y>HEIGHT+RADIUS||b.y<-RADIUS)this.fail("弹珠离开水道");
   if(this.tick*FIXED_DT>=this.level.time)this.fail("超时");
  }
 }
 snapshot(){const b=this.ball;return {level:this.level.id,state:this.state,reason:this.reason,settings:[...this.settings],switch:this.switch,visited:[...this.visited],tick:this.tick,ball:{...b},impacts:this.impacts};}
}
// Shared fixed-step accumulator; the actual UI advances this clock with
// requestAnimationFrame intervals. A hidden/suspended tab does not catch up.
export class SimulationClock{
 constructor(game){this.game=game;this.accumulator=0;}
 reset(){this.accumulator=0;}
 advance(elapsed){
   if(this.game.state!=="running")return 0;
   this.accumulator+=Math.max(0,Math.min(0.10,elapsed||0));
   let steps=0;
   while(this.accumulator+1e-9>=FIXED_DT && this.game.state==="running"){
     this.game.step();this.accumulator=Math.max(0,this.accumulator-FIXED_DT);steps++;
   }
   return steps;
 }
}
