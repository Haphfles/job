// Bare hands in an Aran jumper. The skeleton is the same solved hand the gloves use, with skin-thin flesh, real nails,
// knuckles, tendons and veins. The jumper is knitted: braids and travelling ribs are geometry, each stitch is evaluated live.
import { V3, clamp, lerp, sstep } from '../engine/core.js';
import { Builder, sdCap, smin, n3 } from '../engine/geo.js';
import { mesh, guard, lower } from '../weapons/viewmodel.js';
import { solveHand, segAt, reach, palmAt, handBox, sub, add3, dot, len, nrm, cross, mix3 } from '../characters/hand.js';
const G2 = (t, s) => Math.exp(-t * t / (s * s)), TAU = Math.PI * 2;

// nail frame: origin at the last joint, along the fingertip, up through the nail
const nailOf = d => { const n = d.j.length, a = d.j[n - 2], b = d.j[n - 1], f = nrm(sub(b, a)), u = nrm(add3(d.n[n - 1], f, -dot(d.n[n - 1], f))), s = cross(f, u), th = d.th; return { b, f, u, s, r0: a[3], r1: b[3], L: len(sub(b, a)), t0: th ? -.0085 : -.0068, t1: (th ? .0062 : .0050) * b[3] / .0084, w: th ? .98 : .92 }; };
const nailR = (N, t) => lerp(N.r1, N.r0, clamp(-t / N.L)) + .00022 - .5 * 9 * Math.max(0, t + .002) ** 2; // plate stays nearly straight while the fingertip rounds away beneath it

function skin(B, hand, fore, long = .085) {
  const D = hand.D, W = hand.W, F = nrm(fore), Nn = hand.N, R = hand.R; for (const d of D) d.nail = nailOf(d);
  const nailAt = (d, p) => { const N = d.nail, q = sub(p, N.b), t = dot(q, N.f), a = Math.atan2(dot(q, N.s), dot(q, N.u)) / N.w, w = (t - N.t0) / (N.t1 - N.t0), hw = w < .38 ? Math.sqrt(Math.max(0, 1 - (1 - w / .38) ** 2)) : 1; return Math.max((Math.abs(a) - hw) * N.w * N.r1, -w * (N.t1 - N.t0)); }; // signed distance to the plate's outline
  const digit = (d, p) => { const q = segAt(d, p), r = nrm(sub(p, q[2])), dn = dot(r, q[4]); let v = q[0], J = 0, tj = 9; const sd = 1 - dn * dn;
    for (let i = 1; i < d.j.length - 1; i++) { const t = q[1] - d.s[i], e = G2(t, .0070); if (Math.abs(t) < Math.abs(tj)) tj = t; J = Math.max(J, e); v -= e * (.0007 * sd + .0006 * sstep(.2, .9, dn)); v += .0010 * G2(t, .0014) * sstep(.05, -.6, dn); const m = (d.s[i] + d.s[i + 1]) / 2; v += .0005 * G2(q[1] - m, .008) * sd; for (const k of [-.0030, 0, .0032]) v += .00030 * G2(t - k - (n3(p[0] * 300, p[1] * 300, p[2] * 300) - .5) * .0012, .0007) * sstep(.3, .9, dn); }
    if (dn > -.2 && q[1] > d.s[d.s.length - 2]) { const o = nailAt(d, p); v += .0007 * sstep(.0004, -.0006, o); v -= .00055 * G2(o - .0011, .0009) * sstep(-.0, .0007, o) * sstep(.6, .2, (q[1] - d.L + .001) / .003); }
    // over the outside of a bend the bone parameter stands still, so wrinkles are measured along the joint's own tangent
    let s = q[1]; for (let i = 1; i < d.j.length - 1; i++) { const T = nrm(add3(nrm(sub(d.j[i], d.j[i - 1])), nrm(sub(d.j[i + 1], d.j[i])))), t = dot(sub(p, d.j[i]), T), k = G2(t, .009) * G2(q[1] - d.s[i], .009); s = lerp(s, d.s[i] + t, k); }
    return [v, q[1], dn, q[3], J, s]; };
  const body = p => { let v = palmAt(hand, p); const q = sub(p, W), t = dot(q, F), e = dot(q, hand.F), n = dot(q, Nn), u = dot(q, R);
    if (t > -.03) for (const s of [-1, 1]) v = smin(v, sdCap(p[0], p[1], p[2], add3(W, R, s * .0082), add3(add3(W, F, long + .01), R, s * .0105), .0168, .0212), .013); // flat oval wrist
    if (v > .012) return [v - .003, t, 0, 0, n, u, e];
    const ul = add3(add3(add3(W, F, .012), R, -.0165), Nn, .0068); v = smin(v, len(sub(p, ul)) - .0082, .009); // head of the ulna
    let J = 0, vein = 0; if (n > .001) { for (const g of [[.0920, .0255], [.0935, .0035], [.0865, -.0170], [.0770, -.0350]]) { const k = Math.exp(-((e - g[0]) ** 2 + (u - g[1]) ** 2) / 7.5e-5); J = Math.max(J, k); v -= .0014 * k; }
      for (const [k, w] of [[.0255, .8], [.0035, 1], [-.0170, .9], [-.034, .6]]) { const x = u - lerp(k * .30, k, clamp(e / .09)); v -= .0011 * w * G2(x, .0022) * sstep(.025, .05, e) * sstep(.092, .072, e); }
      for (const o of [0, 40]) { const w = n3(u * 95 + e * 22 + o + 3, e * 26 + o, 1.5) * .75 + n3(u * 170 + o, e * 60, 4) * .25 - .5; vein = Math.max(vein, G2(w, .045) * sstep(.0, .02, e + .03) * sstep(.080, .066, e)); } v -= .00065 * vein; }
    else { const c1 = Math.abs(e - .060 - u * .35 + .3 * u * u / .03), c2 = Math.abs(Math.hypot(e - .028, u - .020) - .031); v += .0009 * (G2(c1, .0014) + G2(c2, .0014)); for (const k of [-.001, .0045]) v += .0006 * G2(t - k, .0011); }
    return [v, t, J, vein, n, u, e]; };
  const nz = (x, y, z) => (n3(x * 85, y * 85, z * 85) - .5) * .0007;
  const sdf = (x, y, z) => { const p = [x, y, z]; let v = body(p)[0]; for (const d of D) { if (reach(d, p) > v + .005) continue; const q = segAt(d, p)[0]; v = smin(v, q < .006 ? digit(d, p)[0] : q, .0040); } return Math.max(v + nz(x, y, z), dot(sub(p, W), F) - long); };
  const bb = handBox(hand), e = add3(W, F, long + .005); for (let i = 0; i < 3; i++) { bb[0][i] = Math.min(bb[0][i], e[i] - .034); bb[1][i] = Math.max(bb[1][i], e[i] + .034); }
  // per vertex: joint weight, back/palm, blood near the surface (minus: a vein), centimetres along and around
  mesh(B, sdf, bb[0], bb[1], .00125, 30, (x, y, z) => { const p = [x, y, z], b = body(p), w0 = Math.exp(-(b[0] + .001) / .0018); let w = w0, J = b[2] * w0, dn = clamp(b[4] * 90, -1, 1) * w0, bl = (b[2] * .8 - b[3] * .9 + (b[4] < 0 ? .25 : 0)) * w0, s = -b[6] * 100 * w0, a = b[5] * 100 * w0;
    for (const d of D) { if (reach(d, p) > .017) continue; const q = digit(d, p), k = Math.exp(-q[0] / .0018) * (d.th ? sstep(.012, .034, q[1]) : 1); if (k < 1e-4) continue; w += k; J += q[4] * k; dn += q[2] * k; bl += (sstep(d.L - .016, d.L - .002, q[1]) * .95 + q[4] * .45) * k; s += q[5] * 100 * k; a += Math.acos(clamp(q[2], -1, 1)) * q[3] * 100 * k; }
    return [J / w, dn / w, bl / w, s / w, a / w]; });
  // nail plates
  for (const d of D) { const N = d.nail, na = 16, nt = 18, b0 = B.count, P = (a, t, h) => { const g = a * N.w, r = nailR(N, t) + h; return add3(add3(add3(N.b, N.f, t), N.s, Math.sin(g) * r), N.u, Math.cos(g) * r); }; while (B.u.length < b0 * 2) B.u.push(0);
    for (let j = 0; j <= nt; j++) for (let i = 0; i <= na; i++) { const w = Math.pow(j / nt, 1.25), hw = w < .38 ? Math.sqrt(Math.max(.0004, 1 - (1 - w / .38) ** 2)) : 1, a0 = i / na * 2 - 1, a = a0 * hw, t = lerp(N.t0, N.t1 - .0010 * a0 * a0, w), ed = Math.max(Math.abs(a0), w < .15 ? 1 - w / .15 : 0), h = -.0007 * sstep(.84, 1, ed) - (j === nt ? .0006 : 0), p = P(a, t, h), pa = P(a + .02, t, h), pt = P(a, t + .0004, h), n = nrm(cross(sub(pt, p), sub(pa, p))), up = dot(n, N.u) + dot(n, N.s) * Math.sin(a); B.vert(V3(...p), V3(...(up < 0 ? n.map(v => -v) : n)), 31, [d.th ? 1 : 0, 0, 0, lerp(1, .45, sstep(.7, 1, ed))]); B.u.push(a0, w); }
    for (let j = 0; j < nt; j++) for (let i = 0; i < na; i++) { const q = b0 + j * (na + 1) + i; B.i.push(q, q + 1, q + na + 1, q + 1, q + na + 2, q + na + 1); } }
  return { sdf, F };
}

// a woven festival band, sitting loosely on whatever the wrist's shape is
function band(B, hand, S, at) {
  const c = add3(hand.W, S.F, at), X = nrm(add3(hand.R, S.F, -dot(hand.R, S.F))), Y = cross(X, S.F), n = 120, prof = [[-1, 0], [-1, .7], [-.8, 1], [0, 1.12], [.8, 1], [1, .7], [1, 0]], rad = f => { const d = add3([X[0] * Math.cos(f), X[1] * Math.cos(f), X[2] * Math.cos(f)], Y, Math.sin(f)); let r = .010; for (let i = 0; i < 40; i++) { const p = add3(c, d, r), v = S.sdf(...p); if (v > -.0001) break; r += Math.max(.0002, -v * .7); } return r; }, Rr = Array.from({ length: n }, (_, i) => rad(i / n * TAU)); let pv = -1; while (B.u.length < B.count * 2) B.u.push(0);
  for (let i = 0; i <= n; i++) { const f = i / n * TAU, d = add3([X[0] * Math.cos(f), X[1] * Math.cos(f), X[2] * Math.cos(f)], Y, Math.sin(f)); let r = 0; for (let k = -7; k <= 7; k++) r += Rr[(i + k + n) % n] / 15; r = Math.max(r, Rr[i % n]) + .0004; const o = add3(c, S.F, Math.sin(f + 1) * .0026), k = B.count; for (const [s, h] of prof) { const p = add3(add3(o, S.F, s * .0046), d, r + h * .0017), nn = nrm(add3([d[0] * (h > .6 ? 1 : .1), d[1] * (h > .6 ? 1 : .1), d[2] * (h > .6 ? 1 : .1)], S.F, Math.abs(s) > .7 ? s * .8 : 0)); B.vert(V3(...p), V3(...nn), 33, [0, 0, 0, h < .1 ? .3 : 1]); B.u.push(f * r * 100 * 1.0, s); } if (pv >= 0) for (let j = 0; j < prof.length - 1; j++) B.i.push(pv + j, k + j, pv + j + 1, pv + j + 1, k + j, k + j + 1); pv = k; }
}

// ---- jumper sleeve ------------------------------------------------------------------------------
const COLS = 64, ROW = .0043, CUFF = 15;
const bump = (x, w) => Math.sqrt(Math.max(0, 1 - (x / w) ** 2));
function pattern(c, r) { // height of the knitted panels in stitch units; the shader follows the same rule for the stitches
  if (r < CUFF) return Math.pow(.5 + .5 * Math.cos((c - .5) / 4 * TAU), .6) * .95; const q = ((c % 32) + 32) % 32; let h = 0;
  if (q < 16) { const x = q - 8, w = (r - CUFF) * TAU / 20; for (let i = 0; i < 3; i++) { const t = w + i * TAU / 3; h = Math.max(h, bump(x - 3.7 * Math.sin(t), 2.15) * (1.25 + .5 * Math.sin(2 * t))); } }
  else { const x = q - 24, t = Math.abs((((r - CUFF) / 22) % 1) * 2 - 1) * 5.4; h = Math.max(bump(x - t, 1.25), bump(x + t, 1.25)) * .95; for (const e of [-7.4, 7.4]) h = Math.max(h, bump(x - e, .75) * .6); }
  return h * sstep(CUFF, CUFF + 2, r); }
function jumper(B, a, b, r0, r1) {
  const L = len(sub(b, a)), F = nrm(sub(b, a)), X = nrm(cross(F, [0, 1, 0])), Y = cross(X, F), na = COLS * 4, us = []; for (let u = 0, i = 0; u < L; i++) { us.push(u); u += u < .17 ? .00145 : .004; } const lip = [[.014, -.0050], [.006, -.0052], [.0016, -.0042], [.0002, -.0022]], nu = us.length + lip.length, P = new Float32Array(nu * (na + 1) * 3), H = [];
  const at = (j, i) => { const f = i / na * TAU, c = i / 4, u = j < lip.length ? lip[j][0] : us[j - lip.length], r = u / ROW, h = j < lip.length ? pattern(c, 0) * .3 : pattern(c, r), k = sstep(.045, .10, u), x = Math.cos(f), y = Math.sin(f); let R = lerp(r0, r1, clamp(u / L)) + .0055 * sstep(.052, .085, u) + h * .00175 + (j < lip.length ? lip[j][1] + .001 : 0);
    const w = n3(x * 1.3 + 5, y * 1.3, u * 16), w2 = n3(x * 1.8, y * 1.8 + 8, u * 26); R += k * (Math.pow(1 - Math.abs(Math.sin(u * 52 + w * 5 + Math.sin(f + .8) * 1.1)), 1.4) * .0085 * sstep(.25, .62, w2) + (w - .5) * .008) + (w2 - .5) * .0016; H.push(h); return [u, R, x, y]; };
  for (let j = 0; j < nu; j++) for (let i = 0; i <= na; i++) { const [u, R, x, y] = at(j, i), o = (j * (na + 1) + i) * 3; for (let k = 0; k < 3; k++) P[o + k] = a[k] + F[k] * u + X[k] * x * R + Y[k] * y * R / 1.04; }
  const b0 = B.count, g = (j, i) => (clamp(j, 0, nu - 1) * (na + 1) + (i + na) % na) * 3, du = V3(), dv = V3(); while (B.u.length < b0 * 2) B.u.push(0);
  for (let j = 0; j < nu; j++) for (let i = 0; i <= na; i++) { const A = g(j + 1, i), C = g(j - 1, i), D = g(j, i + 1), E = g(j, i - 1), o = (j * (na + 1) + i) * 3; du.set(P[A] - P[C], P[A + 1] - P[C + 1], P[A + 2] - P[C + 2]); dv.set(P[D] - P[E], P[D + 1] - P[E + 1], P[D + 2] - P[E + 2]); const n = V3().crossVectors(du, dv).normalize(), f = i / na * TAU, out = V3(...X).multiplyScalar(Math.cos(f)).addScaledVector(V3(...Y), Math.sin(f)); if (n.dot(out) < 0 && j > 3) n.negate(); if (j < 2) n.copy(out).negate(); const h = H[j * (na + 1) + i], u = j < lip.length ? lip[j][0] : us[j - lip.length]; B.vert(V3(P[o], P[o + 1], P[o + 2]), n, 32, [h, 0, j < lip.length ? 1 : 0, j < 2 ? .25 : clamp(.52 + h * .5, 0, 1)]); B.u.push(i / 4, u / ROW); }
  for (let j = 0; j < nu - 1; j++) for (let i = 0; i < na; i++) { const q = b0 + j * (na + 1) + i; B.i.push(q, q + 1, q + na + 1, q + 1, q + na + 2, q + na + 1); }
}
export function bareLeft() {
  const B = new Builder(), EL = [-.245, -.285, .115], th = 246 * Math.PI / 180, ph = 50 * Math.PI / 180, n = [Math.cos(th), Math.sin(th), 0], t = [-Math.sin(th), Math.cos(th), 0], F = [t[0] * Math.cos(ph), t[1] * Math.cos(ph), -Math.sin(ph)];
  const h = solveHand({ at: add3(add3([0, 0, -.222], n, .048), F, -.070), F, N: n, side: -1, obj: guard, slim: .90, thumb: { to: [-.0375, .0125, -.268], q: [.5, .1, .1, .1, .6] } });
  const f = sub(EL, h.W), S = skin(B, h, f); band(B, h, S, .030); jumper(B, add3(h.W, S.F, .050), EL, .0325, .049); return B.build();
}
export function bareRight() {
  const B = new Builder(), EL = [.12, -.27, .44], ps = 12 * Math.PI / 180, N = [Math.cos(ps), 0, Math.sin(ps)], F = [Math.sin(ps), -.20, -Math.cos(ps)];
  const h = solveHand({ at: [.020, -.058, .188], F, N, side: 1, obj: lower, slim: .90, index: [.002, -.047, .0385], thumb: { to: [-.0240, -.054, .080], q: [.0, 1.0, .2, .3, -1.1] } });
  const S = skin(B, h, sub(EL, h.W)); jumper(B, add3(h.W, S.F, .044), EL, .0325, .050); return B.build();
}

export const BAREDECL = /*glsl*/`
float vv_(vec2 u,float k){ vec2 q=vec2(u.x+u.y,u.x-u.y)*k; q+=.55*vec2(vq(u*k*.45),vq(u*k*.45+19.)); vec2 d=abs(fract(q)-.5); return smoothstep(.5,.24,max(d.x,d.y)); }
float strand(float x,float w){ return sqrt(max(0.,1.-x*x/(w*w))); }
`;
export const BARE = /*glsl*/`if(m==30){ // skin: pale, freckled, blood near the surface over joints and fingertips
  float J=sat(vCol.x),bk=smoothstep(-.10,.45,vCol.y),pl=smoothstep(.0,-.5,vCol.y),bl=vCol.z; vec2 u=vUV; float mot=fbm3(vL*46.),m2=fbm3(vL*140.+7.),f1=1.-smoothstep(.00014,.00050,px);
  float la=mix(1.,vv_(u,11.),f1)*.6+mix(1.,vv_(u*vec2(1.,1.3)+3.,21.),f1*f1)*.4; float x=u.x*5.6+.75*vq(vec2(u.x*1.1,u.y*1.5))+.16*vq(u*vec2(3.,9.)),wr=smoothstep(.26,.02,abs(fract(x)-.5))*smoothstep(.12,.75,J)*bk*smoothstep(.20,.60,vq(vec2(floor(x)*3.1,u.y*1.9))+.15);
  float pr=.5+.5*sin((u.x+.35*vq(u*2.2))*6.2832*19.); vec3 sk=mix(vec3(.505,.325,.235),vec3(.595,.420,.320),mot*.7+m2*.35); float red=sat(max(bl,0.)*.78+(mot-.45)*.80+.16*pl+.18*(1.-occ)); sk*=mix(vec3(1.),vec3(1.08,.72,.66),red); sk=mix(sk,sk*vec3(.78,.93,.97),sat(-bl)*.8*bk);
  float fr=smoothstep(.62,.80,vn3(vL*620.)*.8+.2*vn3(vL*1500.))*smoothstep(.38,.66,fbm3(vL*52.+20.)); sk*=1.-fr*bk*(1.-.6*J)*vec3(.20,.33,.42); sk*=1.-.22*wr*vec3(.6,1.,1.); sk*=mix(1.,.90+.12*la,f1); 
  // fine fair hairs across the back of the hand and the wrist
  float hr=0.; if(px<.0006){ vec2 q=u*vec2(3.4,9.)+vec2(0.,1.4*vq(u*1.3)),i=floor(q); for(int k=-1;k<=1;k++){ vec2 c=i+vec2(0.,float(k)),r=h22(c+7.),p=q-c-vec2(.1+.3*r.x,.5+.5*(r.y-.5)); float l=.35+.45*r.x,t=sat(p.x/l); float d=abs(p.y-t*t*(r.y-.5)*1.1)/9.; hr=max(hr,smoothstep(max(px*90.,.0030),0.,d)*step(0.,p.x)*step(p.x,l)*(1.-t)*step(.35,fract(r.x*7.3))); } hr*=bk*smoothstep(.5,.1,J)*(1.-smoothstep(.00025,.0006,px)); } sk=mix(sk,vec3(.42,.235,.095),hr*.6);
  s.alb=sk; s.rough=mix(.50,.42,la)+.08*(m2-.5); s.spec=.85; s.trans=.24; gSkin=clamp(.22+.62*sat(bl)+.25*pl,.15,1.); s.ao=mix(occ,1.,.12)*mix(1.,.72,wr); float h=.00010*la*(1.-pl*.7)-.00015*wr+.00004*pr*pl*f1+.00005*hr+(m2-.5)*.00030+(vn3(vL*1500.)-.5)*.00006*f1;
  s.N=bumpH(h,gn); s.alb*=mix(vec3(.62,.44,.40),vec3(1.),smoothstep(.10,.80,occ)); }
 else if(m==31){ // nail: pink through the plate, pale half-moon, worn free edge
  float a=vUV.x,w=vUV.y; float rg=vq(vec2(a*34.,w*1.3)),fe=smoothstep(.86,.90,w+.05*a*a+.012*vq(vec2(a*9.,3.))),lu=smoothstep(.05,-.03,length(vec2(a*.75,(w+.04)*1.5))-.40*mix(.8,1.,vCol.x)); vec3 c=mix(vec3(.585,.330,.265),vec3(.650,.420,.350),fbm3(vL*260.)); c=mix(c,vec3(.70,.55,.48),lu*.65); c=mix(c,vec3(.60,.52,.42),fe); c*=1.-.45*smoothstep(.03,.0,abs(w+.05*a*a-.870)); c=mix(c,vec3(.10,.07,.05),.5*smoothstep(.90,1.,abs(a))*step(.2,w));
  s.alb=c*mix(.5,1.,occ); s.rough=.27+.10*rg; s.spec=1.15; s.trans=.22; gSkin=.7; s.ao=mix(.55,1.,occ); s.N=bumpH(.00005*rg,gn); }
 else if(m==32){ // knitting: every stitch is a pair of leaning yarn lobes that follows its cable
  float c=vUV.x,r=vUV.y,hp=vCol.x,q=mod(c,32.),pf=1.; float cc=c,rr=r; bool rib=r<15.; if(rib){ pf=smoothstep(.42,.62,.5+.5*cos((c-.5)*1.5708)); }
  else if(q<16.){ float x=q-8.,w=(r-15.)*.314159,best=-1.; for(int i=0;i<3;i++){ float t=w+float(i)*2.0944,xi=3.7*sin(t),hh=strand(x-xi,2.15)*(1.25+.5*sin(2.*t)); if(hh>best){ best=hh; cc=x-xi+20.+float(i)*7.; rr=r+(x-xi)*.36*cos(t); } } pf=smoothstep(.0,.22,best); }
  else { float x=q-24.,t=abs(fract((r-15.)/22.)*2.-1.)*5.4,d1=x-t,d2=x+t,sg=abs(d1)<abs(d2)?1.:-1.,d=sg>0.?d1:d2; float on=smoothstep(1.35,1.1,abs(d)),ed=smoothstep(.85,.6,abs(abs(x)-7.4)); pf=max(on,ed); if(on>.5) cc=d+.5+40.; float ms=mod(floor(c)+floor(r*.5),2.); if(abs(x)<t-1.) pf=max(pf,ms*.9); }
  float fx=fract(cc)-.5,ax=abs(fx),k=rr+ax*1.25,f=fract(k)-.5,id=h21(vec2(floor(cc),floor(k))); float lobe=sqrt(max(0.,1.-pow(f/.50,2.)))*sqrt(max(0.,1.-pow((ax-.25)/.27,2.)));
  float py=fract(r*1.)-.5,pu=sqrt(max(0.,1.-pow(py/.46,2.)))*(.62+.38*cos((c+.5*mod(floor(r),2.))*6.2832)); float st=mix(pu*.62,lobe,pf),vis=1.-smoothstep(.0009,.0026,px); st=mix(.55,st,vis);
  float ply=.5+.5*sin((f*1.5+ax*3.2)*sign(fx)*6.2832*1.3+id*6.),fib=vn3(vL*vec3(2600.)),fz=fbm3(vL*900.),big=fbm3(vL*21.); float v2=1.-smoothstep(.0002,.0007,px);
  vec3 w0=mix(vec3(.485,.415,.310),vec3(.600,.535,.425),big*.55+id*.45*vis+.12*(fz-.5)); w0*=mix(1.,.86+.24*ply,v2*pf); float fl=smoothstep(.835,.865,vn3(vL*330.+9.)); vec3 fc=fract(id*13.)<.4?vec3(.12,.20,.07):fract(id*13.)<.75?vec3(.34,.15,.045):vec3(.13,.09,.055); w0=mix(w0,fc,fl*.75);
  float cav=mix(.40,1.,smoothstep(.05,.70,st)); s.alb=w0*mix(vec3(.62,.54,.46),vec3(1.),cav)*mix(.62,1.,smoothstep(.2,.85,occ)); float cz=smoothstep(4.,0.,r); s.alb=mix(s.alb,vec3(.17,.135,.095),.34*cz*smoothstep(.40,.62,fbm3(vL*55.+3.)));
  s.rough=.95; s.spec=.45; s.trans=.16; s.ao=occ*cav; float h=st*.00125*vis+(ply-.5)*.00016*v2*pf+(fib-.5)*.00016*v2; s.N=bumpH(h,gn); s.N=normalize(s.N+(vec3(fib,vn3(vL*2600.+5.),vn3(vL*2600.+11.))-.5)*.35*v2+(vec3(fz,vn3(vL*700.+5.),vn3(vL*700.+11.))-.5)*.16); float ri=pow(1.-sat(dot(gn,normalize(uCamPos-vW))),3.); s.alb*=1.+.55*ri; }
 else if(m==33){ // woven band: green, white and orange chevrons
  float x=vUV.x,y=vUV.y; float k=x*5.5+abs(y)*2.2,id=mod(floor(k),12.),f=fract(k)-.5,al=fract(x*5.5-abs(y)*4.4)-.5; float th=sqrt(max(0.,1.-4.*f*f))*sqrt(max(0.,1.-3.2*al*al)); vec3 c=id<4.?vec3(.022,.205,.075):id<8.?vec3(.60,.575,.50):vec3(.62,.205,.022); s.alb=c*(.45+.6*th)*(.85+.3*vn3(vL*900.)); s.rough=.8; s.spec=.6; s.ao=occ*(.5+.5*th); s.N=bumpH(th*.00035,gn); }
 else `;
