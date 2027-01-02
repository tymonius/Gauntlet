// Internal visual proof of the opening lesson. Full rendered card faces from
// the published release; no generated stand-ins. Requires sharp, @napi-rs/canvas,
// curl and ffmpeg (same optional offline dependencies as the earlier animatic).
import { createCanvas, loadImage } from '@napi-rs/canvas';
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { createHash } from 'node:crypto';
const root=fileURLToPath(new URL('../../',import.meta.url));
const cue=JSON.parse(await fs.readFile(new URL('./overview.json',import.meta.url)));
const authority=JSON.parse(await fs.readFile(path.join(root,'packages/game-data/current-game.json')));
if(authority.version!==cue.gameVersion) throw Error('Review introduction against new rules version before rendering');
const arg=(name,fallback)=>process.argv.find(x=>x.startsWith('--'+name+'='))?.split('=').slice(1).join('=')||fallback;
const cache=path.resolve(arg('cache','media/generated/onboarding-video/official-v0.7.2'));
const out=path.resolve(arg('out','media/generated/onboarding-video/overview.mp4'));
const release='https://github.com/tymonius/Gauntlet/releases/download/v0.7.2/';
await fs.mkdir(cache,{recursive:true}); await fs.mkdir(path.dirname(out),{recursive:true});
async function fetchRelease(name,local){
 const dest=path.join(cache,local);
 try { await fs.access(dest); } catch {
  await fs.mkdir(path.dirname(dest),{recursive:true});
  execFileSync('curl',['-L','--fail','--retry','2','--max-time','240','-sS',release+name,'-o',dest+'.part']);
  await fs.rename(dest+'.part',dest);
 }
 return dest;
}
const read=async(name,file)=>JSON.parse(await fs.readFile(await fetchRelease('Gauntlet_v0.7.2_TTS_'+name+'.json',file)));
const [manifest,playable,territories,save]=await Promise.all([
 read('Release_Assets','Release_Assets.json'),read('Card_Manifest','Card_Manifest.json'),read('Territory_Manifest','Territory_Manifest.json'),read('Mod','mod.json')
]);
if(manifest.gameVersion!==cue.gameVersion||save.SaveName!=='Gauntlet v0.7.2')throw Error('Unexpected release source');
const assets=new Map(manifest.assets.map(a=>[a.sourceFile,a]));
const verified=new Map();
async function file(source){
 if(verified.has(source))return verified.get(source);
 const a=assets.get(source);if(!a)throw Error('Missing official release asset '+source);
 const f=await fetchRelease(a.releaseAsset,source);
 const hash=createHash('sha256').update(await fs.readFile(f)).digest('hex');
 if(hash!==a.sha256)throw Error('Official asset SHA-256 mismatch: '+source);
 verified.set(source,f);return f;
}
const faces=new Map();
async function extract(id,territory=false){
 const sheets=(territory?territories:playable).sheets;
 const sheet=sheets.find(s=>s.cards.some(c=>c.ttsCardId===id));
 if(!sheet)throw Error('Card missing from official manifest '+id);
 const c=sheet.cards.find(c=>c.ttsCardId===id);
 const f=await file(sheet.faceFile);
 const {width,height}=await sharp(f).metadata(), w=width/sheet.numWidth,h=height/sheet.numHeight;
 if(!Number.isInteger(w)||!Number.isInteger(h))throw Error('Non-integral TTS card cell size');
 let buf=await sharp(f).extract({left:(c.index%sheet.numWidth)*w,top:Math.floor(c.index/sheet.numWidth)*h,width:w,height:h}).png().toBuffer();
 // Territory art was packed into portrait cells clockwise, restore landscape.
 if(territory)buf=await sharp(buf).rotate(270).png().toBuffer();
 faces.set(id,await loadImage(buf));return c;
}
for(const player of cue.players){
 const bag=save.ObjectStates.find(o=>o.GMNotes==='gauntlet:starter-kit:'+player.starter);
 if(!bag)throw Error('Starter kit missing');
 const deck=bag.ContainedObjects.find(c=>c.GMNotes.startsWith('gauntlet:starter-deck:'));
 const ts=bag.ContainedObjects.find(c=>c.GMNotes.startsWith('gauntlet:starter-territories:'));
 const ids=ts.ContainedObjects.map(c=>c.CardID);
 if(player.territories.length!==3||!player.territories.every(id=>ids.includes(id)))throw Error('Starter territory mismatch');
 for(const id of [player.discard,...(player.examples||[])]) {
  if(!deck.ContainedObjects.some(c=>c.CardID===id))throw Error('Starter deck mismatch for '+id);
  await extract(id);
 }
 for(const id of player.territories)await extract(id,true);
 player.image=await loadImage(await file(player.leader));
}
const map=await loadImage(await file('environment/campaign-map-table.png'));
const back=await loadImage(await file('backs/intelligence.png'));
const hero=await loadImage(path.join(root,'images/artwork/site/homepage-hero-three-leaders.webp'));
const extras={};
for(const [k,f] of Object.entries({
 reference:'supplementals/fronts/universal-reference.png',
 command:'supplementals/trackers/military-command-tracker.png',
 influence:'supplementals/trackers/diplomats-influence-tracker.png',
 diplomat:'supplementals/fronts/diplomats-reference.png',
 proposal:'supplementals/reverses/diplomats-proposal-de-escalation.png'
}))extras[k]=await loadImage(await file(f));
const canvas=createCanvas(1280,720),c=canvas.getContext('2d');
const W=1280,H=720,cream='#efdfbc',gold='#c5a96c',muted='#c8bdac',red='#9e2630',blue='#264f91';
const clamp=(x)=>Math.max(0,Math.min(1,x));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
function bg(){c.fillStyle='#141719';c.fillRect(0,0,W,H);}
function txt(s,x,y,size=28,color=cream,font='Georgia',align='left',bold=false){
 c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.font=(bold?'bold ':'')+size+'px '+font;c.fillText(s,x,y);
}
function lines(s,x,y,width,size=29,color=muted,leading=1.38){
 c.font=size+'px Georgia';let a='',n=0;
 for(const w of s.split(/\s+/)){const next=a? a+' '+w:w;if(c.measureText(next).width>width&&a){txt(a,x,y+n*size*leading,size,color);n++;a=w;}else a=next;}
 if(a)txt(a,x,y+n*size*leading,size,color);
}
function frame(im,x,y,w,h,rot=0,shadow=true){
 c.save();c.translate(x,y);c.rotate(rot);if(shadow){c.shadowColor='#050403ba';c.shadowBlur=5;c.shadowOffsetY=2;}
 c.drawImage(im,-w/2,-h/2,w,h);c.restore();
}
function cover(im,x,y,w,h){let k=Math.max(w/im.width,h/im.height);c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.drawImage(im,x+(w-im.width*k)/2,y+(h-im.height*k)/2,im.width*k,im.height*k);c.restore();}
function meta(q){txt('GAUNTLET',58,48,19,gold,'Georgia','left',true);txt('WATCH  /  INTRODUCTION',1220,48,14,muted,'Arial','right');}
function panel(q,x=58,y=230,width=355){lines(q.title,x,y,width,42,cream,1.18);lines(q.caption,x,y+126,width,25,muted,1.42);}
function footer(q){ c.fillStyle='#0f1114';c.fillRect(0,642,W,78);txt(q.caption,640,681,24,cream,'Georgia','center');}
function pawn(x,y,r,color){c.save();c.shadowColor='#000b';c.shadowBlur=5;c.shadowOffsetY=3;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();c.shadowBlur=0;c.strokeStyle='#ead9af';c.lineWidth=1.8;c.stroke();c.beginPath();c.arc(x,y,r*.47,0,Math.PI*2);c.fillStyle='#ffffff46';c.fill();c.restore();}
function gradient(x,y,w,h){let g=c.createLinearGradient(x,y,x+w,y);g.addColorStop(0,'#0d1013');g.addColorStop(.58,'#0d1013dd');g.addColorStop(1,'#0d101300');c.fillStyle=g;c.fillRect(x,y,w,h);}
const boardIds=[...cue.players[0].territories,...cue.players[1].territories.slice().reverse()];
const zSlots=save.SnapPoints.filter(s=>s.Tags?.includes('gauntlet-territory')&&Math.abs(s.Position.z)<10).map(s=>s.Position.z);
if(zSlots.length!==6||zSlots.some((z,i)=>z!==-7.5+3*i))throw Error('Unexpected battlefield layout');
function board(t,kind){
 const full=kind==='table';
 // Exact top-down projection from White/south, east to screen right. In close
 // views the camera crops the independent side workspaces rather than moving them.
 const vx=full?424:554,vy=80,vw=full?808:670,vh=552;
 const x0=full?vx+vw/2:vx+vw/2,y0=vy+vh/2;
 const scale=full?12.8:29;
 const X=x=>x0+x*scale,Y=z=>y0-z*scale;
 c.save();c.beginPath();c.rect(vx,vy,vw,vh);c.clip();
 // Same official campaign-map artwork as released TTS table (presentation crop).
 c.drawImage(map,X(-29.333),Y(22),58.666*scale,44*scale);
 c.fillStyle='#17130f38';c.fillRect(vx,vy,vw,vh);
 if(full){
  for(const l of save.VectorLines){if(!l.points3?.length)continue;c.beginPath();l.points3.forEach((p,i)=>i?c.lineTo(X(p.x),Y(p.z)):c.moveTo(X(p.x),Y(p.z)));if(l.loop)c.closePath();c.lineWidth=Math.max(1,l.thickness*scale);c.strokeStyle='rgba('+[l.color.r,l.color.g,l.color.b].map(x=>Math.round(x*255)).join(',')+',.9)';c.stroke();}
  // Draw actual released card objects in the corresponding TTS snap rows.
  for(let i=0;i<2;i++){
   const sign=i?1:-1,rot=i?Math.PI:0,player=cue.players[i];
   for(let n=3;n>=0;n--)frame(back,X(-1.6)+n*.5,Y(sign*14.25)-n*.6,2.5*scale,3.5*scale,rot);
   frame(faces.get(player.discard),X(1.6),Y(sign*14.25),2.5*scale,3.5*scale,rot);
   frame(player.image,X(7.65),Y(sign*13.4),2.5*scale,3.5*scale,rot);
   frame(extras.reference,X(10.15),Y(sign*13.4),2.5*scale,3.5*scale,rot);
   const tracker=i?extras.influence:extras.command;
   frame(tracker,X(12.8),Y(sign*9.0),3.3*scale,(3.3*scale)*tracker.height/tracker.width,rot);
   if(i){frame(extras.diplomat,X(12.65),Y(sign*13.4),2.5*scale,3.5*scale,rot);frame(extras.proposal,X(15.15),Y(sign*13.4),2.5*scale,3.5*scale,rot);}
   for(const [label,x,z] of [['Draw',-1.6,16.5],['Discard',1.6,16.5],['Asset Bank',-12.4,10.9],['Faction / Leader & References',11.4,15.6],['Graveyard',18.7,17.4]]) {
    c.save();c.translate(X(x),Y(sign*z));c.rotate(rot);txt(label,0,0,8,'#f4e6cc','Arial','center',true);c.restore();
   }
  }
  txt('Battle Zone',X(-12.4),Y(0),13,cream,'Arial','center',true);
 }
 // From South: southern territories face the viewer, northern face away.
 for(let i=0;i<6;i++)frame(faces.get(boardIds[i]),X(0),Y(zSlots[i]),3.5*scale,2.5*scale,i<3?0:Math.PI);
 let south=zSlots[0],north=zSlots[5];
 if(kind==='move'){south=mix(south,zSlots[1],smooth((t-36.9)/2.3));north=mix(north,zSlots[4],smooth((t-40.4)/2.3));}
 pawn(X(0)+.78*scale,Y(south),.40*scale,red);pawn(X(0)-.78*scale,Y(north),.40*scale,blue);
 if(!full){
  txt('OPPONENT',X(0)+3.6*scale,Y(zSlots[5]),15,'#e4efff','Arial','left',true);
  txt('YOU',X(0)+3.6*scale,Y(zSlots[0]),15,'#ffe0db','Arial','left',true);
  if(kind==='territories'){
   for(const [z,color] of [[-4.5,'#f08f84'],[4.5,'#9ebbf4']]){
    const bx=X(-2.35);c.beginPath();c.moveTo(bx+9,Y(z+4));c.lineTo(bx,Y(z+4));c.lineTo(bx,Y(z-4));c.lineTo(bx+9,Y(z-4));c.lineWidth=2;c.strokeStyle=color;c.stroke();
    txt(z<0?'Your ground':'Their ground',bx-12,Y(z),17,color,'Arial','right',true);
   }
  }
 }
 c.restore();c.strokeStyle='#ac93614b';c.lineWidth=1;c.strokeRect(vx,vy,vw,vh);
}
function render(t){
 const q=cue.cues.find(x=>t>=x.start&&t<x.end)||cue.cues.at(-1);bg();if(q.kind!=='hook'&&q.kind!=='goal')meta(q);
 switch(q.kind){
 case 'hook':{
  cover(hero,0,0,W,H);gradient(0,0,1080,H);txt('GAUNTLET',66,76,30,gold,'Georgia','left',true);
  lines('What is Gauntlet?',66,300,630,70,cream,1.12);
  lines(q.caption,70,480,520,31,cream);break;
 }
 case 'factions':{
  txt(q.title,640,108,44,cream,'Georgia','center');
  for(let i=0;i<2;i++){const p=cue.players[i],x=i?865:415;
   c.fillStyle=i?'#24394c':'#4a2323';c.fillRect(x-154,159,308,402);
   frame(p.image,x,355,248,347.2);
   txt(p.name,x,590,24,cream,'Georgia','center');txt(p.faction.toUpperCase(),x,616,14,gold,'Arial','center',true);
  }footer(q);break;
 }
 case 'table':case 'territories':case 'move': panel(q);board(t,q.kind);break;
 case 'cards':{
  txt(q.title,640,108,42,cream,'Georgia','center');
  for(let i=0;i<3;i++)frame(faces.get(cue.players[0].examples[i]),345+i*295,356,260,364);
  footer(q);break;
 }
 case 'goal':{
  cover(hero,0,0,W,H);gradient(0,0,1110,H);
  txt('GAUNTLET',66,76,28,gold,'Georgia','left',true);
  lines(q.title,66,276,680,65,cream,1.18);
  lines(q.caption,70,416,560,29,cream);
  txt('NEXT  /  TRY YOUR FIRST TURN',70,578,18,gold,'Arial','left',true);break;
 }
 }
}
if(process.argv.includes('--stills')){
 for(const q of cue.cues){render((q.start+q.end)/2);await fs.writeFile(path.join(path.dirname(out),'overview-'+q.kind+'.jpg'),await canvas.encode('jpeg',95));}
}else{
 const fps=Number(arg('fps','24'));if(!Number.isInteger(fps)||fps<1||fps>60)throw Error('Invalid FPS');
 const proc=spawn('ffmpeg',['-y','-hide_banner','-loglevel','error','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0','-c:v','libx264','-preset','fast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart','-an',out],{stdio:['pipe','inherit','inherit']});
 const done=once(proc,'exit');
 for(let i=0;i<cue.duration*fps;i++){
  render(i/fps);if(!proc.stdin.write(await canvas.encode('jpeg',92)))await once(proc.stdin,'drain');
  if(i%(10*fps)===0)console.log(i/fps+' / '+cue.duration+' seconds');
 }
 proc.stdin.end();if((await done)[0]!==0)throw Error('FFmpeg failed');
 console.log(out);
}
