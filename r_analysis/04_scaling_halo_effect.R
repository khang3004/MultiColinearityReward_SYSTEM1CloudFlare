# ==============================================================================
# 04_scaling_halo_effect.R
# Pure scaling audit module (RQ4 — Auto-enabled if `clef27b_*` columns exist):
#   Tests whether scaling judge capacity from Cloudflare/clef-flash (9B) to
#   Cloudflare/clef (27B) reduces or amplifies the Halo Effect:
#     - Mean/Max pairwise |r|, Max GVIF_adj, Condition Number kappa,
#       OLS sign flips, Bootstrap mean CI width, and 4x4 Discriminant Validity.
#   Gracefully skips with a clear status message if `clef27b_*` is not present.
# ==============================================================================

suppressPackageStartupMessages({
  library(tidyverse)
  library(car)
  library(glmnet)
})

if (!exists("load_and_split_data", mode = "function")) {
  source(if (file.exists("r_analysis/00_data_prep.R")) "r_analysis/00_data_prep.R" else "00_data_prep.R")
}
if (!exists("summarize_collinearity_block", mode = "function")) {
  source(if (file.exists("r_analysis/01_dummy_and_diagnostics.R")) "r_analysis/01_dummy_and_diagnostics.R" else "01_dummy_and_diagnostics.R")
}
if (!exists("run_models_and_pcr", mode = "function")) {
  source(if (file.exists("r_analysis/02_models_and_pcr.R")) "r_analysis/02_models_and_pcr.R" else "02_models_and_pcr.R")
}
if (!exists("run_beta_stability_bootstrap", mode = "function")) {
  source(if (file.exists("r_analysis/03_beta_stability_bootstrap.R")) "r_analysis/03_beta_stability_bootstrap.R" else "03_beta_stability_bootstrap.R")
}

evaluate_judge_scale <- function(dat, predictor_cols, matched_4_cols, label, R_boot = 1000) {
  sub_dat <- rebind_design(dat, predictor_cols)
  mod_ols <- lm(sub_dat$form_full, data = sub_dat$train_df)

  collin <- summarize_collinearity_block(sub_dat$train_df, mod_ols, predictor_cols, sub_dat$X_train)
  disc   <- compute_discriminant_validity(sub_dat$train_df, sub_dat$human_vars, matched_4_cols)

  # Bootstrap CI width (OLS vs Ridge) & Test R^2
  res02_sub <- run_models_and_pcr(sub_dat, save_outputs = FALSE)
  res03_sub <- run_beta_stability_bootstrap(sub_dat, res02_sub, R_boot = R_boot, seed = 42, save_outputs = FALSE)

  ols_ci_w   <- res03_sub$summary_by_model %>% filter(Model == "OLS") %>% pull(Mean_CI_Width)
  ridge_ci_w <- res03_sub$summary_by_model %>% filter(Model == "Ridge") %>% pull(Mean_CI_Width)
  ridge_r2   <- res02_sub$model_comparison %>% filter(grepl("^Ridge", Model)) %>% pull(Test_R2)

  list(
    summary_row = tibble(
      Judge_Scale = label,
      Mean_Abs_r = collin$mean_abs_r,
      Max_Abs_r = collin$max_abs_r,
      Max_GVIF_adj = collin$max_gvif_adj,
      Condition_Number = collin$kappa,
      OLS_Sign_Flips = collin$sign_flips,
      OLS_Mean_CI_Width = ols_ci_w,
      Ridge_Mean_CI_Width = ridge_ci_w,
      Diag_Validity_Gap = disc$summary$Diagonal_Dominance_Gap,
      Ridge_Test_R2 = ridge_r2
    ),
    cross_cor = disc$cross_cor_mat
  )
}

run_scaling_halo_effect <- function(dat, R_boot = 1000, save_outputs = FALSE, out_dir = get_output_dir()) {
  if (!isTRUE(dat$has_clef27b)) {
    return(list(
      available = FALSE,
      message = "Columns `clef27b_X1_correctness..clef27b_X10_tone` not found in dataset. Run `extract_features.py --run-27b` on Colab A100-80GB/G4-96GB to enable RQ4."
    ))
  }

  matched_9b  <- dat$matched_4_rubrics
  matched_27b <- paste0("clef27b_", matched_9b)

  eval_9b  <- evaluate_judge_scale(dat, dat$rubric_vars,  matched_9b,  "Clef-flash (9B)", R_boot = R_boot)
  eval_27b <- evaluate_judge_scale(dat, dat$clef27b_vars, matched_27b, "Clef Flagship (27B)", R_boot = R_boot)

  scaling_tbl <- bind_rows(eval_9b$summary_row, eval_27b$summary_row)

  plot_df <- scaling_tbl %>%
    select(Judge_Scale, Mean_Abs_r, Max_GVIF_adj, Condition_Number, OLS_Mean_CI_Width, Diag_Validity_Gap, Ridge_Test_R2) %>%
    pivot_longer(-Judge_Scale, names_to = "Metric", values_to = "Value") %>%
    mutate(
      Judge_Scale = factor(Judge_Scale, levels = c("Clef-flash (9B)", "Clef Flagship (27B)")),
      Metric = dplyr::recode(
        Metric,
        Mean_Abs_r = "Mean Pairwise |r|",
        Max_GVIF_adj = "Max GVIF^(1/(2*Df))",
        Condition_Number = "Condition Number (kappa)",
        OLS_Mean_CI_Width = "OLS Mean 95% CI Width",
        Diag_Validity_Gap = "4x4 Discriminant Gap",
        Ridge_Test_R2 = "Ridge Test R^2"
      )
    )

  p_scaling <- ggplot(plot_df, aes(x = Judge_Scale, y = Value, fill = Judge_Scale)) +
    geom_col(width = 0.58, alpha = 0.9) +
    geom_text(aes(label = sprintf("%.3f", Value)), vjust = -0.35, size = 3.6, fontface = "bold") +
    facet_wrap(~ Metric, scales = "free_y", ncol = 3) +
    scale_fill_manual(values = c("Clef-flash (9B)" = "#F59E0B", "Clef Flagship (27B)" = "#2563EB")) +
    scale_y_continuous(expand = expansion(mult = c(0, 0.18))) +
    labs(
      title = "RQ4 Scaling Audit: Clef-flash (9B) vs. Clef Flagship (27B)",
      subtitle = "Does 3x judge parameter scaling reduce or amplify the Halo Effect?",
      x = NULL,
      y = "Metric Value"
    ) +
    theme_minimal(base_size = 11.2) +
    theme(
      legend.position = "none",
      plot.title = element_text(face = "bold", size = 12, margin = margin(t = 4, b = 4)),
      plot.subtitle = element_text(size = 9.5, color = "#4B5563", margin = margin(b = 10)),
      strip.text = element_text(face = "bold"),
      plot.margin = margin(t = 22, r = 12, b = 10, l = 10)
    )

  if (save_outputs) {
    ggsave(file.path(out_dir, "fig07_scaling_halo_9b_vs_27b.png"), p_scaling, width = 10.5, height = 6.2, dpi = 220)
  }

  list(
    available = TRUE,
    scaling_tbl = scaling_tbl,
    cross_cor_9b = eval_9b$cross_cor,
    cross_cor_27b = eval_27b$cross_cor,
    p_scaling = p_scaling
  )
}

# Thin CLI adapter
if (sys.nframe() == 0) {
  args <- commandArgs(trailingOnly = TRUE)
  csv_path <- if (length(args) >= 1) args[1] else "data/real_clef_reward.csv"
  dat <- load_and_split_data(csv_path)
  res04 <- run_scaling_halo_effect(dat, R_boot = 1000, save_outputs = TRUE)

  cat("========================================================================\n")
  cat("04_scaling_halo_effect.R — RQ4 Scaling Audit (9B vs. 27B)\n")
  cat("========================================================================\n")
  if (!res04$available) {
    cat("[SKIPPED]", res04$message, "\n")
  } else {
    print(res04$scaling_tbl)
  }
}
