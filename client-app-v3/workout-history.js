/* Read-only dated workout records shared by the coach and client progress views. */
(function(){
 'use strict';
 const numeric=v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v))?Number(v):null;
 const number=v=>numeric(v)===null?'—':Number(v).toLocaleString(undefined,{maximumFractionDigits:1});
 const nameKey=name=>String(name||'').trim().toLowerCase().replace(/\s+/g,' ');
 const dateTime=value=>{const d=new Date(value);return value&&Number.isFinite(+d)?d.toLocaleString(undefined,{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'}):'';};
 function weightValue(r,unit){const n=numeric(r?.load);if(n===null)return null;const source=String(r.load_unit||unit).trim().toLowerCase().replace(/^lbs$/,'lb');if(source!==unit&&source!=='kg'&&source!=='lb')return null;return Math.round(n*(source===unit?1:unit==='lb'?2.2046226218:1/2.2046226218)*10)/10;}
 function loggedTotals(rows,unit){
  const total={sets:0,reps:0,volume:0,loaded:0,missing:0,movements:new Set()};
  for(const {row,name} of rows){
   const reps=numeric(row.reps),type=row.source_metadata?.original_set?.type||row.source_metadata?.set_type||'';
   if(row.completed===false||!(reps>0)||/^warm[ -]?up$/i.test(type))continue;
   total.sets++;total.reps+=reps;
   const bodyweight=/body\s*weight|pull[ -]?ups?|chin[ -]?ups?|push[ -]?ups?|hanging (?:leg|knee) raise/i.test(name)&&!/weighted|external load/i.test(name);
   if(bodyweight||/assisted/i.test(name)||numeric(row.duration_seconds)>0)continue;
   const source=String(row.load_unit||'').trim().toLowerCase().replace(/^lbs$/,'lb'),load=numeric(row.load);
   if(!name||!(load>0)||!['lb','kg'].includes(source)){total.missing++;continue;}
   total.loaded++;
   total.volume+=reps*load*(source===unit?1:unit==='lb'?2.2046226218:1/2.2046226218);
   total.movements.add(nameKey(name));
  }
  return total;
 }
 function trainingRecords(client,data,localDate){
  const unit=['lb','lbs'].includes(client.weight_unit)?'lb':'kg';
  const names=new Map((data.exercises||[]).map(ex=>[ex.id,ex.name]));
  const sessions=new Map((data.sessions||[]).filter(s=>(!s.client_id||s.client_id===client.id)&&
   (!s.source_metadata?.client_id||s.source_metadata.client_id===client.source_id)&&s.training_type!=='cardio').map(s=>[s.id,s]));
  const grouped=new Map();
  for(const row of data.exerciseLogs||[]){
   if((row.client_id&&row.client_id!==client.id)||row.completed===false||!(numeric(row.reps)>0))continue;
   const session=sessions.get(row.training_session_id);
   if(!session)continue;
   const type=row.source_metadata?.original_set?.type||row.source_metadata?.set_type||'';
   if(/^warm[ -]?up$/i.test(type))continue;
   if(!grouped.has(session.id))grouped.set(session.id,{session,rows:[],date:''});
   const entry=grouped.get(session.id),stamp=new Date(row.performed_at||'');
   const date=session.source_system==='legacy_client_session_logs'||!Number.isFinite(+stamp)?session.session_date:localDate(stamp);
   if(date>entry.date)entry.date=date;
   entry.rows.push({row,name:row.exercise_name||names.get(row.program_exercise_id)||''});
  }
  return [...grouped.values()].map(({session,date,rows})=>({session,date,...loggedTotals(rows,unit)}))
   .filter(entry=>entry.sets&&entry.date).sort((a,b)=>b.date.localeCompare(a.date)||String(b.session.completed_at||'').localeCompare(String(a.session.completed_at||'')));
 }
 function trainingAverage(rows){
  const weighted=rows.filter(row=>row.loaded);
  const average=(items,key)=>items.length?items.reduce((sum,row)=>sum+row[key],0)/items.length:null;
  return {count:rows.length,weighted:weighted.length,sets:average(rows,'sets'),reps:average(rows,'reps'),volume:average(weighted,'volume')};
 }
 const dayOffset=(date,days)=>new Date(Date.parse(date+'T12:00:00Z')+days*864e5).toISOString().slice(0,10);
 function trainingBaseline(client,data,now=new Date()){
  const clock=window.CheckinStatus;
  if(!clock)return null;
  const localDate=stamp=>clock.localDate(stamp,client.timezone||'Europe/Dublin');
  const today=localDate(now),start=clock.week(client,now),cutoff=dayOffset(start,-28);
  const records=trainingRecords(client,data,localDate).filter(row=>row.date<=today);
  const baseline=records.filter(row=>row.date>=cutoff&&row.date<start);
  const latest=records[0],sessionType=latest?nameKey(latest.session.title):'';
  const sameWorkout=sessionType?baseline.filter(row=>row.session.id!==latest.session.id&&nameKey(row.session.title)===sessionType):[];
  return {start,cutoff,records,latest,baseline:trainingAverage(baseline),overall:trainingAverage(records),
   similar:trainingAverage(sameWorkout),weekly:Array.from({length:5},(_,i)=>{
    const from=dayOffset(start,-7*i),to=dayOffset(from,7);
    const rows=records.filter(row=>row.date>=from&&row.date<to);
    const totals=rows.reduce((sum,row)=>({sets:sum.sets+row.sets,reps:sum.reps+row.reps,volume:sum.volume+row.volume,loaded:sum.loaded+row.loaded}),{sets:0,reps:0,volume:0,loaded:0});
    return {from,workouts:rows.length,...totals};
   })};
 }
 function loadVolume(value,unit){return value===null?'—':number(value)+' '+unit+'·reps';}
 function totalLine(total,unit){return total.sets?number(total.sets)+' sets · '+number(total.reps)+' reps'+(total.loaded?' · '+loadVolume(total.volume,unit):''):'';}
 function volumeComparison(current,previous,unit){
  if(!current.sets&&!previous?.sets)return '';
  const comparable=current.loaded&&previous?.loaded&&!current.missing&&!previous.missing&&
   current.movements.size===previous.movements.size&&[...current.movements].every(name=>previous.movements.has(name));
  const percent=comparable?Math.round((current.volume/previous.volume-1)*1000)/10:null;
  return '<p class="wh-volume-line"><strong>'+esc(totalLine(current,unit)||'No rep sets logged')+'</strong>'+
   (previous?.sets?' <span>Previous: '+esc(totalLine(previous,unit))+'</span>':'')+
   (percent!==null?' <span class="wh-change '+(percent>0?'up':percent<0?'down':'neutral')+'">'+
    esc((percent>0?'↑ +':percent<0?'↓ −':'')+number(Math.abs(percent))+'% load volume')+'</span>':'')+'</p>';
 }
 function clientVolumeMarkup(){
  const {client,data}=state;
  if(!client)return '';
  const title='<section class="panel wh-baseline wh-client-volume" aria-labelledby="clientVolumeTitle"><h2 id="clientVolumeTitle">Workout volume</h2>';
  const result=trainingBaseline(client,data);
  if(!result?.latest)return title+'<p>Log your reps and weights to see your workout volume here.</p></section>';

  const {latest,records,weekly}=result;
  const unit=['lb','lbs'].includes(client.weight_unit)?'lb':'kg';
  const workoutKey=session=>session.programme_day_id||nameKey(session.title);
  const latestKey=workoutKey(latest.session);
  const previous=latestKey?records.slice(1).find(record=>workoutKey(record.session)===latestKey):null;
  return title+'<div class="wh-volume-tiles">'+
   weekly.slice(0,2).map((week,index)=>'<div class="wh-volume-tile"><span>'+(index?'Last week':'This week so far')+
    '</span><strong>'+esc(loadVolume(week.loaded?week.volume:null,unit))+'</strong><small>'+
    esc(week.sets?number(week.sets)+' sets · '+number(week.reps)+' reps':'No strength sets logged')+'</small></div>').join('')+'</div>'+
   '<h3>Latest logged lift · '+esc(latest.session.title||'Workout')+'</h3>'+
   '<p class="wh-compare-date">'+esc(fmt(latest.date))+
   (previous?' · Compared with the same workout on '+esc(fmt(previous.date)):'')+'</p>'+
   volumeComparison(latest,previous,unit)+
   '<p class="wh-intro">Volume adds weight × reps for logged weighted sets. Open Session history below to compare reps set by set.</p></section>';
 }
 function baselineMarkup(client,data){
  const result=trainingBaseline(client,data);
  const title='<section class="panel wh-baseline" id="coachWorkoutVolume" aria-labelledby="coachVolumeTitle"><h2 id="coachVolumeTitle">Workout volume</h2>';
  if(!result?.latest)return title+'<p>No workouts with recorded rep sets yet.</p></section>';
  const {start,cutoff,latest,baseline,overall,similar,weekly}=result;
  const unit=['lb','lbs'].includes(client.weight_unit)?'lb':'kg';
  const stats=(sets,reps)=>number(sets)+' sets · '+number(reps)+' reps';
  const tile=(label,volume,detail)=>'<div class="wh-volume-tile"><span>'+esc(label)+'</span><strong>'+
   esc(loadVolume(volume,unit))+'</strong><small>'+esc(detail)+'</small></div>';
  const averageDetail=value=>value.count?stats(value.sets,value.reps)+' per workout · '+number(value.count)+' logged':'No workouts recorded';
  const workoutRow=(label,value)=>'<li><span><b>'+esc(label)+'</b><small>'+esc(averageDetail(value))+'</small></span><strong>'+
   esc(loadVolume(value.volume,unit))+'</strong></li>';
  const workoutCount=count=>number(count)+' workout'+(count===1?'':'s');
  const loggedWeeks=weekly.slice(1).filter(week=>week.workouts);
  const weekAverage=trainingAverage(loggedWeeks);
  const weekRow=(label,volume,detail)=>'<li><span><b>'+esc(label)+'</b><small>'+esc(detail)+'</small></span><strong>'+
   esc(loadVolume(volume,unit))+'</strong></li>';
  return title+'<div class="wh-volume-tiles">'+
   tile('Latest workout · '+(latest.session.title||'Workout'),latest.loaded?latest.volume:null,fmt(latest.date)+' · '+stats(latest.sets,latest.reps))+
   tile('Previous four full weeks · per workout',baseline.volume,averageDetail(baseline))+'</div>'+
   '<h3>Weekly workout totals</h3><ul class="wh-volume-weeks" aria-label="Weekly workout totals">'+
   weekly.map((week,index)=>weekRow(index?'Week of '+fmt(week.from):'This week so far',week.loaded?week.volume:null,
    week.workouts?workoutCount(week.workouts)+' · '+stats(week.sets,week.reps):'No workouts recorded')).join('')+
   (loggedWeeks.length?weekRow('Average per logged week ('+loggedWeeks.length+'/4)',weekAverage.volume,
    stats(weekAverage.sets,weekAverage.reps)+' per week'):'')+'</ul>'+
   '<p class="wh-intro">Load volume adds weight × reps across logged weighted sets. Weekly averages use recorded weeks and available loads.</p>'+
   '<details class="wh-coach-averages"><summary>More workout averages</summary><ul class="wh-volume-weeks">'+
   workoutRow('Previous four full weeks · '+fmt(cutoff)+' to '+fmt(dayOffset(start,-1)),baseline)+
   (similar.count?workoutRow('Same workout · '+latest.session.title,similar):'')+
   workoutRow('Recorded workout history',overall)+'</ul></details></section>';
 }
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
  const sessions=(d.sessions||[]).filter(s=>(!s.client_id||s.client_id===c.id)&&(!s.source_metadata?.client_id||s.source_metadata.client_id===c.source_id)&&(weeks.has(s.week_id)||(s.source_system==='legacy_client_session_logs'&&s.source_metadata?.client_id===c.source_id))&&(s.source_system==='legacy_client_session_logs'||s.status==='completed'||logsBySession.get(s.id)?.some(actual)));
  const owner=esc([state.user?.id,state.role,c.id].join(':'));
  const summary='<summary>Session history <span class="wh-count">'+sessions.length+' sessions</span></summary>';
  if(!expanded)return '<details class="panel wh-history" data-wh-owner="'+owner+'">'+summary+'<p class="wh-intro">'+(sessions.length?'Review completed sessions and actual logged sets.':'No workout sets recorded yet.')+'</p></details>';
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
  const priorByWorkout=new Map();
  const savedRecords=new Map(trainingRecords(c,d,stamp=>stamp.toISOString().slice(0,10)).map(entry=>[entry.session.id,entry]));
  for(const entry of prepared){
   entry.totals=savedRecords.get(entry.s.id);
   const workoutKey=entry.s.programme_day_id||nameKey(entry.s.title);
   entry.previousTotals=priorByWorkout.get(workoutKey);
   if(entry.totals&&workoutKey)priorByWorkout.set(workoutKey,entry.totals);
   for(const ex of entry.exercises){ex.prior=priorByExercise.get(ex.key);}
   for(const ex of entry.exercises)if(ex.sets.some(actual))priorByExercise.set(ex.key,{ex,entry});
  }
  return '<details class="panel wh-history">'+summary+'<p class="wh-intro">Latest first. Compare each actual set with the last recorded session for that exercise. <span class="wh-change up">↑ Higher</span> <span class="wh-change down">↓ Lower</span> <span class="wh-change neutral">— Same / no comparison</span></p>'+prepared.reverse().map((entry,i)=>{
   const {s,exercises,lastLog}=entry;
   const recordedDate=s.source_system==='legacy_client_session_logs'?fmt(s.session_date):fmt(entry.when||s.session_date);
   const logged=lastLog?'<small>Last logged '+esc(dateTime(lastLog))+' (local time)</small>':'';
   return '<details class="wh-workout" '+(i===0?'open':'')+'><summary><b>'+esc(s.title||'Workout')+'</b><span>'+esc(recordedDate)+' · '+(exercises.length?exercises.length+' exercises':'Completed · '+(s.source_metadata?.cardio_log?.duration_minutes?number(s.source_metadata.cardio_log.duration_minutes)+' min':'no set details'))+(i===0?' · Latest':'')+'</span>'+logged+'</summary><div class="wh-exercises">'+(entry.totals?volumeComparison(entry.totals,entry.previousTotals,unit):'')+(exercises.length?'':s.source_metadata?.cardio_log?.duration_minutes?'<p class="wh-intro">Recorded cardio: '+esc(number(s.source_metadata.cardio_log.duration_minutes))+' min · '+esc(s.source_metadata.cardio_log.activity||s.title||'')+'</p>':'<p class="wh-intro">Marked complete, but no exercise sets were saved. This is not a recorded performance result.</p>')+exercises.map(ex=>{
    const previous=ex.prior,priorSets=previous?.ex.sets||[];
    const setNumbers=[...new Set([...ex.sets,...priorSets].map(r=>Number(r.set_number)))].sort((a,b)=>a-b);
    const previousDate=previous?fmt(previous.entry.when||previous.entry.s.session_date):'';
    const rows=setNumbers.map(n=>{const cur=ex.sets.find(r=>Number(r.set_number)===n),prev=priorSets.find(r=>Number(r.set_number)===n);return '<tr><th scope="row">'+esc(n)+'</th><td>'+esc(setText(prev,unit))+'</td><td class="wh-current">'+esc(setText(cur,unit))+'</td><td>'+deltaMarkup(cur,prev,unit)+'</td></tr>';}).join('');
    const notes=ex.sets.map(r=>r.notes||r.source_metadata?.original_set?.notes).filter(Boolean);
    const totals=loggedTotals(ex.sets.map(row=>({row,name:ex.name})),unit);
    const previousTotals=previous?loggedTotals(priorSets.map(row=>({row,name:previous.ex.name})),unit):null;
    return '<section class="wh-exercise"><h4>'+esc(ex.name)+'</h4><p class="wh-compare-date">'+(previous?'Previous: '+esc(previousDate):'First recorded session for this exercise')+'</p>'+volumeComparison(totals,previousTotals,unit)+'<div class="wh-table"><table><thead><tr><th>Set</th><th>Previous</th><th>Current</th><th>Change</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+(notes.length?'<p class="wh-compare-date">Notes: '+esc([...new Set(notes)].join(' · '))+'</p>':'')+'</section>';
   }).join('')+'</div></details>';
  }).join('')+'</details>';
 }
 function progressionSets(sets){
  return sets.filter(row=>row.completed!==false&&!/^warm[ -]?up$/i.test(row.source_metadata?.original_set?.type||row.source_metadata?.set_type||''))
   .sort((a,b)=>a.set_number-b.set_number);
 }
 function repTargets(ex){
  const count=Number(ex.sets),spec=String(ex.reps||'').trim();
  if(!Number.isInteger(count)||count<1||count>20||Number(ex.drop_sets)>0||/drop/i.test(ex.combination_type||''))return null;
  const targets=spec.split(/[,;]+/).map(piece=>{
   const match=piece.trim().match(/^(\d+)(?:\s*[-–—]\s*(\d+))?$/);
   const min=Number(match?.[1]),max=Number(match?.[2]||match?.[1]);
   return min>0&&max>=min?{min,max}:null;
  });
  if(targets.some(x=>!x))return null;
  if(targets.length===1)return Array.from({length:count},()=>targets[0]);
  return targets.length===count?targets:null;
 }
 function reviewLift(ex,history,unit,recovery,today){
  const result=(label,reason,kind='hold')=>({label,reason,kind});
  const [last,previous]=history;
  if(!last||last.date<dayOffset(today,-14))return result('Get a fresh log','Use the next session to log the working sets, loads and reps in reserve.');
  const targets=repTargets(ex);
  if(!targets||/assisted|body\s*weight|pull[ -]?ups?|chin[ -]?ups?|push[ -]?ups?/i.test(ex.name||''))
   return result('Coach review','Check the weekly logs against the prescription. This movement needs a manual progression decision.');
  const usable=entry=>{
   const sets=progressionSets(entry?.sets||[]);
   if(sets.length!==targets.length||sets.some((row,i)=>Number(row.set_number)!==i+1||!(numeric(row.reps)>0)||
    !(numeric(row.load)>0)||!['kg','lb','lbs'].includes(String(row.load_unit||'').trim().toLowerCase())||numeric(row.duration_seconds)>0))return null;
   return sets;
  };
  const current=usable(last),prior=usable(previous);
  if(!current)return result('Hold and complete the log','A full set of comparable working weights and reps is needed for this prescription.');
  if(!prior||previous.date<dayOffset(today,-28))return result('Repeat the load','Log a second complete exposure for this workout to establish a comparison.');
  if(!current.every((row,i)=>weightValue(row,unit)===weightValue(prior[i],unit)))
   return recovery==='poor'?result('Hold while recovery is poor','Working loads changed. Keep the next session manageable and repeat comparable work once recovery improves.'):
    result('Hold and compare like for like','Working loads changed. Repeat at comparable loads before making another progression decision.');
  const hitTop=sets=>sets.every((row,i)=>Number(row.reps)>=targets[i].max);
  const below=sets=>sets.some((row,i)=>Number(row.reps)<targets[i].min);
  const declined=current.some((row,i)=>Number(prior[i].reps)-Number(row.reps)>=2);
  if((below(current)&&below(prior))||(declined&&recovery==='poor'))
   return result('Review reducing load or sets',recovery==='poor'?'Reps fell at the same load while recovery is poor. Consider one fewer working set, or a lighter load if the reps or technique are slipping.':'Two comparable exposures missed the rep floor. Review the load, set count and effort before the next session.','reduce');
  if(recovery==='poor')return result('Hold while recovery is poor','Repeat manageable work at the next exposure and reassess recovery before progressing.');
  if(below(current))return result('Hold and review the missed reps','The latest exposure missed the prescribed rep floor. Check effort, setup and recovery before changing the load.');
  const intended=String(ex.rir??'').match(/^\s*(\d+)/);
  const effortFloor=intended?Number(intended[1]):1;
  const effortOK=sets=>sets.every(row=>numeric(row.rir)!==null&&Number(row.rir)>=effortFloor);
  if(hitTop(current)&&hitTop(prior)){
   if(!effortOK(current)||!effortOK(prior))return result('Hold and confirm effort','Both exposures reached the rep ceiling. Check that the sets had the intended reps in reserve before adding load.');
   if(recovery!=='normal')return result('Confirm recovery before progressing','Both exposures reached the rep ceiling at the same loads with sufficient reps in reserve. Confirm form and recovery.');
   return result('Consider adding load','Two comparable exposures reached the rep ceiling with the intended reps in reserve. If form stayed consistent, use the smallest available load increase and work from the lower end of the range.','up');
  }
  if(hitTop(current))return result('Repeat at this load','The latest exposure reached the rep ceiling. Repeat it with the intended effort before adding load.');
  if(recovery==='normal'&&effortOK(current)){
   const index=current.findIndex((row,i)=>Number(row.reps)<targets[i].max);
   const next=Number(current[index].reps)+1;
   return result('Consider adding a rep','Keep the load. Aim for '+next+' reps on set '+(index+1)+' if you can keep the same technique and reps in reserve.','up');
  }
  return result('Hold the load','There is room to build reps. Check technique, effort and recovery before asking for more.');
 }
 function liftChange(sets,previous,unit){
  if(!previous)return 'First logged exposure';
  const previousSets=progressionSets(previous.sets);
  const changes=[];
  for(const set of sets){
   const prior=previousSets.find(row=>Number(row.set_number)===Number(set.set_number));
   const reps=numeric(set.reps),oldReps=numeric(prior?.reps);
   if(!prior||reps===null||oldReps===null||!set.load_unit||!prior.load_unit)continue;
   const load=weightValue(set,unit);
   if(!(load>0)||load!==weightValue(prior,unit))continue;
   const difference=reps-oldReps;
   changes.push('S'+set.set_number+' '+(difference>0?'+':'')+number(difference)+' reps');
  }
  return changes.length?'Same-load sets: '+changes.join(' · '):'No same-load sets to compare';
 }
 function reviewWeekMarkup(history,unit,week,today,compactSets){
  const weeks=Array.from({length:5},(_,i)=>dayOffset(week,-7*i));
  return '<details class="wh-lift-weeks"><summary>Week-by-week lift log</summary><div class="wh-table"><table><thead><tr><th>Week</th><th>Recorded sets</th></tr></thead><tbody>'+
   weeks.map((start,index)=>{
    const entries=history.filter(entry=>entry.date>=start&&entry.date<dayOffset(start,7)&&entry.date<=today);
    return '<tr><th scope="row">'+esc(index?'Week of '+fmt(start):'This week')+'</th><td>'+
     (entries.length?entries.map(entry=>{
      const sets=progressionSets(entry.sets),efforts=sets.map(row=>numeric(row.rir));
      const effortText=efforts.some(x=>x!==null)?' · reps in reserve '+efforts.map(x=>x===null?'—':number(x)).join('/'):'';
      return '<div class="wh-week-exposure"><strong>'+esc(fmt(entry.date))+'</strong> · '+esc(compactSets(sets)+effortText)+
       '<small>'+esc(liftChange(sets,history[history.indexOf(entry)+1],unit))+'</small></div>';
     }).join(''):'—')+'</td></tr>';
   }).join('')+'</tbody></table></div></details>';
 }
 function focusMarkup(session,exercises,recovery='unknown',now=new Date()){
  const c=state.client,d=state.data;if(!c||!session||!exercises?.length)return '';
  const unit=c.weight_unit==='lbs'||c.weight_unit==='lb'?'lb':'kg',byId=new Map((d.sessions||[]).map(s=>[s.id,s]));
  const dayId=session.programme_day_id,related=(d.sessions||[]).filter(s=>s.programme_day_id===dayId&&s.status==='completed'&&s.session_date<=session.session_date).sort((a,b)=>String(b.completed_at||b.session_date).localeCompare(String(a.completed_at||a.session_date)));
  const logs=(d.exerciseLogs||[]).filter(r=>(!r.client_id||r.client_id===c.id)&&r.completed!==false&&actual(r));
  const clock=state.role==='coach'?window.CheckinStatus:null;
  const localDate=stamp=>clock.localDate(stamp,c.timezone||'Europe/Dublin');
  const today=clock?localDate(now):null,week=clock?clock.week(c,now):null;
  const recent=related[0],recentSets=recent?logs.filter(r=>r.training_session_id===recent.id):[];
  const status=recent?'Latest completed: '+fmt(recent.completed_at||recent.session_date)+(recentSets.length?' · '+recentSets.length+' sets saved':' · No exercise sets recorded'):'No completed session recorded yet';
  const compactSets=sets=>{if(!sets?.length)return 'No recorded sets';const values=sets.map(r=>setText(r,unit));return values.every(v=>v===values[0])?sets.length+' × '+values[0]:values.map((v,i)=>'S'+sets[i].set_number+' '+v).join(' · ');};
  const rows=exercises.map(ex=>{
   const buckets=new Map(),reviewBuckets=new Map();
   for(const r of logs){
    if(!(r.program_exercise_id===ex.id||(ex.exercise_bank_id&&r.exercise_bank_id===ex.exercise_bank_id)))continue;
    if(r.exercise_name&&nameKey(r.exercise_name)!==nameKey(ex.name))continue;
    const loggedSession=byId.get(r.training_session_id),date=loggedSession?.session_date||String(r.performed_at||'').slice(0,10);
    if(clock&&loggedSession&&dayId&&loggedSession.programme_day_id===dayId&&(!loggedSession.client_id||loggedSession.client_id===c.id)&&
       (!loggedSession.source_metadata?.client_id||loggedSession.source_metadata.client_id===c.source_id)){
     const stamp=new Date(r.performed_at||'');
     const actualDate=Number.isFinite(+stamp)&&loggedSession.source_system!=='legacy_client_session_logs'?localDate(stamp):date;
     if(actualDate&&actualDate<=today){
      if(!reviewBuckets.has(loggedSession.id))reviewBuckets.set(loggedSession.id,{date:actualDate,stamp:'',sets:[]});
      const entry=reviewBuckets.get(loggedSession.id);
      if(actualDate>entry.date)entry.date=actualDate;
      const loggedAt=r.performed_at||loggedSession.completed_at||actualDate;
      if(loggedAt>entry.stamp)entry.stamp=loggedAt;
      entry.sets.push(r);
     }
    }
    if(date&&date>session.session_date)continue;
    const key=r.training_session_id||date;if(!key)continue;
    if(!buckets.has(key))buckets.set(key,{date,sets:[]});buckets.get(key).sets.push(r);
   }
   const history=[...buckets.values()].sort((a,b)=>String(b.date).localeCompare(String(a.date)));
   const last=history[0],prev=history[1];
   const reviewed=[...reviewBuckets.values()].filter(entry=>progressionSets(entry.sets).some(row=>numeric(row.reps)>0))
    .sort((a,b)=>b.date.localeCompare(a.date)||b.stamp.localeCompare(a.stamp));
   const assessment=clock?reviewLift(ex,reviewed,unit,recovery,today):null;
   const target=(ex.sets?ex.sets+' × ':'')+(ex.reps||'As prescribed')+(ex.load?' · '+ex.load:'');
   const targetMarkup='<div class="wh-focus-target"><span>Programme target</span><b>'+esc(target)+'</b>'+
    (ex.progression_notes?'<p>'+esc(ex.progression_notes)+'</p>':'')+'</div>';
   const heading='<div class="wh-focus-row"><h4>'+esc(ex.name)+'</h4>';
   if(assessment){
    const recorded=reviewed[0];
    const latestSummary=recorded?'<p class="wh-compare-date"><strong>'+esc(fmt(recorded.date))+'</strong> · '+
     esc(compactSets(progressionSets(recorded.sets)))+'</p>':'';
    return heading+'<div class="wh-decision '+esc(assessment.kind)+'"><strong>'+esc(assessment.label)+'</strong><p>'+
     esc(assessment.reason)+'</p></div>'+latestSummary+targetMarkup+reviewWeekMarkup(reviewed,unit,week,today,compactSets)+'</div>';
   }
   const latest=last?.sets.sort((a,b)=>a.set_number-b.set_number)||[],previous=prev?.sets.sort((a,b)=>a.set_number-b.set_number)||[];
   const changes=latest.map(r=>{const p=previous.find(v=>Number(v.set_number)===Number(r.set_number));return '<span class="wh-focus-set">S'+esc(r.set_number)+' '+deltaMarkup(r,p,unit)+'</span>';}).join(' ');
   return heading+'<div class="wh-focus-metrics"><div><span>Last recorded '+(last?esc(fmt(last.date)):'')+'</span><b>'+esc(compactSets(latest))+'</b></div><div><span>Previous '+(prev?esc(fmt(prev.date)):'')+'</span><b>'+esc(compactSets(previous))+'</b></div></div><div>'+changes+'</div>'+targetMarkup+'</div>';
  }).join('');
  return '<section class="wh-focus" data-wh-focus-session="'+esc(session.id)+'"><div class="wh-focus-heading"><h3>'+ (clock?'Next session decisions':'Progress &amp; next targets') +'</h3><p>'+esc(status)+'</p></div>'+rows+'</section>';
 }
 function coachFocusMarkup(){
  const d=state.data,c=state.client;if(!c)return '';
  const days=(d.programs||[]).filter(p=>p.status==='active'||!p.status).flatMap(p=>p.days||[]);
  const workoutDays=new Map((d.sessions||[]).filter(s=>!s.client_id||s.client_id===c.id).map(s=>[s.id,s.programme_day_id]));
  const lastResult=new Map();
  for(const row of d.exerciseLogs||[]){
   if((row.client_id&&row.client_id!==c.id)||row.completed===false||!(numeric(row.reps)>0))continue;
   const day=workoutDays.get(row.training_session_id);
   if(day&&row.performed_at&&row.performed_at>(lastResult.get(day)||''))lastResult.set(day,row.performed_at);
  }
  const latest=days.map(day=>{const sessions=(d.sessions||[]).filter(s=>s.programme_day_id===day.id).sort((a,b)=>String(b.session_date).localeCompare(String(a.session_date)));return {day,session:sessions[0]};})
   .filter(x=>x.session&&x.day.exercises?.length)
   .sort((a,b)=>String(lastResult.get(b.day.id)||'').localeCompare(String(lastResult.get(a.day.id)||'')));
  if(!latest.length)return '';
  return `<section class="panel wh-coach-focus" id="coachWorkoutResults">
   <h2>Workout results &amp; next targets</h2>
   <label>Workout<select data-wh-workout>${latest.map(({day,session})=>
    `<option value="${esc(session.id)}">${esc(day.title||session.title)}</option>`).join('')}</select></label>
   <label>How is recovery this week?<select data-wh-recovery>
    <option value="unknown">Needs review</option><option value="normal">Normal</option><option value="poor">Poor</option>
   </select></label>
   <div data-wh-result>${focusMarkup(latest[0].session,latest[0].day.exercises)}</div>
  </section>`;
 }
 function bindCoachFocus(host){
  const panel=host.querySelector('#coachWorkoutResults');
  if(!panel)return;
  const select=panel.querySelector('[data-wh-workout]'), client=state.client.id, user=state.user?.id;
  const recovery=panel.querySelector('[data-wh-recovery]');
  const refresh=()=>{
   if(!select.isConnected||state.client?.id!==client||state.user?.id!==user)return;
   const session=state.data.sessions.find(row=>row.id===select.value);
   const day=state.data.programs.flatMap(program=>program.days||[]).find(row=>row.id===session?.programme_day_id);
   if(day)panel.querySelector('[data-wh-result]').innerHTML=focusMarkup(session,day.exercises,recovery.value);
  };
  select.onchange=refresh;recovery.onchange=refresh;
 }
 document.addEventListener('toggle',event=>{const box=event.target;if(!box.matches?.('.wh-history[data-wh-owner]')||!box.open||box.dataset.whLoaded)return;const owner=[state.user?.id,state.role,state.client?.id].join(':');if(box.dataset.whOwner!==owner)return;box.dataset.whLoaded='true';const template=document.createElement('template');template.innerHTML=historyMarkup(true);const content=template.content.firstElementChild;if(content)box.replaceChildren(...content.childNodes);},true);
 const progress=progressDashboardMarkup;progressDashboardMarkup=function(){return progress()+historyMarkup();};
 if(typeof clientProgress==='function'){
  const showProgress=clientProgress;
  clientProgress=function(){
   const result=showProgress();
   $('#clientMain .wh-history')?.insertAdjacentHTML('beforebegin',clientVolumeMarkup());
   return result;
  };
 }
 const training=clientTraining;
 clientTraining=function(){
  const result=training(),host=$('#clientMain');
  if(!host||!state.client)return result;
  host.querySelector('.wh-history')?.remove();
  host.querySelector('.wh-client-volume')?.remove();
  // Keep the entire assigned-workout surface above optional analytics.
  host.querySelectorAll('.session-picker .session-tile').forEach(tile=>{
   if(tile.querySelector('.wh-open-workout'))return;
   const action=document.createElement('span');action.className='wh-open-workout';action.textContent='Open workout ›';tile.append(action);
  });
  host.insertAdjacentHTML('beforeend',historyMarkup()+'<details class="panel wh-training-analytics"><summary>Workout volume</summary>'+clientVolumeMarkup()+'</details>');
  const selected=(state.data.sessions||[]).find(s=>s.id===state.selectedSessionId);
  const workout=host.querySelector('.workout');
  if(selected&&workout&&typeof exercisesForSession==='function')workout.insertAdjacentHTML('beforeend','<details class="wh-lift-focus"><summary>Last results &amp; next targets</summary>'+focusMarkup(selected,exercisesForSession(selected))+'</details>');
  return result;
 };
 let programmeEditorOpenFor=null;
 function arrangeCoachTraining(host){
  const client=state.client,owner=[state.user?.id,client.id].join(':');
  host.querySelector('.wh-history')?.remove();
  const launcher=host.querySelector(':scope > #qtWorkoutLauncher'),editor=host.querySelector(':scope > .qt-disclosure');
  if(launcher)host.prepend(launcher);
  if(editor){if(launcher)launcher.after(editor);else host.prepend(editor);}
  host.querySelector('#coachWorkoutVolume')?.remove();
  const programmes=[...host.querySelectorAll(':scope > .programme')];
  if(programmes.length){
   const full=document.createElement('details');
   full.className='panel qt-disclosure qt-full-programme';full.open=!launcher||programmeEditorOpenFor===owner;
   const summary=document.createElement('summary');summary.textContent='Saved training programmes · edit';
   full.append(summary);
   for(const node of [...host.children]){
    if(node.matches('.programme,.le-coach-tools'))full.append(node);
   }
   if(editor)editor.after(full);else if(launcher)launcher.after(full);else host.prepend(full);
   full.ontoggle=()=>{
    if(full.isConnected&&state.client?.id===client.id)programmeEditorOpenFor=full.open?owner:null;
   };
  }
  host.insertAdjacentHTML('beforeend',coachFocusMarkup()+historyMarkup()+'<details class="panel wh-training-analytics"><summary>Workout volume</summary>'+baselineMarkup(client,state.data)+'</details>');
  bindCoachFocus(host);
 }
 if(typeof coachTraining==='function'){
  const coach=coachTraining;
  coachTraining=function(){
   const result=coach(),host=$('#clientWorkspaceBody');
   if(host&&state.client)arrangeCoachTraining(host);
   return result;
  };
 }
 if(typeof coachProgress==='function'){const coach=coachProgress;coachProgress=function(){const result=coach();const host=$('#clientWorkspaceBody');if(host&&state.client)host.insertAdjacentHTML('afterbegin',baselineMarkup(state.client,state.data));return result;};}
 let historyLoadSequence=0;const load=loadClientData;loadClientData=async function(id){const request=++historyLoadSequence,user=state.user?.id,role=state.role;const [loaded,rows]=await Promise.all([load(id),state.preview?Promise.resolve([]):query('Recorded workout history',db.rpc('client_recorded_workouts',{p_client:id}))]);if(loaded===false||request!==historyLoadSequence||state.user?.id!==user||state.client?.id!==id||state.role!==role)return false;if(state.preview)return true;const merged=new Map((state.data.sessions||[]).map(s=>[s.id,s]));for(const row of rows)merged.set(row.id,row);state.data.sessions=[...merged.values()];return true;};
 function refreshFocus(session){
  if(!session||!state.client||typeof exercisesForSession!=='function')return;
  const html=focusMarkup(session,exercisesForSession(session));
  if(!html)return;
  document.querySelectorAll('#clientMain [data-wh-focus-session]').forEach(node=>{if(node.dataset.whFocusSession===session.id)node.outerHTML=html;});
 }
 window.WorkoutHistory={markup:historyMarkup,focusMarkup,refreshFocus,trainingBaseline,reviewLift};
})();
