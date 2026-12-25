(function(){const p=document.createElement("link").relList;if(p&&p.supports&&p.supports("modulepreload"))return;for(const u of document.querySelectorAll('link[rel="modulepreload"]'))g(u);new MutationObserver(u=>{for(const x of u)if(x.type==="childList")for(const X of x.addedNodes)X.tagName==="LINK"&&X.rel==="modulepreload"&&g(X)}).observe(document,{childList:!0,subtree:!0});function f(u){const x={};return u.integrity&&(x.integrity=u.integrity),u.referrerPolicy&&(x.referrerPolicy=u.referrerPolicy),u.crossOrigin==="use-credentials"?x.credentials="include":u.crossOrigin==="anonymous"?x.credentials="omit":x.credentials="same-origin",x}function g(u){if(u.ep)return;u.ep=!0;const x=f(u);fetch(u.href,x)}})();const Et=`#version 300 es
in vec2 a; out vec2 v;
void main(){ v = a*.5+.5; gl_Position = vec4(a,0.,1.); }`,Tt=`#version 300 es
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
}`,bt=`#version 300 es
precision highp float; in vec2 v; uniform sampler2D h; out vec4 o;
void main(){ vec4 t=textureLod(h,v,0.);
  float a=textureLod(h,v,3.5).r*.4+textureLod(h,v,4.6).r*.35+textureLod(h,v,5.6).r*.25;
  o=vec4(t.r,t.g,t.b,clamp(.62+(t.r-a)*1.25,0.,1.)); }`,At=`#version 300 es
precision highp float; in vec2 v; uniform sampler2D h; uniform float px; out vec4 o;
void main(){ float e=1./px;
  float x=(textureLod(h,v+vec2(e,0),0.).r-textureLod(h,v-vec2(e,0),0.).r)*.5*px;
  float y=(textureLod(h,v+vec2(0,e),0.).r-textureLod(h,v-vec2(0,e),0.).r)*.5*px;
  vec2 s=clamp(vec2(x,y)/500.,-1.,1.);
  o=vec4(s*.5+.5,dot(s,s),1.); }`,Rt=d=>`#version 300 es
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
    float n=float(${d}); float stp=1./n, prev=1.; 
    for(int i=0;i<${d};i++){ h=HH(dep); if(h>=1.-dep) break; prev=(1.-dep)-h; dep+=stp; }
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
}`,_t=d=>`#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform sampler2D tC; uniform vec2 res; uniform vec4 dof; // a,b: 1/z = a*y+b ; 1/focus ; aperture(px)
uniform vec4 shade; uniform float shadeK,seed,expo,maxc;
float coc(float y){ return min(abs(max(dof.x*y+dof.y,0.)-dof.z)*dof.w,maxc); }
vec3 tone(vec3 x){ x*=.72; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
float hh(vec2 p){ vec3 a=fract(vec3(p.xyx)*.1031); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }
void main(){
  float r=coc(v.y); vec3 c;
  if(r<.6) c=textureLod(tC,v,0.).rgb;
  else { float N=float(${d}); float lod=clamp(log2(r*2./sqrt(N)),0.,5.); vec4 s=vec4(0.);
    float r2=r*1.12;
    for(int i=0;i<${d};i++){ float f=(float(i)+.5)/N, a=float(i)*2.39996323, d=sqrt(f)*r2;
      vec2 q=v+vec2(cos(a),sin(a))*d/res; float cs=coc(q.y);
      float w=clamp(cs-d+1.2,0.02,1.); w*=mix(.75,1.2,f); s+=vec4(textureLod(tC,q,lod).rgb,1.)*w; }
    c=s.rgb/s.w; c=mix(textureLod(tC,v,0.).rgb,c,smoothstep(.6,1.6,r)); }
  vec2 k=(v-shade.xy)/shade.zw; c*=1.-shadeK*(1.-smoothstep(.38,1.,length(k)));
  vec2 g=v-.5; c*=1.-.62*dot(g,g); c*=mix(.42,1.,smoothstep(1.,.80,v.y));
  c=tone(c*expo); c=pow(c,vec3(1./2.2));
  float gr=hh(floor(v*res)+seed)+hh(floor(v*res)*1.7+seed+9.)-1.; float lum=dot(c,vec3(.3,.6,.1));
  c+=gr*.030*(1.-abs(lum*2.-1.)*.6);
  o=vec4(c,1.);
}`,Ue=document.documentElement,de=document.getElementById("track"),U=matchMedia("(prefers-reduced-motion: reduce)").matches,e=de.getContext("webgl2",{antialias:!1,alpha:!1,powerPreference:"high-performance"}),P=1.22,Fe=36.5,rt=.32,Mt=4.2;e&&!/[?&]plain/.test(location.search)&&Pt().catch(d=>{console.error(d),Ue.classList.remove("gl")});const st=(d,p,f,g,u={})=>{const x=u.w??.46,X=x/g;return{id:d,s:p,u:f,c:.112,pitch:20,pool:!0,w:x,h:X,z0:.012,D:.9,H:.012+X/2,lum:u.lum??1,fw:u.fw??.43,at:[.71,.47],fh:u.fh??.86,ath:[.5,.29],F:.5,ap:.0052}},B=(d,p,f,g,u={})=>({id:d,s:p,u:f,c:.29,pitch:26,D:.76,H:0,w:.66,l:.74,word:g,fw:.41,at:[.7,.43],fh:.74,ath:[.5,.3],F:.8,ap:.0088,...u}),it=[.2,-.24,.06,.25,-.19,.16,-.1];function Dt(d,p){const f=[...document.querySelectorAll('[data-at="project"]')],g=Math.min(5.5,(p-d)/Math.max(1,f.length-1));return f.map((u,x)=>st("project",d+x*g,P*3+it[x%it.length],1.6,{lum:"auto",..."big"in u.dataset&&{w:.54,fw:.5,fh:.94}}))}const N=[B("hero",-31,P*3.5+.1,"MOI",{c:.225,pitch:24,D:.72,w:.6,l:.84,fw:.39,at:[.69,.44],fh:.74,ath:[.5,.33],F:.76,ap:.0078}),st("about",-10.5,P*3+.17,1,{lum:.95,w:.33,fw:.33,fh:.7}),...Dt(2,35),B("y2026",45,P*2.5+.12,"2026"),B("thril",50,P*2.5+.12,"THRIL"),B("y2022",55,P*2.5+.12,"2022"),B("y2020",60,P*2.5+.12,"2020"),B("y2019",65,P*2.5+.12,"2019"),B("stack",71,P*3-.02,"",{c:.058,pitch:26,D:.125,w:.1,F:.135,fw:.55,at:[.72,.5],ath:[.68,.3],ap:.0044}),B("run",78,P*3.5+.1,"HUGO",{w:.72,l:.84,c:.32,D:.84,F:.88}),B("finish",98.1,P*3.5+.06,"MAALI",{c:.29,pitch:21,D:.98,w:.8,l:.84,F:1,fw:.38,ap:.01})],V=N.length;N.forEach((d,p)=>{const f=d.s;d.wet=f<36?1.12-.4*Math.max(0,(f+31)/67):Math.max(0,.62-(f-36)/22),d.sun=J(38,60,f),d.day=J(34,74,f)});function J(d,p,f){return f=Math.min(1,Math.max(0,(f-d)/(p-d))),f*f*(3-2*f)}const W=(d,p,f)=>d+(p-d)*f;function ct(d,p){if(p>=0&&p<=100)return[d,p,0,1];const f=p<0?0:100,g=(p-f)/Fe,u=Fe+d;return[u*Math.cos(g)-Fe,f+u*Math.sin(g),-Math.sin(g),Math.cos(g)]}async function Pt(){const d=e.getExtension("EXT_color_buffer_float")||e.getExtension("EXT_color_buffer_half_float");e.getExtension("OES_texture_float_linear");const p=e.getExtension("EXT_texture_filter_anisotropic"),f=matchMedia("(pointer: coarse)").matches||Math.min(innerWidth,innerHeight)<600,g=e.createVertexArray();e.bindVertexArray(g),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0);function u(t){const a=e.createProgram();for(const[r,i]of[[e.VERTEX_SHADER,Et],[e.FRAGMENT_SHADER,t]]){const c=e.createShader(r);if(e.shaderSource(c,i),e.compileShader(c),!e.getShaderParameter(c,e.COMPILE_STATUS))throw new Error(e.getShaderInfoLog(c));e.attachShader(a,c)}if(e.bindAttribLocation(a,0,"a"),e.linkProgram(a),!e.getProgramParameter(a,e.LINK_STATUS))throw new Error(e.getProgramInfoLog(a));const n={},o=e.getProgramParameter(a,e.ACTIVE_UNIFORMS);for(let r=0;r<o;r++){const i=e.getActiveUniform(a,r).name;n[i.replace("[0]","")]=e.getUniformLocation(a,i)}return{p:a,u:n}}function x(t,a,{half:n,wrap:o=e.REPEAT,mips:r=!0}={}){const i=e.createTexture();e.bindTexture(e.TEXTURE_2D,i);const c=r?Math.floor(Math.log2(Math.max(t,a)))+1:1;return e.texStorage2D(e.TEXTURE_2D,c,n?e.RGBA16F:e.RGBA8,t,a),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,r?e.LINEAR_MIPMAP_LINEAR:e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,o),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,o),i}const X=e.createFramebuffer();function he(t,a,n){e.bindFramebuffer(e.FRAMEBUFFER,t?X:null),t&&e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0),e.viewport(0,0,a,n)}const L=(t,a,n=e.TEXTURE_2D)=>{e.activeTexture(e.TEXTURE0+t),e.bindTexture(n,a)},ve=()=>e.drawArrays(e.TRIANGLES,0,3),Be=u(Rt(f?14:20)),Xe=u(_t(f?26:42)),lt=u(Tt),ft=u(bt),ut=u(At),R=f?1024:2048,Z=x(R,R,{half:!!d}),He=x(R,R),qe=x(R,R);e.enable(e.SCISSOR_TEST);const pe=8;for(const[t,a]of[[lt,Z],[ft,He],[ut,qe]]){e.useProgram(t.p),he(a,R,R),L(0,a===Z?null:Z),t.u.h&&e.uniform1i(t.u.h,0),t.u.px&&e.uniform1f(t.u.px,R);for(let n=0;n<pe;n++)e.scissor(0,n*R/pe,R,R/pe),ve(),e.flush();L(0,a),e.generateMipmap(e.TEXTURE_2D),p&&a!==Z&&e.texParameterf(e.TEXTURE_2D,p.TEXTURE_MAX_ANISOTROPY_EXT,f?4:8)}e.disable(e.SCISSOR_TEST),e.deleteTexture(Z);const xe=new Uint8Array(256*256*4);let C=1234567;for(let t=0;t<xe.length;t++)C^=C<<13,C^=C>>>17,C^=C<<5,xe[t]=C>>>8;const mt=x(256,256,{mips:!1});e.texSubImage2D(e.TEXTURE_2D,0,0,0,256,256,e.RGBA,e.UNSIGNED_BYTE,xe),await Promise.race([document.fonts.load('800 200px "Sofia Sans Extra Condensed"',"MOIHUGALTR0123456789"),new Promise(t=>setTimeout(t,2500))]);const dt=["MOI","2026","2022","2020","2019","HUGO","MAALI","THRIL","1","2","3","4","5","6","7","8"],A=f?256:512,ye={},ht=(()=>{const t=document.createElement("canvas");t.width=t.height=A*4;const a=t.getContext("2d",{willReadFrequently:!0});a.fillStyle="#fff",a.textBaseline="alphabetic",dt.forEach((h,w)=>{const E=w%4*A,_=(w>>2)*A,T=A*.07;if(ye[h]=[w%4/4,(w>>2)/4,.25,.25],!h)return;a.save(),a.font=`800 ${A}px "Sofia Sans Extra Condensed", "Arial Narrow", sans-serif`;const l=a.measureText(h),me=l.actualBoundingBoxLeft+l.actualBoundingBoxRight,re=l.actualBoundingBoxAscent+l.actualBoundingBoxDescent;a.translate(E+T,_+T),a.scale((A-2*T)/me,(A-2*T)/re),a.fillText(h,l.actualBoundingBoxLeft,l.actualBoundingBoxAscent),a.restore(),a.clearRect(E,_+A*.485,A,A*(h.length>1?.018:.03))});const n=a.getImageData(0,0,A*4,A*4).data,o=A*4;let r=new Float32Array(o*o),i=new Float32Array(o*o);for(let h=0;h<o*o;h++)r[h]=n[h*4+3];const c=f?1:2;for(let h=0;h<2;h++)for(const w of[1,o]){for(let E=0;E<o*o;E++){let _=0;for(let T=-c;T<=c;T++)_+=r[Math.min(o*o-1,Math.max(0,E+T*w))];i[E]=_/(2*c+1)}[r,i]=[i,r]}const s=new Uint8Array(o*o*4);for(let h=0;h<o*o;h++)s[h*4]=r[h];const v=x(o,o,{wrap:e.CLAMP_TO_EDGE});return e.texSubImage2D(e.TEXTURE_2D,0,0,0,o,o,e.RGBA,e.UNSIGNED_BYTE,s),e.generateMipmap(e.TEXTURE_2D),p&&e.texParameterf(e.TEXTURE_2D,p.TEXTURE_MAX_ANISOTROPY_EXT,8),v})(),ge=N.filter(t=>t.pool),M=1024,z=640,we=e.createTexture();e.bindTexture(e.TEXTURE_2D_ARRAY,we),e.texStorage3D(e.TEXTURE_2D_ARRAY,11,e.RGBA8,M,z,ge.length),e.texParameteri(e.TEXTURE_2D_ARRAY,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.texParameteri(e.TEXTURE_2D_ARRAY,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D_ARRAY,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),p&&e.texParameterf(e.TEXTURE_2D_ARRAY,p.TEXTURE_MAX_ANISOTROPY_EXT,4),ge.forEach((t,a)=>{t.layer=a,t.lit=0});function Ce(t,a,n,o){const r=document.createElement("canvas");r.width=M,r.height=z;const i=r.getContext("2d",{willReadFrequently:!0}),c=Math.min(n/t.w,o/t.h),s=t.w*c,v=t.h*c;i.imageSmoothingQuality="high",i.drawImage(a,(n-s)/2,0,s,v,0,0,M,z),t.lum==="auto"&&(t.lum=vt(i)),L(4,we,e.TEXTURE_2D_ARRAY),e.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,t.layer,M,z,1,e.RGBA,e.UNSIGNED_BYTE,r),e.generateMipmap(e.TEXTURE_2D_ARRAY),t.lit=1,ee=!0}function vt(t){const a=t.getImageData(0,0,M,z).data;let n=0,o=0;for(let r=0;r<a.length;r+=388)n+=(.3*a[r]+.6*a[r+1]+.1*a[r+2])/255,o++;return Math.min(1.5,Math.max(.5,1.75-1.5*n/o))}function pt(t){const a=document.createElement("canvas");a.width=M,a.height=z;const n=a.getContext("2d");n.fillStyle="#16407f",n.fillRect(0,0,M,z),n.fillStyle="#f1efe8",n.textAlign="center",n.textBaseline="middle";const o=t.split(" "),r=[""],i=s=>n.font=`800 ${s}px "Sofia Sans Extra Condensed", "Arial Narrow", sans-serif`;i(200);for(const s of o){const v=r.at(-1),h=v?v+" "+s:s;v&&n.measureText(h).width>M*.8?r.push(s):r[r.length-1]=h}const c=Math.min(420,z*.84/r.length/.92,200*M*.84/Math.max(...r.map(s=>n.measureText(s).width)));return i(c),r.forEach((s,v)=>n.fillText(s,M/2,z/2+(v-(r.length-1)/2)*c*.92)),a}let ee=!0;ge.map(async t=>{const a=document.querySelectorAll("section")[N.indexOf(t)],n=a.querySelector(".pic");if(!n)return Ce(t,pt(a.querySelector("h2").textContent),M,z);const o=new Image;o.src=n.src,await o.decode(),Ce(t,o,o.naturalWidth,o.naturalHeight)}),Ue.classList.add("gl"),document.fonts.ready.then(()=>Q());const K=[...document.querySelectorAll("section")],te=K.map(t=>t.querySelector(".cap")),Ee=[...document.querySelectorAll("nav a")];let H=0,I=0,q=1,k=1,ie=1,ae=null,$=!1,j=1;function Q(){q=innerWidth,k=innerHeight,$=q<760||q/k<1;const t=Math.min(devicePixelRatio||1,f?1.6:1.5),n=Math.min(1,Math.sqrt((f?1e6:26e5)/(q*k*t*t)))*t*ie,o=Math.max(2,Math.round(q*n)),r=Math.max(2,Math.round(k*n));(o!==H||r!==I)&&(H=de.width=o,I=de.height=r,ae&&e.deleteTexture(ae),ae=x(H,I,{half:!!d,wrap:e.CLAMP_TO_EDGE})),j=K[1].offsetTop-K[0].offsetTop;for(const i of N){const c=i.pitch*Math.PI/180,s=Math.cos(c),v=Math.sin(c),h=i.c+i.H,w=i.D*s+h*v,E=i.D*v-h*s,_=$?i.fh:i.fw,T=$?i.ath:i.at;i.tanx=i.w/w/(2*_),i.sx=T[0]*2-1;const l=i.tanx*k/q;i.sy=1-T[1]*2-E/w/l}te.forEach(i=>{i._fit=Math.min(1,(k-($?90:76))/i.offsetHeight)}),ee=!0}addEventListener("resize",Q),Q();const xt=t=>W(t,t*t*t*(t*(t*6-15)+10),.86),O={};function ce(t){t=Math.min(V-1,Math.max(0,t));const a=Math.min(V-2,Math.floor(t)),n=t-a,o=xt(n),r=N[a],i=N[a+1];for(const c of["s","u","pitch","tanx","sx","sy","F","ap","wet","sun","day"])O[c]=W(r[c],i[c],o);return O.c=Math.exp(W(Math.log(r.c),Math.log(i.c),o))*(1+1.1*Math.sin(Math.PI*o)**2),O.i=a,O.f=n,O.x=t,O}const yt=t=>{let a=0,n=V-1;for(let o=0;o<40;o++){const r=(a+n)/2;ce(r).s<t?a=r:n=r}return a},Te=Array.from({length:6},()=>({x:0,y:0,t:-99,a:0}));let gt=0;const G=t=>new Float32Array(4*t),be=G(2),Ae=G(2),Re=G(2),_e=G(2),Me=G(3),De=G(3),Oe=G(6),Ge=new Float32Array(32);for(let t=0;t<8;t++)Ge.set(ye[t+1],t*4);const Pe=[0,0,0,1];let oe=new Float32Array(9),se=null;function Ye(t,a,n){const o=ce(t),r=ct(o.u,o.s);Pe.splice(0,4,...r);const i=o.pitch*Math.PI/180,c=Math.cos(i),s=Math.sin(i),[v,h,w,E]=r;oe.set([E,-w,0,w*s,E*s,c,w*c,E*c,-s]);const _=o.tanx*I/H,T=se===null||!n?0:Math.min(.005,Math.abs(o.s-se)/n*.001);se=o.s,e.useProgram(Be.p);const l=Be.u;he(ae,H,I),L(0,He),L(1,qe),L(2,mt),L(3,ht),L(4,we,e.TEXTURE_2D_ARRAY),e.uniform1i(l.tH,0),e.uniform1i(l.tS,1),e.uniform1i(l.tN,2),e.uniform1i(l.tT,3),e.uniform1i(l.tI,4),e.uniformMatrix3fv(l.R,!1,oe),e.uniform3f(l.cam,v,h,o.c),e.uniform2f(l.tanv,o.tanx,_),e.uniform2f(l.shift,o.sx,o.sy),e.uniform2f(l.px,1/H,1/I);const me=(D,b)=>(D%b+b)%b;e.uniform2f(l.camT,me(v,rt),me(h,rt)),e.uniform2f(l.camN,v+64,h+64),e.uniform2f(l.vel,w*T,E*T),e.uniform1f(l.time,U?0:a%600),e.uniform1f(l.wet,o.wet),e.uniform1f(l.sun,o.sun),e.uniform1f(l.day,o.day);const re=W(6,13,J(50,100,o.s))*Math.PI/180,ot=W(38,58,J(40,100,o.s))*Math.PI/180;e.uniform3f(l.sunD,Math.sin(ot)*Math.cos(re),Math.cos(ot)*Math.cos(re),Math.sin(re)),e.uniform1f(l.stag,N[0].s+.3),be.fill(0),Ae.fill(0),Re.fill(0),_e.fill(0),Me.fill(0),De.fill(0);const nt=[0,0];[o.i,o.i+1].forEach((D,b)=>{const m=N[D],Y=ct(m.u,m.s);m.pool&&(be.set(Y,b*4),Ae.set([m.w/2/m.D*1.18,(m.c+m.H)/m.D/m.c,m.h/2/m.D/m.c*1.12,1],b*4),Re.set([Y[0]+Y[2]*m.D-v,Y[1]+Y[3]*m.D-h,Y[2],Y[3]],b*4),_e.set([m.w/2,m.z0,m.h,m.layer],b*4),nt[b]=m.lit*m.lum*(1-J(.45,.92,Math.abs(o.x-D))))}),[o.i-1,o.i,o.i+1].forEach((D,b)=>{const m=N[D];m&&m.word&&(Me.set([m.u,m.s+m.D*1.06,m.w*1.14,m.l],b*4),De.set(ye[m.word],b*4))}),e.uniform4fv(l.pudP,be),e.uniform4fv(l.pudF,Ae),e.uniform4fv(l.panA,Re),e.uniform4fv(l.panB,_e),e.uniform1fv(l.panI,nt),e.uniform4fv(l.decA,Me),e.uniform4fv(l.decB,De),e.uniform4fv(l.digit,Ge),Te.forEach((D,b)=>{const m=a-D.t;Oe.set([D.x-v,D.y-h,m,m<2.6?D.a*Math.exp(-m*1.5):0],b*4)}),e.uniform4fv(l.rip,Oe),ve(),L(0,ae),e.generateMipmap(e.TEXTURE_2D),e.useProgram(Xe.p);const F=Xe.u;he(null,H,I),e.uniform1i(F.tC,0),e.uniform2f(F.res,H,I);const wt=I/2/_;e.uniform4f(F.dof,-c*2*_/o.c,-(c*(-1-o.sy)*_-s)/o.c,1/o.F,o.ap/2*wt),e.uniform1f(F.maxc,I*.032),e.uniform1f(F.expo,W(1.45,.92,o.day)),e.uniform1f(F.seed,U?1:Math.floor(a*24)%97),$?e.uniform4f(F.shade,.42,.1,1.2,.56):e.uniform4f(F.shade,.08,.47,.6,.9),e.uniform1f(F.shadeK,W(.6,.82,o.day)),ve(),We(o.x)}let Ve=-1;function We(t){const a=Math.round(t);if(te.forEach((n,o)=>{const r=t-o,i=1-J(.2,.4,Math.abs(r));if(!(i>.01)){n._on!==!1&&(n.style.opacity=0,n.style.visibility="hidden",n._on=!1);return}n._on=!0,n.style.visibility="visible",n.style.opacity=i,n.style.pointerEvents=i>.5?"":"none";const s=U?0:r*k*.24,v=(U?1:1+r*.12)*n._fit;n.style.transform=`translate3d(0,${$?s+"px":`calc(-50% + ${s}px)`},0) scale(${v})`}),a!==Ve){Ve=a;let n=null;Ee.forEach(o=>{K.findIndex(i=>"#"+i.id===o.hash)<=a&&(n=o)}),Ee.forEach(o=>o===n?o.setAttribute("aria-current","true"):o.removeAttribute("aria-current"))}}const ne=()=>Math.min(V-1,Math.max(0,scrollY/j));let y=ne(),S=null,Ke=!1;if(location.hash){const t=K.findIndex(a=>"#"+a.id===location.hash);t>0&&(scrollTo(0,t*j),y=t)}const $e=t=>{ze(),scrollTo({top:t*j,behavior:"instant"}),Math.abs(t-y)>2.5&&(y=t-Math.sign(t-y)*1.2)};document.addEventListener("click",t=>{const a=t.target.closest('a[href^="#"]');if(!a)return;t.preventDefault();const n=K.findIndex(o=>"#"+o.id===a.hash);n>=0&&$e(n)}),addEventListener("keydown",t=>{if(t.target.tagName==="BUTTON"&&t.key===" ")return;ze();const a=Math.round(ne());if(["ArrowDown","PageDown","ArrowRight"," "].includes(t.key)&&!t.shiftKey)t.preventDefault(),Ne(Math.min(V-1,a+1));else if(["ArrowUp","PageUp","ArrowLeft"," "].includes(t.key))t.preventDefault(),Ne(Math.max(0,a-1));else if(t.key==="Tab"){const n=[...te[a].querySelectorAll("a,button")],o=n.indexOf(document.activeElement),r=t.shiftKey?-1:1,i=document.activeElement.closest?.("header");if(i&&!t.shiftKey&&document.activeElement!==Ee.at(-1)||i&&t.shiftKey)return;let c=a,s=o+r,v=n;if(i)s=0;else if(o<0)return;for(;!v[s];){if(c+=r,!te[c])return;v=[...te[c].querySelectorAll("a,button")],s=r>0?0:v.length-1}t.preventDefault(),c!==a&&($e(c),y=c),We(y),v[s].focus({preventScroll:!0})}});const Ne=t=>scrollTo({top:t*j,behavior:U?"instant":"smooth"});function ze(){S&&(S=null,je.textContent="Run it for me")}["wheel","touchstart"].forEach(t=>addEventListener(t,ze,{passive:!0}));const je=document.getElementById("run"),Qe=document.getElementById("ran");je.addEventListener("click",()=>{if(U)return Ne(V-1);S={s:ce(y).s,straight:0}});const Je=(t,a)=>{const n=O,o=n.tanx*k/q,r=(t/q*2-1-n.sx)*n.tanx,i=(1-a/k*2-n.sy)*o,c=[0,1,2].map(v=>oe[v]*r+oe[3+v]*i+oe[6+v]);if(c[2]>-.02)return null;const s=n.c/-c[2];return[Pe[0]+c[0]*s,Pe[1]+c[1]*s]};let le=null;const Ze=(t,a)=>{if(!a||U)return;const n=Te[gt++%6];n.x=a[0],n.y=a[1],n.t=fe,n.a=t};addEventListener("pointerdown",t=>{t.target.closest("a,button")||Ze(1,Je(t.clientX,t.clientY))}),addEventListener("pointermove",t=>{if(t.pointerType!=="mouse")return;const a=Je(t.clientX,t.clientY);a&&(!le||Math.hypot(a[0]-le[0],a[1]-le[1])>.11)&&(le=a,Ze(.38,a))});let fe=0,Ie=0,Le=!1,et=!1,ke=0,Se=0,ue=0,tt=!1;function at(t){if(requestAnimationFrame(at),Ke)return;const a=Math.min(.1,(t-Ie)/1e3||.016),n=t-Ie;if(Ie=t,fe+=a,S){S.s+=Mt*a;const s=N[V-1].s;y=yt(Math.min(S.s,s)),scrollTo(0,y*j),S.s>=s&&(S=null,Qe.hidden=!1,setTimeout(Q),Qe.textContent="You just ran the whole thing without getting your shoes wet.")}else if(U)y=Math.round(ne());else{const s=ne();y+=(s-y)*(1-Math.exp(-a*6.5)),Math.abs(s-y)<1e-4&&(y=s)}const o=et,r=et=!S&&Math.abs(ne()-y)<.001,i=Te.some(s=>fe-s.t<2.6);if(r&&!o&&(ee=!0,se=null),r&&!ee&&(U||!i&&(Le=!Le,Le||ce(y).wet<=0))||(ee=!1,Ye(y,fe,a),tt||document.hidden||r||n>400)||(ke+=n,++Se<30))return;const c=ke/Se;ke=Se=0,ue&&c>ue*.92?(ie/=.8,tt=!0,Q()):c>24&&ie>.5?(ue=c,ie*=.8,Q()):ue=0}de.addEventListener("webglcontextlost",t=>{t.preventDefault(),Ke=!0,Ue.classList.remove("gl")}),Ye(y,0,0),requestAnimationFrame(at)}
