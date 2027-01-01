// Shot list. Every shot is a pure function of time on the master timeline (script.json).
// Mechanics depicted are listed, with their authority, in CLAIMS.md.
import * as T from 'three';
import { io, soft, out, inn, lin, lerp, mix3, arc, hash, wob, path, clamp } from './ease.js';

const PI = Math.PI, Z = i => 7.5 - 3 * i; // Territory i (0 = your end … 5 = rival's end)
const PX = 1.08;                          // tokens stand right of centre so the art stays visible

export function makeShots(w) {
  const { c, camera: cam, key, dome, rim, dress, bg } = w, TH2 = w.TH / 2, v = new T.Vector3(), q = new T.Vector3();
  const reset = (dressed) => { for (const k of w.all) if (k.parent !== dress) { k.visible = false; } c.glow.forEach(g => g.visible = false); c.red.visible = c.blue.visible = c.dieR.visible = c.dieB.visible = false; c.red.rotation.set(0, 0, 0); c.blue.rotation.set(0, 0, 0); c.red.scale.setScalar(1); c.blue.scale.setScalar(1); dress.visible = dressed; w.dust.visible = true; };
  const pose = (m, { x = 0, y = TH2, z = 0, yaw = 0, flip = 0, pitch = 0, b = 0 }) => { m.visible = true; m.position.set(x, y, z); m.rotation.set(pitch, yaw, flip); w.bend(m, b); };
  const pawn = (m, x, z, y = 0, tilt = 0) => { m.visible = true; m.position.set(x, y + w.TH, z); m.rotation.x = tilt; };
  const hop = (t, a, d, z0, z1, h = .75) => { const k = soft(t, a, a + d); return [lerp(z0, z1, k), h * arc(k)]; };
  // token route: list of [time, zTo]; each move is a short lifted hop that lands at time+0.42
  const walk = (t, z, moves, h = .7) => { let y = 0; for (const [a, to] of moves) { if (t < a) break; const r = hop(t, a, .42, z, to, h); if (t < a + .42) return r; z = to; } return [z, y]; };
  const glow = (i, side, a) => { const g = c.glow[i]; if (a <= .001) return; g.visible = true; g.position.set(0, .006, Z(i)); g.material.uniforms.a.value = a * .48; g.material.uniforms.c.value.set(side === 's' ? 0xff3a22 : 0x0a86ff); };
  const board = (owners, o = {}) => c.T.forEach((m, i) => pose(m, { z: Z(i), yaw: owners[i] === 's' ? 0 : PI, ...(o[i] || {}) }));
  const light = (o) => { const { p = [-11, 17, -5], at = [0, 0, 0], I = 7.2, ang = .5, pen = .9, d = .5, e = .26, r = .5, rp = [14, 9, -18] } = o; key.position.set(...p); key.target.position.set(...at); key.target.updateMatrixWorld(); key.intensity = I * .74; key.angle = Math.min(1.05, ang * 1.35); key.penumbra = 1; const D = v.set(...p).distanceTo(q.set(...at)); key.shadow.camera.near = D * .35; key.shadow.camera.far = D * 1.6; dome.intensity = d; dome.target.position.set(...at); dome.target.updateMatrixWorld(); const S = o.S ?? 16, dc = dome.shadow.camera; if (dc.right !== S) { dc.left = dc.bottom = -S; dc.right = dc.top = S; dc.near = 2; dc.far = 60; dc.updateProjectionMatrix(); } rim.position.set(...rp); rim.target.position.set(...at); rim.target.updateMatrixWorld(); rim.intensity = r; w.scene.environmentIntensity = e; w.amb.value.setRGB(.42, .33, .25).multiplyScalar(e); w.dust.material.uniforms.a.value = o.dust ?? 1; bg.material.uniforms.k.value = o.bg ?? .2; };
  // lantern flicker
  const fl = t => 1 + .022 * Math.sin(t * 9.1) + .018 * Math.sin(t * 14.7 + 1) + .014 * Math.sin(t * 5.3 + 2);
  const shoot = (t, { p, at, f = 30, roll = 0, focus = at, ap = .08, hand = .03, keyR = 1.6, up, ...rest }) => { w.dust.material.uniforms.t.value = t;
    const s = rest.seedH ?? 1; cam.up.set(...(up || [0, 1, 0])); cam.fov = f; cam.position.set(p[0] + wob(t, s) * hand, p[1] + wob(t, s + 9) * hand * .7, p[2] + wob(t, s + 17) * hand); cam.lookAt(at[0] + wob(t, s + 31) * hand * .5, at[1] + wob(t, s + 43) * hand * .5, at[2]); cam.rotateZ(roll); cam.updateMatrixWorld();
    const F = -v.set(...focus).applyMatrix4(cam.matrixWorldInverse).z; return { focus: Math.max(.5, F), aperture: ap, keyR, ...rest }; };
  const shake = (t, at, amp) => t < at ? 0 : amp * Math.exp(-(t - at) * 7) * Math.sin((t - at) * 46);
  const START = 'sssnnn';
  const shots = [];
  const S = (a, b, N, fn, o = {}) => shots.push({ a, b, N, fn, ...o });

  // A — cold open: two tokens, one line between them
  S(0, 5.2, 20, t => { reset(true); board(START); pawn(c.red, PX, Z(0)); pawn(c.blue, PX, Z(5));
    light({ p: [-10, 11, 9.5], at: [0, 0, 1], I: 5.6 * fl(t), ang: .6, d: .2, e: .2, r: 1.5, rp: [12, 6, -12] });
    const k = lin(t, -.6, 5.6), r = io(t, 3.0, 4.3);
    return shoot(t, { p: [lerp(3.3, 2.35, k), lerp(1.35, 1.75, k), lerp(12.1, 11.4, k)], at: [lerp(.55, .75, k), .72, 0], f: 27, focus: mix3([PX, 1, Z(0)], [PX, 1, Z(5)], r), ap: lerp(.12, .15, r), hand: .012, fuse: 1.75, fade: soft(t, .15, 1.8), vig: .95 }); });

  // B — face to face, mid-game
  S(5.2, 9, 16, t => { reset(true); board(START); pawn(c.red, PX, .95); pawn(c.blue, PX, -.95);
    light({ p: [6, 12, 10], at: [1, 0, 0], I: 5.8 * fl(t), ang: .45, d: .2, e: .2, r: 1.8, rp: [-10, 6, -9] });
    const k = lin(t, 5, 9); return shoot(t, { p: [lerp(10.3, 8.1, k), lerp(1.9, 1.35, k), lerp(1.4, .35, k)], at: [PX, .78, 0], f: 24, ap: .13, focus: [PX, .9, 0], hand: .012, vig: .95, fade: 1 - inn(t, 8.72, 9) }); });

  // C — title
  S(9, 16.35, 1, t => { const k = lin(t, 9, 16.4), u = w.plate.material.uniforms; u.t.value = t; u.k.value = .12 + .95 * out(t, 9, 10.2) + .5 * Math.exp(-Math.max(0, t - 9) * 3); u.z.value = lerp(1.0, 1.10, k); u.ox.value = lerp(.012, -.02, k);
    return { title: true, ov: w.wordmark, ovR: [.055, .46, .40, .40 * 515 / 1950 * 16 / 9], ovA: soft(t, 9.25, 9.7), ovWipe: lerp(-.1, 1.25, io(t, 9.15, 10.7)), bloom: .8, fade: soft(t, 9, 9.12) * (1 - inn(t, 16.0, 16.35)), vig: .5, expo: 1.05 }; });

  // D — six factions, twelve Leaders
  const FX = i => -7.5 + 3 * i, flipAt = [19.62, 20.72, 22.6, 23.82, 25.55, 26.7];
  const factions = t => { reset(false); c.leaders.forEach(([a, b], i) => { const k = soft(t, flipAt[i], flipAt[i] + .5), x = FX(i) + (hash(i) - .5) * .06, yaw = (hash(i + 9) - .5) * .05;
      pose(a, { x, z: 1.9, y: TH2 * 3 + 1.35 * Math.sin(PI * k), yaw, flip: PI * (1 - k), b: .16 * Math.sin(PI * k) });
      const s = out(t, 29.15 + i * .13, 29.95 + i * .13), kk = soft(t, 29.2 + i * .13, 29.75 + i * .13); if (t > 29) pose(b, { x: lerp(x, FX(i), s), z: lerp(1.9, -2.05, s), y: TH2 + .9 * Math.sin(PI * kk) * (kk < 1 ? 1 : 0) + .002, yaw: -yaw * 1.3 * s, flip: 0, b: .14 * Math.sin(PI * kk) }); }); };
  S(16.35, 19.35, 12, t => { factions(t); light({ p: [-15, 12, -9], at: [1, 0, 1.5], I: 7.6 * fl(t), ang: .62, d: .32, e: .24, r: .8, rp: [10, 6, -14] });
    const k = lin(t, 16.1, 19.6); return shoot(t, { p: [lerp(9.6, 5.2, k), lerp(2.5, 3.1, k), lerp(8.6, 9.2, k)], at: [lerp(2.6, -1.6, k), 0, lerp(1.9, 1.5, k)], f: 25, focus: [lerp(4.6, .6, k), 0, 2.3], ap: .16, roll: -.03, fade: soft(t, 16.35, 16.6) }); });
  S(19.35, 28.2, 12, t => { factions(t); const cx = path(t, [[19.3, [-6.35]], [21.5, [-5.7]], [22.5, [-.35]], [24.5, [.3]], [25.5, [5.65]], [28.2, [6.3]]])[0];
    light({ p: [cx - 8, 15, -4.5], at: [cx, 0, 1.6], I: 6.5 * fl(t), ang: .42, d: .5, e: .3, r: .45, rp: [cx + 10, 7, -12] });
    return shoot(t, { p: [cx + .9, 8.6, 9.3], at: [cx, .1, 1.72], f: 27, focus: [cx, .25, 1.7], ap: .07, roll: .012, hand: .02 }); });
  S(28.2, 33.85, 12, t => { factions(t); const k = io(t, 28.1, 31.6), j = lin(t, 28.2, 34); light({ p: [-10, 21, -9], at: [0, 0, 0], I: 6.6 * fl(t), ang: .58, d: .55, e: .32, r: .35 });
    return shoot(t, { p: [lerp(5.2, 0, k), lerp(8.8, 19.6, k) - j * .7, lerp(9.0, 11.2, k) - j * .4], at: [lerp(5.4, 0, k), 0, lerp(1.2, .05, k)], f: 30, ap: .09, focus: [lerp(5.4, 0, k), 0, .5], fade: 1 - inn(t, 33.55, 33.85) }); });

  // E — three and three, joined, revealed together
  const lay = t => { const join = io(t, 38.75, 40.05), rev = soft(t, 40.55, 41.15); c.T.forEach((m, i) => { const south = i < 3, sg = south ? 1 : -1, n = south ? i : 5 - i, a = 35.35 + n * .42 + (south ? 0 : .12), k = out(t, a, a + .75), gap = lerp(2.3, 0, join), z = Z(i) + sg * gap;
      pose(m, { x: lerp(south ? 5 : -5, 0, k) + (hash(i) - .5) * .05 * (1 - join), z: lerp(Z(i) + sg * 15, z, k), y: TH2 + 1.5 * (1 - k) * (1 - k) + 1.5 * Math.sin(PI * rev), yaw: (south ? 0 : PI) + lerp(sg * .9, 0, k) + (hash(i + 3) - .5) * .05 * (1 - join), flip: PI * (1 - rev), b: .22 * (1 - k) + .18 * Math.sin(PI * rev) }); if (k <= .001) m.visible = false; }); };
  S(33.85, 42.6, 12, t => { reset(true); lay(t); const k = io(t, 34, 39.6), j = io(t, 39.6, 42.6); light({ p: [-13, 19, -7], at: [0, 0, 0], I: 6.6 * fl(t), ang: .62, d: .45, e: .28, r: .5 });
    if (t > 40.7) { const a = .35 * soft(t, 40.9, 41.4) * (1 - .5 * soft(t, 41.6, 42.5)); for (let i = 0; i < 6; i++) glow(i, i < 3 ? 's' : 'n', a); }
    return shoot(t, { p: [lerp(lerp(14.5, 11.8, k), 7.6, j), lerp(lerp(8.2, 14.6, k), 17.4, j), lerp(lerp(17.5, 15.4, k), 15.0, j)], at: [lerp(.9, .1, k), 0, lerp(lerp(2.2, .9, k), .9, j)], f: 33, ap: .11, focus: [0, 0, 1], fade: soft(t, 33.85, 34.25) }); });

  // F — you, here; them, there
  S(42.6, 47.2, 13, t => { reset(true); board(START); const dr = inn(t, 43.45, 43.95), db = inn(t, 44.1, 44.6); pawn(c.red, PX, Z(0), lerp(5.2, 0, dr) + .12 * Math.abs(Math.sin(lin(t, 43.95, 44.15) * PI)), 0); pawn(c.blue, PX, Z(5), lerp(5.2, 0, db) + .12 * Math.abs(Math.sin(lin(t, 44.6, 44.8) * PI)));
    light({ p: [-11, 13, 11], at: [0, 0, 1], I: 6.4 * fl(t), ang: .62, d: .32, e: .24, r: 1.1, rp: [12, 7, -18] }); glow(0, 's', .8 * soft(t, 45.2, 45.8));
    const k = lin(t, 42.5, 47.4), r = io(t, 44.05, 44.55) * (1 - io(t, 45.1, 45.8)); return shoot(t, { p: [lerp(4.6, 3.4, k), lerp(4.3, 3.7, k) , lerp(15.6, 14.4, k)], at: [.45 + shake(t, 43.95, .04), .5 + shake(t, 43.95, .05), lerp(2.4, 2.8, k)], f: 27, focus: mix3([PX, .7, Z(0)], [PX, .7, Z(5)], r), ap: .15, hand: .015, fuse: 1.6 }); });

  // G — who controls what: orbit from your seat to theirs
  S(47.2, 54.0, 12, t => { reset(true); board(START); pawn(c.red, PX, Z(0)); pawn(c.blue, PX, Z(5)); light({ p: [-12, 20, -3], at: [0, 0, 0], I: 7.2 * fl(t), ang: .6, d: .5, e: .3, r: .4 });
    const s = soft(t, 50.35, 50.75), n = soft(t, 52.15, 52.5); for (let i = 0; i < 3; i++) { glow(i, 's', .9 * s * (1 - .65 * n)); glow(5 - i, 'n', .95 * n); }
    const a = io(t, 50.95, 52.75) * PI, k = io(t, 47.0, 50.0), zc = 4.1 * Math.cos(a) * lerp(.2, 1, k), R = lerp(13.6, 12.2, k) - 1.0 * Math.sin(a), H = lerp(23.5, 12.6, k) + 3.6 * Math.sin(a) - .5 * lin(t, 52.7, 54);
    return shoot(t, { p: [R * Math.sin(a) + .3 * Math.cos(a), H, R * Math.cos(a) + zc * .3], at: [0, 0, zc], f: 31, ap: .07, focus: [0, 0, zc], hand: .02, keyR: 1.5 }); });

  // H — your hand: three cards, three intentions
  const handShot = t => { reset(true); board(START); pawn(c.red, PX, Z(0)); pawn(c.blue, PX, Z(5)); light({ p: [-9, 17, 19], at: [0, 4, 9], I: 6.4 * fl(t), ang: .6, d: .6, e: .3, r: .7, rp: [10, 9, -20], S: 20 });
    const cp = [0.2, 8.6, 21.2], at = [0, 2.0, 4.5]; const look = shoot(t, { p: cp, at, f: 32, ap: .085, hand: .035 }); // camera first: cards live in its space
    const sel = [57.0, 59.45, 62.35], end = [59.3, 62.2, 65.0]; const pick = sel.map((a, i) => io(t, a - .15, a + .5) * (1 - io(t, end[i] - .1, end[i] + .45))), any = Math.max(...pick);
    const M = cam.matrixWorld, e = new T.Euler(), Q = new T.Quaternion(), B = new T.Quaternion().setFromEuler(new T.Euler(PI / 2, 0, 0));
    c.hand.forEach((m, i) => { const u = i - 1, r = out(t, 54.15 + i * .13, 55.05 + i * .13), leave = inn(t, 67.85 - .05 * i, 68.5), p = pick[i], fan = .17, br = .03 * Math.sin(t * 1.1 + i);
      const x = lerp(u * 1.78, u * .25, p), y = lerp(-1.22 - Math.abs(u) * .2 + br, .0 + br * .6, p) - 4.6 * (1 - r) - 5 * leave - .55 * any * (1 - p), z = -lerp(9.6 - u * .17, 8.05, p);
      m.visible = true; m.position.set(x, y, z).applyMatrix4(M); e.set(-.07 * (1 - p) + .05 * Math.sin(t * .8 + i) * p - .1 * (1 - r), lerp(-u * .035, .13 * Math.sin((t - sel[i]) * .9 - .6), p), lerp(-u * fan, 0, p) + .006 * Math.sin(t * .9 + i * 2)); Q.setFromEuler(e); m.quaternion.copy(cam.quaternion).multiply(Q).multiply(B); w.bend(m, lerp(-.07, -.03, p)); });
    look.focus = lerp(9.45, 8.0, any); return look; };
  S(54.0, 68.3, 12, handShot, { holdFade: 0 });

  // I — the approach
  const redW = [[68.95, Z(1)], [70.35, Z(2)], [71.55, Z(3) + .58]], bluW = [[69.65, Z(4)], [70.98, Z(3) - .0]];
  S(68.3, 73.0, 13, t => { reset(true); board(START); const [rz, ry] = walk(t, Z(0), redW), [bz0, by] = walk(t, Z(5), bluW); const hit = 71.95, bz = bz0 - .62 * out(t, hit - .05, hit + .18); pawn(c.red, PX, rz, ry, -.16 * Math.exp(-Math.max(0, t - hit) * 6) * (t > hit ? 1 : 0)); pawn(c.blue, PX, bz, by, -.2 * Math.exp(-Math.max(0, t - hit) * 5) * (t > hit ? 1 : 0));
    light({ p: [5, 13, 10], at: [0, 0, -.5], I: 7.2 * fl(t) * (1 + .7 * Math.exp(-Math.max(0, t - hit) * 6) * (t > hit ? 1 : 0)), ang: .68, d: .28, e: .2, r: 1, rp: [-10, 7, -14] });
    const mz = (t2 => { const a = walk(t2, Z(0), redW)[0], b = walk(t2, Z(5), bluW)[0]; return [(a + b) / 2, a - b]; }), avg = [-.5, -.3, -.1, .1, .3, .5].map(d => mz(t + d)), mid = avg.reduce((s, a) => s + a[0], 0) / 6, sep = avg.reduce((s, a) => s + a[1], 0) / 6, j = lin(t, 71.9, 73), D = 4.6 + sep * 1.02, sh = shake(t, hit, .09);
    return shoot(t, { p: [PX + D - j * .5, lerp(1.35, 4.2, lin(sep, 1, 15)), mid + lerp(.5, 3, lin(sep, 1, 15))], at: [PX * .8, lerp(.72, .35, lin(sep, 1, 15)) + sh, mid + sh * .5], f: 30, ap: .11, focus: [PX, .7, mid], hand: .02, vig: .9 }); });

  // J — battle: hidden cards, then the dice
  const G = [[-15.95, 2.15], [-15.95, -2.15]];
  const dieAt = (m, t, t0, t1, from, to, spin, qEnd) => { m.visible = t > t0; if (t <= t0) return; const k = lin(t, t0, t1), s = 1 - Math.pow(1 - k, 2.1); const bounces = k < .42 ? 2.6 * (1 - Math.pow(k / .42, 2)) : k < .7 ? .85 * arc((k - .42) / .28) : k < .88 ? .26 * arc((k - .7) / .18) : 0; const x = lerp(from[0], to[0], s), z = lerp(from[1], to[1], s); const rem = Math.pow(1 - k, 1.6); const Qs = new T.Quaternion().setFromAxisAngle(new T.Vector3(...spin).normalize(), rem * 15), lift = .46 + .2 * Math.abs(Math.sin(rem * 15 * 2)) * (k < .97 ? 1 : 0); m.position.set(x, lift + bounces, z); m.quaternion.copy(Qs).multiply(qEnd); };
  // face up: +y=5, +x=3, -x=4, -y=2, +z=1, -z=6
  const qTop = (face, yaw) => { const r = { 5: [0, 0, 0], 2: [PI, 0, 0], 3: [0, 0, PI / 2], 4: [0, 0, -PI / 2], 1: [-PI / 2, 0, 0], 6: [PI / 2, 0, 0] }[face]; return new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), yaw).multiply(new T.Quaternion().setFromEuler(new T.Euler(...r))); };
  const q5 = qTop(5, .45), q3 = qTop(3, -.3);
  S(73.0, 76.35, 13, t => { reset(true); board(START);
    c.gambit.forEach((m, i) => { const [x, z] = G[i], sg = i ? -1 : 1, a = 73.02 + i * .3, k = inn(t, a, a + .33), rv = soft(t, 74.02 + i * .1, 74.44 + i * .1); pose(m, { x: lerp(x + 3.5, x, k), z: lerp(z + sg * 9, z, k), y: TH2 + 1.3 * (1 - k) + 1.35 * Math.sin(PI * rv), yaw: (i ? PI : 0) + lerp(sg * .7, sg * .05, k), flip: PI * (1 - rv), b: .2 * (1 - k) + .15 * Math.sin(PI * rv) }); });
    dieAt(c.dieR, t, 74.55, 75.72, [-9.2, 7.5], [-12.7, .95], [1, .3, .9], q5); dieAt(c.dieB, t, 74.7, 75.84, [-9.8, -7.2], [-12.1, -.85], [-1, .25, .7], q3);
    light({ p: [-22, 13, -7], at: [-14, 0, 0], I: 7.4 * fl(t), ang: .5, d: .38, e: .26, r: .8, rp: [-4, 7, -14] });
    const k = io(t, 73, 75.9), sh = shake(t, 73.35, .07) + shake(t, 73.65, .07) + shake(t, 75.05, .03); return shoot(t, { p: [lerp(-9.6, -10.6, k), lerp(5.6, 7.8, k), lerp(8.2, 6.6, k)], at: [lerp(-15.4, -14.1, k), .1 + sh, lerp(.3, .1, k)], f: 30, ap: .1, focus: [lerp(-15.6, -12.5, k), .3, lerp(1.6, .4, k)], roll: .025 * (1 - k), hand: .02, vig: .9 }); });

  // K — win: the rival retreats, you stand on their ground; later, it turns to face you
  const RT = 78.02, CAP = 82.6;
  S(76.35, 84.55, 13, t => { reset(true); const cap = io(t, CAP, CAP + 1.0), lift = Math.sin(PI * cap); board(START, { 3: { yaw: PI * (1 - cap), y: TH2 + .55 * lift, b: .05 * lift } });
    const [bz, by] = walk(t, Z(3) - .62, [[RT, Z(4)]], .55); const rz = lerp(Z(3) + .58, Z(3), io(t, 78.9, 79.6)); pawn(c.blue, PX, bz, by, t > RT ? -.12 * arc(lin(t, RT, RT + .42)) : 0); pawn(c.red, PX, rz, 2.1 * lift * (1 - .15 * lift));
    glow(3, cap < .5 ? 'n' : 's', (cap < .5 ? .75 * soft(t, 80.1, 80.6) * (1 - 2 * cap) : .95 * (2 * cap - 1)) + .5 * Math.exp(-Math.pow((t - CAP - 1.08) * 4, 2)));
    const day = soft(t, 80.9, 82.3); light({ p: [lerp(-12, 9, day), lerp(13, 15, arc(day) + day), lerp(-6, -7, day)], at: [0, 0, -2], I: 7.2 * fl(t), ang: .55, d: .36, e: .24, r: .7, rp: [lerp(10, -10, day), 7, -16] });
    const k = io(t, 77.4, 81.4), j = lin(t, 76.3, 84.6); return shoot(t, { p: [lerp(4.6, 1.5, k), lerp(3.1, 6.6, k) + j * .1, lerp(5.2, 5.4, k) - j * .35], at: [lerp(.8, .25, k), lerp(.45, .1, k), lerp(-3.0, Z(3) - .15, k)], f: 29, ap: lerp(.13, .07, k), focus: [lerp(PX, .4, k), .5, Z(3) + .1], hand: .018 }); });

  // L — territory by territory
  const P5 = 85.15, C5 = 86.45, P6 = 87.35, C6 = 88.75;
  const push = (t) => { const c5 = io(t, C5, C5 + .72), c6 = io(t, C6, C6 + .8), l5 = Math.sin(PI * c5), l6 = Math.sin(PI * c6); board('ssssnn', { 4: { yaw: PI * (1 - c5), y: TH2 + .5 * l5 }, 5: { yaw: PI * (1 - c6), y: TH2 + .6 * l6 } });
    const [rz] = [walk(t, Z(3), [[P5, Z(4)], [P6, Z(5)]])[0]], ry = walk(t, Z(3), [[P5, Z(4)], [P6, Z(5)]])[1]; const [bz, by] = walk(t, Z(4) , [[P5 + .13, Z(5)], [P6 + .13, Z(5) - 3]], .5); pawn(c.red, PX, rz, ry + 1.9 * l5 + 2.1 * l6); pawn(c.blue, PX, bz, by);
    return { c5, c6 }; };
  const allGlow = (t, g) => { for (let i = 0; i < 4; i++) glow(i, 's', g); glow(4, 's', g * soft(t, C5 + .4, C5 + .7) + .8 * Math.exp(-Math.pow((t - C5 - .75) * 4, 2))); glow(5, 's', g * soft(t, C6 + .4, C6 + .8) + .9 * Math.exp(-Math.pow((t - C6 - .85) * 3.4, 2))); };
  S(84.55, 90.0, 13, t => { reset(true); push(t); allGlow(t, .28); light({ p: [-11, 15, -10], at: [0, 0, -3], I: 7.4 * fl(t), ang: .62, d: .36, e: .24, r: .9, rp: [9, 7, -20] });
    const k = io(t, 84.7, 89.2), z = lerp(3.9, -2.0, k), sh = shake(t, P5 + .42, .05) + shake(t, P6 + .42, .05) + shake(t, C6 + .8, .05); return shoot(t, { p: [lerp(3.4, 2.5, k), lerp(3.0, 4.2, k), z + 1.2], at: [lerp(.5, .3, k), .35 + sh, lerp(-4.6, Z(5) + .4, k)], f: 31, ap: .11, focus: [.6, .4, lerp(Z(4), Z(5) + .3, k)], hand: .025 }); });
  // M — the whole battlefield faces you
  S(90.0, 95.0, 12, t => { reset(true); push(t); allGlow(t, .28 + .5 * soft(t, 90.1, 91.4)); light({ p: [-12, 20, -8], at: [0, 0, 0], I: 7.4 * fl(t), ang: .6, d: .45, e: .28, r: .6 });
    const k = io(t, 89.3, 95.6), m = lin(t, 90, 95); return shoot(t, { p: [lerp(2.6, .3, k), lerp(11.6, 14.2, m), lerp(18.6, 20.4, m)], at: [0, 0, 1.75], f: 34, ap: .07, focus: [0, 0, 0], hand: .02, fade: 1 - inn(t, 94.65, 95.0) }); });

  // N — your seat
  S(95.0, 101.5, 13, t => { reset(true); board(START); pawn(c.red, PX, Z(0)); pawn(c.blue, PX, Z(5)); light({ p: [-13, 17, 15], at: [0, 0, 4], I: 7 * fl(t), ang: .62, d: .34, e: .24, r: .8, rp: [9, 7, -22], S: 20, bg: .24 });
    c.closed.forEach((m, i) => { const a = 95.75 + i * .24, k = out(t, a, a + .6), u = i - 1; if (t < a) return; pose(m, { x: lerp(-1.6, u * 2.2, k), z: lerp(14.25, 18.35 + Math.abs(u) * .1, k), y: lerp(.72, TH2, k) + .8 * arc(k), yaw: -u * .07 * k, flip: PI, b: .18 * arc(k) }); });
    c.ohand.forEach((m, i) => { const u = i - 1; pose(m, { x: u * 2.2, z: -18.5, yaw: PI + u * .05, flip: PI }); });
    const k = io(t, 94.6, 100.5), r = io(t, 98.3, 99.6); return shoot(t, { p: [lerp(2.4, .3, k), lerp(12.6, 10.4, k), lerp(32.4, 31.0, k)], at: [0, lerp(0, 1.6, r), lerp(10.8, 8.2, k)], f: 34, ap: lerp(.13, .3, r), focus: mix3([0, 0, 16], [0, 0, 20.5], r), hand: .03, dim: .45 * r, fade: soft(t, 95, 95.5) * (1 - soft(t, 100.7, 101.4)), ov: w.wordmark, ovR: [.25, .52, .5, .5 * 515 / 1950 * 16 / 9], ovA: soft(t, 98.55, 99.1), ovWipe: lerp(-.1, 1.25, io(t, 98.5, 99.9)) }); });
  return shots;
}
export const shotAt = (shots, t) => shots.find(s => t >= s.a && t < s.b) || shots[shots.length - 1];
