# ==============================================================================
# 03_interval_calibration.R
# Pure 80% Prediction Interval calibration module (accepts in-memory `dat` and
# `res02` directly — no implicit RDS disk seam).
# ==============================================================================

suppressPackageStartupMessages({
  library(tidyverse)
  library(glmnet)
  library(pls)
  library(boot)
})

if (!exists("load_and_split_data", mode = "function")) {
  source(if (file.exists("r_analysis/00_data_prep.R")) "r_analysis/00_data_prep.R" else "00_data_prep.R")
}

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

# Shared non-parametric pairs + finite-sample residual bootstrap PI helper
bootstrap_prediction_interval <- function(
    data_obj,
    fit_predict_fn,
    train_resid,
    df_eff,
    n_test,
    R_boot = 1000,
    alpha = 0.20,
    seed = 42
) {
  n_train <- length(train_resid)
  resid_scale <- sqrt(n_train / max(1, n_train - df_eff))
  resid_pool <- (train_resid - mean(train_resid)) * resid_scale

  boot_stat <- function(d, indices) {
    mu_b <- fit_predict_fn(d, indices)
    mu_b + sample(resid_pool, size = n_test, replace = TRUE)
  }

  set.seed(seed)
  boot_res <- boot::boot(data = data_obj, statistic = boot_stat, R = R_boot)
  list(
    L = apply(boot_res$t, 2, quantile, probs = alpha / 2),
    U = apply(boot_res$t, 2, quantile, probs = 1 - alpha / 2)
  )
}

run_interval_calibration <- function(
    dat,
    res02,
    R_boot = 1000,
    alpha = 0.20,
    save_outputs = FALSE,
    out_dir = get_output_dir()
) {
  train_df <- dat$train_df
  test_df  <- dat$test_df
  X_train  <- dat$X_train
  y_train  <- dat$y_train
  X_test   <- dat$X_test
  y_test   <- dat$y_test
  form_full <- dat$form_full
  n_test   <- nrow(X_test)

  lambda_ridge <- res02$lambda_ridge_min
  l_opt <- res02$l_opt

  # 1. OLS Analytical 80% PI
  pi_ols <- as.data.frame(
    predict(res02$mod_ols, newdata = test_df, interval = "prediction", level = 1 - alpha)
  )

  # 2. Ridge Bootstrap 80% PI (thin adapter into shared bootstrap helper)
  fit_ridge_full <- glmnet::glmnet(
    x = X_train, y = y_train, alpha = 0, lambda = lambda_ridge, standardize = TRUE
  )
  ridge_point_test <- as.numeric(predict(fit_ridge_full, newx = X_test))
  ridge_resid_raw  <- y_train - as.numeric(predict(fit_ridge_full, newx = X_train))
  ridge_pi <- bootstrap_prediction_interval(
    data_obj = cbind(y_train, X_train),
    fit_predict_fn = function(mat, idx) {
      fit_b <- glmnet::glmnet(
        x = mat[idx, -1, drop = FALSE], y = mat[idx, 1],
        alpha = 0, lambda = lambda_ridge, standardize = TRUE
      )
      as.numeric(predict(fit_b, newx = X_test))
    },
    train_resid = ridge_resid_raw,
    df_eff = res02$df_ridge,
    n_test = n_test,
    R_boot = R_boot,
    alpha = alpha,
    seed = 42
  )

  # 3. PCR Bootstrap 80% PI (thin adapter into shared bootstrap helper)
  pcr_point_test <- as.numeric(predict(res02$mod_pcr, newdata = test_df, ncomp = l_opt))
  pcr_resid_raw  <- y_train - as.numeric(predict(res02$mod_pcr, newdata = train_df, ncomp = l_opt))
  pcr_pi <- bootstrap_prediction_interval(
    data_obj = train_df,
    fit_predict_fn = function(df_src, idx) {
      fit_b <- pls::pcr(form_full, data = df_src[idx, , drop = FALSE], ncomp = l_opt, scale = TRUE, center = TRUE)
      as.numeric(predict(fit_b, newdata = test_df, ncomp = l_opt))
    },
    train_resid = pcr_resid_raw,
    df_eff = res02$df_pcr,
    n_test = n_test,
    R_boot = R_boot,
    alpha = alpha,
    seed = 42
  )

  # Single unified list of method predictions (eliminates duplicate assembly)
  methods_spec <- list(
    list(name = "OLS Analytical 80% PI",     point = pi_ols$fit,       L = pi_ols$lwr, U = pi_ols$upr),
    list(name = "Ridge Bootstrap 80% PI",    point = ridge_point_test, L = ridge_pi$L, U = ridge_pi$U),
    list(name = "PCR Bootstrap 80% PI",      point = pcr_point_test,   L = pcr_pi$L,   U = pcr_pi$U),
    list(name = "Clairic-flash (Clean)",     point = test_df$clairic_clean_p50,     L = test_df$clairic_clean_p10,     U = test_df$clairic_clean_p90),
    list(name = "Clairic-flash (Collinear)", point = test_df$clairic_collinear_p50, L = test_df$clairic_collinear_p10, U = test_df$clairic_collinear_p90)
  )

  summary_tbl <- map_dfr(methods_spec, ~ evaluate_intervals(.x$name, y_test, .x$point, .x$L, .x$U, alpha))

  # Paired hypothesis tests: Clairic Clean vs. Clairic Collinear
  clean_L <- test_df$clairic_clean_p10
  clean_U <- test_df$clairic_clean_p90
  col_L   <- test_df$clairic_collinear_p10
  col_U   <- test_df$clairic_collinear_p90

  cov_clean <- (y_test >= clean_L) & (y_test <= clean_U)
  cov_col   <- (y_test >= col_L)   & (y_test <= col_U)
  mcnemar_mat <- table(
    Clean = factor(cov_clean, levels = c(TRUE, FALSE), labels = c("Covered", "Missed")),
    Collinear = factor(cov_col, levels = c(TRUE, FALSE), labels = c("Covered", "Missed"))
  )
  mcnemar_res    <- mcnemar.test(mcnemar_mat, correct = TRUE)
  wilcox_winkler <- wilcox.test(winkler_score(y_test, clean_L, clean_U, alpha),
                                winkler_score(y_test, col_L,   col_U,   alpha), paired = TRUE)
  wilcox_width   <- wilcox.test(clean_U - clean_L, col_U - col_L, paired = TRUE)

  obs_df <- map_dfr(methods_spec, ~ tibble(
    Method = .x$name, sample_id = test_df$sample_id,
    Y_true = y_test, Point = .x$point, L = .x$L, U = .x$U
  )) %>%
    mutate(
      Covered = (Y_true >= L) & (Y_true <= U),
      Status = ifelse(Covered, "Covered", "Missed"),
      Method = factor(Method, levels = summary_tbl$Method)
    ) %>%
    group_by(Method) %>%
    arrange(Y_true, Point, .by_group = TRUE) %>%
    mutate(Obs_Rank = row_number()) %>%
    ungroup()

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

  p_tradeoff <- ggplot(summary_tbl, aes(x = ECR, y = MIW, color = Method)) +
    geom_vline(xintercept = 1 - alpha, linetype = "dashed", color = "#333333", linewidth = 0.8) +
    annotate("text", x = 1 - alpha, y = max(summary_tbl$MIW) * 1.03,
             label = "Nominal 80% Target", hjust = -0.05, size = 3.5, color = "#333333") +
    geom_errorbar(aes(xmin = ECR_CI_Lo, xmax = ECR_CI_Hi), orientation = "y", width = 0.025, linewidth = 0.8, alpha = 0.7) +
    geom_point(aes(size = Winkler_Score), alpha = 0.9) +
    geom_text(aes(label = Method), vjust = -1.1, size = 3.3, show.legend = FALSE) +
    scale_x_continuous(labels = scales::percent_format(accuracy = 1),
                       limits = c(min(0.50, min(summary_tbl$ECR_CI_Lo) - 0.03), 1.0)) +
    labs(
      title = "Interval Calibration vs. Sharpness Trade-off (ECR vs. MIW)",
      subtitle = "Horizontal bars show 95% exact binomial CIs for ECR; point size encodes Winkler Score (lower is better)",
      x = "Empirical Coverage Rate (ECR)",
      y = "Mean Interval Width (MIW)",
      size = "Winkler Score"
    ) +
    theme_minimal(base_size = 11) +
    theme(legend.position = "right")

  results <- list(
    R_boot = R_boot,
    alpha = alpha,
    summary_tbl = summary_tbl,
    mcnemar_mat = mcnemar_mat,
    mcnemar_res = mcnemar_res,
    wilcox_winkler = wilcox_winkler,
    wilcox_width = wilcox_width,
    obs_df = obs_df,
    plots = list(caterpillar = p_caterpillar, tradeoff = p_tradeoff)
  )

  if (save_outputs) {
    ggsave(file.path(out_dir, "fig06_caterpillar_pi.png"), p_caterpillar, width = 10.5, height = 8.5, dpi = 220)
    ggsave(file.path(out_dir, "fig07_ecr_vs_miw.png"), p_tradeoff, width = 9.5, height = 6.0, dpi = 220)
    saveRDS(results, file.path(out_dir, "03_calibration_results.rds"))
  }

  results
}

if (sys.nframe() == 0) {
  source(if (file.exists("r_analysis/02_models_and_pcr.R")) "r_analysis/02_models_and_pcr.R" else "02_models_and_pcr.R")
  dat <- load_and_split_data()
  res02 <- run_models_and_pcr(dat, save_outputs = FALSE)
  res03 <- run_interval_calibration(dat, res02, save_outputs = TRUE)
  print(res03$summary_tbl[, c("Method", "Test_RMSE", "ECR", "MIW", "Winkler_Score", "Binom_p_value")], width = Inf)
}
