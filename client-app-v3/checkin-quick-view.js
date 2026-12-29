/* The weekly questions use the existing draft, upload and submission flow. */
(function(){
 'use strict';
 function goalContext(client,data,period){
  const current=period===window.CheckinStatus?.week?.(client);
  if(!current)return {summary:'',targets:[],recap:null};
  const targets=(data.coachingGoals||[]).filter(g=>g.client_id===client.id&&g.status==='active');
  const recap=(data.coachingGuidance||[]).filter(g=>g.client_id===client.id&&g.published&&/^Call recap · \d{4}-\d{2}-\d{2}$/.test(g.title))
   .sort((a,b)=>b.title.localeCompare(a.title)||String(b.created_at).localeCompare(String(a.created_at)))[0];
  return {summary:String(client.goal_summary||'').trim(),targets,recap};
 }
 function targetText(goal,client){
  if(!finiteRecorded(goal.target))return goal.title;
  const pounds=goal.metric==='weight_kg'&&client.weight_unit==='lbs';
  const value=Number(goal.target)*(pounds?2.2046226218:1);
  const unit=pounds?'lb':goal.unit||'';
  return goal.title+' · '+Number(value.toFixed(1)).toLocaleString()+(unit?' '+unit:'');
 }
 function goalPanel(goals,client){
  if(!goals.summary&&!goals.targets.length&&!goals.recap)return null;
  const box=document.createElement('details');box.className='checkin-goals';
  box.innerHTML='<summary>Review your agreed goals</summary>'+(goals.summary?'<details class="checkin-goal-notes"><summary>Full agreed plan</summary><p class="cw-lines">'+esc(goals.summary)+'</p></details>':'')+
   (goals.targets.length?'<div class="checkin-goal-grid">'+goals.targets.map(g=>'<div class="checkin-goal-tile"><span>'+esc(g.title)+'</span>'+(targetText(g,client)!==g.title?'<strong>'+esc(targetText(g,client).replace(g.title+' · ',''))+'</strong>':'')+'</div>').join('')+'</div>':'')+
   (goals.recap?'<details><summary>Latest agreed call recap · '+esc(fmt(goals.recap.title.slice(13)))+'</summary><p class="cw-lines">'+esc(goals.recap.body)+'</p></details>':'');
  return box;
 }
 function progressPanel(period,client){
  const section=document.createElement('section');section.className='checkin-progress-metrics';
  const week=(state.data.weeks||[]).find(w=>w.published&&w.week_start===period&&(!w.client_id||w.client_id===client.id));
  const lifts=(state.data.sessions||[]).filter(s=>week&&s.week_id===week.id&&(!s.client_id||s.client_id===client.id)&&
   ['weights','resistance'].includes(s.training_type)&&!['skipped','cancelled'].includes(s.status)&&s.source_metadata?.optional!==true);
  const recorded=lifts.filter(s=>s.status==='completed').length;
  section.innerHTML='<h2>Progress this week</h2><div class="checkin-counts">'+
   '<label>Strength sessions done<input name="strength_sessions_completed" type="number" min="0" max="28" step="1" inputmode="numeric" required>'+
   (lifts.length?'<small>'+recorded+' logged · '+lifts.length+' assigned. Include sessions outside the app.</small>':'<small>Include sessions outside the app.</small>')+'</label>'+
   '<label>Days on your food plan<input name="nutrition_days_on_plan" type="number" min="0" max="7" step="1" inputmode="numeric" required><small>Out of 7</small></label></div>';
  const previous=(state.data.checkins||[]).filter(r=>r.client_id===client.id&&r.period_start<period)
   .sort((a,b)=>b.period_start.localeCompare(a.period_start))[0];
  const values=previous?.original_answers||{};
  const last=[['Strength sessions completed','strength sessions'],['Days following the food plan','days on the food plan']]
   .filter(([k])=>finiteRecorded(values[k])).map(([k,label])=>Number(values[k])+' '+label);
  if(last.length)section.insertAdjacentHTML('beforeend','<small>Last check-in ('+esc(fmt(previous.period_start))+') · '+esc(last.join(' · '))+'</small>');
  return section;
 }
 function checkinSection(label,open=false){
  const section=document.createElement('details');
  section.className='checkin-step';
  section.open=open;
  section.innerHTML='<summary>'+esc(label)+'</summary><div class="checkin-step-body"></div>';
  return section;
 }
 function mount(){
  if(state.client?.onboarding_status==='complete'){
   document.querySelector('#clientMain .client-page-head')?.classList.add('pch-checkin-hero','pch-start-hero');
  }
  const form=document.querySelector('#checkinForm');
  if(!form||form.dataset.quickView||!state.client||!['client','coach'].includes(state.role))return;
  const stages=[...form.querySelectorAll('[data-checkin-stage]')],weight=form.querySelector('[name="weight_display"]');
  if(stages.length!==3||!weight)return;
  form.dataset.quickView='true';
  const period=form.elements.period_start.value,client=state.client,zone=client.timezone||'Europe/Dublin';
  const due=window.CheckinStatus?.due?.(client,period);
  const heading=document.querySelector('#clientMain .client-page-head');
  if(heading){
   heading.querySelector('.eyebrow')?.remove();
   const title=heading.querySelector('h1');if(title)title.textContent='Weekly check-in';
   heading.querySelector('p')?.remove();
  }
  const weightLabel=weight.closest('label');
  weightLabel.firstChild.textContent='Current weight ('+(client.weight_unit==='lbs'?'lb':'kg')+')';
  const weightHelp=form.querySelector('#checkinWeightHelp');
  if(weightHelp){
   const previous=weightHelp.textContent.split('Enter a new reading')[0].trim().replace('Latest saved weigh-in:', 'Last logged:');
   weightHelp.textContent=previous;
  }
  const main=document.createElement('section');
  main.className='checkin-main';
  const progress=checkinSection('Weight, training & food',true), recoveryStep=checkinSection('Energy, sleep & stress'), notes=checkinSection('Next week');
  const progressBody=progress.lastElementChild, notesBody=notes.lastElementChild;
  main.append(progress,recoveryStep,notes);
  if(client.track_weight!==false){
   const weighIn=document.createElement('section');
   weighIn.className='checkin-weigh-in';
   weighIn.append(weightLabel);
   if(weightHelp)weighIn.append(weightHelp);
   weighIn.insertAdjacentHTML('beforeend','<label class="checkin-no-weight"><input type="checkbox" name="weight_not_recorded" value="yes"> I haven’t weighed this week</label>');
   const skipped=weighIn.querySelector('input[type="checkbox"]');
   function syncWeight(){weight.disabled=skipped.checked;weight.required=!skipped.checked;}
   skipped.addEventListener('change',syncWeight);
   form.addEventListener('checkin-draft-restored',syncWeight);
   syncWeight();
   progressBody.append(weighIn);
  }
  const goals=goalContext(client,state.data,period),agreed=goalPanel(goals,client);
  progressBody.append(progressPanel(period,client));
  if(agreed)main.append(agreed);
  form.checkinGoalSnapshot=[goals.summary,...goals.targets.map(g=>targetText(g,client))].filter(Boolean).join(' · ').slice(0,2000);

  notesBody.innerHTML=
   '<label>One action for next week<textarea name="next_week_availability" rows="2" maxlength="1200" required></textarea></label>'+
   '<details class="checkin-extra"><summary>Anything else? (optional)</summary><label>Training notes<textarea name="challenges" rows="2" maxlength="1200"></textarea></label><label>Food notes<textarea name="food_summary" rows="2" maxlength="1200"></textarea></label></details>';
  const recovery=document.createElement('fieldset');
  recovery.className='checkin-recovery';
  recovery.innerHTML='<legend>Recovery</legend>';
  for(const name of ['energy','sleep','stress']){
   const score=form.querySelector('[name="'+name+'"]')?.closest('fieldset');
   if(score){score.querySelector('input').required=true;recovery.append(score);}
  }
  recoveryStep.lastElementChild.append(recovery);
  for(const [section,next] of [[progress,recoveryStep],[recoveryStep,notes]]){
   section.lastElementChild.insertAdjacentHTML('beforeend','<button type="button" class="btn ghost checkin-continue">Continue</button>');
   section.querySelector('.checkin-continue').onclick=()=>{
    const invalid=[...section.querySelectorAll('input,textarea')].find(field=>!field.validity.valid);
    if(invalid){invalid.reportValidity();return;}
    section.open=false;next.open=true;next.querySelector('summary').focus();
   };
  }
  form.addEventListener('invalid',event=>{
   const section=event.target.closest('.checkin-step');
   if(section)section.open=true;
  },true);
  stages[0].before(main);
  const picker=document.querySelector('#checkinWeekChoice');
  if(picker&&heading){
   const bar=picker.closest('section');
   bar.classList.add('checkin-week-picker');
   bar.querySelector('p')?.remove();
   if(due&&+due>Date.now()){
    const deadline=document.createElement('small');
    deadline.textContent='Due '+new Intl.DateTimeFormat('en',{timeZone:zone,weekday:'short',day:'numeric',month:'short',hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(due);
    bar.append(deadline);
   }
   heading.after(bar);
  }
  const nav=form.querySelector('.refresh-checkin-navigation');
  const voice=stages[2].querySelector('.refresh-voice');
  for(const section of stages){
   if(section===stages[2]&&voice){section.replaceChildren(voice);continue;}
   section.remove();
  }
  if(voice){
   const details=document.createElement('details');details.className='checkin-extra';details.dataset.checkinExtra='';
   details.innerHTML='<summary>Voice note <small>Optional</small></summary>';
   voice.querySelector('h3')?.remove();
   const description=voice.querySelector('p');if(description)description.textContent='Record up to 2 minutes or attach an audio file.';
   voice.before(details);details.append(voice);stages[2].hidden=false;
   if(nav)nav.before(stages[2]);
  }
  form.querySelector('.refresh-checkin-progress')?.setAttribute('hidden','');
  for(const id of ['checkinBack','checkinNext']){const button=form.querySelector('#'+id);if(button)button.hidden=true;}
  const submit=form.querySelector('#checkinSubmit');if(submit)submit.hidden=false;
  const submitCheckin=form.onsubmit;
  form.onsubmit=function(event){
   for(const field of form.querySelectorAll('textarea[required]'))field.value=field.value.trim();
   if(!form.reportValidity()){event.preventDefault();return;}
   return submitCheckin.call(this,event);
  };
 }
 const before=clientCheckin;clientCheckin=function(){const result=before();mount();return result;};
 const render=renderClient;renderClient=function(){const user=state.user?.id,id=state.client?.id,result=render();Promise.resolve(result).then(()=>{if(state.user?.id===user&&state.client?.id===id&&state.clientView==='checkin')mount();}).catch(()=>{});return result;};
 window.CheckinQuickView={mount};
})();
