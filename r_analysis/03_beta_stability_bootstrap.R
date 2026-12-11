# ==============================================================================
# 03_beta_stability_bootstrap.R
# Pure bootstrap stability module (RQ3B — GRPO Reward Weight Stability):
#   - Non-parametric Pairs Bootstrap (R = 1000, seed = 42) on Train set for
#     OLS, Ridge (fixed lambda_min), and Lasso (fixed lambda_min).
#   - Computes Bootstrap Mean, Bootstrap SE, 95% Percentile CI [q2.5, q97.5],
#     CI Width (% reduction Ridge vs. OLS), and Sign-Flip Rate (%).
#   - Generates publication-grade Forest / Error-Bar Plot (`fig06`).
# ==============================================================================

suppressPackageStartupMessages({
  library(tidyverse)
  library(glmnet)
})

if (!exists("load_and_split_data", mode = "function")) {
  source(if (file.exists("r_analysis/00_data_prep.R")) "r_analysis/00_data_prep.R" else "00_data_prep.R")
}
if (!exists("run_models_and_pcr", mode = "function")) {
  source(if (file.exists("r_analysis/02_models_and_pcr.R")) "r_analysis/02_models_and_pcr.R" else "02_models_and_pcr.R")
}

run_beta_stability_bootstrap <- function(
    dat,
    res02 = NULL,
    R_boot = 1000,
    seed = 42,
    save_outputs = FALSE,
    out_dir = get_output_dir()
) {
  if (is.null(res02)) {
    res02 <- run_models_and_pcr(dat, save_outputs = FALSE)
  }

  X_train <- dat$X_train
  y_train <- dat$y_train
  rubric_vars <- dat$rubric_vars
  n_train <- nrow(X_train)
  p_rub <- length(rubric_vars)

  lambda_ridge <- res02$lambda_ridge_min
  lambda_lasso <- res02$lambda_lasso_min

  # Marginal sign reference: sign(r(X_j, Y_true)) on Train set
  marg_cor <- sapply(rubric_vars, function(v) cor(dat$train_df[[v]], y_train))
  marg_sign <- sign(marg_cor)

  boot_ols   <- matrix(NA_real_, nrow = R_boot, ncol = p_rub, dimnames = list(NULL, rubric_vars))
  boot_ridge <- matrix(NA_real_, nrow = R_boot, ncol = p_rub, dimnames = list(NULL, rubric_vars))
  boot_lasso <- matrix(NA_real_, nrow = R_boot, ncol = p_rub, dimnames = list(NULL, rubric_vars))

  set.seed(seed)
  for (b in seq_len(R_boot)) {
    idx <- sample.int(n_train, size = n_train, replace = TRUE)
    Xb <- X_train[idx, , drop = FALSE]
    yb <- y_train[idx]

    # Fast OLS via lm.fit (handles rank deficiency safely if rare dummy empty)
    ols_fit <- lm.fit(x = cbind(1, Xb), y = yb)
    b_ols <- ols_fit$coefficients[-1]
    boot_ols[b, ] <- b_ols[rubric_vars]

    # Ridge at fixed lambda_min
    fit_r <- glmnet::glmnet(Xb, yb, alpha = 0, lambda = lambda_ridge, standardize = TRUE)
    b_r <- as.numeric(coef(fit_r))[-1]
    names(b_r) <- colnames(Xb)
    boot_ridge[b, ] <- b_r[rubric_vars]

    # Lasso at fixed lambda_min
    fit_l <- glmnet::glmnet(Xb, yb, alpha = 1, lambda = lambda_lasso, standardize = TRUE)
    b_l <- as.numeric(coef(fit_l))[-1]
    names(b_l) <- colnames(Xb)
    boot_lasso[b, ] <- b_l[rubric_vars]
  }

  summarize_boot <- function(mat, model_label) {
    tibble(
      Model = model_label,
      Predictor = rubric_vars,
      Marginal_r_Y = as.numeric(marg_cor[rubric_vars]),
      Boot_Mean = apply(mat, 2, mean, na.rm = TRUE),
      Boot_SE = apply(mat, 2, sd, na.rm = TRUE),
      CI_Low = apply(mat, 2, quantile, probs = 0.025, na.rm = TRUE),
      CI_High = apply(mat, 2, quantile, probs = 0.975, na.rm = TRUE),
      CI_Width = CI_High - CI_Low,
      Sign_Flip_Rate_Pct = sapply(seq_along(rubric_vars), function(j) {
        vals <- mat[, j]
        vals <- vals[!is.na(vals)]
        # Non-zero opposite sign counts as sign flip (for Lasso, exact 0 is pruned, not a negative hack)
        100 * mean(sign(vals) == -marg_sign[j])
      }),
      Zero_Rate_Pct = sapply(seq_along(rubric_vars), function(j) {
        vals <- mat[, j]
        vals <- vals[!is.na(vals)]
        100 * mean(abs(vals) < 1e-8)
      })
    )
  }

  boot_long <- bind_rows(
    summarize_boot(boot_ols,   "OLS"),
    summarize_boot(boot_ridge, "Ridge"),
    summarize_boot(boot_lasso, "Lasso")
  ) %>%
    mutate(Model = factor(Model, levels = c("OLS", "Ridge", "Lasso")))

  # Width reduction table: Ridge vs. OLS per rubric
  width_reduction_tbl <- boot_long %>%
    filter(Model %in% c("OLS", "Ridge")) %>%
    select(Predictor, Model, Boot_SE, CI_Width, Sign_Flip_Rate_Pct) %>%
    pivot_wider(names_from = Model, values_from = c(Boot_SE, CI_Width, Sign_Flip_Rate_Pct)) %>%
    mutate(
      Width_Reduction_Pct = 100 * (CI_Width_OLS - CI_Width_Ridge) / CI_Width_OLS,
      SE_Reduction_Pct = 100 * (Boot_SE_OLS - Boot_SE_Ridge) / Boot_SE_OLS
    ) %>%
    arrange(desc(Width_Reduction_Pct))

  summary_by_model <- boot_long %>%
    group_by(Model) %>%
    summarise(
      Mean_Boot_SE = mean(Boot_SE),
      Mean_CI_Width = mean(CI_Width),
      Mean_Sign_Flip_Pct = mean(Sign_Flip_Rate_Pct),
      Max_Sign_Flip_Pct = max(Sign_Flip_Rate_Pct),
      Predictors_With_Flip_gt_5pct = sum(Sign_Flip_Rate_Pct > 5),
      .groups = "drop"
    )

  # Publication-grade Forest / Error-Bar Plot
  pred_order <- boot_long %>%
    filter(Model == "Ridge") %>%
    arrange(Boot_Mean) %>%
    pull(Predictor)

  p_forest <- boot_long %>%
    mutate(Predictor = factor(Predictor, levels = pred_order)) %>%
    ggplot(aes(y = Predictor, x = Boot_Mean, xmin = CI_Low, xmax = CI_High, color = Model, shape = Model)) +
    geom_vline(xintercept = 0, linetype = "dashed", color = "#374151", linewidth = 0.8) +
    geom_errorbar(
      orientation = "y",
      width = 0.22,
      linewidth = 0.85,
      position = position_dodge(width = 0.58)
    ) +
    geom_point(size = 2.6, position = position_dodge(width = 0.58)) +
    scale_color_manual(values = c("OLS" = "#D62728", "Ridge" = "#1F77B4", "Lasso" = "#2CA02C")) +
    labs(
      title = sprintf("95%% Pairs Bootstrap CIs for Rubric Weights (R = %d)", R_boot),
      subtitle = "Dashed line at 0 marks Reward-Hacking sign-flip threshold in GRPO",
      x = expression(paste("Estimated Weight ", hat(beta)[j], " (95% Percentile CI)")),
      y = "Clef-9B Rubric Predictor",
      color = "Estimator",
      shape = "Estimator"
    ) +
    theme_minimal(base_size = 11) +
    theme(
      legend.position = "bottom",
      plot.title = element_text(face = "bold", size = 12),
      plot.subtitle = element_text(size = 9.5, color = "#4B5563"),
      plot.margin = margin(8, 12, 8, 8)
    )

  if (save_outputs) {
    ggsave(file.path(out_dir, "fig06_bootstrap_forest.png"), p_forest, width = 9.5, height = 6.2, dpi = 220)
  }

  list(
    R_boot = R_boot,
    boot_long = boot_long,
    width_reduction_tbl = width_reduction_tbl,
    summary_by_model = summary_by_model,
    p_forest = p_forest
  )
}

# Thin CLI adapter
if (sys.nframe() == 0) {
  args <- commandArgs(trailingOnly = TRUE)
  csv_path <- if (length(args) >= 1) args[1] else "data/real_clef_reward.csv"
  dat <- load_and_split_data(csv_path)
  res02 <- run_models_and_pcr(dat, save_outputs = FALSE)
  res03 <- run_beta_stability_bootstrap(dat, res02, R_boot = 1000, seed = 42, save_outputs = TRUE)

  cat("========================================================================\n")
  cat("03_beta_stability_bootstrap.R — RQ3B Pairs Bootstrap Stability (R=1000)\n")
  cat("========================================================================\n")
  print(res03$summary_by_model)
  cat("\nRidge vs. OLS CI Width Reduction (%):\n")
  print(res03$width_reduction_tbl %>% select(Predictor, CI_Width_OLS, CI_Width_Ridge, Width_Reduction_Pct, Sign_Flip_Rate_Pct_OLS, Sign_Flip_Rate_Pct_Ridge))
}
