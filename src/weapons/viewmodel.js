// First-person hands, sleeves, watch and optic. Shapes are signed distance fields that also emit
// construction data per vertex (seam distance, panel, position along the finger) for the material.
import * as THREE from 'three';
import { V3, clamp, lerp, sstep } from '../engine/core.js';
import { Builder, M4, surfaceNets, sdCap, smin, n3 } from '../engine/geo.js';
import { rb, prism } from './weapon.js';

import { solveHand, segAt, reach, palmAt, handBox, sub, add3, dot, len, nrm, cross } from '../characters/hand.js';

// skip exact evaluation away from the surface: makes ~1.5 mm meshing affordable at start-up
function banded(sdf, mn, cell) { const q = cell * 4, M = new Map(); return (x, y, z) => { const i = Math.floor((x - mn[0]) / q), j = Math.floor((y - mn[1]) / q), k = Math.floor((z - mn[2]) / q), id = i + 512 * (j + 512 * k); let d = M.get(id); if (d === undefined) M.set(id, d = sdf(mn[0] + (i + .5) * q, mn[1] + (j + .5) * q, mn[2] + (k + .5) * q)); return Math.abs(d) > q * 1.1 + .004 ? d : sdf(x, y, z); }; }
export function mesh(B, sdf, mn, mx, cell, mat, info) {
  const g = surfaceNets(banded(sdf, mn, cell), mn, mx, cell), P = g.attributes.position, N = g.attributes.normal, b0 = B.count; while (B.u.length < b0 * 2) B.u.push(0);
  B.add(g, null, mat); for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = N.getX(i), b = N.getY(i), c = N.getZ(i); let ao = 1; for (const [h, k] of [[.0025, .30], [.006, .38], [.014, .34]]) ao -= k * clamp(1 - sdf(x + a * h, y + b * h, z + c * h) / h); const o = info(x, y, z, [a, b, c]); B.c.splice((b0 + i) * 4, 4, o[0], o[1], o[2], clamp(ao, .08, 1)); B.u.push(o[3], o[4]); }
}

// ---- gloves: fabric details on top of the solved hand ------------------------------------------
function glove(B, hand, fore) {
  const D = hand.D, wrist = hand.W, F = nrm(fore), Nn = hand.N;
  const digit = (d, p) => { const q = segAt(d, p), r = nrm(sub(p, q[2])), dn = dot(r, q[4]); let v = q[0]; // dn: 1 on the back, -1 on the gripping side
    for (let i = d.th ? 1 : 0; i < d.j.length - 1; i++) { const t = q[1] - d.s[i] + (n3(p[0] * 190, p[1] * 190, p[2] * 190) - .5) * .003, e = Math.exp(-t * t / 4.2e-5); v += Math.cos(t * 1500 + n3(p[0] * 120, p[1] * 120, p[2] * 120) * 4) * .00030 * e * (i ? (dn > 0 ? .8 : 1.3) : .5) + (i ? .0011 * Math.exp(-t * t / 5e-6) * sstep(.1, -.6, dn) - .0006 * e * sstep(.3, 1, dn) : 0); } // knuckle tucks, flexion creases
    v += .0004 * -Math.exp(-Math.pow((q[1] - d.L + .013) / .0010, 2)); v += .00070 * -Math.exp(-Math.pow((dn - .08) * q[3] / .0007, 2)); return [v, q[1], dn, q[3], q[2]]; };
  const body = p => { let v = palmAt(hand, p); const t = dot(sub(p, wrist), F), wr = clamp((t - .002) / .05);
    if (t > -.03) for (const s of [-1, 1]) v = smin(v, sdCap(p[0], p[1], p[2], add3(wrist, hand.R, s * .0085), add3(add3(wrist, F, .072), hand.R, s * .0095), .0178, .0205), .012); // flat oval wrist
    v += Math.sin(t * 620 + n3(p[0] * 70, p[1] * 70, p[2] * 70) * 7) * .0007 * Math.exp(-Math.pow((t + .002) / .013, 2));
    const e = dot(sub(p, wrist), hand.F), n = dot(sub(p, wrist), Nn), u = dot(sub(p, wrist), hand.R); if (n > .002) { for (const [k, w] of [[.0255, .8], [.0035, 1], [-.017, .8]]) { const x = u - lerp(k * .35, k, clamp(e / .09)); v -= .0007 * w * Math.exp(-x * x / 7e-6) * sstep(.03, .05, e) * sstep(.09, .075, e); } } // tendons
    else { const c1 = Math.abs(e - .060 - u * .35 + .3 * u * u / .03), c2 = Math.abs(Math.hypot(e - .028, u - .020) - .031); v += .0007 * (Math.exp(-c1 * c1 / 2e-6) + Math.exp(-c2 * c2 / 2e-6)); } // palm lines
    const st = sstep(.0008, -.0008, Math.abs(t - .021) - .0105); v -= st * .0017; v += .0009 * Math.exp(-Math.pow((t - .0085) / .001, 2)); v = Math.max(v, t - .062); return [v, t, st]; };
  const side = p => { const e = dot(sub(p, wrist), hand.F), u = dot(sub(p, wrist), hand.R), n = dot(sub(p, wrist), Nn); return n + .0035 + Math.abs(u) * .10 * sstep(0, .05, e); };
  const sdf = (x, y, z) => { const p = [x, y, z], b = body(p); let v = b[0]; for (const d of D) { if (reach(d, p) > v + .005) continue; const q = segAt(d, p)[0]; v = smin(v, q < .006 ? digit(d, p)[0] : q, .0042); } return v + (n3(x * 85, y * 85, z * 85) - .5) * .0009 + (n3(x * 260, y * 260, z * 260) - .5) * .0003; };
  const bb = handBox(hand), e = add3(wrist, F, .075); for (let i = 0; i < 3; i++) { bb[0][i] = Math.min(bb[0][i], e[i] - .03); bb[1][i] = Math.max(bb[1][i], e[i] + .03); }
  mesh(B, sdf, bb[0], bb[1], .0016, 10, (x, y, z) => { const p = [x, y, z], b = body(p); let W = Math.exp(-(b[0] + .001) / .0018), sm = side(p) * W, cr = .05 * W, pad = b[2] * 2 * W, s = b[1] * W, a = 0; let w = W;
    for (const d of D) { if (reach(d, p) > .017) continue; const q = digit(d, p), k = Math.exp(-q[0] / .0018) * (d.th ? sstep(.012, .034, q[1]) : 1); if (k < 1e-4) continue; w += k; sm += (q[2] - .08) * q[3] * k; cr += Math.min(Math.abs(q[1] - d.L + .013), d.th ? .02 : Math.abs(q[1] - .012)) * k; s += q[1] * k; a += q[2] * q[3] * k; }
    return [sm / w * 100, cr / w * 100, pad / w, s / w * 100, a / w * 100]; });
}

// ---- sleeve: compression folds, hollow hemmed cuff, hook-and-loop tab ---------------------------
function sleeve(B, a, b, r0, r1, tabAng) {
  const L = len(sub(b, a)), F = nrm(sub(b, a)), X = nrm(cross(F, [0, 1, 0])), Y = cross(X, F);
  const co = (x, y, z) => { const q = sub([x, y, z], a), u = dot(q, F), px = dot(q, X), py = dot(q, Y); return [u, Math.atan2(py, px), Math.hypot(px, py * 1.06)]; };
  const wrap = t => Math.atan2(Math.sin(t), Math.cos(t));
  const sdf = (x, y, z) => { const [u, ph, rr] = co(x, y, z), k = sstep(.018, .050, u), w1 = n3(x * 15 + 3, y * 15, z * 15), w2 = n3(x * 27, y * 27 + 9, z * 27);
    let R = lerp(r0, r1, clamp(u / L)) + .0045 * sstep(.02, .06, u);
    const f1 = 1 - Math.abs(Math.sin(u * 82 + Math.sin(ph + .8) * 1.5 + w1 * 6.5)), f2 = 1 - Math.abs(Math.sin(u * 150 - Math.sin(ph * 2 + 2) * 1.2 + w2 * 7 + 2)); // sharp crests, soft valleys
    R += k * (Math.pow(f1, 1.7) * .0085 * sstep(.25, .6, w2) - .002 + Math.pow(f2, 1.8) * .0036 * sstep(.35, .65, w1) + (w1 - .5) * .007) + (1 - k) * (w2 - .5) * .0022;
    R += .0010 * Math.exp(-Math.pow((u - .0015) / .0022, 2)) - .0008 * Math.exp(-Math.pow((u - .0225) / .0011, 2)) - .0005 * Math.exp(-Math.pow((u - .0045) / .0009, 2));
    const ta = wrap(ph - tabAng) * r0, tb = sstep(.0009, -.0009, Math.max(Math.abs(ta) - .021, Math.abs(u - .0125) - .0085)); R += tb * .0022;
    let d = (rr - R) * .82; if (u < .030) d = Math.max(d, -Math.max(rr - (r0 - .0055), u - .016), -u); return Math.max(d, u - L); };
  const e = r1 + .03, mn = [0, 1, 2].map(i => Math.min(a[i] - r0 - .012, b[i] - e)), mx = [0, 1, 2].map(i => Math.max(a[i] + r0 + .012, b[i] + e));
  mesh(B, sdf, mn, mx, .0025, 11, (x, y, z) => { const [u, ph] = co(x, y, z), ta = wrap(ph - tabAng) * r0, e2 = Math.max(Math.abs(ta) - .021, Math.abs(u - .0125) - .0085); return [Math.min(Math.abs(u - .0225), Math.abs(u - .0045)) * 100, wrap(ph - tabAng - 2.4) * r0 * 100, sstep(.0009, -.0009, e2), u * 100, e2 * 100]; });
  return { F, X, Y, at: (u, ph, r) => add3(add3(add3(a, F, u), X, Math.cos(ph) * r), Y, Math.sin(ph) * r) };
}

function watch(B, S, u, ph, R) {
  const o = V3(...S.at(u, ph, R)), up = V3(...S.at(u, ph, 1)).sub(V3(...S.at(u, ph, 0))).normalize(), f = V3(...S.F), r = V3().crossVectors(up, f).normalize(), M = new THREE.Matrix4().makeBasis(r, up, f).setPosition(o), A = (g, m, mt) => B.add(g, M.clone().multiply(m), mt), oct = (w, h, c) => [[-w, -h + c], [-w + c, -h], [w - c, -h], [w, -h + c], [w, h - c], [w - c, h], [-w + c, h], [-w, h - c]], flat = new THREE.Matrix4().makeRotationZ(Math.PI / 2);
  const slab = (w, h, c, t, y, m, rr = .0012) => A(prism(oct(w, h, c), t, rr, .0012), M4(0, y, 0).multiply(flat), m);
  slab(.0205, .0215, .006, .0095, .0035, 1, .002); slab(.0185, .0185, .0065, .0040, .0095, 3, .0014); slab(.0150, .0150, .004, .0012, .0114, 0, .0005);
  for (const s of [-1, 1]) for (const z of [-.0095, .0095]) { B.tube([V3(s * .019, .0045, z), V3(s * .0232, .0045, z)].map(p => p.applyMatrix4(M)), [.0021, .0021], 12, 2, undefined, true); A(rb(.004, .006, .0085, .0012), M4(s * .0198, .0040, z), 1); }
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.tube([V3(x * .0136, .0112, z * .0136), V3(x * .0136, .0121, z * .0136)].map(p => p.applyMatrix4(M)), [.0012, .0011], 10, 2, undefined, true);
  { const b = B.count; while (B.u.length < b * 2) B.u.push(0); for (const [x, z, U, V] of [[-1, 1, 0, 0], [1, 1, 1, 0], [1, -1, 1, 1], [-1, -1, 0, 1]]) { B.vert(V3(x * .0122, .01215, z * .0122).applyMatrix4(M), up, 14, [0, 0, 0, 1]); B.u.push(U * .25, V * .5 + .5); } B.i.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const n = 64, w = .0110, T = .0016; let pv = -1; for (let i = 0; i <= n; i++) { const t = i / n * 6.28318, q = Math.abs(Math.atan2(Math.sin(t - ph), Math.cos(t - ph))), rad = R - .0006 + .0012 * sstep(.55, .3, q), c = V3(...S.at(u, t, rad)), nn = V3(...S.at(u, t, 1)).sub(V3(...S.at(u, t, 0))).normalize(), k = B.count, ww = w * lerp(1.45, .92, sstep(.45, .95, q)); for (const [s, h, sn, hn] of [[-1, 0, -1, 0], [-1, .7, -.7, .7], [-.88, 1, 0, 1], [.88, 1, 0, 1], [1, .7, .7, .7], [1, 0, 1, 0]]) B.vert(c.clone().addScaledVector(f, s * ww).addScaledVector(nn, h * T * 2), V3().addScaledVector(f, sn).addScaledVector(nn, hn).normalize(), 3, [i % 2, 0, 0, 1]); if (pv >= 0) for (let j = 0; j < 5; j++) B.i.push(pv + j, k + j, pv + j + 1, pv + j + 1, k + j, k + j + 1); pv = k; }
}

// what the hands hold, as distance fields
const box2 = (x, y, a, b) => { const q = Math.abs(x) - a, w = Math.abs(y) - b; return Math.hypot(Math.max(q, 0), Math.max(w, 0)) + Math.min(0, Math.max(q, w)); };
export const guard = ([x, y, z]) => { const c = .7071, o = Math.max(Math.abs(x), Math.abs(y), Math.abs(x + y) * c, Math.abs(x - y) * c) - .0258; return Math.min(o, box2(x, y - .022, .0107, .009)); };
export const lower = ([x, y, z]) => { const t = clamp((-.030 - y) / .108), zc = lerp(.0935, .1235, t), g = box2(x, z - zc, .0125, lerp(.0215, .0185, t)) - .002; return Math.min(Math.max(g, -.142 - y), Math.max(box2(x, z - .02, .0135, .108) - .0015, -.036 - y), Math.max(box2(x, y + .004, .0145, .0145), .12 - z)); };
export let HANDS = {};
export function buildLeft() {
  const B = new Builder(), EL = [-.245, -.285, .115], th = 246 * Math.PI / 180, ph = 50 * Math.PI / 180, n = [Math.cos(th), Math.sin(th), 0], t = [-Math.sin(th), Math.cos(th), 0], F = [t[0] * Math.cos(ph), t[1] * Math.cos(ph), -Math.sin(ph)];
  const h = HANDS.L = solveHand({ at: add3(add3([0, 0, -.222], n, .048), F, -.070), F, N: n, side: -1, obj: guard, thumb: { to: [-.0375, .0125, -.268], q: [.5, .1, .1, .1, .6] } });
  glove(B, h, sub(EL, h.W)); const a = add3(h.W, nrm(sub(EL, h.W)), .030), S = sleeve(B, a, EL, .0345, .049, .35); watch(B, S, .0455, 1.45, .0386); return B.build();
}
export function buildRight() {
  const B = new Builder(), EL = [.12, -.27, .44], ps = 12 * Math.PI / 180, N = [Math.cos(ps), 0, Math.sin(ps)], F = [Math.sin(ps), -.20, -Math.cos(ps)];
  const h = HANDS.R = solveHand({ at: [.020, -.058, .188], F, N, side: 1, obj: lower, index: [.002, -.047, .0385], thumb: { to: [-.0240, -.054, .080], q: [.0, 1.0, .2, .3, -1.1] } });
  glove(B, h, sub(EL, h.W)); sleeve(B, add3(h.W, nrm(sub(EL, h.W)), .030), EL, .0345, .05, 2.6); return B.build();
}

// ---- holographic sight, back-up irons, aiming module --------------------------------------------
const ZP = (pts, d, r, round) => prism(pts, d, r, round), RY = new THREE.Matrix4().makeRotationY(Math.PI / 2);
export function opticAndIrons(B, b) {
  const zp = (pts, d, z, m = 0, r = .001, round = .0015, shear = 0) => { const s = new THREE.Matrix4().set(1, 0, 0, 0, 0, 1, 0, 0, 0, shear, 1, z - shear * .072, 0, 0, 0, 1); B.add(ZP(pts, d, r, round), s.multiply(RY), m); };
  const xc = (x0, x1, y, z, r, s = 20, m = 0, r1 = r) => B.tube([V3(x0, y, z), V3(x1, y, z)], [r, r1], s, m, undefined, true), yc = (y0, y1, x, z, r, s = 16, m = 0) => B.tube([V3(x, y0, z), V3(x, y1, z)], [r, r], s, m, undefined, true);
  const screwX = (sg, x, y, z, r = .0027) => { xc(sg * x, sg * (x + .0011), y, z, r, 18, 2); xc(sg * (x + .0005), sg * (x + .00125), y, z, r * .52, 6, 9); };
  // clamp and base
  zp([[-.0175, .0268], [-.0135, .0245], [.0135, .0245], [.0175, .0268], [.0195, .0315], [.0195, .0385], [-.0195, .0385], [-.0195, .0315]], .066, .004, 0, .001);
  xc(-.0190, -.0262, .0315, .010, .0062, 24); b(.0042, .0075, .034, -.0272, .0305, -.006, 0, .0018, .06); b(.0052, .0095, .009, -.0278, .0305, -.022, 0, .002); screwX(1, .0192, .0315, .012, .0034); screwX(1, .0192, .0315, -.014, .0034);
  // main housing, stepped, with a raised electronics hump at the front
  zp([[-.0218, .0378], [.0218, .0378], [.0232, .0400], [.0232, .0505], [.0205, .0552], [-.0205, .0552], [-.0232, .0505], [-.0232, .0400]], .084, .004, 0, .0014);
  zp([[-.0150, .0540], [.0150, .0540], [.0132, .0580], [-.0132, .0580]], .036, .004, 0, .001);
  zp([[-.0190, .0535], [.0190, .0535], [.0190, .0572], [.0165, .0592], [-.0165, .0592], [-.0190, .0572]], .015, .0375, 0, .0012);
  // cross-wise battery tube and knurled cap
  xc(-.0205, .0225, .0470, -.0405, .0098, 30); xc(-.0205, -.0232, .0470, -.0405, .0106, 30); xc(-.0232, -.0305, .0470, -.0405, .0099, 30); for (let i = 0; i < 22; i++) { const t = i / 22 * 6.283; B.add(rb(.0060, .0016, .0013, .0004), M4(-.0269, .0470 + Math.sin(t) * .0100, -.0405 + Math.cos(t) * .0100, -t + Math.PI / 2), 0); } b(.0012, .0022, .0120, -.0308, .0470, -.0405, 9, .0004);
  // rear panel: recess, rubber keys, status window, screws
  b(.0385, .0125, .0022, 0, .0468, .0457, 1, .0009); for (const s of [-1, 1]) { b(.0108, .0066, .0030, s * .0098, .0468, .0472, 3, .0014); b(.0058, .0010, .0008, s * .0098, .0468, .0488, 0, .0003); if (s > 0) b(.0010, .0046, .0008, s * .0098, .0468, .0488, 0, .0003); for (const y of [.0425, .0511]) B.tube([V3(s * .0175, y, .0460), V3(s * .0175, y, .0473)], [.0013, .0012], 10, 2, undefined, true); }
  // hood: folded alloy arch, raked, with rolled lips and side guards
  const arch = (w, t, y0, y1, c) => [[-w, y0], [-w, y1 - c], [-w + c * .72, y1], [w - c * .72, y1], [w, y1 - c], [w, y0], [w - t, y0], [w - t, y1 - c - t * .2], [w - c * .72 - t * .45, y1 - t], [-w + c * .72 + t * .45, y1 - t], [-w + t, y1 - c - t * .2], [-w + t, y0]];
  zp(arch(.0236, .0024, .050, .0950, .0100), .048, .003, 0, .0007, .0022, .16); for (const z of [-.0185, .0245]) zp(arch(.0245, .0036, .050, .0960, .0104), .0042, z, 0, .0010, .0022, .16);
  for (const s of [-1, 1]) { B.add(prism([[-.024, .0500], [-.027, .0600], [-.016, .0660], [.020, .0660], [.031, .0585], [.031, .0500]], .0030, .0009, .003), M4(s * .0247, 0, 0), 0); screwX(s, .0260, .0585, -.0165); screwX(s, .0260, .0585, .0215); screwX(s, .0232, .0840, .0045, .0020); }
  // window bezels
  for (const [z, w] of [[-.0135, .0010], [.0175, .0012]]) { for (const s of [-1, 1]) b(w, .0300, .0016, s * .0205, .0725, z, 9, .0004); b(.0405, w, .0016, 0, .0585, z, 9, .0004); }
  xc(.0230, .0262, .0480, .0210, .0032, 16, 2); xc(.0230, .0262, .0480, .0060, .0032, 16, 2);
  // folded rear iron: base, leaf with real apertures, windage drum
  zp([[-.0125, .0245], [.0125, .0245], [.0135, .0290], [.0135, .0345], [.0110, .0368], [-.0110, .0368], [-.0135, .0345], [-.0135, .0290]], .038, .092, 0, .001);
  const ring = (x, y, z, R, r, m = 0) => { const P = []; for (let i = 0; i <= 28; i++) { const t = i / 28 * 6.2832; P.push(V3(x + Math.cos(t) * R, y, z + Math.sin(t) * R)); } B.tube(P, P.map(() => r), 10, m); };
  for (const s of [-1, 1]) { b(.0032, .0052, .0290, s * .0088, .0388, .0910, 0, .0012); } b(.0200, .0044, .0060, 0, .0386, .1050, 0, .0014); ring(0, .0398, .0850, .0058, .0016); b(.0045, .0028, .0050, -.0052, .0396, .0920, 0, .0008); b(.0045, .0028, .0050, .0052, .0396, .0920, 0, .0008); xc(-.0125, .0125, .0375, .1075, .0021, 14, 2); xc(.0135, .0195, .0335, .0960, .0058, 26); for (let i = 0; i < 16; i++) { const t = i / 16 * 6.283; B.add(rb(.0050, .0014, .0012, .0004), M4(.0166, .0335 + Math.sin(t) * .0058, .0960 + Math.cos(t) * .0058, -t + Math.PI / 2), 0); }
  // folded front iron
  zp([[-.0115, .0245], [.0115, .0245], [.0125, .0300], [.0125, .0350], [.0100, .0370], [-.0100, .0370], [-.0125, .0350], [-.0125, .0300]], .030, -.340, 0, .001); b(.018, .012, .009, 0, .0385, -.350, 0, .002); yc(.040, .0535, 0, -.350, .00115, 10, 2); for (const s of [-1, 1]) B.add(prism([[-.3555, .040], [-.3535, .0545], [-.3485, .0560], [-.3440, .0530], [-.3425, .040]], .0026, .0007, .002), M4(s * .0088, 0, 0), 0);
  // aiming module: two-tube shell, ribs, dials, screws, lenses
  zp([[-.0285, .0340], [.0225, .0315], [.0240, .0345], [.0240, .0465], [.0215, .0500], [-.0070, .0512], [-.0092, .0500], [-.0110, .0492], [-.0265, .0492], [-.0285, .0470]], .074, -.268, 5, .0016, .002);
  zp([[-.0060, .0502], [.0200, .0492], [.0190, .0520], [-.0050, .0528]], .040, -.262, 5, .0008); for (let i = 0; i < 5; i++) b(.0135, .0014, .0022, -.0190, .0496, -.246 - i * .0055, 5, .0006); b(.0525, .0040, .0030, -.0020, .0425, -.2300, 5, .001); for (const [x, y] of [[-.0245, .0370], [-.0245, .0465], [.0205, .0350], [.0205, .0465]]) B.tube([V3(x, y, -.2310), V3(x, y, -.2298)], [.0017, .0016], 12, 2, undefined, true);
  yc(.0515, .0565, .0130, -.2560, .0050, 24, 3); b(.0016, .0014, .0088, .0130, .0569, -.2560, 5, .0004); yc(.0520, .0542, .0010, -.2540, .0034, 18, 3); yc(.0520, .0538, .0010, -.2760, .0022, 14, 2); xc(.0238, .0275, .0400, -.2500, .0042, 18, 2); xc(.0238, .0275, .0400, -.2850, .0042, 18, 2); b(.012, .009, .020, 0, .0300, -.268, 0, .001);
}
// engraved / printed lettering, drawn once into a small atlas
export function marks() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.clearRect(0, 0, 1024, 512);
  const d = new Date(), two = n => String(n).padStart(2, '0'); g.fillStyle = '#9aa58c'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#1b1f1a'; g.textAlign = 'center'; g.font = '700 92px Menlo, monospace'; g.fillText(two(d.getHours()) + ':' + two(d.getMinutes()), 128, 158, 236); g.font = '700 34px Menlo, monospace'; g.fillText(['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][d.getDay()] + ' ' + d.getDate() + '-' + (d.getMonth() + 1), 128, 62); g.fillRect(20, 78, 216, 4); g.fillRect(20, 182, 216, 4); g.font = '700 28px Menlo, monospace'; g.fillText('ALT 74m  NW', 128, 220);
  g.fillStyle = '#fff'; const L = [], T = (k, s, x, y, w, h, f) => { g.font = `600 ${f}px Helvetica, Arial, sans-serif`; g.fillText(s, x + w / 2, y + h * .74, w); L[k] = [x / 1024, 1 - (y + h) / 512, w / 1024, h / 512]; }; T('sight', 'HWS-3   NV', 270, 10, 300, 48, 38); T('cal', 'CAL 5.56 x 45 MM', 270, 70, 400, 48, 38); T('ser', 'M4-IE  0417732', 270, 130, 400, 48, 38); T('fire', 'AUTO', 700, 10, 140, 48, 38); T('semi', 'SEMI', 700, 70, 140, 48, 38); T('safe', 'SAFE', 700, 130, 140, 48, 38); T('laser', 'AVOID EXPOSURE', 270, 190, 400, 40, 32); for (let i = 0; i < 24; i++) T('t' + i, 'T' + (i * 2 + 2), 10 + (i % 12) * 84, 280 + Math.floor(i / 12) * 60, 76, 44, 36);
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.premultiplyAlpha = false; return { t, L };
}
export function buildMarks(L) {
  const B = new Builder(), q = (k, o, x, y, w) => { const l = L[k], h = w * l[3] * 512 / (l[2] * 1024), X = V3(...x), Y = V3(...y), n = V3().crossVectors(X, Y), b = B.count; for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { B.vert(V3(...o).addScaledVector(X, (i - .5) * w).addScaledVector(Y, (j - .5) * h), n, 0, [0, 0, 0, 1]); B.u.push(l[0] + i * l[2], l[1] + j * l[3]); } B.i.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  q('sight', [-.02345, .0445, .012], [0, 0, 1], [0, 1, 0], .026); q('laser', [-.0190, .05125, -.2700], [0, 0, -1], [-1, 0, 0], .020); q('cal', [-.01725, -.004, .000], [0, 0, 1], [0, 1, 0], .034); q('ser', [-.0147, -.046, -.040], [0, 0, 1], [0, 1, 0], .034); q('safe', [-.0147, -.0165, .069], [0, 0, 1], [0, 1, 0], .0085); q('semi', [-.0147, -.0305, .098], [0, 0, 1], [0, 1, 0], .0085);
  for (let i = 0; i < 23; i++) { const z = .098 - i * .02; if ((z < .115 && z > .066) || (z < .045 && z > -.055) || z < -.22) continue; q('t' + i, [0, .03065, z - .0004], [1, 0, 0], [0, 0, -1], .0062); } return B.build();
}

// ---- mesh finishing: split long edges, then bake short-range occlusion from a voxel grid ---------
export function refine(g, max) {
  for (let pass = 0; pass < 7; pass++) { const I = g.index.array, A = Object.entries(g.attributes).map(([k, a]) => [k, a.itemSize, Array.from(a.array)]), P = A.find(a => a[0] === 'position')[2], O = [], M = new Map(); let any = false; const n0 = P.length / 3; let n = n0;
    const L = (a, b) => Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]), mid = (a, b) => { const k = a < b ? a * 1e6 + b : b * 1e6 + a; let m = M.get(k); if (m === undefined) { m = n++; M.set(k, m); for (const [name, s, v] of A) for (let i = 0; i < s; i++) v.push(name === 'aMat' ? v[a * s + i] : (v[a * s + i] + v[b * s + i]) / 2); } return m; };
    for (let i = 0; i < I.length; i += 3) { const a = I[i], b = I[i + 1], c = I[i + 2], x = L(a, b), y = L(b, c), z = L(c, a), m = Math.max(x, y, z); if (m <= max) { O.push(a, b, c); continue; } any = true; if (m === x) { const q = mid(a, b); O.push(a, q, c, q, b, c); } else if (m === y) { const q = mid(b, c); O.push(a, b, q, a, q, c); } else { const q = mid(c, a); O.push(a, b, q, q, b, c); } }
    if (!any) break; for (const [k, s, v] of A) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); g.setIndex(O); } return g;
}
export function bakeAO(occ, targets) {
  const C = .002, mn = [-.09, -.22, -.56], N = [90, 170, 490], G = new Uint8Array(N[0] * N[1] * N[2]), at = (x, y, z) => { const i = Math.floor((x - mn[0]) / C), j = Math.floor((y - mn[1]) / C), k = Math.floor((z - mn[2]) / C); return i < 0 || j < 0 || k < 0 || i >= N[0] || j >= N[1] || k >= N[2] ? -1 : i + N[0] * (j + N[1] * k); };
  for (const g of occ) { const P = g.attributes.position.array, I = g.index.array; for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, e = Math.max(Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]), Math.hypot(P[a] - P[c], P[a + 1] - P[c + 1], P[a + 2] - P[c + 2])), n = Math.max(1, Math.ceil(e / C * 1.3)); for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, w = 1 - u - v, q = at(P[a] * w + P[b] * u + P[c] * v, P[a + 1] * w + P[b + 1] * u + P[c + 1] * v, P[a + 2] * w + P[b + 2] * u + P[c + 2] * v); if (q >= 0) G[q] = 1; } } }
  const D = []; for (let i = 0; i < 40; i++) { const y = 1 - (i + .5) / 20, r = Math.sqrt(1 - y * y), t = i * 2.39996; D.push([Math.cos(t) * r, y, Math.sin(t) * r]); }
  for (const g of targets) { const P = g.attributes.position.array, Nn = g.attributes.normal.array, A = g.attributes.aCol.array; for (let i = 0, k = 0; i < P.length; i += 3, k += 4) { let s = 0, w = 0; for (const d of D) { const c = d[0] * Nn[i] + d[1] * Nn[i + 1] + d[2] * Nn[i + 2]; if (c < .22) continue; w += c; for (let r = .0052; r < .034; r *= 1.32) { const q = at(P[i] + Nn[i] * .0022 + d[0] * r, P[i + 1] + Nn[i + 1] * .0022 + d[1] * r, P[i + 2] + Nn[i + 2] * .0022 + d[2] * r); if (q >= 0 && G[q]) { s += c * (1 - r / .04); break; } } } const ao = clamp(1 - 1.0 * s / w, .1, 1); A[k + 3] = (g.sdfAO ? A[k + 3] : 1) * ao; } g.attributes.aCol.needsUpdate = true; }
}
