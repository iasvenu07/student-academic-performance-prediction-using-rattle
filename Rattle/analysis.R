# Student Academic Performance Prediction Using Rattle
# Run in the extracted Rattle folder with Rscript analysis.R or source("analysis.R").
# For the website-only download, put the original student-mat.csv and
# student-por.csv files from https://doi.org/10.24432/C5TG7T inside source/.
# Requires R >= 3.6 and the recommended rpart package. No downloads.
if (getRversion() < "3.6.0") stop("Use R 3.6 or later.")
if (!requireNamespace("rpart", quietly = TRUE))
  stop("Install rpart first with install.packages('rpart').")
if (!file.exists("source/student-mat.csv"))
  stop("Run from the Rattle folder with both original UCI files in source/.")

out <- "rerun"
dir.create(out, showWarnings = FALSE)
save_csv <- function(x, name) {
  write.csv(x, file.path(out, name), row.names = FALSE, na = "")
}
labels <- c("Pass", "Under10")
as_outcome <- function(under) factor(ifelse(under, "Under10", "Pass"), levels = labels)
RNGkind("Mersenne-Twister", "Inversion", "Rejection")

# Accuracy uses all cases. The other three metrics use Under10 as the event.
metrics <- function(actual, guessed, course, part, method) {
  tab <- table(factor(actual, levels = labels), factor(guessed, levels = labels))
  tn <- tab[1, 1]
  fp <- tab[1, 2]
  fn <- tab[2, 1]
  tp <- tab[2, 2]
  stopifnot(sum(tab) == length(actual))
  data.frame(course, part, method, n = sum(tab), tp, fp, fn, tn,
             accuracy = (tp + tn) / sum(tab),
             precision = if (tp + fp > 0) tp / (tp + fp) else NA_real_,
             recall = tp / (tp + fn),
             f1 = 2 * tp / (2 * tp + fp + fn))
}

run_course <- function(code, course, size) {
  raw <- read.csv(paste0("source/student-", code, ".csv"), sep = ";")
  stopifnot(nrow(raw) == size, ncol(raw) == 33, !anyNA(raw),
            !anyDuplicated(raw), all(raw$G1 %in% 0:20), all(raw$G3 %in% 0:20),
            all(raw$studytime %in% 1:4), all(raw$failures %in% 0:3))
  # Preserve source row order. Keep zero final grades. Study time is ordinal.
  d <- data.frame(first_grade = raw$G1, past_failures = raw$failures,
                  study_band = raw$studytime, outcome = as_outcome(raw$G3 < 10))
  save_csv(d, paste0(course, ".csv"))
  if (file.exists(paste0(course, ".csv"))) {
    shipped <- read.csv(paste0(course, ".csv"), stringsAsFactors = FALSE)
    stopifnot(identical(shipped, transform(d, outcome = as.character(outcome))))
  }

  # Rattle 6 split. Sample training rows, sample validation from the remainder,
  # then use the remaining observations for the final test.
  set.seed(42)
  n <- nrow(d)
  train <- sample(n, floor(0.60 * n))
  valid <- sample(setdiff(seq_len(n), train), floor(0.20 * n))
  test <- setdiff(seq_len(n), c(train, valid))
  stopifnot(identical(sort(c(train, valid, test)), seq_len(n)))
  part <- rep("test", n)
  part[train] <- "train"
  part[valid] <- "validation"
  save_csv(data.frame(source_row = seq_len(n), partition = part, outcome = d$outcome),
           paste0(course, "_partition.csv"))
  tr <- d[train, ]
  stopifnot(sum(tr$outcome == "Pass") > nrow(tr) / 2)
  tree <- rpart::rpart(outcome ~ ., data = tr, method = "class",
    parms = list(split = "information"),
    control = rpart::rpart.control(minsplit = 20, minbucket = 7, maxdepth = 30,
      cp = 0.01, usesurrogate = 0, maxsurrogate = 0), model = TRUE)
  logit <- glm(outcome ~ ., data = tr, family = binomial(link = "logit"))
  stopifnot(logit$converged)
  save_csv(data.frame(term = names(coef(logit)), value = unname(coef(logit))),
           paste0(course, "_coeff.csv"))
  # Exhaustive predictions for verifying the browser implementation.
  grid <- expand.grid(first_grade = 0:20, past_failures = 0:3, study_band = 1:4)
  grid$logit <- predict(logit, grid, type = "response")
  grid$tree <- predict(tree, grid, type = "prob")[, "Under10"]
  save_csv(grid, paste0(course, "_grid.csv"))
  capture.output(print(tree, digits = 5), print(summary(logit)),
                 file = file.path(out, paste0(course, "_models.txt")))
  score <- function(ix, name) {
    held <- d[ix, ]
    x <- held[, 1:3]
    p_tree <- predict(tree, x, type = "prob")[, "Under10"]
    p_logit <- predict(logit, x, type = "response")
    guesses <- list(always_pass = as_outcome(rep(FALSE, length(ix))),
                    grade_rule = as_outcome(x$first_grade < 10),
                    tree = predict(tree, x, type = "class"),
                    logit = as_outcome(p_logit > 0.50))
    stopifnot(all(is.finite(p_tree)), all(is.finite(p_logit)))
    rows <- data.frame(source_row = ix, partition = name, actual = held$outcome,
                       guesses, tree_p_under10 = unname(p_tree),
                       logit_p_under10 = unname(p_logit), row.names = NULL)
    results <- do.call(rbind, lapply(names(guesses), function(m)
      metrics(held$outcome, guesses[[m]], course, name, m)))
    list(rows = rows, results = results)
  }
  # Choose between fitted models on validation F1. Break ties in favour of
  # the tree. No refitting or threshold changes after selection.
  va <- score(valid, "validation")
  candidates <- subset(va$results, method %in% c("tree", "logit"))
  chosen <- candidates$method[which.max(candidates$f1)]
  te <- score(test, "test")
  save_csv(rbind(va$rows, te$rows), paste0(course, "_predictions.csv"))
  all_results <- rbind(va$results, te$results)
  all_results$selected <- all_results$method == chosen
  cat("\n", course, " - selected on validation F1: ", chosen, "\n", sep = "")
  print(table(Partition = part, Outcome = d$outcome))
  print(table(Actual = te$rows$actual, Predicted = te$rows[[chosen]]))
  all_results
}

results <- rbind(run_course("mat", "math", 395L),
                 run_course("por", "portuguese", 649L))
save_csv(results, "metrics.csv")
print(results, digits = 4, row.names = FALSE)
capture.output(sessionInfo(), file = file.path(out, "session.txt"))
cat("\nRebuilt data, split assignments, models, predictions and metrics in rerun/.\n")
