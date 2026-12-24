'use strict';

// Readers for local delimited files, the original UCI archive and XLSX.
// The input never leaves this tab. Never execute workbook formulas or links.
const StudentData = (() => {
  const utf8=new TextDecoder();
  const limit=10*1024*1024;
  function fail(message){throw new Error(message)}
  function decode(bytes){
    if(bytes[0]===255&&bytes[1]===254)return new TextDecoder('utf-16le').decode(bytes);
    if(bytes[0]===254&&bytes[1]===255)return new TextDecoder('utf-16be').decode(bytes);
    try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes)}
    catch{return new TextDecoder('windows-1252').decode(bytes)}
  }
  function columnName(s){return String(s).trim().toLowerCase().replace(/[^a-z0-9]/g,'')}
  function prepare(rows){
    const index=rows.findIndex(r=>r.some(v=>String(v).trim()));
    if(index<0)fail('This file is empty. Add column names and at least one student.');
    const first=rows[index];
    const headers=Array.from(first,(v,i)=>String(v??'').trim()||'Column '+(i+1));
    if(headers.length<3)fail('At least three columns are needed. Check your delimiter or download the CSV template.');
    if(headers.length>128)fail('Use a file with 128 columns or fewer.');
    if(headers.some(x=>x.length>120))fail('Use a header row with short column names.');
    const records=[];
    for(let i=index+1;i<rows.length;i++){
      const row=Array.from(rows[i],v=>String(v??'').trim());
      if(row.some(Boolean))records.push({row,num:rows[i].recordNumber??i+1});
    }
    if(!records.length)fail('The file contains column names but no students.');
    if(records.length>10000)fail('Please split this dataset into files of up to 10,000 students.');
    return {headers,records};
  }
  function csv(text){
    let str=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
    if(str.includes('\u0000'))fail('Could not read the text. Save the sheet as UTF-8 CSV and try again.');
    const prefix=str.match(/^sep=([,;\t])\s*\n/i);
    if(prefix)str=str.slice(prefix[0].length);
    const head=(str.trimStart().split('\n',1)[0]||'').replace(/"(?:[^"]|"")*"/g,'');
    const delim=prefix?.[1]||[',',';','\t'].sort((a,b)=>head.split(b).length-head.split(a).length)[0];
    const rows=[];
    let row=[], value='', quoted=false, ended=false, cells=0;
    for(let i=0;i<=str.length;i++){
      const ch=i===str.length?'\n':str[i];
      if(quoted){
        if(ch==='"'){
          if(str[i+1]==='"'){value+='"';i++}
          else{quoted=false;ended=true}
        }else value+=ch;
      }else if(ch===delim||ch==='\n'){
        row.push(value.trim());
        value='';ended=false;
        if(++cells>600000 || row.length>128 || rows.length>15000)fail('This file is too large. Try a smaller set of rows and columns.');
        if(ch==='\n'){rows.push(row);row=[]}
      }else if(ch==='"'&&!value.trim()&&!ended){quoted=true;value=''}
      else if(ended && !/\s/.test(ch)){fail('Check the quotes in record '+(rows.length+1)+'.')}
      else value+=ch;
      if(value.length>32768)fail('A cell is too long. Check the delimiter and quotation marks.');
    }
    if(quoted)fail('An opening quote is missing its closing quote. Check the CSV and try again.');
    return prepare(rows);
  }
  // Read only requested entries in memory, with limits before and during expansion.
  function zip(bytes){
    const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    const u16=n=>view.getUint16(n,true), u32=n=>view.getUint32(n,true);
    let p=bytes.length-22;
    while(p>=Math.max(0,bytes.length-65557)&&u32(p)!==0x06054b50)p--;
    if(p<Math.max(0,bytes.length-65557))fail('Invalid ZIP or workbook. Please export your data as CSV.');
    const count=u16(p+10),entries=new Map();
    if(count>2048)fail('This archive contains too many files. Pick a CSV directly.');
    let pos=u32(p+16);
    for(let i=0;i<count;i++){
      if(pos+46>bytes.length||u32(pos)!==0x02014b50)fail('This archive is incomplete.');
      const ln=u16(pos+28);
      const name=utf8.decode(bytes.subarray(pos+46,pos+46+ln)).replaceAll('\\','/');
      entries.set(name,{flags:u16(pos+8),method:u16(pos+10),packed:u32(pos+20),size:u32(pos+24),start:u32(pos+42)});
      pos+=46+ln+u16(pos+30)+u16(pos+32);
    }
    let total=0;
    async function read(name){
      const e=entries.get(name);
      if(!e)fail('Required workbook data is missing. Try saving it as CSV.');
      if(e.flags&1)fail('Password-protected files cannot be read. Use an unencrypted CSV.');
      if(e.size>16*1024*1024 || (total+=e.size)>32*1024*1024)fail('The expanded file is too large. Use a smaller CSV.');
      if(e.start+30>bytes.length||u32(e.start)!==0x04034b50)fail('This archive is damaged.');
      const offset=e.start+30+u16(e.start+26)+u16(e.start+28);
      if(offset+e.packed>bytes.length)fail('This archive is truncated.');
      const input=bytes.subarray(offset,offset+e.packed);
      if(e.method===0&&input.length===e.size)return input;
      if(e.method!==8||typeof DecompressionStream==='undefined')fail('Use a recent browser or extract and select the CSV directly.');
      const output=new Uint8Array(e.size);
      let n=0;
      try{
        const reader=new Blob([input]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
        while(true){
          const {value,done}=await reader.read();
          if(done)break;
          if(n+value.length>output.length){await reader.cancel();throw new Error()}
          output.set(value,n);n+=value.length;
        }
        if(n!==e.size)throw new Error();
      }catch{fail('Could not unpack the archive. Extract it first and choose a CSV.')}
      return output;
    }
    return {names:[...entries.keys()],read};
  }
  function xml(bytes){
    const text=utf8.decode(bytes);
    if(/<!DOCTYPE|<!ENTITY/i.test(text))fail('Unsupported workbook structure. Use CSV instead.');
    const doc=new DOMParser().parseFromString(text,'application/xml');
    if(doc.getElementsByTagName('parsererror').length)fail('Invalid Excel data. Save as .xlsx or CSV.');
    return doc;
  }
  const tags=(parent,name)=>Array.from(parent.getElementsByTagNameNS('*',name));
  const content=el=>tags(el,'t').map(v=>v.textContent).join('');
  async function workbook(archive){
    const book=xml(await archive.read('xl/workbook.xml'));
    const sheet=tags(book,'sheet')[0];
    if(!sheet)fail('There are no worksheets in this workbook.');
    const rel=xml(await archive.read('xl/_rels/workbook.xml.rels'));
    const rid=sheet.getAttribute('r:id')||[...sheet.attributes].find(a=>a.localName==='id')?.value;
    const target=tags(rel,'Relationship').find(r=>r.getAttribute('Id')===rid)?.getAttribute('Target')||'';
    const path=target.startsWith('/')?target.slice(1):'xl/'+target.replace(/^\.\//,'');
    if(!/^xl\/worksheets\/[^/]+\.xml$/i.test(path))fail('Export the first worksheet to CSV to read this file.');
    const strings=archive.names.includes('xl/sharedStrings.xml')?tags(xml(await archive.read('xl/sharedStrings.xml')),'si').map(content):[];
    const doc=xml(await archive.read(path));
    const rows=[];
    for(const row of tags(doc,'row')){
      const record=[];
      record.recordNumber=Number(row.getAttribute('r'))||rows.length+1;
      for(const cell of tags(row,'c')){
        const letters=cell.getAttribute('r')?.match(/^[A-Z]+/)?.[0];
        const column=letters?[...letters].reduce((v,ch)=>v*26+ch.charCodeAt(0)-64,0)-1:record.length;
        const type=cell.getAttribute('t');
        const raw=tags(cell,'v')[0]?.textContent??'';
        const v=type==='s'&&raw!==''?(strings[Number(raw)]??''):type==='inlineStr'?content(cell):raw;
        if(!v.trim())continue;
        if(column>127)fail('Use a sheet with at most 128 columns.');
        record[column]=v;
      }
      if(record.length)rows.push(record);
      if(rows.length>10001)fail('Choose a worksheet with up to 10,000 students.');
    }
    return {name:sheet.getAttribute('name'),...prepare(rows)};
  }
  async function load(file){
    if(file.size>limit)fail('The file is over 10 MB. Choose a smaller file.');
    if(!file.size)fail('This file is empty. Add one student per row.');
    const bytes=new Uint8Array(await file.arrayBuffer());
    if(/\.(csv|tsv|txt)$/i.test(file.name))return [{name:file.name,...csv(decode(bytes))}];
    if(!/\.(zip|xlsx)$/i.test(file.name))fail('Choose a CSV, TSV, XLSX or the original UCI ZIP.');
    let archive=zip(bytes);
    if(/\.xlsx$/i.test(file.name))return [await workbook(archive)];
    const nested=archive.names.find(f=>/(^|\/)student\.zip$/i.test(f));
    if(nested)archive=zip(await archive.read(nested));
    const files=archive.names.filter(f=>/(^|\/)student-(mat|por)\.csv$/i.test(f)).sort();
    if(!files.length || files.length>2)fail('Select the UCI Student Performance ZIP or choose a single CSV directly.');
    const tables=[];
    for(const f of files)tables.push({name:f.split('/').pop(),...csv(decode(await archive.read(f)))});
    return tables;
  }
  function detect(headers){
    const keys=headers.map(columnName);
    const find=aliases=>aliases.map(k=>keys.indexOf(k)).find(i=>i>=0)??-1;
    const study=find(['studyband','studytime','studytimeband','studyhours','weeklystudyhours','hoursstudied','studyhoursperweek','weeklystudytime','studytimehours','hoursperweek']);
    return {
      id:find(['studentid','rollnumber','rollno','registrationnumber','id','studentname','name','student']),
      grade:find(['firstgrade','g1','firstperiodgrade','firsttermgrade','firstperiod','grade1','firstterm','firstperiodscore','firsttermmarks','firstmarks']),
      failures:find(['pastfailures','failures','previousfailures','priorfailures','previousclassfailures','pastclassfailures','failedclasses']),
      final:find(['finalgrade','g3','finalscore','finalmarks','finalexamgrade','finalexam','grade3','final','finalmark','finalresult']),
      study,unit:keys[study]?.includes('hour')?'hours':'band',scale:'20'
    };
  }
  function parseRecords(table,map,training=false){
    const required=[map.grade,map.failures,map.study];
    if(required.some(i=>i<0))fail('Choose a column for the first grade, previous failures and study time.');
    if(training&&!(map.final>=0))fail('Choose a final grade column such as final_grade or G3.');
    if(!training&&required.includes(detect(table.headers).final))fail('Final grades cannot be used as predictors. Choose a different column.');
    const indices=[...required,...(training?[map.final]:map.id>=0?[map.id]:[])];
    if(new Set(indices).size!==indices.length)fail('Choose a different column for each field.');
    const number=val=>/^\d+(?:[.,]\d+)?$/.test(val||'')?Number(val.replace(',','.')):NaN;
    return table.records.map(({row,num})=>{
      const id=map.id>=0?(row[map.id]||''):'';
      const rawGrade=number(row[map.grade]), failures=number(row[map.failures]), rawStudy=number(row[map.study]);
      const hours=map.unit==='hours', percent=map.scale==='100';
      const grade=percent?Math.round(rawGrade/5):rawGrade;
      const band=hours?(rawStudy<2?1:rawStudy<=5?2:rawStudy<=10?3:4):rawStudy;
      const errors=[];
      if(row.length>table.headers.length)errors.push('Extra columns');
      if(!Number.isFinite(rawGrade)||rawGrade>Number(map.scale)||!Number.isInteger(grade))errors.push(percent?'Grade must be 0–100':'Grade must be a whole number from 0–20');
      if(!Number.isInteger(failures)||failures>3)errors.push('Failures must be 0, 1, 2 or 3');
      if(!Number.isFinite(rawStudy)||(hours?rawStudy>168:!Number.isInteger(band)||band<1||band>4))errors.push(hours?'Weekly hours must be 0–168':'Study band must be 1–4');
      const result={num,id,grade,failures,band};
      if(training){
        const final=number(row[map.final]);
        if(!Number.isFinite(final)||final>Number(map.scale)||(!percent&&!Number.isInteger(final)))
          errors.push(percent?'Final grade must be 0–100':'Final grade must be a whole number from 0–20');
        // Preserve the 50/100 threshold even for a score of 49/100.
        result.final=percent?Math.floor(final/5):final;
      }
      return errors.length?{...result,error:errors.join(' · ')}:result;
    });
  }
  function train(table,map,sample=false){
    const records=parseRecords(table,map,true);
    const bad=records.filter(r=>r.error);
    if(bad.length)fail('Check '+bad.length+' record(s) before training. '+bad.slice(0,3).map(r=>'Row '+r.num+' – '+r.error).join('. '));
    return fitSubject(records,sample);
  }
  function score(table,map,course,model){
    return parseRecords(table,map).map(result=>{
      if(result.error)return result;
      const {grade,failures,band}=result;
      const p=predict(course,grade,failures,band);
      return {...result,logit:1-p.logit,tree:1-p.tree,flag:p[model]>0.5};
    });
  }
  function csvCell(value){
    let s=String(value??'');
    if(/^[\s\u0000-\u001f]*[=+\-@\uFF1D\uFF0B\uFF0D\uFF20]/.test(s))s="'"+s;
    return '"'+s.replaceAll('"','""')+'"';
  }
  function exportRows(rows,course,model){
    const source=modelSource(course);
    const head=['record','student_id','course','first_grade','past_failures','study_band','model','prediction','pass_probability','logistic_pass_probability','tree_pass_probability','error','subject','model_source'];
    return [head.join(','),...rows.map(r=>[r.num,r.id,course,...(r.error?['','','']:[r.grade,r.failures,r.band]),model,
      r.error?'':r.flag?'Under10':'Pass',...[model,'logit','tree'].map(k=>r.error?'':r[k].toFixed(8)),r.error||'',subject[course],source].map(csvCell).join(','))].join('\r\n');
  }
  return {load,csv,detect,score,exportRows,train,csvCell};
})();
