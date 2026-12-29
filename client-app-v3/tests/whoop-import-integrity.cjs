const assert=require('node:assert/strict'),zlib=require('node:zlib'),{parse,prepare,extract}=require('../whoop-export.js'),{JSDOM}=require('jsdom'),fs=require('fs');
// Freeze the fixture's clock so later replacements still match the original CSV timestamp.
const fixtureNow=Date.now();
const stamp=(days=0)=>new Date(fixtureNow-days*86400000).toISOString().slice(0,19).replace('T',' ');
const cycle='Cycle start time,Recovery score %,Heart rate variability (ms),Resting heart rate (bpm),Day Strain\r\n'+stamp(1)+',70,58,52,10.8\r\n';
const sleep='Sleep onset,Asleep duration (min),Sleep performance %,Nap\n'+stamp(1)+',420,91,false\n';
const workout='Workout start time,Activity name,Duration (min),Average HR (bpm),Activity strain\n'+stamp(1)+',"Bike, indoor",30,135,9.3\n';
function crc32(buf){let c=-1;for(const b of buf){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^-1)>>>0;}
function zip(entries,method=8){const locals=[],central=[];let loc=0;for(const [name,source] of entries){const n=Buffer.from(name),raw=Buffer.from(source),payload=method?zlib.deflateRawSync(raw):raw,crc=crc32(raw),a=Buffer.alloc(30),b=Buffer.alloc(46);a.writeUInt32LE(0x04034b50);a.writeUInt16LE(20,4);a.writeUInt16LE(method,8);a.writeUInt32LE(crc,14);a.writeUInt32LE(payload.length,18);a.writeUInt32LE(raw.length,22);a.writeUInt16LE(n.length,26);b.writeUInt32LE(0x02014b50);b.writeUInt16LE(20,4);b.writeUInt16LE(20,6);b.writeUInt16LE(method,10);b.writeUInt32LE(crc,16);b.writeUInt32LE(payload.length,20);b.writeUInt32LE(raw.length,24);b.writeUInt16LE(n.length,28);b.writeUInt32LE(loc,42);locals.push(a,n,payload);central.push(b,n);loc+=a.length+n.length+payload.length;}const directory=Buffer.concat(central),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10);end.writeUInt32LE(directory.length,12);end.writeUInt32LE(loc,16);return Buffer.concat([...locals,directory,end]);}
const file=(name,bytes)=>new File([bytes],name);
(async()=>{
 const items=[['whoop/physiological_cycles.csv',cycle],['sleeps.csv',sleep],['workouts.csv',workout],['journal_entries.csv','private journal note']];
 const compressed=zip(items);
 for(const method of [0,8]){
 const csvs=await extract(file('export.zip',zip(items,method)));assert.equal(csvs.length,3);assert(!csvs.join('').includes('private journal'));
 const rows=prepare(csvs.flatMap(parse));assert.equal(rows.length,3);assert.equal(rows.find(r=>r.kind==='Cycle').metrics['HRV ms'],58);assert.equal(rows.find(r=>r.kind==='Sleep').metrics['Asleep min'],420);assert.equal(rows.find(r=>r.kind==='Workout').metrics.Activity,'Bike, indoor');
 }
 const corrupt=zip([['physiological_cycles.csv',cycle]],0);corrupt[30+'physiological_cycles.csv'.length+4]^=1;await assert.rejects(extract(file('corrupt.zip',corrupt)),/corrupt|Incomplete/);
 await assert.rejects(extract(file('truncated.zip',compressed.subarray(0,compressed.length-9))));
 await assert.rejects(extract(file('large.csv',new Uint8Array(20000001))),/smaller/);
 assert.equal(prepare([...parse(cycle),...parse(cycle)]).length,1);
 assert.equal(prepare(parse(cycle.replace(stamp(1),stamp(91)))).length,0);
 assert.equal(parse(cycle.replace('70,58','999,58'))[0].metrics['Recovery %'],undefined);
 assert.throws(()=>parse(cycle.replace(stamp(1),'2026-02-31 10:00:00')),/dates/);
 assert.equal((await extract(file('journal.csv',cycle))).length,0);
 assert.equal(parse('note,free text\n1,private').length,0);
 const dom=new JSDOM('<main id="root"></main>',{runScripts:'outside-only'}),w=dom.window,root=w.document.querySelector('main');
 const saved=[];let fail=true,attempts=0;
 Object.assign(w,{state:{client:{id:'fixture',whoop_enabled:true},preview:false},Blob,TextDecoder,DecompressionStream,db:{from(table){assert.equal(table,'whoop_exports');return {select(){return {eq(){return {order(){return {limit:async()=>({data:saved,error:null})}}}}}},upsert(rows,opts){attempts++;assert.equal(opts.onConflict,'client_id,owner_id,kind,started');assert.equal(opts.defaultToNull,false);return {select:async()=>{if(fail)return {error:{message:'simulated outage'}};for(const row of rows){assert.equal(row.client_id,'fixture');assert(!('owner_id' in row));const idx=saved.findIndex(x=>x.kind===row.kind&&x.started===row.started);if(idx<0)saved.push(row);else saved[idx]=row;}return {data:rows,error:null};}};}}}}});
 w.eval(fs.readFileSync(require.resolve('../whoop-export.js'),'utf8'));
 await w.WhoopExport.mount(root,'fixture',true,()=>true,false);
 const input=root.querySelector('input'),button=t=>[...root.querySelectorAll('button')].find(x=>x.textContent===t),tick=()=>new Promise(r=>setTimeout(r,25));
 Object.defineProperty(input,'files',{configurable:true,value:[file('export.zip',compressed)]});input.dispatchEvent(new w.Event('change'));await tick();await tick();
 assert(!button('Share with my coach').hidden);assert.equal(attempts,0,'explicit consent before sending');button('Share with my coach').click();await tick();assert.match(root.textContent,/Upload could not be confirmed/);assert.equal(saved.length,0);
 fail=false;button('Share with my coach').click();await tick();assert.match(root.textContent,/WHOOP data shared with your coach/);assert.equal(saved.length,3);assert.equal(attempts,2);assert.match(root.textContent,/Recovery %/);
 dom.window.close();
 console.log('PASS synthetic ZIP/CSV, CRC, corrupt ZIP, malformed dates, limits, privacy, deduplication, explicit consent, failed upload/retry and displayed metrics.');
})().catch(err=>{console.error(err);process.exit(1)});
