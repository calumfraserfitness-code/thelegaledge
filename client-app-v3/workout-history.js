/* Read-only dated workout records shared by the coach and client progress views. */
(function(){
 'use strict';
 const numeric=v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v))?Number(v):null;
 const number=v=>numeric(v)===null?'—':Number(v).toLocaleString(undefined,{maximumFractionDigits:1});
 const nameKey=name=>String(name||'').trim().toLowerCase().replace(/\s+/g,' ');
 const dateTime=value=>{const d=new Date(value);return value&&Number.isFinite(+d)?d.toLocaleString(undefined,{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'}):'';};
 function weightValue(r,unit){const n=numeric(r?.load);if(n===null)return null;const source=String(r.load_unit||unit).toLowerCase().replace(/^lbs$/,'lb');if(source!==unit&&source!=='kg'&&source!=='lb')return null;return Math.round(n*(source===unit?1:unit==='lb'?2.2046226218:1/2.2046226218)*10)/10;}
 function actual(r){return [r?.load,r?.reps,r?.duration_seconds,r?.source_metadata?.original_set?.distance_meters].some(v=>numeric(v)!==null);}
 function setText(r,unit){if(!r)return '—';const load=weightValue(r,unit),reps=numeric(r.reps),duration=numeric(r.duration_seconds),distance=numeric(r.source_metadata?.original_set?.distance_meters);return [load!==null?number(load)+' '+unit:null,reps!==null?number(reps)+' reps':null,duration!==null?number(duration)+' sec':null,distance!==null?number(distance)+' m':null].filter(Boolean).join(' × ')||'—';}
 function deltaMarkup(current,previous,unit){
  if(!current||!actual(current))return '<span class="wh-change neutral">— Not logged</span>';
  if(!previous||!actual(previous))return '<span class="wh-change neutral">— Baseline</span>';
  const pairs=[[weightValue(current,unit),weightValue(previous,unit),unit],[numeric(current.reps),numeric(previous.reps),'reps'],[numeric(current.duration_seconds),numeric(previous.duration_seconds),'sec'],[numeric(current.source_metadata?.original_set?.distance_meters),numeric(previous.source_metadata?.original_set?.distance_meters),'m']];
  const comparable=pairs.filter(([a,b])=>a!==null&&b!==null),changes=comparable.filter(([a,b])=>a!==b);
  if(!comparable.length)return '<span class="wh-change neutral">— Not comparable</span>';
  if(!changes.length)return '<span class="wh-change neutral">— Same</span>';
  return changes.map(([a,b,label])=>{const diff=Math.round((a-b)*10)/10;return '<span class="wh-change '+(diff>0?'up':'down')+'">'+(diff>0?'↑ +':'↓ −')+esc(number(Math.abs(diff)))+' '+esc(label)+'</span>';}).join(' ');
 }
 function historyMarkup(expanded=false){
  const d=state.data,c=state.client;if(!c)return '';
  const weeks=new Set((d.weeks||[]).filter(w=>!w.client_id||w.client_id===c.id).map(w=>w.id));
  const logs=(d.exerciseLogs||[]).filter(r=>!r.client_id||r.client_id===c.id);
  const logsBySession=new Map();for(const row of logs){if(!logsBySession.has(row.training_session_id))logsBySession.set(row.training_session_id,[]);logsBySession.get(row.training_session_id).push(row);}
  const sessions=(d.sessions||[]).filter(s=>(!s.client_id||s.client_id===c.id)&&(!s.source_metadata?.client_id||s.source_metadata.client_id===c.source_id)&&(weeks.has(s.week_id)||(s.source_system==='legacy_client_session_logs'&&s.source_metadata?.client_id===c.source_id))&&(s.source_system==='legacy_client_session_logs'||logsBySession.get(s.id)?.some(actual)));
  const owner=esc([state.user?.id,state.role,c.id].join(':'));
  const summary='<summary>Session history <span class="wh-count">'+sessions.length+' recorded workouts</span></summary>';
  if(!expanded)return '<details class="panel wh-history" data-wh-owner="'+owner+'">'+summary+'<p class="wh-intro">'+(sessions.length?'Compare your logged sets, weights and reps.':'No workout sets recorded yet.')+'</p></details>';
  const unit=c.weight_unit==='lbs'||c.weight_unit==='lb'?'lb':'kg';
  const displayName=new Map((d.exercises||[]).map(e=>[e.id,e.name]));
  const prepared=sessions.map(s=>{
   const own=logsBySession.get(s.id)||[],original=s.source_metadata;
   let exercises;
   if(Array.isArray(original?.exercises_logged))exercises=original.exercises_logged.map(ex=>({name:ex.exercise_name,key:nameKey(ex.exercise_name),sets:(ex.sets||[]).map(raw=>{const saved=own.find(l=>l.source_metadata?.source_exercise_id===ex.exercise_id&&Number(l.set_number)===Number(raw.set_number));return saved||{set_number:raw.set_number,load:raw.weight_kg,load_unit:'kg',reps:raw.reps_completed,duration_seconds:raw.duration_seconds,source_metadata:{original_set:raw}};})}));
   else {const names=new Map();for(const row of own){const name=row.exercise_name||displayName.get(row.program_exercise_id)||'Exercise';const key=row.program_exercise_id||nameKey(name);if(!names.has(key))names.set(key,{name,key:name==='Exercise'?'id:'+key:nameKey(name),sets:[]});names.get(key).sets.push(row);}exercises=[...names.values()];}
   exercises=exercises.map(ex=>({...ex,sets:[...ex.sets].sort((a,b)=>Number(a.set_number)-Number(b.set_number))}));
   const lastLog=own.filter(actual).map(r=>r.performed_at).filter(Boolean).sort().pop();
   const imported=s.source_system==='legacy_client_session_logs';
   return {s,exercises,lastLog:imported?null:lastLog,when:imported?s.session_date:(s.completed_at||lastLog||s.session_date)};
  }).sort((a,b)=>String(a.when).localeCompare(String(b.when)));
  const priorByExercise=new Map();
  for(const entry of prepared){
   for(const ex of entry.exercises){ex.prior=priorByExercise.get(ex.key);}
   for(const ex of entry.exercises)if(ex.sets.some(actual))priorByExercise.set(ex.key,{ex,entry});
  }
  return '<details class="panel wh-history">'+summary+'<p class="wh-intro">Latest first. Compare each actual set with the last recorded session for that exercise. <span class="wh-change up">↑ Higher</span> <span class="wh-change down">↓ Lower</span> <span class="wh-change neutral">— Same / no comparison</span></p>'+prepared.reverse().map((entry,i)=>{
   const {s,exercises,lastLog}=entry;
   const recordedDate=s.source_system==='legacy_client_session_logs'?fmt(s.session_date):fmt(entry.when||s.session_date);
   const logged=lastLog?'<small>Last logged '+esc(dateTime(lastLog))+' (local time)</small>':'';
   return '<details class="wh-workout" '+(i===0?'open':'')+'><summary><b>'+esc(s.title||'Workout')+'</b><span>'+esc(recordedDate)+' · '+exercises.length+' exercises'+(i===0?' · Latest':'')+'</span>'+logged+'</summary><div class="wh-exercises">'+exercises.map(ex=>{
    const previous=ex.prior,priorSets=previous?.ex.sets||[];
    const setNumbers=[...new Set([...ex.sets,...priorSets].map(r=>Number(r.set_number)))].sort((a,b)=>a-b);
    const previousDate=previous?fmt(previous.entry.when||previous.entry.s.session_date):'';
    const rows=setNumbers.map(n=>{const cur=ex.sets.find(r=>Number(r.set_number)===n),prev=priorSets.find(r=>Number(r.set_number)===n);return '<tr><th scope="row">'+esc(n)+'</th><td>'+esc(setText(prev,unit))+'</td><td class="wh-current">'+esc(setText(cur,unit))+'</td><td>'+deltaMarkup(cur,prev,unit)+'</td></tr>';}).join('');
    const notes=ex.sets.map(r=>r.notes||r.source_metadata?.original_set?.notes).filter(Boolean);
    return '<section class="wh-exercise"><h4>'+esc(ex.name)+'</h4><p class="wh-compare-date">'+(previous?'Previous: '+esc(previousDate):'First recorded session for this exercise')+'</p><div class="wh-table"><table><thead><tr><th>Set</th><th>Previous</th><th>Current</th><th>Change</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+(notes.length?'<p class="wh-compare-date">Notes: '+esc([...new Set(notes)].join(' · '))+'</p>':'')+'</section>';
   }).join('')+'</div></details>';
  }).join('')+'</details>';
 }
 document.addEventListener('toggle',event=>{const box=event.target;if(!box.matches?.('.wh-history[data-wh-owner]')||!box.open||box.dataset.whLoaded)return;const owner=[state.user?.id,state.role,state.client?.id].join(':');if(box.dataset.whOwner!==owner)return;box.dataset.whLoaded='true';const template=document.createElement('template');template.innerHTML=historyMarkup(true);const content=template.content.firstElementChild;if(content)box.replaceChildren(...content.childNodes);},true);
 const progress=progressDashboardMarkup;progressDashboardMarkup=function(){return progress()+historyMarkup();};
 const training=clientTraining;clientTraining=function(){const result=training(),host=$('#clientMain');if(host&&state.client){host.querySelector('.wh-history')?.remove();const anchor=host.querySelector('.training-category-tabs');if(anchor)anchor.insertAdjacentHTML('afterend',historyMarkup());else host.insertAdjacentHTML('beforeend',historyMarkup());}return result;};
 if(typeof coachTraining==='function'){const coach=coachTraining;coachTraining=function(){const result=coach(),host=$('#clientWorkspaceBody');if(host&&state.client){host.querySelector('.wh-history')?.remove();host.insertAdjacentHTML('afterbegin',historyMarkup());}return result;};}
 let historyLoadSequence=0;const load=loadClientData;loadClientData=async function(id){const request=++historyLoadSequence,user=state.user?.id,role=state.role;const [loaded,rows]=await Promise.all([load(id),state.preview?Promise.resolve([]):query('Recorded workout history',db.rpc('client_recorded_workouts',{p_client:id}))]);if(loaded===false||request!==historyLoadSequence||state.user?.id!==user||state.client?.id!==id||state.role!==role)return false;if(state.preview)return true;const merged=new Map((state.data.sessions||[]).map(s=>[s.id,s]));for(const row of rows)merged.set(row.id,row);state.data.sessions=[...merged.values()];return true;};
 window.WorkoutHistory={markup:historyMarkup};
})();
