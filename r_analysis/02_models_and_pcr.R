# ==============================================================================
# 02_models_and_pcr.R
# Section 4-5: 5-Model Remedy Comparison (OLS, Ridge, Lasso, Elastic Net, PCR)
# Includes explicit PCR coefficient back-projection, shrinkage paths, scree plot,
# and unified AIC / BIC / Mallows' Cp / 10-Fold CV-RMSE / Test RMSE table.
# ==============================================================================

suppressPackageStartupMessages({
  library(tidyverse)
  library(glmnet)
  library(pls)
  library(broom)
  library(patchwork)
})

source_prep <- if (file.exists("r_analysis/00_data_prep.R")) {
  "r_analysis/00_data_prep.R"
} else {
  "00_data_prep.R"
}
source(source_prep)

rmse <- function(y, yhat) sqrt(mean((y - yhat)^2))
r2_score <- function(y, yhat) 1 - sum((y - yhat)^2) / sum((y - mean(y))^2)

compute_ic_metrics <- function(rss, n, df_eff, sigma2_ols) {
  aic <- n * log(rss / n) + 2 * df_eff
  bic <- n * log(rss / n) + log(n) * df_eff
  cp  <- rss / sigma2_ols - n + 2 * df_eff
  list(AIC = aic, BIC = bic, Mallows_Cp = cp)
}

run_models_and_pcr <- function(csv_path = "data/ai_eval_multicollinearity.csv") {
  out_dir <- get_output_dir()
  dat <- load_and_split_data(csv_path = csv_path, train_frac = 0.80, seed = 42)
  train_df <- dat$train_df
  test_df  <- dat$test_df
  rubric_vars <- dat$rubric_vars

  form_full <- as.formula(paste(
    "Y_true ~", paste(rubric_vars, collapse = " + "),
    "+ Task_Domain + Response_Length_Tier"
  ))

  X_train <- model.matrix(form_full, data = train_df)[, -1, drop = FALSE]
  y_train <- train_df$Y_true
  X_test  <- model.matrix(form_full, data = test_df)[, -1, drop = FALSE]
  y_test  <- test_df$Y_true

  n_train <- nrow(X_train)
  p_total <- ncol(X_train)

  # Fixed 10-fold CV assignment shared across all models
  set.seed(42)
  K_folds <- 10
  foldid <- sample(rep(seq_len(K_folds), length.out = n_train))

  cat("=================================================================\n")
  cat("02. 5-MODEL REMEDY COMPARISON (OLS, RIDGE, LASSO, ENET, PCR)\n")
  cat("=================================================================\n")

  # ----------------------------------------------------------------------------
  # 1. OLS Baseline
  # ----------------------------------------------------------------------------
  mod_ols <- lm(form_full, data = train_df)
  pred_ols_train <- predict(mod_ols, newdata = train_df)
  pred_ols_test  <- predict(mod_ols, newdata = test_df)
  rss_ols <- sum((y_train - pred_ols_train)^2)
  df_ols  <- p_total + 1
  sigma2_ols <- rss_ols / (n_train - df_ols)

  # 10-fold CV RMSE for OLS on exact same foldid
  ols_cv_preds <- numeric(n_train)
  for (k in seq_len(K_folds)) {
    fit_k <- lm(form_full, data = train_df[foldid != k, , drop = FALSE])
    ols_cv_preds[foldid == k] <- predict(fit_k, newdata = train_df[foldid == k, , drop = FALSE])
  }
  cv_rmse_ols <- rmse(y_train, ols_cv_preds)

  # ----------------------------------------------------------------------------
  # 2. Ridge Regression (alpha = 0)
  # ----------------------------------------------------------------------------
  set.seed(42)
  cv_ridge <- glmnet::cv.glmnet(
    x = X_train, y = y_train, alpha = 0, foldid = foldid, standardize = TRUE
  )
  lambda_ridge_min <- cv_ridge$lambda.min
  lambda_ridge_1se <- cv_ridge$lambda.1se

  pred_ridge_train <- as.numeric(predict(cv_ridge, newx = X_train, s = "lambda.min"))
  pred_ridge_test  <- as.numeric(predict(cv_ridge, newx = X_test,  s = "lambda.min"))
  cv_rmse_ridge    <- sqrt(min(cv_ridge$cvm))
  rss_ridge        <- sum((y_train - pred_ridge_train)^2)

  # Exact effective degrees of freedom for Ridge: 1 + sum(d_j^2 / (d_j^2 + n * lambda))
  # glmnet standardizes X with population SD (divisor sqrt(n))
  x_means <- colMeans(X_train)
  x_pop_sd <- sqrt(colMeans(sweep(X_train, 2, x_means, "-")^2))
  X_std_pop <- sweep(sweep(X_train, 2, x_means, "-"), 2, x_pop_sd, "/")
  d_svd <- svd(X_std_pop)$d
  df_ridge <- 1 + sum(d_svd^2 / (d_svd^2 + n_train * lambda_ridge_min))

  # Save Ridge shrinkage path plot
  png(file.path(out_dir, "fig02_ridge_path.png"), width = 1800, height = 1100, res = 220)
  par(mfrow = c(1, 2), mar = c(4.5, 4.5, 3, 1.5))
  plot(cv_ridge$glmnet.fit, xvar = "lambda", label = TRUE)
  abline(v = log(lambda_ridge_min), lty = 2, col = "blue")
  abline(v = log(lambda_ridge_1se), lty = 3, col = "red")
  title("Ridge Coefficient Shrinkage Path", line = 2.2)
  plot(cv_ridge)
  title("Ridge 10-Fold CV MSE", line = 2.2)
  dev.off()

  # ----------------------------------------------------------------------------
  # 3. Lasso Regression (alpha = 1)
  # ----------------------------------------------------------------------------
  set.seed(42)
  cv_lasso <- glmnet::cv.glmnet(
    x = X_train, y = y_train, alpha = 1, foldid = foldid, standardize = TRUE
  )
  lambda_lasso_min <- cv_lasso$lambda.min
  lambda_lasso_1se <- cv_lasso$lambda.1se

  pred_lasso_train <- as.numeric(predict(cv_lasso, newx = X_train, s = "lambda.min"))
  pred_lasso_test  <- as.numeric(predict(cv_lasso, newx = X_test,  s = "lambda.min"))
  cv_rmse_lasso    <- sqrt(min(cv_lasso$cvm))
  rss_lasso        <- sum((y_train - pred_lasso_train)^2)

  coef_lasso_min <- as.numeric(coef(cv_lasso, s = "lambda.min"))
  names(coef_lasso_min) <- rownames(coef(cv_lasso, s = "lambda.min"))
  coef_lasso_1se <- as.numeric(coef(cv_lasso, s = "lambda.1se"))
  names(coef_lasso_1se) <- rownames(coef(cv_lasso, s = "lambda.1se"))

  lasso_zero_min <- names(coef_lasso_min[-1])[abs(coef_lasso_min[-1]) < 1e-8]
  lasso_zero_1se <- names(coef_lasso_1se[-1])[abs(coef_lasso_1se[-1]) < 1e-8]
  df_lasso <- 1 + sum(abs(coef_lasso_min[-1]) >= 1e-8)

  png(file.path(out_dir, "fig03_lasso_path.png"), width = 1800, height = 1100, res = 220)
  par(mfrow = c(1, 2), mar = c(4.5, 4.5, 3, 1.5))
  plot(cv_lasso$glmnet.fit, xvar = "lambda", label = TRUE)
  abline(v = log(lambda_lasso_min), lty = 2, col = "blue")
  abline(v = log(lambda_lasso_1se), lty = 3, col = "red")
  title("Lasso Coefficient Shrinkage Path", line = 2.2)
  plot(cv_lasso)
  title("Lasso 10-Fold CV MSE", line = 2.2)
  dev.off()

  # ----------------------------------------------------------------------------
  # 4. Elastic Net (alpha = 0.5)
  # ----------------------------------------------------------------------------
  set.seed(42)
  cv_enet <- glmnet::cv.glmnet(
    x = X_train, y = y_train, alpha = 0.5, foldid = foldid, standardize = TRUE
  )
  lambda_enet_min <- cv_enet$lambda.min
  lambda_enet_1se <- cv_enet$lambda.1se

  pred_enet_train <- as.numeric(predict(cv_enet, newx = X_train, s = "lambda.min"))
  pred_enet_test  <- as.numeric(predict(cv_enet, newx = X_test,  s = "lambda.min"))
  cv_rmse_enet    <- sqrt(min(cv_enet$cvm))
  rss_enet        <- sum((y_train - pred_enet_train)^2)

  coef_enet_min <- as.numeric(coef(cv_enet, s = "lambda.min"))
  names(coef_enet_min) <- rownames(coef(cv_enet, s = "lambda.min"))
  # Effective df for Elastic Net via active set ridge formula
  active_enet <- which(abs(coef_enet_min[-1]) >= 1e-8)
  if (length(active_enet) > 0) {
    d_act <- svd(X_std_pop[, active_enet, drop = FALSE])$d
    df_enet <- 1 + sum(d_act^2 / (d_act^2 + n_train * lambda_enet_min * (1 - 0.5)))
  } else {
    df_enet <- 1
  }

  # ----------------------------------------------------------------------------
  # 5. Principal Component Regression (PCR) + Explicit Back-Projection
  # ----------------------------------------------------------------------------
  # Use exact same 10 CV segments via pls::pcr
  segments_list <- lapply(seq_len(K_folds), function(k) which(foldid == k))
  mod_pcr <- pls::pcr(
    form_full,
    data = train_df,
    scale = TRUE,
    center = TRUE,
    validation = "CV",
    segments = segments_list
  )

  rmsep_obj <- pls::RMSEP(mod_pcr, estimate = "CV")
  cv_rmsep_vals <- as.numeric(rmsep_obj$val[1, 1, -1]) # drop intercept-only (0 comps)
  l_opt <- which.min(cv_rmsep_vals)
  cv_rmse_pcr <- cv_rmsep_vals[l_opt]

  # Explicit back-projection: gamma_hat = A_{1:l} %*% alpha_hat_{1:l}
  # In pls::pcr with scale=TRUE, X is centered by colMeans and scaled by sample SD (n-1)
  x_sd_sample <- apply(X_train, 2, sd)
  X_scaled_pcr <- scale(X_train, center = x_means, scale = x_sd_sample)
  pca_fit <- prcomp(X_train, center = TRUE, scale. = TRUE)
  A_l <- pca_fit$rotation[, seq_len(l_opt), drop = FALSE]   # p x l loading matrix
  Z_l <- X_scaled_pcr %*% A_l                               # n x l PC score matrix

  # Regress y on Z_l (with intercept)
  pcr_pc_lm <- lm(y_train ~ Z_l)
  alpha_hat_l <- coef(pcr_pc_lm)[-1]                        # l x 1 PC regression coefs
  gamma_std <- as.numeric(A_l %*% alpha_hat_l)              # back-projected standardized coefs
  names(gamma_std) <- colnames(X_train)

  # Unstandardize back to original feature scale
  gamma_orig <- gamma_std / x_sd_sample
  intercept_orig <- mean(y_train) - sum(gamma_orig * x_means)

  # Verify mathematical equivalence against pls::pcr predict()
  pred_pcr_train <- as.numeric(predict(mod_pcr, newdata = train_df, ncomp = l_opt))
  pred_pcr_test  <- as.numeric(predict(mod_pcr, newdata = test_df,  ncomp = l_opt))
  pred_pcr_manual_test <- as.numeric(intercept_orig + X_test %*% gamma_orig)
  max_backproj_diff <- max(abs(pred_pcr_test - pred_pcr_manual_test))
  stopifnot(max_backproj_diff < 1e-8)

  rss_pcr <- sum((y_train - pred_pcr_train)^2)
  df_pcr  <- l_opt + 1

  # Save PCR CV-RMSEP Scree Plot
  pcr_scree_df <- tibble(
    Components = seq_along(cv_rmsep_vals),
    CV_RMSEP = cv_rmsep_vals,
    Cum_Var_Explained = cumsum(pca_fit$sdev^2) / sum(pca_fit$sdev^2) * 100
  )

  p_scree <- ggplot(pcr_scree_df, aes(x = Components, y = CV_RMSEP)) +
    geom_line(color = "#1f78b4", linewidth = 1) +
    geom_point(size = 2.5, color = "#1f78b4") +
    geom_point(
      data = filter(pcr_scree_df, Components == l_opt),
      color = "#e31a1c", size = 4
    ) +
    geom_vline(xintercept = l_opt, linetype = "dashed", color = "#e31a1c") +
    scale_x_continuous(breaks = seq_len(p_total)) +
    labs(
      title = sprintf("PCR 10-Fold CV-RMSEP Scree Plot (Optimal l = %d)", l_opt),
      x = "Number of Principal Components (l)",
      y = "10-Fold CV RMSEP"
    ) +
    theme_minimal(base_size = 12)

  p_var <- ggplot(pcr_scree_df, aes(x = Components, y = Cum_Var_Explained)) +
    geom_col(fill = "#a6cee3", color = "#1f78b4", alpha = 0.85) +
    geom_vline(xintercept = l_opt, linetype = "dashed", color = "#e31a1c") +
    scale_x_continuous(breaks = seq_len(p_total)) +
    labs(
      title = "Cumulative Predictor Variance Explained (%)",
      x = "Number of Principal Components (l)",
      y = "Cumulative Variance (%)"
    ) +
    theme_minimal(base_size = 12)

  ggsave(
    file.path(out_dir, "fig04_pcr_scree.png"),
    p_scree / p_var,
    width = 8.5, height = 7, dpi = 220
  )

  # ----------------------------------------------------------------------------
  # 6. Coefficient Comparison Table & Stability Plot
  # ----------------------------------------------------------------------------
  coef_ols <- coef(mod_ols)[-1]
  coef_ridge_min <- as.numeric(coef(cv_ridge, s = "lambda.min"))[-1]
  names(coef_ridge_min) <- colnames(X_train)

  coef_comp <- tibble(
    Predictor = colnames(X_train),
    OLS = as.numeric(coef_ols[colnames(X_train)]),
    Ridge = as.numeric(coef_ridge_min),
    Lasso = as.numeric(coef_lasso_min[-1]),
    Elastic_Net = as.numeric(coef_enet_min[-1]),
    PCR_BackProj = as.numeric(gamma_orig[colnames(X_train)])
  )

  coef_long <- coef_comp %>%
    pivot_longer(-Predictor, names_to = "Model", values_to = "Estimate") %>%
    mutate(Model = factor(Model, levels = c("OLS", "Ridge", "Lasso", "Elastic_Net", "PCR_BackProj")))

  p_coef <- ggplot(coef_long, aes(x = reorder(Predictor, Estimate), y = Estimate, color = Model, shape = Model)) +
    geom_hline(yintercept = 0, linetype = "dashed", color = "grey50") +
    geom_point(position = position_dodge(width = 0.55), size = 2.6) +
    coord_flip() +
    labs(
      title = "Estimated Regression Coefficients Across 5 Models",
      subtitle = "Comparing OLS instability vs. Ridge, Lasso, Elastic Net, and Back-Projected PCR",
      x = NULL,
      y = "Coefficient Estimate (Original Scale)"
    ) +
    theme_minimal(base_size = 11) +
    theme(legend.position = "bottom")

  ggsave(file.path(out_dir, "fig05_coef_comparison.png"), p_coef, width = 9, height = 6.5, dpi = 220)

  # ----------------------------------------------------------------------------
  # 7. Unified 5-Model Comparison Table (AIC, BIC, Mallows Cp, CV-RMSE, Test RMSE)
  # ----------------------------------------------------------------------------
  ic_ols   <- compute_ic_metrics(rss_ols,   n_train, df_ols,   sigma2_ols)
  ic_ridge <- compute_ic_metrics(rss_ridge, n_train, df_ridge, sigma2_ols)
  ic_lasso <- compute_ic_metrics(rss_lasso, n_train, df_lasso, sigma2_ols)
  ic_enet  <- compute_ic_metrics(rss_enet,  n_train, df_enet,  sigma2_ols)
  ic_pcr   <- compute_ic_metrics(rss_pcr,   n_train, df_pcr,   sigma2_ols)

  comparison_tbl <- tibble(
    Model = c(
      "OLS (Full)",
      sprintf("Ridge (lambda=%.4f)", lambda_ridge_min),
      sprintf("Lasso (lambda=%.4f)", lambda_lasso_min),
      sprintf("Elastic Net (alpha=0.5, lambda=%.4f)", lambda_enet_min),
      sprintf("PCR (l=%d PCs)", l_opt)
    ),
    df_eff = c(df_ols, df_ridge, df_lasso, df_enet, df_pcr),
    Train_RMSE = c(
      rmse(y_train, pred_ols_train),
      rmse(y_train, pred_ridge_train),
      rmse(y_train, pred_lasso_train),
      rmse(y_train, pred_enet_train),
      rmse(y_train, pred_pcr_train)
    ),
    CV10_RMSE = c(cv_rmse_ols, cv_rmse_ridge, cv_rmse_lasso, cv_rmse_enet, cv_rmse_pcr),
    Test_RMSE = c(
      rmse(y_test, pred_ols_test),
      rmse(y_test, pred_ridge_test),
      rmse(y_test, pred_lasso_test),
      rmse(y_test, pred_enet_test),
      rmse(y_test, pred_pcr_test)
    ),
    Test_R2 = c(
      r2_score(y_test, pred_ols_test),
      r2_score(y_test, pred_ridge_test),
      r2_score(y_test, pred_lasso_test),
      r2_score(y_test, pred_enet_test),
      r2_score(y_test, pred_pcr_test)
    ),
    AIC = c(ic_ols$AIC, ic_ridge$AIC, ic_lasso$AIC, ic_enet$AIC, ic_pcr$AIC),
    BIC = c(ic_ols$BIC, ic_ridge$BIC, ic_lasso$BIC, ic_enet$BIC, ic_pcr$BIC),
    Mallows_Cp = c(ic_ols$Mallows_Cp, ic_ridge$Mallows_Cp, ic_lasso$Mallows_Cp, ic_enet$Mallows_Cp, ic_pcr$Mallows_Cp)
  )

  cat("\n[Unified 5-Model Comparison Table]\n")
  print(comparison_tbl, width = Inf)
  cat(sprintf("\n[PCR Back-Projection Verification] Max |pred_pls - pred_manual| = %.3e\n", max_backproj_diff))
  cat("[Lasso Zeroed Predictors @ lambda.min]: ",
      ifelse(length(lasso_zero_min) == 0, "(none)", paste(lasso_zero_min, collapse = ", ")), "\n")
  cat("[Lasso Zeroed Predictors @ lambda.1se]: ",
      ifelse(length(lasso_zero_1se) == 0, "(none)", paste(lasso_zero_1se, collapse = ", ")), "\n")

  results <- list(
    form_full = form_full,
    foldid = foldid,
    mod_ols = mod_ols,
    cv_ridge = cv_ridge,
    cv_lasso = cv_lasso,
    cv_enet = cv_enet,
    mod_pcr = mod_pcr,
    l_opt = l_opt,
    lambda_ridge_min = lambda_ridge_min,
    lambda_ridge_1se = lambda_ridge_1se,
    lambda_lasso_min = lambda_lasso_min,
    lambda_lasso_1se = lambda_lasso_1se,
    lambda_enet_min = lambda_enet_min,
    lasso_zero_min = lasso_zero_min,
    lasso_zero_1se = lasso_zero_1se,
    pcr_backproj = list(
      l_opt = l_opt,
      alpha_hat_l = alpha_hat_l,
      gamma_std = gamma_std,
      gamma_orig = gamma_orig,
      intercept_orig = intercept_orig,
      max_diff = max_backproj_diff,
      scree_df = pcr_scree_df
    ),
    coef_comp = coef_comp,
    comparison_tbl = comparison_tbl,
    df_ridge = df_ridge,
    df_pcr = df_pcr
  )

  saveRDS(results, file.path(out_dir, "02_models_results.rds"))
  cat("\n[Saved] ", file.path(out_dir, "02_models_results.rds"), "\n")
  invisible(results)
}

if (sys.nframe() == 0) {
  run_models_and_pcr()
}
