const assert=require('node:assert/strict'),fs=require('node:fs');
const {JSDOM}=require('jsdom');
const dom=new JSDOM('<div id="host"><div class="hub-recent"></div></div>',{runScripts:'outside-only',url:'https://legal-edge-client-app.vercel.app'});
const w=dom.window;
const mount=async(data,owner=true)=>{w.document.querySelector('[data-whoop-panel]')?.remove();w.db={functions:{invoke:async()=>({data})}};await w.LegalEdgeWhoop.mount(w.document.getElementById('host'),'fake-client',owner,()=>true,false);return w.document.querySelector('[data-whoop-panel]');};
w.eval(fs.readFileSync(__dirname+'/whoop-connection.js','utf8'));
(async()=>{
 let p=await mount({configured:false,owner:true,connection:null});assert(p.textContent.includes('Developer setup required'));assert.equal(p.querySelectorAll('button').length,0);
 p=await mount({configured:true,owner:false,connection:null},false);assert(p.textContent.includes('client must authorize'));assert.equal(p.querySelectorAll('button').length,0);
 p=await mount({configured:true,owner:true,connection:null});assert.equal(p.querySelector('button').textContent,'Connect WHOOP');
 const c={status:'connected',last_synced_at:'2026-12-28T08:00:00Z',readings:{period_start:'2026-10-01',recovery:[{created_at:'2026-12-27T06:00:00Z',score_state:'SCORED',score:{recovery_score:82,hrv_rmssd_milli:51}}],cycles:[],sleeps:[],workouts:[],measurements:{}}};
 p=await mount({configured:true,owner:false,connection:c},false);
 assert(p.textContent.includes('82%'));assert(p.textContent.includes('51.0 ms'));assert.equal(p.querySelectorAll('button').length,0);
 p=await mount({configured:true,owner:true,connection:c});assert.equal(p.querySelectorAll('button').length,2);
 console.log('WHOOP UI: setup state, account ownership, scored values, coach read-only and disconnect controls passed.');
})().catch(e=>{console.error(e);process.exit(1);});
