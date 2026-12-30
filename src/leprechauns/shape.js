// The true shape of things, for water and for the end of your gun. Every triangle that is drawn is sorted along a curve through space, four to a box and
// two boxes to a bigger box, so that a drop finds what it hits (the edge of a screen, a mug, the gap under a desk) in a few millionths of a second.
import { V3 } from '../engine/core.js';
const spread = v => { v = (v | v << 16) & 0x030000FF; v = (v | v << 8) & 0x0300F00F; v = (v | v << 4) & 0x030C30C3; return (v | v << 2) & 0x09249249; };
class Tree {
  constructor(P, I, M, L) {
    const n = this.n = L.length, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], C = new Float32Array(n * 3); for (let k = 0; k < n; k++) for (let a = 0; a < 3; a++) { const i = L[k] * 3, c = C[k * 3 + a] = (P[I[i] * 3 + a] + P[I[i + 1] * 3 + a] + P[I[i + 2] * 3 + a]) / 3; if (c < lo[a]) lo[a] = c; if (c > hi[a]) hi[a] = c; }
    const s = lo.map((l, a) => 1023 / Math.max(1e-6, hi[a] - l)), key = new Float64Array(n); for (let k = 0; k < n; k++) key[k] = (spread((C[k * 3] - lo[0]) * s[0] | 0) | spread((C[k * 3 + 1] - lo[1]) * s[1] | 0) << 1 | spread((C[k * 3 + 2] - lo[2]) * s[2] | 0) << 2) * 4194304 + k; key.sort();
    const T = this.T = new Float32Array(n * 9), m = this.m = new Uint8Array(n); let nb = Math.ceil(n / 4), b = new Float32Array(nb * 6); for (let k = 0; k < nb; k++) b.set([1e9, 1e9, 1e9, -1e9, -1e9, -1e9], k * 6);
    for (let k = 0; k < n; k++) { const t = L[key[k] % 4194304] * 3, o = (k >> 2) * 6; m[k] = M ? M[I[t]] + .5 : 0; for (let v = 0; v < 3; v++) for (let a = 0; a < 3; a++) { const x = T[k * 9 + v * 3 + a] = P[I[t + v] * 3 + a]; if (x < b[o + a]) b[o + a] = x; if (x > b[o + 3 + a]) b[o + 3 + a] = x; } }
    const V = this.V = [b]; while (nb > 1) { const q = Math.ceil(nb / 2), u = new Float32Array(q * 6); for (let k = 0; k < q; k++) { const i = k * 12, j = Math.min(k * 2 + 1, nb - 1) * 6; for (let a = 0; a < 3; a++) { u[k * 6 + a] = Math.min(b[i + a], b[j + a]); u[k * 6 + 3 + a] = Math.max(b[i + 3 + a], b[j + 3 + a]); } } V.push(b = u); nb = q; }
  }
  // the nearest hit before R.t, written into R
  cast(ox, oy, oz, dx, dy, dz, R) {
    if (!this.n) return; const V = this.V, T = this.T, ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9), S = Tree.S; let sp = 0; S[sp++] = (V.length - 1) * 16777216;
    while (sp) { const e = S[--sp], l = Math.floor(e / 16777216), k = e % 16777216, b = V[l], o = k * 6; let a = (b[o] - ox) * ix, c = (b[o + 3] - ox) * ix, n0 = a < c ? a : c, n1 = a < c ? c : a; a = (b[o + 1] - oy) * iy; c = (b[o + 4] - oy) * iy; if (a > c) { const t = a; a = c; c = t; } if (a > n0) n0 = a; if (c < n1) n1 = c; a = (b[o + 2] - oz) * iz; c = (b[o + 5] - oz) * iz; if (a > c) { const t = a; a = c; c = t; } if (a > n0) n0 = a; if (c < n1) n1 = c; if (n1 < 0 || n0 > n1 + 1e-6 || n0 > R.t) continue;
      if (l) { const j = k * 2; S[sp++] = (l - 1) * 16777216 + j; if ((j + 1) * 6 < V[l - 1].length) S[sp++] = (l - 1) * 16777216 + j + 1; continue; }
      for (let i = k * 4, q = Math.min(this.n, i + 4); i < q; i++) { const t = i * 9, ax = T[t], ay = T[t + 1], az = T[t + 2], ux = T[t + 3] - ax, uy = T[t + 4] - ay, uz = T[t + 5] - az, vx = T[t + 6] - ax, vy = T[t + 7] - ay, vz = T[t + 8] - az, px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx, D = ux * px + uy * py + uz * pz; if (D > -1e-12 && D < 1e-12) continue; const f = 1 / D, sx = ox - ax, sy = oy - ay, sz = oz - az, u = (sx * px + sy * py + sz * pz) * f; if (u < 0 || u > 1) continue; const wx = sy * uz - sz * uy, wy = sz * ux - sx * uz, wz = sx * uy - sy * ux, v = (dx * wx + dy * wy + dz * wz) * f; if (v < 0 || u + v > 1) continue; const h = (vx * wx + vy * wy + vz * wz) * f; if (h > 1e-5 && h < R.t) { R.t = h; R.i = i; R.b = this; } } } }
}
Tree.S = new Float64Array(256);
export class Shape {
  constructor(g, skip = 12) { const P = g.attributes.position.array, I = g.index.array, M = g.attributes.aMat?.array, s = [], b = []; for (let t = 0; t < I.length / 3; t++) { const i = I[t * 3] * 3, j = I[t * 3 + 1] * 3, k = I[t * 3 + 2] * 3; if (M && Math.round(M[I[t * 3]]) === skip) continue; let w = 0; for (let a = 0; a < 3; a++) w = Math.max(w, Math.abs(P[i + a] - P[j + a]), Math.abs(P[i + a] - P[k + a]), Math.abs(P[j + a] - P[k + a])); (w > 1.2 ? b : s).push(t); } /* the few very long pieces in a tree of their own */ this.L = [new Tree(P, I, M, s), new Tree(P, I, M, b)]; }
  cast(o, d, R) { for (const t of this.L) t.cast(o.x, o.y, o.z, d.x, d.y, d.z, R); }
}
// what R has found: which way it faces, and what it is made of
export const facing = (R, d) => { const T = R.b.T, t = R.i * 9, n = V3(T[t + 3] - T[t], T[t + 4] - T[t + 1], T[t + 5] - T[t + 2]).cross(V3(T[t + 6] - T[t], T[t + 7] - T[t + 1], T[t + 8] - T[t + 2])).normalize(); return n.dot(d) > 0 ? n.negate() : n; };
// how much water a material drinks: a rug all of it, a screen nothing
export const DRINKS = { 1: 1, 2: .45, 7: .9, 8: 1, 9: .55, 11: 1, 15: .4, 16: .4, 17: 1, 18: .4, 20: 1 };
