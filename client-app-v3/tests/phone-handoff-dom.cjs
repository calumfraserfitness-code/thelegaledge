const fs=require('fs'),vm=require('vm'),assert=require('assert');
const {JSDOM}=require('jsdom');
function setup(platform,owner=true,connected=false,method=""){
 const dom=new JSDOM('<main id="host"></main>',{pretendToBeVisual:true,url:'https://legal-edge-client-app.vercel.app/?setup=health&token=private&client_id=other'+(method?'&method='+method:'')});
 dom.window.HTMLElement.prototype.scrollIntoView=()=>{};
 const host=dom.window.document.querySelector('#host');let calls=0;const polls=[];
 const ctx=vm.createContext({URL,URLSearchParams,Date,Number,console,clearInterval(){},setInterval(fn){polls.push(fn);return polls.length;},TextDecoder,Uint8Array,atob,FormData:dom.window.FormData,window:dom.window,document:dom.window.document,navigator:{userAgent:platform,maxTouchPoints:0,clipboard:{writeText:async()=>{}}},location:dom.window.location,state:{data:{files:[]}},hubProviders:[{id:'apple_health'}],coachCheckins(){},clientCheckin(){},healthSummaryMarkup(){return ''},toast(){},setBusy(){},esc:s=>s,hubStamp:s=>s,phoneFlowDispose:null});
 vm.runInContext(fs.readFileSync(__dirname+'/../phone-connection.js','utf8'),ctx);
 vm.runInContext(fs.readFileSync(__dirname+'/../device-setup.js','utf8'),ctx);
 vm.runInContext(fs.readFileSync(__dirname+'/../free-health.js','utf8'),ctx);
 ctx.openPhoneConnection(host,{owner,preview:false,keys:[],isActive:()=>true,createConnection:async()=>{calls++;if(connected)return {id:'fixture-key',token:'a'.repeat(64),expires_at:new Date(Date.now()+86400000).toISOString()};throw Error('test failure');},readKey:async()=>({last_received_at:new Date().toISOString(),expires_at:new Date(Date.now()+86400000).toISOString()}),refreshData:async()=>undefined});
 return {host,calls:()=>calls,polls};
}
(async()=>{
 const desktop=setup('Desktop');const link=desktop.host.querySelector('.phone-safe-link');assert(link);assert.equal(link.href,'https://legal-edge-client-app.vercel.app/?setup=health');assert(desktop.host.textContent.includes('Continue on your iPhone'));assert(desktop.host.querySelector('[data-free-key] button').disabled);await desktop.host.querySelector('[data-free-key]').onsubmit({preventDefault(){},target:desktop.host.querySelector('[data-free-key]')});assert.equal(desktop.calls(),0);
 const android=setup('Android');assert(android.host.textContent.includes('Automatic Android sharing is not available yet'));assert.equal(android.host.querySelector('.phone-safe-link'),null);
 const observer=setup('iPhone',false);await observer.host.querySelector('[data-free-key]').onsubmit({preventDefault(){},target:observer.host.querySelector('[data-free-key]')});assert.equal(observer.calls(),0);
 const chooser=setup('Desktop');chooser.host.querySelector('[data-free-start]').onclick();assert(chooser.host.querySelector('[data-shortcuts-guide]').open);assert(chooser.host.textContent.includes('prepared steps file'));assert(!chooser.host.querySelector('#phoneReadings'),'The standard link keeps the free setup');
 const ios=setup('iPhone',true,true);assert(!ios.host.querySelector('[data-free-key] button').disabled);const form=ios.host.querySelector('[data-free-key]');await form.onsubmit({preventDefault(){},target:form,submitter:form.querySelector('button')});assert.equal(ios.calls(),1);await ios.polls.at(-1)();assert(ios.host.textContent.includes('Upload received'),'Free setup checks actual key receipts automatically');
 const exporterDesktop=setup('Desktop',true,false,'exporter');
 exporterDesktop.host.querySelector('#phoneReadings').dispatchEvent(new exporterDesktop.host.ownerDocument.defaultView.Event('submit',{cancelable:true}));
 assert.equal(exporterDesktop.host.querySelector('.phone-safe-link').href,'https://legal-edge-client-app.vercel.app/?setup=health&method=exporter');
 assert(exporterDesktop.host.querySelector('#phoneInstalled').disabled);
 const exporter=setup('iPhone',true,true,'exporter'),event=exporter.host.ownerDocument.defaultView.Event;
 assert.deepEqual([...exporter.host.querySelectorAll('input:checked')].map(input=>input.value),['steps','sleep_minutes']);
 exporter.host.querySelector('#phoneReadings').dispatchEvent(new event('submit',{cancelable:true}));
 exporter.host.querySelector('#phoneInstalled').click();
 const consent=exporter.host.querySelector('#phoneConsent');
 consent.querySelector('input').checked=true;
 await consent.onsubmit({preventDefault(){},submitter:consent.querySelector('button.primary')});
 const exporterLink=new URL(exporter.host.querySelector('#phoneOpenExporter a').href);
 assert.equal(exporterLink.searchParams.get('metrics'),'Step Count,Sleep Analysis');
 assert.equal(exporter.calls(),1);
 assert(exporter.host.textContent.includes('Waiting for the first upload'));
 await exporter.polls.at(-1)();
 assert(exporter.host.textContent.includes('Upload received'));
 assert(setup('iPhone',false,false,'exporter').host.querySelector('[data-free-start]'));
 console.log('PASS: desktop has a credential-free iPhone handoff; Android availability stays honest; only the iPhone account owner can prepare a setup.');
})().catch(e=>{console.error(e);process.exit(1);});
