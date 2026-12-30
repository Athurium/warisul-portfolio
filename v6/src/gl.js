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
const FPR=HP+`uniform sampler2D tA,tB,tP,tN,tW;uniform vec2 uR,uSh;uniform vec4 uSun,uNi,uMo,uW,uFg,uPp,uEy,uTr;uniform vec4 uQt[5];uniform vec4 uJ[4];uniform float uCy,uTm,uWv,uS1,uPl;
const float PI=3.14159265;
float ha(vec2 p){p=mod(p,vec2(1024.));vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}
float bay(vec2 p){p=mod(p,8.);return b2(p*.25)*.0625+b2(p*.5)*.25+b2(p)-.4922;}
vec4 A(vec2 p){return texture2D(tA,vec2(p.x+.5,uR.y-p.y-.5)/uR);}
vec4 B(vec2 p){return texture2D(tB,vec2(p.x+.5,uR.y-p.y-.5)/uR);}
float z(vec4 c){return(floor(c.g*255.+.5)*256.+floor(c.b*255.+.5))/65535.;}
vec4 ink(float i,float w){return texture2D(tP,vec2((i+.5)/128.,w>.5?.75:.25));}
float no(vec2 p){return texture2D(tN,p/256.).r;}
float sky(vec2 p,float w){float n=w>.5?uNi.y:uNi.x,l=uCy>0.?p.y/uCy:1.;l=l<0.?0.:l*l*.55+l*.45;l*=7.;vec2 d=p-(w>.5?uSun.zw:uSun.xy);float g=1.-dot(d,d)/(uS1*uS1*.4356);if(g>0.)l+=g*g*g*5.*(1.-n);float q=uCy-p.y+5.;if(q>5.){float c=260./q,u=(p.x-uR.x*.5)*c*.07*(288./uS1)+uEy.x*2.+uTm*.0016,v=c*2.1*uS1/288.;float e=no(vec2(u,v))*.62+no(vec2(u*2.6,v*3.))*.38-.5+uNi.z*.1;if(e>0.){e=min(1.,e*8.)*min(1.,q/(uR.y*.07));l+=e*(n>.5?1.6:3.2);}}return l;}
float quiet(vec2 p){for(int i=0;i<5;i++){vec4 q=uQt[i];if(p.x>q.x&&p.x<q.z&&p.y>q.y&&p.y<q.w)return 1.;}return 0.;}
void main(){vec2 p=vec2(floor(gl_FragCoord.x),uR.y-1.-floor(gl_FragCoord.y));float w=p.x>=uW.x&&p.x<uW.z&&p.y>=uW.y&&p.y<uW.w?1.:0.,b=bay(p),n=w>.5?uNi.y:uNi.x;vec4 a=A(p);float d=z(a);
if(d<=0.){if(p.x>=uPp.x&&p.x<uPp.z&&p.y>=uPp.y&&p.y<uPp.w){gl_FragColor=vec4(.922,.898,.839,1.);return;}
float wv=uWv>0.?floor((texture2D(tW,vec2((p.x+.5)/uR.x,.5)).r*255.-128.)*.25+.5):0.;if(p.y==ceil(uCy)-wv){gl_FragColor=ink(80.,w);return;}
if(p.y<uCy){vec2 s=p-(w>.5?uSun.zw:uSun.xy);float d2=dot(s,s),sr=uS1*.052;if(n<.98&&d2<sr*sr*uSh.y){gl_FragColor=d2<sr*sr*uSh.y*.86||mod(p.x+p.y,2.)>.5?ink(85.,w):ink(80.,w);return;}
if(n>.4){vec2 m=p-uMo.xy;if(uTr.x<=0.&&dot(m,m)<uMo.z*uMo.z){vec2 k=m+vec2(uS1*.018,uS1*.01);if(dot(k,k)>uMo.z*uMo.z*.8){gl_FragColor=ink(83.,w);return;}}}
float l=sky(p,w)+b*1.05;
if(uTr.x>0.){/* the shutter stays open: every star draws the time that passed */vec2 c=p-uTr.yz;float r=length(c),an=atan(-c.y,c.x),rr=floor(r+.5),q=quiet(p);
for(int j=0;j<4;j++){vec4 J=uJ[j];if(J.w>J.z){float h=J.x*.5,k=mod(an-J.z,PI*2.),sw=J.w-J.z;if(abs(r-J.y)<h&&(k<sw||sw>=PI*2.)){float mth=mod(k/uTr.w,1.),tick=step(mth*uTr.w*r,1.2);float f=k/sw;if(q<.5||b>.3){float md=j==0?0.:j==1?3.:j==2?2.:1.;if(sw-k<3./r&&sw>.02){gl_FragColor=ink(39.,w);return;}gl_FragColor=ink(tick>.5?82.:md*8.+clamp(floor(2.6+f*3.6+b*1.3+(r-J.y<-h+1.2?-1.4:0.)),0.,7.),w);return;}}}}
float st=0.;for(int k=0;k<3;k++){float s=ha(vec2(rr,float(k)*7.+3.)),ph=ha(vec2(float(k)*11.+1.,rr))*PI*2.;if(s<.34){float e=mod(an-ph,PI*2.),sw=uTr.x*(.86+.14*s);if(e<sw){float f=e/sw;if(sw-e<1.6/max(r,1.))st=2.;else if(f*f*.95+.06>b+.5)st=max(st,1.);}}}
if(st>0.&&q<.5){gl_FragColor=ink(st>1.5?85.:ha(vec2(rr,5.))>.82?80.:ha(vec2(rr,8.))>.5?83.:87.,w);return;}}
else if(n>.02){vec2 c=floor(p/13.);float s=ha(c+vec2(3.,9.));vec2 o=floor(vec2(ha(c),ha(c+vec2(40.,7.)))*12.);vec2 k=p-c*13.-o;float big=s<.012?1.:0.;if(s<.17*n&&(k==vec2(0.)||big>.5&&k.x>=0.&&k.y>=0.&&k.x<2.&&k.y<2.)&&sin(uTm*.002+s*900.)>-.86&&quiet(p)<.5){gl_FragColor=ink(s*37.-floor(s*37.)>.8?80.:83.,w);return;}}
gl_FragColor=ink(64.+clamp(floor(l+.5),0.,11.),w);return;}
/* water: the sky upside down, and everything that stands in it */
float q=p.y-uCy+1.,r1=sin(p.y*1.9+uTm*.004)*(q*.028+.7),x=clamp(floor(p.x+r1+sin(p.y*.7-uTm*.0027+p.x*.02)*q*.02),0.,uR.x-1.);vec4 m=B(vec2(x,p.y));
if(z(m)>0.){if(b>.1+.25*q/uR.y){gl_FragColor=ink(86.,w);return;}float c=floor(m.r*255.+.5),k=floor(c/32.);gl_FragColor=ink(k*8.+clamp(floor((c-k*32.)/31.*12.-3.+b*1.15+.5),0.,7.),w);return;}
float sx=w>.5?uSun.z:uSun.x;if(n<.98&&abs(x-sx)<uS1*.055*(1.+q*.01)&&ha(vec2(floor(p.x/4.),p.y+floor(uTm*.004)))>.35+q/uR.y*.62){gl_FragColor=ink(85.,w);return;}
if(ha(vec2(floor(p.x/8.),p.y*7.+floor(uTm*.0016)))<.05){gl_FragColor=ink(83.,w);return;}if(b>.16+.2*q/uR.y){gl_FragColor=ink(86.,w);return;}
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
