/* The countless things. A plain of applications that has no end, and a flock that goes with you.
   Both are lists of boxes, so the graphics card can hold tens of thousands of them. */
{
const{hash}=ENG,PI=Math.PI,TP=PI*2,cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,mx=(a,b,t)=>a+(b-a)*t,S=(p,a,b)=>{const t=cl((p-a)/(b-a));return t*t*(3-2*t)};
/* the code on the wall is real: it says HTTPS://WARISUL.COM */
const QS=21,QR='18prz mts1 wqjh wt3x wti5 mypt 18prz 4cg ojqx gejm w4ml a5uq k1zn 5ss 18qap mtxu wsrq wq7j wqrw mw9l 18rln'.split(' ').map(r=>parseInt(r,36));ENG.qr=(x,y)=>x<0||y<0||x>=QS||y>=QS?-1:Math.floor(QR[y]/2**(QS-1-x))%2;
/* ---- the plain */
const R=150,LP=TP*R,NX=40,DX=LP/NX,DZ=20,K0=-5,K1=66,ROOF=6.4,LOTB=[-LP/2,685];
const WHAT=['Planning','Reports','Invoices','Deliveries','A shop','A support desk','Check-in','Sensors','Timesheets','A stock room'],WHO=['a clinic','a bakery','a school','a port','a farm','a hotel','a courier','a museum','a garage','a law firm','a choir','a print shop','a vineyard','a pharmacy','a cinema','a builder','a tailor','a ferry line','a library'];
const A=[],lots=[];const put=(L,x,h,z,sx,sy,sz,m,a)=>A.push(L[0]+x,h,L[1]+z,0,sx,sy,sz,0,m,a,L[0],L[1]);
for(let k=K0;k<=K1;k++)for(let i=0;i<NX;i++){const L=[(i-NX/2)*DX,k*DZ+5],r=n=>hash(i*7+n*13,k*11+n),own=k===0&&i===NX/2||k===34&&i===0,kind=r(1)*10|0;lots.push([L[0],L[1],kind,r(2)*WHO.length|0,own]);
put(L,0,.2,0,10.6,.2,9,own?1:3,own?.2:-.9+r(3)*.5);const w=own?8.7:5.4+r(4)*3.2,d=own?5.4:4+r(5)*3,ca=[0,1,2,3][r(6)*4|0],cb=[2,0,3,1][r(7)*4|0],n=own?3:2+(r(8)*r(9)*6|0),g=own?1.55:1.2+r(10)*1.1;let y=.4;
put(L,(r(11)-.5)*4,y+n*g/2,(r(12)-.5)*2,w*.34,n*g/2,d*.42,6,1.4);for(let q=0;q<n;q++){const s=1-(own?0:q*.07*r(13));put(L,0,y+g*(q+1)-.22,0,w*s,.22+(q===n-1?.12:0),d*s,q%2?cb:ca,q===n-1?.4:0)}y+=n*g+.12;if(own){put(L,0,ROOF-.35,0,8.7,.18,5.4,3,0);continue}
const m1=(ca+1)%3,W=w*.86,D=d*.84;
if(kind===0)for(let c=0;c<4;c++)for(let e=0;e<2+(r(20+c)*2|0);e++)put(L,(c-1.5)*W*.5,y+.12,-D+.8+e*1.7,W*.19,.14+.2*r(30+c+e),.6,(c+e)%3,.5);
else if(kind===1)for(let c=0;c<6;c++){const h=.4+r(20+c)*3.2;put(L,(c-2.5)*W*.32,y+h/2,.4,W*.11,h/2,D*.35,c===4?1:m1,.2)}
else if(kind===2)for(let c=0;c<5;c++)put(L,-W*(1-(.6+r(20+c)*.4)),y+.1,(c-2)*D*.4,W*(.6+r(20+c)*.4),.12,D*.11,c===1?1:6,c===1?.4:1);
else if(kind===3){put(L,0,y+.05,0,W*.08,.1,D,3,1);put(L,0,y+.05,D*.2,W,.1,D*.07,3,1);for(let c=0;c<4;c++){const X=(r(20+c)-.5)*W*1.7,Z=(r(24+c)-.5)*D*1.7,h=.7+r(28+c)*1.6;put(L,X,y+h/2,Z,.09,h/2,.09,6,0);put(L,X,y+h+.3,Z,.42,.42,.42,c?m1:1,1)}}
else if(kind===4){for(let c=0;c<6;c++)put(L,(c%3-1)*W*.62,y+.35,((c/3|0)-.3)*D*.9,W*.24,.35,D*.3,[1,2,0][c%3],.4);put(L,0,y+1.1,-D*.95,W,.16,.5,1,1)}
else if(kind===5){put(L,-W*.2,y+.35,-D*.42,W*.62,.35,D*.3,2,.4);put(L,W*.24,y+.35,D*.42,W*.56,.35,D*.3,1,.5);for(let c=0;c<3;c++)put(L,W*(.05+c*.18),y+.85,D*.42,.3,.16,.3,3,1)}
else if(kind===6){const h=3+r(20)*3;put(L,0,y+h/2,D*.3,W*.62,h/2,.25,3,.6);put(L,0,y+h*.62,D*.3-.34,W*.5,h*.2,.08,m1,.6);put(L,0,y+h*.22,D*.3-.34,W*.36,h*.07,.08,1,.6)}
else if(kind===7){const h=6+r(20)*9;put(L,0,y+h/2,0,.16,h/2,.16,6,1);put(L,0,y+h*.6,0,1.7,.08,.08,6,1);put(L,0,y+h*.82,0,1.1,.08,.08,6,1);put(L,0,y+h,0,.34,.34,.34,1,2);put(L,-W*.5,y+.4,0,1,.4,1,m1,.3)}
else if(kind===8)for(let c=0;c<14;c++)put(L,((c%7)-3)*W*.28,y+.12,(c<7?-1:1)*D*.42,W*.11,r(20+c)>.4?.14:.05,D*.3,r(20+c)>.4?m1:3,r(20+c)>.86?1.5:.2);
else for(let c=0;c<9;c++)put(L,(c%3-1)*W*.6+(r(20+c)-.5),y+.3+r(30+c)*.6,((c/3|0)-1)*D*.6,W*.2,.3+r(30+c)*.6,D*.2,[0,2,3][r(40+c)*3|0],.3)}
ENG.lots=new Float32Array(A);/* where each row of the plain begins in the list, so only the rows in front of you are drawn */const ROW=[];for(let k=K0,o=0;k<=K1+1;k++){while(o<A.length&&A[o+11]<k*DZ+5-.1)o+=12;ROW.push(o/12)}ENG.rows=(a,b)=>{const i=Math.max(0,Math.min(ROW.length-1,Math.floor((a-5)/DZ)-K0)),j=Math.max(0,Math.min(ROW.length-1,Math.ceil((b-5)/DZ)-K0+1));return[ROW[i],ROW[j]]};
const wrap=x=>x-Math.floor(x/LP+.5)*LP;ENG.plain={R,LP,ROOF,LOTB,lots,wrap,name:l=>l[4]?'Yours':`${WHAT[l[2]]} for ${WHO[l[3]]}`,
/* where a point of the plain is once the plain has curled */
bend:(c,x,h,z)=>{if(c<.003)return[x,h,z];const a=x*c/R,r=R/c-h;return[r*Math.sin(a),R/c-r*Math.cos(a),z]},
/* m: how far through. What the plain does, and where the eye is */
at:m=>{const flat=S(m,.36,.56)*(1-S(m,.74,.9)),e=S(m,.28,.9),zs=mx(e,cl((m-.28)/.62),.45)*680,roll=S(m,.5,.8)*LP/2,end=m>.62,q=end?mx(1100,-60,S(m,.885,.985)):mx(-60,900,cl((m-.075)/.36)**2);return{c:flat,R,roll,zs,q,soft:end?60:55,qx:end?wrap(LOTB[0]+roll):0,qz:end?LOTB[1]-zs:5-zs,hx:0,hz:0,ha:0,lx:end?wrap(LOTB[0]+roll):0,lz:end?LOTB[1]-zs:5-zs}},
