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
