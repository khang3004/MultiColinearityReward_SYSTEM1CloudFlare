# ==============================================================================
# 01_dummy_and_diagnostics.R
# Pure diagnostics module (RQ1, RQ2A, RQ2B):
#   - RQ1  : Dummy Variable Trap, J-1 OLS, Partial F-Tests (Domain Shift &
#            Length Bias), Type I vs III SS, Interaction Mean-Centering.
#   - RQ2A : 10x10 Correlation Heatmap, GVIF, SVD Condition Number, Sign Flips.
#   - RQ2B : Natural (Human) vs. Judge-Induced (Clef) Multicollinearity &
#            4x4 Cross-Correlation Matrix (Discriminant Validity).
# ==============================================================================

suppressPackageStartupMessages({
  library(tidyverse)
  library(car)
  library(corrplot)
  library(broom)
})

if (!exists("load_and_split_data", mode = "function")) {
  source(if (file.exists("r_analysis/00_data_prep.R")) "r_analysis/00_data_prep.R" else "00_data_prep.R")
}

save_corr_heatmap <- function(cor_mat, out_path, title = "Clef-9B Rubric Correlations (X1..X10)") {
  png(out_path, width = 1800, height = 1650, res = 220)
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
    title = title,
    mar = c(0, 0, 3, 0),
    cex.main = 1.1
  )
  dev.off()
}

compute_svd_condition <- function(X_mat) {
  X_scaled <- scale(as.matrix(X_mat))
  svd_res <- svd(X_scaled)
  eigenvalues <- (svd_res$d^2) / (nrow(X_scaled) - 1)
  cond_indices <- sqrt(max(eigenvalues) / eigenvalues)
  list(
    kappa = max(cond_indices),
    svd_table = tibble(
      Component = seq_along(eigenvalues),
      Singular_Value = svd_res$d,
      Eigenvalue = eigenvalues,
      Condition_Index = cond_indices
    )
  )
}

compute_discriminant_validity <- function(train_df, human_vars, matched_cols) {
  cross_cor_mat <- cor(train_df[, human_vars], train_df[, matched_cols])
  diag_vals <- abs(diag(cross_cor_mat))
  off_diag_vals <- abs(cross_cor_mat[row(cross_cor_mat) != col(cross_cor_mat)])
  list(
    cross_cor_mat = cross_cor_mat,
    summary = tibble(
      Mean_Abs_Diagonal_r = mean(diag_vals),
      Mean_Abs_OffDiag_r = mean(off_diag_vals),
      Diagonal_Dominance_Gap = mean(diag_vals) - mean(off_diag_vals)
    )
  )
}

summarize_collinearity_block <- function(train_df, mod_ols, predictor_cols, X_mat) {
  cor_mat <- cor(train_df[, predictor_cols])
  off_diag <- abs(cor_mat[upper.tri(cor_mat)])

  gvif_full <- as.data.frame(car::vif(mod_ols)) %>%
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

  svd_cond <- compute_svd_condition(X_mat)
  marg_cor <- sapply(predictor_cols, function(v) cor(train_df[[v]], train_df$Y_true))
  ols_betas <- coef(mod_ols)[predictor_cols]

  list(
    cor_mat = cor_mat,
    mean_abs_r = mean(off_diag),
    max_abs_r = max(off_diag),
    gvif_full = gvif_full,
    max_gvif_adj = max(gvif_full$GVIF_adj),
    svd_table = svd_cond$svd_table,
    kappa = svd_cond$kappa,
    marg_cor = marg_cor,
    sign_flips = sum(sign(ols_betas) != sign(marg_cor))
  )
}

compute_collinearity_profile <- function(train_df, test_df, vars, label) {
  form_sub <- as.formula(paste("Y_true ~", paste(vars, collapse = " + ")))
  mod <- lm(form_sub, data = train_df)

  cor_m <- cor(train_df[, vars])
  off_diag <- abs(cor_m[upper.tri(cor_m)])

  vifs <- car::vif(mod)
  kappa_val <- compute_svd_condition(train_df[, vars])$kappa

  r_y <- sapply(vars, function(v) cor(train_df[[v]], train_df$Y_true))
  betas <- coef(mod)[vars]
  sign_flips <- sum(sign(r_y) != sign(betas))

  pred_train <- predict(mod, newdata = train_df)
  pred_test  <- predict(mod, newdata = test_df)
  r2_train <- 1 - sum((train_df$Y_true - pred_train)^2) / sum((train_df$Y_true - mean(train_df$Y_true))^2)
  r2_test  <- 1 - sum((test_df$Y_true - pred_test)^2) / sum((test_df$Y_true - mean(test_df$Y_true))^2)

  list(
    model = mod,
    summary_row = tibble(
      Source = label,
      Mean_Abs_r = mean(off_diag),
      Max_Abs_r = max(off_diag),
      Max_VIF = max(vifs),
      Condition_Number = kappa_val,
      Sign_Flips = sign_flips,
      Train_R2 = r2_train,
      Test_R2 = r2_test
    ),
    detail_tbl = tibble(
      Predictor = vars,
      Marginal_r_Y = as.numeric(r_y),
      OLS_Beta = as.numeric(betas),
      VIF = as.numeric(vifs[vars]),
      Sign_Flip = sign(r_y) != sign(betas)
    )
  )
}

plot_discriminant_matrix <- function(cross_cor_mat) {
  df_long <- as.data.frame(as.table(cross_cor_mat)) %>%
    rename(Human_Attr = Var1, Clef_Rubric = Var2, r = Freq) %>%
    mutate(
      Human_Attr = factor(Human_Attr, levels = rev(rownames(cross_cor_mat))),
      Clef_Rubric = factor(Clef_Rubric, levels = colnames(cross_cor_mat)),
      Is_Diag = as.integer(match(as.character(Human_Attr), rownames(cross_cor_mat))) ==
                as.integer(match(as.character(Clef_Rubric), colnames(cross_cor_mat)))
    )

  ggplot(df_long, aes(x = Clef_Rubric, y = Human_Attr, fill = r)) +
    geom_tile(color = "white", linewidth = 0.8) +
    geom_tile(
      data = df_long %>% filter(Is_Diag),
      color = "#111827", linewidth = 1.2, fill = NA
    ) +
    geom_text(aes(label = sprintf("%.2f", r)), size = 4.2, fontface = "bold") +
    scale_fill_gradient2(
      low = "#2166AC", mid = "#F7F7F7", high = "#B2182B",
      midpoint = 0, limits = c(-1, 1), name = "Pearson r"
    ) +
    labs(
      title = "4x4 Discriminant Validity: Human vs. Clef-9B",
      subtitle = "Diagonal boxes = intended pairs (complexity & verbosity are bell-shaped)",
      x = "Clef-9B Rubric Score",
      y = "HelpSteer2 Human Attribute"
    ) +
    theme_minimal(base_size = 11) +
    theme(
      axis.text.x = element_text(angle = 20, hjust = 1),
      panel.grid = element_blank(),
      plot.title = element_text(face = "bold", size = 11.2, margin = margin(t = 4, b = 4)),
      plot.subtitle = element_text(size = 8.8, color = "#4B5563", margin = margin(b = 8)),
      plot.margin = margin(t = 22, r = 12, b = 10, l = 10)
    )
}

plot_residual_diagnostics <- function(mod_full) {
  resid_df <- tibble(
    Fitted = fitted(mod_full),
    Residual = resid(mod_full),
    Std_Resid = rstandard(mod_full)
  )

  p1 <- ggplot(resid_df, aes(x = Fitted, y = Residual)) +
    geom_point(alpha = 0.35, size = 1.3, color = "#1E3A8A") +
    geom_hline(yintercept = 0, linetype = "dashed", color = "#B91C1C", linewidth = 0.8) +
    geom_smooth(method = "loess", se = FALSE, color = "#D97706", linewidth = 0.9) +
    labs(
      title = "Residuals vs. Fitted",
      subtitle = "5 diagonal bands from discrete Y in {0,1,2,3,4}",
      x = "Fitted Values",
      y = "OLS Residuals"
    ) +
    theme_minimal(base_size = 10.5) +
    theme(
      plot.title = element_text(face = "bold", size = 11),
      plot.subtitle = element_text(size = 8.8, color = "#4B5563"),
      plot.margin = margin(10, 10, 6, 6)
    )

  p2 <- ggplot(resid_df, aes(sample = Std_Resid)) +
    stat_qq(alpha = 0.35, size = 1.3, color = "#1E3A8A") +
    stat_qq_line(color = "#B91C1C", linetype = "dashed", linewidth = 0.8) +
    labs(
      title = "Normal Q-Q Plot",
      subtitle = "Light-tailed discrete departure; CLT applies (n=1598)",
      x = "Theoretical Quantiles",
      y = "Standardized Residuals"
    ) +
    theme_minimal(base_size = 10.5) +
    theme(
      plot.title = element_text(face = "bold", size = 11),
      plot.subtitle = element_text(size = 8.8, color = "#4B5563"),
      plot.margin = margin(10, 6, 6, 10)
    )

  patchwork::wrap_plots(p1, p2, ncol = 2)
}

run_diagnostics <- function(dat, save_outputs = FALSE, out_dir = get_output_dir()) {
  train_df <- dat$train_df
  test_df  <- dat$test_df
  rubric_vars <- dat$rubric_vars
  human_vars <- dat$human_vars
  form_full <- dat$form_full

  # --- RQ1: Dummy Variable Trap & Bias Audit (Domain Shift + Length Bias) ---
  domain_levels <- levels(train_df$Task_Domain)
  dummy_mat <- sapply(domain_levels, function(lvl) as.integer(train_df$Task_Domain == lvl))
  colnames(dummy_mat) <- paste0("D_", domain_levels)
  train_trap <- bind_cols(tibble(Y_true = train_df$Y_true), as_tibble(dummy_mat))

  X_trap <- cbind(Intercept = 1, dummy_mat)
  det_trap <- det(crossprod(X_trap))
  rank_trap <- qr(X_trap)$rank
  ncol_trap <- ncol(X_trap)
  mod_trap <- lm(Y_true ~ ., data = train_trap)

  mod_full <- lm(form_full, data = train_df)
  tidy_full <- broom::tidy(mod_full, conf.int = TRUE)
  glance_full <- broom::glance(mod_full)

  partial_f_domain <- anova(update(mod_full, . ~ . - Task_Domain), mod_full)
  partial_f_length <- anova(update(mod_full, . ~ . - Response_Length_Tier), mod_full)

  anova_type1 <- anova(mod_full)
  anova_type3 <- car::Anova(mod_full, type = 3)

  form_domain_first <- as.formula(paste(
    "Y_true ~ Task_Domain + Response_Length_Tier +",
    paste(rubric_vars, collapse = " + ")
  ))
  anova_type1_reordered <- anova(lm(form_domain_first, data = train_df))

  # Interaction X4_depth * Task_Domain & Mean-Centering Fix
  mod_inter_raw <- lm(update(form_full, . ~ . + X4_depth:Task_Domain), data = train_df)
  gvif_inter_raw <- as.data.frame(suppressMessages(car::vif(mod_inter_raw))) %>%
    rownames_to_column("Term") %>%
    rename(GVIF_adj = `GVIF^(1/(2*Df))`)

  x4_mean <- mean(train_df$X4_depth)
  train_centered <- train_df %>% mutate(X4_depth_c = X4_depth - x4_mean)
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

  # --- RQ2A: Collinearity Diagnostics & Classic Paradox ---
  collin_9b <- summarize_collinearity_block(train_df, mod_full, rubric_vars, dat$X_train)
  cor_mat <- collin_9b$cor_mat
  gvif_full <- collin_9b$gvif_full
  svd_table <- collin_9b$svd_table
  kappa_val <- collin_9b$kappa
  marg_cor <- collin_9b$marg_cor

  paradox_table <- tidy_full %>%
    filter(term %in% rubric_vars) %>%
    mutate(
      Marginal_r_with_Y = marg_cor[term],
      Sign_Flip = sign(estimate) != sign(Marginal_r_with_Y),
      Insignificant_t = p.value > 0.05
    ) %>%
    select(term, Marginal_r_with_Y, estimate, std.error, statistic, p.value, Sign_Flip, Insignificant_t)

  # --- RQ2B: Natural (Human) vs. Judge-Induced (Clef) Halo & Discriminant Validity ---
  matched_clef_vars <- dat$matched_4_rubrics
  human_profile <- compute_collinearity_profile(train_df, test_df, human_vars, "Human Baseline (HelpSteer2)")
  clef_matched_profile <- compute_collinearity_profile(train_df, test_df, matched_clef_vars, "Matched Clef-9B (4 Rubrics)")

  halo_comparison_tbl <- bind_rows(
    human_profile$summary_row,
    clef_matched_profile$summary_row
  )

  disc_9b <- compute_discriminant_validity(train_df, human_vars, matched_clef_vars)
  cross_cor_mat <- disc_9b$cross_cor_mat
  discriminant_summary <- disc_9b$summary
  p_discriminant <- plot_discriminant_matrix(cross_cor_mat)
  p_residuals <- plot_residual_diagnostics(mod_full)

  if (save_outputs) {
    save_corr_heatmap(cor_mat, file.path(out_dir, "fig01_corr_heatmap.png"))
    ggsave(file.path(out_dir, "fig02_discriminant_validity.png"), p_discriminant, width = 8.2, height = 6.0, dpi = 220)
  }

  list(
    trap = list(det = det_trap, rank = rank_trap, ncol = ncol_trap, coef = coef(mod_trap)),
    mod_full = mod_full,
    p_residuals = p_residuals,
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
    paradox_table = paradox_table,
    halo_comparison_tbl = halo_comparison_tbl,
    human_detail = human_profile$detail_tbl,
    clef_matched_detail = clef_matched_profile$detail_tbl,
    cross_cor_mat = cross_cor_mat,
    discriminant_summary = discriminant_summary,
    p_discriminant = p_discriminant
  )
}

# Thin CLI adapter
if (sys.nframe() == 0) {
  args <- commandArgs(trailingOnly = TRUE)
  csv_path <- if (length(args) >= 1) args[1] else "data/real_clef_reward.csv"
  dat <- load_and_split_data(csv_path)
  res <- run_diagnostics(dat, save_outputs = TRUE)

  cat("========================================================================\n")
  cat("01_dummy_and_diagnostics.R — RQ1 & RQ2 Summary\n")
  cat("========================================================================\n")
  cat(sprintf("Train n = %d | Test n = %d | Trap rank = %d/%d (det = %.3e)\n",
              nrow(dat$train_df), nrow(dat$test_df), res$trap$rank, res$trap$ncol, res$trap$det))
  cat(sprintf("RQ1 Partial F (Task_Domain)         : F = %.3f, p = %.4g\n",
              res$partial_f_domain$F[2], res$partial_f_domain$`Pr(>F)`[2]))
  cat(sprintf("RQ1 Partial F (Response_Length_Tier): F = %.3f, p = %.4g\n",
              res$partial_f_length$F[2], res$partial_f_length$`Pr(>F)`[2]))
  cat(sprintf("RQ2A Max GVIF_adj = %.3f | Kappa = %.2f | Sign flips = %d/10\n",
              max(res$gvif_full$GVIF_adj), res$kappa, sum(res$paradox_table$Sign_Flip)))
  cat("\nRQ2B Natural (Human) vs. Judge-Induced (Clef-9B) Halo Comparison:\n")
  print(res$halo_comparison_tbl)
  cat("\nRQ2B 4x4 Discriminant Validity Summary:\n")
  print(res$discriminant_summary)
}
