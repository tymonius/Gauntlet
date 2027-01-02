// Staging shared by the onboarding films: posing cards and tokens, lighting, the camera and dice.
import * as T from 'three';
import { io, soft, out, lin, lerp, arc, wob } from './ease.js';

export const PI = Math.PI, Z = i => 7.5 - 3 * i; // Territory i (0 = your end … 5 = rival's end)

export function stage(w) {
  const { c, camera: cam, key, dome, rim, dress, bg } = w, TH2 = w.TH / 2, v = new T.Vector3(), q = new T.Vector3();
  const reset = (dressed) => { for (const k of w.all) if (k.parent !== dress) { k.visible = false; } c.glow.forEach(g => g.visible = false); c.red.visible = c.blue.visible = c.dieR.visible = c.dieB.visible = false; c.red.rotation.set(0, 0, 0); c.blue.rotation.set(0, 0, 0); c.red.scale.setScalar(1); c.blue.scale.setScalar(1); dress.visible = dressed; w.dust.visible = true; };
  const pose = (m, { x = 0, y = TH2, z = 0, yaw = 0, flip = 0, pitch = 0, b = 0 }) => { m.visible = true; m.position.set(x, y, z); m.rotation.set(pitch, yaw, flip); w.bend(m, b); };
  const pawn = (m, x, z, y = 0, tilt = 0) => { m.visible = true; m.position.set(x, y + w.TH, z); m.rotation.x = tilt; };
  const hop = (t, a, d, z0, z1, h = .75) => { const k = soft(t, a, a + d); return [lerp(z0, z1, k), h * arc(k)]; };
  // token route: list of [time, zTo]; each move is a short lifted hop that lands at time+0.42
  const walk = (t, z, moves, h = .7) => { let y = 0; for (const [a, to] of moves) { if (t < a) break; const r = hop(t, a, .42, z, to, h); if (t < a + .42) return r; z = to; } return [z, y]; };
  const glow = (i, side, a) => { const g = c.glow[i]; if (a <= .001) return; g.visible = true; g.position.set(0, .006, Z(i)); g.material.uniforms.a.value = a * .48; g.material.uniforms.c.value.set(side === 's' ? 0xff3a22 : 0x0a86ff); };
  const board = (owners, o = {}) => c.T.forEach((m, i) => pose(m, { z: Z(i), yaw: owners[i] === 's' ? 0 : PI, ...(o[i] || {}) }));
  const light = (o) => { const { p = [-11, 17, -5], at = [0, 0, 0], I = 7.2, ang = .5, pen = .9, d = .5, e = .26, r = .5, rp = [14, 9, -18] } = o; key.position.set(...p); key.target.position.set(...at); key.target.updateMatrixWorld(); key.intensity = I * .74; key.angle = Math.min(1.05, ang * 1.35); key.penumbra = 1; const D = v.set(...p).distanceTo(q.set(...at)); key.shadow.camera.near = D * .35; key.shadow.camera.far = D * 1.6; dome.intensity = d; dome.target.position.set(...at); dome.target.updateMatrixWorld(); const S = o.S ?? 16, dc = dome.shadow.camera; if (dc.right !== S) { dc.left = dc.bottom = -S; dc.right = dc.top = S; dc.near = 2; dc.far = 60; dc.updateProjectionMatrix(); } rim.position.set(...rp); rim.target.position.set(...at); rim.target.updateMatrixWorld(); rim.intensity = r; rim.color.set(o.rc ?? 0x9fb6e0); w.scene.environmentIntensity = e; w.amb.value.setRGB(.42, .33, .25).multiplyScalar(e); w.dust.material.uniforms.a.value = o.dust ?? 1; bg.material.uniforms.k.value = o.bg ?? .2; };
  // lantern flicker
  const fl = t => 1 + .022 * Math.sin(t * 9.1) + .018 * Math.sin(t * 14.7 + 1) + .014 * Math.sin(t * 5.3 + 2);
  const shoot = (t, { p, at, f = 30, roll = 0, focus = at, ap = .08, hand = .03, keyR = 1.6, up, ...rest }) => { w.dust.material.uniforms.t.value = t;
    const s = rest.seedH ?? 1; cam.up.set(...(up || [0, 1, 0])); cam.fov = f; cam.position.set(p[0] + wob(t, s) * hand, p[1] + wob(t, s + 9) * hand * .7, p[2] + wob(t, s + 17) * hand); cam.lookAt(at[0] + wob(t, s + 31) * hand * .5, at[1] + wob(t, s + 43) * hand * .5, at[2]); cam.rotateZ(roll); cam.updateMatrixWorld();
    const F = -v.set(...focus).applyMatrix4(cam.matrixWorldInverse).z; return { focus: Math.max(.5, F), aperture: ap, keyR, ...rest }; };
  const shake = (t, at, amp) => t < at ? 0 : amp * Math.exp(-(t - at) * 7) * Math.sin((t - at) * 46);
  const dieAt = (m, t, t0, t1, from, to, spin, qEnd) => { m.visible = t > t0; if (t <= t0) return; const k = lin(t, t0, t1), s = 1 - Math.pow(1 - k, 2.1); const bounces = k < .42 ? 2.6 * (1 - Math.pow(k / .42, 2)) : k < .7 ? .85 * arc((k - .42) / .28) : k < .88 ? .26 * arc((k - .7) / .18) : 0; const x = lerp(from[0], to[0], s), z = lerp(from[1], to[1], s); const rem = Math.pow(1 - k, 1.6); const Qs = new T.Quaternion().setFromAxisAngle(new T.Vector3(...spin).normalize(), rem * 15), lift = .46 + .2 * Math.abs(Math.sin(rem * 15 * 2)) * (k < .97 ? 1 : 0); m.position.set(x, lift + bounces, z); m.quaternion.copy(Qs).multiply(qEnd); };
  // face up: +y=5, +x=3, -x=4, -y=2, +z=1, -z=6
  const qTop = (face, yaw) => { const r = { 5: [0, 0, 0], 2: [PI, 0, 0], 3: [0, 0, PI / 2], 4: [0, 0, -PI / 2], 1: [-PI / 2, 0, 0], 6: [PI / 2, 0, 0] }[face]; return new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), yaw).multiply(new T.Quaternion().setFromEuler(new T.Euler(...r))); };
  return { T, TH2, reset, pose, pawn, hop, walk, glow, board, light, fl, shoot, shake, dieAt, qTop };
}
