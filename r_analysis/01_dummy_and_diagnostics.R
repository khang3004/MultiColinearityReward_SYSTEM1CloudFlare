# ==============================================================================
# 01_dummy_and_diagnostics.R
# Pure diagnostics module (accepts in-memory `dat` bundle from 00_data_prep.R):
# Dummy Variable Trap, Proper J-1 Encoding, Partial F-Tests, Type I vs III SS,
# Interaction Mean-Centering, GVIF, Condition Number, and Paradox Check.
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

save_corr_heatmap <- function(cor_mat, out_path) {
  png(out_path, width = 1800, height = 1600, res = 220)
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
}

run_diagnostics <- function(dat, save_outputs = FALSE, out_dir = get_output_dir()) {
  train_df <- dat$train_df
  test_df  <- dat$test_df
  rubric_vars <- dat$rubric_vars
  form_full <- dat$form_full

  # 1. Dummy Variable Trap (Intercept + ALL J domain dummies, derived dynamically)
  domain_levels <- levels(train_df$Task_Domain)
  dummy_mat <- sapply(domain_levels, function(lvl) as.integer(train_df$Task_Domain == lvl))
  colnames(dummy_mat) <- paste0("D_", domain_levels)
  train_trap <- bind_cols(tibble(Y_true = train_df$Y_true), as_tibble(dummy_mat))

  X_trap <- cbind(Intercept = 1, dummy_mat)
  det_trap <- det(crossprod(X_trap))
  rank_trap <- qr(X_trap)$rank
  ncol_trap <- ncol(X_trap)
  mod_trap <- lm(Y_true ~ ., data = train_trap)

  # 2. Proper (J-1) Encoding Full OLS Model
  mod_full <- lm(form_full, data = train_df)
  tidy_full <- broom::tidy(mod_full, conf.int = TRUE)
  glance_full <- broom::glance(mod_full)

  # 3. Joint Block Significance: Partial F-Tests & Type I vs Type III SS
  partial_f_domain <- anova(update(mod_full, . ~ . - Task_Domain), mod_full)
  partial_f_length <- anova(update(mod_full, . ~ . - Response_Length_Tier), mod_full)

  anova_type1 <- anova(mod_full)
  anova_type3 <- car::Anova(mod_full, type = 3)

  form_domain_first <- as.formula(paste(
    "Y_true ~ Task_Domain + Response_Length_Tier +",
    paste(rubric_vars, collapse = " + ")
  ))
  anova_type1_reordered <- anova(lm(form_domain_first, data = train_df))

  # 4. Interaction Term (X4_depth * Task_Domain) & Mean-Centering Fix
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

  # 5. Multicollinearity Diagnostics: Correlation, GVIF, SVD Kappa, Paradox
  cor_mat <- cor(train_df[, rubric_vars])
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

  X_scaled <- scale(dat$X_train)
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

  results <- list(
    train_n = nrow(train_df),
    test_n = nrow(test_df),
    trap = list(ncol = ncol_trap, rank = rank_trap, det_XtX = det_trap, coefs = coef(mod_trap)),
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

  if (save_outputs) {
    save_corr_heatmap(cor_mat, file.path(out_dir, "fig01_corr_heatmap.png"))
    saveRDS(results, file.path(out_dir, "01_diagnostics_results.rds"))
  }

  results
}

# Thin CLI adapter when invoked standalone
if (sys.nframe() == 0) {
  dat <- load_and_split_data()
  res <- run_diagnostics(dat, save_outputs = TRUE)
  cat(sprintf(
    "[01_diagnostics] N=%d (Train=%d, Test=%d) | R2=%.4f | F=%.2f (p=%.2e) | kappa=%.2f | det(trap)=%.2e\n",
    nrow(dat$full_df), res$train_n, res$test_n, res$glance_full$r.squared,
    res$glance_full$statistic, res$glance_full$p.value, res$kappa, res$trap$det_XtX
  ))
}
