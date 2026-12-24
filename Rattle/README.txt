Student Academic Performance Prediction Using Rattle
====================================================

Getting started
---------------
Extract this entire ZIP. Read the PDF for the study and turn to page 6 for
the Rattle walkthrough. The Word version is editable.

Use math.csv in Rattle first. Load portuguese.csv separately to repeat the
exercise. They are comma-delimited, have headers and preserve source order.
Do not merge the courses. The source notes report 382 overlapping students.

Rattle 6 needs R. The official installation guides are available at
https://github.com/gjwgit/rattle/tree/dev/installers
https://cran.r-project.org/

Quick check
-----------
Set the random seed to 42, disable random partitioning on each build and
enable the 60% training, 20% validation and 20% testing partition.
Use first_grade, past_failures and study_band as numeric inputs. Use
outcome as the categorical target. Under10 represents a final grade less
than 10 out of 20. Pass represents a grade of at least 10. Use the
Traditional tree and the Linear model with the Logit link.

The mathematics test matrix for Linear should have actual Pass counts of
49 and 1, followed by actual Under10 counts of 8 and 21. Predictions run
across columns in the order Pass, Under10. Compare the counts with
results/rattle_matrices.txt. Overall Error in Rattle is 100% minus accuracy.
The Average Error field is a separate measure that weights the classes equally.

If counts differ, check row order, the random seed and partition settings,
the evaluation subset, the target levels and the model options on page 6.
Older editions of Rattle may split observations differently. The script
and partition files identify the exact samples used in the report.

Rebuild with R
--------------
Use R 4.x and the recommended package rpart. If the package is absent,
run install.packages("rpart") in the R console. The script needs no network.
Set the working directory to this extracted folder and run in R

    source("analysis.R")

Or open a terminal in the same folder and run

    Rscript analysis.R

This rebuilds both prepared CSVs in rerun/, verifies them against the
distributed CSVs, fits the two models for each course, applies the two
benchmarks and calculates all metrics. Subsequent runs replace prior
files in rerun/. The original inputs and results/ are left untouched.
Rerun output can differ slightly in numeric formatting across R versions.

Files and conventions
---------------------
source/student-mat.csv and source/student-por.csv are the unmodified
semicolon-delimited files from student.zip inside the provided archive.
source/student.txt is the accompanying field dictionary.

math.csv and portuguese.csv contain G1, failures and studytime under
descriptive names and a two-level outcome derived from G3. We kept the
original grade of zero as a valid value. No student identifiers or final
grade numbers are included in the input columns.

analysis.R is the standalone reproduction. It uses base R and rpart.
The Rattle 6.5.67 fitting, prediction and error matrix code was also
run directly in R, separately from the graphical interface. We supplied
the settings described in the report, used base R for data operations
and omitted GUI and plot commands. All eight combinations of course,
model and evaluation subset matched the standalone script. The Rattle
interface itself was not run.

results/rattle_matrices.txt gives the counts and errors from those templates.
results/metrics.csv contains all model and benchmark results. The selected
field identifies the fitted model chosen on validation F1. The grade rule
and always-pass benchmarks were kept separate from that choice.
results/*_partition.csv maps every source data row to its partition.
results/*_predictions.csv gives predictions on validation and test rows.
The source_row column is 1-based and excludes the CSV header. It is local
to each subject and is not a cross-course student identifier.
results/*_models.txt records tree splits and logistic model coefficients.
results/session.txt records the R version and packages for the script.

In metrics.csv, tp means correct Under10 flags, fp means false alarms,
fn means missed Under10 cases and tn means correctly predicted passes.
Accuracy, precision, recall and F1 are proportions from 0 to 1.
Precision is blank when there are no flags. F1 uses 2tp/(2tp+fp+fn).
The grade rule flags first_grade < 10. The logit cutoff is strictly above
0.50. The tree uses rpart class predictions with information splitting.

Sources and attribution
-----------------------
Paulo Cortez (2008), Student Performance, UCI Machine Learning Repository.
https://doi.org/10.24432/C5TG7T
The source data are licensed under Creative Commons Attribution 4.0.
https://creativecommons.org/licenses/by/4.0/
The project selects three inputs, renames fields, derives a target and
adds split membership, model estimates, predictions and summaries.

Paulo Cortez and Alice Silva (2008), Using Data Mining to Predict
Secondary School Student Performance, pp. 2-3. See the report for the link.

Togaware, Rattle 6.5.67, model and evaluation templates
https://github.com/gjwgit/rattle/tree/0b641861755c99ac1aa9b9d85a9c9f4020a81e21/assets/r
Rattle errorMatrix function
https://github.com/cran/rattle/blob/bf78d23bc485a630f89291668d39a1965584e6d1/R/errorMatrix.R
