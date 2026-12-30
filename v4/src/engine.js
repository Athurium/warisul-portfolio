/* Living horizon 4: one sheet of land and everything needed to print it.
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
const NU=181,NV=37,NP=NU*NV,BMAX=12000;
/* what both ways of drawing share: the eye, and a list of boxes. A box: x,y,z,turn, half sizes,roll, material,tone,_,_ */
const base=(W,H)=>{let ex=0,ey=2,ez=0,rx=1,rz=0,fx=0,fz=1;const G={W,H,cx:W/2,cy:H*.6,f:H,near:.35,sun:[.4,.6,-.5],amb:2,key:3.6,win:null,wave:null,clouds:.5,skyx:.5,skyy:.3,night:0,time:0,fogA:60,fogB:190,quiet:[],e:[0,2,0,0],lamps:[],mirror:1,trail:null,B:new Float32Array(BMAX*12),nb:0};
G.cam=(x,y,z,yaw)=>{ex=x;ey=y;ez=z;fx=Math.sin(yaw);fz=Math.cos(yaw);rx=fz;rz=-fx;G.e=[x,y,z,yaw]};
