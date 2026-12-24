/* The positive class is Under10. All grades are integers on a 0 to 20 scale.
   Leaf counts come from the rpart training trees. Verify after any retraining. */
function predict(course, grade, failures, band) {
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
    f1:2*tp/(2*tp+fp+fn)
  };
}

