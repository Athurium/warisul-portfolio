/* Facts for all 20 designs, taken from warisul.com, plus small helpers. No design's look lives here. */
window.W={
name:'SM Warisul Alam Rafin',short:'SM Warisul A. Rafin',role:'Chief Vision Officer',org:'Orpheus',orgNote:'a software & AI studio',orgUrl:'https://orpheusit.com',
pitch:'Your idea. Your language. Your rules.',typed:'Translated into systems that scale.',
sub:'Your business logic, engineered into enterprise systems. Owned by you. Controlled by you. No compromises. No platform dependencies.',
soft:{h:'Software that fits your work.',layers:['Interface','Logic','Data','Integrations'],rules:[['order new','confirm'],['stock < 10','reorder'],['payment missing','remind']],io:['Email','POS','Bank','Shop'],end:'One craft. A thousand applications.'},
ai:{h:'Systems that learn as you work.',q:'What can AI do for my business?',cards:[['Automation','Repetitive work runs itself.'],['Self-learning systems','Sharper with every dataset.'],['Forecasts',"See tomorrow's demand today."],['AI assistants','Answers for customers and team, around the clock.'],['Custom models','Trained on your data, shaped to your work.']]},
web:{h:'Your home on the web.',p:'Websites from brief to launch.'},
apps:{h:'It fits in your pocket, too.',f:['Push','Offline','Camera','Location']},
game:{h:'Can the AI guess your drawing?',p:'Draw the given word while the AI guesses along.'},
how:[['It starts with a conversation.','Tell me what you have in mind. That is all it takes to begin.'],['I shape it into something solid.',"Your world, your words, your way of thinking. I just speak the machine's language."],['Then I hand it back to you.','Built, tested and running, with the code, the data and the keys in your hands.']],
about:{h:'From sysadmin to AI architect.',path:['sysadmin','DevOps','full-stack','AI architect'],bio:'I started on servers, then DevOps, then full-stack, and now I design AI systems. I still do all of it, because one is never enough. A small rack at home runs my own services; most ideas get tested there before anyone else sees them.'},
/* months count from Jan 2023 = 0 */
jobs:[
{org:'Orpheus',url:'https://orpheusit.com',kind:'a software & AI studio',roles:[['Chief Vision Officer','Nov 2026','present',46,48],['Director of the SaaS Department','Sep 2026','Nov 2026',44,46],['Senior Backend Developer','Jun 2026','Sep 2026',41,44]],text:'We build SaaS and agentic AI products for clients. My job is keeping two things honest: the product fits the way the client actually works, and the AI earns its keep.'},
{org:'Athurium',url:'https://athurium.com',kind:'a product lab',roles:[['Founder','Jul 2025','present',30,48]],text:'My own product lab: software products, open source, datasets, LLM experiments, model training and fine-tuning.'},
{org:'Job Notified',kind:'a SaaS for freelancers',roles:[['Chief Operating Officer','Apr 2025','Jun 2025',27,30],['Senior Backend Developer','Jan 2025','Apr 2025',24,27]],text:'A SaaS that brings real-time, personalized gig alerts from freelance platforms into one dashboard.'},
{org:'Freelance',kind:'independent client work',roles:[['Full-Stack Developer & Systems Engineer','Nov 2023','present',10,48]],text:''}],
nda:{h:'Client work stays under NDA.',p:'Both my professional and freelance engagements are covered by NDAs and confidentiality agreements, so project details, client information and technical implementations are not published here.',a:'Ask what I can share'},
shop:{n:'projects.warisul.com',url:'https://projects.warisul.com/',t:"The workshop: every project I've started, shipped to unfinished."},
repos:[['qwen-flash-next-arc-b580','An 84 GB mixture-of-experts Qwen model running on a single 12 GB Intel Arc B580, benchmarked on 103 coding tasks.'],['athr-hub','A local quest dashboard for my projects.'],['bellionChat','One chat UI for several AI providers.'],['lobehub-coolify','LobeHub on Coolify in one Compose stack.']],
gh:'https://github.com/wari-sul',
lab:{p:'Self-hosted at home on Proxmox, LXC and Docker Compose.',url:'https://mylab.warisul.com',tools:['Proxmox','Docker','Pangolin','Zoraxy','Coolify','Forgejo','Vaultwarden','Beszel','Ollama','Jellyfin']},
stack:['On-prem LLMs','Qwen fine-tuning','Unsloth','Ollama','agentic workflows','Next.js','React','TypeScript','Python','Cloudflare Workers','KV','D1','Vectorize'],
links:[['GitHub','https://github.com/wari-sul'],['LinkedIn','https://www.linkedin.com/in/warisul-rafin'],['Blog','https://blog.warisul.com']],
mail:'contact@warisul.com',status:'https://status.athr.app/',foot:'© 2026 SM Warisul A. Rafin'};
window.$=(s,r=document)=>r.querySelector(s);window.$$=(s,r=document)=>[...r.querySelectorAll(s)];
window.esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
window.calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
window.clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));window.lerp=(a,b,t)=>a+(b-a)*t;
window.a=(t,u,c='')=>`<a ${c&&`class="${c}"`} href="${u}" target="_blank" rel="noopener">${t}</a>`;
window.links=(c='')=>W.links.map(l=>a(l[0],l[1],c)).join(' ');
/* 0 to 1 while a tall section with a sticky stage passes */
window.prog=e=>{const r=e.getBoundingClientRect();return clamp(-r.top/Math.max(1,r.height-innerHeight))};
{const L=[];let q=0;const run=()=>{q=0;for(const f of L)f(scrollY)};window.onScroll=f=>{L.push(f);f(scrollY)};const ask=()=>{q||=requestAnimationFrame(run)};addEventListener('scroll',ask,{passive:true});addEventListener('resize',ask);addEventListener('load',ask)}
/* draws only while on screen */
window.loop=(el,f)=>{let on=0,id=0;const t=n=>{f(n);id=on&&!calm?requestAnimationFrame(t):0};if(!window.IntersectionObserver)return f(0);new IntersectionObserver(e=>{on=e[e.length-1].isIntersecting;if(on&&!id)id=requestAnimationFrame(t)}).observe(el)};
/* a theme colour as rgb text, for canvas */
{let p;window.tok=v=>{p||=document.body.appendChild(Object.assign(document.createElement('i'),{hidden:true}));p.style.color=`var(${v})`;return getComputedStyle(p).color}}
{const T=[];window.onTheme=f=>T.push(f);window.flip=()=>{const r=document.documentElement,d=r.dataset.theme?r.dataset.theme==='dark':matchMedia('(prefers-color-scheme: dark)').matches;r.dataset.theme=d?'light':'dark'};new MutationObserver(()=>T.forEach(f=>f())).observe(document.documentElement,{attributeFilter:['data-theme']});matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',()=>T.forEach(f=>f()))}
/* The site's own drawing network (28 x 28 in, 124 words out), run on strokes. */
window.Pad=(cv,o={})=>{const x=cv.getContext('2d'),WORDS=[0,1,2,4,5,6,7,14,16,17,26,45,46,47,21],NAMES=['house','tree','car','cat','dog','fish','bird','flower','sun','star','pizza','guitar','crown','airplane','cactus'];
let S=[],cur,net,busy=0,k=Math.random()*15|0,won=0,z=1;const P={get strokes(){return S},get word(){return NAMES[k]},input:null};
const load=()=>P.ready||=(async()=>{const get=u=>new Promise((r,j)=>{const s=document.createElement('script');s.src=u;s.onload=r;s.onerror=j;document.head.append(s)});if(!window.QDNet)await get('qd_infer.js');if(!window.QD_MODEL)await get('qd_model.js');net=QDNet.loadModel(QD_MODEL)})().catch(()=>o.fail?.());
const size=()=>{const r=cv.getBoundingClientRect();if(!r.width)return;if(P.w===r.width&&P.h===r.height)return draw();P.w=r.width;P.h=r.height;z=Math.min(devicePixelRatio||1,2);cv.width=r.width*z;cv.height=r.height*z;draw()};
const draw=()=>{x.setTransform(z,0,0,z,0,0);x.clearRect(0,0,cv.width,cv.height);x.strokeStyle=typeof o.ink==='function'?o.ink():o.ink||'#161513';x.lineWidth=o.w||5;x.lineJoin=x.lineCap='round';for(const s of S){x.beginPath();s.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));if(s.length<2)x.lineTo(s[0][0]+.1,s[0][1]);x.stroke()}o.draw?.(x,S)};P.draw=draw;P.size=size;
const small=document.createElement('canvas');small.width=small.height=28;const big=document.createElement('canvas');big.width=big.height=112;
const see=()=>{busy=0;const A=S.flat();if(A.length<2)return;const X=A.map(p=>p[0]),Y=A.map(p=>p[1]),l=Math.min(...X),t=Math.min(...Y),w=Math.max(1,Math.max(...X)-l),h=Math.max(1,Math.max(...Y)-t),s=(112*.72)/Math.max(w,h),dx=(112-w*s)/2-l*s,dy=(112-h*s)/2-t*s,g=big.getContext('2d'),q=small.getContext('2d',{willReadFrequently:true});
g.fillStyle='#000';g.fillRect(0,0,112,112);g.strokeStyle='#fff';g.lineWidth=6.2;g.lineCap=g.lineJoin='round';for(const c of S){g.beginPath();c.forEach((p,i)=>i?g.lineTo(p[0]*s+dx,p[1]*s+dy):g.moveTo(p[0]*s+dx,p[1]*s+dy));if(c.length<2)g.lineTo(c[0][0]*s+dx+.1,c[0][1]*s+dy);g.stroke()}
q.drawImage(big,0,0,28,28);const d=q.getImageData(0,0,28,28).data,v=new Float32Array(784);for(let i=0;i<784;i++)v[i]=d[i*4]/255;P.input=v;o.input?.(v);if(!net)return;
const pr=QDNet.predict(net,v),top=pr.map((p,i)=>[net.cats[i],p]).sort((a,b)=>b[1]-a[1]).slice(0,5);const fills=Math.max(w,h)/Math.max(cv.clientWidth,cv.clientHeight)>.25;o.guess?.(top);if(!won&&fills&&pr[WORDS[k]]>.55){won=1;o.win?.(NAMES[k])}};
const at=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*cv.clientWidth/r.width,(e.clientY-r.top)*cv.clientHeight/r.height]};
cv.style.touchAction='none';cv.addEventListener('pointerdown',e=>{e.preventDefault();load();try{cv.setPointerCapture(e.pointerId)}catch{}cur=[at(e)];S.push(cur);draw();o.start?.()});cv.addEventListener('pointermove',e=>{if(!cur)return;cur.push(at(e));draw();if(!busy)busy=setTimeout(see,110)});for(const n of['pointerup','pointercancel'])cv.addEventListener(n,()=>{if(cur){cur=null;clearTimeout(busy);load().then(see)}});
P.clear=()=>{S=[];won=0;P.input=null;draw();o.guess?.([]);o.input?.(null)};P.next=()=>{k=(k+1+Math.random()*13|0)%15;P.clear();return NAMES[k]};P.set=s=>{S=s;draw();load().then(see)};
new ResizeObserver(size).observe(cv);size();return P};
/* Contact in these previews: nothing is sent. The message can be copied or opened in the visitor's own mail app. */
window.Letter=(inp,btn,note)=>{btn.addEventListener('click',e=>{e.preventDefault();const t='Hey Warisul, '+(inp.value.trim()||'build me …');const say=s=>note&&(note.innerHTML=s);const done=`Send it to <a href="mailto:${W.mail}?body=${encodeURIComponent(t)}">${W.mail}</a>.`;(navigator.clipboard?.writeText(t)||Promise.reject()).then(()=>say('Your message is copied. '+done)).catch(()=>say(done))})};
/* Preview strip, not part of any design */
{const N=window.NAMES=['two-languages','living-horizon','one-line','drawing-set','words-that-act','three-plates','cut-paper','bound-book','one-wall','the-conversation','going-up','baggage-scan','matchboxes','river','opening-titles','the-sheet','on-the-dial','wooden-blocks','loom','any-key'];const n=+(document.documentElement.dataset.n||0);
if(n)addEventListener('DOMContentLoaded',()=>{const b=document.createElement('nav');b.id='pv';b.setAttribute('aria-label','Preview');const f=i=>String(i).padStart(2,'0')+'-'+N[i-1]+'.html';b.innerHTML=`<a href="${f(n>1?n-1:20)}" aria-label="Previous design">‹</a><a href="index.html">${n} of 20</a><a href="${f(n<20?n+1:1)}" aria-label="Next design">›</a>`;const s=document.createElement('style');s.textContent='#pv{position:fixed;left:10px;bottom:10px;z-index:9999;display:flex;background:#111;color:#fff;border-radius:20px;font:500 13px/32px system-ui,sans-serif;opacity:.82}#pv a{color:#fff;text-decoration:none;padding:0 9px;min-width:32px;text-align:center}#pv:hover{opacity:1}@media print{#pv{display:none}}';document.head.append(s);document.body.append(b)})}
