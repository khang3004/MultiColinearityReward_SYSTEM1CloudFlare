# ==============================================================================
# 02_models_and_pcr.R
# Pure modeling module (accepts in-memory `dat` bundle from 00_data_prep.R):
# 5-Model Remedy Comparison (OLS, Ridge, Lasso, Elastic Net, Back-Projected PCR)
# with shared 10-Fold CV, Elastic Net grouping analysis, and unified IC table.
# ==============================================================================

suppressPackageStartupMessages({
  library(tidyverse)
  library(glmnet)
  library(pls)
  library(broom)
  library(patchwork)
})

if (!exists("load_and_split_data", mode = "function")) {
  source(if (file.exists("r_analysis/00_data_prep.R")) "r_analysis/00_data_prep.R" else "00_data_prep.R")
}

rmse <- function(y, yhat) sqrt(mean((y - yhat)^2))
r2_score <- function(y, yhat) 1 - sum((y - yhat)^2) / sum((y - mean(y))^2)

compute_ic_metrics <- function(rss, n, df_eff, sigma2_ols) {
  list(
    AIC = n * log(rss / n) + 2 * df_eff,
    BIC = n * log(rss / n) + log(n) * df_eff,
    Mallows_Cp = rss / sigma2_ols - n + 2 * df_eff
  )
}

fit_glmnet_model <- function(X_train, y_train, X_test, alpha, foldid, X_std_pop) {
  set.seed(42)
  cv_fit <- glmnet::cv.glmnet(
    x = X_train, y = y_train, alpha = alpha, foldid = foldid, standardize = TRUE
  )
  lambda_min <- cv_fit$lambda.min
  lambda_1se <- cv_fit$lambda.1se

  pred_train <- as.numeric(predict(cv_fit, newx = X_train, s = "lambda.min"))
  pred_test  <- as.numeric(predict(cv_fit, newx = X_test,  s = "lambda.min"))
  rss <- sum((y_train - pred_train)^2)

  coef_min <- as.numeric(coef(cv_fit, s = "lambda.min"))
  names(coef_min) <- rownames(coef(cv_fit, s = "lambda.min"))
  coef_1se <- as.numeric(coef(cv_fit, s = "lambda.1se"))
  names(coef_1se) <- rownames(coef(cv_fit, s = "lambda.1se"))

  # Effective degrees of freedom
  n_train <- nrow(X_train)
  if (alpha == 0) {
    d_svd <- svd(X_std_pop)$d
    df_eff <- 1 + sum(d_svd^2 / (d_svd^2 + n_train * lambda_min))
  } else if (alpha == 1) {
    df_eff <- 1 + sum(abs(coef_min[-1]) >= 1e-8)
  } else {
    active_idx <- which(abs(coef_min[-1]) >= 1e-8)
    if (length(active_idx) > 0) {
      d_act <- svd(X_std_pop[, active_idx, drop = FALSE])$d
      df_eff <- 1 + sum(d_act^2 / (d_act^2 + n_train * lambda_min * (1 - alpha)))
    } else {
      df_eff <- 1
    }
  }

  list(
    cv_fit = cv_fit,
    lambda_min = lambda_min,
    lambda_1se = lambda_1se,
    pred_train = pred_train,
    pred_test = pred_test,
    cv_rmse = sqrt(min(cv_fit$cvm)),
    rss = rss,
    df_eff = df_eff,
    coef_min = coef_min,
    coef_1se = coef_1se,
    zero_min = names(coef_min[-1])[abs(coef_min[-1]) < 1e-8],
    zero_1se = names(coef_1se[-1])[abs(coef_1se[-1]) < 1e-8]
  )
}

save_glmnet_path_plot <- function(cv_fit, title_prefix, out_path) {
  png(out_path, width = 1800, height = 1100, res = 220)
  par(mfrow = c(1, 2), mar = c(4.5, 4.5, 3, 1.5))
  plot(cv_fit$glmnet.fit, xvar = "lambda", label = TRUE)
  abline(v = log(cv_fit$lambda.min), lty = 2, col = "blue")
  abline(v = log(cv_fit$lambda.1se), lty = 3, col = "red")
  title(paste(title_prefix, "Coefficient Shrinkage Path"), line = 2.2)
  plot(cv_fit)
  title(paste(title_prefix, "10-Fold CV MSE"), line = 2.2)
  dev.off()
}

run_models_and_pcr <- function(dat, save_outputs = FALSE, out_dir = get_output_dir()) {
  train_df <- dat$train_df
  test_df  <- dat$test_df
  form_full <- dat$form_full
  X_train <- dat$X_train
  y_train <- dat$y_train
  X_test  <- dat$X_test
  y_test  <- dat$y_test

  n_train <- nrow(X_train)
  p_total <- ncol(X_train)

  # Fixed 10-fold CV assignment shared across all 5 models
  set.seed(42)
  K_folds <- 10
  foldid <- sample(rep(seq_len(K_folds), length.out = n_train))

  # Population-standardized X matching glmnet's internal scaling for exact df_eff
  x_means <- colMeans(X_train)
  x_pop_sd <- sqrt(colMeans(sweep(X_train, 2, x_means, "-")^2))
  X_std_pop <- sweep(sweep(X_train, 2, x_means, "-"), 2, x_pop_sd, "/")

  # 1. OLS Baseline
  mod_ols <- lm(form_full, data = train_df)
  pred_ols_train <- predict(mod_ols, newdata = train_df)
  pred_ols_test  <- predict(mod_ols, newdata = test_df)
  rss_ols <- sum((y_train - pred_ols_train)^2)
  df_ols  <- p_total + 1
  sigma2_ols <- rss_ols / (n_train - df_ols)

  ols_cv_preds <- numeric(n_train)
  for (k in seq_len(K_folds)) {
    fit_k <- lm(form_full, data = train_df[foldid != k, , drop = FALSE])
    ols_cv_preds[foldid == k] <- predict(fit_k, newdata = train_df[foldid == k, , drop = FALSE])
  }
  cv_rmse_ols <- rmse(y_train, ols_cv_preds)

  # 2, 3, 4. Ridge (alpha=0), Lasso (alpha=1), Elastic Net (alpha=0.5)
  ridge <- fit_glmnet_model(X_train, y_train, X_test, alpha = 0,   foldid = foldid, X_std_pop = X_std_pop)
  lasso <- fit_glmnet_model(X_train, y_train, X_test, alpha = 1,   foldid = foldid, X_std_pop = X_std_pop)
  enet  <- fit_glmnet_model(X_train, y_train, X_test, alpha = 0.5, foldid = foldid, X_std_pop = X_std_pop)

  # 5. Principal Component Regression (PCR) + Explicit Back-Projection
  segments_list <- lapply(seq_len(K_folds), function(k) which(foldid == k))
  mod_pcr <- pls::pcr(
    form_full, data = train_df, scale = TRUE, center = TRUE,
    validation = "CV", segments = segments_list
  )
  rmsep_obj <- pls::RMSEP(mod_pcr, estimate = "CV")
  cv_rmsep_vals <- as.numeric(rmsep_obj$val[1, 1, -1])
  l_opt <- which.min(cv_rmsep_vals)
  cv_rmse_pcr <- cv_rmsep_vals[l_opt]

  x_sd_sample <- apply(X_train, 2, sd)
  X_scaled_pcr <- scale(X_train, center = x_means, scale = x_sd_sample)
  pca_fit <- prcomp(X_train, center = TRUE, scale. = TRUE)
  A_l <- pca_fit$rotation[, seq_len(l_opt), drop = FALSE]
  Z_l <- X_scaled_pcr %*% A_l

  alpha_hat_l <- coef(lm(y_train ~ Z_l))[-1]
  gamma_std <- as.numeric(A_l %*% alpha_hat_l)
  names(gamma_std) <- colnames(X_train)
  gamma_orig <- gamma_std / x_sd_sample
  intercept_orig <- mean(y_train) - sum(gamma_orig * x_means)

  pred_pcr_train <- as.numeric(predict(mod_pcr, newdata = train_df, ncomp = l_opt))
  pred_pcr_test  <- as.numeric(predict(mod_pcr, newdata = test_df,  ncomp = l_opt))
  max_backproj_diff <- max(abs(pred_pcr_test - as.numeric(intercept_orig + X_test %*% gamma_orig)))
  stopifnot(max_backproj_diff < 1e-8)

  rss_pcr <- sum((y_train - pred_pcr_train)^2)
  df_pcr  <- l_opt + 1

  # Plots (returned as ggplot objects; written only when save_outputs = TRUE)
  pcr_scree_df <- tibble(
    Components = seq_along(cv_rmsep_vals),
    CV_RMSEP = cv_rmsep_vals,
    Cum_Var_Explained = cumsum(pca_fit$sdev^2) / sum(pca_fit$sdev^2) * 100
  )

  p_scree <- ggplot(pcr_scree_df, aes(x = Components, y = CV_RMSEP)) +
    geom_line(color = "#1f78b4", linewidth = 1) +
    geom_point(size = 2.5, color = "#1f78b4") +
    geom_point(data = filter(pcr_scree_df, Components == l_opt), color = "#e31a1c", size = 4) +
    geom_vline(xintercept = l_opt, linetype = "dashed", color = "#e31a1c") +
    scale_x_continuous(breaks = seq_len(p_total)) +
    labs(title = sprintf("PCR 10-Fold CV-RMSEP Scree Plot (Optimal l = %d)", l_opt),
         x = "Number of Principal Components (l)", y = "10-Fold CV RMSEP") +
    theme_minimal(base_size = 12)

  p_var <- ggplot(pcr_scree_df, aes(x = Components, y = Cum_Var_Explained)) +
    geom_col(fill = "#a6cee3", color = "#1f78b4", alpha = 0.85) +
    geom_vline(xintercept = l_opt, linetype = "dashed", color = "#e31a1c") +
    scale_x_continuous(breaks = seq_len(p_total)) +
    labs(title = "Cumulative Predictor Variance Explained (%)",
         x = "Number of Principal Components (l)", y = "Cumulative Variance (%)") +
    theme_minimal(base_size = 12)

  coef_comp <- tibble(
    Predictor = colnames(X_train),
    OLS = as.numeric(coef(mod_ols)[colnames(X_train)]),
    Ridge = as.numeric(ridge$coef_min[colnames(X_train)]),
    Lasso = as.numeric(lasso$coef_min[colnames(X_train)]),
    Elastic_Net = as.numeric(enet$coef_min[colnames(X_train)]),
    PCR_BackProj = as.numeric(gamma_orig[colnames(X_train)])
  )

  # Explicit Elastic Net grouping-effect comparison on collinear rubric features
  enet_grouping_tbl <- coef_comp %>%
    filter(Predictor %in% dat$rubric_vars) %>%
    mutate(
      Lasso_Active = abs(Lasso) >= 1e-8,
      ElasticNet_Active = abs(Elastic_Net) >= 1e-8,
      Grouping_Role = case_when(
        !Lasso_Active & ElasticNet_Active ~ "Retained jointly by Elastic Net (dropped by Lasso)",
        Lasso_Active & ElasticNet_Active  ~ "Retained by both",
        TRUE                              ~ "Shrunk to 0 by both"
      )
    ) %>%
    select(Predictor, OLS, Ridge, Lasso, Elastic_Net, Grouping_Role)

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
      x = NULL, y = "Coefficient Estimate (Original Scale)"
    ) +
    theme_minimal(base_size = 11) +
    theme(legend.position = "bottom")

  ic_ols   <- compute_ic_metrics(rss_ols,   n_train, df_ols,       sigma2_ols)
  ic_ridge <- compute_ic_metrics(ridge$rss, n_train, ridge$df_eff, sigma2_ols)
  ic_lasso <- compute_ic_metrics(lasso$rss, n_train, lasso$df_eff, sigma2_ols)
  ic_enet  <- compute_ic_metrics(enet$rss,  n_train, enet$df_eff,  sigma2_ols)
  ic_pcr   <- compute_ic_metrics(rss_pcr,   n_train, df_pcr,       sigma2_ols)

  comparison_tbl <- tibble(
    Model = c(
      "OLS (Full)",
      sprintf("Ridge (lambda=%.4f)", ridge$lambda_min),
      sprintf("Lasso (lambda=%.4f)", lasso$lambda_min),
      sprintf("Elastic Net (alpha=0.5, lambda=%.4f)", enet$lambda_min),
      sprintf("PCR (l=%d PCs)", l_opt)
    ),
    df_eff = c(df_ols, ridge$df_eff, lasso$df_eff, enet$df_eff, df_pcr),
    Train_RMSE = c(
      rmse(y_train, pred_ols_train),
      rmse(y_train, ridge$pred_train),
      rmse(y_train, lasso$pred_train),
      rmse(y_train, enet$pred_train),
      rmse(y_train, pred_pcr_train)
    ),
    CV10_RMSE = c(cv_rmse_ols, ridge$cv_rmse, lasso$cv_rmse, enet$cv_rmse, cv_rmse_pcr),
    Test_RMSE = c(
      rmse(y_test, pred_ols_test),
      rmse(y_test, ridge$pred_test),
      rmse(y_test, lasso$pred_test),
      rmse(y_test, enet$pred_test),
      rmse(y_test, pred_pcr_test)
    ),
    Test_R2 = c(
      r2_score(y_test, pred_ols_test),
      r2_score(y_test, ridge$pred_test),
      r2_score(y_test, lasso$pred_test),
      r2_score(y_test, enet$pred_test),
      r2_score(y_test, pred_pcr_test)
    ),
    AIC = c(ic_ols$AIC, ic_ridge$AIC, ic_lasso$AIC, ic_enet$AIC, ic_pcr$AIC),
    BIC = c(ic_ols$BIC, ic_ridge$BIC, ic_lasso$BIC, ic_enet$BIC, ic_pcr$BIC),
    Mallows_Cp = c(ic_ols$Mallows_Cp, ic_ridge$Mallows_Cp, ic_lasso$Mallows_Cp, ic_enet$Mallows_Cp, ic_pcr$Mallows_Cp)
  )

  results <- list(
    form_full = form_full,
    foldid = foldid,
    mod_ols = mod_ols,
    cv_ridge = ridge$cv_fit,
    cv_lasso = lasso$cv_fit,
    cv_enet = enet$cv_fit,
    mod_pcr = mod_pcr,
    l_opt = l_opt,
    lambda_ridge_min = ridge$lambda_min,
    lambda_ridge_1se = ridge$lambda_1se,
    lambda_lasso_min = lasso$lambda_min,
    lambda_lasso_1se = lasso$lambda_1se,
    lambda_enet_min = enet$lambda_min,
    lasso_zero_min = lasso$zero_min,
    lasso_zero_1se = lasso$zero_1se,
    enet_grouping_tbl = enet_grouping_tbl,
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
    df_ridge = ridge$df_eff,
    df_pcr = df_pcr,
    plots = list(pcr_scree = p_scree / p_var, coef_comp = p_coef)
  )

  if (save_outputs) {
    save_glmnet_path_plot(ridge$cv_fit, "Ridge", file.path(out_dir, "fig02_ridge_path.png"))
    save_glmnet_path_plot(lasso$cv_fit, "Lasso", file.path(out_dir, "fig03_lasso_path.png"))
    ggsave(file.path(out_dir, "fig04_pcr_scree.png"), results$plots$pcr_scree, width = 8.5, height = 7, dpi = 220)
    ggsave(file.path(out_dir, "fig05_coef_comparison.png"), results$plots$coef_comp, width = 9, height = 6.5, dpi = 220)
    saveRDS(results, file.path(out_dir, "02_models_results.rds"))
  }

  results
}

if (sys.nframe() == 0) {
  dat <- load_and_split_data()
  res <- run_models_and_pcr(dat, save_outputs = TRUE)
  print(res$comparison_tbl, width = Inf)
  cat(sprintf("[02_models] PCR back-projection max diff = %.2e\n", res$pcr_backproj$max_diff))
}
