/* Two lit piers on the night water. One is the workshop: small works from shipped to not yet finished. The other is the rack at home, with its services going out over the sea. */
{
const{hash}=ENG,cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,PI=Math.PI,back=t=>{const u=cl(t)-1;return 1+2*u*u*u+u*u};
ENG.ISLE=[-24,24];
ENG.isles=(G,s,t)=>{const T=t*.001;
/* ---- the workshop. k: how far a work has come, from 1 (shipped) to 0 (a frame) */
{const up=s.isA,hot=s.hotA||0,X=ENG.ISLE[0];if(up>.01){const b=(x,y,z,sx,sy,sz,m,a,d=0)=>{const e=back(cl(up*1.7-d));if(e<=.01)return;G.put(X+x,(y+1)*e-1,z,0,sx,sy*e,sz,0,m,a)};
b(0,.35,9,12.6,.35,6.6,3,-1);b(0,.82,9,12.2,.12,6.2,0,.6);for(let i=0;i<9;i++)b(-11.4+i*2.85,-.35,2.6,.24,.7,.24,6,0);
for(let r=0;r<3;r++)for(let c=0;c<5;c++){const q=r*5+c,x=-9.4+c*4.7,z=4.6+r*4.2,d=.12+c*.09+r*.1,k=cl(1.08-(c*.2+r*.07)+(hash(q,3)-.5)*.16),mA=[1,2,0][q%3],mB=[2,1,1][q%3],lift=hot*.35*Math.max(0,Math.sin(T*2.4-c*.8-r*.5));b(x,1.12+lift,z,1.7,.18,1.45,3,k>.6?.6:-.4,d);
const n=3,h=.62;for(let f=0;f<n;f++){const y=1.75+f*h*1.55+lift,w=1.32-f*.2,l=1.08-f*.14;if(k>.2+f*.26){b(x,y,z,w,.24,l,f%2?mB:mA,.5,d);if(k>.62)for(let i=0;i<3;i++)b(x-w*.6+i*w*.6,y,z-l-.02,.15,.12,.05,4,.4+Math.sin(T*1.3+q+i*2+f)*.5,d)}else{/* not there yet: only its edges */for(const[u,v]of[[-1,-1],[1,-1],[1,1],[-1,1]])b(x+u*w,y,z+v*l,.055,.42,.055,1,1.2,d);for(const v of[-1,1])b(x,y+.42,z+v*l,w,.05,.05,1,1.2,d);for(const u of[-1,1])b(x+u*w,y+.42,z,.05,.05,l,1,1.2,d)}}
if(k>.8){b(x+.9,4.55+lift,z,.04,.75,.04,6,1,d);b(x+1.3,5.05+lift,z,.38,.2,.03,4,.6,d)}}
/* a crane that is always bringing the next piece */
const cx=-7+7.4*(1+Math.sin(T*.35)),dr=.5+.5*Math.sin(T*.9);for(const z of[3.1,14.9]){b(0,10.2,z,12.4,.16,.16,6,1.6,.3);for(const x of[-12.2,12.2])b(x,5.6,z,.16,4.7,.16,6,1.2,.25)}b(cx,10.4,9,.3,.2,6.1,1,.6,.4);b(cx,10.1,8.8,.5,.3,.5,4,.2,.45);const hy=6.2+dr*1.6;b(cx,(10+hy)/2,8.8,.035,(10-hy)/2,.035,3,0,.45);b(cx,hy-.4,8.8,.75,.36,.65,2,1,.45);
for(let i=0;i<14;i++)b(-11.7+i*1.8,9.78,3.1,.09,.12,.09,4,.5+Math.sin(T*1.6+i)*.7+hot,.3)}}
/* ---- the homelab */
{const up=s.isB,hot=s.hotB||0,X=ENG.ISLE[1];if(up>.01){const b=(x,y,z,sx,sy,sz,m,a,d=0)=>{const e=back(cl(up*1.7-d));if(e<=.01)return;G.put(X+x,(y+1)*e-1,z,0,sx,sy*e,sz,0,m,a)};
b(0,.35,9,9.4,.35,5.6,3,-1);b(0,.82,9,9,.12,5.2,0,.5);for(let i=0;i<7;i++)b(-8.4+i*2.8,-.35,3.6,.24,.7,.24,6,0);
/* walls of a small room, open to you */b(0,5.2,13.4,8,4.3,.16,2,-.9,.1);b(-8,5.2,10.2,.16,4.3,3.2,2,-.4,.1);b(8,5.2,10.2,.16,4.3,3.2,2,-1.2,.1);for(let i=0;i<4;i++)b(0,9.65+i*.55,10.2,8.6-i*2.1,.28,3.7-i*.3,1,i%2?.1:-.3,.2+i*.05);
for(let r=0;r<3;r++){const x=-4.6+r*4.6;b(x,4.7,10.7,1.85,3.75,1.35,6,.4,.2+r*.1);for(let u=0;u<8;u++){const y=1.65+u*.86,d=.3+r*.1+u*.03,on=hash(r,u);b(x,y,9.3,1.66,.34,.12,on>.72?1:on>.4?3:2,on>.72?-.3:-.9,d);for(let i=0;i<5;i++){const l=Math.sin(T*(2+hash(u,i+r*7)*7)+i*3+u);b(x-1.32+i*.36,y,9.15,.1,.1,.05,l>(-.2-hot)?4:6,.6+hot*.6,d)}b(x+.95,y,9.15,.5,.13,.05,on>.4?6:4,on>.4?0:.2,d)}}
b(0,8.6,8.4,.9,.16,.5,4,1.4,.4);
/* every service has a line out to sea, and something is always on its way */
for(let l=0;l<7;l++){const x0=-7.2+l*2.4,sw=(l-3)*3.4;for(let i=0;i<26;i++){const q=i/25,f=(T*.22+hash(l,2)-q+2)%1,z=3.2-q*q*2+q*46,x=x0*(1-q)+(x0+sw*2.6)*q,y=.12+.18*Math.sin(q*18+T+l);const a=f<.09;if(z>3&&z<14.6&&Math.abs(x)<9.4)continue;b(x,y,z,a?.3:.12,a?.24:.07,a?.4:.32,a?4:6,a?1.2:1.6,.5+q*.3)}}}}};
}
