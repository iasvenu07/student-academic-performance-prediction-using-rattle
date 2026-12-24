/* The positive class is Under10. All grades are integers on a 0 to 20 scale.
   Leaf counts come from the rpart training trees. Verify after any retraining. */
function rattlePrediction(course, grade, failures, band) {
  const [b0,b1,b2,b3] = COURSES[course].coef;
  const z = b0 + b1 * grade + b2 * failures + b3 * band;
  const logit = 1 / (1 + Math.exp(-z));
  let leaf;
  if (course === 'portuguese') {
    leaf = grade <= 8 ? [45,53,'First-period grade of 8 or less'] : [19,336,'First-period grade of 9 or more'];
  } else if (grade >= 11) leaf = [3,126,'First-period grade of 11 or more'];
  else if (grade <= 7) leaf = [38,44,'First-period grade of 7 or less'];
  else if (failures > 0) leaf = [9,13,'Grade 8–10 with a previous failure'];
  else if (band >= 3) leaf = [6,10,'Grade 8–10, no previous failures and study band 3 or 4'];
  else leaf = [14,44,'Grade 8–10, no previous failures and study band 1 or 2'];
  return {logit, tree:leaf[0]/leaf[1], leaf, z};
}

function evaluate(m) {
  const {tp,fp,fn,tn,n} = m;
  return {
    accuracy:(tp+tn)/n,
    precision:tp+fp ? tp/(tp+fp) : null,
    recall:tp/(tp+fn),
    f1:2*tp+fp+fn ? 2*tp/(2*tp+fp+fn) : null
  };
}


// Subject registry and fitted models exist only for this browser tab.
const subject = {math:'Mathematics',portuguese:'Portuguese',english:'English',
  physics:'Physics',chemistry:'Chemistry',biology:'Biology',cs:'Computer Science',
  history:'History',geography:'Geography'};
const trained = new Map();
const references = new Map([['english','portuguese'],['history','portuguese']]);
const reference = c => references.get(c)||'math';
const profile = c => trained.get(c)||COURSES[c];
const defaultModel = c => (profile(c)||COURSES[reference(c)]).selected;
function modelSource(c) {
  if (trained.has(c)) return (trained.get(c).sample?'Practice model':'Trained in this tab')+' · '+subject[c];
  return COURSES[c] ? 'UCI · '+subject[c] : 'Proxy estimate · UCI '+subject[reference(c)]+' · not validated for '+subject[c];
}
function predict(course,grade,failures,band) {
  const local=trained.get(course);
  if(local)return local.predict(grade,failures,band);
  return rattlePrediction(COURSES[course]?course:reference(course),grade,failures,band);
}

// Fit two small classifiers without network requests or retained student rows.
// The positive class is a final grade below 10. Features never include that grade.
function fitSubject(rows, sample=false) {
  const groups=[rows.filter(r=>r.final>=10), rows.filter(r=>r.final<10)];
  if(groups.some(g=>g.length<1))throw Error('Include both passing grades and grades below 10 out of 20 to train a model.');
  const canTest=rows.length>=15&&groups.every(g=>g.length>=3);
  const train=[],validation=[],test=[];
  let seed=42;
  for(const group of groups){
    for(let i=group.length-1;i>0;i--){
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      const j=Math.floor(seed/4294967296*(i+1));
      [group[i],group[j]]=[group[j],group[i]];
    }
    const k=canTest?Math.max(1,Math.round(group.length*.2)):0;
    test.push(...group.slice(0,k));
    validation.push(...group.slice(k,2*k));
    train.push(...group.slice(2*k));
  }
  const inputs=train.map(r=>[r.grade,r.failures,r.band,Number(r.final<10)]);
  const local=fitClassifiers(inputs);
  const measures=part=>{
    const metrics={};
    for(const name of ['tree','logit','grade_rule','always_pass'])metrics[name]={n:part.length,tn:0,tp:0,fn:0,fp:0};
    for(const r of part){
      const p=local(r.grade,r.failures,r.band);
      const labels={tree:p.tree>.5,logit:p.logit>.5,grade_rule:r.grade<10,always_pass:false};
      for(const [name,flag] of Object.entries(labels)){
        metrics[name][r.final<10?(flag?'tp':'fn'):(flag?'fp':'tn')]++;
      }
    }
    return metrics;
  };
  const metrics=canTest?{test:measures(test),validation:measures(validation)}:null;
  const selected=metrics&&evaluate(metrics.validation.tree).f1>=evaluate(metrics.validation.logit).f1?'tree':'logit';
  const scores={G1:Array(21).fill(0),G3:Array(21).fill(0)}, bands=Array.from({length:5},()=>[0,0]);
  for(const r of rows){
    scores.G1[r.grade]++;scores.G3[r.final]++;
    const group=bands[r.grade<=7?0:r.grade<=9?1:r.grade===10?2:r.grade<=12?3:4];
    group[0]++;if(r.final<10)group[1]++;
  }
  return {scores,bands,metrics,selected,sample,sizes:[train.length,validation.length,test.length],predict:local};
}

function fitClassifiers(inputs){
  // Standardize the predictors. L2 penalization stabilizes small or separable classes.
  const n=inputs.length, mean=[0,1,2].map(i=>inputs.reduce((s,x)=>s+x[i],0)/n);
  const scale=mean.map((v,i)=>Math.sqrt(inputs.reduce((s,x)=>s+(x[i]-v)**2,0)/n)||1);
  const features=x=>[1,...mean.map((v,i)=>(x[i]-v)/scale[i])];
  const design=inputs.map(features),w=[0,0,0,0];
  const prob=x=>1/(1+Math.exp(-(w[0]+w[1]*x[1]+w[2]*x[2]+w[3]*x[3])));
  for(let it=0;it<240;it++){
    const grad=[0,w[1],w[2],w[3]];
    for(let i=0;i<n;i++){
      const err=prob(design[i])-inputs[i][3];
      for(let j=0;j<4;j++)grad[j]+=err*design[i][j];
    }
    for(let j=0;j<4;j++)w[j]-=.7*grad[j]/n;
    if(grad.every(g=>Math.abs(g)/n<1e-6))break;
  }
  // A shallow CART tree minimizes weighted Gini impurity at each split.
  const cost=(k,n)=>2*k*(n-k)/n;
  const minimum=Math.max(n<8?1:2,Math.ceil(n*.03));
  function grow(data,path=[]){
    const count=data.length, below=data.reduce((s,r)=>s+r[3],0);
    let best=cost(below,count),split;
    if(path.length<3&&best>0){
      for(const [i,max] of [20,3,4].entries()){
        const totals=Array(max+1).fill(0),low=totals.slice();
        for(const x of data){totals[x[i]]++;low[x[i]]+=x[3]}
        let l=0,k=0;
        for(let t=0;t<max;t++){
          l+=totals[t];k+=low[t];
          if(l<minimum||count-l<minimum)continue;
          const loss=cost(k,l)+cost(below-k,count-l);
          if(loss<best-1e-9){best=loss;split={i,t}}
        }
      }
    }
    if(!split)return {leaf:[below,count,path.join(', ')||'All training records']};
    const {i,t}=split, label=['First grade','Failures','Study band'][i];
    return {i,t,left:grow(data.filter(x=>x[i]<=t),[...path,label+' ≤ '+t]),
      right:grow(data.filter(x=>x[i]>t),[...path,label+' > '+t])};
  }
  return classifierFromFit(w,mean,scale,grow(inputs));
}
function classifierFromFit(w,mean,scale,root){
  return (grade,failures,band)=>{
    const x=[grade,failures,band];
    const z=x.reduce((s,v,i)=>s+w[i+1]*(v-mean[i])/scale[i],w[0]);
    let node=root;
    while(!node.leaf)node=x[node.i]<=node.t?node.left:node.right;
    const leaf=node.leaf;
    return {logit:1/(1+Math.exp(-z)),tree:leaf[0]/leaf[1],leaf,z};
  };
}

