// Optional offline renderer. Requires @napi-rs/canvas in the local node_modules;
// the browser preview uses the same renderer-core.mjs and does not require it.
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { createRenderer } from './renderer-core.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
const ROOT=fileURLToPath(new URL('../../',import.meta.url));
const args=process.argv.slice(2);
const scenario=JSON.parse(await fs.readFile(new URL('./scenario.json',import.meta.url),'utf8'));
const authority=JSON.parse(await fs.readFile(path.join(ROOT,'packages/game-data/current-game.json'),'utf8'));
if(authority.version!==scenario.gameVersion)throw Error('Scenario version requires re-review');
const fps=Number(args.find(x=>x.startsWith('--fps='))?.split('=')[1]||24);
if(!Number.isInteger(fps)||fps<1||fps>60)throw Error('FPS must be an integer 1–60');
const output=path.resolve(args.find(x=>x.startsWith('--out='))?.slice(6)||'media/generated/onboarding-video/first-battle.mp4');
await fs.mkdir(path.dirname(output),{recursive:true});
const images=Object.fromEntries(await Promise.all(Object.entries(scenario.assets).map(async([id,file])=>[id,await loadImage(path.join(ROOT,file))])));
const canvas=createCanvas(...scenario.resolution);
const renderAt=createRenderer(canvas,scenario,authority,images);
if(args.includes('--stills')){
  for(const t of [4,12,23,31,39,48,61,73,83,96,103,108,115]){
    renderAt(t);await fs.writeFile(path.join(path.dirname(output),`frame-${String(t).padStart(3,'0')}.jpg`),await canvas.encode('jpeg',93));
  }
  console.log('Rendered 13 storyboard frames.');
}else{
  const proc=spawn(process.env.FFMPEG_PATH||'ffmpeg',['-y','-hide_banner','-loglevel','error','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0','-c:v','libx264','-preset','fast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart','-an',output],{stdio:['pipe','inherit','inherit']});
  let failure=null;proc.on('error',e=>failure=e);proc.stdin.on('error',e=>failure=e);
  const exit=once(proc,'exit');
  try{
    for(let i=0;i<Math.ceil(scenario.duration*fps);i++){
      if(failure)throw failure;if(proc.exitCode!==null)throw Error('FFmpeg exited early');
      renderAt(i/fps);if(!proc.stdin.write(await canvas.encode('jpeg',91)))await once(proc.stdin,'drain');
      if(i%(10*fps)===0)console.log('Rendered '+(i/fps)+' / '+scenario.duration+' seconds');
    }
    proc.stdin.end();const[code]=await exit;if(code!==0)throw Error('ffmpeg returned '+code);
    console.log('Saved '+output);
  }finally{if(proc.exitCode===null){proc.stdin.end();proc.kill()}}
}
