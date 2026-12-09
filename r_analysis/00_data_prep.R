# ==============================================================================
# 00_data_prep.R
# Deep data-preparation module: validates schema, encodes reference factors,
# performs deterministic stratified 80/20 split (seed = 42), and builds the
# shared model formula & design matrices ONCE for all downstream R modules.
# ==============================================================================

suppressPackageStartupMessages({
  library(tidyverse)
})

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

TASK_DOMAIN_LEVELS <- c("General_QA", "Coding", "Math_Reasoning", "Creative_Writing")
LENGTH_TIER_LEVELS <- c("Short", "Medium", "Verbose")

REQUIRED_COLUMNS <- c(
  "sample_id", "Y_true", "Task_Domain", "Response_Length_Tier", "word_count",
  RUBRIC_VARS,
  "clairic_clean_p50", "clairic_clean_p10", "clairic_clean_p90",
  "clairic_collinear_p50", "clairic_collinear_p10", "clairic_collinear_p90",
  "clairic_clean_truncated", "clairic_collinear_truncated"
)

load_and_split_data <- function(
    csv_path = "data/ai_eval_multicollinearity.csv",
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

  # Fail-fast schema & missing-value validation at the Python -> R seam
  missing_cols <- setdiff(REQUIRED_COLUMNS, names(df))
  if (length(missing_cols) > 0) {
    stop("Dataset missing required columns: ", paste(missing_cols, collapse = ", "))
  }
  if (anyNA(df[, REQUIRED_COLUMNS])) {
    stop("Dataset contains NA values in required columns.")
  }

  # Exact factor encoding & reference levels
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

  # Single source of truth for full regression formula & design matrices
  form_full <- as.formula(paste(
    "Y_true ~", paste(RUBRIC_VARS, collapse = " + "),
    "+ Task_Domain + Response_Length_Tier"
  ))

  X_train <- model.matrix(form_full, data = train_df)[, -1, drop = FALSE]
  y_train <- train_df$Y_true
  X_test  <- model.matrix(form_full, data = test_df)[, -1, drop = FALSE]
  y_test  <- test_df$Y_true

  list(
    csv_path = csv_path,
    full_df = df,
    train_df = train_df,
    test_df = test_df,
    rubric_vars = RUBRIC_VARS,
    form_full = form_full,
    X_train = X_train,
    y_train = y_train,
    X_test = X_test,
    y_test = y_test
  )
}

get_output_dir <- function(base = "r_analysis/outputs") {
  out_dir <- if (dir.exists("r_analysis")) base else "outputs"
  if (!dir.exists(out_dir)) dir.create(out_dir, recursive = TRUE)
  out_dir
}
