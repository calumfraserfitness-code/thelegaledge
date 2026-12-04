const fs=require('fs'),vm=require('vm'),assert=require('assert'),{JSDOM}=require('jsdom');
const dom=new JSDOM('<main id="clientMain"></main><main id="clientWorkspaceBody"></main>',{runScripts:'outside-only'}),w=dom.window;
const session={id:'s',week_id:'draft',title:'Lower',session_date:'2026-10-09',source_system:'legacy_client_session_logs',source_metadata:{client_id:'old-a',exercises_logged:[{exercise_id:'e',exercise_name:'Squat',sets:[{set_number:1,weight_kg:20,reps_completed:8},{set_number:2,weight_kg:null,reps_completed:null}]}]}};
let resolveRows;Object.assign(w,{state:{user:{id:'u'},client:{id:'a',source_id:'old-a',weight_unit:'lbs'},data:{weeks:[],sessions:[session,{...session,id:'other',source_metadata:{client_id:'old-b',exercises_logged:[{exercise_id:'x',exercise_name:'Other client exercise',sets:[]}]}}],exerciseLogs:[{client_id:'a',training_session_id:'s',source_metadata:{source_exercise_id:'e'},set_number:1,load:44.092,load_unit:'lb',reps:8}]}},$:s=>w.document.querySelector(s),esc:s=>String(s??'').replace(/</g,'&lt;'),fmt:s=>s,progressDashboardMarkup:()=>'<p>Charts</p>',clientTraining(){w.$('#clientMain').innerHTML='Training';},coachTraining(){w.$('#clientWorkspaceBody').innerHTML='Programme';},loadClientData:async()=>{},query:()=>new Promise(r=>resolveRows=r),db:{rpc:()=>{}}});
vm.runInContext(fs.readFileSync(__dirname+'/../workout-history.js','utf8'),dom.getInternalVMContext());
w.document.body.innerHTML=w.progressDashboardMarkup();assert.equal(w.document.querySelectorAll('tbody tr').length,0,'Closed history must not build hundreds of hidden set rows');const box=w.document.querySelector('.wh-history');box.open=true;box.dispatchEvent(new w.Event('toggle'));assert.equal(w.document.querySelectorAll('.wh-workout').length,1);assert.equal(w.document.querySelectorAll('tbody tr').length,2);assert(w.document.body.textContent.includes('44.1'));assert(w.document.body.textContent.includes('—'));
w.state.client.weight_unit='kg';assert(w.WorkoutHistory.markup(true).includes('20 kg × 8 reps'));
assert(!w.WorkoutHistory.markup().includes('Other client exercise'));
const savedData=w.state.data;w.state.data={...savedData,sessions:Array.from({length:1000},(_,i)=>({...session,id:'history-'+i})),exerciseLogs:[]};const collapsed=w.WorkoutHistory.markup();assert(collapsed.includes('1000 sessions'));assert(collapsed.length<500,'A long client history must not expand into thousands of hidden nodes on Training');w.state.data=savedData;
// Current and previous actual sessions with matched set numbers and mixed changes.
w.state.data={weeks:[{id:'week',client_id:'a'}],sessions:[{id:'new',week_id:'week',title:'Leg day',session_date:'2026-10-16'},{id:'old',week_id:'week',title:'Leg day',session_date:'2026-10-09'}],exercises:[{id:'e',name:'Squat'}],exerciseLogs:[
{client_id:'a',training_session_id:'new',program_exercise_id:'e',set_number:1,load:25,load_unit:'kg',reps:10,performed_at:'2026-10-16T15:00:00Z'},
{client_id:'a',training_session_id:'new',program_exercise_id:'e',set_number:2,load:20,load_unit:'kg',reps:8},
{client_id:'a',training_session_id:'new',program_exercise_id:'e',set_number:3,load:20,load_unit:'kg',reps:10},
{client_id:'a',training_session_id:'old',program_exercise_id:'e',set_number:1,load:44.092452,load_unit:'lb',reps:12},
{client_id:'a',training_session_id:'old',program_exercise_id:'e',set_number:2,load:20,load_unit:'kg',reps:8},
{client_id:'b',training_session_id:'new',exercise_name:'PRIVATE',set_number:1,load:99,reps:9}]};
const markup=w.WorkoutHistory.markup(true);assert(markup.includes('25 kg × 10 reps'));assert(markup.includes('20 kg × 12 reps'));assert(markup.includes('↑ +5 kg'));assert(markup.includes('↓ −2 reps'));assert(markup.includes('— Same'));assert(markup.includes('— Baseline'));assert(markup.includes('Last logged'));assert(!markup.includes('PRIVATE'));assert(markup.indexOf('2026-10-16')<markup.indexOf('2026-10-09'));
w.document.body.innerHTML='<main id="clientMain"></main><main id="clientWorkspaceBody"></main>';w.clientTraining();assert(w.$('#clientMain .wh-history'));w.coachTraining();assert(w.$('#clientWorkspaceBody .wh-history'));
w.state.data.sessions.push({id:'complete-unlogged',week_id:'week',programme_day_id:'circuit',title:'Kettlebell circuit',session_date:'2026-10-23',status:'completed',completed_at:'2026-10-23T12:00:00Z'});
w.state.data.sessions[0].programme_day_id='circuit';
w.state.data.sessions[0].status='completed';
w.state.data.sessions[1].programme_day_id='circuit';
const focused=w.WorkoutHistory.focusMarkup(w.state.data.sessions.at(-1),[{id:'e',name:'Squat',sets:3,reps:'12–15',progression_notes:'Reach 15 clean reps first.'}]);
assert(focused.includes('No exercise sets recorded'));assert(focused.includes('25 kg × 10 reps'));assert(focused.includes('↑ +5 kg'));assert(focused.includes('↓ −2 reps'));assert(focused.includes('3 × 12–15'));assert(focused.includes('Reach 15 clean reps first.'));
assert(w.WorkoutHistory.markup(true).includes('Marked complete, but no exercise sets were saved'));
w.state.data=savedData;
w.state.client={id:'b',source_id:'old-b',weight_unit:'kg'};assert(!w.WorkoutHistory.markup().includes('Squat'));
(async()=>{w.state.client={id:'a',source_id:'old-a'};const pending=w.loadClientData('a');await new Promise(r=>setImmediate(r));w.state.client={id:'b',source_id:'old-b'};resolveRows([{id:'leaked'}]);await pending;assert(!w.state.data.sessions.some(s=>s.id==='leaked'));console.log('PASS: own imported history across draft weeks, recorded units, blank slots and account-switch race guard.');dom.window.close();})().catch(e=>{console.error(e);process.exitCode=1;});
