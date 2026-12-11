# ==============================================================================
# 00_data_prep.R
# Deep data-preparation module: validates schema, enforces strict anti-leakage
# (human_* NEVER enters AI Reward Model X), encodes reference factors,
# performs stratified 80/20 Train/Test split (seed = 42), and provides
# `assert_real_data()` to prevent knitting reports on mock data.
# ==============================================================================

suppressPackageStartupMessages({
  library(tidyverse)
})

HUMAN_VARS <- c(
  "human_correctness",
  "human_coherence",
  "human_complexity",
  "human_verbosity"
)

RUBRIC_VARS <- c(
  "X1_correctness",
  "X2_relevance",
  "X3_coherence",
  "X4_depth",
  "X5_clarity",
  "X6_instruction_following",
  "X7_completeness",
  "X8_conciseness",
  "X9_formatting",
  "X10_tone"
)

CLEF27B_VARS <- paste0("clef27b_", RUBRIC_VARS)

MATCHED_4_RUBRICS <- c(
  "X1_correctness",
  "X3_coherence",
  "X4_depth",
  "X8_conciseness"
)

TASK_DOMAIN_LEVELS <- c("General_QA", "Coding", "Math_Reasoning", "Creative_Writing")
LENGTH_TIER_LEVELS <- c("Short", "Medium", "Verbose")

REQUIRED_BASE_COLUMNS <- c(
  "sample_id", "Y_true",
  HUMAN_VARS,
  "Task_Domain", "Response_Length_Tier", "word_count",
  RUBRIC_VARS
)

build_design_bundle <- function(train_df, test_df, predictor_cols) {
  # Strict Anti-Leakage Guard: human_* columns must NEVER enter AI Reward Model X
  leaked_human <- intersect(predictor_cols, HUMAN_VARS)
  if (length(leaked_human) > 0) {
    stop("ANTI-LEAKAGE VIOLATION: human_* columns detected in predictors: ",
         paste(leaked_human, collapse = ", "))
  }

  form_full <- as.formula(paste(
    "Y_true ~", paste(predictor_cols, collapse = " + "),
    "+ Task_Domain + Response_Length_Tier"
  ))

  X_train <- model.matrix(form_full, data = train_df)[, -1, drop = FALSE]
  y_train <- train_df$Y_true
  X_test  <- model.matrix(form_full, data = test_df)[, -1, drop = FALSE]
  y_test  <- test_df$Y_true

  if (any(colnames(X_train) %in% HUMAN_VARS)) {
    stop("ANTI-LEAKAGE VIOLATION: human_* column found inside X_train design matrix!")
  }

  list(
    predictor_cols = predictor_cols,
    form_full = form_full,
    X_train = X_train,
    y_train = y_train,
    X_test = X_test,
    y_test = y_test
  )
}

rebind_design <- function(dat, predictor_cols) {
  design <- build_design_bundle(dat$train_df, dat$test_df, predictor_cols)
  modifyList(dat, list(
    rubric_vars = predictor_cols,
    form_full = design$form_full,
    X_train = design$X_train,
    y_train = design$y_train,
    X_test = design$X_test,
    y_test = design$y_test
  ))
}

load_and_split_data <- function(
    csv_path = "data/real_clef_reward.csv",
    train_frac = 0.80,
    seed = 42
) {
  if (!file.exists(csv_path)) {
    alt_path <- file.path("..", csv_path)
    if (file.exists(alt_path)) {
      csv_path <- alt_path
    } else {
      stop("Dataset not found at: ", csv_path)
    }
  }

  df <- readr::read_csv(csv_path, show_col_types = FALSE)

  missing_cols <- setdiff(REQUIRED_BASE_COLUMNS, names(df))
  if (length(missing_cols) > 0) {
    stop("Dataset missing required columns: ", paste(missing_cols, collapse = ", "))
  }
  if (anyNA(df[, REQUIRED_BASE_COLUMNS])) {
    stop("Dataset contains NA values in required base columns.")
  }

  has_clef27b <- all(CLEF27B_VARS %in% names(df)) && !anyNA(df[, CLEF27B_VARS])
  is_mock <- ("is_mock" %in% names(df)) && any(as.logical(df$is_mock), na.rm = TRUE)

  df <- df %>%
    mutate(
      Task_Domain = factor(Task_Domain, levels = TASK_DOMAIN_LEVELS),
      Task_Domain = relevel(Task_Domain, ref = "General_QA"),
      Response_Length_Tier = factor(Response_Length_Tier, levels = LENGTH_TIER_LEVELS),
      Response_Length_Tier = relevel(Response_Length_Tier, ref = "Short")
    )

  if (anyNA(df$Task_Domain) || anyNA(df$Response_Length_Tier)) {
    stop("Unexpected factor levels found in Task_Domain or Response_Length_Tier.")
  }

  # Stratified 80/20 Train/Test split on Task_Domain
  set.seed(seed)
  train_ids <- df %>%
    group_by(Task_Domain) %>%
    slice_sample(prop = train_frac) %>%
    pull(sample_id)

  train_df <- df %>% filter(sample_id %in% train_ids) %>% arrange(sample_id)
  test_df  <- df %>% filter(!sample_id %in% train_ids) %>% arrange(sample_id)

  design_9b <- build_design_bundle(train_df, test_df, RUBRIC_VARS)

  list(
    csv_path = csv_path,
    is_mock = is_mock,
    has_clef27b = has_clef27b,
    full_df = df,
    train_df = train_df,
    test_df = test_df,
    human_vars = HUMAN_VARS,
    rubric_vars = RUBRIC_VARS,
    matched_4_rubrics = MATCHED_4_RUBRICS,
    clef27b_vars = CLEF27B_VARS,
    form_full = design_9b$form_full,
    X_train = design_9b$X_train,
    y_train = design_9b$y_train,
    X_test = design_9b$X_test,
    y_test = design_9b$y_test
  )
}

assert_real_data <- function(dat) {
  if (isTRUE(dat$is_mock)) {
    stop(
      "REFUSING TO KNIT REPORT ON MOCK DATA (`is_mock == TRUE`). ",
      "Run Colab extraction to produce `data/real_clef_reward.csv` first."
    )
  }
  if (!grepl("real_clef_reward\\.csv$", basename(dat$csv_path))) {
    stop(
      "REFUSING TO KNIT REPORT: expected `real_clef_reward.csv`, got `",
      basename(dat$csv_path), "`."
    )
  }
  invisible(TRUE)
}

get_output_dir <- function(base = "r_analysis/outputs") {
  out_dir <- if (dir.exists("r_analysis")) base else "outputs"
  if (!dir.exists(out_dir)) dir.create(out_dir, recursive = TRUE)
  out_dir
}
