// Offline QA. Compare every combination of slider inputs with the R models.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const result=fs.existsSync('Rattle/rerun/metrics.csv')?'Rattle/rerun/':'Rattle/results/';
const file=f=>fs.readFileSync('website/'+f,'utf8');
const context=vm.createContext({});
vm.runInContext(file('data.js')+'\n'+file('models.js')+'\nthis.summary=COURSES;',context);
const parse=fn=>{
 const [head,...rows]=fs.readFileSync(fn,'utf8').trim().replaceAll('"','').split(/\r?\n/).map(line=>line.split(','));
 return rows.map(row=>Object.fromEntries(head.map((k,i)=>[k,row[i]])));
};
for (const course of ['math','portuguese']){
 const expected=parse(result+course+'_grid.csv');
 assert.equal(expected.length,336);
 let maxDiff=0;
 for(const row of expected){
  const est=context.predict(course,+row.first_grade,+row.past_failures,+row.study_band);
  for(const model of ['logit','tree']){
   const diff=Math.abs(est[model]-Number(row[model]));
   maxDiff=Math.max(diff,maxDiff);
   assert.ok(diff<1e-11);
   assert.equal(est[model]>.5,Number(row[model])>.5);
  }
 }
 console.log(course,expected.length,'combinations, max probability difference',maxDiff);
 const data=context.summary[course];
 for(const values of Object.values(data.scores))assert.equal(values.reduce((a,b)=>a+b),course==='math'?395:649);
 for(const r of parse(result+'metrics.csv').filter(m=>m.course===course)){
   const est=context.evaluate(data.metrics[r.part][r.method]);
   for(const [key,value] of Object.entries(est)){
     if(r[key]==='')assert.equal(value,null);
     else assert.ok(Math.abs(value-Number(r[key]))<1e-11);
   }
 }
}
console.log('All models, inputs, class labels and performance metrics match R.');

