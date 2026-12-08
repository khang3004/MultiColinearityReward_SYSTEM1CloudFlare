# ==============================================================================
# 03_interval_calibration.R
# 80% Prediction Interval Calibration Audit (alpha = 0.20):
#   1. OLS Analytical 80% PI
#   2. Bootstrapped Ridge 80% PI (boot, R = 1000, parameter + residual variance)
#   3. Bootstrapped PCR 80% PI   (boot, R = 1000, parameter + residual variance)
#   4. Clairic-flash Scenario A (Clean) [p10, p90]
#   5. Clairic-flash Scenario B (Collinear) [p10, p90]
# Includes ECR, MIW, Winkler Score, Exact Binomial Test, McNemar's Test,
# Calibration Caterpillar Plot, and ECR vs. MIW Trade-off Scatter Plot.
# ==============================================================================

suppressPackageStartupMessages({
  library(tidyverse)
  library(glmnet)
  library(pls)
  library(boot)
})

source_prep <- if (file.exists("r_analysis/00_data_prep.R")) {
  "r_analysis/00_data_prep.R"
} else {
  "00_data_prep.R"
}
source(source_prep)

winkler_score <- function(y, L, U, alpha = 0.20) {
  (U - L) +
    (2 / alpha) * pmax(0, L - y) +
    (2 / alpha) * pmax(0, y - U)
}

evaluate_intervals <- function(method_name, y, point, L, U, alpha = 0.20) {
  covered <- (y >= L) & (y <= U)
  k_cov <- sum(covered)
  n_test <- length(y)
  bt <- binom.test(k_cov, n_test, p = 1 - alpha)
  ws <- winkler_score(y, L, U, alpha = alpha)

  tibble(
    Method = method_name,
    Test_RMSE = sqrt(mean((y - point)^2)),
    Test_MAE  = mean(abs(y - point)),
    Covered_k = k_cov,
    Test_n    = n_test,
    ECR       = mean(covered),
    ECR_CI_Lo = bt$conf.int[1],
    ECR_CI_Hi = bt$conf.int[2],
    MIW       = mean(U - L),
    Winkler_Score = mean(ws),
    Binom_p_value = bt$p.value,
    Calibrated_80pct = ifelse(bt$p.value >= 0.05, "Pass (p >= 0.05)", "Fail (p < 0.05)")
  )
}

run_interval_calibration <- function(
    csv_path = "data/ai_eval_multicollinearity.csv",
    R_boot = 1000,
    alpha = 0.20
) {
  out_dir <- get_output_dir()
  dat <- load_and_split_data(csv_path = csv_path, train_frac = 0.80, seed = 42)
  train_df <- dat$train_df
  test_df  <- dat$test_df
  rubric_vars <- dat$rubric_vars

  # Load tuned hyperparameters (lambda_ridge_min, l_opt) from Script 02 if available
  mod02_path <- file.path(out_dir, "02_models_results.rds")
  if (!file.exists(mod02_path)) {
    stop("Please run 02_models_and_pcr.R first so tuned Ridge lambda and PCR l_opt exist.")
  }
  res02 <- readRDS(mod02_path)

  form_full <- res02$form_full
  X_train <- model.matrix(form_full, data = train_df)[, -1, drop = FALSE]
  y_train <- train_df$Y_true
  X_test  <- model.matrix(form_full, data = test_df)[, -1, drop = FALSE]
  y_test  <- test_df$Y_true
  n_train <- nrow(X_train)
  n_test  <- nrow(X_test)

  lambda_ridge <- res02$lambda_ridge_min
  l_opt <- res02$l_opt

  cat("=================================================================\n")
  cat(sprintf("03. 80%% PREDICTION INTERVAL CALIBRATION AUDIT (R = %d boots)\n", R_boot))
  cat("=================================================================\n")

  # ----------------------------------------------------------------------------
  # 1. OLS Analytical 80% Prediction Interval
  # ----------------------------------------------------------------------------
  mod_ols <- res02$mod_ols
  pi_ols <- as.data.frame(
    predict(mod_ols, newdata = test_df, interval = "prediction", level = 1 - alpha)
  )

  # ----------------------------------------------------------------------------
  # 2. Bootstrapped Ridge 80% Prediction Interval (Parameter + Residual Variance)
  # ----------------------------------------------------------------------------
  fit_ridge_full <- glmnet::glmnet(
    x = X_train, y = y_train, alpha = 0, lambda = lambda_ridge, standardize = TRUE
  )
  ridge_point_test <- as.numeric(predict(fit_ridge_full, newx = X_test))
  ridge_resid_raw <- y_train - as.numeric(predict(fit_ridge_full, newx = X_train))
  # Center and apply finite-sample leverage/df correction for true PI residual variance
  ridge_scale <- sqrt(n_train / max(1, n_train - res02$df_ridge))
  ridge_resid_pool <- (ridge_resid_raw - mean(ridge_resid_raw)) * ridge_scale

  boot_ridge_fn <- function(data_mat, indices) {
    Xb <- data_mat[indices, -1, drop = FALSE]
    yb <- data_mat[indices, 1]
    fit_b <- glmnet::glmnet(
      x = Xb, y = yb, alpha = 0, lambda = lambda_ridge, standardize = TRUE
    )
    mu_b <- as.numeric(predict(fit_b, newx = X_test))
    eps_star <- sample(ridge_resid_pool, size = n_test, replace = TRUE)
    mu_b + eps_star
  }

  set.seed(42)
  boot_ridge <- boot::boot(
    data = cbind(y_train, X_train),
    statistic = boot_ridge_fn,
    R = R_boot
  )
  ridge_L <- apply(boot_ridge$t, 2, quantile, probs = alpha / 2)
  ridge_U <- apply(boot_ridge$t, 2, quantile, probs = 1 - alpha / 2)

  # ----------------------------------------------------------------------------
  # 3. Bootstrapped PCR 80% Prediction Interval (Parameter + Residual Variance)
  # ----------------------------------------------------------------------------
  mod_pcr <- res02$mod_pcr
  pcr_point_test <- as.numeric(predict(mod_pcr, newdata = test_df, ncomp = l_opt))
  pcr_resid_raw <- y_train - as.numeric(predict(mod_pcr, newdata = train_df, ncomp = l_opt))
  pcr_scale <- sqrt(n_train / max(1, n_train - res02$df_pcr))
  pcr_resid_pool <- (pcr_resid_raw - mean(pcr_resid_raw)) * pcr_scale

  boot_pcr_fn <- function(data_df, indices) {
    df_b <- data_df[indices, , drop = FALSE]
    fit_b <- pls::pcr(form_full, data = df_b, ncomp = l_opt, scale = TRUE, center = TRUE)
    mu_b <- as.numeric(predict(fit_b, newdata = test_df, ncomp = l_opt))
    eps_star <- sample(pcr_resid_pool, size = n_test, replace = TRUE)
    mu_b + eps_star
  }

  set.seed(42)
  boot_pcr <- boot::boot(
    data = train_df,
    statistic = boot_pcr_fn,
    R = R_boot
  )
  pcr_L <- apply(boot_pcr$t, 2, quantile, probs = alpha / 2)
  pcr_U <- apply(boot_pcr$t, 2, quantile, probs = 1 - alpha / 2)

  # ----------------------------------------------------------------------------
  # 4 & 5. Clairic-flash Scenario A (Clean) & Scenario B (Collinear)
  # ----------------------------------------------------------------------------
  clean_point <- test_df$clairic_clean_p50
  clean_L     <- test_df$clairic_clean_p10
  clean_U     <- test_df$clairic_clean_p90

  col_point   <- test_df$clairic_collinear_p50
  col_L       <- test_df$clairic_collinear_p10
  col_U       <- test_df$clairic_collinear_p90

  # ----------------------------------------------------------------------------
  # Evaluation Summary Table + Exact Binomial Tests
  # ----------------------------------------------------------------------------
  summary_tbl <- bind_rows(
    evaluate_intervals("OLS Analytical 80% PI",    y_test, pi_ols$fit,       pi_ols$lwr, pi_ols$upr, alpha),
    evaluate_intervals("Ridge Bootstrap 80% PI",   y_test, ridge_point_test, ridge_L,    ridge_U,    alpha),
    evaluate_intervals("PCR Bootstrap 80% PI",     y_test, pcr_point_test,   pcr_L,      pcr_U,      alpha),
    evaluate_intervals("Clairic-flash (Clean)",    y_test, clean_point,      clean_L,    clean_U,    alpha),
    evaluate_intervals("Clairic-flash (Collinear)", y_test, col_point,       col_L,      col_U,      alpha)
  )

  cat("\n[80% Prediction Interval Calibration Summary on Held-Out Test Set]\n")
  print(summary_tbl, width = Inf)

  # ----------------------------------------------------------------------------
  # Paired Hypothesis Tests: Clairic Clean vs. Clairic Collinear
  # ----------------------------------------------------------------------------
  cov_clean <- (y_test >= clean_L) & (y_test <= clean_U)
  cov_col   <- (y_test >= col_L)   & (y_test <= col_U)

  mcnemar_mat <- table(
    Clean = factor(cov_clean, levels = c(TRUE, FALSE), labels = c("Covered", "Missed")),
    Collinear = factor(cov_col, levels = c(TRUE, FALSE), labels = c("Covered", "Missed"))
  )
  mcnemar_res <- mcnemar.test(mcnemar_mat, correct = TRUE)

  ws_clean <- winkler_score(y_test, clean_L, clean_U, alpha)
  ws_col   <- winkler_score(y_test, col_L,   col_U,   alpha)
  wilcox_winkler <- wilcox.test(ws_clean, ws_col, paired = TRUE)
  wilcox_width   <- wilcox.test(clean_U - clean_L, col_U - col_L, paired = TRUE)

  cat("\n[McNemar's Paired Test: Clairic Clean vs. Clairic Collinear Coverage]\n")
  print(mcnemar_mat)
  cat(sprintf("McNemar chi2 = %.4f, df = %d, p-value = %.4e\n",
              mcnemar_res$statistic, mcnemar_res$parameter, mcnemar_res$p.value))
  cat(sprintf("Paired Wilcoxon on Winkler Score: V = %.1f, p-value = %.4e\n",
              wilcox_winkler$statistic, wilcox_winkler$p.value))
  cat(sprintf("Paired Wilcoxon on Interval Width: V = %.1f, p-value = %.4e\n",
              wilcox_width$statistic, wilcox_width$p.value))

  # ----------------------------------------------------------------------------
  # Long Per-Observation Interval Data Frame for Plotting
  # ----------------------------------------------------------------------------
  obs_df <- bind_rows(
    tibble(Method = "OLS Analytical 80% PI",     sample_id = test_df$sample_id, Y_true = y_test, Point = pi_ols$fit,       L = pi_ols$lwr, U = pi_ols$upr),
    tibble(Method = "Ridge Bootstrap 80% PI",    sample_id = test_df$sample_id, Y_true = y_test, Point = ridge_point_test, L = ridge_L,    U = ridge_U),
    tibble(Method = "PCR Bootstrap 80% PI",      sample_id = test_df$sample_id, Y_true = y_test, Point = pcr_point_test,   L = pcr_L,      U = pcr_U),
    tibble(Method = "Clairic-flash (Clean)",     sample_id = test_df$sample_id, Y_true = y_test, Point = clean_point,      L = clean_L,    U = clean_U),
    tibble(Method = "Clairic-flash (Collinear)", sample_id = test_df$sample_id, Y_true = y_test, Point = col_point,        L = col_L,      U = col_U)
  ) %>%
    mutate(
      Covered = (Y_true >= L) & (Y_true <= U),
      Status = ifelse(Covered, "Covered", "Missed"),
      Method = factor(Method, levels = summary_tbl$Method)
    ) %>%
    group_by(Method) %>%
    arrange(Y_true, Point, .by_group = TRUE) %>%
    mutate(Obs_Rank = row_number()) %>%
    ungroup()

  # ----------------------------------------------------------------------------
  # Plot 1: Calibration Caterpillar Plot
  # ----------------------------------------------------------------------------
  p_caterpillar <- ggplot(obs_df, aes(x = Obs_Rank, ymin = L, ymax = U, color = Status)) +
    geom_linerange(alpha = 0.72, linewidth = 0.55) +
    geom_point(aes(y = Y_true), color = "black", size = 0.7, alpha = 0.8) +
    facet_wrap(~ Method, ncol = 2) +
    scale_color_manual(values = c("Covered" = "#2ca25f", "Missed" = "#de2d26")) +
    labs(
      title = "80% Prediction Interval Calibration Caterpillar Plot (Held-Out Test Set)",
      subtitle = "Test observations sorted by Y_true (black dots); green bars cover Y_true, red bars miss",
      x = "Test Observation Rank (Sorted by Y_true)",
      y = "Helpfulness Score (0 - 4)",
      color = "Coverage Status"
    ) +
    theme_minimal(base_size = 11) +
    theme(legend.position = "bottom")

  ggsave(
    file.path(out_dir, "fig06_caterpillar_pi.png"),
    p_caterpillar,
    width = 10.5, height = 8.5, dpi = 220
  )

  # ----------------------------------------------------------------------------
  # Plot 2: ECR vs. MIW Trade-off Scatter Plot
  # ----------------------------------------------------------------------------
  p_tradeoff <- ggplot(summary_tbl, aes(x = ECR, y = MIW, color = Method)) +
    geom_vline(xintercept = 1 - alpha, linetype = "dashed", color = "#333333", linewidth = 0.8) +
    annotate(
      "text", x = 1 - alpha, y = max(summary_tbl$MIW) * 1.03,
      label = "Nominal 80% Target", hjust = -0.05, size = 3.5, color = "#333333"
    ) +
    geom_errorbar(aes(xmin = ECR_CI_Lo, xmax = ECR_CI_Hi), orientation = "y", width = 0.025, linewidth = 0.8, alpha = 0.7) +
    geom_point(aes(size = Winkler_Score), alpha = 0.9) +
    geom_text(aes(label = Method), vjust = -1.1, size = 3.3, show.legend = FALSE) +
    scale_x_continuous(labels = scales::percent_format(accuracy = 1), limits = c(min(0.50, min(summary_tbl$ECR_CI_Lo) - 0.03), 1.0)) +
    labs(
      title = "Interval Calibration vs. Sharpness Trade-off (ECR vs. MIW)",
      subtitle = "Horizontal bars show 95% exact binomial CIs for ECR; point size encodes Winkler Score (lower is better)",
      x = "Empirical Coverage Rate (ECR)",
      y = "Mean Interval Width (MIW)",
      size = "Winkler Score"
    ) +
    theme_minimal(base_size = 11) +
    theme(legend.position = "right")

  ggsave(
    file.path(out_dir, "fig07_ecr_vs_miw.png"),
    p_tradeoff,
    width = 9.5, height = 6.0, dpi = 220
  )

  results <- list(
    R_boot = R_boot,
    alpha = alpha,
    summary_tbl = summary_tbl,
    mcnemar_mat = mcnemar_mat,
    mcnemar_res = mcnemar_res,
    wilcox_winkler = wilcox_winkler,
    wilcox_width = wilcox_width,
    obs_df = obs_df
  )

  saveRDS(results, file.path(out_dir, "03_calibration_results.rds"))
  cat("\n[Saved] ", file.path(out_dir, "03_calibration_results.rds"), "\n")
  invisible(results)
}

if (sys.nframe() == 0) {
  run_interval_calibration()
}
