// Deterministic, seekable frame engine: frame(t) is a pure function of time.
// Every frame is the average of N sub-samples. Each sub-sample jitters the lens
// (depth of field), the lantern (soft shadows), the sky dome (ambient occlusion),
// the pixel (antialiasing) and the shutter time (motion blur).
import * as T from 'three';

const FS = `out vec2 v; void main(){ v=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(v*2.-1.,0.,1.); }`;
const frac = x => x - Math.floor(x);
const disk = (i, n, rot = 0) => { const r = Math.sqrt((i + .5) / n), a = i * 2.399963 + rot; return [r * Math.cos(a), r * Math.sin(a)]; };

export class Engine {
  constructor(canvas, W, H, scale = 2 / 3) {
    this.W = W; this.H = H; const SW = this.SW = Math.round(W * scale), SH = this.SH = Math.round(H * scale); // samples are rendered small and super-resolved by their known sub-pixel jitter this.canvas = canvas; canvas.width = W; canvas.height = H;
    const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true, alpha: false });
    const r = this.r = new T.WebGLRenderer({ canvas, context: gl }); r.setPixelRatio(1); r.setSize(W, H, false);
    r.shadowMap.enabled = true; r.shadowMap.type = T.BasicShadowMap; r.toneMapping = T.NoToneMapping;
    r.outputColorSpace = T.LinearSRGBColorSpace; r.autoClear = true; r.shadowMap.autoUpdate = true;
    r.getContext().getExtension('EXT_color_buffer_float'); r.getContext().getExtension('OES_texture_float_linear');
    const rt = (w, h, type = T.HalfFloatType, depth = false) => new T.WebGLRenderTarget(w, h, { type, depthBuffer: depth, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
    this.sample = rt(SW, SH, T.HalfFloatType, true);
    this.acc = rt(W, H, T.FloatType); this.coc = rt(W >> 1, H >> 1, T.HalfFloatType, true);
    this.dof = rt(W, H); this.b1 = rt(W >> 2, H >> 2); this.b2 = rt(W >> 2, H >> 2);
    this.fs = new T.Scene(); this.fc = new T.Camera();
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(9), 3)); g.setDrawRange(0, 3);
    this.quad = new T.Mesh(g); this.quad.frustumCulled = false; this.fs.add(this.quad);
    const mat = (frag, uniforms, extra = {}) => new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: FS, fragmentShader: 'precision highp float; in vec2 v; out vec4 o;\n' + frag, uniforms, depthTest: false, depthWrite: false, ...extra });
    this.mAdd = mat('uniform sampler2D a; uniform float w; uniform vec2 j,sz; void main(){ vec2 p=v*sz+j-.5, f=fract(p); f=smoothstep(.02,.98,f); vec2 q=(floor(p)+.5+f)/sz; o=vec4(min(texture(a,q).rgb,vec3(24.))*w,w); }', { a: { value: null }, w: { value: 1 }, j: { value: new T.Vector2() }, sz: { value: new T.Vector2(SW, SH) } }, { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendEquation: T.AddEquation, transparent: true });
    // Gather blur whose radius is the gap between lens samples: removes ghosting, not focus.
    this.mDof = mat(`uniform sampler2D a,c; uniform vec2 px; uniform float n,g0;
      void main(){ float k=min(texture(c,v).r,90.)/sqrt(n)*g0; vec3 s=texture(a,v).rgb; float w=1.;
        if(k>.45) for(int i=0;i<14;i++){ float r=sqrt((float(i)+.5)/14.),q=float(i)*2.399963; vec2 d=vec2(cos(q),sin(q))*r*k;
          float ck=min(texture(c,v+d*px).r,90.)/sqrt(n)*g0; float g=smoothstep(r*k-1.,r*k+1.,ck+.6); s+=texture(a,v+d*px).rgb*g; w+=g; }
        o=vec4(s/w,1.); }`, { a: { value: null }, c: { value: null }, px: { value: new T.Vector2(1 / W, 1 / H) }, n: { value: 16 }, g0: { value: .95 } });
    this.mBright = mat('uniform sampler2D a; uniform vec2 px; void main(){ vec3 s=vec3(0.); for(int x=-1;x<2;x+=2) for(int y=-1;y<2;y+=2) s+=texture(a,v+vec2(x,y)*px).rgb*.25; float l=max(s.r,max(s.g,s.b)); o=vec4(s*smoothstep(.62,1.9,l),1.); }', { a: { value: null }, px: { value: new T.Vector2(1 / W, 1 / H) } });
    this.mBlur = mat('uniform sampler2D a; uniform vec2 d; void main(){ vec3 s=vec3(0.); float w=0.; for(int i=-10;i<=10;i++){ float g=exp(-float(i*i)/38.); s+=texture(a,v+d*float(i)).rgb*g; w+=g; } o=vec4(s/w,1.); }', { a: { value: null }, d: { value: new T.Vector2() } });
    this.mOut = mat(`uniform sampler2D a,b,ov; uniform float bloom,expo,fade,grain,seed,vig,ovA,ovWipe,dim; uniform vec4 ovR; uniform vec2 res; uniform float sharp;
      vec3 aces(vec3 x){ x*=.72; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      void main(){ vec3 c=texture(a,v).rgb; vec2 e=1./res; vec3 nb=(texture(a,v+vec2(e.x,0)).rgb+texture(a,v-vec2(e.x,0)).rgb+texture(a,v+vec2(0,e.y)).rgb+texture(a,v-vec2(0,e.y)).rgb)*.25; vec3 lo=min(c,nb)*.6,hi=max(c,nb)*1.5+.02; c=clamp(c+(c-nb)*sharp,lo,hi); c+=texture(b,v).rgb*bloom; c*=expo*(1.-dim);
        vec2 q=(v-.5)*vec2(res.x/res.y,1.); c*=mix(1.,smoothstep(1.12,.28,length(q)),vig);
        c=aces(c); float l=dot(c,vec3(.2126,.7152,.0722));
        c=mix(vec3(l),c,1.13); c=mix(c,c*c*(3.-2.*c),.16); c+=mix(vec3(-.006,.002,.010),vec3(.006,.003,-.002),smoothstep(.05,.6,l));
        if(ovA>0.){ vec2 u=(v-ovR.xy)/ovR.zw; if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){ float m=texture(ov,u).a*smoothstep(ovWipe,ovWipe-.12,u.x)*ovA;
            float sh=texture(ov,u+vec2(-.0016,.006)).a*smoothstep(ovWipe,ovWipe-.12,u.x)*ovA; c*=1.-.55*sh*(1.-m);
            vec3 ink=mix(vec3(.90,.78,.55),vec3(.985,.945,.84),smoothstep(.1,.8,u.y)); ink+=.35*exp(-pow((u.x-ovWipe+.1)*9.,2.)); c=mix(c,pow(ink,vec3(2.2)),m); } }
        c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
        float n=h(gl_FragCoord.xy+seed*vec2(17.3,91.7))+h(gl_FragCoord.yx+seed*vec2(51.1,13.7))-1.; c+=n*grain*(1.-.5*l);
        o=vec4(clamp(c*fade,0.,1.),1.); }`, Object.fromEntries(['a', 'b', 'ov'].map(k => [k, { value: null }]).concat([['bloom', .5], ['expo', 1], ['fade', 1], ['grain', .02], ['seed', 0], ['vig', .8], ['ovA', 0], ['ovWipe', 1.2], ['dim', 0], ['sharp', .7]].map(([k, v]) => [k, { value: v }])).concat([['ovR', { value: new T.Vector4(.2, .4, .6, .2) }], ['res', { value: new T.Vector2(W, H) }]])));
    this.mCoc = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { F: { value: 10 }, k: { value: 1 } }, vertexShader: 'varying float z; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); z=-p.z; gl_Position=projectionMatrix*p; }', fragmentShader: 'uniform float F,k; varying float z; void main(){ gl_FragColor=vec4(abs(z-F)/z*k,0.,0.,1.); }' });
  }
  pass(m, target) { this.quad.material = m; this.r.setRenderTarget(target); this.r.render(this.fs, this.fc); }
  // world: {scene,camera,key,dome,sky,hideCoc[]}; update(t) poses everything and returns look settings
  frame(world, update, t, { N = 16, shutter = .5 / 24, seed = 0 } = {}) {
    const { r, W, H } = this, { scene, camera: cam, key, dome } = world;
    r.setRenderTarget(this.acc); r.setClearColor(0, 0); r.clear();
    let look;
    for (let i = 0; i < N; i++) {
      look = update(t + ((i + .5) / N - .5) * shutter);
      const F = look.focus, ap = look.aperture ?? .1, [lx, ly] = disk(i, N).map(a => a * ap), jx = frac(i * .7548777) - .5, jy = frac(i * .5698403) - .5;
      cam.aspect = W / H; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      const e = cam.projectionMatrix.elements; e[8] += -e[0] * lx / F + jx * 2 / this.SW; e[9] += -e[5] * ly / F + jy * 2 / this.SH; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      cam.position.add(new T.Vector3(lx, ly, 0).applyQuaternion(cam.quaternion)); cam.updateMatrixWorld();
      // lantern as an area light; dome as a hemisphere of skylight
      const j = (i * 7) % N, [kx, ky] = disk(j, N, 1.1); key.position.x += kx * look.keyR; key.position.y += ky * look.keyR * .6; key.position.z += ky * look.keyR * .6;
      const [dx, dz] = disk((i * 5) % N, N, 2.3), c = key.target.position; dome.position.set(c.x + dx * 30, c.y + 30 * Math.sqrt(Math.max(.06, 1 - dx * dx - dz * dz)), c.z + dz * 30); dome.target.position.copy(c);
      // roll each shadow map differently so texel stair-steps average out instead of lining up
      const ra = i * 2.399963; key.shadow.camera.up.set(Math.cos(ra), .01, Math.sin(ra)); dome.shadow.camera.up.set(Math.sin(ra), .01, Math.cos(ra));
      r.setClearColor(0, 1); r.setRenderTarget(this.sample); r.render(scene, cam);
      this.mAdd.uniforms.a.value = this.sample.texture; this.mAdd.uniforms.w.value = 1 / N; this.mAdd.uniforms.j.value.set(-jx, -jy); r.autoClear = false; this.pass(this.mAdd, this.acc); r.autoClear = true;
    }
    look = update(t); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const u = this.mCoc.uniforms; u.F.value = look.focus; u.k.value = (look.aperture ?? .1) / look.focus * cam.projectionMatrix.elements[5] * H / 2;
    world.hideCoc.forEach(o => o.visible = false); scene.overrideMaterial = this.mCoc; r.shadowMap.autoUpdate = false; r.setClearColor(new T.Color(u.k.value, 0, 0), 1); const bg = scene.background; scene.background = null; r.setRenderTarget(this.coc); r.render(scene, cam);
    scene.overrideMaterial = null; r.shadowMap.autoUpdate = true; scene.background = bg; world.hideCoc.forEach(o => o.visible = true);
    const D = this.mDof.uniforms; D.a.value = this.acc.texture; D.c.value = this.coc.texture; D.n.value = N; D.g0.value = look.fuse ?? .95; // higher = smoother defocused highlights
    this.pass(this.mDof, this.dof);
    this.post(this.dof, look, seed);
  }
  post(src, look, seed) {
    const { W, H } = this; this.mBright.uniforms.a.value = src.texture; this.pass(this.mBright, this.b1);
    for (const k of [1, 2.4]) { const q = this.mBlur.uniforms; q.a.value = this.b1.texture; q.d.value.set(k * 4 / W, 0); this.pass(this.mBlur, this.b2); q.a.value = this.b2.texture; q.d.value.set(0, k * 4 / H); this.pass(this.mBlur, this.b1); }
    const o = this.mOut.uniforms; o.a.value = src.texture; o.b.value = this.b1.texture; o.seed.value = seed % 977;
    for (const [k, d] of Object.entries({ bloom: .55, expo: 1, fade: 1, grain: .022, vig: .75, ovA: 0, ovWipe: 1.3, dim: 0, sharp: .7 })) o[k].value = look[k] ?? d;
    if (look.ov) { o.ov.value = look.ov; o.ovR.value.set(...look.ovR); }
    this.pass(this.mOut, null);
  }
}
