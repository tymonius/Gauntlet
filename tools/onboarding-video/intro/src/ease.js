export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const mix3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const u = (t, a, b) => clamp((t - a) / (b - a));
export const lin = u;
export const io = (t, a, b) => { const x = u(t, a, b); return x * x * x * (x * (x * 6 - 15) + 10); };
export const soft = (t, a, b) => { const x = u(t, a, b); return x * x * (3 - 2 * x); };
export const out = (t, a, b) => 1 - Math.pow(1 - u(t, a, b), 3);
export const inn = (t, a, b) => Math.pow(u(t, a, b), 2.4);
export const arc = x => 4 * x * (1 - x);
export const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const wob = (t, s) => Math.sin(t * 1.3 + s) * .5 + Math.sin(t * .71 + s * 2.1) * .35 + Math.sin(t * 2.3 + s * .7) * .15;
// smooth path through [time, [..values]] keys (monotone eased between, Catmull-Rom tangents)
export function path(t, keys) {
  if (t <= keys[0][0]) return keys[0][1]; const n = keys.length; if (t >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 0; while (t > keys[i + 1][0]) i++;
  const [t0, p0] = keys[i], [t1, p1] = keys[i + 1], h = t1 - t0, s = (t - t0) / h;
  const tan = (k, d) => { if (k === 0 || k === n - 1) return 0; return (keys[k + 1][1][d] - keys[k - 1][1][d]) / (keys[k + 1][0] - keys[k - 1][0]); };
  return p0.map((v, d) => { const m0 = tan(i, d) * h, m1 = tan(i + 1, d) * h, s2 = s * s, s3 = s2 * s; return (2 * s3 - 3 * s2 + 1) * v + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * p1[d] + (s3 - s2) * m1; });
}
