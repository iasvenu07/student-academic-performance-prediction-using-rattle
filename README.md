# GradeLab | Student Academic Performance Prediction Using Rattle

**[Open the live GradeLab website](https://gradelab-rattle-analytics.sturdylorikeet8.chatgpt.site/)** · [Upload a dataset and predict performance](https://gradelab-rattle-analytics.sturdylorikeet8.chatgpt.site/#upload)

GradeLab estimates whether a student will earn a final grade of **10/20 or higher**. You can explore a single example, predict outcomes for a class, or train two models on historical grades for a subject. Files and model training stay in your browser tab.

[Graded example for training](examples/GradeLab-graded-example.csv) · [Class template for prediction](examples/GradeLab-template.csv) · [Project report (PDF)](website/report.pdf) · [Editable report (Word)](docs/Student%20Performance%20Report.docx) · [Rattle guide](Rattle/README.txt)

## Choose a subject

The **Subject** menu is available on the dashboard, predictor, comparison, guide and upload pages. Each subject keeps its own models until you reload the page.

| Subject | Model available before you train |
| --- | --- |
| Mathematics | Original UCI Mathematics models |
| Portuguese | Original UCI Portuguese models |
| English, History | Portuguese models as a starting estimate |
| Physics, Chemistry, Biology, Computer Science, Geography | Mathematics models as a starting estimate |
| **+ Custom subject…** | Enter a name such as Economics. The initial reference is Mathematics. |

For a subject without its own data, GradeLab labels the result **Proxy estimate**. Use **Reference subject** to switch between Mathematics and Portuguese. A proxy uses another subject's data, so its accuracy for the selected subject is unknown. The original Rattle results below apply only to Mathematics and Portuguese.

## Train a subject model

To try the whole workflow without using student records, open [Upload dataset](https://gradelab-rattle-analytics.sturdylorikeet8.chatgpt.site/#upload), choose **Physics → Train with grades → Try fictional grades → Train subject models**. The 24 fictional records produce 14 training, 5 validation and 5 test records. GradeLab marks the result as a practice model.

### Use your own historical grades

1. Choose a subject or select **+ Custom subject…**, enter a name and choose **Add subject**.
2. Open **Upload dataset → Train with grades**. Download the [graded CSV template](examples/GradeLab-graded-example.csv) and replace all example rows with historical records for that subject. Include both passing and below-threshold outcomes.
3. Select **Choose file** or drop your file onto the page. Match the three input columns and the final grade. Check the preview, grade scale and study time format. Correct invalid rows and upload the revised file if needed.
4. Select **Train subject models**. GradeLab fits logistic regression and a decision tree. The final grade supplies the outcome only. The models use the first-period grade, past failures and study time to make predictions.
5. Select **View charts** to inspect grade distributions or **Compare models** to review validation and test results when available. **Open predictor** lets you change the inputs for one student.
6. For a new class, stay in the same tab, choose **Predict a class** and upload a separate file using the [prediction template](examples/GradeLab-template.csv). Check the subject, model and mapping, then select **Predict performance → Download results**.

**Keep the tab open.** After training, GradeLab clears the training file and retains fitted models and summaries in memory. Training again replaces the models for that subject. **Remove models** restores its default. Reloading or closing the tab clears local models and custom subjects. Download your predictions first.

### How GradeLab evaluates the models

The browser fits L2-regularized logistic regression and a decision tree with Gini splitting and a maximum depth of three. With **at least 15 rows and at least 3 records in each outcome group**, it shuffles each group using seed 42 and assigns about 60% to training, 20% to validation and 20% to testing. Validation F1 for the below-threshold class determines the default model, with ties going to the tree. The test set is reserved for evaluation.

If both outcomes are present but the sample is too small for that split, GradeLab uses all rows for fitting and shows no test accuracy. A sample with only one outcome cannot train a classifier. Small test groups can produce unstable scores.

## File format and predictions

Use **one subject per file and one row per student**. CSV, TSV, the first worksheet of an XLSX workbook and the original UCI Student Performance ZIP are supported. Each upload is limited to 10 MB and 10,000 records. Use anonymous identifiers and keep private class files and exports out of version control.

| Column | UCI name | When to include it | Values |
| --- | --- | --- | --- |
| `first_grade` | G1 | Training and prediction | First-period grade, normally a whole number from 0 to 20 |
| `past_failures` | failures | Training and prediction | Whole number from 0 to 3 |
| `study_band` | studytime | Training and prediction | 1 for under 2 hours per week, 2 for 2–5 hours, 3 for over 5 through 10 hours, 4 for over 10 hours |
| `final_grade` | G3 | Training only | Final grade on the same scale as the first grade |
| `student_id` | Optional | Prediction only | Anonymous identifier to match input and output rows |

Map custom headers on screen. For weekly hours, select **Hours per week**. For grades out of 100, select **0–100**. First grades are divided by five and rounded. A final grade of 50/100 passes, and 49/100 falls below the threshold.

**Predict a class** uses the active models without retraining. To try it without a file, choose **Try sample data**. The exported CSV includes `subject`, `model_source`, the predicted class, both pass probabilities from 0 to 1 and any row errors. Check `model_source` to distinguish original UCI models, proxies, practice models and models trained from your own grades.

### Run offline

Choose **Code → Download ZIP** on GitHub and extract the archive. Open [offline/GradeLab.html](offline/GradeLab.html) in a current browser. You can also open [website/index.html](website/index.html) with its companion files.

For a local development server, run `python -m http.server 8000 --bind 127.0.0.1 --directory website` in the repository root and visit <http://127.0.0.1:8000>.

## Original Rattle study results

The two courses were analyzed separately because 382 students appear in both. **Under10** is the positive class. Model selection used validation data with a fixed seed of 42 and an approximately 60/20/20 training, validation and test split. G2 and G3 are excluded from the predictors. The final grade G3 defines the target.

| Course | Records | Test rows | Selected model | Test accuracy | Under10 recall |
| --- | ---: | ---: | --- | ---: | ---: |
| Mathematics | 395 | 79 | Logistic regression | 88.6% | 21/29 (72.4%) |
| Portuguese | 649 | 131 | Decision tree | 91.6% | 12/15 (80.0%) |

For Mathematics, a simple rule using G1 alone matched the selected model's accuracy and identified two more below-threshold cases. For Portuguese, the tree flagged 20 test cases and 12 actually scored below 10. Review [all metrics and baselines](Rattle/results/metrics.csv) before interpreting an individual prediction. This historical classroom study cannot establish causation or performance in other schools. Use it for learning and supportive discussion. Avoid automated grading or decisions about student opportunities.

## Reproduce the original analysis and test the website

The [Rattle walkthrough](Rattle/README.txt) and page 6 of the PDF explain the graphical workflow. Import [math.csv](Rattle/math.csv) or [portuguese.csv](Rattle/portuguese.csv), keep row order, use the three numeric inputs above, and select `outcome` as the categorical target. Results were checked in R using the Rattle 6.5.67 templates. The stored [session details](Rattle/results/session.txt) identify the reference environment.

With R 4.x and `rpart`, Python 3.9+ and Node.js 22+, run these commands from the repository root.

```sh
cd Rattle
Rscript analysis.R
cd ..
python make_data.py
node verify.cjs
node check_dataset.cjs
python package.py
```

The R script writes to `Rattle/rerun/` to preserve the [reference results](Rattle/results/). Skip the first three commands to use the included results. The tests compare all 336 input combinations per original course with the R output. They also check the reference subjects, local training, evaluation splits, grade conversion, batch scoring and CSV export. Pass the path to the original ZIP as an optional argument to `node check_dataset.cjs` to test nested archive import.

## Source guide

- [Rattle/analysis.R](Rattle/analysis.R) prepares data, partitions courses, trains models and evaluates baselines.
- [make_data.py](make_data.py) converts R output into the dashboard's summary data. If you change the original R models, review the decision rules and rerun validation before packaging.
- [models.js](website/models.js) defines subjects and reference models, trains local classifiers, evaluates the held-out records and selects the prediction source.
- [dataset.js](website/dataset.js) parses files and validates rows. [upload.js](website/upload.js) maps columns, handles training and exports predictions.
- [app.js](website/app.js), [styles.css](website/styles.css) and [index.html](website/index.html) implement the charts, navigation and individual predictor.
- [package.py](package.py) rebuilds the website source download and single-file offline edition. [README.txt](README.txt) has detailed usage notes.

## Attribution

Paulo Cortez (2008), [Student Performance](https://doi.org/10.24432/C5TG7T), UCI Machine Learning Repository, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [source files](Rattle/source/) are accompanied by derived predictors, a binary outcome, summaries and fitted model results.

The workflow follows the [Rattle R templates](https://github.com/gjwgit/rattle/tree/0b641861755c99ac1aa9b9d85a9c9f4020a81e21/assets/r). The bundled DM Sans typeface uses the [SIL Open Font License](website/FONT-LICENSE.txt).


See the [report build guide](docs/README.md) for the Python sources and instructions for regenerating the Word and PDF files.
