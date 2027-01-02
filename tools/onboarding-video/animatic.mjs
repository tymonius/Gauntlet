import { createRenderer } from './renderer-core.mjs';
const canvas=document.getElementById('stage');
const [scenario, authority] = await Promise.all([
  fetch('./scenario.json').then(r=>{if(!r.ok)throw Error('Scenario unavailable');return r.json()}),
  fetch('../../packages/game-data/current-game.json').then(r=>{if(!r.ok)throw Error('Authority unavailable');return r.json()})
]);
if(authority.version!==scenario.gameVersion)throw Error('Scenario version requires re-review');
const images={};
await Promise.all(Object.entries(scenario.assets).map(async([id,url])=>{
  const img=new Image();img.src='../../'+url;await img.decode();images[id]=img;
}));
const renderAt=createRenderer(canvas, scenario, authority, images);
window.renderAt=renderAt;window.animaticDuration=scenario.duration;window.animaticReady=true;
if(new URLSearchParams(location.search).has('render'))document.body.classList.add('render');
const play=document.getElementById('play'), scrub=document.getElementById('scrub'), time=document.getElementById('time');scrub.max=scenario.duration;
let pos=0,playing=false,last=0;
function clock(){scrub.value=pos;time.textContent=Math.floor(pos/60)+':'+String(Math.floor(pos%60)).padStart(2,'0')}
function step(now){if(!playing)return;pos=Math.min(scenario.duration,(now-last)/1000+pos);last=now;renderAt(pos);clock();if(pos<scenario.duration)requestAnimationFrame(step);else{playing=false;play.textContent='Replay'}}
play.onclick=()=>{playing=!playing;if(playing){if(pos>=scenario.duration)pos=0;play.textContent='Pause';last=performance.now();requestAnimationFrame(step)}else play.textContent='Play'};
scrub.oninput=()=>{pos=Number(scrub.value);renderAt(pos);clock()};
renderAt(0);clock();
