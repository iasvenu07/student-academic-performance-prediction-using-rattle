const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const ctx=vm.createContext({TextDecoder,Blob,DecompressionStream,Uint8Array,DataView});
const web=fs.existsSync('website')?'website/':'gradeview/dist/';
const data=fs.existsSync('Rattle/source')?'Rattle/':'project/';
for (const n of ['data','models','dataset'])vm.runInContext(fs.readFileSync(web+n+'.js','utf8'),ctx);
const D=vm.runInContext('StudentData',ctx);
const file=(p,name=require('node:path').basename(p))=>new File([fs.readFileSync(p)],name);
(async()=>{
 const zip=process.argv[2]?await D.load(file(process.argv[2])):null;
 if(zip)assert.equal(zip.length,2);
 for(const [c,code,expected] of [['math','mat',395],['portuguese','por',649]]){
   const raw=(await D.load(file(data+'source/student-'+code+'.csv')))[0];
   const ready=(await D.load(file(data+c+'.csv')))[0];
   const archived=zip?.find(t=>t.name==='student-'+code+'.csv');
   assert.equal(raw.records.length,expected);
   if(archived)assert.deepEqual(raw,archived);
   const result=fs.existsSync(data+'rerun/metrics.csv')?'rerun/':'results/';
   const grid=D.csv(fs.readFileSync((data==='project/'?'webQA/results/':data+result)+c+'_grid.csv','utf8'));
   const valid=new Map(grid.records.map(({row:r})=>[r.slice(0,3).join(','),r.slice(3).map(Number)]));
   const a=D.score(raw,D.detect(raw.headers),c,'logit');
   const b=D.score(ready,D.detect(ready.headers),c,'tree');
   a.forEach((r,i)=>{
     assert.ok(!r.error&&!b[i].error);
     const [p,t]=valid.get([r.grade,r.failures,r.band].join(','));
     assert.ok(Math.abs(1-r.logit-p)<1e-10&&Math.abs(1-b[i].tree-t)<1e-10);
     assert.equal(r.flag,p>.5);assert.equal(b[i].flag,t>.5);
   });
   assert.equal(D.csv(D.exportRows(a,c,'logit')).records.length,expected);
   console.log(c,a.length,'records matched R for both models. Predicted below 10:',a.filter(x=>x.flag).length,'logit,',b.filter(x=>x.flag).length,'tree');
 }
 let example=D.csv('student_id,first_grade,past_failures,study_band\n"Smith, A.",9,0,2\n=1+2,8,1,3\nS3,,1,2\nS4,11,0,5\nS5,12,4,2\nS6,0,0,1\n');
 const m=D.detect(example.headers), rows=D.score(example,m,'math','logit');
 assert.equal(rows.length,6);assert.equal(rows.filter(r=>r.error).length,3);assert.equal(rows[0].id,'Smith, A.');
 assert.match(D.exportRows(rows,'math','logit'),/"'=1\+2"/);
 assert.equal(rows[5].grade,0);
 assert.throws(()=>D.score(example,{...m,study:m.grade},'math','tree'));
 assert.throws(()=>D.csv('test,invalid\n1,2'));
 assert.throws(()=>D.csv('a,b,c\n"unclosed,xxx'));
 const t=D.csv('G1\tfailures\tstudy hours\n75\t2\t6.5');
 assert.equal(D.detect(t.headers).unit,'hours');
 const converted=D.score(t,{...D.detect(t.headers),scale:'100'},'math','logit')[0];
 assert.equal(converted.band,3);assert.equal(converted.grade,15);
 console.log('Input validation, export and conversions passed.');
// Test the built-in proxies, then train a local model for one subject.
vm.runInContext(fs.readFileSync(web+'upload.js','utf8'),ctx);
const {subjects,trainedModels,source,example:historyCSV,raw,predictFor}=vm.runInContext(
  '({subjects:subject,trainedModels:trained,source:modelSource,example:gradedCSV,raw:exampleCSV,predictFor:predict})',ctx);
const graded=D.csv(historyCSV), mapping=D.detect(graded.headers), ungraded=D.csv(raw);
assert.equal(Object.keys(subjects).length,9);
for(const c of Object.keys(subjects).slice(2)){
  const ref=['english','history'].includes(c)?'portuguese':'math';
  assert.match(source(c),/Proxy estimate/);
  assert.deepEqual(predictFor(c,9,0,2),predictFor(ref,9,0,2));
}
const fit=D.train(graded,mapping), second=D.train(graded,mapping);
assert.deepEqual(fit.metrics,second.metrics);
assert.equal(fit.sizes.reduce((a,b)=>a+b),24);
assert.equal(fit.scores.G3.reduce((a,b)=>a+b),24);
for(const part of ['test','validation'])for(const stats of Object.values(fit.metrics[part])){
  assert.equal(stats.tp+stats.tn+stats.fp+stats.fn,stats.n);
  assert.ok(stats.tp+stats.fn>0&&stats.fp+stats.tn>0);
}
trainedModels.set('physics',fit);
assert.match(source('physics'),/Trained in this tab/);
assert.match(source('chemistry'),/Proxy estimate/);
assert.notEqual(predictFor('physics',12,0,2).logit,predictFor('math',12,0,2).logit);
for(let g=0;g<=20;g++)for(let f=0;f<4;f++)for(let b=1;b<=4;b++){
  const p=predictFor('physics',g,f,b);
  for(const k of ['tree','logit'])assert.ok(p[k]>=0&&p[k]<=1);
}
const scored=D.score(ungraded,D.detect(ungraded.headers),'physics','logit');
assert.equal(scored.length,8);
assert.match(D.exportRows(scored,'physics','logit'),/Trained in this tab/);
assert.match(D.exportRows(scored,'biology','logit'),/Proxy estimate/);
const scaled=D.csv('G1,failures,studytime,G3\n40,1,2,49\n60,0,3,50');
const tiny=D.train(scaled,{...D.detect(scaled.headers),scale:'100'});
assert.equal(tiny.metrics,null);
assert.equal(tiny.scores.G3[9],1);assert.equal(tiny.scores.G3[10],1);
assert.throws(()=>D.train(ungraded,D.detect(ungraded.headers)),/final grade column/);
assert.throws(()=>D.train(graded,{...mapping,final:mapping.grade}),/different column/);
assert.throws(()=>D.train(scaled,D.detect(scaled.headers)),/before training/);
assert.throws(()=>D.train(D.csv('G1,failures,studytime,G3\n11,1,1,10\n14,1,2,14'),D.detect(scaled.headers)),/both passing/);
trainedModels.clear();
console.log('All subjects, local training, holdout counts, scale conversion and source labels passed.');
})().catch(e=>{console.error(e.message,e.stack);process.exit(1)});

