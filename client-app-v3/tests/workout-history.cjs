const fs=require('fs'),vm=require('vm'),assert=require('assert'),{JSDOM}=require('jsdom');
const dom=new JSDOM('<main id="clientMain"></main><main id="clientWorkspaceBody"></main>',{runScripts:'outside-only'}),w=dom.window;
const session={id:'s',week_id:'draft',title:'Lower',session_date:'2026-10-09',source_system:'legacy_client_session_logs',source_metadata:{client_id:'old-a',exercises_logged:[{exercise_id:'e',exercise_name:'Squat',sets:[{set_number:1,weight_kg:20,reps_completed:8},{set_number:2,weight_kg:null,reps_completed:null}]}]}};
let resolveRows;Object.assign(w,{state:{user:{id:'u'},client:{id:'a',source_id:'old-a',weight_unit:'lbs'},data:{weeks:[],sessions:[session,{...session,id:'other',source_metadata:{client_id:'old-b',exercises_logged:[{exercise_id:'x',exercise_name:'Other client exercise',sets:[]}]}}],exerciseLogs:[{client_id:'a',training_session_id:'s',source_metadata:{source_exercise_id:'e'},set_number:1,load:44.092,load_unit:'lb',reps:8}]}},$:s=>w.document.querySelector(s),esc:s=>String(s??'').replace(/</g,'&lt;'),fmt:s=>s,progressDashboardMarkup:()=>'<p>Charts</p>',clientTraining(){w.$('#clientMain').innerHTML='Training';},coachTraining(){w.$('#clientWorkspaceBody').innerHTML='Programme';},coachProgress(){w.$('#clientWorkspaceBody').innerHTML='Progress';},loadClientData:async()=>{},query:()=>new Promise(r=>resolveRows=r),db:{rpc:()=>{}}});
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
const checkinStatus=w.CheckinStatus;
w.CheckinStatus={week:()=> '2026-10-19',localDate:d=>d.toISOString().slice(0,10)};
const baseline=w.WorkoutHistory.trainingBaseline(w.state.client,w.state.data,new Date('2026-10-23T12:00:00Z'));
assert.equal(baseline.baseline.count,2,'A completion with no rep sets is not a recorded workout.');
assert.equal(baseline.baseline.sets,2.5);
assert.equal(baseline.baseline.reps,24);
assert.equal(Math.round(baseline.baseline.volume),505,'Convert the previous load before averaging the two workout totals.');
assert.equal(baseline.latest.session.id,'new');
assert.equal(baseline.similar.count,1,'Exclude the comparison workout itself.');
assert.equal(baseline.weekly[0].workouts,0);
assert.equal(baseline.weekly[1].workouts,1);
w.state.data.programs=[{status:'active',days:[{id:'circuit',title:'Leg day',exercises:[{id:'e',name:'Squat',sets:3,reps:'8–12'}]}]}];
w.coachTraining();
const volume=w.$('#coachWorkoutVolume');
assert.equal(w.$('#clientWorkspaceBody').firstElementChild,volume,'Volume appears above the workout decisions.');
assert(!volume.closest('details'),'The volume panel must be visible without opening a disclosure.');
const weeklyList=volume.querySelector('ul[aria-label="Weekly workout totals"]');
assert(weeklyList&&!weeklyList.closest('details'),'Weekly totals must be directly visible.');
assert(volume.textContent.includes('Previous four full weeks'));
assert(volume.textContent.includes('610 kg·reps'));
assert(weeklyList.textContent.includes('610 kg·reps'));
assert(w.$('#coachWorkoutResults'),'Lift decisions remain directly available beneath volume.');
w.coachProgress();
assert(w.$('#coachWorkoutVolume'),'Volume is also visible on the coach Progress tab.');
w.CheckinStatus=checkinStatus;
const review=w.WorkoutHistory.reviewLift,target={name:'Squat',sets:2,reps:'8-10,10–12',rir:'2'};
const lift=(date,reps,load=40,rir=2)=>({date,sets:reps.map((count,i)=>({set_number:i+1,reps:count,load,load_unit:'kg',rir}))});
const good=[lift('2026-10-22',[10,12]),lift('2026-10-15',[10,12])];
const decide=(rows,recovery='normal')=>review(target,rows,'kg',recovery,'2026-10-23');
assert.equal(decide(good).label,'Consider adding load');
assert.equal(decide(good,'unknown').label,'Confirm recovery before progressing');
assert.equal(decide(good,'poor').label,'Hold while recovery is poor');
assert.equal(decide([lift('2026-10-22',[10,12],40,null),good[1]]).label,'Hold and confirm effort');
assert.equal(decide([lift('2026-10-22',[10,12],45),good[1]]).label,'Hold and compare like for like');
assert.equal(decide([lift('2026-10-22',[8,10]),good[1]]).label,'Consider adding a rep');
assert.equal(decide([lift('2026-10-22',[8,10]),good[1]],'poor').label,'Review reducing load or sets');
assert.equal(decide([lift('2026-10-22',[7,9]),lift('2026-10-15',[7,9])]).label,'Review reducing load or sets');
assert.equal(decide([lift('2026-10-22',[10]),good[1]]).label,'Hold and complete the log');
assert.equal(decide([lift('2026-10-01',[10,12])]).label,'Get a fresh log');
w.CheckinStatus={week:()=> '2026-10-19',localDate:d=>d.toISOString().slice(0,10)};
w.state.role='coach';
const weekly=w.WorkoutHistory.focusMarkup(w.state.data.sessions.at(-1),[{id:'e',name:'Assisted Pull-Ups',sets:3,reps:'8–12'}],'poor',new Date('2026-10-23T12:00:00Z'));
assert(weekly.includes('Week-by-week lift log'));assert(weekly.includes('Coach review'));
assert(!weekly.includes('Consider adding load'));
w.state.role=undefined;
w.CheckinStatus=checkinStatus;
w.state.data=savedData;
w.state.client={id:'b',source_id:'old-b',weight_unit:'kg'};assert(!w.WorkoutHistory.markup().includes('Squat'));
(async()=>{w.state.client={id:'a',source_id:'old-a'};const pending=w.loadClientData('a');await new Promise(r=>setImmediate(r));w.state.client={id:'b',source_id:'old-b'};resolveRows([{id:'leaked'}]);await pending;assert(!w.state.data.sessions.some(s=>s.id==='leaked'));console.log('PASS: own imported history across draft weeks, recorded units, blank slots and account-switch race guard.');dom.window.close();})().catch(e=>{console.error(e);process.exitCode=1;});
