const assert=require('node:assert/strict'),fs=require('fs'),{JSDOM}=require('jsdom');
const {sleepStageNights,sleepDuration,parse}=require('../whoop-export.js');
const sample=(kind,started,metrics)=>({kind,started,metrics,imported_at:'2026-12-29T10:00:00Z'});
const rows=[
 sample('Sleep','2026-12-27T23:00:00',{'Deep min':65,'REM min':90,'Light min':210,'Awake min':15,'Asleep min':365,Type:'Sleep'}),
 sample('Sleep','2026-12-28T22:00:00',{'Deep min':0,'REM min':100,'Light min':240,'Asleep min':340,Type:'Sleep'}),
 sample('Sleep','2026-12-28T13:00:00',{'Deep min':8,'REM min':5,Type:'Nap'}),
 sample('Sleep','2026-12-28T20:00:00',{'Deep min':15,'REM min':20,'Asleep min':100,Type:'Sleep'}),
 sample('Cycle','2026-12-28T09:00:00',{'Deep min':99,'REM min':99})
];
const nights=sleepStageNights(rows);assert.equal(nights.length,2);assert.equal(nights[0].total,380);assert(nights[0].complete);assert.equal(nights[1].stages[0].minutes,0);assert.equal(nights[1].stages[3].minutes,null);assert(!nights[1].complete);assert.equal(nights[1].total,340);assert.equal(sleepStageNights([rows[4]])[0].kind,'Cycle');assert.deepEqual(sleepStageNights([sample('Sleep','2026-12-28T22:00:00',{'Deep min':null,'REM min':NaN,Type:'Sleep'})]),[]);assert.equal(sleepDuration(59.9),'1h 0m');assert.equal(sleepDuration(null),'Not recorded');
const csv='Sleep onset,Asleep duration (min),Deep (SWS) duration (min),REM duration (min),Light sleep duration (min),Awake duration (min),Nap\n'+new Date(Date.now()-86400000).toISOString().slice(0,19).replace('T',' ')+',400,75,90,235,20,false\n';
assert.equal(parse(csv)[0].metrics['Deep min'],75);assert.equal(parse(csv)[0].metrics['REM min'],90);
(async()=>{
 const dom=new JSDOM('<main></main>',{runScripts:'outside-only'}),w=dom.window,host=w.document.querySelector('main');
 w.esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');w.safeMediaUrl=v=>/^https:\/\//.test(v||'');
 w.exerciseCard=(e)=>'<article><h3>'+w.esc(e.name)+'</h3><span class="pill">NO VIDEO</span><div class="prescription-grid">sets</div><form data-id="'+w.esc(e.id)+'">logging</form></article>';
 w.fullCoachingSample=()=>({exercises:[]});
 w.eval(fs.readFileSync(require.resolve('../exercise-demos.js'),'utf8')+'\nwindow.testDemos=rpTechniqueDemos;');
 const count=w.testDemos.filter(d=>!d.sourceUrl).length;
 assert(count>30);assert(w.testDemos.filter(d=>!d.sourceUrl).every(d=>w.rpDemoMarkup(d).includes('rp-visual')&&w.rpDemoMarkup(d).includes('<img')));
 for(const name of ['Knee Raise','Knee Raises','Lying floor knee raises']){
  host.innerHTML=w.exerciseCard({id:'preserved',name,video_url:'https://www.youtube.com/watch?v=0VrLgzwTmTg'});
  assert.match(host.textContent,/hands under bum/);assert.match(host.innerHTML,/V95h0UX8UyI/);assert.doesNotMatch(host.innerHTML,/0VrLgzwTmTg/);assert.match(host.querySelector('img').getAttribute('src'),/lying-floor-knee-raise.webp/);assert.equal(host.querySelector('form').dataset.id,'preserved');
  assert.equal(host.querySelectorAll('iframe').length,0);
 }
 for(const name of ['Hanging knee raise','Seated knee raise','Standing knee raise'])assert.notEqual(w.rpDemoForExercise({name})?.id,'V95h0UX8UyI');
 host.innerHTML=w.exerciseCard({name:'Assigned routine',video_url:'https://youtu.be/0VrLgzwTmTg'});assert.match(host.querySelector('img').src,/i.ytimg.com\/vi\/0VrLgzwTmTg/);assert.equal(host.querySelectorAll('iframe').length,0);
 host.querySelector('img').dispatchEvent(new w.Event('error'));assert.equal(host.querySelector('figure').hidden,true);
 host.innerHTML=w.exerciseCard({name:'Private assigned',video_url:'https://vimeo.com/1234567',image_url:'https://example.com/coach.jpg'});assert.match(host.querySelector('img').src,/coach.jpg/);
 assert(fs.statSync(require('path').join(__dirname,'../assets/lying-floor-knee-raise.webp')).size>1000);
 host.replaceChildren();let writes=0,readClient='';
 w.state={client:{id:'test-client',whoop_enabled:true},preview:false};
 w.db={from(t){assert.equal(t,'whoop_exports');return {select(){return {eq(_,id){readClient=id;return {order(){return {limit:async()=>({data:rows,error:null})}}}}}},upsert(){writes++;throw Error('must not write')}}}};
 w.eval(fs.readFileSync(require.resolve('../whoop-export.js'),'utf8'));await w.WhoopExport.mount(host,'test-client',false,()=>true,false);
 assert.equal(readClient,'test-client');assert.equal(writes,0);assert.equal(host.querySelectorAll('.whoop-stage-row').length,2);assert.equal(host.querySelectorAll('.whoop-stage-card').length,4);assert.match(host.querySelector('.whoop-stage-panel').textContent,/Not recorded/);assert.match(host.querySelector('.whoop-stage-panel').textContent,/Partial/);assert.match(host.querySelector('.whoop-stage-panel').textContent,/0h 0m/);assert.equal(host.querySelectorAll('.whoop-stage-segment').length,6);
 console.log('PASS '+count+' curated video previews, assigned video posters, floor knee raise correction, unchanged logging, no broken images; WHOOP stage parsing, chart, missing/zero, naps, duplicates, privacy and read-only coach route.');
 dom.window.close();
})().catch(err=>{console.error(err);process.exit(1)});
