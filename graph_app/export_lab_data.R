#!/usr/bin/env Rscript
# Export verified R statistical outputs + stratified real sample of HelpSteer2
# into graph_app/data/lab-data.js for the Interactive Multicollinearity Lab.

suppressPackageStartupMessages({
  library(jsonlite)
})

args_all <- commandArgs(trailingOnly = FALSE)
file_arg <- grep("^--file=", args_all, value = TRUE)
script_dir <- if (length(file_arg) > 0) dirname(normalizePath(sub("^--file=", "", file_arg[1]))) else getwd()
repo_root <- normalizePath(file.path(script_dir, ".."))

results_path <- file.path(repo_root, "seminar", "film", "results.json")
csv_path     <- file.path(repo_root, "data", "real_clef_reward.csv")
out_path     <- file.path(script_dir, "data", "lab-data.js")

if (!file.exists(results_path)) stop("Missing seminar/film/results.json")
if (!file.exists(csv_path))     stop("Missing data/real_clef_reward.csv")

res <- fromJSON(results_path, simplifyVector = FALSE)
df  <- read.csv(csv_path, stringsAsFactors = FALSE)

rubrics_9b  <- c("X1_correctness", "X2_relevance", "X3_coherence", "X4_depth",
                 "X5_clarity", "X6_instruction_following", "X7_completeness",
                 "X8_conciseness", "X9_formatting", "X10_tone")
rubrics_27b <- paste0("clef27b_", rubrics_9b)

cor_9b  <- round(cor(df[, rubrics_9b],  use = "complete.obs"), 3)
cor_27b <- round(cor(df[, rubrics_27b], use = "complete.obs"), 3)

# Domain & Length breakdown from real dataset (N = 2,000)
domain_stats <- lapply(split(df, df$Task_Domain), function(sub) {
  list(
    domain = sub$Task_Domain[1],
    n = nrow(sub),
    mean_y = round(mean(sub$Y_true), 3),
    mean_9b = round(mean(rowMeans(sub[, rubrics_9b])), 3),
    mean_27b = round(mean(rowMeans(sub[, rubrics_27b])), 3),
    mean_words = round(mean(sub$word_count), 1)
  )
})

# Stratified 80-row real sample (20 per Task_Domain) for the interactive Data Explorer
set.seed(42)
sample_rows <- do.call(rbind, lapply(split(df, df$Task_Domain), function(sub) {
  k <- min(20L, nrow(sub))
  sub[sample.int(nrow(sub), k), , drop = FALSE]
}))
sample_rows <- sample_rows[order(sample_rows$sample_id), ]

records <- lapply(seq_len(nrow(sample_rows)), function(i) {
  r <- sample_rows[i, ]
  scores_9b  <- as.numeric(r[, rubrics_9b])
  scores_27b <- as.numeric(r[, rubrics_27b])
  list(
    id = as.integer(r$sample_id),
    y = as.numeric(r$Y_true),
    domain = r$Task_Domain,
    length_tier = r$Response_Length_Tier,
    words = as.integer(r$word_count),
    human = list(
      correctness = as.numeric(r$human_correctness),
      coherence = as.numeric(r$human_coherence),
      complexity = as.numeric(r$human_complexity),
      verbosity = as.numeric(r$human_verbosity)
    ),
    clef9b = round(scores_9b, 3),
    clef27b = round(scores_27b, 3),
    mean_9b = round(mean(scores_9b), 3),
    sd_9b = round(sd(scores_9b), 3),
    mean_27b = round(mean(scores_27b), 3),
    sd_27b = round(sd(scores_27b), 3)
  )
})

# RQ1 verified Partial F-test & Dummy coefficients (computed directly in R on train split)
source(file.path(repo_root, "r_analysis", "00_data_prep.R"))
prep <- load_and_split_data(csv_path)
tr <- prep$train
form_full <- as.formula(paste("Y_true ~", paste(c(rubrics_9b, "Task_Domain", "Response_Length_Tier"), collapse = " + ")))
form_nodom <- as.formula(paste("Y_true ~", paste(c(rubrics_9b, "Response_Length_Tier"), collapse = " + ")))
form_nolen <- as.formula(paste("Y_true ~", paste(c(rubrics_9b, "Task_Domain"), collapse = " + ")))
m_full <- lm(form_full, data = tr)
a_dom <- anova(lm(form_nodom, data = tr), m_full)
a_len <- anova(lm(form_nolen, data = tr), m_full)
coef_mat <- summary(m_full)$coefficients
dummy_terms <- grep("^(Task_Domain|Response_Length_Tier)", rownames(coef_mat), value = TRUE)
dummy_coefs <- lapply(dummy_terms, function(term) {
  list(
    term = term,
    estimate = round(unname(coef_mat[term, 1]), 4),
    se = round(unname(coef_mat[term, 2]), 4),
    t = round(unname(coef_mat[term, 3]), 3),
    p = signif(unname(coef_mat[term, 4]), 3)
  )
})

commit <- tryCatch(system2("git", c("-C", repo_root, "rev-parse", "--short", "HEAD"), stdout = TRUE), error = function(e) "unknown")

payload <- list(
  meta = list(
    n_total = nrow(df),
    n_train = nrow(tr),
    n_test = nrow(prep$test),
    commit = commit[1],
    rubrics = rubrics_9b,
    rubric_short = c("Correctness", "Relevance", "Coherence", "Depth", "Clarity",
                     "Instruction", "Completeness", "Conciseness", "Formatting", "Tone"),
    human_labels = c("Correctness", "Coherence", "Complexity", "Verbosity"),
    matched_rubrics = c("X1 Correctness", "X3 Coherence", "X4 Depth", "X8 Conciseness")
  ),
  rq1 = list(
    domain_f = round(a_dom$F[2], 3),
    domain_p = signif(a_dom$`Pr(>F)`[2], 3),
    length_f = round(a_len$F[2], 3),
    length_p = signif(a_len$`Pr(>F)`[2], 3),
    dummy_coefs = dummy_coefs,
    domain_stats = unname(domain_stats)
  ),
  cor_9b = unname(lapply(seq_len(nrow(cor_9b)), function(i) as.numeric(cor_9b[i, ]))),
  cor_27b = unname(lapply(seq_len(nrow(cor_27b)), function(i) as.numeric(cor_27b[i, ]))),
  results = res,
  samples = records
)

dir.create(dirname(out_path), recursive = TRUE, showWarnings = FALSE)
writeLines(
  paste0("window.LAB_DATA = ", toJSON(payload, auto_unbox = TRUE, digits = 6), ";"),
  out_path
)
cat(sprintf("[export_lab_data.R] Exported verified R lab payload (%d samples, 10x10 cor, RQ1-RQ4) -> %s\n",
            length(records), out_path))
