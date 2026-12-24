from pathlib import Path
import csv
P=Path(__file__).resolve().parent
OUT=P/'generated'
OUT.mkdir(exist_ok=True)
project=P.parent/'Rattle'
title='Student Academic Performance Prediction Using Rattle'
doi='https://doi.org/10.24432/C5TG7T'
paper='https://www.researchgate.net/profile/Paulo-Cortez-4/publication/228780408_Using_data_mining_to_predict_secondary_school_student_performance/links/0fcfd510a4efaa10b0000000/Using-data-mining-to-predict-secondary-school-student-performance.pdf#page=3'
repo='https://github.com/gjwgit/rattle'
sha='0b641861755c99ac1aa9b9d85a9c9f4020a81e21'
templates=repo+'/tree/'+sha+'/assets/r'
lic='https://creativecommons.org/licenses/by/4.0/'
notes=[
 ('Paulo Cortez, “Student Performance,” UCI Machine Learning Repository, 2008, data and field definitions.', 'Student Performance',doi),
 ('Paulo Cortez and Alice Silva, “Using Data Mining to Predict Secondary School Student Performance” (2008), pp. 2-3.', 'Using Data Mining to Predict Secondary School Student Performance',paper),
 ('Togaware, Rattle 6.5.67, R model and evaluation templates, revision 0b64186, assets/r.', 'R model and evaluation templates',templates),
 ('Togaware, Rattle desktop app, “Quick Start” and installation instructions. Menu names follow version 6.', 'Rattle desktop app', repo)
]
with open(project/'results'/'metrics.csv') as f: metrics=list(csv.DictReader(f))
names={'always_pass':'Always predict Pass','grade_rule':'Grade below 10','tree':'Decision tree','logit':'Logistic regression'}
def percent(x):return f'{float(x)*100:.1f}%' if x not in ('',None) else 'n/a'
def score_table(c):
    h=['Method','Flags','Accuracy','Precision','Recall','F1']
    rows=[[names[r['method']],str(int(r['tp'])+int(r['fp'])),*[percent(r[k]) for k in ('accuracy','precision','recall','f1')]] for r in metrics if r['course']==c and r['part']=='test']
    return (h,rows,[.31,.10,.155,.155,.14,.14],'lrrrrr')
with open(project/'math.csv') as f: math=list(csv.DictReader(f))
bands=[('0 to 7',0,7),('8 to 9',8,9),('10',10,10),('11 to 12',11,12),('13 to 20',13,20)]
grade_rows=[]
for label,lo,hi in bands:
    grp=[r for r in math if lo<=int(r['first_grade'])<=hi]
    under=sum(r['outcome']=='Under10' for r in grp)
    grade_rows.append([label,str(len(grp)),str(under),percent(under/len(grp))])
grade_table=(['First grade','Records','Final below 10','Share below 10'],grade_rows,[.22,.19,.28,.31],'lrrr')
variables=(['Column','Source','Role and meaning'],[
 ['first_grade','G1','Input. First-period grade on a 0 to 20 scale.'],
 ['past_failures','failures','Input. Prior class failures, coded 0 to 3 in these files.'],
 ['study_band','studytime','Input. Weekly study time, from 1 (under 2 hours) to 4 (over 10 hours). Bands 2 and 3 cover 2 to 5 and 5 to 10 hours.'],
 ['outcome','G3','Target. Under10 for 0 to 9 and Pass for 10 to 20.']
],[.225,.155,.62],'lll')
split=(['Course','Training','Validation','Testing','Total'],[
 ['Mathematics','237 (70)','79 (31)','79 (29)','395 (130)'],
 ['Portuguese','389 (64)','129 (21)','131 (15)','649 (100)']
],[.245,.175,.19,.18,.21],'lrrrr')
tree_rules=(['First grade','Other conditions','Under10','Prediction'],[
 ['0 to 7','Any history or study band','38 of 44','Under10'],
 ['8 to 10','At least one prior failure','9 of 13','Under10'],
 ['8 to 10','No failures, study band 3 or 4','6 of 10','Under10'],
 ['8 to 10','No failures, study band 1 or 2','14 of 44','Pass'],
 ['11 to 20','Any history or study band','3 of 126','Pass']
],[.175,.425,.18,.22],'llrl')
validation=(['Course','Grade rule','Tree','Logistic','Selected model'],[
  ['Mathematics','79.4%','64.3%','67.9%','Logistic'],
  ['Portuguese','67.9%','65.0%','65.0%','Tree']
],[.24,.18,.135,.155,.29],'lrrrl')
confusion=(['Actual outcome','Predicted Pass','Predicted Under10','Total'],[
 ['Pass','49','1','50'],['Under10','8','21','29'],['Total','57','22','79']
],[.295,.245,.30,.16],'lrrr')
def sec(label,name,blocks):return dict(label=label,name=name,blocks=blocks)
def h(t):return ('h',t)
def p(t):return ('p',t)
def note(t):return ('note',t)
def table(v):return ('table',v)
def step(n,t,body): return ('step',(n,t,body))
pages=[
sec('Overview',title,[
 h('Abstract'),
 p('Can the first grading period help teachers identify students who will finish below 10 out of 20? We compared a decision tree and logistic regression with a simple grade rule using records from two Portuguese secondary schools.[1] We analysed 395 mathematics records and repeated the analysis on 649 Portuguese-language records.'),
 p('In the mathematics test set, logistic regression and the grade rule each classified 70 of 79 students correctly (88.6%). The rule identified 23 of the 29 students who finished below 10. Logistic regression identified 21 and raised only one false alarm. The better choice depends on how many students a teacher can follow up with.'),
 h('What does a first-period grade of 10 tell us?'),
 ('grade',grade_table),
 note('Figure 1. Final grades below 10 by first-period grade, across all 395 mathematics records. Each share uses the number of students in that grade band as its denominator.'),
 p('Of the 51 students who scored exactly 10 in the first period, 21 finished below 10. A rule that flags only grades below 10 would miss all 21. This borderline group is a reason to leave room for teacher judgment.'),
 h('Project objective'),
 p('The goal is to measure how many students each method identifies, how many it misses and how many check-ins it would prompt. Rattle provides a graphical interface to R for exploring the data, building the models and comparing their errors. The practical guide on the last page gives the settings for this project.')
]),
sec('Data preparation','Data and prediction timing',[
 p('The two source files each contain 33 columns from school reports and student questionnaires collected in Portugal during the 2005-2006 school year.[2] The accompanying student.txt reports that 382 students took both courses. We split and modelled each course separately to avoid counting the same student twice in one analysis.'),
 h('From source records to Rattle inputs'),
 table(variables),
 note('Table 1. Both prepared CSVs use the original study’s pass threshold of 10 out of 20.'),
 p('Both source files had zero missing cells and zero duplicate full rows. We retained all recorded final grades, including 38 zeros in mathematics and 15 in Portuguese. Students can share the same three input values, so repeated input combinations remain in the data.'),
 h('Which information was available?'),
 p('We predict just after the first grading period. We excluded G2 because it comes later, G3 because it defines the target and total absences because the cutoff date is unclear. We also left out personal and family characteristics. We assume teachers knew the prior failures and study band by then. The archive does not confirm the survey date.'),
 h('How the records were split'),
 table(split),
 note('Table 2. Counts in parentheses are students whose final grade was below 10.'),
 p('Using seed 42 for each course, we sampled 60% of rows for training and 20% for validation without replacement. Rattle rounds those counts down and assigns all remaining rows to testing. We kept the original row order before sampling.')
]),
sec('Modelling','How the models make a prediction',[
 p('Both models used the same three numeric inputs. We ran the model and evaluation sections of Rattle’s R templates in R 4.6.0 with rpart 4.1.27.[3] An independent R script reproduced the class predictions and probabilities for every validation and test row.'),
 h('Decision tree'),
 p('The tree splits the training records into groups and predicts the majority outcome in each group. In mathematics, it first separated grades of 11 or higher. The five final groups show where the other inputs mattered.'),
 table(tree_rules),
 note('Table 3. The five terminal groups cover all 237 mathematics training records. Counts show how many students in each group finished below 10.'),
 h('Logistic regression'),
 p('The model estimates the probability of Under10. It flags a student when that probability exceeds 50%. With no past failures and a study band of 2, a first grade of 9 gives an estimated 40.6% probability. At a grade of 8 the estimate rises to 61.2%.'),
 p('Each step up in study band contributes equally to the fitted log odds. This simplifying assumption does not imply that studying longer causes a lower grade.'),
 h('Selection on validation data'),
 table(validation),
 note('Table 4. F1 scores for Under10. F1 is the harmonic mean of precision and recall.'),
 p('We chose the fitted model with the higher validation F1 and broke ties in favour of the simpler tree. The grade rule was a separate benchmark and had the highest validation F1 in both courses. We kept the models and thresholds fixed for testing.')
]),
sec('Mathematics','The same accuracy hid different errors',[
 p('The mathematics test set contained 50 passes and 29 final grades below 10. The grade rule flagged everyone with a first-period grade below 10. A second benchmark predicted a pass for everyone, which shows how much accuracy the larger class alone can produce.'),
 h('Performance on 79 unseen records'),
 table(score_table('math')),
 note('Table 5. A flag means a prediction of Under10. Precision is undefined when a method makes no flags. Percentages use the unrounded counts.'),
 p('Precision measures how often a flag was correct. Recall measures how many of the students who finished below 10 were flagged. Logistic regression had the highest precision. The grade rule had the highest recall and F1.'),
 h('Reading the logistic regression error matrix'),
 table(confusion),
 note('Table 6. Rows show actual outcomes. Columns show predictions. The diagonal contains the 70 correct classifications.'),
 p('Of 22 flags, 21 were correct (95.5% precision). The model found 21 of the 29 students below 10 (72.4% recall), missing eight. Five of those eight had scored exactly 10 in the first period.'),
 h('Where the two methods disagreed'),
 p('The grade rule flagged four students whom logistic regression did not. Two finished below 10 and two passed. Those four extra check-ins explain why the grade rule caught more students yet had the same accuracy.'),
 p('For a brief, low-cost check-in, the grade rule is a reasonable starting point. If follow-up time is scarce, logistic regression produced fewer false alarms in this sample.')
]),
sec('Portuguese and conclusions','What changed in Portuguese?',[
 p('We repeated the workflow with a new training sample from the Portuguese-language course. Only 15 of 131 test records finished below 10. Predicting a pass for everyone already gave 88.5% accuracy while identifying none of those 15 students.'),
 h('Performance on 131 unseen records'),
 table(score_table('portuguese')),
 note('Table 7. The decision tree and logistic regression made the same class predictions on these test records. Their probability estimates can differ.'),
 h('A different cutoff changed the workload'),
 p('The Portuguese tree used one split. A first grade of 8 or lower triggered a flag. The tree identified 12 of 15 students below 10, missed three and gave eight false alarms. The grade rule included students who scored 9 as well. It identified 14 of 15, missed one and gave 16 false alarms.'),
 p('The ten additional check-ins would have reached two more students below 10 and eight who passed. This trade-off was larger than in mathematics.'),
 h('Limits of the evidence'),
 p('These estimates come from one random split at two schools. With only 15 positive test cases in Portuguese, a single case changes recall by 6.7 percentage points. Students overlap across subjects, so the second analysis cannot establish performance at a new school.'),
 p('The records show associations. They cannot tell us whether a particular check-in would improve a grade. Study habits may also change during the school year.'),
 h('Conclusion'),
 p('Keep the simple grade rule as a benchmark. Before using either model, check the survey timing and test the predictions on a later cohort. Review missed cases across student groups and let teachers offer support to students the model misses. Never use a flag to assign a grade or restrict access to a course.')
]),
sec('Practical guide','Reproduce the analysis in Rattle',[
 p('Extract the project ZIP first. Use the Rattle 6 desktop app with R installed.[4] Run the steps below for math.csv, then start a fresh session for portuguese.csv.'),
 step(1,'Set the split and seed','In Settings, set Training to 60%, Validation (or Tuning) to 20% and Testing to 20%. Set Random Seed to 42. Turn off Random Partition each Model Build.'),
 step(2,'Load the CSV','In Dataset, turn on Cleanse and Partition. Choose the file option and open math.csv. Keep the original row order. Check for 395 rows and four columns.'),
 step(3,'Check the roles','Open Roles. Set first_grade, past_failures and study_band to numeric Input. Set outcome to a categorical Target with levels Pass and Under10. In Explore, check the summary for 265 passes and 130 Under10 records.'),
 step(4,'Build the tree','In Model, choose Tree and Traditional. Use Min Split 20, Min Bucket 7, Max Depth 30 and Complexity 0.01. Leave Priors and Loss Matrix empty and Include Missing off. Select Build Decision Tree. The first split should be at 10.5.'),
 step(5,'Fit logistic regression','In Model, choose Linear and Logit. Select Build Linear Model. Keep the same inputs and split. The mathematics coefficient for first_grade should be about -0.839.'),
 step(6,'Compare the models','In Evaluate, select Tree and Linear. Choose Validation or Tuning and click Evaluate. Read the Error Matrix counts. Calculate F1 as twice the correct flags divided by the sum of all flags and all actual Under10 cases. Compare with Table 4.'),
 step(7,'Test and verify','Switch to Testing and evaluate again. For mathematics, Linear should give 49 correct passes, one false alarm, eight misses and 21 correct flags. Compare both courses with results/rattle_matrices.txt.'),
 step(8,'Repeat for Portuguese','Load portuguese.csv with the same settings. Confirm 649 rows, including 100 Under10 cases. The tree should split at 8.5. On Testing, both models should report 8.40% overall error.'),
 h('Run the independent check'),
 p('From the extracted folder, run Rscript analysis.R with the rpart package available. Compare rerun/metrics.csv with results/metrics.csv. The script also calculates the two benchmarks and saves the predictions for each row outside training.')
])]
