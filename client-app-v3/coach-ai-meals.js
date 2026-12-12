/* Coach-only saved meal drafts. Existing menus change only on explicit application. */
(function(){
 'use strict';
 const drafts=new Map(),fields=['calories','protein_g','carbs_g','fat_g'];
 const key=()=>state.user?.id+':'+state.client?.id;
 const own=()=>{const k=key();if(!drafts.has(k))drafts.set(k,{loaded:false,draft:null,dirty:false,error:''});return drafts.get(k);};
 const record=()=>[...(state.data.onboarding||[])].filter(r=>!r.client_id||r.client_id===state.client.id).sort((a,b)=>Number(b.version||0)-Number(a.version||0))[0];
 const number=v=>v===''||v===null||v===undefined?null:Number.isFinite(Number(v))?Number(v):null;
 const labels={foods_to_include:'Foods they enjoy',foods_to_avoid:'Foods to avoid',food_restrictions:'Allergies & dietary rules',restrictions:'Allergies & dietary rules',typical_eating:'Current eating',meals_per_day:'Main meals per day',meal_prep_time:'Preparation time',meal_routine:'Cooking & leftovers',workday_meals:'Workday lunches',snack_preferences:'Snacks',food_budget:'Budget & shopping',weekend_meals:'Weekends',nutrition_approach:'Preferred portions',tracking_safety:'Tracking preferences'};
 function foodNotes(answers){
  const values=new Map(Object.entries(answers).map(([field,value])=>[
   field.toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/_$/,''),String(humanValue(value)||'').trim()
  ]));
  const read=(...names)=>names.map(name=>values.get(name)).find(value=>value&&!/^(none|no|n\/a)[.!]?$/i.test(value))||'';
  const compact=value=>value.length>125?value.slice(0,125).replace(/\s+\S*$/,'')+'…':value;
  const rules=[read('food_restrictions','restrictions'),read('food_allergies_intolerances','allergies_intolerances'),
   read('foods_to_avoid','foods_to_exclude')].filter(Boolean);
  return [
   ['Dietary rules & foods to avoid',[...new Set(rules)].join(' · ')],
   ['Likes',compact(read('foods_to_include','food_preferences'))],
   ['Usual meals',compact(read('typical_eating','typical_day_of_eating','workday_meals'))]
  ].filter(([,value])=>value);
 }
 function input(name,label,value,attrs=''){return `<label>${label}<input name="${name}" value="${esc(value??'')}" ${attrs}></label>`;}
 function totals(payload,targets){const day=payload.days[0],sum={};for(const k of fields){sum[k]=Math.round(day.meals.reduce((n,m)=>n+(number(m[k])||0),0)*10)/10;day[k]=targets?.[k]??sum[k];}return sum;}
 function paintDraft(host){
  const c=own(),draft=c.draft;if(!draft){host.innerHTML=c.error?`<p role="status">${esc(c.error)}</p>`:'';return;}
  if(draft.status==='applied'){host.innerHTML='<p>Latest generated menu applied. Edit the saved meals below, or generate a new draft.</p>';return;}
  const day=draft.payload.days[0],sum=totals(draft.payload,draft.requested_targets);host.innerHTML=`<form id="aiMealEditor"><div class="panel-head"><div><h3>${esc(day.name)}</h3><p>Private draft</p></div></div><p>If you change ingredients or portions, update the estimated nutrition.</p>${draft.review_notes?.length?`<details><summary>Draft review notes</summary><ul>${draft.review_notes.map(n=>`<li>${esc(n)}</li>`).join('')}</ul></details>`:''}
   <div class="editor-grid">${input('menu_name','Menu name',day.name)}</div>
   ${day.meals.map((m,i)=>`<details class="panel" ${i===0?'open':''}><summary><b>${esc(m.name)}</b> · ${Math.round(m.calories)} kcal · ${Math.round(m.protein_g)}g protein</summary><div class="editor-grid">${input('name_'+i,'Meal name',m.name)}<label>Meal type<select name="type_${i}">${['Breakfast','Lunch','Dinner','Snack'].map(t=>`<option ${m.meal_type===t?'selected':''}>${t}</option>`).join('')}</select></label>${fields.map((k,j)=>input(k+'_'+i,['Calories','Protein (g)','Carbs (g)','Fat (g)'][j],m[k],'type="number" min="0" step="0.1" required')).join('')}</div><h4>Ingredients for one portion</h4><div class="editor-grid">${m.ingredients.map((ingredient,j)=>`${input('ingredient_'+i+'_'+j,'Food · raw/cooked basis',ingredient.name,'required')}${input('quantity_'+i+'_'+j,'Amount',ingredient.quantity,'type="number" min="0.01" step="any" required')}${input('unit_'+i+'_'+j,'Unit',ingredient.unit,'required')}<button type="button" class="text-btn" data-ai-remove="${i}:${j}">Remove ingredient</button>`).join('')}</div><button type="button" class="btn ghost small" data-ai-add="${i}">Add ingredient</button><label>Preparation<textarea name="steps_${i}" rows="4" required>${esc(m.cooking_instructions)}</textarea></label><label>Swap ideas · one per line<textarea name="swaps_${i}" rows="3">${esc((m.swaps||[]).join('\n'))}</textarea></label></details>`).join('')}
   <p>Coach targets: ${esc(draft.requested_targets?.calories??day.calories)} kcal · ${esc(draft.requested_targets?.protein_g??day.protein_g)}g protein. Carbs and fat use the agreed targets, or recipe totals where no target was entered.</p><p id="aiMealTotals">Daily recipe totals: ${fields.map((k,i)=>`${Math.round(sum[k])}${[' kcal','g protein','g carbs','g fat'][i]}`).join(' · ')}</p><p id="aiMealEditStatus" role="status">${c.dirty?'Unsaved changes':'Draft saved'}</p><button type="submit" class="btn ghost">Save draft edits</button></form>
   <form id="aiMealApply"><p>Applying replaces the active menu and assigns this week. If the week is already published, clients can see the updated menu.</p><label class="toggle-field"><input type="checkbox" name="reviewed" required>I have reviewed the ingredients, restrictions, portions and nutrition estimates.</label><button type="submit" class="btn primary">Apply this menu to the current week</button><p role="status"></p></form>`;
  const form=host.querySelector('#aiMealEditor'),clientId=state.client.id,userId=state.user?.id,k=key();
  function read(){const f=new FormData(form);day.name=String(f.get('menu_name')||'');day.meals.forEach((m,i)=>{m.name=String(f.get('name_'+i)||'');m.meal_type=f.get('type_'+i);for(const field of fields)m[field]=number(f.get(field+'_'+i));m.ingredients.forEach((ingredient,j)=>{ingredient.name=String(f.get('ingredient_'+i+'_'+j)||'');ingredient.quantity=number(f.get('quantity_'+i+'_'+j));ingredient.unit=String(f.get('unit_'+i+'_'+j)||'');});m.cooking_instructions=String(f.get('steps_'+i)||'');m.swaps=String(f.get('swaps_'+i)||'').split('\n').map(s=>s.trim()).filter(Boolean);});totals(draft.payload,draft.requested_targets);}
  form.oninput=()=>{read();c.dirty=true;$('#aiMealEditStatus').textContent='Unsaved changes';$('#aiMealTotals').textContent='Daily recipe totals: '+fields.map((field,i)=>Math.round(totals(draft.payload,draft.requested_targets)[field])+[' kcal','g protein','g carbs','g fat'][i]).join(' · ');};
  form.querySelectorAll('[data-ai-add],[data-ai-remove]').forEach(b=>b.onclick=()=>{read();if(b.dataset.aiAdd!==undefined)day.meals[Number(b.dataset.aiAdd)].ingredients.push({name:'',quantity:1,unit:'g'});else{const [i,j]=b.dataset.aiRemove.split(':').map(Number);day.meals[i].ingredients.splice(j,1);}c.dirty=true;paintDraft(host);});
  async function save(){read();validateNutritionImport(draft.payload);const rows=await query('Save meal draft',db.from('client_nutrition_ai_drafts').update({payload:draft.payload,updated_at:new Date().toISOString()}).eq('id',draft.id).eq('client_id',clientId).eq('coach_id',userId).eq('status','draft').eq('updated_at',draft.updated_at).select('*'));if(rows.length!==1)throw Error('This draft changed in another window. Reopen Nutrition before retrying.');if(key()!==k)return false;c.draft=rows[0];c.dirty=false;Object.assign(draft,rows[0]);return true;}
  form.onsubmit=async e=>{e.preventDefault();if(key()!==k)return;setBusy(e.submitter,true);try{if(await save())$('#aiMealEditStatus').textContent='Draft edits saved';}catch(err){if(key()===k)$('#aiMealEditStatus').textContent=err.message;}finally{if(e.submitter?.isConnected)setBusy(e.submitter,false);}};
  const apply=host.querySelector('#aiMealApply');let applying=false;
  apply.onsubmit=async e=>{e.preventDefault();if(applying||key()!==k||!new FormData(apply).has('reviewed'))return;applying=true;setBusy(e.submitter,true,'Applying menu…');const status=apply.querySelector('[role=status]');try{if(c.dirty&&!await save())return;const result=await query('Apply meal draft',db.rpc('apply_client_ai_nutrition_draft',{p_draft:draft.id,p_expected:draft.updated_at}));if(!result)throw Error('Application was not confirmed. Reopen Nutrition before retrying.');if(key()!==k)return;await loadClientData(clientId);if(key()!==k)return;c.draft={...draft,status:'applied'};state.selectedNutritionPlanId=state.data.nutritionPlans.find(p=>p.is_active!==false)?.id;coachNutrition();toast('Menu applied. Review and publish the client’s week when ready.');}catch(err){if(key()===k&&status.isConnected)status.textContent=err.message;}finally{applying=false;if(e.submitter?.isConnected)setBusy(e.submitter,false);}};
 }
 const before=coachNutrition;
 coachNutrition=function(){
  const result=before();if(state.role!=='coach'||!state.client||!$('#clientWorkspaceBody'))return result;
  const host=$('#clientWorkspaceBody'),k=key(),c=own(),intake=record(),sections=legacyIntakeSections(intake)||{},nutrition=sections.nutrition||sections.Nutrition||{};
  const plan=state.data.nutritionPlans.find(p=>p.id===state.selectedNutritionPlanId)||state.data.nutritionPlans.find(p=>p.is_active!==false),targets=DailyNutrition.targets(state.client,plan,null),range=DailyNutrition.targetRange(state.client,localCoachingDate());
  const notes=foodNotes(nutrition), submitted=intake?.completed_at||intake?.submitted_at;
  const macroLabel=[number(targets.carbs_g)>0?number(targets.carbs_g)+' g carbs':'',number(targets.fat_g)>0?number(targets.fat_g)+' g fat':''].filter(Boolean).join(' · ');
  host.querySelector('#coachAIMeals')?.remove();const panel=document.createElement('section');panel.className='panel';panel.id='coachAIMeals';
  panel.innerHTML=`<h2>Draft a meal plan</h2>
   ${notes.length?`<dl class="ai-meal-notes">${notes.map(([label,value])=>`<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`:''}
   ${Object.keys(nutrition).length?`<details class="ai-meal-details"><summary>Full food answers${submitted?' · '+esc(fmt(submitted)):''}</summary>
    <dl class="detail-list">${Object.entries(nutrition).map(([name,value])=>`<div><dt>${esc(labels[name]||title(name.replaceAll('_',' ')))}</dt><dd style="white-space:pre-wrap">${esc(humanValue(value)||'Not supplied')}</dd></div>`).join('')}</dl></details>`:
    '<p class="muted">No food answers saved yet.</p>'}
   ${range?`<p class="ai-meal-range">Weekday target ${esc(range.calorie_min)}–${esc(range.calorie_max)} kcal through ${esc(fmt(range.end_date))}. This draft uses the targets below. Review weekday portions separately.</p>`:''}
   <form id="aiMealGenerate"><div class="editor-grid ai-meal-targets">
    ${input('calories','Calories per day',targets.calories,'type="number" min="1" step="any" required')}
    ${input('protein_g','Protein per day (g)',targets.protein_g,'type="number" min="1" step="any" required')}
   </div><details class="ai-meal-details"><summary>Optional carbs &amp; fat${macroLabel?' · '+esc(macroLabel):''}</summary><div class="editor-grid ai-meal-targets">
    ${input('carbs_g','Carbs (g)',targets.carbs_g,'type="number" min="1" step="any"')}
    ${input('fat_g','Fat (g)',targets.fat_g,'type="number" min="1" step="any"')}
   </div></details><button type="submit" class="btn primary" ${!intake||state.preview?'disabled':''}>Create meal draft</button>
   <p id="aiMealGenerationStatus" role="status">${state.preview?'Sign in to save a real draft.':!intake?'Completed intake is required to generate a draft.':''}</p></form><div id="aiMealDraft"></div>`;host.prepend(panel);
  const generation=panel.querySelector('#aiMealGenerate');let generating=false;
  generation.addEventListener('invalid',e=>{const details=e.target.closest('details');if(details)details.open=true;},true);
  generation.onsubmit=async e=>{e.preventDefault();if(generating||key()!==k)return;generating=true;setBusy(e.submitter,true,'Creating meals…');const status=panel.querySelector('#aiMealGenerationStatus');status.textContent='Creating and saving the draft from this client’s food answers…';const data=new FormData(generation),requested=Object.fromEntries(fields.map(field=>[field,number(data.get(field))]));try{const {data,error}=await db.functions.invoke('generate-client-meals',{body:{client_id:state.client.id,targets:requested}});if(error){let message='Meal generation failed. Your current menu is unchanged.';try{message=(await error.context.json()).error||message;}catch{}throw Error(message);}if(data?.error)throw Error(data.error);if(!data?.draft?.id||data.draft.client_id!==state.client?.id||data.draft.coach_id!==state.user?.id)throw Error('The saved draft could not be confirmed.');if(key()!==k)return;c.draft=data.draft;c.dirty=false;c.loaded=true;c.error='';status.textContent='Draft saved. Edit the recipes below, then review and apply.';paintDraft(panel.querySelector('#aiMealDraft'));}catch(err){if(key()===k&&status.isConnected)status.textContent=err.message;}finally{generating=false;if(e.submitter?.isConnected)setBusy(e.submitter,false);}};
  paintDraft(panel.querySelector('#aiMealDraft'));
  if(!c.loaded&&!state.preview){c.loaded=true;const originalDraft=c.draft;query('Saved AI meal drafts',db.from('client_nutrition_ai_drafts').select('*').eq('client_id',state.client.id).eq('coach_id',state.user.id).order('created_at',{ascending:false}).limit(1)).then(rows=>{if(key()!==k||!panel.isConnected||c.dirty||c.draft!==originalDraft)return;c.draft=rows[0]||null;paintDraft(panel.querySelector('#aiMealDraft'));}).catch(()=>{if(key()===k&&panel.isConnected){c.error='Saved drafts could not load. Reopen Nutrition to retry.';c.loaded=false;paintDraft(panel.querySelector('#aiMealDraft'));}});}
  return result;
 };
})();
