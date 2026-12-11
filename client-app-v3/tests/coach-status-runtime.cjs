/* Actual built runtime/SDK and synthetic APIs. This never authenticates a real account. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{JSDOM,ResourceLoader,VirtualConsole}=require('jsdom');
const root=path.resolve(__dirname,'..'),browser=fs.readFileSync(path.join(root,'tests/browser/mobile-coach-flow.cjs'),'utf8');
const fixtureCode=browser.slice(browser.indexOf('const ids='),browser.indexOf('async function checkNoOverflow'));
const {fixture,routeApi,ids}=new Function('crypto','Buffer',fixtureCode+';return {fixture,routeApi,ids};')(crypto,Buffer),store=fixture(),errors=[];let statusCalls=0;
const callEvent={id:'30000000-0000-4000-8000-000000000001',client_id:ids.client,coach_id:ids.coach,occurred_at:'2026-11-10T09:00:00Z',source_title:'Synthetic matched call',source_url:'https://fathom.video/calls/123',source_hash:'synthetic-hash',summary:'A synthetic goal review',action_items:[],decisions:['Keep it manageable'],processing_status:'received',review_status:'pending'},goalVersions=[];
store.tables.coach_client_roadmaps=[{client_id:ids.client,coach_id:ids.coach,revision:1,payload:{version:1,phase:'Synthetic private priority',destination:'Original direction',evidence:'Dated synthetic evidence',goals:[{id:'S1',title:'Useful goal',status:'agreed',detail:'Original agreement'}],trajectory:[{label:'Next review',detail:'Agree before progressing'}],scorecard:'Agreed measures',coach:'Private follow-up',next_call:'Confirm the minimum',review:'Proposed, not booked',sources:[]}}];
class Local extends ResourceLoader{fetch(url){const value=new URL(url);if(value.hostname!=='localhost')return null;const file=path.join(root,value.pathname);return fs.existsSync(file)&&fs.statSync(file).isFile()?Promise.resolve(fs.readFileSync(file)):null;}}
class Socket{constructor(){this.readyState=0;}addEventListener(){}removeEventListener(){}send(){}close(){this.readyState=3;}}
const virtualConsole=new VirtualConsole();virtualConsole.on('jsdomError',error=>errors.push(error.message));
const dom=new JSDOM(fs.readFileSync(path.join(root,'index.html'),'utf8'),{url:'http://localhost/',resources:new Local(),runScripts:'dangerously',pretendToBeVisual:true,virtualConsole,beforeParse(w){
 w.Response=Response;w.Headers=Headers;w.Request=Request;w.WebSocket=Socket;w.matchMedia=()=>({matches:true,addEventListener(){},removeEventListener(){}});w.HTMLElement.prototype.scrollIntoView=function(){};w.scrollTo=()=>{};
 w.fetch=async(input,options={})=>{
  const url=new URL(typeof input==='string'?input:input.url,'http://localhost/');
  if(url.pathname==='/rest/v1/rpc/roadmap_call_context')return new Response(JSON.stringify({client_id:ids.client,coach_id:ids.coach,events:[callEvent],versions:[]}),{headers:{'Content-Type':'application/json'}});
  if(url.pathname==='/rest/v1/rpc/roadmap_goal_history')return new Response(JSON.stringify(goalVersions),{headers:{'Content-Type':'application/json'}});
  if(url.pathname==='/rest/v1/rpc/finish_roadmap_call_review'){callEvent.review_status='reviewed';return new Response(JSON.stringify({client_id:ids.client,coach_id:ids.coach,event_id:callEvent.id,status:'reviewed'}),{headers:{'Content-Type':'application/json'}});}
  if(url.pathname==='/rest/v1/rpc/review_roadmap_call_goal'){
   const args=JSON.parse(options.body),row=store.tables.coach_client_roadmaps[0];assert.equal(args.p_client,ids.client);assert.equal(args.p_event,callEvent.id);assert.equal(args.p_source_hash,callEvent.source_hash);assert.equal(args.p_expected_revision,row.revision);assert.equal(args.p_confirm,false);
   goalVersions.push({client_id:ids.client,coach_id:ids.coach,revision:row.revision,changed_at:new Date().toISOString(),reason:'Synthetic previous agreement',goal:JSON.parse(JSON.stringify(row.payload.goals[0]))});
   row.payload.goals[0]={...row.payload.goals[0],...args.p_change,target_status:'proposed',measure_status:'proposed'};row.revision++;goalVersions.push({client_id:ids.client,coach_id:ids.coach,revision:row.revision,changed_at:new Date().toISOString(),reason:args.p_reason,goal:row.payload.goals[0]});return new Response(JSON.stringify(row),{headers:{'Content-Type':'application/json'}});
  }
  if(url.pathname==='/rest/v1/rpc/save_coach_client_roadmap'){
   const args=JSON.parse(options.body),row=store.tables.coach_client_roadmaps[0];assert.equal(args.p_client,ids.client);assert.equal(args.p_expected_revision,row.revision);Object.assign(row,{revision:row.revision+1,payload:args.p_payload});return new Response(JSON.stringify(row),{headers:{'Content-Type':'application/json'}});
  }
  if(url.pathname==='/rest/v1/rpc/coach_operational_status'){
   statusCalls++;return new Response(JSON.stringify({format:'legal-edge-operational-status',coach_id:ids.coach,checked_at:new Date().toISOString(),alerts:{capped:false,enabled_devices:0,pending:1,pending_unattempted:1,failed:0,provider_accepted:0},backup:null,health:{capped:false,keys_with_receipt:0,weekly_reports:15,report_clients:4}}),{headers:{'Content-Type':'application/json'}});
  }
  if(url.hostname==='baxvhilvrhshlfizakak.supabase.co'){
   let response;const headers=Object.fromEntries(new Headers(options.headers||{}));let body;try{body=JSON.parse(options.body||'{}');}catch{body={};}
   await routeApi({request:()=>({url:()=>url.href,method:()=>options.method||'GET',headers:()=>headers,postDataJSON:()=>body}),fulfill:async result=>{response=new Response(result.body,{status:result.status,headers:result.headers});}},store);return response;
  }
  if(url.hostname==='localhost'&&url.pathname==='/playbook/content.json')return new Response(fs.readFileSync(path.join(root,'playbook/content.json')),{headers:{'Content-Type':'application/json'}});
  return new Response(null,{status:204});
 };
}});
const tick=()=>new Promise(resolve=>setTimeout(resolve,10));
async function until(check,label){for(let n=0;n<200;n++){if(check())return;await tick();}throw Error('Actual runtime did not reach '+label+'; status='+dom.window.document.querySelector('#coachReliability')?.textContent+'; calls='+statusCalls+'; '+errors.join('; '));}
(async()=>{
 const w=dom.window,$=selector=>w.document.querySelector(selector);
 await until(()=>w.legalEdgeRuntimeReady&&$('#loginForm')?.onsubmit,'ready login');
 $('#email').value='coach@fixture.invalid';$('#password').value='Synthetic-fixture-password-only';await $('#loginForm').onsubmit({preventDefault(){},submitter:$('#loginForm button[type=submit]')});
 await until(()=>$('#coachHomeFocus')&&$('#coachReliability'),'coach Home status');
 assert.match($('#homeClientDirectory .client-roster-week')?.textContent||'',/^Week [45] · Published$/);
 await new Promise(resolve=>setTimeout(resolve,100));
 assert.equal(statusCalls,0);assert(!$('#coachReliability').open);assert($('#coachReliability').closest('.home-focus-tools'),'status is available inside Coach tools');assert(!$('.home-focus-tools').open);assert(!$('#homeClientDirectory').closest('details'));
 $('#coachReliability').open=true;await until(()=>$('#coachReliability').textContent.includes('15 weekly reports'),'loaded operational metadata');
 const panel=$('#coachReliability');assert.equal(statusCalls,1);w.CoachHomeFocus.arrange();w.CoachReliability.mount();await tick();assert.equal($('#coachReliability'),panel);assert(panel.open);assert.equal(statusCalls,1);
 assert(panel.textContent.includes('No enabled devices'));assert(panel.textContent.includes('No snapshot recorded'));assert(!panel.textContent.includes('Browser Fixture Client'),'aggregate panel contains no client identity');
 const count=w.document.querySelectorAll('*').length;await new Promise(resolve=>setTimeout(resolve,50));assert.equal(w.document.querySelectorAll('*').length,count,'combined observers settle rather than rewrapping');
 assert.equal(w.document.querySelectorAll('#coachReliability').length,1);assert.deepEqual(errors,[]);
 assert($('[data-cr-hub]').closest('.home-focus-tools'),'goal hub stays accessible inside Coach tools');$('.home-focus-tools').open=true;$('[data-cr-hub]').click();await until(()=>$('.cr-client-card [data-cr-client]'),'saved goal hub');assert($('.cr-client-card').textContent.includes('Original direction'));$('.cr-client-card [data-cr-client]').click();await until(()=>$('#coachRoadmap [data-cr-form]'),'direct goal workspace');assert.equal($('[data-client-tab="goals"]').parentElement,$('#clientTabs'),'goals are outside the collapsed details menu');
 await until(()=>$('#coachRoadmap [data-cr-form]'),'full roadmap');await until(()=>$('#cmClientTab option[value="goals"]')?.textContent==='Goals & long-term plan','mobile roadmap label');assert(!$('#coachRoadmap .cr-details').open,'details start closed');assert.equal($('#coachRoadmap .cr-quick-plan').children.length,4);assert(!$('#coachRoadmap .rc-review'),'calls are not loaded before opening details');$('#coachRoadmap [data-cr-edit]').click();assert($('#coachRoadmap .cr-details').open);assert($('#coachRoadmap .cr-editor').open);
 assert(!$('.cr-published').open);assert.equal($('#coachRoadmap .cr-current h3').textContent,'Synthetic private priority');const form=$('[data-cr-form]');form.elements.phase.value='Changed synthetic priority';assert(form.elements.namedItem('phase-training-0'),'phase decision editor is present in the real runtime');form.elements.namedItem('phase-status-0').value='ready';await form.onsubmit({preventDefault(){}});assert.equal(store.tables.coach_client_roadmaps[0].revision,1,'Incomplete coach-reviewed phase is blocked before any save');assert(form.textContent.includes('Before marking this phase'));for(const k of Object.keys(w.CoachingPhasePlan.fields))form.elements.namedItem('phase-'+k+'-0').value='Synthetic coach review decision';form.elements.namedItem('phase-review-0').value='2026-11-23';form.elements.namedItem('goal-measure-0').value='A specific synthetic success measure';await form.onsubmit({preventDefault(){}});await until(()=>$('#coachRoadmap .cr-current h3')?.textContent==='Changed synthetic priority','confirmed private save');assert.equal(store.tables.coach_client_roadmaps[0].revision,2);assert.equal(store.tables.coach_client_roadmaps[0].payload.trajectory[0].plan_status,'ready');
 await until(()=>$('[data-rc-event]'),'source-linked review in built runtime');$('[data-rc-event]').click();let callForm=$('[data-rc-form]');for(const k of ['baseline','target','weekly_actions','success_measure'])callForm.elements.namedItem(k).value='Synthetic specific '+k;callForm.elements.target.dispatchEvent(new w.Event('input',{bubbles:true}));$('[data-cr-add-goal]').click();assert.equal($('[data-rc-form]'),callForm,'adding a goal cannot silently discard a call draft');assert($('[data-cr-save-status]').textContent.includes('call-review draft first'));callForm.elements.review_on.value='2026-11-23';callForm.elements.reason.value='Synthetic call confirms the next useful review';await callForm.onsubmit({preventDefault(){}});await until(()=>store.tables.coach_client_roadmaps[0].revision===3,'call-linked revision');await until(()=>$('[data-goal-history]'),'saved goal history action');$('[data-goal-history]').click();await until(()=>$('.rc-history')?.textContent.includes('Synthetic previous agreement'),'before and after history');assert($('#coachRoadmap').textContent.includes('Synthetic specific target'));assert($('#coachRoadmap').textContent.includes('Specific target · proposed'));
 await until(()=>$('[data-rc-event]'),'fresh review after save');$('[data-rc-event]').click();$('[data-rc-finish]').click();await until(()=>$('.rc-calls')?.textContent.includes('Reviewed'),'finished call receipt');
 const oldDetails=$('#coachRoadmap .cr-details');$('#coachRoadmap [data-cr-refresh]').click();await until(()=>$('#coachRoadmap .cr-details')&&$('#coachRoadmap .cr-details')!==oldDetails&&$('#coachRoadmap .rc-review'),'refreshed expanded details');assert($('#coachRoadmap .cr-details').open,'refresh preserves the open detail view');assert.equal(w.document.querySelectorAll('#coachRoadmap .rc-review').length,1);assert.equal(store.tables.coach_client_roadmaps[0].revision,3,'refresh does not write the plan');
 w.eval('state.clientTab="overview";renderClientWorkspace()');await until(()=>$('#coachRoadmap .cr-current h3')?.textContent==='Changed synthetic priority','private save/reload');assert($('#coachRoadmap').textContent.includes('Synthetic specific target'));const settled=w.document.querySelectorAll('*').length;await new Promise(r=>setTimeout(r,70));assert.equal(w.document.querySelectorAll('*').length,settled,'roadmap/mobile observers settle');assert.deepEqual(errors,[]);
 const reviewId='40000000-0000-4000-8000-000000000001';
 store.tables.checkins.push({id:reviewId,client_id:ids.client,submitted_at:new Date().toISOString(),source_system:'client_weekly_v3',
  energy:8,sleep:6,stress:4,next_week_availability:'Book Tuesday training',original_answers:{'Strength sessions completed':0,'Days following the food plan':5,'Food this week':'Pack lunch'}});
 store.tables.client_files.push({id:'audit-voice',client_id:ids.client,file_type:'checkin_audio',notes:'Weekly check-in '+reviewId});
 let scrollTarget;w.HTMLElement.prototype.scrollIntoView=function(){if(this.dataset.checkinCard||this.dataset.coachReview)scrollTarget=this;};
 w.eval('state.client=null;state.coachView="reviews";renderCoach()');
 await until(()=>w.document.querySelector('[data-review-checkin="'+reviewId+'"]'),'check-in queue row');
 const row=$('[data-review-checkin="'+reviewId+'"]');
 assert.match(row.closest('article').textContent,/0 strength sessions.*5 \/ 7 food-plan days/s);
 row.click();
 await until(()=>scrollTarget?.dataset.checkinCard===reviewId,'full answer card opened at the top');
 assert(scrollTarget.open);
 assert.match(scrollTarget.textContent,/Pack lunch/);
 assert.match(scrollTarget.textContent,/Book Tuesday training/);
 const voice=scrollTarget.querySelector('[data-play-checkin-audio="audit-voice"]'),reply=scrollTarget.querySelector('[data-coach-review]');
 assert(voice&&reply&&voice.compareDocumentPosition(reply)&w.Node.DOCUMENT_POSITION_FOLLOWING,'Voice note precedes the coach reply');
 w.eval('state.role="client";state.clientView="today";show("#clientApp");renderClient()');await tick();assert(!$('#clientApp #coachRoadmap'));assert(!$('#clientApp').textContent.includes('Changed synthetic priority'));
 console.log('PASS actual runtime/SDK synthetic login, on-demand status, private roadmap save/reload, mobile navigation label, client invisibility and settled combined observers.');
 await w.eval('db.auth.dispose()');w.close();
})().catch(async error=>{console.error(error);try{await dom.window.eval('db.auth.dispose()');}catch{}dom.window.close();process.exitCode=1;});
