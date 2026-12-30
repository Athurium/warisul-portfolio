/* Horizon: one sheet of land and everything needed to print it.
   The sheet is a grid of points. A scene only says where each point goes. No graphics card, no library. */
{
const rgb=h=>[0,2,4].map(i=>parseInt(h.substr(i,2),16)),u32=c=>(255<<24|c[2]<<16|c[1]<<8|c[0])>>>0,mix=(a,b,t)=>[0,1,2].map(i=>Math.round(a[i]+(b[i]-a[i])*t));
/* hour: sky top, sky at the horizon, paper, ink, land, accent, second ink, glow */
const HOURS=[
[4.6,'10142e','3d3355','8b86ad','07081a','2b3052','f0a04c','3d6a8c','e8a08a'],
[6,'7f93b4','f3bd9b','fbe6d2','352338','8a7180','d24a28','4f7f99','ffe3bd'],
[7.6,'a3c6d4','f8e3c8','fdf4e2','262433','93a068','cf4a22','2f7f82','fff6df'],
[11.5,'bcdbe2','f3efe2','fffbf1','1a1b24','90a765','c2451a','23788a','ffffff'],
[15,'dccf9f','f8ecc9','fff6da','291b14','b09c4a','bd4714','4f7d52','fffbe6'],
[17.6,'b9674f','f9b56c','ffdf9f','32132a','ad5f3c','b02c1a','84425f','ffe9a8'],
[18.8,'4a2d5e','e56f56','ffb27c','1d0e29','6d3a58','ff8a3c','6d4488','ffc27a'],
[20.3,'161334','52325f','b186a6','0a0719','373260','ff9950','3f5c9a','c86a72'],
[22,'0d1026','2a2a55','8c93c0','060710','242b4e','f5a549','3a7090','6a5a94'],
[24,'090c19','1b2140','929ab8','04050b','1e2a46','f2b04c','3a7082','3d4a7a']].map(k=>[k[0],...k.slice(1).map(rgb)]);
const at=hr=>{let i=0;while(i<HOURS.length-2&&hr>HOURS[i+1][0])i++;const q=Math.max(0,Math.min(1,(hr-HOURS[i][0])/(HOURS[i+1][0]-HOURS[i][0])));return[1,2,3,4,5,6,7,8].map(c=>mix(HOURS[i][c],HOURS[i+1][c],q))};
/* materials: 0 land 1 accent 2 second ink 3 paper 4 lit from inside 5 (sky steps live here) 6 ink */
const STEP=[0,.38,.72,1];
const inks=(hr,P=new Uint32Array(104))=>{const[top,low,paper,ink,land,acc,cool,glow]=at(hr),ramp=(o,mid,hi)=>{for(let t=0;t<8;t++)P[o+t]=u32(t<4?mix(ink,mid,STEP[t]):mix(mid,hi,(t-3)/4))};
ramp(0,land,paper);ramp(8,acc,mix(acc,paper,.8));ramp(16,cool,mix(cool,paper,.85));ramp(24,mix(ink,paper,.55),paper);for(let t=0;t<8;t++)P[32+t]=u32(t<4?mix(acc,[255,172,58],t/3):mix([255,172,58],[255,238,170],(t-3)/4));for(let t=0;t<8;t++)P[48+t]=u32(mix(ink,land,t/14));
for(let t=0;t<8;t++)P[64+t]=u32(mix(top,low,t/7));for(let t=1;t<5;t++)P[71+t]=u32(mix(low,glow,t/4));P[80]=u32(acc);P[81]=u32(glow);P[82]=u32(ink);P[83]=u32(paper);P[84]=u32(low);P[85]=u32(mix(paper,[255,255,255],.5));P[86]=u32(mix(low,cool,.55));P[87]=u32(mix(ink,cool,.35));P.c={top,low,paper,ink,land,acc,cool,glow};return P};
const B8=new Float32Array(64);{const m=n=>n===1?[[0]]:(p=>{const s=n/2;return[...Array(n)].map((_,y)=>[...Array(n)].map((_,x)=>4*p[y%s][x%s]+[[0,2],[3,1]][y/s|0][x/s|0]))})(m(n/2));let i=0;m(8).forEach(r=>r.forEach(v=>B8[i++]=(v+.5)/64-.5))}
const hash=(x,y)=>{let n=(Math.imul(x,374761393)+Math.imul(y,668265263))|0;n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296};
const S=256,NO=new Float32Array(S*S);{const sm=t=>t*t*(3-2*t);[[4,.5],[8,.26],[16,.14],[32,.07],[64,.03]].forEach(([n,a],k)=>{const g=[];for(let i=0;i<n*n;i++)g.push(hash(i%n+k*91,(i/n|0)+k*37));const c=S/n;for(let y=0;y<S;y++)for(let x=0;x<S;x++){const u=x/c,v=y/c,i=u|0,j=v|0,s=sm(u-i),t=sm(v-j),i1=(i+1)%n,j1=(j+1)%n;NO[y*S+x]+=a*((g[j*n+i]*(1-s)+g[j*n+i1]*s)*(1-t)+(g[j1*n+i]*(1-s)+g[j1*n+i1]*s)*t)}})}
const noise=(x,z)=>{const xf=Math.floor(x),zf=Math.floor(z),a=x-xf,b=z-zf,i=xf&255,j=(zf&255)<<8,i1=(xf+1)&255,j1=((zf+1)&255)<<8;return(NO[j+i]*(1-a)+NO[j+i1]*a)*(1-b)+(NO[j1+i]*(1-a)+NO[j1+i1]*a)*b};
const NU=181,NV=37,NP=NU*NV,BMAX=9000;
/* what both ways of drawing share: the eye, and a list of boxes. A box: x,y,z,turn, half sizes,roll, material,tone,_,_ */
const base=(W,H)=>{let ex=0,ey=2,ez=0,rx=1,rz=0,fx=0,fz=1;const G={W,H,cx:W/2,cy:H*.6,f:H,near:.35,sun:[.4,.6,-.5],amb:2,key:3.6,win:null,wave:null,clouds:.5,skyx:.5,skyy:.3,night:0,time:0,fogA:60,fogB:190,quiet:[],e:[0,2,0,0],lamps:[],mirror:1,trail:null,B:new Float32Array(BMAX*12),nb:0};
G.cam=(x,y,z,yaw)=>{ex=x;ey=y;ez=z;fx=Math.sin(yaw);fz=Math.cos(yaw);rx=fz;rz=-fx;G.e=[x,y,z,yaw]};
G.at=(x,y,z)=>{x-=ex;z-=ez;const d=fx*x+fz*z;if(d<G.near)return null;return[G.cx+G.f*(rx*x+rz*z)/d,G.cy-G.f*(y-ey)/d,d]};
G.put=(x,y,z,yaw,sx,sy,sz,roll,m,t)=>{if(G.nb>=BMAX)return;const B=G.B;let o=G.nb++*12;B[o]=x;B[++o]=y;B[++o]=z;B[++o]=yaw;B[++o]=sx;B[++o]=sy;B[++o]=sz;B[++o]=roll;B[++o]=m;B[++o]=t};
G.dot=(x,y,z,r,m,t)=>G.put(x,y,z,.78,r*.8,r*.8,r*.8,.78,m,m===4?t-5:t-3);G.out=null;return G};
const make=(W,H)=>{
const N=W*H,Z=new Float32Array(N),C=new Uint8Array(N),T=new Float32Array(N),F=new Uint16Array(N),RZ=new Float32Array(N),RC=new Uint8Array(N),RT=new Float32Array(N),RF=new Uint16Array(N),out=new Uint32Array(N),PX=new Float32Array(NP),PY=new Float32Array(NP),PZ=new Float32Array(NP);
const gw=(W>>2)+2,gh=(H>>1)+2,SK=new Float32Array(gw*gh),topY=new Int16Array(W);
const G=base(W,H);Object.assign(G,{out,Z,F,mask:null,top:topY,count:0});let cty=null;
let ex=0,ey=2,ez=0,rx=1,rz=0,fx=0,fz=1;const cam0=G.cam;
G.cam=(x,y,z,yaw)=>{cam0(x,y,z,yaw);ex=x;ey=y;ez=z;fx=Math.sin(yaw);fz=Math.cos(yaw);rx=fz;rz=-fx};
G.clear=()=>{Z.fill(0);RZ.fill(0);G.lamps.length=0;G.count=0;G.nb=0;cty=null};G.city=c=>{cty=c};
/* boxes, three sides at most, or a single point when they are small */
const Q8=new Float32Array(24),FC=[[0,1,0,2,3,7,6],[0,-1,0,0,1,5,4],[0,0,-1,0,1,3,2],[0,0,1,4,5,7,6],[-1,0,0,0,2,6,4],[1,0,0,1,3,7,5]];
const box8=(pt,mat,add,id)=>{const f=G.f,[sx,sy,sz]=G.sun;let cxw=0,cyw=0,czw=0;for(let k=0;k<8;k++){cxw+=pt[k*3];cyw+=pt[k*3+1];czw+=pt[k*3+2]}cxw/=8;cyw/=8;czw/=8;const X=[],Y=[],D=[];for(let k=0;k<8;k++){const x=pt[k*3]-ex,z=pt[k*3+2]-ez,d=fx*x+fz*z;if(d<G.near)return;const q=1/d;D.push(q);X.push(G.cx+f*(rx*x+rz*z)*q);Y.push(G.cy-f*(pt[k*3+1]-ey)*q)}
for(const F6 of FC){const a=F6[3],b=F6[4],c=F6[5],d=F6[6];const mxw=(pt[a*3]+pt[c*3])/2,myw=(pt[a*3+1]+pt[c*3+1])/2,mzw=(pt[a*3+2]+pt[c*3+2])/2;let nx=mxw-cxw,ny=myw-cyw,nz=mzw-czw;if(nx*(mxw-ex)+ny*(myw-ey)+nz*(mzw-ez)>=0)continue;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;const li=nx*sx+ny*sy+nz*sz,t=mat===4?5+add+ny*.5:G.amb+ny*.55+(li>0?li*G.key:li*.5)+add;tri(X[a],Y[a],D[a],X[b],Y[b],D[b],X[c],Y[c],D[c],mat,t,0,Z,C,T,F);tri(X[a],Y[a],D[a],X[c],Y[c],D[c],X[d],Y[d],D[d],mat,t,0,Z,C,T,F)}};
const boxes=()=>{const B=G.B;for(let i=0;i<G.nb;i++){const o=i*12,x=B[o],y=B[o+1],z=B[o+2],sx=B[o+4],sy=B[o+5],sz=B[o+6],m=B[o+8],ad=B[o+9],p=G.at(x,y,z);if(!p)continue;const big=Math.max(sx,sy,sz)*G.f/p[2];if(big<1.6){const X=p[0]|0,Y=p[1]|0,n=big>.8?2:1;for(let b=0;b<n;b++)for(let a=0;a<n;a++){const xx=X+a,yy=Y+b;if(xx<0||yy<0||xx>=W||yy>=H)continue;const q=yy*W+xx;if(1/p[2]>Z[q]){Z[q]=1/p[2];C[q]=m;T[q]=m===4?5+ad:3+ad;F[q]=0}}continue}
const cr=Math.cos(B[o+7]),sr=Math.sin(B[o+7]),cy=Math.cos(B[o+3]),sn=Math.sin(B[o+3]);for(let k=0;k<8;k++){const a=k&1?sx:-sx,b=k&2?sy:-sy,c=k&4?sz:-sz,X=a*cr-b*sr,Y=a*sr+b*cr;Q8[k*3]=x+X*cy+c*sn;Q8[k*3+1]=y+Y;Q8[k*3+2]=z-X*sn+c*cy}box8(Q8,m,ad)}
if(cty){const D=ENG.lots,c=cty,LL=6.2831853*c.R;let made=0;for(let o=0;o<D.length&&made<1500+c.c*1700;o+=12){const lz=D[o+11]-c.zs;if(lz<ez-20+c.c*105||lz>ez+420)continue;let lx=D[o+10]+c.roll+LL/2;lx=lx-Math.floor(lx/LL)*LL-LL/2;if(c.c<.5&&Math.abs(lx)>(lz-ez)*.7+30)continue;const dd=Math.hypot(lx-c.qx,lz-c.qz),e=cl01((c.q-dd)/c.soft);if(e<=0)continue;const big=Math.max(D[o+4],D[o+6])*G.f/Math.max(9,Math.hypot(lz-ez,c.c>.5?c.R*.8:0));if(big<1.7&&(D[o+5]<1||o%24)||c.c>.5&&D[o+4]<2.6)continue;made++;const w=lx+D[o]-D[o+10],h=D[o+1]*e+(e-1)*5,z=D[o+2]-c.zs;for(let k=0;k<8;k++){const X=w+(k&1?D[o+4]:-D[o+4]),Y=h+(k&2?D[o+5]:-D[o+5])*e,a=X*c.c/c.R;Q8[k*3+2]=z+(k&4?D[o+6]:-D[o+6]);if(c.c>.003){const r=c.R/c.c-Y;Q8[k*3]=r*Math.sin(a);Q8[k*3+1]=c.R/c.c-r*Math.cos(a)}else{Q8[k*3]=X;Q8[k*3+1]=Y}}box8(Q8,D[o+8],D[o+9])}}};const cl01=v=>v<0?0:v>1?1:v;
/* one triangle */
const tri=(ax,ay,az,bx,by,bz,cx,cy,cz,m,t,id,ZB,CB,TB,FB)=>{let q;if(ay>by){q=ax;ax=bx;bx=q;q=ay;ay=by;by=q;q=az;az=bz;bz=q}if(ay>cy){q=ax;ax=cx;cx=q;q=ay;ay=cy;cy=q;q=az;az=cz;cz=q}if(by>cy){q=bx;bx=cx;cx=q;q=by;by=cy;cy=q;q=bz;bz=cz;cz=q}
if(cy<=0||ay>=H)return;const y0=Math.max(0,Math.ceil(ay-.5)),y1=Math.min(H-1,Math.ceil(cy-.5)-1);if(y1<y0)return;const ar=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);let gx=0;if(ar>.3||ar<-.3)gx=((bz-az)*(cy-ay)-(cz-az)*(by-ay))/ar;
const iac=1/(cy-ay),iab=by>ay?1/(by-ay):0,ibc=cy>by?1/(cy-by):0;for(let y=y0;y<=y1;y++){const Y=y+.5,k=(Y-ay)*iac;let xa=ax+(cx-ax)*k,za=az+(cz-az)*k,xb,zb;if(Y<by){const l=(Y-ay)*iab;xb=ax+(bx-ax)*l;zb=az+(bz-az)*l}else{const l=(Y-by)*ibc;xb=bx+(cx-bx)*l;zb=bz+(cz-bz)*l}if(xa>xb){q=xa;xa=xb;xb=q;za=zb}
let x0=Math.ceil(xa-.5),x1=Math.ceil(xb-.5);if(x0<0)x0=0;if(x1>W)x1=W;let o=y*W+x0,z=za+(x0+.5-xa)*gx;for(let x=x0;x<x1;x++,o++,z+=gx)if(z>ZB[o]){ZB[o]=z;CB[o]=m;TB[o]=t;FB[o]=id}}};
/* the sheet. V: points, M: material on its face (low nibble) and on its back (high), A: extra tone, K: 1 where it is cut */
G.sheet=(V,M,A,K,mir)=>{const f=G.f,px=G.cx,py=G.cy,near=G.near,st=mir?2:1,sg=mir?-1:1;const ZB=mir?RZ:Z,CB=mir?RC:C,TB=mir?RT:T,FB=mir?RF:F,[sx,sy,sz]=G.sun,L=G.lamps;
for(let j=0;j<NV;j+=st)for(let i=0;i<NU;i+=st){const n=j*NU+i,o=n*3,x=V[o]-ex,z=V[o+2]-ez,d=fx*x+fz*z;if(d<near){PZ[n]=0;continue}const q=1/d;PZ[n]=q;PX[n]=px+f*(rx*x+rz*z)*q;PY[n]=py-f*(V[o+1]*sg-ey)*q}
for(let j=0;j<NV-1;j+=st)for(let i=0;i<NU-1;i+=st){const a=j*NU+i;if(K[a]||st===2&&(K[a+1]||K[a+NU]))continue;const b=a+st,c=a+NU*st+st,d=a+NU*st,za=PZ[a],zb=PZ[b],zc=PZ[c],zd=PZ[d];if(!za||!zb||!zc||!zd)continue;const xa=PX[a],xb=PX[b],xc=PX[c],xd=PX[d],ya=PY[a],yb=PY[b],yc=PY[c],yd=PY[d];
if(xa<0&&xb<0&&xc<0&&xd<0||xa>W&&xb>W&&xc>W&&xd>W||ya<0&&yb<0&&yc<0&&yd<0||ya>H&&yb>H&&yc>H&&yd>H)continue;
const A3=a*3,B3=b*3,C3=c*3,D3=d*3,ux=V[C3]-V[A3],uy=V[C3+1]-V[A3+1],uz=V[C3+2]-V[A3+2],vx=V[D3]-V[B3],vy=V[D3+1]-V[B3+1],vz=V[D3+2]-V[B3+2];let nx=vy*uz-vz*uy,ny=vz*ux-vx*uz,nz=vx*uy-vy*ux;const l=Math.sqrt(nx*nx+ny*ny+nz*nz);if(l<1e-7)continue;const wx=V[A3]-ex,wy=V[A3+1]-(mir?-ey:ey),wz=V[A3+2]-ez,face=nx*wx+ny*wy+nz*wz;const k=(face<0?1:-1)/l;nx*=k;ny*=k;nz*=k;let m=M[a];m=face<0?m&15:m>>4;
let li=nx*sx+ny*sy+nz*sz;let t=G.amb+ny*.55+(li>0?li*G.key:li*.5)+A[a];for(let q=0;q<L.length;q++){const l=L[q],x=l[0]-V[A3],y=l[1]-V[A3+1],z=l[2]-V[A3+2],r=Math.sqrt(x*x+y*y+z*z)+1e-6;if(r<l[3])t+=l[4]*(1-r/l[3])*(.25+Math.max(0,(nx*x+ny*y+nz*z)/r))}
if(m===4)t=5+A[a];if(mir)t-=.6;G.count++;const id=a+1;tri(xa,ya,za,xb,yb,zb,xc,yc,zc,m,t,id,ZB,CB,TB,FB);tri(xa,ya,za,xc,yc,zc,xd,yd,zd,m,t,id,ZB,CB,TB,FB)}};
/* one face of folded paper. mir draws it into the water */
G.face=(a,b,c,m,ad,mir)=>{const f=G.f,g=mir?-1:1,X=[],Y=[],D=[];for(const p of[a,b,c]){const x=p[0]-ex,z=p[2]-ez,d=fx*x+fz*z;if(d<G.near)return;D.push(1/d);X.push(G.cx+f*(rx*x+rz*z)/d);Y.push(G.cy-f*(p[1]*g-ey)/d)}const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.sqrt(nx*nx+ny*ny+nz*nz)||1,k=(nx*(a[0]-ex)+ny*(a[1]-ey)+nz*(a[2]-ez)<0?1:-1)/l,li=(nx*G.sun[0]+ny*G.sun[1]+nz*G.sun[2])*k,t=G.amb+ny*k*.55+(li>0?li*G.key:li*.5)+ad;if(mir)tri(X[0],Y[0],D[0],X[1],Y[1],D[1],X[2],Y[2],D[2],m,t-.6,0,RZ,RC,RT,RF);else tri(X[0],Y[0],D[0],X[1],Y[1],D[1],X[2],Y[2],D[2],m,t,0,Z,C,T,F)};
/* a round light and a thread */
G.dot=(x,y,z,r,mat,t,over)=>{const p=G.at(x,y,z);if(!p)return;const R=Math.max(.7,r*G.f/p[2]),d=over?9:1/p[2]*1.02;for(let j=Math.floor(p[1]-R);j<=p[1]+R;j++)for(let i=Math.floor(p[0]-R);i<=p[0]+R;i++){if(i<0||j<0||i>=W||j>=H||(i+.5-p[0])**2+(j+.5-p[1])**2>R*R)continue;const o=j*W+i;if(d>Z[o]){Z[o]=d;C[o]=mat;T[o]=t;F[o]=0}}};
G.thread=(a,b,mat,t)=>{a=G.at(...a);b=G.at(...b);if(!a||!b)return;const n=Math.ceil(Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1])));if(n>3000||n<1)return;for(let i=0;i<=n;i++){const q=i/n,x=a[0]+(b[0]-a[0])*q|0,y=a[1]+(b[1]-a[1])*q|0;if(x<0||y<0||x>=W||y>=H)continue;const o=y*W+x,d=(1/a[2]+(1/b[2]-1/a[2])*q)*1.01;if(d>Z[o]){Z[o]=d;C[o]=mat;T[o]=t;F[o]=0}}};
const stars=[...Array(420)].map((_,i)=>[hash(i,1),hash(i,2),hash(i,3)]);
/* print: every point becomes one of the hour's inks */
const TP=Math.PI*2;/* where every dot is as seen from the pole never changes, so it is worked out once */let tR=null,tA,tH,tE,tX=-1,tY=-1;const polar=T=>{if(tX===T.x&&tY===T.y)return;tX=T.x;tY=T.y;tR=new Float32Array(W*H);tA=new Float32Array(W*H);for(let v=0;v<H;v++)for(let u=0;u<W;u++){const X=u-T.x,Y=v-T.y;tR[v*W+u]=Math.sqrt(X*X+Y*Y);tA[v*W+u]=Math.atan2(-Y,X)}const n=Math.ceil(Math.hypot(W,H))*2;tH=new Float32Array(n*8);for(let i=0;i<n;i++)for(let k=0;k<3;k++){tH[i*8+k*2]=hash(i,k*7+3);tH[i*8+k*2+1]=hash(k*11+1,i)*TP;tH[i*8+6]=hash(i,5);tH[i*8+7]=hash(i,8)}tE=new Float32Array(W*H*3).fill(99);for(let o=0;o<W*H;o++)for(let k=0;k<3;k++){const i=(tR[o]+.5|0)*8+k*2;if(tH[i]<.34)tE[o*3+k]=((tA[o]-tH[i+1])%TP+TP)%TP}};
G.print=(P,P2)=>{boxes();const hc=G.skyc||G.cy;const TR=G.trail;if(TR)polar(TR);const cy=G.cy,w=G.win,n=G.night,n2=w?w[4]:0,t=G.time,sx=G.skyx*W,sy=G.skyy*H,sX=w?w[5]*W:sx,sY=w?w[6]*H:sy,S1=Math.min(H,W*1.5),sr=(S1*.052)**2,R2=(S1*.66)**2,ce=Math.sin(G.e[3])*30+G.e[0]*.06,tall=H>W*1.2,mx=W*(tall?.86:.8),my=H*(tall?.42:.17),mr=(S1*(tall?.034:.045))**2,mask=G.mask,wave=G.wave,ko=1/(G.fogB-G.fogA),cyi=Math.max(0,Math.min(H,Math.ceil(cy)));
const pp=G.paper;const wx0=w?w[0]:0,wx1=w?w[2]:0,wy0=w?w[1]:0,wy1=w?w[3]:0;
/* the shutter stays open: every star draws the time that passed */
const trail=(x,y,b,p,T)=>{const r=tR[y*W+x],an=tA[y*W+x];let q=0;for(let i=0;i<G.quiet.length;i++){const k=G.quiet[i];if(x>k[0]&&x<k[2]&&y>k[1]&&y<k[3])q=1}for(let j=0;j<4;j++){const J=T.j[j],sw=J[3]-J[2];if(sw<=0||Math.abs(r-J[1])>=J[0]/2)continue;let k=(an-J[2])%TP;if(k<0)k+=TP;if(k<sw&&(!q||b>.3)){if(sw-k<3/r)return p[39];const f=k/sw,tick=(k/T.m%1)*T.m*r<1.2;return p[tick?82:[0,3,2,1][j]*8+Math.max(0,Math.min(7,2.6+f*3.6+b*1.3+(r-J[1]<-J[0]/2+1.2?-1.4:0)+.5|0))]}}if(q)return 0;const rr=r+.5|0;for(let k=0;k<3;k++){const e=tE[(y*W+x)*3+k];if(e>=T.a||T.k&&tH[rr*8+k*2]>T.k)continue;const sw=T.a*(.86+.14*tH[rr*8+k*2]);if(e<sw){const f=e/sw;if(sw-e<1.6/Math.max(r,1))return p[85];if(f*f*.95+.06>b+.5)return p[tH[rr*8+6]>.82?80:tH[rr*8+7]>.5?83:87]}}return 0};
/* how light the sky is, on a coarse net */
for(let j=0;j<gh;j++){const y=j*2;if(y>cy+3)break;for(let i=0;i<gw;i++){const x=i*4,iw=x>=wx0&&x<wx1&&y>=wy0&&y<wy1,nn=iw?n2:n;let l=hc>0?y/hc:1;l=l<0?0:l*l*.55+l*.45;l*=7;const dx=x-(iw?sX:sx),dy=y-(iw?sY:sy),g=1-(dx*dx+dy*dy)/R2;if(g>0)l+=g*g*g*5*(1-nn);const q=hc-y+5;if(q>5){const c=260/q,u=(x-W/2)*c*.07*(288/S1)+ce*2+t*.0016,v=c*2.1*S1/288;let e=NO[((v|0)&255)<<8|((u|0)&255)]*.62+NO[((v*3|0)&255)<<8|((u*2.6|0)&255)]*.38-.5+G.clouds*.1;if(e>0){e=Math.min(1,e*8)*Math.min(1,q/(H*.07));l+=e*(nn>.5?1.6:3.2)}}SK[j*gw+i]=l}}
for(let y=0,o=0;y<H;y++){const by=(y&7)<<3;const jr=(y<cyi?y:0)>>1,sk0=jr*gw,sf=(y&1)*.5;const inY=w&&y>=wy0&&y<wy1;let q=0,r1=0,my2=0,ym=0,yo=0;if(y>=cyi){q=y-cy+1;r1=Math.sin(y*1.9+t*.004)*(q*.028+.7);my2=(2*G.shore-y-(q*.04|0))|0;ym=Math.max(0,Math.min(cyi-1,cy-q*1.02|0));yo=(ym>>1)*gw}
for(let x=0;x<W;x++,o++){const inw=inY&&x>=wx0&&x<wx1,p=inw?P2:P,b=B8[by|x&7];const z=Z[o];
if(!z){if(pp&&x>=pp[0]&&x<pp[2]&&y>=pp[1]&&y<pp[3]){out[o]=pp[4];continue}const nn=inw?n2:n;if(y<cyi){const i=x>>2,fr=(x&3)*.25,a=SK[sk0+i],c=SK[sk0+i+1];let l=a+(c-a)*fr;if(sf){const e=SK[sk0+gw+i],f=SK[sk0+gw+i+1];l=l*.5+(e+(f-e)*fr)*.5}
if(nn<.98){const dx=x-(inw?sX:sx),dy=y-(inw?sY:sy),d2=dx*dx+dy*dy;if(d2<sr*(G.sunk??1)){out[o]=d2<sr*.86*(G.sunk??1)||(x+y&1)?p[85]:p[80];continue}}if(TR){const c=trail(x,y,b,p,TR);if(c){out[o]=c;continue}}if(nn>.3){const a=x-mx,c=y-my;if(b+.5<(nn-.3)*1.7&&a*a+c*c<mr&&(a+S1*.018)**2+(c+S1*.01)**2>mr*.8){out[o]=p[83];continue}}
l+=b*1.05;out[o]=p[64+(l<0?0:l>11?11:l+.5|0)];continue}
/* water: the sky upside down, and the sheet upside down in it */
const xx=x+r1+Math.sin(y*.7-t*.0027+x*.02)*(q*.02)|0,xc=xx<0?0:xx>=W?W-1:xx,oo=y*W+xc;if(RZ[oo]){const m=RC[oo];let tt=RT[oo]+b*1.15;if(b>.1+.25*q/H){out[o]=p[86];continue}tt=tt<0?0:tt>7?7:tt+.5|0;out[o]=p[m*8+tt];continue}
if(mask&&my2>=0&&my2<H&&mask[my2*W+xc]>90&&b<.36){out[o]=p[82];continue}
const s=nn<.98&&Math.abs(xc-(inw?sX:sx))<S1*.055*(1+q*.01)&&hash(x>>2,y+(t*.004+(x>>2)*.37%1|0))>.35+q/H*.62;if(s){out[o]=p[85];continue}if(hash(x>>3,y*7+(t*.0016+y*.37%1|0))<.05){out[o]=p[83];continue}if(b>.16+.2*q/H){out[o]=p[86];continue}
const i=xc>>2,a=SK[yo+i],l=a+(SK[yo+i+1]-a)*(xc&3)*.25+b*1.05;out[o]=p[64+(l<0?0:l>11?11:l+.5|0)];continue}
const m=C[o];let tt=T[o];
if(m===4){tt+=b;out[o]=p[32+(tt<0?0:tt>7?7:tt+.5|0)];continue}
const fg=(1/z-G.fogA)*ko;if(fg>0&&b+.5<fg*.92){out[o]=p[70+(b>0?1:0)];continue}
if(F[o]){const id=F[o];/* the horizon line: wherever the sheet meets the air above it */
if(y){const u=o-W,zu=Z[u];if(!zu||zu<z*.82){const du=F[u]-id;if(!zu&&m!==6){out[o]=p[80];continue}if(du>NU*2||du<-NU*2||du>-NU+4&&du<-4||du>4&&du<NU-4)tt+=1.4}}
if(x<W-1){const u=Z[o+1];if(u<z*.86)tt-=1.7}if(x){const u=Z[o-1];if(u<z*.86)tt-=1.1}if(y<H-1){const zd=Z[o+W];if(zd<z*.9)tt-=2.2}}
tt+=b*1.15;out[o]=p[m*8+(tt<0?0:tt>7?7:tt+.5|0)]}}
/* the far line, where the sea ends. It can be plucked */
if(cyi>0&&cyi<H)for(let x=0;x<W;x++){const y=cyi-(wave?Math.round(wave[x]):0);topY[x]=y;if(y<0||y>=H)continue;const o=y*W+x;if(!Z[o]&&!(pp&&x>=pp[0]&&x<pp[2]&&y>=pp[1]&&y<pp[3])){const inw=w&&x>=wx0&&x<wx1&&y>=wy0&&y<wy1;out[o]=(inw?P2:P)[80]}}
const st=(n,p,inn)=>{const c=420*n|0;for(let i=0;i<c;i++){const s=stars[i],x=s[0]*W|0,y=s[1]*cy|0,o=y*W+x;if(y<0||y>=H||Z[o]||pp&&x>=pp[0]&&x<pp[2]&&y>=pp[1]&&y<pp[3]||G.quiet.some(r=>x>r[0]&&x<r[2]&&y>r[1]&&y<r[3])||Math.sin(t*.002+i*3)<-.86)continue;const iw=w&&x>=wx0&&x<wx1&&y>=wy0&&y<wy1;if(!!iw!==inn)continue;out[o]=p[s[2]>.8?80:83];if(s[2]>.93&&x+1<W&&y+1<H){out[o+1]=out[o+W]=out[o+W+1]=p[83]}}};if(n>.02)st(n*(G.stars??1),P,false);if(w&&n2>.02)st(n2,P2,true)};
return G};
window.ENG={make,base,inks,at,hash,noise,rgb,NU,NV,NP};
}
