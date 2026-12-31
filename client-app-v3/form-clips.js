/* Requested form checks. Private storage, no public video links. */
(()=>{
'use strict';
const names={rdl:'Dumbbell Romanian deadlift',leg:'Leg press',incline:'Incline dumbbell press'};
const types={mov:'video/quicktime',mp4:'video/mp4',webm:'video/webm'};
let mounted;
function target(){
 if(!state.user?.id||!state.client?.id||state.preview)return;
 const main=document.querySelector('#clientApp:not(.hidden) #clientMain');
 if(main&&['today','training'].includes(state.clientView)&&(state.role==='coach'||(state.role==='client'&&state.user.id===state.client.profile_id)))return state.clientView==='today'?(main.querySelector('#personalCoachingHome')||main):main;
 if(state.role==='coach'&&state.clientTab==='overview')return document.querySelector('#coachApp:not(.hidden) #clientWorkspaceBody #coachClientOverview')||(!main?document.querySelector('#clientWorkspaceBody #coachClientOverview'):null);
}
function add(parent,tag,label){
 const el=document.createElement(tag);el.textContent=label||'';parent.append(el);return el;
}
function action(parent,label,fn){
 const b=add(parent,'button',label);b.type='button';b.className='btn ghost';b.style.cssText='min-height:44px;white-space:normal;margin:4px 4px 4px 0;max-width:100%';b.onclick=fn;return b;
}
function sync(){
 const host=target(),id=state.client?.id,coach=state.role==='coach',clientFacing=!!host?.closest('#clientApp'),readOnlyPreview=coach&&clientFacing,key=[state.user?.id,id,state.role,state.clientView,state.clientTab].join('/');
 if(mounted&&host===mounted.host&&key===mounted.key&&(!mounted.visible||host?.contains(mounted.box)))return;
 mounted?.box.remove();mounted=null;
 if(!host||!host.children.length)return;
 const box=document.createElement('section');box.hidden=true;box.className='panel';box.style.marginBlock='12px';
 mounted={box,key,host,visible:false};
 const current=()=>mounted?.box===box&&host===target()&&state.client?.id===id&&key===[state.user?.id,id,state.role,state.clientView,state.clientTab].join('/');
 const active=()=>current()&&box.isConnected;
 async function start(){
 const {data,error}=await db.from('form_video_requests').select('exercises,delivery_method').eq('client_id',id).maybeSingle();
 if(!current()||error||!data||!Array.isArray(data.exercises))return;
 const keys=data.exercises.filter(k=>Object.hasOwn(names,k));if(!keys.length)return;
 mounted.visible=true;host.prepend(box);box.hidden=false;
 const imessage=data.delivery_method==='imessage';
 add(box,'h2',imessage?(clientFacing?'Your coaching tools':'Client form checks'):(clientFacing?'Upload to your coach':'Client uploads'));
 if(clientFacing&&window.WhoopExport?.enabled(id)){
  const whoopHost=add(box,'div');whoopHost.style.marginBottom='12px';
  void window.WhoopExport?.mount(whoopHost,id,!coach&&state.user.id===state.client.profile_id,active,readOnlyPreview);
 }else if(!clientFacing&&window.WhoopExport?.enabled(id)){
  const whoop=action(box,'View WHOOP readings',()=>{if(!active())return;state.clientTab='connections';renderClientWorkspace();});whoop.className='btn primary';whoop.style.width='100%';
  add(box,'p','Open the client’s private WHOOP import history.');
 }
 if(imessage){
  add(box,'h3','Form videos via iMessage');
  add(box,'p',clientFacing?'Send these clips directly to Calum in your usual iMessage conversation. No upload is needed in this app. Follow your prescribed workout; no extra lifts needed.':'Review the requested form videos through your existing iMessage conversation. No in-app upload is expected.');
  const requested=add(box,'ul');
  for(const key of keys)add(requested,'li',names[key]);
  return;
 }
 const bucket=db.storage.from('form-clips');
 const head=add(box,'h3','Form videos');
 add(box,'p',readOnlyPreview?'Client view preview. The client can choose and share videos when signed into his own account.':coach?'Private videos shared by this client.':'Choose an existing video from your phone, then tap Share with coach. Follow your current plan; no extra lifts needed. Up to 50 MB per video.');
 const note=add(box,'p');note.setAttribute('role','status');
 const list=add(box,'div');
 const refresh=action(box,'Refresh videos',load);
 async function load(){
 if(!active())return;
 refresh.disabled=true;
 try{
 const result=await bucket.list(id,{limit:100,sortBy:{column:'created_at',order:'desc'}});
 if(result.error)throw result.error;
 if(!active())return;
 list.replaceChildren();
 let count=0;
 for(const k of keys){
 const row=add(list,'div');row.style.cssText='border-top:1px solid #8794a533;padding:10px 0;overflow-wrap:anywhere';
 const files=result.data.filter(f=>f.name.startsWith(k+'-'));
 if(files.length)count++;
 add(row,'strong',names[k]).style.display='block';
 if(!files.length)add(row,'small','Awaiting video');
 if(readOnlyPreview){const previewButton=action(row,'Upload video',()=>{});previewButton.disabled=true;previewButton.title='The client uploads from their own account';}
 const status=add(row,'div');status.setAttribute('role','status');
 if(!coach){
 const input=add(row,'input');input.type='file';input.accept='video/mp4,video/quicktime,video/webm,.mov,.mp4,.webm';input.hidden=true;
 const choose=action(row,files.length?'Add another video':'Upload video',()=>input.click());
 choose.className='btn primary';choose.setAttribute('aria-label',choose.textContent+' for '+names[k]);
 const preview=add(row,'div');
 input.onchange=()=>{
 const file=input.files[0];input.value='';if(!active()||!file)return;
 preview.replaceChildren();
 const ext=Object.keys(types).find(e=>types[e]===file.type)||(!file.type&&file.name.split('.').pop().toLowerCase());
 if(!Object.hasOwn(types,ext)||!file.size||file.size>52428800){status.textContent='Choose a MOV, MP4 or WebM clip under 50 MB. Trim the set in Photos if needed.';return;}
 status.textContent=file.name+' · '+(file.size/1048576).toFixed(1)+' MB';
 const send=action(preview,'Share with coach',async()=>{
 if(!active()||send.disabled)return;
 send.disabled=cancel.disabled=choose.disabled=true;status.textContent='Uploading… Keep this screen open.';
 try{
 const res=await bucket.upload(id+'/'+k+'-'+crypto.randomUUID()+'.'+ext,file,{contentType:types[ext],upsert:false});
 if(res.error)throw res.error;
 if(active()){preview.replaceChildren();await load();if(active())note.textContent=names[k]+' shared with your coach.';}
 }catch{status.textContent='Upload unconfirmed. Refresh videos before retrying.';}
 finally{send.disabled=cancel.disabled=choose.disabled=false;}
 });
 const cancel=action(preview,'Cancel',()=>{preview.replaceChildren();status.textContent='';});
 };
 }
 for(const file of files){
 const path=id+'/'+file.name;
 const item=add(row,'div');
 add(item,'small','Shared '+new Date(file.created_at).toLocaleDateString()+' ');
 action(item,'Watch',async()=>{
 if(!active())return;
 try{
 const res=await bucket.createSignedUrl(path,600);
 if(res.error)throw res.error;
 if(!active()||!item.isConnected)return;
 item.querySelector('video')?.remove();
 const v=add(item,'video');v.controls=true;v.playsInline=true;v.style.cssText='display:block;width:100%;max-height:55vh;background:black';v.src=res.data.signedUrl;
 v.onerror=()=>status.textContent='Unable to play this clip. Try Watch again or use the original device.';
 v.play().catch(()=>{});
 }catch{status.textContent='Unable to open. Tap Watch to retry.';}
 });
 if(!coach)action(item,'Remove',async()=>{
 if(!active()||!confirm('Remove this video from your form checks?'))return;
 try{const r=await bucket.remove([path]);if(r.error)throw r.error;await load();}catch{status.textContent='Removal unconfirmed. Refresh to check.';}
 });
 }
 }
 head.textContent='Form videos · '+count+' of '+keys.length+' shared';note.textContent='';
 }catch{note.textContent='Could not load clips. Tap Refresh videos to retry.';}
 finally{refresh.disabled=false;}
 }
 await load();
 }
 start().catch(()=>{if(active()){box.hidden=false;box.textContent='Reload to check video requests.';}});
}
// Explicit render hooks avoid a document-wide mutation loop with other dashboard renderers.
let scheduled=false;
function schedule(){if(scheduled)return;scheduled=true;setTimeout(()=>{scheduled=false;sync();},0);}
setTimeout(()=>{
 const wrap=(name)=>{const original=window[name];if(typeof original!=='function')return;window[name]=function(...args){const result=original.apply(this,args);schedule();Promise.resolve(result).then(schedule).catch(()=>{});return result;};};
 for(const name of ['renderClient','renderClientWorkspace','coachOverview','clientTraining','clientToday','renderCoach'])wrap(name);
 schedule();
},0);
})();

