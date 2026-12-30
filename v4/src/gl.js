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
