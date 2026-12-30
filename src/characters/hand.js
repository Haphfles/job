// Anatomical hand. A skeleton with measured bone lengths (adult, hand length 19 cm, breadth 9 cm) is
// placed against an object, the palm is pressed onto it and every joint is solved until the finger
// pads touch its surface. Flesh (thenar, hypothenar, web, finger pads) is then wrapped round the bones.
import { clamp, lerp, sstep } from '../engine/core.js';
import { sdCap, smin, n3 } from '../engine/geo.js';
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]), nrm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const RAD = Math.PI / 180;
// per finger: knuckle (forward, towards thumb, towards back of hand), roll, metacarpal base, phalanx lengths, joint radii (gloved)
const GLOVED = [
  { k: [.0920, .0255, -.0015], roll: 8, b: [.024, .0125, .0005], l: [.0430, .0255, .0165], r: [.0122, .0104, .0094, .0084] },
  { k: [.0935, .0035, .0010], roll: 0, b: [.024, .0035, .0020], l: [.0475, .0295, .0170], r: [.0124, .0106, .0096, .0086] },
  { k: [.0865, -.0170, -.0020], roll: -9, b: [.023, -.0050, .0010], l: [.0440, .0275, .0170], r: [.0118, .0101, .0092, .0082] },
  { k: [.0770, -.0350, -.0080], roll: -20, b: [.021, -.0130, -.0020], l: [.0350, .0200, .0150], r: [.0109, .0091, .0083, .0074] }];
const GTHUMB = { b: [.0230, .0215, -.0085], l: [.0460, .0345, .0195], r: [.0140, .0128, .0116, .0098] };

function digitFK(J0, F, N, q, L, r) { // q = [sideways, bend, bend, bend]; returns joints with the local back direction
  const S = cross(F, N), f0 = nrm(add3(F, S, Math.tan(q[0]))), n0 = N; let a = 0, p = J0; const J = [p], D = []; for (let i = 0; i < L.length; i++) { a += q[i + 1]; const c = Math.cos(a), s = Math.sin(a), d = add3([f0[0] * c, f0[1] * c, f0[2] * c], n0, -s); D.push(add3([n0[0] * c, n0[1] * c, n0[2] * c], f0, s)); p = add3(p, d, L[i]); J.push(p); }
  return { j: J.map((c, i) => [...c, r[i]]), n: J.map((c, i) => nrm(i ? i < D.length ? add3(D[i - 1], D[i]) : D[i - 1] : D[0])), d: D };
}
function descend(q, lim, cost) { let best = cost(q), st = q.map(() => .22); for (let it = 0; it < 90; it++) { let any = false; for (let i = 0; i < q.length; i++) for (const s of [1, -1]) { const o = q[i]; q[i] = clamp(o + s * st[i], lim[i][0], lim[i][1]); const c = cost(q); if (c < best - 1e-9) { best = c; any = true; break; } q[i] = o; } if (!any) { st = st.map(s => s * .6); if (st[0] < .002) break; } } return best; }

// at: wrist centre, F along the metacarpals, N towards the back of the hand, side 1 right / -1 left
export function solveHand({ at, F, N, side, obj, press = .002, curl = null, thumb, index, slide = true, slim = 1 }) {
  const FING = GLOVED.map(g => ({ ...g, r: g.r.map(v => v * slim) })), THUMB = { ...GTHUMB, r: GTHUMB.r.map(v => v * slim) }; // slim below 1: skin without a glove over it
  F = nrm(F); N = nrm(add3(N, F, -dot(N, F))); const R = cross(N, F).map(v => v * side); let W = at.slice();
  const pt = (f, r, n) => [0, 1, 2].map(i => W[i] + F[i] * f + R[i] * r + N[i] * n);
  const flesh = () => [
    ...FING.map(g => [pt(...g.b), pt(...g.k), .0125, .0112]),
    ...FING.map((g, i) => [pt(g.k[0] - .010, g.k[1], g.k[2] - .0055), pt(g.k[0] + .003, g.k[1], g.k[2] - .0050), .0098, .0088]), // pads under the knuckles
    [pt(.016, -.0155, -.0070), pt(.062, -.0315, -.0125), .0150, .0118], // heel of the hand, little-finger side
    [pt(.004, .0085, .0005), pt(.030, .0060, -.0010), .0190, .0165], [pt(.004, -.0085, .0005), pt(.030, -.0060, -.0010), .0185, .0160]];
  const gap = () => { let m = 9; for (const [a, b, ra, rb] of flesh()) for (let i = 0; i <= 6; i++) { const t = i / 6; m = Math.min(m, obj(mix3(a, b, t)) - lerp(ra, rb, t)); } return m; };
  if (obj && slide) for (let i = 0; i < 40; i++) { const g = gap() + press; if (Math.abs(g) < 1e-4) break; W = add3(W, N, -g * .8); }
  const D = FING.map((g, i) => { const ro = g.roll * RAD, Ni = nrm(add3([N[0] * Math.cos(ro), N[1] * Math.cos(ro), N[2] * Math.cos(ro)], R, Math.sin(ro))), J0 = pt(...g.k), pre = curl ? curl[i] : [[-.05, -.01, .03, .07][i] * side, .75, .95, .55];
    const fk = q => digitFK(J0, F, Ni, q, g.l, g.r); if (!obj) return fk(pre);
    const tgt = i === 0 && index, q = tgt ? [0, .45, .7, .35] : pre.slice();
    const lim = [[-.22, .22], tgt ? [-.1, 1.2] : [.05, 1.6], [.05, 1.85], [0, 1.25]];
    descend(q, lim, q => { const h = fk(q); let c = .000004 * ((q[3] - q[2] * .6) ** 2 * 3 + (q[0] - pre[0]) ** 2 * 12 + (q[1] - q[2]) ** 2 * .4); for (let k = 0; k < 3; k++) for (const t of [.35, .7, 1]) { const rr = lerp(g.r[k], g.r[k + 1], t), e = obj(mix3(h.j[k], h.j[k + 1], t)) - rr; c += e < -.0012 ? (e + .0012) ** 2 * 26 : tgt ? 0 : e * e * (k ? 1 : .35); } if (tgt) { const tip = add3(mix3(h.j[2], h.j[3], .7), h.d[2], -g.r[3]); c += len(sub(tip, tgt)) ** 2 * 3; } return c; }); const h = fk(q); h.q = q; return h; });
  // thumb: saddle joint swings the metacarpal, the nail side faces away from the fingers
  const Tb = pt(...THUMB.b), tfk = q => { const f = nrm([0, 1, 2].map(i => F[i] * Math.cos(q[0]) * Math.cos(q[1]) + R[i] * Math.sin(q[0]) * Math.cos(q[1]) - N[i] * Math.sin(q[1]))), up = nrm([0, 1, 2].map(i => R[i] * Math.cos(q[4]) + N[i] * Math.sin(q[4]))), n = nrm(add3(up, f, -dot(up, f))); return digitFK(Tb, f, n, [0, 0, q[2], q[3]], THUMB.l, THUMB.r); };
  const tq = thumb.q ? thumb.q.slice() : [.6, .5, .2, .2, .6]; const roll = tq[4]; if (obj && thumb.to) descend(tq, [[-.45, 1.15], [-.25, 1.15], [-.1, .95], [-.2, 1.2], [-1.5, 1.3]], q => { const h = tfk(q); let c = len(sub(h.j[3], thumb.to)) ** 2 * 1.2 + .000004 * ((q[4] - roll) ** 2 * 6 + (q[3] - .15) ** 2 + (q[2] - .2) ** 2); for (let k = 0; k < 3; k++) for (const t of [.3, .65, 1]) { const e = obj(mix3(h.j[k], h.j[k + 1], t)) - lerp(THUMB.r[k], THUMB.r[k + 1], t); c += e < -.0012 ? (e + .0012) ** 2 * 26 : k > 1 ? e * e * .8 : 0; } return c; });
  const T = tfk(tq); T.th = true; T.q = tq; D.push(T);
  for (const d of D) { d.s = [0]; for (let i = 1; i < d.j.length; i++) d.s.push(d.s[i - 1] + len(sub(d.j[i], d.j[i - 1]))); d.L = d.s[d.s.length - 1]; const c = d.bc = [0, 1, 2].map(i => d.j.reduce((a, j) => a + j[i], 0) / d.j.length); d.br = Math.max(...d.j.map(j => len(sub(j, c)) + j[3])) + .003; }
  const P = flesh(); const t0 = T.j[0], t1 = T.j[1], im = mix3(pt(...FING[0].b), pt(...FING[0].k), .60), tn = T.n[0]; // ball of the thumb and the web beside it
  P.push([add3(mix3(t0, t1, .10), tn, -.0050), add3(mix3(t0, t1, .72), tn, -.0055), .0165, .0130], [mix3(t0, t1, .62), im, .0086, .0082], [mix3(t0, t1, .30), mix3(pt(...FING[0].b), pt(...FING[0].k), .3), .0125, .0115]);
  return { D, P, W, F, N, R, pt };
}
// bare surface distance, shared by the gloves and by the enemies' hands
export const segAt = (d, p, k = .0022) => { let best = 9, o = [9, 0, null, 0, null]; let dd = 9; for (let i = 0; i < d.j.length - 1; i++) { const a = d.j[i], b = d.j[i + 1], e = sub(b, a), h = clamp(dot(sub(p, a), e) / dot(e, e)), c = add3(a, e, h), last = i === d.j.length - 2, r = lerp(a[3], b[3], h) - .0006 * Math.sin(h * Math.PI), v = len(sub(p, c)) - r; dd = i ? smin(dd, v, k) : v;
    if (i || !d.th) { const n = d.n[i + 1], q0 = add3(mix3(a, b, last ? .35 : .30), n, -.0026), q1 = add3(mix3(a, b, last ? .92 : .68), n, -.0024); dd = smin(dd, sdCap(p[0], p[1], p[2], q0, q1, lerp(a[3], b[3], .3) * .84, lerp(a[3], b[3], .8) * .86), .0035); } // soft pad between the creases
    if (v < best) { best = v; o = [0, d.s[i] + (d.s[i + 1] - d.s[i]) * h, c, r, nrm(mix3(d.n[i], d.n[i + 1], h))]; } } o[0] = dd; return o; };
export const reach = (d, p) => len(sub(p, d.bc)) - d.br; // cheap lower bound, skips fingers that cannot matter
export const palmAt = (h, p) => { let v = 9; for (const c of h.P) v = smin(v, sdCap(p[0], p[1], p[2], c[0], c[1], c[2], c[3]), .0095); return v; };
export const handSDF = h => p => { let v = palmAt(h, p); for (const d of h.D) if (reach(d, p) < v + .005) v = smin(v, segAt(d, p)[0], .0042); return v; };
export const handBox = (h, m = .024) => { const mn = [9, 9, 9], mx = [-9, -9, -9]; for (const d of h.D) for (const j of d.j) for (let i = 0; i < 3; i++) { mn[i] = Math.min(mn[i], j[i] - m); mx[i] = Math.max(mx[i], j[i] + m); } for (const c of h.P) for (const q of [c[0], c[1]]) for (let i = 0; i < 3; i++) { mn[i] = Math.min(mn[i], q[i] - m); mx[i] = Math.max(mx[i], q[i] + m); } return [mn, mx]; };
