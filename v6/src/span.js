/* What makes a bridge of the arch: footings, ties, rails, lamps, the ways up to it, the load that tests it, and the three boats that bring everything to your side. */
{
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,PI=Math.PI,{hash}=ENG,mx=(a,b,t)=>a+(b-a)*t,back=t=>{const u=cl(t)-1;return 1+1.8*u*u*u+.8*u*u},sm=t=>{t=cl(t);return t*t*(3-2*t)},ar=x=>2.25+8.6*(1-(x/15)**2);
/* where boat k is: v goes from my side to yours */
ENG.barge=(k,v,t)=>{const e=sm(v);return[mx(12.5-k*1.2,-11.4+k*.6,e),3.4-k*3.5+Math.sin(e*PI)*(k-1)*1.4,.12*Math.sin(t*.0013+k*2)]};
ENG.span=(G,s,t)=>{const T=t*.001,dn=1-(s.gone||0),fo=s.fo,dt=s.dt,gv=s.give,hv=s.hv||s.hvA,all=Math.min(hv[0],hv[1],hv[2]);if(fo<=0)return;if(dn<=.01)return;
const b=(x,y,z,sx,sy,sz,m,a,e=1,ya=0)=>{if(e<=.02)return;G.put(x,y*dn,z,ya,sx*dn,sy*e*dn,sz*dn,0,m,a)};
/* footings come up out of the water, one step after another */
for(const d of[-1,1]){const m=d<0?1:2;for(let i=1;i<4;i++){const e=back(cl(s.fo*1.9-i*.3));b(d*(15.7+i*.3),-.2+i*.72-(1-e)*4,9,2.5-i*.38,.34,4.7-i*.5,i===3?3:m,i===3?.7:i%2?-.2:-.9,e)}
/* the way up */for(let i=0;i<9;i++){const e=back(cl(dt*2.2-i*.14)),x=d*(16.4+i*1.15);b(x,2.2-i*.02-(1-e)*3,9,.55,.17,2.1,3,i%2?.1:-.6,e);if(i%2===0)for(const z of[6.95,11.05])b(x,2.95,z,.07,.6,.07,3,.6,e)}}
/* ties between the two arches */
for(let i=-5;i<=5;i++){const x=i*1.95,e=back(cl(dt*1.8-Math.abs(i)*.12)),y=ar(x)+.35;if(e>.02){b(x,y,9,.15,.15,2.3*e,3,.2);if(i<5){const x1=x+.97;b(x1,ar(x1)+.35,9,2.55*e,.06,.07,3,-.3,1,(i&1?1:-1)*1.18)}}}
/* rails and lamps. The lamps go on as you walk */
for(let i=0;i<=24;i++){const x=-14.4+i*1.2,e=back(cl(dt*2-.3-Math.abs(i-12)*.05));for(const z of[6.95,11.05]){b(x,2.85,z,.06,.62,.06,3,.5,e);b(x,3.46,z,.6,.05,.07,i<12?1:2,.4,e)}if(i%3===0){const on=cl(gv*30-i)+all,w=on>0?1.2+.3*Math.sin(T*2+i):-2.6;for(const z of[6.7,11.3]){b(x,4.1,z,.05,.62,.05,6,1.4,e);b(x,4.8,z,.19,.22,.19,4,w,e)}if(on>.5&&i%6===0)G.lamps.push([x,4.6,9,6,1.6])}}
for(let i=0;i<12;i++){const x=-13.8+i*2.5,q=((T*.35-i/12)%1+1)%1;b(x,2.36,9,.5,.03,.12,q<.2&&gv>0?4:3,q<.2&&gv>0?1:.9,cl(dt*2-.6))}
/* it is tested before you get it: three heavy loads go over */
if(s.ts>0&&s.ts<1)for(let k=0;k<3;k++){const x=mx(27,-39,s.ts)+k*5.6;if(Math.abs(x)>24)continue;b(x,2.72,9,1.9,.16,1.25,6,1.3);for(const u of[-1.2,1.2])for(const z of[7.9,10.1])b(x+u,2.5,z,.32,.3,.12,6,.4);for(let i=0;i<4+k*2;i++)b(x-1.2+(i%3)*1.2,3.3+(i/3|0)*.92,8.5+(i%2),.52,.42,.46,[1,2,0,3][(i+k)%4],.4)}
/* small boats that have nothing to do with it */
for(let k=0;k<2;k++){const q=((T*.018+k*.53)%1+1)%1,z=52-q*64,x=-4+k*8.6+Math.sin(T*.2+k)*.6,y=.2+Math.sin(T*1.1+k)*.06,e=Math.min(1,q*9,(1-q)*9);b(x,y,z,.62,.24*e,1.7,k?1:2,.2);b(x,y+.42*e,z+.5,.4,.26*e,.6,3,.6);b(x,y+1.2*e,z,.05,.9*e,.05,6,1);b(x,y+2.1*e,z,.13,.13*e,.13,4,1.4)}
/* the three that matter */
if(s.pos>6.79){const up=sm((s.pos-6.79)/.04),K=1.22;for(let k=0;k<3;k++){const v=hv[k],[x,z,r]=ENG.barge(k,v,t),y=r+.1-(1-up)*3,w=v>=.98,c=[1,2,0][k],b=(X,Y,Z,sx,sy,sz,m,a)=>G.put(x+(X-x)*K,(y+(Y-y)*K)*dn,z+(Z-z)*K,0,sx*K*dn,sy*K*dn,sz*K*dn,0,m,a);b(x,y+.3,z,2.6,.34,1.35,6,1.1);b(x,y+.7,z,2.75,.09,1.5,3,.8);b(x+2.2,y+1.25,z,.42,.55,.8,3,.3);b(x+2.2,y+2.6,z,.05,.9,.05,6,1.4);b(x+2.2,y+3.5,z,.18,.18,.18,4,1+Math.sin(T*3+k));
if(k===0)for(let i=0;i<4;i++){b(x-.5,y+1+i*.42,z,1.55-i*.1,.1,1,i%2?3:c,.4);for(let l=0;l<3;l++)b(x-1.4+l*.75+(i%2)*.2,y+1.02+i*.42,z-1.03,.24+.1*hash(l,i),.05,.03,4,.5+(w?.5:0))}
if(k===1)for(let i=0;i<12;i++){const p=.5+.5*Math.sin(T*2.4+i*1.3);b(x-1.7+(i%4)*.74,y+1.08+(i/4|0)*.62,z+((i%2)-.5)*.5,.29,.24,.5,p>.85?4:i%3?c:3,p>.85?.8:.3)}
if(k===2){b(x-.5,y+1.35,z,1.35,.55,.85,c,.2);b(x-.5,y+2.02,z,1.42,.14,.92,1,.4);b(x-.5,y+1.84,z-.02,1.37,.05,.9,4,1.1+Math.sin(T*2)*.4);b(x-.5,y+1.7,z-.9,.2,.24,.06,4,1)}
if(w){G.lamps.push([x,y+3,z,9,2.2])}
}for(let k=0;k<3;k++){const v=hv[k];/* your shore lights up as things arrive */const L=sm((v-.8)/.2);if(L>0)for(let i=0;i<9;i++){const u=i*3+k,X=-17-(u%9)*2.3,Z=4+(u/9|0)*4.6+hash(u,4)*2;b(X,3.2+hash(u,1)*1.2+(u%9)*.28,Z,.3,.34*L,.3,4,.6+.5*Math.sin(T*1.5+u))}}}
};
}
