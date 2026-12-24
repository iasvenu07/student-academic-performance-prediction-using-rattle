'use strict';

// In-memory state is discarded on clear or reload. No uploads are sent to a server.
const exampleCSV = [
  'student_id,first_grade,past_failures,study_band',
  'S001,12,0,2','S002,7,1,1','S003,10,0,3','S004,9,0,2',
  'S005,8,1,2','S006,14,0,3','S007,6,2,2','S008,11,1,2'
].join('\r\n')+'\r\n';
// Fictional examples for exercising the training workflow.
const gradedCSV = ['first_grade,past_failures,study_band,final_grade',
  '12,0,2,13','7,1,1,6','10,0,3,12','9,0,2,9','8,1,2,7','14,0,3,16',
  '6,2,2,5','11,1,2,11','8,0,4,10','10,2,1,8','15,0,3,14','13,1,3,13',
  '5,2,1,4','17,0,3,18','9,1,2,8','10,0,2,11','12,1,2,10','6,1,1,7',
  '7,0,3,9','16,0,4,17','8,0,3,11','12,2,1,9','14,1,2,15','11,0,1,12'
].join('\r\n')+'\r\n';
function downloadTemplate(training){
  return saveBatchCSV(training?gradedCSV:exampleCSV,training?'GradeLab-graded-example.csv':'GradeLab-template.csv');
}
const batch = {training:false,success:false,sample:false,tables:[],index:0,course:'math',model:'logit',map:{},rows:null,page:0,filter:'all',file:'',error:'',busy:false,serial:0};
const safe = value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const batchTable = ()=>batch.tables[batch.index];
const pageSize=12;
function batchSelect(key,label,options,selected){
  return `<label class="map-label"><span>${label}</span><span class="select"><select data-batch="${key}" aria-label="${label}">${options.map(([v,l])=>`<option value="${safe(v)}"${String(selected)===String(v)?' selected':''}>${safe(l)}</option>`).join('')}</select>${icon('chevron',16)}</span></label>`;
}
function readTable(i){
  batch.index=i;
  const table=batchTable();
  const file=table.name.toLowerCase();
  const known={'student-mat.csv':'math','student-por.csv':'portuguese'};
  if(!batch.training&&Object.hasOwn(known,file))selectCourse(known[file]);
  batch.course=state.course;batch.model=defaultModel(batch.course);
  batch.map=StudentData.detect(table.headers);
  batch.rows=null;
  batch.error='';
  batch.page=0;
  batch.filter='all';
}
function saveBatchCSV(content,name){
  const url=URL.createObjectURL(new Blob(['\uFEFF',content],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');
  a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),5000);
}
function batchNotice(){
  return batch.error?`<div class="upload-error" role="alert">${icon('alert',19)}${safe(batch.error)}</div>`:'';
}
function uploadView(){
  const table=batchTable();
  return `<div id="batch-page">
    ${title('Upload dataset','Use a separate file for each subject.',courses())}
    <div class="spread upload-modes">
      <div class="segment" role="group" aria-label="Dataset purpose">
        <button data-do="score-mode" aria-pressed="${!batch.training}">Predict a class</button>
        <button data-do="train-mode" aria-pressed="${batch.training}">Train with grades</button>
      </div>
      <button type="button" class="btn" data-do="template">${icon('download',18)}${batch.training?'Graded CSV template':'CSV template'}</button>
    </div>
    ${batch.training?'<p class="training-note">Use completed records for <b>'+safe(subject[batch.course])+'</b>. The final grade is used only as the outcome. Training runs locally and replaces any models fitted for this subject in this tab.</p>':sourceNote()}
    ${batch.success?'<section class="panel trained-links"><h2>Models ready for '+safe(subject[batch.course])+'</h2><p>Use new records below, or try a single student. The training file has been cleared.</p><div class="subject-buttons"><a class="btn primary" href="#predictor">Open predictor</a><a class="btn" href="#overview">View charts</a><a class="textlink" href="#models">Compare models</a></div></section>':''}
    <input type="file" id="batch-input" accept=".csv,.tsv,.txt,.xlsx,.zip" hidden>
    ${batchNotice()}
    ${batch.busy?'<div class="panel loading" role="status">Reading the file in this browser…</div>':
      !table?startPanel():filePanel(table)+(batch.rows?resultsPanel():setupPanel(table))}
    <div class="local-note">${icon('shield',19)}<span>Files stay in this tab. Clear removes the current file. Reload to remove all files, custom subjects and fitted models.</span></div>
  </div>`;
}
function startPanel(){
  return `<div class="grid file-layout"><section class="panel file-card">
    <div class="drop" id="drop">
      <span class="upload-emblem">${icon('upload',34)}</span>
      <h2>${batch.training?'Drop graded records here':'Drop your dataset here'}</h2>
      <p>CSV, TSV, Excel (.xlsx) or the original UCI ZIP</p><div class="small">Up to 10 MB and 10,000 students</div>
      <button class="btn primary" data-do="choose">${icon('file',18)}Choose file</button>
    </div>
    <div class="example">No file handy? <button class="textlink" data-do="example">${batch.training?'Try fictional grades':'Try sample data'}</button></div>
    </section>
    <aside class="panel requirements">
      <h2>What to include</h2><p>Use one row per student with a header row. You can match your own column names.</p>
      <div class="field-note"><span class="badge sky">${icon('cap',22)}</span><div><b>First-period grade</b><p>0–20 or a score out of 100</p><code>first_grade</code> or <code>G1</code></div></div>
      <div class="field-note"><span class="badge peach">${icon('reset',21)}</span><div><b>Previous class failures</b><p>A whole number from 0 to 3</p><code>past_failures</code> or <code>failures</code></div></div>
      <div class="field-note"><span class="badge lilac">${icon('book',21)}</span><div><b>Weekly study time</b><p>Study band 1–4 or hours per week</p><code>study_band</code> or <code>studytime</code></div></div>
      ${batch.training?'<div class="field-note"><span class="badge sea">'+icon('target',21)+'</span><div><b>Final grade</b><p>Include passing and below-threshold grades on the same scale as the first grade.</p><code>final_grade</code> or <code>G3</code></div></div>':''}
      <p class="small">${batch.training?'Use at least 15 records with 3 of each outcome for a test score. The template contains fictional grades. Replace all sample rows.':'Student ID is optional. Final grades are never predictors.'} Excel imports use the first worksheet.</p>
    </aside></div>`;
}
function filePanel(table){
  const mult=batch.tables.length>1;
  return `<section class="panel file-info"><span class="badge sky">${icon('file',24)}</span>
    <div class="filename"><b>${safe(batch.file)}</b><p class="small">${table.records.length.toLocaleString()} records · ${table.headers.length} columns${/\.xlsx$/i.test(batch.file)?' · '+safe(table.name):''}</p></div>
    ${mult?batchSelect('table','Course file',batch.tables.map((t,i)=>[i,t.name]),batch.index):''}
    <div class="file-actions"><button class="textlink" data-do="choose">Replace file</button>
    <button class="btn" data-do="clear">${icon('close',16)}Clear</button></div></section>`;
}
const batchFields={grade:'First-period grade',failures:'Previous failures',study:'Weekly study time',id:'Student ID (optional)'};
function setupPanel(table){
  const m=batch.map,training=batch.training;
  const fields=training?{grade:batchFields.grade,failures:batchFields.failures,study:batchFields.study,final:'Final grade (outcome)'}:batchFields;
  const choose=(field,label)=>batchSelect(field,label,[[-1,field==='id'?'Use record number':'Choose column'],...table.headers.map((h,i)=>[i,h+' ('+(i+1)+')'])],m[field]);
  return `<div class="grid file-layout configure"><section class="panel">
    <h2>Match your columns</h2>
    <div class="mapping">${Object.entries(fields).map(([k,l])=>choose(k,l)).join('')}</div>
    <div class="mapping units">
    ${batchSelect('scale','Grade scale',[['20','0–20'],['100','0–100']],m.scale)}
    ${batchSelect('unit','Study time format',[['band','Study bands (1–4)'],['hours','Hours per week']],m.unit)}
    </div>
    <p class="small">${m.scale==='100'?'Scores out of 100 are divided by five and rounded for first grades. Final grades use 50/100 as the pass mark and round down for charts. ':''}Weekly hours use four bands. Band 1 is under 2 hours, 2 is 2 to 5, 3 is over 5 to 10, and 4 is over 10.</p>
    <h3>Preview of matched inputs</h3>
    <div class="scroll"><table class="sample-table"><thead><tr><th>${training?'Record':'Student'}</th><th>Grade</th><th>Failures</th><th>${m.unit==='hours'?'Hours':'Band'}</th>${training?'<th>Final</th>':''}</tr></thead>
    <tbody>${table.records.slice(0,3).map(({num,row})=>`<tr><td>${training?num:safe(row[m.id]||'Record '+num)}</td>${[m.grade,m.failures,m.study,...(training?[m.final]:[])].map(i=>'<td>'+safe(row[i]||'—')+'</td>').join('')}</tr>`).join('')}</tbody></table></div></section>
    <section class="panel settings"><h2>${training?'Train models':'Prediction settings'} · ${safe(subject[batch.course])}</h2>
    ${training?`<p>Fit logistic regression and a decision tree. The models learn to flag final grades below 10 out of 20, or below 50 out of 100.</p>
    <p class="small">Use one row per student and both outcomes. With at least 15 records and 3 of each outcome, separate validation and test sets will be reserved. Otherwise all rows train the models and no accuracy is reported.</p>
    ${batch.sample?'<b>Practice only · Fictional grades</b>':''}
    <button class="btn primary" data-do="train">${icon('spark',19)}Train subject models</button>`:`
    ${batchSelect('model','Prediction model',[['logit','Logistic regression'],['tree','Decision tree']],batch.model)}
    <p>${safe(modelSource(batch.course))}. A pass means a final grade of at least 10 out of 20.</p>
    <button class="btn primary" data-do="run">${icon('spark',19)}Predict performance</button>
    <p class="small">Rows with invalid inputs appear separately for review. Both models are included in the export.</p>
    ${m.final>=0?'<button class="textlink" data-do="train-mode">Final grades found · Train with this file</button>':''}`}
    </section></div>`;
}
function resultsPanel(){
  const rows=batch.rows, n=rows.length, valid=rows.filter(r=>!r.error);
  const count=valid.length, below=valid.filter(r=>r.flag).length, pass=count-below, bad=n-count;
  const visible=rows.filter(r=>batch.filter==='all'||(r.error?'error':r.flag?'below':'pass')===batch.filter);
  const maxPage=Math.max(1,Math.ceil(visible.length/pageSize));
  const start=batch.page*pageSize, end=Math.min(start+pageSize,visible.length);
  const option=(id,label,num)=>`<button data-do="filter" data-filter="${id}" aria-pressed="${batch.filter===id}">${label} (${num})</button>`;
  return `<section class="panel batch-summary">
    <div class="spread"><div><h2>Predicted performance</h2><p class="small">${safe(modelSource(batch.course))} · ${names[batch.model]} · ${count} of ${n} records scored</p></div>
    <div class="file-actions"><button data-do="edit" class="textlink">Edit settings</button><button data-do="download" class="btn primary">${icon('download',18)}Download results</button></div></div>
    ${count?`<div class="outcome-line"><div style="width:${100*pass/n}%" class="blue"></div><div style="width:${100*below/n}%" class="coral"></div><div style="width:${100*bad/n}%" class="grey"></div></div>
    <div class="batch-legend"><span>${dot('blue')}Predicted pass <b>${pass}</b></span><span>${dot('coral')}Predicted below 10 <b>${below}</b></span>${bad?'<span>'+dot('grey')+'Check inputs <b>'+bad+'</b></span>':''}<span class="rate"><b>${pct(pass/count)}</b> predicted pass rate</span></div>`:
    '<p class="upload-error" role="alert">No rows could be scored. Review the issues below, check your column settings or replace the file.</p>'}
    </section>
    <section class="panel batch-table">
    <div class="spread"><h2>Student predictions</h2>
    <div class="segment filters" role="group" aria-label="Filter results">${option('all','All',n)}${option('pass','Pass',pass)}${option('below','Below 10',below)}${bad?option('error','Check inputs',bad):''}</div></div>
    <div class="scroll"><table><thead><tr><th>Record</th><th>Student ID</th><th>Grade / 20</th><th>Failures</th><th>Band</th><th>Pass probability</th><th>Prediction</th></tr></thead>
    <tbody>${visible.slice(start,end).map(r=>`<tr><td>${r.num}</td><td>${safe(r.id||'—')}</td>${r.error?`<td class="row-issue" colspan="5">${safe(r.error)}</td>`:`<td>${r.grade}</td><td>${r.failures}</td><td>${r.band}</td><td><div class="chance"><div class="rail"><i style="width:${r[batch.model]*100}%"></i></div>${pct(r[batch.model])}</div></td><td><span class="result-pill ${r.flag?'low':''}">${r.flag?'Below 10':'Pass'}</span></td>`}</tr>`).join('')||'<tr><td colspan="7">No rows in this group.</td></tr>'}</tbody></table></div>
    <div class="spread pagination"><span>${visible.length?start+1:0}–${end} of ${visible.length} records</span>
      <div class="file-actions"><button class="btn" data-do="previous" ${batch.page===0?'disabled':''}>Previous</button>
      <button class="btn" data-do="next" ${batch.page+1>=maxPage?'disabled':''}>Next</button></div></div>
    <p class="small">Downloads include all records and input issues. Pass rates exclude invalid rows. The estimates are for exploring patterns and should never determine grades or access to a course.</p>
    </section>`;
}
function refreshUpload(){
  if(route()==='upload')render();
}
async function importStudents(file,sample=false){
  if(!file)return;
  const session=++batch.serial;
  batch.sample=sample;batch.success=false;
  batch.busy=true;batch.error='';batch.tables=[];batch.rows=null;refreshUpload();
  try{
    const tables=await StudentData.load(file);
    if(session!==batch.serial)return;
    batch.tables=tables;batch.file=file.name;
    if(!sample&&tables.length===1&&tables[0].records.length===24){
      const example=StudentData.csv(gradedCSV);
      batch.sample=tables[0].records.every(({row},i)=>row.join(',')===example.records[i].row.join(','));
    }
    readTable(0);
  }catch(err){
    if(session===batch.serial)batch.error=err.message||'Could not open this file. Try CSV.';
  }finally{
    if(session===batch.serial){batch.busy=false;refreshUpload();}
  }
}
function bindUpload(){
  const page=$('#batch-page'),input=$('#batch-input'),drop=$('#drop');
  input.onchange=()=>importStudents(input.files[0]);
  if(drop){
    drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')};
    drop.ondragleave=()=>drop.classList.remove('over');
    drop.ondrop=e=>{
      e.preventDefault();
      if(e.dataTransfer.files.length!==1){batch.error='Choose one file at a time.';refreshUpload();return}
      importStudents(e.dataTransfer.files[0]);
    };
  }
  page.onchange=e=>{
    const key=e.target.dataset.batch, v=e.target.value;
    if(!key)return;
    batch.error='';
    if(key==='table')readTable(+v);
    else if(key==='model')batch.model=v;
    else batch.map[key]=['unit','scale'].includes(key)?v:+v;
    refreshUpload();
    $('[data-batch="'+key+'"]')?.focus({preventScroll:true});
  };
  page.onclick=e=>{
    const b=e.target.closest('[data-do]');
    if(!b)return;
    const k=b.dataset.do;
    if(k==='choose')return input.click();
    if(k==='train-mode'||k==='score-mode')return openMode(k==='train-mode');
    if(k==='example')return importStudents(new File([batch.training?gradedCSV:exampleCSV],batch.training?'Fictional grades.csv':'Example class.csv',{type:'text/csv'}),true);
    if(k==='template')return downloadTemplate(batch.training);
    batch.error='';
    if(k==='train'){
      try{
        const fit=StudentData.train(batchTable(),batch.map,batch.sample);
        trained.set(batch.course,fit);
        selectCourse(batch.course);
        Object.assign(batch,{tables:[],file:'',map:{},sample:false,success:true,training:false});
      }catch(err){batch.error=err.message}
    }
    if(k==='download')return saveBatchCSV(StudentData.exportRows(batch.rows,batch.course,batch.model),'GradeLab-'+batch.course+'-'+batch.model+'.csv');
    if(k==='clear'){batch.serial++;batch.tables=[];batch.file='';batch.rows=null;batch.map={};}
    if(k==='edit')batch.rows=null;
    if(k==='run'){
      try{batch.rows=StudentData.score(batchTable(),batch.map,batch.course,batch.model);batch.filter='all';batch.page=0}
      catch(err){batch.error=err.message}
    }
    if(k==='filter'){batch.filter=b.dataset.filter;batch.page=0}
    if(k==='next')batch.page++;
    if(k==='previous')batch.page--;
    refreshUpload();
    if(['next','previous','filter'].includes(k))$('.batch-table')?.scrollIntoView({block:'start'});
    else $('#batch-page')?.scrollIntoView({block:'start'});
  };
}
