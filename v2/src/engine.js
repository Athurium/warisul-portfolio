/* The living horizon's own renderer: one long piece of land, real solids standing on it, a sky,
   and a printing step that turns everything into dots of the hour's inks. No graphics card, no library. */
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
/* materials: 0 land 1 accent 2 second ink 3 paper 4 lit from inside 5 water 6 ink */
const STEP=[0,.38,.72,1];
const inks=hr=>{const[top,low,paper,ink,land,acc,cool,glow]=at(hr),P=new Uint32Array(96),ramp=(o,mid,hi)=>{for(let t=0;t<8;t++)P[o+t]=u32(t<4?mix(ink,mid,STEP[t]):mix(mid,hi,(t-3)/4))};
ramp(0,land,paper);ramp(8,acc,mix(acc,paper,.8));ramp(16,cool,mix(cool,paper,.85));ramp(24,mix(ink,paper,.55),paper);for(let t=0;t<8;t++)P[32+t]=u32(t<4?mix(acc,[255,172,58],t/3):mix([255,172,58],[255,238,170],(t-3)/4));ramp(40,cool,low);for(let t=0;t<8;t++)P[48+t]=u32(mix(ink,land,t/14));
for(let t=0;t<8;t++)P[64+t]=u32(mix(top,low,t/7));for(let t=1;t<5;t++)P[71+t]=u32(mix(low,glow,t/4));P[80]=u32(acc);P[81]=u32(glow);P[82]=u32(ink);P[83]=u32(paper);P[84]=u32(low);P[85]=u32(mix(paper,[255,255,255],.5));P.c={top,low,paper,ink,land,acc,cool,glow};return P};
const B8=[];{const m=n=>n===1?[[0]]:(p=>{const s=n/2;return[...Array(n)].map((_,y)=>[...Array(n)].map((_,x)=>4*p[y%s][x%s]+[[0,2],[3,1]][y/s|0][x/s|0]))})(m(n/2));m(8).forEach(r=>r.forEach(v=>B8.push((v+.5)/64-.5)))}
const hash=(x,y)=>{let n=(Math.imul(x,374761393)+Math.imul(y,668265263))|0;n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296};
/* a tile of rolling noise, 256 by 256, used for hills and for clouds */
const S=256,NO=new Float32Array(S*S);{const sm=t=>t*t*(3-2*t);[[4,.5],[8,.26],[16,.14],[32,.07],[64,.03]].forEach(([n,a],k)=>{const g=[];for(let i=0;i<n*n;i++)g.push(hash(i%n+k*91,(i/n|0)+k*37));const c=S/n;for(let y=0;y<S;y++)for(let x=0;x<S;x++){const u=x/c,v=y/c,i=u|0,j=v|0,s=sm(u-i),t=sm(v-j),i1=(i+1)%n,j1=(j+1)%n;NO[y*S+x]+=a*((g[j*n+i]*(1-s)+g[j*n+i1]*s)*(1-t)+(g[j1*n+i]*(1-s)+g[j1*n+i1]*s)*t)}})}
const noise=(x,z)=>{const xf=Math.floor(x),zf=Math.floor(z),a=x-xf,b=z-zf,i=xf&255,j=(zf&255)<<8,i1=(xf+1)&255,j1=((zf+1)&255)<<8;return(NO[j+i]*(1-a)+NO[j+i1]*a)*(1-b)+(NO[j1+i]*(1-a)+NO[j1+i1]*a)*b};
/* the land: flat along the way you walk, hills to both sides, water where LAKES says */
const LAKES=[[-60,40,300],[452,505,300]];
const height=(x,z)=>{const ax=x<0?-x:x;let m=(ax-15)/55;m=m<0?0:m>1?1:m;m=m*m*(3-2*m);const n=noise(x*.9+31,z*.9);let h=.25+(noise(x*3.1,z*3.1)-.5)*.7+(n-.36)*34*m;if(h<.12&&m>0)h=.12+(h-.12)*.1;for(let k=0;k<2;k++){const L=LAKES[k];if(z>L[0]-14&&z<L[1]+14){let q=Math.min((z-L[0]+14)/14,(L[1]+14-z)/14,1);q*=q;const e=ax>70?Math.max(0,1-(ax-70)/60):1;h=h+(-1.2-h)*q*e}}return h};
const box={v:[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],f:[[[3,7,6,2],0,1,0],[[0,1,5,4],0,-1,0],[[1,2,6,5],1,0,0],[[0,4,7,3],-1,0,0],[[4,5,6,7],0,0,1],[[0,3,2,1],0,0,-1]]};
const roof={v:[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1],[-1,1,0],[1,1,0]],f:[[[0,1,5,4],0,.7,-.7],[[3,2,5,4],0,.7,.7],[[0,3,4],-1,0,0],[[1,2,5],1,0,0]]};
const pyr=(n,top)=>{const v=[],f=[],a=[];for(let i=0;i<n;i++){const t=(i+.5)/n*Math.PI*2;v.push([Math.cos(t),-1,Math.sin(t)])}for(let i=0;i<n;i++)v.push([v[i][0]*top,1,v[i][2]*top]);for(let i=0;i<n;i++)a.push(i);if(top)f.push([a.map(i=>i+n),0,1,0]);f.push([a,0,-1,0]);const s=(1-top)*.5,l=Math.hypot(1,s);for(let i=0;i<n;i++){const j=(i+1)%n,t=(i+1)/n*Math.PI*2;f.push([top?[i,j,j+n,i+n]:[i,j,i+n],Math.cos(t)/l,s/l,Math.sin(t)/l])}return{v,f}};
const ball={v:[],f:[]};{const n=12,m=8;for(let j=0;j<=m;j++)for(let i=0;i<n;i++){const a=j/m*Math.PI,t=i/n*Math.PI*2;ball.v.push([Math.sin(a)*Math.cos(t),Math.cos(a),Math.sin(a)*Math.sin(t)])}for(let j=0;j<m;j++)for(let i=0;i<n;i++){const k=(i+1)%n,a=(j+.5)/m*Math.PI,t=(i+.5)/n*Math.PI*2;ball.f.push([[j*n+i,j*n+k,j*n+n+k,j*n+n+i],Math.sin(a)*Math.cos(t),Math.cos(a),Math.sin(a)*Math.sin(t)])}}
const PRIM={box,roof,cyl:pyr(10,1),cone:pyr(8,0),taper:pyr(8,.55),ball};
const make=(W,H)=>{
const N=W*H,Z=new Float32Array(N),M=new Uint8Array(N),T=new Float32Array(N),F=new Uint16Array(N),Q=new Uint8Array(N),out=new Uint32Array(N),Lx=new Int32Array(H),Rx=new Int32Array(H),GZ=new Float32Array(N),GM=new Uint8Array(N),GT=new Float32Array(N),top=new Int16Array(W);
const PX=new Float32Array(120),PY=new Float32Array(120),PZ=new Float32Array(120);
const G={quiet:[],W,H,out,Z,cx:W/2,cy:H*.6,f:H,near:.25,sun:[.4,.6,-.5],curv:1/1500,amb:2,key:3.4,holes:[],paint:null,win:null,fade:0,wave:null,mask:null,clouds:.5,skyx:.5,skyy:.3,night:0,time:0,lamps:[],fogA:70,fogB:210,edges:1};
let ex=0,ey=2,ez=0,rx=1,rz=0,fx=0,fz=1,fid=0;
G.cam=(x,y,z,yaw)=>{ex=x;ey=y;ez=z;fx=Math.sin(yaw);fz=Math.cos(yaw);rx=fz;rz=-fx;G.e=[x,y,z,yaw]};
G.at=(x,y,z)=>{x-=ex;z-=ez;const d=fx*x+fz*z;if(d<G.near)return null;y-=ey+d*d*G.curv;return[G.cx+G.f*(rx*x+rz*z)/d,G.cy-G.f*y/d,d]};
G.clear=()=>{Z.fill(0);Q.fill(0);fid=1;G.lamps.length=0};
G.land=()=>{const{cx,cy,f,curv,holes,paint,wave}=G,sx=G.sun[0],sz=G.sun[2],sy=G.sun[1],hl=holes.length;for(let X=0;X<W;X++){const k=(X+.5-cx)/f,dx=fx+rx*k,dz=fz+rz*k;let yb=H,d=.8,last=0;const wv=wave?wave[X]:0;while(d<300&&yb>0){const px=ex+dx*d,pz=ez+dz*d;let h=height(px,pz),pit=0;if(hl&&d<60)for(const o of holes)if(Math.abs(px-o[0])<o[2]&&Math.abs(pz-o[1])<o[2]){h-=o[3];pit=1}
let water=h<0&&!pit;if(water)h=0;let yy=cy-f*(h-ey-d*d*curv)/d;if(wv&&d>45)yy+=wv*Math.min(1,(d-45)/50);
if(yy<yb){let t,m=0;if(water){m=5;t=0}else if(pit){m=6;t=hash(px*3|0,(h*6|0)+(pz*3|0))*2.6}else{const e=d<30?.35:1.6,gx=(height(px+e,pz)-h)/e,gz=(height(px,pz+e)-h)/e;t=2.5+sy*1.3-(gx*sx+gz*sz)*3.4;if(t>6.4)t=6.4;if(t<.7)t=.7;
const ax=px<0?-px:px;if(d<120){const ci=Math.floor(px/9),cj=Math.floor(pz/9),c=hash(ci,cj);if(ax>9&&c>.35){const v=c>.68?px:pz,w=v*1.35-Math.floor(v*1.35);t+=(w<.45?-.75:.35)*(d<60?1:1-(d-60)/60);t+=(c-.67)*1.6}else if(hash(px*5|0,pz*5|0)<.12)t-=1.1;const co=h*.55-Math.floor(h*.55);if(h>2&&co<.09)t-=1}
if(paint){const q=paint(px,pz,d);if(q!==undefined){if(q>=100){m=q/100|0;t=q%100}else t+=q}}}
const y0=Math.max(0,Math.ceil(yy-.5)),dd=1/d,dk=water?0:.55;for(let y=y0,o=y0*W+X;y<yb;y++,o+=W){Z[o]=dd;M[o]=m;T[o]=pit||yb-y0>14&&y>y0+2&&!water&&d<60?t-dk:t;F[o]=0}yb=y0;last=d}d+=Math.max(.1,d*.02)}
top[X]=last>38?yb:-1}
GZ.set(Z);GM.set(M);GT.set(T);let y=cy|0;while(y<H&&M[y*W+(W>>1)]!==5)y++;G.shore=y};
/* one solid: shape, place, turn around the upright, half sizes, material, extra light, kind (1: built inside the window, drawn as a plan outside) */
G.solid=(P,px,py,pz,yaw,sx,sy,sz,mat,add=0,kind=0,tilt=0)=>{const vx=px-ex,vz=pz-ez,dep=fx*vx+fz*vz,big=Math.max(sx,sy,sz)*1.75;if(dep<G.near+big*.55)return;const vy=py-ey-dep*dep*G.curv,scr=G.f/dep,mx=G.cx+scr*(rx*vx+rz*vz),my=G.cy-scr*vy,rad=big*scr+2;if(mx+rad<0||mx-rad>W||my+rad<0||my-rad>H)return;
const c=Math.cos(yaw),s=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt),V=P.v;for(let i=0;i<V.length;i++){const v=V[i];let lx=v[0]*sx,ly=v[1]*sy;const lz=v[2]*sz;if(tilt){const a=lx*ct-ly*st;ly=lx*st+ly*ct;lx=a}const x=vx+c*lx+s*lz,z=vz-s*lx+c*lz,y=vy+ly,d=1/Math.max(G.near,fx*x+fz*z);PX[i]=G.cx+G.f*(rx*x+rz*z)*d;PY[i]=G.cy-G.f*y*d;PZ[i]=d}
const S=G.sun;for(const f of P.f){let nx=f[1],ny=f[2];const nz=f[3];if(tilt){const a=nx*ct-ny*st;ny=nx*st+ny*ct;nx=a}const wx=c*nx+s*nz,wz=-s*nx+c*nz,w=f[0],n=w.length,v0=V[w[0]];let ax=v0[0]*sx,ay=v0[1]*sy;const az=v0[2]*sz;if(tilt){const a=ax*ct-ay*st;ay=ax*st+ay*ct;ax=a}if(wx*(vx+c*ax+s*az)+ny*(vy+ay)+wz*(vz-s*ax+c*az)>=0)continue;
let t=G.amb+ny*.7+Math.max(0,wx*S[0]+ny*S[1]+wz*S[2])*G.key;for(const l of G.lamps){const x=l[0]-px,y=l[1]-py,z=l[2]-pz,d=Math.hypot(x,y,z)||1e-6;if(d<l[3])t+=l[4]*(1-d/l[3])*Math.max(.15,(wx*x+ny*y+wz*z)/d)}t=mat===4?5+add:t+add;if(++fid>65000)fid=1;
const i0=w[0],i1=w[1],i2=w[2],ar=(PX[i1]-PX[i0])*(PY[i2]-PY[i0])-(PX[i2]-PX[i0])*(PY[i1]-PY[i0]);let y0=1e9,y1=-1e9;for(let i=0;i<n;i++){const y=PY[w[i]];if(y<y0)y0=y;if(y>y1)y1=y}const r0=Math.max(0,Math.ceil(y0-.5)),r1=Math.min(H-1,Math.ceil(y1-.5)-1);if(r1<r0)continue;for(let r=r0;r<=r1;r++){Lx[r]=1e9;Rx[r]=-1e9}
for(let i=0;i<n;i++){let a=w[i],b=w[i+1===n?0:i+1],ya=PY[a],yb=PY[b];if(ya>yb){const q=a;a=b;b=q;ya=PY[a];yb=PY[b]}const s0=Math.max(r0,Math.ceil(ya-.5)),s1=Math.min(r1,Math.ceil(yb-.5)-1);if(s1<s0)continue;const g=(PX[b]-PX[a])/(yb-ya);let x=PX[a]+(s0+.5-ya)*g;for(let r=s0;r<=s1;r++,x+=g){const q=Math.ceil(x-.5);if(q<Lx[r])Lx[r]=q;if(q>Rx[r])Rx[r]=q}}
let A=0,B=0;if(Math.abs(ar)>.6){A=((PZ[i1]-PZ[i0])*(PY[i2]-PY[i0])-(PZ[i2]-PZ[i0])*(PY[i1]-PY[i0]))/ar;B=((PX[i1]-PX[i0])*(PZ[i2]-PZ[i0])-(PX[i2]-PX[i0])*(PZ[i1]-PZ[i0]))/ar}
for(let r=r0;r<=r1;r++){const a=Math.max(0,Lx[r]),b=Math.min(W,Rx[r]);let o=r*W+a,z=PZ[i0]+(a+.5-PX[i0])*A+(r+.5-PY[i0])*B;for(let x=a;x<b;x++,o++,z+=A)if(z>Z[o]){Z[o]=z;M[o]=mat;T[o]=t;F[o]=fid;Q[o]=kind}}}};
/* a line through the air, a dot of light */
G.line=(x0,y0,z0,x1,y1,z1,mat,t,w=1,kind=2)=>{const a=G.at(x0,y0,z0),b=G.at(x1,y1,z1);if(!a||!b)return;const n=Math.ceil(Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1])));if(n>4000||n<1)return;for(let i=0;i<=n;i++){const q=i/n,x=a[0]+(b[0]-a[0])*q|0,y=a[1]+(b[1]-a[1])*q|0,d=(1/a[2]+(1/b[2]-1/a[2])*q)*1.004;for(let j=0;j<w;j++)for(let k=0;k<w;k++){const X=x+j,Y=y+k;if(X<0||Y<0||X>=W||Y>=H)continue;const o=Y*W+X;if(d>Z[o]){Z[o]=d;M[o]=mat;T[o]=t;F[o]=0;Q[o]=kind}}}};
G.dot=(x,y,z,r,mat,t,over)=>{const p=G.at(x,y,z);if(!p)return;const R=Math.max(.6,r*G.f/p[2]),d=over?9:1/p[2]*1.01;for(let j=Math.floor(p[1]-R);j<=p[1]+R;j++)for(let i=Math.floor(p[0]-R);i<=p[0]+R;i++){if(i<0||j<0||i>=W||j>=H||(i+.5-p[0])**2+(j+.5-p[1])**2>R*R)continue;const o=j*W+i;if(d>Z[o]){Z[o]=d;M[o]=mat;T[o]=t;F[o]=0;Q[o]=2}}};
const stars=[...Array(420)].map((_,i)=>[hash(i,1),hash(i,2),hash(i,3)]);
/* print: every point becomes one of the hour's inks */
G.print=(P,P2)=>{const cy=G.cy,w=G.win,R2=(H*.62)**2,sx=G.skyx*W,sy=G.skyy*H,sr=(H*.052)**2,t=G.time,cl=G.clouds,ni=G.night;
const tall=H>W*1.2,mx=W*(tall?.86:.8),my=H*(tall?.42:.17),mr=(H*(tall?.026:.045))**2,ko=1/(G.fogB-G.fogA),ce=Math.sin(G.e[3])*30,mask=G.mask,fade=G.fade;
const sX=w&&w[5]!==undefined?w[5]*W:sx,sY=w&&w[6]!==undefined?w[6]*H:sy;const sky=(x,y,p,n,sl,iw)=>{let l=y/cy;l=l<0?0:l*l*.55+l*.45;l*=7;const dx=x-(iw?sX:sx),dy=y-(iw?sY:sy),d2=dx*dx+dy*dy;if(n<.98){if(d2<sr)return d2<sr*.86||(x+y&1)?p[85]:p[80];const g=1-d2/R2;if(g>0)l+=g*g*g*5*(1-n)}if(n>.4){const a=x-mx,b=y-my;if(a*a+b*b<mr&&(a+H*.018)**2+(b+H*.01)**2>mr*.8)return p[83]}
const q=cy-y+5;if(q>5&&cl>0){const c=260/q,u=(x-W/2)*c*.07+ce*2+t*.0016,v=c*2.1;let e=NO[((v|0)&255)<<8|((u|0)&255)]*.62+NO[((v*3|0)&255)<<8|((u*2.6|0)&255)]*.38-.5+cl*.1;if(e>0){e=Math.min(1,e*8)*Math.min(1,q/(H*.07));l+=e*(n>.5?1.6:3.2)*sl}}
l+=B8[(y&7)<<3|x&7]*1.05;return p[64+(l<0?0:l>11?11:l+.5|0)]};
for(let y=0,o=0;y<H;y++)for(let x=0;x<W;x++,o++){const inw=w&&x>=w[0]&&x<w[2]&&y>=w[1]&&y<w[3],p=inw?P2:P,n=inw?w[4]:ni;let z=Z[o],m=M[o],tt=T[o],k=Q[o];const b=B8[(y&7)<<3|x&7];
if(k===1&&!inw&&!G.built||k===3){const f=F[o],e=x<W-1&&F[o+1]!==f||y<H-1&&F[o+W]!==f||x&&Q[o-1]!==k||y&&Q[o-W]!==k;if(e){out[o]=p[k===3?80:18];continue}z=GZ[o];m=GM[o];tt=GT[o];k=0}
if(!z){let c=sky(x,y,p,n,1,inw);out[o]=c;continue}
if(m===5){const q=y-cy+1,r=Math.sin(y*1.9+t*.004)*(q*.028+.7)+Math.sin(y*.7-t*.0027+x*.02)*(q*.02),yy=cy-q*1.02|0,xx=x+r|0;let c;const my2=2*G.shore-y-(q*.04|0);if(mask&&my2>=0&&xx>=0&&xx<W&&mask[my2*W+xx]>90&&b<.36)c=p[82];else{const s=Math.abs(xx-(inw?sX:sx))<H*.055*(1+q*.01)&&(hash(x>>2,y+(t*.004|0))>.35+q/H*.4)&&n<.98;c=s?p[85]:hash(x>>3,y*7+(t*.0016|0))<.05?p[83]:sky(xx,yy,p,n,.6,inw);if(b>.16+.2*q/H&&!s)c=p[42]}out[o]=c;continue}
const d=1/z;if(fade&&!inw&&k!==2){if(b+.5<fade){out[o]=p[64+6];continue}}
let fg=(d-G.fogA)*ko;if(m!==4&&fg>0&&k!==2&&b+.5<fg*.92){out[o]=p[70+(b>0?1:0)];continue}
if(m===4){tt+=b;out[o]=p[32+(tt<0?0:tt>7?7:tt+.5|0)];continue}
if(F[o]&&d<75){const f=F[o];if(x<W-1&&F[o+1]!==f&&(Z[o+1]<z*1.02)&&Q[o+1]!==2||y<H-1&&F[o+W]!==f&&Z[o+W]<z*1.02&&Q[o+W]!==2)tt=d<40?.2:tt-1.6;else if(y&&F[o-W]!==f&&Z[o-W]<=z)tt+=.7}
tt+=b*1.15;out[o]=p[m*8+(tt<0?0:tt>7?7:tt+.5|0)]}
/* the horizon itself: one drawn line */
for(let x=0;x<W;x++){const y=top[x];if(y<1||y>=H)continue;const o=y*W+x;if(GZ[o]===Z[o]){const inw=w&&x>=w[0]&&x<w[2]&&y>=w[1]&&y<w[3];out[o]=(inw?P2:P)[80];if(H>330&&y+1<H&&Z[o+W]===GZ[o+W])out[o+W]=(inw?P2:P)[80]}}
const st=(n,p,inn)=>{const c=420*n|0;for(let i=0;i<c;i++){const s=stars[i],x=s[0]*W|0,y=s[1]*cy|0,o=y*W+x;if(Z[o]||G.quiet.some(r=>x>r[0]&&x<r[2]&&y>r[1]&&y<r[3])||Math.sin(t*.002+i*3)<-.86)continue;const iw=w&&x>=w[0]&&x<w[2]&&y>=w[1]&&y<w[3];if(!!iw!==inn)continue;out[o]=p[s[2]>.8?80:83];if(s[2]>.93&&x+1<W&&y+1<H){out[o+1]=out[o+W]=out[o+W+1]=p[83]}}};if(ni>.02)st(ni,P,false);if(w&&w[4]>.02)st(w[4],P2,true)};
/* a drawing left in the sky */
G.sketch=(S,P)=>{let v=0;const px=(x,y,c)=>{x|=0;y|=0;if(x<0||y<0||x>=W||y>=H||Z[y*W+x])return;out[y*W+x]=c};for(const l of S)for(let i=0;i<l.length;i++){const a=l[i],b=l[i+1];if(b){const n=Math.max(Math.abs(a[0]-b[0])*W,Math.abs(a[1]-b[1])*H)|0;for(let k=0;k<n;k++){const q=k/n;px((a[0]+(b[0]-a[0])*q)*W,(a[1]+(b[1]-a[1])*q)*H,P[80])}}if(v++%6===0||i===l.length-1){const x=a[0]*W|0,y=a[1]*H|0,s=Math.sin(G.time*.003+v)>.2?1:0;px(x,y,P[83]);for(const[i,j]of[[1,0],[-1,0],[0,1],[0,-1]])px(x+i,y+j,P[83]);if(s)for(const[i,j]of[[2,0],[-2,0],[0,2],[0,-2]])px(x+i,y+j,P[80])}}};
G.top=top;return G};
window.ENG={make,PRIM,inks,at,height,hash,noise,rgb,LAKES};
}
