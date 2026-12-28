import {createClient} from 'jsr:@supabase/supabase-js@2.57.4';
import {SCOPES,BASE,TYPES,stamp,collect,seal,open,verifyWebhook} from './model.mjs';
const APP='https://legal-edge-client-app.vercel.app';
const url=Deno.env.get('SUPABASE_URL');
const service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const anon=Deno.env.get('SUPABASE_ANON_KEY');
const id=Deno.env.get('WHOOP_CLIENT_ID'),secret=Deno.env.get('WHOOP_CLIENT_SECRET');
const encryption=Deno.env.get('WHOOP_TOKEN_KEY');
const ready=Boolean(id&&secret&&encryption&&encryption.length>=32);
const callback=url+'/functions/v1/whoop';
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, apikey, x-client-info, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store'};
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,'Content-Type':'application/json'}});
const redirect=(result)=>Response.redirect(APP+'/?whoop='+result,303);
const admin=createClient(url,service,{auth:{persistSession:false}});
const conn=()=>admin.from('whoop_connections');
const states=()=>admin.from('whoop_oauth_states');
const expire=(s)=>new Date(Date.now()+s*1000).toISOString();
function checked(r){if(r.error)throw Error('storage_unavailable');return r.data;}
async function exchange(params){
 const r=await fetch(BASE+'/oauth/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({...params,client_id:id,client_secret:secret}),signal:AbortSignal.timeout(10000),redirect:'error'});
 if(!r.ok)throw Error(r.status===429?'rate_limited':r.status===400||r.status===401?'needs_reconnect':'provider_unavailable');
 const t=await r.json();if(!t.access_token||!t.refresh_token||!Number.isFinite(t.expires_in))throw Error('invalid_response');return t;
}
function api(token,deadline=Date.now()+80000){return async(path,method='GET')=>{
 if(Date.now()>deadline)throw Error('sync_timeout');
 const r=await fetch(BASE+'/developer'+path,{method,headers:{Authorization:'Bearer '+token,Accept:'application/json'},signal:AbortSignal.timeout(12000),redirect:'error'});
 if(r.status===404&&path==='/v2/user/measurement/body')return null;
 if(!r.ok)throw Error(r.status===401||r.status===403?'needs_reconnect':r.status===429?'rate_limited':'provider_unavailable');
 return r.status===204?null:await r.json();
};}
async function claim(client){
 const lease=crypto.randomUUID(),now=stamp();
 const row=checked(await conn().update({lease_id:lease,lease_until:expire(150)}).eq('client_id',client).or('lease_until.is.null,lease_until.lt.'+now).select('*').maybeSingle());
 return row;
}
async function update(row,values){return checked(await conn().update(values).eq('client_id',row.client_id).eq('lease_id',row.lease_id).select('client_id').maybeSingle());}
async function access(row){
 let t=await open(row.token_box,encryption,row.client_id);
 if(Date.parse(row.expires_at)<Date.now()+120000){
  t=await exchange({grant_type:'refresh_token',refresh_token:t.refresh_token,scope:'offline'});
  if(!await update(row,{token_box:await seal(t,encryption,row.client_id),expires_at:expire(t.expires_in)}))throw Error('connection_changed');
 }
 return t;
}
async function sync(client){
 const row=await claim(client);if(!row)return 'not_connected_or_busy';
 const began=stamp();
 try{
  if(row.status!=='connected')return 'needs_reconnect';
  const clientRow=checked(await admin.from('clients').select('deleted_at,archived_at,profile_id').eq('id',client).maybeSingle());
  if(!clientRow||clientRow.deleted_at||clientRow.archived_at||clientRow.profile_id!==row.profile_id){await update(row,{next_sync_at:expire(86400)});return 'inactive';}
  const t=await access(row),get=api(t.access_token),start=new Date(Date.now()-90*86400000).toISOString();
  const values=await Promise.all(Object.entries(TYPES).map(async([name,path])=>[name,await collect(get,path,start,row.whoop_user_id)]));
  const measurements=await get('/v2/user/measurement/body'),readings={...Object.fromEntries(values),measurements,period_start:start};
  if(!await update(row,{readings,last_synced_at:stamp(),last_error:null,next_sync_at:expire(3600)}))return 'changed';
  return 'synced';
 }catch(e){let code=e instanceof Error?e.message:'provider_unavailable';if(!['needs_reconnect','rate_limited','history_limit','identity_mismatch','invalid_response'].includes(code))code='sync_unavailable';
  await update(row,{last_error:code,next_sync_at:expire(1800),...(code==='needs_reconnect'?{status:'needs_reconnect'}:{})});return code;
 }finally{
  await update(row,{lease_id:null,lease_until:null});
  await conn().update({next_sync_at:stamp()}).eq('client_id',client).eq('status','connected').gt('webhook_at',began).is('lease_id',null);
 }
}
async function handleCallback(req){
 if(!ready)return redirect('setup_required');
 const q=new URL(req.url).searchParams,state=q.get('state'),code=q.get('code');
 if(!state||!/^[a-f0-9-]{36}$/i.test(state))return redirect('expired');
 const pending=checked(await states().delete().eq('state',state).gt('expires_at',stamp()).select('*').maybeSingle());
 if(!pending)return redirect('expired');
 if(!code||q.has('error'))return redirect('denied');
 const client=checked(await admin.from('clients').select('profile_id,deleted_at,archived_at').eq('id',pending.client_id).maybeSingle());
 if(!client||client.profile_id!==pending.profile_id||client.deleted_at||client.archived_at)return redirect('denied');
 const t=await exchange({grant_type:'authorization_code',code,redirect_uri:callback});
 const profile=await api(t.access_token)('/v2/user/profile/basic');
 if(!profile?.user_id)throw Error('invalid_response');
 if(SCOPES.split(' ').some(scope=>!String(t.scope||'').split(' ').includes(scope)))return redirect('scope_required');
 const current=checked(await conn().select('status,whoop_user_id').eq('client_id',pending.client_id).maybeSingle());
 if(current)return redirect('disconnect_first');
 const created=await conn().insert({client_id:pending.client_id,profile_id:pending.profile_id,whoop_user_id:String(profile.user_id),token_box:await seal(t,encryption,pending.client_id),expires_at:expire(t.expires_in),scopes:String(t.scope||SCOPES).split(' ')});
 if(created.error)return redirect('connection_conflict');
 // The first import is performed by the authenticated sync button or scheduled worker.
 return redirect('connected');
}
Deno.serve(async(req)=>{
 if(req.method==='OPTIONS')return new Response(null,{headers:cors});
 if(req.method==='GET'){try{return await handleCallback(req);}catch{return redirect('error');}}
 if(req.method!=='POST')return json({error:'POST required'},405);
 try{
 const raw=await req.text();if(raw.length>65536)return json({error:'Request too large'},413);
 const signature=req.headers.get('X-WHOOP-Signature');
 if(signature||req.headers.has('X-WHOOP-Signature-Timestamp')){
  const timestamp=req.headers.get('X-WHOOP-Signature-Timestamp');
  if(!ready||!await verifyWebhook(raw,timestamp,signature,secret))return json({error:'Invalid signature'},401);
  const event=JSON.parse(raw);
  if(!/^(sleep|recovery|workout)\.(updated|deleted)$/.test(event.type)||!event.user_id)return json({accepted:true});
  const when=stamp();
  checked(await conn().update({webhook_at:when,next_sync_at:when}).eq('whoop_user_id',String(event.user_id)).eq('status','connected'));
  return json({accepted:true});
 }
 const body=JSON.parse(raw);
 if(body.action==='worker'){
  const worker=req.headers.get('X-Health-Worker')||'';
  if(!/^[a-f0-9]{64}$/.test(worker)||checked(await admin.rpc('health_worker_authorized',{p_token:worker}))!==true)return json({error:'Unauthorized'},401);
  if(!ready)return json({configured:false});
  const due=checked(await conn().select('client_id').eq('status','connected').lte('next_sync_at',stamp()).or('lease_until.is.null,lease_until.lt.'+stamp()).order('next_sync_at').limit(3));
  const results=await Promise.all(due.map((r)=>sync(r.client_id)));return json({checked:results.length,synced:results.filter(x=>x==='synced').length});
 }
 const auth=req.headers.get('Authorization')||'';
 if(!auth.startsWith('Bearer '))return json({error:'Sign in required'},401);
 const userDb=createClient(url,anon,{global:{headers:{Authorization:auth}},auth:{persistSession:false}});
 const {data:{user}}=await userDb.auth.getUser();if(!user)return json({error:'Sign in required'},401);
 const client=checked(await userDb.from('clients').select('id,profile_id,coach_id,deleted_at,archived_at').eq('id',body.client_id).maybeSingle());
 if(!client||client.deleted_at||client.archived_at||!(client.profile_id===user.id||client.coach_id===user.id))return json({error:'Client access denied'},403);
 const owner=client.profile_id===user.id;
 if(body.action==='status'){
  const c=checked(await conn().select('status,last_synced_at,last_error,next_sync_at,readings').eq('client_id',client.id).eq('profile_id',client.profile_id).maybeSingle());
  return json({configured:ready,owner,connection:c});
 }
 if(!owner)return json({error:'Only the client may authorize, refresh or disconnect their WHOOP account'},403);
 if(!ready)return json({error:'WHOOP developer setup is required'},503);
 if(body.action==='connect'){
  if(checked(await conn().select('client_id').eq('client_id',client.id).maybeSingle()))return json({error:'Disconnect the existing WHOOP account first'},409);
  const state=crypto.randomUUID();
  checked(await states().upsert({state,client_id:client.id,profile_id:user.id,expires_at:expire(600)},{onConflict:'client_id'}));
  const query=new URLSearchParams({response_type:'code',client_id:id,redirect_uri:callback,scope:SCOPES,state});
  return json({authorization_url:BASE+'/oauth/oauth2/auth?'+query});
 }
 if(body.action==='sync'){if(!checked(await conn().select('client_id').eq('client_id',client.id).eq('profile_id',user.id).maybeSingle()))return json({error:'Connect WHOOP first'},409);const result=await sync(client.id);return json({result});}
 if(body.action==='disconnect'){
  const existing=checked(await conn().select('client_id').eq('client_id',client.id).eq('profile_id',user.id).maybeSingle());
  checked(await states().delete().eq('client_id',client.id));
  if(!existing)return json({result:'disconnected'});
  const row=await claim(client.id);if(!row)return json({error:'Sync is in progress. Try again shortly.'},409);
  let providerRevoked=false;
  try{const t=await access(row);await api(t.access_token)('/v2/user/access','DELETE');providerRevoked=true;}catch{/* Local data and credentials are still removed. */}
  checked(await conn().delete().eq('client_id',client.id).eq('lease_id',row.lease_id));
  return json({result:'disconnected',provider_revoked:providerRevoked});
 }
 return json({error:'Unknown action'},400);
 }catch{return json({error:'WHOOP service unavailable; try again later.'},503);}
});
