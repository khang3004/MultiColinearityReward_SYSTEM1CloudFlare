# ==============================================================================
# 00_data_prep.R
# Shared data loading, factor encoding, and stratified 80/20 Train/Test split.
# Fixed seed (42) ensures exact reproducibility across all R analysis scripts.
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

load_and_split_data <- function(
    csv_path = "data/ai_eval_multicollinearity.csv",
    train_frac = 0.80,
    seed = 42
) {
  if (!file.exists(csv_path)) {
    # Allow running from inside r_analysis/
    alt_path <- file.path("..", csv_path)
    if (file.exists(alt_path)) {
      csv_path <- alt_path
    } else {
      stop("Dataset not found at: ", csv_path)
    }
  }

  df <- readr::read_csv(csv_path, show_col_types = FALSE)

  # Ensure exact factor encoding & reference levels
  df <- df %>%
    mutate(
      Task_Domain = factor(
        Task_Domain,
        levels = c("General_QA", "Coding", "Math_Reasoning", "Creative_Writing")
      ),
      Task_Domain = relevel(Task_Domain, ref = "General_QA"),
      Response_Length_Tier = factor(
        Response_Length_Tier,
        levels = c("Short", "Medium", "Verbose")
      ),
      Response_Length_Tier = relevel(Response_Length_Tier, ref = "Short")
    )

  # Stratified 80/20 Train/Test split on Task_Domain
  set.seed(seed)
  train_ids <- df %>%
    group_by(Task_Domain) %>%
    slice_sample(prop = train_frac) %>%
    pull(sample_id)

  train_df <- df %>% filter(sample_id %in% train_ids) %>% arrange(sample_id)
  test_df  <- df %>% filter(!sample_id %in% train_ids) %>% arrange(sample_id)

  list(
    full_df = df,
    train_df = train_df,
    test_df = test_df,
    rubric_vars = RUBRIC_VARS
  )
}

get_output_dir <- function(base = "r_analysis/outputs") {
  out_dir <- if (dir.exists("r_analysis")) base else "outputs"
  if (!dir.exists(out_dir)) dir.create(out_dir, recursive = TRUE)
  out_dir
}
