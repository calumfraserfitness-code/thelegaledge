/* Preserve existing save handlers; make actual weight/reps the primary inputs. */
(function(){
 'use strict';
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
  if(form.querySelector('.last-set'))template.content.querySelector('.exercise-card > .previous')?.remove();
  for(let parent=form.parentElement;parent;parent=parent.parentElement)if(parent.tagName==='DETAILS')parent.open=true;
  const unit=state.client?.weight_unit==='lbs'?'lb':'kg';
  const choice=typeof currentExerciseChoice==='function'?currentExerciseChoice(ex):ex.name;
  const history=(state.data.exerciseLogs||[]).filter(r=>(!r.client_id||r.client_id===state.client?.id)&&r.training_session_id!==state.selectedSessionId&&(r.program_exercise_id===ex.id||(ex.exercise_bank_id&&r.exercise_bank_id===ex.exercise_bank_id))&&(r.exercise_name||ex.name)===choice).sort((a,b)=>String(b.performed_at).localeCompare(String(a.performed_at)));
  const last=history[0],prior=last?history.filter(r=>last.training_session_id?r.training_session_id===last.training_session_id:String(r.performed_at).slice(0,10)===String(last.performed_at).slice(0,10)):[];
  const targets=String(ex.reps||'').split(',').map(s=>s.trim());
  form.querySelectorAll('.set-log-row').forEach(row=>{
   const reps=row.querySelector('input[name^="reps_"]'),load=row.querySelector('input[name^="load_"]');if(!reps)return;
   const set=Number(reps.name.split('_').at(-1)),saved=prior.find(r=>Number(r.set_number)===set);
   row.querySelector('.last-set')?.remove();
   const note=document.createElement('small');note.className='last-set';
   const validLoad=saved?.load!==null&&saved?.load!==undefined&&saved?.load!==''&&Number.isFinite(Number(saved.load));
   const weight=validLoad?Number(saved.load)*((saved.load_unit||unit)===unit?1:unit==='lb'?2.2046226218:1/2.2046226218):null;
   note.textContent=saved?'Last time: '+(weight===null?'':Number(weight.toFixed(1))+' '+unit+' × ')+(saved.reps??'—')+' reps · '+fmt(saved.performed_at):'No previous set logged';
   const prescribed=(targets.length===Number(ex.sets)?targets[set-1]:ex.reps)?.trim();
   const target=document.createElement('small');target.className='lift-target';
   target.textContent=prescribed?'Target: '+prescribed.replace(/^(\d+)\s*-\s*(\d+)/,'$1–$2').replace(/^(\d+(?:–\d+)?)(?=\s+each\b|$)/i,'$1 reps'):'';
   const setHeading=document.createElement('div');setHeading.className='lift-set-heading';
   const setLabel=row.querySelector('b');if(setLabel)setHeading.append(setLabel);
   if(target.textContent)setHeading.append(target);
   row.prepend(setHeading,note);
   if(load){
    const weightLabel=load.closest('label');row.append(weightLabel);
    load.setAttribute('inputmode','decimal');load.placeholder='—';
    if(weightLabel.firstChild?.nodeType===3)weightLabel.firstChild.textContent='Weight ('+unit+')';
    load.setAttribute('aria-label','Set '+set+' weight ('+unit+')');
   }
   row.append(reps.closest('label'));
   reps.setAttribute('inputmode','numeric');reps.placeholder='—';
   reps.setAttribute('aria-label','Set '+set+' reps');
   const rir=row.querySelector('input[name^="rir_"]')?.closest('label');if(rir){const detail=document.createElement('details');detail.className='lift-effort';const summary=document.createElement('summary');summary.textContent='Effort (optional)';detail.append(summary,rir);row.append(detail);}
  });
  if(ex.load && !/^[-—]+$/.test(String(ex.load).trim())){
   const cue=document.createElement('p');cue.className='lift-load-cue';
   cue.textContent='Prescribed load: '+ex.load;form.prepend(cue);
  }
  form.querySelector('button[type="submit"],button.btn.primary')?.replaceChildren(document.createTextNode('Save sets'));
  return template.innerHTML;
 };
})();
