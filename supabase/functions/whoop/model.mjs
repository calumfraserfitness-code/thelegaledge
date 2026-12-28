export const SCOPES='offline read:profile read:recovery read:cycles read:workout read:sleep read:body_measurement';
export const BASE='https://api.prod.whoop.com';
export const TYPES={cycles:'/v2/cycle',recovery:'/v2/recovery',sleeps:'/v2/activity/sleep',workouts:'/v2/activity/workout'};
export const stamp=()=>new Date().toISOString();
export async function collect(api,path,start,whoopId){
 const rows=new Map();let next;
 for(let page=0;page<20;page++){
  const q=new URLSearchParams({limit:'25',start});if(next)q.set('nextToken',next);
  const data=await api(path+'?'+q);if(!Array.isArray(data.records))throw Error('invalid_response');
  for(const record of data.records){
   if(String(record.user_id)!==String(whoopId))throw Error('identity_mismatch');
   const id=record.id??record.cycle_id;if(id==null)throw Error('invalid_response');
   rows.set(String(id),record);
  }
  if(!data.next_token)return [...rows.values()];
  if(data.next_token===next)throw Error('invalid_response');next=data.next_token;
 }
 throw Error('history_limit');
}
const encode=b=>btoa(String.fromCharCode(...new Uint8Array(b)));
const decode=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
async function key(secret){return crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',new TextEncoder().encode('whoop:v1:'+secret)),{name:'AES-GCM'},false,['encrypt','decrypt']);}
export async function seal(token,secret,client){
 const iv=crypto.getRandomValues(new Uint8Array(12));const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(client)},await key(secret),new TextEncoder().encode(JSON.stringify(token)));
 return encode(iv)+'.'+encode(data);
}
export async function open(box,secret,client){
 const [iv,data]=box.split('.');return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(iv),additionalData:new TextEncoder().encode(client)},await key(secret),decode(data))));
}

export async function verifyWebhook(raw,timestamp,signature,secret,now=Date.now()){
 if(!/^\d{13}$/.test(timestamp||'')||Math.abs(now-Number(timestamp))>300000||!signature||!secret)return false;
 try{
  const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['verify']);
  return await crypto.subtle.verify('HMAC',k,decode(signature),new TextEncoder().encode(timestamp+raw));
 }catch{return false;}
}
