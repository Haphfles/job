// Settings for the finished picture in this game, and how far each leprechaun moved since the last one.
import * as THREE from 'three';
import { scene, INDOOR } from '../engine/core.js';
export const CARRY = Array.from({ length: 12 }, () => new THREE.Matrix4());
// This field is small and close: long-range air needs far fewer steps, and the lens is flatter than an action camera's.
export function tune(post) {
  // every leprechaun tells the smoothing how he moved since the last picture (CARRY), so his edges are gathered over several pictures like everything that stands still
  post.u.uCar = { value: CARRY }; for (const m of ['mTAA', 'mMB']) { const M = post[m]; M.uniforms.uCar = post.u.uCar; M.fragmentShader = M.fragmentShader.replace('void main(){', 'uniform mat4 uCar[12]; void main(){'); }
  // the water gun is hundreds of thousands of triangles, and its shadow falls on nothing anybody sees
  for (const m of scene.children) if (m.isMesh && m.material.defines?.PROBE === 2) m.userData.sl = 0;
  const S = (m, a, b) => { const M = post[m]; if (!M.fragmentShader.includes(a)) return console.warn('tune: ' + m + ' has changed', a); M.fragmentShader = M.fragmentShader.replaceAll(a, b); };
  S('mVol', 'const int NS=20', 'const int NS=8'); S('mVol', 'const int M=40', 'const int M=16'); S('mAOb', 'for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++)', 'for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)'); S('mAO', 'vec2 qUv=vUv;', 'vec2 qUv=vUv+uPx*.25;'); /* read inside a pixel, not on the edge between two: that ruled faint stripes down the picture */ if (INDOOR) S('mFin', '.50*uNight', '.10*uNight'); /* the lights are on in here */ S('mAOb', 'vec2(x,y)*uHPx', 'vec2(x,y)*1.6*uHPx'); S('mVolB', 'for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++)', 'for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)'); S('mVolB', 'vec2(x,y)*uHPx', 'vec2(x,y)*1.7*uHPx'); S('mFin', 'const float TH=.80', 'const float TH=.52'); S('mTAA', 'ma>.6&&ma<.7?uCarry*', 'ma>.6&&ma<.9?uCar[clamp(int((ma-.72)/.015+.5),0,11)]*'); S('mTAA', 'ma<.9?1.:0.', 'ma<.9?.10:0.'); S('mMB', 'vm>.6&&vm<.7?uCarry*', 'vm>.6&&vm<.9?uCar[clamp(int((vm-.72)/.015+.5),0,11)]*');
}
