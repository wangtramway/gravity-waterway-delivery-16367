import test from "node:test";
import assert from "node:assert/strict";
const target=process.env.GRAVITY_TARGET||"reference";
if(!["reference","starter"].includes(target))throw new Error("GRAVITY_TARGET must be reference or starter");
const { Game, LEVELS, FIXED_DT, RADIUS, sweepCircle, SimulationClock } = await import(`../${target}/physics.mjs`);

// 01 Continuous collisions and actual high-speed step.
test("01. 圆球高速横穿导流面时命中最早接触点",()=>{
 const h=sweepCircle({x:50,y:-80},{x:0,y:160},10,{x:0,y:0},{x:100,y:0});
 assert.ok(h);assert.ok(Math.abs(h.t-70/160)<1e-9);
 assert.deepEqual(h.normal,{x:0,y:-1});
 const low=sweepCircle({x:50,y:80},{x:0,y:-160},10,{x:0,y:0},{x:100,y:0});
 assert.ok(low && Math.abs(low.t-70/160)<1e-9);
 assert.equal(low.normal.y,1);
});
test("01. 有限导流板端点命中，不将导流板误延伸为无限直线",()=>{
 const h=sweepCircle({x:108,y:-80},{x:0,y:160},10,{x:0,y:0},{x:100,y:0});
 assert.ok(h&&Math.abs(h.t-74/160)<1e-9);
 assert.equal(sweepCircle({x:121,y:-80},{x:0,y:160},10,{x:0,y:0},{x:100,y:0}),null);
 const fixed={x:0,y:0};
 assert.ok(sweepCircle({x:-40,y:0},{x:80,y:0},10,fixed,fixed));
});
test("01. 游戏固定步中 16000px/s 高速弹珠仍不穿透",()=>{
 const g=new Game(0);g.setBoard(0,2);g.release();
 const board=g.level.boards[0];g.ball={x:board.x,y:board.y-55,vx:0,vy:16000};
 g.step();
 assert.ok(g.impacts>=1);
 const a=28*Math.PI/180; const signed=-(g.ball.x-board.x)*Math.sin(a)+(g.ball.y-board.y)*Math.cos(a);
 assert.ok(signed<=-RADIUS, "弹珠仍在导流板原侧");
 assert.ok(g.ball.x>board.x, "斜板改变实际运动方向");
 assert.ok(Number.isFinite(g.ball.vx)&&Number.isFinite(g.ball.vy));
});
test("01. 30/60/120Hz 零误差固定时间推进，包括状态和位置",()=>{
 const states=[];
 for(const fps of [30,60,120]){
  const game=new Game(2);[2,1,2].forEach((k,i)=>game.setBoard(i,k));game.setSwitch("west");game.release();
  const clock=new SimulationClock(game);
  for(let f=0;f<fps*2;f++)clock.advance(1/fps);
  states.push(game.snapshot());
 }
 assert.equal(states[0].tick,240);assert.deepEqual(states[0],states[1]);assert.deepEqual(states[1],states[2]);
});
// 02 Controls
test("02. 编辑前可布置、运行期间锁定、重复释放不会增加弹珠", () => {
 assert.equal(LEVELS.length,3);
 const game = new Game(0); assert.equal(game.state,"ready");
 assert.equal(game.setBoard(0,0),true); assert.equal(game.setBoard(0,99),false);
 assert.equal(game.setBoard(9,1),false); assert.equal(game.setSwitch("bad"),false);
 const waiting={...game.ball};game.step(100);assert.deepEqual(game.ball,waiting);
 assert.ok(game.release()); assert.equal(game.state,"running");
 assert.equal(game.release(),false);assert.equal(game.setBoard(0,1),false);
 assert.equal(game.setSwitch("west"),false);game.step(20);assert.ok(game.ball.y>waiting.y);
 game.reset();assert.equal(game.state,"ready");assert.equal(game.tick,0);assert.deepEqual(game.ball,waiting);
});
test("02. 三关闸门、角度与关卡索引合法性",()=>{
 const game=new Game(1); assert.ok(game.setSwitch("east"));
 assert.ok(game.setSwitch("west")); assert.equal(game.setSwitch("north"),false);
 assert.equal(game.selectLevel(2),true); assert.equal(game.switch,LEVELS[2].defaultGate); assert.equal(game.selectLevel(5),false);
});
// 03 Complete legal route: all actual physics checks, no scripted win state.
const routes=[{settings:[2],gate:"east",tick:213},{settings:[1,2],gate:"east",tick:248},{settings:[2,1,2],gate:"west",tick:435}];
function play(index,route){
 const game=new Game(index);route.settings.forEach((v,i)=>assert.equal(game.setBoard(i,v),true));
 assert.equal(game.setSwitch(route.gate),true);assert.ok(game.release());game.step(2400);return game;
}
for(let i=0;i<routes.length;i++)test(`03. 关卡 ${i+1} 预设合法解确定通关并依序触发全部传感器`,()=>{
 const route=routes[i], game=play(i,route);
 assert.equal(game.state,"won");assert.deepEqual(game.visited,LEVELS[i].sensors.map(s=>s.id));
 assert.equal(game.tick,route.tick);assert.ok(game.tick*FIXED_DT<game.level.time);assert.ok(game.impacts>0);
});
// 04 Failure paths.
test("04. 实际错误坡度不能获胜、缺失传感器不能进入成功态",()=>{
 const wrong=play(0,{settings:[0],gate:"east"});assert.equal(wrong.state,"failed");
 const g=new Game(1);g.setSwitch("east");g.release();g.observe({x:725,y:489},{x:725,y:495});
 assert.equal(g.state,"failed");assert.match(g.reason,/未经过全部/);
});
test("04. 同一固定步跨越两个传感器，按真实首次接触时间检查乱序",()=>{
 const g=new Game(1);g.level={...g.level,sensors:[{id:"01",x:30,y:150,r:5},{id:"02",x:75,y:150,r:5}]};
 g.release();g.observe({x:100,y:150},{x:0,y:150});
 assert.equal(g.state,"failed");assert.equal(g.reason,"传感器触发乱序");
 assert.deepEqual(g.visited,[]);
});
test("04. 已经过全部检测器但出口未打开仍失败",()=>{
 const game=play(2,{settings:[2,1,2],gate:"east"});
 assert.equal(game.state,"failed");assert.deepEqual(game.visited,["01","02","03"]);
 assert.match(game.reason,/未进入开放出口/);
});
test("04. 越界与超时判失败；复位完全恢复、相同操作得到同结果",()=>{
 const g=new Game(2);g.release();g.ball={x:-RADIUS-1,y:20,vx:0,vy:0};g.step();
 assert.equal(g.state,"failed");assert.equal(g.reason,"弹珠离开水道");
 const h=new Game(0);h.level={...h.level,time:FIXED_DT};h.release();h.step();
 assert.equal(h.state,"failed");assert.equal(h.reason,"超时");
 const solved=play(1,routes[1]), result=solved.snapshot();
 solved.reset(true);assert.equal(solved.tick,0);assert.equal(solved.visited.length,0);
 solved.release();solved.step(2400);assert.deepEqual(solved.snapshot(),result);
 solved.reset();const initial=new Game(1);assert.deepEqual(solved.snapshot(),initial.snapshot());
});
// 05 Exhaust all discrete paths; unique route established by evidence.
for(let i=0;i<LEVELS.length;i++)test(`05. 关卡 ${i+1} 穷举所有组合确认唯一合法解`,()=>{
 const level=LEVELS[i], combinations=level.boards.reduce((n,b)=>n*b.angles.length,1), wins=[];
 for(let c=0;c<combinations;c++)for(const gate of level.gates){
  const g=new Game(i);let v=c;level.boards.forEach((b,j)=>{g.setBoard(j,v%b.angles.length);v=Math.floor(v/b.angles.length);});
  g.setSwitch(gate.id);g.release();g.step(2400);if(g.state==="won")wins.push({settings:g.settings,gate:gate.id,tick:g.tick});
  else assert.equal(g.state,"failed");
 }
 assert.deepEqual(wins,[routes[i]]);
});
