// Shot list for "The Six Factions". Every shot is a pure function of time, and every cut and cue is
// placed from the narration lines in script.json, so a new recording re-times the film.
// Mechanics depicted are listed, with their authority, in CLAIMS.md.
import { io, soft, out, inn, lin, lerp, mix3, arc, hash } from '../../intro/src/ease.js';
import { stage, PI, Z } from '../../intro/src/stage.js';
import { FACTIONS, expose } from './components.js';

const PX = 1.08, F = 24, fr = t => Math.round(t * F) / F, TH = .034;
// rim light per faction: a breath of the faction's colour at the edge of the lamplight
const RC = { military: 0xff8a7a, diplomats: 0x86b4ff, financiers: 0x8fe0ae, intelligence: 0xa9b6c8, mystics: 0xbd93ff, inquisition: 0xffcf73 };

export function makeShots(w, script) {
  const { c, K, T: terr, L } = w, { TH2, reset: reset0, pose, pawn, hop, walk, light, fl, shoot, shake, dieAt, qTop, glow } = stage(w);
  const line = Object.fromEntries(script.lines.map(l => [l.id, l])), A = id => line[id].at, E = id => line[id].at + line[id].dur;
  const W = (id, phrase) => { const l = line[id], i = l.text.indexOf(phrase); if (i < 0) throw Error(`${id}: no "${phrase}"`); return l.at + l.dur * i / l.text.length; };
  const reset = () => { reset0(false); };
  const shots = []; let at = 0;
  const S = (id, b, fn, N = 12) => { b = fr(b); const a = at; shots.push({ id, a, b, N, fn: t => fn(t, a, b) }); at = b; };
  const cutIn = (t, a, d = .25) => soft(t, a, a + d), cutOut = (t, b, d = .25) => 1 - soft(t, b - d, b);

  // ---- furniture ----
  const pile = (key, n, x, z, yaw, face = 'card-supplies', down = true, jit = .018) => { for (let i = 0; i < n; i++) pose(K(key + i, Array.isArray(face) ? face[i % face.length] : face), { x: x + (hash(i + 3) - .5) * 2 * jit, z: z + (hash(i + 40) - .5) * 2 * jit, y: TH2 + i * TH, yaw: yaw + (hash(i + 77) - .5) * jit * 1.5, flip: down ? PI : 0 }); };
  const decks = (s = 20, n = 20) => { pile('ds', s, -1.6, 14.25, 0); pile('dn', n, -1.6, -14.25, PI); };
  const column = (names, owners = 'sssnnn') => names.forEach((n, i) => pose(terr(n), { z: Z(i), yaw: owners[i] === 's' ? 0 : PI }));
  const tokens = (you, them) => { w.token(c.red, you); w.token(c.blue, them); w.dieCol(c.dieR, you); w.dieCol(c.dieB, them); };
  const GROUND = { military: ['arena-no-quarter', 'king-s-road', 'smuggler-s-run', 'refuge', 'supply-depot', 'command-tent'], diplomats: ['command-tent', 'supply-depot', 'refuge', 'smuggler-s-run', 'king-s-road', 'arena-no-quarter'],
    financiers: ['supply-depot', 'ruined-storehouse', 'arena-spoils-of-war', 'garrison', 'training-grounds', 'high-ground'], mystics: ['poisonous-gas', 'old-battlefield', 'ruined-storehouse', 'garrison', 'training-grounds', 'high-ground'] };
  const symbol = (f, t, a, b) => ({ ov: w.sym[f], ovR: [.045, .07, .1265, .225], ovA: .92 * soft(t, a + .35, a + .9) * (1 - soft(t, b - .7, b - .2)), ovWipe: lerp(-.1, 1.25, io(t, a + .3, a + 1.35)) });

  // ---- each faction opens on its two Leaders ----
  const deal = (m, t, a, x, z, yaw, from = 1, y0 = 0) => { const k = out(t, a, a + .62); if (k <= 0) return; pose(m, { x: lerp(x + from * 6, x, k), z: lerp(z + 5, z, k), y: TH2 + y0 + 1.5 * (1 - k) * (1 - k), yaw: yaw + from * .8 * (1 - k), b: .2 * (1 - k) }); };
  const HERO = { military: { d: 1, p0: [5.4, 4.4, 7.6], p1: [1.5, 5.5, 7.2], lp: [-9, 9, -6] }, diplomats: { d: -1, p0: [-4.6, 7.4, 5.2], p1: [-.9, 6.0, 7.0], lp: [9, 10, -6] }, financiers: { d: 1, p0: [1.2, 3.6, 9.0], p1: [.6, 6.6, 6.2], lp: [-10, 8, 2] },
    intelligence: { d: -1, p0: [-6.4, 3.2, 6.2], p1: [-2.4, 4.9, 7.3], lp: [6, 7, -9] }, mystics: { d: 1, p0: [0, 9.8, 3.4], p1: [.9, 6.2, 6.7], lp: [-5, 7, -9] }, inquisition: { d: -1, p0: [4.4, 3.0, 7.6], p1: [1.0, 5.4, 7.2], lp: [-3, 12, -8] } };
  const hero = (f, b) => S('hero-' + f, b, (t, a, z) => { reset(); const h = HERO[f], [l0, l1] = L[f], k = soft(t, a - .2, z + .6);
    deal(l0, t, a + .12, -1.5, .05, .07, -1); deal(l1, t, a + .5, 1.5, -.05, -.06, 1, .002);
    light({ p: h.lp, at: [0, 0, 0], I: 6.6 * fl(t), ang: .55, d: f === 'intelligence' ? .2 : .34, e: f === 'intelligence' ? .18 : .25, r: 1.5, rp: [-h.lp[0], 6, -10], rc: RC[f], S: 10 });
    const sh = shake(t, a + .66, .035) + shake(t, a + 1.04, .035); const p = mix3(h.p0, h.p1, k); p[0] -= .5; return shoot(t, { p, at: [-.5, sh, lerp(.3, 0, k)], f: lerp(29.5, 28, k), ap: lerp(.13, .06, k), focus: [0, 0, lerp(.6, .1, k)], roll: h.d * lerp(.05, 0, k), hand: .02, vig: .9, fade: cutIn(t, a), ...symbol(f, t, a, z) }); });
  // Leader sliding over its tracker(s); k = the exposed value(s)
  const tracker = (f, which, trk, v, x, z) => { pose(K('trk-' + trk), { x, z }); pose(L[f][which], { x: x + .012, z: z - expose(trk, v), y: TH2 + TH + .004 }); };

  // ======== Opening: six Leaders, face down ========
  const six = (t, up) => FACTIONS.forEach((f, i) => { const k = up(i), x = (i - 2.5) * 3.0; pose(L[f][0], { x: x + (hash(i) - .5) * .08, z: (hash(i + 5) - .5) * .12, yaw: (hash(i + 9) - .5) * .06, y: TH2 + 1.35 * Math.sin(PI * k), flip: PI * (1 - k), b: .15 * Math.sin(PI * k) }); });
  S('six-backs', E('open1') + .5, (t, a, z) => { reset(); six(t, () => 0); const k = lin(t, -.5, z + .4), x = lerp(-8.2, 7.0, soft(t, -1, z + 1.2)), wake = soft(t, .2, 2.4);
    light({ p: [x - 4, 9, -5], at: [x + .6, 0, 0], I: 7.4 * fl(t) * wake, ang: .34, d: .12 + .1 * k, e: .1 + .06 * k, r: .5, rp: [x + 9, 6, -10], bg: .14 });
    return shoot(t, { p: [x - 1.6, lerp(3.2, 4.6, k), lerp(6.4, 7.6, k)], at: [x + .9, 0, -.2], f: 30, ap: .13, focus: [x + .5, 0, .6], hand: .015, vig: 1, fade: soft(t, .2, 1.6) }); }, 14);
  S('same-ground', E('open2') + .45, (t, a, z) => { reset(); decks(); column(GROUND.military); tokens('military', 'diplomats'); pawn(c.red, PX, Z(0)); pawn(c.blue, PX, Z(5)); const k = io(t, a - .6, z + .8);
    light({ p: [-12, 18, -6], at: [0, 0, 0], I: 7.2 * fl(t), ang: .62, d: .42, e: .27, r: .6 });
    return shoot(t, { p: [lerp(9.5, 3.2, k), lerp(4.2, 13.5, k), lerp(14.6, 18.6, k)], at: [lerp(.4, 0, k), .1, lerp(2.6, 1.5, k)], f: 33, ap: .09, focus: [.4, .3, lerp(4, 1, k)], hand: .02, fade: cutIn(t, a) }); });
  // five of the six have another way to win: those five lift into the light, the Military holds its ground
  S('five-rise', A('mil1') - 1.55, (t, a, z) => { reset(); const t0 = a + .25; six(t, i => soft(t, t0 + i * .24, t0 + i * .24 + .55)); const f5 = W('open3', 'five of them'), r = soft(t, f5 - .1, f5 + .8);
    FACTIONS.forEach((f, i) => { if (i) { const q = soft(t, f5 - .1 + i * .07, f5 + .75 + i * .07), m = L[f][0]; m.position.y += .62 * q; m.position.z -= .15 * q; m.rotation.x = .1 * q; } });
    const k = soft(t, a, z); light({ p: [lerp(-9, 1.5, r), 15, -7], at: [lerp(0, 1.5, r), 0, 0], I: 6.9 * fl(t), ang: .5, d: lerp(.45, .34, r), e: .26, r: .5 });
    return shoot(t, { p: [lerp(1.2, -.3, k), lerp(10.2, 9.4, k), lerp(13.8, 13.2, k)], at: [0, 0, .25], f: 38, ap: .07, focus: [0, .2, .2], hand: .02, fade: cutIn(t, a) * cutOut(t, z, .35) }); });

  // ======== Military: a victory becomes Command, Command becomes ground ========
  hero('military', E('mil1') + .25);
  S('mil-win', W('mil2', 'you gain') - .05, (t, a, z) => { reset(); tokens('military', 'diplomats'); decks(); column(GROUND.military); const hit = a + .5, [rz, ry] = walk(t, Z(1), [[hit - .42, Z(2) + .6]]), [bz, by] = walk(t, Z(2) - .58, [[hit + .22, Z(3)]], .6);
    pawn(c.red, PX, rz, ry, t > hit ? -.14 * Math.exp(-(t - hit) * 6) : 0); pawn(c.blue, PX, bz, by, t > hit ? -.16 * arc(lin(t, hit + .05, hit + .65)) : 0);
    light({ p: [6, 12, 9], at: [1, 0, 1], I: 7 * fl(t) * (t > hit ? 1 + .6 * Math.exp(-(t - hit) * 6) : 1), ang: .5, d: .26, e: .2, r: 1.2, rp: [-10, 7, -8], rc: RC.military });
    const k = lin(t, a, z); return shoot(t, { p: [lerp(6.6, 5.9, k), lerp(1.7, 1.9, k), lerp(4.4, 3.8, k)], at: [PX * .6, .6 + shake(t, hit, .08), lerp(1.2, .2, k)], f: 30, ap: .11, focus: [PX, .7, lerp(1.6, .6, k)], hand: .02, vig: .9 }); });
  S('mil-command', W('mil3', 'to press') - .1, (t, a, z) => { reset(); const g = a + .35, sp = W('mil3', 'spends') + .1, v = io(t, g, g + .65) - io(t, sp, sp + .7); tracker('military', 0, 'command', v, 7.65, 13.4);
    light({ p: [1, 11, 8], at: [7.6, 0, 13], I: 6.6 * fl(t), ang: .42, d: .36, e: .26, r: 1.2, rp: [15, 7, 3], rc: RC.military, S: 10 });
    const k = soft(t, a, z); return shoot(t, { p: [lerp(8.9, 8.1, k), lerp(5.2, 5.9, k), lerp(19.0, 18.5, k)], at: [7.65, 0, 13.35], f: 30, ap: .07, focus: [7.65, 0, 14.4], hand: .015, roll: .012 }); });
  S('mil-march', A('dip1') - 1.75, (t, a, z) => { reset(); tokens('military', 'diplomats'); decks(); column(GROUND.military); const m1 = a + .35, m2 = a + 1.35, hit = m2 + .42; // one normal Movement, then Onward
    const [rz0, ry] = walk(t, Z(2), [[m1, Z(3)], [m2, Z(4) + .6]]), rz = rz0 - .6 * io(t, hit + .9, hit + 1.5), [bz, by] = walk(t, Z(4) - .0, [[hit + .25, Z(5)]], .55), bb = bz - (t < hit + .25 ? .58 * out(t, hit - .1, hit + .12) : 0);
    pawn(c.red, PX, rz, ry, t > hit ? -.14 * Math.exp(-(t - hit) * 6) : 0); pawn(c.blue, PX, bb, by, t > hit ? -.16 * arc(lin(t, hit, hit + .68)) : 0);
    light({ p: [-10, 14, 6], at: [0, 0, -2], I: 7.2 * fl(t) * (t > hit ? 1 + .6 * Math.exp(-(t - hit) * 6) : 1), ang: .58, d: .34, e: .24, r: 1, rp: [9, 7, -18], rc: RC.military });
    const k = io(t, a - .3, z), j = soft(t, a, hit + .2); return shoot(t, { p: [lerp(3.3, 1.9, k), lerp(2.0, 3.7, k), lerp(6.6, 1.4, j)], at: [lerp(.9, .5, k), .45 + shake(t, hit, .08), lerp(-1.6, -6.4, j)], f: 32, ap: .1, focus: [PX, .6, lerp(1.4, -4.4, j)], hand: .025, vig: .9, fade: cutOut(t, z) }); });

  // ======== Diplomats: Terms before the battle ========
  hero('diplomats', E('dip1') + .25);
  const dipSet = () => { reset(); tokens('diplomats', 'military'); decks(); column(GROUND.diplomats); };
  const PRX = 3.75, prop = (t, a) => { const k = out(t, a, a + .75); pose(K('p0', 'prop-de-escalation', 'treaty-de-escalation'), { x: PRX, z: lerp(8.5, 1.55, k), y: TH2 + .9 * (1 - k) * k * 2, yaw: lerp(-.5, -.05, k), b: .12 * (1 - k) }); };
  const dipLight = t => light({ p: [-8, 13, 8], at: [1.5, 0, 1.2], I: 6.8 * fl(t), ang: .5, d: .36, e: .25, r: 1, rp: [12, 7, -10], rc: RC.diplomats });
  S('dip-terms', E('dip2') + .25, (t, a, z) => { dipSet(); const [bz, by] = walk(t, Z(4), [[a + .15, Z(3)], [a + 1.15, Z(2) - .66]]); pawn(c.red, PX, Z(2) + .55 * soft(t, a + 1.1, a + 1.5)); pawn(c.blue, PX, bz, by); const o = W('dip2', 'you can offer') - .1; if (t > o) prop(t, o); dipLight(t);
    const k = io(t, a + .6, o + .9); return shoot(t, { p: [lerp(7.2, 4.4, k), lerp(2.0, 5.9, k), lerp(5.6, 8.6, k)], at: [lerp(1, 2.35, k), lerp(.5, 0, k), lerp(-.3, 1.2, k)], f: 31, ap: lerp(.11, .07, k), focus: [lerp(PX, 2.6, k), .4, lerp(.6, 1.6, k)], hand: .02 }); });
  S('dip-accept', W('dip3', 'or refuse') - .08, (t, a, z) => { dipSet(); prop(t, a - 5); const s = a + .5, [rz, ry] = walk(t, Z(2) + .55, [[s, Z(1)]], .5), [bz, by] = walk(t, Z(2) - .66, [[s + .12, Z(3)]], .5); pawn(c.red, PX, rz, ry); pawn(c.blue, PX, bz, by); dipLight(t); // De-escalation accepted: both players withdraw
    const k = soft(t, a, z); return shoot(t, { p: [lerp(8.4, 9.0, k), lerp(3.6, 4.4, k), 4.6], at: [1.7, .2, 1.3], f: 32, ap: .09, focus: [PX, .5, 1.6], hand: .02 }); });
  S('dip-refuse', E('dip3') + .4, (t, a, z) => { dipSet(); prop(t, a - 5); const hit = a + .25; pawn(c.red, PX, Z(2) + .55 - .06 * out(t, a, hit)); pawn(c.blue, PX, Z(2) - .66 + .12 * out(t, a, hit), 0, t > hit ? .1 * Math.exp(-(t - hit) * 6) : 0);
    dieAt(c.dieR, t, a + .1, a + 1.15, [8.5, 6.5], [-2.9, 2.35], [1, .3, .9], qTop(4, .4)); dieAt(c.dieB, t, a + .2, a + 1.25, [7.5, -5.5], [-3.1, .5], [-1, .25, .7], qTop(3, -.3));
    light({ p: [6, 11, 9], at: [0, 0, 1.5], I: 7 * fl(t) * (t > hit ? 1 + .6 * Math.exp(-(t - hit) * 5) : 1), ang: .55, d: .26, e: .2, r: 1.2, rp: [-10, 7, -8], rc: RC.diplomats });
    const k = lin(t, a, z); return shoot(t, { p: [lerp(-7.4, -6.8, k), lerp(3.0, 3.4, k), lerp(6.0, 5.6, k)], at: [lerp(.2, -.5, k), .4 + shake(t, hit, .07), 1.2], f: 31, ap: .1, focus: [lerp(.8, -2, k), .5, 1.5], hand: .025, vig: .9 }); });
  S('dip-treaty', A('fin1') - 1.85, (t, a, z) => { reset(); const t0 = a + .45, st = (W('dip4', 'and you win') + .15 - t0 - .5) / 5;
    w.PROPS.forEach((n, i) => { const s = t0 + i * st, k = soft(t, s, s + .5); pose(K('p' + i, 'prop-' + n, 'treaty-' + n), { x: (i - 2.5) * 2.78 + (hash(i) - .5) * .06, z: (hash(i + 3) - .5) * .1, y: TH2 + 1.35 * Math.sin(PI * k), yaw: (hash(i + 8) - .5) * .05, flip: PI * k, b: .14 * Math.sin(PI * k) }); });
    const g = soft(t, a + .3, t0 + st * 5), r = io(t, t0 + st * 4, z - .3), x = lerp(lerp(-7.9, 4.6, g), 0, r); light({ p: [x - 7, 13, -6], at: [x, 0, 0], I: 6.6 * fl(t), ang: lerp(.4, .62, r), d: .42, e: .28, r: .8, rp: [x + 9, 7, -10], rc: RC.diplomats });
    return shoot(t, { p: [x + .2 * (1 - r), lerp(5.4, 10.6, r), lerp(6.4, 11.4, r)], at: [x, .15, lerp(-.1, -.1, r)], f: lerp(30, 35, r), ap: lerp(.09, .05, r), focus: [x, .1, .1], hand: .02, fade: cutOut(t, z) }); });

  // ======== Financiers: buying the battlefield ========
  hero('financiers', E('fin1') + .25);
  const TRE = [['card-supplies', 1], ['card-capital-gains', 3], ['card-speculation', 1]]; // values checked in validate.mjs
  S('fin-treasury', W('fin2', 'and spend') - .05, (t, a, z) => { reset(); pose(K('ledger'), { x: 10.35, z: 13.4, yaw: .03 }); let v = 3; TRE.forEach(([n, val], i) => { const s = a + .15 + i * .5, k = out(t, s, s + .55); if (k > 0) pose(K('tre' + i, n), { x: 7.65 + i * 2.7, z: lerp(15, 7.0, k), y: TH2 + 2.2 * (1 - k) * k * 2 + .002, yaw: lerp(.5, (hash(i) - .5) * .06, k), b: .15 * (1 - k) }); v += val * io(t, s + .4, s + .8); });
    tracker('financiers', 0, 'capital', v, 7.65, 13.4); light({ p: [3, 14, 3], at: [9.6, 0, 10], I: 6.6 * fl(t), ang: .5, d: .42, e: .28, r: 1, rp: [18, 7, 2], rc: RC.financiers, S: 12 });
    const k = soft(t, a, z); return shoot(t, { p: [lerp(13.2, 11.0, k), lerp(8.6, 10.2, k), lerp(20.4, 19.2, k)], at: [lerp(9.9, 9.6, k), 0, lerp(10.3, 10.9, k)], f: 33, ap: .07, focus: [9.4, 0, 10.5], hand: .02 }); });
  const finSet = (t, times) => { reset(); tokens('financiers', 'military'); decks(); column(GROUND.financiers); pawn(c.red, PX, Z(1)); pawn(c.blue, PX, Z(4)); times.forEach((s, i) => { const k = out(t, s, s + .55); if (k > 0) pose(K('deed' + i, 'deed', 'back-financiers'), { x: lerp(8.5, 3.95, k), z: lerp(Z(i) + 4, Z(i), k), y: TH2 + 1.1 * (1 - k) * k * 3, yaw: PI / 2 + lerp(-.8, (hash(i + 2) - .5) * .05, k), b: .16 * (1 - k) }); }); };
  S('fin-deeds', E('fin2') + .35, (t, a, z) => { const s = W('fin2', 'Deeds'); finSet(t, [a + .45, a + 1.35, a + 2.2, 1e9, 1e9, 1e9]); light({ p: [-7, 14, 9], at: [2, 0, 4], I: 6.8 * fl(t), ang: .55, d: .4, e: .27, r: .9, rp: [13, 7, -8], rc: RC.financiers });
    const k = soft(t, a - .2, z); return shoot(t, { p: [lerp(7.6, 6.4, k), lerp(5.2, 6.0, k), lerp(13.4, 10.6, k)], at: [lerp(2.5, 2.3, k), 0, lerp(5.8, 3.3, k)], f: 32, ap: .09, focus: [3.2, .1, lerp(6.8, 3.4, k)], hand: .02 }); });
  S('fin-own', A('int1') - 1.8, (t, a, z) => { const last = W('fin3', 'and you win') - .35; finSet(t, [-9, -9, -9, a + .3, a + .95, last]); const k = io(t, a + .1, z - .6); light({ p: [-10, 17, -3], at: [1, 0, -1], I: 7 * fl(t) * (1 + .3 * Math.exp(-Math.pow((t - last - .7) * 2, 2))), ang: .6, d: .42, e: .28, r: .7, rp: [13, 7, -12], rc: RC.financiers });
    return shoot(t, { p: [lerp(7.2, 5.0, k), lerp(5.6, 16.6, k), lerp(2.8, 16.2, k)], at: [lerp(2.2, 1.1, k), 0, lerp(-3.6, 1.0, k)], f: 34, ap: lerp(.09, .06, k), focus: [2.5, .1, lerp(-3.0, 0, k)], hand: .02, fade: cutOut(t, z) }); });

  // ======== Intelligence: hidden Missions, hidden cards turned over ========
  hero('intelligence', E('int1') + .25);
  const intel = (p, v, x = 7.65, z = 13.4) => { pose(K('trk-progress'), { x, z }); const a = expose('progress', p); pose(K('trk-intel'), { x: x + .01, z: z - a, y: TH2 + TH + .004 }); pose(L.intelligence[1], { x: x + .02, z: z - a - expose('intel', v), y: TH2 + 2 * TH + .008 }); };
  const shade = (t, o) => light({ I: 6.2 * fl(t), d: .16, e: .15, r: 1.4, rc: RC.intelligence, bg: .12, ...o });
  S('int-mission', E('int2') + .35, (t, a, z) => { reset(); const k0 = out(t, a + .15, a + .85), rv = W('int2', 'and the more') + .25, k = soft(t, rv, rv + .5), g = io(t, rv + .55, rv + 1.05), h = io(t, rv + 1.05, rv + 1.75); // Mission completed: Operation Progress +1, then Intel equal to its value (2)
    pose(K('mission', 'card-spies'), { x: 10.75, z: lerp(19, 12.6, k0), y: TH2 + 1.2 * (1 - k0) * k0 + 1.35 * Math.sin(PI * k), yaw: lerp(-.5, -.04, k0), flip: PI * (1 - k), b: .14 * Math.sin(PI * k) + .1 * (1 - k0) });
    intel(1 + g, 1 + 2 * h); const j = soft(t, a, z); shade(t, { p: [12, 9, 4], at: [9.2, 0, 12.4], ang: .42, rp: [1, 6, 4], S: 10 });
    return shoot(t, { p: [lerp(12.6, 10.0, j), lerp(4.0, 6.6, j), lerp(18.6, 18.9, j)], at: [lerp(10.0, 9.15, j), 0, lerp(12.8, 12.1, j)], f: 31, ap: .08, focus: [lerp(10.7, 9, j), 0, 13], hand: .02, vig: .95 }); });
  S('int-uncover', E('int3') + .4, (t, a, z) => { reset(); tokens('intelligence', 'financiers'); column(['refuge', 'ruined-storehouse', 'field-hospital', 'smuggler-s-run', 'king-s-road', 'arena-no-quarter']); const rv = W('int3', 'uncover') + .1, k = soft(t, rv, rv + .5), gone = W('int3', 'disrupt') + .1, q = inn(t, gone, gone + .7);
    // Surveillance turns over the opponent's face-down Gambit; Interference sends it back to its owner's Hand
    pose(K('theirG', 'card-compound-interest'), { x: lerp(-15.95, -11, q), z: lerp(-2.15, -13, q), y: TH2 + 1.35 * Math.sin(PI * k) + 1.2 * q, yaw: PI + .04 + .5 * q, flip: PI * (1 - k), b: .14 * Math.sin(PI * k) + .12 * q }); pose(K('mineG', 'card-assassins'), { x: -15.95, z: 2.15, yaw: -.04, flip: PI });
    const j = soft(t, a, z); shade(t, { p: [-22, 9, -5], at: [-15.5, 0, -.6], ang: .4, rp: [-6, 6, -10] });
    return shoot(t, { p: [lerp(-12.6, -14.2, j), lerp(3.4, 4.9, j), lerp(6.0, 5.4, j)], at: [-15.6, .1, lerp(-.5, -1.2, j)], f: 32, ap: .1, focus: [-15.8, .2, lerp(-.4, -1.6, j)], hand: .02, roll: -.02, vig: .95 }); });
  S('int-special', A('mys1') - 1.75, (t, a, z) => { reset(); const k0 = out(t, a + .2, a + .95), rv = W('int4', 'and win') - .1, k = soft(t, rv, rv + .6), pay = io(t, rv + .5, rv + 1.1); // Special Operation: Assassins (value 4) costs 6 − 4 = 2 Intel
    pose(K('special', 'card-assassins'), { x: 10.75, z: lerp(19, 12.6, k0), y: TH2 + 1.2 * (1 - k0) * k0 + 1.5 * Math.sin(PI * k), yaw: lerp(.5, .04, k0), flip: PI * (1 - k), b: .14 * Math.sin(PI * k) + .1 * (1 - k0) }); intel(4, 5 - 2 * pay);
    const j = soft(t, a, z); shade(t, { p: [13, 8, 6], at: [10.2, 0, 12.6], ang: lerp(.3, .42, k), I: lerp(3.6, 7.8, k) * fl(t), rp: [2, 6, 2], S: 10 });
    return shoot(t, { p: [lerp(8.4, 10.2, j), lerp(5.8, 4.3, j), lerp(18.6, 18.0, j)], at: [lerp(9.6, 10.4, j), 0, 12.5], f: lerp(31, 28, j), ap: .09, focus: [10.6, .1, 13], hand: .02, vig: 1, fade: cutOut(t, z) }); });

  // ======== Mystics: sacrifice, Rites, Ritual ========
  hero('mystics', W('mys1', 'from sacrifice') - .1);
  S('mys-sacrifice', E('mys1') + .35, (t, a, z) => { reset(); pile('gy', 4, 18.7, 15.1, 0, ['card-fate-s-toll', 'card-grave-ward', 'card-dark-omens'], false, .07); const k = inn(t, a + .1, a + .75); pose(K('sac', 'card-necromancy'), { x: lerp(14.5, 18.7, k), z: lerp(20, 15.1, k), y: TH2 + 4 * TH + 2.0 * (1 - k), yaw: lerp(-.6, .06, k), flip: 0, b: .16 * (1 - k) });
    light({ p: [22, 9, 9], at: [18.6, 0, 15], I: 6.6 * fl(t), ang: .34, d: .2, e: .18, r: 1.4, rp: [11, 6, 8], rc: RC.mystics, S: 10 }); const j = lin(t, a, z); return shoot(t, { p: [lerp(16.6, 17.2, j), lerp(4.6, 4.0, j), 20.6], at: [18.5, .1 + shake(t, a + .75, .05), 15.1], f: 31, ap: .1, focus: [18.6, .1, 15.6], hand: .02, vig: 1 }); });
  const RX = i => -3 + 3 * i, RT = ['blood', 'consecration', 'equivalence'];
  const rite = (i, t, s, x, z) => { const k = soft(t, s, s + .55); pose(K('rite-' + RT[i], 'rite-' + RT[i], 'done-' + RT[i]), { x, z, y: TH2 + .004 * i + 1.4 * Math.sin(PI * k), yaw: (hash(i + 4) - .5) * .05, flip: PI * k, b: .15 * Math.sin(PI * k) }); };
  const vio = (t, o) => light({ I: 6.5 * fl(t), ang: .5, d: .26, e: .22, r: 1.5, rc: RC.mystics, ...o });
  S('mys-rites', E('mys2') + .3, (t, a, z) => { reset(); const ch = W('mys2', 'three Rites') - .15, k = io(t, ch, ch + .9); w.RITES.forEach((n, i) => { const j = RT.indexOf(n), x0 = (i - 2.5) * 2.75; if (j < 0) pose(K('rite-' + n, 'rite-' + n, 'done-' + n), { x: x0, z: -.9 - 11 * inn(t, ch + .1, ch + 1.1), yaw: (hash(i) - .5) * .05 }); });
    RT.forEach((n, j) => { const x0 = (w.RITES.indexOf(n) - 2.5) * 2.75; rite(j, t, j ? 1e9 : W('mys2', 'you complete'), lerp(x0, RX(j), k), lerp(-.9, .9, k)); }); const f = io(t, W('mys2', 'you complete') - 1, W('mys2', 'you complete') + .4);
    vio(t, { p: [-8, 11, -6], at: [0, 0, 0], rp: [10, 6, -9] }); return shoot(t, { p: [lerp(1.6, -2.4, f), lerp(9.6, 6.2, f), lerp(10.2, 8.2, f)], at: [lerp(0, -.55, f), .1, lerp(-.3, .7, f)], f: 34, ap: .08, focus: [lerp(0, -2.4, f), .1, .9], hand: .02, vig: .9 }); });
  const ARC = ['card-dark-omens', 'card-fate-s-toll', 'card-grave-ward'], ritual = (t, s, y = 0) => { ARC.forEach((n, i) => { const k = out(t, s + .55 + i * .28, s + 1.15 + i * .28); if (k > 0) pose(K('bound' + i, n), { x: lerp((i - 1) * 7, (i - 1) * 1.5, k), z: lerp(11, 5.9 + Math.abs(i - 1) * -.12, k), y: TH2 + .006 * i + 1.2 * (1 - k) * k, yaw: lerp((i - 1) * -.8, (i - 1) * -.16, k), b: .1 * (1 - k) }); }); const k = out(t, s, s + .7); if (k > 0) pose(K('ritual', 'ritual', 'ritual-back'), { x: 0, z: lerp(11, 4.75, k), y: TH2 + .09 + 1.6 * (1 - k), yaw: lerp(.5, 0, k), b: .14 * (1 - k) }); };
  S('mys-ritual', E('mys3') + .4, (t, a, z) => { reset(); rite(0, t, -9, RX(0), .9); rite(1, t, a + .25, RX(1), .9); rite(2, t, a + .8, RX(2), .9); const s = W('mys3', 'and you can') - .1; ritual(t, s); const k = io(t, s - .5, z - .3);
    vio(t, { p: [7, 11, -5], at: [0, 0, 2.5], rp: [-10, 6, -7], r: 1.5 + k }); return shoot(t, { p: [lerp(3.6, .4, k), lerp(6.6, 10.8, k), lerp(8.6, 14.0, k)], at: [lerp(1.3, 0, k), .1, lerp(.7, 3.5, k)], f: 33, ap: .07, focus: [0, .1, lerp(1, 4, k)], hand: .02, vig: .95 }); });
  S('mys-ascend', A('inq1') - 1.75, (t, a, z) => { reset(); tokens('mystics', 'inquisition'); decks(); column(GROUND.mystics); const m = a + .55, hit = m + .42, won = W('mys4', 'and you win'); const [rz, ry] = walk(t, Z(2), [[m, Z(3) + .6]]); pawn(c.red, PX, rz, ry, t > hit ? -.12 * Math.exp(-(t - hit) * 6) : 0); const [bz, by] = walk(t, Z(3) - .58, [[won - .45, Z(4)]], .6); pawn(c.blue, PX, bz, by, t > hit ? -.14 * Math.exp(-(t - hit) * 5) : 0);
    dieAt(c.dieR, t, hit + .15, hit + 1.25, [-9, 5.5], [-3.1, -.3], [1, .3, .9], qTop(5, .45)); dieAt(c.dieB, t, hit + .25, hit + 1.35, [-8, -8], [-3.3, -2.2], [-1, .25, .7], qTop(4, -.3));
    const gl = soft(t, won - .3, won + .6); vio(t, { p: [-7, 12, 7], at: [0, 0, -1], r: 1.5 + 2.2 * gl, rp: [10, 6, -12], I: 6.8 * fl(t) * (1 + (t > hit ? .6 * Math.exp(-(t - hit) * 6) : 0)) }); const k = soft(t, a, z); return shoot(t, { p: [lerp(5.8, 3.4, k), lerp(2.4, 3.6, k), lerp(5.4, 5.0, k)], at: [lerp(.5, .2, k), .5 + shake(t, hit, .08), lerp(-.9, -1.9, k)], f: 31, ap: .1, focus: [lerp(PX, .6, k), .6, -1], hand: .02, vig: .9, bloom: .55 + .35 * gl, fade: cutOut(t, z, .4) }); });

  // ======== Inquisition: nothing left to draw ========
  hero('inquisition', E('inq1') + .35);
  const ign = (t, o) => light({ I: 6.6 * fl(t), ang: .46, d: .24, e: .2, r: 1.4, rc: RC.inquisition, ...o });
  const lostFace = ['card-dark-omens', 'card-fate-s-toll', 'card-grave-ward'], BX = [-15.95, -12.4, -11.4];
  S('inq-cards', W('inq2', 'go to') + .05, (t, a, z) => { reset(); lostFace.slice(0, 2).forEach((n, i) => { const k = soft(t, a + .35 + i * .25, a + .8 + i * .25), q = inn(t, z - .55 + i * .1, z + .25 + i * .1); pose(K('lost' + i, n), { x: BX[i] + 7 * q, z: -2.15 - 3 * q, y: TH2 + 1.3 * Math.sin(PI * k) + 1.4 * q, yaw: PI + (i ? -.05 : .05) - .4 * q, flip: PI * (1 - k), b: .14 * Math.sin(PI * k) + .12 * q }); }); pose(K('myG', 'card-accusation'), { x: -15.95, z: 2.15, yaw: .03 });
    ign(t, { p: [-20, 11, -6], at: [-14, 0, -1], rp: [-5, 6, -9] }); const k = soft(t, a, z); return shoot(t, { p: [lerp(-11.0, -12.4, k), lerp(4.2, 5.4, k), lerp(5.2, 5.0, k)], at: [-14.3, .1, lerp(-.8, -1.5, k)], f: 33, ap: .09, focus: [-14.2, .2, -1.6], hand: .02, vig: .95 }); });
  const grave = (n, key = 'gn') => pile(key, n, 18.7, -15.1, PI, ['card-dark-omens', 'card-spirit', 'card-fate-s-toll', 'card-grave-ward', 'card-necromancy', 'card-supplies'].filter(f => w.kit.tx[f]), false, .06);
  S('inq-grave', E('inq2') + .3, (t, a, z) => { reset(); grave(9); lostFace.slice(0, 2).forEach((n, i) => { const k = inn(t, a + .05 + i * .5, a + .7 + i * .5); if (k <= 0) return; pose(K('lost' + i, n), { x: lerp(11, 18.7, k), z: lerp(-10, -15.1, k), y: TH2 + (9 + i) * TH + 2 * (1 - k), yaw: PI + lerp(.7, (i ? -.06 : .05), k), b: .16 * (1 - k) }); });
    ign(t, { p: [23, 10, -17], at: [18.5, 0, -15], ang: .36, rp: [10, 6, -20], S: 10 }); const k = lin(t, a, z); return shoot(t, { p: [lerp(13.8, 14.6, k), lerp(3.8, 3.2, k), lerp(-10.6, -11.2, k)], at: [18.5, .25 + shake(t, a + .7, .05) + shake(t, a + 1.2, .05), -15], f: 31, ap: .1, focus: [18.2, .2, -14.6], hand: .02, vig: 1 }); });
  S('inq-conviction', E('inq3') + .4, (t, a, z) => { reset(); const g = W('inq3', 'Conviction') - .3, sp = W('inq3', 'and you spend') + .25, v = 2 * io(t, g, g + .8) - io(t, sp, sp + .6), pg = W('inq3', 'Purge') - .1; tracker('inquisition', 0, 'conviction', v, 7.65, 13.4); // two cards lost: 2 Conviction; a 1-Conviction Purge
    // the Purge itself: the top of the opponent's Discard Pile goes to their Graveyard
    const q = io(t, pg - .5, pg); if (q < .5) { ign(t, { p: [1, 11, 8], at: [7.6, 0, 13], rp: [15, 7, 3], S: 10 }); const k = soft(t, a, pg); return shoot(t, { p: [lerp(6.2, 7.2, k), lerp(5.0, 5.9, k), lerp(19.0, 18.5, k)], at: [7.65, 0, 13.1], f: 30, ap: .07, focus: [7.65, 0, 14.2], hand: .015, roll: -.012, vig: .9 }); }
    reset(); decks(0, 6); pile('disc', 3, 1.6, -14.25, PI, ['card-dark-omens', 'card-supplies', 'card-grave-ward'], false, .05); const u = inn(t, pg + .15, pg + .85); pose(K('purged', 'card-necromancy'), { x: lerp(1.6, 12, u), z: lerp(-14.25, -15, u), y: TH2 + 3 * TH + 1.6 * soft(u, 0, .4), yaw: PI + .5 * u, b: .14 * u });
    ign(t, { p: [-5, 11, -18], at: [1, 0, -14], rp: [10, 6, -20], S: 12 }); const k = lin(t, pg - .25, z); return shoot(t, { p: [lerp(-2.6, -1.8, k), lerp(4.6, 5.0, k), lerp(-7.8, -8.2, k)], at: [lerp(.9, 1.6, k), .2, -14.2], f: 32, ap: .09, focus: [1.4, .2, -13.9], hand: .02, vig: .95 }); });
  S('inq-empty', A('end1') - 1.7, (t, a, z) => { reset(); const n = 4, t0 = a + .1, left = i => inn(t, t0 + (n - 1 - i) * .38, t0 + (n - 1 - i) * .38 + .5); grave(26); for (let i = 0; i < n; i++) { const k = left(i); if (k < 1) pose(K('dn' + i, 'card-supplies'), { x: -1.6, z: lerp(-14.25, -21, k), y: TH2 + i * TH + 1.1 * soft(k, 0, .5), yaw: PI, flip: PI, b: .12 * k }); }
    const k = io(t, a + 1.05, z - 1.3); ign(t, { p: [lerp(-4, 14, k), 12, -19], at: [lerp(0, 16, k), 0, -14.5], ang: .42, rp: [lerp(8, 26, k), 6, -22], S: 22 });
    return shoot(t, { p: [lerp(-3.4, 11.6, k), lerp(4.6, 4.4, k), lerp(-8.0, -8.0, k)], at: [lerp(-.6, 18.2, k), .15, lerp(-14.2, -14.9, k)], f: 31, ap: .09, focus: [lerp(-1, 18, k), .2, -14.3], hand: .02, vig: 1, fade: cutOut(t, z, .4) }); });

  // ======== Close: twelve Leaders, one choice ========
  const twelve = (t, skip) => FACTIONS.forEach((f, i) => L[f].forEach((m, j) => { if (m !== skip) pose(m, { x: -7.5 + 3 * i, z: j ? 1.95 : -1.95, yaw: (hash(i * 2 + j) - .5) * .05 }); }));
  const CH = () => L.diplomats[1];
  S('twelve', W('end2', 'one you want') - .35, (t, a, z) => { reset(); twelve(t); const k = soft(t, a - .3, z + .4), x = lerp(-6.5, 3.2, k); light({ p: [x - 8, 16, -7], at: [x * .6, 0, 0], I: 6.8 * fl(t), ang: .55, d: .5, e: .31, r: .5 });
    return shoot(t, { p: [lerp(-8.6, 1.4, k), lerp(4.2, 13.4, k), lerp(8.8, 12.2, k)], at: [lerp(-4.6, .2, k), 0, lerp(.6, .2, k)], f: 33, ap: lerp(.13, .06, k), focus: [lerp(-5.4, .2, k), 0, lerp(1.6, .6, k)], hand: .02, fade: cutIn(t, a, .4) }); });
  S('your-seat', script.duration, (t, a, z) => { reset(); tokens('diplomats', 'inquisition'); decks(); column(GROUND.diplomats.slice(0, 3).concat(['garrison', 'training-grounds', 'high-ground'])); pawn(c.red, PX, Z(0)); pawn(c.blue, PX, Z(5)); pose(L.inquisition[1], { x: 7.65, z: -13.4, yaw: PI });
    const k0 = io(t, a + .1, a + 1.5), ld = a + 1.5; pose(CH(), { x: lerp(2.5, 7.65, k0), z: lerp(20.5, 13.4, k0), y: TH2 + 3.4 * (1 - k0) + .5 * arc(k0), yaw: lerp(-.25, 0, k0), pitch: lerp(.55, 0, k0), b: .05 * (1 - k0) });
    light({ p: [-9, 17, 16], at: [2, 0, 6], I: 7 * fl(t), ang: .62, d: .36, e: .25, r: .8, rp: [9, 7, -22], S: 20, bg: .24 });
    const k = io(t, a, E('end2') + .9), r = io(t, E('end2') - .3, E('end2') + 1.1), e1 = E('end2') + .25; return shoot(t, { p: [lerp(6.6, .6, k), lerp(7.6, 11.4, k), lerp(25.5, 30.5, k)], at: [lerp(5.2, 0, k), lerp(.4, lerp(0, 1.6, r), k) + shake(t, ld, .03), lerp(13.8, 8.0, k)], f: 34, ap: lerp(.12, .28, r), focus: mix3([6, .4, 14.5], [0, 0, 20], r), hand: .025, dim: .45 * r, fade: cutIn(t, a, .2) * (1 - soft(t, z - 1.2, z - .2)), ov: w.wordmark, ovR: [.25, .52, .5, .5 * 515 / 1950 * 16 / 9], ovA: soft(t, e1, e1 + .55), ovWipe: lerp(-.1, 1.25, io(t, e1, e1 + 1.5)) }); });
  return shots;
}
