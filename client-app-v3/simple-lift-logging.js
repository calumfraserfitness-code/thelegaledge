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
  template.content.querySelector('.exercise-card > .previous')?.remove();
  for(let parent=form.parentElement;parent;parent=parent.parentElement)if(parent.tagName==='DETAILS')parent.open=true;
  const unit=state.client?.weight_unit==='lbs'?'lb':'kg';
  const choice=typeof currentExerciseChoice==='function'?currentExerciseChoice(ex):ex.name;
  const history=(state.data.exerciseLogs||[]).filter(r=>(!r.client_id||r.client_id===state.client?.id)&&r.training_session_id!==state.selectedSessionId&&(r.program_exercise_id===ex.id||(ex.exercise_bank_id&&r.exercise_bank_id===ex.exercise_bank_id))&&(r.exercise_name||ex.name)===choice).sort((a,b)=>String(b.performed_at).localeCompare(String(a.performed_at)));
  const last=history[0],prior=last?history.filter(r=>last.training_session_id?r.training_session_id===last.training_session_id:String(r.performed_at).slice(0,10)===String(last.performed_at).slice(0,10)):[];
  const targets=String(ex.reps||'').split(',').map(s=>s.trim());
  const session=(state.data.sessions||[]).find(s=>s.id===state.selectedSessionId);const week=(state.data.weeks||[]).find(w=>w.id===session?.week_id);
  const deload=!!(session?.source_metadata?.deload?.week_start&&session.source_metadata.deload.week_start===week?.week_start)||/deload|lighter|recovery/i.test(week?.title||'')||/deload|lighter|recovery/i.test(ex.progression_notes||'');
  const range=String(ex.reps||'').trim().match(/^(\d+)\s*[-–]\s*(\d+)$/);
  const top=range?Number(range[2]):null;
  const allAtTop=!!top&&prior.length>=Number(ex.sets||1)&&Array.from({length:Number(ex.sets||1)},(_,i)=>prior.find(r=>Number(r.set_number)===i+1)).every(r=>r&&Number(r.reps)>=top&&r.rir!==null&&r.rir!==undefined&&Number(r.rir)>=1&&Number(r.load)>0);
  const keepSameLoad=!allAtTop||deload||!!(ex.load&&String(ex.load).trim()&&!/^[-—]+$/.test(String(ex.load).trim()))||/hold|same weight|no increase/i.test(ex.progression_notes||'');
  form.querySelectorAll('.set-log-row').forEach(row=>{
   const reps=row.querySelector('input[name^="reps_"]'),load=row.querySelector('input[name^="load_"]');if(!reps)return;
   row.classList.replace('set-log-row','le-lift-row');
   const set=Number(reps.name.split('_').at(-1)),saved=prior.find(r=>Number(r.set_number)===set);
   row.querySelector('.last-set')?.remove();
   const note=document.createElement('small');note.className='last-set';
   const validLoad=saved?.load!==null&&saved?.load!==undefined&&saved?.load!==''&&Number.isFinite(Number(saved.load));
   const weight=validLoad?Number(saved.load)*((saved.load_unit||unit)===unit?1:unit==='lb'?2.2046226218:1/2.2046226218):null;
   note.textContent=saved&&saved.reps!=null?saved.reps+' reps':'—';
   if(weight!==null){const oldWeight=document.createElement('span');oldWeight.className='lift-last-weight';oldWeight.textContent=Number(weight.toFixed(1))+' '+unit;note.append(oldWeight);}
   note.title=saved?'Previous: '+fmt(saved.performed_at):'No previous set logged';
   const prescribed=(targets.length===Number(ex.sets)?targets[set-1]:ex.reps)?.trim();
   const target=document.createElement('small');target.className='lift-target';
   target.textContent=prescribed?prescribed.replace(/^(\d+)\s*-\s*(\d+)/,'$1–$2').replace(/^(\d+(?:–\d+)?)(?=\s+each\b|$)/i,'$1 reps'):'';
   const setHeading=document.createElement('div');setHeading.className='lift-set-heading';
   const setLabel=row.querySelector('b');if(setLabel){setLabel.textContent=String(set);setLabel.setAttribute('aria-label','Set '+set);setHeading.append(setLabel);}
   if(saved&&range&&!deload&&Number.isFinite(Number(saved.reps))&&Number(saved.reps)>0){
    const low=Number(range[1]),high=Number(range[2]);
    if(!keepSameLoad&&weight!==null){target.textContent=low+' reps';const nextWeight=document.createElement('span');nextWeight.className='lift-next-weight';nextWeight.textContent='If ready: '+Math.round((weight+(unit==='lb'?5:2.5))*10)/10+' '+unit;target.append(nextWeight);}
    else if(Number(saved.reps)<high&&!(saved.rir!==null&&saved.rir!==undefined&&Number(saved.rir)===0))target.textContent=Math.min(high,Math.max(low,Number(saved.reps)+1))+' reps';
    else target.textContent=low+'–'+high+' reps';
   }
   if(!target.textContent)target.textContent='—';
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
  if(ex.load && !/^[-—]+$/.test(String(ex.load).trim())){
   const cue=document.createElement('p');cue.className='lift-load-cue';
   cue.textContent='Prescribed load: '+ex.load;form.prepend(cue);
  }
  const header=document.createElement('div');header.className='lift-table-head';header.innerHTML='<span>Set</span><span>Last reps</span><span aria-label="Recommended reps">Suggested reps</span><span>Weight ('+unit+')</span><span>Actual reps</span>';const firstRow=form.querySelector('.le-lift-row');if(firstRow)firstRow.before(header);
  const guide=template.content.querySelector('.rp-demo');if(guide){const disclosure=document.createElement('details');disclosure.className='lift-movement-guide';const summary=document.createElement('summary');const photo=guide.querySelector('.rp-visual');if(photo)summary.append(photo);const title=document.createElement('span');title.textContent='Exercise guide';summary.append(title);guide.before(disclosure);disclosure.append(summary,guide);}
  form.querySelector('button[type="submit"],button.btn.primary')?.replaceChildren(document.createTextNode('Save sets'));
  return template.innerHTML;
 };
})();
