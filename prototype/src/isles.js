/* Two lit piers on the night water. One is the workshop: small works in four states. The other is the rack at home, with its services going out over the sea. */
{
const{hash}=ENG,cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,PI=Math.PI,back=t=>{const u=cl(t)-1;return 1+2*u*u*u+u*u};
ENG.ISLE=[-24,24];
ENG.isles=(G,s,t)=>{const T=t*.001;
/* a line of lamps on the water leads from one to the other */
{const u=Math.max(s.isA,s.isB);for(let i=0;i<13;i++){const x=-11+i*1.85,z=5-Math.sin(i/12*PI)*3,y=.25+Math.sin(T*1.2+i*.7)*.1,q=((T*.5-i/13)%1+1)%1;G.put(x,y,z,0,.34*u,.14*u,.34*u,0,6,1.2);G.put(x,y+.5*u,z,0,.05,.4*u,.05,0,3,1);G.put(x,y+1*u,z,0,.16*u,.16*u,.16*u,0,4,q<.16?2:.1)}}
/* ---- the workshop. Columns: shipped, beta, alpha, unfinished */
{const up=s.isA,hot=s.hotA||0,sel=s.wsel??-1,X=ENG.ISLE[0];if(up>.01){const b=(x,y,z,sx,sy,sz,m,a,d=0)=>{const e=back(cl(up*1.7-d));if(e<=.01)return;G.put(X+x,(y+1)*e-1,z,0,sx,sy*e,sz,0,m,a)};
b(0,.35,9,12.6,.35,7,3,-1);b(0,.82,9,12.2,.12,6.6,0,.6);for(let i=0;i<9;i++)b(-11.4+i*2.85,-.35,2.2,.24,.7,.24,6,0);for(let i=0;i<12;i++)b(-11.6+i*2.1,1.05,2.6,.9,.05,.05,3,1);
for(let r=0;r<3;r++)for(let c=0;c<4;c++){const q=r*4+c,x=-9+c*6,z=4.8+r*4.2,d=.12+c*.1+r*.1,on=sel===c,off=sel>=0&&!on,mA=[1,2,0][q%3],mB=[2,1,1][q%3],lift=(on?.75+.22*Math.sin(T*2.6-r):0)+hot*.35*Math.max(0,Math.sin(T*2.4-c*.9-r*.5)),dm=off?-1.5:0;b(x,1.12+lift,z,2,.18,1.5,3,(c<2?.5:-.4)+dm,d);if(on)b(x,.98,z,2.15,.05,1.65,4,1,d);
const fl=3+(hash(q,5)*2|0),h=.92;/* how many of its floors are done */const ok=[fl,fl-1,Math.max(1,fl-2),0][c];for(let f=0;f<fl;f++){const y=1.72+f*h+lift,w=1.5-f*.16,l=1.12-f*.1;if(f<ok){b(x,y,z,w,.3,l,f%2?mB:mA,.5+dm,d);b(x,y+.34,z,w+.08,.05,l+.08,3,.7+dm,d);if(c<3)for(let i=0;i<4;i++)b(x-w*.72+i*w*.48,y,z-l-.03,.15,.13,.05,4,(off?-1.8:.4)+Math.sin(T*1.3+q+i*2+f)*.5,d)}else if(c<3||f<2+r%2){/* not there yet: only its edges */const g=c===3?.06*Math.sin(T*1.7+q):0;for(const[u,v]of[[-1,-1],[1,-1],[1,1],[-1,1]])b(x+u*w,y+g,z+v*l,.055,.46,.055,1,1.2+dm,d);for(const v of[-1,1])b(x,y+.46+g,z+v*l,w,.05,.05,1,1.2+dm,d);for(const u of[-1,1])b(x+u*w,y+.46+g,z,.05,.05,l,1,1.2+dm,d)}}
if(c===0){const y=1.72+fl*h+lift;b(x+.9,y+.4,z,.04,.8,.04,6,1,d);const w=.1*Math.sin(T*4+q);b(x+1.3,y+.95+w,z,.38,.2,.03,4,.6+dm,d)}if(c===1&&r===0)b(x-1,1.5+lift,z-1.75,.3,.3,.3,4,Math.sin(T*3)>0?1.4:-1.5,d);if(c===2){/* someone is at it */const sp=Math.sin(T*17+r*5)*Math.sin(T*3.1+r*2);if(sp>.55)b(x+(hash(T*6|0,r)-.5)*2.4,1.9+ok*h+lift,z-1.1,.13,.13,.13,4,2.4,d)}}
/* a crane that is always bringing the next piece */
const cx=1.5+7.4*Math.sin(T*.35),dr=.5+.5*Math.sin(T*.9);for(const z of[2.7,15.3]){b(0,10.6,z,12.4,.16,.16,6,1.6,.3);for(const x of[-12.2,12.2])b(x,5.8,z,.16,4.9,.16,6,1.2,.25)}for(const x of[-12.2,12.2])b(x,10.6,9,.14,.14,6.3,6,1.2,.3);b(cx,10.85,9,.3,.2,6.5,1,.6,.4);b(cx,10.5,8.8,.5,.3,.5,4,.2,.45);const hy=7.4+dr*1.4;b(cx,(10.4+hy)/2,8.8,.035,(10.4-hy)/2,.035,3,0,.45);b(cx,hy-.4,8.8,.75,.36,.65,2,1,.45);b(cx,hy+.02,8.8,.8,.05,.7,3,1,.45);
for(let i=0;i<14;i++)b(-11.7+i*1.8,10.16-.22*Math.sin((i%7)/6*PI),2.7,.09,.12,.09,4,.5+Math.sin(T*1.6+i)*.7+hot,.3);if(up>.7)G.lamps.push([X+cx,8,7,9,1+hot])}}
/* ---- the homelab */
{const up=s.isB,hot=s.hotB||0,sel=s.lsel??-1,X=ENG.ISLE[1];if(up>.01){const b=(x,y,z,sx,sy,sz,m,a,d=0)=>{const e=back(cl(up*1.7-d));if(e<=.01)return;G.put(X+x,(y+1)*e-1,z,0,sx,sy*e,sz,0,m,a)};
b(0,.35,9,9.4,.35,5.6,3,-1);b(0,.82,9,9,.12,5.2,0,.5);for(let i=0;i<7;i++)b(-8.4+i*2.8,-.35,3.6,.24,.7,.24,6,0);
/* walls of a small room, open to you */b(0,5.2,13.4,8,4.3,.16,2,-.9,.1);b(-8,5.2,10.2,.16,4.3,3.2,2,-.4,.1);b(8,5.2,10.2,.16,4.3,3.2,2,-1.2,.1);for(let i=0;i<4;i++)b(0,9.65+i*.55,10.2,8.6-i*2.1,.28,3.7-i*.3,1,i%2?.1:-.3,.2+i*.05);
/* on the roof: a mast that blinks, and a dish that looks around */b(-4.4,12.2,10,.07,1.5,.07,3,.6,.35);b(-4.4,13.8,10,.17,.17,.17,4,Math.sin(T*2.4)>0?2:-2,.35);b(4.2,11.2,10,.1,.6,.1,3,.4,.35);{const e=back(cl(up*1.7-.35));if(e>.01)G.put(X+4.2,12*e,10,Math.sin(T*.4)*.9,.9*e,.55*e,.12,0,3,1)}
for(let r=0;r<3;r++){const x=-4.6+r*4.6;b(x,4.7,10.7,1.85,3.75,1.35,6,.4,.2+r*.1);for(let u=0;u<8;u++){const y=1.65+u*.86,d=.3+r*.1+u*.03,v=hash(r,u),id=u%2===1?r+(u>>1)*3:u===6&&r===1?9:-1,me=sel>=0&&(id===sel||sel>8&&u===6&&r===1),dm=sel>=0&&!me?-1:0,z=me?8.7:9.3;b(x,y,z,1.66,.34,me?.5:.12,me?1:v>.72?1:v>.4?3:2,(me?.6:v>.72?-.3:-.9)+dm,d);for(let i=0;i<5;i++){const l=Math.sin(T*(2+hash(u,i+r*7)*7)*(me?1.7:1)+i*3+u);b(x-1.32+i*.36,y,z-(me?.54:.15),.1,.1,.05,l>(-.2-hot)?4:6,.6+hot*.6+dm,d)}b(x+.95,y,z-(me?.54:.15),.5,.13,.05,me?4:v>.4?6:4,me?1.4:(v>.4?0:.2)+dm,d);if(me&&up>.8)G.lamps.push([X+x,y,7.4,6,2])}}
b(0,8.6,8.4,.9,.16,.5,4,1.4,.4);
/* fans, slowly */for(let i=0;i<3;i++){const e=T*3+i;for(let k=0;k<2;k++)b(-5.6+i*.0+k*.0+Math.cos(e+k*1.57)*.4+i*5.6,1.12,6+Math.sin(e+k*1.57)*.4,.1,.04,.1,6,1.4,.4)}
/* every service has a line out to sea, and something is always on its way */
for(let l=0;l<7;l++){const x0=-7.2+l*2.4,sw=(l-3)*3.4,my=sel>=0&&sel%7===l;for(let i=0;i<26;i++){const q=i/25,f=(T*(my?.6:.22)+hash(l,2)-q+2)%1,z=3.2-q*q*2+q*46,x=x0*(1-q)+(x0+sw*2.6)*q,y=.12+.18*Math.sin(q*18+T+l);const a=f<(my?.34:.09);if(z>3&&z<14.6&&Math.abs(x)<9.4)continue;b(x,y,z,a?.3:.12,a?.24:.07,a?.4:.32,a?4:6,a?1.2:1.6,.5+q*.3)}}}}};
}
