/* Direct WHOOP connection. No account keys are ever sent to the browser. */
(function(){
 const measure=(v,d=0)=>typeof v==='number'&&Number.isFinite(v)?v.toFixed(d):'—';
 const hours=v=>typeof v==='number'&&Number.isFinite(v)?(v/3600000).toFixed(1)+' h':'—';
 const mins=v=>typeof v==='number'&&Number.isFinite(v)?Math.round(v/60000)+' min':'—';
 const localDay=(r,field='start')=>{
  const raw=r?.[field]||r?.created_at;if(!raw)return '—';
  const date=new Date(raw);if(!Number.isFinite(date.getTime()))return '—';
  const offset=String(r?.timezone_offset||'').match(/^([+-])(\d\d):(\d\d)$/);
  if(offset){date.setUTCMinutes(date.getUTCMinutes()+(offset[1]==='-'?-1:1)*(Number(offset[2])*60+Number(offset[3])));}
  return date.toISOString().slice(0,10);
 };
 const score=r=>r?.score_state==='SCORED'&&r.score?r.score:{};
 const byDate=(rows,field='start')=>[...(Array.isArray(rows)?rows:[])].sort((a,b)=>String(b[field]||b.created_at).localeCompare(String(a[field]||a.created_at)));
 const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
 function grid(target,metrics){
  const g=node('div',null,'hub-data-grid');for(const [label,value] of metrics){const c=node('article');c.append(node('small',label),node('strong',value));g.append(c);}target.append(g);
 }
 function history(target,title,headers,rows){
  const section=node('details',null,'hub-history');section.append(node('summary',title+' · '+rows.length+' records'));if(!rows.length){section.append(node('p','No readings received.'));target.append(section);return;}
  const wrap=node('div');wrap.style.overflowX='auto';const table=node('table');table.style.width='100%';const header=node('tr');headers.forEach(h=>header.append(node('th',h)));const head=node('thead');head.append(header);table.append(head);
  const body=node('tbody');rows.forEach(row=>{const tr=node('tr');row.forEach(v=>tr.append(node('td',v)));body.append(tr);});table.append(body);wrap.append(table);section.append(wrap);target.append(section);
 }
 function readings(target,data){
  if(!data?.period_start){target.append(node('p','No WHOOP readings yet. Once the first successful sync completes they will appear here.'));return;}
  const cycles=byDate(data.cycles),sleeps=byDate(data.sleeps,'end'),recoveries=byDate(data.recovery,'created_at'),workouts=byDate(data.workouts);
  const rec=score(recoveries[0]),sleep=score(sleeps.find(s=>!s.nap)),cycle=score(cycles[0]),stage=sleep.stage_summary||{},body=data.measurements||{};
  const totalSleep=['total_light_sleep_time_milli','total_slow_wave_sleep_time_milli','total_rem_sleep_time_milli'].every(k=>typeof stage[k]==='number')?stage.total_light_sleep_time_milli+stage.total_slow_wave_sleep_time_milli+stage.total_rem_sleep_time_milli:null;
  target.append(node('h3','Latest WHOOP readings'),node('p','Latest record for each metric · dates in the history below. A missing or unscored reading stays blank.'));
  grid(target,[['Recovery',measure(rec.recovery_score)+'%'],['HRV',measure(rec.hrv_rmssd_milli,1)+' ms'],['Resting heart rate',measure(rec.resting_heart_rate)+' bpm'],['Daily strain',measure(cycle.strain,1)],['Sleep duration',hours(totalSleep)],['Sleep performance',measure(sleep.sleep_performance_percentage)+'%'],['Respiratory rate',measure(sleep.respiratory_rate,1)+' /min'],['Blood oxygen',measure(rec.spo2_percentage,1)+'%'],['Skin temperature',measure(rec.skin_temp_celsius,1)+' °C'],['Sleep efficiency',measure(sleep.sleep_efficiency_percentage,1)+'%'],['Sleep consistency',measure(sleep.sleep_consistency_percentage)+'%'],['WHOOP recorded steps',measure(cycles[0]?.step_count)],['Max heart rate',measure(body.max_heart_rate)+' bpm'],['Body weight',measure(body.weight_kilogram,1)+' kg'],['Height',measure(body.height_meter,2)+' m']]);
  const cycleMap=new Map(cycles.map(c=>[String(c.id),c]));const sleepMap=new Map(sleeps.map(s=>[String(s.id),s]));
  history(target,'Recovery history',['Date','Recovery %','HRV ms','RHR bpm','SpO₂ %','Skin °C'],recoveries.map(r=>{const s=score(r);return [localDay(sleepMap.get(String(r.sleep_id))||cycleMap.get(String(r.cycle_id))||r,sleepMap.has(String(r.sleep_id))?'end':'start'),measure(s.recovery_score),measure(s.hrv_rmssd_milli,1),measure(s.resting_heart_rate),measure(s.spo2_percentage,1),measure(s.skin_temp_celsius,1)];}));
  history(target,'Sleep and naps',['Wake date','Type','Performance %','Light','Deep','REM','Awake','Efficiency %','Consistency %','Resp./min','Sleep need','Disturbances'],sleeps.map(r=>{const s=score(r),g=s.stage_summary||{},n=s.sleep_needed||{};const keys=['baseline_milli','need_from_sleep_debt_milli','need_from_recent_strain_milli','need_from_recent_nap_milli'];return [localDay(r,'end'),r.nap?'Nap':'Sleep',measure(s.sleep_performance_percentage),hours(g.total_light_sleep_time_milli),hours(g.total_slow_wave_sleep_time_milli),hours(g.total_rem_sleep_time_milli),hours(g.total_awake_time_milli),measure(s.sleep_efficiency_percentage,1),measure(s.sleep_consistency_percentage),measure(s.respiratory_rate,1),keys.every(k=>typeof n[k]==='number')?hours(keys.reduce((a,k)=>a+n[k],0)):'—',measure(g.disturbance_count)];}));
  history(target,'Day strain and activity',['Cycle date','Strain','Avg HR','Max HR','Steps','Energy kcal'],cycles.map(r=>{const s=score(r);return [localDay(r),measure(s.strain,1),measure(s.average_heart_rate),measure(s.max_heart_rate),measure(r.step_count),typeof s.kilojoule==='number'?measure(s.kilojoule/4.184):'—'];}));
  history(target,'Workouts',['Date','Activity','Duration','Strain','Avg HR','Max HR','Distance km','Energy kcal','HR zones 0–5 (min)'],workouts.map(r=>{const s=score(r),z=s.zone_durations||{};return [localDay(r),r.sport_name||'Workout',r.start&&r.end?mins(Date.parse(r.end)-Date.parse(r.start)):'—',measure(s.strain,1),measure(s.average_heart_rate),measure(s.max_heart_rate),typeof s.distance_meter==='number'?measure(s.distance_meter/1000,2):'—',typeof s.kilojoule==='number'?measure(s.kilojoule/4.184):'—',['zero','one','two','three','four','five'].map(k=>mins(z['zone_'+k+'_milli'])).join(' / ')];}));
 }
 async function request(client,action){
  const res=await db.functions.invoke('whoop',{body:{action,client_id:client}});
  if(res.error||res.data?.error){let msg=res.data?.error;try{msg||=(await res.error.context.json()).error;}catch{}throw Error(msg||'WHOOP is unavailable right now.');}return res.data;
 }
 window.LegalEdgeWhoop={mount:async function(host,client,owner,active,preview){
  if(!active()||!host)return;
  const panel=node('section',null,'hub-detail');panel.dataset.whoopPanel='true';const title=node('h2','WHOOP');panel.append(title,node('p','Recovery, sleep, strain, heart rate and workout history · direct account connection.'));
  const location=host.querySelector('.hub-recent')||host.querySelector('.hub-footer');if(location)location.before(panel);else host.append(panel);
  const valid=()=>active()&&panel.isConnected;
  if(preview||!client){panel.append(node('p',preview?'Preview only — no real account is connected.':'A linked client account is needed.'));return;}
  const status=node('p','Checking connection…');panel.append(status);
  try{
   const data=await request(client,'status');if(!valid())return;const c=data.connection;
   const ownerAllowed=owner&&data.owner;
   status.textContent=c?c.status==='needs_reconnect'?'Reconnect required':c.last_synced_at?'Connected · last synced '+new Date(c.last_synced_at).toLocaleString():'Connected · awaiting first sync':data.configured?'Not connected':'Developer setup required — no account connected.';
   const buttons=node('div');buttons.style.display='flex';buttons.style.gap='8px';buttons.style.flexWrap='wrap';panel.append(buttons);
   async function button(label,action,callback){const b=node('button',label,'btn '+(action==='connect'?'primary':'ghost'));b.type='button';buttons.append(b);b.onclick=async()=>{if(!valid())return;b.disabled=true;try{const result=await request(client,action);if(valid())await callback(result);}catch(e){if(valid())status.textContent=e.message;}finally{if(valid())b.disabled=false;}};}
   if(c?.last_error)panel.append(node('p','Last sync needs attention. Previously imported readings remain visible.'));
   if(ownerAllowed&&data.configured&&!c)await button('Connect WHOOP','connect',r=>{const u=new URL(r.authorization_url);if(u.origin!=='https://api.prod.whoop.com')throw Error('Invalid authorization URL');window.location.assign(u.href);});
   if(c&&ownerAllowed&&data.configured){await button('Sync now','sync',async r=>{status.textContent=r.result==='synced'?'Imported successfully. Refreshing…':'Sync status: '+r.result.replaceAll('_',' ');if(r.result==='synced')refresh();});await button('Disconnect and remove readings','disconnect',r=>{status.textContent=r.provider_revoked?'WHOOP disconnected.':'Readings and local access removed. Revoke Legal Edge in WHOOP settings if needed.';panel.querySelectorAll('details,.hub-data-grid').forEach(e=>e.remove());setTimeout(refresh,1200);});}
   if(!ownerAllowed&&!c)panel.append(node('p','The client must authorize their own WHOOP account. No coach password or device access is required.'));
   if(c)readings(panel,c.readings);
   function refresh(){if(!valid())return;panel.remove();window.LegalEdgeWhoop.mount(host,client,owner,active,preview);}
  }catch(e){if(valid())status.textContent=e.message;}
 }};
})();
