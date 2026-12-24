GradeLab
Student Academic Performance Prediction Using Rattle
====================================================

To explore the website, open website/index.html with a modern browser.
The site works offline, without a server or package installation.
If you prefer a local server, run the following from the website folder.

    python -m http.server 8000 --bind 127.0.0.1

Open http://127.0.0.1:8000 in your browser.

Use the Overview tab to switch courses and display either lines or bars.
Click a legend entry to show or hide that grading period. Hover over the
plot, tap it or focus it and use the left and right keys to read counts.

Predictor compares two fitted models. The pass threshold is 10 out of 20.
For an example, start with mathematics, no previous failures and 2 to 5
hours of study. Move the first grade from 9 to 8. The logistic estimate
changes from pass to below 10. The tree still predicts a pass.
The estimates illustrate a classroom data mining project. They do not
establish a student's future outcome or the effect of a change in study time.

Model comparison lets you change the evaluation split, metric and method.
Export results saves the selected course and split as a CSV with scores
given as proportions from 0 to 1. The positive class is Under10.
The Rattle guide gives steps for reproducing each course.

Subjects and training
---------------------
Choose Mathematics, Portuguese, English, Physics, Chemistry, Biology,
Computer Science, History or Geography in the Subject menu. Custom subject
adds a name for this tab. Only Mathematics and Portuguese have built-in
data from UCI. Other subjects start with a proxy estimate. English and
History default to Portuguese and the rest to Mathematics. Change Reference
subject to try the other model. These are illustrative estimates and have
not been validated for a different subject.

In Upload dataset, choose one subject and Train with grades. Use a file
of historical records with first_grade, past_failures, study_band and
final_grade (or G1, failures, studytime and G3). Use the same grade scale
for both grades. The graded CSV template is fictional. Replace its sample
rows with your own data. Do not mix different subjects in a file. Include
both outcomes, with 10/20 or 50/100 as the minimum passing grade.

Train subject models fits L2-regularized logistic regression and a small
Gini decision tree to the three input fields in this tab. The final grade
determines the label and is never a feature. With at least 15 records and
at least 3 of each outcome, a seeded stratified split reserves about 20%
for validation and 20% for testing. Validation F1 selects a default model.
Smaller datasets train on all rows without reporting test metrics. Scores
from a small test group may be unstable. Use a different file for scoring
new students. No records are sent to a server. Remove models restores the
default for the selected subject. Reloading clears all data and models.
The original Rattle report and R script cover the two UCI courses only.

Upload dataset
--------------
Choose Upload dataset to score a class. Try the sample data or choose the
CSV template. You can use CSV, TSV, the first sheet in an XLSX workbook or
the original UCI Student Performance ZIP, including its nested student.zip.
Choose the course file in the ZIP. The limit is 10 MB and 10,000 rows.
The browser holds the input in this tab until you clear it or reload.

Check the column choices, course and model, then select Predict performance.
Use a grade from 0 to 20, past failures from 0 to 3, and study bands 1 to 4.
You can instead choose a scale of 100 or hours per week in the settings.
Grades out of 100 are divided by five and rounded to a whole grade.
Weekly study hours below 2, from 2 through 5, above 5 through 10 and over
10 map to bands 1 through 4. An optional student ID helps match results.
Avoid using personal information when anonymous identifiers are sufficient.
Filter rows to review issues. Download results exports all rows with both
pass probabilities on a 0 to 1 scale. These are existing model predictions.
Predict a class does not retrain the models or change the Overview cohort.
The CSV includes subject and model_source for each prediction.

Source files
------------
website/index.html    Page structure and navigation
website/styles.css    Responsive layout and typography
website/app.js        Views, interactions, accessible charts and CSV export
website/dataset.js    CSV, TSV, XLSX and ZIP reading, checks and batch scoring
website/upload.js     Column mapping, prediction views, filters and export
website/models.js     Tree rules, logistic predictions and evaluation metrics
website/data.js       Counts and fitted coefficients exported from R
website/study.svg     Editable study illustration
website/mark.svg      GradeLab logo
website/analysis.R    Downloadable copy of the analysis script
website/report.pdf    Project report and Rattle walkthrough
Rattle/analysis.R     Reproducible R analysis, including full input grid
make_data.py          Rebuild data.js with Python 3.9+ (standard library)
verify.cjs            Verify the browser implementation with Node.js 18+
check_dataset.cjs     Verify dataset processing with Node.js 22+

Rebuild the analysis if needed
------------------------------
The complete project ZIP includes the Rattle/source directory and the
prepared math.csv and portuguese.csv files. The website-only source ZIP
uses aggregated data. If you have that smaller ZIP, download the dataset
at https://doi.org/10.24432/C5TG7T and extract the inner student.zip.
Place student-mat.csv and student-por.csv in Rattle/source/.

With R 4.x and rpart installed, open a terminal in the Rattle folder.

    Rscript analysis.R

Find both prepared CSVs, metrics, model summaries, coefficients and grid
predictions in Rattle/rerun/. Leave the CSVs in their original row order.

To regenerate the browser data, return to the directory with this README.

    python make_data.py
    node verify.cjs
    node check_dataset.cjs

The verification script checks 336 input combinations per course against
both R models. It also checks all confusion-matrix metrics. If you change
the training data or model settings, review the leaf counts and splits
in website/models.js, the guide and the report before distributing.
The app does not require Python, Node or R to display the existing analysis.

Credits
-------
Paulo Cortez. Student Performance. UCI Machine Learning Repository, 2008.
https://doi.org/10.24432/C5TG7T
Licensed under CC BY 4.0, https://creativecommons.org/licenses/by/4.0/
The website displays summary counts, model outputs and derived outcomes
from the two course files. It does not collect visitor input.

Model workflow based on the Rattle 6.5.67 R templates.
https://github.com/gjwgit/rattle/tree/0b641861755c99ac1aa9b9d85a9c9f4020a81e21/assets/r
DM Sans by the DM Sans Project Authors, bundled from Fontsource 5.3.1
under the SIL Open Font License. See website/FONT-LICENSE.txt.

