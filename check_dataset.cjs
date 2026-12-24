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
})().catch(e=>{console.error(e.message,e.stack);process.exit(1)});

