import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { once } from 'node:events';
const ROOT=fileURLToPath(new URL('../../',import.meta.url));
const args=process.argv.slice(2);
const fps=Number(args.find(x=>x.startsWith('--fps='))?.split('=')[1]||24);
if(!Number.isInteger(fps)||fps<1||fps>60)throw Error('FPS must be an integer 1–60');
const preview=args.includes('--stills');
const output=path.resolve(args.find(x=>x.startsWith('--out='))?.slice(6)||'media/generated/onboarding-video/first-battle.mp4');
const width=1280,height=720;
const types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp'};
const server=createServer(async(req,res)=>{
  try{
    const rel=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/+/, '');
    const full=path.resolve(ROOT,rel);
    if(!full.startsWith(path.resolve(ROOT)+path.sep))throw Error('Invalid path');
    const body=await fs.readFile(full);res.setHeader('Content-Type',types[path.extname(full)]||'application/octet-stream');res.end(body);
  }catch{res.statusCode=404;res.end('Not found');}
});
server.listen(0,'127.0.0.1');await once(server,'listening');
const executablePath=process.env.CHROMIUM_PATH||undefined;
let browser,ffmpeg;
try{
  browser=await chromium.launch({headless:true,executablePath,args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width,height}});
  const runtimeErrors=[];page.on('pageerror',e=>runtimeErrors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port+'/tools/onboarding-video/index.html?render=1');
  await page.waitForFunction(()=>window.animaticReady===true,{},{timeout:30000});
  if(runtimeErrors.length)throw Error(runtimeErrors.join('\n'));
  const duration=await page.evaluate(()=>window.animaticDuration);
  await fs.mkdir(path.dirname(output),{recursive:true});
  if(preview){
    const times=[4,12,23,31,39,48,61,73,83,96,103,108,115];
    for(const t of times){
      const jpg=await page.evaluate(t=>{window.renderAt(t);return document.getElementById('stage').toDataURL('image/jpeg',.93).split(',')[1]},t);
      await fs.writeFile(path.join(path.dirname(output),`frame-${String(t).padStart(3,'0')}.jpg`),Buffer.from(jpg,'base64'));
    }
    console.log('Rendered '+times.length+' storyboard frames.');
  }else{
    ffmpeg=spawn(process.env.FFMPEG_PATH||'ffmpeg',['-y','-hide_banner','-loglevel','error','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0','-c:v','libx264','-preset','fast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart','-an',output],{stdio:['pipe','inherit','inherit']});
    let failed=null;ffmpeg.on('error',e=>failed=e);ffmpeg.stdin.on('error',e=>failed=e);
    const exit=once(ffmpeg,'exit');
    const frames=Math.ceil(duration*fps);
    for(let i=0;i<frames;i++){
      if(failed)throw failed;
      if(ffmpeg.exitCode!==null)throw Error('ffmpeg exited before all frames were sent');
      const jpeg=await page.evaluate(t=>{window.renderAt(t);return document.getElementById('stage').toDataURL('image/jpeg',.91).split(',')[1]},i/fps);
      if(!ffmpeg.stdin.write(Buffer.from(jpeg,'base64')))await once(ffmpeg.stdin,'drain');
      if(i%Math.max(1,10*fps)===0)console.log('Rendered '+(i/fps).toFixed(0)+' / '+duration+' seconds');
    }
    ffmpeg.stdin.end();
    const [code]=await exit;
    if(code!==0)throw Error('ffmpeg returned '+code);
    console.log('Saved '+output);
  }
  if(runtimeErrors.length)throw Error(runtimeErrors.join('\n'));
}finally{
  if(ffmpeg&&ffmpeg.exitCode===null){ffmpeg.stdin.end();ffmpeg.kill()}
  await browser?.close();server.close();
}
