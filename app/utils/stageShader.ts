// Raymarched device stack (browser, phone, ring, cube) rendered half real, half ordered dither,
// with liquid-glass refraction for up to 8 rounded panels passed in as rects.

export const MAX_GLASS = 8

export const VERTEX = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`

export const FRAGMENT = `
precision highp float;
uniform vec2 R;uniform float T;uniform vec2 M;uniform vec2 OFF;uniform float SC;uniform vec2 ROT;
uniform float SEAM;uniform float EX;uniform float CO;uniform float CELL;uniform float DARK;
uniform vec3 PAPER;uniform vec3 RED;uniform vec3 STEEL;uniform float PULSE;
uniform vec4 GR[${MAX_GLASS}];uniform float GRR[${MAX_GLASS}];uniform float GN;uniform float BEV;
uniform vec2 GP[${MAX_GLASS}]; // per glass: zoom (q scale, <1 magnifies) and tint toward paper

mat2 r2(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float tor(vec3 p,vec2 t){vec2 q=vec2(length(p.xz)-t.x,p.y);return length(q)-t.y;}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
float rnd1(float x){return floor(x+0.5);}
float sdRR(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}

vec2 obj(vec3 p){
  float bd=length(p)-3.4; if(bd>0.4) return vec2(bd,1.);
  p.xz*=r2(ROT.x+M.x*0.4+sin(T*0.25)*0.1); p.yz*=r2(ROT.y+M.y*0.22);
  float kb=max(1.-CO,0.002);
  vec2 res=vec2(10.,1.);
  if(CO<0.99){
    // browser window
    vec3 q=(p-vec3(-0.25,0.2+sin(T*0.9)*0.05,-0.35-EX*0.5))/kb;
    float gb=box(q,vec3(1.35,0.9,0.14+EX*0.45),0.);
    if(gb<0.25){
      float br=box(q,vec3(1.25,0.8,0.045),0.065);
      br=max(br,-box(q-vec3(0.,-0.06,0.08),vec3(1.15,0.64,0.035),0.02));
      vec2 r=vec2(br,1.);
      r=U(r,vec2(box(q-vec3(0.,-0.06,0.04),vec3(1.15,0.64,0.004),0.02),4.));
      vec3 dq=q-vec3(-1.1,0.72,0.07); dq.x-=clamp(rnd1(dq.x/0.1),0.,2.)*0.1;
      r=U(r,vec2(length(dq)-0.026,2.));
      r=U(r,vec2(box(q-vec3(0.15,0.72,0.065),vec3(0.62,0.02,0.008),0.022),3.));
      float lz=0.05+EX*0.32;
      r=U(r,vec2(box(q-vec3(-0.52,0.12,lz),vec3(0.5,0.3,0.01),0.02),6.));
      r=U(r,vec2(box(q-vec3(0.5,0.33,lz+EX*0.1),vec3(0.46,0.045,0.008),0.012),5.));
      r=U(r,vec2(box(q-vec3(0.38,0.2,lz+EX*0.1),vec3(0.34,0.028,0.008),0.01),5.));
      r=U(r,vec2(box(q-vec3(0.27,0.04,lz+EX*0.18),vec3(0.17,0.045,0.01),0.045),6.));
      vec3 cq=q-vec3(0.,-0.44,lz+EX*0.26); cq.x-=clamp(rnd1(cq.x/0.74),-1.,1.)*0.74;
      r=U(r,vec2(box(cq,vec3(0.32,0.16,0.01),0.025),5.));
      r.x*=kb; res=U(res,r);
    } else res=U(res,vec2(gb*kb,1.));
    // phone
    vec3 ph=(p-vec3(0.95,-0.3+sin(T*1.1+1.)*0.06,0.45)*(1.+EX*0.45)-vec3(0.,0.,EX*0.35));
    ph.xy*=r2(-0.12); ph/=kb;
    float gp=box(ph,vec3(0.42,0.76,0.14+EX*0.2),0.);
    if(gp<0.25){
      float phone=box(ph,vec3(0.33,0.68,0.045),0.1);
      phone=max(phone,-box(ph-vec3(0.,0.,0.08),vec3(0.3,0.645,0.035),0.085));
      vec2 r=vec2(phone,2.);
      r=U(r,vec2(box(ph-vec3(0.,0.,0.04),vec3(0.3,0.645,0.004),0.085),4.));
      r=U(r,vec2(box(ph-vec3(0.348,0.28,0.),vec3(0.01,0.085,0.018),0.008),3.));
      r=U(r,vec2(box(ph-vec3(-0.348,0.36,0.),vec3(0.01,0.05,0.018),0.008),3.));
      r=U(r,vec2(box(ph-vec3(-0.17,0.5,-0.075),vec3(0.09,0.09,0.015),0.045),3.));
      float pz=0.05+EX*0.2;
      r=U(r,vec2(box(ph-vec3(0.,0.57,pz-0.004),vec3(0.07,0.016,0.004),0.016),4.));
      r=U(r,vec2(box(ph-vec3(0.,0.27,pz),vec3(0.24,0.17,0.008),0.035),6.));
      vec3 lq=ph-vec3(-0.05,-0.06,pz); lq.y-=clamp(rnd1(lq.y/0.1),-1.,1.)*0.1;
      r=U(r,vec2(box(lq,vec3(0.18,0.018,0.006),0.01),5.));
      r=U(r,vec2(box(ph-vec3(0.,-0.42,pz+EX*0.1),vec3(0.21,0.055,0.008),0.05),6.));
      r=U(r,vec2(box(ph-vec3(0.,-0.6,pz),vec3(0.08,0.006,0.004),0.006),5.));
      r.x*=kb; res=U(res,r);
    } else res=U(res,vec2(gp*kb,1.));
    // ring
    vec3 tp=vec3(-1.15,0.9+sin(T+3.)*0.06,0.35)*(1.+EX*0.5);
    vec3 t=(p-tp)/kb; t.yz*=r2(1.2+T*0.2);
    res=U(res,vec2(tor(t,vec2(0.2,0.055))*kb,3.));
  }
  // cube (grows into the hero object at the contact screen)
  vec3 cp=mix(vec3(-1.3,-0.6,0.55)*(1.+EX*0.5),vec3(0.,0.,0.25),CO); cp.y+=sin(T*1.3+2.)*0.07;
  float cs=mix(1.,2.6,CO);
  vec3 c=p-cp; c.xy*=r2(T*0.4); c.yz*=r2(T*0.3);
  res=U(res,vec2(box(c/cs,vec3(0.155),0.045)*cs,2.));
  return res;
}
vec2 map(vec3 p){return U(obj(p),vec2(p.y+1.5,0.));}
vec3 nor(vec3 p){vec2 e=vec2(0.0012,-0.0012);return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}
float shadow(vec3 ro,vec3 rd){float res=1.,t=0.02;for(int i=0;i<32;i++){float h=obj(ro+rd*t).x;res=min(res,10.*h/t);t+=clamp(h,0.03,0.4);if(res<0.003||t>7.)break;}return clamp(res,0.,1.);}
float bayer2(vec2 a){a=floor(a);return fract(dot(a,vec2(0.5,a.y*0.75)));}
float bayer4(vec2 a){return bayer2(0.5*a)*0.25+bayer2(a);}
float bayer8(vec2 a){return bayer4(0.5*a)*0.25+bayer2(a);}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}

// Contact screen ground: the dither becomes a coarse grid of pixel glyphs that breathe from a dot
// into a plus and back, in a slow ripple travelling out from the 3D object. Same density rule as the
// ordinary dither (brighter areas light more cells), so it reads as the same texture, alive.
// Returns 0 (paper) or a 0.55..1 ink strength.
float glyph(vec2 p,float a){
  float G=CELL*7.;
  vec2 id=floor(p/G);
  vec2 sub=floor(mod(p,G)/CELL)-3.;          // -3..3 within the cell, glyph centred on 0
  vec2 uv=((id+0.5)*G-0.5*R)/min(R.x,R.y);
  vec2 s=(uv-OFF)/SC;
  float th=bayer4(id)+0.5/16.;
  if(a*2.4<=th) return 0.;
  float w=0.5+0.5*sin(T*1.7-length(s)*7.+hash(id)*0.7);
  vec2 q=abs(sub);
  float arm=w<0.3?0.:(w<0.7?1.:2.);         // dot -> small plus -> large plus
  bool on=(q.x<0.5&&q.y<=arm+0.5)||(q.y<0.5&&q.x<=arm+0.5);
  return on?0.55+0.45*w:0.;
}

void main(){
  // liquid glass: inside a panel, sample the scene through a lens.
  // The centre magnifies slightly, the rim bends light outward like a thick glass edge.
  vec2 fc=gl_FragCoord.xy; float gin=0.; float edge=0.; vec2 gn=vec2(0.); float gt=0.;
  for(int i=0;i<${MAX_GLASS};i++){
    if(float(i)>=GN) break;
    vec4 g=GR[i]; vec2 hs=g.zw*0.5; vec2 c=g.xy+hs; vec2 q=gl_FragCoord.xy-c;
    float r=min(GRR[i],min(hs.x,hs.y));
    float d=sdRR(q,hs,r);
    if(d<0.){
      float bev=min(BEV,min(hs.x,hs.y)*0.5);
      float e=clamp(1.+d/bev,0.,1.);
      vec2 n=normalize(vec2(sdRR(q+vec2(1.,0.),hs,r)-sdRR(q-vec2(1.,0.),hs,r),sdRR(q+vec2(0.,1.),hs,r)-sdRR(q-vec2(0.,1.),hs,r))+1e-5);
      float lens=pow(e,2.4);
      fc=c+q*GP[i].x+n*lens*bev*1.7;
      gin=1.; edge=e; gn=n; gt=GP[i].y;
    }
  }
  vec2 uv=(fc-0.5*R)/min(R.x,R.y);
  vec2 sv=(uv-OFF)/SC;
  vec3 ro=vec3(0.,0.2,8.2),rd=normalize(vec3(sv,-2.1));
  float d=0.;vec2 h=vec2(0.);bool hit=false;
  for(int i=0;i<96;i++){h=map(ro+rd*d);if(h.x<0.0012){hit=true;break;}d+=h.x;if(d>22.)break;}
  vec3 L=normalize(vec3(-0.55,0.85,0.55));
  // Inside glass the dither grid is sampled through the lens too, so the dots magnify and bend at the rim.
  vec2 dc=gin>0.5?fc/1.12:gl_FragCoord.xy;
  float th=bayer8(floor(dc/CELL))+0.5/64.;
  float halo=exp(-dot(sv,sv)*4.);float halo2=exp(-dot(sv,sv)*1.2);
  vec3 col=PAPER;
  if(hit&&h.y>0.5){
    vec3 p=ro+rd*d,n=nor(p);
    vec3 alb;float rough;float emi=0.;
    if(h.y<1.5){alb=vec3(0.93,0.92,0.9);rough=0.45;}
    else if(h.y<2.5){alb=RED;rough=0.16;}
    else if(h.y<3.5){alb=STEEL;rough=0.22;}
    else if(h.y<4.5){alb=vec3(0.025,0.022,0.026);rough=0.04;}
    else if(h.y<5.5){alb=vec3(0.94);rough=0.5;emi=0.5;}
    else{alb=RED;rough=0.3;emi=0.45;}
    float dif=clamp(dot(n,L),0.,1.)*shadow(p+n*0.01,L);
    vec3 hv=normalize(L-rd);float spec=pow(clamp(dot(n,hv),0.,1.),mix(160.,12.,rough))*(1.-rough)*1.4;
    float fre=pow(1.-clamp(dot(n,-rd),0.,1.),4.);
    float ao=clamp(map(p+n*0.1).x/0.1,0.,1.);
    vec3 sky=mix(vec3(0.35,0.33,0.34),vec3(1.),0.5+0.5*n.y);
    vec3 real=alb*(0.95*dif*vec3(1.,0.97,0.94)+0.6*(0.5+0.5*n.y)*ao*sky+0.18*clamp(dot(n,normalize(vec3(0.7,0.2,0.6))),0.,1.))+spec+fre*0.25*sky*ao;
    vec3 rf=reflect(rd,n);
    if(h.y>2.5&&h.y<3.5){real+=STEEL*0.6*smoothstep(-0.2,0.8,rf.y);}
    if(h.y>3.5&&h.y<4.5){real+=(0.08+0.55*fre)*smoothstep(-0.3,0.9,rf.y)*sky;}
    real+=alb*emi;
    real=pow(real/(1.+real*0.15),vec3(0.95));
    float lum=dot(real,vec3(0.299,0.587,0.114));
    vec3 dith=DARK>0.5?(lum>th?RED:PAPER):(lum>th?PAPER:RED);
    float k=dot(sv,normalize(vec2(1.,0.35)))-SEAM;
    col=smoothstep(-0.14,0.14,k)>th?real:dith;
  } else {
    float a=0.11*halo;
    if(hit){vec3 p=ro+rd*d;float sh=shadow(p+vec3(0.,0.01,0.),L);a+=(1.-sh)*0.6*halo2;}
    a*=mix(1.,0.8,gin);
    col=a>th?RED:PAPER;
    // Cells dissolve one by one into the glyph grid as the contact screen arrives.
    if(PULSE>0.&&gin<0.5){
      float G=CELL*7.;
      if(PULSE>hash(floor(dc/G)+7.3)){float gg=glyph(dc,a);col=mix(PAPER,RED,gg);}
    }
  }
  if(gin>0.5){
    // tint for legibility, then a specular rim lit from the top left
    // lighten what is seen through the glass so text on it stays legible
    col=mix(col,PAPER,clamp(gt,0.,1.));
    float s1=pow(edge,7.)*max(dot(gn,normalize(vec2(-0.7,0.7))),0.);
    float s2=pow(edge,7.)*max(dot(gn,normalize(vec2(0.7,-0.7))),0.)*0.55;
    float glow=pow(edge,3.)*0.12;
    vec3 hi=DARK>0.5?mix(PAPER,vec3(1.),0.22):vec3(1.);
    float k=DARK>0.5?0.35:1.;
    col=mix(col,hi,clamp((s1*0.9+s2*0.6+glow)*k,0.,1.));
  }
  gl_FragColor=vec4(col,1.);
}
`
