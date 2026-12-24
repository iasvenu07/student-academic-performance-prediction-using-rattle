'use strict';

// In-memory state is discarded on clear or reload. No uploads are sent to a server.
const exampleCSV = [
  'student_id,first_grade,past_failures,study_band',
  'S001,12,0,2','S002,7,1,1','S003,10,0,3','S004,9,0,2',
  'S005,8,1,2','S006,14,0,3','S007,6,2,2','S008,11,1,2'
].join('\r\n')+'\r\n';
const batch = {tables:[],index:0,course:'math',model:'logit',map:{},rows:null,page:0,filter:'all',file:'',error:'',busy:false,serial:0};
const safe = value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const batchTable = ()=>batch.tables[batch.index];
const pageSize=12;
function batchSelect(key,label,options,selected){
  return `<label class="map-label"><span>${label}</span><span class="select"><select data-batch="${key}" aria-label="${label}">${options.map(([v,l])=>`<option value="${safe(v)}"${String(selected)===String(v)?' selected':''}>${safe(l)}</option>`).join('')}</select>${icon('chevron',16)}</span></label>`;
}
function readTable(i){
  batch.index=i;
  const table=batchTable();
  const label=(table.name+' '+batch.file).toLowerCase();
  batch.course=/student-por|portuguese/.test(label)?'portuguese':/student-mat|math/.test(label)?'math':state.course;
  batch.model=COURSES[batch.course].selected;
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
    ${title('Upload dataset', 'Predict final outcomes for a class using first-period information.', '<button type="button" class="btn" data-do="template">'+icon('download',18)+'CSV template</button>')}
    <input type="file" id="batch-input" accept=".csv,.tsv,.txt,.xlsx,.zip" hidden>
    ${batchNotice()}
    ${batch.busy?'<div class="panel loading" role="status">Reading the file in this browser…</div>':
      !table?startPanel():filePanel(table)+(batch.rows?resultsPanel():setupPanel(table))}
    <div class="local-note">${icon('shield',19)}<span>Files stay in this browser tab. Clear the dataset or reload the page to remove it.</span></div>
  </div>`;
}
function startPanel(){
  return `<div class="grid file-layout"><section class="panel file-card">
    <div class="drop" id="drop">
      <span class="upload-emblem">${icon('upload',34)}</span>
      <h2>Drop your dataset here</h2>
      <p>CSV, TSV, Excel (.xlsx) or the original UCI ZIP</p><div class="small">Up to 10 MB and 10,000 students</div>
      <button class="btn primary" data-do="choose">${icon('file',18)}Choose file</button>
    </div>
    <div class="example">No file handy? <button class="textlink" data-do="example">Try sample data</button></div>
    </section>
    <aside class="panel requirements">
      <h2>What to include</h2><p>Use one row per student with a header row. You can match your own column names.</p>
      <div class="field-note"><span class="badge sky">${icon('cap',22)}</span><div><b>First-period grade</b><p>0–20 or a score out of 100</p><code>first_grade</code> or <code>G1</code></div></div>
      <div class="field-note"><span class="badge peach">${icon('reset',21)}</span><div><b>Previous class failures</b><p>A whole number from 0 to 3</p><code>past_failures</code> or <code>failures</code></div></div>
      <div class="field-note"><span class="badge lilac">${icon('book',21)}</span><div><b>Weekly study time</b><p>Study band 1–4 or hours per week</p><code>study_band</code> or <code>studytime</code></div></div>
      <p class="small">Student ID is optional. Excel imports use the first worksheet. Final grades are never inputs.</p>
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
  const m=batch.map;
  const choose=(field,label)=>batchSelect(field,label,[[-1,field==='id'?'Use record number':'Choose column'],...table.headers.map((h,i)=>[i,h+' ('+(i+1)+')'])],m[field]);
  return `<div class="grid file-layout configure"><section class="panel">
    <h2>Match your columns</h2>
    <div class="mapping">${Object.entries(batchFields).map(([k,l])=>choose(k,l)).join('')}</div>
    <div class="mapping units">
    ${batchSelect('scale','Grade scale',[['20','0–20'],['100','0–100']],m.scale)}
    ${batchSelect('unit','Study time format',[['band','Study bands (1–4)'],['hours','Hours per week']],m.unit)}
    </div>
    <p class="small">${m.scale==='100'?'Scores out of 100 are divided by five and rounded to the nearest whole grade. ':''}Weekly hours use four bands. Band 1 is under 2 hours, 2 is 2 to 5, 3 is over 5 to 10, and 4 is over 10.</p>
    <h3>Preview of matched inputs</h3>
    <div class="scroll"><table class="sample-table"><thead><tr><th>Student</th><th>Grade</th><th>Failures</th><th>${m.unit==='hours'?'Hours':'Band'}</th></tr></thead>
    <tbody>${table.records.slice(0,3).map(({num,row})=>`<tr><td>${safe(row[m.id]||'Record '+num)}</td>${[m.grade,m.failures,m.study].map(i=>'<td>'+safe(row[i]||'—')+'</td>').join('')}</tr>`).join('')}</tbody></table></div></section>
    <section class="panel settings"><h2>Prediction settings</h2>
    ${batchSelect('course','Course',Object.entries(subject),batch.course)}
    ${batchSelect('model','Prediction model',[['logit','Logistic regression'],['tree','Decision tree']],batch.model)}
    <p>The selected model predicts a pass for a final grade of at least 10 out of 20. You can compare both models in the exported file.</p>
    <button class="btn primary" data-do="run">${icon('spark',19)}Predict performance</button>
    <p class="small">The existing GradeLab models score each valid row. Rows with missing or invalid inputs appear separately for review.</p>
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
    <div class="spread"><div><h2>Predicted performance</h2><p class="small">${subject[batch.course]} · ${names[batch.model]} · ${count} of ${n} records scored</p></div>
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
async function importStudents(file){
  if(!file)return;
  const session=++batch.serial;
  batch.busy=true;batch.error='';batch.tables=[];batch.rows=null;refreshUpload();
  try{
    const tables=await StudentData.load(file);
    if(session!==batch.serial)return;
    batch.tables=tables;batch.file=file.name;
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
    else if(key==='course'){batch.course=v;batch.model=COURSES[v].selected;}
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
    if(k==='example')return importStudents(new File([exampleCSV],'Example class.csv',{type:'text/csv'}));
    if(k==='template')return saveBatchCSV(exampleCSV,'GradeLab-template.csv');
    if(k==='download')return saveBatchCSV(StudentData.exportRows(batch.rows,batch.course,batch.model),'GradeLab-'+batch.course+'-'+batch.model+'.csv');
    batch.error='';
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
