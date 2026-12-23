const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{JSDOM}=require('jsdom');
const dom=new JSDOM('<main id="clientMain"></main><main id="clientWorkspaceBody"></main>',{runScripts:'outside-only'}),w=dom.window,d=w.document;
const move={id:'e-a',name:'Squat',sets:2,reps:'8',rest_seconds:60};
const week={id:'week',client_id:'client',week_start:'2026-12-21',published:true};
const programmes=[{id:'p',client_id:'client',status:'active',name:'Foundation',days:[
 {id:'a',title:'Full body A',day_index:0,training_type:'weights',exercises:[move]},
 {id:'b',title:'Full body B',day_index:1,training_type:'weights',exercises:[{...move,id:'e-b',name:'Row'}]},
 {id:'backup',title:'Home backup',day_index:2,training_type:'weights',exercises:[]}]},
 {id:'draft',client_id:'client',status:'draft',name:'Draft',days:[{id:'draft-day',title:'Unpublished draft',exercises:[]}]},
 {id:'foreign',client_id:'other',status:'active',name:'Not this client',days:[{id:'private',title:'Private workout',exercises:[]}]}];
const sessions=[{id:'b-session',week_id:week.id,programme_day_id:'b',title:'Full body B',session_date:'2026-12-22',status:'planned',training_type:'weights'},
 {id:'a-session',week_id:week.id,programme_day_id:'a',title:'Full body A',session_date:'2026-12-24',status:'completed',training_type:'weights'}];
Object.assign(w,{state:{role:'coach',user:{id:'coach'},client:{id:'client',weight_unit:'kg'},data:{programs:programmes,sessions,weeks:[week],exerciseLogs:[],exercises:[move]}},
 $:s=>d.querySelector(s),esc:v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),fmt:s=>s,currentWeek:()=>week,progressDashboardMarkup:()=>'<p>Progress</p>',loadClientData:async()=>true,
 coachTraining(){w.$('#clientWorkspaceBody').innerHTML='<section class="programme">Full original programme</section>';},
 coachProgress(){w.$('#clientWorkspaceBody').innerHTML='Progress';},
 clientTraining(){const host=w.$('#clientMain');host.innerHTML='<div class="training-category-tabs">Training</div><div class="session-picker"><button class="session-tile" data-open-session="b-session">Full body B</button></div>';host.querySelector('button').onclick=()=>{w.state.selectedSessionId='b-session';};},
 clientProgress(){w.$('#clientMain').innerHTML=w.progressDashboardMarkup();},db:{rpc(){}},query:async()=>[]});
vm.runInContext(fs.readFileSync(__dirname+'/../quick-training.js','utf8'),dom.getInternalVMContext());
vm.runInContext(fs.readFileSync(__dirname+'/../workout-history.js','utf8'),dom.getInternalVMContext());
vm.runInContext(fs.readFileSync(__dirname+'/../coach-change-log.js','utf8'),dom.getInternalVMContext());
const snapshot=JSON.stringify(w.state.data);
w.coachTraining();
const host=w.$('#clientWorkspaceBody'),launcher=w.$('#qtWorkoutLauncher'),cards=[...launcher.querySelectorAll('[data-qt-open]')];
assert.equal(host.firstElementChild,launcher,'Direct workouts come before anything else.');
assert.deepEqual(cards.map(b=>b.dataset.qtOpen),['b','a','backup'],'This week first; active backups remain available, drafts and other clients do not leak.');
assert(!launcher.textContent.includes('Unpublished draft'));assert(!launcher.textContent.includes('Private workout'));
assert(!w.$('#qtEditor').closest('details').open);assert(!w.$('.qt-full-programme').open);
assert(!w.$('#coachWorkoutVolume').closest('details').open);
assert.equal(host.lastElementChild,w.$('#coachWorkoutVolume').closest('details'));
cards[0].click();
assert(w.$('#qtEditor').closest('details').open,'One tap opens the existing editor.');
assert.equal(w.$('#qtDay').value,'b');assert.equal(w.$('#qtForm [name=title]').value,'Full body B');
assert.equal(w.$('#qtForm [data-name]').value,'Row');assert.equal(w.$('[data-qt-open="b"]').getAttribute('aria-expanded'),'true');
assert.equal(w.$('#clientWorkspaceBody').firstElementChild.id,'qtWorkoutLauncher');
assert.equal(JSON.stringify(w.state.data),snapshot,'Navigation does not change workouts, nutrition or session records.');
const stale=w.$('[data-qt-open="a"]');w.state.client={id:'other',weight_unit:'kg'};stale.click();assert.equal(w.$('#qtDay').value,'b','A stale account card cannot open another client editor.');
w.state.client={id:'client',weight_unit:'kg'};w.state.role='client';w.clientTraining();
const client=w.$('#clientMain'),tile=w.$('.session-tile');assert(tile.querySelector('.wh-open-workout'));assert(client.querySelector('.session-picker').compareDocumentPosition(client.querySelector('.wh-training-analytics'))&w.Node.DOCUMENT_POSITION_FOLLOWING);
assert(!client.querySelector('.wh-training-analytics').open);tile.click();assert.equal(w.state.selectedSessionId,'b-session','Existing client workout click continues to work.');
w.clientProgress();assert(w.$('#clientMain .wh-client-volume'));w.state.role='coach';w.coachProgress();assert(w.$('#coachWorkoutVolume'));
dom.window.close();console.log('PASS direct coach workout launcher, account scope, current-week ordering, one-tap editor, client workout priority, collapsed analytics and untouched data.');
