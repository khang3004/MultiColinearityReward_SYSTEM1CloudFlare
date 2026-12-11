# ==============================================================================
# 02_models_and_pcr.R
# Pure modeling module (RQ3A — Remedies Benchmark):
#   - Shared 10-Fold CV (seed = 42) across OLS, Ridge, Lasso, Elastic Net, PCR.
#   - Explicit PCR back-projection verified to machine precision.
#   - PC1-PC3 Loadings Table interpreting orthogonal latent quality factors.
#   - Unified Table: df_eff, Train/CV/Test RMSE, Test R^2, AIC, BIC, Mallows' Cp.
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

  set.seed(42)
  K_folds <- 10
  foldid <- sample(rep(seq_len(K_folds), length.out = n_train))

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
    tr_idx <- foldid != k
    va_idx <- foldid == k
    m_k <- lm(form_full, data = train_df[tr_idx, ])
    ols_cv_preds[va_idx] <- predict(m_k, newdata = train_df[va_idx, ])
  }
  cv_rmse_ols <- rmse(y_train, ols_cv_preds)
  ic_ols <- compute_ic_metrics(rss_ols, n_train, df_ols, sigma2_ols)

  # 2-4. Ridge (alpha=0), Lasso (alpha=1), Elastic Net (alpha=0.5)
  ridge <- fit_glmnet_model(X_train, y_train, X_test, alpha = 0,   foldid = foldid, X_std_pop = X_std_pop)
  lasso <- fit_glmnet_model(X_train, y_train, X_test, alpha = 1,   foldid = foldid, X_std_pop = X_std_pop)
  enet  <- fit_glmnet_model(X_train, y_train, X_test, alpha = 0.5, foldid = foldid, X_std_pop = X_std_pop)

  ic_ridge <- compute_ic_metrics(ridge$rss, n_train, ridge$df_eff, sigma2_ols)
  ic_lasso <- compute_ic_metrics(lasso$rss, n_train, lasso$df_eff, sigma2_ols)
  ic_enet  <- compute_ic_metrics(enet$rss,  n_train, enet$df_eff,  sigma2_ols)

  # 5. Principal Component Regression (PCR) + Explicit Back-Projection + PC1-PC3 Loadings
  pcr_train_df <- as.data.frame(X_train) %>% mutate(Y_true = y_train)
  pcr_test_df  <- as.data.frame(X_test)  %>% mutate(Y_true = y_test)

  set.seed(42)
  cv_segments <- lapply(seq_len(K_folds), function(k) which(foldid == k))
  mod_pcr <- pls::pcr(
    Y_true ~ .,
    data = pcr_train_df,
    scale = TRUE,
    validation = "CV",
    segments = cv_segments
  )

  rmsep_obj <- pls::RMSEP(mod_pcr, estimate = "CV")
  cv_rmsep_vals <- as.numeric(rmsep_obj$val[1, 1, -1])
  opt_ncomp <- which.min(cv_rmsep_vals)
  cv_rmse_pcr <- cv_rmsep_vals[opt_ncomp]

  pred_pcr_train <- as.numeric(predict(mod_pcr, newdata = pcr_train_df, ncomp = opt_ncomp))
  pred_pcr_test  <- as.numeric(predict(mod_pcr, newdata = pcr_test_df,  ncomp = opt_ncomp))
  rss_pcr <- sum((y_train - pred_pcr_train)^2)
  df_pcr  <- 1 + opt_ncomp
  ic_pcr  <- compute_ic_metrics(rss_pcr, n_train, df_pcr, sigma2_ols)

  # Explicit Back-Projection: gamma_std = A_{1:l*} %*% alpha_{1:l*}
  x_sd_sample <- apply(X_train, 2, sd)
  X_train_std <- scale(X_train, center = x_means, scale = x_sd_sample)
  pca_fit <- prcomp(X_train_std, center = FALSE, scale. = FALSE)
  A_l <- pca_fit$rotation[, seq_len(opt_ncomp), drop = FALSE]
  Z_l <- pca_fit$x[, seq_len(opt_ncomp), drop = FALSE]
  alpha_l <- as.numeric(coef(lm(y_train ~ Z_l))[-1])

  gamma_std_backproj <- as.numeric(A_l %*% alpha_l)
  names(gamma_std_backproj) <- colnames(X_train)

  beta_pcr_raw <- gamma_std_backproj / x_sd_sample
  intercept_pcr_raw <- mean(y_train) - sum(beta_pcr_raw * x_means)
  coef_pcr_full <- c("(Intercept)" = intercept_pcr_raw, beta_pcr_raw)

  pls_coef_raw <- as.numeric(coef(mod_pcr, ncomp = opt_ncomp, intercept = FALSE)) / x_sd_sample
  max_backproj_diff <- max(abs(beta_pcr_raw - pls_coef_raw))

  # PC1-PC3 Loadings Table (Rubrics only, plus variance explained)
  var_exp <- (pca_fit$sdev^2) / sum(pca_fit$sdev^2)
  pc_loadings_tbl <- as_tibble(pca_fit$rotation[, 1:3, drop = FALSE], rownames = "Predictor") %>%
    mutate(across(c(PC1, PC2, PC3), ~ round(.x, 4)))
  pc_var_explained <- tibble(
    Component = c("PC1", "PC2", "PC3"),
    Prop_Variance = var_exp[1:3],
    Cum_Variance = cumsum(var_exp)[1:3]
  )

  pcr_scree_df <- tibble(
    ncomp = seq_len(p_total),
    CV_RMSEP = cv_rmsep_vals,
    CumVarExplained = cumsum(var_exp)
  )

  # Unified 5-Model Comparison Table
  model_comparison <- tibble(
    Model = c(
      "OLS (Full)",
      sprintf("Ridge (lambda=%.4f)", ridge$lambda_min),
      sprintf("Lasso (lambda=%.4f)", lasso$lambda_min),
      sprintf("Elastic Net (alpha=0.5, lambda=%.4f)", enet$lambda_min),
      sprintf("PCR (l*=%d PCs)", opt_ncomp)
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

  # Side-by-Side Coefficient Stability Table
  coef_table <- tibble(
    Predictor = names(coef(mod_ols)),
    OLS = as.numeric(coef(mod_ols)),
    Ridge = as.numeric(ridge$coef_min[names(coef(mod_ols))]),
    Lasso = as.numeric(lasso$coef_min[names(coef(mod_ols))]),
    ElasticNet = as.numeric(enet$coef_min[names(coef(mod_ols))]),
    PCR_BackProj = as.numeric(coef_pcr_full[names(coef(mod_ols))])
  )

  cor_rub <- cor(train_df[, dat$rubric_vars])
  cor_upper <- which(upper.tri(cor_rub), arr.ind = TRUE)
  top_pairs <- tibble(
    Var1 = rownames(cor_rub)[cor_upper[, 1]],
    Var2 = colnames(cor_rub)[cor_upper[, 2]],
    r = cor_rub[cor_upper]
  ) %>%
    arrange(desc(abs(r))) %>%
    slice_head(n = 5)

  enet_grouping_tbl <- top_pairs %>%
    mutate(
      Lasso_Var1 = lasso$coef_min[Var1],
      Lasso_Var2 = lasso$coef_min[Var2],
      ENet_Var1  = enet$coef_min[Var1],
      ENet_Var2  = enet$coef_min[Var2]
    )

  # Plots
  p_pcr_cv <- ggplot(pcr_scree_df, aes(x = ncomp, y = CV_RMSEP)) +
    geom_line(color = "#1f77b4", linewidth = 1) +
    geom_point(size = 2.2, color = "#1f77b4") +
    geom_vline(xintercept = opt_ncomp, linetype = "dashed", color = "#d62728") +
    annotate("label",
             x = ifelse(opt_ncomp > p_total * 0.65, opt_ncomp - 1.2, opt_ncomp + 1.2),
             y = max(pcr_scree_df$CV_RMSEP) - 0.12 * diff(range(pcr_scree_df$CV_RMSEP)),
             label = sprintf("l* = %d PCs\nCV = %.4f", opt_ncomp, cv_rmse_pcr),
             hjust = ifelse(opt_ncomp > p_total * 0.65, 1, 0),
             fill = "#FFF5F5", color = "#B91C1C", size = 3.2, label.size = 0.25) +
    scale_x_continuous(breaks = seq(1, p_total, by = 2)) +
    labs(title = "10-Fold CV-RMSEP vs. PCs", x = "Principal Components (l)", y = "10-Fold CV RMSEP") +
    theme_minimal(base_size = 10.5) +
    theme(plot.title = element_text(face = "bold", size = 11.5), plot.margin = margin(6, 12, 6, 6))

  p_pcr_var <- ggplot(pcr_scree_df, aes(x = ncomp, y = CumVarExplained * 100)) +
    geom_col(fill = "#4c78a8", alpha = 0.85, width = 0.75) +
    geom_vline(xintercept = opt_ncomp, linetype = "dashed", color = "#d62728") +
    scale_x_continuous(breaks = seq(1, p_total, by = 2)) +
    labs(title = "Cumulative Variance in Scaled X", x = "Principal Components (l)", y = "Cumulative Variance (%)") +
    theme_minimal(base_size = 10.5) +
    theme(plot.title = element_text(face = "bold", size = 11.5), plot.margin = margin(6, 6, 6, 12))

  p_pcr_combined <- (p_pcr_cv + p_pcr_var) +
    patchwork::plot_layout(ncol = 2, widths = c(1, 1)) &
    theme(plot.margin = margin(6, 10, 6, 10))

  p_coef_stab <- coef_table %>%
    filter(Predictor %in% dat$rubric_vars) %>%
    pivot_longer(-Predictor, names_to = "Model", values_to = "Beta") %>%
    ggplot(aes(x = reorder(Predictor, Beta), y = Beta, color = Model, shape = Model)) +
    geom_hline(yintercept = 0, linetype = "dashed", color = "grey50") +
    geom_point(size = 2.8, position = position_dodge(width = 0.55)) +
    coord_flip() +
    labs(
      title = "Rubric Coefficient Stability Across 5 Estimators (OLS vs. Remedies)",
      x = "Clef-9B Rubric Predictor",
      y = "Estimated Coefficient (Original Scale)"
    ) +
    theme_minimal(base_size = 12) +
    theme(legend.position = "bottom")

  if (save_outputs) {
    save_glmnet_path_plot(ridge$cv_fit, "Ridge (alpha=0)", file.path(out_dir, "fig03_ridge_path.png"))
    save_glmnet_path_plot(lasso$cv_fit, "Lasso (alpha=1)", file.path(out_dir, "fig04_lasso_path.png"))
    ggsave(file.path(out_dir, "fig05_pcr_scree.png"), p_pcr_combined, width = 11, height = 4.6, dpi = 220)
  }

  list(
    foldid = foldid,
    mod_ols = mod_ols,
    cv_ridge = ridge$cv_fit,
    cv_lasso = lasso$cv_fit,
    cv_enet = enet$cv_fit,
    mod_pcr = mod_pcr,
    lambda_ridge_min = ridge$lambda_min,
    lambda_ridge_1se = ridge$lambda_1se,
    lambda_lasso_min = lasso$lambda_min,
    lambda_lasso_1se = lasso$lambda_1se,
    lambda_enet_min = enet$lambda_min,
    opt_ncomp = opt_ncomp,
    max_backproj_diff = max_backproj_diff,
    lasso_zero_vars = lasso$zero_min,
    lasso_zero_vars_1se = lasso$zero_1se,
    enet_grouping_tbl = enet_grouping_tbl,
    pc_loadings_tbl = pc_loadings_tbl,
    pc_var_explained = pc_var_explained,
    model_comparison = model_comparison,
    coef_table = coef_table,
    pcr_scree_df = pcr_scree_df,
    p_pcr_combined = p_pcr_combined,
    p_coef_stab = p_coef_stab
  )
}

# Thin CLI adapter
if (sys.nframe() == 0) {
  args <- commandArgs(trailingOnly = TRUE)
  csv_path <- if (length(args) >= 1) args[1] else "data/real_clef_reward.csv"
  dat <- load_and_split_data(csv_path)
  res <- run_models_and_pcr(dat, save_outputs = TRUE)

  cat("========================================================================\n")
  cat("02_models_and_pcr.R — RQ3A 5-Model Remedy Comparison\n")
  cat("========================================================================\n")
  print(res$model_comparison)
  cat(sprintf("\nPCR Back-Projection max |diff| vs pls::coef(): %.3e (l* = %d)\n",
              res$max_backproj_diff, res$opt_ncomp))
  cat("PC1-PC3 Variance Explained:\n")
  print(res$pc_var_explained)
  cat("Lasso zeroed at lambda.min:", ifelse(length(res$lasso_zero_vars) == 0, "None", paste(res$lasso_zero_vars, collapse = ", ")), "\n")
  cat("Lasso zeroed at lambda.1se:", ifelse(length(res$lasso_zero_vars_1se) == 0, "None", paste(res$lasso_zero_vars_1se, collapse = ", ")), "\n")
}
