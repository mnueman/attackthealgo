// GLSL of the live car. The finishes themselves come from m/mats.json (Blender node trees, translated by blender/scripts/web_mats.py); this file holds the noise, bump, reflection and light code they call.
// Light: five soft-edged cards like the ones in blender/scripts/piece.py, met by real reflection rays (each lobe is sampled, no approximation of its shape), plus a dim photographed room.
export const VERT = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
layout(location=0) in uvec4 aP;layout(location=1) in vec2 aN;layout(location=2) in vec4 aO;layout(location=3) in vec4 aX0;layout(location=4) in vec4 aX1;
uniform sampler2D uPart,uDyn;uniform mat4 uVP,uCell;uniform vec3 uEye;uniform vec2 uJit;uniform float uApart;uniform sampler2D uVis0,uVis1;uniform int uBaked;centroid out vec4 vV0,vV1;
invariant gl_Position;
out vec3 oP,wP,vW;centroid out vec3 oN,wNi;centroid out vec4 vAO,X0,X1;out vec3 gP;flat out int vPart;flat out float vMir;
vec3 oct(vec2 e){vec3 v=vec3(e,1.-abs(e.x)-abs(e.y));if(v.z<0.)v.xy=(1.-abs(v.yx))*vec2(v.x>=0.?1.:-1.,v.y>=0.?1.:-1.);return normalize(v);}
void main(){int r=int(aP.w);vPart=r;vec3 q=vec3(aP.xyz)/65535.;
 vec4 a=texelFetch(uPart,ivec2(0,r),0),b=texelFetch(uPart,ivec2(1,r),0),c=texelFetch(uPart,ivec2(2,r),0),lo=texelFetch(uPart,ivec2(3,r),0),sz=texelFetch(uPart,ivec2(4,r),0),e=texelFetch(uPart,ivec2(5,r),0),d=texelFetch(uDyn,ivec2(3,r),0);
 vMir=determinant(mat3(a.xyz/sz.xyz,b.xyz/sz.xyz,c.xyz/sz.xyz))<0.?-1.:1.;          // a mirrored copy turns its faces round

 vec4 h=vec4(q,1.);wP=vec3(dot(a,h),dot(b,h),dot(c,h));oP=lo.xyz+q*sz.xyz;gP=vec3(oP.xy-e.zw,0.);oN=oct(aN);mat3 R=transpose(mat3(a.xyz/sz.xyz,b.xyz/sz.xyz,c.xyz/sz.xyz));wNi=normalize(e.y>.5?transpose(inverse(R))*oN:R*oN);
 vec4 w=vec4(wP,1.);if(d.y>.5)w=vec4(dot(texelFetch(uDyn,ivec2(0,r),0),w),dot(texelFetch(uDyn,ivec2(1,r),0),w),dot(texelFetch(uDyn,ivec2(2,r),0),w),1.);w=uCell*w;vW=w.xyz;
 vAO=vec4(aO.xy,min(1.,aO.z*sz.w),min(1.,aO.w*e.x));
#ifdef XL
 X0=texelFetch(uPart,ivec2(6,r),0)+aX0*texelFetch(uPart,ivec2(7,r),0);X1=texelFetch(uPart,ivec2(8,r),0)+aX1*texelFetch(uPart,ivec2(9,r),0);
#else
 X0=X1=vec4(0.);
#endif
 if(uBaked>0){ivec2 vp=ivec2(gl_VertexID&2047,gl_VertexID>>11);vV0=texelFetch(uVis0,vp,0);vV1=texelFetch(uVis1,vp,0);}else vV0=vV1=vec4(1.);
 gl_Position=uVP*w;gl_Position.xy+=uJit*gl_Position.w;if(d.x<.5)gl_Position=vec4(2.,2.,2.,0.);}`;
export const SHVERT = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;layout(location=0) in uvec4 aP;uniform sampler2D uPart,uDyn;uniform mat4 uVP,uCell;
void main(){int r=int(aP.w);vec4 h=vec4(vec3(aP.xyz)/65535.,1.),d=texelFetch(uDyn,ivec2(3,r),0);vec4 w=vec4(dot(texelFetch(uPart,ivec2(0,r),0),h),dot(texelFetch(uPart,ivec2(1,r),0),h),dot(texelFetch(uPart,ivec2(2,r),0),h),1.);if(d.y>.5)w=vec4(dot(texelFetch(uDyn,ivec2(0,r),0),w),dot(texelFetch(uDyn,ivec2(1,r),0),w),dot(texelFetch(uDyn,ivec2(2,r),0),w),1.);gl_Position=uVP*(uCell*w);if(d.x<.5)gl_Position=vec4(2.,2.,2.,0.);}`;
// depth alone, exactly where VERT puts it
export const ZVERT = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;invariant gl_Position;layout(location=0) in uvec4 aP;uniform sampler2D uPart,uDyn;uniform mat4 uVP,uCell;uniform vec2 uJit;
void main(){int r=int(aP.w);vec3 q=vec3(aP.xyz)/65535.;vec4 a=texelFetch(uPart,ivec2(0,r),0),b=texelFetch(uPart,ivec2(1,r),0),c=texelFetch(uPart,ivec2(2,r),0),d=texelFetch(uDyn,ivec2(3,r),0);vec4 h=vec4(q,1.);vec3 wP=vec3(dot(a,h),dot(b,h),dot(c,h));vec4 w=vec4(wP,1.);if(d.y>.5)w=vec4(dot(texelFetch(uDyn,ivec2(0,r),0),w),dot(texelFetch(uDyn,ivec2(1,r),0),w),dot(texelFetch(uDyn,ivec2(2,r),0),w),1.);w=uCell*w;gl_Position=uVP*w;gl_Position.xy+=uJit*gl_Position.w;if(d.x<.5)gl_Position=vec4(2.,2.,2.,0.);}`;
export const VELV = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;invariant gl_Position;layout(location=0) in uvec4 aP;layout(location=1) in vec2 aN;out vec3 vN;flat out float vMir;uniform sampler2D uPart,uDyn,uDynP;
vec3 oct(vec2 e){vec3 v=vec3(e,1.-abs(e.x)-abs(e.y));if(v.z<0.)v.xy=(1.-abs(v.yx))*vec2(v.x>=0.?1.:-1.,v.y>=0.?1.:-1.);return normalize(v);}uniform mat4 uVP,uPVP,uCell,uPCell;uniform int uFloor;uniform vec2 uJit;out vec4 vNow,vWas;
vec4 mv(sampler2D t,int r,vec4 w){return vec4(dot(texelFetch(t,ivec2(0,r),0),w),dot(texelFetch(t,ivec2(1,r),0),w),dot(texelFetch(t,ivec2(2,r),0),w),1.);}
void main(){vMir=1.;vN=vec3(0.,0.,1.);if(uFloor==1){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec4 w=vec4(p.x*7.,p.y*10.-3.,0.,1.);vNow=uVP*w;vWas=uPVP*w;gl_Position=vNow;gl_Position.xy+=uJit*gl_Position.w;return;}
 int r=int(aP.w);vec4 h=vec4(vec3(aP.xyz)/65535.,1.),d=texelFetch(uDyn,ivec2(3,r),0),e=texelFetch(uDynP,ivec2(3,r),0),w=mv(uPart,r,h),o=w;{vec3 a=texelFetch(uPart,ivec2(0,r),0).xyz,b=texelFetch(uPart,ivec2(1,r),0).xyz,c=texelFetch(uPart,ivec2(2,r),0).xyz,z=texelFetch(uPart,ivec2(4,r),0).xyz;mat3 R=mat3(a/z,b/z,c/z);vMir=determinant(R)<0.?-1.:1.;vN=transpose(R)*oct(aN);if(d.y>.5)vN=vec3(dot(texelFetch(uDyn,ivec2(0,r),0).xyz,vN),dot(texelFetch(uDyn,ivec2(1,r),0).xyz,vN),dot(texelFetch(uDyn,ivec2(2,r),0).xyz,vN));vN=mat3(uCell)*vN;}if(d.y>.5)w=mv(uDyn,r,w);if(e.y>.5)o=mv(uDynP,r,o);vNow=uVP*(uCell*w);vWas=uPVP*(uPCell*o);gl_Position=vNow;gl_Position.xy+=uJit*gl_Position.w;if(d.x<.5)gl_Position=vec4(2.,2.,2.,0.);}`;
export const VELF = `#version 300 es
precision highp float;in vec4 vNow,vWas;in vec3 vN;flat in float vMir;layout(location=0) out vec4 o;layout(location=1) out vec4 n;void main(){o=vec4((vNow.xy/vNow.w-vWas.xy/max(vWas.w,1e-4))*.5,vNow.w,1.);n=vec4(normalize(vN)*(gl_FrontFacing==(vMir>0.)?1.:-1.),vNow.w);}`;
export const SHFRAG = `#version 300 es
precision highp float;void main(){}`;
// the face of a lamp, seen blurred by b (meters): squared run-out to all sides as C.card() in Blender draws it; or a wand: light runs out along it, a slim core and a faint wide skirt
export const PROF = `float Fp(float u,float f){float a=abs(u),h=.5-f,k=max(0.,(.5-a)/f),r=a<=h?a:h+f/3.*(1.-k*k*k);return u<0.?-r:r;}float prof(float u,float f,float b){b=b*1.1+.002;return (Fp(u+b,f)-Fp(u-b,f))/(2.*b);}
float runs(float x,float w,float s){float k=1./(1.+s*s*5.2/(w*w));return sqrt(k)*exp(-x*x*k/(w*w)*2.6);}float erw(float x){return tanh(clamp(1.2*x,-9.,9.));}float bx(float x,float w,float s){return .5*(tanh(clamp(1.2*(x+w)/s,-9.,9.))-tanh(clamp(1.2*(x-w)/s,-9.,9.)));}
float card(vec3 q,int j,float b){vec4 S=cS[j];float u=dot(q,cU[j])/S.x,v=dot(q,cV[j])/S.y,bu=b/S.x,bv=b/S.y;if(abs(u)>.5+1.3*bu||abs(v)>.5+1.3*bv)return 0.;return prof(u,S.z,bu)*prof(v,S.w,bv);}
float wand(vec3 q,int j,float b){float x=dot(q,cU[j]),y=dot(q,cV[j]);vec2 h=cS[j].xy*.5;float s=b*.7+.018,w=h.y-y;if(abs(x)>1.9*h.x+2.*b||w<-3.*s||w>7.*h.y+2.*b)return 0.;return runs(x,h.x,s)*(.5+.5*erw(w/s))*exp(-max(w,0.)/(h.y*1.25));}          // one crisp edge, the other side runs out, as in light.js
`;
// ---- everything before and after the translated finish. NL = number of lobes, defines: COAT ANISO SHEEN GLOW TRANS
export const PRE = `precision highp float;precision highp int;precision highp sampler2D;precision highp sampler3D;precision highp sampler2DArrayShadow;
in vec3 oP,wP,vW;centroid in vec3 oN,wNi;centroid in vec4 vAO,X0,X1;in vec3 gP;flat in int vPart;flat in float vMir;uniform int uTick;layout(location=0) out vec4 outC;
uniform sampler2D uPart,uDyn,uPar,uScan,uGrain;uniform sampler3D uNoise,uSlope;uniform sampler2DArrayShadow uShadow;uniform mat4 uCell,uSM[9];uniform vec3 uEye,uWorld;uniform float uGrime,uApart,uGlow,uBias,uFade,uDim;uniform int uK,uPass,uFrame,uView,uSkip;uniform vec4 uTint,uPart1,uSweep;uniform float uFoot;uniform int uZ;uniform float uTexel[9],uSoft[9];uniform vec2 uRn;uniform float uDown;uniform mat2 uTurn;
uniform vec3 cC[16],cU[16],cV[16],cN[16],cL[16];uniform vec4 cS[16];uniform vec4 uPt[48];uniform float uPw[48],uSide,uFilm;uniform int uLoc;uniform int uNP,uNC,uNL,uHand,uBaked;uniform ivec4 uLay[4],uLay2[4];centroid in vec4 vV0,vV1;
vec3 wN,wV,No,dPx,dPy,gR1,gR2;mat3 Rm,Mv;float rim,bk,vDist,gDet,pxW;
struct Sf{vec3 kd,tr,em;vec3 F0[NL],F9[NL];vec2 al[NL],fr[NL];vec3 n[NL];vec3 T;float cw,ca,cf;vec3 cn;float sheen;vec3 sheenC;};
struct Vor{float d;vec3 c,p,g;};
const float PC=20.,TPC=6.4,G2=.62;                      // noise cells per tile, texels per cell, mean square slope of the noise along one axis
float sat(float x){return clamp(x,0.,1.);}float powS(float a,float b){return pow(max(a,0.),b);}float sqrtS(float x){return sqrt(max(x,0.));}float sdiv(float a,float b){return b!=0.?a/b:0.;}float lessT(float a,float b){return a<b?1.:0.;}float moreT(float a,float b){return a>b?1.:0.;}float floorR(float x){return floor(x+.5);}
vec3 rowW(int j){return vec3(Rm[0][j],Rm[1][j],Rm[2][j]);}
vec3 sgrad(float f){return (dFdx(f)*gR1+dFdy(f)*gR2)*gDet;}
float lodOf(vec3 p){vec3 a=dFdx(p),b=dFdy(p);return .5*log2(max(max(dot(a,a),dot(b,b)),1e-12))+log2(TPC)+uBias;}
float vis(float l){return l<=0.?1.:exp2(-.36*l*l-.12*l);}                                                 // share of a noise octave's slope variance that a texel level still shows
float fbm(vec3 p,float det,float ro){float l=lodOf(p),s=0.,a=1.,m=0.;int n=int(det)+uZ;for(int i=0;i<=n;i++){m+=a;if(l<5.)s+=(textureLod(uNoise,p/PC,l).r*2.-1.)*a;a*=ro;p=p.yzx*2.03+vec3(1.7,9.2,4.1);l+=1.02;}return clamp(.5+.5*s/m,0.,1.);}
float fbmD(vec3 p,float det,float ro,out vec3 g,out vec3 w){float l=lodOf(p),s=0.,a=1.,m=0.,k=1.;g=vec3(0.);float lost=0.;int n=int(det)+uZ;for(int i=0;i<=n;i++){m+=a;vec4 t=l<6.?textureLod(uSlope,p/PC,l):vec4(.5);s+=(t.a*2.-1.)*a;vec3 q=t.rgb*4.-2.;int j=i%3;q=j==0?q:j==1?q.zxy:q.yzx;g+=q*(a*k);lost+=a*a*k*k*(1.-vis(l));a*=ro;k*=2.03;p=p.yzx*2.03+vec3(1.7,9.2,4.1);l+=1.02;}float c=.5/m;g*=c;w=vec3(lost*G2*c*c);return .5+s*c;}
vec3 nCol(vec3 p){float l=max(0.,lodOf(p));vec4 t=textureLod(uSlope,p/PC,l);return clamp(.5+vec3(t.a-.5,(t.r-.5)*.76,(t.g-.5)*.76),0.,1.);}
uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 h33(vec3 p){return vec3(pcg(uvec3(ivec3(p)+32768)))*2.3283064365387e-10;}
float white(vec3 p){return h33(floatBitsToInt(p.x)==0?vec3(0.):p*91.7).x;}vec3 white3(vec3 p){return h33(p*91.7);}
Vor vor(vec3 p){Vor o;vec3 a=dFdx(p),b=dFdy(p);float fw=sqrt(max(dot(a,a),dot(b,b)))*exp2(uBias),f=smoothstep(.45,1.3,fw);o.d=.48;o.c=vec3(.5);o.p=p;o.g=vec3(0.);if(f>=1.)return o;vec3 c=floor(p),r=p-c;float best=9.;vec3 bc,bp;for(int z=-1;z<=1+uZ;z++)for(int y=-1;y<=1+uZ;y++)for(int x=-1;x<=1+uZ;x++){vec3 q=vec3(x,y,z),h=h33(c+q),d=q+h-r;float e=dot(d,d);if(e<best){best=e;bc=c+q;bp=d;}}o.d=mix(sqrt(best),.48,f);o.c=mix(h33(bc+vec3(57.,113.,191.)),vec3(.5),f);o.p=p+bp;o.g=-bp/max(sqrt(best),1e-4)*(1.-f);return o;}
vec3 boxW(){vec3 n=abs(No);n=max(n-.35*max(n.x,max(n.y,n.z)),0.);return n/(n.x+n.y+n.z);}
float boxS(sampler2D t,vec3 p,int ch){vec3 w=boxW();float b=uBias*.6;return texture(t,p.yz,b)[ch]*w.x+texture(t,p.xz,b)[ch]*w.y+texture(t,p.xy,b)[ch]*w.z;}
float box_concrete_floor_worn_001_Rough_4k(vec3 p){return boxS(uScan,p,2);}float box_asphalt_02_Displacement_4k(vec3 p){return boxS(uScan,p,1);}float box_asphalt_02_Rough_4k(vec3 p){return boxS(uScan,p,0);}
float box_70_grain(vec3 p){return boxS(uGrain,p,0);}
float boxD_70_grain(vec3 p,out vec3 g,out vec3 v){vec3 w=boxW();float b=uBias*.6;vec4 x=texture(uGrain,p.yz,b),y=texture(uGrain,p.xz,b),z=texture(uGrain,p.xy,b);x.yz=(x.yz-.5)*GS;y.yz=(y.yz-.5)*GS;z.yz=(z.yz-.5)*GS;g=vec3(0.,x.y,x.z)*w.x+vec3(y.y,0.,y.z)*w.y+vec3(z.y,z.z,0.)*w.z;float l=lodOf(p*(1024./TPC));v=vec3(GV*(1.-vis(max(0.,l-1.))));return x.r*w.x+y.r*w.y+z.r*w.z;}
float aoAt(float d){return mix(vAO.x,vAO.y,sat(log2(d/.006)/1.87));}
uniform sampler2D uNrm;uniform float uPxA;float bevV=0.;
vec4 ring(float r){float px=r/max(uPxA*vDist,1e-6);int s=int(clamp(px*.8+.5,1.,4.));ivec2 p=ivec2(gl_FragCoord.xy);vec4 c=texelFetch(uNrm,p,0);vec3 n=Mv*wN,a=n*2.;float w=2.,lim=c.a*uPxA*float(s)*5.+.0004;const ivec2 K[8]=ivec2[8](ivec2(1,0),ivec2(-1,0),ivec2(0,1),ivec2(0,-1),ivec2(1,1),ivec2(-1,1),ivec2(1,-1),ivec2(-1,-1));for(int i=0;i<8;i++){vec4 q=texelFetch(uNrm,p+(i<4?K[i]*s:K[i]*max(1,(s*7+5)/10)),0);if(q.a>0.&&abs(q.a-c.a)<lim){a+=q.xyz;w+=1.;}}return vec4(a/w,min(1.,px*1.35));}
vec3 bevN(float r){
#ifdef TRANS
 return wN;
#else
 if(uPxA<=0.||r<=0.)return wN;vec4 a=ring(r);float l=length(a.xyz);if(l>.9995||l<.2)return wN;bevV=max(bevV,(1.-l*l)*a.w*.5);return normalize(mix(wN,transpose(Mv)*(a.xyz/l),a.w));
#endif
}
float edgeDot(float r){
#ifdef TRANS
 return 1.;
#else
 if(uPxA<=0.||r<=0.)return 1.;vec4 a=ring(r);float l=length(a.xyz);return l<.2?1.:mix(1.,dot(wN,transpose(Mv)*(a.xyz/l)),a.w);
#endif
}
vec3 tilt(vec3 b,vec3 g){vec3 q=Rm*g;q-=dot(q,b)*b;float l=dot(q,q);q*=inversesqrt(1.+l*.12);return normalize(b-q);}
vec3 o2w(vec3 v){return Rm*v;}
vec3 uvTan(float u,float v){return normalize(Rm*sgrad(u)+1e-9);}
vec3 grain(vec3 t,float a){t=normalize(t-dot(t,wN)*wN+1e-9);a*=6.2831853;return t*cos(a)+cross(wN,t)*sin(a);}
vec3 radTan(float a){vec3 q=Rm*vec3(-gP.y,gP.x,0.);return normalize(q-dot(q,wN)*wN+1e-9);}
float dielectric(float c,float e){float g=e*e-1.+c*c;if(g<=0.)return 1.;g=sqrt(g);float A=(g-c)/(g+c),B=(c*(g+c)-1.)/(c*(g-c)+1.);return .5*A*A*(1.+B*B);}
float fres(float e,float b){e=max(e,1e-3);return dielectric(abs(dot(wV,wN)),b>.5?1./e:e);}
float facing(float b){float f=abs(dot(wV,wN));if(b!=.5){b=clamp(b,0.,.99999);b=b<.5?2.*b:.5/(1.-b);f=pow(f,b);}return 1.-f;}
float fresB(float b){return dielectric(abs(dot(wV,wN)),1./max(1.-b,1e-5));}
vec2 al2(float r,vec3 v){vec3 x=v*max(vec3(0.),1.-No*No);float a=r*r;return vec2(min(1.,sqrt(a*a+x.x+x.y+x.z)));}
vec2 dfg(float a,float nv){vec4 r=sqrt(a)*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float q=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y;return vec2(-1.04,1.04)*q+r.zw;}
void lobe(inout Sf s,int i,vec3 c,float r,vec3 n,vec3 v){s.F0[i]=s.F9[i]=c;s.al[i]=al2(max(r,.02),v);s.n[i]=n;}
void base(inout Sf s,int i,float w,vec3 c,float m,float r,float sp,vec3 n,vec3 v,float an,vec3 T){float a=max(r*r,4e-4);vec3 F=mix(vec3(.08*sp),c,m);{float q=sqrt(clamp(.08*sp,1e-4,.8));s.fr[i]=vec2((1.+q)/(1.-q),1.-m);}s.F0[i]=F*w;s.F9[i]=mix(vec3(min(1.,sp*2.)),vec3(1.),m)*w;s.n[i]=n;
#ifdef ANISO
 float q=sqrt(1.-.9*an);T=normalize(T-dot(T,n)*n+1e-9);vec3 B=cross(n,T),To=T*Rm,Bo=B*Rm;s.T=T;s.al[i]=min(vec2(1.),sqrt(vec2(a*a/(q*q)+2.*dot(To*To,v),a*a*q*q+2.*dot(Bo*Bo,v))));
#else
 s.al[i]=vec2(min(1.,sqrt(a*a+dot(v,max(vec3(0.),1.-No*No)))));
#endif
 {vec2 q=dfg(a,max(abs(dot(wN,wV)),.02));s.kd+=c*((1.-m)*w*(1.-min(1.,.08*sp*q.x+min(1.,sp*2.)*q.y)));}}
// traces of driving, sections/87_use.py: a thin road film, densest low down and behind the wheels, dried drops where the eye is close enough
float wedge(float y0,float l,float top){float t=(wP.y-y0)/l;if(t<=0.||t>=1.)return 0.;return (t<.10?t*10.:t<.45?mix(1.,.55,(t-.10)/.35):mix(.55,0.,(t-.45)/.55))*sat((top-wP.z)/(top-.12));}
void film(inout Sf s,float k){float b=pow(sat((.62-wP.z)/.52),1.7)*.55+max(wedge(.30,1.30,.70),wedge(2.96,.75,.86))*.62;k*=uFilm;if(b*k<.004)return;
 float a=b*(.30+(fbm(wP*3.1,5.,.62)*.75+fbm(wP*vec3(34.,34.,2.2),3.,.5)*.45)*1.15)*(.72+fbm(wP*46.,4.,.7)*.55);if(pxW<.0017){Vor v=vor(wP*150.);a+=.30*sat((.30-v.d)/.14)*step(1.02-b*.55,v.c.x);}
 float n=wN.z;a=min(a*(n<.65?mix(1.,.80,sat(n/.65)):mix(.80,.45,(n-.65)/.35))*k,.62);s.kd=mix(s.kd,vec3(.076,.069,.060),a);s.em*=1.-a;s.cw*=1.-a;s.sheen*=1.-a;for(int i=0;i<NL;i++){s.F0[i]*=1.-a;s.F9[i]*=1.-a;}}
void coat(inout Sf s,float w,float r,float ior,vec3 n,vec3 v){s.cw=w;float a=max(r*r,4e-4);s.ca=min(1.,sqrt(a*a+dot(v,max(vec3(0.),1.-No*No))));s.cn=n;float f=(ior-1.)/(ior+1.);s.cf=f*f;}
`;
export const POST = `
float hash(ivec2 p){return fract(52.9829189*fract(dot(vec2(p),vec2(.06711056,.00583715))));}
const vec2 PD[12]=vec2[12](vec2(.2041,0.),vec2(-.2606,.2387),vec2(.0399,-.4547),vec2(.3286,.4286),vec2(-.6030,-.1066),vec2(.5715,-.3636),vec2(-.1911,.7109),vec2(-.3647,-.7007),vec2(.7908,.2887),vec2(-.8022,.3757),vec2(.3426,-.8713),vec2(.3498,.9143));
// one shadow picture: place on it, and how the surface goes on as a plane under the soft edge (without this a wide lamp shades every surface that leans towards or away from it)
bool spot(int k,vec3 sn,vec3 L,out vec3 c,out vec2 gr,out float up){up=0.;vec3 sd=normalize(L-vW);float sc=dot(sn,sd),q0=max(0.,1.-sc*sc);vec3 P=vW+sn*(max(uTexel[k],min(pxW*.5,uTexel[k]*2.))*(1.2+2.6*sqrt(q0)));vec4 q=uSM[k]*vec4(P,1.);c=q.xyz/q.w*.5+.5;gr=vec2(0.);if(c.x<0.||c.y<0.||c.x>1.||c.y>1.||c.z>1.)return false;
 vec3 t1=normalize(abs(sn.z)<.9?vec3(sn.y,-sn.x,0.):vec3(0.,sn.z,-sn.y)),t2=cross(sn,t1);float h=uTexel[k]*12.;vec4 q1=uSM[k]*vec4(P+t1*h,1.),q2=uSM[k]*vec4(P+t2*h,1.);vec3 d1=q1.xyz/q1.w*.5+.5-c,d2=q2.xyz/q2.w*.5+.5-c;float dt=d1.x*d2.y-d1.y*d2.x;if(abs(dt)>1e-12)gr=vec2(d1.z*d2.y-d2.z*d1.y,d2.z*d1.x-d1.z*d2.x)/dt*min(1.,10.*max(sc,0.)/sqrt(max(1e-6,q0)));vec4 q3=uSM[k]*vec4(P+sd*h,1.);up=(q3.z/q3.w*.5+.5-c.z)/h*uSoft[k]*uTexel[k]*float(textureSize(uShadow,0).x)*.10;c.z-=2e-5;return true;}          // up: a surface that swells a little inside the soft edge does not shade itself
// a tall lamp has two pictures, from its upper and its lower half: light still gets into a valley when only one end looks in
float shadow(int k,int j,int k2){vec3 sn=normalize(Mv*wN),c,e;vec2 g,h;float ua,ub;bool two=k2>=0;vec3 o2=two?cV[j]*(cS[j].y*.25):vec3(0.);bool a=spot(k,sn,cC[j]+o2,c,g,ua),b=two&&spot(k2,sn,cC[j]-o2,e,h,ub);float s=0.;
 for(int i=0;i<12+uZ;i++){vec2 o=uTurn*PD[i];float l=length(PD[i]);if(two&&(i&1)==1)s+=b?texture(uShadow,vec4(e.xy+o*uSoft[k2],float(k2),e.z+dot(h,o*uSoft[k2])+ub*l)):1.;else s+=a?texture(uShadow,vec4(c.xy+o*uSoft[k],float(k),c.z+dot(g,o*uSoft[k])+ua*l)):1.;}return s/12.;}
float Vj[16],hK=1.,hB=1.;bool net=false;          // hK: how much of the visitor's lamp this finish mirrors (fine meshes and joints a sixth), hB: this layer of it
` + PROF + `

#ifdef TRANS
const float PANE=.09;          // panes mirror the visitor's lamp at a tenth, else it lies in the windshield as a white band
#else
const float PANE=1.;
#endif
vec3 cards(vec3 P,vec3 l,float rad){vec3 o=vec3(0.);if(uHand>=0){float c=dot(l,cN[uHand]);if(c>1e-3){float t=dot(cC[uHand]-P,cN[uHand])/c;if(t>0.)o=cL[uHand]*(wand(P+l*t-cC[uHand],uHand,rad*t/max(c,.12))*Vj[uHand]*PANE*hB);}}for(int j=0;j<uNL;j++){if(j==uHand||Vj[j]<=0.)continue;float c=dot(l,cN[j]);if(c<1e-3)continue;float t=dot(cC[j]-P,cN[j])/c;if(t<=0.)continue;o+=cL[j]*(card(P+l*t-cC[j],j,rad*t/max(c,.12))*Vj[j]);}return o;}
vec3 vndf(vec3 V,vec2 a,vec2 u){vec3 h=normalize(vec3(a*V.xy,V.z));float ph=6.2831853*u.x,z=(1.-u.y)*(1.+h.z)-h.z,s=sqrt(clamp(1.-z*z,0.,1.));vec3 c=vec3(s*cos(ph),s*sin(ph),z)+h;return normalize(vec3(a*c.xy,max(1e-6,c.z)));}
float lam(vec3 v,vec2 a){vec2 q=a*v.xy;return .5*(sqrt(1.+dot(q,q)/max(v.z*v.z,1e-8))-1.);}
vec3 bnc;
// how much more a surface mirrors at a flat angle: plastic, lacquer and leather by the real equation (at 55 degrees a third more than the usual fifth power), as a fitted curve that needs no root and is right within 2 %, metal by the fifth power.  fr: refractive index, share that is not metal
float rise(float c,vec2 fr){float p=1.-c,p2=p*p,q=p2*p2*p;if(fr.y<=0.)return q;float n=fr.x;return mix(q,max(0.,p2*(-0.16062+n*0.17887+p*(0.05392-n*0.27051+p*(-0.02654+n*1.41908+p*(-1.21273-n*1.31087+p*2.29617))))),fr.y);}
vec3 spec(vec3 n,vec3 T,vec2 al,vec3 F0,vec3 F9,vec2 fr,vec3 V,int K,float occ,vec2 rn,vec3 gn){
 float nv=dot(n,V);if(nv<.02){n=normalize(n+V*(.02-nv));}vec3 r0=reflect(-V,n);float gl=dot(r0,gn);if(gl<.01)n=normalize(normalize(r0+gn*(.012-gl))+V);        // a bumped normal may not mirror what lies behind the surface
 vec3 B;if(dot(T,T)<.5){T=normalize(abs(n.z)<.9?cross(vec3(0.,0.,1.),n):cross(vec3(1.,0.,0.),n));}else T=normalize(T-dot(T,n)*n);B=cross(n,T);
 vec3 v=vec3(dot(T,V),dot(B,V),max(dot(n,V),1e-3)),s=vec3(0.);float Lv=lam(v,al),k=1./float(K);if(max(al.x,al.y)<(uFrame==0?.02:.006)){vec3 l=reflect(-V,n);float vh=max(dot(n,V),1e-3),f=rise(vh,fr),om=max(al.x*al.y*4.,2e-7);float hz=sat(1.+1.5*dot(l,gn)/.05);return (F0+(F9-F0)*f)*hz*(cards(vW,l,sqrt(om*.3183))+uWorld*(occ*(l.z<0.?uDown:1.))+bnc);}
 for(int i=0;i<K;i++){vec2 u=fract(vec2((float(i)+.5)*k,fract(float(i)*.61803399+.5))+rn);u.y=mix(.0,1.,u.y);vec3 h=vndf(v,al,u.yx);float vh=max(dot(v,h),1e-4);vec3 l=2.*vh*h-v;if(l.z<=0.)continue;
  vec2 q=h.xy/al;float e=dot(q,q)+h.z*h.z,D=1./(3.14159265*al.x*al.y*e*e),pdf=D/((1.+Lv)*4.*v.z),om=min(uFoot*k/max(pdf,1e-6),6.3),G=(1.+Lv)/(1.+Lv+lam(l,al)),f=rise(vh,fr);
  vec3 L=T*l.x+B*l.y+n*l.z;float hz=sat(1.+1.5*dot(L,gn)/max(.05,sqrt(om)));vec3 F=(F0+(F9-F0)*f)*(G*hz);s+=F*(cards(vW,L,sqrt(om*.3183))+uWorld*(occ*(L.z<0.?uDown:1.))+bnc);}
 return s*k;}
vec3 nearL;
vec3 diffuse(vec3 n){vec3 E=vec3(0.);nearL=vec3(0.);for(int i=0;i<uNP;i++){vec3 d=uPt[i].xyz-vW;float r2=dot(d,d),r=sqrt(r2);int j=int(uPt[i].w);if(Vj[j]<=0.)continue;float c=dot(n,d)/r,e=dot(cN[j],d)/r;if(e>0.)nearL+=cL[j]*(uPw[i]*e/r2*Vj[j]);if(c>0.&&e>0.)E+=cL[j]*(uPw[i]*c*e/r2*Vj[j]);}return E*.31830989;}
void main(){
#ifndef TRANS
 if(uFade<.995&&uFade<fract(hash(ivec2(gl_FragCoord.xy))+float(uTick)*.61803399))discard;          // a grain that changes with every picture, the temporal pass makes it even
#endif
 vec4 a=texelFetch(uPart,ivec2(0,vPart),0),b=texelFetch(uPart,ivec2(1,vPart),0),c=texelFetch(uPart,ivec2(2,vPart),0),lo=texelFetch(uPart,ivec2(3,vPart),0),sz=texelFetch(uPart,ivec2(4,vPart),0),dy=texelFetch(uDyn,ivec2(3,vPart),0);
 Rm=transpose(mat3(a.xyz/sz.xyz,b.xyz/sz.xyz,c.xyz/sz.xyz));Mv=mat3(uCell);if(dy.y>.5)Mv=Mv*transpose(mat3(texelFetch(uDyn,ivec2(0,vPart),0).xyz,texelFetch(uDyn,ivec2(1,vPart),0).xyz,texelFetch(uDyn,ivec2(2,vPart),0).xyz));
 bk=gl_FrontFacing==(vMir>0.)?0.:1.;float sg=1.-2.*bk;wN=normalize(wNi)*sg;No=normalize(oN)*sg;vec3 Vw=uEye-vW;vDist=length(Vw);Vw/=vDist;wV=normalize(Vw*Mv);
 {float q=dot(wN,wV);rim=smoothstep(-.25,-.01,q);if(q<0.)wN=normalize(wN-wV*(q*1.02));}
 dPx=dFdx(oP);dPy=dFdy(oP);pxW=max(length(dFdx(vW)),length(dFdy(vW)));gR1=cross(dPy,No);gR2=cross(No,dPx);{float t=dot(dPx,gR1);gDet=abs(t)>.03*length(dPx)*length(dPy)+1e-20?1./t:0.;}
 int row=int(lo.w+.5);hK=texelFetch(uPar,ivec2(textureSize(uPar,0).x-1,row),0).a;net=hK>=2.;if(net)hK-=2.;PARAMS
 Sf s;s.kd=s.tr=s.em=vec3(0.);s.T=vec3(0.);s.cw=0.;s.ca=1.;s.cf=.04;s.cn=wN;s.sheen=0.;s.sheenC=vec3(1.);for(int i=0;i<NL;i++){s.F0[i]=s.F9[i]=vec3(0.);s.al[i]=vec2(1.);s.fr[i]=vec2(1.5,0.);s.n[i]=wN;}
 surf(s);
#ifdef TRANS
 if(uPass==1){outC=vec4(mix(vec3(1.),s.tr,uFade),1.);return;}
#endif
 float pm=uPart1.a>0.?1.-smoothstep(uSweep.x-uSweep.y,uSweep.x+uSweep.y,wP.y):0.;
#ifdef TRANS
 s.F0[0]*=1.-.7*pm;s.F9[0]*=1.-.7*pm;
#else
 if(pm>0.){vec3 pc=uPart1.rgb;if(uPart1.a>1.5){float h=fract(float(vPart)*.61803399)*6.;vec3 r=clamp(abs(mod(h+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);pc=mix(vec3(1.),r,.36)*(vPart%3==0?.17:vPart%3==1?.24:.10);}s.kd=mix(s.kd,pc,pm);for(int i=0;i<NL;i++){s.F0[i]*=1.-pm;s.F9[i]*=1.-pm;s.al[i]=mix(s.al[i],vec2(.42),pm);s.n[i]=normalize(mix(s.n[i],wN,pm));}s.F0[0]+=vec3(.03*pm);s.F9[0]+=vec3(.25*pm);s.cw*=1.-pm;s.sheen*=1.-pm;s.em*=1.-pm*.85;}
#endif
 if(uTint.a>0.){float y=dot(s.kd+s.F0[0],vec3(.3,.6,.1));s.kd=mix(s.kd,uTint.rgb*(dot(s.kd,vec3(.33))/max(y,1e-4)),uTint.a);s.F0[0]=mix(s.F0[0],uTint.rgb*(dot(s.F0[0],vec3(.33))/max(y,1e-4)),uTint.a*step(.12,s.F0[0].g+s.F0[0].b+s.F0[0].r));}
 float ao=mix(vAO.w,vAO.z,uApart);{float bv[8]=float[8](vV0.x,vV0.y,vV0.z,vV0.w,vV1.x,vV1.y,vV1.z,vV1.w);int lb=uHand>=0?8:7;for(int j=0;j<uNC;j++){int k=uLay[j>>2][j&3];Vj[j]=k>=0?shadow(k,j,uLay2[j>>2][j&3]):k==-2?mix(bv[min(j,7)],ao,uApart):ao;if(j==uSkip)Vj[j]*=.012;if(j>=1&&j<7&&j!=4)Vj[j]*=uSide;if(uLoc>=0&&j>=lb)Vj[j]=((uLoc>>(j-lb))&1)==0||(j==lb+3&&!net)?0.:j==lb+3?(.62+.76*vAO.z)*smoothstep(.10,.42,vAO.w):j==lb+6?(.4+.6*vAO.z)*smoothstep(.10,.42,vAO.w):vAO.z;
#ifdef TRANS
  if(uLoc>=0&&j==lb+6)Vj[j]=0.;
#endif
 }}          // the windshield keeps a breath of the roof lamp; side lamps stay off what hides under the car; small lamps only shine where they belong, the one of the grilles not on what lies in the dark behind them
 vec3 gn=normalize(Mv*wN),V=Vw;vec3 dn=dFdx(gn),dm=dFdy(gn);float kv=min(.18,.5*(dot(dn,dn)+dot(dm,dm))*uGAA+bevV*.35);        // curvature inside one pixel widens the lobe instead of sparkling
 // the visitor's lamp keeps off what is thinner than a pixel, rims and folds would light up as dotted lines: fades with the angle and with how much the directions round the pixel differ (light.js)
 if(uHand>=0){float e=hK*smoothstep(.02,.20,clamp(dot(gn,V),0.,1.));
#ifndef TRANS
  if(uPxA>0.){ivec2 p=ivec2(gl_FragCoord.xy);vec3 a=gn;for(int i=0;i<4;i++){vec4 q=texelFetch(uNrm,p+ivec2((i&1)*2-1,(i>>1)*2-1),0);if(q.a>0.)a+=normalize(q.xyz);}e*=1.-.85*smoothstep(.03,.22,clamp(1.-length(a)/5.,0.,1.));}
#endif
  Vj[uHand]*=e;}
 float nv0=max(dot(gn,V),.02);vec2 rn=uRn;
 vec3 E0=diffuse(normalize(Mv*s.n[0]));bnc=(s.kd+s.F0[0]*.45)*nearL*(uBounce*.0796*(1.-ao*ao));
#ifdef TRANS
 bnc=vec3(0.);
#endif
 vec3 T=dot(s.T,s.T)>.5?normalize(Mv*s.T):vec3(0.),col=vec3(0.),eA=vec3(0.);vec3 n0=gn;
 // every layer of shine goes through one loop: the lobes of the finish, then the clear coat on top
 n0=normalize(Mv*s.n[0]);vec3 dn0=n0;float cAt=1.;
#ifdef COAT
 const int NA=NL+1;float cwk=s.cw;{float nv=max(dot(normalize(Mv*s.cn),V),.02);vec2 d=dfg(sqrt(s.ca*s.ca+kv),nv);cAt=1.-s.cw*sat(s.cf*d.x+d.y);}
#else
 const int NA=NL;float cwk=0.;
#endif
 vec3 aF0[NA],aF9[NA],aN[NA];vec2 aA[NA],aR[NA];for(int i=0;i<NL;i++){aR[i]=s.fr[i];aF0[i]=s.F0[i];aF9[i]=s.F9[i];aN[i]=s.n[i];aA[i]=s.al[i];}
#ifdef COAT
 aF0[NL]=vec3(s.cf*s.cw);aF9[NL]=vec3(s.cw);aN[NL]=s.cn;aA[NL]=vec2(s.ca);{float q=sqrt(clamp(s.cf,1e-4,.8));aR[NL]=vec2((1.+q)/(1.-q),1.);}
#endif
 for(int i=0;i<NA+uZ;i++){bool ct=i>=NL;if(ct&&cwk<=0.)break;hB=!ct&&s.cw>.9?.13:1.;vec3 n=normalize(Mv*aN[i]);vec2 al=sqrt(aA[i]*aA[i]+kv);float am=sqrt(al.x*al.y),nv=max(dot(n,V),.02);vec2 d=dfg(am,nv);float so=sat(pow(nv+ao,exp2(-16.*am-1.))-1.+ao);vec3 q=spec(n,ct?vec3(0.):T,al,aF0[i],aF9[i],aR[i],V,am<.004?max(2,uK/4):am>.18?max(4,uK*2/3):uK,so,uRn+float(i)*.37,gn);float E=min(1.,d.x+d.y);if(!ct)q*=(1.+aF0[i]*(1./max(E,.35)-1.))*cAt;col+=q*rim;}
 vec3 E=E0+(uWorld+vec3(.26,.265,.28)*pm)*ao;vec3 kd=s.kd;E+=E*kd*(1.-ao)*.6;
#ifdef TRANS
 col+=kd*E;
#else
 col+=kd*E*cAt;
#endif
#ifdef SHEEN
 {float f=pow(1.-nv0,3.);col+=s.sheenC*(s.sheen*E*(.15+1.6*f));}
#endif
 col+=s.em*uGlow;
 if(uView==1)col=vec3(ao);if(uView==2)col=normalize(Mv*s.n[0])*.5+.5;if(uView==3)col=vec3(sqrt(s.al[0]),0.);if(uView==4)col=s.kd+s.F0[0];if(uView==5)col=vec3(Vj[0],Vj[1],Vj[2]);if(uView==6)col=vec3(vAO.xy,0.);
 if(any(isnan(col))||any(isinf(col)))col=uView==9?vec3(9.,0.,9.):vec3(0.);col=min(col,vec3(uMax))*uDim;
#ifdef TRANS
 outC=vec4(col*uFade,0.);
#else
 outC=vec4(col,1.);
#endif
}`;
export const FULL = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}`;
export const LINEV = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;layout(location=0) in uvec4 aP;layout(location=1) in vec2 aN;uniform sampler2D uPart,uDyn;uniform mat4 uVP,uCell;uniform vec2 uJit;out vec3 vN;out float vY,vZ;flat out float vId;flat out float vMir;
vec3 oct(vec2 e){vec3 v=vec3(e,1.-abs(e.x)-abs(e.y));if(v.z<0.)v.xy=(1.-abs(v.yx))*vec2(v.x>=0.?1.:-1.,v.y>=0.?1.:-1.);return normalize(v);}
vec4 mv(sampler2D t,int r,vec4 w){return vec4(dot(texelFetch(t,ivec2(0,r),0),w),dot(texelFetch(t,ivec2(1,r),0),w),dot(texelFetch(t,ivec2(2,r),0),w),1.);}
void main(){int r=int(aP.w);vec4 a=texelFetch(uPart,ivec2(0,r),0),b=texelFetch(uPart,ivec2(1,r),0),c=texelFetch(uPart,ivec2(2,r),0),sz=texelFetch(uPart,ivec2(4,r),0),d=texelFetch(uDyn,ivec2(3,r),0),w=mv(uPart,r,vec4(vec3(aP.xyz)/65535.,1.));vY=w.y;vMir=determinant(mat3(a.xyz/sz.xyz,b.xyz/sz.xyz,c.xyz/sz.xyz))<0.?-1.:1.;vec3 n=transpose(mat3(a.xyz/sz.xyz,b.xyz/sz.xyz,c.xyz/sz.xyz))*oct(aN);if(d.y>.5){w=mv(uDyn,r,w);n=mv(uDyn,r,vec4(n,0.)).xyz;}vN=mat3(uCell)*n;vId=float(r%4093+1);gl_Position=uVP*(uCell*w);vZ=gl_Position.w;gl_Position.xy+=uJit*gl_Position.w;if(d.x<.5)gl_Position=vec4(2.,2.,2.,0.);}`;
export const LINEF = `#version 300 es
precision highp float;in vec3 vN;in float vY,vZ;flat in float vId;flat in float vMir;uniform vec4 uSweep;uniform float uTick;out vec4 o;float h(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))+uTick*.61803399);}
void main(){vec3 n=normalize(vN);if(gl_FrontFacing!=(vMir>0.))n=-n;n/=abs(n.x)+abs(n.y)+abs(n.z);vec2 e=n.z>=0.?n.xy:(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);float m=1.-smoothstep(uSweep.x-uSweep.y,uSweep.x+uSweep.y,vY);o=vec4(e,1./vZ,vId*2.+(m>h(gl_FragCoord.xy)?1.:0.));}`;
export const DRAWF = `#version 300 es
precision highp float;uniform sampler2D uG,uC;uniform vec2 uRes;out vec4 o;
vec3 oct(vec2 e){vec3 v=vec3(e,1.-abs(e.x)-abs(e.y));if(v.z<0.)v.xy=(1.-abs(v.yx))*vec2(v.x>=0.?1.:-1.,v.y>=0.?1.:-1.);return normalize(v);}
vec4 g(ivec2 p){return texelFetch(uG,clamp(p,ivec2(0),ivec2(uRes)-1),0);}
float edge(vec4 a,vec4 b,vec4 back,vec4 on){float ia=floor(a.a*.5),ib=floor(b.a*.5);if((ia<.5)!=(ib<.5))return 1.;if(ia<.5)return 0.;float z=a.b,p=floor(back.a*.5)<.5?a.b:2.*a.b-back.b,q=floor(on.a*.5)<.5?b.b:2.*b.b-on.b;float jump=min(abs(b.b-p),abs(a.b-q))/z;if(jump>.0045)return .75;if(ia!=ib)return .42;return 1.-dot(oct(a.rg),oct(b.rg))>.16?.38:0.;}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 a=g(p),r=g(p+ivec2(1,0)),u=g(p+ivec2(0,1)),c=texelFetch(uC,p,0);float e=max(edge(a,r,g(p-ivec2(1,0)),g(p+ivec2(2,0))),edge(a,u,g(p-ivec2(0,1)),g(p+ivec2(0,2))));float m=max(mod(a.a,2.),max(a.a<.5?mod(r.a,2.):0.,a.a<.5?mod(u.a,2.):0.));o=m>.5?vec4(0.,0.,0.,e):vec4(c.rgb,0.);}`;
// one picture on top of the ones before: every point looks up where it was, what no longer fits its surroundings is pulled back; at rest it simply keeps averaging
export const TAA = `#version 300 es
precision highp float;uniform sampler2D uCur,uVel,uHist;uniform vec2 uRes,uWas,uAll;uniform float uA,uStill;out vec4 o;
vec3 sq(vec3 c){return c/(1.+max(c.r,max(c.g,c.b))*.6);}vec3 un(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b))*.6,.02);}
vec3 yc(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),.5*(c.r-c.b),dot(c,vec3(-.25,.5,-.25)));}vec3 rg(vec3 c){float t=c.x-c.z;return vec3(t+c.y,c.x+c.z,t-c.y);}
vec4 H(vec2 uv){vec2 p=uv*uWas,f=floor(p-.5)+.5,t=p-f,lo=vec2(.5),hi=uWas-.5;vec2 w0=t*(-.5+t*(1.-.5*t)),w1=1.+t*t*(-2.5+1.5*t),w2=t*(.5+t*(2.-1.5*t)),w3=t*t*(-.5+.5*t),w12=w1+w2,a=clamp(f-1.,lo,hi)/uAll,b=clamp(f+w2/w12,lo,hi)/uAll,c=clamp(f+2.,lo,hi)/uAll;
 vec4 r=vec4(0.);float s=0.,k;k=w12.x*w0.y;r+=texture(uHist,vec2(b.x,a.y))*k;s+=k;k=w0.x*w12.y;r+=texture(uHist,vec2(a.x,b.y))*k;s+=k;k=w12.x*w12.y;r+=texture(uHist,b)*k;s+=k;k=w3.x*w12.y;r+=texture(uHist,vec2(c.x,b.y))*k;s+=k;k=w12.x*w3.y;r+=texture(uHist,vec2(b.x,c.y))*k;s+=k;return max(r/s,0.);}
void main(){ivec2 p=ivec2(gl_FragCoord.xy),m=ivec2(uRes)-1;vec4 c4=texelFetch(uCur,p,0);vec3 c=sq(c4.rgb);if(uA>=1.){o=vec4(c,c4.a);return;}
 vec3 m1=vec3(0.),m2=vec3(0.),lo=vec3(9.),hi=vec3(-9.);vec2 v=vec2(0.),aa=vec2(9.,-9.);float z=1e6;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 q=clamp(p+ivec2(x,y),ivec2(0),m);vec4 n4=texelFetch(uCur,q,0);aa=vec2(min(aa.x,n4.a),max(aa.y,n4.a));vec3 n=yc(sq(n4.rgb));m1+=n;m2+=n*n;lo=min(lo,n);hi=max(hi,n);vec4 e=texelFetch(uVel,q,0);if(e.a>.2&&e.z/e.a<z){z=e.z/e.a;v=e.xy/e.a;}}
 vec2 uv=gl_FragCoord.xy/uRes-v;if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.)))){o=vec4(c,c4.a);return;}
 vec4 h4=uStill>.5&&uWas==uRes?texelFetch(uHist,p,0):H(uv);vec3 h=h4.rgb;float a=uA;
 if(uStill<.5){m1/=9.;m2=sqrt(max(m2/9.-m1*m1,0.));vec3 g=yc(h),A=max(lo,m1-m2*1.3),B=min(hi,m1+m2*1.3),q=(B+A)*.5,e=(B-A)*.5+1e-4,d=(g-q)/e;float k=max(abs(d.x),max(abs(d.y),abs(d.z)));if(k>1.)g=q+(g-q)/k;h=max(rg(g),0.);h4.a=clamp(h4.a,aa.x,aa.y);a=clamp(uA+length(v*uRes)*.004,uA,.25);}
 o=vec4(mix(h,c,a),mix(h4.a,c4.a,a));}`;
// last step: Blender's own AgX table, true black background, a breath of dither against banding
export const TONE = `#version 300 es
precision highp float;precision highp sampler3D;uniform sampler2D uA;uniform vec2 uUse,uAll,uRes;uniform sampler3D uLut;uniform float uExpo,uLine,uPage,uBlue;uniform vec3 uBg;out vec4 o;
// the curve of the page's own pictures (agx() in light.js), so that picture and live car wear the same colours
vec3 agx(vec3 x){const mat3 M=mat3(0.5448121,0.1404193,0.0888171,0.3737974,0.7541078,0.1788598,0.0813810,0.1053967,0.7323154),A=mat3(1.1974411,-0.1964746,-0.1465574,-0.1442615,1.3540951,-0.1082841,-0.0531796,-0.1576205,1.2548415),Q=mat3(1.6605123,-0.1245635,-0.0181675,-0.5877047,1.1329491,-0.1005596,-0.0728664,-0.0082724,1.1187170);vec3 y=clamp((log2(max(M*x,1e-10))+12.47393)/16.5,0.,1.),a=y*y,b=a*a;y=clamp(15.5*b*a-40.14*b*y+31.96*b-6.868*a*y+.4298*a+.1191*y-.00232,0.,1.);y=pow(y,vec3(1.35));float l=dot(y,vec3(.2126,.7152,.0722));y=max(l+(y-l)*1.18,0.);y=pow(max(A*y,0.),vec3(2.2));return clamp(pow(max(Q*y,0.),vec3(1./2.2)),0.,1.);}
float h(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
// the paint's blue of single body pieces, 7 degrees back from green: ascari() in blender/scripts/pieces_web.py, step for step
vec3 ascari(vec3 x){float v=max(x.r,max(x.g,x.b)),d=v-min(x.r,min(x.g,x.b));if(x.b<v||d<1e-4)return x;float s=d/max(v,1e-5),h=240.+60.*(x.r-x.g)/d,k=smoothstep(192.,204.,h)*(1.-smoothstep(221.,232.,h))*smoothstep(.42,.62,s);if(k<=0.)return x;h+=7.*k;float lo=v-d;return vec3(h>240.?lo+d*clamp((h-240.)/60.,0.,1.):lo,h<=240.?lo+d*clamp((240.-h)/60.,0.,1.):lo,x.b);}
void main(){vec4 c=uUse==uRes?texelFetch(uA,ivec2(gl_FragCoord.xy),0):texture(uA,gl_FragCoord.xy/uRes*uUse/uAll);c.rgb=c.rgb/max(1.-max(c.r,max(c.g,c.b))*.6,.02);
 vec3 x=(log2(max(c.rgb*uExpo,vec3(1e-7)))+11.)/17.5;x=clamp(x,0.,1.);vec3 t=uPage>=1.?agx(c.rgb*uExpo):texture(uLut,(x*47.+.5)/48.).rgb;if(uPage>0.&&uPage<1.)t=mix(t,agx(c.rgb*uExpo),uPage);if(uBlue>0.)t=ascari(clamp(t,0.,1.));if(uLine>0.)t=mix(t,vec3(.925,.955,.985),pow(clamp(c.a*1.25,0.,1.),.85));else t=max(t,uBg*(1.-min(c.a,1.)));o=vec4(t+(h(gl_FragCoord.xy)-.5)/255.,1.);}`;
// how much of each lamp every point of the car sees: drawn as dots into a table, many times with the lamp's spot moved over its face
export const BAKEV = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArrayShadow;layout(location=0) in uvec4 aP;layout(location=1) in vec2 aN;uniform sampler2D uPart,uDyn;uniform mat4 uCell;uniform sampler2DArrayShadow uShadow;uniform mat4 uSM[8];uniform vec3 uAt[8];uniform ivec2 uSize;uniform int uN;flat out vec4 v0,v1;
vec3 oct(vec2 e){vec3 v=vec3(e,1.-abs(e.x)-abs(e.y));if(v.z<0.)v.xy=(1.-abs(v.yx))*vec2(v.x>=0.?1.:-1.,v.y>=0.?1.:-1.);return normalize(v);}
void main(){int r=int(aP.w);vec3 q=vec3(aP.xyz)/65535.;vec4 a=texelFetch(uPart,ivec2(0,r),0),b=texelFetch(uPart,ivec2(1,r),0),c=texelFetch(uPart,ivec2(2,r),0),sz=texelFetch(uPart,ivec2(4,r),0),d=texelFetch(uDyn,ivec2(3,r),0);vec4 h=vec4(q,1.),w=vec4(dot(a,h),dot(b,h),dot(c,h),1.);vec3 n=normalize(transpose(mat3(a.xyz/sz.xyz,b.xyz/sz.xyz,c.xyz/sz.xyz))*oct(aN));if(d.y>.5){vec4 A=texelFetch(uDyn,ivec2(0,r),0),B=texelFetch(uDyn,ivec2(1,r),0),C=texelFetch(uDyn,ivec2(2,r),0);w=vec4(dot(A,w),dot(B,w),dot(C,w),1.);n=vec3(dot(A.xyz,n),dot(B.xyz,n),dot(C.xyz,n));}w=uCell*w;n=mat3(uCell)*n;
 float o[8];for(int j=0;j<8;j++){o[j]=1.;if(j>=uN)continue;vec3 l=normalize(uAt[j]-w.xyz);vec4 p=uSM[j]*vec4(w.xyz+n*.0022+l*.0028,1.);vec3 e=p.xyz/p.w*.5+.5;o[j]=e.z>=1.||any(lessThan(e.xy,vec2(0.)))||any(greaterThan(e.xy,vec2(1.)))?1.:texture(uShadow,vec4(e.xy,float(j),e.z-4e-5));}
 v0=vec4(o[0],o[1],o[2],o[3]);v1=vec4(o[4],o[5],o[6],o[7]);vec2 t=(vec2(gl_VertexID&2047,gl_VertexID>>11)+.5)/vec2(uSize)*2.-1.;gl_Position=vec4(t,0.,1.);gl_PointSize=1.;}`;
export const BAKEF = `#version 300 es
precision highp float;flat in vec4 v0,v1;uniform float uW;layout(location=0) out vec4 a;layout(location=1) out vec4 b;void main(){a=v0*uW;b=v1*uW;}`;
// where things are on the screen, coarsely: place and direction, read back so a lamp can follow the cursor
export const GEOF = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;in vec3 vW;centroid in vec3 wNi;flat in float vMir;uniform mat4 uCell;layout(location=0) out vec4 a;layout(location=1) out vec4 b;void main(){vec3 n=normalize(mat3(uCell)*wNi);if(gl_FrontFacing!=(vMir>0.))n=-n;a=vec4(vW,1.);b=vec4(n,1.);}`;
