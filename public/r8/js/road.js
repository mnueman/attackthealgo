// The ground at night: wet asphalt with standing water, the car mirrored in it, the light of the two low beams on it. Same maps and same logic as asphalt() in blender/scripts/hero.py.
import { PROF } from './shade.js';
const H = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler3D;precision highp sampler2DArrayShadow;
`;
// the road reaches 7 m to the sides, 13 m ahead and 7 m behind the front axle, then it is gone
export const ROADV = H + `uniform mat4 uVP;uniform vec2 uJit;uniform float uTurnY;out vec3 vW;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vW=vec3(p.x*7.,p.y*10.-3.,0.);gl_Position=uVP*vec4(vW,1.);gl_Position.xy+=uJit*gl_Position.w;gl_Position.y*=uTurnY;}`;
const FADE = `float gone(vec2 p){return 1.-clamp((length(vec2(p.x/7.,(p.y+3.)/10.))-.4)/.6,0.,1.);}
`;
// grey pictures -> what the shader reads: slopes, their square (so that a far, averaged stone still scatters light), height; brightness, roughness, stains
export const PACKF = H + `uniform sampler2D uA,uB,uC;uniform int uWhat;out vec4 o;void main(){vec2 u=gl_FragCoord.xy/vec2(textureSize(uA,0));float a=texture(uA,u).r,b=texture(uB,u).r,c=texture(uC,u).r;if(uWhat==0){vec2 n=vec2(a,b)*2.-1.;o=vec4(a,b,min(1.,dot(n,n)*1.5),1.);}else if(uWhat==1)o=vec4(a*a*2.,b,c,1.);else o=vec4(a,b,0.,1.);}`;
// nothing of the mirrored car has to be worked out where the car itself hides the road
export const MASKF = H + FADE + `bool discarded(vec4 v){return v.a>0.&&v.z<.999/gl_FragCoord.w;}in vec3 vW;uniform sampler2D uVel;uniform vec2 uRes,uFull;void main(){vec2 k=gl_FragCoord.xy/uRes;k.y=1.-k.y;ivec2 p=ivec2(k*uFull);if(gone(vW.xy)<=0.||discarded(texelFetch(uVel,p,0)))discard;gl_FragDepth=1.;}`;
// how much of the roof lamp and of each beam reaches the road, summed up over many spots of the lamps
export const GNDF = H + `uniform sampler2DArrayShadow uShadow;uniform mat4 uSM[8];uniform vec2 uRes;uniform vec3 uW;out vec4 o;float see(int j,vec3 w){vec4 p=uSM[j]*vec4(w,1.);vec3 e=p.xyz/p.w*.5+.5;return p.w<=0.||e.z>=1.||any(lessThan(e.xy,vec2(0.)))||any(greaterThan(e.xy,vec2(1.)))?1.:texture(uShadow,vec4(e.xy,float(j),e.z-4e-5));}
void main(){vec2 u=gl_FragCoord.xy/uRes;vec3 w=vec3(u.x*14.-7.,u.y*20.-13.,.002);o=vec4(see(0,w)*uW.x,see(7,w)*uW.y,see(7,w)*uW.z,0.);}`;
// what lies mirrored in still water moves with the car's own depth, not with the water
export const ROADVELF = H + `in vec3 vW;uniform sampler2D uRefZ,uWet;uniform mat4 uVP,uPVP,uIMir;uniform vec2 uRes,uFull;out vec4 o;void main(){if(texture(uWet,(vW.xy+vec2(8.,6.8))/16.).r<.5)discard;vec2 k=gl_FragCoord.xy/uFull;k.y=1.-k.y;ivec2 p=ivec2(k*uRes);float z=texelFetch(uRefZ,p,0).r;if(z>=1.||z<=0.)discard;vec4 w=uIMir*vec4(k*2.-1.,z*2.-1.,1.);vec4 m=vec4(w.xy/w.w,-w.z/w.w,1.),a=uVP*m,b=uPVP*m;o=vec4((a.xy/a.w-b.xy/max(b.w,1e-4))*.5,1./gl_FragCoord.w,1.);}`;
// the two low beams, spot() in hero.py: 9000 W, 52 degrees, soft rim, a flat upper edge and brightest just under it
export const BEAM = `uniform vec3 uBeam[2],uBdir[2];uniform float uBpow;
float low(float z){float x=.5+1.6*z;return x<.26?mix(.10,.45,clamp(x/.26,0.,1.)):x<.40?mix(.45,.85,(x-.26)/.14):x<.485?mix(.85,1.,(x-.40)/.085):x<.508?mix(1.,.04,(x-.485)/.023):mix(.04,0.,clamp((x-.508)/.492,0.,1.));}
float beam(int i,vec3 d){return low(d.z)*smoothstep(0.,1.,(dot(d,uBdir[i])-.898794)/.0860);}
`;
export const ROADF = H + `in vec3 vW;out vec4 o;uniform sampler2D uStA,uStB,uWet,uRef,uGnd;uniform vec3 uEye,uWorld,cC[16],cU[16],cV[16],cN[16],cL[16];uniform vec4 cS[16];uniform vec4 uPt[48];uniform float uPw[48],uFl[16],uDim,uFoot;uniform int uNP,uNL,uHand,uK,uView;uniform vec2 uRes,uFull,uUse,uRn;uniform mat4 uMir;uniform float uPx,uBias;uniform vec4 uGl[10];uniform vec3 uGc[2];
` + FADE + PROF + BEAM + `
vec3 cards(vec3 P,vec3 l,float rad,float top){vec3 o=vec3(0.);if(uHand>=0){float c=dot(l,cN[uHand]);if(c>1e-3){float t=dot(cC[uHand]-P,cN[uHand])/c;if(t>0.)o=cL[uHand]*(uFl[uHand]*wand(P+l*t-cC[uHand],uHand,rad*t/max(c,.12)));}}for(int j=0;j<uNL;j++){if(j==uHand||uFl[j]<=0.||uFl[j]>=top)continue;float c=dot(l,cN[j]);if(c<1e-3)continue;float t=dot(cC[j]-P,cN[j])/c;if(t<=0.)continue;vec3 q=P+l*t-cC[j];o+=cL[j]*(uFl[j]*card(q,j,rad*t/max(c,.12)));}return o;}
vec3 vndf(vec3 V,float a,vec2 u){vec3 h=normalize(vec3(a*V.xy,V.z));float ph=6.2831853*u.x,z=(1.-u.y)*(1.+h.z)-h.z,s=sqrt(clamp(1.-z*z,0.,1.));vec3 c=vec3(s*cos(ph),s*sin(ph),z)+h;return normalize(vec3(a*c.xy,max(1e-6,c.z)));}
float lam(float z,float a){float q=a*a*(1.-z*z);return .5*(sqrt(1.+q/max(z*z,1e-8))-1.);}
// how far a ray from the road goes until it meets the car, taken as its box
float hit(vec3 p,vec3 l){vec3 i=1./(l+vec3(1e-5)),a=(vec3(-.97,-1.,.11)-p)*i,b=(vec3(.97,3.44,1.2)-p)*i,n=min(a,b),f=max(a,b);float t0=max(n.x,max(n.y,n.z)),t1=min(f.x,min(f.y,f.z));return t1>max(t0,0.)?max(t0,.04):clamp(max(max(n.x,n.y),.3),.3,3.);}
vec4 mir(vec3 p,vec3 l,float rad){float t=hit(p,l);vec3 X=p+l*t;vec4 q=uMir*vec4(X,1.);vec2 u=q.xy/q.w*.5+.5;float r=rad*t*uPx/q.w,lod=clamp(log2(max(1.,2.*r)),0.,7.);vec2 e=.5*exp2(lod)/uRes;vec4 m=textureLod(uRef,clamp(u,e,1.-e)*uUse,lod);float x=max(m.r,max(m.g,m.b));m.rgb*=x>.6?.6/x:1.;return m;}
float dielectric(float c,float e){float g=sqrt(e*e-1.+c*c),A=(g-c)/(g+c),B=(c*(g+c)-1.)/(c*(g-c)+1.);return .5*A*A*(1.+B*B);}
// rough mirror towards one point of light: distribution, shadowing, Fresnel; the cosine to the light is in it
float glint(vec3 n,vec3 V,vec3 d,float al,float nv,float Lv){float a=dot(n,d);if(a<=0.)return 0.;vec3 h=normalize(d+V);float nh=dot(n,h),e=nh*nh*(al*al-1.)+1.,D=al*al/(3.14159265*e*e),f=1.-dot(h,V);f=f*f*f*f*f;return min(D,60.)*(.04+.96*f)/(4.*nv*(1.+Lv+lam(max(a,1e-3),al)));}
void main(){
 float fd=gone(vW.xy);if(fd<=0.){o=vec4(0.);return;}vec3 V=normalize(uEye-vW);
 vec2 w=texture(uWet,(vW.xy+vec2(8.,6.8))/16.).rg,q=mat2(.932327,.361615,-.361615,.932327)*(vW.xy/2.4),st=vec2(q.x,-q.y);vec4 A=texture(uStA,st,uBias),B=texture(uStB,st,uBias);
 float lost=clamp(textureQueryLodX(st)/5.,0.,1.),lvl=w.r-(B.b-.5)*.55,sp=.10*lost,pud=clamp((lvl-.40+sp)/(.22+2.*sp),0.,1.),dmp=clamp((lvl-.02)/.40,0.,1.);
 vec3 kd=vec3(1.0177,.9997,.8919)*(B.r*.5*(1.-(.74+.16*dmp))*(1.-(1.-w.g)*.45));float ro=clamp(.40+.35*B.g-.24*dmp,.02,1.),s=.60*(1.-.92*pud);
 vec2 g=A.rg*2.-1.;float nz=sqrt(max(.05,1.-dot(g,g))),va=max(0.,A.b/1.5-dot(g,g));vec3 n=normalize(mix(vec3(0.,0.,1.),vec3(g,nz),s));float al=min(1.,sqrt(ro*ro*ro*ro+va*s*s));
 float nv=dot(n,V);if(nv<.03)n=normalize(n+V*(.03-nv));nv=max(dot(n,V),1e-3);{vec3 r=reflect(-V,n);if(r.z<.01)n=normalize(normalize(r+vec3(0.,0.,.012-r.z))+V);nv=max(dot(n,V),1e-3);}
 vec3 T=normalize(cross(vec3(0.,1.,0.),n)),Bt=cross(n,T),v=vec3(dot(T,V),dot(Bt,V),nv),c=vec3(0.);float Lv=lam(nv,al),kk=1./float(uK);
 vec4 gv=texture(uGnd,vec2((vW.x+7.)/14.,(vW.y+13.)/20.));
 // the stone: many directions of its rough mirror, each meets the car, the roof lamp or the dark hall
 for(int i=0;i<uK;i++){vec2 u=fract(vec2((float(i)+.5)*kk,fract(float(i)*.61803399+.5))+uRn);vec3 h=vndf(v,al,u.yx);float vh=max(dot(v,h),1e-4);vec3 l=2.*vh*h-v;if(l.z<=0.)continue;float e=(h.x*h.x+h.y*h.y)/(al*al)+h.z*h.z,D=1./(3.14159265*al*al*e*e),pdf=D/((1.+Lv)*4.*nv),om=min(uFoot*kk/max(pdf,1e-6),6.3),G=(1.+Lv)/(1.+Lv+lam(l.z,al)),f=dielectric(vh,1.5);
  vec3 L=T*l.x+Bt*l.y+n*l.z;float hz=clamp(1.+1.5*L.z/max(.05,sqrt(om)),0.,1.);L.z=max(L.z,.004);L=normalize(L);float rad=sqrt(om*.3183);vec4 m=mir(vW,L,rad);c+=f*G*hz*(m.rgb+(cards(vW,L,rad,.5)+uWorld)*(1.-m.a));}
 c*=kk;
 vec3 E=uWorld*mix(.4,1.,gv.r);for(int i=0;i<uNP;i++){int j=int(uPt[i].w);if(uFl[j]<.5)continue;vec3 d=uPt[i].xyz-vW;float r2=dot(d,d);d/=sqrt(r2);float a=dot(n,d),b=dot(cN[j],d);if(a>0.&&b>0.){vec3 k=cL[j]*(uPw[i]*b/r2*gv.r);E+=k*(a*.31830989);c+=k*glint(n,V,d,al,nv,Lv);}}
 // the beams: light on the stones, and the glint of the wet ones that lean the right way
 for(int i=0;i<2;i++){vec3 d=uBeam[i]-vW;float r2=dot(d,d);d/=sqrt(r2);float k=beam(i,-d)*uBpow*(i==0?gv.g:gv.b)/r2;if(k<=0.)continue;float a=max(dot(n,d),0.);E+=vec3(.93,.97,1.)*(k*a*.31830989);c+=vec3(.93,.97,1.)*(k*glint(n,V,d,al,nv,Lv));}
 // daytime lights and tail lights as a few points: they lie too steep for the mirrored picture
 for(int i=0;i<10;i++){if(uGl[i].w<=0.)continue;vec3 d=uGl[i].xyz-vW;float r2=dot(d,d);d/=sqrt(r2);float s=i<6?-1.:1.,b=max(0.,dot(vec3(uGl[i].x>0.?-.35:.35,-.93*s,0.),d))*uGl[i].w/r2;if(b<=0.)continue;vec3 k=uGc[i<6?0:1]*b;E+=k*(max(dot(n,d),0.)*.31830989);c+=k*glint(n,V,d,al,nv,Lv);}
 c+=kd*E*.96;
 // standing water: a clear mirror over it
 if(pud>0.){float F=dielectric(max(V.z,1e-3),1.33)*pud;vec2 k=gl_FragCoord.xy/uFull;k.y=1.-k.y;vec4 m=textureLod(uRef,clamp(k,.5/uRes,1.-.5/uRes)*uUse,0.);vec3 L=reflect(-V,vec3(0.,0.,1.));c=c*(1.-F)+F*(m.rgb+(cards(vW,L,.004,2.)+uWorld)*(1.-m.a));}
 if(uView==1)c=vec3(gv.r);if(uView==3)c=vec3(pud,dmp,0.);if(uView==5)c=vec3(gv.rgb);
 o=vec4(min(c*fd*uDim,vec3(14.)),1.);}`.replace('textureQueryLodX(st)', 'max(0.,.5*log2(max(dot(dFdx(st),dFdx(st)),dot(dFdy(st),dFdy(st))))+11.-2.)');
// The air: what hangs in it takes light from the two beams and from a hidden lamp behind the car and sends a little of it to the eye. Worked out along every view ray at half size,
// evenly by angle round each lamp (so the bright part near the lamp costs no extra steps), ended by the car or the road. Second picture channel: how far the ray went, for a clean outline.
export const AIRF = H + BEAM + `out vec4 o;uniform sampler2D uDep;uniform sampler3D uNoise;uniform sampler2DArrayShadow uBack;uniform mat4 uIVP,uBM;uniform vec3 uEye,uFwd,uLamp,uLdir,uLamp2;uniform float uLamp2r;uniform vec4 uAir;uniform vec2 uMix;uniform vec2 uRes,uNear;uniform float uTime,uSeed,uDens;uniform int uHalf;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float hg(float c){float g=.62;float q=1.+g*g-2.*g*c;return .0795775*(1.-g*g)/(q*sqrt(q));}
float thick(vec3 p){if(uDens<=0.)return 1.;vec3 q=p*vec3(.045,.045,.075)+vec3(uTime*.0011,uTime*.0007,-uTime*.0004);return max(.25,1.+uDens*((textureLod(uNoise,q,1.).r-.5)*3.+(textureLod(uNoise,q*2.3+.37,1.).r-.5)*1.5));}
// steps between two places of the ray, evenly by the angle seen from the lamp
#define WALK(L,N) vec3 q=L-uEye;float tc=dot(q,d),D=max(.02,sqrt(max(0.,dot(q,q)-tc*tc))),a0=atan((t0-tc)/D),a1=atan((t1-tc)/D),da=(a1-a0)/float(N);for(int i=0;i<N;i++){float t=tc+D*tan(a0+(float(i)+j)*da);vec3 p=uEye+d*t,l=p-L;float r=sqrt(D*D+(t-tc)*(t-tc));l/=max(r,1e-3);float w=da/D*exp(-.016*(t+r))*.016*hg(-dot(l,d))*thick(p);
void main(){ivec2 f=ivec2(gl_FragCoord.xy)*2;vec2 s=(vec2(f)+.5)/uRes*2.-1.;f=min(f,ivec2(uRes)-1);float z=texelFetch(uDep,f,0).r;vec4 b=uIVP*vec4(s,1.,1.);vec3 d=normalize(b.xyz/b.w-uEye);float fw=dot(d,uFwd),w=2.*uNear.x*uNear.y/(uNear.y+uNear.x-(z*2.-1.)*(uNear.y-uNear.x));
 float t0=0.,t1=z>=1.?60.:w/fw;if(uHalf==0){vec3 iv=1./(d+vec3(1e-6)),a=(vec3(-13.,-16.,0.)-uEye)*iv,c=(vec3(13.,14.,6.)-uEye)*iv,mn=min(a,c),mx=max(a,c);t0=max(0.,max(mn.x,max(mn.y,mn.z)));t1=min(t1,min(mx.x,min(mx.y,mx.z)));}
 ivec2 bq=ivec2(gl_FragCoord.xy)&3;float j=fract((float(((bq.x^bq.y)&1)*8+(bq.x&1)*4+(((bq.x^bq.y)>>1)&1)*2+((bq.x>>1)&1))+.5)/16.+uSeed);          // sixteen places between two steps, one for each pixel of a 4 x 4 field; the filter below takes every one of them once: no noise is left
 vec3 c=vec3(0.),cb=vec3(0.),ck=vec3(0.),cp=vec3(0.);
 if(t1>t0){
  if(uAir.x>0.)for(int k=0;k<2;k++){WALK(uBeam[k],10) l.z+=(fract(j*7.13+float(i)*.618)-.5)*.07/max(r,.05);cb+=vec3(.93,.97,1.)*(w*beam(k,l)*716.2*smoothstep(.02,.42,r));}}
  if(uAir.y>0.){WALK(uLamp,12) float e=smoothstep(0.,1.,(dot(l,uLdir)-.642788)/.357212);if(e<=0.)continue;vec4 m=uBM*vec4(p,1.);vec3 h=m.xyz/m.w*.5+.5;vec2 k=vec2(cos(6.283*(j+float(i)*.382)),sin(6.283*(j+float(i)*.382)))*.012;float v=m.w>0.&&h.z<1.&&all(greaterThan(h.xy,vec2(0.)))&&all(lessThan(h.xy,vec2(1.)))?texture(uBack,vec4(h.xy+k,0.,h.z-1e-4)):1.;ck+=vec3(.80,.90,1.)*(w*e*v*55.7*r*r/(r*r+.10));}}
  if(uAir.z>0.){WALK(uLamp2,8) cp+=vec3(.80,.90,1.)*(w*uAir.w*r*r/(r*r+uLamp2r*uLamp2r));}}
 }
 // the bright cores are held back as air() in hero_mix.py does it
 c=cb/(1.+cb/1.2285)*(uAir.x*uMix.x)+ck/(1.+ck/.1309)*(uAir.y*uMix.y)+cp/(1.+cp/.1309)*(uAir.z*uMix.y);o=vec4(c,w);}`;
// laid over the picture: a sliding field of 4 x 4 places of the half size picture, those at the same distance count
export const AIRUP = H + `uniform sampler2D uA,uDep;uniform vec2 uRes,uNear;out vec4 o;void main(){ivec2 p=ivec2(gl_FragCoord.xy);float z=texelFetch(uDep,p,0).r,w=2.*uNear.x*uNear.y/(uNear.y+uNear.x-(z*2.-1.)*(uNear.y-uNear.x));vec2 h=(gl_FragCoord.xy-.5)*.5-.5,b=floor(h),f=h-b;ivec2 m=ivec2(uRes*.5)-1;vec4 s=vec4(0.);for(int y=-1;y<=3;y++)for(int x=-1;x<=3;x++){vec4 a=texelFetch(uA,clamp(ivec2(b)+ivec2(x-0,y-0),ivec2(0),m),0);float k=(x==-1?1.-f.x:x==3?f.x:1.)*(y==-1?1.-f.y:y==3?f.y:1.)*(exp(-abs(a.a-w)/(.08*min(a.a,w)))+1e-4);s+=vec4(a.rgb,1.)*k;}o=vec4(s.rgb/s.a,0.);}`;
