// Helmet/hand-held camera operator. Nothing here is a loop: every step has its own length, weight and drift, and the tremor is 1/f noise.
import { V3, clamp, lerp, sstep, hash } from './core.js'; import { Spring } from '../weapons/weapon.js';
const n1 = (x, s) => { const i = Math.floor(x), f = x - i, u = f * f * f * (f * (f * 6 - 15) + 10), a = hash(i, s, 91), b = hash(i + 1, s, 91); return (a + (b - a) * u) * 2 - 1; };
// pink-ish noise: slow wander carries most of the energy, muscle tremor the least
const pink = (t, s) => n1(t * .31, s) + n1(t * .83, s + 1) * .55 + n1(t * 1.9, s + 2) * .26 + n1(t * 4.3, s + 3) * .10 + n1(t * 8.7, s + 4) * .035;
const R = () => Math.random() * 2 - 1;
export class Motion {
  constructor() { this.t = 0; this.u = .4; this.side = 1; this.v = 0; this.env = 0; this.tempo = 1; this.a = 1; this.lat = 1; this.a0 = 1; this.l0 = 1; this.br = 0; this.brRate = .24; this.surge = 1; this.lean = new Spring(26, 7.5); this.turn = new Spring(95, 11); this.hit = new Spring(270, 13.5); this.hitR = new Spring(230, 12); this.jit = new Spring(3100, 21); this.gunR = new Spring(120, 13); this.gunP = new Spring(150, 15); this.px = V3(); this.rx = V3(); this.gp = V3(); this.gr = V3(); this.jello = 0; }
  // centre of mass over one step: sinks as the leg loads, rises over mid-stance, falls into the next heel
  rise(u) { u = ((u % 1) + 1) % 1; return u < .16 ? lerp(-.45, -1, sstep(0, .16, u)) : u < .62 ? lerp(-1, 1, sstep(.16, .62, u)) : lerp(1, -.45, Math.pow((u - .62) / .38, 1.7)); }
  over(u) { return Math.sin(clamp(u) * Math.PI) ** .8; }
  // o: speed, vf/vr forward and side velocity, dyaw/dpitch look rate (rad/s), sprint, crouch, ads 0..1, ground, tired 0..1
  update(dt, o) {
    this.t += dt; const T = this.t; this.v = lerp(this.v, o.ground ? o.speed : 0, 1 - Math.exp(-dt * 9)); const v = this.v, run = sstep(3.4, 5, v), go = clamp(v / 1.5); this.env = lerp(this.env, go, 1 - Math.exp(-dt * (go > this.env ? 7 : 4.2))); let struck = 0;
    if (v > .22) { this.u += dt * v / (.47 + .27 * v) * this.tempo; if (this.u >= 1) { this.u -= 1; this.side = -this.side; this.a0 = this.a; this.l0 = this.lat; this.a = (1 + R() * .24) * (this.side > 0 ? 1.07 : .94); this.lat = 1 + R() * .4; this.tempo = 1 + R() * .085; struck = this.side; const k = this.env * this.a * lerp(.62, 1.5, run) * (1 - .45 * o.ads);
      this.hit.v.y -= .16 * k; this.hit.v.x += this.side * .055 * k; this.hit.v.z += .05 * k; this.hitR.v.x -= (.085 + R() * .035) * k; this.hitR.v.z -= this.side * (.075 + R() * .04) * k; this.hitR.v.y += R() * .06 * k; this.jit.v.x += R() * .30 * k; this.jit.v.y += R() * .16 * k; this.jit.v.z += (.16 + R() * .2) * k; this.jello = Math.max(this.jello, .10 * k); } }
    else this.u = lerp(this.u, .5, 1 - Math.exp(-dt * 2.4)); // stand up over both feet
    this.jello *= Math.exp(-dt * 13); const e = this.env, a = lerp(this.a0, this.a, sstep(0, .3, this.u)), l = lerp(this.l0, this.lat, sstep(0, .3, this.u)), stand = 1 - .72 * o.ads;
    const y = this.rise(this.u) * a, sw = this.over(this.u) * this.side * l; this.surge = 1 - .075 * e * Math.cos((this.u - .1) * 6.283);
    this.brRate = lerp(this.brRate, .22 + .42 * o.tired, 1 - Math.exp(-dt * .5)); this.br += dt * this.brRate * (1 + .25 * n1(T * .4, 77)); const bp = this.br % 1, bw = (bp < .38 ? sstep(0, .38, bp) : 1 - sstep(.38, .92, bp)) * (1 + 2.3 * o.tired);
    this.lean.t.set(-clamp(o.vf / 5) * .020, 0, -o.vr * .009); this.turn.t.set(-o.dpitch * .010, -clamp(o.dyaw * .013, -.05, .05), clamp(o.dyaw * .016, -.06, .06)); for (const s of [this.lean, this.turn, this.hit, this.hitR, this.jit]) s.step(dt);
    const w = lerp(1, 1.65, e) * lerp(1, 1.35, run) * stand, N = (s, f = 1) => pink(T * f * lerp(1, 1.35, e), s);
    this.px.set(sw * lerp(.017, .011, run) * e + N(11) * .0055 * w, y * lerp(.015, .034, run) * e + bw * .0045 + N(21) * .0035 * w, N(31) * .005 * w).add(this.hit.x).multiplyScalar(stand);
    this.rx.set(N(41) * .0075 * w + bw * .0022 - y * .0030 * e * (1 + run) + this.hitR.x.x * stand, N(51) * .0092 * w - sw * .0055 * e * (1 + run), N(61, .8) * .0085 * w - sw * .0075 * e * (1 + .8 * run)).add(this.lean.x).add(this.turn.x).addScaledVector(this.jit.x, stand);
    // the rifle hangs off the shoulders: heavier, later, and not in step with the head
    const lag = this.u - .13, gy = this.rise(lag) * a, gs = this.over(lag < 0 ? 1 + lag : lag) * (lag < 0 ? -this.side : this.side) * l, gk = 1 - .82 * o.ads; this.gunP.t.set(-gs * .0058 * e + N(71) * .0032, -gy * .0052 * e * (1 + run) + N(81) * .0030 - bw * .0022, this.hit.x.y * .25 + N(83) * .002); this.gunR.t.set(gy * .0085 * e * (1 + run) + N(91) * .0085 + bw * .003, gs * .0105 * e + N(101) * .0095, -gs * .014 * e + N(111) * .010); if (struck) { this.gunP.v.y -= .055 * e * (1 + run); this.gunR.v.x -= .11 * e * (1 + R() * .4); this.gunR.v.z += R() * .12 * e; } this.gunP.step(dt); this.gunR.step(dt); this.gp.copy(this.gunP.x).multiplyScalar(gk); this.gr.copy(this.gunR.x).multiplyScalar(gk);
    return struck;
  }
}
// A rider's body on a moving horse. The saddle carries the hips; the spine soaks up part of it and hands the rest to the head a moment later.
const TA = Math.PI * 2, UPY = V3(0, 1, 0), hump = (p, a, b) => { p = ((p % 1) + 1) % 1; const w = ((b - a) % 1 + 1) % 1, q = ((p - a) % 1 + 1) % 1; return q < w ? Math.sin(q / w * Math.PI) ** 2 : 0; };
export class Rider {
  constructor() { this.pos = V3(); this.rot = V3(); this.gp = V3(); this.gr = V3(); this.post = 0; this.lean = 0; this.t = 0; this.hit = new Spring(210, 12); this.hitR = new Spring(170, 11); this.jit = new Spring(2600, 24); this.body = new Spring(38, 9); this.gun = new Spring(105, 10); this.gunR = new Spring(95, 11); this.reset(); }
  reset() { this.v = 0; this.a = 1; this.b = 1; this.a0 = 1; this.p0 = 0; this.w = 0; this.jello = 0; this.air = 0; for (const s of [this.hit, this.hitR, this.jit, this.body, this.gun, this.gunR]) { s.x.set(0, 0, 0); s.v.set(0, 0, 0); s.t.set(0, 0, 0); } }
  // results: pos and rot in the horse's frame (x right, y up, z back), gp/gr for the rifle in the view's frame
  update(dt, h, rel) {
    this.t += dt; const v = Math.abs(h.v), k = clamp(h.mv ?? 1), g = 1 - (h.airK || 0), acc = clamp((h.v - this.v) / Math.max(dt, 1e-3), -6, 6); this.v = h.v; const tr = sstep(2.1, 3.1, v), ca = sstep(4.5, 6, v), gl = sstep(8, 11, v), W = k * (1 - tr) * g * sstep(.1, .9, v), T = tr * (1 - ca) * g, C = ca * (1 - gl) * g, G = gl * g, e = 1 - Math.exp(-dt * 7);
    if (h.ph < this.p0 - .5) { this.a0 = this.a; this.a = 1 + R() * .20; this.b = 1 + R() * .35; } this.p0 = h.ph; const am = lerp(this.a0, this.a, sstep(0, .35, h.ph)), p = h.ph - .05, c1 = f => Math.cos(TA * (p - f)), c2 = f => Math.cos(2 * TA * (p - f));
    // trot: out of the saddle on one diagonal, down on the other
    const post = T * hump(p, .06, .64) * am; this.post = lerp(this.post, post, 1 - Math.exp(-dt * 26)); this.lean = lerp(this.lean, G * 1 + C * .3 + T * .22, e * .5);
    const x = W * .030 * this.b * c1(.12) + T * .010 * c1(.3) + (C + G) * .010 * c1(.9), y = this.post * .105 + W * .015 * c2(.05) + C * (.030 * am * c1(.40)) + G * (.022 * am * c1(.36)) - this.lean * .09, z = -this.post * .055 + W * .016 * c2(.18) + C * .038 * am * c1(.60) + G * .028 * am * c1(.56) - this.lean * .17;
    const rx = W * .013 * c2(.10) + T * (.010 * c2(.22) - this.post * .030) + C * .046 * am * c1(.70) + G * .032 * am * c1(.62), ry = W * .010 * c1(.32) + C * .008 * c1(.2), rz = W * .020 * this.b * c1(.15) + T * .007 * c1(.30) + C * .013 * this.b * c1(.86) + G * .009 * this.b * c1(.90);
    // each hoof that lands is felt, the first after flight hardest
    for (const [n, , s] of h.ev) { if (n === 'hoof') { const j = (W * .22 + T * .75 + C * .62 + G * .55) * clamp(s, .3, 1.4) * (1 + R() * .3); this.hit.v.y -= (.30 - .14 * T) * j; this.hit.v.x += R() * .12 * j; this.hit.v.z -= .10 * j; this.hitR.v.x -= .19 * j; this.hitR.v.z += R() * .17 * j; this.hitR.v.y += R() * .08 * j; this.jit.v.x += R() * .55 * j; this.jit.v.y += R() * .28 * j; this.jit.v.z += R() * .42 * j; this.jello = Math.max(this.jello, .16 * j); } else if (n === 'land') { this.hit.v.y -= 1.9; this.hitR.v.x -= 1.3; this.hitR.v.z += R() * .6; this.jit.v.x += 1.2 * R(); this.jello = .6; } else if (n === 'jump') { this.hit.v.y -= .7; this.hitR.v.x += .35; } }
    this.jello *= Math.exp(-dt * 13); this.w = lerp(this.w, h.w * sstep(.3, 3, v), e); this.air = lerp(this.air, h.air ? 1 : 0, 1 - Math.exp(-dt * 8));
    // pulled back as the horse surges, thrown forward as it stops, folded forward over a jump, leaning into a turn
    this.body.t.set(-this.w * .055 * clamp(v / 6), this.air * .10, acc * .022 - this.air * .15); for (const s of [this.hit, this.hitR, this.jit, this.body]) s.step(dt);
    const n = .4 + .9 * clamp(v / 9), N = (s, q) => pink(this.t * q, s);
    this.pos.set(x + N(211, 1.1) * .008 * n, y + N(221, 1.3) * .006 * n, z).add(this.hit.x).add(this.body.x); this.pos.y = clamp(this.pos.y, -.26, .24);
    this.rot.set(rx + this.body.x.z * .30 + N(231, 1.2) * .009 * n, ry + N(241, 1) * .010 * n, rz - this.body.x.x * -.55 + N(251, 1) * .010 * n).add(this.hitR.x).add(this.jit.x);
    // the rifle hangs from the arms: it floats when the body drops and sinks when it rises
    this.gun.t.set(-x * .35, -(y + this.hit.x.y + (h.bob || 0)) * .16, -z * .12); this.gunR.t.set(-rx * .55 + (h.bob || 0) * .30, -rz * .5, x * 1.1 + rz * .8); this.gun.step(dt); this.gunR.step(dt); this.gp.copy(this.gun.x); this.gr.copy(this.gunR.x);
    this.rot.applyAxisAngle(UPY, -rel); return this;
  }
}
