// The test ground: one walled field with a cottage, a few trees and some low walls to hide behind. Nothing is generated outside it.
import { INDOOR } from '../engine/core.js';
export const ARENA = INDOOR ? { x: 0, z: 0, r: 13 } : { x: -120, z: 168, r: 22 };
const { x: X, z: Z, r: B } = ARENA, at = L => L.map(([x, z]) => [X + x, Z + z]);
export const FIELD = INDOOR ? { v: 1, base: 'empty', items: [{ t: 'start', x: 1.6, z: 8.2, a: .2 }] } : { v: 1, base: 'empty', items: [
  { t: 'wall', p: at([[-B, -B], [B, -B], [B, B], [-B, B], [-B, -B]]) },
  { t: 'house', k: 'thatch', x: X + 11, z: Z - 14, a: -.3 },
  { t: 'wall', p: at([[-13, -3], [-5, -5]]) }, { t: 'wall', p: at([[7, 5], [14, 3]]) }, { t: 'hedge', p: at([[-16, 10], [-9, 12]]) }, { t: 'fence', p: at([[-4, -13], [3, -14]]) },
  { t: 'tree', k: 'ash', x: X - 16, z: Z - 15, s: 1 }, { t: 'tree', k: 'haw', x: X - 3, z: Z + 15, s: 1 }, { t: 'tree', k: 'ivy', x: X + 17, z: Z + 15, s: .9 }, { t: 'tree', k: 'snag', x: X - 17, z: Z + 2, s: 1 },
  { t: 'start', x: X - 1, z: Z + 9, a: 0 } ] };
export const keepIn = (p, m = 1) => { const r = B - m; p.x = Math.min(X + r, Math.max(X - r, p.x)); p.z = Math.min(Z + r, Math.max(Z - r, p.z)); return p; };
