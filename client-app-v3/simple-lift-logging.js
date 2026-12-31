/* Preserve existing save handlers; make actual weight/reps the primary inputs. */
(function(){
 'use strict';
 const num=v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v))?Number(v):null;
 const unitKey=s=>String(s||'').trim().toLowerCase().replace(/^lbs?$/,'lb').replace(/^kgs?$/,'kg');
 const rounded=v=>Math.round(v*10)/10;
 const convert=(v,from,to)=>{from=unitKey(from||to);return !['lb','kg'].includes(from)?null:rounded(v*(from===to?1:to==='lb'?2.2046226218:1/2.2046226218));};
 const weightOf=(row,unit)=>{const v=num(row?.load);return v===null||v<0?null:convert(v,row.load_unit,unit)};
 const rangeOf=value=>{const m=String(value||'').trim().match(/^(\d+)(?:\s*[-–—]\s*(\d+))?\s*(?:reps?\b)?\s*(?:(each|per)\s+(side|leg|arm|direction)|(total))?$/i);return m?{low:Number(m[1]),high:Number(m[2]||m[1]),suffix:m[3]?' '+m[3]+' '+m[4]:m[5]?' total':''}:null;};
 const repText=(n,r)=>n+' reps'+(r?.suffix||'');
 const prescribedFor=(ex,i)=>{const split=String(ex.reps||'').split(',').map(s=>s.trim());return (split.length===Number(ex.sets)?split[i-1]:String(ex.reps||'')).trim();};
 const effort=row=>{const rir=num(row?.rir),rpe=num(row?.rpe);return rir!==null?rir:rpe!==null?10-rpe:null;};
 const recoveryText=s=>/\bdeload\b|\blighter session\b|\brecovery week\b|\b20\s*[-–]\s*30%\s*(?:below|lighter)|\b3\s*[-–]\s*4 (?:good )?reps left/i.test(s||'');
 const deloadFor=(session,week)=>!!(session?.source_metadata?.deload?.week_start&&session.source_metadata.deload.week_start===week?.week_start)||recoveryText([session?.title,session?.notes,week?.title,week?.coach_note].filter(Boolean).join(' '));
 function fixedLoad(text,unit){
  text=String(text||'').trim();
  const matches=[...text.matchAll(/(\d+(?:\.\d+)?)\s*(lbs?|kgs?)\b/gi)];
  if(!matches.length&&/^\d+(?:\.\d+)?$/.test(text))return {value:Number(text),label:Number(text)+' '+unit,conditional:false,baseline:false};
  if(!matches.length)return null;
  const first=matches[0],value=convert(Number(first[1]),first[2],unit);
  const perHand=/\b(?:each|per hand)\b/i.test(text),conditional=/if comfortable|or lighter|or bodyweight|only if|up to/i.test(text);
  // Preserve explicit per-hand conventions; a combined total is not an extra increment.
  if(matches.length>1&&!/combined/i.test(text))return {value:null,label:'Coach load',conditional:true,baseline:false};
  return {value,label:(conditional?'Up to ':'')+value+' '+unit+(perHand?'/hand':''),conditional,baseline:/\bbaseline\b/i.test(text)};
 }
 function recommend({ex,choice,unit,saved,rx,range,allAtTop,unratedTop,staleHistory,deload,previousDeload,hasPreviousSession,hold,planned}){
  const oldReps=num(saved?.reps),oldWeight=weightOf(saved,unit),reserve=effort(saved);
  const assisted=/\bassisted\b/i.test(choice||'');
  const bodyweight=/body\s*weight|\b(?:push[ -]?ups?|pull[ -]?ups?|chin[ -]?ups?|(?:leg|knee) raises?|dead bugs?|bird dogs?)\b/i.test((choice||'')+' '+(ex.load||''))&&!/weighted|dumbbell|cable|machine|assisted/i.test(choice||'');
  let load=oldWeight,weightLabel=null,why='Repeat the previous working load; add a rep with controlled form.';
  let reps=range?range.low:null,repLabel=range?repText(reps,range):(rx||'—');
  const isExact=planned&&!planned.baseline;
  if(isExact){load=planned.value;weightLabel=planned.label;why='Follow the coach-prescribed equipment and load.';}
  else if(bodyweight||oldWeight===0){load=0;weightLabel='Bodyweight';why='Progress reps, not external weight.';}
  else if(load===null&&planned?.baseline){load=planned.value;weightLabel=planned.label;why='Use the coach-provided starting load.';}
  else if(load===null){weightLabel='Choose light';why='No comparable weight recorded; choose a controlled starting load.';}
  if(range&&oldReps>0){
   if(deload||staleHistory||/hold reps|hold progression/i.test(ex.progression_notes||'')||reserve!==null&&reserve<=0)reps=Math.min(range.high,oldReps);
   else reps=Math.min(range.high,oldReps+(reserve!==null&&reserve>=3?2:1));
   if(isExact&&oldWeight!==null&&load!==null&&Math.abs(load-oldWeight)>.15)reps=range.low;
   repLabel=repText(reps,range);
  }
  if(deload){
   why='Recovery session: use an easy load and leave several good reps in reserve.';
   if(!isExact&&!assisted&&load>0&&hasPreviousSession&&!previousDeload){load=rounded(load*.75);weightLabel=null;}
   else if(!isExact&&!assisted&&load>0&&!previousDeload){weightLabel='Up to '+load+' '+unit;}
   if(range)repLabel=repText(Math.min(range.low,oldReps>0?oldReps:range.low),range);
  }else if(!isExact&&!bodyweight&&!assisted&&!hold&&!staleHistory&&load>0&&range&&allAtTop){
   // Do not propose a disproportionate jump for lighter equipment.
   const steps=unit==='lb'?[5,2.5,1]:[2.5,1,0.5];
   const increment=steps.find(n=>n/load<=.15);
   if(increment){load=rounded(load+increment);weightLabel='↑ '+load+' '+unit;repLabel=repText(range.low,range);why=unratedTop?'All sets hit the rep ceiling; effort was not logged. Try the suggested increase only if you had 1–2 good reps left. Otherwise repeat the last load.':'All sets hit the rep ceiling with effort in reserve. Increase only if this load is available and form is controlled.';}
   else {why='Keep this weight until a small enough increment is available.';}
  }else if(!isExact&&!bodyweight&&!assisted&&!hold&&load>0&&range&&oldReps>0&&oldReps<range.low&&reserve!==null&&reserve<=0){
   load=rounded(load*.95);weightLabel='↓ '+load+' '+unit;repLabel=repText(range.low,range);why='Last set fell below the target at high effort; use a slightly lighter load if available.';
  }else if(reserve!==null&&reserve<=0){why='Last set was at maximum effort; hold reps or reduce the load if needed.';}
  else if(hold){why='Coach requested holding the weight; only progress reps with controlled form.';}
  else if(staleHistory){why='Last comparable session is more than two weeks old. Repeat a manageable load before progressing.';}
  else if(!saved&&range){why='Start at the lower end of the prescribed reps with good form.';}
  else if(range&&oldReps>=range.high&&!isExact){why='Rep ceiling reached; hold this load until the working sets are ready for a safe increase.';}
  if(!weightLabel)weightLabel=load===null?'Choose light':load+' '+unit;
  return {repLabel,weightLabel,why};
 }
 const before=exerciseCard;
 exerciseCard=function(ex,loggable=false){
  const html=before(ex,loggable);
  if(!loggable||exerciseTrackingMode(ex)!=='reps')return html;
  const template=document.createElement('template');template.innerHTML=html;
  const form=template.content.querySelector('form[data-exercise-log]');if(!form)return html;
  form.classList.add('simple-lift-log');
  const title=template.content.querySelector('.exercise-title');
  const demonstration=title?.querySelector('a');
  if(demonstration)demonstration.textContent='Watch demo';
  title?.querySelector('.pill')?.remove();
  const prescription=template.content.querySelector('.prescription-grid');
  if(prescription){
   prescription.classList.add('lift-prescription');
   const intensity=prescription.lastElementChild;
   if(intensity?.querySelector('strong')?.textContent==='—')intensity.remove();
  }
  template.content.querySelector('.exercise-card > .previous')?.remove();
  for(let parent=form.parentElement;parent;parent=parent.parentElement)if(parent.tagName==='DETAILS')parent.open=true;
  const unit=['lb','lbs'].includes(state.client?.weight_unit)?'lb':'kg';
  const sessions=new Map((state.data.sessions||[]).map(s=>[s.id,s]));
  const session=sessions.get(state.selectedSessionId);const week=(state.data.weeks||[]).find(w=>w.id===session?.week_id);
  const dayOf=r=>sessions.get(r.training_session_id)?.session_date||String(r.performed_at||'').slice(0,10);
  const choice=typeof currentExerciseChoice==='function'?currentExerciseChoice(ex):ex.name;
  const history=(state.data.exerciseLogs||[]).filter(r=>(!r.client_id||r.client_id===state.client?.id)&&r.training_session_id!==state.selectedSessionId&&(r.program_exercise_id===ex.id||(ex.exercise_bank_id&&r.exercise_bank_id===ex.exercise_bank_id))&&(r.exercise_name||ex.name)===choice&&r.completed!==false&&(!session?.session_date||!dayOf(r)||dayOf(r)<=session.session_date)&&num(r.reps)>0&&!/^warm[ -]?up$/i.test(r.source_metadata?.original_set?.type||r.source_metadata?.set_type||'')).sort((a,b)=>dayOf(b).localeCompare(dayOf(a))||String(b.performed_at).localeCompare(String(a.performed_at)));
  const last=history[0],prior=last?history.filter(r=>last.training_session_id?r.training_session_id===last.training_session_id:String(r.performed_at).slice(0,10)===String(last.performed_at).slice(0,10)):[];
  const previousSession=sessions.get(last?.training_session_id);const previousWeek=(state.data.weeks||[]).find(w=>w.id===previousSession?.week_id);
  const deload=deloadFor(session,week)||recoveryText(ex.progression_notes)||recoveryText(ex.coach_instructions);
  const previousDeload=deloadFor(previousSession,previousWeek);
  const hold=/\bhold (?:weight|load|steady|reps|progression)\b|^hold$|same weight|no increase|do not increase|deliberately conservative load/i.test([ex.progression_notes,ex.coach_instructions].filter(Boolean).join(' '));
  const planned=fixedLoad(ex.load,unit);
  const staleHistory=!!(last&&session?.session_date&&dayOf(last)&&Date.parse(session.session_date)-Date.parse(dayOf(last))>14*864e5);
  const ceilingRows=Array.from({length:Math.max(1,Number(ex.sets||1))},(_,i)=>prior.find(r=>Number(r.set_number)===i+1));
  const allAtTop=ceilingRows.every((r,i)=>{const range=rangeOf(prescribedFor(ex,i+1));return !!(r&&range&&num(r.reps)>=range.high&&(effort(r)===null||effort(r)>=1)&&weightOf(r,unit)>0);});
  const unratedTop=allAtTop&&ceilingRows.some(r=>effort(r)===null);
  form.querySelectorAll('.set-log-row').forEach(row=>{
   const reps=row.querySelector('input[name^="reps_"]'),load=row.querySelector('input[name^="load_"]');if(!reps)return;
   row.classList.replace('set-log-row','le-lift-row');
   const set=Number(reps.name.split('_').at(-1)),saved=prior.find(r=>Number(r.set_number)===set);
   row.querySelector('.last-set')?.remove();
   const note=document.createElement('small');note.className='last-set';
   const weight=weightOf(saved,unit);
   note.textContent=saved&&saved.reps!=null?saved.reps+' reps':'—';
   if(weight!==null){const oldWeight=document.createElement('span');oldWeight.className='lift-last-weight';oldWeight.textContent=Number(weight.toFixed(1))+' '+unit;note.append(oldWeight);}
   note.title=saved?'Previous: '+fmt(saved.performed_at):'No previous set logged';
   const prescribed=prescribedFor(ex,set),range=rangeOf(prescribed);
   const target=document.createElement('small');target.className='lift-target';
   const suggestion=recommend({ex,choice,unit,saved,rx:prescribed,range,allAtTop,unratedTop,staleHistory,deload,previousDeload,hasPreviousSession:!!previousSession,hold,planned});
   target.textContent=suggestion.repLabel;
   const nextWeight=document.createElement('span');nextWeight.className='lift-next-weight';nextWeight.textContent=suggestion.weightLabel;target.append(nextWeight);target.title=suggestion.why;
   target.setAttribute('aria-label',suggestion.repLabel+' at '+suggestion.weightLabel+'. '+suggestion.why);
   const setHeading=document.createElement('div');setHeading.className='lift-set-heading';
   const setLabel=row.querySelector('b');if(setLabel){setLabel.textContent=String(set);setLabel.setAttribute('aria-label','Set '+set);setHeading.append(setLabel);}
   row.prepend(setHeading,note,target);
   if(load){
    const weightLabel=load.closest('label');weightLabel.classList.add('le-lift-weight');row.append(weightLabel);
    load.setAttribute('inputmode','decimal');load.placeholder='—';
    for(const node of [...weightLabel.childNodes])if(node!==load)node.remove();
    load.setAttribute('aria-label','Set '+set+' weight ('+unit+')');
   }
   const repsLabel=reps.closest('label');repsLabel.classList.add('le-lift-reps');for(const node of [...repsLabel.childNodes])if(node!==reps)node.remove();row.append(repsLabel);
   reps.setAttribute('inputmode','numeric');reps.placeholder='—';
   reps.setAttribute('aria-label','Set '+set+' reps');
   const rir=row.querySelector('input[name^="rir_"]')?.closest('label');if(rir){const detail=document.createElement('details');detail.className='lift-effort';const summary=document.createElement('summary');summary.textContent='Effort (optional)';detail.append(summary,rir);row.append(detail);}
  });
  const targetWeights=[...form.querySelectorAll('.lift-next-weight')].map(e=>e.textContent);
  const instruction=deload?'Recovery session: keep the load easy and leave 3–4 good reps in reserve.':targetWeights.some(t=>t.startsWith('↑'))?(unratedTop?'All sets reached the rep ceiling. Try the increase only if you had 1–2 good reps left; otherwise repeat the last load.':'You reached the rep ceiling. Use the suggested increase only if available and form stays controlled.'):targetWeights.some(t=>t.startsWith('↓'))?'Last set was below target at high effort. Go slightly lighter if available.':'';
  if(instruction){const p=document.createElement('p');p.className='lift-progression-cue';p.textContent=instruction;form.prepend(p);}
  if(ex.load && !/^[-—]+$/.test(String(ex.load).trim())){
   const cue=document.createElement('p');cue.className='lift-load-cue';
   cue.textContent='Prescribed load: '+ex.load;form.prepend(cue);
  }
  const header=document.createElement('div');header.className='lift-table-head';header.innerHTML='<span>Set</span><span>Last set</span><span aria-label="Recommended weight and reps">Suggested set</span><span>Weight ('+unit+')</span><span>Actual reps</span>';const firstRow=form.querySelector('.le-lift-row');if(firstRow)firstRow.before(header);
  const guide=template.content.querySelector('.rp-demo');if(guide){const disclosure=document.createElement('details');disclosure.className='lift-movement-guide';const summary=document.createElement('summary');const photo=guide.querySelector('.rp-visual');if(photo)summary.append(photo);const title=document.createElement('span');title.textContent='Exercise guide';summary.append(title);guide.before(disclosure);disclosure.append(summary,guide);}
  form.querySelector('button[type="submit"],button.btn.primary')?.replaceChildren(document.createTextNode('Save sets'));
  return template.innerHTML;
 };
})();
