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
const a=.62+s.spin+lift*-.2+Math.sin(t*.0004)*.03,yb=.1+lift*4.1+Math.sin(t*.0011)*.08*lift,gap=.56+open*1.44;const yy=i=>yb+(3-i)*gap-1.6*(1-lift);
if(p>.055&&p<.2){grp(0,.45,BZ,0);const u=R(p,.055,.11);for(let e=0;e<4;e++)for(let i=0;i<10;i++){if((e*10+i)/40>u)break;const q=-3+i*.6,g=q+.34,f=[[q,-3,g,-3],[3,q,3,g],[-q,3,-g,3],[-3,-q,-3,-g]][e];LN([f[0],0,f[1]],[f[2],0,f[3]],1,3,lw+1)}}
if(p<.1)return;
if(lift>.02&&lift<.98)for(let i=0;i<26;i++){const u=(lift*2.2+hash(i,5))%1;grp(0,yb-1.5-u*u*3,BZ,a);B(box,(hash(i,1)-.5)*5.6,0,(hash(i,2)-.5)*5.6,.12,.12,.12,0,-1,0,0,i)}
/* the pulse that the scroll sends, or the one you send */
let k=0,u=R(p,.44,.68);if(s.bits.fire){k=s.bits.fire.k;u=s.bits.fire.u}const r=RULE[k],run=u>0&&u<1&&open>.6;
const railZ=1.75-r.rail*1.75,cx=-2.45+(r.cell%8)*.7,cz=1.3-(r.cell/8|0)*1.3,ends=[[2.2,-4.4],[-2.2,4.4],[4.4,2.2],[-4.4,-2.2]],en=ends[r.port];
grp(0,yy(3),BZ,a);B(box,0,0,0,3,.26,3,6,1.4);[0,1,2,3].forEach(i=>{const e=ends[i],hz=Math.abs(e[1])>4,on=run&&i===r.port&&u>.84||open>.6&&u>=1&&i===r.port,l=.2+open;const X=hz?e[0]:Math.sign(e[0])*(3+l*.55),Zz=hz?Math.sign(e[1])*(3+l*.55):e[1];B(box,X,0,Zz,hz?.16:l*.6,.12,hz?l*.6:.16,3,-1);const Ex=hz?e[0]:Math.sign(e[0])*(3+l*1.2),Ez=hz?Math.sign(e[1])*(3+l*1.2):e[1];B(box,Ex,.05,Ez,.42,.34,.42,on?4:2,on?1:0);tag('p'+i,Ex,.5,Ez);if(on&&i===0){const f=u>=1?1:R(u,.86,1);B(box,Ex-f*1.2,.8+f*2.2,Ez+f*1.4,.5,.3,.03,3,1);LN([Ex-f*1.2-.5,1.1+f*2.2,Ez+f*1.4+.04],[Ex-f*1.2,.75+f*2.2,Ez+f*1.4+.04],1,3,lw);LN([Ex-f*1.2+.5,1.1+f*2.2,Ez+f*1.4+.04],[Ex-f*1.2,.75+f*2.2,Ez+f*1.4+.04],1,3,lw)}});tag('l3',3,.1,3);
grp(0,yy(2),BZ,a);B(box,0,0,0,3,.2,3,0,-.3);if(open>.05)for(let i=0;i<24;i++){const on=[1,4,8,11,14,19,21].includes(i)||i===13||i===22,hot=i===r.cell&&u>.55&&(run||u>=1),h=(hot?.3+.5*S(u,.55,.68):on?.3+hash(i,9)*.35:.05)*open;B(box,-2.45+(i%8)*.7,.2+h,1.3-(i/8|0)*1.3,.26,h,.42,hot?4:on?(i%3?3:2):6,on&&!hot?0:hot?.6:.8)}tag('l2',3,.1,3);
grp(0,yy(1),BZ,a);B(box,0,0,0,3,.2,3,2,-.2);if(open>.05)for(let i=0;i<3;i++){const z=1.75-i*1.75,sw=i===r.rail&&(run||u>=1)?S(u,.24,.36):0,o=open;B(box,0,.26,z,2.7,.05,.14,3,.6);B(box,.1,.2+.5*o,z-.5,.1,.5*o,.1,6,1);B(box,.1,.2+.5*o,z+.5,.1,.5*o,.1,6,1);G.solid(box,...pt(.1,.2+1*o,z),a,.09,.09,.62,1,.6+sw,0,0);B(box,.1,.2+.55*o+sw*.42,z,.05,.36*o*(1-sw*.7),.42,1,.4);tag('r'+i,-2.6,.4,z)}tag('l1',3,.1,3);
const sw=p<.8?0:p<.86?1:p<.91?2:3,gr=p<.8?S(p,.13,.22):back(R(p,[0,.8,.86,.91][sw],[0,.8,.86,.91][sw]+.035));
grp(0,yy(0),BZ,a);B(box,0,0,0,3,.17,3,3,.2);B(box,0,-.23,0,2.96,.1,2.96,0,0);surface(sw,gr,run&&u<.08?1:0);tag('l0',3,.1,3);tag('btn',-1.75,.5,1.9);tag('top',0,.8,0);
if(run){const T=(f,t,n)=>{for(let i=0;i<n;i++)G.dot(...f(Math.max(0,t-i*.022)),.24-i*.022,4,i?4:7,i<2)},ya=yy(0),y1=yy(1)+.45,y2=yy(2)+.6,y3=yy(3)+.3;
const W=[[0,-1.75,ya+.5,1.9],[.1,-1.75,ya+.2,1.9],[.2,-2.6,y1,railZ],[.42,2.6,y1,railZ],[.56,cx,y2,cz],[.68,cx,y2+.3,cz],[.8,0,y3+.4,0],[.88,en[0]*.72,y3,en[1]*.72],[1,en[0],y3,en[1]]];const f=q=>{let i=0;while(i<W.length-2&&q>W[i+1][0])i++;const e=S(q,W[i][0],W[i+1][0]),A=W[i],C=W[i+1];const w=[A[1]+(C[1]-A[1])*e,L(A[2],C[2],e),A[3]+(C[3]-A[3])*e];return[ox+oc*w[0]+os*w[2],w[1],oz-os*w[0]+oc*w[2]]};T(f,u,9);G.lamps.push([...f(u),2.4,2.6])}
/* one craft, a thousand applications */
if(p>.94){const q=R(p,.94,1);for(let j=0;j<24;j++)for(let i=-13;i<14;i++){const x=i*9,z=BZ+(j-3)*9;if(!i&&j===3)continue;const d=Math.hypot(i,j-3)/22,e=R(q*1.5,d,d+.35)*(1-S(p,1.02,1.1+d*.05));if(e<=0)continue;const h=hy(x,z),k=back(e),v=hash(i,j);grp(x,h,z,a+v*.4);const t=1.6+v*1.3;B(box,0,.5*k,0,t,.55*k,t,v>.6?2:v>.3?0:6,.6);B(box,0,1.2*k,0,t,.14,t,3,.3);if(d<.55){B(box,-t*.4,1.45*k,t*.3,t*.35,.12,t*.18,1,.4);B(box,.1,1.42*k,-t*.35,t*.7,.08,t*.16,2)}}}};
/* ---------- 2 ai */
const TK=[3923,649,15837,466,329,1820,26722,1108,30],AR=[[2,3,0],[2,6,0],[0,3,1],[1,3,1],[5,6,2],[6,7,2],[4,7,2]],TX=i=>(i-4)*1.95,TZ=170,HM=[6,1,2],HT=[1,3.2,3.6];
const col=(i,x,z,g,k=1,add=0)=>{for(let c=0;c<12;c++){const e=cl(g*14-c);if(e<=0)break;const v=((i*7+c*11)%5)/5,h=.155*k;grp(x,.45,z,0);B(box,0,(c*.34+.17)*k,0,.46*k*(.55+v*.45),h*e,.36*k,[3,1,2][(TK[i%9]+c)%3],-1.2+v*2.6+add)}};
const LAY=12,LZ=i=>184+i*7.2,NX=[-5.4,-3,-.4,2.6,5.2],NY=[1.1,3.6,6.3],CAND=[[84,9,4],[78,12,6],[81,11,5],[88,7,3],[83,10,4]];
const ai=(p,s)=>{const t=s.t;if(p<-.3)return;
const emb=p=>R(p,.34,.46),e=emb(p),att=R(p,.46,.585),out=S(p,.6,.64);
if(p<.7)for(let i=0;i<9;i++){const x=TX(i),q=cl(e*9-i);grp(x,hy(x,TZ),TZ,0);const st=S(p,.22+i*.008,.28+i*.008);if(st>0)B(box,0,.06,0,.7*st,.1,.6*st,6,1.5);col(i,x,TZ,q,1,s.bits.look===i?1.4:0);grp(x,.45,TZ,0);tag('t'+i,0,.7+q*4,0);if(q>0&&q<1)G.lamps.push([x,q*4,TZ-1,3,2])}
if(att>0&&out<1){AR.forEach(([a,b,h],i)=>{const look=s.bits.look;let u=R(att,i/7*.55,i/7*.55+.45);if(look>=0){if(a!==look&&b!==look)return;u=1}if(u<=0)return;const A=[TX(a),4.75,TZ],C=[TX(b),4.75,TZ],hh=1.2+Math.abs(a-b)*.55+h*.35;const q=arc(A,C,hh,HM[h],HT[h],0,u,lw+1);const g=look>=0?(t*.0007+i*.3)%1:u<1?u:(t*.0004+i*.37)%1;if(g<=1)G.dot(L(A[0],C[0],g),4.75+Math.sin(g*Math.PI)*hh,TZ,.16,4,7)})}
if(p>.56&&p<.9){const w=R(p,.585,.78)*13.5-1.2;const nd=(l,k)=>[NX[k%5]+Math.sin(l*2.1+k)*.7,NY[k/5|0]+Math.cos(l*1.7+k*2)*.5+.3,LZ(l)];
for(let i=0;i<9;i++){const u=R(p,.57+i*.004,.62+i*.004);if(u>0&&u<1){const n=nd(0,(i*4)%15);for(let k=0;k<4;k++){const v=Math.max(0,u-k*.05);G.dot(L(TX(i),n[0],v),L(4.6,n[1],v)+Math.sin(v*3.14),L(TZ,n[2],v),.13,4,6-k)}}}
for(let l=LAY-1;l>=0;l--){const z=LZ(l);if(z<G.e[2]-1)continue;const on=cl(1-Math.abs(l-w)*.8),dn=l<w;for(let k=0;k<15;k++){const n=nd(l,k),act=(k*7+l*3)%4!==0,lit=on>0&&act;G.solid(ball,...n,0,.24+on*.1,.24+on*.1,.24+on*.1,lit?4:dn&&act?1:3,lit?on:0);if(l<LAY-1&&z<G.e[2]+27)for(const j of[(k+l)%15,(k*3+l*5+2)%15]){const m=nd(l+1,j),f=cl(w-l);G.line(...n,...m,dn&&act?1:6,dn&&act?3:2.2,1);if(f>0&&f<1&&act)G.dot(L(n[0],m[0],f),L(n[1],m[1],f),L(n[2],m[2],f),.12,4,7)}}
if(l%1===0){const c=on>.2?4:2;for(const[a,b]of[[[-7,.5],[-7,7.6]],[[-7,7.6],[7,7.6]],[[7,7.6],[7,.5]]])G.line(a[0],a[1],z,b[0],b[1],z,c,on>.2?6:3,on>.2?lw+1:1)}}}
if(p>.7){const GZ0=301,g=R(p,.8,.975)*5,j=Math.min(4,g|0),u=p<.8?0:g>=5?1:g-j,done=g>=5?5:j;
const rx=i=>-4.3+i*.84;for(let i=0;i<9;i++)col(i,rx(i),GZ0-4,1,.42);for(let i=0;i<done;i++){grp(rx(9+i),.45,GZ0-4,0);const ne=i===done-1&&g<5?back(R(u,0,.12)):1;for(let c=0;c<6;c++)B(box,0,c*.29+.14,0,.2*ne,.12,.16,4,-1.5+c*.5)}
