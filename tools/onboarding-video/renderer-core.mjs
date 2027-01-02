export function createRenderer(canvas, scenario, authority, images) {
const WIDTH=1280, HEIGHT=720, ctx=canvas.getContext('2d');
const cards=new Map(authority.gameplay.cards.map(c=>[c.id,c]));
const territories=new Map(authority.gameplay.territories.map(c=>[c.id,c]));
const P={cream:'#f1e7d3',gold:'#caa46d',muted:'#c8bdac',dark:'#17150f',red:'#c76a60',blue:'#91b2c8',ink:'#17140f',paper:'#eaddc3'};
const E=scenario.encounter;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=v=>{v=clamp(v);return v*v*(3-2*v)};
const lerp=(a,b,v)=>a+(b-a)*v;
const progress=(d,a,b)=>ease((d-a)/(b-a));
function font(size=22,face='Arial',weight='400'){ctx.font=weight+' '+size+'px '+(face==='Arial'?'DejaVu Sans, Arial, sans-serif':'Georgia, DejaVu Serif, serif')}
function text(s,x,y,size=22,color=P.cream,opts={}){
  ctx.save();font(size,opts.face||'Arial',opts.weight||'400');ctx.textAlign=opts.align||'left';ctx.textBaseline='middle';ctx.fillStyle=color;
  ctx.globalAlpha=opts.alpha??1;ctx.fillText(s,x,y);ctx.restore();
}
function wrap(s,maxWidth,size=22,face='Arial',weight='400'){
  font(size,face,weight);const lines=[];let line='';
  for(const word of s.split(/\s+/)){if(line&&ctx.measureText(line+' '+word).width>maxWidth){lines.push(line);line=word}else line+=(line?' ':'')+word}
  if(line)lines.push(line);return lines;
}
function para(s,x,y,maxWidth,size=22,color=P.cream,{face='Arial',weight='400',align='left',lineHeight=1.3}={}){
  const lines=wrap(s,maxWidth,size,face,weight);
  lines.forEach((line,i)=>text(line,x,y+i*size*lineHeight,size,color,{face,weight,align}));return lines.length*size*lineHeight;
}
function round(x,y,w,h,r=8){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}
function rect(x,y,w,h,fill,r=0,stroke=null,lineWidth=1){ctx.save();round(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lineWidth;ctx.stroke()}ctx.restore()}
function line(x1,y1,x2,y2,color=P.gold,width=1){ctx.save();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.restore()}
function arrow(x1,y1,x2,y2,color=P.gold,width=4){
  line(x1,y1,x2,y2,color,width);const angle=Math.atan2(y2-y1,x2-x1);
  ctx.save();ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x2-13*Math.cos(angle-.5),y2-13*Math.sin(angle-.5));ctx.lineTo(x2-13*Math.cos(angle+.5),y2-13*Math.sin(angle+.5));ctx.closePath();ctx.fill();ctx.restore();
}
function imageCover(key,x,y,w,h,opts={}){
  const img=images[key];if(!img)throw Error('Missing visual '+key);
  ctx.save();round(x,y,w,h,opts.radius??0);ctx.clip();ctx.globalAlpha=opts.alpha??1;
  const sf=Math.max(w/img.width,h/img.height)*(opts.zoom||1);const iw=img.width*sf,ih=img.height*sf;
  ctx.drawImage(img,x+(w-iw)*(opts.fx??.5),y+(h-ih)*(opts.fy??.5),iw,ih);ctx.restore();
}
function imageContain(key,x,y,w,h,alpha=1){
  const img=images[key];const scale=Math.min(w/img.width,h/img.height);ctx.save();ctx.globalAlpha=alpha;ctx.drawImage(img,x+(w-img.width*scale)/2,y+(h-img.height*scale)/2,img.width*scale,img.height*scale);ctx.restore();
}
function background(t){
  const grad=ctx.createRadialGradient(640,270,30,640,370,790);
  grad.addColorStop(0,'#34302a');grad.addColorStop(.62,'#211e18');grad.addColorStop(1,'#110e0c');
  ctx.fillStyle=grad;ctx.fillRect(0,0,WIDTH,HEIGHT);
  // Subtle table grid; explicitly instructional, not an imitation physical board.
  ctx.save();ctx.globalAlpha=.035;ctx.strokeStyle=P.gold;for(let x=0;x<WIDTH;x+=40)line(x,0,x,720,P.gold,1);for(let y=0;y<720;y+=40)line(0,y,1280,y,P.gold,1);ctx.restore();
  rect(20,20,1240,680,null,0,'#59472e',1);
}
function title(cue,tag){
  text('GAUNTLET',60,48,19,P.gold,{face:'Georgia',weight:'700'});line(60,64,1220,64,'#766343');
  text(tag,1220,48,16,P.muted,{align:'right',weight:'700'});
  text(cue.title,60,108,43,P.cream,{face:'Georgia'});
}
function caption(cue){
  rect(48,612,1184,80,'#100f0c',5,'#655239');
  // Two or three deliberate lines, not an additional paragraph elsewhere on screen.
  const lines=wrap(cue.caption,1100,21,'Arial');
  lines.forEach((l,i)=>text(l,640,652+(i-(lines.length-1)/2)*27,21,P.cream,{align:'center'}));
}
function portrait(id,x,y,w,h,alpha=1){imageCover(id,x,y,w,h,{radius:7,alpha,fy:.30});rect(x,y,w,h,null,7,id==='general'?P.red:P.blue,2)}
function chip(s,x,y,color=P.gold){
  font(15,'Arial','700');const w=ctx.measureText(s).width+24;rect(x-w/2,y-14,w,28,'#18150f',14,color,1);text(s,x,y,15,color,{align:'center',weight:'700'});
}
function token(side,x,y,r=26){
  const id=scenario.players[side].leader,color=side==='a'?P.red:P.blue;
  ctx.save();ctx.shadowBlur=13;ctx.shadowColor='#000d';ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r+3,0,Math.PI*2);ctx.fill();ctx.restore();
  ctx.save();ctx.beginPath();ctx.arc(x,y,r-1,0,Math.PI*2);ctx.clip();imageCover(id,x-r,y-r,r*2,r*2,{fy:.2,zoom:1.25});ctx.restore();
  ctx.save();ctx.strokeStyle=P.cream;ctx.lineWidth=1.8;ctx.beginPath();ctx.arc(x,y,r+1,0,Math.PI*2);ctx.stroke();ctx.restore();
}
function board(x,y,w,{a=2,b=3,front=3,highlight=-1,rotation=0,compact=false,occupied=false,labels=true,command=null}={}){
  const gap=9, tw=(w-gap*5)/6, th=compact?82:138;
  const center=i=>x+i*(tw+gap)+tw/2;
  for(let i=0;i<6;i++){
    const id=scenario.territories[i], territory=territories.get(id);
    const left=i<front;const color=left?P.red:P.blue;const tx=x+i*(tw+gap);
    rect(tx,y,tw,th,'#211b15',5,i===highlight?P.gold:color,i===highlight?3:1.5);
    // Flip the captured illustrated face; labels remain legible outside the face.
    ctx.save();ctx.translate(tx+tw/2,y+th/2);const angle=i===3&&rotation?Math.PI*(1-rotation):left?0:Math.PI;ctx.rotate(angle);
    imageCover(id,-tw/2+4,-th/2+4,tw-8,th-8,{radius:3,alpha:.92});ctx.restore();
    rect(tx,y+th-5,tw,5,color);
    if(labels){const name=territory.name.replace('Arena: ','');const lines=wrap(name,tw-3,compact?12:15,'Arial','700');lines.forEach((l,j)=>text(l,center(i),y+th+16+j*(compact?13:18),compact?12:15,P.cream,{align:'center',weight:'700'}));}
  }
  const ty=y+th*.51;
  const same=Math.abs(a-b)<.13;token('a',center(a)-(same?19:0),ty+(same?-10:0),compact?18:26);token('b',center(b)+(same?19:0),ty+(same?10:0),compact?18:26);
  const ly=y-23;
  line(x,ly,x+(tw+gap)*front-gap,ly,P.red,3);line(x+(tw+gap)*front,ly,x+w,ly,P.blue,3);
  if(!compact){
    text('GENERAL  ·  '+front+' controlled',x,ly-18,15,P.red,{weight:'700'});
    text('COMMANDANT  ·  '+(6-front)+' controlled',x+w,ly-18,15,P.blue,{align:'right',weight:'700'});
  }
  if(occupied&&!compact)chip('OCCUPIED — STILL ENEMY CONTROL',center(3),y+th+67,P.gold);
  return {center,th,ty};
}
function back(x,y,w,h,stroke=P.gold){
  rect(x,y,w,h,'#181719',7,stroke,1.3);rect(x+5,y+5,w-10,h-10,null,4,'#70634e',1);
  ctx.save();ctx.translate(x+w/2,y+h/2);ctx.rotate(Math.PI/4);rect(-w*.21,-w*.21,w*.42,w*.42,'#22201e',1,stroke,1);ctx.restore();
  text('G',x+w/2,y+h/2,w*.45,stroke,{face:'Georgia',weight:'700',align:'center'});
}
function card(id,x,y,w,h,{role=null,selected=false,alpha=1,short=null}={}){
  const c=cards.get(id);ctx.save();ctx.globalAlpha=alpha;
  rect(x,y,w,h,P.paper,7,selected?P.gold:'#887552',selected?3:1.3);
  ctx.save();round(x+3,y+3,w-6,h-6,4);ctx.clip();
  if(h<125){imageCover(id,x+4,y+4,w-8,h-8,{radius:4});ctx.restore();ctx.restore();return;}
  const artH=h*(role?.40:.53);
  imageCover(id,x+5,y+5,w-10,artH,{radius:3});
  let titleSize=w<145?16:20;
  const longest=c.name.split(/\s+/).reduce((a,b)=>a.length>b.length?a:b,'');
  font(titleSize,'Georgia','700');
  while(titleSize>11&&ctx.measureText(longest).width>w-18){titleSize--;font(titleSize,'Georgia','700')}
  const nameLines=wrap(c.name,w-18,titleSize,'Georgia','700');
  nameLines.forEach((l,i)=>text(l,x+9,y+artH+17+i*(titleSize+1),titleSize,P.ink,{face:'Georgia',weight:'700'}));
  const base=y+artH+17+(nameLines.length-1)*(titleSize+1);
  const effect=role?c.effects.find(e=>e.label===role||e.label==='Gambit/Tactic'&&['Gambit','Tactic'].includes(role)):null;
  if(effect){
    text(role.toUpperCase(),x+9,base+20,w<145?10:12,'#7d2925',{weight:'700'});
    const body=short||effect.text;
    let size=w<145?13:16,lines=wrap(body,w-18,size);
    while(size>10&&base+37+(lines.length-1)*(size+3)+size/2>y+h-6){size--;lines=wrap(body,w-18,size)}
    lines.forEach((l,i)=>text(l,x+9,base+37+i*(size+3),size,P.ink));
  }else{
    text(c.allegiance,x+9,base+22,w<145?11:13,'#685943');text('Value '+c.cost,x+w-9,base+22,11,'#685943',{align:'right'});
  }
  ctx.restore();ctx.restore();
}
function handRow(ids,x,y,w=150,h=204,opts={}){
  const gap=12;
  ids.forEach((id,i)=>card(id,x+i*(w+gap),y,w,h,{...opts,selected:opts.selected===id,role:opts.role||null,short:opts.short?.[id]}));
}
function miniBattle(d,{gambitRevealed=true,tactic=false}={}){
  const bx=524, by=151, bw=232, bh=85;
  imageCover('territory-training-grounds',bx,by,bw,bh,{radius:5,alpha:.8});rect(bx,by,bw,bh,null,5,P.gold,2);
  rect(bx,by+bh-28,bw,28,'#1b1712d9');text('Training Grounds',640,by+bh-14,16,P.cream,{align:'center',weight:'700'});
  text('GENERAL · ATTACKER',100,180,15,P.red,{weight:'700'});text('COMMANDANT · DEFENDER',1180,180,15,P.blue,{align:'right',weight:'700'});
  if(gambitRevealed){chip('GAMBIT  +1',257,214,P.red);chip('GAMBIT  +1',1023,214,P.blue)}
  if(tactic){chip('TACTIC  +1',400,214,P.red);chip('TACTIC  +1',880,214,P.blue)}
}
function hero(t,cue,end=false){
  background(t);
  const grad=ctx.createLinearGradient(0,0,1280,0);grad.addColorStop(0,'#17130e');grad.addColorStop(.44,'#17130eee');grad.addColorStop(1,'#17130e00');
  imageContain('hero',535-18*ease(t/8),24,715,610,.98);ctx.fillStyle=grad;ctx.fillRect(0,0,1280,612);
  text('GAUNTLET',60,85,22,P.gold,{face:'Georgia',weight:'700'});line(60,108,420,108,P.gold,1);
  if(end){
    text('Your move.',60,258,83,P.cream,{face:'Georgia'});para('Try the battle for yourself.',64,340,490,27,P.muted);
    rect(64,425,320,58,'#79332b',3,P.gold,1);text('NEXT  ·  Try the battle',224,454,21,P.cream,{align:'center',weight:'700'});
    text('gauntlet.run/start',64,528,20,P.gold);
  }else{
    text('Run the',60,247,79,P.cream,{face:'Georgia'});text('Gauntlet.',60,333,90,P.red,{face:'Georgia'});
    para('A duel for control, played across a contested line of six Territories.',66,428,475,27,P.cream);
    text('A gameplay walkthrough',66,547,18,P.gold,{weight:'700'});
  }
  caption(cue);
}
function goal(d,cue){
  title(cue,'THE BATTLEFIELD');
  portrait('general',74,172,114,139);portrait('commandant',1092,172,114,139);
  text('General',200,202,25,P.red,{face:'Georgia'});text('Commandant',1080,202,25,P.blue,{face:'Georgia',align:'right'});
  text('Both Military, different Leaders',640,185,19,P.muted,{align:'center'});
  const x=76,y=363,w=1128, b=board(x,y,w,{a:0,b:5});
  arrow(230,329,510,329,P.red,3);arrow(1050,329,770,329,P.blue,3);
  text('3 Territories each',640,285,27,P.gold,{align:'center',face:'Georgia'});
  text('Advance · Fight · Hold · Capture',640,563,23,P.cream,{align:'center',weight:'700'});
}
function drawScene(d,cue){
  title(cue,'A FEW TURNS LATER');
  board(160,175,960,{a:2,b:3,compact:true});
  const x=122, y=332, w=155,h=222;
  text('GENERAL’S HAND',x,y-24,17,P.red,{weight:'700'});
  handRow(E.hand.a,x,y,w,h);
  const p=progress(d,1,2.7);
  const drawX=lerp(1010,x+3*(w+12),p),drawY=lerp(352,y,p);
  if(p<.9)back(drawX,drawY,w,h);else card(E.draw.a,drawX,drawY,w,h,{selected:true,role:'Asset',short:'After normal Draw, may discard for +2 cards.'});
  chip('DRAW 1',1088,321,P.gold);if(p>.95)back(1010,352,155,190);text('Draw Pile',1088,565,16,P.muted,{align:'center'});arrow(990,448,810,448,P.gold,3);
  text('One normal Action remains',640,586,20,P.gold,{align:'center'});
}
function bankScene(d,cue){
  title(cue,'OPENING · ONE ACTION');
  board(160,175,960,{a:2,b:3,compact:true});
  text('HAND',140,320,17,P.red,{weight:'700'});handRow(E.hand.a,140,342,141,210);
  rect(815,320,312,250,'#2a251d',7,'#8e7147');text('ASSET BANK',971,341,16,P.gold,{align:'center',weight:'700'});
  const p=progress(d,.6,2.4);card(E.asset,lerp(628,900,p),lerp(342,362,p),141,196,{selected:true,role:'Asset',short:'After normal Draw, may discard for +2 cards.'});
  arrow(631,448,801,448,P.gold,3);
  text('Action spent',640,587,19,P.gold,{align:'center'});
}
function advanceScene(d,cue){
  title(cue,'MOVEMENT');
  const p=progress(d,.9,3);const b=board(76,278,1128,{a:lerp(2,3,p),b:3,highlight:3});
  arrow(b.center(2),260,b.center(3),260,P.red,4);
  if(p>.9){rect(440,493,400,67,'#4a2423',3,P.gold,2);text('BATTLE BEGINS',640,526,28,P.cream,{align:'center',face:'Georgia',weight:'700'});}
  else{text('Advance one position',640,515,25,P.gold,{align:'center'});}
}
function gambitScene(d,cue){
  title(cue,'BATTLE · SET GAMBITS');
  miniBattle(d,{gambitRevealed:false});
  text('Hand',95,257,19,P.red,{weight:'700'});text('Hand (private)',1185,257,19,P.blue,{align:'right',weight:'700'});
  const aSet=progress(d,2,3.3), bSet=progress(d,5,6.2);
  card(E.hand.a[1],107,286,140,213);card(E.hand.a[2],257,286,140,213);
  if(aSet<.95)card(E.gambit.a,lerp(407,504,aSet),lerp(286,318,aSet),140,213,{role:'Gambit',selected:true,short:'+1 Battle Total.'});else back(504,318,122,178,P.red);
  back(1064,286,115,175,P.blue);back(1040,298,115,175,P.blue);
  if(bSet<.95)back(lerp(1010,654,bSet),lerp(310,318,bSet),122,178,P.blue);else back(654,318,122,178,P.blue);
  text('GAMBIT',565,522,15,P.red,{align:'center',weight:'700'});text('GAMBIT',715,522,15,P.blue,{align:'center',weight:'700'});
  if(aSet>.95&&bSet<.95)chip('DEFENDER’S CHOICE',946,554,P.blue);
  else if(aSet<.95)chip('ATTACKER FIRST',278,554,P.red);
  else chip('BOTH COMMITTED',640,558,P.gold);
}
function reserveScene(d,cue){
  title(cue,'BATTLE · FORM RESERVES & REVEAL GAMBITS');
  miniBattle(d,{gambitRevealed:false});
  text('Your private Reserve',90,255,17,P.red,{weight:'700'});text('Opponent’s Reserve (private)',1190,255,17,P.blue,{align:'right',weight:'700'});
  const ids=E.reserve.a;
  ids.forEach((id,i)=>{const p=progress(d,.2+i*.45,1.4+i*.45), w=126,h=207;card(id,lerp(94,87+i*136,p),lerp(242,285,p),w,h,{alpha:p,role:'Tactic',short:{'neutral-forced-march':'Attacker: +1 Battle Total.','neutral-consolidation':'Win as attacker on enemy ground: +1 card.','military-unbroken-ranks':'Win without Orders: +1 Command.'}[id]});});
  for(let i=0;i<3;i++){const p=progress(d,.2+i*.45,1.4+i*.45);if(p>.02){ctx.save();ctx.globalAlpha=p;back(807+i*130,lerp(243,285,p),117,182,P.blue);ctx.restore()}}
  const flip=progress(d,4.5,5.5);
  const w=122,h=192;for(const side of ['a','b']){const x=side==='a'?500:658;ctx.save();ctx.translate(x+w/2,289+h/2);ctx.scale(Math.max(.025,Math.abs(1-2*flip)),1);
    if(flip<.5){back(-w/2,-h/2,w,h,side==='a'?P.red:P.blue)}else card(E.gambit[side],-w/2,-h/2,w,h,{role:'Gambit',short:'+1 Battle Total.'});ctx.restore();}
  if(flip>.9){chip('+1',561,518,P.red);chip('+1',719,518,P.blue)}
  text('Hands set aside · not discarded',640,574,20,P.muted,{align:'center'});
}
function tacticsScene(d,cue){
  title(cue,'BATTLE · CHOOSE & REVEAL TACTICS');
  miniBattle(d,{gambitRevealed:true});
  const reveal=progress(d,7.2,8.4),aSet=progress(d,2.5,4),bSet=progress(d,4.6,6.1);
  if(d<2.6)para('Training Grounds: defender may replace Reserve, but keeps it.',640,269,620,17,P.gold,{align:'center'});
  const short={'neutral-forced-march':'Attacker: +1 Battle Total.','neutral-consolidation':'Win as attacker on enemy ground: +1 card.','military-unbroken-ranks':'Win without Orders: +1 Command.'};
  card(E.reserve.a[1],80,300,136,224,{role:'Tactic',short:short[E.reserve.a[1]]});
  card(E.reserve.a[2],227,300,136,224,{role:'Tactic',short:short[E.reserve.a[2]]});
  if(aSet<.95)card(E.tactic.a,lerp(374,492,aSet),lerp(300,304,aSet),136,224,{role:'Tactic',selected:true,short:short[E.tactic.a]});
  else if(reveal<.5)back(492,304,136,212,P.red);
  else card(E.tactic.a,492,304,136,224,{role:'Tactic',selected:true,short:short[E.tactic.a]});
  back(1069,302,112,184,P.blue);back(1043,302,112,184,P.blue);
  if(bSet<.95)back(lerp(918,652,bSet),lerp(302,304,bSet),136,212,P.blue);
  else if(reveal<.5)back(652,304,136,212,P.blue);
  else card(E.tactic.b,652,304,136,224,{role:'Tactic',selected:true,short:'No Disadvantage here: +1 Battle Total.'});
  if(reveal>.9){chip('+1',560,552,P.red);chip('+1',720,552,P.blue)}
  else text(aSet<.95?'ATTACKER CHOOSES FIRST':bSet<.95?'DEFENDER CHOOSES NEXT':'BOTH CHOICES SET',640,577,16,P.gold,{align:'center',weight:'700'});
}
function die(v,x,y,size,color){
  rect(x,y,size,size,P.paper,14,color,3);const pts={1:[[1,1]],2:[[0,0],[2,2]],3:[[0,0],[1,1],[2,2]],4:[[0,0],[2,0],[0,2],[2,2]],5:[[0,0],[2,0],[1,1],[0,2],[2,2]],6:[[0,0],[0,1],[0,2],[2,0],[2,1],[2,2]]}[v];
  ctx.save();ctx.fillStyle=P.ink;for(const[px,py]of pts){ctx.beginPath();ctx.arc(x+size*(.24+px*.26),y+size*(.24+py*.26),size*.07,0,Math.PI*2);ctx.fill()}ctx.restore();
}
function diceScene(d,cue){
  title(cue,'BATTLE · OUTCOME');
  miniBattle(d,{gambitRevealed:true,tactic:true});
  const roll=progress(d,.5,2.8), rolling=roll<.98;const av=rolling?1+Math.floor(d*13)%6:E.battleDice.a,bv=rolling?1+Math.floor(d*17+2)%6:E.battleDice.b;
  const y=290;
  portrait('general',100,y-35,165,208);portrait('commandant',1015,y-35,165,208);
  die(av,335,y,98,P.red);die(bv,847,y,98,P.blue);
  
  if(!rolling){
    text('6',544,y+49,80,P.cream,{align:'center',face:'Georgia',weight:'700'});
    text('5',736,y+49,80,P.cream,{align:'center',face:'Georgia',weight:'700'});
    text('>',640,y+49,45,P.gold,{align:'center',weight:'700'});text('4 + 2 = 6',480,414,22,P.red,{align:'center',weight:'700'});text('3 + 2 = 5',800,414,22,P.blue,{align:'center',weight:'700'});
    rect(418,446,444,63,'#592b28',4,P.gold,2);text('GENERAL WINS',640,478,30,P.cream,{align:'center',face:'Georgia',weight:'700'});
    text('Ties favor the defender while he controls this Territory.',640,555,19,P.muted,{align:'center'});
  }else text('Roll',640,380,30,P.gold,{align:'center',face:'Georgia'});
}
function aftermath(d,cue){
  title(cue,'BATTLE · AFTERMATH');
  const p=progress(d,.4,2.2);
  board(116,215,1048,{a:3,b:lerp(3,4,p),highlight:3,occupied:p>.9});
  if(p>.9){chip('GENERAL: +1 COMMAND',270,411,P.red);}
  const show=progress(d,3,4.4);ctx.save();ctx.globalAlpha=show;
  rect(90,462,535,125,'#221d17',5,'#74644a');
  card(E.gambit.a,154,474,70,99);arrow(269,524,312,524,P.gold,3);
  text('YOUR GRAVEYARD',334,500,17,P.cream,{weight:'700'});para('Gambit · outside normal circulation',334,532,270,15,P.muted);
  rect(655,462,535,125,'#221d17',5,'#74644a');
  card(E.reserve.a[1],671,474,70,99);card(E.reserve.a[2],711,474,70,99);card(E.tactic.a,751,474,70,99);arrow(835,524,873,524,P.gold,3);
  text('YOUR DISCARD PILE',896,500,17,P.cream,{weight:'700'});para('Tactic + unused Reserve · recyclable',896,532,270,15,P.muted);
  ctx.restore();
}
function captureScene(d,cue){
  title(cue,'THE FOLLOWING TURN');
  const p=progress(d,5.2,7.2);const front=p>.5?4:3;
  board(76,265,1128,{a:3,b:4,front,highlight:3,rotation:p,occupied:false});
  if(d<5.2){
    text('COMMANDANT’S TURN',640,184,20,P.blue,{align:'center',weight:'700'});
    arrow(840,475,670,475,P.blue,4);text('Could counterattack',755,507,17,P.blue,{align:'center'});
    chip('CHOOSES HOLD',970,518,P.blue);
  }else{
    text('GENERAL’S NEXT TURN · CAPTURE BEFORE DRAW',640,184,20,P.red,{align:'center',weight:'700'});
    rect(411,492,458,62,'#5b2927',4,P.gold,2);text('TRAINING GROUNDS CAPTURED',640,523,22,P.cream,{align:'center',face:'Georgia',weight:'700'});
    text('Front Line: 3 → 4 Territories',640,581,21,P.gold,{align:'center'});
  }
}
const scenes={hook:(d,c)=>hero(d,c),goal,draw:drawScene,bank:bankScene,advance:advanceScene,gambits:gambitScene,reserve:reserveScene,tactics:tacticsScene,dice:diceScene,aftermath,capture:captureScene,end:(d,c)=>hero(d,c,true)};
function renderAt(t){
  const seconds=clamp(t,0,scenario.duration-.001);
  const cue=scenario.cues.find(c=>seconds>=c.start&&seconds<c.end)||scenario.cues.at(-1),d=seconds-cue.start;
  background(seconds);scenes[cue.id](d,cue);
  if(cue.id!=='hook'&&cue.id!=='end')caption(cue);
  // Quiet fades only at cuts, not over instructional actions.
  const fade=Math.max(0,1-d/.28,1-(cue.end-seconds)/.24);
  if(fade>0){ctx.save();ctx.globalAlpha=fade*.55;ctx.fillStyle='#14110f';ctx.fillRect(0,0,WIDTH,HEIGHT);ctx.restore()}
  return cue.id;
}

return renderAt;
}
