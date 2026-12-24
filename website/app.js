'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const pct = v => v == null ? 'N/A' : (100*v).toFixed(1)+'%';
const sum = values => values.reduce((s,v)=>s+v,0);
const names = {logit:'Logistic regression',tree:'Decision tree',grade_rule:'Grade below 10',always_pass:'Always pass'};
const methods = ['logit','tree','grade_rule','always_pass'];
const state = {course:'math', chart:'line', series:['G1','G3'], metric:'accuracy', part:'test',model:'logit',grade:9,failures:0,band:2};
const current = () => profile(state.course);
const route = () => ['predictor','models','guide','upload'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'overview';
const icons = {
  upload:'<path d="M12 16V3m-5 5 5-5 5 5M3 16v3a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3"/>',
  shield:'<path d="M12 2 3.5 5v6c0 6 5 9 8.5 11 3.5-2 8.5-5 8.5-11V5ZM8.6 11.5l2.5 2.5 4.5-5"/>',
  code:'<path d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16"/>',
  people:'<circle cx="9" cy="8" r="3.6"/><path d="M2 20v-1.8c0-3 3-4.4 7-4.4s7 1.4 7 4.4V20m1-6q5 .6 5 5M16 4.8a3.5 3.5 0 0 1 0 6.4"/>',
  book:'<path d="M2 5q5-2 10 1 5-3 10-1v14q-5-2-10 1-5-3-10-1Zm10 1v14"/>',
  calc:'<rect x="4" y="2" width="16" height="20" rx="3"/><path d="M8 7h8M8 12h.1m3.9 0h.1m3.9 0h.1M8 16.5h.1m3.9 0h.1m3.9 0h.1"/>',
  target:'<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="1.3"/>',
  alert:'<path d="M10.3 4a2 2 0 0 1 3.4 0l8.4 14.3a1.9 1.9 0 0 1-1.7 2.7H3.6A1.9 1.9 0 0 1 2 18.3ZM12 9v4m0 3.6v.1"/>',
  cap:'<path d="m2 9 10-5 10 5-10 5Zm3 2v5q7 5 14 0v-5m3-2v7"/>',
  line:'<path d="M3 3v17h18M6 14l5-5 4 3 6-7"/>',
  bar:'<path d="M3 3v17h18M8 16v-5m5 5V5m5 11V8"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.2"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M3 16v3a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  reset:'<path d="M4 10a8 8 0 1 1 1 7m-1-7V4m0 6h6"/>',
  spark:'<path d="M10 4q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9Zm9-2v6m-3-3h6"/>',
  file:'<path d="M14 2H5v20h14V7Zm0 0v5h5M9 12h6m-6 4h6"/>',
  chevron:'<path d="m6 9 6 6 6-6"/>',
  check:'<path d="m4 12 5 5 11-11"/>'
};
const icon = (name,size=20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" aria-hidden="true">${icons[name]}</svg>`;
$$('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon));
const btn = (key,val,label,active,tip='') => `<button data-action="${key}" data-value="${val}" aria-pressed="${active}"${tip ? ' title="'+tip+'" aria-label="'+tip+'"' : ''}>${label}</button>`;
function courses(){
  const options=Object.entries(subject).map(([id,name])=>`<option value="${id}" ${state.course===id?'selected':''}>${safe(name)}</option>`).join('');
  return `<label class="subject-pick"><span>Subject</span><span class="select"><select aria-label="Subject" data-subject="pick">${options}<option value="new">+ Custom subject…</option></select>${icon('chevron',17)}</span></label>`;
}
function sourceNote(){
  const c=state.course, fit=trained.get(c), name=safe(subject[c]);
  if(fit){
    const [n,v,t]=fit.sizes;
    return `<section class="subject-note ${fit.sample?'practice':'fitted'}"><span class="badge sea">${icon('check',20)}</span>
      <div><b>${name} · ${fit.sample?'Practice models from fictional grades':'Subject models trained in this tab'}</b>
      <p>${n} training records${t?' · '+v+' validation · '+t+' test. Small samples can give unstable estimates.':'. No independent evaluation. Use at least 15 rows with 3 or more of each outcome for a test split.'} Reloading removes local models.</p></div>
      <button class="textlink" data-action="forget">Remove models</button></section>`;
  }
  if(COURSES[c])return '';
  return `<section class="subject-note proxy"><span class="badge peach">${icon('info',21)}</span>
    <div><b>${name} · Proxy estimate</b><p>Using the UCI ${subject[reference(c)]} models. These estimates have not been validated for ${name}.</p></div>
    <label class="reference"><span>Reference subject</span><span class="select"><select data-subject="reference" aria-label="Reference subject">${['math','portuguese'].map(id=>'<option value="'+id+'" '+(reference(c)===id?'selected':'')+'>'+subject[id]+'</option>').join('')}</select>${icon('chevron',16)}</span></label>
    ${route()==='predictor'?'<button class="textlink" data-action="training">Train with grades</button>':''}</section>`;
}
function subjectStart(){
  const name=safe(subject[state.course]);
  return sourceNote()+`<div class="grid paired subject-start">
    <section class="panel"><span class="badge sky">${icon('spark',25)}</span><h2>Estimate a result</h2>
    <p>Try one student or score a class in ${name}. The predictions use the reference subject you choose above.</p>
    <div class="subject-buttons"><a class="btn primary" href="#predictor">Open predictor</a><button class="btn" data-action="score-class">Predict a class</button></div></section>
    <section class="panel"><span class="badge lilac">${icon('book',25)}</span><h2>Train ${name} models</h2>
    <p>Upload historical first grades, failures, study time and final grades for this subject. Your data will supply the charts and model comparisons.</p>
    <div class="subject-buttons"><button class="btn primary" data-action="training">Train with grades</button><button class="textlink" data-action="graded-template">Graded CSV template</button></div></section>
  </div>`;
}
function localGuide(){
  const name=safe(subject[state.course]);
  const steps=[
    ['Prepare one subject','Use one row per student. Include first_grade (0–20), past_failures (0–3), study_band (1–4) and final_grade (0–20). For a 100-point scale, select that option in the upload settings.'],
    ['Train in GradeLab','Select Train with grades and check the four columns. Include both pass and below-threshold examples. GradeLab fits regularized logistic regression and a decision tree up to three splits deep in your browser.'],
    ['Check the evaluation','With 15 or more records and at least three of each outcome, GradeLab separates the outcomes and shuffles each group with seed 42. Approximately 60% train the models, 20% select a model by validation F1 and 20% test it. Smaller classes use all rows for training only.'],
    ['Predict for new students','Use the predictor or choose Predict a class and upload a different class without final grades. Use the estimates for exploration. A new school, class or year may behave differently.'],
    ['Explore the same task in Rattle','Prepare an outcome column from the final grade using Pass for 10 or above and Under10 otherwise. Keep the three numeric predictors, exclude final grades and identifiers, and compare Traditional Tree and Linear Logit in Rattle. Its fitting methods and partitions differ from the browser models.']
  ];
  return title('Rattle guide','Using historical grades for '+name+'.',courses())+`<section class="panel steps wide">${steps.map(([t,s],i)=>`<div class="step"><span>${i+1}</span><div><h2>${t}</h2><p>${s}</p></div></div>`).join('')}
    <div class="subject-buttons"><button class="btn primary" data-action="training">Train with grades</button><button class="textlink" data-action="graded-template">Graded CSV template</button></div></section>`;
}
const pick = (key,choices,label) => `<label class="select"><select aria-label="${label}" data-choice="${key}">${Object.entries(choices).map(([val,t])=>`<option value="${val}" ${state[key]===val?'selected':''}>${t}</option>`).join('')}</select>${icon('chevron',16)}</label>`;
const title = (t,s,controls='') => `<div class="spread heading"><div><h1>${t}</h1><p>${s}</p></div>${controls}</div>`;
const panelTitle = (t,extra='')=> `<div class="spread panelTitle"><h2>${t}</h2>${extra}</div>`;
const stat = (symbol,color,label,value,unit='',hint='') => `<div class="panel stat"><span class="badge ${color}">${icon(symbol,25)}</span><div><div class="label">${label}${hint?` <button class="hint" aria-label="${hint}">${icon('info',15)}<span role="tooltip">${hint}</span></button>`:''}</div><strong>${value}</strong>${unit?` <span class="unit">${unit}</span>`:''}</div></div>`;
const dot = (c) => `<i class="dot ${c}"></i>`;
const outcomeLegend = (c,name,n,total) => `<div class="legend-row"><span>${dot(c)}${name}</span><b>${n}</b><span>${pct(n/total)}</span></div>`;
function ring(rate,caption,style='') {
  const f=100*rate;
  const gap=Math.min(0.93,f/2,(100-f)/2);
  return `<div class="ring ${style}"><svg viewBox="0 0 120 120" aria-hidden="true"><g fill="none" stroke-width="14" transform="rotate(-90 60 60)">
    <circle cx="60" cy="60" r="51" pathLength="100" class="a" stroke-dashoffset="${-gap/2}" stroke-dasharray="${f-gap} 100"/>
    <circle cx="60" cy="60" r="51" pathLength="100" class="b" stroke-dashoffset="${-f-gap/2}" stroke-dasharray="${100-f-gap} 100"/>
    </g></svg><div><strong>${pct(rate)}</strong><span>${caption}</span></div></div>`;
}
const seriesName = {G1:'First period',G2:'Second period',G3:'Final grade'};
const seriesColor={G1:'mint',G2:'purple',G3:'blue'};
function overview() {
  const hero=`<section class="hero"><div><h1>Student performance prediction</h1>
    <p>Explore grades, predict outcomes or train models with your own class data.</p>
    ${courses()}</div><img class="art" alt="" src="study.svg"></section>`;
  const d=current();
  if(!d)return hero+subjectStart();
  const g=d.scores.G3, total=sum(g), under=sum(g.slice(0,10));
  const average=sum(g.map((n,i)=>n*i))/total, best=d.metrics?.test[d.selected];
  return hero+sourceNote()+`
    <section class="stats" aria-label="Course summary">
      ${stat('people','sky','Total students',total)}
      ${stat('cap','lilac','Average final grade',average.toFixed(2),'/ 20')}
      ${stat('alert','peach','Below pass mark',under,'','Final grade below 10 out of 20.')}
      ${!best?stat('target','sea','Test accuracy','N/A'):stat('target','sea','Model accuracy',pct(evaluate(best).accuracy),'',names[d.selected]+' classified '+(best.tn+best.tp)+' of '+best.n+' test records correctly.')}
    </section>
    <div class="grid overview-grid">
    <section class="panel graph">${panelTitle('Grade distribution',`<div class="segment chart-switch" role="group" aria-label="Chart type">${['line','bar'].map(k=>btn('chart',k,icon(k,18),state.chart===k,k==='line'?'Line chart':'Bar chart')).join('')}</div>`)}
      <div class="legend" aria-label="Visible grade series">${Object.keys(d.scores).map(k=>btn('series',k,dot(seriesColor[k])+seriesName[k],state.series.includes(k))).join('')}</div>
      <div class="chart-wrap"><div id="chart" tabindex="0" role="slider" aria-label="Grade frequency. Use left and right keys to explore grades." aria-valuemin="0" aria-valuemax="20" aria-valuenow="10"></div><div class="tip" role="tooltip" hidden></div></div>
      <div class="chart-caption">Grade out of 20</div>
    </section>
    <section class="panel outcomes">${panelTitle('Final outcomes')}
      <div class="donut-body">${ring(1-under/total,'Pass rate')}<div class="breakdown">
        ${outcomeLegend('blue','Passed',total-under,total)}${outcomeLegend('coral','Below 10',under,total)}
      </div></div>
    </section></div>
    <div class="grid lower">
      <section class="panel">${panelTitle('Model performance','<a class="textlink" href="#models">Compare models</a>')}
        ${best?'<p class="small">Test accuracy on '+best.n+' records</p>'+rankings('accuracy','test'):'<p>More graded records are needed to estimate performance on unseen students.</p>'}
      </section>
      <section class="panel">${panelTitle('First grade and final outcome')}
        <p class="small">Share finishing below 10 by first-period grade</p>
        <div class="bands">${d.bands.map(([n,b],i)=>bar(['0–7','8–9','10','11–12','13–20'][i],n?b/n:null,'warm',b+' of '+n)).join('')}</div>
      </section></div>
    <section class="panel callout"><span class="badge sky">${icon('spark',26)}</span><div><h2>Try a prediction</h2><p>See how a first grade, past failures and weekly study time affect both models.</p></div><a class="btn primary" href="#predictor">Open predictor</a></section>`;
}
function bar(label,value,color='',count=''){
  return `<div class="barrow ${color}"><span>${label}</span><div class="rail"><i style="width:${(value||0)*100}%"></i></div>${count?'<span class="bar-count">'+count+'</span>':''}<b>${pct(value)}</b></div>`;
}
function rankings(metric,part){
  return `<div class="ranking">${methods.map(k=>bar(names[k],evaluate(current().metrics[part][k])[metric],['logit','tree'].includes(k)?'':'muted')).join('')}</div>`;
}

// Draw each series at its actual grade, with horizontal tangents at local extrema.
let gradeCursor=10;
function drawChart(){
  const chart=$('#chart');
  if(!chart) return;
  const w=chart.clientWidth, h=chart.clientHeight;
  if(!w || !h) return;
  const scores=current().scores, visible=Object.keys(scores).filter(k=>state.series.includes(k));
  const max=Math.max(...visible.flatMap(k=>scores[k]));
  const step=max<=16?Math.max(1,Math.ceil(max/4)):Math.ceil(max/20)*5, top=step*4;
  const pad=55, plotW=w-pad-17, bottom=h-27;
  const x=i=>pad+plotW*i/20, y=v=>bottom-(bottom-13)*v/top;
  const colors={G1:'#0DB799',G2:'#9460E8',G3:'#2D64F3'};
  const labels=Array.from({length:21},(_,i)=>i), stride=w<395?4:2;
  const grid=Array.from({length:5},(_,i)=>`<path d="M${pad-9} ${y(i*step)}H${w-5}" stroke="#DDE4F0" stroke-dasharray="${i?'4 5':'none'}"/><text x="${pad-15}" y="${y(i*step)+4}" text-anchor="end">${i*step}</text>`).join('');
  const axis=labels.filter(i=>i%stride===0).map(i=>`<text x="${x(i)}" y="${h-4}" text-anchor="middle">${i}</text>`).join('');
  const curves=visible.map((key,s)=>{
    const col=colors[key], v=scores[key];
    if(state.chart==='bar') {
      const bw=Math.min(20,plotW/21*.83)/visible.length;
      return labels.map(i=>`<rect x="${x(i)+bw*(s-visible.length/2)}" y="${y(v[i])}" width="${bw*.91}" height="${bottom-y(v[i])}" rx="${Math.min(2,bw*.22)}" fill="${col}"/>`).join('');
    }
    let path='M'+x(0)+' '+y(v[0]);
    for(let i=1;i<21;i++){
      let mid=(x(i-1)+x(i))/2;
      path+=' C'+mid+' '+y(v[i-1])+' '+mid+' '+y(v[i])+' '+x(i)+' '+y(v[i]);
    }
    return `<defs><linearGradient id="c${s}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${col}" stop-opacity=".21"/><stop offset="1" stop-color="${col}" stop-opacity=".015"/></linearGradient></defs>
      <path d="${path} V${bottom}H${pad}Z" fill="url(#c${s})"/>
      <path d="${path}" fill="none" stroke="${col}" stroke-width="2.8" stroke-linecap="round"/>
      ${labels.map(i=>`<circle cx="${x(i)}" cy="${y(v[i])}" r="${w>450?3:2}" fill="white" stroke="${col}" stroke-width="1.9"/>`).join('')}`;
  }).join('');
  chart.innerHTML=`<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><text transform="translate(10 ${bottom/2+6}) rotate(-90)" text-anchor="middle">Students</text>${grid}${axis}${curves}<g id="pointer"></g></svg>`;
  const tip=$('.tip');
  function show(i,open=true){
    gradeCursor=Math.min(20,Math.max(0,i));
    const grade=gradeCursor, label='Grade '+grade;
    const desc=visible.map(k=>seriesName[k]+' '+scores[k][grade]+' students').join(', ');
    chart.setAttribute('aria-valuenow',grade);
    chart.setAttribute('aria-valuetext',label+', '+desc);
    if(!open) return;
    $('#pointer').innerHTML=`<path d="M${x(grade)} 5V${bottom}" stroke="#8F9EB7" stroke-dasharray="3 3"/>`+visible.map(k=>`<circle cx="${x(grade)}" cy="${y(scores[k][grade])}" r="5" stroke="white" stroke-width="2" fill="${colors[k]}"/>`).join('');
    tip.innerHTML='<b>'+label+' · Students</b>'+visible.map(k=>`<div>${dot(seriesColor[k])}${seriesName[k]}<b>${scores[k][grade]}</b></div>`).join('');
    tip.hidden=false;
    const left=x(grade)+tip.offsetWidth+20>w ? x(grade)-tip.offsetWidth-12:x(grade)+12;
    tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,left))+'px';
  }
  const hide=()=>{ tip.hidden=true;$('#pointer').innerHTML=''; };
  const pointer=e=>show(Math.round((e.clientX-chart.getBoundingClientRect().left-pad)/plotW*20));
  chart.onpointermove=pointer;
  chart.onpointerdown=pointer;
  chart.onpointerleave=hide;
  chart.onfocus=()=>show(gradeCursor);
  chart.onblur=hide;
  chart.onkeydown=e=>{
    const move={ArrowLeft:gradeCursor-1,ArrowRight:gradeCursor+1,Home:0,End:20};
    if(e.key in move){ e.preventDefault(); show(move[e.key]); }
    else if(e.key==='Escape') hide();
  };
  show(gradeCursor,false);
}

function predictor(){
  const options=['Under 2 hours','2 to 5 hours','5 to 10 hours','Over 10 hours'];
  return title('Student predictor','Try an example and compare both fitted models.',courses())+sourceNote()+`
  <div class="grid paired">
    <section class="panel controls">
      ${panelTitle('Student inputs','<button class="textlink" data-action="reset">'+icon('reset',17)+'Reset</button>')}
      <div class="spread"><label for="grade">First-period grade</label><output for="grade" id="gradeValue">${state.grade} / 20</output></div>
      <input type="range" id="grade" min="0" max="20" step="1" value="${state.grade}">
      <div class="spread ends"><span>0</span><span>20</span></div>
      <fieldset><legend>Previous class failures</legend><div class="choices">${[0,1,2,3].map(i=>btn('failures',i,i===0?'None':i,i===state.failures)).join('')}</div></fieldset>
      <fieldset><legend>Weekly study time</legend><div class="choices pairs">${options.map((t,i)=>btn('band',i+1,t,state.band===i+1)).join('')}</div></fieldset>
      <p class="small">Predictions update as you change the inputs. Your entries stay in this browser.</p>
    </section>
    <section class="panel output">${panelTitle(current()?'Predicted outcome':'Estimated outcome · Proxy')}
      <div class="segment fit" role="group" aria-label="Prediction model">${['logit','tree'].map(k=>btn('model',k,names[k],state.model===k)).join('')}</div>
      <div id="estimate" aria-live="polite"></div>
    </section>
  </div>
  <section class="panel compare live">${panelTitle('How the models compare')}
    <div id="live-results"></div>
    <p class="small">${trained.has(state.course)?'These estimates use models fitted to grades in this tab.':'The reference data come from two schools in 2005–2006.'} A teacher should review individual circumstances before offering support.</p>
  </section>`;
}
function updateEstimate(){
  const {course,grade,failures,band,model}=state;
  const pred=predict(course,grade,failures,band), value=pred[model];
  $('#grade').style.setProperty('--progress',grade*5+'%');
  $('#gradeValue').textContent=grade+' / 20';
  const label = p=>p>0.5?'Below 10':'Pass';
  const description=model==='tree' ?
    `${pred.leaf[2]}. In this training group, ${pred.leaf[0]} of ${pred.leaf[1]} students finished below 10.` :
    'The model combines all three inputs and flags a final grade below 10 when its estimated probability exceeds 50%.';
  $('#estimate').innerHTML=`${ring(1-value,current()?'Pass probability':'Proxy pass estimate','pred')}<h3 class="${value>0.5?'amber':'green'}">${label(value)}</h3>
    <p>${description}</p>`;
  $('#live-results').innerHTML=['logit','tree'].map(k=>`<div class="forecast"><b>${names[k]}</b><div class="rail"><i style="width:${(1-pred[k])*100}%"></i></div><span>${pct(1-pred[k])} pass</span><strong>${label(pred[k])}</strong></div>`).join('');
}
const metricNames={accuracy:'Accuracy',precision:'Precision',recall:'Recall',f1:'F1 score'};
const metricNotes={
  accuracy:'Share of all records classified correctly.',
  precision:'Share of flagged students who finished below 10. N/A means no students were flagged.',
  recall:'Share of students who finished below 10 that the method flagged.',
  f1:'The harmonic mean of precision and recall for final grades below 10.'
};
function models(){
  if(!current())return title('Model comparison','No evaluation data for this subject yet.',courses())+subjectStart();
  if(!current().metrics)return title('Model comparison','No held-out records are available.',courses())+sourceNote()+'<section class="panel wide"><h2>Evaluate on a separate group</h2><p>Upload at least 15 graded records with three or more of each outcome to compare validation and test scores.</p><button class="btn primary" data-action="training">Train with grades</button></section>';
  const d=current(), rows=d.metrics[state.part], m=rows[state.model], chosen=d.selected;
  const partition=state.part==='test'?'Test':'Validation';
  const row=(k)=>`<tr class="${state.model===k?'highlight':''}"><th scope="row">${names[k]}</th>${Object.values(evaluate(rows[k])).map(v=>`<td>${pct(v)}</td>`).join('')}<td>${rows[k].fn}</td><td>${rows[k].fp}</td></tr>`;
  return title('Model comparison','Compare the fitted models with two simple benchmarks.',courses())+sourceNote()+`
    <div class="spread partitions"><div class="segment" role="group" aria-label="Evaluation partition">${btn('part','test','Test set',state.part==='test')}${btn('part','validation','Validation set',state.part==='validation')}</div><span>${m.n} records · ${m.tp+m.fn} below 10</span></div>
    <div class="grid paired">
    <section class="panel compare">${panelTitle('Performance',pick('metric',metricNames,'Performance metric'))}
      ${rankings(state.metric,state.part)}<p class="small">${metricNotes[state.metric]}</p>
    </section>
    <section class="panel matrix">${panelTitle('Confusion matrix',pick('model',names,'Model for confusion matrix'))}
      <table><thead><tr><th>Actual result</th><th>Predicted pass</th><th>Predicted below 10</th></tr></thead>
      <tbody><tr><th scope="row">Pass</th><td class="right">${m.tn}</td><td>${m.fp}</td></tr>
      <tr><th scope="row">Below 10</th><td>${m.fn}</td><td class="right">${m.tp}</td></tr></tbody></table>
      <p class="small">${m.tn+m.tp} correct predictions, ${m.fn} missed cases and ${m.fp} false alarm${m.fp===1?'':'s'}.</p></section></div>
    <section class="panel wide">${panelTitle(partition+' results')}
    <div class="scroll"><table><thead><tr><th>Method</th><th>Accuracy</th><th>Precision</th><th>Recall</th><th>F1 score</th><th>Missed</th><th>False alarms</th></tr></thead>
    <tbody>${methods.map(row).join('')}</tbody></table></div>
    <p>The project selected <b>${names[chosen].toLowerCase()}</b> for ${safe(subject[state.course])} based on validation F1. ${evaluate(d.metrics.validation.tree).f1===evaluate(d.metrics.validation.logit).f1?'Both fitted models tied, so the tree was selected.':'It scored higher on validation.'} The grade rule flags first-period grades below 10. Always pass predicts a pass for everyone.</p>
    <button class="btn" data-action="csv">${icon('download',17)}Export results</button></section>`;
}
function guide(){
  if(!COURSES[state.course]||trained.has(state.course))return localGuide();
  const d=current(), math=state.course==='math', m=d.metrics.test[d.selected];
  const steps=[
    ['Set up Rattle','Install <a href="https://cran.r-project.org/" target="_blank" rel="noopener">R</a> and the <a href="https://github.com/gjwgit/rattle/tree/dev/installers" target="_blank" rel="noopener">Rattle 6 desktop app</a>. Open Settings. Use seed 42 and turn off Random Partition each Model Build. Set Training to 60%, Validation (or Tuning) to 20% and Testing to 20%.'],
    ['Load the course file','In Dataset, enable Cleanse and Partition. Open <code>'+state.course+'.csv</code> from the prepared project. Keep the original order and verify '+sum(d.sizes)+' rows and four columns.'],
    ['Set roles and explore','Use first_grade, past_failures and study_band as numeric inputs. The categorical target, outcome, is Under10 when G3 is below 10 and Pass otherwise. In Explore, check for '+sum(d.scores.G3.slice(0,10))+' Under10 records. Exclude G2 and the numeric G3 from prediction.'],
    ['Fit the decision tree','Choose Model, Tree, Traditional. Use Min Split 20, Min Bucket 7, Max Depth 30 and Complexity 0.01. Leave Priors and Loss Matrix blank. Disable Include Missing and select Build Decision Tree. Expect a first split at '+(math?'10.5':'8.5')+'.'],
    ['Fit logistic regression','Open Model, choose Linear, then Logit. Select Build Linear Model. The first_grade coefficient should be close to '+d.coef[1].toFixed(3)+'.'],
    ['Evaluate both models','In Evaluate, select Tree and Linear. Compare the Validation error matrices before switching to Testing. For '+names[d.selected].toLowerCase()+', expect '+(m.tp+m.tn)+' correct predictions out of '+m.n+' on the test set.']
  ];
  return title('Rattle guide','Reproduce the analysis from the original course files.',courses())+`
    <div class="grid guide"><section class="panel steps">${steps.map(([t,s],i)=>`<div class="step"><span>${i+1}</span><div><h2>${t}</h2><p>${s}</p></div></div>`).join('')}</section>
    <aside><section class="panel">${panelTitle('Data split')}<div class="splitbar">${d.sizes.map((n,i)=>`<div class="${['blue','mint','purple'][i]}" style="width:${n/sum(d.sizes)*100}%"></div>`).join('')}</div>
      ${d.sizes.map((n,i)=>outcomeLegend(['blue','mint','purple'][i],['Training','Validation','Testing'][i],n,sum(d.sizes))).join('')}
      <p class="small">The test set contains all remaining records after rounding the first two samples down.</p>
      </section><section class="panel"><h2>Project materials</h2><p>Use the R script to regenerate the model results from the UCI course files. The full report includes the assumptions and error counts.</p>
      <button class="btn primary" data-action="files">${icon('code',18)}Get project files</button></section>
      <section class="panel"><h2>About the data</h2><p>Paulo Cortez’s <a href="https://doi.org/10.24432/C5TG7T" target="_blank" rel="noopener">Student Performance dataset</a> covers two Portuguese schools. The courses share 382 students, so we modelled them separately.</p><p class="small">We assume that past failures and reported study time were available after the first period. The survey date is unknown. The model templates ran in R outside Rattle’s graphical interface.</p></section>
    </aside></div>`;
}
function exportMetrics(){
  const rows=current().metrics[state.part];
  const csv=['course,split,method,n,tp,fp,fn,tn,accuracy,precision,recall,f1,model_source',...methods.map(k=>[StudentData.csvCell(subject[state.course]),state.part,k,...['n','tp','fp','fn','tn'].map(v=>rows[k][v]),...Object.values(evaluate(rows[k])),StudentData.csvCell(modelSource(state.course))].join(','))].join('\r\n');
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  link.download=state.course+'-'+state.part+'-metrics.csv';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),2000);
}
const downloadFiles=[
  ...(window.sourceEdition ? [['models.js','Browser model code','JavaScript prediction and evaluation functions','code']] : [['source.zip','Website source','HTML, CSS, JavaScript and assets','code']]),
  ['analysis.R','R analysis','Model training and evaluation script','file'],
  ['report.pdf','Project report','Six-page PDF with the Rattle workflow','book']
];
const downloadUrls=window.localDownloads || {};
$('#downloads').innerHTML=downloadFiles.map(([f,t,s,i])=>`<a href="${downloadUrls[f]||f}" download="${f}"><span class="badge sky">${icon(i,21)}</span><span><b>${t}</b><small>${s}</small></span>${icon('download',19)}</a>`).join('');
const openFiles=()=>$('#files').showModal();
$('#source').onclick=openFiles;
$('#close').onclick=()=>$('#files').close();
$('#files').addEventListener('click',e=>{if(e.target===$('#files')){
  const b=e.target.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom) e.target.close();
}});
let watcher;
function render(){
  const view=route();
  if(watcher)watcher.disconnect();
  $$('nav a,.upload-link').forEach(a=>{if(a.hash==='#'+view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  $('#main').innerHTML={overview,predictor,models,guide,upload:uploadView}[view]();
  if(view==='upload')bindUpload();
  if(view==='overview'&&$('#chart')){
    drawChart();
    watcher=new ResizeObserver(drawChart); watcher.observe($('#chart'));
  } else if(view==='predictor'){
    $('#grade').oninput=e=>{state.grade=Number(e.target.value);updateEstimate()};
    updateEstimate();
  }
}
function selectCourse(c){
  state.course=batch.course=c;
  state.model=batch.model=defaultModel(c);
  state.series=['G1','G3'];
  batch.rows=null;batch.error='';batch.success=false;
}
function openMode(training){
  batch.training=training;
  batch.success=false;batch.rows=null;batch.error='';
  if(route()==='upload')render();else location.hash='upload';
}
const customDialog=$('#custom-subject');
$('#subject-cancel').onclick=()=>customDialog.close();
$('#subject-form').onsubmit=e=>{
  e.preventDefault();
  const input=$('#subject-name'), name=input.value.trim().replace(/\s+/g,' ');
  if(!name){input.setCustomValidity('Enter a subject name.');input.reportValidity();return}
  let id=Object.keys(subject).find(k=>subject[k].toLowerCase()===name.toLowerCase());
  if(!id){id='custom'+Object.keys(subject).length;subject[id]=name}
  customDialog.close();
  selectCourse(id);render();
};
$('#subject-name').oninput=e=>e.target.setCustomValidity('');
$('#main').addEventListener('change',e=>{
  const field=e.target.dataset.subject, v=e.target.value;
  if(!field)return;
  if(v==='new'){
    e.target.value=state.course;
    $('#subject-name').value='';$('#subject-name').setCustomValidity('');
    customDialog.showModal();$('#subject-name').focus();return;
  }
  if(field==='reference'){references.set(state.course,v);batch.rows=null;state.model=batch.model=defaultModel(state.course)}
  else selectCourse(v);
  render();
  $('[data-subject="'+field+'"]')?.focus({preventScroll:true});
});
$('#main').addEventListener('click',e=>{
  const node=e.target.closest('[data-action]');
  if(!node)return;
  const {action:k,value:v}=node.dataset;
  if(k==='csv')return exportMetrics();
  if(k==='files')return openFiles();
  if(k==='training'||k==='score-class')return openMode(k==='training');
  if(k==='graded-template')return downloadTemplate(true);
  if(k==='forget'){
    if(!confirm('Remove the models and summaries for '+subject[state.course]+' from this tab?'))return;
    trained.delete(state.course);selectCourse(state.course);render();return;
  }
  if(k==='course') selectCourse(v);
  else if(k==='series'){
    if(state.series.includes(v)&&state.series.length===1) return;
    state.series=state.series.includes(v)?state.series.filter(a=>a!==v):[...state.series,v];
  }else if(k==='reset')Object.assign(state,{grade:9,failures:0,band:2,model:defaultModel(state.course)});
  else state[k]=['failures','band'].includes(k)?Number(v):v;
  render();
  $(`[data-action="${k}"]${v?'[data-value="'+v+'"]':''}`)?.focus({preventScroll:true});
});
$('#main').addEventListener('change',e=>{
  const k=e.target.dataset.choice;
  if(!k)return;
  state[k]=e.target.value;
  render();
  $('[data-choice="'+k+'"]').focus({preventScroll:true});
});
window.addEventListener('hashchange',()=>{
  if(location.hash==='#main'){ $('#main').focus(); return; }
  if(route()==='predictor'&&!['tree','logit'].includes(state.model))state.model=defaultModel(state.course);
  render();
  window.scrollTo(0,0);
  $('#main').focus({preventScroll:true});
});
render();
