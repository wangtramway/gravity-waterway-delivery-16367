import {WIDTH,HEIGHT,RADIUS,boardSegment} from "./physics.mjs";
const theme={bg:"#112428",grid:"#273f42",text:"#b8c9ba",aqua:"#8be6d1",gold:"#f6c17c",white:"#fff2bd",rust:"#c8877b"};
const line=(c,x1,y1,x2,y2,color,width=1)=>{c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=width;c.stroke();};
function circle(c,x,y,r,fill,stroke,width=1){c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
function label(c,text,x,y,color=theme.text,size=11,align="left"){c.font=`600 ${size}px ui-monospace,monospace`;c.fillStyle=color;c.textAlign=align;c.textBaseline="middle";c.fillText(text,x,y);}
function arrow(c,x,y,angle,color){c.save();c.translate(x,y);c.rotate(angle);c.beginPath();c.moveTo(-7,-5);c.lineTo(1,0);c.lineTo(-7,5);c.strokeStyle=color;c.lineWidth=1.5;c.stroke();c.restore();}
function plate(c,b,angle,isSelected){
 const seg=boardSegment(b,angle);c.save();c.translate(b.x,b.y);c.rotate(angle*Math.PI/180);
 const left=-b.length/2,right=b.length/2;
 c.lineCap="round";c.shadowColor=isSelected?"#ffda8d80":"#0006";c.shadowBlur=isSelected?12:6;
 line(c,left,0,right,0,"#0b191b",12);
 c.shadowBlur=0;line(c,left,0,right,0,isSelected?"#ffe4a9":"#d7ab70",7);
 line(c,left,-1,right,-1,isSelected?"#fff0c1":"#ffcc88",1);
 for(let x=left+15;x<right-7;x+=18)line(c,x,-5,x+4,-5,isSelected?"#fff0c1":"#947244",1.4);
 arrow(c,angle<0?-38:38,-14,angle<0?Math.PI:0,theme.gold);
 c.restore();circle(c,b.x,b.y,10,"#213539",isSelected?"#fff0b5":theme.gold,2);
 circle(c,b.x,b.y,3,theme.gold);
 label(c,b.id,b.x,b.y+19,theme.gold,14,"center");
 label(c,(angle>0?"+":"")+angle+"°",seg.a.x-2,seg.a.y-15,theme.text,10,"center");
}
function gate(c,g,y,open){
 const l=g.x-g.w/2,r=g.x+g.w/2,col=open?theme.aqua:"#ac766c";
 c.save();c.lineWidth=1.5;c.setLineDash([4,5]);line(c,l,y,r,y,col,1.2);c.setLineDash([]);
 c.fillStyle=open?"#386c5d66":"#492c2d88";c.fillRect(l,y+4,g.w,Math.min(24,HEIGHT-y-6));
 line(c,l,y-12,l,y+17,col,3);line(c,r,y-12,r,y+17,col,3);
 if(!open){for(let x=l+7;x<r-4;x+=11)line(c,x-3,y+1,x+4,y+10,col,1)}
 else {arrow(c,g.x,y+9,Math.PI/2,col);}
 label(c,(g.id==="west"?"W":"E")+" / "+(open?"OPEN":"CLOSED"),g.x,y-22,col,11,"center");c.restore();
}
function sensor(c,s,state){
 c.save();const color=state==="done"?theme.aqua:state==="next"?theme.gold:"#779b98";
 c.shadowColor=state==="done"?"#78ddcd90":color+"40";c.shadowBlur=state==="done"?16:7;
 circle(c,s.x,s.y,s.r,"#142928d6",color,2);c.shadowBlur=0;
 circle(c,s.x,s.y,s.r-4,state==="done"?"#286656":"#1b393b",color,1);
 if(state==="done"){line(c,s.x-5,s.y,s.x-1,s.y+4,theme.aqua,2);line(c,s.x-1,s.y+4,s.x+6,s.y-5,theme.aqua,2);}
 else label(c,s.id,s.x,s.y,color,12,"center");
 c.restore();
}
export function draw(canvas,game,selected=0){
 const rect=canvas.getBoundingClientRect();if(rect.width<1||rect.height<1)return;
 const px=Math.min(window.devicePixelRatio||1,2),w=Math.round(rect.width*px),h=Math.round(rect.height*px);
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
 const c=canvas.getContext("2d");c.setTransform(w/WIDTH,0,0,h/HEIGHT,0,0);
 c.fillStyle=theme.bg;c.fillRect(0,0,WIDTH,HEIGHT);
 const shade=c.createRadialGradient(WIDTH*.48,HEIGHT*.4,0,WIDTH*.48,HEIGHT*.4,WIDTH*.68);
 shade.addColorStop(0,"#1c3a3b");shade.addColorStop(1,"#0e1b20");c.fillStyle=shade;c.fillRect(0,0,WIDTH,HEIGHT);
 for(let x=0;x<=WIDTH;x+=20)line(c,x,0,x,HEIGHT,x%100===0?"#45616366":"#38535535",1);
 for(let y=0;y<=HEIGHT;y+=20)line(c,0,y,WIDTH,y,y%100===0?"#45616366":"#38535535",1);
 c.strokeStyle="#5e7a7860";c.lineWidth=1;c.strokeRect(12,12,WIDTH-24,HEIGHT-24);
 label(c,"CH "+game.level.id+"  /  FLOW SIM",23,29,"#91b2ad",11);
 label(c,"G = 800 px/s²",WIDTH-22,29,"#91b2ad",11,"right");
 line(c,27,45,27,90,"#769994",1.5);arrow(c,27,90,Math.PI/2,"#9ac3b9");
 label(c,"G",27,104,"#95b9b1",11,"center");
 // gate boundary is an explicit acceptance plane; blocked ports reject at it.
 line(c,22,game.level.exitY,WIDTH-22,game.level.exitY,"#63848170",1);
 for(const g of game.level.gates)gate(c,g,game.level.exitY,g.id===game.switch);
 const st=game.level.start;
 c.strokeStyle="#8aafa8";c.lineWidth=1;c.setLineDash([3,5]);c.strokeRect(st.x-18,st.y-19,36,38);c.setLineDash([]);
 if(game.state==="ready"){
  line(c,st.x-17,st.y+14,st.x+17,st.y+14,theme.gold,4);label(c,"LATCH",st.x+27,st.y-5,theme.gold,11);
 }else{line(c,st.x-18,st.y+14,st.x-30,st.y+14,theme.gold,4);}
 const trail=game.trail;for(let k=1;k<trail.length;k++)line(c,trail[k-1].x,trail[k-1].y,trail[k].x,trail[k].y,`rgba(133,232,206,${(.08+.52*k/trail.length).toFixed(3)})`,2);
 game.level.boards.forEach((b,i)=>plate(c,b,b.angles[game.settings[i]],i===selected&&game.state==="ready"));
 game.level.sensors.forEach((s,i)=>sensor(c,s,game.visited.includes(s.id)?"done":i===game.nextSensor?"next":"later"));
 const b=game.ball;if(b.x>=-RADIUS&&b.x<=WIDTH+RADIUS&&b.y>=-RADIUS&&b.y<=HEIGHT+RADIUS){
 const grad=c.createRadialGradient(b.x-3,b.y-4,1,b.x,b.y,RADIUS);grad.addColorStop(0,"#fffbe0");grad.addColorStop(.35,"#ffe5a1");grad.addColorStop(1,"#b4864d");
 c.shadowBlur=14;c.shadowColor="#ffeaba90";circle(c,b.x,b.y,RADIUS,grad,"#fff4cf",1.2);c.shadowBlur=0;
 }
 if(game.state==="won")label(c,"FLOW VERIFIED",WIDTH-22,HEIGHT-34,theme.aqua,13,"right");
 if(game.state==="failed")label(c,"FLOW INTERRUPTED",WIDTH-22,HEIGHT-34,theme.rust,13,"right");
}
export function hitBoard(game,x,y){
 let found=-1,best=28;
 game.level.boards.forEach((b,i)=>{
  const seg=boardSegment(b,b.angles[game.settings[i]]), dx=seg.b.x-seg.a.x,dy=seg.b.y-seg.a.y,d=dx*dx+dy*dy;
  const t=Math.max(0,Math.min(1,((x-seg.a.x)*dx+(y-seg.a.y)*dy)/d));
  const distance=Math.hypot(x-seg.a.x-dx*t,y-seg.a.y-dy*t);
  if(distance<best){best=distance;found=i;}
 });return found;
}
