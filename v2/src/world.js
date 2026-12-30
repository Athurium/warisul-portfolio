/* What stands on the land, act by act. pos counts the parts of the page: 0 hello, 1 software, 2 ai, 3 web, 4 apps,
   5 drawing, 6 how, 7 about, 8 nda, 9 shelf, 10 message. The part after the dot is how far through you are. */
window.WORLD=G=>{
const E=ENG,{box,roof,cyl,cone,taper,ball}=E.PRIM,hash=E.hash,hy=E.height;
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,R=(p,a,b)=>cl((p-a)/(b-a)),sm=t=>t*t*(3-2*t),S=(p,a,b)=>sm(R(p,a,b)),L=(a,b,t)=>a+(b-a)*t,back=t=>{const c=1.7,u=t-1;return 1+(c+1)*u*u*u+c*u*u};
/* where the eye is: pos, x, y, z, yaw, middle of the picture, height of the horizon, zoom, extra steps back on a phone */
const CAM=[
[0,0,2.6,0,0,.5,.66,1,0],[.6,0,2.4,14,0,.5,.7,1,0],[1,0,3,66,0,.6,.66,1,0],[1.1,0,3.4,74,0,.64,.64,1,2],[1.26,0,13.5,74.5,0,.66,.1,.94,0],[1.76,0,13.5,74.5,0,.66,.1,.94,0],[1.8,0,10,76,0,.66,.22,1.05,1],[1.92,0,10,76,0,.66,.22,1.05,1],[2,0,17,60,0,.6,.22,.95,0],
[2.1,0,5,152,0,.5,.52,1,0],[2.24,0,5,155,0,.5,.4,1,6],[2.6,0,5.6,155,0,.5,.35,1,6],[2.64,0,5,164,0,.5,.44,1,2],[2.77,0,4,262,0,.5,.5,1,0],[2.8,0,5.4,286,0,.3,.42,1,3],[2.98,0,5.4,286,0,.3,.42,1,3],
[3.08,-6,3,338,.9,.5,.66,1,0],[3.2,-6,2.8,350,1.5708,.5,.66,1,0],[3.72,-6,2.8,350,1.5708,.5,.66,1,0],[3.9,-6,3.2,430,1.5708,.5,.66,1,0],[3.96,-6,3.2,430,1.5708,.5,.66,1,0],
[4.08,0,3.2,444,0,.5,.6,1,0],[4.66,0,3.2,444,0,.5,.6,1,0],[4.76,3,34,458,3.1416,.5,-.12,1,0],[4.86,3,34,458,3.1416,.5,-.12,1,0],[4.95,0,3.4,446,6.2832,.5,.62,1,0],[4.9501,0,3.4,446,0,.5,.62,1,0],
[5.1,0,3,450,0,.5,.88,1,0],[5.8,0,3,450,0,.5,.88,1,0],[6.05,0,3.4,466,0,.62,.62,1,0],[7,0,3.4,466,0,.62,.62,1,0],[7.12,0,2.4,522,0,.5,.72,1,0],[7.95,0,2.4,596,0,.5,.72,1,0],[8.1,0,7,616,0,.5,.8,1,0],[9,0,7,622,0,.5,.8,1,0],[9.15,0,2.6,676,0,.79,.7,1,4],[9.9,0,2.6,680,0,.79,.7,1,4],[10.1,0,6,730,0,.5,.8,1,0],[12,0,6,742,0,.5,.8,1,0]];
const HRS=[[0,5.7],[.7,6.6],[1,7.4],[2,10],[2.6,12],[3,13.6],[3.45,15.4],[4,17.3],[4.35,18.4],[5,20],[6,21],[7,22],[8,22.7],[9,23.3],[10,24],[12,24]];
const curve=(K,p,j)=>{let i=0;while(i<K.length-2&&p>K[i+1][0])i++;return L(K[i][j],K[i+1][j],S(p,K[i][0],K[i+1][0]))};
const hour=p=>{let i=0;while(i<HRS.length-2&&p>HRS[i+1][0])i++;return L(HRS[i][1],HRS[i+1][1],R(p,HRS[i][0],HRS[i+1][0]))};
let ox,oy,oz,oa,oc,os;const grp=(x,y,z,a)=>{ox=x;oy=y;oz=z;oa=a;oc=Math.cos(a);os=Math.sin(a)};
const pt=(x,y,z)=>[ox+oc*x+os*z,oy+y,oz-os*x+oc*z];
const B=(P,x,y,z,sx,sy,sz,m,add=0,k=0,tilt=0,a=0)=>G.solid(P,ox+oc*x+os*z,oy+y,oz-os*x+oc*z,oa+a,sx,sy,sz,m,add,k,tilt);
const LN=(a,b,m,t,w,k)=>G.line(...pt(...a),...pt(...b),m,t,w,k);
let lw=1;const tags={};const tag=(n,x,y,z)=>{const p=G.at(...pt(x,y,z));tags[n]=p&&p[2]<140?p:null};
const arc=(a,b,h,m,t,from,to,w)=>{let q;for(let i=0;i<=18;i++){const u=L(from,to,i/18),p=[L(a[0],b[0],u),L(a[1],b[1],u)+Math.sin(u*Math.PI)*h,L(a[2],b[2],u)];if(q)G.line(...q,...p,m,t,w);q=p}return q};
/* ---------- 1 software: a block of land, opened */
const BZ=90;
const surface=(k,u,sel)=>{ /* what grows on top: list, planning, client portal, yours */
 if(k===0){B(box,-1.75,.32,1.9,.85,.14-.09*sel,.42,1,.4);[2.4,1.8,1.25].forEach((w,i)=>B(box,-2.6+w,.24,.75-i*1.15,w,.09*u,.3,2,i?0:.6))}
 if(k===1){for(let i=0;i<5;i++)for(let j=0;j<4;j++){const o=(i*3+j*5)%7;B(box,-2.1+i*1.05,.16+(o<2?.3:.07)*u,1.75-j*1.05,.42,(o<2?.3:.07)*u,.42,o===0?1:o===1?2:3,0)}}
 if(k===2){B(cyl,-1.8,.2+.25*u,1.5,.62,.25*u,.62,1,.3);B(ball,-1.8,.8*u+.2,1.5,.42,.42*u,.42,3);[1.6,1.1].forEach((w,i)=>B(box,-.6+w,.24,1.85-i*.8,w,.09,.24,2));for(let i=0;i<3;i++)B(box,-1.85+i*1.85,.2+(.2+i*.22)*u,-1.5,.7,(.2+i*.22)*u,.7,i===2?1:3)}
 if(k===3){const y=.22,d=(a,b)=>{for(let i=0;i<8;i++){const q=i/8,r=q+.07;LN([L(a[0],b[0],q),y,L(a[1],b[1],q)],[L(a[0],b[0],r),y,L(a[1],b[1],r)],1,3.4,lw+1)}},bx=(x,z,w,e)=>{d([x-w,z-e],[x+w,z-e]);d([x+w,z-e],[x+w,z+e]);d([x+w,z+e],[x-w,z+e]);d([x-w,z+e],[x-w,z-e])};bx(-1.75,1.9,.85,.45);bx(-.2,.6,2.3,.4);bx(-.8,-.7,1.7,.4);bx(-1.3,-1.9,1.2,.4)}};
const RULE=[{rail:0,cell:13,port:0},{rail:1,cell:8,port:3},{rail:2,cell:22,port:2}];
const soft=(p,s)=>{const lift=S(p,.12,.24),open=S(p,.25,.4)*(1-S(p,.7,.78)),drop=S(p,.93,1),t=s.t;if(p>1.25)return;
