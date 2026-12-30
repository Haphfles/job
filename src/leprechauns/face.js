// Water in your face. A hit to the head washes over the whole picture for a moment, and what stays behind hangs there in drops, swells, and runs down.
import { V3, clamp } from '../engine/core.js';
const N = 14, R = () => Math.random() * 2 - 1;
export class Face {
  constructor(ctx) {
    this.c = ctx; this.L = []; this.wash = 0; this.last = -9; this.t = 0; this.u = ctx.fx.post.u;
  }
  hit(P, v, p) {
    const c = Math.cos(P.yaw), s = Math.sin(P.yaw), q = V3().subVectors(p, P.eye), l = q.length() + .01, x = (q.x * c - q.z * s) / l, f = (-q.x * s - q.z * c) / l; if (f < -.25) return; /* from behind it is only cold */ const fresh = this.t - this.last > .7; this.last = this.t; this.wash = Math.min(.82, this.wash + (fresh ? .5 : .06)); const A = innerWidth / innerHeight;
    for (let i = fresh ? 6 : Math.random() < .22 ? 1 : 0; i > 0; i--) this.put(clamp(x * 1.1 + R() * (.35 + .35 * i), -A * .9, A * .9), clamp(.15 + q.y / l * .5 + R() * .55, -.5, .9), .016 + Math.random() ** 3 * (fresh ? .085 : .05)); }
  put(x, y, r) { if (this.L.length >= N) this.L.sort((a, b) => a.r - b.r).shift(); this.L.push({ x, y, y0: y, r, v: 0, t: 0, hold: .15 + Math.random() * 1.1 * (1 - r * 8), w: Math.random() * 9 }); }
  // the player learns to be splashed after this is made, so listen in from the first frame
  listen(P) { const was = P.splash; if (!was || was === this.on) return; P.splash = this.on = (v, u, p) => { was(v, u, p); if (u > .7 && !P.dead) this.hit(P, v, p); }; }
  update(dt) {
    const P = this.c.player; this.listen(P); P.lens = 0; /* no drops that only hang there */ this.t += dt; this.wash = Math.max(0, this.wash - dt * (.9 + this.wash)); const F = this.u.uFace.value; let n = 0;
    for (const d of this.L) { d.t += dt; if (d.t > d.hold) { /* a drop goes in fits and starts, and gets smaller as it leaves itself behind */ const go = Math.max(.08, Math.sin(d.t * 2.3 + d.w) * .6 + .55) * (.22 + d.r * 14); d.v += (go - d.v) * dt * 5; d.y -= d.v * dt; d.x += Math.sin(d.y * 9 + d.w) * d.v * dt * .10; d.r -= dt * (.002 + d.v * .012); } d.y0 += (d.y - d.y0) * dt * .55; if (d.r < .006 || d.y < -1.3) continue; F[n].set(d.x, d.y, d.r * Math.min(1, .35 + d.t * 9), d.y0); this.L[n++] = d; }
    this.L.length = n; this.u.uFaceN.value = n; this.u.uWash.value = this.wash; }
}
