# GradeLab | Student Academic Performance Prediction Using Rattle

**[Open the live GradeLab website](https://gradelab-rattle-analytics.sturdylorikeet8.chatgpt.site/)** · [Upload a dataset and predict performance](https://gradelab-rattle-analytics.sturdylorikeet8.chatgpt.site/#upload)

GradeLab estimates whether a student's final grade will reach **10 out of 20** in Mathematics or Portuguese. Explore the original grade distributions, compare a decision tree with logistic regression, and score a single example or a whole class. The website runs in the browser without a server, API key or external model service.

[Project report (PDF)](website/report.pdf) · [Editable report (Word)](docs/Student%20Performance%20Report.docx) · [Rattle guide](Rattle/README.txt) · [Upload template](examples/GradeLab-template.csv)

## Try it in a minute

1. Open the [live predictor](https://gradelab-rattle-analytics.sturdylorikeet8.chatgpt.site/#upload) in a browser. No sign-in is required.
2. Select **Try sample data** or choose your own file. Check the course, model and column mapping.
3. Select **Predict performance** to review pass estimates, filter rows with problems and download the results CSV. Use **Predictor** to explore one case at a time.

### Run offline

Choose **Code → Download ZIP** on GitHub and extract the archive. Open [offline/GradeLab.html](offline/GradeLab.html) in a current browser. You can also open [website/index.html](website/index.html) with its companion files.

For a local development server, run `python -m http.server 8000 --bind 127.0.0.1 --directory website` in the repository root and visit <http://127.0.0.1:8000>.

## Bring your own class

Use a CSV, TSV, the first worksheet of an XLSX file, or the original UCI Student Performance ZIP. Choose one course per run. The upload limit is 10 MB and 10,000 rows. GradeLab reads files locally in the current tab. Use anonymous IDs and keep student files and exports out of version control.

| Template column | UCI equivalent | Meaning |
| --- | --- | --- |
| `student_id` | Optional | An anonymous code to match the result with the input |
| `first_grade` | G1 | First grading period, 0–20. Select the 100-point option to divide by five and round. |
| `past_failures` | failures | Previous failures, an integer from 0 to 3 |
| `study_band` | studytime | 1 for under 2 hours per week, 2 for 2–5 hours, 3 for over 5 through 10 hours, 4 for more than 10 hours |

Custom headers can be mapped on screen. Choose the hours option for raw weekly study time. The export contains both models' pass probabilities on a 0–1 scale. The models stay fixed when a file is loaded. The overview continues to show the original study cohorts.

## Results and interpretation

The two courses were analyzed separately because 382 students appear in both. **Under10** is the positive class. Model selection used validation data with a fixed seed of 42 and an approximately 60/20/20 training, validation and test split. G2 and G3 are excluded from the predictors. The final grade G3 defines the target.

| Course | Records | Test rows | Selected model | Test accuracy | Under10 recall |
| --- | ---: | ---: | --- | ---: | ---: |
| Mathematics | 395 | 79 | Logistic regression | 88.6% | 21/29 (72.4%) |
| Portuguese | 649 | 131 | Decision tree | 91.6% | 12/15 (80.0%) |

For Mathematics, a simple rule using G1 alone matched the selected model's accuracy and identified two more below-threshold cases. For Portuguese, the tree flagged 20 test cases and 12 actually scored below 10. Review [all metrics and baselines](Rattle/results/metrics.csv) before interpreting an individual prediction. This historical classroom study cannot establish causation or performance in other schools. Use it for learning and supportive discussion. Avoid automated grading or decisions about student opportunities.

## Reproduce the project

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

The R script writes to `Rattle/rerun/` to preserve the [reference results](Rattle/results/). Skip the first three commands to use the included results. The tests compare all 336 input combinations per course with the R output, check the metrics, and exercise validation, batch scoring and CSV export. Pass the path to the original ZIP as an optional argument to `node check_dataset.cjs` to test nested archive import.

## Source guide

- [Rattle/analysis.R](Rattle/analysis.R) prepares data, partitions courses, trains models and evaluates baselines.
- [make_data.py](make_data.py) converts R output into the dashboard's summary data. If you refit on new data, review the decision rules in [models.js](website/models.js) and rerun validation before packaging.
- [dataset.js](website/dataset.js) parses files and validates rows. [upload.js](website/upload.js) maps columns, displays predictions and exports results.
- [app.js](website/app.js), [styles.css](website/styles.css) and [index.html](website/index.html) implement the charts, navigation and individual predictor.
- [package.py](package.py) rebuilds the website source download and single-file offline edition. [README.txt](README.txt) has detailed usage notes.

## Attribution

Paulo Cortez (2008), [Student Performance](https://doi.org/10.24432/C5TG7T), UCI Machine Learning Repository, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [source files](Rattle/source/) are accompanied by derived predictors, a binary outcome, summaries and fitted model results.

The workflow follows the [Rattle R templates](https://github.com/gjwgit/rattle/tree/0b641861755c99ac1aa9b9d85a9c9f4020a81e21/assets/r). The bundled DM Sans typeface uses the [SIL Open Font License](website/FONT-LICENSE.txt).


See the [report build guide](docs/README.md) for the Python sources and instructions for regenerating the Word and PDF files.
