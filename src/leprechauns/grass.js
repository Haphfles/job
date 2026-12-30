// The lawn: soft summer grass, one square metre at a time. Every metre is the same handful of blades, turned and re-grown by its own place in the field,
// so nothing is copied to the graphics card but a short list of which metres are in view. Far metres use fewer, wider blades from the same set,
// and a blade shrinks away before its metre changes, so nothing ever pops.
import * as THREE from 'three';
import { U, NOISE, LIGHT, HM, V3, add, rng } from '../engine/core.js'; import { GROUND, DISP } from '../world/ground.js'; import { ARENA } from './field.js';
const N = 1700, NEAR = 3.2, FALL = 1.3, FAR = 46, FEET = 9; // blades in a metre up close; how far that lasts; how fast it thins; where it ends
const LOD = [[1, 3], [.44, 2], [.13, 1], [.052, 1]], at = f => NEAR * Math.pow(1 / f, 1 / FALL);
// where a blade stands, how high it grows and which way it falls. Shared by grass and flowers
const PLACE = /*glsl*/`
in vec2 iC; uniform vec3 uCamPos,uCamF; uniform vec2 uWind; uniform vec4 uFeet[${FEET}];
vec2 turn(vec2 p,vec2 c){ float h=h21(c+13.7); p-=.5; if(h<.5) p=p.yx; if(fract(h*4.)<.5) p.x=-p.x; if(fract(h*8.)<.5) p.y=-p.y; return p+.5; }
struct Spot{ vec2 q; vec4 hm; float d,tall,id; vec2 out_; };
Spot spot(vec2 p){ Spot s; s.q=iC+turn(p,iC); s.hm=hmap(s.q); s.d=length(vec3(s.q.x,s.hm.x,s.q.y)-uCamPos);
  // tufts: blades lean out of the middle of their own little cushion
  vec2 g=s.q/.21,c=floor(g),j=(h22(c)-.5)*.6,v=g-c-.5-j; s.id=h21(c+3.1); s.out_=v; float dome=1.-.55*min(1.,dot(v,v)*1.8);
  s.tall=(.62+.55*s.id)*dome*(.62+.85*vn(s.q/2.7+9.))*(1.-smoothstep(.40,.80,s.hm.y))*(1.-smoothstep(0.,.3,s.hm.z)); return s; }
vec2 breeze(vec2 q,float r){ float gu=vn(q*.24-uWind*uTime*.55),f=vn(q*1.1-uWind*uTime*1.3); return uWind*(.05+.30*gu*gu+.10*f*f)+.045*vec2(sin(uTime*3.6+r*70.+q.x),cos(uTime*3.1+r*60.)); }
// shoes part it: xy = push, z = how flat
vec3 trod(vec2 q){ vec3 o=vec3(0); for(int i=0;i<${FEET};i++){ vec4 f=uFeet[i]; if(f.z<=0.) continue; vec2 v=q-f.xy; float l=length(v)+1e-3,k=smoothstep(f.z,f.z*.25,l)*f.w; o.xy+=v/l*k; o.z=max(o.z,k); } return o; }
`;
const LITF = /*glsl*/`
float sunAt(vec3 w){ float r=ign(gl_FragCoord.xy)*6.2832; vec3 o=vec3(cos(r),0.,sin(r))*.022; return .5*(shTap(w+vec3(0,.03,0)+o)+shTap(w+vec3(0,.03,0)-o)); }
`;
export class Lawn {
  constructor(world) {
    this.feet = Array.from({ length: FEET }, () => new THREE.Vector4()); const un = this.un = { ...U, uFeet: { value: this.feet } }, r = rng(5), R2 = i => [(.5 + i * .7548776662) % 1, (.5 + i * .5698402909) % 1];
    // blades in an order where any first part of the list is spread evenly over the metre
    const blades = (n, segs) => { const P = [], B = [], I = [], q = rng(11); for (let i = 0; i < n; i++) { const [x, z] = R2(i), a = q(), b = q(), k = (i + .5) / N, v = P.length / 3; for (let s = 0; s < segs; s++) for (const e of [-1, 1]) { P.push(x, z, s / segs); B.push(e, k, a, b); } P.push(x, z, 1); B.push(0, k, a, b); for (let s = 0; s < segs - 1; s++) { const o = v + s * 2; I.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } const o = v + (segs - 1) * 2; I.push(o, o + 1, o + 2); } return this.geo(P, B, I); };
    const vs = NOISE + HM + GROUND + DISP + PLACE + /*glsl*/`uniform vec3 uSunDir,uSunCol; uniform vec3 uSH[9]; in vec4 aB; out vec3 vW,vA,vC,vN; out float vT;
     vec3 irr(vec3 n){ return max(vec3(0),uSH[0]*.282095+uSH[1]*.488603*n.y+uSH[2]*.488603*n.z+uSH[3]*.488603*n.x+uSH[4]*1.092548*n.x*n.y+uSH[5]*1.092548*n.y*n.z+uSH[6]*.315392*(3.*n.z*n.z-1.)+uSH[7]*1.092548*n.x*n.z+uSH[8]*.546274*(n.x*n.x-n.y*n.y)); }
     void main(){ Spot s=spot(position.xy); float t=position.z,keep=min(1.,pow(${NEAR.toFixed(2)}/max(s.d,.01),${FALL.toFixed(2)})),live=sat((keep-aB.y)/(.22*keep)); float H=.250*s.tall*(.62+.62*aB.z)*mix(.35,1.,live)*(1.-.55*uSnow)*smoothstep(${FAR}.,${FAR - 9}.,s.d);
       if(live<=0.||H<.012||dot(vec3(s.q.x,s.hm.x,s.q.y)-uCamPos,uCamF)<-.6){ gl_Position=vec4(2,2,2,1); return; }
       float a=aB.w*6.2832; vec2 rd=vec2(cos(a),sin(a)),dir=normalize(rd*.62+s.out_*2.4+.001); float lean=.30+.75*aB.z*fract(aB.w*7.); vec3 tr=trod(s.q); vec2 wv=breeze(s.q,aB.z)*2.1;
       vec2 bend=dir*lean*H*t*t+wv*H*t*t+tr.xy*H*.95*t; float up=H*t*(1.-.38*lean*t)*(1.-.72*tr.z)-dot(wv,wv)*H*t*.25;
       vec2 vw=normalize(s.q-uCamPos.xz+1e-4),sd=normalize(mix(vec2(-rd.y,rd.x),vec2(-vw.y,vw.x)*(dot(vec2(-rd.y,rd.x),vec2(-vw.y,vw.x))<0.?-1.:1.),.55)); float wd=max(.0036*(.7+.7*fract(aB.w*13.))*pow(1./keep,.86),s.d*.00062)*sqrt(live)*(1.-.35*t);
       vec3 w=vec3(s.q.x,s.hm.x+disp(s.q,s.hm,s.d)-.008,s.q.y)+vec3(bend.x+sd.x*aB.x*wd,up,bend.y+sd.y*aB.x*wd); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); vW=w; vT=t;
       vN=normalize(vec3(s.out_.x*.9+dir.x*.35,1.05,s.out_.y*.9+dir.y*.35)+vec3(sd.x,0.,sd.y)*aB.x*.35);
       // young green, older blue-green, and the odd straw
       float big=vn(s.q/5.3+21.),k=fract(aB.w*31.); vec3 g=mix(vec3(.070,.165,.030),vec3(.158,.272,.052),k*.65+.35*s.id); g=mix(g,vec3(.062,.145,.052),.45*smoothstep(.45,.75,big)); g=mix(g,vec3(.235,.290,.058),.5*smoothstep(.55,.25,big)*aB.z); g=mix(g,vec3(.42,.36,.17),step(.962,fract(aB.z*57.)));
       vA=mix(g,vec3(.78,.81,.86),sat(uSnow*1.3-.25)*.85); vC=irr(normalize(vN*vec3(.6,1.,.6)))/3.14159; }`;
    const fs = NOISE + LIGHT + LITF + /*glsl*/`layout(location=0) out highp vec4 oC; in vec3 vW,vA,vC,vN; in float vT;
     void main(){ vec3 V=normalize(uCamPos-vW),N=normalize(vN); float t=vT,deep=smoothstep(0.,.72,t); vec3 a=vA*mix(vec3(.50,.55,.45),vec3(1.16,1.14,1.02),t),sun=uSunCol*cloudSh(vW.xz)*sunAt(vW)*mix(.22,1.,deep);
       float nl=sat(dot(N,uSunDir)*.72+.28),th=pow(sat(dot(V,-uSunDir)*.62+.38),2.); vec3 H=normalize(V+uSunDir); vec3 c=a*sun*nl/3.14159+a*vec3(1.35,1.25,.55)*sun*th*.30*deep+sun*.014*pow(sat(dot(N,H)),18.)*t;
       c+=a*vC*mix(.32,1.08,deep)*1.15; vec3 tq=torch(vW); c+=a*tq*(.10+.25*t); oC=vec4(min(c,vec3(300.)),1.); }`;
    const mat = (v, f, o = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: v, fragmentShader: f, uniforms: un, defines: { FRAG: 1 }, side: THREE.DoubleSide, ...o }), m = mat(vs, fs);
    this.L = LOD.map(([f, sg], i) => ({ d: at(f) + 1.42, end: i < 3 ? at(LOD[i + 1][0]) + 1.42 : FAR + 1, ...this.set(blades(Math.round(N * f), sg), m, i === 0 ? 220 : i === 1 ? 700 : 3000, 1 + i * .5) }));
    // daisies and dandelions, in drifts
    { const P = [], B = [], I = []; for (let i = 0; i < 16; i++) { const x = r(), z = r(), a = r(), b = r(), v = P.length / 3; for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x, z, 1); B.push(e, f, a, b); } I.push(v, v + 1, v + 2, v, v + 2, v + 3); const w = P.length / 3; for (const [e, f] of [[-1, 0], [1, 0], [0, 1]]) { P.push(x, z, f * .999); B.push(e, 9, a, b); } I.push(w, w + 1, w + 2); }
      const fv = NOISE + HM + GROUND + DISP + PLACE + /*glsl*/`in vec4 aB; out vec3 vW,vN; out vec2 q; out vec3 vK; void main(){ Spot s=spot(position.xy); float drift=smoothstep(.50,.72,vn(s.q/3.4+70.)*.75+vn(s.q/1.1+4.)*.25),yel=step(.62,vn(s.q/6.1+33.)+.25*(aB.z-.5)); float far_=smoothstep(26.,19.,s.d); if(aB.w>drift*.95+.02||s.tall<.35||far_<=0.||s.hm.y>.45){ gl_Position=vec4(2,2,2,1); return; }
        float H=(.125+.10*s.tall+.06*aB.z)*far_*(1.-uSnow),R=mix(.0135,.0165,yel)*(.8+.5*fract(aB.z*9.))*(1.+s.d*.045); vec3 tr=trod(s.q); vec2 wv=breeze(s.q,aB.z)*1.5+tr.xy*.8; float hd=step(aB.y,2.),t=hd>.5?1.:position.z; vec3 b=vec3(s.q.x,s.hm.x+disp(s.q,s.hm,s.d),s.q.y),p=b+vec3(wv.x*H*t*t,H*t*(1.-.65*tr.z),wv.y*H*t*t); float a=aB.z*40.; vec3 n=normalize(vec3(cos(a)*.42+wv.x*.4,1.,sin(a)*.42+wv.y*.4)+.30*normalize(vec3(uCamPos.x-b.x,0.,uCamPos.z-b.z))),x=normalize(cross(n,vec3(cos(a*3.),.1,sin(a*3.)))),y=cross(n,x);
        if(hd>.5){ p+=(x*aB.x+y*aB.y)*R; q=aB.xy; } else { vec2 vw=normalize(b.xz-uCamPos.xz); p+=vec3(-vw.y,0.,vw.x)*aB.x*.0011*(1.+s.d*.25); q=vec2(9.); } vW=p; vN=n; vK=vec3(yel,aB.z,s.d); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
        ff = NOISE + LIGHT + LITF + /*glsl*/`layout(location=0) out highp vec4 oC; in vec3 vW,vN; in vec2 q; in vec3 vK; void main(){ vec3 a; float th=.35; if(q.x>5.) a=vec3(.09,.20,.035); else { float r=length(q),an=atan(q.y,q.x),n=vK.x>.5?21.:15.,pt=abs(fract(an/6.2832*n+vK.y*3.)-.5)*2.,ed=.80+.20*(1.-pt*pt)-.10*h11(floor(an/6.2832*n+vK.y*3.)+vK.y*9.); if(r>ed||r>.34&&pt>.90-.35*(1.-r)&&vK.z<5.) discard; a=vK.x>.5?mix(vec3(.80,.42,.012),vec3(.86,.60,.03),r)*(.75+.35*pt):mix(vec3(.80,.80,.77),vec3(.90,.88,.86),r)*(.82+.18*(1.-pt)); if(vK.x<.5&&r<.33) a=vec3(.78,.46,.02)*(.70+.5*vq(q*22.)); }
         vec3 N=normalize(vN),V=normalize(uCamPos-vW),sun=uSunCol*cloudSh(vW.xz)*sunAt(vW); vec3 c=a*sun*(sat(dot(N,uSunDir)*.8+.2)/3.14159+th*.18*pow(sat(dot(V,-uSunDir)*.6+.4),2.))+a*irr(N)/3.14159+a*torch(vW)*.25; oC=vec4(min(c,vec3(300.)),1.); }`;
      this.F = this.set(this.geo(P, B, I), mat(fv, ff), 1200, 1); }
    // metres round the player, nearest first
    const K = Math.ceil(FAR) + 1; this.ring = []; for (let j = -K; j <= K; j++) for (let i = -K; i <= K; i++) { const d = Math.hypot(i, j); if (d < FAR + 1) this.ring.push([i, j, d]); } this.ring.sort((a, b) => a[2] - b[2]);
    // the ground underneath takes the colour of the lawn
    for (const L of world.levels) { const M = L.mesh.material, k = 'turf=mix(turf,vec3(.15,.12,.06),vM.w*.6);'; if (!M.fragmentShader.includes(k)) console.warn('lawn: ground colour not found'); M.fragmentShader = M.fragmentShader.replace(k, /*glsl*/`{ float bg=vq(p/5.3+21.); vec3 lw=mix(vec3(.070,.158,.026),vec3(.048,.122,.034),smoothstep(.45,.75,bg)); lw=mix(lw,vec3(.120,.175,.036),.5*smoothstep(.55,.25,bg)); turf=mix(lw*.34,lw*(.62+.75*fbm2(p*1.9)),smoothstep(9.,38.,dist))*(.7+.6*th); }`); }
  }
  geo(P, B, I) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(B, 4)); g.setIndex(I); return g; }
  set(q, m, max, order) { const g = new THREE.InstancedBufferGeometry(); for (const k in q.attributes) g.setAttribute(k, q.attributes[k]); g.setIndex(q.index); const a = new Float32Array(max * 2), b = new THREE.InstancedBufferAttribute(a, 2); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iC', b); const mesh = add(new THREE.Mesh(g, m), 0); mesh.renderOrder = order; return { g, a, b, mesh, max, n: 0 }; }
  // which metres can be seen, and how finely each is drawn
  cull(cam, P, arena) {
    const e = cam.matrixWorld.elements, ex = P.eye.x, ez = P.eye.z, fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), cp = Math.max(.25, Math.cos(P.pitch) - Math.abs(Math.sin(P.pitch)) * .5), tx = Math.tan(cam.fov * Math.PI / 360) * cam.aspect * 1.12 / cp, bx = Math.floor(e[12]), bz = Math.floor(e[14]), A = arena ? ARENA.r + 9 : 1e9, sets = [...this.L, this.F]; for (const s of sets) s.n = 0;
    for (const [i, j] of this.ring) { const x = bx + i, z = bz + j; if (Math.abs(x + .5 - ARENA.x) > A || Math.abs(z + .5 - ARENA.z) > A) continue; const dx = x + .5 - ex, dz = z + .5 - ez, f = dx * fx + dz * fz, s = dx * -fz + dz * fx; if (f < -1.3 && P.pitch > -.9 || Math.abs(s) > Math.max(0, f) * tx + 1.9 && Math.hypot(dx, dz) > 2.5) continue; const d = Math.hypot(dx, dz); let l = 0; while (l < 3 && d > this.L[l].end) l++; const S = this.L[l]; if (d < FAR + 1 && S.n < S.max) { S.a[S.n * 2] = x; S.a[S.n * 2 + 1] = z; S.n++; } if (d < 26 && this.F.n < this.F.max) { this.F.a[this.F.n * 2] = x; this.F.a[this.F.n * 2 + 1] = z; this.F.n++; } }
    for (const s of sets) { s.g.instanceCount = s.n; s.mesh.visible = s.n > 0; s.b.clearUpdateRanges(); s.b.addUpdateRange(0, s.n * 2); s.b.needsUpdate = true; }
  }
  // the grass springs back slowly after a shoe has gone
  tread(dt, P, L) { const F = this.feet, put = (i, x, z, r, on) => { const f = F[i]; if (on) { if (f.w < .05) { f.x = x; f.y = z; } const k = 1 - Math.exp(-dt * 16); f.x += (x - f.x) * k; f.y += (z - f.y) * k; f.z = r; f.w = Math.min(1, f.w + dt * 8); } else { f.w = Math.max(0, f.w - dt * 2.2); if (!f.w) f.z = 0; } }; put(0, P.pos.x, P.pos.z, .42, true); L.forEach((e, i) => { if (i < FEET - 1) put(i + 1, e.dead ? e.J.pel.x : e.pos.x, e.dead ? e.J.pel.z : e.pos.z, e.dead || e.down ? .62 : .34, e.on); }); }
}
