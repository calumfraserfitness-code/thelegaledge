/* Published, client-owned Loom feedback; no unreviewed recording is displayed. */
(function(){
 'use strict';let overlay=null;
 function parse(value){try{const u=new URL(String(value).trim());const match=u.pathname.match(/^\/(?:share|embed)\/([a-f0-9]{32})\/?$/i);return u.protocol==='https:'&&['loom.com','www.loom.com'].includes(u.hostname)&&match?{url:'https://www.loom.com/share/'+match[1],embed:'https://www.loom.com/embed/'+match[1]}:null;}catch{return null;}}
 function video(row){const url=String(row.body||'').match(/https:\/\/(?:www\.)?loom\.com\/(?:share|embed)\/[a-f0-9]{32}/i)?.[0],link=parse(url);if(!link)return null;const recorded=String(row.body||'').match(/Recorded:\s*(\d{4}-\d{2}-\d{2})/)?.[1]||String(row.created_at||'').slice(0,10);return {...row,...link,recorded};}
 function latest(){const reviews=(state.data.checkins||[]).filter(r=>r.voice_note_url&&r.reviewed_at&&r.review_channel!=='whatsapp'&&(r.client_id===state.client?.id||state.preview&&!r.client_id)).map(r=>({id:'review-'+r.id,client_id:r.client_id||state.client?.id,published:true,title:'Video check-in · Weekly feedback',body:r.voice_note_url+'\nRecorded: '+String(r.reviewed_at||r.submitted_at||'').slice(0,10),created_at:r.reviewed_at||r.submitted_at}));return [...(state.data.coachingGuidance||[]),...reviews].filter(r=>r.published&&r.client_id===state.client?.id&&/^Video check-in\b/.test(r.title||'')).map(video).filter(Boolean).sort((a,b)=>b.recorded.localeCompare(a.recorded)||String(b.created_at).localeCompare(String(a.created_at)))[0];}
 function open(v){
  if(overlay||!state.client)return;const account=state.user?.id,client=state.client.id,focus=document.activeElement;
  const box=document.createElement('div');box.className='cv-overlay';box.innerHTML='<section class="cv-dialog" role="dialog" aria-modal="true" aria-labelledby="cvTitle" tabindex="-1"><header><div><span class="eyebrow">YOUR COACH’S FEEDBACK</span><h2 id="cvTitle">'+esc(v.title)+'</h2><p>Recorded '+esc(fmt(v.recorded))+'</p></div><button type="button" class="btn ghost small" data-cv-close>Close</button></header><div class="cv-player"><iframe src="'+esc(v.embed)+'" title="Your private video check-in" allow="fullscreen" allowfullscreen></iframe></div><p><a href="'+esc(v.url)+'" target="_blank" rel="noopener noreferrer">Open in Loom</a></p><p class="muted">If Loom requests sign-in, use Open in Loom. Closing this popup does not mark the video watched.</p><button type="button" class="btn primary" data-cv-dismiss>Back to my plan</button></section>';document.body.append(box);overlay=box;
  function close(){if(overlay!==box)return;box.remove();overlay=null;document.removeEventListener('keydown',escape);observer.disconnect();if(state.user?.id===account&&state.client?.id===client){if(focus?.isConnected)focus.focus();}}
  function escape(e){if(e.key==='Escape')close();if(e.key==='Tab'){const items=[...box.querySelectorAll('button,a,iframe')],first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}}
  const observer=new MutationObserver(()=>{if(state.user?.id!==account||state.client?.id!==client||$('#clientApp')?.classList.contains('hidden'))close();});observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
  box.querySelectorAll('[data-cv-close],[data-cv-dismiss]').forEach(b=>b.onclick=close);document.addEventListener('keydown',escape);box.querySelector('[data-cv-close]').focus();
 }
 const today=clientToday;clientToday=function(){const result=today(),host=$('#clientMain'),v=latest();if(!host||!v)return result;host.querySelector('#cvLatest')?.remove();host.insertAdjacentHTML('afterbegin','<section class="panel cv-card" id="cvLatest"><span class="eyebrow">VIDEO CHECK-IN</span><h2>Your latest feedback</h2><p>'+esc(v.title)+' · '+esc(fmt(v.recorded))+'</p><div class="cv-player"><iframe src="'+esc(v.embed)+'" title="Your latest video check-in" loading="eager" allow="fullscreen" allowfullscreen></iframe></div><button type="button" class="btn ghost" data-cv-watch>Open larger player</button> <a href="'+esc(v.url)+'" target="_blank" rel="noopener noreferrer">Open in Loom</a></section>');host.querySelector('[data-cv-watch]').onclick=()=>open(v);return result;};
 function publisher(refresh){
  const host=$('#clientWorkspaceBody'),client=state.client,account=state.user?.id;
  if(!host||state.role!=='coach'||!client)return;
  host.querySelector('#cvCoach')?.remove();
  const v=latest();
  let recorded=iso(new Date());
  try { recorded=window.CheckinStatus?.localDate(new Date(),client.timezone||'Europe/Dublin')||recorded; } catch {}
  host.insertAdjacentHTML('afterbegin',`<section class="panel cv-quick" id="cvCoach">
   <h3>Add a Loom for ${esc(client.display_name)}</h3>
   <form id="cvPublish">
    <div class="cv-publish-row">
     <label>Loom share link<input name="url" type="url" required placeholder="Paste your Loom link"></label>
     <button class="btn primary" type="submit">Publish Loom</button>
    </div>
    <details><summary>Edit title or recording date</summary><div class="cv-publish-row">
     <label>Title<input name="title" maxlength="120" value="Your weekly feedback" required></label>
     <label>Recording date<input name="recorded" type="date" value="${esc(recorded)}" required></label>
    </div></details>
    <p class="muted">Appears on ${esc(client.display_name)}’s Today page.${v?' Latest video: '+esc(fmt(v.recorded))+'.':''}</p>
    <p role="status" hidden></p>
   </form></section>`);
  const form=$('#cvPublish');
  form.onsubmit=async e=>{
   e.preventDefault();
   const active=()=>state.role==='coach'&&state.user?.id===account&&state.client?.id===client.id;
   if(form.dataset.saving||!form.isConnected||!active())return;
   const fd=new FormData(form),link=parse(fd.get('url')),status=form.querySelector('[role=status]');
   const title=String(fd.get('title')||'').trim();
   status.hidden=false;
   if(!link){status.textContent='Use a valid Loom share link.';return;}
   if(!title||!fd.get('recorded')){status.textContent='Enter a title and recording date.';return;}
   const row={client_id:client.id,category:'recovery',title:'Video check-in · '+title,body:link.url+'\nRecorded: '+fd.get('recorded'),published:true,ingredients:[]};
   const button=form.querySelector('button[type=submit]');
   form.dataset.saving='true';status.textContent='Publishing Loom…';setBusy(button,true);
   try{
    const saved=state.preview?{...row,id:'sample-video',created_at:new Date().toISOString()}:(await query('Publish check-in video',db.from('client_coaching_guidance').insert(row).select()))[0];
    if(!saved?.id||saved.client_id!==client.id||saved.published!==true||saved.body!==row.body)throw Error('Video publication was not confirmed.');
    if(!active())return;
    state.data.coachingGuidance.push(saved);
    toast(state.preview?'Sample video assigned locally':'Loom published to client homepage');
    if(form.isConnected)refresh();
   }catch(err){if(form.isConnected&&active())status.textContent=err.message;}
   finally{delete form.dataset.saving;setBusy(button,false);}
  };
 }
 const overview=coachOverview;coachOverview=function(){const result=overview();publisher(coachOverview);return result;};
 const checkins=coachCheckins;coachCheckins=function(){const result=checkins();publisher(coachCheckins);for(const form of $$('#clientWorkspaceBody [data-coach-review]')){const label=form.querySelector('[name=video_url]')?.closest('label');if(label){form.prepend(label);label.insertAdjacentHTML('beforeend','<small>Use this field for video feedback in the app. WhatsApp review status does not publish this video.</small>');}}return result;};
 window.ClientCheckinVideo={parse,latest,open};
})();
