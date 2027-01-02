// The physical set: campaign-map table, command tent, cards, tokens, dice.
// 1 unit = 1 TTS unit. x = TTS x, z = -TTS z, so the South player sits at +z.
import * as T from 'three';
import { clamp } from './ease.js';

const load = (base, n, srgb = true) => new T.TextureLoader().loadAsync(`${base}/${n}`).then(t => { if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = n === 'table.jpg' ? 1 : 2; return t; });
const CARD_W = 2.5, CARD_H = 3.5, TH = .034;

function roundedRect(w, h, r) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s;
}
// A bendable card: grid top + grid bottom + edge strip. +y is the face, -z is the top of the face.
function cardGeometry(w, h, r = .125, nx = 14, nz = 14) {
  const pos = [], nor = [], uv = [], idx = [[], [], []];
  const clip = (x, z) => { // pull grid corners onto the rounded outline
    const ax = Math.abs(x) - (w / 2 - r), az = Math.abs(z) - (h / 2 - r);
    if (ax > 0 && az > 0) { const l = Math.hypot(ax, az); if (l > r) return [Math.sign(x) * (w / 2 - r + ax / l * r), Math.sign(z) * (h / 2 - r + az / l * r)]; } return [x, z];
  };
  const axis = (n, L) => { const a = [], c = [0, .25, .5, .75, 1].map(k => -L / 2 + k * r); for (const v of c) a.push(v); for (let i = 1; i < n; i++) a.push(-L / 2 + r + (L - 2 * r) * i / n); for (const v of c.slice().reverse()) a.push(-v); return a; };
  const X = axis(nx, w), Z = axis(nz, h), C = X.length;
  for (const side of [1, -1]) { const b = pos.length / 3;
    for (const z of Z) for (const x of X) { const [px, pz] = clip(x, z); pos.push(px, side * TH / 2, pz); nor.push(0, side, 0); const U = px / w + .5; uv.push(side > 0 ? U : 1 - U, .5 - pz / h); }
    for (let j = 0; j < Z.length - 1; j++) for (let i = 0; i < C - 1; i++) { const a = b + j * C + i, q = [a, a + C, a + 1, a + 1, a + C, a + C + 1]; idx[side > 0 ? 0 : 1].push(...(side > 0 ? q : [q[0], q[2], q[1], q[3], q[5], q[4]])); } }
  const ring = roundedRect(w, h, r).getPoints(6), b = pos.length / 3; ring.pop?.();
  const M = []; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], L = Math.max(1, Math.round(p.distanceTo(q) / .25)); for (let k = 0; k < L; k++) M.push(p.clone().lerp(q, k / L)); });
  M.forEach((p, i) => { const q = M[(i + 1) % M.length], o = M[(i + M.length - 1) % M.length], nx = q.y - o.y, ny = -(q.x - o.x), l = Math.hypot(nx, ny) || 1; for (const s of [1, -1]) { pos.push(p.x, s * TH / 2, p.y); nor.push(nx / l, 0, ny / l); uv.push(.5, .5); } });
  M.forEach((_, i) => { const a = b + i * 2, c = b + ((i + 1) % M.length) * 2; idx[2].push(a, c, a + 1, a + 1, c, c + 1); });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex([...idx[0], ...idx[1], ...idx[2]]); let o = 0; idx.forEach((a, i) => { g.addGroup(o, a.length, i); o += a.length; }); g.userData.rest = Float32Array.from(pos); return g;
}
function bend(mesh, k) { // cylinder bend about the card's long axis; k = sagitta at the edge
  if (mesh.userData.bend === k) return; mesh.userData.bend = k; const p = mesh.geometry.attributes.position, n = mesh.geometry.attributes.normal, r = mesh.geometry.userData.rest, w = mesh.userData.w / 2;
  for (let i = 0; i < p.count; i++) { const x = r[i * 3] / w; p.array[i * 3 + 1] = r[i * 3 + 1] + k * x * x; const ny = n.array[i * 3 + 1]; if (Math.abs(ny) > .5) { const s = Math.sign(r[i * 3 + 1]), d = 2 * k * x / w, l = Math.hypot(1, d); n.array[i * 3] = -d / l * s; n.array[i * 3 + 1] = s / l; } } p.needsUpdate = n.needsUpdate = true;
}

export async function buildWorld(engine, base) {
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 16 / 9, .25, 260), tl = n => load(base, n);
  const names = ['table', 'pano', 'back-military', 'back-diplomats', 'back-financiers', 'back-intelligence', 'back-mystics', 'back-inquisition', 'card-supplies', 'card-forced-march', 'card-rallying-cry', 'card-consolidation', 'card-stand-ground', 'card-new-recruits',
    'terr-arena-no-quarter', 'terr-king-s-road', 'terr-smuggler-s-run', 'terr-refuge', 'terr-supply-depot', 'terr-command-tent', 'universal-reference', 'diplomats-reference', 'proposals', 'tracker-command', 'tracker-influence',
    ...['military-general', 'military-commandant', 'diplomats-ambassador', 'diplomats-senator', 'financiers-executive', 'financiers-banker', 'intelligence-spymaster', 'intelligence-ranger', 'mystics-spirit-walker', 'mystics-alchemist', 'inquisition-grand-inquisitor', 'inquisition-witch-hunter'].map(n => 'leader-' + n)];
  const tx = {}; await Promise.all(names.map(async n => tx[n] = await tl(n + '.jpg')));
  const grain = await load(base, 'grain.jpg', false); grain.wrapS = grain.wrapT = T.RepeatWrapping;
  const hero = await tl('hero.png'), wordmark = await load(base, 'wordmark.png', false);

  // tent: blurred panorama as light source and far background, lamps lifted to HDR
  const pano = tx.pano; pano.mapping = T.EquirectangularReflectionMapping;
  const pm = new T.PMREMGenerator(engine.r); const env = pm.fromEquirectangular(pano).texture; scene.environment = env; scene.environmentIntensity = .3;
  const bg = new T.Mesh(new T.SphereGeometry(95, 48, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { m: { value: pano }, k: { value: .2 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform sampler2D m; uniform float k; varying vec2 u; void main(){ vec3 c=texture2D(m,vec2(1.-u.x,u.y),2.5).rgb; float l=dot(c,vec3(.3,.6,.1)); gl_FragColor=vec4(c*k*vec3(1.05,.86,.66)+c*smoothstep(.55,1.,l)*1.6*k*vec3(5.,3.,1.4),1.); }' })); bg.position.y = 22; bg.renderOrder = 5; scene.add(bg);

  // table
  // Parchment fibre is layered over the map so close-ups hold up; tent light is a flat ambient term (amb).
  const amb = { value: new T.Color() }, topMat = new T.MeshLambertMaterial({ map: tx.table, color: new T.Color(.60, .63, .68) });
  topMat.onBeforeCompile = s => { s.uniforms.gr = { value: grain }; s.uniforms.amb = amb; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D gr; uniform vec3 amb;')
    .replace('#include <map_fragment>', '#include <map_fragment>\nvec2 gu=vMapUv*vec2(13.,9.75); diffuseColor.rgb*=1.+1.15*(texture2D(gr,mat2(.8,.6,-.6,.8)*gu).r-.5);').replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*amb;\n#include <opaque_fragment>'); };
  const top = new T.Mesh(new T.PlaneGeometry(58.667, 44), topMat); top.rotation.x = -Math.PI / 2; top.receiveShadow = true; scene.add(top);
  const wood = new T.MeshStandardMaterial({ color: 0x1d120a, roughness: .55 }); const body = new T.Mesh(new T.BoxGeometry(58.66, 2.4, 43.99), wood); body.position.y = -1.21; scene.add(body);

  const key = new T.SpotLight(0xffe7cb, 1, 0, .62, .9, 0); key.castShadow = true; key.shadow.mapSize.set(1536, 1536); key.shadow.bias = -.0006; key.shadow.normalBias = .012; scene.add(key, key.target);
  const dome = new T.DirectionalLight(0xdbe2f0, 1); dome.castShadow = true; dome.shadow.mapSize.set(1024, 1024); dome.shadow.bias = -.001; dome.shadow.normalBias = .015; scene.add(dome, dome.target);
  const rim = new T.DirectionalLight(0x9fb6e0, .3); scene.add(rim, rim.target);

  const edge = new T.MeshStandardMaterial({ color: 0xcdbb95, roughness: .8, side: T.DoubleSide });
  // matte card stock: full-strength Fresnel at grazing angles would wash the printing out
  const faceMat = t => { const m = new T.MeshStandardMaterial({ map: t, roughness: .62, metalness: 0, envMapIntensity: .9 }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularF90*=.12; material.specularColorBlended*=.5;'); }; return m; };
  const mats = {}; const fm = n => mats[n] ??= faceMat(tx[n]);
  const all = []; const geo = { p: cardGeometry(CARD_W, CARD_H), t: cardGeometry(CARD_H, CARD_W) };
  // universal back is a portrait image; on landscape Territories it lies on its side, as in the TTS sheets
  const tb = tx['back-intelligence'].clone(); tb.center.set(.5, .5); tb.rotation = Math.PI / 2; /* wordmark upright for the card's owner */ tb.needsUpdate = true; mats.tback = faceMat(tb);
  const card = (face, back, land = false) => { const m = new T.Mesh((land ? geo.t : geo.p).clone(), [fm(face), land ? mats.tback : fm(back), edge]); m.geometry.userData = { rest: (land ? geo.t : geo.p).userData.rest }; m.rotation.order = 'YXZ'; m.castShadow = m.receiveShadow = true; m.userData = { w: land ? CARD_H : CARD_W, bend: 0 }; m.visible = false; scene.add(m); all.push(m); return m; };
  const U = 'back-intelligence', c = { card };
  c.T = ['arena-no-quarter', 'king-s-road', 'smuggler-s-run', 'refuge', 'supply-depot', 'command-tent'].map(n => card('terr-' + n, U, true));
  const L = (a, b) => card('leader-' + a, 'back-' + b);
  c.leaders = [['military', 'general', 'commandant'], ['diplomats', 'ambassador', 'senator'], ['financiers', 'executive', 'banker'], ['intelligence', 'spymaster', 'ranger'], ['mystics', 'spirit-walker', 'alchemist'], ['inquisition', 'grand-inquisitor', 'witch-hunter']].map(([f, a, b]) => [L(f + '-' + a, f), L(f + '-' + b, f)]);
  c.hand = ['supplies', 'forced-march', 'rallying-cry'].map(n => card('card-' + n, U));
  c.gambit = [card('card-rallying-cry', U), card('card-new-recruits', U)];
  c.closed = [0, 1, 2].map(() => card('card-supplies', U)); // face-down draws for the closing shot
  c.ohand = [0, 1, 2].map(() => card('card-supplies', U));
  // static table dressing at TTS snap positions
  const dress = new T.Group(); scene.add(dress);
  const put = (o, x, z, y, ry) => { o.visible = true; o.position.set(x, y, z); o.rotation.set(0, ry, 0); dress.add(o); return o; };
  for (const s of [1, -1]) { const ry = s > 0 ? 0 : Math.PI, n = s > 0;
    for (let i = 0; i < 20; i++) { const d = card('card-supplies', U); put(d, -1.6 + Math.sin(i * 12.9) * .018, s * 14.25 + Math.cos(i * 7.1) * .018, TH / 2 + i * TH, ry); d.rotation.z = Math.PI; }
    put(card(n ? 'card-consolidation' : 'card-stand-ground', U), 1.6, s * 14.25, TH / 2, ry + .02 * s);
    put(card(n ? 'leader-military-general' : 'leader-diplomats-ambassador', n ? 'back-military' : 'back-diplomats'), 7.65, s * 13.4, TH / 2, ry);
    put(card('universal-reference', U), 10.25, s * 13.4, TH / 2, ry - .01);
    if (!n) { put(card('diplomats-reference', U), 12.85, s * 13.4, TH / 2, ry + .01); for (let i = 0; i < 9; i++) put(card('proposals', U), 15.45 + i * .008, s * 13.4, TH / 2 + i * TH, ry); }
    const im = tx[n ? 'tracker-command' : 'tracker-influence'].image, tw = 3.3, th = tw * im.height / im.width, tile = new T.Mesh(new T.BoxGeometry(tw, .07, th), [edge, edge, fm(n ? 'tracker-command' : 'tracker-influence'), edge, edge, edge]); tile.castShadow = tile.receiveShadow = true; put(tile, 12.8 - 3.2, s * 9.2, .035, ry); }

  // Player Tokens: turned, lacquered pawns in the released token colours
  const prof = [[0, 0], [.47, 0], [.5, .03], [.5, .1], [.46, .15], [.4, .19], [.385, .24], [.33, .32], [.25, .46], [.19, .66], [.16, .86], [.155, .96], [.25, 1.0], [.262, 1.035], [.25, 1.07], [.16, 1.1]];
  for (let i = 0; i <= 14; i++) { const a = -Math.PI / 2 + .5 + (Math.PI - .5) * i / 14; prof.push([Math.max(0, .29 * Math.cos(a)), 1.345 + .29 * Math.sin(a)]); }
  const pg = new T.LatheGeometry(prof.map(p => new T.Vector2(...p)), 56); pg.computeVertexNormals();
  const pawn = (rr, gg, bb) => { const m = new T.Mesh(pg, new T.MeshPhysicalMaterial({ shadowSide: T.FrontSide, color: new T.Color().setRGB(rr, gg, bb, T.SRGBColorSpace), roughness: .4, clearcoat: .8, clearcoatRoughness: .24, envMapIntensity: 2.6 })); m.castShadow = m.receiveShadow = true; m.visible = false; scene.add(m); return m; };
  c.red = pawn(.62, .149, .173); c.blue = pawn(.149, .31, .569);

  // battle dice in faction colours
  const dieTex = v => { const s = 128, k = document.createElement('canvas'); k.width = k.height = s; const g = k.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, s, s); const P = { 1: [[.5, .5]], 2: [[.26, .26], [.74, .74]], 3: [[.25, .25], [.5, .5], [.75, .75]], 4: [[.27, .27], [.73, .27], [.27, .73], [.73, .73]], 5: [[.26, .26], [.74, .26], [.5, .5], [.26, .74], [.74, .74]], 6: [[.27, .23], [.73, .23], [.27, .5], [.73, .5], [.27, .77], [.73, .77]] }; for (const [x, y] of P[v]) { g.beginPath(); g.arc(x * s, y * s, s * .088, 0, 7); g.fillStyle = '#000'; g.fill(); } const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  const die = (col) => { const a = .92, n = 8, g = new T.BoxGeometry(a, a, a, n, n, n), p = g.attributes.position, N = g.attributes.normal, R = .13, h = a / 2 - R; for (let i = 0; i < p.count; i++) { const v = new T.Vector3().fromBufferAttribute(p, i), q = new T.Vector3(clamp(v.x, -h, h), clamp(v.y, -h, h), clamp(v.z, -h, h)), d = v.clone().sub(q).normalize(); q.addScaledVector(d, R); p.setXYZ(i, q.x, q.y, q.z); N.setXYZ(i, d.x, d.y, d.z); }
    // +x 3, -x 4, +y 5, -y 2, +z 1, -z 6 (opposite faces total 7)
    const mm = [3, 4, 5, 2, 1, 6].map(v => { const m = new T.MeshPhysicalMaterial({ shadowSide: T.FrontSide, map: dieTex(v), roughness: .35, clearcoat: .6, clearcoatRoughness: .2 }); m.onBeforeCompile = s => { s.uniforms.cc = { value: col }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 cc;').replace('#include <map_fragment>', 'float pp=texture2D(map,vMapUv).r; diffuseColor.rgb=mix(vec3(.86,.80,.66),cc,pp);'); }; return m; }); const m = new T.Mesh(g, mm); m.castShadow = m.receiveShadow = true; m.visible = false; m.userData.col = col; scene.add(m); return m; };
  c.dieR = die(new T.Color().setRGB(.62, .149, .173, T.SRGBColorSpace)); c.dieB = die(new T.Color().setRGB(.149, .31, .569, T.SRGBColorSpace));

  // control light: a soft rim of colour under each Territory
  const gm = col => new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new T.Color(col) }, a: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform vec3 c; uniform float a; varying vec2 u; void main(){ vec2 p=abs(u-.5)*vec2(4.9,3.9)-vec2(1.75-.1,1.25-.1); float d=length(max(p,0.))-.1; gl_FragColor=vec4(c*(.55+.9*exp(-max(d,0.)*9.)),clamp(a*1.25*exp(-max(d,0.)*4.6)*smoothstep(.72,.35,d),0.,1.)); }' });
  c.glow = c.T.map(() => { const m = new T.Mesh(new T.PlaneGeometry(4.9, 3.9), gm(0xff5a3c)); m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); return m; });

  // drifting dust in the lamplight
  const ng = 260, dp = new Float32Array(ng * 3), ds = new Float32Array(ng); for (let i = 0; i < ng; i++) { const h = k => { const s = Math.sin(i * 91.7 + k * 47.3) * 43758.5; return s - Math.floor(s); }; dp.set([(h(1) - .5) * 30, .6 + h(2) * 11, (h(3) - .5) * 32], i * 3); ds[i] = h(4); }
  const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(dp, 3)); dg.setAttribute('s', new T.BufferAttribute(ds, 1));
  const dust = new T.Points(dg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, a: { value: 1 }, H: { value: engine.H } }, vertexShader: 'attribute float s; uniform float t,H; varying float k; void main(){ vec3 p=position; p.x+=sin(t*.13+s*40.)*1.6+t*.06; p.y+=sin(t*.17+s*71.)*.9; p.z+=cos(t*.11+s*23.)*1.5; vec4 q=modelViewMatrix*vec4(p,1.); k=.35+.65*s; k*=smoothstep(.8,4.,-q.z); gl_PointSize=(.022+.03*s)*H*1.9/-q.z; gl_Position=projectionMatrix*q; }', fragmentShader: 'uniform float a; varying float k; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(1.,.72,.42)*k*a*.5*smoothstep(1.,.1,d),1.); }' })); dust.frustumCulled = false; scene.add(dust);

  // ---- title set: key art with parallax haze and embers ----
  const title = new T.Scene(), tcam = new T.OrthographicCamera(-16 / 9, 16 / 9, 1, -1, -10, 10);
  const plate = new T.Mesh(new T.PlaneGeometry(3.56, 2), new T.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: { t: { value: 0 }, k: { value: 1 }, h: { value: hero }, z: { value: 1 }, ox: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D h; uniform float t,k,z,ox; varying vec2 u;
    float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); float a=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5),b=fract(sin(dot(i+vec2(1,0),vec2(127.1,311.7)))*43758.5),c=fract(sin(dot(i+vec2(0,1),vec2(127.1,311.7)))*43758.5),d=fract(sin(dot(i+1.,vec2(127.1,311.7)))*43758.5); return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
    float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n2(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return s; }
    void main(){ vec2 a=vec2((u.x-.5)*1.7778,u.y-.5);
      vec2 w=vec2(fbm(a*2.2+t*.05),fbm(a*2.2+7.-t*.04)); float f=fbm(a*2.6+w*1.5+vec2(t*.06,-t*.02));
      vec3 c=mix(vec3(.010,.011,.014),vec3(.085,.052,.030),f*f*1.7);
      float g=exp(-dot((a-vec2(.50,-.02))*vec2(1.,1.15),(a-vec2(.50,-.02))*vec2(1.,1.15))*5.5); c+=g*vec3(.62,.25,.085)*(.35+1.15*f)*k;
      vec2 q=(a-vec2(.475+ox,-.055))/vec2(1.3333,1.)/(.90*z)+.5; vec4 m=texture2D(h,q); float in_=step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.); m.a*=in_;
      float al=smoothstep(.02,.9,m.a); vec3 hc=m.rgb; hc*=mix(.25,1.3,smoothstep(.0,.55,q.y))*k; 
      c=mix(c,hc,al*smoothstep(-.02,.2,q.y));
      float f2=fbm(a*3.1+vec2(-t*.11,t*.03)+w); c+=vec3(.20,.11,.055)*pow(f2,2.5)*smoothstep(.12,-.5,a.y)*1.5;
      for(int i=0;i<26;i++){ float s=float(i)*1.618; vec2 e=vec2(fract(s*.731+.03*sin(t*.9+s))*1.9-.95,fract(s*.377+t*(.05+.05*fract(s*3.1)))*1.1-.55); e.x+=.03*sin(t*1.7+s*5.); float d=length(a-e); c+=vec3(3.2,1.15,.28)*exp(-d*d*(90000.+90000.*fract(s*7.)))*(.45+.55*sin(t*4.+s*9.)); }
      gl_FragColor=vec4(c,1.); }` })); title.add(plate);

  return { kit: { tx, tl, mats, put, edge }, amb, scene, camera: cam, key, dome, rim, bg, top, dust, dress, c, all, glow: c.glow, title, tcam, plate, wordmark, bend, TH, hideCoc: [bg, dust, ...c.glow], env };
}
