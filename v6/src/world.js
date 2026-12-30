/* What the sheet does. Every scene is a rule for where each of its points goes; between two scenes every point walks from one to the other.
   PR(u) is the horizon the visitor drew. It comes back as shelves, chart, vase, key and, at the end, the hills again. */
{
const{NU,NV,NP,inks,hash,noise}=ENG,PI=Math.PI,cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,mx=(a,b,t)=>a+(b-a)*t,sm=t=>{t=cl(t);return t*t*(3-2*t)},S=(p,a,b)=>sm((p-a)/(b-a)),back=t=>{const u=cl(t)-1;return 1+2.2*u*u*u+1.2*u*u};
const HN=48,DEF=Float32Array.from({length:HN},(_,i)=>{const u=i/(HN-1),e=Math.abs(u-.5)*2;return cl(.1+.62*e**1.5+.13*Math.sin(u*17+1)*e+.09*Math.sin(u*31)*Math.min(1,e*2),.05,1)});
window.WORLD=(G,N=0)=>{
const H=Float32Array.from(DEF),PR=u=>{const q=cl(u)*(HN-1),i=Math.min(HN-2,q|0),f=q-i,a=H[Math.max(0,i-1)],b=H[i],c=H[i+1],d=H[Math.min(HN-1,i+2)];return Math.max(.02,b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a))))};
const mk=()=>({V:new Float32Array(NP*3),M:new Uint8Array(NP),A:new Float32Array(NP),K:new Uint8Array(NP)}),X=mk(),Y=mk(),O=mk();let s={},t=0,small=false;const P=inks(12),P2=inks(12);
const set=(o,n,x,y,z)=>{n*=3;o.V[n]=x;o.V[n+1]=y;o.V[n+2]=z};const each=(o,f)=>{for(let j=0,n=0;j<NV;j++)for(let i=0;i<NU;i++,n++)f(n,i,j,i/(NU-1),j/(NV-1))};const FACE=0x10;
const N1=new Float32Array(NP),N2=new Float32Array(NP);each(0,(n,i,j,u,v)=>{N1[n]=noise(u*60+7,v*34)-.5;N2[n]=noise(u*130,v*90+40)-.5});
/* ---- the scenes */
const Q={};
/* the land: low shore in front, your line at the back of it */
const LX=170,LZ=11,LD=76;Q.land=o=>{for(let j=0,n=0;j<NV;j++){const v=j/(NV-1),b=Math.sin(Math.min(1,v/.74)*PI/2)**2.2*(v>.74?1-(v-.74)*1.4:1),z=LZ+v*v*.4*LD+v*.6*LD;for(let i=0;i<NU;i++,n++){const u=i/(NU-1),h=PR(u),sp=.62+.5*v;set(o,n,(u-.5)*LX*sp,.12+v*1.1+b*h*24+N1[n]*b*5*h+N2[n]*1.3*v,z);o.M[n]=FACE;o.K[n]=0;const c=hash(i>>2,j>>1);o.A[n]=(j&1?.28:-.28)+(c-.5)*1.1+(v<.06?1:0)}}};
Q.dunes=o=>{Q.land(o);/* it comes towards you from the horizon when the phone has it */const g=s.near0??1;for(let n=0;n<NP;n++){const k=n*3;o.V[k+1]*=.42*g;if(s.pos>8.7)o.V[k]*=1.8;if(g<1)o.V[k+2]=LZ+LD*1.9-(LZ+LD*1.9-o.V[k+2])*g}};
/* your line, lifted off and turned round itself */
Q.ribbon=o=>{for(let j=0,n=0;j<NV;j++){const v=j/(NV-1);for(let i=0;i<NU;i++,n++){const u=i/(NU-1),tw=(u-.5)*PI*3+t*.00025,w=(v-.5)*(3.4+2.4*Math.sin(u*PI)),x=(u-.5)*46;set(o,n,x,4.6+PR(u)*7+w*Math.cos(tw)+Math.sin(u*9+t*.0006)*.3,9+Math.sin(u*PI*2+t*.0002)*3+w*Math.sin(tw));o.M[n]=j<2||j>NV-4?0x33:FACE;o.K[n]=0;o.A[n]=j&2?.3:-.2}}};
/* four floors made of one strip that turns back on itself three times */
const FL=.2,BL=.2/3,LF=12,DP=9.4;const RULE=[7,18,29];const ac={gap:3.3,base:1.1};
const along=(q,gap=ac.gap)=>{q=cl(q,0,.9999);const k=Math.min(3,Math.floor(q/(FL+BL))),r=q-k*(FL+BL),dir=k%2?-1:1,y=ac.base+(3-k)*gap;if(r<=FL)return[dir*(r/FL-.5)*LF,y,k,dir>0?r/FL:1-r/FL];const a=(r-FL)/BL*PI,R=gap/2;return[dir*(LF/2+R*1.15*Math.sin(a)),y-R*(1-Math.cos(a)),k,-1]};
const rel=(k,a,j,i)=>{if(a<0)return 0;if(k===0){if(j>30)return j<34&&a>.05&&a<.95?.42:0;if(a<.2)return a>.05&&j>4&&j<28?.2:0;if(a>.27&&a<.58&&j>12&&j<28)return .5;if(a>.64&&a<.95&&j>12&&j<28)return .3+PR((a-.64)/.31)*.6;if(a>.27&&a<.95&&j>5&&j<9)return .3;return 0}
if(k===1){if(a>.44&&a<.56){for(const r of RULE)if(Math.abs(j-r)<2)return 0;return 1.35}return 0}
if(k===2){const c=Math.floor(a*9.99),f=a*9.99-c,b=Math.floor(j/6),e=j%6;return a>.03&&f>.2&&e>0&&b<6?.2+PR((c+.5)/10)*1.7*(.55+.45*hash(c,b+3)):0}
return[.12,.37,.63,.88].some(c=>Math.abs(a-c)<.07)&&j>9&&j<24?1.15:0};
Q.floors=o=>{const g=mx(.42,ac.gap,s.open);const ps=[];for(let i=0;i<NU;i++)ps.push(along(i/(NU-1),g));const F=s.fire;for(let j=0,n=0;j<NV;j++){const v=j/(NV-1);for(let i=0;i<NU;i++,n++){const[x,y,k,a]=ps[i],h=rel(k,a,j,i)*mx(.25,1,s.open);set(o,n,x,y+h,v*DP);let m=FACE,ad=0;if(a>=0){if(h>.01){m=k===0?(a>.27&&a<.58?0x11:a>.6?0x33:0x22):k===1?0x33:k===2?0x20|2:0x11;if(k===2&&hash(Math.floor(a*9.99),(j/6|0))>.72)m=0x11;if(k===2)m=m===0x11?m:0x22}else ad=(j%3===0?-.35:.1)}else ad=j&1?.2:-.2;if(F){const d=i/(NU-1)-F.q;if(Math.abs(j-F.j(d+F.q))<2&&d<.004&&d>-.05){m=0x44;ad=1.5+d*40}}o.M[n]=m;o.A[n]=ad;o.K[n]=0}}};
/* one board. Its nine bands turn over like the slats of a departures board */
const BW=17,BH=10.4;const brd0=(k,i,j)=>{const a=i/(NU-1),b=j/(NV-1);if(j<1||j>NV-3||i<3||i>NU-5)return[0,0x33];if(b>.86)return[.1,0x66];if(k===0){const c=Math.floor(a*4),f=a*4-c;if(f<.1||f>.92)return[0,0x33];const r=Math.floor(b*8),g=b*8-r;return b<.8&&r>=[1,3,0,4][c]&&g>.16?[.5,(c*3+r)%4===0?0x11:(c+r)%3?0x33|0:0x22]:[0,0x33]}if(k===1){if(a<.24)return a>.04&&b>.1&&b<.8&&(j%5)>1?[.25,0x22]:[0,0x33];if(b>.46&&b<.8)return a>.28&&a<.96?[.35,0x11]:[0,0x33];return a>.28&&a<.96&&j%5>1&&b>.06?[.22,a<.36?0x22:0x00]:[0,0x33]}if(k===2){const h=.12+PR((a-.05)/.9)*.6;return a>.05&&a<.95&&b>.07&&b<h?[.45,b>h-.07?0x11:0x22]:[0,0x33]}const h=.1+PR(a)*.62;return[b<h?.4:0,b<h?0x00:0x33]};
/* the four faces are worked out once, and again only when the hills change */const BT=[0,1,2,3].map(()=>({h:new Float32Array(NP),m:new Uint8Array(NP),v:-1}));let hv=0,hs=-1;const face=k=>{const b=BT[k],v=k>1?hv:0;if(b.v!==v){b.v=v;for(let j=0,n=0;j<NV;j++)for(let i=0;i<NU;i++,n++){const q=brd0(k,i,j);b.h[n]=q[0];b.m[n]=q[1]}}return b};
Q.board=o=>{const FA=[face(0),face(1),face(2),face(3)];const fl=s.face;for(let j=0,n=0;j<NV;j++)for(let i=0;i<NU;i++,n++){const b=Math.min(8,i/20|0),q=cl(fl*1.0-0),k=Math.floor(fl),fr=fl-k,e=sm(cl(fr*1.9-b*.1)),an=e*PI,nw=e>.5,fc=FA[(nw?k+1:k)%4],h=fc.h[n],m=fc.m[n],c=(b+.5)/9,lx=(i/180-c)*BW,ca=Math.abs(Math.cos(an))*Math.sign(1),sa=Math.sin(an);set(o,n,(c-.5)*BW+lx*ca+(nw?-1:1)*0,1+j/(NV-1)*BH+sa*.2,5-h+lx*sa*1.0);o.M[n]=m;o.A[n]=0;o.K[n]=(i%20===19&&sa>.03)?1:0}};
/* nine words, nine strips */
