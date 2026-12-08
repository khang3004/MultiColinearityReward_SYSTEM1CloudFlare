# ==============================================================================
# 01_dummy_and_diagnostics.R
# Section 1-3: Dummy Variable Trap, Proper J-1 Encoding, Partial F-Tests,
# Type I vs Type III SS, Interaction Mean-Centering, GVIF, Condition Number,
# and Classic Multicollinearity Paradox Check.
# ==============================================================================

suppressPackageStartupMessages({
  library(tidyverse)
  library(car)
  library(corrplot)
  library(broom)
})

source_prep <- if (file.exists("r_analysis/00_data_prep.R")) {
  "r_analysis/00_data_prep.R"
} else {
  "00_data_prep.R"
}
source(source_prep)

run_diagnostics <- function(csv_path = "data/ai_eval_multicollinearity.csv") {
  out_dir <- get_output_dir()
  dat <- load_and_split_data(csv_path = csv_path, train_frac = 0.80, seed = 42)
  train_df <- dat$train_df
  test_df  <- dat$test_df
  rubric_vars <- dat$rubric_vars

  cat("=================================================================\n")
  cat("01. DUMMY VARIABLES & MULTICOLLINEARITY DIAGNOSTICS\n")
  cat("=================================================================\n")
  cat(sprintf("Total N = %d | Train = %d | Test = %d\n",
              nrow(dat$full_df), nrow(train_df), nrow(test_df)))

  # ----------------------------------------------------------------------------
  # 1. Dummy Variable Trap Demonstration (Intercept + ALL J=4 Domain Dummies)
  # ----------------------------------------------------------------------------
  train_trap <- train_df %>%
    mutate(
      D_General_QA       = as.integer(Task_Domain == "General_QA"),
      D_Coding           = as.integer(Task_Domain == "Coding"),
      D_Math_Reasoning   = as.integer(Task_Domain == "Math_Reasoning"),
      D_Creative_Writing = as.integer(Task_Domain == "Creative_Writing")
    )

  X_trap <- cbind(
    Intercept = 1,
    D_General_QA = train_trap$D_General_QA,
    D_Coding = train_trap$D_Coding,
    D_Math_Reasoning = train_trap$D_Math_Reasoning,
    D_Creative_Writing = train_trap$D_Creative_Writing
  )
  XtX_trap <- crossprod(X_trap)
  det_trap <- det(XtX_trap)
  rank_trap <- qr(X_trap)$rank
  ncol_trap <- ncol(X_trap)

  mod_trap <- lm(
    Y_true ~ D_General_QA + D_Coding + D_Math_Reasoning + D_Creative_Writing,
    data = train_trap
  )

  cat("\n[1] Dummy Variable Trap Demonstration:\n")
  cat(sprintf("    Design matrix columns = %d, Matrix rank = %d (Rank deficient!)\n",
              ncol_trap, rank_trap))
  cat(sprintf("    det(X'X) = %.4e (Singular matrix)\n", det_trap))
  cat("    lm() coefficients (notice aliased NA):\n")
  print(coef(mod_trap))

  # ----------------------------------------------------------------------------
  # 2. Proper J-1 Encoding Full OLS Model
  # ----------------------------------------------------------------------------
  form_full <- as.formula(paste(
    "Y_true ~", paste(rubric_vars, collapse = " + "),
    "+ Task_Domain + Response_Length_Tier"
  ))
  mod_full <- lm(form_full, data = train_df)
  tidy_full <- broom::tidy(mod_full, conf.int = TRUE)
  glance_full <- broom::glance(mod_full)

  cat("\n[2] Proper (J-1) OLS Model Summary:\n")
  cat(sprintf("    R^2 = %.4f, Adj R^2 = %.4f, Global F = %.2f (p = %.3e)\n",
              glance_full$r.squared, glance_full$adj.r.squared,
              glance_full$statistic, glance_full$p.value))

  # ----------------------------------------------------------------------------
  # 3. Joint Block Significance: Partial F-Tests & Type I vs Type III SS
  # ----------------------------------------------------------------------------
  mod_no_domain <- update(mod_full, . ~ . - Task_Domain)
  partial_f_domain <- anova(mod_no_domain, mod_full)

  mod_no_length <- update(mod_full, . ~ . - Response_Length_Tier)
  partial_f_length <- anova(mod_no_length, mod_full)

  anova_type1 <- anova(mod_full)
  anova_type3 <- car::Anova(mod_full, type = 3)

  # Also show Type I sensitivity to term ordering (Domain first vs Domain last)
  form_domain_first <- as.formula(paste(
    "Y_true ~ Task_Domain + Response_Length_Tier +",
    paste(rubric_vars, collapse = " + ")
  ))
  anova_type1_reordered <- anova(lm(form_domain_first, data = train_df))

  cat("\n[3] Partial F-test for Task_Domain block (H0: beta_D1 = beta_D2 = beta_D3 = 0):\n")
  print(partial_f_domain)
  cat("\n    Partial F-test for Response_Length_Tier block:\n")
  print(partial_f_length)

  # ----------------------------------------------------------------------------
  # 4. Interaction Term (X4_depth * Task_Domain) & Mean-Centering Fix
  # ----------------------------------------------------------------------------
  form_inter_raw <- update(form_full, . ~ . + X4_depth:Task_Domain)
  mod_inter_raw <- lm(form_inter_raw, data = train_df)
  gvif_inter_raw <- as.data.frame(suppressMessages(car::vif(mod_inter_raw))) %>%
    rownames_to_column("Term") %>%
    rename(GVIF_adj = `GVIF^(1/(2*Df))`)

  x4_mean <- mean(train_df$X4_depth)
  train_centered <- train_df %>%
    mutate(X4_depth_c = X4_depth - x4_mean)

  form_inter_c <- as.formula(paste(
    "Y_true ~",
    paste(setdiff(rubric_vars, "X4_depth"), collapse = " + "),
    "+ X4_depth_c + Task_Domain + Response_Length_Tier + X4_depth_c:Task_Domain"
  ))
  mod_inter_centered <- lm(form_inter_c, data = train_centered)
  gvif_inter_centered <- as.data.frame(suppressMessages(car::vif(mod_inter_centered))) %>%
    rownames_to_column("Term") %>%
    rename(GVIF_adj = `GVIF^(1/(2*Df))`)

  partial_f_inter <- anova(mod_full, mod_inter_raw)

  cat("\n[4] Interaction Mean-Centering GVIF Comparison (Task_Domain & Interaction):\n")
  cat("    Before centering:\n")
  print(gvif_inter_raw %>% filter(str_detect(Term, "X4_depth|Task_Domain")))
  cat("    After mean-centering X4_depth:\n")
  print(gvif_inter_centered %>% filter(str_detect(Term, "X4_depth|Task_Domain")))

  # ----------------------------------------------------------------------------
  # 5. Multicollinearity Diagnostics: Correlation Heatmap, GVIF, SVD Kappa, Paradox
  # ----------------------------------------------------------------------------
  cor_mat <- cor(train_df[, rubric_vars])
  png(file.path(out_dir, "fig01_corr_heatmap.png"), width = 1800, height = 1600, res = 220)
  corrplot::corrplot(
    cor_mat,
    method = "color",
    type = "upper",
    order = "hclust",
    addCoef.col = "black",
    number.cex = 0.78,
    tl.col = "black",
    tl.srt = 45,
    col = colorRampPalette(c("#2166AC", "#F7F7F7", "#B2182B"))(200),
    title = "Pairwise Pearson Correlations Among Rubric Predictors (X1..X10)",
    mar = c(0, 0, 2, 0)
  )
  dev.off()

  # GVIF table for main full model
  gvif_full <- as.data.frame(car::vif(mod_full)) %>%
    rownames_to_column("Predictor") %>%
    rename(GVIF_adj = `GVIF^(1/(2*Df))`) %>%
    mutate(
      Equivalent_VIF = GVIF_adj^2,
      Severity = case_when(
        GVIF_adj >= sqrt(10) ~ "Severe (GVIF_adj >= sqrt(10))",
        GVIF_adj >= sqrt(5)  ~ "High (GVIF_adj >= sqrt(5))",
        TRUE                 ~ "Moderate/Low"
      )
    ) %>%
    arrange(desc(GVIF_adj))

  cat("\n[5] GVIF Table (Main Model):\n")
  print(gvif_full)

  # SVD & Condition Number on standardized design matrix (excluding intercept)
  X_design <- model.matrix(mod_full)[, -1, drop = FALSE]
  X_scaled <- scale(X_design)
  svd_res <- svd(X_scaled)
  eigenvalues <- (svd_res$d^2) / (nrow(X_scaled) - 1)
  cond_indices <- sqrt(max(eigenvalues) / eigenvalues)
  kappa_val <- max(cond_indices)

  svd_table <- tibble(
    Component = seq_along(eigenvalues),
    Singular_Value = svd_res$d,
    Eigenvalue = eigenvalues,
    Condition_Index = cond_indices
  )

  cat(sprintf("\n    Condition Number kappa(X_tilde) = %.2f (min eigenvalue = %.4f)\n",
              kappa_val, min(eigenvalues)))

  # Classic Paradox Check: bivariate r(X_j, Y) vs OLS beta_j & p-value
  bivar_r <- map_dbl(rubric_vars, ~ cor(train_df[[.x]], train_df$Y_true))
  paradox_tbl <- tidy_full %>%
    filter(term %in% rubric_vars) %>%
    mutate(
      Bivariate_r_with_Y = bivar_r[match(term, rubric_vars)],
      Sign_Flip = (Bivariate_r_with_Y > 0.2 & estimate < 0) |
        (Bivariate_r_with_Y < -0.2 & estimate > 0),
      Paradox_Insignificant = (p.value > 0.05) & (abs(Bivariate_r_with_Y) > 0.4)
    ) %>%
    select(term, Bivariate_r_with_Y, estimate, std.error, statistic, p.value,
           Sign_Flip, Paradox_Insignificant)

  cat("\n[6] Classic Multicollinearity Paradox Check (Global F p < 0.001 vs Individual t-tests):\n")
  print(paradox_tbl, n = Inf)

  results <- list(
    train_n = nrow(train_df),
    test_n = nrow(test_df),
    trap = list(
      ncol = ncol_trap,
      rank = rank_trap,
      det_XtX = det_trap,
      coefs = coef(mod_trap)
    ),
    mod_full = mod_full,
    tidy_full = tidy_full,
    glance_full = glance_full,
    partial_f_domain = partial_f_domain,
    partial_f_length = partial_f_length,
    partial_f_inter = partial_f_inter,
    anova_type1 = anova_type1,
    anova_type1_reordered = anova_type1_reordered,
    anova_type3 = anova_type3,
    gvif_inter_raw = gvif_inter_raw,
    gvif_inter_centered = gvif_inter_centered,
    x4_mean = x4_mean,
    cor_mat = cor_mat,
    gvif_full = gvif_full,
    svd_table = svd_table,
    kappa = kappa_val,
    paradox_tbl = paradox_tbl
  )

  saveRDS(results, file.path(out_dir, "01_diagnostics_results.rds"))
  cat("\n[Saved] ", file.path(out_dir, "01_diagnostics_results.rds"), "\n")
  invisible(results)
}

if (sys.nframe() == 0) {
  run_diagnostics()
}
