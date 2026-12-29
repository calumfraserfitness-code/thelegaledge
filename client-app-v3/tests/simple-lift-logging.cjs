const fs=require('fs'),vm=require('vm'),assert=require('assert'),{JSDOM}=require('jsdom');
const dom=new JSDOM('',{runScripts:'outside-only'}),w=dom.window;
Object.assign(w,{state:{client:{id:'j',weight_unit:'lbs'},selectedSessionId:'today',data:{exerciseLogs:[{client_id:'other',training_session_id:'new',program_exercise_id:'e',set_number:1,load:100,reps:20,performed_at:'2026-10-12'},{client_id:'j',training_session_id:'last',program_exercise_id:'e',set_number:1,load:20,load_unit:'kg',reps:9,performed_at:'2026-10-08'},{client_id:'j',training_session_id:'older',program_exercise_id:'e',set_number:2,load:15,load_unit:'kg',reps:12,performed_at:'2026-10-01'}]}},exerciseTrackingMode:()=> 'reps',fmt:s=>s,exerciseCard:()=>'<article class="exercise-card"><div class="exercise-title"><h3>Bench press</h3><a href="https://example.invalid/demo">Watch video</a></div><div class="prescription-grid"><div><strong>2</strong></div><div><strong>8</strong></div><div><strong>60s</strong></div><div><strong>—</strong></div></div><details><summary>Log my sets</summary><form data-exercise-log="e">'+[1,2].map(i=>'<div class="set-log-row"><b>Set '+i+'</b><small class="last-set">Old mixed history</small><label>Reps<input name="reps_'+i+'" value="8"></label><label>Weight (lb)<input name="load_'+i+'" value="40"></label><label>RIR<input name="rir_'+i+'"></label></div>').join('')+'<button class="btn primary">Save workout sets</button></form></details></article>'});
vm.runInContext(fs.readFileSync(__dirname+'/../simple-lift-logging.js','utf8'),dom.getInternalVMContext());
w.document.body.innerHTML=w.exerciseCard({id:'e',sets:2,reps:'6-8,10-12',load:'One 5 lb dumbbell'},true);
const d=w.document;
assert(d.querySelector('article>details').open,'Logging visible immediately');
assert.equal(d.querySelector('.exercise-title a').textContent,'Watch demo');
assert.deepEqual([...d.querySelectorAll('.lift-prescription strong')].map(x=>x.textContent),['2','8','60s']);
assert.equal(d.querySelector('[name=load_1]').getAttribute('aria-label'),'Set 1 weight (lb)');
assert(d.querySelector('.last-set').textContent.includes('9 reps44.1 lb'),'Previous kg converts to current display');
assert(d.querySelectorAll('.last-set')[1].title.includes('No previous set logged'),'Do not mix in a different older session');
assert.equal(d.querySelector('input[name=load_1]').value,'40','Actual current entries unchanged');
assert.equal(d.querySelector('input[name=reps_1]').value,'8');
assert.equal(d.querySelectorAll('.lift-target')[1].textContent,'10–12 reps');
assert.match(d.querySelector('.lift-load-cue').textContent,/One 5 lb dumbbell/);
assert(d.querySelector('.lift-effort input[name=rir_1]'),'Optional effort remains loggable');
assert(!d.querySelector('.lift-effort').open);assert.equal(d.querySelector('form button').textContent,'Save sets');
assert.equal(d.querySelector('.le-lift-row>label input').name,'load_1');
assert.deepEqual([...d.querySelectorAll('.lift-table-head span')].map(x=>x.textContent),['Set','Last reps','Suggested reps','Weight (lb)','Actual reps']);
for(const row of d.querySelectorAll('.le-lift-row')){
 assert(!row.classList.contains('set-log-row'),'Legacy client grid cannot override the new row');
 assert.equal(row.querySelector(':scope > .le-lift-weight input').name.replace('load_',''),row.querySelector(':scope > .le-lift-reps input').name.replace('reps_',''),'Explicit weight and rep columns match the set');
 assert.equal(row.querySelectorAll(':scope > label input').length,2,'Exactly two visible entry fields');
 assert.equal(row.querySelectorAll(':scope > label input[name^=reps_]').length,1,'One actual rep input');
 assert.equal(row.querySelector(':scope > .lift-target').querySelectorAll('input').length,0,'Recommendation read-only');
 assert.equal(row.querySelector(':scope > .last-set').querySelectorAll('input').length,0,'History read-only');
 assert.equal(row.querySelector('input[name^=reps_]').placeholder,'—','Do not mistake target for actual entry');
}

const originalHistory=w.state.data.exerciseLogs;w.state.data.exerciseLogs=[{client_id:'j',training_session_id:'last',program_exercise_id:'e',set_number:1,load:40,load_unit:'lb',reps:10,rir:2,performed_at:'2026-10-08'},{client_id:'j',training_session_id:'last',program_exercise_id:'e',set_number:2,load:40,load_unit:'lb',reps:11,rir:2,performed_at:'2026-10-08'}];
let rx={id:'e',name:'Bench press',sets:2,reps:'8-12'};w.document.body.innerHTML=w.exerciseCard(rx,true);assert.equal(d.querySelectorAll('.lift-target')[0].textContent,'11 reps');assert.equal(d.querySelectorAll('.lift-target')[1].textContent,'12 reps');
w.state.data.exerciseLogs.forEach(r=>r.reps=12);w.document.body.innerHTML=w.exerciseCard(rx,true);assert(d.querySelector('.lift-target').textContent.includes('8 repsIf ready: 45 lb'));assert.equal(d.querySelector('[name=load_1]').value,'40','Suggestions never overwrite actual entries');
w.state.data.exerciseLogs[1].rir=0;w.document.body.innerHTML=w.exerciseCard(rx,true);assert(!d.querySelector('.lift-target').textContent.includes('45 lb'));w.state.data.exerciseLogs[1].rir=2;w.document.body.innerHTML=w.exerciseCard({...rx,progression_notes:'Deload'},true);assert(!d.querySelector('.lift-target').textContent.includes('45 lb'));
w.state.data.exerciseLogs=originalHistory;
w.currentExerciseChoice=()=> 'Machine chest press';
w.document.body.innerHTML=w.exerciseCard({id:'e',name:'Dumbbell bench press',sets:2,reps:'8'},true);
assert(w.document.querySelector('.last-set').title.includes('No previous set logged'),'Different movement history must not follow a swap');
const training=fs.readFileSync(__dirname+'/../app-v2.js','utf8');
vm.runInContext(training.slice(training.indexOf('function programDayExercises('),training.indexOf('function coachTraining()',training.indexOf('function programDayExercises('))),dom.getInternalVMContext());
const lift={id:'prescribed',sets:3,reps:'6–8,6–8,10–12',drop_sets:1,rir:2};
Object.assign(w.state.data,{programs:[{days:[{id:'upper',exercises:[lift]}]}],exerciseBank:[],weeks:[{id:'light',week_start:'2026-12-14'},{id:'regular',week_start:'2026-12-21'}]});
const assigned={programme_day_id:'upper',training_type:'weights',week_id:'light',source_metadata:{deload:{week_start:'2026-12-14',working_sets:2}}};
const reduced=w.exercisesForSession(assigned)[0];
assert.deepStrictEqual([reduced.id,reduced.sets,reduced.reps,reduced.drop_sets,reduced.rir],['prescribed',2,'6–8,6–8',0,null]);
assert.equal(w.exercisesForSession({...assigned,week_id:'regular'})[0].sets,3,'A copied session cannot carry a deload into the next week');
assert.equal(lift.sets,3,'The shared programme is preserved');
console.log('PASS: open set logging, weight before reps, unit conversion, latest-session-only and movement-specific history, ownership and current values preserved.');dom.window.close();

