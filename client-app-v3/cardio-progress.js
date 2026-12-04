/* Actual cardio results, kept separate by activity and below other progress. */
(function(){
 'use strict';const selected=new Map(),valid=v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v));
 const dateKey = value => /^\d{4}-\d{2}-\d{2}$/.test(value || '') ? value : null;
 function localDay(timestamp, client) {
  if (!Number.isFinite(Date.parse(timestamp))) return null;
  try { return window.CheckinStatus.localDate(new Date(timestamp), client.timezone || 'Europe/Dublin'); }
  catch { return null; }
 }
 function completions(client, data, preview = false) {
  const weeks = new Set((data.weeks || []).filter(w => w.client_id === client.id || preview && !w.client_id).map(w => w.id));
  const rows = new Map();
  for (const session of data.sessions || []) {
   if (!weeks.has(session.week_id) || session.client_id && session.client_id !== client.id ||
       session.training_type !== 'cardio') continue;
   const receipt = session.source_metadata?.completion_receipt;
   const result = session.source_metadata?.cardio_log || {};
   const duration = valid(result.duration_minutes) && Number(result.duration_minutes) > 0 ? Number(result.duration_minutes) : null;
   const recorded = session.status === 'completed' || !session.status && duration !== null;
   if (!recorded || receipt?.completed === false) continue;
   const day = session.source_system === 'client_manual_cardio' ? dateKey(session.session_date) :
    dateKey(receipt?.local_date) || localDay(session.completed_at || result.logged_at, client) || dateKey(session.session_date);
   if (!day) continue;
   rows.set(session.id, {
    session, day, name: String(result.activity || session.title || 'Cardio').trim(),
    duration,
    distance: valid(result.distance_km) ? Number(result.distance_km) : null,
    heart_rate: valid(result.heart_rate) ? Number(result.heart_rate) : null,
    rpe: valid(result.rpe) ? Number(result.rpe) : null
   });
  }
  return [...rows.values()].sort((a, b) => a.day.localeCompare(b.day));
 }
 function weekSummary(rows, start) {
  const end = new Date(start + 'T12:00:00Z');
  end.setUTCDate(end.getUTCDate() + 6);
  const last = end.toISOString().slice(0, 10);
  const sessions = rows.filter(row => row.day >= start && row.day <= last);
  const minutes = sessions.reduce((sum, row) => sum + (row.duration || 0), 0);
  return { sessions, minutes, label: sessions.length + (sessions.length === 1 ? ' session' : ' sessions') +
   (minutes ? ' · ' + minutes + ' min logged' : '') };
 }
 function series(client, data) {
  const groups = new Map();
  for (const row of completions(client, data, state.preview)) {
   if (row.duration === null) continue;
   const key = row.name.toLowerCase();
   if (!groups.has(key)) groups.set(key, { key, name: row.name, rows: [] });
   groups.get(key).rows.push(row);
  }
  return [...groups.values()];
 }
 function markup(){const groups=series(state.client,state.data),choice=groups.find(g=>g.key===selected.get(state.client.id))||groups[0],top='<section class="panel cardio-progress"><span class="eyebrow">RECORDED CARDIO</span><h2>Cardio progress</h2><p>Your saved time and distance for each activity.</p>';
  if(!choice)return top+'<p>No actual cardio results recorded yet. Save your completed cardio time in Training to start this history.</p></section>';
  const rows=choice.rows,last=rows.at(-1),distance=rows.filter(r=>r.distance!==null),plot=window.LegalEdgeStrength.plot;
  return top+'<label>Choose an activity<select data-cardio-progress>'+groups.map(g=>'<option value="'+esc(g.key)+'" '+(g.key===choice.key?'selected':'')+'>'+esc(g.name)+'</option>').join('')+'</select></label><div class="pf-lift-summary"><div><small>LATEST RECORDED TIME</small><strong>'+esc(last.duration)+' min</strong></div><div><small>LATEST DISTANCE</small><strong>'+esc(last.distance===null?'Not recorded':last.distance+' km')+'</strong></div><div><small>RECORDED SESSIONS</small><strong>'+rows.length+'</strong></div></div>'+(rows.length===1?'<p>One recorded session is a baseline.</p>':'')+'<div class="pf-charts">'+plot(rows,'duration','min','Recorded cardio time')+(distance.length?plot(distance,'distance','km','Recorded distance'):'')+'</div><p class="muted">These charts show the work recorded. Longer sessions or greater distance alone do not establish improved fitness.</p><details><summary>View saved cardio results</summary>'+rows.slice().reverse().slice(0,40).map(r=>'<div class="note-row"><b>'+esc(r.day)+'</b><span>'+esc(r.duration+' min'+(r.distance===null?'':' · '+r.distance+' km')+(r.heart_rate===null?'':' · '+r.heart_rate+' bpm')+(r.rpe===null?'':' · RPE '+r.rpe+'/10'))+'</span></div>').join('')+'</details></section>';
 }
 function mount(host){if(!host||!state.client)return;host.querySelector('.cardio-progress')?.remove();host.insertAdjacentHTML('beforeend',markup());const select=host.querySelector('[data-cardio-progress]'),user=state.user?.id,id=state.client.id;if(select)select.onchange=()=>{if(select.isConnected&&state.user?.id===user&&state.client?.id===id){selected.set(id,select.value);mount(host);}};}
 const client=clientProgress;clientProgress=function(){const r=client();mount($('#clientMain'));return r;};
 const coach=coachProgress;
 coachProgress=function(){
  const result=coach(),host=$('#clientWorkspaceBody');
  mount(host);
  if(!host)return result;
  const links=[
   ['Weight', '.progress-hero'], ['Strength', '.pf-strength'],
   ['Cardio', '.cardio-progress'], ['Session history', '.wh-history']
  ];
  const nav=document.createElement('nav');
  nav.className='coach-progress-jump';
  nav.setAttribute('aria-label','Jump to progress section');
  for(const [label,selector] of links){
   if(!host.querySelector(selector))continue;
   const button=document.createElement('button');
   button.type='button';
   button.className='btn ghost small';
   button.textContent=label;
   button.onclick=()=>{
    const section=host.querySelector(selector);
    if(!section)return;
    if(section.tagName==='DETAILS')section.open=true;
    section.tabIndex=-1;
    section.focus();
    section.scrollIntoView?.({block:'start'});
   };
   nav.append(button);
  }
  host.prepend(nav);
  return result;
 };
 window.LegalEdgeCardio={series,completions,weekSummary};
})();
