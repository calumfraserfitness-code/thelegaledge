/* Private baseline and reassessment comparison. No client data is embedded in this asset. */
(function(){
'use strict';
if(window.LegalEdgeBaseline)return;
const valid=v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v));
const date=v=>/^\d{4}-\d{2}-\d{2}/.test(String(v||''))?String(v).slice(0,10):'';
const own=(rows,c)=>(rows||[]).filter(r=>r.client_id===c.id);
const num=v=>Number(Number(v).toFixed(1)).toLocaleString('en-IE');
const dayLabel=d=>d?new Date(d+'T12:00:00Z').toLocaleDateString('en-IE',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}):'Date not recorded';
const point=(v,d,source)=>({value:v,date:date(d),source});
function points(rows,key,dateKey,source,predicate=v=>valid(v)){
 return rows.filter(r=>date(r[dateKey])&&predicate(r[key])).map(r=>point(Number(r[key]),r[dateKey],source)).sort((a,b)=>a.date.localeCompare(b.date));
}
const ordered=p=>p.sort((a,b)=>a.date.localeCompare(b.date));
function onboardingContext(c,d){
 const entry=own(d.onboarding,c).sort((a,b)=>String(a.submitted_at||a.created_at).localeCompare(String(b.submitted_at||b.created_at)))[0];
 if(!entry)return null;const res=entry.responses||{},sections=res.sections||{},legacy=String(res.text||'');
 const get=(label)=>{const lines=legacy.split(/\r?\n/);const i=lines.findIndex(x=>x.trim()===label);if(i<0)return '';return lines.slice(i+1).find(x=>x.trim())?.trim()||'';};
 const fields=[['Original goal',sections.lifestyle?.goals||get('PRIMARY GOALS')],['Typical sleep',sections.lifestyle?.sleep_hours?sections.lifestyle.sleep_hours+' hours':get('SLEEP HOURS')?get('SLEEP HOURS')+' hours':''],['Reported daily steps',sections.lifestyle?.current_steps||get('DAILY STEPS')],['Activity at onboarding',get('ACTIVITY LEVEL (DAYS/WEEK)')],['Training experience',sections.training?.experience||get('TRAINING EXPERIENCE')],['Work pattern',sections.lifestyle?.work_pattern||get('WORK WEEK TYPE')],['Typical meals per day',sections.nutrition?.meals_per_day||get('MEALS PER DAY')],['Wearable at onboarding',sections.lifestyle?.wearable||get('WEARABLE / HRV')],['Self-rated stress',valid(sections.lifestyle?.stress)?sections.lifestyle.stress+' / 10':'']];
 return {date:date(entry.submitted_at||entry.created_at),legacy:!!legacy,fields:fields.filter(([,v])=>String(v||'').trim())};
}
function weightHistory(c,d){
 if(c.track_weight===false)return [];
 const positive=v=>valid(v)&&Number(v)>0, factor=c.weight_unit==='lbs'?2.2046226218:1;
 const logs=[...points(own(d.checkins,c),'weight_kg','submitted_at','Check-in',positive),...points(own(d.progress,c),'weight_kg','entry_date','Progress log',positive),...points(own(d.healthDaily,c),'weight_kg','date','Connected health',positive)];
 // Identical same-day readings can be copied between sources; keep one dated reading, retaining distinct values.
 const byReading=new Map();for(const p of logs)byReading.set(p.date+'|'+p.value.toFixed(3),p);
 const baseline=positive(c.start_weight_kg)&&date(c.start_date)?point(Number(c.start_weight_kg),c.start_date,'Saved starting weight'):null;
 if(baseline)byReading.set(baseline.date+'|'+baseline.value.toFixed(3),baseline);
 return ordered([...byReading.values()]).map(p=>({...p,value:p.value*factor}));
}
function compare(c,d){
 const out=[],checks=own(d.checkins,c),progress=own(d.progress,c),daily=own(d.healthDaily,c),steps=own(d.steps,c);
 const pair=(label,unit,p,extra={})=>{const sorted=ordered(p);out.push({label,unit,first:sorted[0]||null,last:sorted.length>1&&sorted.at(-1).date!==sorted[0].date?sorted.at(-1):null,...extra});};
 const weightFactor=c.weight_unit==='lbs'?2.2046226218:1, weightUnit=c.weight_unit==='lbs'?'lb':'kg';
 if(c.track_weight!==false){
  const logs=[...points(checks,'weight_kg','submitted_at','Check-in',v=>valid(v)&&Number(v)>0),...points(progress,'weight_kg','entry_date','Progress log',v=>valid(v)&&Number(v)>0),...points(daily,'weight_kg','date','Connected health',v=>valid(v)&&Number(v)>0)];
  const byDay=new Map(ordered(logs).map(p=>[p.date,p]));const w=[...byDay.values()].map(p=>({...p,value:p.value*weightFactor}));
  const start=valid(c.start_weight_kg)&&Number(c.start_weight_kg)>0?point(Number(c.start_weight_kg)*weightFactor,c.start_date,'Saved starting weight'):w[0]||null;
  const last=w.at(-1);out.push({label:'Body weight',unit:weightUnit,first:start,last:last&&(!start||last.date>start.date)?last:null,formal:!!(start&&start.source==='Saved starting weight')});
 }
 pair('Body fat','%',points(progress,'body_fat_percent','entry_date','Progress log',v=>valid(v)&&Number(v)>0&&Number(v)<100));
 pair('Energy','/10',points(checks,'energy','submitted_at','Check-in',v=>valid(v)&&Number(v)>=1&&Number(v)<=10));
 pair('Sleep quality','/10',points(checks,'sleep','submitted_at','Check-in',v=>valid(v)&&Number(v)>=1&&Number(v)<=10));
 pair('Sleep duration','h',points(checks,'sleep_hours','submitted_at','Check-in',v=>valid(v)&&Number(v)>0&&Number(v)<=24));
 pair('Stress','/10',points(checks,'stress','submitted_at','Check-in',v=>valid(v)&&Number(v)>=1&&Number(v)<=10));
 pair('Average daily steps','steps',points(checks,'average_steps','submitted_at','Check-in average',v=>valid(v)&&Number(v)>0));
 pair('Training adherence','%',points(checks,'training_adherence','submitted_at','Check-in',v=>valid(v)&&Number(v)>=0&&Number(v)<=100));
 pair('Nutrition adherence','%',points(checks,'nutrition_adherence','submitted_at','Check-in',v=>valid(v)&&Number(v)>=0&&Number(v)<=100));
 pair('Resting heart rate','bpm',points(daily,'resting_heart_rate','date','Connected health',v=>valid(v)&&Number(v)>0));
 pair('Wearable sleep','h',points(daily,'sleep_minutes','date','Connected health',v=>valid(v)&&Number(v)>0&&Number(v)<=1440).map(p=>({...p,value:p.value/60})));
 const reports=own(d.files,c).filter(f=>f.file_type==='health_weekly_report').flatMap(f=>{try{const a=typeof f.notes==='string'?JSON.parse(f.notes):f.notes;return a?.version===1&&date(a.period_end)&&a.metrics?[{date:date(a.period_end),provider:String(a.provider||'Weekly health report'),metrics:a.metrics}]:[];}catch{return [];}});
 for(const [key,label,unit] of [['sleep_hours','Weekly reported sleep','h'],['resting_heart_rate','Weekly reported resting HR','bpm'],['average_steps','Weekly reported steps','steps'],['active_zone_minutes','Weekly active-zone minutes','min']]){
  const providers=[...new Set(reports.map(r=>r.provider))];for(const provider of providers){const observations=reports.filter(r=>r.provider===provider&&valid(r.metrics[key])&&Number(r.metrics[key])>=0).map(r=>point(Number(r.metrics[key]),r.date,provider+' weekly report · period end'));if(observations.length)pair(label+(providers.length>1?' · '+provider:''),unit,observations);}
 }
 const strength=(window.LegalEdgeStrength?.series?.(c,d,false)||[]).filter(g=>g.rows?.length).map(g=>({label:g.name,first:g.rows[0],last:g.rows.length>1?g.rows.at(-1):null,unit:g.unit}));
 return {metrics:out,strength,onboarding:onboardingContext(c,d),checks:checks.length,progress:progress.length,steps:steps.length,wearable:daily.length,diagnostics:own(d.diagnostics,c),healthFiles:own(d.files,c).filter(f=>/health|wearable|blood|diagnostic/i.test(f.file_type||''))};
}
const rounded=n=>Math.round((Number(n)+Number.EPSILON)*10)/10;
function signed(v,unit){const n=rounded(v);return (n>0?'+':n<0?'−':'')+num(Math.abs(n))+(unit==='/10'?' pts':unit==='%'?' pp':' '+unit);}
const measure=(p,unit)=>p?'<strong>'+esc(num(p.value)+(unit==='/10'?' / 10':unit==='%'?'%':' '+unit))+'</strong><small>'+esc(dayLabel(p.date))+' · '+esc(p.source)+'</small>':'<span class="ble-missing">Not recorded</span>';
function metricStatus(m,c={},held=false){
 if(!m.first)return {tone:'pending',label:'No baseline'};
 if(!m.last)return {tone:'pending',label:'Awaiting repeat'};
 const delta=rounded(m.last.value-m.first.value),label=m.label,latest=Number(m.last.value);
 const higher=['Energy','Sleep quality','Training adherence','Nutrition adherence'].includes(label),lower=label==='Stress';
 if(label==='Stress'&&latest>=8&&delta>=0)return {tone:'attention',label:'High reported stress',delta};
 if((label==='Energy'||label==='Sleep quality')&&latest<=3&&delta<=0)return {tone:'attention',label:label==='Energy'?'Low reported energy':'Low sleep quality',delta};
 if(higher||lower){if(!delta)return {tone:'stable',label:'Unchanged',delta};const good=higher?delta>0:delta<0;return {tone:good?'good':'attention',label:good?'Improving':'Needs attention',delta};}
 if(/steps/i.test(label)&&!held){const goal=Number(c.daily_steps_goal);if(Number.isFinite(goal)&&goal>0){if(latest>=goal)return {tone:'good',label:'Target met',delta};if(delta>0)return {tone:'good',label:'Closer to target',delta};if(delta<0)return {tone:'attention',label:'Further from target',delta};return {tone:'stable',label:'Below target · steady',delta};}}
 if(!delta)return {tone:'stable',label:'Unchanged',delta};
 return {tone:'context',label:delta>0?'Higher':'Lower',delta};
}
function badge(status){return '<span class="ble-status ble-'+status.tone+'"><span aria-hidden="true">'+({good:'✓',attention:'!',stable:'—',context:'↔',pending:'○'}[status.tone]||'—')+'</span> '+esc(status.label)+'</span>';}
function ageNote(p){if(!p?.date)return '';const gap=Math.floor((Date.now()-Date.parse(p.date+'T00:00:00Z'))/86400000);return gap>21?'<span class="ble-freshness">Last log '+gap+' days ago</span>':'';}
function miniComparison(m){
 const max=m.unit==='/10'?10:m.unit==='%'&&m.label!=='Body fat'?100:null;
 if(!max||!m.first||!m.last)return '';
 const size=p=>Math.max(0,Math.min(100,Number(p.value)/max*100));
 return '<div class="ble-bars" aria-hidden="true"><div><span>Start</span><i><b style="width:'+size(m.first)+'%"></b></i></div><div><span>Latest</span><i><b style="width:'+size(m.last)+'%"></b></i></div></div>';
}
function metricCard(m,c={},held=false){
 const status=metricStatus(m,c,held),change=m.last&&m.first?esc(signed(status.delta,m.unit)):m.first?'No repeat yet':'No baseline yet';
 return '<article class="ble-metric ble-tone-'+status.tone+'" data-ble-tone="'+status.tone+'"><div class="ble-card-head"><h3>'+esc(m.label)+'</h3>'+badge(status)+'</div><div class="ble-pair"><div><span>'+ (m.formal?'Starting record':'Earliest recorded')+'</span>'+measure(m.first,m.unit)+'</div><div><span>Latest recorded</span>'+measure(m.last,m.unit)+'</div></div>'+miniComparison(m)+'<div class="ble-change"><span>Change</span><strong>'+change+'</strong>'+ageNote(m.last||m.first)+'</div></article>';
}
function strengthStatus(g){if(!g.last)return {tone:'pending',label:'No repeat log'};const dl=rounded(g.last.load-g.first.load),dr=rounded(g.last.reps-g.first.reps);if(!dl&&!dr)return {tone:'stable',label:'Unchanged'};if(dl>=0&&dr>=0)return {tone:'good',label:'Higher performance'};if(dl<=0&&dr<=0)return {tone:'attention',label:'Lower performance'};return {tone:'context',label:'Mixed change'};}
function groupMetrics(rows,c,held){
 const groups=[['Recovery & wellbeing',m=>/^(Energy|Sleep quality|Sleep duration|Stress|Resting heart rate|Wearable sleep|Weekly reported sleep|Weekly reported resting HR)/.test(m.label)],['Training, nutrition & movement',m=>/steps|adherence|active-zone/i.test(m.label)],['Body & health',()=>true]];
 const seen=new Set();return groups.map(([name,filter])=>{const group=rows.filter(m=>!seen.has(m)&&filter(m));group.forEach(m=>seen.add(m));return group.length?'<div class="ble-metric-group"><h3>'+esc(name)+'</h3><div class="ble-grid">'+group.map(m=>metricCard(m,c,held)).join('')+'</div></div>':'';}).join('');
}
function weightOverview(m,c,d,held){
 const history=weightHistory(c,d);
 return '<div class="panel-head"><div><h2>Body &amp; health</h2></div></div>'+metricCard(m,c,held)+'<div data-ble-milestones></div><div class="ble-section"><h3>All weigh-ins <span class="ble-weigh-count">'+history.length+' recorded</span></h3>'+(history.length?'<div class="ble-table ble-weigh-history" tabindex="0" role="region" aria-label="All recorded weigh-ins"><table><thead><tr><th>Date</th><th>Weight ('+esc(m.unit)+')</th><th>Source</th></tr></thead><tbody>'+history.slice().reverse().map(p=>'<tr><th scope="row">'+esc(dayLabel(p.date))+'</th><td><strong>'+esc(num(p.value))+'</strong></td><td>'+esc(p.source)+'</td></tr>').join('')+'</tbody></table></div>':'<p class="ble-missing">No weigh-ins recorded yet.</p>')+'</div>';
}
function summaryMarkup(rows,c,held){
 const status=rows.map(m=>metricStatus(m,c,held)),count=t=>status.filter(s=>t==='other'?['stable','context','pending'].includes(s.tone):s.tone===t).length;
 return '<div class="ble-summary" role="group" aria-label="Filter progress comparisons">'+[['all','All measures',status.length],['good','Improving / on target',count('good')],['attention','Needs attention',count('attention')],['other','Other / no repeat',count('other')]].map(([key,label,n])=>'<button type="button" class="ble-summary-tile ble-'+key+'" data-ble-filter="'+key+'" aria-pressed="'+(key==='all')+'"><strong>'+n+'</strong><span>'+esc(label)+'</span></button>').join('')+'</div>';
}
function canShow(){return !!(state.client?.id&&state.user?.id&&!state.preview&&!state.client.deleted_at&&!state.client.archived_at&&state.client.start_date&&['active','ending'].includes(state.client.status)&&!['qa_synthetic','coach_health_test'].includes(state.client.source_system)&&!/\b(demo|qa|test)\b/i.test(state.client.display_name||''));}
const kinds=['Cardiorespiratory capacity','Upper-body strength','Lower-body strength','Functional capacity','Recovery / wellbeing','Body composition'];
function formalMarkup(rows){
 const groups=new Map();
 for(const r of rows){const a=r.responses||{};if(!kinds.includes(a.category)||typeof a.test!=='string'||typeof a.protocol!=='string'||typeof a.unit!=='string'||!valid(a.value)||!date(r.assessed_at))continue;
 const key=JSON.stringify([a.category,a.test.trim().toLowerCase(),a.protocol.trim().toLowerCase(),a.unit.trim().toLowerCase()]);
 if(!groups.has(key))groups.set(key,[]);groups.get(key).push({...a,date:date(r.assessed_at)});}
 const cards=[...groups.values()].map(g=>{g.sort((a,b)=>a.date.localeCompare(b.date));const f=g[0],l=g.at(-1),repeat=g.length>1&&l.date!==f.date;
 return '<article class="ble-test"><h3>'+esc(f.test)+'</h3><p class="muted">'+esc(f.category)+' · '+esc(f.protocol)+'</p><div class="ble-pair"><div><span>First test</span><strong>'+esc(num(f.value)+' '+f.unit)+'</strong><small>'+esc(dayLabel(f.date))+'</small></div><div><span>Latest repeat</span>'+(repeat?'<strong>'+esc(num(l.value)+' '+l.unit)+'</strong><small>'+esc(dayLabel(l.date))+'</small>':'<span class="ble-missing">Not repeated</span>')+'</div></div>'+(repeat?'<div class="ble-change"><span>Change: </span><strong>'+esc(signed(Number(l.value)-Number(f.value),f.unit))+'</strong>'+badge({tone:rounded(Number(l.value)-Number(f.value))?'context':'stable',label:rounded(Number(l.value)-Number(f.value))?'Review in context':'Unchanged'})+'</div>':'<p class="ble-change">'+badge({tone:'pending',label:'Awaiting repeat'})+'</p>')+'</article>';});
 const measured=new Set([...groups.values()].map(g=>g[0].category));
 const missing=kinds.filter(k=>!measured.has(k));
 return '<div class="ble-grid">'+cards.join('')+'</div>'+(missing.length?'<div class="ble-missing-tests"><strong>Not formally assessed</strong><ul>'+missing.map(k=>'<li>'+esc(k)+'</li>').join('')+'</ul></div>':'')+'<p class="muted">'+(cards.length?'Only tests with matching name, protocol and unit are compared.':'No formal repeatable test results recorded here yet. Historical training and check-ins above are not formal tests.')+'</p>';
}
function coachForm(held){return held?'<p class="ble-hold">Training is on hold. Do not schedule new physical testing until the existing hold has been reviewed and clearance obtained where appropriate.</p>':'<details class="ble-form"><summary>Record a completed baseline or repeat test</summary><form class="editor-grid" data-ble-test-form><label>Category<select name="category">'+kinds.map(k=>'<option>'+esc(k)+'</option>').join('')+'</select></label><label>Test name<input name="test" maxlength="100" required placeholder="e.g. fixed-workload cycle"></label><label>Actual test date<input name="date" type="date" max="'+esc(new Date().toISOString().slice(0,10))+'" required></label><label>Measured result<input name="value" type="number" step="any" required></label><label>Unit<input name="unit" maxlength="24" required placeholder="e.g. bpm, reps, seconds"></label><label>Repeatable protocol<input name="protocol" maxlength="350" required placeholder="Equipment, workload, duration, conditions"></label><button class="btn primary" type="submit">Save actual test result</button><span data-ble-status role="status"></span></form><p class="muted">Only enter completed, appropriate tests. Repeat the same protocol where safe; agree the timing with the client (often 6–8 weeks). This does not prescribe exercise or change the current plan.</p></details>';}
function showPanel(host,compact=false){
 if(!host||!canShow())return;
 host.querySelectorAll('.ble-panel').forEach(p=>p.remove());const c=state.client,d=state.data,model=compare(c,d),coach=state.role==='coach'&&!document.querySelector('#clientApp:not(.hidden)'),held=/training is on hold|pause the home workouts/i.test(c.goal_summary||'');
 const onboarding=model.onboarding;
 const context=onboarding?.fields.length?'<div class="ble-section"><h3>Original lifestyle & training profile</h3><p class="muted">'+(onboarding.legacy?'Imported onboarding snapshot saved ':'Onboarding submitted ')+esc(dayLabel(onboarding.date))+' · self-reported, not measured tests. These are historical answers, not current prescriptions.</p><div class="ble-context">'+onboarding.fields.map(([label,value])=>'<div><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></div>').join('')+'</div></div>':'';
 const weight=model.metrics.find(m=>m.label==='Body weight');
 const rows=model.metrics.filter(m=>m.first&&(compact||m!==weight)),missing=model.metrics.filter(m=>!m.first&&(compact||m!==weight));
 const overviewStatus=rows.map(m=>metricStatus(m,c,held)),goodCount=overviewStatus.filter(s=>s.tone==='good').length,attentionCount=overviewStatus.filter(s=>s.tone==='attention').length;
 const strength=model.strength.map(g=>'<tr><th scope="row">'+esc(g.label)+'</th><td>'+esc(num(g.first.load)+' '+g.unit+' × '+num(g.first.reps))+'<small>'+esc(dayLabel(g.first.day))+'</small></td><td>'+(g.last?esc(num(g.last.load)+' '+g.unit+' × '+num(g.last.reps))+'<small>'+esc(dayLabel(g.last.day))+'</small>':'<span class="ble-missing">No repeat log</span>')+'</td><td>'+badge(strengthStatus(g))+'</td></tr>').join('');
 const panel=document.createElement('section');panel.className='panel ble-panel';panel.dataset.clientId=c.id;
 if(compact){panel.innerHTML='<div class="panel-head"><div><span class="eyebrow">BASELINE & REASSESSMENT</span><h2>Starting point and progress</h2><p class="muted">Started '+esc(dayLabel(date(c.start_date)))+' · '+rows.length+' recorded measures · '+model.strength.length+' resistance movements with logs.</p></div><button class="btn primary small" data-ble-open>View baseline</button></div><div class="ble-overview-status">'+badge({tone:'good',label:goodCount+' improving / on target'})+badge({tone:'attention',label:attentionCount+' need attention'})+'</div>'+(held?'<p class="ble-hold">Training on hold — review before any physical testing.</p>':'');panel.querySelector('[data-ble-open]').onclick=()=>{if(state.client?.id===c.id){state.clientTab='progress';renderCoach();}};}
 else {
 panel.innerHTML='<div class="panel-head"><div><span class="eyebrow">STARTING POINT & PROGRESS</span><h2>Baseline & reassessment</h2><p class="muted">Coaching started '+esc(dayLabel(date(c.start_date)))+'. Actual dated observations only. Earliest available logs may be later than week 0.</p></div></div>'+(held?'<p class="ble-hold">Training is on hold. Historical data is available for review; do not initiate new physical tests.</p>':'')+summaryMarkup(rows,c,held)+'<p class="ble-legend">Green = improvement or target met · Red = needs attention · Neutral = unchanged or context-dependent · Amber = incomplete. Each comparison uses its own recorded dates.</p><div data-ble-groups>'+groupMetrics(rows,c,held)+'</div><p data-ble-filter-empty hidden class="ble-empty">No measures in this category.</p>'+context+'<details class="ble-details"><summary>Missing baseline measures ('+missing.length+')</summary><div class="ble-grid">'+missing.map(m=>metricCard(m,c,held)).join('')+'</div></details><div class="ble-section"><h3>Strength · first vs latest recorded working sets</h3><p class="muted">Same exercise and load unit. Best logged load and corresponding reps on each date; not a standardised test or a 1RM estimate.</p>'+(strength?'<div class="ble-table"><table><thead><tr><th>Exercise</th><th>First logged set</th><th>Latest logged set</th><th>Change</th></tr></thead><tbody>'+strength+'</tbody></table></div>':'<p class="ble-missing">No comparable resistance sets recorded.</p>')+'</div><div class="ble-section"><h3>Formal assessment & retest</h3><div data-ble-formal aria-live="polite"><p class="muted">Loading completed tests…</p></div>'+(coach?coachForm(held):'')+'</div><div class="ble-section"><h3>Source coverage</h3><p>'+model.progress+' progress entries · '+model.checks+' check-ins · '+model.wearable+' connected-health days · '+model.healthFiles.length+' health files · '+model.diagnostics.length+' diagnostic records.</p><p class="muted">Diagnostic and health reports remain in their existing private sections. Missing or unmeasured values are never treated as zero.</p></div>';
 }
 const overview=compact&&host.querySelector('#coachClientOverview');const head=host.querySelector('.page-head');if(overview)overview.append(panel);else if(head)head.after(panel);else host.prepend(panel);
 if(compact)return;
 if(weight){
  const top=document.createElement('section');top.className='panel ble-panel ble-weight-panel';top.dataset.clientId=c.id;
  top.innerHTML=weightOverview(weight,c,d,held);panel.before(top);
  if(head?.parentElement===host){host.prepend(head);head.after(top);}else host.prepend(top);
  const milestones=host.querySelector('.milestone-strip');
  if(milestones){const slot=top.querySelector('[data-ble-milestones]');slot.innerHTML='<h3>Progress milestones</h3>';slot.append(milestones);}
 }
 const filters=panel.querySelectorAll('[data-ble-filter]');filters.forEach(button=>button.onclick=()=>{
  const selected=button.dataset.bleFilter;filters.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  let shown=0;panel.querySelectorAll('[data-ble-groups] .ble-metric-group').forEach(group=>{let groupShown=0;group.querySelectorAll('[data-ble-tone]').forEach(card=>{const tone=card.dataset.bleTone,show=selected==='all'||selected===tone||selected==='other'&&['stable','context','pending'].includes(tone);card.hidden=!show;if(show){shown++;groupShown++;}});group.hidden=!groupShown;});panel.querySelector('[data-ble-filter-empty]').hidden=!!shown;
 });
 const owner=state.user.id,active=()=>panel.isConnected&&state.client?.id===c.id&&state.user?.id===owner&&canShow();
 async function load(){try{const {data,error}=await db.from('assessments').select('assessed_at,responses').eq('client_id',c.id).eq('assessment_type','performance_retest').order('assessed_at',{ascending:true});if(error)throw error;if(active())panel.querySelector('[data-ble-formal]').innerHTML=formalMarkup(data||[]);}catch{if(active())panel.querySelector('[data-ble-formal]').textContent='Formal assessment records could not be loaded. Refresh to try again.';}}
 load();
 const form=panel.querySelector('[data-ble-test-form]');if(form)form.onsubmit=async e=>{e.preventDefault();if(!active()||state.role!=='coach')return;const fd=new FormData(form),value=Number(fd.get('value')),dt=date(fd.get('date')),category=String(fd.get('category')),test=String(fd.get('test')).trim(),protocol=String(fd.get('protocol')).trim(),unit=String(fd.get('unit')).trim(),status=form.querySelector('[data-ble-status]'),button=form.querySelector('button');if(!valid(fd.get('value'))||!dt||dt>new Date().toISOString().slice(0,10)||!kinds.includes(category)||!test||!protocol||!unit){status.textContent='Complete all fields with the actual test details.';return;}button.disabled=true;try{const {error}=await db.from('assessments').insert({client_id:c.id,assessment_type:'performance_retest',assessed_at:dt+'T12:00:00Z',responses:{category,test,protocol,unit,value},source_system:'coach_manual'});if(error)throw error;if(active()){form.reset();status.textContent='Test saved.';await load();}}catch{if(active())status.textContent='Could not save this test. No result was confirmed.';}finally{button.disabled=false;}};
}
window.LegalEdgeBaseline={compare,formalMarkup,metricStatus,strengthStatus,weightHistory};
if(typeof coachProgress==='function'){const original=coachProgress;coachProgress=function(){const r=original.apply(this,arguments);showPanel(document.querySelector('#clientWorkspaceBody'));return r;};}
if(typeof clientProgress==='function'){const original=clientProgress;clientProgress=function(){const r=original.apply(this,arguments);showPanel(document.querySelector('#clientMain'));return r;};}
if(typeof coachOverview==='function'){const original=coachOverview;coachOverview=function(){const r=original.apply(this,arguments);showPanel(document.querySelector('#clientWorkspaceBody'),true);return r;};}
})();
