// Headless renderer. Modes:
//   node render.mjs --work=DIR --stills=2.5,7,12 [--w=1920] [--n=8]
//   node render.mjs --work=DIR --from=0 --to=5.2 --out=scene.mp4
//   node render.mjs --work=DIR --film=factions --cuts     (prints each shot's start and end)
// --film=factions renders the sibling film in ../factions instead of this one.
// DIR holds node_modules (three, playwright-core) and tex/. Frames go straight to FFmpeg.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const arg = (k, d) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), film = arg('film', 'intro'), work = path.resolve(arg('work', '.')), W = +arg('w', 1920), H = Math.round(W * 9 / 16), fps = +arg('fps', 24);
const { chromium } = createRequire(path.join(work, 'x.js'))('playwright-core');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.wav': 'audio/wav' }; let sink = null;
const srv = http.createServer((q, r) => { const u = new URL(q.url, 'http://x').pathname;
  if (q.method === 'POST') { const b = []; q.on('data', d => b.push(d)); q.on('end', async () => { await sink(b); b.length = 0; r.end('ok'); }); return; }
  const f = /^\/(tex|node_modules|audio)\//.test(u) ? path.join(work, u) : path.join(here, u.endsWith('/') ? u + 'index.html' : u);
  fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', mime[path.extname(f)] || 'application/octet-stream'); r.end(d); }); }).listen(0, '127.0.0.1');
await new Promise(r => srv.once('listening', r)); const base = `http://127.0.0.1:${srv.address().port}`;
let done_ = false; const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-http-cache', '--js-flags=--max-old-space-size=700', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=' + (process.env.ANGLE || 'gl-egl')] });
const p = await b.newPage(); b.on('disconnected', () => { if (!done_) { console.error('browser lost'); process.exit(2); } }); p.on('pageerror', e => { console.error(String(e)); process.exit(1); }); p.on('console', m => m.type() === 'error' && console.error(m.text())); p.setDefaultTimeout(0);
await p.goto(`${base}/${film}/?headless=1&w=${W}${arg('scale') ? '&scale=' + arg('scale') : ''}`); await p.waitForFunction('window.ready');
const n = +arg('n', 0) || undefined, raw = ['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`];
if (process.argv.includes('--cuts')) console.log((await p.evaluate('window.cuts')).map(c => c.join(' ')).join('\n'));
else if (arg('stills')) { fs.mkdirSync(path.join(work, arg('dir', 'stills')), { recursive: true }); for (const t of arg('stills').split(',').map(Number)) { const t0 = Date.now(); sink = buf => new Promise(r => { const f = spawn('ffmpeg', ['-y', '-v', 'error', ...raw, '-i', '-', '-vf', 'vflip', '-q:v', '2', path.join(work, arg('dir', 'stills'), `t${t.toFixed(2).padStart(6, '0')}.jpg`)]); f.on('exit', r); buf.forEach(d => f.stdin.write(d)); f.stdin.end(); }); await p.evaluate(([t, u, n]) => renderRaw(t, u, n), [t, base, n]); console.log(t, Date.now() - t0, 'ms'); } }
else { const out = path.resolve(arg('out')), tmp = out.replace(/\.mp4$/, '.part.mp4'), a = +arg('from-frame', Math.round(+arg('from') * fps)), z = +arg('to-frame', Math.round(+arg('to') * fps));
  const f = spawn('ffmpeg', ['-y', '-v', 'error', ...raw, '-r', fps, '-i', '-', '-vf', 'vflip,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-threads', '2', tmp], { stdio: ['pipe', 'inherit', 'inherit'] }); const done = new Promise(r => f.on('exit', r));
  sink = buf => new Promise(r => buf.forEach((d, i) => f.stdin.write(d, i === buf.length - 1 ? r : undefined))); const t0 = Date.now();
  for (let i = a; i < z; i++) { await p.evaluate(([t, u, n]) => renderRaw(t, u, n), [i / fps, base, n]); if ((i - a) % 48 === 47) console.log(`${path.basename(out)} ${i - a + 1}/${z - a} ${((Date.now() - t0) / (i - a + 1) / 1000).toFixed(2)}s/frame`); }
  f.stdin.end(); if (await done) process.exit(1); fs.renameSync(tmp, out); }
done_ = true; await b.close(); srv.close();
