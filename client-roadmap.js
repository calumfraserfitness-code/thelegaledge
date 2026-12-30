(function(){
'use strict';
if(typeof renderClient!=='function'||typeof clientProgress!=='function')return;
const title='2027 roadmap · Client plan', oldTitles=/^2027 (roadmap · Option B|execution · Your weekly checklist|progress · Your strength baseline)$/;
const main=()=>document.getElementById('clientMain');
const nav=()=>document.getElementById('clientNav');
const eligible=()=>!!state.client&&['client','coach'].includes(state.role)&&(state.preview||(state.client.onboarding_status==='complete'&&state.client.plan_status==='published'));
const el=(tag,cls)=>{const n=document.createElement(tag);if(cls)n.className=cls;return n};
const clean=x=>esc(String(x??''));
const rows=()=> (state.data?.coachingGuidance||[]).filter(r=>r.published&&r.client_id===state.client?.id);
function model(){
 const row=rows().find(r=>r.title===title);
 const data={focus:'Your current coaching plan',subtitle:'Build a routine that works for you.',phases:[],actions:[],review:'Agree the next milestone at your coaching check-in.'};
 if(row){for(const line of String(row.body||'').split(/\r?\n/)){const [key,...rest]=line.split(':');const value=rest.join(':').trim();const parts=value.split('|').map(s=>s.trim());if(key==='Focus')data.focus=value;else if(key==='Subtitle')data.subtitle=value;else if(key==='Phase'&&parts.length===3)data.phases.push(parts);else if(key==='Action'&&parts.length===2)data.actions.push(parts);else if(key==='Review')data.review=value;}}
 if(!data.phases.length){data.phases=[['Now','Follow your current plan','Work through the training and nutrition already agreed with your coach.'],['Next check-in','Review progress','Agree the next milestone together.']];data.subtitle='Your coach will confirm future milestones with you.';}
 if(!data.actions.length)data.actions=[['Training','Follow your published plan.'],['Nutrition','Keep to your agreed routine.'],['Check-in','Share what is working and what needs to change.']];
 return data;
}
function go(view){if(!eligible())return;state.clientView=view;renderClient();}
function addNav(){const n=nav();if(!n||!eligible()||n.classList.contains('hidden'))return;let b=n.querySelector('[data-client-view="roadmap"]');if(!b){b=el('button');b.type='button';b.dataset.clientView='roadmap';b.innerHTML='<span aria-hidden="true">⌁</span>Roadmap';const before=n.querySelector('[data-client-view="progress"]');n.insertBefore(b,before||null);}n.classList.add('le-nav-roadmap');n.querySelectorAll('[data-client-view]').forEach(x=>{x.classList.toggle('active',x.dataset.clientView===state.clientView);if(x.dataset.clientView===state.clientView)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current');});}
function roadmapLink(){const b=el('button','le-roadmap-link');b.type='button';b.innerHTML='<span><strong>Your roadmap</strong><small>See your phases and next steps</small></span><span aria-hidden="true">→</span>';b.onclick=()=>go('roadmap');return b}
function compactToday(){if(!eligible()||state.clientView!=='today')return;const root=main()?.querySelector('.pch-goals-summary');if(!root||root.querySelector('.le-roadmap-link'))return;root.querySelector('.pch-goal-details')?.remove();const link=roadmapLink();const heading=root.querySelector('h2');if(heading)heading.textContent='Your plan';root.insertBefore(link,root.querySelector('[data-pch-agreed]')||null);}
function renderRoadmap(){
 const host=main(),m=model();if(!host)return;
 const full=String(state.client.goal_summary||'').replace(/\\n/g,'\n').trim();
 const archived=rows().filter(r=>oldTitles.test(r.title||''));
 host.innerHTML='<div class="le-roadmap"><header class="le-road-hero"><div><p>YOUR 2027 ROADMAP</p><h1>'+clean(m.focus)+'</h1><p class="le-road-sub">'+clean(m.subtitle)+'</p></div><div class="le-road-symbol" aria-hidden="true"><svg viewBox="0 0 120 90" fill="none"><path d="M5 77 L28 57 L49 66 L75 35 L95 43 L115 8" stroke="#d7bb79" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M101 8h14v14" stroke="#d7bb79" stroke-width="3" stroke-linecap="round"/><circle cx="28" cy="57" r="4" fill="#d7bb79"/><circle cx="75" cy="35" r="4" fill="#d7bb79"/></svg></div></header><section><div class="le-section-head"><h2>Your phases</h2><p>Review and adjust with your coach as you go.</p></div><div class="le-timeline">'+m.phases.map(p=>'<article class="le-phase"><div class="le-phase-period">'+clean(p[0])+'</div><div class="le-phase-dot" aria-hidden="true"></div><div class="le-phase-card"><h3>'+clean(p[1])+'</h3><p>'+clean(p[2])+'</p></div></article>').join('')+'</div></section><section><div class="le-section-head"><h2>Weekly priorities</h2></div><div class="le-action-grid">'+m.actions.map(a=>'<article class="le-action"><h3>'+clean(a[0])+'</h3><p>'+clean(a[1])+'</p></article>').join('')+'</div></section><section class="le-review"><div><h2>Next review</h2><p>'+clean(m.review)+'</p></div><button type="button" class="le-outline" data-le-go="progress">View progress →</button></section>'+(full||archived.length?'<details class="le-details"><summary>Full plan and coaching notes</summary>'+(full?'<p class="le-full">'+clean(full)+'</p>':'')+archived.map(r=>'<details><summary>'+clean(r.title)+'</summary><p class="le-full">'+clean(String(r.body||'').replace(/\\n/g,'\n'))+'</p></details>').join('')+'</details>':'')+'</div>';
 host.querySelectorAll('[data-le-go]').forEach(b=>b.onclick=()=>go(b.dataset.leGo));
}
const previousGuidance=typeof coachingGuidanceMarkup==='function'?coachingGuidanceMarkup:null;
if(previousGuidance)coachingGuidanceMarkup=function(){const data=state.data,original=data.coachingGuidance;if(!Array.isArray(original))return previousGuidance.apply(this,arguments);try{data.coachingGuidance=original.filter(r=>r.title!==title&&!oldTitles.test(r.title||''));return previousGuidance.apply(this,arguments);}finally{data.coachingGuidance=original;}};
const tabs=[['overview','Overview'],['strength','Strength'],['body','Body'],['recovery','Recovery'],['photos','Photos'],['details','Details']];
let selected='overview',owner=null;
function classify(n){
 const h=(n.querySelector('.panel-head h2,.panel-head h3,h2,h3')?.textContent||'').trim();
 if(n.matches('.cw-shared-goals'))return 'goals';
 if(n.matches('.ble-panel'))return 'details';
 if(n.matches('#photoForm')||n.querySelector('#photoForm')||/photo/i.test(h))return 'photos';
 if(n.matches('#progressForm,.progress-hero,.progress-metrics,.measurement-panel')||/weight|measurement|weigh.in|log progress|body composition/i.test(h))return 'body';
 if(n.matches('[class*="health"],[class*="recovery"]')||/health|sleep|recovery|wearable|whoop|heart|steps|readiness|activity/i.test(h))return 'recovery';
 if(n.matches('[class*="strength"],[class*="training"],[class*="cardio"]')||/strength|training|workout|session|cardio|volume|personal best|exercise|performance/i.test(h))return 'strength';
 return 'details';
}
function arrangeProgress(){
 const host=main();if(!eligible()||state.clientView!=='progress'||!host||host.querySelector('.le-progress'))return;
 const nodes=[...host.children];if(!nodes.length)return;
 if(owner!==state.client.id){owner=state.client.id;selected='overview';}
 const root=el('div','le-progress');const top=el('header','le-progress-head');top.innerHTML='<div><p>YOUR COACHING</p><h1>Progress</h1></div><button class="le-outline" type="button">View roadmap →</button>';top.querySelector('button').onclick=()=>go('roadmap');root.append(top);
 const tabbar=el('div','le-progress-tabs');tabbar.setAttribute('role','tablist');tabbar.setAttribute('aria-label','Progress sections');root.append(tabbar);
 const panels={};for(const [id,label] of tabs){const btn=el('button');btn.type='button';btn.dataset.leTab=id;btn.id='le-tab-'+id;btn.setAttribute('role','tab');btn.setAttribute('aria-controls','le-panel-'+id);btn.textContent=label;tabbar.append(btn);const p=el('section','le-progress-section');p.id='le-panel-'+id;p.setAttribute('role','tabpanel');p.setAttribute('aria-labelledby',btn.id);panels[id]=p;root.append(p);}
 const overview=panels.overview;let weight='Not logged',weightDate='Latest recorded weight';
 try{const weights=window.LegalEdgeBaseline?.weightHistory?.(state.client,state.data)||[];const last=weights.at(-1);if(last){weight=Number(last.value).toFixed(1)+' '+(state.client.weight_unit==='lbs'?'lb':'kg');weightDate=String(last.date||'Latest reading');}else if(typeof progressData==='function'&&state.client.track_weight!==false){const p=progressData();if(p.entries?.length&&Number.isFinite(p.current))weight=displayWeight(p.current);}}catch(e){}
 let completed=0,planned=0;try{const week=typeof currentWeek==='function'?currentWeek():null;const sessions=(state.data.sessions||[]).filter(s=>week&&s.week_id===week.id&&!['skipped','cancelled'].includes(s.status));completed=sessions.filter(s=>s.status==='completed').length;planned=sessions.length;}catch(e){}
 overview.innerHTML='<div class="le-overview-grid"><article class="le-stat"><span>Sessions this week</span><strong>'+ (planned?completed+' / '+planned:'—')+'</strong><small>'+ (planned?'Completed / scheduled':'No scheduled sessions')+'</small></article>'+(state.client.track_weight===false?'':'<article class="le-stat"><span>Latest weight</span><strong>'+clean(weight)+'</strong><small>'+clean(weightDate)+'</small></article>')+'</div><div class="le-section-head"><h2>Explore your progress</h2></div><div class="le-explore">'+[['strength','Strength','Sets, loads and training history'],['body','Body','Weight trend and progress log'],['recovery','Recovery','Sleep and connected health'],['photos','Photos','Private photo history'],['details','Details','Baseline and historical records']].map(t=>'<button type="button" data-le-open="'+t[0]+'"><span><strong>'+t[1]+'</strong><small>'+t[2]+'</small></span><span aria-hidden="true">→</span></button>').join('')+'</div>';
 const more=el('details','le-details');more.innerHTML='<summary>Additional measurements and statistics</summary>';let bodyExtras=0;
 for(const n of nodes){if(n.matches('.page-head,.client-page-head,.client-title')&&!n.querySelector('button,input,form')){n.remove();continue;}if(n.querySelector('h1')&&n.textContent.trim()==='Progress'){n.remove();continue;}const dest=classify(n);if(dest==='goals'){const d=el('details','le-details');d.innerHTML='<summary>Recorded coaching targets</summary>';d.append(n);panels.details.append(d);continue;}if(n.matches('.progress-hero,.progress-metrics,.measurement-panel')){more.append(n);bodyExtras++;}else panels[dest].append(n);}
 if(bodyExtras)panels.body.append(more);
 for(const [id] of tabs)if(id!=='overview'&&!panels[id].children.length){const p=el('p','le-empty');p.textContent='No records available yet.';panels[id].append(p);}
 function select(id){if(!panels[id])return;selected=id;for(const [key] of tabs){panels[key].hidden=key!==id;const b=tabbar.querySelector('[data-le-tab="'+key+'"]');b.setAttribute('aria-selected',String(key===id));b.tabIndex=key===id?0:-1;}}
 tabbar.addEventListener('keydown',e=>{const i=tabs.findIndex(t=>t[0]===selected);let j;if(e.key==='ArrowRight')j=(i+1)%tabs.length;else if(e.key==='ArrowLeft')j=(i+tabs.length-1)%tabs.length;else if(e.key==='Home')j=0;else if(e.key==='End')j=tabs.length-1;else return;e.preventDefault();select(tabs[j][0]);tabbar.querySelector('[data-le-tab="'+tabs[j][0]+'"]').focus();});
 tabbar.querySelectorAll('button').forEach(b=>b.onclick=()=>select(b.dataset.leTab));overview.querySelectorAll('[data-le-open]').forEach(b=>b.onclick=()=>select(b.dataset.leOpen));host.append(root);select(selected);
}
const previousProgress=clientProgress;clientProgress=function(){const result=previousProgress.apply(this,arguments);arrangeProgress();return result;};
const previousRender=renderClient;renderClient=function(){if(eligible()&&state.clientView==='roadmap'){nav()?.classList.remove('hidden');addNav();renderRoadmap();return;}const result=previousRender.apply(this,arguments);addNav();compactToday();return result;};
const style=el('style');style.textContent=`
.le-roadmap,.le-progress{--le-navy:#101e32;--le-gold:#b49152;--le-ink:#17263a;--le-line:#e4e6e9;display:grid;gap:22px;color:var(--le-ink);max-width:980px;margin:0 auto;width:100%;min-width:0}
.le-roadmap h1,.le-progress h1,.le-roadmap h2,.le-progress h2,.le-roadmap h3,.le-progress h3{margin:0;line-height:1.2}
.le-roadmap p,.le-progress p{margin:0;line-height:1.5}
.le-road-hero{position:relative;overflow:hidden;background:linear-gradient(125deg,#101e32,#203754);color:#fff;border-radius:20px;padding:32px;display:flex;align-items:center;justify-content:space-between;gap:16px;box-shadow:0 10px 24px #101e3215}
.le-road-hero p:first-child,.le-progress-head p{font-size:11px;letter-spacing:.13em;font-weight:800;color:#d9bd7d;margin-bottom:12px}
.le-road-hero h1{font-size:clamp(25px,4vw,39px);max-width:600px;color:#fff;letter-spacing:-.025em}
.le-road-hero .le-road-sub{font-size:15px;color:#e5e9ef;margin-top:12px;max-width:580px}
.le-road-symbol{width:125px;flex-shrink:0;opacity:.85}
.le-road-symbol svg{width:100%;height:auto}
.le-section-head{margin:0 0 12px}.le-section-head h2{font-size:21px}.le-section-head p{font-size:13px;color:#5d6877;margin-top:4px}
.le-timeline{display:grid;gap:0}.le-phase{display:grid;grid-template-columns:115px 22px minmax(0,1fr);gap:10px;align-items:stretch;position:relative;padding-bottom:13px}.le-phase-period{font-size:12px;font-weight:800;color:#786034;padding-top:15px;line-height:1.3}
.le-phase-dot{position:relative}.le-phase-dot:before{content:'';position:absolute;top:15px;left:8px;display:block;width:10px;height:10px;border:2px solid #fff;background:#b49152;border-radius:50%;box-shadow:0 0 0 1px #b49152;z-index:1}.le-phase:not(:last-child) .le-phase-dot:after{content:'';position:absolute;left:12px;top:27px;bottom:-13px;width:2px;background:#d9c8a9}
.le-phase-card,.le-action,.le-stat,.le-explore button{background:#fff;border:1px solid var(--le-line);border-radius:13px;padding:16px;min-width:0}.le-phase-card h3,.le-action h3{font-size:16px;letter-spacing:-.01em}.le-phase-card p,.le-action p{font-size:14px;color:#45536a;margin-top:6px}
.le-action-grid,.le-overview-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.le-action{border-top:3px solid #b49152}
.le-review{display:flex;align-items:center;justify-content:space-between;gap:15px;background:#fdfaf2;border:1px solid #dbc9a6;border-radius:14px;padding:18px}.le-review h2{font-size:18px;margin-bottom:6px}.le-review p{font-size:14px}.le-outline{background:#fff;border:1px solid #b49152;border-radius:9px;padding:11px 15px;color:#17263a;font:inherit;font-weight:700;font-size:13px;cursor:pointer;white-space:nowrap}
.le-details{background:#fff;border:1px solid #e4e6e9;border-radius:12px;padding:14px;min-width:0}.le-details summary{cursor:pointer;font-weight:700;font-size:14px;color:#39465b}.le-details[open]>summary{margin-bottom:12px}.le-details>details{margin-top:12px;padding:10px 0;border-top:1px solid #e4e6e9}.le-full{white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px;color:#45536a}
.le-roadmap-link{display:flex;align-items:center;justify-content:space-between;width:100%;border:1px solid #dfcfad;border-radius:12px;background:#fffaf0;color:#17263a;text-align:left;padding:13px;font:inherit;cursor:pointer;gap:10px}.le-roadmap-link strong,.le-roadmap-link small,.le-explore strong,.le-explore small{display:block}.le-roadmap-link small,.le-explore small{font-size:12px;color:#59677a;margin-top:3px}
.le-progress-head{display:flex;justify-content:space-between;align-items:center;gap:14px}.le-progress-head h1{font-size:31px;letter-spacing:-.035em}.le-progress-head p{color:#8f713d;margin-bottom:5px}
.le-progress-tabs{display:flex;gap:6px;max-width:100%;overflow:auto;padding:5px;background:#e9edf2;border-radius:12px;scrollbar-width:thin}.le-progress-tabs button{border:0;background:transparent;color:#45536a;font:inherit;font-size:13px;font-weight:700;border-radius:8px;padding:11px 14px;cursor:pointer;white-space:nowrap;flex:1}.le-progress-tabs button[aria-selected=true]{background:#14263d;color:white;box-shadow:0 2px 6px #101e3222}
.le-progress-section{display:grid;gap:14px;min-width:0}.le-progress-section[hidden]{display:none!important}.le-progress-section>.panel{margin:0;min-width:0}.le-stat{background:#14263d;color:#fff;padding:22px}.le-stat span,.le-stat small{display:block;color:#e0e6ef;font-size:13px}.le-stat strong{font-size:30px;display:block;letter-spacing:-.035em;margin:8px 0 5px;color:#fff}.le-explore{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.le-explore button{display:flex;justify-content:space-between;align-items:center;gap:10px;text-align:left;color:#17263a;font:inherit;cursor:pointer}.le-explore button:hover,.le-roadmap-link:hover,.le-outline:hover{border-color:#9c7940}.le-explore button>span:last-child{color:#9c7940;font-size:20px}.le-empty{padding:18px;background:white;border-radius:12px}
#clientNav.le-nav-roadmap{grid-template-columns:repeat(7,minmax(0,1fr));gap:0}#clientNav.le-nav-roadmap button{min-width:0}
@media(max-width:600px){.le-roadmap,.le-progress{gap:17px}.le-road-hero{padding:22px;border-radius:14px}.le-road-symbol{width:60px}.le-phase{grid-template-columns:75px 17px minmax(0,1fr);gap:6px}.le-phase-period{font-size:11px}.le-phase-dot:before{left:3px}.le-phase:not(:last-child) .le-phase-dot:after{left:7px}.le-phase-card{padding:12px}.le-phase-card p,.le-action p{font-size:13px}.le-action-grid{grid-template-columns:1fr 1fr}.le-action{padding:12px}.le-review{align-items:flex-start;flex-direction:column}.le-stat{padding:15px}.le-stat strong{font-size:25px}.le-explore button{padding:12px}.le-progress-tabs button{padding:10px 11px}.le-progress-head h1{font-size:27px}#clientNav.le-nav-roadmap button{font-size:9px;padding-inline:1px;letter-spacing:-.02em}#clientNav.le-nav-roadmap button span{font-size:18px}}
`;document.head.append(style);
if(eligible()){addNav();compactToday();}
window.LegalEdgeClientRoadmap={model,arrangeProgress};
})();