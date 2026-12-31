/* WHOOP exports use local wall times. Keep them unchanged across coach time zones. */
(()=>{
'use strict';
const fields={
 'Recovery %':['Recovery score %',100], 'HRV ms':['Heart rate variability (ms)',1500],
 'Resting HR bpm':['Resting heart rate (bpm)',300], 'Strain':['Day Strain',21,'Activity strain','Workout strain'],
 'Asleep min':['Asleep duration (min)',2880], 'Sleep %':['Sleep performance %',100],
 'Efficiency %':['Sleep efficiency %',100], 'Consistency %':['Sleep consistency %',100],
 'Sleep need min':['Sleep need (min)',2880], 'Sleep debt min':['Sleep debt (min)',2880],
 'REM min':['REM duration (min)',2880], 'Deep min':['Deep (SWS) duration (min)',2880],
 'Light min':['Light sleep duration (min)',2880], 'Awake min':['Awake duration (min)',2880],
 'In bed min':['In bed duration (min)',2880], 'Breaths/min':['Respiratory rate (rpm)',120],
 'SpO₂ %':['Blood oxygen %',100], 'Skin °C':['Skin temp (celsius)',50],
 'Duration min':['Duration (min)',10080], 'Avg HR bpm':['Average HR (bpm)',300],
 'Max HR bpm':['Max HR (bpm)',300], 'Energy kcal':['Energy burned (cal)',50000,'Energy burned (kcal)'],
 ...Object.fromEntries(Array.from({length:6},(_,i)=>['Zone '+i+' %',['HR Zone '+i+' %',100]]))
};
function csv(raw){
 const rows=[];let row=[],s='',quoted=false;
 for(let i=0;i<raw.length;i++){
  const c=raw[i];
  if(c==='"'){if(quoted&&raw[i+1]==='"'){s+='"';i++;}else quoted=!quoted;}
  else if(!quoted&&(c===','||c==='\n'||c==='\r')){row.push(s.trim());s='';if(c!==','){if(row.some(Boolean))rows.push(row);row=[];}}
  else s+=c;
 }
 if(quoted)throw Error('Incomplete CSV. Please export again.');
 row.push(s.trim());if(row.some(Boolean))rows.push(row);
 return rows;
}
function parse(raw){
 const rows=csv(raw),headers=(rows.shift()||[]).map(h=>h.toLowerCase());
 const kind=headers.includes('workout start time')?'Workout':headers.includes('recovery score %')?'Cycle':headers.includes('sleep onset')&&headers.includes('asleep duration (min)')?'Sleep':null;
 if(!kind)return [];
 const key={Cycle:'cycle start time',Sleep:'sleep onset',Workout:'workout start time'}[kind];
 const out=[];
 for(const row of rows){
  const read=h=>row[headers.indexOf(h.toLowerCase())]||'';
  const date=read(key).replace(' ','T');
  if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?$/.test(date)||row.length!==headers.length)throw Error('Unexpected WHOOP row or date. Use the original English export.');
  const d=new Date(date+'Z');
  if(!Number.isFinite(+d)||!d.toISOString().startsWith(date)||+d>Date.now()+86400000)throw Error('Check the dates in the export.');
  const metrics={};
  for(const [name,[header,max,...aliases]] of Object.entries(fields)){
   const v=[header,...aliases].map(read).find(Boolean);
   if(v&&/^\d+(\.\d+)?$/.test(v)&&Number(v)<=max)metrics[name]=Number(v);
  }
  if(!Object.keys(metrics).length)continue;
  if(kind==='Workout')metrics.Activity=read('Activity name').slice(0,70)||'Workout';
  if(kind==='Sleep')metrics.Type=/^(true|yes|1)$/i.test(read('Nap'))?'Nap':'Sleep';
  out.push({kind,started:d.toISOString().slice(0,19),metrics});
 }
 return out;
}
// Verify every matched ZIP entry including uncompressed exports.
const crcTable=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let bit=0;bit<8;bit++)c=(c&1)?(0xedb88320^(c>>>1)):(c>>>1);return c>>>0;});
function crcUpdate(crc,data){for(const b of data)crc=crcTable[(crc^b)&255]^(crc>>>8);return crc>>>0;}
async function extract(file){
 if(file.size>20000000)throw Error('Choose a smaller export.');
 if(!/\.zip$/i.test(file.name))return /\.csv$/i.test(file.name)&&!file.name.toLowerCase().includes('journal')?[await file.text()]:[];
 const data=new Uint8Array(await file.arrayBuffer()),view=new DataView(data.buffer);
 const u16=i=>view.getUint16(i,true),u32=i=>view.getUint32(i,true);
 let end=data.length-22;
 while(end>=0&&(u32(end)!==0x06054b50||end+22+u16(end+20)!==data.length))end--;
 if(end<0||u16(end+4)!==0||u16(end+6)!==0||u16(end+8)!==u16(end+10)||u16(end+10)>128)throw Error('Invalid ZIP');
 let offset=u32(end+16),total=0;const files=[];if(offset>end||offset+u32(end+12)!==end)throw Error('Invalid ZIP directory');
 for(let i=0;i<u16(end+10);i++){
  if(offset+46>end||u32(offset)!==0x02014b50)throw Error('Invalid entry');
  const len=u16(offset+28),name=new TextDecoder().decode(data.slice(offset+46,offset+46+len));
  const local=u32(offset+42),flags=u16(offset+8),method=u16(offset+10),checksum=u32(offset+16),size=u32(offset+20),expected=u32(offset+24);
  offset+=46+len+u16(offset+30)+u16(offset+32);
  if(!/(^|\/)(physiological_cycles|sleeps|workouts)\.csv$/i.test(name))continue;
  if(offset>end||(flags&1)||local+30>end||u32(local)!==0x04034b50)throw Error('Invalid or encrypted ZIP entry');
  const start=local+30+u16(local+26)+u16(local+28);
  if(![0,8].includes(method)||start+size>data.length||expected>20000000)throw Error('Unsupported ZIP');
  let stream=new Blob([data.slice(start,start+size)]).stream();
  if(method===8)stream=stream.pipeThrough(new DecompressionStream('deflate-raw'));
  const reader=stream.getReader(),chunks=[];let bytes=0,crc=0xffffffff;
  while(true){const {value,done}=await reader.read();if(done)break;total+=value.length;bytes+=value.length;if(total>20000000){await reader.cancel();throw Error('Export too large');}crc=crcUpdate(crc,value);chunks.push(value);}
  if(bytes!==expected||((crc^0xffffffff)>>>0)!==checksum)throw Error('Incomplete or corrupted ZIP');
  files.push(await new Blob(chunks).text());
 }
 return files;
}
function prepare(rows){
 const unique=new Map();
 for(const row of rows){const key=row.kind+row.started;unique.set(key,{...row,metrics:{...unique.get(key)?.metrics,...row.metrics}});}
 return [...unique.values()].sort((a,b)=>b.started.localeCompare(a.started)).filter(r=>Date.parse(r.started+'Z')>=Date.now()-90*86400000).slice(0,900);
}
const sleepStageFields=[['Deep min','Deep','deep'],['REM min','REM','rem'],['Light min','Light','light'],['Awake min','Awake','awake']];
function sleepStageNights(rows,limit=14){
 const stageValue=(m,k)=>typeof m?.[k]==='number'&&Number.isFinite(m[k])&&m[k]>=0&&m[k]<=2880?m[k]:null;
 const eligible=r=>r&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(r.started||'')&&Number.isFinite(Date.parse(r.started+'Z'))&&r.metrics&&sleepStageFields.some(([k])=>stageValue(r.metrics,k)!==null);
 const sleeps=rows.filter(r=>r.kind==='Sleep'&&r.metrics?.Type!=='Nap'&&eligible(r));
 // Some WHOOP exports contain stages only in the physiological cycle CSV.
 // Never mix these dates with separate sleep-session records or count a nap as a night.
 const source=sleeps.length?sleeps:rows.filter(r=>r.kind==='Cycle'&&eligible(r));
 const byDay=new Map();
 for(const r of source){
  const day=r.started.slice(0,10),stages=sleepStageFields.map(([key,label,style])=>({key,label,style,minutes:stageValue(r.metrics,key)}));
  const measured=stages.filter(s=>s.minutes!==null),total=measured.reduce((sum,s)=>sum+s.minutes,0);
  const duration=stageValue(r.metrics,'Asleep min');
  const current={date:day,started:r.started,kind:r.kind,stages,total,duration,complete:measured.length===stages.length};
  // Keep the main (longest) sleep on a date; never sum duplicate sessions.
  const prev=byDay.get(day);
  if(!prev||(duration??total)>(prev.duration??prev.total)||((duration??total)===(prev.duration??prev.total)&&current.started>prev.started))byDay.set(day,current);
 }
 return [...byDay.values()].sort((a,b)=>a.date.localeCompare(b.date)).slice(-limit);
}
function sleepDuration(value){return value===null?'Not recorded':Math.floor(Math.round(value)/60)+'h '+(Math.round(value)%60)+'m';}
if(typeof window==='undefined'){module.exports={parse,prepare,extract,sleepStageNights,sleepDuration};return;}

function el(parent,tag,text,cls){
 const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;parent.append(n);return n;
}
function showSleepStages(root,rows){
 const panel=el(root,'section',null,'whoop-stage-panel');el(panel,'h3','Sleep architecture');
 const nights=sleepStageNights(rows);
 if(!nights.length){el(panel,'p','No deep, REM, light or awake stage durations in the uploaded export. Upload sleeps.csv or a physiological cycles export containing stages.','muted');return;}
 const latest=nights.at(-1), max=Math.max(60,...nights.map(n=>n.total)); const scale=Math.ceil(max/60)*60;
 el(panel,'p','WHOOP-estimated sleep stages · '+(latest.kind==='Cycle'?'cycle start dates':'sleep onset dates')+' · up to '+nights.length+' recorded nights. Naps excluded.','muted');
 const cards=el(panel,'div',null,'whoop-stage-cards');
 for(const stage of latest.stages){const card=el(cards,'article',null,'whoop-stage-card');const name=el(card,'small',stage.label);name.className='whoop-stage-label '+stage.style;el(card,'strong',sleepDuration(stage.minutes));el(card,'small',latest.date);}
 const chart=el(panel,'div',null,'whoop-stage-chart');chart.setAttribute('role','group');chart.setAttribute('aria-label','Nightly sleep stage duration comparison');
 const axis=el(chart,'div',null,'whoop-stage-axis');el(axis,'span','Recorded night');el(axis,'span','0h');el(axis,'span',scale/60+'h');
 for(const n of nights){
  const row=el(chart,'div',null,'whoop-stage-row');el(row,'time',n.date.slice(5)).dateTime=n.date;
  const bar=el(row,'div',null,'whoop-stage-bar');bar.setAttribute('role','img');
  bar.setAttribute('aria-label',n.date+': '+n.stages.map(s=>s.label+' '+sleepDuration(s.minutes)).join(', ')+(n.complete?'':', partial record'));
  for(const stage of n.stages){if(stage.minutes===null||stage.minutes===0)continue;const segment=el(bar,'span',null,'whoop-stage-segment '+stage.style);segment.style.width=(100*stage.minutes/scale)+'%';segment.title=stage.label+' · '+sleepDuration(stage.minutes);}
  el(row,'small',n.complete?sleepDuration(n.total):'Partial');
 }
 const legend=el(panel,'div',null,'whoop-stage-legend');
 for(const [key,label,style] of sleepStageFields){const item=el(legend,'span');el(item,'i',null,style);el(item,'span',label);}
 el(panel,'p','Bars show recorded minutes, not stage timing through the night. Missing stages stay unrecorded; partial bars are not total sleep. Wearable estimates are not a clinical sleep study.','muted');
 const details=el(panel,'details',null,'hub-history');el(details,'summary','View nightly stage durations');
 const scroll=el(details,'div',null,'whoop-stage-table');const table=el(scroll,'table');const head=el(table,'thead'),top=el(head,'tr');
 for(const label of ['Date','Deep','REM','Light','Awake'])el(top,'th',label).scope='col';
 const body=el(table,'tbody');for(const n of [...nights].reverse()){const row=el(body,'tr');el(row,'th',n.date).scope='row';for(const stage of n.stages)el(row,'td',sleepDuration(stage.minutes));}
}
function show(root,rows){
 if(!rows.length)return;
 const grid=el(root,'div',null,'hub-data-grid');
 const cycles=rows.filter(r=>r.kind==='Cycle'),sleep=rows.filter(r=>r.kind==='Sleep'&&r.metrics.Type!=='Nap');
 for(const name of ['Recovery %','HRV ms','Resting HR bpm','Asleep min','Strain','Sleep %']){
  const source=(sleep.length&&['Asleep min','Sleep %'].includes(name))?sleep:cycles;
  const r=source.find(r=>typeof r.metrics[name]==='number');if(!r)continue;
  const card=el(grid,'article');el(card,'small',name);el(card,'strong',String(r.metrics[name]));
  const recent=source.filter(x=>+new Date(r.started+'Z')-Date.parse(x.started+'Z')<604800000&&typeof x.metrics[name]==='number');
  el(card,'small',r.started.slice(0,10)+(recent.length>1?' · 7d avg '+(recent.reduce((a,x)=>a+x.metrics[name],0)/recent.length).toFixed(1):''));
 }
 showSleepStages(root,rows);
 for(const kind of ['Cycle','Sleep','Workout']){
  const list=rows.filter(r=>r.kind===kind);if(!list.length)continue;
  const group=el(root,'details',null,'hub-history');el(group,'summary',kind+' history · '+list.length);
  for(const r of list){
   const item=el(group,'details');item.style.padding='8px';
   el(item,'summary',r.started.slice(0,16).replace('T',' ')+' · '+(r.metrics.Activity||r.metrics.Type||kind));
   for(const [k,v] of Object.entries(r.metrics))el(item,'div',k+' · '+String(v));
  }
 }
}
// The coach-managed preference is read from the authenticated client's own record.
function enabledForClient(id){return typeof state!=='undefined'&&!!id&&state.client?.id===id&&state.client.whoop_enabled===true&&!state.preview;}
window.WhoopExport={enabled:enabledForClient,mount:async(host,id,owner,active,preview=false)=>{
 if(!enabledForClient(id)||!active()||host.querySelector('[data-whoop-export]'))return;
 const panel=document.createElement('section');panel.className='hub-detail';panel.dataset.whoopExport='';
 const anchor=host.querySelector('.hub-recent,.hub-footer');if(anchor)anchor.before(panel);else host.append(panel);
 const valid=()=>panel.isConnected&&active()&&enabledForClient(id);
 el(panel,'h2','WHOOP');const status=el(panel,'p',preview?'Coach preview · test the picker only. Nothing is uploaded.':'Loading readings…');const controls=el(panel,'div'),report=el(panel,'div');
 const table=()=>db.from('whoop_exports');
 const button=(label,fn)=>{const b=el(controls,'button',label,'btn ghost');b.type='button';b.onclick=fn;return b;};
 // Render the native file chooser immediately, rather than waiting on a database read.
 // A visible native input also provides a fallback for mobile Safari and in-app browsers.
 let pending=[],input,choose,info,save,cancel,remove;
 if(owner||preview){
  el(controls,'p',preview?'You can select a test file here. Only the client signing in to their own account can share WHOOP readings.':'In WHOOP: More → App Settings → Data Export → Create Export. Save the ZIP from the email to Files, then choose it here.');
  const label=el(controls,'label','WHOOP ZIP or CSV file');label.style.cssText='display:block;margin:8px 0';
  input=el(label,'input');input.type='file';input.multiple=true;input.accept='.csv,.zip,text/csv,application/zip,application/x-zip-compressed';input.style.cssText='display:block;max-width:100%;width:100%;padding:10px 0';
  choose=button(preview?'Test file picker (preview only)':'Upload WHOOP Data',()=>{if(valid())input.click();});choose.className='btn primary';choose.style.cssText='width:100%;min-height:44px';
  info=el(controls,'p');info.setAttribute('role','status');
  if(preview){
   input.onchange=()=>{if(!valid()||!input.files.length)return;info.textContent='File picker works · '+input.files.length+' file(s) selected. Preview only — nothing uploaded or saved.';input.value='';};
   return;
  }
  save=button('Share with my coach',async()=>{
   if(!valid()||!owner||!pending.length)return;
   save.disabled=choose.disabled=cancel.disabled=input.disabled=true;
   try{
    const imported_at=new Date().toISOString();
    const result=await table().upsert(pending.map(r=>({...r,client_id:id,imported_at})),{onConflict:'client_id,owner_id,kind,started',defaultToNull:false}).select('started');
    if(result.error||result.data.length!==pending.length)throw Error();
    if(valid()){pending=[];delete panel.dataset.pending;save.hidden=cancel.hidden=true;info.textContent='WHOOP data shared with your coach.';await refresh();}
   }catch{if(valid())info.textContent='Upload could not be confirmed. Retry safely with the same files.';}
   finally{if(valid())save.disabled=choose.disabled=cancel.disabled=input.disabled=false;}
  });
  cancel=button('Cancel',()=>{pending=[];info.textContent='';input.value='';save.hidden=cancel.hidden=true;delete panel.dataset.pending;});
  save.hidden=cancel.hidden=true;
  input.onchange=async()=>{
   if(!valid()||!input.files.length)return;
   pending=[];panel.dataset.pending='true';choose.disabled=input.disabled=true;save.hidden=cancel.hidden=true;info.textContent='Checking export…';
   try{
    const files=[...input.files];if(files.reduce((a,f)=>a+f.size,0)>20000000)throw Error();
    const rows=[];for(const f of files)for(const csv of await extract(f))rows.push(...parse(csv));
    if(!valid())return;
    pending=prepare(rows);if(!pending.length)throw Error();
    info.textContent=['Cycle','Sleep','Workout'].map(k=>k+' records '+pending.filter(r=>r.kind===k).length).join(' · ')+' · '+pending.at(-1).started.slice(0,10)+' to '+pending[0].started.slice(0,10)+'. Confirm these are yours. Up to 900 records from the last 90 days. Matching records are replaced.';
    save.hidden=cancel.hidden=false;
   }catch{if(valid()){info.textContent='No import made. Choose the original English physiological_cycles.csv, sleeps.csv or workouts.csv from the last 90 days (20 MB max).';cancel.hidden=false;}}
   finally{if(valid()){choose.disabled=input.disabled=false;input.value='';}}
  };
  remove=button('Remove imported readings',async e=>{
   if(panel.dataset.pending||!valid()||!confirm('Delete all your uploaded WHOOP readings from Legal Edge?'))return;
   const trigger=e.currentTarget;trigger.disabled=true;
   try{const r=await table().delete().eq('client_id',id);if(r.error)throw r.error;if(valid())await refresh();}catch{if(valid())status.textContent='Removal could not be confirmed. Refresh and retry.';}
   finally{if(valid())trigger.disabled=false;}
  });remove.hidden=true;
 }
 async function refresh(){
  try{
   const {data,error}=await table().select('kind,started,metrics,imported_at').eq('client_id',id).order('started',{ascending:false}).limit(900);
   if(!valid())return;if(error)throw error;
   report.replaceChildren();
   status.textContent=data.length?'Manual export · last uploaded '+new Date(Math.max(...data.map(x=>Date.parse(x.imported_at)))).toLocaleString()+' · times shown as recorded.':'No WHOOP data shared yet.';
   show(report,data);
   if(remove)remove.hidden=!data.length;
  }catch{if(valid())status.textContent='Could not load previous WHOOP readings. '+(owner?'You can still select your export and retry sharing.':'Reopen Connections to retry.');}
 }
 await refresh();
}};
})();

/* The final Health Reports layout supersedes the older Connections hub.
   Wire the importer after the complete runtime has installed its view wrappers. */
if(typeof window!=='undefined')setTimeout(()=>{
 if(!window.WhoopExport||window.WhoopExport.routesInstalled||typeof state==='undefined'||typeof clientHealth!=='function'||typeof renderConnectionsHub!=='function'||typeof renderClientWorkspace!=='function')return;
 window.WhoopExport.routesInstalled=true;
 function attach(host,route){
  const c=state.client,uid=state.user?.id,role=state.role,view=state[route];
  if(!host||!c?.id||!uid||!window.WhoopExport.enabled(c.id)||host.querySelector('[data-whoop-export]'))return;
  if(route==='clientTab'&&(role!=='coach'||view!=='connections'))return;
  const clientPreview=route==='clientView'&&role==='coach'&&!!host.closest('#clientApp:not(.hidden)');
  if(route==='clientView'&&((role!=='client'&&!clientPreview)||view!=='health'))return;
  const active=()=>host.isConnected&&!state.preview&&state.client?.id===c.id&&state.user?.id===uid&&state.role===role&&state[route]===view&&(!clientPreview||!!host.closest('#clientApp:not(.hidden)'));
  const owner=role==='client'&&uid===c.profile_id;
  if(role==='client'&&!owner)return;
  void window.WhoopExport.mount(host,c.id,owner,active,clientPreview);
  const panel=host.querySelector('[data-whoop-export]');
  if(panel)host.prepend(panel);
 }
 if(typeof clientCheckin==='function'){
  const originalCheckin=clientCheckin;
  clientCheckin=function(...args){
   const result=originalCheckin.apply(this,args),host=document.querySelector('#clientMain'),c=state.client,uid=state.user?.id;
   if(!host||!c?.id||!uid||!window.WhoopExport.enabled(c.id)||state.role!=='client'||uid!==c.profile_id||state.clientView!=='checkin')return result;
   const active=()=>host.isConnected&&state.client?.id===c.id&&state.user?.id===uid&&state.role==='client'&&state.clientView==='checkin';
   Promise.resolve(db.from('form_video_requests').select('exercises').eq('client_id',c.id).maybeSingle()).then(r=>{
    if(r.error||!r.data||!active()||!window.WhoopExport.enabled(c.id)||host.querySelector('[data-whoop-export]'))return;
    void window.WhoopExport.mount(host,c.id,true,active,false);
    const panel=host.querySelector('[data-whoop-export]');if(panel)host.prepend(panel);
   }).catch(()=>{});
   return result;
  };
 }
 const originalHealth=clientHealth;
 clientHealth=function(...args){const result=originalHealth.apply(this,args);attach(document.querySelector('#clientMain'),'clientView');return result;};
 const originalHub=renderConnectionsHub;
 renderConnectionsHub=function(host,own=false,...args){const result=originalHub.call(this,host,own,...args);if(!own&&host?.id==='clientWorkspaceBody')Promise.resolve(result).then(()=>attach(host,'clientTab')).catch(()=>{});return result;};
 const originalWorkspace=renderClientWorkspace;
 renderClientWorkspace=function(...args){const id=state.client?.id,uid=state.user?.id,role=state.role;const result=originalWorkspace.apply(this,args);const label=()=>{if(state.client?.id!==id||state.user?.id!==uid||state.role!==role)return;const tab=document.querySelector('#clientTabs [data-client-tab="connections"]');if(tab)tab.textContent=window.WhoopExport.enabled(id)?'Health & WHOOP':'Health & devices';};label();Promise.resolve(result).then(label).catch(()=>{});return result;};
 // Handle an already-open health page during a soft refresh, without navigating.
 if(state.role==='client'&&state.clientView==='health')attach(document.querySelector('#clientMain'),'clientView');
 if(state.role==='coach'&&state.clientTab==='connections')attach(document.querySelector('#clientWorkspaceBody'),'clientTab');
},0);

