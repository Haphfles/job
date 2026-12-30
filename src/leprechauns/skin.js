// Light goes into skin and comes out somewhere else, redder. The lit side bleeds past its own edge, thin parts glow when the light is behind them, and
// the shine is two layers: a soft one from the skin and a tighter one from the oil on it. gSkin says how thin the flesh is, and that it is flesh at all.
export const SKINLIT = /*glsl*/`
float gSkin=0.;
vec3 litSkin(Surf s,vec3 w,vec3 gn){
  vec3 V=normalize(uCamPos-w),f0=vec3(.030*s.spec),nR=normalize(mix(s.N,gn,.80)),nG=normalize(mix(s.N,gn,.35)); float th=gSkin;
  float s0=shadow(w+uSunDir*.012,gn),s1=max(s0,shadow(w+uSunDir*(.020+.022*th),gn)*th); vec3 sun=uSunCol*cloudSh(w.xz)*gMicro;
  vec3 wr=vec3(.46,.17,.10),nl=vec3(dot(nR,uSunDir),dot(nG,uSunDir),dot(s.N,uSunDir)),d=pow(max((nl+wr)/(1.+wr),0.),vec3(1.25,1.12,1.05))/(1.+wr*.6); vec3 sc=pow(vec3(s0),vec3(.62,1.10,1.25));
  vec3 c=s.alb/PI*d*sc*sun*mix(1.,s.ao,.4);
  float bk=sat(.30-dot(gn,uSunDir)*.75)*(.45+1.3*pow(sat(dot(V,-normalize(uSunDir+gn*.25))),2.)); c+=sqrt(s.alb)*vec3(1.,.135,.050)*bk*th*s1*sun/PI*.62;
  float nv=sat(dot(s.N,V)); vec3 H=normalize(V+uSunDir); float nlb=sat(dot(s.N,uSunDir)),nh=sat(dot(s.N,H)),F=f0.x+(1.-f0.x)*pow(1.-sat(dot(V,H)),5.),r1=max(.05,s.rough*s.rough*1.15),r2=max(.03,s.rough*s.rough*.38); c+=F*(D_(r1,nh)*.72+min(D_(r2,nh),40.)*.28)*G_(r1,nv+.02,nlb)*nlb*s0*sun;
  vec3 L=uFlashPos-w; float d2=dot(L,L); if(uFlashCol.x>0.) c+=brdf(s,V,L/sqrt(d2),f0)*uFlashCol/(d2+.05); if(uTorchK>0.){ vec3 t=torch(w); if(t.x>1e-4) c+=brdf(s,V,normalize(uTorchP-w),f0)*t; }
  #ifdef PROBE
  vec3 a=vec3(irrL(nR).r,irrL(nG).g,irrL(s.N).b),b=irrL(-gn),ao=pow(vec3(s.ao),vec3(.55,.95,1.10)); float lo=PROBE==2?1.:mix(.45,1.,smoothstep(-.02,.55,w.y-uPG)); c+=a*s.alb*ao*lo/PI*1.05+b*sqrt(s.alb)*vec3(.34,.040,.014)*th*lo/PI;
  vec3 R=reflect(-V,s.N); vec4 r=s.rough*vec4(-1,-.0275,-.572,.022)+vec4(1,.0425,1.04,-.04); float a4=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y; vec2 ab=vec2(-1.04,1.04)*a4+r.zw; float so=sat(pow(nv+s.ao,exp2(-16.*s.rough-1.))-1.+s.ao)*sat(1.+1.2*dot(R,gn)); c+=(envL(R,s.rough)*.7+envL(R,s.rough*.62)*.3)*(f0*ab.x+ab.y)*so*lo;
  #endif
  return c; }
vec3 litAny(Surf s,vec3 w,vec3 gn){ return gSkin>0.?litSkin(s,w,gn):shade(s,w,gn); }
#define shade litAny
`;
