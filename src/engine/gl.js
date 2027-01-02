/* The same print, made by the graphics card, so there can be thousands of things in it. It takes the same calls as engine.js, and engine.js is what draws when there is no card to use.
   One pass for what faces you, one for what the water sees, and one that turns both into dots of the hour's inks. */
{
const{NU,NV,NP,noise,hash}=ENG,NEAR=.3,HP='precision highp float;precision highp int;';
const PACK=`vec4 pk(float m,float t,float z,float id){float u=floor(clamp((t+3.)/12.,0.,1.)*31.+.5),q=clamp(z,0.,1.)*65535.,h=floor(q/256.);return vec4((m*32.+u)/255.,h/255.,floor(q-h*256.)/255.,id/255.);}`;
const EYE=`uniform vec3 uE;uniform vec4 uF,uV;uniform vec2 uR;uniform float uM;vec4 see(vec3 w){w-=uE;float d=uF.z*w.x+uF.w*w.z;vec2 s=vec2(uV.x*d+uV.z*(uF.x*w.x+uF.y*w.z),uV.y*d-uV.z*w.y);return vec4(s.x/uR.x*2.-d,d-s.y/uR.y*2.,d-2.*uV.w,d);}`;
const VSH=HP+EYE+`attribute vec3 aP;attribute vec4 aA,aB;varying vec3 vT;void main(){vec3 w=aP;w.y*=uM;vec4 c=uM>0.?aA:aB;vT=vec3(c.x*255.,c.y*12.-3.,c.z*255.);gl_Position=see(w);}`,
FSH=HP+PACK+`varying vec3 vT;uniform float uN;void main(){gl_FragColor=pk(floor(vT.x+.5),vT.y,1.-gl_FragCoord.z,floor(vT.z+.5));}`,
VBX=HP+EYE+`attribute vec3 aP,aN;attribute vec4 iA,iB,iC;uniform vec4 uK,uQ,uH,uL;uniform vec3 uS;uniform float uC;varying vec3 vT;
void main(){vec3 p=aP*iB.xyz,n=aN,o=iA.xyz;float e=1.,mt=iC.x,ad=iC.y;
if(uC>0.){float L=6.2831853*uK.y,lx=mod(iC.z+uK.z+L*.5,L)-L*.5,lz=iC.w-uK.w;vec2 q=vec2(lx,lz)-uQ.xy;float dd=length(q)*(.92+.16*fract(sin(iC.z*3.1+iC.w)*91.7));e=clamp((uQ.z-dd)/uQ.w,0.,1.);if(e<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}float u=e-1.;e=1.+2.4*u*u*u+1.4*u*u;
float hi=uH.z*max(0.,1.-length(vec2(iC.z,iC.w)-uH.xy)*.2);vec3 w=vec3(lx+o.x-iC.z,o.y*e+(e-1.)*5.+hi*7.,o.z-uK.w)+p*vec3(1.,max(e,.02),1.);ad+=hi*1.6;float a=w.x*uK.x/uK.y;if(uK.x>.003){float r=uK.y/uK.x-w.y;w.x=r*sin(a);w.y=uK.y/uK.x-r*cos(a);float s=sin(a),c=cos(a);n=vec3(n.x*c-n.y*s,n.x*s+n.y*c,n.z);}p=w;}
else{float c=cos(iB.w),s=sin(iB.w);p.xy=vec2(p.x*c-p.y*s,p.x*s+p.y*c);n.xy=vec2(n.x*c-n.y*s,n.x*s+n.y*c);c=cos(iA.w);s=sin(iA.w);p.xz=vec2(p.x*c+p.z*s,-p.x*s+p.z*c);n.xz=vec2(n.x*c+n.z*s,-n.x*s+n.z*c);p+=o;}
float li=dot(n,uS),t=uL.x+n.y*.55+(li>0.?li*uL.y:li*.5)+ad;if(mt>3.5&&mt<4.5)t=5.+ad+n.y*.5;p.y*=uM;vT=vec3(mt,t,15.+16.*floor(mod(iC.z*.31+iC.w*.17+aN.x*3.+aN.y*5.+aN.z*7.+iA.x*.7,15.)));gl_Position=see(p);}`,
VQ='attribute vec2 aP;void main(){gl_Position=vec4(aP,0.,1.);}';
/* the print itself, line for line what engine.js does */
const FPR=HP+`uniform sampler2D tA,tB,tP,tN,tW;uniform vec2 uR,uSh;uniform vec4 uSun,uNi,uMo,uW,uFg,uPp,uEy,uTr;uniform vec4 uQt[12];uniform float uQa[12];uniform vec4 uJ[4];uniform float uCy,uTm,uWv,uS1,uPl,uH0,uTo;
const float PI=3.14159265;
float ha(vec2 p){p=mod(p,vec2(1024.));vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}
float bay(vec2 p){p=mod(p,8.);return b2(p*.25)*.0625+b2(p*.5)*.25+b2(p)-.4922;}
vec4 A(vec2 p){return texture2D(tA,vec2(p.x+.5,uR.y-p.y-.5)/uR);}
vec4 B(vec2 p){return texture2D(tB,vec2(p.x+.5,uR.y-p.y-.5)/uR);}
float z(vec4 c){return(floor(c.g*255.+.5)*256.+floor(c.b*255.+.5))/65535.;}
vec4 ink(float i,float w){return texture2D(tP,vec2((i+.5)/128.,w>.5?.75:.25));}
float no(vec2 p){return texture2D(tN,p/256.).r;}
float sky(vec2 p,float w){float n=w>.5?uNi.y:uNi.x,l=uCy>0.?p.y/uCy:0.;l=l<0.?0.:l*l*.55+l*.45;l*=7.;vec2 d=p-(w>.5?uSun.zw:uSun.xy);float g=1.-dot(d,d)/(uS1*uS1*.4356);if(g>0.)l+=g*g*g*5.*(1.-n);float q=uCy-p.y+5.;if(q>5.){float c=260./q,u=(p.x-uR.x*.5)*c*.07*(288./uS1)+uEy.x*2.+uTm*.0016,v=c*2.1*uS1/288.;float e=no(vec2(u,v))*.62+no(vec2(u*2.6,v*3.))*.38-.5+uNi.z*.1;if(e>0.){e=min(1.,e*8.)*min(1.,q/(uH0*.07));l+=e*(n>.5?1.6:3.2);}}return l;}
float quiet(vec2 p,float b){float fe=max(6.,uH0*.045),m=0.;for(int i=0;i<12;i++){float a=uQa[i];if(a<=0.)continue;vec4 q=uQt[i];vec2 d=max(max(q.xy-p,p-q.zw),0.);float dd=length(d);if(dd<fe){float t=1.-dd/fe;m+=t*t*(3.-2.*t)*a;if(m>=1.)return 1.;}}return m>b+.5?1.:0.;}
float inW(vec2 p,vec4 w,float r){vec2 c=p+.5;if(c.x<w.x||c.x>=w.z||c.y<w.y||c.y>=w.w)return 0.;if(r<=0.)return 1.;vec2 q=max(abs(c-(w.xy+w.zw)*.5)-((w.zw-w.xy)*.5-r),0.);return dot(q,q)<=r*r?1.:0.;}
void main(){vec2 p=vec2(floor(gl_FragCoord.x),uR.y-1.-floor(gl_FragCoord.y));float w=inW(p,uW,uNi.w),b=bay(p),n=w>.5?uNi.y:uNi.x;vec4 a=A(p);float d=z(a);
if(d<=0.){if(p.x>=uPp.x&&p.x<uPp.z&&p.y>=uPp.y&&p.y<uPp.w){gl_FragColor=vec4(.922,.898,.839,1.);return;}
float wv=uWv>0.?floor((texture2D(tW,vec2((p.x+.5)/uR.x,.5)).r*255.-128.)*.25+.5):0.;if(p.y==ceil(uCy)-wv){gl_FragColor=ink(80.,w);return;}
if(p.y<uCy){vec2 s=p-(w>.5?uSun.zw:uSun.xy);float d2=dot(s,s),sr=uS1*.052;if(n<.98&&d2<sr*sr*uSh.y){gl_FragColor=d2<sr*sr*uSh.y*.86||mod(p.x+p.y,2.)>.5?ink(85.,w):ink(80.,w);return;}
if(n>.4){vec2 m=p-uMo.xy;if(uTr.x<=0.&&dot(m,m)<uMo.z*uMo.z){vec2 k=m+vec2(uS1*.018,uS1*.01);if(dot(k,k)>uMo.z*uMo.z*.8){gl_FragColor=ink(83.,w);return;}}}
float l=sky(p,w)+b*1.05;
if(uTr.x>0.){/* the shutter stays open: every star draws the time that passed */vec2 c=p-uTr.yz;float r=length(c),an=atan(-c.y,c.x),rr=floor(r+.5),q=-1.;
for(int j=0;j<4;j++){vec4 J=uJ[j];if(J.w>J.z){float h=J.x*.5,k=mod(an-J.z,PI*2.),sw=J.w-J.z;if(abs(r-J.y)<h&&(k<sw||sw>=PI*2.)){if(q<0.)q=quiet(p,b);if(q>.5){gl_FragColor=ink(64.+clamp(floor(l+.5),0.,11.),w);return;}float mth=mod(k/uTr.w,1.),tick=step(mth*uTr.w*r,1.2);float f=k/sw;float md=j==0?0.:j==1?3.:j==2?2.:1.;if(sw-k<3./r&&sw>.02){gl_FragColor=ink(39.,w);return;}gl_FragColor=ink(tick>.5?82.:md*8.+clamp(floor(2.6+f*3.6+b*1.3+(r-J.y<-h+1.2?-1.4:0.)),0.,7.),w);return;}}}
float st=0.;for(int k=0;k<3;k++){float s=ha(vec2(rr,float(k)*7.+3.)),ph=ha(vec2(float(k)*11.+1.,rr))*PI*2.;if(s<.34){float e=mod(an-ph,PI*2.),sw=uTr.x*(.86+.14*s);if(e<sw){float f=e/sw;if(sw-e<1.6/max(r,1.))st=2.;else if(f*f*.95+.06>b+.5)st=max(st,1.);}}}
if(st>0.){if(q<0.)q=quiet(p,b);if(q<.5){gl_FragColor=ink(st>1.5?85.:ha(vec2(rr,5.))>.82?80.:ha(vec2(rr,8.))>.5?83.:87.,w);return;}}}
else if(n>.02){vec2 c=floor(p/13.);float s=ha(c+vec2(3.,9.));vec2 o=floor(vec2(ha(c),ha(c+vec2(40.,7.)))*12.);vec2 k=p-c*13.-o;float big=s<.012?1.:0.;if(s<.17*n&&(k==vec2(0.)||big>.5&&k.x>=0.&&k.y>=0.&&k.x<2.&&k.y<2.)&&sin(uTm*.002+s*900.)>-.86&&quiet(p,b)<.5){gl_FragColor=ink(s*37.-floor(s*37.)>.8?80.:83.,w);return;}}
gl_FragColor=ink(64.+clamp(floor(l+.5),0.,11.),w);return;}
/* water: the sky upside down, and everything that stands in it */
float q=p.y-uCy+1.,r1=sin(p.y*1.9+uTm*.004)*(q*.028+.7),x=clamp(floor(p.x+r1+sin(p.y*.7-uTm*.0027+p.x*.02)*q*.02),0.,uR.x-1.);vec4 m=B(vec2(x,p.y));
if(z(m)>0.){if(b>.1+.25*q/uH0){gl_FragColor=ink(86.,w);return;}float c=floor(m.r*255.+.5),k=floor(c/32.);gl_FragColor=ink(k*8.+clamp(floor((c-k*32.)/31.*12.-3.+b*1.15+.5),0.,7.),w);return;}
float sx=w>.5?uSun.z:uSun.x;float nt=clamp(n/.4,0.,1.);nt=nt*nt*(3.-2.*nt);float bx=mix(sx,uMo.x,nt),tv=1.-uTo;if(tv>0.&&abs(x-bx)<uS1*.055*(1.+q*.01)*tv*(1.-.3*n)&&ha(vec2(floor(p.x/4.),p.y+floor(uTm*.004)))>.35+q/uH0*.62+.08*n){gl_FragColor=ink(85.,w);return;}
if(ha(vec2(floor(p.x/8.),p.y*7.+floor(uTm*.0016)))<.05){gl_FragColor=ink(83.,w);return;}if(b>.16+.2*q/uH0){gl_FragColor=ink(86.,w);return;}
gl_FragColor=ink(64.+clamp(floor(sky(vec2(x,clamp(uCy-q*1.02,0.,uCy)),w)+b*1.05+.5),0.,11.),w);return;}
float c=floor(a.r*255.+.5),m=floor(c/32.),t=(c-m*32.)/31.*12.-3.;if(m==4.){gl_FragColor=ink(32.+clamp(floor(t+b+.5),0.,7.),w);return;}
float fg=(${NEAR}/d-uFg.x)/(uFg.y-uFg.x);if(fg>0.&&b+.5<fg*uFg.z){gl_FragColor=ink(70.+(b>0.?1.:0.),w);return;}
float id=floor(a.a*255.+.5),lo=mod(id,16.),h2=floor(id/16.);vec4 u=A(p-vec2(0.,1.)),r=A(p+vec2(1.,0.)),l=A(p-vec2(1.,0.)),dn=A(p+vec2(0.,1.));float zu=p.y<1.?d:z(u),zr=p.x>uR.x-2.?d:z(r),zl=p.x<1.?d:z(l),zd=p.y>uR.y-2.?d:z(dn);
if(lo<14.5){if(zu<d*.82){if(zu<=0.&&m!=6.){gl_FragColor=ink(80.,w);return;}float iu=floor(u.a*255.+.5),da=abs(mod(iu,16.)-lo),db=abs(floor(iu/16.)-h2);if(da>2.&&da<13.||db>2.&&db<13.||zu<=0.)t+=1.4;}
if(zr<d*.86)t-=1.7;if(zl<d*.86)t-=1.1;if(zd<d*.9)t-=2.2;}
else{if(zu<d*.93)t+=1.1;if(zr<d*.93)t-=1.5;if(zd<d*.93)t-=1.;float ir=floor(r.a*255.+.5);if(ir!=id&&zr>=d*.93)t-=.7;}
gl_FragColor=ink(m*8.+clamp(floor(t+b*1.15+.5),0.,7.),w);}`;
/* a box, without the side it stands on */
const BOX=(()=>{const o=[];const f=(n,q)=>{for(const k of[0,1,2,0,2,3])o.push(...q[k],...n)};f([0,1,0],[[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]]);f([0,0,-1],[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1]]);f([-1,0,0],[[-1,-1,-1],[-1,1,-1],[-1,1,1],[-1,-1,1]]);f([1,0,0],[[1,-1,-1],[1,1,-1],[1,1,1],[1,-1,1]]);f([0,0,1],[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]);f([0,-1,0],[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]);return new Float32Array(o)})();
ENG.gl=(cv,test)=>{let g=test;if(!g)try{g=cv.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false,powerPreference:'high-performance',failIfMajorPerformanceCaveat:!ENG.force})}catch{}if(!g)return null;
const X=g.getExtension('ANGLE_instanced_arrays');if(!X||!g.getShaderPrecisionFormat(g.FRAGMENT_SHADER,g.HIGH_FLOAT)?.precision)return null;
const prog=(v,f)=>{const p=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]]){const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(h)||'shader');g.attachShader(p,h)}g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p)||'link');const u={},a={};p.u=n=>n in u?u[n]:u[n]=g.getUniformLocation(p,n);p.a=n=>n in a?a[n]:a[n]=g.getAttribLocation(p,n);return p};
let P1,P2,P3;try{P1=prog(VSH,FSH);P2=prog(VBX,FSH);P3=prog(VQ,FPR)}catch(e){ENG.why=e.message;return null}
const buf=(d,u=g.STATIC_DRAW)=>{const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);if(d)g.bufferData(g.ARRAY_BUFFER,d,u);return b};
const bBox=buf(BOX),bQ=buf(new Float32Array([-1,-1,3,-1,-1,3])),bS=buf(),bI=buf();const NQ=(NU-1)*(NV-1),raw=new ArrayBuffer(NQ*4*20),vf=new Float32Array(raw),vb=new Uint8Array(raw);const ix=g.createBuffer();{const a=new Uint16Array(NQ*6);for(let i=0,k=0;i<NQ;i++){const v=i*4;a[k++]=v;a[k++]=v+1;a[k++]=v+2;a[k++]=v;a[k++]=v+2;a[k++]=v+3}g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ix);g.bufferData(g.ELEMENT_ARRAY_BUFFER,a,g.STATIC_DRAW)}
const tex=(u,w,h,f,d,lin,rep)=>{const x=g.createTexture();g.activeTexture(g.TEXTURE0+u);g.bindTexture(g.TEXTURE_2D,x);g.pixelStorei(g.UNPACK_ALIGNMENT,1);g.texImage2D(g.TEXTURE_2D,0,f,w,h,0,f,g.UNSIGNED_BYTE,d);const q=lin?g.LINEAR:g.NEAREST;g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,q);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,q);const r=rep?g.REPEAT:g.CLAMP_TO_EDGE;g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,r);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,r);return x};
const pal=new Uint32Array(256),tP=tex(2,128,2,g.RGBA,new Uint8Array(pal.buffer));{const d=new Uint8Array(65536);for(let y=0;y<256;y++)for(let x=0;x<256;x++)d[y*256+x]=Math.max(0,Math.min(255,noise(x,y)*255));tex(3,256,256,g.LUMINANCE,d,1,1)}const tW=tex(4,1,1,g.LUMINANCE,new Uint8Array([128]),1);
const tg=u=>({u,t:null,r:null,f:g.createFramebuffer()}),T=[tg(0),tg(1)];let city=null;g.disable(g.DITHER);g.disable(g.BLEND);g.disable(g.CULL_FACE);
const api={g,gl:true,cityBuf:d=>{city={b:buf(d),n:d.length/12}},make:(W,H)=>{for(const t of T){if(t.t)g.deleteTexture(t.t);if(t.r)g.deleteRenderbuffer(t.r);t.t=tex(t.u,W,H,g.RGBA,null);t.r=g.createRenderbuffer();g.bindRenderbuffer(g.RENDERBUFFER,t.r);g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_STENCIL,W,H);g.bindFramebuffer(g.FRAMEBUFFER,t.f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t.t,0);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_STENCIL_ATTACHMENT,g.RENDERBUFFER,t.r);if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('target')}
const G=ENG.base(W,H);G.gl=true;let nq=0,cy=null;const wb=new Uint8Array(W),qa=new Float32Array(48),qaa=new Float32Array(12),ja=new Float32Array(16),pb=new Uint8Array(pal.buffer);
G.clear=()=>{G.lamps.length=0;G.nb=0;nq=0;cy=null;G.mir=0};
G.city=c=>{cy=c};
G.sheet=(V,M,A,K,mir)=>{if(mir){G.mir=1;return}nq=0;const[ex,ey,ez]=G.e,[sx,sy,sz]=G.sun,L=G.lamps,c8=v=>v<0?0:v>1?255:v*255;
for(let j=0;j<NV-1;j++)for(let i=0;i<NU-1;i++){const a=j*NU+i;if(K[a])continue;const A3=a*3,B3=A3+3,D3=A3+NU*3,C3=D3+3,ax=V[A3],ay=V[A3+1],az=V[A3+2];const ux=V[C3]-ax,uy=V[C3+1]-ay,uz=V[C3+2]-az,vx=V[D3]-V[B3],vy=V[D3+1]-V[B3+1],vz=V[D3+2]-V[B3+2];let nx=vy*uz-vz*uy,ny=vz*ux-vx*uz,nz=vx*uy-vy*ux;const l=Math.sqrt(nx*nx+ny*ny+nz*nz);if(l<1e-7)continue;const wx=ax-ex,wz=az-ez,f0=nx*wx+nz*wz,o=nq*20,by=nq*80;nx/=l;ny/=l;nz/=l;
for(let s=0;s<2;s++){const face=f0+ny*l*(ay-(s?-ey:ey)),k=face<0?1:-1,X=nx*k,Y=ny*k,Z=nz*k;let m=M[a];m=face<0?m&15:m>>4;const li=X*sx+Y*sy+Z*sz;let t=G.amb+Y*.55+(li>0?li*G.key:li*.5)+A[a];if(!s)for(let q=0;q<L.length;q++){const l=L[q],x=l[0]-ax,y=l[1]-ay,z=l[2]-az,r=Math.sqrt(x*x+y*y+z*z)+1e-6;if(r<l[3])t+=l[4]*(1-r/l[3])*(.25+Math.max(0,(X*x+Y*y+Z*z)/r))}if(m===4)t=5+A[a];if(s)t-=.6;const T=c8((t+3)/12),id=(j%15)|((i%15)<<4);for(let q=0;q<4;q++){const b=by+q*20+12+s*4;vb[b]=m;vb[b+1]=T;vb[b+2]=id}}
for(let q=0;q<4;q++){const n=q===0?A3:q===1?B3:q===2?C3:D3,w=o+q*5;vf[w]=V[n];vf[w+1]=V[n+1];vf[w+2]=V[n+2]}nq++}};
const eye=(p,m)=>{g.useProgram(p);g.uniform3f(p.u('uE'),G.e[0],G.e[1],G.e[2]);const s=Math.sin(G.e[3]),c=Math.cos(G.e[3]);g.uniform4f(p.u('uF'),c,-s,s,c);g.uniform4f(p.u('uV'),G.cx,G.cy,G.f,NEAR);g.uniform2f(p.u('uR'),W,H);g.uniform1f(p.u('uM'),m)};
const at=(p,n,s,st,o,t=g.FLOAT,nm=false,dv=0)=>{const l=p.a(n);if(l<0)return;g.enableVertexAttribArray(l);g.vertexAttribPointer(l,s,t,nm,st,o);X.vertexAttribDivisorANGLE(l,dv);used.push(l)};let used=[];const off=()=>{for(const l of used){X.vertexAttribDivisorANGLE(l,0);g.disableVertexAttribArray(l)}used=[]};
const pass=(t,m)=>{g.bindFramebuffer(g.FRAMEBUFFER,t.f);g.viewport(0,0,W,H);g.enable(g.DEPTH_TEST);g.depthFunc(g.LESS);g.depthMask(true);g.clearColor(0,0,0,0);g.clearDepth(1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);if(m<0&&!G.mir)return;
if(nq){eye(P1,m);g.bindBuffer(g.ARRAY_BUFFER,bS);if(m>0)g.bufferData(g.ARRAY_BUFFER,vb.subarray(0,nq*80),g.STREAM_DRAW);at(P1,'aP',3,20,0);at(P1,'aA',4,20,12,g.UNSIGNED_BYTE,true);at(P1,'aB',4,20,16,g.UNSIGNED_BYTE,true);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ix);g.drawElements(g.TRIANGLES,nq*6,g.UNSIGNED_SHORT,0);off()}
if(!G.nb&&!cy)return;eye(P2,m);g.uniform3f(P2.u('uS'),...G.sun);g.uniform4f(P2.u('uL'),G.amb,G.key,0,0);
const go=(b,n,O=0)=>{g.bindBuffer(g.ARRAY_BUFFER,bBox);at(P2,'aP',3,24,0);at(P2,'aN',3,24,12);g.bindBuffer(g.ARRAY_BUFFER,b);at(P2,'iA',4,48,O,g.FLOAT,false,1);at(P2,'iB',4,48,O+16,g.FLOAT,false,1);at(P2,'iC',4,48,O+32,g.FLOAT,false,1);X.drawArraysInstancedANGLE(g.TRIANGLES,0,36,n);off()};
if(G.nb){g.uniform1f(P2.u('uC'),0);g.bindBuffer(g.ARRAY_BUFFER,bI);if(m>0)g.bufferData(g.ARRAY_BUFFER,G.B.subarray(0,G.nb*12),g.STREAM_DRAW);go(bI,G.nb)}
if(cy&&city&&m>0){g.uniform1f(P2.u('uC'),1);g.uniform4f(P2.u('uK'),cy.c,cy.R,cy.roll,cy.zs);g.uniform4f(P2.u('uQ'),cy.qx,cy.qz,cy.q,cy.soft);g.uniform4f(P2.u('uH'),cy.hx,cy.hz,cy.ha,0);go(city.b,Math.max(0,cy.b-cy.a),cy.a*48)}};
G.print=(P,Pw)=>{pass(T[0],1);pass(T[1],-1);g.bindFramebuffer(g.FRAMEBUFFER,G.out3||null);g.viewport(0,0,W,H);g.disable(g.DEPTH_TEST);g.useProgram(P3);const U=P3.u,H0=G.H0||H,w=G.win,sx=G.skyx*W,sy=G.skyy*H0,S1=Math.min(H0,W*1.5),tall=H0>W*1.2;
pal.set(P.subarray(0,104),0);pal.set(Pw.subarray(0,104),128);g.activeTexture(g.TEXTURE2);g.texSubImage2D(g.TEXTURE_2D,0,0,0,128,2,g.RGBA,g.UNSIGNED_BYTE,pb);let wv=0;if(G.wave&&G.wavy){wv=1;for(let i=0;i<W;i++)wb[i]=Math.max(0,Math.min(255,128+G.wave[i]*4));g.activeTexture(g.TEXTURE4);g.texImage2D(g.TEXTURE_2D,0,g.LUMINANCE,W,1,0,g.LUMINANCE,g.UNSIGNED_BYTE,wb)}
['tA','tB','tP','tN','tW'].forEach((n,i)=>g.uniform1i(U(n),i));g.uniform2f(U('uR'),W,H);g.uniform2f(U('uSh'),G.shore,G.sunk??1);g.uniform4f(U('uSun'),sx,sy,w?w[5]*W:sx,w?w[6]*H0:sy);g.uniform4f(U('uNi'),G.night,w?w[4]:0,G.clouds,w&&w[8]||0);g.uniform4f(U('uMo'),W*(tall?.86:.8),G.moonY??H0*(tall?.42:.17),S1*(tall?.034:.045),0);w?g.uniform4f(U('uW'),w[0],w[1],w[2],w[3]):g.uniform4f(U('uW'),-1,-1,-1,-1);g.uniform4f(U('uFg'),G.fogA,G.fogB,G.fogK??.92,0);const pp=G.paper;pp?g.uniform4f(U('uPp'),pp[0],pp[1],pp[2],pp[3]):g.uniform4f(U('uPp'),-1,-1,-1,-1);g.uniform4f(U('uEy'),Math.sin(G.e[3])*30+G.e[0]*.06,0,0,0);const tr=G.trail;tr?g.uniform4f(U('uTr'),tr.a,tr.x,tr.y,tr.m):g.uniform4f(U('uTr'),0,0,0,1);g.uniform1f(U('uTo'),tr?tr.on:0);qa.fill(-9);qaa.fill(0);ja.fill(0);G.quiet.slice(0,12).forEach((q,i)=>{qa.set(q,i*4);qaa[i]=G.quietA&&G.quietA[i]!==undefined?G.quietA[i]:1});if(tr)tr.j.forEach((q,i)=>ja.set(q,i*4));g.uniform4fv(U('uQt[0]'),qa);g.uniform1fv(U('uQa[0]'),qaa);g.uniform4fv(U('uJ[0]'),ja);g.uniform1f(U('uCy'),G.cy);g.uniform1f(U('uTm'),G.time%6e5);g.uniform1f(U('uWv'),wv);g.uniform1f(U('uS1'),S1);g.uniform1f(U('uH0'),H0);
g.bindBuffer(g.ARRAY_BUFFER,bQ);at(P3,'aP',2,8,0);g.drawArrays(g.TRIANGLES,0,3);off()};
return G}};
return api};
}
