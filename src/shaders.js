// All GLSL for the surface. Units are metres, z is up, the rubber's highest grain is z = 0.

export const VERT = `#version 300 es
in vec2 a; out vec2 v;
void main(){ v = a*.5+.5; gl_Position = vec4(a,0.,1.); }`;

// ---------------------------------------------------------------- granule tile, pass 1
// A periodic heap of shredded rubber crumbs. Every crumb is a random convex chunk: the
// minimum of a handful of tilted planes. Output: height, crumb id, crumb id 2.
export const TILE_HEIGHT = `#version 300 es
precision highp float; precision highp int;
in vec2 v; layout(location=0) out vec4 o;
uint hs(uint x){ x^=x>>16; x*=0x7feb352dU; x^=x>>15; x*=0x846ca68bU; x^=x>>16; return x; }
vec4 h4(ivec2 c,int s){ uint n=hs(uint(c.x)*1973u+uint(c.y)*9277u*131u+uint(s)*26699u+17u);
  uint a=hs(n+1u),b=hs(n+2u),d=hs(n+3u); return vec4(n,a,b,d)/4294967295.; }
vec3 heap(vec2 uv,float N,int seed,float size,float lo,float hi,float keep){
  vec2 g=uv*N; ivec2 b=ivec2(floor(g)); vec3 best=vec3(-1.,0.,0.);
  for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){
    ivec2 c=b+ivec2(i,j); ivec2 w=ivec2(mod(vec2(c),N));
    vec4 r=h4(w,seed), k=h4(w,seed+7), m=h4(w,seed+13);
    if(m.w>keep) continue;
    vec2 d=g-(vec2(c)+.5+(r.xy-.5)*.95);
    float an=k.x*6.2831, ca=cos(an), sa=sin(an); d=mat2(ca,-sa,sa,ca)*d;
    d*=vec2(mix(.72,1.05,k.y),mix(1.,1.45,k.z));
    float R=size*mix(.62,1.18,r.z*r.z);
    float top=mix(lo,hi,r.w)+dot(d,(m.xy-.5)*.42);
    float side=1e3;
    for(int f=0;f<7;f++){
      vec4 q=h4(w,seed+31+f); float t=(float(f)+q.x*.8)*.8976;
      side=min(side,(R*mix(.72,1.1,q.y)-dot(d,vec2(cos(t),sin(t))))*mix(1.3,4.5,q.z));
    }
    float hh=side<0.?-1.:top-.55*exp(-side*2.6)-.02;
    if(side<.12) hh-=(.12-side)*1.6;
    if(hh>best.x) best=vec3(hh,k.w,m.z);
  }
  return best;
}
float vn(vec2 p,float N){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  float a=h4(ivec2(mod(i,N)),91).x,b=h4(ivec2(mod(i+vec2(1,0),N)),91).x,c=h4(ivec2(mod(i+vec2(0,1),N)),91).x,d=h4(ivec2(mod(i+1.,N)),91).x;
  return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
void main(){
  vec3 A=heap(v,86.,3,.86,.50,.98,.86), B=heap(v,150.,57,.84,.24,.62,.95), C=heap(v,250.,101,.8,.08,.32,1.);
  vec3 r=A; if(B.x>r.x) r=B; if(C.x>r.x) r=C;
  float h=max(r.x,.05);
  h+=(vn(v*512.,512.)-.5)*.045+(vn(v*1024.,1024.)-.5)*.03;   // torn-rubber skin
  o=vec4(clamp(h,0.,1.),r.y,r.z,1.);
}`;

// pass 2: pack height + ids + cavity
export const TILE_PACK = `#version 300 es
precision highp float; in vec2 v; uniform sampler2D h; out vec4 o;
void main(){ vec4 t=textureLod(h,v,0.);
  float a=textureLod(h,v,3.5).r*.4+textureLod(h,v,4.6).r*.35+textureLod(h,v,5.6).r*.25;
  o=vec4(t.r,t.g,t.b,clamp(.62+(t.r-a)*1.25,0.,1.)); }`;
// pass 3: slopes, stored so that mip levels average them properly
export const TILE_SLOPE = `#version 300 es
precision highp float; in vec2 v; uniform sampler2D h; uniform float px; out vec4 o;
void main(){ float e=1./px;
  float x=(textureLod(h,v+vec2(e,0),0.).r-textureLod(h,v-vec2(e,0),0.).r)*.5*px;
  float y=(textureLod(h,v+vec2(0,e),0.).r-textureLod(h,v-vec2(0,e),0.).r)*.5*px;
  vec2 s=clamp(vec2(x,y)/500.,-1.,1.);
  o=vec4(s*.5+.5,dot(s,s),1.); }`;

// ---------------------------------------------------------------- the surface
export const SURFACE = (steps) => `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray;
in vec2 v; out vec4 o;
uniform sampler2D tH,tS,tN,tT; uniform sampler2DArray tI;
uniform mat3 R; uniform vec3 cam; uniform vec2 tanv,shift,px,camT,camN; uniform vec2 vel;
uniform float time,wet,sun,day;
uniform vec3 sunD;
uniform vec4 pudP[2], pudF[2];      // xy station, zw heading | X half width/D, Y centre, Y half, on
uniform vec4 panA[2], panB[2];      // panel: xy centre rel cam, zw heading | halfW, z0, height, layer
uniform float panI[2];
uniform vec4 decA[3], decB[3];      // u,s,w,h | atlas rect
uniform vec4 digit[8];
uniform vec4 rip[6];
uniform float stag;
const float T=.32, A0=.0024, L=1.22, RB=36.5, PI=3.14159265;

vec2 track(vec2 p){
  if(p.y<0.){ vec2 c=p+vec2(RB,0.); return vec2(length(c)-RB,atan(c.y,c.x)*RB); }
  if(p.y>100.){ vec2 c=p-vec2(-RB,100.); return vec2(length(c)-RB,100.+atan(c.y,c.x)*RB); }
  return p; }
float n1(vec2 p){ return textureLod(tN,p/256.,0.).r; }

vec3 sky(vec3 d){
  float e=max(d.z,0.);
  vec2 sd=normalize(sunD.xy); float az=dot(normalize(d.xy+1e-5),sd)*.5+.5;
  // before sunrise: slate overhead, a thin band of light under the cloud
  vec3 n=mix(vec3(.085,.118,.165),vec3(.034,.056,.092),smoothstep(0.,.7,e));
  n+=vec3(.95,.46,.19)*exp(-e*13.)*(.10+.90*pow(az,4.))*.85;
  n+=vec3(.09,.14,.20)*exp(-e*3.2)*.7;
  // after: pale, clear, warm towards the sun
  vec3 m=mix(vec3(.58,.50,.43),vec3(.14,.21,.33),smoothstep(0.,.6,e));
  m+=vec3(1.7,.88,.36)*pow(az,7.)*exp(-e*5.)*.9;
  return mix(n,m,day);
}
// the same sky with its weather in it: for the water, which shows it, and for the air above the far end
vec3 heaven(vec3 d){
  vec3 c=sky(d); float e=max(d.z,0.); vec2 k=d.xy/(e+.16);
  float f=n1(k*vec2(1.6,2.6)+40.)*.55+n1(k*vec2(4.1,6.3)+90.)*.3+n1(k*11.+20.)*.15;
  float cl=smoothstep(.38,.66,f)*smoothstep(.0,.10,e);
  vec3 dark=mix(vec3(.030,.044,.066),vec3(.30,.33,.38),day), lit=c*1.25+mix(vec3(.10,.075,.055),vec3(.28,.17,.09),day)*exp(-e*4.);
  return mix(lit,mix(c,dark,.80),cl); }
// coloured light from the panels nobody can see directly
vec3 panel(int i,vec2 q,vec3 r,float lod,out float cover){
  cover=0.; vec4 a=panA[i],b=panB[i]; if(panI[i]<.004) return vec3(0.);
  vec2 f=a.zw,rt=vec2(f.y,-f.x); float den=dot(r.xy,f); if(den<.02) return vec3(0.);
  float t=dot(a.xy-q,f)/den; if(t<0.) return vec3(0.);
  float x=dot(q+r.xy*t-a.xy,rt)/b.x, z=(r.z*t-b.y)/b.z;
  vec2 uv=vec2(x*.5+.5,z); vec2 w=vec2(.006+lod*.012);
  vec2 c=smoothstep(-w,w,uv)*smoothstep(-w,w,1.-uv); cover=c.x*c.y; if(cover<.001) return vec3(0.);
  // upside down on purpose: the water turns it the right way up
  vec3 k=i==0?textureLod(tI,vec3(uv.x,uv.y,b.w),lod).rgb:textureLod(tI,vec3(uv.x,uv.y,b.w),lod).rgb;
  k=pow(k,vec3(2.2)); return k*panI[i];
}
float band(float d,float hw,float fw){ // filtered stripe
  fw=max(fw,1e-5); return clamp((hw-abs(d))/fw+.5,0.,1.)*min(1.,2.*hw/fw+.0)
    +0.*fw; }
float txt(vec2 us,vec4 a,vec4 r,vec2 gx,vec2 gy){
  vec2 k=(us-a.xy)/a.zw+.5; if(any(lessThan(k,vec2(0.)))||any(greaterThan(k,vec2(1.)))) return 0.;
  vec2 m=r.zw/a.zw; return textureGrad(tT,r.xy+vec2(k.x,1.-k.y)*r.zw,gx*m*vec2(1,-1),gy*m*vec2(1,-1)).r; }

void ray(vec2 uv,out vec3 rd){ rd=R*vec3((uv*2.-1.-shift)*tanv,1.); }
void main(){
  vec3 rd,rx,ry; ray(v,rd); ray(v+vec2(px.x,0.),rx); ray(v+vec2(0.,px.y),ry);
  vec3 V=normalize(rd); vec3 haze=sky(normalize(vec3(V.xy,max(V.z,.0)+.012)));
  if(rd.z>-.004){ o=vec4(haze,1.); return; }
  float t=-cam.z/rd.z; vec2 q=rd.xy*t;
  vec2 gx=rx.xy*(-cam.z/min(rx.z,-.002))-q, gy=ry.xy*(-cam.z/min(ry.z,-.002))-q;
  gy+=vel*sign(dot(vel,gy)+1e-9);                       // shutter: stretch the filter along travel
  float lx=length(gx),ly=length(gy), fp=sqrt(lx*ly);
  float near=1.-smoothstep(.0008,.0030,fp);             // are individual crumbs resolved?
  vec2 P=cam.xy+q, us=track(P);
  vec2 ux=track(P+gx)-us, uy=track(P+gy)-us;
  float du=abs(ux.x)+abs(uy.x), ds=abs(ux.y)+abs(uy.y);
  vec2 NP=camN+q;                                       // noise space, metres

  // ---- slow variation: how the slab was poured, worn, and wetted
  float n0=n1(NP*2.3), n2=n1(NP*9.+31.), n3=n1(NP*37.+7.), n4=n1(NP*140.+91.);
  float worn=n0*.55+n2*.3+n3*.15;

  // ---- paint
  float inTrack=step(-.03,us.x)*step(us.x,8.*L+.03);
  float ld=(fract(us.x/L+.5)-.5)*L; 
  float eN=(n3-.5)*.006+(n4-.5)*.005;                   // edges of a line rolled by hand
  float paint=band(ld+(n2-.5)*.003,.025+eN*near,du+.0012)*inTrack;
  float lane=floor(us.x/L), lu=us.x-(lane+.5)*L;
  if(lane>=0.&&lane<8.){
    float s0=stag+(lane-3.)*3.83;                       // the real 200 m stagger
    paint=max(paint,band(us.y-s0,.025+eN*near,ds+.0012));
    vec2 nd=vec2(lu,us.y);
    paint=max(paint,smoothstep(.36,.64,txt(nd,vec4(0.,s0-1.15,.46,1.3),digit[int(lane)],ux,uy)+eN*20.*near));
    paint=max(paint,band(us.y-100.,.025+eN*near,ds+.0012));
    paint=max(paint,smoothstep(.36,.64,txt(nd,vec4(0.,101.3,.46,1.3),digit[int(lane)],ux,uy)+eN*20.*near));
  }
  for(int i=0;i<3;i++) if(decB[i].z>0.) paint=max(paint,smoothstep(.40,.60,txt(us,decA[i],decB[i],ux,uy)+eN*22.*near));
  float bald=smoothstep(.45,.74,worn+.10*(n4-.5));      // where a decade of spikes took the paint off

  // ---- standing water level, in crumb heights
  float lev=-.35+wet*(.30+1.15*(n1(NP*1.35+11.)*.6+n1(NP*4.1+77.)*.4)-.18);
  lev=mix(-.6,lev,smoothstep(.02,.35,wet));
  float pool=0.;
  for(int i=0;i<2;i++) if(pudF[i].w>.001){
    vec2 d=P-pudP[i].xy; vec2 f=pudP[i].zw; float y=dot(d,f),x=dot(d,vec2(f.y,-f.x)); if(y<.05) continue;
    vec2 k=abs(vec2(x/y,1./y-pudF[i].y))/vec2(pudF[i].x,pudF[i].z);
    float r=pow(pow(k.x,2.8)+pow(k.y,2.8),1./2.8);
    r+=(n1(NP*8.+3.)-.5)*.62+(n1(NP*19.+9.)-.5)*.26+(n3-.5)*.12;
    pool=max(pool,(1.-smoothstep(.86,1.30,r))*pudF[i].w);
  }
  lev=mix(lev,.965+.34*(n1(NP*16.+5.)-.5)+.12*(n3-.5),pool);

  // ---- walk the ray down into the crumbs
  float amp=A0*near; vec2 uv0=(camT+q)/T, g1=gx/T,g2=gy/T;
  float fill=paint*(1.-bald*.75);
  float dep=0.; float h;
  vec2 st=V.xy/max(-V.z,.09)*amp/T;
#define HH(D) max(mix(textureGrad(tH,uv0+st*(D),g1,g2).r,textureGrad(tH,uv0+st*(D),g1,g2).r*.42+.56,fill),lev)
  if(near>.03){
    float n=float(${steps}); float stp=1./n, prev=1.; 
    for(int i=0;i<${steps};i++){ h=HH(dep); if(h>=1.-dep) break; prev=(1.-dep)-h; dep+=stp; }
    float over=h-(1.-dep); dep-=stp*clamp(over/(over+prev+1e-4),0.,1.); dep=clamp(dep,0.,1.);
  }
  vec2 uv=uv0+st*dep; vec2 p=q+st*dep*T;
  vec4 c=textureGrad(tH,uv,g1,g2); vec4 sl=textureGrad(tS,uv,g1,g2);
  h=mix(c.r,c.r*.42+.56,fill);

  // spikes: small round holes, in runs
  float pit=0.;
  if(near>.05){ vec2 sp=vec2(us.x,us.y)/.046; vec2 id=floor(sp); vec4 r=textureLod(tN,(id*7.0+.5)/256.,0.);
    float dens=smoothstep(.55,.72,n1(NP*vec2(3.,.9)+140.));
    vec2 d=(fract(sp)-.5-(r.yz-.5)*.6)*.046; float rr=length(d)+(c.r-.5)*.0011;
    pit=(1.-smoothstep(.0014,.0026,rr))*step(.62,r.w)*dens*near; }
  // the seam between two rolls
  float sm=us.x-(3.62*L)+(n2-.5)*.006+(n3-.5)*.004; 
  float seam=band(sm,.0011+.0006*n3,du*.7+.0008)*.8;
  float sm2=mod(us.y+7.3,23.)-11.5+(n2-.5)*.008; seam=max(seam,band(sm2,.0012,ds*.7+.0008)*.8);

  // ---- colour of the crumbs
  float id=fract(c.g+n1(NP*1.7)*1.7);
  vec3 base=vec3(.030,.098,.225);
  vec3 cr=base*mix(.50,1.45,fract(id*7.13));
  cr=mix(cr,vec3(.060,.180,.330),step(.80,id));
  cr=mix(cr,vec3(.010,.022,.050),step(.90,id));
  cr=mix(cr,vec3(.260,.310,.330),step(.968,id));
  vec3 mean=base*1.12+vec3(.006);
  vec3 alb=mix(mean,cr,near*.96)*(.80+.42*n0)*(.88+.24*n2);
  float dry=1.-smoothstep(-.1,.35,lev);
  float dust=dry*(.30*smoothstep(.45,.85,n1(NP*3.1+200.))+.55*(1.-smoothstep(.2,.55,c.r))*near*.5);
  alb=mix(alb,vec3(.30,.27,.235),dust*.42);
  float top=smoothstep(.10,.42,c.r+(1.-bald)*.55-(1.-near)*.0-bald*.10*(n4*2.));
  float cov=paint*mix(1.-bald*.55,top*mix(1.,smoothstep(.60,.36,c.r*bald),bald*.8),near);
  vec3 pc=vec3(.74,.735,.70)*(.80+.26*n2)*mix(vec3(1.),vec3(.80,.78,.74),smoothstep(.4,.9,n0)*.7);
  pc*=mix(1.,.62+.45*c.a,near);
  alb=mix(alb,pc,cov);
  alb*=1.-.82*max(pit,seam);

  // ---- water state at this point
  float sub=lev-h;                                       // >0: under water
  float w=mix(smoothstep(.35,.95,lev+.25*(n2-.5)),smoothstep(-.02,.07,sub),near);
  float damp=clamp(smoothstep(-.35,.25,lev+(n3-.5)*.12),0.,1.);
  alb*=mix(vec3(1.),mix(vec3(.46,.50,.56),vec3(.95),cov),damp);

  // ---- normals
  vec2 s=(sl.xy*2.-1.)*500.*A0/T; s*=mix(1.,.40,fill)*mix(.55,1.,near); s*=mix(1.,.72,damp);
  vec3 N=normalize(vec3(-s,1.));
  vec2 wv=vec2(n1(NP*22.+vec2(time*1.1,time*.7))-n1(NP*22.+vec2(3.,9.)-vec2(time*.9,-time*.8)),
               n1(NP*25.+vec2(50.-time*.8,time*1.))-n1(NP*19.+vec2(70.,20.)+time*.7))*.0085;
  for(int i=0;i<6;i++) if(rip[i].w>.001){ vec2 d=p-rip[i].xy; float r=length(d),a=rip[i].z;
    float f=(r-a*.30); wv+=d/(r+.004)*cos(f*230.)*exp(-f*f*900.)*rip[i].w*.055/(1.+r*9.)*(1.-smoothstep(.9,1.,a/2.6)); }
  float men=near*(1.-smoothstep(.0,.16,sub))*w;         // meniscus climbing each crumb
  vec3 NW=normalize(vec3(wv-s*men*.35,1.));

  // ---- light
  float ao=mix(.62,c.a,near); ao=mix(ao,mix(1.,ao,.5),fill); ao*=1.-.7*pit;
  vec3 up=sky(vec3(0.,0.,1.))*1.5+sky(normalize(vec3(sunD.xy,.35)))*.55+sky(normalize(vec3(-sunD.xy,.5)))*.35;
  vec3 side=sky(normalize(vec3(N.xy+sunD.xy*.02,.22)));
  vec3 amb=mix(up,side,.42*(1.-N.z)+.12)*ao*ao*mix(1.45,.80,day);
  float sh=1.;
  if(sun>.01){
    if(near>.03){ float zz=h; vec2 sd=sunD.xy/sunD.z*A0/T; float m=0.;
      for(int i=1;i<=9;i++){ float k=float(i)/9.; k*=k; float up1=k*(1.02-zz)+.01; 
        float hh=textureGrad(tH,uv+sd*up1,g1,g2).r; hh=mix(hh,hh*.42+.56,fill); m=max(m,(hh-zz-up1)*9.*(1.-k*.4)); }
      sh=1.-clamp(m,0.,1.); }
    sh=mix(.46+.3*fill,sh,near);
  }
  float nl=max(dot(N,sunD),0.); vec3 sc=vec3(1.,.66,.36)*sun*15.;
  vec3 col=alb*(amb+sc*nl*sh*.42);

  // gloss: dry rubber has a dull grazing sheen, damp rubber a tight wet one
  float nv=max(dot(N,-V),.03);
  vec3 r1=reflect(V,N); r1.z=abs(r1.z);
  float ro=mix(mix(.62,.50,fill),.24,damp); ro=mix(min(ro+.22,.8),ro,near);
  float F=.04+.96*pow(1.-nv,5.); F=mix(F*.30,F*.85,damp);
  float occ=mix(.45,smoothstep(.12,.75,c.a),near);
  vec3 env=sky(normalize(vec3(r1.xy,r1.z+ro*.30)));
  for(int i=0;i<2;i++){ float cv; vec3 k=panel(i,p,r1,5.,cv); env=mix(env,k*2.2,cv); }
  col+=env*F*occ;
  if(sun>.01){ vec3 H=normalize(sunD-V); float nh=max(dot(N,H),0.),a2=ro*ro*ro*ro,dd=nh*nh*(a2-1.)+1.;
    float D=a2/(PI*dd*dd); float G=1./(4.*mix(nv,1.,ro)*mix(nl,1.,ro)+.05);
    float Fh=.04+.96*pow(1.-max(dot(H,-V),0.),5.); col+=sc*min(D*G*Fh*nl*sh,6.)*mix(.5,1.,damp); }

  // the film of water itself
  if(w>.001){
    vec3 rw=reflect(V,NW); rw.z=abs(rw.z)+.002; float nw=max(dot(NW,-V),.02);
    float Fw=.02+.98*pow(1.-nw,5.);
    vec3 e=heaven(rw); vec3 under=col*mix(.80,.42,smoothstep(0.,.5,sub));
    vec3 re=e*mix(Fw,1.,.24);
    for(int i=0;i<2;i++){ float cv; float ld2=clamp(log2(fp/.0011),0.,3.); vec3 k=panel(i,p,rw,ld2,cv);
      re=mix(re,k*mix(.50,1.15,smoothstep(.0,.16,Fw))+e*Fw*.12,cv); under*=mix(1.,.42,cv*panI[i]); }
    if(sun>.01){ vec3 H=normalize(sunD-V); re+=sc*Fw*pow(max(dot(NW,H),0.),900.)*18.*sh; }
    col=mix(col,under*(1.-Fw)+re,w);
  }
  // air
  float far=1.-exp(-max(t*length(rd)-1.5,0.)*mix(.050,.030,day));
  col=mix(col,haze,far*smoothstep(-.0,-.02,rd.z)); col=mix(haze,col,smoothstep(.004,.03,-V.z));
  o=vec4(max(col,0.),1.);
}`;

// ---------------------------------------------------------------- lens
// On a flat plane 1/depth is linear in screen y, so the circle of confusion needs no depth buffer.
export const LENS = (taps) => `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform sampler2D tC; uniform vec2 res; uniform vec4 dof; // a,b: 1/z = a*y+b ; 1/focus ; aperture(px)
uniform vec4 shade; uniform float shadeK,seed,expo,maxc;
float coc(float y){ return min(abs(max(dof.x*y+dof.y,0.)-dof.z)*dof.w,maxc); }
vec3 tone(vec3 x){ x*=.72; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
float hh(vec2 p){ vec3 a=fract(vec3(p.xyx)*.1031); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }
void main(){
  float r=coc(v.y); vec3 c;
  if(r<.6) c=textureLod(tC,v,0.).rgb;
  else { float N=float(${taps}); float lod=clamp(log2(r*2./sqrt(N)),0.,5.); vec4 s=vec4(0.);
    float r2=r*1.12;
    for(int i=0;i<${taps};i++){ float f=(float(i)+.5)/N, a=float(i)*2.39996323, d=sqrt(f)*r2;
      vec2 q=v+vec2(cos(a),sin(a))*d/res; float cs=coc(q.y);
      float w=clamp(cs-d+1.2,0.02,1.); w*=mix(.75,1.2,f); s+=vec4(textureLod(tC,q,lod).rgb,1.)*w; }
    c=s.rgb/s.w; c=mix(textureLod(tC,v,0.).rgb,c,smoothstep(.6,1.6,r)); }
  vec2 k=(v-shade.xy)/shade.zw; c*=1.-shadeK*(1.-smoothstep(.38,1.,length(k)));
  vec2 g=v-.5; c*=1.-.62*dot(g,g); c*=mix(.42,1.,smoothstep(1.,.80,v.y));
  c=tone(c*expo); c=pow(c,vec3(1./2.2));
  float gr=hh(floor(v*res)+seed)+hh(floor(v*res)*1.7+seed+9.)-1.; float lum=dot(c,vec3(.3,.6,.1));
  c+=gr*.030*(1.-abs(lum*2.-1.)*.6);
  o=vec4(c,1.);
}`;
